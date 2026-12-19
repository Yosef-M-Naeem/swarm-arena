
function clearInput(){keys={};target=room.P[0].u/Math.max(1,room.c.G-width(room.P[0]))}
const pauseIcon=$('pause').innerHTML;function pause(){if(playing&&!Net.role){paused=!paused;$('exitRun').hidden=!paused;clearInput();$('pause').innerHTML=paused?'<svg viewBox="0 0 24 24"><path d="M6 4l13 8-13 8z"/></svg>':pauseIcon}}
$('pause').onclick=pause;$('tune').onclick=()=>{clearInput();panel.showModal()};
$('cam').onclick=()=>change('angle',[54,72,90,35].find(v=>v>cfg.angle)||35);
$('audio').onclick=()=>{muted=!muted;updateMute();$('waves').style.display=muted?'none':''};
$('exitRun').onclick=()=>{if(!paused&&!Net.role)return;paused=false;if(Net.role==='host')netEnd();if(Net.role==='client')netLeave();room.seats=room.seats.map(()=>null);mode(false);selectCount(count);renderLobby();$('go').firstElementChild.textContent='PLAY SWARM'};
function mode(on){
 $('exitRun').hidden=true;
 playing=on;$('exitRun').hidden=!(on&&Net.role);$('loadout').hidden=!on;for(let el of document.querySelectorAll('header,main,footer,#fade'))el.hidden=on;
 $('meter').hidden=$('pause').hidden=!on;$('mobile').hidden=!on||!navigator.maxTouchPoints;cache='';clearInput()
}
function beginMatch(){ensureView();mode(true);acc=0;last=performance.now();effects=[];until=0;tick=-1;paused=false;banner=null;$('pause').innerHTML=pauseIcon;$('go').blur()}
$('go').onclick=()=>{ac??=new AudioContext();ac.resume();if(Net.role==='client'||(onlineMode&&!Net.role))return;sound(240,.4,900);room.seats=room.seats.map(()=>null);room.seats[0]={};if(Net.role==='host')netStart();Engine.startGame(room);beginMatch();return;ensureView();mode(true);acc=0;last=performance.now();effects=[];until=0;tick=-1;paused=false;banner=null;$('pause').innerHTML=pauseIcon;$('go').blur()};
let lastPtr=null,prevAlt=false;
// Keyboard: every key goes through the rebindable action map in controls.js (CTL)
onkeydown=e=>{if(CTL.capturing)return;if($('draft').open){e.preventDefault();if(!e.repeat&&['1','2','3'].includes(e.key))pick(+e.key-1);return}if(panel.open||e.repeat||e.target.closest?.('input,select'))return;CTL.press('k:'+e.code,e)};
onkeyup=e=>{keys['k:'+e.code]=false};
onblur=()=>{clearInput();if(playing&&!paused&&!panel.open&&!$('draft').open)pause()};
cv.oncontextmenu=e=>e.preventDefault();
function fieldPoint(x,y,h=12){
 return view?view.project(x,y,view.height(x,y)+h):screen(x,y,h)
}
function aimOrigin(p){
 let ball=room.balls.find(b=>b.cap===0);
 return ball?[ball.x,ball.y]:[p.u,room.c.PY-40]
}
// Aim straight at the cursor: solve for the launch angle whose projected ray passes under the pointer.
function aimAt(p,x,y){
 const [ox,oy]=aimOrigin(p),[a,b]=fieldPoint(ox,oy);
 if(Math.hypot(x-a,y-b)<12)return;
 let low=-1.48,high=1.48;
 for(let j=0;j<14;j++){
  const m=(low+high)*.5,[u,v]=fieldPoint(ox+sin(m)*90,oy-cos(m)*90);
  if((x-a)*(b-v)>(b-y)*(u-a))low=m;else high=m
 }
 p.aim=(low+high)/2.96
}
const holding=()=>!!(keys.mag||CTL.act('mag'));
cv.onpointermove=e=>{
 lastPtr={x:e.clientX,y:e.clientY};
 if(!playing||paused||(e.pointerType==='mouse'&&!CTL.pointer()))return;
 if(holding()){aimAt(room.P[0],e.clientX,e.clientY);return}
 target=Math.max(-1,Math.min(1,view?view.mouseU(e.clientX):(e.clientX-cx)/(scale*115)))};
