// ===== PLUS cards meta layer (CARDS agent): coins, reroll / banish / skip, shop, run modifiers, seeds, codex =====
// Card data and helpers are in p1.js. This file wraps Engine.step / Engine.startGame, the draft (showDraft, pick,
// upgradeCard) and the net hooks (hostInput, netDrafts, guestPeers) by name, so no other file needs editing.
const CXK={coin:'#f0c35a'};
// ---------- pixel card art for the new categories (12x10 grids: x = card colour, w = white, d = shade) ----------
const CX_ART={
 10:['....xxxx....','..xxwwxxxx..','.xwwxxxxxxd.','.xwxxwwxxxd.','xwxxwxxxxxxd','xwxxxwwxxxxd','.xxxxxxwxxd.','.xxxxwwxxxd.','..xxxxxxdd..','....dddd....'],
 11:['...xxxxxx...','..xxxxxxxx..','.xxxxxxxxxx.','.xddxxxxddx.','.xddxxxxddx.','.xxxxddxxxx.','..xxxxxxxx..','...xdxdxd...','...xdxdxd...','............'],
 12:['.....ww.....','....wxxw....','...wxxxxw...','..xxx..xxx..','.xx......xx.','.....xx.....','....xxxx....','...xx..xx...','..xx....xx..','.xx......xx.'],
 13:['...xxxxxx...','..xwwxxxxx..','.xwxxxxxxxd.','xxxxxxxxxxdd','.xxxxxxxxdd.','..xxxxxxdd..','...xxxxdd...','....xxdd....','.....dd.....','............'],
 14:['..xxxxxx....','..xwwwwx....','..xwxxxxxx..','..xwxwwwwx..','..xxxwxxxxxx','....xwxwwwwx','....xxxwxxwx','......xwxxwx','......xxxxxx','............'],
 15:['.x..........','.xxxxxxxx...','.xxwwxxxxx..','.xxxxxxwwxx.','.xxxxxxxxx..','.xxxxxxxx...','.x..........','.x..........','.x..........','xxx.........']};
function cxArt(cat){
 const g=CX_ART[cat];if(!g)return '';const S=8,ox=32,oy=15,col={x:'currentColor',w:'#ffffff',d:'#2a2340'};let o='<g stroke="none" shape-rendering="crispEdges">';
 g.forEach((row,y)=>{let x=0;while(x<row.length){const ch=row[x];if(ch==='.'){x++;continue}let e=x;while(e<row.length&&row[e]===ch)e++;o+='<rect x="'+(ox+x*S)+'" y="'+(oy+y*S)+'" width="'+(e-x)*S+'" height="'+S+'" fill="'+col[ch]+'"/>';x=e}});
 return o+'</g>'}
