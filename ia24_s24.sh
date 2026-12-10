#!/data/data/com.termux/files/usr/bin/bash
IA24_PASS="1776"
PORT=8080
CF_PID=""
WEB_PID=""
CF_LOG="$PREFIX/tmp/cf_tunnel.log"
WEB_DIR="$PREFIX/tmp/ia24_web"
URL_FILE="$PREFIX/tmp/ia24_live.url"
TICKETS_FILE="$HOME/CLIENTS_TICKETS.log"

cleanup() {
    kill -TERM "$CF_PID" "$WEB_PID" 2>/dev/null
    pkill -f cloudflared 2>/dev/null
    pkill -f "localhost.run" 2>/dev/null
    pkill -f "ia24_server.py" 2>/dev/null
    rm -rf "$WEB_DIR" "$CF_LOG" "$URL_FILE"
    echo "[LOG] Session NetSecurePro IA24 fermee."
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

clear
echo "=== NETSECUREPRO IA24 - NOEUD S24 ==="
[ -f ~/unlock.sh ] && echo "unlock_ai" | bash ~/unlock.sh | tail -n 1
SCRIPT_HASH=$(sha256sum "$0" | awk '{print $1}' | cut -c 1-20)
mkdir -p "$WEB_DIR"
cat << 'PY' > "$WEB_DIR/ia24_server.py"
import http.server, socketserver, json, subprocess, os, time, sys, hashlib, datetime
PORT, PASS, URL_FILE, TICKETS_FILE, HASH = int(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5]
START, CWD = time.time(), os.path.expanduser("~")

HTML = """<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>NetSecurePro IA24</title><style>
body{background:#030703;color:#00ff41;font-family:monospace;padding:10px;margin:0}
.box{border:1px solid #00ff41;padding:12px;border-radius:6px;max-width:650px;margin:0 auto 10px;background:#071007}
input,textarea,select,button{width:100%;background:#000;color:#00ff41;border:1px solid #00ff41;padding:8px;margin-bottom:6px;font-family:monospace;box-sizing:border-box}
button{background:#002b0b;font-weight:bold;cursor:pointer} .cyan{border-color:#00ffff;color:#00ffff}
pre{background:#000;border:1px solid #004411;padding:8px;white-space:pre-wrap;word-break:break-word;max-height:250px;overflow:auto}
</style></head><body>
<div class="box"><b>NETSECUREPRO IA INNOVATION [IA24-S24]</b> <button class="cyan" style="width:auto;float:right" onclick="let a=document.getElementById('adm');a.style.display=a.style.display=='block'?'none':'block'">[ADMIN]</button>
<div style="font-size:0.8em;color:#88ffcc;margin-top:8px">Auteur: Zoubirou Mohammed Ilyes | ORCID: 0009-0007-7571-3178<br>Montreal, QC | Zero-Cloud / Zero-API | SHA256: <span id="h">--</span><br>RAM: <span id="r">--</span> | Uptime: <span id="u">--</span></div></div>

<div class="box"><b>SERVICE CLIENTS & ASSISTANCE CERTIFIEE</b>
<input id="cn" placeholder="Nom / Entreprise"><input id="cc" placeholder="Email / Telephone">
<select id="ct"><option>DEMO-IA24</option><option>AUDIT-SEC</option><option>SUPPORT</option></select>
<textarea id="cm" rows="2" placeholder="Votre demande..."></textarea>
<button class="cyan" onclick="tk()">ENVOYER TICKET CERTIFIE SHA-256</button><pre id="to" style="display:none"></pre></div>

<div class="box" id="adm" style="display:none"><b>CONSOLE ADMIN (CODE: 2009)</b>
<div style="font-size:0.8em;color:#00ffff;margin-bottom:6px">Live: <span id="lu">--</span></div>
<input type="password" id="pw" placeholder="Mot de passe (2009)">
<button class="cyan" onclick="ex('cat ~/CLIENTS_TICKETS.log 2>/dev/null || echo Aucun ticket')">📩 VOIR TICKETS CLIENTS</button>
<button onclick="ex('python3 ~/netsecurepro_ia22_sovereign_v37.py')">▶ netsecurepro_ia22_sovereign_v37.py</button>
<button onclick="ex('ls -la')">📂 LISTER FICHIERS</button>
<button class="cyan" onclick="ex('mkdir -p /sdcard/Download/IA24_BACKUP && for f in ~/ia24_s24.sh ~/CLIENTS_TICKETS.log ~/netsecurepro_ia22_sovereign_v37.py ~/unlock.sh; do [ -f "$f" ] && cp "$f" /sdcard/Download/IA24_BACKUP/; done; echo SAVE UP OK')">💾 SAVE UP</button>
<input id="cm2" placeholder="Commande shell..." onkeydown="if(event.key=='Enter')ex()"><button onclick="ex()">EXECUTER</button>
<pre id="ao">Pret.</pre></div>

<script>
async function st(){try{let d=await(await fetch('/api/stats')).json();document.getElementById('r').innerText=d.ram;document.getElementById('u').innerText=d.up;document.getElementById('h').innerText=d.hash;document.getElementById('lu').innerText=d.url}catch(e){}}
async function tk(){let n=cn.value,c=cc.value,t=ct.value,m=cm.value;if(!n||!c||!m)return;to.style.display='block';let d=await(await fetch('/api/tk',{method:'POST',body:JSON.stringify({n,c,t,m})})).json();to.innerText=d.res;cm.value=''}
async function ex(p){let c=p||cm2.value;if(!c)return;if(!p)cm2.value='';ao.innerText='...';let d=await(await fetch('/api/ex',{method:'POST',body:JSON.stringify({pw:pw.value,c})})).json();ao.innerText=d.res}
setInterval(st,3000);st();
</script></body></html>"""

class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        self.send_response(200)
        if self.path=='/api/stats':
            mem={l.split(':')[0]:int(l.split(':')[1].split()[0]) for l in open('/proc/meminfo') if ':' in l}
            ram=f"{(mem['MemTotal']-mem['MemAvailable'])//1024}/{mem['MemTotal']//1024}MB"
            s=int(time.time()-START)
            url=open(URL_FILE).read().strip() if os.path.exists(URL_FILE) else "..."
            self.send_header('Content-Type','application/json');self.end_headers()
            self.wfile.write(json.dumps({'ram':ram,'up':f"{s//3600:02d}:{(s%3600)//60:02d}:{s%60:02d}",'hash':HASH,'url':url}).encode())
        else:
            self.send_header('Content-Type','text/html;charset=utf-8');self.end_headers()
            self.wfile.write(HTML.encode())
    def do_POST(self):
        global CWD
        d=json.loads(self.rfile.read(int(self.headers.get('Content-Length',0))))
        if self.path=='/api/tk':
            ts=datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
            sig=hashlib.sha256(f"{ts}{d['n']}{d['m']}".encode()).hexdigest()[:12].upper()
            open(TICKETS_FILE,'a').write(f"[{ts}] NSP-{sig} | {d['n']} ({d['c']}) [{d['t']}]: {d['m']}\n")
            res=f"✅ TICKET CERTIFIE NSP-{sig}\nDate: {ts} | NetSecurePro IA"
        else:
            if d.get('pw')!=PASS: res="[REFUSE] Code 2009 requis."
            else:
                try: res=subprocess.check_output(d['c'],shell=True,cwd=CWD,stderr=subprocess.STDOUT,timeout=20).decode() or "[OK]"
                except Exception as e: res=str(e)
        self.send_response(200);self.send_header('Content-Type','application/json');self.end_headers()
        self.wfile.write(json.dumps({'res':res}).encode())

socketserver.TCPServer.allow_reuse_address=True
socketserver.TCPServer(("127.0.0.1",PORT),H).serve_forever()
PY

python3 "$WEB_DIR/ia24_server.py" "$PORT" "$IA24_PASS" "$URL_FILE" "$TICKETS_FILE" "$SCRIPT_HASH" >/dev/null 2>&1 &
WEB_PID=$!
sleep 1

cloudflared tunnel --no-autoupdate --url "http://127.0.0.1:$PORT" >"$CF_LOG" 2>&1 &
CF_PID=$!
URL=""
for i in {1..6}; do
    URL=$(grep -oE 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$CF_LOG" | head -n 1)
    [ -n "$URL" ] && break
    grep -q "429" "$CF_LOG" && break
    sleep 1
done
if [ -z "$URL" ]; then
    kill -9 "$CF_PID" 2>/dev/null
    ssh -o StrictHostKeyChecking=no -R 80:127.0.0.1:$PORT nokey@localhost.run >"$CF_LOG" 2>&1 &
    CF_PID=$!
    for i in {1..8}; do
        URL=$(grep -oE 'https://[a-zA-Z0-9-]+\.lhr\.life' "$CF_LOG" | head -n 1)
        [ -n "$URL" ] && break
        sleep 1
    done
fi
[ -z "$URL" ] && URL="http://127.0.0.1:$PORT"
echo "$URL" > "$URL_FILE"
echo "URL LIVE : $URL"
read -n 1 -s -r -p "Appuyez sur une touche pour fermer..."
cleanup