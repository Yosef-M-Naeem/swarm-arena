// ===== Input (INPUT+SOCIAL agent): pause/menu buttons, keyboard/mouse/touch/gamepad -> paddle, input feel options, couch 2P, events dispatch =====
// Input-feel options, saved in localStorage.swarmPlusInput (UI lives in social.js, section "Input feel" under Settings > Controls)
const INP=(()=>{const d={lock:true,smooth:.25,sens:1,assist:1,toggle:false,rumble:2,dz:.15,dash:true,buffer:true,touch:'stick',left:false,couch:false,muteEmo:false};
 let s={};try{s=JSON.parse(localStorage.swarmPlusInput||'{}')}catch{}return Object.assign(d,s)})();
const saveINP=()=>{try{localStorage.swarmPlusInput=JSON.stringify(INP)}catch{}};
function clearInput(){keys={};ptrT=null;magA=null;target=room.P[0].u/padLim(room.P[0]);sm.x=target;sm.v=0;magLatch=false;stick.on=false;stick.x=0;stick.y=0}
const pauseIcon=$('pause').innerHTML;// online the match cannot stop: the same button opens the menu over the running match
var netMenu=false;function pause(){if(playing&&Net.role){netMenu=!netMenu;if(netMenu)LOCK.release();else LOCK.want();clearInput();return}if(playing){paused=!paused;if(paused)LOCK.release();else if(FPV.on())LOCK.want();$('exitRun').hidden=!paused;clearInput();$('pause').innerHTML=paused?'<svg viewBox="0 0 24 24"><path d="M6 4l13 8-13 8z"/></svg>':pauseIcon}}
$('pause').onclick=pause;$('tune').onclick=()=>{clearInput();panel.showModal()};
for(const d of [panel,$('draft')])d.addEventListener('close',()=>{if(FPV.on())LOCK.want()}); // first person needs the mouse captured again
$('cam').onclick=()=>change('angle',[54,72,90,35].find(v=>v>cfg.angle)||35);
$('audio').onclick=()=>{muted=!muted;updateMute();$('waves').style.display=muted?'none':''};
$('exitRun').onclick=()=>{if(!paused&&!Net.role)return;paused=false;if(Net.role==='host')netEnd();if(Net.role==='client')netLeave();room.seats=room.seats.map(()=>null);mode(false);selectCount(count);renderLobby();$('go').firstElementChild.textContent='PLAY SWARM'};
// Touch controls show only while a finger is really used. A laptop with a touch screen and a mouse never sees the thumb stick.
let lastDev=window.matchMedia?.('(pointer:coarse)').matches&&!window.matchMedia?.('(any-pointer:fine)').matches?'touch':'mouse';
const isTouch=()=>lastDev==='touch'||INP.forceTouch;
for(const t of ['pointerdown','pointermove'])addEventListener(t,e=>{const k=e.pointerType==='touch'?'touch':e.pointerType==='mouse'?'mouse':null;if(!k||k===lastDev||(k==='mouse'&&t==='pointermove'&&!e.movementX&&!e.movementY))return;lastDev=k;$('mobile').hidden=!playing||!isTouch();touchLayout()},true);
function mode(on){
 netMenu=false;
 $('exitRun').hidden=true;
 playing=on;$('exitRun').hidden=!(on&&Net.role);$('loadout').hidden=!on;for(let el of document.querySelectorAll('header,main,footer,#fade'))el.hidden=on;
 $('meter').hidden=$('pause').hidden=!on;$('mobile').hidden=!on||!isTouch();touchLayout();cache='';clearInput();
 if(!on)LOCK.release();
 if(!on&&couchSeat!=null){names[couchSeat]=N0[couchSeat];couchSeat=null;cache=''}
}
// Couch 2P: the second human sits on the opposite side and plays on the arrow keys (or a second controller)
let couchSeat=null,t2=0,prevAlt2=false;
const P2KEYS=new Set(['k:ArrowLeft','k:ArrowRight','k:ArrowUp','k:ArrowDown','k:ShiftRight','k:Enter','k:NumpadEnter']);
function beginMatch(){ensureView();mode(true);acc=0;last=performance.now();effects=[];until=0;tick=-1;paused=false;banner=null;FPV.reset();LOCK.want();$('pause').innerHTML=pauseIcon;$('go').blur();FPV.tip();
 if(!Net.role&&INP.couch){couchSeat=room.N/2;room.seats[couchSeat]={couch:1};room.P[couchSeat].name='P2';names[couchSeat]='P2';t2=0;sceneKey='';ensureView();note='P2: ← → MOVE · ↑ MAGNET · ↓ FIRE';until=clock+4}}