const cxCoinIcon='<svg viewBox="32 15 96 80" aria-hidden="true" style="width:16px;height:14px">'+cxArt(10)+'</svg>';
// ---------- styles for the draft bar, shop, badges and the run picker ----------
document.head.insertAdjacentHTML('beforeend','<style id="cardsCss">'+
 '#cardCash{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--mute);margin-top:6px;min-height:1.3em}#cardCash b{color:#f0c35a;font-weight:700}#cardCash i{font-style:normal;color:#cfcbc0}'+
 '#cardBar{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;margin:-4px 0 12px}'+
 '#cardBar button,#cardShop button{min-height:44px;padding:6px 12px;border:1px solid var(--line2);border-bottom-width:2px;border-radius:2px;background:#151826;color:var(--ink);font:600 11px Space,monospace;letter-spacing:.12em;text-transform:uppercase}'+
 '#cardBar button:hover,#cardShop button:hover,#cardBar button:focus-visible,#cardShop button:focus-visible{border-color:var(--ink);outline:0}'+
 '#cardBar button[disabled],#cardShop button[disabled]{opacity:.42;cursor:default}#cardBar button.on{border-color:#e0614f;color:#f08a7a}'+
 '#cardBar .coins{display:inline-flex;align-items:center;gap:6px;padding:0 10px;color:#f0c35a;font:700 15px Space,monospace;letter-spacing:.08em}'+
 '#cardBar kbd,#cardShop kbd{min-width:18px;padding:2px 4px;font-size:10px;margin:0 6px 0 0}'+
 '#cardShop{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:stretch;margin-bottom:12px}#cardShop>span{align-self:center;font-size:10px;letter-spacing:.24em;color:var(--mute)}'+
 '#cardShop button{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;max-width:250px;text-transform:none;letter-spacing:.04em}'+
 '#cardShop button b{color:#e0a862;letter-spacing:.14em;text-transform:uppercase}#cardShop button em{font-style:normal;color:#b9b6ad;font-weight:400}#cardShop button u{text-decoration:none;color:#f0c35a}'+
 '#cards button .ctag{position:absolute;top:-10px;left:50%;transform:translateX(-50%);font-size:9px;font-weight:700;letter-spacing:.2em;padding:3px 7px;background:#0c0e17;border:1px solid var(--rar);color:var(--rar);white-space:nowrap}'+
 '#cards button .chip{font-size:10px;letter-spacing:.12em;color:#a9dc8f;text-transform:uppercase}#cards button .chip.evo{color:#f4efe3}'+
 '#cards button.foil{background:repeating-linear-gradient(135deg,#121522 0 9px,#171a2a 9px 18px)}#cards button.cursed{background:#17121f}'+
 '#cards.banish button{outline:1px dashed #e0614f;outline-offset:3px}#cards.banish button:hover{border-color:#e0614f}'+
 '#runField select{font:600 12px Space,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--ink);background:#0b0d15cc;border:1px solid var(--line2);border-radius:2px;padding:0 8px;height:34px;cursor:pointer;max-width:100%}'+
 '#runField select:hover,#runField select:focus-visible{border-color:var(--ink);outline:0}#runField select option{background:#11131d;color:var(--ink)}#runField select:disabled{opacity:.45}'+
 '#runDesc{display:block;font-size:11px;letter-spacing:.04em;color:var(--mute);margin-top:4px;line-height:1.35}'+
 '#draft.shopStep #cards,#draft.shopStep .hint,#draft:not(.shopStep) #cardShop{display:none}#draft.shopStep[open]{display:flex;flex-direction:column}#draftTimer{width:100%}#draft.shopStep #cardShop{order:1;margin:18px 0}#draft.shopStep #cardBar{order:2;margin:0 0 6px}#draft.shopStep #cardShop button{flex:1 1 200px;max-width:none;min-height:96px;padding:14px}#cardBar #cbGo{background:var(--acc);color:#0b0c14;border-color:var(--acc);min-width:200px}#cbGo kbd{color:var(--ink)}'+
 '@media(max-aspect-ratio:9/10){#cardShop button{max-width:none;flex:1 1 40%}}'+
 '</style>');

// ---------- run modifier picker on the main menu ----------
(()=>{
 const f=$('matchSetup')?.closest('.field');if(!f)return;
 try{RUN.pick=localStorage.swarmPlusRun||'none'}catch{}
 if(!RUN_MODS.some(m=>m[0]===RUN.pick))RUN.pick='none';
 f.insertAdjacentHTML('afterend','<div class="field" id="runField"><span class="lab">Run</span><div><select id="runMod" aria-label="Run modifier" title="Run modifier">'+
  RUN_MODS.map(m=>'<option value="'+m[0]+'">'+m[1]+'</option>').join('')+'</select><small id="runDesc"></small></div></div>');
 const sel=$('runMod'),show=()=>{const m=RUN_MODS.find(m=>m[0]===RUN.pick);$('runDesc').textContent=RUN.pick==='daily'?'Daily · '+dailyMod()[1]+' · '+dailyMod()[2]:m[2]};
 sel.value=RUN.pick;show();
 sel.onchange=()=>{RUN.pick=sel.value;try{localStorage.swarmPlusRun=RUN.pick}catch{}show();sel.blur()};
 setInterval(()=>{const g=Net.role==='client';if(sel.disabled!==g){sel.disabled=g;sel.title=g?'The host picks the run modifier':'Run modifier'}},600);
})();
function dayNum(){const d=new Date();return d.getUTCFullYear()*10000+(d.getUTCMonth()+1)*100+d.getUTCDate()}
function dailyMod(){const ms=RUN_MODS.filter(m=>m[0]!=='none'&&m[0]!=='daily');return ms[Math.floor(Date.UTC(new Date().getUTCFullYear(),new Date().getUTCMonth(),new Date().getUTCDate())/864e5)%ms.length]}