// Mouse buttons are bindable too (m:0 LMB, m:1 middle, m:2 RMB, m:3/m:4 side buttons). Chords only fire pointerdown once, so use mousedown.
cv.addEventListener('mousedown',e=>{if(CTL.capturing||!playing||paused)return;if(e.button===1)e.preventDefault();CTL.press('m:'+e.button,e)});
addEventListener('mouseup',e=>{keys['m:'+e.button]=false;if(e.button>2&&CTL.bound('m:'+e.button))e.preventDefault()});
// Wheel nudges the aim while the magnet is held (mouse schemes)
cv.addEventListener('wheel',e=>{if(!playing||paused||!CTL.pointer())return;e.preventDefault();const p=room.P[0];if(holding())p.aim=Math.max(-1,Math.min(1,p.aim+Math.sign(e.deltaY)*.05))},{passive:false});
cv.onpointerdown=e=>{if(e.pointerType==='touch')cv.onpointermove(e);else if(e.pointerType!=='mouse'){keys[e.button===2?'pulse':'mag']=true;if(e.button===2)keys.fireTap=true}};
$('mag').onpointerdown=e=>{keys.mag=true;$('mag').setPointerCapture(e.pointerId)};
$('pulse').onpointerdown=e=>{keys.pulse=true;keys.fireTap=true;$('pulse').setPointerCapture(e.pointerId)};
onpointerup=onpointercancel=e=>{if(e.pointerType==='touch'){if(e.target.id==='mag'||e.target.id==='pulse')keys[e.target.id]=false}else if(e.pointerType!=='mouse')keys[e.button===2?'pulse':'mag']=false};
function input(dt){
 let p=room.P[0],gp=CTL.pad(),ax=gp?.axes[0]||0;
 let move=Number(CTL.act('right'))-Number(CTL.act('left'))+(Math.abs(ax)>.15?ax:0);
 p.fast=CTL.act('boost');
 const lim=Math.max(1,room.c.G-width(p));
 if(move)target=Math.min(1,Math.max(-1,target+move*dt*(p.fast?cfg.boost:cfg.move)*room.c.SP*(1+p.m.speed)*magSlow(p,room.balls.filter(b=>b.cap===0).length)/lim));
 if(p.mag&&!p.pulse&&!move)target=p.u/lim; // no drift after letting go while slowed
 p.tu=target;
 const pull=holding(),alt=!!(keys.pulse||CTL.act('fire')),ptr=CTL.pointer();
 if(pull&&!p.pull&&lastPtr&&ptr)aimAt(p,lastPtr.x,lastPtr.y); // magnet on: aim snaps to the cursor
 if(keys.fireTap||(alt&&!prevAlt))p.fire=true;keys.fireTap=false;prevAlt=alt;
 p.pull=pull;p.alt=alt;
 if(pull&&Math.abs(gp?.axes[2]||0)>.16)p.aim=gp.axes[2];
 if(pull)p.aim=Math.max(-1,Math.min(1,p.aim+dt*(p.fast?.52:1.55)*(Number(CTL.act('aimR'))-Number(CTL.act('aimL')))));
 if(!pull&&!p.mag&&(!lastPtr||!ptr))p.aim=0
}
const WAVES=['BLITZ','SWARM','SPIRAL','RUSH'];let banner=null;
function events(){
 for(let e of room.ev){
  let [k,x,y,s]=e;
  if(Net.role==='host'&&playing)netEvent(e);
  view?.fx?.(e);
  if(!playing)continue;
  if(k==='out'){note=names[x]+' OUT';until=clock+2;sound(120,.4,35);continue}
  if(k==='lv'){note=WAVES[x%4];until=clock+2;banner={t:clock,title:'ROUND '+String(x).padStart(2,'0'),sub:WAVES[x%4]+' WAVE',col:'#71f6ff'};sound(400,.4,880);continue}
  if(k==='rend'){banner={t:clock,title:'ROUND '+String(x).padStart(2,'0')+' CLEAR',sub:room.P[0].lives>0?'UPGRADE INCOMING':'',col:'#c0ff38'};[523,659,784,1046].forEach((f,i)=>setTimeout(()=>sound(f,.18,f*1.01,'square',.03),i*90));continue}
  if(k==='phoenix'){note=names[s]+' REBORN';until=clock+2;sound(300,.6,1200,'triangle',.06)}
  let col=k==='boom'?'#ff253e':k==='wall'?'#ffffff':C[s]||'#b9edff',big=['bl','boom','g'].includes(k);
  if(k!=='clack'&&k!=='ld')effects.push({x,y,col,big,t:clock,burst:k==='boom'});
  arcadeImpact(k,x,s,e);
 }
 room.ev=[];
}
