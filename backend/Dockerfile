# syntax=docker/dockerfile:1

# Build the bundled bgutil PO-token provider (Node.js) in a separate stage so
# TypeScript-free compiled output ships with production dependencies only.
FROM node:22-bookworm-slim AS bgutil
WORKDIR /opt/bgutil
COPY vendor/bgutil/package.json vendor/bgutil/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    DENO_INSTALL=/opt/deno \
    PATH=/opt/deno/bin:$PATH

# System deps: ffmpeg (media), ca-certs (TLS), curl/unzip (Deno installer) and
# the native libraries node-canvas (used by bgutil) links against.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ffmpeg \
        ca-certificates \
        curl \
        unzip \
        libatomic1 \
        libcairo2 \
        libfontconfig1 \
        libgif7 \
        libjpeg62-turbo \
        libpango-1.0-0 \
        libpangocairo-1.0-0 \
        libpixman-1-0 \
        librsvg2-2 \
    && rm -rf /var/lib/apt/lists/*

# Install Deno (JS runtime for yt-dlp EJS components). Pinned-ish via install.sh.
RUN curl -fsSL https://deno.land/install.sh | sh \
    && /opt/deno/bin/deno --version

# Node.js runtime for the bundled bgutil POT provider.
COPY --from=node:22-bookworm-slim /usr/local/bin/node /usr/local/bin/node

WORKDIR /app

COPY requirements.txt ./
RUN python -m pip install --no-cache-dir -r requirements.txt

# Bundled PO-token provider: compiled server + production node_modules.
COPY --from=bgutil /opt/bgutil/node_modules /opt/bgutil/node_modules
COPY vendor/bgutil/build /opt/bgutil/build
COPY vendor/bgutil/package.json /opt/bgutil/package.json
COPY vendor/bgutil/LICENSE /opt/bgutil/LICENSE
COPY vendor/bgutil/README.md /opt/bgutil/README.md

# Install yt-dlp EJS remote components at build time is not possible (runtime fetch),
# but Deno must be on PATH for yt-dlp to detect it.
COPY app ./app
COPY entrypoint.sh /app/entrypoint.sh

RUN chmod +x /app/entrypoint.sh \
    && useradd --system --uid 10001 --create-home clipwell \
    && mkdir -p /tmp/clipwell-api \
    && chown -R clipwell:clipwell /tmp/clipwell-api /opt/deno /opt/bgutil

USER clipwell

ENV ENVIRONMENT=production \
    ENABLE_DOCS=false \
    TEMP_DIR=/tmp/clipwell-api \
    USE_JS_RUNTIME=true \
    REMOTE_COMPONENTS=ejs:github \
    POT_PROVIDER_URL=http://127.0.0.1:4416

EXPOSE 8000

# Render injects PORT (default 10000) and routes health checks to it; local
# Docker Compose sets nothing and keeps the historical 8000.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import os,urllib.request; p=os.environ.get('PORT') or '8000'; urllib.request.urlopen('http://127.0.0.1:%s/api/health' % p, timeout=4).read()"

# One worker is deliberate: jobs, media tokens and rate limits live in memory.
ENTRYPOINT ["/app/entrypoint.sh"]
CMD exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}" --workers 1 --proxy-headers --forwarded-allow-ips "*" --no-server-header --log-level info
