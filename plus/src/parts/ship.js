// ===== Ship designer: build your own paddle from blocks. Fixed grid 23 x 7, 4 layers, SHIP.MAX blocks, four paints (white, player colour, grey, light player colour). =====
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
  Racer:mk((x,y,z)=>y===0?(z>=1&&z<=5&&x<=11-Math.abs(z-3)?(x>=8?2:1):0):y===1?(x<=3&&z>=2&&z<=5||x>=9&&z>=2&&z<=4?2:x<=6&&z>=3&&z<=4?1:0):y===2?(x<=1&&z>=3&&z<=5?1:0):0),
  Wing:mk((x,y,z)=>{const c=Math.round(x*.36);return y===0?(z>=c&&z<=c+3?(z===c?2:1):0):y===1?(x<=2&&z<=3?2:x>=10&&z>=c&&z<=c+2?2:0):y===2?(x===0&&z<=2?1:0):0}),
  Fortress:mk((x,y,z)=>y===0?(z>=2&&z<=5?1:0):y===1?(z===2||z===5||x===11&&z>2&&z<5?2:0):y===2?(z===2&&x%2===0?2:0):0),
  Twin:mk((x,y,z)=>y===0?(x>=6&&z<=6?1:z===3?2:0):y===1?(x>=8&&x<=9&&z>=1?2:0):0)};
 let a;try{const s=localStorage.swarmShip;a=dec(s?.[0]==='#'&&valid(s)?s:enc(START.Racer))}catch{a=START.Racer.slice()}
 const str=()=>enc(a),mine=()=>VFX.opt.paddle==='custom'?str():VFX.opt.paddle;
 const of=i=>{if(i===0)return mine();if(!Net.role)return 'classic';const my=Net.role==='client'?Net.seat||0:0;return Net.ships?.[(i+my)%room.N]||'classic'};
 // voxel function for the 3D view; the thin keel always shows the true width of the paddle
 const fn=s=>{const d=dec(s);return (x,y,z)=>{const v=y<H?d[at(x+11,y,z)]:0;return v?' wpgs'[v]:y===0&&z===3?'d':''}};
 function publish(){if(Net.role==='client')netSet({shp:mine()});else if(Net.role==='host'&&!playing)netLobby()}
 // ---------- editor (a screen in the menu sheet) ----------
 let paint=2,layer=0,mirror=true,rot=0,undo=[],cur=[11,3],full=0,kb=false;
 const css=document.createElement('style');css.textContent=`
.shipEd{display:grid;gap:12px}.shipEd canvas{display:block;position:static;inset:auto;z-index:auto;width:100%;height:auto;image-rendering:pixelated;border:1px solid var(--line2);background:#0b0d15;border-radius:2px}
#shGrid{touch-action:none;cursor:crosshair}#shGrid:focus-visible{outline:2px solid var(--acc);outline-offset:2px}#shView{max-width:360px;margin:auto}
#shipBtn{display:none}@media(min-aspect-ratio:9/10){#shipBtn{position:fixed;z-index:3;top:16px;left:calc(max(40px,6vw) + min(300px,34vw) + 8px);display:flex;align-items:center;gap:10px;min-height:54px;padding:6px 14px;border:1px solid var(--line2);border-radius:2px;background:#0b0d15cc;color:var(--ink);font:600 11px Space,monospace;letter-spacing:.12em;text-transform:uppercase}#shipBtn:hover,#shipBtn:focus-visible{border-color:var(--ink);outline:0}#hub [data-hub=ship]{display:none}}@media(max-aspect-ratio:9/10){#hub [data-hub=new]{display:none}}body.play #shipBtn{display:none}
.shipTop{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:center}@media(max-width:640px){.shipTop{grid-template-columns:1fr}}
.shipRow{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.shipRow button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--line2);border-radius:2px;background:#151826;color:var(--ink);font:600 11px Space,monospace;letter-spacing:.1em;text-transform:uppercase;display:inline-flex;align-items:center;gap:8px;justify-content:center}
.shipRow button:hover,.shipRow button:focus-visible{border-color:var(--ink);outline:0}.shipRow button.on{border-color:var(--acc);background:#2a2316}.shipRow button.use{background:var(--acc);color:#0b0c14;border-color:var(--acc);flex:1 1 180px}.shipRow i{width:16px;height:16px;border:1px solid #0008;display:inline-block}
.shipRow .sp{flex:1}#shCnt{font:600 13px Space,monospace;letter-spacing:.08em;color:var(--ink)}#shCnt.full{color:#f08a7a}.shipEd small{color:var(--mute);line-height:1.5}`;document.head.appendChild(css);
 const btn=(k,t,on,x='')=>'<button type="button" data-s="'+k+'"'+(on==null?'':' class="'+(on?'on':'')+'" aria-pressed="'+!!on+'"')+x+'>'+t+'</button>';
 function html(){return '<div class="shipEd"><div class="shipTop"><canvas id="shView" width="420" height="190" role="img" aria-label="Preview of your ship"></canvas>'+
  '<div class="shipRow" id="shTools"></div></div>'+
  '<canvas id="shGrid" width="'+L*24+'" height="'+(D*24+18)+'" tabindex="0" role="application" aria-label="Ship grid, 23 long and 7 wide. Arrow keys move, space paints, Page up and Page down change the layer."></canvas>'+
  '<div class="shipRow" id="shMore"></div><small>Mouse: drag to paint, right-click to erase. The dim line is the full paddle width: it is always there, so the hit area stays the same for every design. Friends see your ship online.</small></div>'}
 function tools(){const c=PCOL();$('shTools').innerHTML=btn('p2','<i style="background:'+c+'"></i>Your colour',paint===2)+btn('p4','<i style="background:'+hue(4)+'"></i>Light colour',paint===4)+btn('p1','<i style="background:#ecebe6"></i>White',paint===1)+btn('p3','<i style="background:'+GREY+'"></i>Grey',paint===3)+btn('p0','Erase',paint===0)+'<span class="sp"></span><span id="shCnt" aria-live="polite"></span>';
  $('shMore').innerHTML=[0,1,2,3].map(i=>btn('l'+i,'Layer '+(i+1),layer===i)).join('')+btn('mir','Mirror',mirror)+btn('undo','Undo',null,undo.length?'':' disabled')+btn('clear','Clear')+btn('rot','Turn preview')+
   '<span class="sp"></span>'+Object.keys(START).map(k=>btn('t:'+k,k)).join('')+btn('use',VFX.opt.paddle==='custom'?'In use ✓':'Use this ship').replace('<button','<button class="use"')}
 const GREY='#7d818f',PCOL=()=>C[0]||'#bcff32',hue=v=>v===1?'#ecebe6':v===3?GREY:v===4?'#'+[1,3,5].map(i=>Math.round((parseInt(PCOL().slice(i,i+2),16)+255)/2).toString(16).padStart(2,'0')).join(''):PCOL(),shade=(h,k)=>{const n=parseInt(h.slice(1),16);return 'rgb('+[n>>16,n>>8&255,n&255].map(v=>Math.round(v*k)).join()+')'};
 function drawGrid(){const cv=$('shGrid');if(!cv)return;const q=cv.getContext('2d'),c=PCOL();q.fillStyle='#0b0d15';q.fillRect(0,0,cv.width,cv.height);q.fillStyle='#8a8ea1';q.font='600 11px Space,monospace';q.textAlign='center';q.fillText('FRONT · FACES THE ARENA',cv.width/2,12);
  for(let z=0;z<D;z++)for(let x=0;x<L;x++){const X=x*24,Y=z*24+18,v=a[at(x,layer,z)],b=layer?a[at(x,layer-1,z)]:0;q.fillStyle=(x+z)%2?'#141724':'#181c2b';q.fillRect(X,Y,23,23);
   if(!v&&b){q.globalAlpha=.28;q.fillStyle=hue(b);q.fillRect(X+5,Y+5,13,13);q.globalAlpha=1}
   if(!v&&layer===0&&z===3){q.fillStyle=shade(c,.35);q.fillRect(X,Y+9,23,5)}
   if(v){const h=hue(v);q.fillStyle=h;q.fillRect(X,Y,23,23);q.fillStyle=shade(h,.7);q.fillRect(X,Y+18,23,5)}}
  if(kb)for(const [k,w] of [['#05060b',6],['#f0b44c',3]]){q.strokeStyle=k;q.lineWidth=w;q.strokeRect(cur[0]*24+1,cur[1]*24+19,21,21)}
  const n=cnt(a),e=$('shCnt');if(e){e.textContent=n+' / '+MAX+' BLOCKS';e.className=full>performance.now()||n>=MAX?'full':''}}
 function drawView(){const cv=$('shView');if(!cv)return;const q=cv.getContext('2d'),c=PCOL(),s=11;q.fillStyle='#0b0d15';q.fillRect(0,0,cv.width,cv.height);
  const R=(x,z)=>rot===0?[x,z]:rot===1?[z,L-1-x]:rot===2?[L-1-x,D-1-z]:[D-1-z,x],W2=rot%2?D:L,Z2=rot%2?L:D,l=[];
  for(let y=0;y<H;y++)for(let z=0;z<D;z++)for(let x=0;x<L;x++){const v=a[at(x,y,z)]||(y===0&&z===3?9:0);if(v)l.push([...R(x,z),y,v])}
  l.sort((p,r)=>p[0]+p[1]+p[2]-r[0]-r[1]-r[2]||p[2]-r[2]);const ox=cv.width/2-(W2-Z2)*s/2,oy=cv.height/2-(W2+Z2-2)*s/4+s*.6;
  for(const [x,z,y,v] of l){const h=v===9?'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*.45).toString(16).padStart(2,'0')).join(''):hue(v),X=ox+(x-z)*s,Y=oy+(x+z)*s/2-y*s;
   const f=(k,p)=>{q.fillStyle=shade(h,k);q.beginPath();p.forEach(([u,w],i)=>i?q.lineTo(X+u,Y+w):q.moveTo(X+u,Y+w));q.fill()};
   f(1,[[0,-s/2],[s,0],[0,s/2],[-s,0]]);f(.78,[[-s,0],[0,s/2],[0,s*1.5],[-s,s]]);f(.58,[[s,0],[0,s/2],[0,s*1.5],[s,s]])}}
 const redraw=()=>{drawGrid();drawView()};
 const push=()=>{undo.push(a.slice());if(undo.length>40)undo.shift()};
 function put(x,z,v){let ch=false;for(const X of mirror?[...new Set([x,L-1-x])]:[x]){const i=at(X,layer,z);if(a[i]===v)continue;if(v&&!a[i]&&cnt(a)>=MAX){full=performance.now()+600;continue}a[i]=v;ch=true}if(ch)save();return ch}
 let sT=0;function save(){try{localStorage.swarmShip=str()}catch{}if(VFX.opt.paddle!=='custom')return;clearTimeout(sT);sT=setTimeout(live,350)}
 function live(){sceneKey='';ensureView();publish()}
 function mount(){tools();redraw();const g2=$('shGrid');let down=false,val=0;
  const cell=e=>{const r=g2.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*L),z=Math.floor(((e.clientY-r.top)/r.height*g2.height-18)/24);return x>=0&&x<L&&z>=0&&z<D?[x,z]:null};
  let last=null;const go=e=>{const c=cell(e);if(!c){last=null;return}const [x0,z0]=last||c,n=Math.max(Math.abs(c[0]-x0),Math.abs(c[1]-z0),1);for(let i=0;i<=n;i++)put(Math.round(x0+(c[0]-x0)*i/n),Math.round(z0+(c[1]-z0)*i/n),val);last=c;redraw()};
  g2.oncontextmenu=e=>e.preventDefault();
  g2.onpointerdown=e=>{e.preventDefault();e.stopPropagation();kb=false;down=true;last=null;val=e.button===2?0:paint;push();try{g2.setPointerCapture(e.pointerId)}catch{}go(e)};
  g2.onpointermove=e=>{if(down)go(e)};g2.onpointerup=g2.onpointercancel=()=>{if(down){down=false;tools();redraw()}};
  g2.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d)cur=[Math.max(0,Math.min(L-1,cur[0]+d[0])),Math.max(0,Math.min(D-1,cur[1]+d[1]))];else if(e.key===' '){push();put(cur[0],cur[1],a[at(cur[0],layer,cur[1])]===paint?0:paint)}else if(e.key==='Paint'||e.key==='Wipe'){if(a[at(cur[0],layer,cur[1])]!==(e.key==='Wipe'?0:paint)){push();put(cur[0],cur[1],e.key==='Wipe'?0:paint)}}else if(e.key==='Enter'){}else if(e.key==='PageUp')layer=Math.min(H-1,layer+1);else if(e.key==='PageDown')layer=Math.max(0,layer-1);else return;e.preventDefault();e.stopPropagation();kb=true;tools();redraw()};
  document.querySelector('.shipEd').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;e.stopPropagation();const k=b.dataset.s;
   if(k[0]==='p'&&k.length===2)paint=+k[1];else if(k[0]==='l')layer=+k[1];else if(k==='mir')mirror=!mirror;else if(k==='rot')rot=(rot+1)%4;
   else if(k==='undo'){if(undo.length){a=undo.pop();save()}}else if(k==='clear'){push();a=new Uint8Array(N);save()}
   else if(k.startsWith('t:')){push();a=START[k.slice(2)].slice();save()}
   else if(k==='use'){try{localStorage.swarmShip=str()}catch{}VFX.set('paddle','custom')}
   tools();redraw();document.querySelector('.shipEd [data-s="'+k+'"]')?.focus({preventScroll:true})}}
 return {MAX,N,L,D,H,START,enc,dec,cnt,valid,of,fn,mine,publish,html,mount,get a(){return a}}
})();
