# Implementation prompt — ClipWell TikTok fast backend (copy everything below the line)

---

Implement the ClipWell TikTok fast-backend replacement described below, end to end, in the
ClipWell repository. Backend only. Do not change any frontend code.

REPOSITORY
- Repo: https://github.com/VBC-web/clipwell.git
- If not already cloned/present, clone it. Work on branch `main`, base commit
  `8a55ba1` ("Pin yt-dlp 2026.12.12 and fix TikTok error classification") or newer main.
- If a plan file exists in your checkout at `docs/tiktok-fast-backend-plan.md`, read it first —
  it is the detailed spec. The summary in this prompt is authoritative if the file is absent.

BACKGROUND (verified facts, do not re-litigate)
- ClipWell = Astro frontend (`frontend/`, DO NOT TOUCH) + FastAPI backend (`backend/app/`).
- Today TikTok goes through yt-dlp like every platform, which is slow: `YtDlpService.extract()`
  (`backend/app/extractor.py:924`) spawns yt-dlp; TikTok uses a hedged double-process runner
  (`_run_json_hedged`, `extractor.py:873`, call at `:937`) racing two `tiktok:api_hostname` values
  (`config.py:54` + fallback `api16-normal-c-useast1a.tiktokv.com`); TikTok yt-dlp args are in
  `_platform_args` (`extractor.py:720-723`); `curl-cffi` is pinned in `requirements.txt:6-11` solely
  for yt-dlp TikTok impersonation. Download (`extractor.py:1083`, called from `jobs.py:216`) re-runs
  yt-dlp a second time. Transcription audio (`download_audio`, `:1341`) and captions
  (`fetch_subtitle`, `:1510`) are also yt-dlp.
- Proven replacement approach (live-tested in a standalone PHP tool on 2026-12-14):
  1. Direct `tiktok.com` page scrape is fast where the server IP is clean (0.4-0.6s) but fails where
     DNS is sinkholed or TikTok geo-blocks the IP (e.g. India: ISP RPZ sinkhole + 302 to `/in/about`).
  2. tikwm API `GET https://www.tikwm.com/api/?url=<encoded tiktok url>` returns JSON `code:0` with
     `data.play` (no-watermark MP4), `data.wmplay` (watermarked), `size`, `wm_size`, `duration`,
     `music` (mp3), `cover`/`ai_dynamic_cover`/`origin_cover`, `author.unique_id`, `region`
     (~1.5s; CDN `*.tiktokcdn-us.com` downloads verified byte-exact).
  3. Therefore: race/fallback both providers with SHORT timeouts. Do not port the PHP tool's 30s
     connect timeout (causes 25-30s requests where tiktok.com is blocked).

TASK
Remove the current yt-dlp-based TikTok downloading code and replace it with a fast async resolver.
Other platforms (YouTube/IG/FB/X/Kick/Twitch) keep the existing yt-dlp path unchanged.

NEW MODULE `backend/app/tiktok.py` (httpx; add `httpx>=0.27,<1` to `backend/requirements.txt`,
remove it from `requirements-dev.txt`):
- `@dataclass TikTokMedia`: video_id, title, author_unique_id, duration_seconds, cover_url,
  play_url (no watermark), wmplay_url (watermarked), music_url, play_size, wm_size, height
  (only if provider reports it — never invent), is_photo.
- `_resolve_direct(url)`: httpx GET submitted URL, follow redirects validating each hop host is
  `*.tiktok.com`, Chrome desktop UA + `Referer: https://www.tiktok.com/`, timeouts connect 5s/read 10s.
  Parse `__UNIVERSAL_DATA_FOR_REHYDRATION__` JSON, then legacy `SIGI_STATE` JSON (keys: playAddr,
  downloadAddr, dynamicCover/cover, uniqueId, desc, duration, music.playUrl, video width/height),
  then regex fallback `"playAddr":"..."` etc. with \uXXXX decoding. Fail fast on region landing
  (`/in/about`), 403/captcha, or shell page without those keys.
- `_resolve_tikwm(url)`: GET `{TIKWM_API_BASE_URL}?url={urlencoded original url}`, timeout 5s/15s,
  require HTTP 200 + JSON `code==0`, map fields above. `data.images` with no play/wmplay => is_photo.
- `resolve_tiktok(url, settings)`: provider modes from new setting `TIKTOK_PROVIDER` (default `race`):
  `race` = first-success-wins direct+tikwm, cancel loser; `fallback` = direct then tikwm;
  `direct`/`tikwm` = single provider. Wrap in `asyncio.wait_for(extract_timeout_seconds)`.
  Both fail => raise existing `AppError` codes (geo/403/timeout => `extraction_failed` 502 or
  `platform_blocked` 502; 404/private => `unavailable`/`private_media` 422; photo => `unsupported_media` 422).

