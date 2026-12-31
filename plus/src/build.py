import re
L=open('orig.html',encoding='utf-8').read().split('\n')
def ln(a,b): return '\n'.join(L[a-1:b])
P=lambda f: open('parts/'+f,encoding='utf-8').read()
head=ln(1,49)
import base64
FONT="@font-face{font-family:Space;font-weight:300 700;src:url(data:font/woff2;base64,"+base64.b64encode(open('fonts/space.woff2','rb').read()).decode()+") format('woff2')}@font-face{font-family:Gochi;src:url(data:font/woff2;base64,"+base64.b64encode(open('fonts/gochila.woff2','rb').read()).decode()+") format('woff2')}" # Gochi: 7 letters of a brush script, for the sign (OFL, fonts/OFL-gochila.txt). Space Grotesk, all weights (OFL, fonts/OFL.txt)
# ---- UI head (UI agent): the page CSS and markup are rebuilt from scratch; only the embedded @font-face lines are kept ----
# Title: every letter is one thick smooth line with cut corners, on a dark body, two-tone like the old arcade signs.
GLYPHS={'S':(18,'M15 3H6L3 6V9L6 12H12L15 15V18L12 21H3'),'W':(26,'M3 3V18L6 21H10L13 18V8M13 18L16 21H20L23 18V3'),'A':(18,'M3 21V7L7 3H11L15 7V21M3 14.500H15'),'R':(18,'M3 21V3H12L15 6V10.500L12 13.500H3M10 13.500L15 21'),
'M':(26,'M3 21V6L6 3H10L13 6V16M13 6L16 3H20L23 6V21'),'E':(17,'M14.500 3H6L3 6V18L6 21H14.500M3 12H13'),'N':(18,'M3 21V3L15 21V3'),'P':(18,'M3 21V3H12L15 6V11.500L12 14.500H3'),'L':(16,'M3 3V18L6 21H13.500'),'U':(18,'M3 3V18L6 21H12L15 18V3')}
def logosvg(word,cls,face,side):
  x=0;d=''
  for ch in word:
    w,p=GLYPHS[ch];d+='<path transform="translate(%g)" d="%s"/>'%(x,p.replace('.500','.5'));x+=w+2
  g='g'+word
  return ('<svg class="%s" viewBox="-1 -1 %g 29" aria-hidden="true"><defs><linearGradient id="%s" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="24"><stop offset="0" stop-color="%s"/><stop offset=".52" stop-color="%s"/><stop offset=".53" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient><g id="%s">%s</g></defs>'
    '<g fill="none" stroke-width="5.6" stroke-linejoin="round" stroke-linecap="butt"><use href="#%s" y="2.700" stroke="%s"/><use href="#%s" y="1.400" stroke="%s"/><use href="#%s" stroke="url(#%s)"/></g></svg>'
    %(cls,x,g,*face,'p'+word,d,'p'+word,side,'p'+word,side,'p'+word,g))
LOGO=logosvg('SWARM','logo',('#fffaf0','#f0e9da','#d9d0bd','#c3b9a5'),'#3c3a4c')+logosvg('ARENA','logo',('#ffd98a','#f3bd58','#e2a03c','#cf8628'),'#5f3a12')
PLUSLOGO=logosvg('PLUS','plusLogo',('#cfeaf5','#a9d6e8','#8cc2d8','#79b0c8'),'#24414f')
SHOTS={n:'data:image/webp;base64,'+base64.b64encode(open('shots/'+n+'.webp','rb').read()).decode() for n in ('Space','Jungle','Desert','Glacier','Volcano','Reef','City','Moon')} # real pictures of the maps, 16:9
# ---- What's new: every DONE line of plus/features/*.md, embedded at build time ----
import glob,os,json
PLUS_LOG={}
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','features','*.md'))):
  name=os.path.splitext(os.path.basename(f))[0]
  if name.upper()=='EVENTS':continue
  items=[]
  for line in open(f,encoding='utf-8'):
    if line.lstrip().startswith('|'):
      cells=[c.strip() for c in line.strip().strip('|').split('|')]
      if len(cells)>=3 and re.match(r'^\d+$',cells[0]) and re.search(r'\bDONE\b|^\[?x\]?$|✓|✔',cells[-1],re.I):items.append(cells[1].replace('**','').replace('`','')[:160])
      continue
    m=re.match(r'\s*(?:[-*]\s*)?\d+[.)]\s*\**\s*\[?(DONE|done|Done|x|X)\]?\**\s*[:\-—]?\s*(.+)',line)
    if m:
      t=re.sub(r'\s+—\s+[^—]*$','',m.group(2).strip()) if ' — ' in m.group(2) else m.group(2).strip()
      items.append(t.replace('**','').replace('`','')[:160])
  if items:PLUS_LOG[name.replace('_',' ').title() if name.upper()!=name else name.title()]=items
