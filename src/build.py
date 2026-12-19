import re
L=open('orig.html',encoding='utf-8').read().split('\n')
def ln(a,b): return '\n'.join(L[a-1:b])
P=lambda f: open('parts/'+f,encoding='utf-8').read()
head=ln(1,49)
# ---- UI head (UI agent): the page CSS and markup are rebuilt from scratch; only the embedded @font-face lines are kept ----
GLYPHS={'A':'01110 10001 10001 11111 10001 10001 10001','E':'11111 10000 10000 11110 10000 10000 11111','M':'10001 11011 10101 10101 10001 10001 10001',
'N':'10001 10001 11001 10101 10011 10001 10001','R':'11110 10001 10001 11110 10100 10010 10001','S':'01111 10000 10000 01110 00001 00001 11110',
'W':'10001 10001 10001 10101 10101 10101 01010'}
def pixsvg(lines):
  # Voxel title: each lit pixel is a block with a dark extruded side and a soft drop shadow, merged into row runs.
  shadow,side,face=[],[],[]
  for row,(word,fc,sc) in enumerate(lines):
    oy=row*9
    for k,ch in enumerate(word):
      rows=GLYPHS[ch].split()
      for y,bits in enumerate(rows):
        x=0
        while x<5:
          if bits[x]=='1':
            e=x
            while e<5 and bits[e]=='1':e+=1
            X=k*6+x;Y=oy+y;w=e-x
            shadow.append('<rect x="%g" y="%g" width="%d" height="1"/>'%(X+.55,Y+.95,w))
            side.append('<rect x="%g" y="%g" width="%d" height="1" fill="%s"/>'%(X,Y+.42,w,sc))
            face.append('<rect x="%d" y="%d" width="%d" height="1" fill="%s"/>'%(X,Y,w,fc[0] if y<4 else fc[1]))
            x=e
          else:x+=1
  h=len(lines)*9-1
  return ('<svg class="logo" viewBox="0 0 30 %g" shape-rendering="crispEdges" aria-hidden="true"><g fill="#000" opacity=".45">%s</g><g>%s</g><g>%s</g></svg>'
          %(h+.2,''.join(shadow),''.join(side),''.join(face)))
