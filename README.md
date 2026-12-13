# Clipwell

**Public media, saved cleanly.**

Clipwell is a multi-platform video downloader with an Astro marketing site and a separately deployable FastAPI backend. It extracts public media metadata with `yt-dlp`, exposes only formats the platform actually reports, and serves finished files from short-lived temporary storage.

The site includes dedicated pages for Instagram, Facebook, YouTube, TikTok, Kick, Twitch and X (Twitter), plus About, Contact, Privacy, Terms, Copyright, DMCA and Disclaimer pages.

---

## Important honesty note

The application, validation, job system, caption conversion and API contract are implemented and covered by automated tests. The end-to-end download workflow in the test suite uses a **fake `yt-dlp` executable**, so it does not depend on platform availability.

Live extraction from real platforms is inherently fragile. During development, YouTube returned a “Sign in to confirm you’re not a bot” challenge and TikTok timed out from this network. Clipwell deliberately does **not** attach cookies, use account sessions, rotate proxies or attempt DRM/access-control bypasses. When a platform blocks the server, the API returns a specific error instead of a fake success. Expect real-world platform behavior to change over time; keep `yt-dlp` updated.

---

## Features

- Seven platform-specific downloader pages with unique copy, FAQs and SEO metadata.
- Homepage with universal URL input, paste button, platform auto-detection and correct-downloader redirect.
- Client-side and server-side URL validation, including platform mismatch guidance.
- SSRF-resistant domain allowlist. Profiles, playlists, photo posts, live channels and private content are rejected with actionable messages.
- Real metadata only: title, uploader, duration, thumbnail, description and caption tracks from the source.
- Video options derived from reported streams, marked with the best available quality.
- Original audio and FFmpeg-generated MP3 options only when an audio-only stream exists.
- Manual and auto-generated caption tracks, converted to SRT and plain text.
- Local AI transcription (faster-whisper) with timestamped segments, SRT, VTT and TXT export. Works even when the platform exposes no captions; no paid API and no audio leaves the server.
- Asynchronous download jobs with progress polling, concurrency limits, timeouts and automatic temp-file cleanup.
- Rate limiting, body-size limits, file-size limits, no shell execution and client-safe error envelopes.
- Dark/light theme, responsive navigation, accessible loading/error/success states.
- Static Astro build, sitemap, robots.txt, JSON-LD, canonical URLs, Open Graph/Twitter cards and security headers.
- Docker Compose deployment with Nginx same-origin API proxying, or Render (backend web service + static site from one Blueprint).

---

## Architecture

```
Browser
  │
  ├── Astro static site
  │      ├── Docker Compose: Nginx proxies /api/* to FastAPI (same origin)
  │      └── Render: static site calls the API at its public URL (cross-origin, CORS)
  │
  └── FastAPI (single worker)
         ├── URL allowlist + platform detection
         ├── yt-dlp subprocess (no shell)
         ├── FFmpeg (merge / audio conversion)
         ├── In-memory media tokens + job manager
         └── Temporary files (auto-expired)
```

The browser never receives a `yt-dlp` format selector. It receives an opaque media token and server-issued option IDs. Downloads are created from that server-side record only.

### Repository layout

```
clipwell/
├── backend/
│   ├── app/
│   │   ├── main.py          FastAPI app, routes, middleware, error handlers
│   │   ├── config.py        Environment settings and limits
│   │   ├── url_policy.py    Allowlist, normalization, media-path checks
│   │   ├── extractor.py     yt-dlp subprocess, metadata, downloads, captions
│   │   ├── formats.py       Honest option plans from reported streams
│   │   ├── media_store.py   Expiring in-memory media records
│   │   ├── jobs.py          Async download jobs and temp-file lifecycle
│   │   ├── subtitles.py     VTT/SRT parsing and conversion
│   │   ├── rate_limit.py    Sliding-window limiter
│   │   ├── models.py        Pydantic request/response schemas
│   │   └── errors.py        Client-safe error type
│   ├── tests/               URL, format, subtitle and API-flow tests
│   ├── requirements.txt
│   ├── requirements-dev.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      Header, footer, downloader, legal UI
│   │   ├── data/            Site constants and platform-specific copy
│   │   ├── layouts/         Base and legal layouts
│   │   ├── lib/             API client, URL detection, SEO helpers
│   │   ├── pages/           Homepage, platform pages, legal pages
│   │   └── styles/          Design tokens and Tailwind styles
│   ├── nginx.conf
│   ├── Dockerfile
│   └── .env.example
├── scripts/                 Reproducible OG/icon asset generation
├── docker-compose.yml
└── .env.example
```