css=r"""
*{box-sizing:border-box;touch-action:none}
:root{--bg:#07080e;--panel:#0d0f18ee;--line:#ffffff17;--line2:#ffffff30;--ink:#ece7da;--mute:#8a8ea1;--acc:#f0b44c;--cool:#8fc3d9;--lime:#f0b44c}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.35 Space,system-ui,sans-serif;overflow:hidden;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none}input,textarea{user-select:text;-webkit-user-select:text}
canvas{position:fixed;inset:0;width:100%;height:100%}#stage{image-rendering:pixelated}
button{cursor:pointer;color:inherit;font:inherit;border:0;background:none;padding:0}[hidden]{display:none!important}
svg{width:18px;height:18px;vertical-align:middle;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:square;stroke-linejoin:miter}
kbd{display:inline-block;min-width:22px;text-align:center;font:600 11px/1 Space,system-ui,sans-serif;color:var(--ink);background:#151826;border:1px solid var(--line2);border-bottom-width:2px;border-radius:var(--r1);padding:4px 5px;margin-right:3px}
.cap,#reason,.lab{font-size:11px;letter-spacing:.068em;text-transform:uppercase;color:var(--mute)}
nav{position:absolute;top:22px;right:22px;display:flex;gap:6px;z-index:3}
nav button,#mobile button{display:flex;align-items:center;justify-content:center;gap:8px;height:38px;min-width:38px;padding:0 10px;background:#0d0f18d9;border:1px solid var(--line2);border-radius:var(--r1);color:#cfcbc0;font-size:12px;letter-spacing:.046em;text-transform:uppercase;transition:border-color .15s,color .15s}
nav button:hover,#mobile button:active{border-color:var(--ink);color:#fff}nav span{display:inline}#depth{min-width:50px;font-weight:600}
.seg{display:inline-flex;border:1px solid var(--line2);border-radius:var(--r1);padding:2px;gap:2px;background:#0b0d15cc}
.seg button{padding:6px 13px;font-size:12px;font-weight:600;letter-spacing:.055em;color:var(--mute);border-radius:var(--r1);transition:background .15s,color .15s}
.seg button:hover{color:var(--ink)}.seg .on,.seg .active{background:var(--ink);color:#0b0c14}.seg .on:hover,.seg .active:hover{color:#0b0c14}
.primary svg{width:20px;height:14px;fill:currentColor;stroke:none}.primary[disabled]{opacity:.4;pointer-events:none;box-shadow:none}
#meter{display:none!important}
#loadout{position:absolute;left:18px;bottom:16px;max-width:24%;font-size:11px;letter-spacing:.051em;text-transform:uppercase;color:var(--mute);line-height:1.6}
#mobile{position:absolute;right:14px;bottom:14px;display:flex;gap:8px}#mobile button{height:58px;min-width:84px;font-weight:600;background:#0d0f18cc}
dialog{background:#0c0e17f7;color:var(--ink);padding:22px;border:1px solid var(--line2);border-radius:var(--r1);width:min(400px,calc(94vw/var(--tz)));max-height:calc(92dvh/var(--tz));touch-action:pan-y;box-shadow:0 24px 60px #000a}
dialog::backdrop{background:#04050acc}dialog *:not(input){touch-action:pan-y}
h2{font:700 18px Space,system-ui,sans-serif;letter-spacing:.064em;margin:0}
.row{display:flex;align-items:center;justify-content:space-between}
#panel h2{font-size:14px}#panel label{display:block;margin:14px 0;font-size:12px;letter-spacing:.033em;color:#cfcbc0}#panel output{color:var(--acc);font-weight:600}
#panel input{width:100%;accent-color:var(--acc);cursor:pointer;margin-top:6px}#panel .row button{font-size:12px;letter-spacing:.046em;padding:8px 10px;border:1px solid var(--line2);border-radius:var(--r1)}#panel .row button:hover{border-color:var(--ink)}
#panel .tune{border:1px solid var(--line);margin-top:8px;padding:0 12px;background:#ffffff05}#panel .tune summary{cursor:pointer;min-height:48px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;text-align:left;gap:2px;position:relative;padding:8px 26px 8px 0;font:600 13px Space,system-ui,sans-serif;letter-spacing:.042em;text-transform:uppercase;list-style:none}#panel .tune summary::-webkit-details-marker{display:none}#panel .tune summary::after{content:'+';position:absolute;right:4px;top:50%;transform:translateY(-50%);font-size:18px;color:var(--acc)}#panel .tune[open] summary::after{content:'−'}#panel .tune small{display:block;color:var(--mute);font-size:11px;letter-spacing:.02em;line-height:1.45;text-transform:none;font-weight:400}#panel .tune label small{margin-top:2px;padding-right:56px}
.bRing{width:32px;height:32px;display:grid;place-items:center;flex:none}.bRing i{display:block;border:3px solid;border-radius:50%;background:#f2efe6}.puLeg.balls b small{color:var(--acc);letter-spacing:.04em;text-transform:none;font-size:11px}
#panel>.row:first-child button{border:0;font-size:16px;padding:4px 8px}#panel>.row:last-child{gap:8px;margin-top:8px}#panel>.row:last-child button:last-child{background:var(--acc);color:#16110a;border-color:var(--acc)}
#musicRow{padding-bottom:12px;border-bottom:1px solid var(--line)}#musicRow .k{color:var(--mute);font-size:11px;margin-right:auto;margin-left:6px}#sliders{touch-action:pan-y}
#draft{width:min(820px,96vw);padding:clamp(16px,3vw,28px);text-align:center;color:var(--mute);font-size:12px}
#draft h2{color:var(--ink);font-size:clamp(16px,2.6vw,22px);margin:8px 0 0}
#reason{color:var(--acc)}
#cards{display:flex;gap:clamp(8px,1.6vw,16px);margin:clamp(14px,2.6vh,24px) 0}
#cards button{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:clamp(10px,2vw,18px) clamp(8px,1.6vw,16px) clamp(10px,1.8vw,16px);background:#11131e;border:1px solid var(--line2);border-top:3px solid var(--rar,#999);border-radius:var(--r1);color:var(--ink);transition:transform .14s,border-color .14s,background .14s}
#cards button:hover,#cards button:focus-visible{transform:translateY(-3px);border-color:var(--rar);background:#151826;outline:0}
#cards small{display:flex;width:100%;align-items:center;justify-content:space-between;font-size:10px;letter-spacing:.064em;text-transform:uppercase;color:var(--mute)}
#cards .gl{min-height:0!important;width:auto!important}#cards .ty{min-height:0!important;font-size:inherit!important;color:inherit!important;line-height:inherit!important}#cards small b{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:1px solid var(--line2);border-bottom-width:2px;border-radius:var(--r1);color:var(--ink);font-size:12px;font-weight:700;letter-spacing:0}
#cards svg{width:100%;height:clamp(56px,16vh,110px);stroke-width:3;color:var(--tone);margin:4px 0;opacity:.95}
#cards svg>circle:first-child{display:none}
#cards strong{display:block;font:700 clamp(13px,2vw,17px)/1.15 Space,system-ui,sans-serif;letter-spacing:.046em;text-transform:uppercase;color:var(--ink)}
#cards span{font-size:clamp(11px,1.5vw,13px);line-height:1.4;color:#b9b6ad;min-height:2.8em}
#cards i{font-style:normal;margin-top:auto;padding-top:8px;font-size:10px;font-weight:600;letter-spacing:.073em;text-transform:uppercase;color:var(--rar)}
#draft .hint{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 10px;font-size:11px;letter-spacing:.033em}

#panel{width:min(560px,calc(96vw/var(--tz)))}.ptabs{display:flex;margin:14px 0 4px}.ptabs button{flex:1}
#ctlPane{max-height:calc(64dvh/var(--tz));overflow:auto;padding:12px 4px 4px 0;touch-action:pan-y}
.ctlScheme{display:grid!important;grid-template-columns:repeat(4,1fr);width:100%}.ctlScheme button{padding:8px 4px;font-size:11px;letter-spacing:.033em;line-height:1.2}
.ctlTip{font-size:12px;color:var(--mute);margin:10px 0;line-height:1.45}
.ctlSuggest{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;color:var(--acc);border:1px dashed #f0b44c66;padding:8px 10px;margin-bottom:10px}
.ctlSuggest button{border:1px solid var(--acc);padding:5px 10px;font-size:11px;letter-spacing:.042em;color:var(--acc)}
.ctlGrid{display:flex;flex-direction:column;gap:4px}
.ctlRow{display:grid;grid-template-columns:1fr 112px 112px;gap:6px;align-items:center;font-size:12px;color:#cfcbc0;padding:2px 0;border-bottom:1px solid var(--line)}
.bind{height:30px;border:1px solid var(--line2);border-bottom-width:2px;border-radius:var(--r1);background:#151826;font:600 12px Space,system-ui,sans-serif;letter-spacing:.04em;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 6px}
.bind:hover{border-color:var(--ink)}.bind.empty{color:#5d6072;background:transparent;border-style:dashed}.bind.clash{border-color:var(--warn,#e0614f);color:#f08a7a}
.bind.cap{border-color:var(--acc);color:var(--acc);animation:capblink 1s steps(2) infinite}@keyframes capblink{50%{color:transparent}}
.ctlFoot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;font-size:11px;color:var(--mute)}.ctlFoot button{flex:none;border:1px solid var(--line2);padding:7px 10px;font-size:11px;letter-spacing:.042em;color:var(--ink)}
@media(max-width:520px){.ptabs button{font-size:10px;letter-spacing:.04em;padding-inline:4px}.ctlScheme{grid-template-columns:repeat(2,1fr)}.ctlRow{grid-template-columns:1fr 84px 84px}.bind{font-size:11px}.ctlFoot{flex-direction:column;align-items:stretch}#panel{padding:16px}}
@media(max-aspect-ratio:9/10){
 #loadout{max-width:60%;bottom:auto;top:96px;left:12px}
 #cards{flex-direction:column}#cards button{flex-direction:row;flex-wrap:wrap;text-align:left;align-items:center;column-gap:12px}
 #cards small{order:0}#cards svg{width:56px;height:44px;margin:0;flex:none}#cards strong{flex:1}#cards span{width:100%;min-height:0}#cards i{margin:0;padding:0}
}
@media(max-height:520px){#draft{padding:10px}#cards{margin:8px 0}#cards svg{height:44px}#cards span{min-height:0}}
/* ===== PLUS UI layer (UI agent) ===== */
:root{--tz:1;--warn:#e0614f}
dialog,#toasts,#feed,#pauseMenu>div,nav{zoom:var(--tz)}
:focus{outline:0}:focus-visible{outline:2px solid var(--acc)!important;outline-offset:2px}
.px{width:16px;height:16px;fill:currentColor;stroke:none;flex:none}
.ghost{border:1px solid var(--line2);border-radius:var(--r1);padding:0 14px;min-height:44px;font-size:12px;letter-spacing:.046em;color:var(--ink);text-transform:uppercase}.ghost:hover{border-color:var(--ink)}
.primary.sm{font-size:13px;padding:12px 16px;margin:0;min-height:44px;justify-content:center;gap:10px}.primary.sm .px{width:14px;height:14px}
.xpb{display:block;height:4px;background:#ffffff1c;position:relative}.xpb>i{position:absolute;left:0;top:0;bottom:0;background:var(--acc)}.xpb.big{height:8px;flex:1}
/* toasts */
#toasts{position:fixed;inset:auto;margin:0;padding:0;border:0;background:none;overflow:visible;right:16px;top:70px;display:flex;flex-direction:column;gap:8px;z-index:20;pointer-events:none;width:min(300px,80vw)}
.toast{display:flex;gap:12px;align-items:center;padding:10px 12px;background:#0c0e17f5;border:1px solid var(--line2);border-left:3px solid var(--acc);color:var(--ink);animation:tin .25s steps(4)}
.toast .px{width:24px;height:24px;color:var(--acc)}.toast small{display:block;font-size:10px;letter-spacing:.064em;color:var(--acc)}.toast b{font-size:12px;letter-spacing:.033em;font-weight:600}
.toast.out{opacity:0;transition:opacity .3s}@keyframes tin{from{transform:translateX(24px);opacity:0}}
/* kill feed */
#feed{position:fixed;left:16px;top:84px;display:flex;flex-direction:column;gap:4px;pointer-events:none;font-size:11px;letter-spacing:.038em;text-transform:uppercase;z-index:2}
#feed div{background:#07080ecc;border-left:2px solid var(--line2);padding:4px 8px;color:var(--ink);white-space:nowrap}#feed i{font-style:normal;color:var(--mute)}#feed b{font-weight:700}
/* pause menu */
#pauseMenu{position:fixed;inset:0;display:grid;place-items:center;z-index:5;background:#05060b66}
#pauseMenu>div{display:flex;flex-direction:column;gap:6px;width:min(320px,86vw);max-height:94vh;overflow-y:auto;padding:16px 20px;background:#0c0e17f7;border:1px solid var(--line2);border-radius:var(--r1)}
#pauseMenu h2{text-align:center;margin-bottom:8px}#pauseMenu button{display:flex;align-items:center;gap:12px;min-height:40px;padding:0 14px;border:1px solid var(--line2);border-radius:var(--r1);font-size:13px;letter-spacing:.055em;text-transform:uppercase}
#pauseMenu button:hover{border-color:var(--ink)}#pauseMenu button.primary{margin:0;border:0;justify-content:flex-start}#pmEmo{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}#pauseMenu #pmEmo button{padding:0;min-height:36px;justify-content:center}#pmEmo svg{width:20px;height:20px}#pauseMenu small{text-align:center;color:var(--mute);font-size:11px;margin-top:4px}
.cbar{display:flex;gap:3px}.cbar i{flex:1;height:4px;background:#ffffff1c}.cbar i.d{background:var(--ink)}.cbar i.c{background:var(--acc)}
/* sheet: one dialog for every screen */
#sheet{width:min(760px,calc(96vw/var(--tz)));max-height:calc(92dvh/var(--tz));padding:0;display:none;flex-direction:column}#sheet[open]{display:flex}
.shHead{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px 10px}.shHead h2{font-size:15px}
#shNav{display:flex;flex-wrap:wrap;gap:4px;padding:0 18px 10px;border-bottom:1px solid var(--line)}
#shNav button{display:flex;align-items:center;gap:6px;min-height:36px;padding:0 10px;border:1px solid transparent;border-radius:var(--r1);font-size:11px;letter-spacing:.046em;text-transform:uppercase;color:var(--mute)}
#shNav button:hover{color:var(--ink)}#shNav button.on{color:var(--ink);border-color:var(--line2);background:#ffffff0d}
#shBody{overflow:auto;padding:14px 18px 18px;touch-action:pan-y;flex:1}#shFoot{display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid var(--line)}#shFoot .primary{min-width:180px}
#shBody h3{font:700 11px Space,system-ui,sans-serif;letter-spacing:.068em;text-transform:uppercase;color:var(--mute);margin:18px 0 8px}
.hint{font-size:12px;color:var(--mute);margin:6px 0}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px}
.tiles div{display:flex;flex-direction:column;gap:4px;padding:10px;background:#ffffff08;border:1px solid var(--line)}.tiles small{font-size:10px;letter-spacing:.055em;color:var(--mute);text-transform:uppercase}.tiles b{font-size:18px;letter-spacing:.033em}
.resHead{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border:1px solid var(--line2);border-left:3px solid var(--mute)}.resHead.win{border-left-color:var(--acc)}
.resHead small{display:block;font-size:10px;letter-spacing:.064em;color:var(--mute);text-transform:uppercase}.resHead strong{font-size:24px;letter-spacing:.073em}.resHead .place{font-size:28px;font-weight:700;color:var(--acc)}
.pb{display:flex;align-items:center;gap:8px;color:var(--acc);font-size:12px;letter-spacing:.038em;margin:10px 0}
.mvp{display:flex;align-items:center;gap:14px;margin:10px 0;padding:10px 14px;border:1px solid var(--line);background:#ffffff06}.mvp>.px{width:34px;height:34px;color:var(--pc)}
.mvp small{display:block;font-size:10px;letter-spacing:.073em;color:var(--acc)}.mvp b{display:block;font-size:16px;letter-spacing:.051em}.mvp span{font-size:11px;letter-spacing:.051em;color:var(--mute);text-transform:uppercase}
.graph{width:100%;height:auto;display:block;background:#ffffff05;border:1px solid var(--line)}.graph polyline{fill:none;stroke-linejoin:round;stroke-linecap:round}.graph .gl{stroke:#ffffff14;stroke-width:1}
.graph text{fill:var(--mute);font:10px Space,system-ui,sans-serif;stroke:none}.graph text.me{fill:var(--ink);font-weight:700}
.legend{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px;font-size:11px;letter-spacing:.042em;color:#cfcbc0}.legend i,.ptab td i{display:inline-block;width:10px;height:10px;margin-right:6px;vertical-align:-1px}
.ptab{width:100%;border-collapse:collapse;font-size:12px}.ptab th{font-size:10px;letter-spacing:.051em;color:var(--mute);text-align:left;font-weight:600;padding:6px 4px;border-bottom:1px solid var(--line2)}
.ptab td{padding:6px 4px;border-bottom:1px solid var(--line)}.ptab tr.me td{color:var(--ink);font-weight:700;background:#ffffff08}.ptab td.w{color:var(--acc)}
.xpRes{display:flex;flex-direction:column;gap:10px}.xpl{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:4px 16px;font-size:12px;color:#cfcbc0}
.xpl span{display:flex;justify-content:space-between;border-bottom:1px dotted var(--line2);padding:3px 0}.xpl b{color:var(--ink)}.xpl .tot b{color:var(--acc)}
.lvRow{display:flex;align-items:center;gap:10px;margin-top:8px}.lvRow b{font-size:13px;letter-spacing:.051em}.lvRow small{font-size:11px;color:var(--mute);white-space:nowrap}
.achNew{display:flex;flex-wrap:wrap;gap:6px}.achNew span{display:flex;align-items:center;gap:8px;padding:6px 10px;border:1px solid var(--acc);color:var(--acc);font-size:12px}
.profTop{display:flex;gap:16px;align-items:center}.profTop>.px.big{width:72px;height:72px;padding:10px;color:var(--pc);background:#07080e;border:1px solid var(--pc);border-bottom-width:4px;box-sizing:border-box}.profTop>div{flex:1;min-width:0}
#pName,#pTitle{width:100%;min-height:44px;background:#07080e;border:1px solid var(--line2);border-radius:var(--r1);color:var(--ink);font:600 15px Space,system-ui,sans-serif;letter-spacing:.06em;padding:8px 10px;text-transform:uppercase;touch-action:manipulation}
#pTitle{font-size:13px;letter-spacing:.038em;text-transform:none}#pTitle option{background:#11131d}#pName:focus,#pTitle:focus{border-color:var(--acc)}
.pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:6px}.pick.wide{grid-template-columns:repeat(auto-fill,minmax(120px,1fr))}
.pick button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:52px;border:1px solid var(--line2);border-radius:var(--r1);background:#ffffff06;color:var(--ink);font-size:11px;letter-spacing:.038em}
.pick button .px{width:24px;height:24px}.pick button:hover{border-color:var(--ink)}.pick button.on{border-color:var(--acc);box-shadow:inset 0 -3px 0 var(--acc)}
.pick button.locked{color:var(--mute);cursor:not-allowed}.pick button.locked .px{width:14px;height:14px}.pick small{font-size:9px;letter-spacing:.046em;color:var(--mute)}
.pick .sw i{width:26px;height:26px;background:var(--sw);display:block}
.achs{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px}
.ach{display:flex;gap:12px;align-items:flex-start;padding:10px;border:1px solid var(--line);background:#ffffff05;color:var(--mute)}.ach>.px{width:24px;height:24px;margin-top:2px}
.ach div{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}.ach b{font-size:12px;letter-spacing:.042em;color:#cfcbc0;text-transform:uppercase}.ach span{font-size:11px}.ach small{font-size:10px;letter-spacing:.038em}
.ach.got{border-color:#f0b44c55;color:#cfcbc0}.ach.got>.px{color:var(--acc)}.ach.got b{color:var(--ink)}.ach .xpb{margin-top:4px}
.seg.tierSeg,.seg.diffSeg{display:flex;flex-wrap:wrap;margin-bottom:10px}.seg.tierSeg button,.seg.diffSeg button{min-height:36px}
.codex{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px}
.cc{display:flex;flex-direction:column;gap:4px;padding:10px;border:1px solid var(--line);border-top:3px solid var(--rar);background:#11131e}.cc small{display:flex;justify-content:space-between;font-size:9px;letter-spacing:.055em;color:var(--mute)}.cc small em{font-style:normal;color:var(--rar)}
.cc b{font-size:13px;letter-spacing:.042em;text-transform:uppercase}.cc span{font-size:11px;color:#b9b6ad;line-height:1.4}.cc i{font-style:normal;font-size:10px;letter-spacing:.051em;color:var(--acc);margin-top:auto;text-transform:uppercase}
.cc.unseen{opacity:.6}.cc.unseen i{color:var(--mute)}
.jl,.sfxg{display:grid;gap:6px}.sfxg{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.jl button,.sfxg button{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 12px;border:1px solid var(--line2);border-radius:var(--r1);font-size:12px;letter-spacing:.038em;text-align:left}
.jl button:hover,.sfxg button:hover{border-color:var(--ink)}.jl button.on{border-color:var(--acc);color:var(--acc)}.jl em{font-style:normal;color:var(--mute);font-size:11px}.jl span{flex:1}.jl small{font-size:9px;letter-spacing:.055em;color:var(--acc)}
#shBody>.ghost{margin-top:10px}
.howto{list-style:none;padding:0;margin:14px 0 0;display:flex;flex-direction:column;gap:6px}.howto li{display:flex;gap:14px;padding:10px 12px;border:1px solid var(--line);background:#ffffff05}
.howto li>.px{width:22px;height:22px;color:var(--acc);margin-top:2px}.howto b{display:block;font-size:13px;letter-spacing:.046em;text-transform:uppercase;margin-bottom:3px}.howto span{font-size:12px;color:#cfcbc0;line-height:1.6}
details{border:1px solid var(--line);margin-bottom:6px}summary{cursor:pointer;padding:10px 12px;font-size:12px;letter-spacing:.055em;text-transform:uppercase;min-height:44px;display:flex;align-items:center;gap:8px}summary small{color:var(--acc)}
.log{margin:0;padding:0 14px 10px 32px;font-size:12px;color:#cfcbc0;line-height:1.6}
#panel>.row:first-child button{display:grid;place-items:center;min-width:44px;min-height:44px;border:1px solid var(--line2)!important}
/* accessibility tab */
#a11yPane{max-height:calc(64dvh/var(--tz));overflow:auto;padding:12px 4px 4px 0;touch-action:pan-y;display:flex;flex-direction:column;gap:2px}
.aRow{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}.aRow b{display:block;font-size:12px;letter-spacing:.042em;text-transform:uppercase}.aRow span{font-size:11px;color:var(--mute)}
.aRow .seg{flex:none}.aRow .seg button{min-height:36px;padding:6px 10px}.ptabs button{min-height:36px}
/* high contrast + reduced motion */
body.hc{--mute:#c9ccd8;--line:#ffffff55;--line2:#ffffffaa;--ink:#ffffff}
body.hc dialog,body.hc #pauseMenu>div,body.hc .toast,body.hc #tutBar,body.hc #feed div,body.hc .seg{background:#000}
body.hc .cc span,body.hc .howto span,body.hc .log{color:#fff}
body.rm *,body.rm *::before,body.rm *::after{animation:none!important;transition:none!important}
@media(max-aspect-ratio:9/10){
 #toasts{top:54px;right:50%;transform:translateX(50%)}
 #feed{top:118px;left:10px;font-size:10px}#feed div:nth-last-child(n+4){display:none}
 #sheet{width:calc(100vw/var(--tz));max-width:none;height:calc(100dvh/var(--tz));max-height:none;margin:0;border:0;border-radius:0}
 .shHead{padding:12px 14px 8px}#shNav{padding:0 10px 8px}#shNav button span{display:none}#shNav button{min-width:44px;min-height:44px;justify-content:center}
 #shBody{padding:12px 14px}#shFoot{padding:10px 14px}#shFoot button{flex:1}
 .ptab{font-size:11px}.ptab th:nth-child(7),.ptab td:nth-child(7){display:none}
 .tiles{grid-template-columns:repeat(2,1fr)}.tiles b{font-size:16px}
 .aRow{flex-direction:column;align-items:stretch}
 .profTop>.px.big{width:56px;height:56px}
}
"""
css+=P('home.css')+P('theme.css')
CLOSE='<svg viewBox="0 0 24 24" class="px"><path d="M5.200 3L12 9.800 18.800 3 21 5.200 14.200 12 21 18.800 18.800 21 12 14.200 5.200 21 3 18.800 9.800 12 3 5.200z"/></svg>'
pix_arrow='<svg viewBox="0 0 24 16"><path d="M14 0l10 8-10 8v-5.500H0v-5h14z"/></svg>'
NAV='\n'.join(L[33:39]).replace('<span>Tuning</span>','<span>Settings</span>').replace('<button id="tune">','<button id="tune" title="Settings" aria-label="Settings">').split('<nav>',1)[-1].join(['<nav>',''])+'\n'
markup=('<canvas id="stage" hidden></canvas><div id="fade" hidden></div><canvas id="arena"></canvas>\n'
 '<div id="loadout"></div>'
 '<dialog id="draft"><div id="reason"></div><h2>CHOOSE AN UPGRADE</h2><div id="cards"></div><div class="hint"><span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> or tap a card</span><span>·</span><span>each card is offered once</span><span>·</span><span>rarer cards in later rounds</span></div></dialog>\n'
 '<main>'
 '<div class="hTop"><h1 aria-label="Swarm Arena Plus">'+LOGO+PLUSLOGO+'</h1><button id="statBtn" type="button" title="Your stats"></button><button id="profChip" type="button" title="Your profile"></button></div>'
 '<div class="hCol"><div class="hSay"><div id="mode">SOLO</div><p id="desc"></p></div><div class="hMap"><b id="mapName"></b><p id="mapSay"></p></div>'
 '<div id="netBar" class="seg wide" role="group" aria-label="Play solo or online"><button id="soloTab" type="button" class="on">SOLO</button><button id="onlineTab" type="button">ONLINE</button></div>'
 '<div class="hGo"><button class="primary" id="go" type="button"><span>PLAY SWARM</span>'+pix_arrow+'</button><button id="tutBtn" type="button" hidden></button><button id="getExe" type="button" hidden></button></div>'
 '<div class="hSet"><div class="hRow"><div class="field stack"><span class="lab">Players</span><div id="matchSetup"><div id="seats" class="seg wide" role="group" aria-label="Players"><button type="button" onclick="selectCount(2)">2</button><button type="button" onclick="selectCount(4)">4</button><button type="button" onclick="selectCount(6)">6</button><button type="button" onclick="selectCount(8)" class="active">8</button></div></div></div>'
 '<div class="field stack" id="viewField"><span class="lab">View</span><div id="viewSeg" class="seg wide" role="group" aria-label="View"><button type="button" data-v="fixed">Arena</button><button type="button" data-v="chase">3rd person</button><button type="button" data-v="first">1st person</button></div></div></div>'
 '<div class="hCards" role="group" aria-label="Match options"><button id="modeBtn" type="button" data-opt="modeGrid"></button><button id="botBtn" type="button" data-opt="ruleDiff"></button><button id="rndBtn" type="button" data-opt="roundsField"></button><button id="moreBtn" type="button" data-opt="runField"></button></div></div></div>'
 '<div class="hShip" role="group" aria-label="Your ship"><button id="shipBtn" type="button" title="Design your own ship"></button><button id="loadBtn" type="button" title="Choose your ultimate and tactical" hidden></button></div>'
 '<div id="netPanel" hidden><h2>ONLINE</h2><div id="netForm"><label class="lab" for="nick">Your name</label><input id="nick" maxlength="8" placeholder="PLAYER" autocomplete="off"><button id="hostBtn" type="button" class="primary sm">HOST A LOBBY</button><label class="lab" for="joinCode">Have a code?</label><div class="row"><input id="joinCode" maxlength="5" placeholder="CODE" autocomplete="off"><button id="joinBtn" type="button">JOIN</button></div></div><div id="lobby"></div><div id="netStatus" role="status"></div><button id="netLeave" type="button" hidden>LEAVE LOBBY</button></div>'
 '<div class="field stack" id="mapField"><div id="maps" role="group" aria-label="Map"></div><select id="realm" aria-label="Map" hidden><option value="Space">Space</option><option value="Jungle">Jungle</option><option value="Desert">Desert</option><option value="Glacier">Glacier</option></select></div>'
 '<div class="hBot"><div id="hub" role="toolbar" aria-label="Menus"></div><footer aria-label="Controls"></footer></div></main>\n'
 +NAV+
 '<div id="toasts" role="status" aria-live="polite" popover="manual"></div><div id="feed" aria-hidden="true"></div>'
 '<div id="pauseMenu" hidden><div role="dialog" aria-modal="true" aria-labelledby="pmT"><h2 id="pmT">PAUSED</h2><button class="primary" data-p="resume">Resume</button><button data-p="settings">Settings</button><button data-p="replay">Replay last goal</button><button data-p="photo">Photo mode</button><button data-p="help">How to play</button><button data-p="quit">Quit to menu</button><small></small></div></div>'
 '<dialog id="optDlg" aria-labelledby="optT"><div class="shHead"><h2 id="optT">MATCH OPTIONS</h2><button id="optClose" type="button" class="xBtn" data-back aria-label="Close">'+CLOSE+'</button></div><div class="optBody"><div id="modeGrid" role="group" aria-label="Game mode"></div><p id="modeSay" aria-live="polite"></p><div class="moBody"></div></div></dialog>\n'
 '<dialog id="sheet" aria-labelledby="shTitle"><div class="shHead"><h2 id="shTitle"></h2><button id="shClose" class="xBtn" data-back aria-label="Close">'+CLOSE+'</button></div><div id="shNav" role="navigation" aria-label="Screens"></div><div id="shBody"></div><div id="shFoot" hidden></div></dialog>\n'
 '<div id="meter" hidden><span></span><div id="fill"></div></div><div id="mobile" hidden><button id="mag">Magnet</button> <button id="pulse">Fire</button></div>\n'
 '<dialog id="panel"><div class="row"><h2>SETTINGS</h2><button class="xBtn" data-back onclick="panel.close()" aria-label="Close">'+CLOSE+'</button></div><div class="seg wide ptabs"><button id="tabCtl">CONTROLS</button><button id="tabTune" class="on">GAME</button><button id="tabGfx">GRAPHICS</button><button id="tabAv">SOUND</button><button id="tabA11y">ACCESS</button></div><div id="ctlPane" hidden></div><div id="a11yPane" hidden></div><div id="tunePane"><div id="sliders"></div></div><div id="gfxPane" hidden></div><div id="avPane" hidden><label id="musicRow"><div class="row">Music volume <span class="k"></span><output id="musOut"></output></div><input id="musVol" type="range" min="0" max="100" step="5"></label><div id="audioOpts"></div></div><div class="row" id="tuneBtns"><button id="reset">Reset</button><button id="copy">Copy values</button><button onclick="panel.close()">Done</button></div></dialog>\n')