SECURITY / TRUST RULES
- Metadata fetches only to fixed hosts: `*.tiktok.com` and the configured tikwm host. Never fetch a
  user-supplied host. Validate every stored media/CDN URL: https only, host ending `.tiktokcdn.com`,
  `.tiktokcdn-us.com`, `.tiktokcdn-eu.com`, or `.tiktokcdn-in.com`; drop options failing this.
- Provider output is untrusted. Thumbnail URL still goes through `_safe_thumbnail` (`extractor.py:224`)
  and is only returned to the browser (never fetched server-side).
- Keep all existing limits: `validate_url` in `main.py`, max_duration check, max_file_size_bytes
  (enforced during streaming too), job timeout, rate limits, temp-file lifecycle, 300s extract cache.

OPTIONS — add `direct_url: str | None = None` to `OptionPlan` (`backend/app/formats.py:23-39`);
it must stay server-side only (never expose in `MediaRecord.to_out()`):
- play_url    -> id `vnowm`, label `No watermark`, ext mp4, filesize=play_size, is_original=True
- wmplay_url  -> id `vwm`, label `With watermark`, ext mp4, filesize=wm_size, is_original=False
- music_url   -> id `audio-original`, label `Original audio`, ext mp3, filesize=None
Omit rows with no URL. No invented resolutions. TikTok captions = [] always.

WIRING (surgical)
1. Extract (`extractor.py:924`): replace TikTok hedged branch (`:933-944`) with an early TikTok branch:
   `resolve_tiktok` -> reuse `_clean_text`/`_as_int`/`_safe_thumbnail`, existing max-duration check,
   `build_tiktok_options(media)`, captions=[], funnel into existing extract-cache tail (`:1071-1081`).
2. Download (`extractor.py:1083` + `jobs.py:216`): `Job.plan` (`jobs.py:46`) already holds the OptionPlan;
   pass `direct_url=job.plan.direct_url` into `service.download(...)` (new kwarg, default None).
   If set: stream via httpx to `workdir/media.<plan.ext>` (1MiB chunks, UA+Referer headers, validate
   redirect hops, `on_progress` from Content-Length, abort+unlink+413 if over size limit,
   `asyncio.wait_for(job_timeout)`, verify non-empty, return path). On 403/410 (expired signed URL):
   re-resolve once and retry once, then fail with existing errors. Trim-after-download in jobs.py unchanged.
3. Transcription audio (`download_audio`, `extractor.py:1341`): TikTok branch BEFORE yt-dlp command check:
   resolve fresh, stream `music_url or play_url` to `workdir/audio.<ext>` with same progress/timeout
   callbacks. Caller (`transcriptions.py:179`) unchanged.
4. Captions (`fetch_subtitle`, `extractor.py:1510`): TikTok branch raises the same AppError used today
   when a track is unavailable.

REMOVE
- `extractor.py` TikTok branch in `extract()` (replaced above), TikTok branch in `_platform_args`
  (`:720-723`) + `is_tiktok` var, and `_run_json_hedged` (`:873`+) if grep confirms TikTok was its
  only caller.
- `config.py:54` `tiktok_api_hostname`. Add instead (config.py + `backend/.env.example`):
  `TIKTOK_PROVIDER=race`, `TIKWM_API_BASE_URL=https://www.tikwm.com/api/` (empty disables tikwm),
  `TIKTOK_DIRECT_CONNECT_TIMEOUT_SECONDS=5`, `TIKTOK_DIRECT_READ_TIMEOUT_SECONDS=10`,
  `TIKWM_TIMEOUT_SECONDS=15`.
- `curl-cffi` pin+comment in `requirements.txt:6-11` ONLY after a manual smoke test shows another
  platform (YouTube/IG/X) still extracts/downloads without it; otherwise keep it and report why.
- Old-policy tests: `test_tiktok_extraction_uses_ytdlp` (`tests/test_extractor.py:138`, asserts no
  third-party API — this task intentionally reverses that policy for TikTok only), the TikTok
  `_platform_args` test (`:272`), and the two `_run_json_hedged` tests (`:457,486`). Replace with new tests below.
- Update README honesty note + TikTok limitation paragraph and `.env.example` comments to describe
  the direct+tikwm resolver. No frontend files (incl. legal pages) in this task.

