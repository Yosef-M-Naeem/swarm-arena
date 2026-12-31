#!/usr/bin/env bash
# Starts plus/app/dist/SwarmArena.apk (a DEBUG=1 build) on a running emulator: upright, on its side, a match, the back button. Pictures and the log go to out/.
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); P=io.github.yosefmnaeem.swarmarena; mkdir -p out
trap 'echo "--- log"; adb logcat -d | grep -iE "swarmarena|AndroidRuntime|F DEBUG|chromium|lowmemory|lmkd|libc    " | grep -v "^PIC" | cut -c1-260 | grep -vE 'AppsFilter|Access denied|BroadcastQueue|dexopt|DexInv' | tail -25; grep -E "MemFree|MemAvail" <(adb shell cat /proc/meminfo)' EXIT
pic(){ python3 -c "import sys,io,base64;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGB');i.thumbnail((700,700));b=io.BytesIO();i.save(b,'JPEG',quality=55);print('PIC',sys.argv[2],base64.b64encode(b.getvalue()).decode())" "out/$1.png" "$1" || true; } # also in the log, small
shot(){ for i in 1 2 3 4 5; do adb exec-out screencap -p > "out/$1.png" && [ -s "out/$1.png" ] && { pic "$1"; return; }; sleep 3; adb wait-for-device; done; }
for i in $(seq 30); do [ -n "$(adb shell pidof com.google.android.gms.persistent)" ] && break; sleep 2; done
adb install -r "$here/../dist/SwarmArena.apk"; adb logcat -c
adb shell wm size 540x1200; adb shell wm density 210 # no graphics card there: fewer pixels
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 0
adb shell am start -W -n $P/.Main; sleep 15
# right after the first start the system restarts its own services and takes every app with it that uses them: start again then
for i in 1 2 3; do [ -n "$(adb shell pidof $P)" ] || { echo 'started again'; adb shell am start -W -n $P/.Main; sleep 15; }; done; sleep 10; shot home
if [ "${OLD:-}" = 1 ]; then adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml | grep -o 'One update needed'; exit; fi # Android 11 as it was shipped: the page engine is too old, the app must say so
adb forward tcp:9333 "localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r')"
js(){ node "$here/js.mjs" "$1"; }
js 'JSON.stringify({w:innerWidth,h:innerHeight,ua:navigator.userAgent.slice(-60),gl:!!view?.ready?.(),hidden:$("getExe").hidden,secure:isSecureContext})'
js '$("go").click();1'; sleep 3; js 'document.querySelector("[data-l=go]").click();1'; sleep 20; shot upright
js 'JSON.stringify({playing,deck:DECK.on,up:DECK.up,W,H,clock,balls:room.balls.length,ready:view.ready()})' | tee out/up.txt; grep -q '"playing":true,"deck":true,"up":true' out/up.txt
adb shell settings put system user_rotation 1; sleep 8; shot side
js 'JSON.stringify({playing,deck:DECK.on,up:DECK.up,W,H,clock})' | tee out/side.txt; grep -q '"up":false' out/side.txt
# a real finger on the stick, then the back button (pause) and back to the home screen of the phone and into the game again
js 'window.u0=room.P[0].u;1'; read -r w h < <(js 'innerWidth+" "+innerHeight'); s=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1); k=$(python3 -c "print(max(map(int,'$s'.split('x')))/$w)")
pt(){ python3 -c "print(int($1*$k))"; }
adb shell input swipe "$(pt 70)" "$(pt $((h-70)))" "$(pt 125)" "$(pt $((h-70)))" 1500; js '"moved "+(room.P[0].u-u0).toFixed(0)' | tee out/move.txt
adb shell input keyevent 4; sleep 2; js 'JSON.stringify({paused})' | tee out/back.txt; grep -q '"paused":true' out/back.txt; shot pause
adb shell input keyevent 3; sleep 3; adb shell am start -W -n $P/.Main; sleep 4; js 'JSON.stringify({again:playing,paused})'
js 'new Promise(r=>{const s=document.createElement("script");s.src="peerjs.min.js";s.onload=()=>r("peerjs "+typeof Peer);s.onerror=()=>r("peerjs FAILED");document.head.append(s)})' | tee out/peer.txt; grep -q function out/peer.txt
adb logcat -d -s SwarmArena:* AndroidRuntime:E > out/log.txt; cat out/log.txt | tail -30; ! grep -q 'FATAL EXCEPTION' out/log.txt