---

## Requirements

- Node.js 22+ and npm 10+
- Python 3.12+ (tested with 3.14)
- `yt-dlp` on `PATH` (or `YTDLP_PATH`)
- `ffmpeg` on `PATH` (or `FFMPEG_LOCATION`) for merged video and MP3 output

On Windows, make sure `yt-dlp` and `ffmpeg` are available to the same shell that starts the backend.

---

## Local development

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
copy .env.example .env      # Windows
# cp .env.example .env      # macOS/Linux
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Health check: <http://127.0.0.1:8000/api/health>
API docs (development): <http://127.0.0.1:8000/api/docs>

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
copy .env.example .env      # Windows
# cp .env.example .env      # macOS/Linux
npm run dev
```

Open <http://localhost:4321>. The default development API base is `http://127.0.0.1:8000`.

### 3. Verification

```bash
cd backend && python -m pytest -q
cd frontend && npm run check && npm run build
```

---

## Configuration

### Frontend (build-time)

| Variable | Default | Purpose |
| --- | --- | --- |
| `PUBLIC_SITE_URL` | `https://clipwell.net` | Canonical URLs, sitemap, Open Graph, JSON-LD |
| `PUBLIC_API_BASE_URL` | `http://127.0.0.1:8000` in dev | API origin. **Empty string means same origin** and is used by the bundled Nginx setup. |

Frontend variables are embedded during `astro build`. Rebuild after changing them.

### Backend (runtime)

See `backend/.env.example` for the full list. The most important settings:

| Variable | Default | Purpose |
| --- | --- | --- |
| `ENVIRONMENT` | `development` | Enables HSTS in `production` |
| `ENABLE_DOCS` | `true` | Exposes `/api/docs` and OpenAPI JSON |
| `ALLOWED_ORIGINS` | `https://clipwell.net`, `https://www.clipwell.net` plus localhost dev origins | Comma-separated CORS origins; empty when same-origin |
| `TRUST_PROXY` | `false` | Trust `X-Forwarded-For`; only behind a proxy that overwrites it |
| `YTDLP_PATH` | `PATH` lookup | Explicit yt-dlp executable |
| `FFMPEG_LOCATION` | `PATH` lookup | Explicit ffmpeg executable or directory |
| `TEMP_DIR` | system temp / `clipwell-api` | Temporary media and job directories |
| `MAX_FILE_SIZE_MB` | `2000` | Finished-file ceiling (Twitch/Kick are exempt) |
| `MAX_DURATION_SECONDS` | `14400` | Four-hour source ceiling for most platforms |
| `UNLIMITED_PLATFORMS` | `kick,twitch` | Platforms exempt from the duration and file-size ceilings |
| `LONG_DOWNLOAD_TIMEOUT_SECONDS` | `86400` | Job timeout for unlimited-length platforms |
| `MAX_CONCURRENT_JOBS` | `2` | Active yt-dlp downloads |
| `MAX_PENDING_JOBS` | `20` | Queue ceiling |
| `MEDIA_TTL_SECONDS` | `1200` | Media-token lifetime |
| `DOWNLOAD_TTL_SECONDS` | `900` | Ready-file lifetime |
| `RATE_*_PER_MINUTE` | see `.env.example` | Per-IP request ceilings |

---

## API

All errors use:

```json
{
  "error": {
    "code": "platform_blocked",
    "message": "Client-safe explanation.",
    "retryAfterSeconds": 12,
    "platform": "youtube"
  }
}
```

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness plus yt-dlp/FFmpeg/transcription capability flags |
| `POST` | `/api/extract` | Validate a URL and return real metadata/options |
| `POST` | `/api/download` | Start a job from `mediaId` + server-issued `optionId` |
| `GET` | `/api/jobs/{jobId}` | Poll job status and progress |
| `GET` | `/api/jobs/{jobId}/file` | Download the finished temporary file |
| `POST` | `/api/media/{mediaId}/captions` | Fetch and convert one caption track |
| `POST` | `/api/media/{mediaId}/transcribe` | Start a local Whisper transcription |
| `GET` | `/api/transcriptions/{transcriptionId}` | Poll transcription progress and result |
| `GET` | `/api/transcriptions/{transcriptionId}/stream` | SSE stream of transcription progress |

