FROM python:3.12-slim

WORKDIR /app
COPY . /app

# Arabic font for burned-in subtitles (libass renders with Noto Sans Arabic).
RUN apt-get update && apt-get install -y --no-install-recommends fonts-noto-core curl unzip git && rm -rf /var/lib/apt/lists/*

# Deno JS runtime: required by yt-dlp (2026) to solve YouTube challenges.
RUN curl -fsSL https://github.com/denoland/deno/releases/latest/download/deno-x86_64-unknown-linux-gnu.zip -o /tmp/deno.zip && \
    unzip -o /tmp/deno.zip -d /usr/local/bin && rm /tmp/deno.zip && deno --version | head -1

# bgutil POT provider server (optional YouTube fallback, spawned by server.py on demand)
RUN git clone --depth 1 --branch 2.0.2 https://github.com/Brainicism/bgutil-ytdlp-pot-provider /opt/bgutil \
    && cd /opt/bgutil/server && deno install --allow-scripts=npm:canvas --frozen

# Speech-to-text (faster-whisper) + local Argos translation fallback + yt-dlp/curl_cffi.
RUN pip install --no-cache-dir faster-whisper sentencepiece numpy imageio-ffmpeg yt-dlp curl_cffi bgutil-ytdlp-pot-provider==2.0.2

RUN mkdir -p /app/data/uploads /app/data/renders && \
    useradd -m -u 1000 user && \
    chown -R user:user /app

ENV CT_DB_PATH=/app/data/app.db \
    WHISPER_MODEL=tiny \
    RENDER_PRESET=veryfast \
    PYTHONUNBUFFERED=1 \
    HOME=/home/user

EXPOSE 7860
USER user

CMD ["python3", "server.py"]
