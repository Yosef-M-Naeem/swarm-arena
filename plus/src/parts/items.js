// ===== Item buttons (bomb, freeze, wide, ultimate) + between-round card timer. ITEMS.tick(dt) runs every frame (p5). =====
const ITEMS=(()=>{
 const INFO={get ult(){const u=LOADOUT.ult(room.P[0].ultk);return [(u.short||u.name).toUpperCase(),u.icon,'ult']},bomb:['BOMB','bomb','bomb'],freeze:['FREEZE','freeze','item'],wide:['WIDE','wide','item']};
 const st=document.createElement('style');st.textContent=`
#itemBar{position:fixed;left:calc(50% + 214px);bottom:14px;display:flex;gap:6px;z-index:5}
#itemBar.mid{left:50%;transform:translateX(-50%);bottom:84px}#itemBar.touch{left:50%;transform:translateX(-50%);bottom:160px}
#itemBar button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:58px;height:58px;padding:4px 6px;background:#0d0f18ee;border:1px solid var(--line2);border-radius:2px;font:600 9px Space,monospace;letter-spacing:.1em;color:var(--ink)}
#itemBar button:hover,#itemBar button:focus-visible{border-color:var(--ink);outline:0}#itemBar button:disabled{opacity:.45}
#itemBar img{width:24px;height:24px;image-rendering:pixelated}#itemBar kbd{position:absolute;left:-1px;top:-9px;min-width:0;padding:2px 4px;font-size:10px}#itemBar i{position:absolute;right:4px;top:3px;font-style:normal;color:var(--acc)}
#itemBar button.new{border-color:var(--acc);animation:itNew .5s steps(2) 5}@keyframes itNew{50%{background:#3a2f18}}
#itemTip{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:10px;padding:8px 14px;background:#0d0f18ee;border:1px solid var(--acc);border-radius:2px;font:600 13px Space,monospace;letter-spacing:.12em;color:var(--ink);pointer-events:none;white-space:nowrap}
#itemTip img{width:24px;height:24px;image-rendering:pixelated}#itemTip.touch{bottom:228px}
#draftTimer{height:22px;margin:10px auto 0;max-width:360px;position:relative;background:#ffffff14;border:1px solid var(--line2)}#draftTimer b{position:absolute;inset:0 auto 0 0;background:var(--acc);opacity:.55}#draftTimer span{position:relative;font:600 12px/20px Space,monospace;letter-spacing:.14em;color:var(--ink)}#draftTimer.low b{background:#e0614f;opacity:.8}
@media(prefers-reduced-motion:reduce){#itemBar button.new{animation:none}}`;document.head.appendChild(st);
 const bar=document.createElement('div');bar.id='itemBar';bar.hidden=true;document.body.appendChild(bar);
 const tip=document.createElement('div');tip.id='itemTip';tip.hidden=true;tip.setAttribute('role','status');document.body.appendChild(tip);
 let sig='',had={},tipT=0,secs=-1;
 const keyOf=a=>{const b=(CTL.binds()[a]||[]).filter(Boolean),pad=CTL.pad();const c=b.find(x=>(x[0]==='g')===!!pad)||b[0];return c?CTL.label(c):''};
 const icon=k=>{try{return '<img alt="" src="'+ICONS[k].url(24)+'">'}catch{return ''}};
 function use(k){if(!playing||paused||room.P[0].lives<=0)return;if(k==='ult')useUlt();else if(k==='bomb')useBomb();else useItem(0,k)}
 function next(){const k=(room.P[0].inv||[]).find(k=>k!=='bomb');if(k)use(k)} // the "Use item" key
 bar.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;e.preventDefault();e.stopPropagation();use(b.dataset.k)});
 bar.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&e.detail===0)use(b.dataset.k)}); // keyboard activation
 function items(){const p=room.P[0],o=[],n={};if(!playing||paused||p.lives<=0||p.disabled||Net.spec||room.ph!=='play'||MEV.isGun(room,0))return o;
  if(p.ult>=1)o.push({k:'ult',n:1});for(const k of p.inv||[])n[k]=(n[k]||0)+1;
  if(n.bomb||p.m.bomb)o.push({k:'bomb',n:(n.bomb||0)+(p.m.bomb&&!(p.reload>0)?1:0),cd:!n.bomb&&p.reload>0?Math.ceil(p.reload):0});
  for(const k of ['freeze','wide'])if(n[k])o.push({k,n:n[k]});return o}
 function tick(dt){
  const list=items(),touch=isTouch(),s=list.map(x=>x.k+x.n+(x.cd||'')).join()+touch;
  if(s!==sig){sig=s;const first=list.find(x=>x.k!=='bomb'&&x.k!=='ult')?.k;
   bar.innerHTML=list.map(x=>{const [n,ic,a]=INFO[x.k],key=touch||a==='item'&&x.k!==first?'':keyOf(a);return '<button type="button" data-k="'+x.k+'"'+(x.cd?' disabled':'')+' class="'+(x.n>(had[x.k]||0)?'new':'')+'" aria-label="Use '+n+'">'+(key?'<kbd>'+esc(key)+'</kbd>':'')+icon(ic)+(x.cd?x.cd+' S':n)+(x.n>1?'<i>×'+x.n+'</i>':'')+'</button>'}).join('');
   const fresh=list.find(x=>x.n>(had[x.k]||0)&&!x.cd);if(fresh&&room.ph==='play'){const [n,ic,a]=INFO[fresh.k],key=keyOf(a);tip.innerHTML=icon(ic)+'<span>'+n+' READY · '+(touch?'TAP IT':key?'PRESS '+esc(key):'CLICK IT')+'</span>';tip.className=touch?'touch':'';tip.hidden=false;tipT=2.6}
   if(room.ph==='play'){had={};for(const x of list)had[x.k]=x.n}}
  bar.hidden=!list.length;bar.className=touch?'touch':innerWidth<960?'mid':'';
  {const q=COCKPIT.on()?COCKPIT.panel:null,m=q?Math.round(q.h+q.lift):0,side=q&&!touch&&(innerWidth-q.w)/2>300; // first person: beside the dashboard, or above the hood when there is no room
   bar.style.cssText=!q?'':'left:auto;right:'+(side?16:10)+'px;transform:none;bottom:'+(side?14:Math.round(touch&&innerWidth>innerHeight?q.btn+10:m+10))+'px';tip.style.bottom=q?Math.round(innerHeight*(innerWidth<innerHeight?.42:side?.29:.34))+'px':''}
  if(tipT>0&&((tipT-=dt)<=0||!playing||!list.length)){tipT=0;tip.hidden=true}
  if(!playing)had={};
  draftTick(dt)}
 // ---------- card timer: the host (or solo) counts, guests get room.dl in the snapshot; at zero the first card is taken ----------
 function draftTick(dt){
  const d=$('draft'),max=+cfg.draftT||0;
  if(!playing){room.dl=0;return}
  if(Net.role==='client'){if(d.open&&room.ph!=='inter'){offers=[];d.close();clearInput()}else if(room.dl>0)room.dl=Math.max(.01,room.dl-dt)}
  else if(room.ph!=='inter'||!room.gate.size||room.timer>.2||!max)room.dl=0;
  else if(!panel.open){room.dl=room.dl?room.dl-dt:max;
   if(room.dl<=0){room.dl=-.001-Math.max(0,-room.dl);if(room.gate.has(0)&&d.open)auto();
    if(room.dl<-.7){for(const s of [...room.gate])if(s){const o=Net.offers?.[s];if(o?.length)grant(room.P[s],o[0]);delete Net.offers[s];room.gate.delete(s)}
     if(!room.gate.size)room.timer=1.3;if(Net.role==='host'){netDrafts();netMods()}room.dl=0}}}
  if(Net.role==='client'&&d.open&&room.dl>0&&room.dl<.12)auto();
  if(!d.open){if(room.dl>0&&room.ph==='inter')hcap('WAITING FOR OTHER PLAYERS · '+Math.ceil(room.dl),W/2,H*.46,UI.acc,'center',12);secs=-1;return}
  let t=$('draftTimer');if(!t){$('cards').insertAdjacentHTML('beforebegin','<div id="draftTimer" role="timer"><b></b><span></span></div>');t=$('draftTimer')}
  t.hidden=!(room.dl>0);if(t.hidden)return;
  const n=Math.ceil(room.dl);t.firstElementChild.style.width=Math.min(100,room.dl/(room.dlm||max||20)*100)+'%';
  if(n+CXS!==secs){secs=n+CXS;t.lastElementChild.textContent=n+(CXS==='shop'?' S FOR SHOP AND CARDS':' S TO PICK');t.classList.toggle('low',n<=5);if(n<=5)sound(n===1?660:440,.06,n===1?660:440,'square',.025)}}
 function auto(){CXS='cards';CXB=false;if(offers.length){note='TIME UP · FIRST CARD TAKEN';until=clock+2;pick(0)}}
 return {tick,next,use}
})();