The API does not accept arbitrary format selectors, output paths or yt-dlp arguments.

---

## Tests

The backend suite covers:

- URL normalization, allowlisting, SSRF attempts, platform mismatch, photo/profile rejection.
- Honest format construction, size estimates, original-quality marking, FFmpeg-unavailable behavior.
- VTT/SRT parsing, duplicate rolling-caption removal, SRT/text conversion.
- Timestamp formatting and the transcription progress/result workflow with a fake Whisper model.
- Full extract → download → poll → file flow with a fake yt-dlp executable.
- MP3 flow, captions flow, expiry, rate limiting, body limits, security headers and error envelopes.

```bash
cd backend
python -m pytest -q
```

No real network extraction is required for the suite. When testing manually against real platforms, use your own public test links and expect platform bot checks to appear from data-centre IPs.

---

## Docker deployment

1. Copy the environment file and set your real domain:

   ```bash
   cp .env.example .env
   ```

2. Edit `.env`:

   ```dotenv
   PUBLIC_SITE_URL=https://your-domain.example
   PUBLIC_API_BASE_URL=
   ALLOWED_ORIGINS=
   ENABLE_DOCS=false
   ```

3. Build and start:

   ```bash
   docker compose up -d --build
   ```

4. Put a TLS-terminating reverse proxy in front of port `8080` (Caddy, Traefik, another Nginx, or a cloud load balancer). The bundled Nginx proxies `/api/` to the backend container on the private Compose network.

5. Check:

   ```bash
   curl http://localhost:8080/api/health
   ```

To expose the API on a different origin instead of same-origin proxying, set `PUBLIC_API_BASE_URL` and `ALLOWED_ORIGINS` appropriately, then rebuild the frontend image.

### YouTube PO tokens

