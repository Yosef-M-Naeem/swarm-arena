#!/usr/bin/env bash
# Starts plus/app/dist/SwarmArena.apk (a DEBUG=1 build) on a running emulator: upright, on its side, a match, the back button. Pictures and the log go to out/.
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); P=io.github.yosefmnaeem.swarmarena; mkdir -p out
bye(){ echo '--- log'; adb logcat -d | grep -E 'swarmarena|AndroidRuntime|F DEBUG|SwarmArena|chromium|lmkd' | grep -vE '^PIC|AppsFilter|Access denied|BroadcastQueue|dexopt|DexInv|WindowManager' | cut -c1-260 | tail -25 || true; }
trap bye EXIT
pic(){ python3 -c "import sys,io,base64;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGB');i.thumbnail((700,700));b=io.BytesIO();i.save(b,'JPEG',quality=55);print('PIC',sys.argv[2],base64.b64encode(b.getvalue()).decode())" "out/$1.png" "$1" || true; } # also in the log, small
shot(){ for i in 1 2 3 4 5; do adb exec-out screencap -p > "out/$1.png" && [ -s "out/$1.png" ] && { pic "$1"; return; }; sleep 3; adb wait-for-device; done; }
for i in $(seq 30); do [ -n "$(adb shell pidof com.google.android.gms.persistent)" ] && break; sleep 2; done
adb install -r "$here/../dist/SwarmArena.apk"; adb logcat -c; adb shell settings put global hide_error_dialogs 1
adb shell wm size 540x1200; adb shell wm density 210 # no graphics card there: fewer pixels
adb shell settings put secure immersive_mode_confirmations confirmed # Android's own hint about full screen, once
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 0
adb shell am start -W -n $P/.Main; sleep 15
# right after the first start the system restarts its own services and takes every app with it that uses them: start again then
for i in 1 2 3; do [ -n "$(adb shell pidof $P)" ] || { echo 'started again'; adb shell am start -W -n $P/.Main; sleep 15; }; done; sleep 10; shot home
if [ "${OLD:-}" = 1 ]; then adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml | grep -o 'One update needed'; exit; fi # Android 11 as it was shipped: the page engine is too old, the app must say so
adb forward tcp:9333 "localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r')"
js(){ node "$here/js.mjs" "$1"; }
js 'JSON.stringify({w:innerWidth,h:innerHeight,ua:navigator.userAgent.slice(-60),gl:!!view?.ready?.(),hidden:$("getExe").hidden,secure:isSecureContext})'
# with the 3D picture held still for a moment the page must be complete (a phone without a graphics card is too busy to draw both)
js 'window.d0=view.draw;view.draw=()=>{};1'; sleep 6; shot still
if [ -n "${LOOK:-}" ]; then
  js 'JSON.stringify(["netBar","maps","go"].map(i=>{const r=$(i).getBoundingClientRect();return [i,Math.round(r.y),Math.round(r.height)]}))'
  js 'const m=document.querySelector("main");m.style.opacity=.99;1'; sleep 4; shot lookA
  js 'document.querySelector("main").style.display="none";1'; sleep 3; js 'document.querySelector("main").style.display="";1'; sleep 4; shot lookB
  js '$("arena").style.visibility="hidden";$("stage").style.visibility="hidden";1'; sleep 4; shot lookC; exit
fi
js 'view.draw=d0;1'
# real fingers: page pixels to screen pixels (density 210), next to the camera strip at the top (upright) or left (on its side)
at(){ js "(()=>{const r=document.querySelector('$1').getBoundingClientRect(),k=210/160,p=innerWidth<innerHeight,X=(p?540:1200)-innerWidth*k,Y=(p?1200:540)-innerHeight*k;return Math.round(X+(r.x+r.width*${2:-.5})*k)+' '+Math.round(Y+(r.y+r.height/2)*k)})()"; }
adb shell input tap $(at '#go'); sleep 6; shot ship; adb shell input tap $(at '[data-l=go]'); sleep 20; shot upright
js 'JSON.stringify({playing,deck:DECK.on,up:DECK.up,W,H,clock,balls:room.balls.length,ready:view.ready()})' | tee out/up.txt; grep -q '"playing":true,"deck":true,"up":true' out/up.txt
adb shell settings put system user_rotation 1; for i in $(seq 12); do sleep 5; [ "$(js 'innerWidth>innerHeight')" = true ] && break; adb shell cmd window user-rotation lock 1 || true; done; sleep 5; shot side
js 'JSON.stringify({playing,deck:DECK.on,up:DECK.up,W,H,clock})' | tee out/side.txt; grep -q '"up":false' out/side.txt
# a real finger on the stick, then the back button (pause) and back to the home screen of the phone and into the game again
js 'window.far=0;window.u0=room.P[0].u;setInterval(()=>far=Math.max(far,Math.abs(room.P[0].u-u0)),50);1'
adb shell input swipe $(at '#tStick' .3) $(at '#tStick' .6) 1500; js '"moved "+far.toFixed(0)' | tee out/move.txt; grep -q 'moved [1-9]' out/move.txt
adb shell input keyevent 4; sleep 2; js 'JSON.stringify({paused})' | tee out/back.txt; grep -q '"paused":true' out/back.txt; shot pause
adb shell input keyevent 3; sleep 3; adb shell am start -W -n $P/.Main; sleep 4; js 'JSON.stringify({again:playing,paused})'
js 'new Promise(r=>{const s=document.createElement("script");s.src="peerjs.min.js";s.onload=()=>r("peerjs "+typeof Peer);s.onerror=()=>r("peerjs FAILED");document.head.append(s)})' | tee out/peer.txt; grep -q function out/peer.txt
adb logcat -d -s SwarmArena:* AndroidRuntime:E > out/log.txt; cat out/log.txt | tail -30; ! grep -q 'FATAL EXCEPTION' out/log.txt