CONTRACT — MUST NOT CHANGE
- Zero diff in `frontend/`. No changes to `backend/app/models.py` response shapes, `url_policy.py`
  accepted TikTok URL shapes (vm./vt. short links, /@user/video/, /t/, /v/, /embed/v2/; photo/profile
  rejected), routes in `main.py`, rate limits, or error codes. Browser still sends only mediaId+optionId.

TESTS (no network; httpx.MockTransport fixtures)
- Direct: UNIVERSAL_DATA JSON, SIGI_STATE, regex-only page, `/in/about` geo redirect, shell page, photo.
- tikwm: success (author object and string), code!=0, images/photo payload, missing fields.
- Resolver: race winner/loser cancellation, fallback order, single modes, timeouts, both-fail error
  codes, CDN-suffix validation rejects evil/non-https URLs.
- Wiring: extract returns vnowm/vwm/audio-original subset with captions=[], yt-dlp never invoked for
  TikTok (exploding fake command), duration-limit error; download streams direct_url to media.mp4 with
  monotonic progress, oversize abort, 403->re-resolve->success; download_audio TikTok branch.
- Keep passing: `tests/test_url_policy.py`, TikTok photo test in `tests/test_api.py:255`, full suite
  `cd backend && python -m pytest -q`. Finish with `git status -- frontend/` clean proof.

ACCEPTANCE
- No yt-dlp subprocess for TikTok extract/download/audio/subtitles.
- TikTok extract p50 <= 2s local / <= 3s deployed; download transfers immediately after extract
  (no second extraction). Live-verify (if network allows): 1 normal clip, 1 vm.tiktok short link,
  1 photo (422 reject), 1 private/deleted (clean 422) — or clearly report why live checks were skipped.
- Summarize at the end: files changed/removed, test results, timings, any deviations (esp. curl-cffi
  decision and provider mode default), and `git diff --stat`. Do not push or open a PR unless I ask.

NOTE: `TIKTOK_PROVIDER=race` sends submitted TikTok URLs to tikwm.com on every extract (fastest).
`fallback` only calls tikwm when direct fails (more private, slower worst case). Default to `race`
per instructions; keep both modes working.

ADDENDUM — YouTube-only borrowings from aandrew-me/ytDownloader (Electron GUI, GPL-3.0: implement
the techniques independently, do NOT copy its code; the app itself cannot run in FastAPI):
ClipWell already does ytDownloader's method for YouTube (spawned yt-dlp `-j`/`--dump-single-json`,
cached `--load-info-json` reuse at `extractor.py:1047-1055,1155-1182` with live fallback-clients
retry, avc1-preferring height selectors in `formats.py:99-110`, `--concurrent-fragments 16` which
already beats ytDownloader's default of 1, plus ClipWell-only extras ytDownloader lacks: bgutil PO
tokens, player-client fallback chain). Do NOT regress any of that. Add ONLY these two, YouTube-scoped,
backend-only, behind the existing YT download attempt flow:
1. `--print-to-file after_move:filepath <workdir>/result.path` in the YT download attempts
   (`extractor.py:1083+`), then read that file (inside workdir, `.is_relative_to` check as today)
   to resolve the finished file instead of the largest-candidate scan (`extractor.py:1306-1323`).
   Keep the scan as fallback if the print file is missing/empty. Cover with a fake-yt-dlp test.
2. OPTIONAL, behind new env flag `YOUTUBE_EXACT_FORMATS=false` (default off): in `build_options`
   (`formats.py:126+`, YouTube only), store the exact chosen pair in `OptionPlan.selector`
   (`"<video_format_id>+<audio_format_id>"`, or progressive format_id alone) instead of the
   height-ceiling selector — mirroring ytDownloader's single-pick `-f {format_id}{audio}`.
   Keep option ids/labels/sizes identical (frontend unchanged). Filter to downloadable formats
   only (existing `_is_usable`/`_has_video`/`_has_audio`; skip SABR/dash-manifest-only entries).
   Keep the existing cached-info attempt + live fallback-clients retry untouched (signed URL /
   PO-token expiry is exactly why the retry exists). Update `tests/test_formats.py` expectations
   for the flag-on case; flag-off output must be byte-identical to today.
Explicitly NOT adopting for YouTube: browser cookies (`--cookies-from-browser` is impossible on a
public server; ClipWell's POT provider is the replacement — do not wire the stray `backend/cookies.txt`
into yt-dlp), custom user yt-dlp args, playlists/batch (still `playlist_unsupported` 422), and
ytDownloader's libx264 compatibility recode (slow, contradicts honest-format design).