function startSolo(){sound(240,.4,900);room.seats=room.seats.map(()=>null);room.seats[0]={};if(Net.role==='host')netStart();Engine.startGame(room);beginMatch()}
$('go').onclick=()=>{ac??=new AudioContext();ac.resume();if(Net.role==='client'){if(!Net.spec&&Net.seat!=null){netSet({rdy:Net.mine.rdy?0:1});sound(Net.mine.rdy?700:400,.06,Net.mine.rdy?900:300,'square',.02);renderLobby()}return}if(onlineMode&&!Net.role)return;if(Net.role==='host'&&typeof SOC!=='undefined'&&SOC.hostGate())return;startSolo()};
let lastPtr=null,prevAlt=false,magLatch=false,magPrev=false,fireBuf=0,dashT=0,lastTap={l:0,r:0};
// Keyboard: every key goes through the rebindable action map in controls.js (CTL)
onkeydown=e=>{if(CTL.capturing||NAV.modal()&&!$('draft').open)return;if($('draft').open){e.preventDefault();if(!e.repeat&&['1','2','3'].includes(e.key))pick(+e.key-1);return}if(panel.open||e.repeat||e.target.closest?.('input,select'))return;
 const c='k:'+e.code;
 if(couchSeat!=null&&playing&&P2KEYS.has(c)){keys[c]=true;e.preventDefault();return}
 if(playing&&!paused&&/^Digit[1-8]$/.test(e.code)&&!CTL.bound(c)&&typeof SOC!=='undefined'){SOC.emote(+e.code.slice(5)-1);return}
 if(playing&&INP.dash&&(CTL.all('left').includes(c)||CTL.all('right').includes(c))){const d=CTL.all('left').includes(c)?'l':'r',n=performance.now();if(n-lastTap[d]<260)dashT=.32;lastTap[d]=n;lastTap[d==='l'?'r':'l']=0}
 CTL.press(c,e)};
onkeyup=e=>{keys['k:'+e.code]=false};
onblur=()=>{clearInput();if(playing&&!paused&&!panel.open&&!$('draft').open)pause()};
cv.oncontextmenu=e=>e.preventDefault();
// No right-click menu anywhere while a match runs (menus/settings outside a match keep it)
addEventListener('contextmenu',e=>{if((playing||e.target===cv||e.target.id==='stage')&&!e.target.closest?.('input,textarea')){e.preventDefault();e.stopPropagation()}},true);
// nothing on the page can be selected or dragged by a mouse sweep during a match
addEventListener('selectstart',e=>{if(playing&&!e.target.closest?.('input,textarea'))e.preventDefault()},true);addEventListener('dragstart',e=>{if(playing)e.preventDefault()},true);
// ---- Pointer lock (FIXES item 1): during a match the mouse is captured and relative motion drives the paddle.
// Esc (browser) releases it; in solo that pauses. Clicking the canvas re-locks. Falls back to absolute pointer when unsupported/denied (headless).
var LOCK={lost:0,byEsc:false,
 ok:()=>!!(INP.lock&&cv.requestPointerLock&&CTL.pointer()&&!isTouch()),
 on:()=>document.pointerLockElement===cv,
 want(){if(playing&&!paused&&!netMenu&&this.ok()&&!this.on()&&!panel.open&&!$('draft').open){try{const r=cv.requestPointerLock({unadjustedMovement:true});r?.catch?.(()=>{try{cv.requestPointerLock()?.catch?.(()=>{})}catch{}})}catch{}}},
 release(){if(this.on())try{document.exitPointerLock()}catch{}}};
