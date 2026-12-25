#!/data/data/com.termux/files/usr/bin/bash
# Cinema Translate - Termux installer (runs the whole site ON your phone)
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

if [ ! -d /data/data/com.termux/files/usr/var/lib/proot-distro/installed-rootfs/ubuntu ]; then
  echo "Installing Ubuntu inside Termux (one time, ~200MB)..."
  proot-distro install ubuntu
fi

echo "Installing Python + ffmpeg + transcription inside Ubuntu..."
proot-distro login ubuntu --bash -c '
apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y python3 python3-pip ffmpeg ca-certificates
pip3 install --break-system-packages faster-whisper yt-dlp curl_cffi imageio-ffmpeg sentencepiece numpy
cd /data/data/com.termux/files/home/cinema-translate-main && mkdir -p data/uploads data/renders
echo UBUNTU-READY
'

cat > ~/cinema <<'EOF'
#!/data/data/com.termux/files/usr/bin/bash
cd ~/cinema-translate-main
echo "Cinema Translate running at http://127.0.0.1:8000  (Ctrl+C to stop)"
exec proot-distro login ubuntu --bash -c 'cd /data/data/com.termux/files/home/cinema-translate-main && WHISPER_MODEL=tiny python3 server.py'
EOF
chmod +x ~/cinema
echo ""
echo "DONE! To start the site any time, type in Termux:"
echo "   ~/cinema"
echo "Then open in your browser:  http://127.0.0.1:8000"
echo "Tip: turn OFF battery optimization for Termux in Android settings so it does not sleep."