LOGO=pixsvg([('SWARM',('#f4efe3','#c9c2b2'),'#4d4b5e'),('ARENA',('#f3c25e','#d9902f'),'#6b4316')])
css=r"""
*{box-sizing:border-box;touch-action:none}
:root{--bg:#07080e;--panel:#0d0f18ee;--line:#ffffff17;--line2:#ffffff30;--ink:#ece7da;--mute:#8a8ea1;--acc:#f0b44c;--cool:#8fc3d9;--lime:#f0b44c}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.35 Space,ui-monospace,monospace;overflow:hidden;-webkit-font-smoothing:antialiased}
canvas{position:fixed;inset:0;width:100%;height:100%}#stage{image-rendering:pixelated}
button{cursor:pointer;color:inherit;font:inherit;border:0;background:none;padding:0}[hidden]{display:none!important}
svg{width:18px;height:18px;vertical-align:middle;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:square;stroke-linejoin:miter}
kbd{display:inline-block;min-width:22px;text-align:center;font:600 11px/1 Space,monospace;color:var(--ink);background:#151826;border:1px solid var(--line2);border-bottom-width:2px;border-radius:2px;padding:4px 5px;margin-right:3px}
.cap,#mode,#reason,.lab{font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--mute)}
header{display:none}
#fade{position:fixed;inset:0;pointer-events:none;background:linear-gradient(90deg,#07080ef5 0,#07080ed9 28%,#07080e00 52%)}
nav{position:absolute;top:22px;right:22px;display:flex;gap:6px;z-index:3}
nav button,#mobile button{display:flex;align-items:center;justify-content:center;gap:8px;height:38px;min-width:38px;padding:0 10px;background:#0d0f18d9;border:1px solid var(--line2);border-radius:2px;color:#cfcbc0;font-size:12px;letter-spacing:.12em;text-transform:uppercase;transition:border-color .15s,color .15s}
nav button:hover,#mobile button:active{border-color:var(--ink);color:#fff}nav span{display:inline}#depth{min-width:50px;font-weight:600}
main{position:absolute;left:max(40px,6vw);top:76px;bottom:100px;width:min(400px,36vw);display:flex;flex-direction:column;justify-content:safe center;gap:14px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none}main::-webkit-scrollbar{display:none}main>*{flex:none}
main.net .logo{width:72%}
h1{margin:0 0 4px}.logo{display:block;stroke:none;width:100%;height:auto;max-height:30vh}
#mode{display:flex;align-items:center;gap:10px;color:var(--acc)}#mode:before{content:'';width:14px;height:2px;background:currentColor}
#desc{margin:0;color:var(--mute);font-size:13px;letter-spacing:.04em}
.field{display:flex;align-items:center;gap:12px}.lab{width:70px;flex:none}
.seg{display:inline-flex;border:1px solid var(--line2);border-radius:2px;padding:2px;gap:2px;background:#0b0d15cc}
.seg button{padding:6px 13px;font-size:12px;font-weight:600;letter-spacing:.16em;color:var(--mute);border-radius:1px;transition:background .15s,color .15s}
.seg button:hover{color:var(--ink)}.seg .on,.seg .active{background:var(--ink);color:#0b0c14}.seg .on:hover,.seg .active:hover{color:#0b0c14}
#matchSetup{display:flex;gap:8px;align-items:stretch;flex-wrap:wrap}#seats button{min-width:34px;padding:6px 0}
#seats.locked{opacity:.45;pointer-events:none}
#realm{font:600 12px Space,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--ink);background:radial-gradient(circle at 13px 50%,var(--sky,#e07b47) 3px,transparent 4px),#0b0d15cc;border:1px solid var(--line2);border-radius:2px;padding:0 8px 0 24px;height:auto;cursor:pointer}
#realm option{background:#11131d;color:var(--ink)}#realm:disabled{opacity:.45}#realm:hover{border-color:var(--ink)}
.primary{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:6px;background:var(--acc);color:#16110a;font:700 15px Space,monospace;letter-spacing:.22em;padding:15px 18px 15px 20px;border-radius:2px;box-shadow:0 3px 0 #8a5a1c;transition:transform .12s,background .12s,box-shadow .12s}
.primary:hover{background:#f6c76a;transform:translateY(-1px);box-shadow:0 4px 0 #8a5a1c}.primary:active{transform:translateY(2px);box-shadow:0 1px 0 #8a5a1c}
.primary svg{width:20px;height:14px;fill:currentColor;stroke:none}.primary[disabled]{opacity:.4;pointer-events:none;box-shadow:none}
#netPanel{display:flex;flex-direction:column;gap:8px;padding:14px;border:1px solid var(--line);background:#0b0d15cc;border-radius:2px}
#netForm{display:flex;flex-direction:column;gap:8px}
#netPanel .row{display:flex;gap:8px;align-items:stretch}
#netPanel input{flex:1;min-width:0;background:#07080e;border:1px solid var(--line2);border-radius:2px;color:var(--ink);font:600 14px Space,monospace;padding:9px 11px;text-transform:uppercase;letter-spacing:.18em;outline:0}
#netPanel input:focus{border-color:var(--acc)}#netPanel input::placeholder{color:#5d6072}
#netPanel button{border:1px solid var(--line2);border-radius:2px;padding:0 14px;font-size:12px;font-weight:600;letter-spacing:.16em;min-width:96px;color:var(--ink)}
#netPanel button:hover{border-color:var(--ink)}#hostBtn{background:#ece7da14}
#lobby:empty{display:none}
#lobby{display:flex;flex-direction:column;gap:10px}
#lobby .row{align-items:center!important;justify-content:space-between;font-size:11px;letter-spacing:.22em;color:var(--mute);border:1px dashed var(--line2);padding:8px 8px 8px 12px}
#lobby .code{flex:1;font:700 24px/1 Space,monospace;letter-spacing:.3em;color:var(--acc);padding-left:8px}
#lobby #copyCode{min-width:0;height:30px;padding:0 10px}
#lobby .pl{display:inline-flex;align-items:center;margin:0 6px 6px 0;padding:4px 8px;font-size:12px;font-weight:600;letter-spacing:.12em;border:1px solid currentColor;border-radius:2px;background:#07080e}
#netLeave{align-self:flex-start;height:30px;color:var(--mute)!important}
#netStatus{font-size:12px;color:var(--mute);min-height:1.2em}#netStatus:empty{display:none}
main.net #desc{display:none}
footer{pointer-events:none;position:absolute;left:max(40px,6vw);right:max(40px,6vw);bottom:22px;display:flex;flex-wrap:wrap;justify-content:center;gap:8px 26px;padding-top:14px;border-top:1px solid var(--line);color:var(--mute);font-size:12px}
footer div{display:flex;align-items:center;gap:2px;white-space:nowrap}footer kbd{margin-right:4px}footer em{font-style:normal;color:var(--ink);opacity:.8;margin-left:3px}
#meter{display:none!important}
#loadout{position:absolute;left:18px;bottom:16px;max-width:24%;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--mute);line-height:1.6}
#mobile{position:absolute;right:14px;bottom:14px;display:flex;gap:8px}#mobile button{height:58px;min-width:84px;font-weight:600;background:#0d0f18cc}
dialog{background:#0c0e17f7;color:var(--ink);padding:22px;border:1px solid var(--line2);border-radius:3px;width:min(400px,94vw);max-height:92vh;touch-action:pan-y;box-shadow:0 24px 60px #000a}
dialog::backdrop{background:#04050acc}dialog *:not(input){touch-action:pan-y}
h2{font:700 18px Space,monospace;letter-spacing:.2em;margin:0}
.row{display:flex;align-items:center;justify-content:space-between}
#panel h2{font-size:14px}#panel label{display:block;margin:14px 0;font-size:12px;letter-spacing:.06em;color:#cfcbc0}#panel output{color:var(--acc);font-weight:600}
#panel input{width:100%;accent-color:var(--acc);cursor:pointer;margin-top:6px}#panel .row button{font-size:12px;letter-spacing:.12em;padding:8px 10px;border:1px solid var(--line2);border-radius:2px}#panel .row button:hover{border-color:var(--ink)}
#panel>.row:first-child button{border:0;font-size:16px;padding:4px 8px}#panel>.row:last-child{gap:8px;margin-top:8px}#panel>.row:last-child button:last-child{background:var(--acc);color:#16110a;border-color:var(--acc)}
#musicRow{padding-bottom:12px;border-bottom:1px solid var(--line)}#musicRow .k{color:var(--mute);font-size:11px;margin-right:auto;margin-left:6px}#sliders{max-height:56vh;overflow:auto;padding-right:6px;touch-action:pan-y}
#draft{width:min(820px,96vw);padding:clamp(16px,3vw,28px);text-align:center;color:var(--mute);font-size:12px}
#draft h2{color:var(--ink);font-size:clamp(16px,2.6vw,22px);margin:8px 0 0}
#reason{color:var(--acc)}
#cards{display:flex;gap:clamp(8px,1.6vw,16px);margin:clamp(14px,2.6vh,24px) 0}
#cards button{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:clamp(10px,2vw,18px) clamp(8px,1.6vw,16px) clamp(10px,1.8vw,16px);background:#11131e;border:1px solid var(--line2);border-top:3px solid var(--rar,#999);border-radius:2px;color:var(--ink);transition:transform .14s,border-color .14s,background .14s}
#cards button:hover,#cards button:focus-visible{transform:translateY(-3px);border-color:var(--rar);background:#151826;outline:0}
#cards small{display:flex;width:100%;align-items:center;justify-content:space-between;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--mute)}
#cards small b{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:1px solid var(--line2);border-bottom-width:2px;border-radius:2px;color:var(--ink);font-size:12px;font-weight:700;letter-spacing:0}
#cards svg{width:100%;height:clamp(56px,16vh,110px);stroke-width:3;color:var(--tone);margin:4px 0;opacity:.95}
#cards svg>circle:first-child{display:none}
#cards strong{display:block;font:700 clamp(13px,2vw,17px)/1.15 Space,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--ink)}
#cards span{font-size:clamp(11px,1.5vw,13px);line-height:1.4;color:#b9b6ad;min-height:2.8em}
#cards i{font-style:normal;margin-top:auto;padding-top:8px;font-size:10px;font-weight:600;letter-spacing:.24em;text-transform:uppercase;color:var(--rar)}
#draft .hint{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 10px;font-size:11px;letter-spacing:.06em}

#ctlBtn{align-self:flex-start;display:flex;align-items:center;gap:8px;font-size:12px;letter-spacing:.08em;color:var(--mute);padding:4px 0}#ctlBtn b{color:var(--ink);font-weight:600}#ctlBtn:hover,#ctlBtn:hover b{color:var(--acc)}
#panel{width:min(560px,96vw)}.ptabs{display:flex;margin:14px 0 4px}.ptabs button{flex:1}
#ctlPane{max-height:64vh;overflow:auto;padding:12px 4px 4px 0;touch-action:pan-y}
.ctlScheme{display:grid!important;grid-template-columns:repeat(4,1fr);width:100%}.ctlScheme button{padding:8px 4px;font-size:11px;letter-spacing:.06em;line-height:1.2}
.ctlTip{font-size:12px;color:var(--mute);margin:10px 0;line-height:1.45}
.ctlSuggest{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;color:var(--acc);border:1px dashed #f0b44c66;padding:8px 10px;margin-bottom:10px}
.ctlSuggest button{border:1px solid var(--acc);padding:5px 10px;font-size:11px;letter-spacing:.1em;color:var(--acc)}
.ctlGrid{display:flex;flex-direction:column;gap:4px}
.ctlRow{display:grid;grid-template-columns:1fr 112px 112px;gap:6px;align-items:center;font-size:12px;color:#cfcbc0;padding:2px 0;border-bottom:1px solid var(--line)}
.bind{height:30px;border:1px solid var(--line2);border-bottom-width:2px;border-radius:2px;background:#151826;font:600 12px Space,monospace;letter-spacing:.04em;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 6px}
.bind:hover{border-color:var(--ink)}.bind.empty{color:#5d6072;background:transparent;border-style:dashed}.bind.clash{border-color:var(--warn,#e0614f);color:#f08a7a}
.bind.cap{border-color:var(--acc);color:var(--acc);animation:capblink 1s steps(2) infinite}@keyframes capblink{50%{color:transparent}}
.ctlFoot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;font-size:11px;color:var(--mute)}.ctlFoot button{flex:none;border:1px solid var(--line2);padding:7px 10px;font-size:11px;letter-spacing:.1em;color:var(--ink)}
@media(max-width:520px){.ctlScheme{grid-template-columns:repeat(2,1fr)}.ctlRow{grid-template-columns:1fr 84px 84px}.bind{font-size:11px}.ctlFoot{flex-direction:column;align-items:stretch}#panel{padding:16px}}
@media(max-width:1000px){nav span{display:none}footer{gap:6px 16px;font-size:11px}}
@media(max-height:640px){footer{display:none}main{gap:10px;bottom:16px;top:70px}.logo{max-height:24vh}}
@media(max-height:820px){body:has(main.net) footer{display:none}main.net{bottom:16px}}
@media(max-aspect-ratio:9/10){
 #fade{background:linear-gradient(0deg,#07080ef5 0,#07080ed0 42%,#07080e00 60%)}
 nav{top:10px;right:50%;transform:translateX(50%);gap:4px}nav button{height:34px;min-width:34px;padding:0 8px}
 main{left:20px;right:20px;width:auto;top:auto;bottom:22px;max-height:calc(100% - 60px);justify-content:flex-end;gap:11px}
 main.net{gap:9px}main.net #mode{display:none}main.net .logo{width:min(150px,40vw)}
 .logo{width:min(250px,64vw);max-height:none}h1{margin:0}
 footer{display:none}.lab{width:auto;display:none}
 main.net .logo{width:110px}
 #loadout{max-width:60%;bottom:auto;top:96px;left:12px}
 #cards{flex-direction:column}#cards button{flex-direction:row;flex-wrap:wrap;text-align:left;align-items:center;column-gap:12px}
 #cards small{order:0}#cards svg{width:56px;height:44px;margin:0;flex:none}#cards strong{flex:1}#cards span{width:100%;min-height:0}#cards i{margin:0;padding:0}
}
@media(max-height:520px){main{top:14px;bottom:10px;gap:8px;width:min(360px,44vw)}.lab{display:none}.logo{width:150px!important}main.net h1,main.net #mode{display:none}#netPanel{padding:10px}.logo{max-height:22vh;width:auto}#draft{padding:10px}#cards{margin:8px 0}#cards svg{height:44px}#cards span{min-height:0}}
"""
pix_arrow='<svg viewBox="0 0 10 7" shape-rendering="crispEdges"><path d="M0 3h6v1H0zM4 1h1v1H4zM5 2h1v1H5zM6 3h1v1H6zM5 4h1v1H5zM4 5h1v1H4zM7 3h1v1H7z"/><path d="M5 1h1v1H5zM6 2h1v1H6zM7 3h1v1H7zM6 4h1v1H6zM5 5h1v1H5z"/></svg>'
markup=('<canvas id="stage" hidden></canvas><div id="fade" hidden></div><canvas id="arena"></canvas>\n'
 '<header></header>\n'
 '<div id="loadout"></div>'
 '<dialog id="draft"><div id="reason"></div><h2>CHOOSE AN UPGRADE</h2><div id="cards"></div><div class="hint"><span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> or tap a card</span><span>·</span><span>each card is offered once</span><span>·</span><span>rarer cards in later rounds</span></div></dialog>\n'
 +'\n'.join(L[33:39]).replace('<span>Tuning</span>','<span>Settings</span>').replace('<button id="tune">','<button id="tune" title="Settings" aria-label="Settings">').split('<nav>',1)[-1].join(['<nav>',''])+'\n'
 '<main><div id="mode">SOLO &nbsp;/&nbsp; 8 PLAYERS</div><h1 aria-label="Swarm Arena">'+LOGO+'</h1>'
 '<div class="field"><span class="lab">Mode</span><div id="netBar" class="seg"><button id="soloTab" class="on">SOLO</button><button id="onlineTab">ONLINE</button></div></div>'
 '<div class="field"><span class="lab">Players</span><div id="matchSetup"><div id="seats" class="seg"><button onclick="selectCount(2)" class="">2</button><button onclick="selectCount(4)" class="">4</button><button onclick="selectCount(6)" class="">6</button><button onclick="selectCount(8)" class="active">8</button></div><select id="realm" aria-label="Arena backdrop" title="Arena backdrop"><option value="Space">Space</option><option value="Jungle">Jungle</option><option value="Desert">Desert</option><option value="Glacier">Glacier</option></select></div></div>'
 '<p id="desc">Octagon · You vs 7 bots</p>'
 '<div id="netPanel" hidden><div id="netForm"><div class="row"><input id="nick" maxlength="8" placeholder="YOUR NAME" autocomplete="off"><button id="hostBtn">HOST</button></div><div class="row"><input id="joinCode" maxlength="5" placeholder="CODE" autocomplete="off"><button id="joinBtn">JOIN</button></div></div><div id="lobby"></div><button id="netLeave" hidden>LEAVE LOBBY</button><div id="netStatus"></div></div>'
 '<button class="primary" id="go"><span>PLAY SWARM</span>'+pix_arrow+'</button><button id="ctlBtn" type="button" onclick="CTL.open()"><svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="11" rx="1"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/></svg> Controls · <b>Keyboard + Mouse</b></button></main>\n'
 '<footer><div><kbd>A</kbd><kbd>D</kbd> move</div><div><kbd>Shift</kbd> boost</div><div><kbd>Space</kbd><kbd>LMB</kbd> hold magnet <em>· aim with mouse</em></div><div><kbd>E</kbd><kbd>RMB</kbd> fire / pulse</div><div>more balls held = slower <em>· 5 stops you</em></div><div><kbd>C</kbd> camera</div><div><kbd>M</kbd> sound <kbd>N</kbd> music</div><div><kbd>P</kbd> pause</div></footer>\n'
 '<div id="meter" hidden><span></span><div id="fill"></div></div><div id="mobile" hidden><button id="mag">Magnet</button> <button id="pulse">Fire</button></div>\n'
 '<dialog id="panel"><div class="row"><h2>SETTINGS</h2><button onclick="panel.close()" aria-label="Close">✕</button></div><div class="seg ptabs"><button id="tabCtl">CONTROLS</button><button id="tabTune" class="on">GAME &amp; AUDIO</button></div><div id="ctlPane" hidden></div><div id="tunePane"><label id="musicRow"><div class="row">Music volume <span class="k">(N toggles)</span><output id="musOut"></output></div><input id="musVol" type="range" min="0" max="100" step="5"></label><div id="sliders"></div></div><div class="row" id="tuneBtns"><button id="reset">Reset</button><button id="copy">Copy values</button><button onclick="panel.close()">Done</button></div></dialog>\n')