document.addEventListener('pointerlockchange',()=>{LOCK.live=LOCK.on()?performance.now()+60:Infinity; // around this moment the browser may report its own jump to the centre as movement: first person ignores it
 if(LOCK.on()){LOCK.byEsc=false;VC.x=lastPtr?.x??W/2;VC.y=lastPtr?.y??H/2;return}
 LOCK.lost=performance.now();clearInput();
 if(playing&&!paused&&!netMenu&&!panel.open&&!$('draft').open){if(!Net.role)pause();else{note='CLICK TO RECAPTURE MOUSE';until=clock+2}LOCK.byEsc=true}});
document.addEventListener("pointerlockerror",()=>{LOCK.failed=performance.now()});
// Critically damped spring on the pointer target: no overshoot, no jitter (INP.smooth 0 = raw … 1 = very soft)
var sm={x:0,v:0};
function smoothTarget(dt){const w=lerpW(INP.smooth);if(!w){sm.x=target;sm.v=0;return target}
 const n=Math.max(1,Math.ceil(dt/.004)),h=dt/n;for(let i=0;i<n;i++){const a=w*w*(target-sm.x)-2*w*sm.v;sm.v+=a*h;sm.x+=sm.v*h}
 if(Math.abs(target-sm.x)<1e-4&&Math.abs(sm.v)<1e-3){sm.x=target;sm.v=0}return sm.x=Math.max(-1,Math.min(1,sm.x))}
function lerpW(k){k=Math.max(0,Math.min(1,+k||0));return k<.02?0:60-k*45} // ω: 60/s (snappy) … 15/s (soft)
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
// Aim assist: inside a cone around the current aim, pull gently toward the centre of the nearest living rival's goal.
const ASSIST=[[0,0],[.18,3],[.32,6],[.55,11]];
function assistAim(s,dt,lvl){
 const [cone,k]=ASSIST[lvl]||ASSIST[0];if(!k)return;
 const c=room.c,p=room.P[s],b=room.balls.find(q=>q.cap===s);
 const [ox,oy]=b?Engine.toL(c,s,b.x,b.y):[p.u,c.PY-40];let best=null;
 for(let i=0;i<room.N;i++){if(i===s||room.P[i].lives<=0||room.P[i].disabled)continue;
  const [wx,wy]=Engine.toW(c,i,0,c.A),[tx,ty]=Engine.toL(c,s,wx,wy),a=Math.atan2(tx-ox,-(ty-oy))/1.48;
  if(Math.abs(a)<=1&&Math.abs(a-p.aim)<cone&&(best==null||Math.abs(a-p.aim)<Math.abs(best-p.aim)))best=a}
 if(best!=null)p.aim+=(best-p.aim)*Math.min(1,k*dt)
}
const holding=()=>INP.toggle?magLatch:!!(keys.mag||CTL.act('mag'));
// One cursor for both modes. VC = the real pointer, or (mouse locked) a hidden one moved by the same amount. The paddle sits under it.
var VC={x:0,y:0},magA=null;
function ptrMove(e){
 if(netMenu)return;
 if(paused||!FPV.on())FPV.lx=null; // the pointer moved while you were not looking around: start fresh, no jump
 if(FPV.on()){if(!paused){FPV.pointer(e);VC.x=lastPtr?.x??W/2;lastPtr??={x:W/2,y:H/2}}return}
 if(LOCK.on()){if(!playing||paused||!CTL.pointer())return;
  const mx=e.movementX||0;if(Math.abs(mx)>250)return; // drop warp spikes some browsers emit on lock/re-centre
  VC.x+=mx*INP.sens;const sp=Math.max(40,view?.span?.()||scale*230),mid=view?view.mouseX?.(0)??W/2:cx,k=holding()?1.9:1.03;
  VC.x=Math.max(mid-sp*k,Math.min(mid+sp*k,VC.x));lastPtr={x:VC.x,y:VC.y}}
 else{lastPtr={x:e.clientX,y:e.clientY};VC.x=e.clientX;VC.y=e.clientY;
  if(!playing||paused||(e.pointerType==='mouse'&&!CTL.pointer()))return;
  if(e.pointerType==='mouse'&&e.target!==cv&&e.target.closest?.('dialog,button,input,select'))return;
  if(e.pointerType==='touch'&&INP.touch==='stick')return}
 ptrT=target=Math.max(-1,Math.min(1,view?view.mouseU(VC.x):(VC.x-cx)/(scale*115)));
 if(e.pointerType==='touch'&&holding())aimAt(room.P[0],e.clientX,e.clientY)}
