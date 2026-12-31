// ===== Item buttons (bomb, freeze, wide, ultimate) + between-round card timer. ITEMS.tick(dt) runs every frame (p5). =====
const ITEMS=(()=>{
 const INFO={get ult(){const u=LOADOUT.ult(room.P[0].ultk);return [u.short||u.name,u.icon,'ult']},bomb:['Bomb','bomb','bomb'],freeze:['Freeze','freeze','item'],wide:['Wide','wide','item']};
 const st=document.createElement('style');st.textContent=`
#itemBar{position:fixed;display:flex;gap:7px;z-index:5}
#itemBar button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:54px;height:54px;padding:5px 7px 4px;background:#0b0e18d6;box-shadow:inset 0 0 0 1px var(--line2),0 4px 14px #0004;border-radius:var(--r2);font:600 10px Space,system-ui,sans-serif;letter-spacing:.02em;color:var(--softink);transition:transform .12s,background .12s}
#itemBar button:hover,#itemBar button:focus-visible{background:#1b2133f0;color:#fff}#itemBar button:active{transform:scale(.94)}#itemBar button:disabled{opacity:.45}
#itemBar svg.px{width:26px;height:26px}#itemBar .ik{position:absolute;left:50%;top:-9px;transform:translateX(-50%)}#itemBar .ik .gl{margin:0}#itemBar .ik kbd{min-width:18px;padding:3px 5px;font-size:10px;background:#1b2133}#itemBar i{position:absolute;right:5px;top:4px;font-style:normal;color:var(--acc)}
#itemBar [data-k=ult]{box-shadow:inset 0 0 0 1.5px var(--acc),0 0 18px #f0b44c40;color:var(--acc)}
#itemBar button.new{animation:itNew .45s cubic-bezier(.2,1.6,.4,1)}@keyframes itNew{0%{transform:scale(.4);opacity:0}}
#itemTip{position:absolute;bottom:calc(100% + 16px);left:0;display:flex;align-items:center;gap:7px;padding:6px 11px;background:#0b0e18d6;box-shadow:inset 0 0 0 1px var(--line2);border-radius:var(--r1);font:600 12px Space,system-ui,sans-serif;color:var(--ink);pointer-events:none;white-space:nowrap;animation:tin .2s ease-out}#itemTip .gl{margin:0 0 0 2px}
#itemBar.fp #itemTip,#itemBar.end #itemTip{left:auto;right:0}#itemBar.mid #itemTip{left:50%;translate:-50%}
#draftTimer{height:4px;margin:14px auto 22px;max-width:360px;position:relative;background:#ffffff1c;border-radius:4px}#draftTimer b{position:absolute;inset:0 auto 0 0;background:var(--acc);border-radius:4px}#draftTimer span{position:absolute;left:0;right:0;top:9px;font:500 11px/1 Space,system-ui,sans-serif;color:var(--mute)}#draftTimer.low b{background:var(--warn)}#draftTimer.low span{color:var(--warn)}
body.rm #itemBar button.new{animation:none}`;document.head.appendChild(st);
 const bar=document.createElement('div');bar.id='itemBar';bar.hidden=true;document.body.appendChild(bar);
 const tip=document.createElement('div');tip.id='itemTip';tip.hidden=true;tip.setAttribute('role','status');
 let sig='',had={},tipT=0,secs=-1;
 const keyOf=a=>CTL.binds()[a].some(Boolean)?CTL.glyph(a):'';
 const icon=k=>ICONS[k].svg(),known={}; // known: the tip comes once per kind and match, later the button alone is enough
 function use(k){if(!playing||paused||room.P[0].lives<=0)return;if(k==='ult')useUlt();else if(k==='bomb')useBomb();else useItem(0,k)}
 function next(){use((room.P[0].inv||[]).find(k=>k!=='bomb')||'bomb')} // the "Use item" button: freeze / wide first, else the bomb
 bar.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;e.preventDefault();e.stopPropagation();use(b.dataset.k)});
 bar.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&e.detail===0)use(b.dataset.k)}); // keyboard activation
 function items(){const p=room.P[0],o=[],n={};if(!playing||paused||p.lives<=0||p.disabled||Net.spec||room.ph!=='play'||MEV.isGun(room,0))return o;
  if(p.ult>=1)o.push({k:'ult',n:1});for(const k of p.inv||[])n[k]=(n[k]||0)+1;
  if(n.bomb||p.m.bomb)o.push({k:'bomb',n:(n.bomb||0)+(p.m.bomb&&!(p.reload>0)?1:0),cd:!n.bomb&&p.reload>0?Math.ceil(p.reload):0});
  for(const k of ['freeze','wide'])if(n[k])o.push({k,n:n[k]});return o}
 function tick(dt){
  const list=items(),touch=isTouch(),s=list.map(x=>x.k+x.n+(x.cd||'')).join()+touch;
  if(s!==sig){sig=s;const first=list.find(x=>x.k!=='bomb'&&x.k!=='ult')?.k;
   bar.innerHTML=list.map(x=>{const [n,ic,a]=INFO[x.k],key=touch||a==='item'&&x.k!==first?'':keyOf(a);return '<button type="button" data-k="'+x.k+'"'+(x.cd?' disabled':'')+' class="'+(x.n>(had[x.k]||0)?'new':'')+'" aria-label="Use '+n+'">'+(key?'<b class="ik">'+key+'</b>':'')+icon(ic)+(x.cd?x.cd+' s':n)+(x.n>1?'<i>×'+x.n+'</i>':'')+'</button>'}).join('');
   const fresh=list.find(x=>x.n>(had[x.k]||0)&&!x.cd);if(fresh&&room.ph==='play'&&!known[fresh.k]){known[fresh.k]=1;const [n,ic,a]=INFO[fresh.k],key=keyOf(a);tip.innerHTML='<span>'+n+' ready · '+(touch?'tap it':key?'press '+key:'click it')+'</span>';tip.hidden=false;tipT=2.6}
   bar.append(tip);if(room.ph==='play'){had={};for(const x of list)had[x.k]=x.n}}
 if(bar.hidden!==!list.length)bar.hidden=!list.length;
  if(list.length&&!DECK.on){const q=COCKPIT.on()?COCKPIT.panel:null,y=hud.you,m=hud.mob,wd=list.length*61,L=W>H;let c='',s=''; // first person: beside the dashboard, or above the hood when there is no room; arena: next to your panel, or above it
   if(q){const side=!touch&&(W-q.w)/2>wd+26;c='fp';s='right:'+(side?16:10)+'px;bottom:'+(side?14:Math.round(touch&&L?q.btn+12:q.h+q.lift+12))+'px'}
   else if(touch&&L){c='end';s='right:14px;bottom:'+Math.round(H-(m?m.top:H-90)+14)+'px'}
   else if(y&&!touch&&y.x+y.w+12+wd<W)s='left:'+(y.x+y.w+12)+'px;bottom:'+(H-y.y-y.h)+'px';
   else{c='mid';s='left:50%;transform:translateX(-50%);bottom:'+(y?Math.round(H-y.y+14):90)+'px'}
   if(bar.className!==c)bar.className=c;if(bar._s!==s)bar.style.cssText=bar._s=s}
  if(tipT>0&&((tipT-=dt)<=0||!playing||!list.length)){tipT=0;tip.hidden=true}
  if(!playing){had={};for(const k in known)delete known[k]}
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
  if(n+CXS!==secs){secs=n+CXS;t.lastElementChild.textContent=n+(CXS==='shop'?' s for shop and cards':' s to pick');t.classList.toggle('low',n<=5);if(n<=5)sound(n===1?660:440,.06,n===1?660:440,'square',.025)}}
 function auto(){CXS='cards';CXB=false;if(offers.length){note='TIME UP · FIRST CARD TAKEN';until=clock+2;pick(0)}}
 return {tick,next,use}
})();