// ---------- economy ----------
let CXdirty=false,CXlastM=0;
const cxPrice=(p,it)=>Math.max(1,Math.round(((it<0?4:CARDS[it][5].cost)+(p.m.px||0))*(has(p,'Jackpot')?.75:1)));
const cxRerollCost=p=>(p.m.rr||0)<(p.m.fr||0)?0:1+(p.m.rr||0)-(p.m.fr||0);
const cxPauper=p=>RUN.mod==='pauper'&&isHuman(p);
function cxCoin(r,s,n){const p=r.P[s];if(!p||n<=0||cxPauper(p))return;p.m.coin=(p.m.coin||0)+n;r.ev.push(['coin',...cardSpot(p),s,n]);CXdirty=true}
function cxFx(r,s,kind,x,y){if(x==null)[x,y]=cardSpot(r.P[s]);r.ev.push(['cfx',Math.round(x),Math.round(y),s,kind])}
const roundCoin=lv=>1+2*Math.max(1,lv); // round 1 pays 3, round 2 pays 5, round 3 pays 7 ...; skipping the draft pays the same again
function cxRoundEnd(r){
 r.P.forEach((p,s)=>{
  if(p.lives<=0||p.disabled)return;const x=cc(p),cash=[];
  p.m.rr=0;
  if(!cxPauper(p)){
   const cap=3+(p.m.icap||0),it=Math.min(cap,Math.floor((p.m.coin||0)/5))*(has(p,'Midas')?2:1);
   cash.push(['round',roundCoin(r.lv)]);if(x.lostLv!==r.lv)cash.push(['no damage',1]);if(it)cash.push(['interest',it]);
   if(has(p,'Midas')){const n=[...p.taken].filter(i=>kindOf(i)==='relic').length;if(n)cash.push(['midas',n])}
   if(has(p,'Abacus')&&p.lives>3)cash.push(['abacus',p.lives-3]);
   if(isHuman(p)&&RUN.mod==='cursed')cash.push(['cursed run',2]);
   const tot=cash.reduce((a,c)=>a+c[1],0);cxCoin(r,s,tot)}
  x.cash=cash;
  if(!r.seats[s]){ // bots shop too: a relic when they can afford it, a heal when low
   x.shop.forEach((it,k)=>{if(x.bought.includes(k))return;const c=cxPrice(p,it);if(p.m.coin>=c+(it<0?0:3)&&(it>=0||p.lives<=2)&&(it<0||x.bought.length<1)){p.m.coin-=c;x.bought.push(k);if(it<0)heal(p,1);else grant(p,it)}})}
 });
 CXdirty=true}
function cxRoundStart(r){
 r.P.forEach((p,s)=>{if(p.lives<=0||!p.taken.size)return;
  if(has(p,'Warm Up'))p.guard=Math.max(p.guard,1);
  if(has(p,'Bastion'))p.guard=Math.max(p.guard,3);
  if(has(p,'Iron Heart')&&r.lv%4===0){heal(p,1);cxFx(r,s,'heal')}
  if(has(p,'Firebird')&&r.lv%3===0&&!p.m.phoenix){p.m.phoenix=1;cxFx(r,s,'phoenix')}});
 CXdirty=true}
function cxNear(r,x,y,s,max=40){let best=null,bd=max;for(const b of r.balls){if(b.z>0||(s!=null&&b.last!==s))continue;const d=Math.hypot(b.x-x,b.y-y);if(d<bd){bd=d;best=b}}return best}
function cxHot(r,b,p,s){if(!b)return;b.hot=3;b.xd=Math.max(b.xd||0,p.m.dmg||0);cxFx(r,s,'crit',b.x,b.y)}
function cxSplit(r,b,s){if(!b||r.balls.length>60||MEV.full(r))return;const a=.32,c=Math.cos(a),n=Math.sin(a),{vx,vy}=b;
 b.vx=vx*c-vy*n;b.vy=vx*n+vy*c;
 r.balls.push({id:r.nid++,x:b.x,y:b.y,z:0,vz:0,vx:vx*c+vy*n,vy:-vx*n+vy*c,hot:b.hot||0,xd:b.xd||0,last:b.last,prev:b.prev,cap:-1,surge:.4,trail:[]});
 cxFx(r,s,'split',b.x,b.y)}