var ptrT=null; // last absolute pointer position (paddle units): the paddle returns to it once the magnet lets go, so it never 'sticks' where the catch happened
cv.onpointermove=e=>{if(e.pointerType!=='mouse')ptrMove(e)};
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')ptrMove(e)});
// Mouse buttons are bindable too (m:0 LMB, m:1 middle, m:2 RMB, m:3/m:4 side buttons). Chords only fire pointerdown once, so use mousedown.
cv.addEventListener('mousedown',e=>{if(CTL.capturing||!playing||paused)return;if(!LOCK.on())LOCK.want();e.preventDefault();CTL.mouse(e.button,e)});
addEventListener('mouseup',e=>{CTL.mouseUp(e.button);if(e.button>2&&CTL.bound('m:'+e.button))e.preventDefault()});
// Wheel nudges the aim while the magnet is held (arena view), otherwise it is a bindable button
cv.addEventListener('wheel',e=>{if(!playing||paused||!CTL.pointer())return;e.preventDefault();if(holding()&&magA&&!FPV.on())magA.w+=Math.sign(e.deltaY)*.05;else CTL.wheel(e.deltaY,e)},{passive:false});
cv.onpointerdown=e=>{if(e.pointerType==='touch')cv.onpointermove(e);else if(e.pointerType!=='mouse'){keys[e.button===2?'pulse':'mag']=true;if(e.button===2)keys.fireTap=true}};
// ---- touch controls: floating thumb stick on one half, big pixel-icon buttons on the other (left-handed layout swaps them) ----
const stick={on:false,id:null,x0:0,y0:0,x:0,y:0};
const TICON={mag:'<svg viewBox="0 0 12 12" shape-rendering="crispEdges"><path d="M2 2h3v5h2V2h3v6H9v1H8v1H4V9H3V8H2z" fill="currentColor" stroke="none"/><path d="M2 2h3v2H2zM7 2h3v2H7z" fill="#0d0f18" opacity=".55" stroke="none"/></svg>',
 pulse:'<svg viewBox="0 0 12 12" shape-rendering="crispEdges"><path d="M5 1h2v3H5zM5 8h2v3H5zM1 5h3v2H1zM8 5h3v2H8zM3 3h1v1H3zM8 3h1v1H8zM3 8h1v1H3zM8 8h1v1H8z" fill="currentColor" stroke="none"/></svg>',
 boost:'<svg viewBox="0 0 12 12" shape-rendering="crispEdges"><path d="M2 3h2v1h1v1h1v2H5v1H4v1H2V8h1V7h1V5H3V4H2zM6 3h2v1h1v1h1v2H9v1H8v1H6V8h1V7h1V5H7V4H6z" fill="currentColor" stroke="none"/></svg>',
 bomb:'<svg viewBox="0 0 12 12" shape-rendering="crispEdges"><path d="M4 4h4v1h1v4H8v1H4V9H3V5h1zM7 2h1v1h1v1H8V3H7z" fill="currentColor" stroke="none"/></svg>',
 emo:'<svg viewBox="0 0 12 12" shape-rendering="crispEdges"><path d="M2 2h8v6H6L4 10V8H2z" fill="currentColor" stroke="none"/><path d="M4 4h1v1H4zM7 4h1v1H7zM4 6h4v1H4z" fill="#0d0f18" stroke="none"/></svg>'};
