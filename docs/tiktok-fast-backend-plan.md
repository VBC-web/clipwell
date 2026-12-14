# ClipWell — Replace TikTok yt-dlp backend with a fast direct/API resolver

Status: IMPLEMENTATION PLAN ONLY. No code changes by this document.
Scope: **backend only. Zero frontend changes.** Existing API contract preserved exactly.
Goal: TikTok fetch + download fast (metadata ~1-2s, download starts immediately) by removing
ClipWell's current yt-dlp TikTok code and replacing it with the approach proven in the standalone
PHP TikTok downloader (direct page scrape + tikwm.com API fallback), ported to Python.

## 0. Context (standalone facts)

- Repo: `clipwell/` — Astro frontend (`frontend/`, do not touch) + FastAPI backend (`backend/app/`).
- Today every platform incl. TikTok uses yt-dlp:
  - Extract: `POST /api/extract {url}` → `YtDlpService.extract()` (`backend/app/extractor.py:924`) spawns
    yt-dlp via `_run_json`; TikTok uses a hedged double-process variant `_run_json_hedged`
    (`extractor.py:873`, called `extractor.py:937`) racing `api22-normal-c-useast2a.tiktokv.com`
    (`config.py:54`) vs `api16-normal-c-useast1a.tiktokv.com`. TikTok yt-dlp args (mobile UA + Referer)
    in `_platform_args` (`extractor.py:720-723`). `curl-cffi` pinned (`requirements.txt:6-11`) solely for
    yt-dlp TikTok browser impersonation.
  - Download: `POST /api/download {mediaId, optionId}` → job (`jobs.py:216`) →
    `YtDlpService.download()` (`extractor.py:1083`) re-runs yt-dlp on the URL. Only YouTube reuses cached
    info (`--load-info-json`); TikTok pays a second full extraction just to download.
  - Transcription audio `download_audio()` (`extractor.py:1341`) and captions `fetch_subtitle()`
    (`extractor.py:1510`) are also yt-dlp.
- Why slow: subprocess cold start + JS-runtime probing + remote-component fetch + impersonation handshake
  per request, twice (extract, then download again), plus hedged duplicate TikTok processes.
- Proven replacement behaviour (live-tested in the PHP tool, 2026-12-14, Indian network):
  - Direct `tiktok.com` fetch can be DNS-sinkholed by an ISP (Airtel RPZ:
    `www.tiktok.com -> restricted.rpz.airtelspam.com`, timeouts) and TikTok geo-redirects Indian IPs
    (`302 /in/about`). Via a real Akamai IP: 0.37-0.64s. Direct alone: fast where IP clean, useless where blocked.
  - tikwm API (`GET https://www.tikwm.com/api/?url=<url>`): `code:0`, `data.play` = no-watermark MP4,
    `data.wmplay` = watermarked, plus `size`, `wm_size`, `duration`, `music` (MP3), `cover`,
    `ai_dynamic_cover`, `author.unique_id`, `region`. Processed in 1.55s; CDN (`v16m.tiktokcdn-us.com`)
    is directly downloadable (verified: exact byte counts, `ftyp` header, e.g. 3,890,297 B no-wm / 4,085,457 B wm).
  - Lesson ported from PHP: do NOT copy its 30s connect timeout before fallback. Use short timeouts / race.

## 1. Contract that MUST NOT change (frontend untouched)

- `frontend/` — zero diff at the end (`git status -- frontend/` clean). No `models.py` changes:
  `MediaOut`, `VideoOptionOut`, `AudioOptionOut`, `CaptionTrackOut`, `JobOut` keep exact fields
  (`backend/app/models.py:59-112`, camelCase aliases).
- Flow unchanged: `POST /api/extract {url}` → `MediaOut{mediaId, platform, sourceUrl, title,
  description, uploader, durationSeconds, thumbnailUrl, isLive, videoOptions[], audioOptions[],
  captions[], expiresInSeconds}`; `POST /api/download {mediaId, optionId}` → `JobOut`; progress via
  existing SSE `GET /api/jobs/{id}/stream` (0.5s loop) and/or polling `GET /api/jobs/{id}`; finished
  file via `GET /api/jobs/{id}/file`. Browser still sends only `mediaId`+`optionId` (pattern
  `^[A-Za-z0-9_-]{1,80}$`), never a URL/selector.