// ---------- engine wrapper: react to the step's events on the host / solo ----------
const cxStep0=Engine.step;
Engine.step=function(r){
 const n0=r.ev.length;cxStep0(r);
 if(Net.role==='client')return;
 const E=r.ev,n1=E.length;
 for(let k=n0;k<n1;k++){const e=E[k],t=e[0];
  if(t==='h'){const s=e[3],p=r.P[s];if(!p?.taken.size)continue;const x=cc(p),h=++x.hits,b=cxNear(r,e[1],e[2],s);
   if(has(p,'Tip Jar')&&h%4===0)cxCoin(r,s,1);
   if(has(p,'Jackpot')&&h%2===0)cxCoin(r,s,1);
   if(has(p,'Snowball')&&h%5===0&&(p.m.stk||0)<40){p.m.stk=(p.m.stk||0)+1;CXdirty=true}
   if(has(p,'Metronome')&&h%6===0)cxHot(r,b,p,s);
   else if(has(p,'Crit Lens')&&Math.random()<.2)cxHot(r,b,p,s);
   if(has(p,'Mitosis')&&h%10===0)cxSplit(r,b,s)}
  else if(t==='g'){const s=e[3],dmg=e[4],a=e[5],v=r.P[s];if(!dmg||!v)continue;cc(v).lostLv=r.lv;
   if(has(v,'Spite')&&v.guard<3&&v.lives>0){v.guard++;cxFx(r,s,'shield')}
   if(has(v,'Thorn Crown')){cxCoin(r,s,2);if(a>=0&&a!==s&&r.P[a])r.P[a].score=Math.max(0,r.P[a].score-20)}
   const A=a>=0&&a!==s?r.P[a]:null;
   if(A&&A.lives>0){if(has(A,'Bounty Hunter'))cxCoin(r,a,2*dmg);if(has(A,'Leech')&&A.lives<9&&Math.random()<1/3){heal(A,1);cxFx(r,a,'heal')}}}
  else if(t==='wall'){const b=cxNear(r,e[1],e[2],null,30);if(!b||b.last<0)continue;const p=r.P[b.last];if(!p?.taken.size)continue;
   const m=(has(p,'Bank Shot')?.12:0)*(has(p,'Perpetual Motion')?2:1);
   if(m){const sp=Math.hypot(b.vx,b.vy)||1,q=Math.min(1500,sp*(1+m))/sp;b.vx*=q;b.vy*=q}}
  else if(t==='bl'){const s=e[3],p=r.P[s];if(!p?.taken.size)continue;
   const shot=r.balls.filter(b=>b.last===s&&b.bolt>.27);
   if(has(p,'Echo Chamber')&&shot.length>=3){p.cd*=.5;cxFx(r,s,'echo')}
   if(has(p,'Smart Missile'))shot.forEach(b=>{b.hot=3;b.xd=Math.max(b.xd||0,p.m.dmg||0)})}
  else if(t==='rend')cxRoundEnd(r);
  else if(t==='lv')cxRoundStart(r)}
 if(r.ph==='play')cxTick(r);
 if(CXdirty&&Net.role==='host'&&clock-CXlastM>.5){CXdirty=false;CXlastM=clock;netMods()}
};
function cxTick(r){
 const c=r.c,dt=Engine.DT,A=c.A,bs=c.base(r.lv)*.8;
 for(let s=0;s<r.N;s++){const p=r.P[s];if(p.lives<=0||!p.taken.size)continue;
  if(has(p,'Napalm')&&p.reload>8)p.reload=8;
  const gw=has(p,'Gravity Well'),slow=has(p,'Event Horizon')?.5:has(p,'Time Dilation')?.7:0;if(!gw&&!slow)continue;
  for(const b of r.balls){if(b.z>0||b.cap>=0)continue;
   let [lx,ly]=Engine.toL(c,s,b.x,b.y);if(ly<A-330)continue;
   let [vx,vy]=Engine.toL(c,s,b.vx,b.vy),ch=false;
   if(gw&&vy>0&&ly<c.PY&&Math.abs(lx-p.u)>width(p)*.6){vx+=Math.max(-1,Math.min(1,(p.u-lx)/200))*520*dt;ch=true}
   if(slow&&!(b.bolt>0)){const v=Math.hypot(vx,vy),lo=bs*slow;if(v>lo){const q=Math.max(lo/v,1-3*dt);vx*=q;vy*=q;ch=true}}
   if(ch)[b.vx,b.vy]=Engine.toW(c,s,vx,vy)}}}