(()=>{const m=$('mobile');m.innerHTML='';
 for(const [id,lab] of [['emoT','Emote'],['boost2','Boost'],['pulse','Fire'],['mag','Magnet']]){const b=document.createElement('button');b.id=id;b.type='button';b.setAttribute('aria-label',lab);b.innerHTML=TICON[{emoT:'emo',bomb2:'bomb',boost2:'boost'}[id]||id]+'<span>'+lab+'</span>';m.appendChild(b)}
 const z=document.createElement('div');z.id='tStick';z.hidden=true;z.innerHTML='<i></i><b></b>';document.body.appendChild(z);
 const st=document.createElement('style');st.textContent=`
#mobile{gap:10px;align-items:flex-end;z-index:4}#mobile button{flex-direction:column;gap:3px;height:68px;min-width:68px;font-size:10px;letter-spacing:.14em;border-width:1px;border-bottom-width:3px;touch-action:none;user-select:none;-webkit-user-select:none}
#mobile button svg{width:26px;height:26px}#mobile button.held{background:#ece7da;color:#0b0c14;border-color:#ece7da;transform:translateY(2px);border-bottom-width:1px}
#mobile #mag{height:84px;min-width:84px}#mobile #pulse{height:76px;min-width:76px}#mobile #emoT{height:46px;min-width:46px}#mobile #emoT span{display:none}
#mobile.lefty{right:auto;left:14px;flex-direction:row-reverse}
#tStick{position:fixed;bottom:0;top:30%;left:0;width:50%;z-index:3;touch-action:none}#tStick.lefty{left:auto;right:0}
#tStick i,#tStick b{position:absolute;display:none;border:2px solid #ece7da88;pointer-events:none}#tStick i{width:120px;height:120px;margin:-60px 0 0 -60px;background:#0d0f1888;border-radius:50%}
#tStick b{width:52px;height:52px;margin:-26px 0 0 -26px;background:#ece7da;border-radius:50%;border-color:#ece7da}#tStick.on i,#tStick.on b{display:block}
#tStick .hint{position:absolute;bottom:22px;left:50%;transform:translateX(-50%);font:600 10px Space,monospace;letter-spacing:.2em;color:#8a8ea1;white-space:nowrap}
@media (prefers-reduced-motion:reduce){#mobile button.held{transform:none}}`;document.head.appendChild(st);
 const hint=document.createElement('span');hint.className='hint';hint.textContent='DRAG TO MOVE';z.appendChild(hint);
 const R=60,upd=()=>{const [i,b]=z.children;i.style.left=b.style.left=stick.x0+'px';i.style.top=b.style.top=stick.y0+'px';b.style.transform='translate('+stick.x*R+'px,'+stick.y*R+'px)'};
 const loc=e=>{const r=z.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 z.onpointerdown=e=>{if(stick.on)return;stick.on=true;stick.id=e.pointerId;[stick.x0,stick.y0]=loc(e);stick.x=stick.y=0;try{z.setPointerCapture(e.pointerId)}catch{}z.classList.add('on');hint.hidden=true;upd()};
 z.onpointermove=e=>{if(!stick.on||e.pointerId!==stick.id)return;const [x,y]=loc(e);let dx=(x-stick.x0)/R,dy=(y-stick.y0)/R,l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}stick.x=dx;stick.y=dy;upd()};
 z.onpointerup=z.onpointercancel=e=>{if(e.pointerId!==stick.id)return;stick.on=false;stick.x=stick.y=0;z.classList.remove('on')};
 const hold=(id,k)=>{const b=$(id);b.onpointerdown=e=>{e.preventDefault();keys[k]=true;if(k==='pulse')keys.fireTap=true;if(k==='mag'&&INP.toggle)magLatch=!magLatch;b.classList.add('held');try{b.setPointerCapture(e.pointerId)}catch{}haptic(8)};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{keys[k]=false;b.classList.remove('held')}};
 hold('mag','mag');hold('pulse','pulse');hold('boost2','boostT');
 $('emoT').onpointerdown=e=>{e.preventDefault();if(typeof SOC!=='undefined')SOC.toggleBar()};
})();
function touchLayout(){const on=playing&&isTouch(),m=$('mobile'),z=$('tStick');m.classList.toggle('lefty',!!INP.left);z.classList.toggle('lefty',!!INP.left);
 z.hidden=!on||INP.touch!=='stick'&&!FPV.want(); /* first person: the finger looks, so the stick is needed to move */$('emoT').hidden=!Net.role;stick.on=false;z.classList.remove('on')}