- `url_policy.py` unchanged: TikTok accepted shapes stay exactly as-is (`_looks_like_tiktok`,
  `url_policy.py:134-146`): `vm.tiktok.com/<code>`, `vt.tiktok.com/<code>`, `/@user/video/<id>`,
  `/t/<id>`, `/v/<id>`, `/embed/v2/<id>`; photo posts/profiles already rejected there.
- Reuse existing limits/guards: extract cache (300s, `config.py:76`), `max_duration_seconds` check,
  `max_file_size_bytes`, `job_timeout_seconds`, rate limits in `main.py`, temp-file lifecycle in `jobs.py`,
  trim-after-download in `jobs.py:227+` (works on any downloaded mp4), error codes from
  `_classify_error`/`_ERROR_RULES` (`extractor.py:100-153`), e.g. `private_media` 422,
  `unsupported_media` 422, `extraction_failed` 502 (TikTok status-code-0 rule, keep),
  `platform_blocked` 502, `unavailable` 422, `platform_rate_limited` 429. Frontend error UI keys off these.

## 2. New backend module: `backend/app/tiktok.py`

Standalone async resolver. No yt-dlp, no subprocess. Uses `httpx` (promote from
`requirements-dev.txt:3` to `requirements.txt`).

### 2.1 Types

```python
@dataclass(slots=True)
class TikTokMedia:
    video_id: str
    title: str | None
    author_unique_id: str | None
    duration_seconds: int | None
    cover_url: str | None
    play_url: str | None      # no watermark (muxed mp4)
    wmplay_url: str | None    # watermarked (muxed mp4)
    music_url: str | None     # soundtrack mp3, may be None (direct path)
    play_size: int | None
    wm_size: int | None
    height: int | None        # only if provider reports it; never invent
    is_photo: bool = False
```

### 2.2 Providers (both return TikTokMedia or raise provider-local exception with reason)

1. **Direct** (`_resolve_direct`): `httpx` GET the submitted URL (after existing `validate_url`),
   `follow_redirects=True` but validate every redirect hop host is `*.tiktok.com` (short links
   `vm./vt.` resolve here). Headers: desktop Chrome UA, `Referer: https://www.tiktok.com/`.
   Timeouts: connect 5s / read 10s. Parse, in order:
   a. `<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">` JSON, and legacy `SIGI_STATE` JSON —
      walk to the video detail object (`playAddr`, `downloadAddr`, `dynamicCover`/`cover`,
      `uniqueId`, `desc`, `duration`, `music.playUrl`, `video.width/height`).
   b. Regex fallback ported from the PHP tool: `"playAddr":"..."`, `"downloadAddr":"..."`,
      `"dynamicCover":"..."`, `"uniqueId":"..."` with `\uXXXX` decoding.
   Fail fast (no retry storm) if: final URL path matches `/in/about` or other region landing,
   HTTP 403/captcha, or no play/download keys in body (shell page).