// ---------- run start: fresh card state, seed, modifier ----------
const cxStart0=Engine.startGame;
Engine.startGame=function(r){
 cxStart0(r);r.P.forEach(p=>{delete p.cc});CXdirty=true;
 if(Net.role==='client'||!r.seats.some(Boolean)){if(!r.seats.some(Boolean))RUN.mod='none';return}
 const url=+new URLSearchParams(location.search).get('seed');
 if(RUN.pick==='daily'){RUN.seed=dayNum();RUN.mod=dailyMod()[0]}else{RUN.mod=RUN.pick;RUN.seed=url>0?url|0:1+Math.floor(Math.random()*999998)}
 try{if(typeof getGameMode==='function'&&getGameMode()==='daily'&&RULES.daily)RUN.seed=(+RULES.daily().seed|0)||RUN.seed}catch{}
 const mi=CARDS.findIndex(c=>c[5]?.k==='mod'&&c[5].id===RUN.mod);
 r.P.forEach((p,s)=>{if(r.seats[s]&&mi>=0)grant(p,mi)});
 r.ev=r.ev.filter(e=>e[0]!=='cfx');
};
// ---------- draft actions: reroll, banish, skip, buy (host-authoritative) ----------
let CXS='cards',CXB=false,CXN=Math.floor(Math.random()*1e6),CXV=null;const CXseen={};
function cxOffers(s){return s===0?offers:Net.offers?.[s]}
function cardAct(s,act,arg){
 const p=room.P[s];if(!p||room.ph!=='inter'||!room.gate.has(s))return false;
 const x=cc(p);let o=cxOffers(s);if(!o)return false;o=[...o];arg=arg|0;
 if(act==='rr'){const c=cxRerollCost(p);if((p.m.coin||0)<c)return false;p.m.coin-=c;p.m.rr=(p.m.rr||0)+1;o=offerFor(p,room.lv)}
 else if(act==='ban'){if((p.m.ban||0)<=0||o[arg]==null)return false;const i=o[arg];x.banned.add(i);p.m.ban--;
  const R=cardRng(s,room.lv,99,x.n++),n=drawCard(p,R,CARDS[i][2]>3?1:CARDS[i][2],o);if(n>=0)o[arg]=n;else o.splice(arg,1)}
 else if(act==='buy'){const it=x.shop[arg];if(it==null||x.bought.includes(arg))return false;const c=cxPrice(p,it);
  if((p.m.coin||0)<c||(it<0&&p.lives>=9))return false;p.m.coin-=c;x.bought.push(arg);if(it<0)heal(p,1);else grant(p,it);room.ev.push(['cfx',...cardSpot(p),s,'buy'])}
 else if(act==='skip'){if(!cxPauper(p))p.m.coin=(p.m.coin||0)+roundCoin(room.lv);room.gate.delete(s);if(!room.gate.size)room.timer=1.3;o=null;room.ev.push(['cfx',...cardSpot(p),s,'skip'])}
 else return false;
 if(s===0)offers=o||[];else if(o)Net.offers[s]=o;else delete Net.offers[s];
 if(Net.role==='host'){netDrafts();netMods()}
 return true}