// ---- haptics: gamepad rumble (vibrationActuator) and phone vibration ----
function rumble(strong,weak,ms,pad){if(!INP.rumble)return;const m=INP.rumble===1?.45:1,gp=pad||CTL.pad();
 try{gp?.vibrationActuator?.playEffect?.('dual-rumble',{startDelay:0,duration:ms,strongMagnitude:Math.min(1,strong*m),weakMagnitude:Math.min(1,weak*m)})?.catch?.(()=>{})}catch{}}
function haptic(ms){if(INP.rumble&&isTouch()&&navigator.vibrate)try{navigator.vibrate(INP.rumble===1?Math.ceil(ms/2):ms)}catch{}}
function pad2(){const l=[...(navigator.getGamepads?.()||[])].filter(g=>g&&g.connected!==false);const p1=CTL.pad();return l.find(g=>g!==p1&&g.index!==p1?.index)||null}
function feel(k,x,y,s,e){
 const pads=[[0,null]];if(couchSeat!=null)pads.push([couchSeat,pad2()]);
 for(const [me,pd] of pads){if(me===couchSeat&&!pd)continue;
  if(k==='h'&&s===me){rumble(.05,.35,45,pd);if(!me)haptic(10)}
  else if((k==='bl'||k==='mp')&&s===me){rumble(k==='bl'?.35:.1,.6,k==='bl'?80:40,pd);if(!me)haptic(k==='bl'?25:10);if(!me&&INP.toggle)magLatch=false}
  else if(k==='g'&&s===me){rumble(.95,.7,240,pd);if(!me)haptic(70)}
  else if(k==='g'&&e[5]===me){rumble(.2,.5,90,pd)}
  else if(k==='out'&&x===me){rumble(1,1,520,pd);if(!me)haptic(250)}
  else if(k==='boom'){rumble(.8,.6,260,pd);if(!me)haptic(40)}
  else if(k==='lv'){rumble(0,.25,60,pd)}}
}
function input(dt){
 let p=room.P[0],gp=NAV.busy()?null:CTL.pad(),ax=gp?.axes[0]||0,dz=INP.dz;
 const P1=a=>{if(couchSeat==null)return CTL.act(a);return CTL.all(a).some(c=>c&&!P2KEYS.has(c)&&(c[0]==='g'?!!gp&&CTL.held(+c.slice(2)):!!keys[c]))};
 if(Math.abs(ax)>dz)ax=Math.sign(ax)*(Math.abs(ax)-dz)/(1-dz);else ax=0;
 // magnet toggle: each press of the magnet button flips it
 const magRaw=P1('mag');if(INP.toggle&&magRaw&&!magPrev)magLatch=!magLatch;magPrev=magRaw;
 const fp=FPV.on();if(fp){FPV.look(dt,gp,Number(P1('aimR'))-Number(P1('aimL')));const v=Number(P1('lookD'))-Number(P1('lookU'));if(v)FPV.turn(0,v*dt*1.1);ptrT=null}
 const pull=INP.toggle?magLatch:(!!keys.mag||magRaw),stx=stick.on?(Math.abs(stick.x)>.12?stick.x:0):0;
 let move=Number(P1('right'))-Number(P1('left'))+ax+(pull?0:stx);if(move)ptrT=null; // keys take over until the mouse moves again
 dashT=Math.max(0,dashT-dt);
 p.fast=P1('boost')||!!keys.boostT||dashT>0;
 const lim=padLim(p);
 if(move)target=Math.min(1,Math.max(-1,target+move*dt*(p.fast?cfg.boost:cfg.move)*room.c.SP*(1+p.m.speed)*magSlow(p,room.balls.filter(b=>b.cap===0).length)/lim));
 if(!move&&ptrT!=null&&!stick.on)target=ptrT; // where the mouse is, the paddle goes: also while the magnet is held
 else if(p.mag&&!p.pulse&&!move)target=p.u/padLim(p); // no drift after letting go while slowed
 p.tu=(stick.on||move||!CTL.pointer()||fp&&!FPV.mouseSteers())?(sm.x=target,sm.v=0,target):smoothTarget(dt);
 const alt=!!(keys.pulse||P1('fire')),ptr=CTL.pointer();
 // Mouse aim: slide the mouse sideways from where you grabbed; the shot leans the same way (wheel fine-tunes)
 if(pull&&ptr&&lastDev==='mouse'&&lastPtr&&!stick.on){magA??={x:VC.x,w:0};p.aim=Math.max(-1,Math.min(1,(VC.x-magA.x)/(Math.max(60,view?.span?.()||scale*230)*.7)+magA.w))}else magA=null;
 let fireNow=keys.fireTap||(alt&&!prevAlt);keys.fireTap=false;prevAlt=alt;
 // input buffer: a Fire pressed just before the magnet engages still fires
 // input buffer: Fire pressed while the magnet is still cooling down fires as soon as it engages
 fireBuf=Math.max(0,fireBuf-dt);
 if(fireNow){p.fire=true;if(INP.buffer&&pull&&!p.mag&&p.cd>0)fireBuf=.18}
 else if(fireBuf>0&&p.mag&&!p.pulse){p.fire=true;fireBuf=0}
 p.pull=pull;p.alt=alt;
 if(pull&&Math.abs(gp?.axes[2]||0)>Math.max(.16,dz))p.aim=gp.axes[2];
 if(pull&&stick.on&&Math.abs(stick.x)>.12)p.aim=Math.max(-1,Math.min(1,stick.x));
 if(pull)p.aim=Math.max(-1,Math.min(1,p.aim+dt*(p.fast?.52:1.55)*(Number(P1('aimR'))-Number(P1('aimL')))));
 if(fp){FPV.aim(p);if(p.mag&&!p.pulse&&INP.assist>1)assistAim(0,.04,INP.assist)}
 else{if(pull&&p.mag&&!p.pulse)assistAim(0,dt,INP.assist);
 if(!pull&&!p.mag)p.aim=0}
 if(couchSeat!=null)input2(dt);
 if(typeof SOC!=='undefined')SOC.tick(dt);
}
// P2 (couch): arrows move (screen directions, the seat is flipped), ↑ magnet, ↓ fire/pulse, R-Shift boost, Enter bomb. A second controller works too.
function input2(dt){
 const s=couchSeat,p=room.P[s],c=room.c,gp=pad2(),dz=INP.dz;if(!p||p.lives<=0)return;
 if(room.ph==='inter'&&room.gate.has(s)){const o=offerFor(p,room.lv);if(o.length){const i=o[Math.floor(Math.random()*o.length)];grant(p,i);note='P2 TOOK '+CARDS[i][0];until=clock+2.5}room.gate.delete(s);if(!room.gate.size)room.timer=Math.min(room.timer,1.3)}
 const flip=Engine.toW(c,s,1,0)[0]<0?-1:1,B=i=>!!gp?.buttons[i]?.pressed;
 let ax=gp?.axes[0]||0;ax=Math.abs(ax)>dz?ax:0;
 const scr=Number(!!keys['k:ArrowRight']||B(15))-Number(!!keys['k:ArrowLeft']||B(14))+ax;
 const pull=!!keys['k:ArrowUp']||B(0)||B(4),alt=!!keys['k:ArrowDown']||B(1)||B(5);
 p.fast=!!keys['k:ShiftRight']||B(6)||B(7);
 const lim=padLim(p);
 if(pull&&p.mag&&!p.pulse){p.aim=Math.max(-1,Math.min(1,p.aim+flip*scr*dt*1.4));assistAim(s,dt,Math.max(2,INP.assist))}
 else if(scr)t2=Math.min(1,Math.max(-1,t2+flip*scr*dt*(p.fast?cfg.boost:cfg.move)*c.SP*(1+p.m.speed)*magSlow(p,room.balls.filter(b=>b.cap===s).length)/lim));
 if(p.mag&&!p.pulse&&!scr)t2=p.u/padLim(p);
 p.tu=t2;if(alt&&!prevAlt2)p.fire=true;prevAlt2=alt;p.pull=pull;p.alt=alt;if(!pull&&!p.mag)p.aim=0;
 const bomb=!!(keys['k:Enter']||keys['k:NumpadEnter'])||B(3);if(bomb&&!input2.b)fireFor(s);input2.b=bomb;
}
const WAVES=['BLITZ','SWARM','SPIRAL','RUSH'];let banner=null;
function events(){
 for(let e of room.ev){
  let [k,x,y,s]=e;
  if(Net.role==='host'&&playing)netEvent(e);
  view?.fx?.(e);
  if(!playing)continue;
  if(k.startsWith('mev')){mevUiEvent(e);if(k!=='mevb'&&k!=='mevh'&&k!=='mevx')x=null}
  feel(k,x,y,s,e);if(typeof SOC!=='undefined')SOC.ev(e);
  if(k==='out'){note=names[x]+' OUT';until=clock+2;sound(120,.4,35);continue}
  if(k==='lv'){note=WAVES[x%4];until=clock+2;banner={t:clock,title:'ROUND '+String(x).padStart(2,'0'),sub:WAVES[x%4]+' WAVE',col:'#71f6ff'};sound(400,.4,880);continue}
  if(k==='rend'){banner={t:clock,title:'ROUND '+String(x).padStart(2,'0')+' CLEAR',sub:room.P[0].lives>0?'UPGRADE INCOMING':'',col:'#c0ff38'};[523,659,784,1046].forEach((f,i)=>setTimeout(()=>sound(f,.18,f*1.01,'square',.03),i*90));continue}
  if(k==='phoenix'){note=names[s]+' REBORN';until=clock+2;sound(300,.6,1200,'triangle',.06)}
  let col=k==='boom'?'#ff253e':k==='wall'?'#ffffff':C[s]||'#b9edff',big=['bl','boom','g'].includes(k);
  if(k!=='clack'&&k!=='ld'&&!k.startsWith('mev'))effects.push({x,y,col,big,t:clock,burst:k==='boom'});
  arcadeImpact(k,x,s,e);
 }
 room.ev=[];
}

// Bomb / Ultimate actions (CTL 'bomb','ult'). Engine hooks are used when present: useItem(seat,'bomb'), useUlt(seat) or p.ultReq.
function useBomb(){const p=room.P[0];if(Net.role!=='client'&&typeof useItem==='function'&&p.inv?.includes('bomb'))return useItem(0,'bomb');fire()}
function useUlt(){return ultimate()}
// dialogs (draft, settings, results) need a free cursor; online matches re-lock on the next canvas click
setInterval(()=>{if(LOCK.on()&&(!playing||$('draft').open||panel.open||document.querySelector('dialog[open]')))LOCK.release()},150);
