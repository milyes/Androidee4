#!/data/data/com.termux/files/usr/bin/bash
echo "🎥 [NetSecurePro IA] Chargement IA22 Video Launcher..."

FLUX=$(jq -r '.flux' config.json)

if [[ "$FLUX" == "youtube" ]]; then
  am start -a android.intent.action.VIEW -d "$(jq -r '.youtube_url' config.json)"

elif [[ "$FLUX" == "peertube" ]]; then
  am start -a android.intent.action.VIEW -d "$(jq -r '.peertube_url' config.json)"

elif [[ "$FLUX" == "ipcam" ]]; then
  IP_URL=$(jq -r '.ipcam_url' config.json)
  echo "📡 Ouverture Flux IP : $IP_URL"
  am start -a android.intent.action.VIEW -d "$IP_URL" -t "video/*"

elif [[ "$FLUX" == "ui" ]]; then
  PORT=$(jq -r '.local_ui_port // 8090' config.json)
  pkill -f "http.server $PORT" 2>/dev/null
  python3 -m http.server "$PORT" >/dev/null 2>&1 &
  sleep 1
  echo "🖥️ Ouverture Interface IA22 Vision : http://127.0.0.1:$PORT/index.html"
  am start -a android.intent.action.VIEW -d "http://127.0.0.1:$PORT/index.html"

else
  echo "⚠️ Flux non reconnu ou vide"
fi