function cxDo(act,arg){
 if(!$('draft').open)return;
 if(Net.role==='client'){netSet({cx:[room.lv,++CXN,act,arg|0]});if(act==='skip'){offers=[];$('draft').close();clearInput()}cxBeep(act);return}
 if(!cardAct(0,act,arg)){cxBeep('no');return}
 cxBeep(act);
 if(act==='skip'){offers=[];$('draft').close();clearInput();return}
 cxRender()}
function cxBeep(k){try{if(typeof SFX!=='undefined'&&SFX.ui)SFX.ui(k==='no'?'tick':k==='buy'||k==='rr'?'join':'pick')}catch{}}
// ---------- draft rendering ----------
function cxView(){ // shop / foil / bought for the local player
 if(Net.role==='client')return CXV&&CXV.lv===room.lv?CXV:{shop:[],bought:[],foil:new Set()};
 const x=cc(room.P[0]);return {shop:x.shop,bought:x.bought,foil:x.foil,cash:x.cash}}
const cxUC0=upgradeCard;
upgradeCard=function(i,j){
 const c=CARDS[i],p=room.P[0],v=cxView(),k=kindOf(i);
 let h=cxUC0(i,j);
 if(c[3]>=10)h=h.replace(/(<svg[^>]*>)[\s\S]*?<\/svg>/,(m,a)=>a+'<circle cx="80" cy="55" r="51" opacity=".3" stroke-dasharray="2 7"/>'+cxArt(c[3])+'</svg>');
 const cls=(v.foil?.has(i)?' foil':'')+(k==='curse'?' cursed':'');
 if(cls)h=h.replace('<button class="','<button class="'+cls.trim()+' ');
 let tag=v.foil?.has(i)?'FOIL · COUNTS TWICE':k==='curse'?'CURSED':k==='evo'?'EVOLUTION':'',chip='';
 if(c[2]<4){const n=setCount(p,c[3]),sb=CARDS.findIndex(q=>q[5]?.k==='set'&&q[5].cat===c[3]);if(sb>=0&&!p.taken.has(sb)&&n>0)chip='<span class="chip">SET '+Math.min(3,n+1)+'/3'+(n+1>=3?' · '+CARDS[sb][0]:'')+'</span>';
  const ev=CARDS.find(q=>q[5]?.k==='evo'&&q[5].need.includes(c[0])&&!p.taken.has(CI[q[0]]));if(ev){const other=ev[5].need.find(n=>n!==c[0]);chip+='<span class="chip evo">'+(has(p,other)?'UNLOCKS ':'+ '+other+' → ')+ev[0]+'</span>'}}
 else if(k==='evo')chip='<span class="chip evo">'+c[5].need.join(' + ')+'</span>';
 if(c[2]>=4)h=h.replace(/<i>[^<]*<\/i>/,'<i>'+TIERS[c[2]][0]+'</i>');
 if(tag)h=h.replace('<small>','<span class="ctag">'+tag+'</span><small>');
 if(chip)h=h.replace('</strong>','</strong>'+chip);
 return h};
