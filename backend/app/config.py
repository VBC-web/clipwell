from __future__ import annotations

import tempfile
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "Clipwell API"
    environment: str = "development"
    log_level: str = "INFO"
    enable_docs: bool = True
    trust_proxy: bool = False

    # CORS origins. The production site is included by default so a bare deploy
    # works before any dashboard configuration; local dev origins are kept for
    # `npm run dev`.
    allowed_origins: str = (
        "https://clipwell.net,https://www.clipwell.net,"
        "http://localhost:4321,http://127.0.0.1:4321"
    )
    # Origins that are allowed no matter what ALLOWED_ORIGINS says. A stale
    # dashboard value (or an empty one) must never break downloads on the live
    # site; ALLOWED_ORIGINS only ever adds origins, e.g. a preview host.
    site_origins: str = "https://clipwell.net,https://www.clipwell.net"

    ytdlp_path: str | None = None
    ffmpeg_location: str | None = None
    temp_dir: str | None = None
    cookies_file: str | None = None
    pot_provider_url: str | None = None
    # Generate one token at startup so the first visitor does not wait for
    # BotGuard to boot inside the provider.
    pot_warmup_enabled: bool = False
    # Player clients in priority order. Empty means "use yt-dlp's own default
    # order", which is both faster and more complete than forcing a single
    # client: some videos return no playable formats for web_safari and have to
    # be re-fetched with the fallback list.
    youtube_player_client: str = ""
    http_proxy: str | None = None
    proxy_url: str | None = None
    use_js_runtime: bool = True
    remote_components: str | None = "ejs:github"
    force_ipv4: bool = False
    auto_update_ytdlp: bool = False
    # TikTok fast resolver: direct page scrape + tikwm API fallback.
    # Provider modes: race (default), fallback, direct, tikwm.
    tiktok_provider: str = "race"
    tikwm_api_base_url: str = "https://www.tikwm.com/api/"
    tiktok_direct_connect_timeout_seconds: int = 5
    tiktok_direct_read_timeout_seconds: int = 10
    tikwm_timeout_seconds: int = 15

    extract_timeout_seconds: int = 60
    caption_timeout_seconds: int = 75
    job_timeout_seconds: int = 1800
    # 0 means no limit: any public video can be transcribed in full.
    transcribe_timeout_seconds: int = 0
    transcribe_max_duration_seconds: int = 0
    socket_timeout_seconds: int = 20
    # Download tuning. More fragments raise throughput on segmented YouTube
    # streams; 16 is a safe default that avoids aggressive throttling.
    download_fragments: int = 16
    http_chunk_size: str = "10M"
    download_buffer_size: str = "1M"
    max_duration_seconds: int = 14_400
    max_file_size_mb: int = 2000
    # Twitch and Kick VODs frequently run for many hours. Those platforms skip
    # the general duration/file-size ceilings and get a much longer job timeout
    # so any public replay or clip can be saved.
    unlimited_platforms: str = "kick,twitch"
    long_download_timeout_seconds: int = 86_400
    media_ttl_seconds: int = 1200
    extract_cache_ttl_seconds: int = 300
    download_ttl_seconds: int = 900
    caption_ttl_seconds: int = 900

    # Local speech-to-text. No paid API is used; the model is downloaded once
    # and cached. "base" is the safest default for small containers; set
    # WHISPER_MODEL=small (or medium) for higher accuracy when RAM allows.
    transcribe_enabled: bool = True
    whisper_model: str = "base"
    whisper_device: str = "cpu"
    whisper_compute_type: str = "int8"
    whisper_cpu_threads: int = 2
    whisper_model_dir: str | None = None
    transcribe_ttl_seconds: int = 3600

    max_concurrent_jobs: int = 2
    max_pending_jobs: int = 20
    max_concurrent_transcriptions: int = 1
    max_pending_transcriptions: int = 4
    max_media_records: int = 500
    max_request_body_bytes: int = 65536
    max_caption_bytes: int = 2_000_000
    max_description_chars: int = 50_000

    rate_extract_per_minute: int = 12
    rate_download_per_minute: int = 6
    rate_status_per_minute: int = 180
    rate_caption_per_minute: int = 10
    rate_transcribe_per_minute: int = 3
    rate_file_per_minute: int = 30

    @property
    def origins(self) -> list[str]:
        configured = [
            origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()
        ]
        always = [origin.strip() for origin in self.site_origins.split(",") if origin.strip()]
        # dict.fromkeys keeps the configured order and drops duplicates.
        return list(dict.fromkeys([*configured, *always]))

    @property
    def temp_path(self) -> Path:
        if self.temp_dir:
            return Path(self.temp_dir).expanduser().resolve()
        return (Path(tempfile.gettempdir()) / "clipwell-api").resolve()

    @property
    def max_file_size_bytes(self) -> int:
        return self.max_file_size_mb * 1024 * 1024

    @property
    def unlimited_platform_names(self) -> set[str]:
        return {
            part.strip().lower()
            for part in self.unlimited_platforms.split(",")
            if part.strip()
        }


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
