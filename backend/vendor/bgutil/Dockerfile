# Standalone bgutil PO-token provider for yt-dlp.
#
# Run this as its own service (see docker-compose.yml). The backend talks to it
# over HTTP through POT_PROVIDER_URL.
FROM node:22-bookworm-slim

# Native libraries used by the canvas dependency of bgutils-js.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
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

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY build ./build
COPY LICENSE README.md ./

ENV NODE_ENV=production \
    TOKEN_TTL_MINUTES=5

EXPOSE 4416

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:4416/ping').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

USER node

CMD ["node", "build/main.js", "--host", "0.0.0.0", "--port", "4416"]