function cxRender(){$('cards').innerHTML=offers.map((i,j)=>upgradeCard(i,j)).join('');cxDecor()}
function cxDecor(){
 const d=$('draft');if(!d?.open)return;const p=room.P[0],v=cxView(),coin=p.m.coin||0,pau=cxPauper(p)&&Net.role!=='client';
 offers.forEach(i=>CODEX.mark(i,0));(v.shop||[]).forEach(i=>i>=0&&CODEX.mark(i,0));
 $('cards').classList.toggle('banish',CXB);
 const shop=CXS==='shop';d.classList.toggle('shopStep',shop);d.querySelector('h2').textContent=shop?'SHOP':'CHOOSE AN UPGRADE';
 $('reason').textContent='ROUND '+String(room.lv).padStart(2,'0')+' CLEAR   /   '+(shop?'1 OF 2 · SPEND YOUR COINS':'2 OF 2 · PICK ONE');
 let cash=$('cardCash');if(!cash){$('reason').insertAdjacentHTML('afterend','<div id="cardCash"></div>');cash=$('cardCash')}
 const mod=Net.role==='client'?'':(RUN.mod!=='none'?' · '+(CARDS.find(c=>c[5]?.id===RUN.mod)?.[0]||'')+(RUN.pick==='daily'?' (daily)':''):'');
 cash.innerHTML=(v.cash?.length?v.cash.map(([l,n])=>'<i>+'+n+'</i> '+l).join(' · ')+' &nbsp;/&nbsp; ':'')+(Net.role==='client'?'':'seed <i>'+RUN.seed+'</i>')+mod;
 let bar=$('cardBar');if(!bar){$('cards').insertAdjacentHTML('afterend','<div id="cardBar"></div><div id="cardShop"></div>');bar=$('cardBar')}
 const rc=cxRerollCost(p),ban=p.m.ban||0;
 bar.innerHTML='<span class="coins" title="Coins">'+cxCoinIcon+' '+coin+'</span>'+
  (shop?'<button id="cbGo"><kbd>Enter</kbd>Next: cards</button>':((v.shop||[]).length?'<button id="cbShop">Back to shop</button>':'')+
  '<button id="cbRe"'+(coin<rc?' disabled':'')+'><kbd>R</kbd>Reroll · '+(rc?rc+'c':'free')+'</button>'+
  '<button id="cbBan"'+(ban<=0?' disabled':'')+' class="'+(CXB?'on':'')+'" aria-pressed="'+CXB+'"><kbd>B</kbd>'+(CXB?'Pick a card to banish':'Banish · '+ban+' left')+'</button>'+
  '<button id="cbSkip"><kbd>S</kbd>Skip'+(pau?'':' · +'+roundCoin(room.lv)+'c')+'</button>');
 if(shop)$('cbGo').onclick=cxNext;else{if($('cbShop'))$('cbShop').onclick=()=>{CXS='shop';CXB=false;cxDecor()};$('cbRe').onclick=()=>cxDo('rr');$('cbBan').onclick=()=>{CXB=!CXB;cxDecor()};$('cbSkip').onclick=()=>cxDo('skip')}
 const sh=v.shop||[];
 $('cardShop').innerHTML=sh.length?sh.map((it,k)=>{const sold=v.bought.includes(k),c=cxPrice(p,it),nm=it<0?'Patch Up':CARDS[it][0],tx=it<0?'Restore 1 life':CARDS[it][1];
  return '<button data-k="'+k+'"'+(sold||coin<c||(it<0&&p.lives>=9)?' disabled':'')+'><b><kbd>'+(k+1)+'</kbd>'+nm+' · <u>'+(sold?'sold':c+'c')+'</u></b><em>'+tx+'</em></button>'}).join(''):'';
 $('cardShop').querySelectorAll('button').forEach(b=>b.onclick=()=>cxDo('buy',+b.dataset.k));
 const hint=d.querySelector('.hint');if(hint&&!hint.dataset.cx){hint.dataset.cx=1;hint.insertAdjacentHTML('beforeend','<span>·</span><span>3 cards of one type = set bonus</span>')}}
const cxShow0=showDraft;
const cxNext=()=>{if(CXS!=='shop')return;CXS='cards';cxDecor();cxBeep('join');$('cards').querySelector('button')?.focus({preventScroll:true})};
showDraft=function(lv){CXB=false;CXS=(cxView().shop||[]).length?'shop':'cards';cxShow0(lv);cxDecor()};
const cxPick0=pick;
pick=function(j){if(!$('draft').open||offers[j]==null)return;if(CXS==='shop'){if((cxView().shop||[])[j]!=null)cxDo('buy',j);return}if(CXB){CXB=false;cxDo('ban',j);return}CODEX.mark(offers[j],1);cxPick0(j)};
addEventListener('keydown',e=>{
 if(!$('draft')?.open||e.repeat||CTL?.capturing)return;const k=e.key.toLowerCase();
 if(CXS==='shop'){if(k==='enter'||k===' ')cxNext();return}
 if(k==='4')pick(3);else if(k==='r')cxDo('rr');else if(k==='s')cxDo('skip');else if(k==='b'){if((room.P[0].m.ban||0)>0){CXB=!CXB;cxDecor()}}});
