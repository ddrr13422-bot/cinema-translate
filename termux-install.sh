#!/data/data/com.termux/files/usr/bin/bash
# Cinema Translate - Termux installer (runs the whole site ON your phone)
# Fixed for proot-distro v5: use  proot-distro login ubuntu -- <command>
set -e
echo "=== Cinema Translate: installing on your phone ==="
pkg update -y
pkg install -y curl git unzip proot-distro

cd ~
if [ ! -d cinema-translate-main ]; then
  echo "Downloading Cinema Translate files from GitHub..."
  curl -L -o cinema.zip https://github.com/ddrr13422-bot/cinema-translate/archive/refs/heads/main.zip
  unzip -o cinema.zip
  rm -f cinema.zip
fi

# Install Ubuntu only if it is not there yet (works on proot-distro v4 and v5)
if ! proot-distro login ubuntu -- true >/dev/null 2>&1; then
  echo "Installing Ubuntu inside Termux (one time, ~200MB)..."
  proot-distro install ubuntu
fi

# Ubuntu-side setup script (kept in a file to avoid quoting problems)
cat > ~/ubuntu-setup.sh <<'EOS'
#!/bin/bash
set -e
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y python3 python3-pip ffmpeg ca-certificates
pip3 install --break-system-packages faster-whisper yt-dlp curl_cffi imageio-ffmpeg sentencepiece numpy
cd /data/data/com.termux/files/home/cinema-translate-main && mkdir -p data/uploads data/renders
echo UBUNTU-READY
EOS

echo "Installing Python + ffmpeg + transcription inside Ubuntu (this takes a few minutes)..."
proot-distro login ubuntu -- bash /data/data/com.termux/files/home/ubuntu-setup.sh

cat > ~/cinema <<'EOF'
#!/data/data/com.termux/files/usr/bin/bash
cd ~/cinema-translate-main
echo "Cinema Translate running at http://127.0.0.1:8000  (Ctrl+C to stop)"
exec proot-distro login ubuntu --work-dir /data/data/com.termux/files/home/cinema-translate-main --env WHISPER_MODEL=tiny -- python3 server.py
EOF
chmod +x ~/cinema
echo ""
echo "DONE! To start the site any time, type in Termux:"
echo "   ~/cinema"
echo "Then open in your browser:  http://127.0.0.1:8000"
echo "Tip: turn OFF battery optimization for Termux in Android settings so it does not sleep."
