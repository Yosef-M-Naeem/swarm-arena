// ===== Ship designer: build your own paddle from blocks (hullform.js makes a smooth hull of it). Fixed grid 23 x 7, 4 layers, SHIP.MAX blocks, four paints (white, player colour, grey, light player colour). =====
// A design is a string '#' + 322 letters (2 cells per letter, base 5; older 215-letter designs in base 3 still load). SHIP.of(i) = what seat i (local view) flies; online it travels in the lobby state.
const SHIP=(()=>{
 const L=23,D=7,H=4,MAX=240,N=L*D*H,AB='abcdefghijklmnopqrstuvwxyz_',at=(x,y,z)=>y*L*D+z*L+x;
 const enc=a=>{let s='#';for(let i=0;i<N;i+=2)s+=AB[(a[i]||0)+5*(a[i+1]||0)];return s};
 const dec=s=>{const a=new Uint8Array(N);if(s.length>216){for(let i=0;i<322;i++){const v=AB.indexOf(s[i+1]);a[i*2]=v%5;a[i*2+1]=Math.floor(v/5)}return a}
  for(let i=0;i<215;i++){const v=AB.indexOf(s[i+1]);[v%3,Math.floor(v/3)%3,Math.floor(v/9)].forEach((q,k)=>{if(i*3+k<N)a[i*3+k]=q})}return a};
 const cnt=a=>a.reduce((n,v)=>n+(v?1:0),0);
 const valid=s=>typeof s==='string'&&(/^[a-z]{1,10}$/.test(s)||(/^#[a-y]{322}$/.test(s)||/^#[a-z_]{215}$/.test(s))&&cnt(dec(s))<=MAX);
 const mk=f=>{const a=new Uint8Array(N);for(let y=0;y<H;y++)for(let z=0;z<D;z++)for(let x=0;x<L;x++)a[at(x,y,z)]=f(Math.abs(x-11),y,z)||0;return a};
 const START={
  Racer:mk((x,y,z)=>y===0?(z>=1&&z<=5&&x<=11-Math.abs(z-3)?(x<=7?1:2):0):y===1?(x<=2&&z>=1?1:x>=5&&x<=6&&z>=2?3:x>=10&&z>=2&&z<=4?2:0):y===2?(x<=1&&z>=2&&z<=5?2:0):0),
  Wing:mk((x,y,z)=>{const c=Math.round(x*.34);return y===0?(z>=c&&z<=c+2+(x<4?1:0)?(x<4?1:x<10?2:1):0):y===1?(x<=1&&z<=4?1:x>=5&&x<=6&&z>=c+1&&z<=c+3?3:x===11&&z>=c?2:0):y===2?(x<=1&&z>=2&&z<=4?2:0):0}),
  Fortress:mk((x,y,z)=>y===0?(z>=1&&z<=5?(x>=9?1:3):0):y===1?(x>=9?z>=1&&z<=5?1:0:z>=1&&z<=2?(x<=2?1:x<=5?2:1):x<=2&&z<=5?1:0):y===2?(x>=9?z>=2&&z<=4?2:0:x<=1&&z>=2&&z<=4?2:0):0),
  Twin:mk((x,y,z)=>y===0?(x>=6&&x<=10&&(z>0&&z<6||x>6&&x<10)?1:z===3||x<6&&z===4?2:0):y===1?(x>=7&&x<=9&&z>=1?2:x<=1&&z>=3&&z<=4?1:0):y===2?(x===8&&z>=2&&z<=5?1:0):0),
  Comet:mk((x,y,z)=>{const r=Math.hypot(x,z-3);return y===0?(r<=3.7?1:z>=2&&z<=4&&x<=11-(z===3?0:1)?2:x>=9&&z>=1&&z<=5&&x<11?2:0):y===1?(r<=2.4?2:x>=9&&x<=10&&z>=2&&z<=5?1:0):y===2?(r<=1.2?1:0):0}),
  Manta:mk((x,y,z)=>y===0?(z>=x*.42&&z<=5?(z<x*.42+1.5?1:2):0):y===1?(x<=4&&z>=1+x*.7&&z<=5?2:x>=7&&x<=8&&z>=4?3:0):y===2?(x<=1&&z>=2&&z<=5?4:0):0)};
 let a;try{const s=localStorage.swarmShip;a=dec(s?.[0]==='#'&&valid(s)?s:enc(START.Racer))}catch{a=START.Racer.slice()}
 const str=()=>enc(a),mine=()=>LOADOUT.k!=='custom'?LOADOUT.k:VFX.opt.paddle==='custom'?str():VFX.opt.paddle;
 const of=i=>{if(i===0)return mine();const bot=()=>{const k=room.P[i]?.cls;return k&&k!=='custom'?k:'classic'};if(!Net.role)return bot();const my=Net.role==='client'?Net.seat||0:0;return Net.ships?.[(i+my)%room.N]||bot()};
 // draw ship id (class id or design string) in colour col on a canvas of any size; the menus use this
 const picture=(cv,id,col,turn=-.45,up=.62)=>HULL.show(cv,id,col,turn,1,up);
 function publish(){if(Net.role==='client')netSet({shp:mine()});else if(Net.role==='host'&&!playing)netLobby()}
 // ---------- editor (a screen in the menu sheet) ----------
 let paint=2,layer=0,mirror=true,undo=[],cur=[11,3],full=0,kb=false,hov=null,spin=-.5,tilt=.5,rest=0,raf=0,was='',built=0,tick=0;
 const CS=48,TOP=36,GREY='#8b90a0'; // cell size and the line above the grid, in canvas pixels
 const css=document.createElement('style');css.textContent=`
#sheet:has(.shipEd){width:min(980px,calc(96vw/var(--tz)))}
.shipEd{display:grid;gap:10px}.shipEd canvas{display:block;position:static;inset:auto;z-index:auto;width:100%;height:auto}
#shGrid{width:min(100%,max(560px,(92dvh/var(--tz) - 412px)*2.97))!important;margin:auto;touch-action:none;cursor:crosshair;border-radius:12px;background:#0a0d16;box-shadow:inset 0 0 0 1px #ffffff17}#shGrid:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.shipTop{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);gap:12px}.shStage{position:relative;border-radius:12px;overflow:hidden;background:radial-gradient(ellipse at 50% 62%,#2b3148,#10131f 72%);box-shadow:inset 0 0 0 1px #ffffff17}
#shView{touch-action:none;cursor:grab}#shView:active{cursor:grabbing}.shStage button{position:absolute;right:8px;bottom:8px}.shStage span{position:absolute;left:12px;bottom:10px;font-size:12px;color:#c3c0b8;pointer-events:none}
.shTools{display:grid;gap:8px;align-content:space-between}.shipRow{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.shipEd button[data-s]{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid #ffffff17;border-radius:10px;background:#ffffff0a;color:var(--ink);font:600 13px Space,system-ui,sans-serif;display:inline-flex;align-items:center;gap:8px;justify-content:center;transition:background .12s,border-color .12s}
.shipEd button[data-s]:hover{background:#ffffff16;border-color:#ffffff40}.shipEd button[data-s]:focus-visible{outline:2px solid var(--ink);outline-offset:2px}.shipEd button[data-s].on{border-color:var(--acc);background:#f0b44c1f;box-shadow:inset 0 0 0 1px var(--acc)}.shipEd button[data-s]:disabled{opacity:.4}
#sheet .shipEd button.use[data-s]{background:var(--acc);color:#16110a;border-color:var(--acc);font-weight:700}#sheet .shipEd button.use[data-s]:hover{background:#f6c76a}
.shPaint{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.shipEd .shPaint button{flex-direction:column;gap:5px;padding:7px 2px;font-size:12px;font-weight:500}.shPaint i{width:26px;height:18px;border-radius:6px;box-shadow:inset 0 2px 2px #ffffff59,inset 0 -3px 3px #0000004d}.shPaint i.no{background:repeating-linear-gradient(135deg,#ffffff26 0 3px,transparent 3px 7px);box-shadow:inset 0 0 0 1.5px #ffffff59}
.shPre{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}.shipEd .shPre button{flex-direction:column;gap:0;padding:2px 2px 6px;font-size:11.5px;font-weight:500}.shPre img{width:100%;aspect-ratio:156/80;pointer-events:none}
.shLay{display:grid;grid-template-columns:repeat(4,1fr) auto;gap:6px;align-items:center}.shipEd .shLay button{padding:4px 10px;justify-content:flex-start}.shipEd .shLay canvas{width:69px;height:21px;flex:none}
#shCnt{font-size:12px;color:var(--mute);min-width:104px;text-align:right;font-variant-numeric:tabular-nums}#shCnt b{color:var(--ink);font-size:14px}#shCnt.full b{color:#f08a7a}.shipEd small.hint{color:var(--mute);line-height:1.45;font-size:12px}
.shipRow .use{flex:1}@media(max-width:700px){.shipTop{grid-template-columns:1fr}.shPre{grid-template-columns:repeat(3,1fr)}.shLay{grid-template-columns:repeat(4,1fr)}.shipEd .shLay button{flex-direction:column;gap:3px;padding:5px 2px;font-size:11px}.shipEd .shLay canvas{width:54px;height:16px}#shCnt{grid-column:1/-1;text-align:left}}`;document.head.appendChild(css);
 const btn=(k,t,on,x='')=>'<button type="button" data-s="'+k+'"'+(on==null?'':' class="'+(on?'on':'')+'" aria-pressed="'+!!on+'"')+x+'>'+t+'</button>',calm=()=>window.PLUS_A11Y?.rm||matchMedia('(prefers-reduced-motion:reduce)').matches;
 function html(){return '<div class="shipEd"><div class="shipTop"><div class="shStage"><canvas id="shView" width="960" height="344" role="img" aria-label="Your ship in 3D. Drag to turn it."></canvas><span>Drag to turn</span>'+btn('rot','Turn')+'</div>'+
  '<div class="shTools"><div class="shPaint" id="shTools" role="group" aria-label="Paint"></div><div class="shPre" role="group" aria-label="Starter ships">'+Object.keys(START).map(k=>btn('t:'+k,'<img alt="" src="'+HULL.pic(enc(START[k]),PCOL(),156,80)+'">'+k)).join('')+'</div><div class="shipRow" id="shMore"></div></div></div>'+
  '<div class="shLay" id="shLay" role="group" aria-label="Layer">'+[0,1,2,3].map(i=>btn('l'+i,'<canvas width="138" height="42" aria-hidden="true"></canvas><span>'+['1 Bottom','2','3','4 Top'][i]+'</span>')).join('')+'<span id="shCnt" aria-live="polite"></span></div>'+
  '<canvas id="shGrid" width="'+L*CS+'" height="'+(D*CS+TOP)+'" tabindex="0" role="application" aria-label="Ship grid, 23 long and 7 wide. Arrow keys move, space paints, Page up and Page down change the layer."></canvas>'+
  '<small class="hint">Drag to paint, right-click to erase. Engines, glass and lights are added for you. The thin line is the full width of your paddle: every design catches balls the same.</small>'+LOADOUT.badge()+'</div>'}
 const set=(q,h)=>{const e=$(q);if(e&&e.shH!==h)e.innerHTML=e.shH=h};
 function tools(){const sw=(v,t)=>btn('p'+v,'<i style="background:'+hue(v)+'"></i>'+t,paint===v);
  set('shTools',sw(2,'Yours')+sw(4,'Light')+sw(1,'White')+sw(3,'Metal')+btn('p0','<i class="no"></i>Erase',paint===0));
  set('shMore',btn('mir','Mirror',mirror)+btn('undo','Undo',null,undo.length?'':' disabled')+btn('clear','Clear')+btn('use',VFX.opt.paddle==='custom'&&LOADOUT.k==='custom'?'In use ✓':'Use this ship').replace('<button','<button class="use"'));
  document.querySelectorAll('#shLay button').forEach((b,i)=>{b.classList.toggle('on',i===layer);b.setAttribute('aria-pressed',i===layer)})}
 const PCOL=()=>C[0]||'#bcff32',hue=v=>v===1?'#ecebe6':v===3?GREY:v===4?mix(PCOL(),'#ffffff',.5):PCOL(),mix=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
 // one layer as plates: cells of one paint grow together, free corners are round
 function plates(q,y,s,X0,Y0,r,gap){const v=(x,z)=>x<0||z<0||x>=L||z>=D?0:a[at(x,y,z)];
  for(let z=0;z<D;z++)for(let x=0;x<L;x++){const c=v(x,z);if(!c)continue;const n=v(x,z-1)===c,e=v(x+1,z)===c,b=v(x,z+1)===c,w=v(x-1,z)===c,g=gap,x0=X0+x*s+(w?-.5:g),x1=X0+(x+1)*s-(e?-.5:g),y0=Y0+z*s+(n?-.5:g),y1=Y0+(z+1)*s-(b?-.5:g),k=(p,t)=>p||t?0:r;
   q.fillStyle=hue(c);q.beginPath();q.moveTo((x0+x1)/2,y0);q.arcTo(x1,y0,x1,y1,k(n,e));q.arcTo(x1,y1,x0,y1,k(e,b));q.arcTo(x0,y1,x0,y0,k(b,w));q.arcTo(x0,y0,x1,y0,k(w,n));q.closePath();q.fill();
   if(s>20){if(!n){q.fillStyle='#ffffff66';q.fillRect(x0+k(w,n)*.7,y0+1,x1-x0-(k(w,n)+k(n,e))*.7,3)}if(!b){q.fillStyle='#00000038';q.fillRect(x0+k(b,w)*.7,y1-5,x1-x0-(k(b,w)+k(e,b))*.7,5)}
    q.fillStyle='#00000016';if(e)q.fillRect(x1-1.5,y0+7,2,y1-y0-14);if(b)q.fillRect(x0+7,y1-1.5,x1-x0-14,2)}}}
 function drawGrid(){const cv=$('shGrid');if(!cv)return;const q=cv.getContext('2d'),c=PCOL(),w=cv.width,h=cv.height,rr=(x,z,g,r)=>{const X=x*CS+g,Y=z*CS+TOP+g,s=CS-2*g;q.beginPath();q.moveTo(X+r,Y);q.arcTo(X+s,Y,X+s,Y+s,r);q.arcTo(X+s,Y+s,X,Y+s,r);q.arcTo(X,Y+s,X,Y,r);q.arcTo(X,Y,X+s,Y,r);q.closePath()};
  q.clearRect(0,0,w,h);q.fillStyle='#9a9eb0';q.font='500 20px Space,system-ui,sans-serif';q.textAlign='center';q.fillText('Front, this side faces the arena',w/2,24);
  for(const s of [-1,1]){q.strokeStyle='#9a9eb0';q.lineWidth=2.5;q.beginPath();q.moveTo(w/2+s*180-9,22);q.lineTo(w/2+s*180,13);q.lineTo(w/2+s*180+9,22);q.stroke()}
  q.fillStyle='#ffffff0b';for(let z=0;z<D;z++)for(let x=0;x<L;x++){rr(x,z,2.5,9);q.fill()}
  if(layer){q.globalAlpha=.2;plates(q,layer-1,CS,0,TOP,12,5);q.globalAlpha=1}
  else{q.fillStyle=mix(c,'#0a0d16',.6);q.fillRect(6,TOP+3.5*CS-4,w-12,8)}
  plates(q,layer,CS,0,TOP,12,2.5);
  if(mirror){q.strokeStyle='#ffffff59';q.lineWidth=2;q.setLineDash([7,9]);q.beginPath();q.moveTo(w/2,TOP+2);q.lineTo(w/2,h-3);q.stroke();q.setLineDash([])}
  const m=kb?cur:hov;if(m)for(const [x,al] of mirror&&m[0]!==11?[[L-1-m[0],.45],[m[0],1]]:[[m[0],1]]){q.globalAlpha=al;for(const [k,b] of [['#05060b',9],[kb?'#f0b44c':'#ffffff',4]]){q.strokeStyle=k;q.lineWidth=b;rr(x,m[1],3,9);q.stroke()}q.globalAlpha=1}
  document.querySelectorAll('#shLay canvas').forEach((t,y)=>{const u=t.getContext('2d');u.clearRect(0,0,138,42);u.fillStyle='#ffffff14';u.fillRect(0,0,138,42);plates(u,y,6,0,0,2,0)});
  const n=cnt(a),e=$('shCnt');if(e){e.innerHTML='<b>'+n+'</b> / '+MAX+' blocks';e.className=full>performance.now()||n>=MAX?'full':''}}
 // the 3D picture: turns slowly, follows your finger; while you paint it is rebuilt a few times a second
 function view(t){const cv=$('shView');if(!cv||!document.querySelector('#sheet[open]')){raf=0;return}raf=requestAnimationFrame(view);const dt=Math.min(.1,(t-tick)/1000);tick=t;if(!calm()&&t>rest)spin+=dt*.35;
  const now=performance.now(),s=str();if(s!==was&&now-built>140){was=s;built=now}const k=was+PCOL()+spin.toFixed(3)+tilt.toFixed(3);if(cv.k===k)return;cv.k=k;HULL.show(cv,was,PCOL(),spin,1,tilt)}
 const redraw=drawGrid;
 const push=()=>{undo.push(a.slice());if(undo.length>40)undo.shift()};
 function put(x,z,v){let ch=false;for(const X of mirror?[...new Set([x,L-1-x])]:[x]){const i=at(X,layer,z);if(a[i]===v)continue;if(v&&!a[i]&&cnt(a)>=MAX){full=performance.now()+600;continue}a[i]=v;ch=true}if(ch)save();return ch}
 let sT=0;function save(){try{localStorage.swarmShip=str()}catch{}if(VFX.opt.paddle!=='custom')return;clearTimeout(sT);sT=setTimeout(live,350)}
 function live(){sceneKey='';ensureView();publish()}
 function mount(){was=str();tools();redraw();cancelAnimationFrame(raf);tick=performance.now();raf=requestAnimationFrame(view);
  const cv=$('shView');let grab=null;cv.onpointerdown=e=>{grab=[e.clientX,e.clientY];rest=Infinity;try{cv.setPointerCapture(e.pointerId)}catch{}};cv.onpointermove=e=>{if(!grab)return;spin+=(e.clientX-grab[0])*.011;tilt=Math.max(.12,Math.min(1.35,tilt+(e.clientY-grab[1])*.007));grab=[e.clientX,e.clientY]};cv.onpointerup=cv.onpointercancel=()=>{if(grab){grab=null;rest=performance.now()+4000}};
  const g2=$('shGrid');let down=false,val=0;
  const cell=e=>{const r=g2.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*L),z=Math.floor(((e.clientY-r.top)/r.height*g2.height-TOP)/CS);return x>=0&&x<L&&z>=0&&z<D?[x,z]:null};
  let last=null;const go=e=>{const c=cell(e);if(!c){last=null;return}const [x0,z0]=last||c,n=Math.max(Math.abs(c[0]-x0),Math.abs(c[1]-z0),1);for(let i=0;i<=n;i++)put(Math.round(x0+(c[0]-x0)*i/n),Math.round(z0+(c[1]-z0)*i/n),val);last=c;redraw()};
  g2.oncontextmenu=e=>e.preventDefault();
  g2.onpointerdown=e=>{e.preventDefault();e.stopPropagation();kb=false;down=true;last=null;val=e.button===2?0:paint;push();try{g2.setPointerCapture(e.pointerId)}catch{}go(e)};
  g2.onpointermove=e=>{const c=e.pointerType==='touch'?null:cell(e);if(c?.join()!==hov?.join()||kb&&c){hov=c;kb=false;if(!down)redraw()}if(down)go(e)};g2.onpointerleave=()=>{hov=null;if(!kb)redraw()};g2.onpointerup=g2.onpointercancel=()=>{if(down){down=false;tools();redraw()}};
  g2.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d)cur=[Math.max(0,Math.min(L-1,cur[0]+d[0])),Math.max(0,Math.min(D-1,cur[1]+d[1]))];else if(e.key===' '){push();put(cur[0],cur[1],a[at(cur[0],layer,cur[1])]===paint?0:paint)}else if(e.key==='Paint'||e.key==='Wipe'){if(a[at(cur[0],layer,cur[1])]!==(e.key==='Wipe'?0:paint)){push();put(cur[0],cur[1],e.key==='Wipe'?0:paint)}}else if(e.key==='Enter'){}else if(e.key==='PageUp')layer=Math.min(H-1,layer+1);else if(e.key==='PageDown')layer=Math.max(0,layer-1);else return;e.preventDefault();e.stopPropagation();kb=true;tools();redraw()};
  document.querySelector('.shipEd').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;e.stopPropagation();const k=b.dataset.s;
   if(k[0]==='p'&&k.length===2)paint=+k[1];else if(k[0]==='l')layer=+k[1];else if(k==='mir')mirror=!mirror;else if(k==='rot'){spin+=Math.PI/4;rest=performance.now()+4000}
   else if(k==='undo'){if(undo.length){a=undo.pop();save()}}else if(k==='clear'){push();a=new Uint8Array(N);save()}
   else if(k.startsWith('t:')){push();a=START[k.slice(2)].slice();save()}
   else if(k==='use'){try{localStorage.swarmShip=str()}catch{}VFX.set('paddle','custom')}
   tools();redraw();document.querySelector('.shipEd [data-s="'+k+'"]')?.focus({preventScroll:true})}}
 return {MAX,N,L,D,H,START,enc,dec,cnt,valid,of,mine,picture,publish,html,mount,get a(){return a}}
})();