The backend uses the [bgutil PO-token provider](https://github.com/Brainicism/bgutil-ytdlp-pot-provider) to obtain a proof-of-origin token and VisitorData without cookies or accounts. There are two supported ways to run it:

- **Docker Compose:** the `pot-provider` service in `docker-compose.yml` runs the provider in its own container with `restart: unless-stopped` and a healthcheck. The backend talks to it at `http://pot-provider:4416`.
- **Single container or local dev:** the backend image bundles the provider and `entrypoint.sh` starts it on `127.0.0.1:4416` before Uvicorn. For a non-Docker local run, start it yourself:

```bash
# From the repository root, with Node.js 22 installed
cd backend/vendor/bgutil
npm ci --omit=dev
TOKEN_TTL_MINUTES=5 node build/main.js --host 127.0.0.1 --port 4416
```

On Windows PowerShell, prefix the environment variable instead:

```powershell
cd backend\vendor\bgutil
npm ci --omit=dev
$env:TOKEN_TTL_MINUTES="5"; node build/main.js --host 127.0.0.1 --port 4416
```

Tokens and VisitorData are cached by the provider for five minutes, so ordinary browsing does not mint a new token for every request. A proof-of-origin token makes datacenter traffic look more like a real browser session, but it does not bypass IP-based login walls. Clipwell does not attach cookies, accounts or sessions; if YouTube still returns a bot check after the token provider is healthy, the link cannot be read from this server.

The first token is expensive because the provider boots BotGuard lazily. On startup the backend therefore requests one throwaway token (`POT_WARMUP_ENABLED`, default `true`) and keeps retrying for a few seconds, so the first visitor does not pay that cost — or hit yt-dlp's 20-second provider timeout. It also points yt-dlp's bundled *script* token providers at a path that cannot exist: only the HTTP provider is supported, and disabling the script variants stops yt-dlp from spawning Deno to version-check them on every cold request.

Relevant settings:

```dotenv
POT_PROVIDER_URL=http://127.0.0.1:4416
POT_WARMUP_ENABLED=true
# Leave empty to use yt-dlp's own client order. Setting a single client such as
# web_safari can fail on videos that only expose formats to other clients.
YOUTUBE_PLAYER_CLIENT=
TOKEN_TTL_MINUTES=5
```

The empty `YOUTUBE_PLAYER_CLIENT` default lets yt-dlp choose its own client order, which returns the full format list in one request. Pinning a single client (for example `web_safari`) can make some videos fail with no playable formats and forces an expensive second fetch. If extraction or a download still returns no playable formats, the backend retries once with `mweb,tv,web_safari` automatically, so normal links stay fast. Check `/api/health` for `pot_provider`, `pot_provider_ready`, `node`, `deno` and `transcription` flags, and `/health/pot` (or `/api/health/pot`) for the provider liveness check.

### Download speed

Downloads fetch segmented streams in parallel and reuse the extraction result instead of fetching metadata twice:

```dotenv
DOWNLOAD_FRAGMENTS=16
HTTP_CHUNK_SIZE=10M
DOWNLOAD_BUFFER_SIZE=1M
```

`DOWNLOAD_FRAGMENTS=16` is a safe default. Raising it further can trigger platform throttling; lowering it helps on very small containers or unreliable networks. The backend writes the extracted format information to the job's private temp directory and passes it to yt-dlp with `--load-info-json`, so clicking download starts transferring bytes immediately.

### Transcription

Transcription uses `faster-whisper` on the server's CPU. The first request downloads the model from Hugging Face and caches it for later requests. No audio is sent to a third-party API.

```dotenv
TRANSCRIBE_ENABLED=true
WHISPER_MODEL=base
WHISPER_DEVICE=cpu
WHISPER_COMPUTE_TYPE=int8
WHISPER_CPU_THREADS=2
MAX_CONCURRENT_TRANSCRIPTIONS=1
MAX_PENDING_TRANSCRIPTIONS=4
TRANSCRIBE_MAX_DURATION_SECONDS=0
TRANSCRIBE_TIMEOUT_SECONDS=0
```

There is no source-length limit by default: `TRANSCRIBE_MAX_DURATION_SECONDS=0` and `TRANSCRIBE_TIMEOUT_SECONDS=0` mean any public video can be transcribed in full, including multi-hour streams. Set either to a positive number of seconds to re-enable a cap. Long jobs run one at a time and can take a while on CPU.

`base` is the safe default for a 512 MB container. Set `WHISPER_MODEL=small` (or larger) for better word accuracy when more RAM is available; timestamps are segment-level and remain aligned to the source audio either way.

### Why one worker?

Media tokens, download jobs and rate-limit counters live in process memory. Running multiple Uvicorn workers or multiple backend replicas would break status polling and make limits inconsistent. Run exactly one backend worker. To scale horizontally later, replace the in-memory `MediaStore`, `JobManager` and `SlidingWindowLimiter` with Redis/queue-backed implementations.

### Temp storage

`/tmp/clipwell-api` is mounted as a named volume. The API removes expired jobs every minute and clears orphaned job directories at startup. You can point `TEMP_DIR` at a dedicated disk or tmpfs if you prefer; size it for at least `MAX_CONCURRENT_JOBS × MAX_FILE_SIZE_MB` plus headroom.

---

### Render

`render.yaml` defines **both** services, so one Blueprint deploys the whole site:

| Service | Type | What it is |
| --- | --- | --- |
| `clipwell-api` | Docker web service (`starter`) | FastAPI + yt-dlp, health check `/api/health` |
| `clipwell-site` | Static site | Astro build served from Render's CDN |

Steps:

1. Push the repository to GitHub.
2. Render → **New → Blueprint** → select the repository. If a service named `clipwell-api` already exists, keep the name identical so the Blueprint adopts it instead of creating a second one.
3. When prompted, enter `PUBLIC_API_BASE_URL` for `clipwell-site` — the public URL of `clipwell-api` (e.g. `https://clipwell-api-xxxx.onrender.com`). If you are not prompted, set it under the site service's **Environment** tab and redeploy.
4. Wait for `clipwell-api` to report healthy, then open the site URL and confirm a download works.

Notes:

- The API container binds to `${PORT:-8000}`, so Render's injected `PORT` (default `10000`) is honoured while local Docker Compose keeps `8000`.
- The site's build **fails on purpose** if `PUBLIC_API_BASE_URL` is empty or lacks a scheme, because a static site cannot proxy `/api` itself.
- `ALLOWED_ORIGINS` already contains `https://clipwell.net` and `https://www.clipwell.net`. To test before the DNS is pointed at Render, also append the site's `onrender.com` origin to that variable on `clipwell-api` and redeploy.
- Static site environment variables are **build-time only**: after changing one, redeploy (which rebuilds) for it to take effect.
- The bundled Nginx (`frontend/nginx.conf`, `docker-compose.yml`) is the alternative same-origin deployment; it is not used by the Render static site.

### Railway

Railway can build from `backend/Dockerfile` using `backend/railway.json`. Create a service from the `backend` directory, set the environment variables from `backend/.env.example`, and keep the deployment to a single replica. The health check is configured for `/api/health`.

---

## Pre-launch checklist

This repository is complete code, but a public deployment still needs operator-specific decisions:

- [ ] Point `clipwell.net` DNS at the deployment (the domain is registered; add A/CNAME records and enable HTTPS), and create the `@clipwell.net` mailboxes used in `frontend/src/data/site.ts`.
- [ ] Replace the legal name `Clipwell` if it is not your registered business name.
- [ ] Register a **DMCA designated agent** with the U.S. Copyright Office and update the DMCA page with the registration details and postal address.
- [ ] Have a qualified lawyer review the Privacy Policy, Terms, Copyright Policy, DMCA Policy and Disclaimer for your jurisdiction and business structure.
- [ ] Set the governing-law jurisdiction in the Terms; the current text intentionally leaves it generic.
- [ ] Confirm data-retention language matches your actual `TEMP_DIR`, logs and proxy configuration.
- [ ] Set `PUBLIC_API_BASE_URL` to the API's public URL when the frontend is not same-origin, confirm `ALLOWED_ORIGINS` covers `https://clipwell.net`, set `ENABLE_DOCS=false`, and use a real TLS reverse proxy.
- [ ] Configure log retention. Application logs contain request paths and sanitized yt-dlp error tails, not media URLs from request bodies.
- [ ] Review platform terms and local copyright rules. Clipwell is a utility, not a licence to redistribute media.
- [ ] Add a license file if you plan to distribute the code.

The current legal pages are written as a serious starting point, not as jurisdiction-specific legal advice.

---

## Security model

- **Domain allowlist:** only the seven platform host families are accepted. Subdomain matching is boundary-aware, so `instagram.com.evil.example` is rejected.
- **No arbitrary URLs:** the backend re-validates every submitted URL before invoking yt-dlp. Private IPs, unusual ports, credentials in URLs, non-HTTP schemes, profiles and playlist pages are rejected.
- **No shell:** yt-dlp is invoked with `asyncio.create_subprocess_exec` and an argument list. URLs are passed as data, never interpolated into a shell string.
- **No credentials:** the service never accepts cookies, sessions, passwords or DRM keys, and does not attempt access-control bypasses.
- **Opaque formats:** the browser sends only a media token and option ID. Selectors remain server-side.
- **Limits:** request body, source duration, output file size, extraction time, download time, concurrency and per-IP rates are all bounded. Twitch and Kick are exempt from the duration and file-size ceilings so long VODs and clips can be saved.
- **Temp lifecycle:** job directories are removed on failure, after file expiry, and at startup when orphaned. Paths are checked to remain inside the job directory.
- **Response hardening:** `nosniff`, frame denial, referrer policy, permissions policy, no-store API caching and production HSTS are applied by middleware. Nginx adds a CSP and its own headers.
- **Error hygiene:** raw yt-dlp stderr, internal paths and stack traces are logged server-side but never returned to the browser.

---

## Known limitations

- Platform bot checks, geo-blocks, login walls and breakage are outside the application's control. Clear errors are returned; no bypass is attempted. A deploy host's IP is the usual cause: if a link works from your own machine but returns `platform_blocked` from the server, set `YOUTUBE_PLAYER_CLIENT=web` first (the client PO tokens are minted for) and then `PROXY_URL` to an egress proxy with a clean IP. See the comments in `render.yaml`.
- Some platforms refuse plain HTTP clients outright. TikTok's extractor asks yt-dlp to impersonate a browser on every request, which requires the `curl-cffi` library; without it TikTok answers with an empty page and the link is reported as unavailable. `curl-cffi` is pinned in `backend/requirements.txt` — removing it breaks TikTok on every host, not just on a deploy host. If TikTok still fails after that, the remaining cause is the server's IP reputation and the answer is `PROXY_URL`.
- Live streams are rejected because the service saves completed files, not live broadcasts. Replays and VODs are supported.
- Some platforms expose no separate audio stream, so audio-only options are absent by design.
- Caption quality and availability come from the platform. Auto-generated tracks can contain recognition errors.
- The in-memory job system is intentionally single-instance. A restart invalidates active jobs and media tokens.
- Rate limiting uses client IPs. Behind a proxy, configure trusted forwarded headers carefully.
- The download endpoint streams a completed temp file; it does not support resumable range downloads beyond what your reverse proxy/Starlette provides.