head='\n'.join([L[0].replace('<title>Neon Crash — Swarm Arena</title>','<title>Swarm Arena</title><meta name="description" content="Swarm Arena: a retro 3D arena game. Paddles, magnets and upgrade cards, solo against bots or online with friends.">'),L[1],FONT,css,'</style>',markup.rstrip('\n'),*L[44:49]])
assert 'neon' not in (css+markup).lower() and head.count('id="go"')==1 and head.count('</nav>')==1
three=L[49]
# the list of settings of a shader is asked for at its first use, not right after the order to build it: so all shaders build side by side while the page lives on
for a,b,n in [('const p=h.getUniforms(),m=Cr.seqWithValue(p.seq,u);return i.currentProgram=h,i.uniformsList=m,h}','return i.currentProgram=h,i.uniformsList=null,h}',1),('Cr.upload(pt,c.uniformsList,x,J)','Cr.upload(pt,c.uniformsList||(c.uniformsList=Cr.seqWithValue(y.seq,x)),x,J)',2)]:
  assert three.count(a)==n;three=three.replace(a,b)
g1=ln(314,318).replace('W=innerWidth;H=innerHeight;','[W,H]=typeof DECK_=="undefined"?[innerWidth,innerHeight]:DECK_.area(innerWidth,innerHeight);').replace('onresize=resize;','onresize=()=>DECK_?.on?DECK_.sync():resize();').replace("room.seats[0]={};room.P.forEach((p,i)=>p.name=names[i]);","")
audio=ln(319,385).replace("else if(k==='ld')fx(154,.115,70,'sine',.067)","else if(k==='ld')fx(154,.115,70,'sine',.067)\n else if(k==='mp')fx(420,.1,260,'triangle',.07)")
helpers=ln(452,462)
paint=ln(463,501).replace("line(-170,520,170,520,c,5);neon(-164,558,164,558,c,4);","line(-room.c.G,520,room.c.G,520,c,5);neon(-room.c.G,558,room.c.G,558,c,4);")
hud=ln(503,593)
theme=ln(594,596).replace("cache=''});","cache='';ensureView()});")
lic='\n'.join(L[1050:])
js='\n'.join([P('p1.js'),ln(93,104),P('p2.js'),P('icons.js'),P('biomes.js'),P('mapev.js'),P('ev_storm.js'),P('breaker.js'),P('loadout.js'),P('hulls.js'),P('hullform.js'),g1,P('audio.js'),P('p3.js'),P('fpv.js'),P('cockpit.js'),P('controls.js'),P('nav.js'),P('hud.js'),P('gfx.js'),P('world.js'),P('ads.js'),P('lands.js'),P('fx.js'),P('ev_wild.js'),P('p4.js'),P('ship.js'),P('p6.js'),P('social.js'),P('meta_cards.js'),P('items.js'),P('deck.js')+'\nDECK_=DECK;','const PLUS_LOG='+json.dumps(PLUS_LOG)+';\n'+P('evpics.js'),P('tutor2.js'),P('ui_plus.js'),P('tutor.js'),'const SHOTS='+json.dumps(SHOTS)+';\n'+P('home.js'),P('p5.js')])
out=head+'\n'+three+'\n'+js+'\n'+lic
open('Swarm_Arena.html','w',encoding='utf-8').write(out)
open('check.js','w').write(js.replace('</script><script>','').replace('</script></html>',''))
print(len(out))