2. **tikwm** (`_resolve_tikwm`): `GET {TIKWM_API_BASE_URL}?url={urlencoded original url}`,
   timeout connect 5s / read 15s. Require HTTP 200, JSON `code == 0`. Map `data`:
   `play`→play_url, `wmplay`→wmplay_url, `size`→play_size, `wm_size`→wm_size, `duration`,
   `music`→music_url, cover = `ai_dynamic_cover` or `origin_cover` or `cover`,
   `author.unique_id` (author may be object or string — handle both), `content_desc`/`title`→title.
   `data.images` non-empty and no play/wmplay ⇒ `is_photo=True` (caller maps to
   `unsupported_media` 422 with photo-post message; consistent with today's photo rejection).

### 2.3 Provider modes — `resolve_tiktok(url, settings) -> TikTokMedia`

New setting `TIKTOK_PROVIDER` (`config.py` + `.env.example`), default **`race`**:

- `race`: `asyncio` first-successful-wins over direct+tikwm; cancel loser; collect errors.
  Direct ~0.5s where clean, tikwm ~1.5s where direct is blocked. Tradeoff: URL is sent to tikwm
  on every extract (see §7 decision).
- `fallback`: direct (5s/10s timeouts) then tikwm only on failure. Tikwm contacted only when needed;
  worst case ~6-7s.
- `direct` / `tikwm`: single provider (debugging, rate-limit control). Empty
  `TIKWM_API_BASE_URL` disables tikwm in race/fallback.

Whole resolve wrapped in `asyncio.wait_for(..., settings.extract_timeout_seconds)`.
Both fail ⇒ raise `AppError` reusing today's codes: geo/403/captcha/timeout ⇒
`extraction_failed` 502 (or `platform_blocked` 502 if clearly IP-blocked);
404/private/deleted ⇒ `unavailable`/`private_media` 422. Never fake success (existing philosophy).

### 2.4 SSRF / trust rules (provider output is untrusted input)

- Metadata requests go only to fixed hosts: `www.tiktok.com` (+ short-link redirect hops on
  `*.tiktok.com`) and the configured tikwm host. No user-supplied host is ever fetched.
- Validate every media/CDN URL before storing: scheme `https` only, host ends with one of
  `.tiktokcdn.com`, `.tiktokcdn-us.com`, `.tiktokcdn-eu.com`, `.tiktokcdn-in.com`
  (configurable suffix list). Drop options whose URL fails; if all fail ⇒ provider failure.
- Thumbnail/cover URL is returned to the browser in `thumbnailUrl` (same as today for all platforms);
  still pass `_safe_thumbnail` (`extractor.py:224`). Server never fetches it.

## 3. Options mapping (`build_tiktok_options(media) -> list[OptionPlan]`)

Add `direct_url: str | None = None` to `OptionPlan` (`backend/app/formats.py:23-39`).
It stays server-side: `MediaRecord.to_out()` (`media_store.py:33-77`) must not expose it
(it already only exposes id/label/ext/filesize/note/height/fps/isOriginal/bitrate — keep so).

| media field | option id | label | ext | filesize | is_original | direct_url |
|---|---|---|---|---|---|---|
| play_url | `vnowm` | `No watermark` | mp4 | play_size | True | play_url |
| wmplay_url | `vwm` | `With watermark` | mp4 | wm_size | False | wmplay_url |
| music_url | `audio-original` | `Original audio` | mp3 | None | — | music_url |

- Omit rows whose URL is None (e.g. direct-path media without music ⇒ no audio option; honest, as today).
- No FFmpeg MP3-conversion option for TikTok (music is already mp3 from tikwm); no invented heights.
  Set `height` only when the provider reported it.
- `captions=[]` always for TikTok (providers expose none). Frontend hides caption UI when empty —
  no frontend change. Transcription (below) covers speech-to-text.

## 4. Wiring (small, surgical diffs)

### 4.1 Extract — `YtDlpService.extract()` (`extractor.py:924`)
Replace the `if platform == Platform.TIKTOK:` hedged block (`extractor.py:933-944`) with:
early TikTok branch → `media = await resolve_tiktok(url, self.settings)` →
existing `_clean_text`/`_as_int`/`_safe_thumbnail` helpers for title/description
(`desc`→description)/uploader (`@unique_id`)/duration/thumbnail →
same `max_duration_seconds` check (`extractor.py:999-1010`, TikTok is not in
`UNLIMITED_PLATFORMS`) → `options = build_tiktok_options(media)`, `captions=[]`,
`is_live=False` → build `Extraction` and funnel into the existing extract-cache tail
(`extractor.py:1071-1081`; refactor the tail into a shared helper if cleaner, behaviour identical).
All other platforms keep the current yt-dlp path byte-for-byte.

### 4.2 Download — `YtDlpService.download()` (`extractor.py:1083`) + `jobs.py:216`
- `Job.plan` already holds the `OptionPlan` (`jobs.py:46`). In `jobs._run`, pass
  `direct_url=job.plan.direct_url` into `service.download(...)` (new keyword-only param, default None).
- In `download()`, before the `_command is None` check / yt-dlp attempts: if `direct_url` is set,
  stream it with httpx (`_download_direct` helper, §2): GET with Chrome UA + TikTok Referer,
  validate redirect hops against the CDN suffix allowlist, write 1 MiB chunks to
  `workdir/media.<plan.ext>`, call `on_progress(percent, eta)` from Content-Length
  (jobs.py maps percent×0.9 — unchanged), abort + unlink + `file_too_large` 413 if
  `max_file_size_bytes` exceeded mid-stream, wrap in `asyncio.wait_for(job_timeout)`,
  verify size > 0, return the path (same tail checks as today: inside workdir, size bounds).
- Signed-URL expiry: tikwm play URLs carry expiry (`x-expires`, hours+) vs media TTL 1200s —
  safe in TTL. On 403/410 during a direct download, re-resolve TikTok **once** (fresh URLs,
  same option kind) and retry once — mirrors the existing YouTube two-attempt pattern — then fail
  with the existing classified/`download_failed` error.
- Trim flow in jobs.py then operates on the downloaded mp4 unchanged.

### 4.3 Transcription audio — `download_audio()` (`extractor.py:1341`)
Branch before the yt-dlp `_command` check: if `platform == TIKTOK`, call
`resolve_tiktok(url, settings)`, stream `music_url or play_url` via the same `_download_direct`
helper to `workdir/audio.<ext>`, honour the existing `on_progress` callback + timeout param,
return path. (Caller `transcriptions.py:179` passes only source_url/platform — resolver is
stateless, so no signature change there.) Whisper pipeline untouched.

### 4.4 Captions — `fetch_subtitle()` (`extractor.py:1510`)
Top branch: if `platform == TIKTOK`, raise the same AppError it raises today when a track is
unavailable (copy its code/message). Unreachable from UI for TikTok anyway (captions always []).

## 5. Remove (exact list)

1. `extractor.py:933-944` TikTok hedged branch in `extract()` — replaced by §4.1.
2. `extractor.py` `_platform_args` TikTok branch (`720-723`) + `is_tiktok` var — delete.
3. `extractor.py` `_run_json_hedged` (`873`-~922) — delete (grep: only caller is the removed TikTok
   branch). Its tests `test_extractor.py:457,486` — delete.
4. `config.py:54` `tiktok_api_hostname` — delete. Add instead (§6).
5. `requirements.txt:6-11` `curl-cffi` pin + comment — delete **after** §8 smoke proves no other
   extractor needs impersonation (grep shows no other imports; yt-dlp uses it opportunistically).
   Keep `yt-dlp` itself (6 other platforms still use it). Move `httpx` from
   `requirements-dev.txt:3` into `requirements.txt`.
6. Tests encoding the old policy: `test_tiktok_extraction_uses_ytdlp` (`test_extractor.py:138`,
   asserts no third-party API + yt-dlp path) and the TikTok `_platform_args` test (`:272`) —
   delete/replace per §8. This is a deliberate policy reversal, see §7.
7. Docs: README honesty note (line 15) + TikTok limitation paragraph (line ~416) + `.env.example`
   comments — update to describe direct+tikwm resolver, captions=[] for TikTok, provider modes.
   No frontend files. (Privacy Policy copy lives in frontend — out of scope; operator decision, §7.)

## 6. New settings (`config.py` + `backend/.env.example`)

```dotenv
TIKTOK_PROVIDER=race            # race | fallback | direct | tikwm
TIKWM_API_BASE_URL=https://www.tikwm.com/api/   # empty = tikwm disabled
TIKTOK_DIRECT_CONNECT_TIMEOUT_SECONDS=5
TIKTOK_DIRECT_READ_TIMEOUT_SECONDS=10
TIKWM_TIMEOUT_SECONDS=15
```

Nothing else new. Existing `extract_timeout_seconds`, cache TTL, limits, rate limits unchanged.

## 7. Decisions / risks for the operator (resolve before Phase 2)

1. **Third-party dependency (biggest change):** tikwm is a free, unofficial API — no SLA, may
   rate-limit or block datacenter IPs, may change shape. Mitigations in plan: direct provider
   raced in parallel, `TIKWM_API_BASE_URL` swappable, clean `platform_blocked` errors on failure,
   per-resolve logging of provider used + latency (log host/outcome only, never URLs/bodies).
2. **Privacy:** in `race` mode the submitted TikTok URL is sent to tikwm on *every* extract.
   `fallback` mode sends it only when direct fails (slower worst case). Pick default consciously;
   updating the frontend Privacy Policy text is a separate frontend change — out of scope here.
3. **Policy reversal:** current code/tests/README explicitly forbid third-party metadata APIs and
   bypasses (`test_extractor.py:143`). This plan intentionally reverses that for TikTok only,
   at the operator's request. Other platforms remain yt-dlp-from-server-IP.
4. **Direct-parser rot:** TikTok page JSON changes over time; regex/`__UNIVERSAL_DATA__` parsing
   will break eventually — tikwm covers the gap. Both broken ⇒ clean error, no fake success.
5. **Photo/slideshow posts** stay rejected (tikwm `images` ⇒ `unsupported_media`). Private/deleted
   ⇒ existing 422s. Live ⇒ n/a (direct page for live has no playAddr ⇒ `extraction_failed`).
6. **`curl-cffi` removal:** verify in §8 smoke (YT/IG/FB/X extract+download) before deleting;
   if anything regresses, keep the pin and close this item.
7. **Rate limiting:** free tikwm tier behaviour under ClipWell's extract limiter (12/min/IP)
   is fine; watch 429 → map to `platform_rate_limited`, and consider `TIKTOK_PROVIDER=fallback`
   in production if tikwm throttles.

## 8. Tests & verification

New `backend/tests/test_tiktok.py` (no network; `httpx.MockTransport`):
- Direct fixtures: UNIVERSAL_DATA JSON, legacy SIGI_STATE, regex-only page, `/in/about` geo
  redirect, shell page without keys, photo page → correct TikTokMedia / provider failure.
- tikwm fixtures: video success (play/wmplay/music/sizes/author object+string), `code != 0`,
  `images` photo payload, missing fields.
- `resolve_tiktok`: race picks faster provider, loser cancelled; fallback order; single modes;
  timeouts; both-fail ⇒ expected AppError codes; CDN-suffix validation drops evil URLs
  (`https://evil.example/x.mp4`, `http://...`).
- Wiring: extract TikTok returns options `[vnowm, vwm, audio-original]` (subset ok),
  captions `[]`, yt-dlp command never invoked (exploding fake), duration-limit error;
  `download(direct_url=...)` streams to `media.mp4`, progress monotonic, oversize abort,
  403→re-resolve→success retry; `download_audio` TikTok branch; `fetch_subtitle` TikTok error.

Deleted/updated: hedged-runner tests, `test_tiktok_extraction_uses_ytdlp`, TikTok platform-args test.
Unchanged must-pass: `test_url_policy.py` (TikTok shapes, photo rejection), `test_api.py` TikTok
photo test (`:255`), full suite `cd backend && python -m pytest -q`.

Live smoke (operator, local + deployed host): 3 normal clips (incl. one `vm.tiktok.com` short
link), 1 photo link (expect rejection), 1 private/deleted (expect clean 422). Record
extract/download wall-times per provider; compare with Phase-0 yt-dlp baseline.
curl-cffi smoke: one YT + one IG/X link end-to-end before removing the pin.

## 9. Rollout phases (one commit per phase, revert = rollback)

- **Phase 0 — Baseline:** time current yt-dlp TikTok extract+download for 5 links (dev + prod host). Note numbers in PR.
- **Phase 1 — Add only:** `tiktok.py` resolver + `OptionPlan.direct_url` + settings + unit tests. No wiring. Dead code, zero risk.
- **Phase 2 — Wire behind flag:** §4 branches gated by `TIKTOK_PROVIDER` (add temporary `yt-dlp` mode
  value keeping the old TikTok branch reachable). Default `race` in dev, `fallback` or `race` in prod per §7.
  Run §8 tests + live smoke.
- **Phase 3 — Delete legacy:** remove §5 list (hedged runner, platform-args branch, hostname config,
  old tests; `curl-cffi` only if smoke clean), update README/`.env.example`. Remove temporary `yt-dlp` mode.
- **Phase 4 — Verify prod:** timings vs baseline (acceptance §10), watch provider/latency logs + tikwm errors for 48h.

## 10. Acceptance criteria

- [ ] `git status -- frontend/` clean; `models.py`/`url_policy.py`/`main.py` routes unchanged.
- [ ] TikTok extract returns same `MediaOut` shape; options subset of {vnowm, vwm, audio-original};
      no direct_url/selector/CDN URL in any response.
- [ ] No yt-dlp subprocess spawned for TikTok extract/download/audio/captions (test + log proof).
- [ ] Deleted code per §5; `python -m pytest -q` green in `backend/`.
- [ ] Live: normal clip, short link, photo reject, private/deleted error — from local (IN) and prod host.
- [ ] Speed: TikTok extract p50 ≤ 2s local / ≤ 3s prod (vs Phase-0 baseline); download job starts
      transferring immediately after extract (no second extraction); explicit delete/reject cases still 422.

## 11. Why this is fast (summary for the implementing chat)

Fetch: no subprocess/JS-runtime/impersonation overhead; first-success race between a ~0.5s direct
page fetch and a ~1.5s API call; 300s extract cache retained for repeats.
Download: single progressive muxed-MP4 stream from CDN using the URL captured at extract time —
no second extraction, no fragment merging, no FFmpeg (except existing ripple: user-requested trim).
Perceived start is immediate via existing SSE progress; temp-file lifecycle/limits unchanged.

## 12. POC evidence (standalone reference, from the PHP prototype session)

- Tikwm API for `@tiktok/video/7240200773987077419`: HTTP 200, `processed_time 1.55s`,
  `play` → `v16m.tiktokcdn-us.com`, size 3,890,297; `wmplay` size 4,085,457; duration 24s.
- PHP CLI `-n` download: exact 3,890,297 bytes, `ftypisom` header ✓. Second clip
  `@tiktok/video/7460937381265411370` (watermarked): 7,108,646 bytes ✓. Web stream endpoint: HTTP 200,
  `Content-Disposition: tiktok_7240200773987077419_nowm.mp4`, exact size ✓ (one transient API 500 seen; retry ok).
- Direct fetch from IN egress: ISP DNS sinkhole timeout; bypassing DNS via 1.1.1.1-resolved Akamai IP
  → 302 `/in/about` (geo-block) in 0.37-0.64s ⇒ both providers are required. Hence race/fallback design,
  and short direct timeouts (the PHP tool's 30s produces 25-30s web requests in IN — do not port that).

## Appendix — YouTube-only borrowings from aandrew-me/ytDownloader (separate optional task)

Source analysed: https://github.com/aandrew-me/ytDownloader (Electron GUI, GPL-3.0, spawns yt-dlp via
yt-dlp-wrap-plus). Conclusion: no new download engine — same yt-dlp subprocess method ClipWell uses.
ClipWell already implements ytDownloader's core for YouTube only (dump-json metadata, `--load-info-json`
reuse `extractor.py:1047-1055,1155-1182`, avc1-preferring selectors `formats.py:99-110`,
`--concurrent-fragments 16` vs ytDownloader default 1) and adds what it lacks (bgutil PO tokens,
player-client fallback). Borrow (backend-only, YouTube-scoped, techniques not code — GPL):

1. `--print-to-file after_move:filepath` in YT download attempts to resolve the exact output file
   (replacing/augmenting the largest-candidate scan `extractor.py:1306-1323`; keep scan as fallback).
2. Optional exact-format selectors behind `YOUTUBE_EXACT_FORMATS=false`: store
   `"<video_id>+<audio_id>"` in `OptionPlan.selector` (ytDownloader single-pick style,
   `renderer.js:2827-2834`), same option ids/labels, skip SABR/manifest-only formats, keep the
   cached-info + live-fallback-clients retry chain for signed-URL/PO expiry. Flag-off = unchanged.

Not adopted: `--cookies-from-browser`/custom args/playlists (incompatible with ClipWell's public
security model; POT provider replaces cookies), libx264 compatibility recode (slow, dishonest-format
conflict). Frontend contract unchanged in all cases.

