# Cinema Translate | سينما الترجمة

AI-powered film subtitle translation, Whisper transcription and burned-in subtitle rendering.
Supports YouTube, Facebook and anime-streaming URLs, chunked uploads up to 4GB, and SRT/VTT/ASS exports.

## Run locally
```bash
pip install faster-whisper yt-dlp curl_cffi imageio-ffmpeg sentencepiece numpy
PORT=8000 python3 server.py
```
Open http://localhost:8000

## Deploy (Docker)
```bash
docker build -t cinema-translate .
docker run -p 8000:8000 cinema-translate
```