// controller in the draft: A next (shop), X reroll, Y skip, Back banish
setInterval(()=>{if(!$('draft')?.open)return;const gp=[...(navigator.getGamepads?.()||[])].find(Boolean);if(!gp)return;
 const pr=gp.buttons.map(b=>b.pressed),was=cxPad||[];cxPad=pr;const hit=i=>pr[i]&&!was[i];
 if(CXS==='shop'){if(hit(0))cxNext();return}
 if(hit(2))cxDo('rr');if(hit(3))cxDo('skip');if(hit(8)&&(room.P[0].m.ban||0)>0){CXB=!CXB;cxDecor()}},70);
let cxPad=null;
// ---------- online: guests send {cx:[lv,seq,act,arg]}; host replies through dr (shop/foil/bought ride along) + M ----------
const cxHI0=hostInput;
hostInput=function(s,st){cxHI0(s,st);const a=st?.cx;if(Array.isArray(a)&&a[0]===room.lv&&a[1]!==CXseen[s]){CXseen[s]=a[1];cardAct(s,String(a[2]),a[3])}};
netDrafts=function(){netSet({dr:[room.lv,Object.entries(Net.offers).map(([s,o])=>{const p=room.P[+s],x=p?cc(p):null,ex=[];
 if(x){x.shop.forEach((it,k)=>ex.push(it<0?1999:1000+it));x.bought.forEach(k=>ex.push(4000+k));o.forEach(i=>x.foil.has(i)&&ex.push(2000+i))}
 return [+s,[...o,...ex]]})]})};
const cxGP0=guestPeers;
guestPeers=function(list){
 const host=list.find(p=>!p.me&&p.st&&p.st.h),dr=host?.st?.dr,mine=Array.isArray(dr)&&(dr[1]||[]).find(x=>x[0]===Net.seat),raw=mine&&Array.isArray(mine[1])?mine[1]:null;
 if(raw)CXV={lv:dr[0],shop:raw.filter(v=>v>=1000&&v<2000).map(v=>v===1999?-1:v-1000).filter(v=>v<0||CARDS[v]),bought:raw.filter(v=>v>=4000).map(v=>v-4000),foil:new Set(raw.filter(v=>v>=2000&&v<3000).map(v=>v-2000))};
 cxGP0(list);
 if(raw&&$('draft').open&&playing){const cards=raw.filter(v=>v>=0&&v<1000&&CARDS[v]),sig=JSON.stringify([cards,CXV.shop,CXV.bought,[...CXV.foil],room.P[0].m.coin,room.P[0].m.ban,room.P[0].m.rr,CXB]);
  if(sig!==cxGP0.sig){cxGP0.sig=sig;if(String(cards)!==String(offers)){offers=cards;cxRender()}else cxDecor()}}};
// ---------- codex data for the UI's card codex screen ----------
const CODEX={
 d:(()=>{try{return JSON.parse(localStorage.swarmPlusCodex||'{}')}catch{return {}}})(),
 mark(i,picked){const n=CARDS[i]?.[0];if(!n)return;const e=this.d[n]||(this.d[n]=[0,0]);if(!e[0]||picked){e[0]=1;if(picked)e[1]++;try{localStorage.swarmPlusCodex=JSON.stringify(this.d)}catch{}}},
 all(){return CARDS.map((c,i)=>{const m=c[5]||{},e=this.d[c[0]]||[0,0];return {i,name:c[0],text:c[1],tier:c[2],tierName:TIERS[c[2]][0],tierColor:TIERS[c[2]][1],cat:c[3],catName:CAT[c[3]][0],color:CAT[c[3]][1],
  kind:kindOf(i),need:m.need||null,cost:m.cost||null,seen:!!e[0]||m.k==='mod',picked:e[1],icon:i=>upgradeCard(i,0)}})},
 card:i=>upgradeCard(i,0).replace(/onclick="[^"]*"/,''),
 progress(){const a=this.all();return {seen:a.filter(c=>c.seen).length,total:a.length}}};
// small read-outs other agents can show (HUD / results)
function cardHud(p=room.P[0]){return {coin:p.m.coin||0,ban:p.m.ban||0,reroll:cxRerollCost(p),relics:[...p.taken].filter(i=>kindOf(i)==='relic').map(i=>CARDS[i][0]),seed:RUN.seed,mod:RUN.mod}}
