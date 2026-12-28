set -x; cd "$(dirname "$0")"; mkdir -p sortie; python3 serveur.py & sleep 2
U=$(xcrun simctl list devices available | grep -E 'iPhone (15|16|17)( Pro)? \(' | head -1 | grep -oE '[0-9A-F-]{36}'); xcrun simctl list devices available | grep $U > sortie/appareil.txt; xcrun simctl boot $U; xcrun simctl bootstatus $U -b; sleep 15
xcrun simctl openurl $U 'http://127.0.0.1:8123/'; sleep 25; xcrun simctl io $U screenshot sortie/00-installer.png
xcrun simctl openurl $U 'http://127.0.0.1:8123/?app&auto'; vu=0
for i in $(seq 1 900); do n=$(grep -c 'etape:' rapport.jsonl 2>/dev/null || echo 0); if [ "$n" -gt "$vu" ]; then sleep 1.2; k=$(grep 'etape:' rapport.jsonl | tail -1 | sed 's/.*etape:\([a-z]*\).*/\1/'); xcrun simctl io $U screenshot sortie/$(printf %02d $n)-$k.png; vu=$n; fi; grep -q '"FIN"' rapport.jsonl 2>/dev/null && break; sleep 0.4; done
cp rapport.jsonl sortie/ 2>/dev/null; true