head='\n'.join([L[0].replace('<title>Neon Crash — Swarm Arena</title>','<title>Swarm Arena</title><meta name="description" content="Swarm Arena: a retro 3D arena game. Paddles, magnets and upgrade cards, solo against bots or online with friends.">'),L[1],L[2],L[3],css,'</style>',markup.rstrip('\n'),*L[44:49]])
assert 'neon' not in (css+markup).lower() and head.count('id="go"')==1 and head.count('</nav>')==1
three=L[49]
g1=ln(314,318).replace("room.seats[0]={};room.P.forEach((p,i)=>p.name=names[i]);","")
audio=ln(319,385).replace("else if(k==='ld')fx(154,.115,70,'sine',.067)","else if(k==='ld')fx(154,.115,70,'sine',.067)\n else if(k==='mp')fx(420,.1,260,'triangle',.07)")
helpers=ln(452,462)
paint=ln(463,501).replace("line(-170,520,170,520,c,5);neon(-164,558,164,558,c,4);","line(-room.c.G,520,room.c.G,520,c,5);neon(-room.c.G,558,room.c.G,558,c,4);")
hud=ln(503,593)
theme=ln(594,596).replace("cache=''});","cache='';ensureView()});")
lic='\n'.join(L[1050:])
js='\n'.join([P('p1.js'),ln(93,104),P('p2.js'),g1,P('audio.js'),P('p3.js'),P('controls.js'),P('hud.js'),P('p4.js'),P('p6.js'),P('p5.js')])
out=head+'\n'+three+'\n'+js+'\n'+lic
open('Swarm_Arena.html','w',encoding='utf-8').write(out)
open('check.js','w').write(js.replace('</script><script>','').replace('</script></html>',''))
print(len(out))
