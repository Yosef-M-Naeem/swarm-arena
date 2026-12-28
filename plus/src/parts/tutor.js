// ===== Tutorial: five short levels that teach by doing. TUTOR.open() shows the start card, TUTOR.on is true while a lesson runs. =====
// A lesson is a normal solo room with its waves switched off. Every ball is served by the script and flies to where the lesson needs it until you touch it.
// Rules, sliders, run, player count and view are only borrowed: the saved values are never written, and leaving in any way puts all of them back.
const TUTOR=(()=>{
 let T={done:[],seen:0};try{Object.assign(T,JSON.parse(localStorage.swarmTutor||'{}'))}catch{}
 const save=()=>{try{localStorage.swarmTutor=JSON.stringify(T)}catch{}};
 const A={on:false,open,skip,stop,get level(){return L?.i??-1},get step(){return L?.s?.id||''},get got(){return L?.got||0},get S(){return L}};
 let L=null,keep=null,vsel=null,tipT=0;
 const me=()=>room.P[0],held=()=>room.balls.filter(b=>b.cap===0).length,fp=()=>FPV.on(),rm=()=>!!window.PLUS_A11Y?.rm||VFX.reduced(),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
 // ---------- the button you really have in your hand ----------
 const MOUSE='<svg class="tk" viewBox="0 0 12 14"><path d="M4 .5h4L11.500 4v6L8 13.500H4L.5 10V4zM5.300 2v3.500h1.400V2zM2 6.800v2.700L4.600 12h2.800L10 9.500V6.800z" fill="currentColor" stroke="none" fill-rule="evenodd"/></svg>',esc1=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
 const pad=()=>CTL.scheme==='pad',touch=()=>isTouch(),kb=t=>'<kbd>'+t+'</kbd>',mouseMoves=()=>CTL.pointer()&&(!FPV.want()||FPV.mouseSteers());
 function key(a){
  if(touch()){const id={mag:'mag',fire:'pulse',boost:'boost'}[a];return id?kb((TICON[id]||'')+' '+{mag:'MAGNET',fire:'FIRE',boost:'BOOST'}[a]):kb('TAP IT')}
  const b=(CTL.binds()[a]||[]).filter(Boolean),c=b.find(x=>x[0]===(pad()?'g':CTL.pointer()?'m':'k')&&!(x[0]==='m'&&x[2]>2))||b.find(x=>(x[0]==='g')===pad())||b[0];return c?(CTL.glyph?.(a)||kb(esc1({LMB:'LEFT CLICK',RMB:'RIGHT CLICK',MMB:'MIDDLE CLICK'}[CTL.label(c)]||CTL.label(c)))):kb('—')}
 const move=()=>touch()?kb('THUMB')+' DRAG':CTL.glyph?CTL.glyph('move',mouseMoves()?1:0):pad()?kb('L-STICK'):mouseMoves()?kb(MOUSE+' MOUSE'):key('left')+key('right');
 const aim=()=>touch()?(FPV.want()?'DRAG TO AIM':'THUMB AIMS'):CTL.glyph?CTL.glyph('look')+' AIM':pad()?kb('R-STICK')+' AIM':CTL.pointer()?kb(MOUSE)+' AIM':key('aimL')+key('aimR')+' AIM';
 const HOLD=()=>INP.toggle||window.PLUS_A11Y?.toggleMag?'PRESS':'HOLD';
 // ---------- balls on demand ----------
 const LIM=()=>padLim(me());
 function serve(tg,v=230,o={}){const r=room,c=r.c,a=Math.atan2(c.PY,tg);
  const b={id:r.nid++,x:Math.cos(a)*25,y:Math.sin(a)*25,z:c.BOWLZ,vz:90,vx:Math.cos(a)*v,vy:Math.sin(a)*v,hot:0,last:-1,prev:-1,cap:-1,t:0,bk:0,tg,v,age:0,...o};
  r.balls.push(b);r.aim={seats:[0],ang:a};if(r.balls.length<2)r.ev.push(['wave',0,1,+a.toFixed(3)]);L.boost=0;return b}
 const gone=()=>{for(const b of room.balls)room.ev.push(['ld',Math.round(b.x),Math.round(b.y)]);room.balls=[]};
 // steers one ball: untouched balls (and the ones the rival sends back) come to their spot, whatever you hit is free, unless the step helps it along
 function guide(b,dt){
  const s=L.s,c=room.c,p=me();b.age+=dt;if(b.cap>=0){b.free=0;return}
  if(b.last===2&&!b.ret){b.ret=1;b.tg=s.back?s.back():p.u;b.v=s.v||230}if(b.last===0){b.ret=0;b.free=(b.free||0)+dt}
  let to=null,v=b.v;
  if(b.last===0){to=s.steer?.(b);v=Math.max(420,Math.hypot(b.vx,b.vy)*.98)}
  else{if(b.y>c.PY-24)return;const d=Math.hypot(b.x-p.u,b.y-c.PY);if(b.off!=null&&d>250)b.tg=cl(p.u+b.off,20-c.G,c.G-20);to=[b.tg,c.PY];if(s.calm&&d<s.calm)v*=.5}
  if(!to)return;const dx=to[0]-b.x,dy=to[1]-b.y,n=Math.hypot(dx,dy)||1;b.vx=dx/n*v;b.vy=dy/n*v;b.surge=b.bolt=0}
 // the friendly rival: keeps the ball in play, or stands aside and leaves half of its goal open
 function rival(){const q=room.P[2],c=room.c,s=L.s;if(count!==2||!q)return;q.pull=q.alt=q.fire=false;q.fast=false;const lim=c.G-width(q)-10;
  if(s.side){q.tu=-L.side*.8;return}let u=null,bt=1e9;for(const b of room.balls){if(b.z>0||b.cap>=0||b.vy>=-20)continue;const h=Engine.predict(room,2,b,2);if(h&&h[1]<bt){bt=h[1];u=h[0]}}q.tu=u==null?0:cl(u/lim,-1,1)}
 // ---------- lessons ----------
 // id, n = correct actions needed, say = the one prompt, serve = called when the floor is empty, ev = engine events, cue = the button to press right now
 const alt=k=>[-.55,.6,-.2,.75,.1,-.8][L.nth++%6]*LIM()*(k||1),near=b=>Math.hypot(b.x-me().u,b.y-room.c.PY),coming=()=>room.balls.find(b=>b.last!==0&&b.cap<0);
 const powers=()=>[
  {id:'gold',n:1,v:210,side:1,calm:260,say:()=>'<i class="tr" style="--r:#e8b83c"></i>'+(held()?'SHOOT IT IN · STEALS A COIN · '+key('fire'):'GOLD BALL · '+HOLD()+' '+key('mag')+' CATCH IT'),serve(){serve(me().u,210,{t:'au'})},
   tick(){room.P[2].m.coin=9;for(const b of room.balls)if(b.last===0&&!b.t&&b.free>.7){gone();miss('CATCH IT, DON\'T BLOCK IT');break}},ev(e){if(e[0]==='tr'&&e[3]===0&&e[4]===5)got()},cue:()=>held()?me().ch>.35?'fire':'':coming()&&near(coming())<reach(me())+90?'mag':'',goal:1},
  {id:'bomb',n:1,v:200,say:()=>'<i class="tr b" style="--r:#d83a3a"></i>BOMB! HIT IT AWAY FROM YOU',serve(){serve(alt(.6),200,{bomb:9.9})},steer:()=>[Engine.toW(room.c,2,room.P[2].u,room.c.PY)[0],-room.c.PY],
   tick(){for(const b of room.balls)if(b.last===2)b.bomb=Math.min(b.bomb,.12);else b.bomb=Math.max(b.bomb,b.last===0&&b.cap<0?2:5)},ev(e){if(e[0]==='boom'&&e[3]===2)got()},land:1},
  {id:'item',n:1,v:220,on(){me().inv=[];const s=me().u>0?-1:1;room.pu=[{id:room.nid++,k:'wd',x:s*150,y:120,t:99}]},say:()=>'HIT THE BALL INTO THE ITEM BOX',serve(){if(!room.pu.length)this.on();serve(cl(me().u,-200,200),220)},steer:()=>room.pu[0]&&[room.pu[0].x,room.pu[0].y],
   tick(){for(const q of room.pu)q.t=99},ev(e){if(e[0]==='pg'&&e[3]===0)got()},land:1,box:1},
  {id:'use',n:1,on(){if(!me().inv.length)me().inv=['wide']},say:()=>key('item')+' USE YOUR ITEM',ev(e){if(e[0]==='use'&&e[1]===0)got()},cue:()=>'item',max:40,after:1.3},
  ...(typeof useTac==='function'&&typeof LOADOUT!=='undefined'?[{id:'tac',n:1,on(){me().tc=0;serve(me().u,150)},serve(){serve(me().u,150)},say:()=>key('tac')+' '+nameOf('TACS',me().tack,'TACTICAL')+' · RECHARGES BY ITSELF',tick(){if(me().tc>0)got()},cue:()=>'tac',max:40,after:1.8}]:[]),
  {id:'ult',n:1,v:210,on(){me().inv=[];me().ult=1},say:()=>key('ult')+' '+nameOf('ULTS',me().ultk,'ULTIMATE')+' · FILLS WHILE YOU PLAY',tick(){if(me().ult<.5)got()},cue:()=>'ult',max:40,after:3,
   done(){for(const k of [-110,60,150])setTimeout(()=>{if(A.on&&L.s.id==='ult')serve(cl(me().u+k,-400,400),330)},300+k+110)}}];
 const nameOf=(l,id,d)=>{try{return esc1(LOADOUT[l].find(x=>x.id===id)?.name||d).toUpperCase()}catch{return d}};
 const LEVELS=[
  {name:'MOVE AND BLOCK',txt:'Stand where the ball lands',ic:'shield',steps:()=>[
   ...(FPV.want()?[{id:'look',n:2,on(){L.lk=0},say:()=>touch()?'DRAG ON THE SCREEN · LOOK LEFT AND RIGHT':(FPV.mouseSteers()?HOLD()+' '+key('mag')+' '+(CTL.glyph?.('look')||kb(MOUSE)):CTL.glyph?CTL.glyph('look'):pad()?kb('R-STICK'):CTL.pointer()?kb(MOUSE+' MOUSE'):key('aimL')+key('aimR'))+' LOOK LEFT AND RIGHT',
    tick(){if(!FPV.want()){L.got=2;next();return}const d=FPV.yaw<-.38?1:FPV.yaw>.38?2:0;if(d&&!(L.lk&d)){L.lk|=d;got()}}}]:[]),
   {id:'move',n:2,on(){L.spot=me().u>0?-.62:.62},say:()=>move()+' MOVE TO THE MARK',tick(){if(Math.abs(me().u-L.spot*LIM())<34){L.spot*=-1;got()}},spot:1},
   {id:'block',n:3,v:250,say:()=>'BLOCK THE BALL · STAND ON THE MARK',serve(){serve(alt(),230)},back:()=>alt(),ev(e){if(e[0]==='h'&&e[3]===0)got()},land:1}]},
  {name:'CATCH AND SHOOT',txt:'Magnet, aim, fire',ic:'target',steps:()=>[
   {id:'catch',n:1,v:200,calm:260,say:()=>HOLD()+' '+key('mag')+' TO CATCH THE BALL',serve(){serve(me().u,210)},tick(dt){L.h=held()?(L.h||0)+dt:0;if(L.h>.35)got()},cue:()=>!held()&&coming()&&near(coming())<reach(me())+90?'mag':''},
   {id:'shoot',n:2,v:210,side:1,calm:240,goal:1,say:()=>held()?aim()+' AT THE OPEN GOAL · '+key('fire')+' SHOOT':HOLD()+' '+key('mag')+' CATCH, THEN SHOOT',serve(){serve(me().u,220)},ev(e){if(e[0]==='g'&&e[3]===2&&e[5]===0){L.side*=-1;got()}},cue:()=>held()?me().ch>.35?'fire':'':coming()&&near(coming())<reach(me())+90?'mag':''},
   {id:'two',n:1,v:200,side:1,calm:260,goal:1,say:()=>held()>1?'2 BALLS = SLOWER · 5 STOP YOU · '+key('fire')+' SHOOT':'CATCH BOTH · '+HOLD()+' '+key('mag'),serve(){L.tries=(L.tries||0)+1;const u=me().u;serve(cl(u-26,-440,440),215);serve(cl(u+26,-440,440),190)},
    ev(e){if(e[0]==='bl'&&e[3]===0&&e[5]!=='r'&&room.balls.filter(b=>b.last===0&&b.bolt>0).length>=(L.tries>2?1:2))got()},cue:()=>held()>1?me().ch>.35?'fire':'':!held()&&coming()&&near(coming())<reach(me())+60?'mag':'',after:1.2}]},
  {name:'SAVE IT',txt:'Boost and pulse',ic:'bolt',steps:()=>[
   {id:'boost',n:2,v:330,move:250,say:()=>'TOO FAR? '+HOLD()+' '+key('boost')+' TO BOOST',serve(){const s=me().u>0?-1:1;serve(s*LIM()*.92,L.ease?270:330)},
    tick(){const p=me();if(p.fast&&Math.abs(p.vu)>60)L.boost=1;for(const b of room.balls)if(b.last===0&&b.free>.8)gone()},ev(e){if(e[0]==='h'&&e[3]===0){if(L.boost||(L.nb=(L.nb||0)+1)>1)got();else miss('NICE · NOW TRY IT WITH BOOST')}},land:1,rush:1,cue:()=>{const b=coming();return b&&Math.abs(b.tg-me().u)>width(me())?'boost':''}},
   {id:'pulse',n:2,v:240,calm:300,say:()=>'TWO AT ONCE! '+key('fire')+' PULSE PUSHES THEM AWAY',serve(){const o=width(me())+34;serve(me().u-o,240,{off:-o});serve(me().u+o,240,{off:o})},
    tick(){for(const b of room.balls)if(b.last===0&&b.free>1){gone();break}},ev(e){if(e[0]==='pulse'&&e[3]===0&&room.balls.some(b=>b.last===0))got()},ring:1,cue:()=>room.balls.some(b=>b.last!==0&&near(b)<pulseRange(me())-6)?'fire':''}]},
  {name:'SPECIALS',txt:'Rings, items, ultimate',ic:'star',steps:powers},
  {name:'MINI MATCH',txt:'First to 3 goals',ic:'trophy',seats:4,steps:()=>[
   {id:'match',n:3,free:1,say:()=>L.shop?'NEXT ROUND · SCORE '+(3-L.got)+' MORE':L.got?'SCORE '+(3-L.got)+' MORE':'SHOOT 3 BALLS INTO ANY OTHER GOAL',on(){L.turn=0},
    tick(dt){const r=room;if(r.ph!=='play')return;L.mt=(L.mt||0)+dt;r.waves=[1];L.wait-=dt;if(r.balls.length<2&&L.wait<=0){L.wait=1.6;const s=L.turn++%r.N,[x,y]=Engine.toW(r.c,s,(Math.random()-.5)*(s?1.1:.7)*r.c.G,r.c.PY),a=Math.atan2(y,x),v=r.c.base(1)*.8;
      r.balls.push(mkBall({id:r.nid++,x:Math.cos(a)*25,y:Math.sin(a)*25,z:r.c.BOWLZ,vz:90,vx:Math.cos(a)*v,vy:Math.sin(a)*v,hot:0,last:-1,prev:-1,cap:-1,t:0,bk:0,age:0}));r.aim={seats:[s],ang:a};r.ev.push(['wave',0,1,+a.toFixed(3)])}
     for(const b of r.balls){b.age=(b.age||0)+dt;if(b.age>16){r.balls=r.balls.filter(q=>q!==b);break}
      if(L.mt>35&&b.last===0&&b.bolt>.2&&!b.seek){let g=null,bd=1e9;for(let i=1;i<r.N;i++){const [x,y]=Engine.toW(r.c,i,(r.P[i].u>0?-1:1)*r.c.G*.5,r.c.A),n=Math.abs(Math.atan2(b.vy,b.vx)-Math.atan2(y-b.y,x-b.x));if(n<bd){bd=n;g=[x,y]}}[b.tx,b.ty]=g;b.seek=1.5}}}, // it takes long: your shots find the goal
    ev(e){const r=room;if(e[0]==='g'&&e[3]!==0&&e[5]===0){got();if(L.got===1&&!L.shop)L.shop=.9}},goals:1}]}];
 // ---------- running a lesson ----------
 const MINE=()=>{const pic=new Set((TUNE.find(t=>t[0]==='Picture')||[,,[]])[2]),o={};for(const k in defs)if(!pic.has(k)&&!/^(fp|angle|pix)/.test(k))o[k]=defs[k][4];return Object.assign(o,{evRate:0,waveMax:0,draftT:0,ballR:1,speed:.62,kick:1,cool:.8,magCool:.2,pulseCool:.6,hold:1.1})};
 const rules=x=>{for(const k in keep.cfg)if(k in x)cfg[k]=x[k]};
 function begin(i,view){
  if(Net.role){UIP.toast('question','TUTORIAL','Leave the lobby first');return false}
  if(playing&&!A.on)return false;
  if(!A.on){keep={cfg:{...cfg},count,run:RUN.pick,cam:VFX.opt.cam,opt:JSON.stringify(VFX.opt),vfx:localStorage.swarmVfx,arena:VFX.arenaCam,online:onlineMode};if(onlineMode)setOnline(false)}
  if(view&&(view==='first')!==FPV.want()){const v=localStorage.swarmVfx;VFX.opt.cam=view==='first'?'first':keep.cam!=='first'?keep.cam:VFX.arenaCam||'fixed';try{if(v==null)localStorage.removeItem('swarmVfx');else localStorage.swarmVfx=v}catch{}}
  A.on=true;offer(false);T.seen=1;save();document.body.classList.add('tutoring');ac??=new AudioContext();ac.resume();level(i);return true}
 function level(i){
  const V=LEVELS[i],n=V.seats||2,couch=INP.couch;L={i,V,k:-1,s:null,got:0,wait:0,nth:0,side:1,intro:1.5,ok:0,miss:0,msg:'',msgT:0};
  rules(MINE());if(i===4)Object.assign(cfg,{speed:.8,kick:1.12});RUN.pick='none';RULES.remote={mode:'classic',diff:'easy',types:0,pickups:0,hazards:0,assist:0};INP.couch=false;
  playing=false;if(count!==n)selectCount(n);room.seats=room.seats.map(()=>null);room.seats[0]={};if(n===2)room.seats[2]={tut:1};
  Engine.startGame(room);room.rounds=0;quiet();room.ev=[];beginMatch();INP.couch=couch;banner=null;note='';until=0;L.list=V.steps();step(0)}
 const quiet=()=>{const r=room;r.waves=[1];r.wk=[0];r.wi=0;r.spT=1e9;r.pour=null;r.stale=0;r.mt=90;r.puT=1e9;r.total=r.spawned=0;for(const p of r.P){p.cb=0;if(p.lives>0&&p.lives<(L.V.seats?3:r.c.LIVES)){p.lives=r.c.LIVES;p.chip=0;p.ls=p.ls}}}; // nobody is knocked out here
 function step(k){gone();room.pu=[];room.ev=[];Object.assign(L,{k,s:L.list[k],got:0,wait:.5,ok:0,t:0,miss:0,ease:0,msgT:0,h:0});rules(MINE());if(L.i===4)Object.assign(cfg,{speed:.8,kick:1.12});if(L.s.move)cfg.move=L.s.move;L.s.on?.();ui()}
 function got(){if(L.ok||L.got>=L.s.n)return;L.got++;L.flash=1;L.miss=0;L.msgT=0;const f=[523,587,659,784][Math.min(3,L.got+(L.got>=L.s.n?1:0))];sound(f,.14,f,'triangle',.05);
  if(L.got>=L.s.n){setTimeout(()=>sound(784,.22,784,'triangle',.045),110);L.ok=L.s.after||.9;L.s.done?.()}ui()}
 function miss(t){L.msg=t;L.msgT=2.2;ui()}
 function next(){if(L.k+1<L.list.length)return step(L.k+1);
  T.done[L.i]=1;save();for(const [f,t] of [[523,0],[659,90],[784,180],[1046,270]])setTimeout(()=>sound(f,.2,f,'triangle',.045),t);
  if(L.i<4){L.over=1.7;gone();ui()}else finish()}
 function skip(){if(!A.on)return;if(paused)pause();if(L.i<4)level(L.i+1);else finish(true)}
 function finish(skipped){const v=VFX.opt.cam;if(!skipped&&T.done.filter(Boolean).length>=5){T.fp|=v==='first'?1:0;save();try{UIP.graduate()}catch{}}stop();card('end',v)}
 // leaving: through the pause menu, a finished lesson or anything else that ends the match. mode(false) always comes by here.
 function stop(){if(!A.on)return;paused=true;$('exitRun').click()}
 function restore(){A.on=false;L=null;const k=keep;keep=null;for(const x in k.cfg)cfg[x]=k.cfg[x];count=k.count;RUN.pick=k.run;RUN.mod='none';RULES.remote=null;document.body.classList.remove('tutoring');bar.hidden=hint.hidden=true;glow();
  if(VFX.opt.cam!==k.cam)VFX.set('cam',k.cam);VFX.arenaCam=k.arena;if(JSON.stringify(VFX.opt)===k.opt)try{if(k.vfx==null)localStorage.removeItem('swarmVfx');else localStorage.swarmVfx=k.vfx}catch{}
  if($('draft').open){offers=[];$('draft').close()}if(k.online)setTimeout(()=>{if(!playing)setOnline(true)},0);rulesMenuSync()}
 const mode0=mode;mode=function(on){if(!on&&A.on)restore();return mode0(on)};
 // a slider moved during a lesson is your own setting: it is saved, and used from the next real match on
 const change0=change;change=function(k,v){if(!A.on)return change0(k,v);const was=cfg[k];change0(k,v);const mine=cfg[k];keep.cfg[k]=mine;if(k in MINE())cfg[k]=was;try{localStorage.swarmRetro2=JSON.stringify(keep.cfg)}catch{}};
 // no wave counter, map-event bar, first-person key card or round banner on top of the lesson
 const hop0=hopper;hopper=function(){if(!A.on)return hop0()};const ym0=youMeter;youMeter=function(){if(!(A.on&&touch()&&W>H&&H<520))return ym0()}; // a phone on its side: the panel would sit on your ship
 const mev0=mevHud;mevHud=function(){if(!A.on)return mev0()};const tip0=FPV.tip;FPV.tip=()=>{if(T.fp)FPV.learned=true;if(!A.on)return tip0()};
 const ev0=events;events=function(){if(A.on&&L)try{room.ev=room.ev.filter(e=>e[0]!=='lv');for(const e of [...room.ev]){if(!A.on||!L)break;react(e)}}catch(e){console.warn(e)}return ev0.apply(this,arguments)};
 function react(e){if(L.over||L.intro>0)return;const s=L.s;
  if(e[0]==='g'&&e[3]===0&&!s.free){L.miss++;if(L.miss>1)L.ease=1;miss(L.miss>1?'NO RUSH · THE NEXT ONE IS SLOWER':'ALMOST · TRY AGAIN');L.wait=.9}
  if(!L.ok)s.ev?.(e)}
 function tick(dt){
  if(!A.on){offerTick();return}if(!playing||!L)return;
  if(dt>0){quiet();
   if(L.msgT>0&&(L.msgT-=dt)<=0)ui();if(L.flash)L.flash=Math.max(0,L.flash-dt*2.5);
   if(L.over){if((L.over-=dt)<=0)level(L.i+1);return}
   if(L.intro>0){if((L.intro-=dt)<=0)ui()}
   else{L.t+=dt;rival();for(const b of room.balls)if(!L.s.free)guide(b,dt);
    if(L.shop>0&&(L.shop-=dt)<=0){const r=room;r.balls=[];r.ph='inter';r.timer=.9;r.gate=new Set([0]);cxRoundEnd(r);me().m.coin=Math.max(me().m.coin,8);L.shop=-1;ui()}
    if(L.ok){if((L.ok-=dt)<=0){L.ok=0;next()}}
    else{L.s.tick?.(dt);if(!A.on||!L)return;
     if(!L.s.free){if(!room.balls.length){if(L.s.serve&&(L.wait-=dt)<=0){L.wait=.6;L.s.serve();if(L.ease)for(const b of room.balls)b.v*=.75}}
      else for(const b of room.balls)if(b.last===0&&b.cap<0&&b.free>4.5||b.age>26){gone();break}} // a ball that wandered off: a fresh one comes
     if(L.s.max&&L.t>L.s.max){L.got=L.s.n;next()}}} // never stuck
   if((tipT-=dt)<=0){tipT=.2;ui()}}
  bar.hidden=hint.hidden=paused||!A.on;if(!A.on||paused)glow()}
 // ---------- prompt bar ----------
 const css=document.createElement('style');css.textContent=`
#tutBar{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:4;max-width:min(680px,94vw);padding:7px 14px 8px;background:#0c0e17e8;border:1px solid var(--line2);border-radius:var(--r1);text-align:center;pointer-events:none;zoom:var(--tz)}
#tutBar .th{display:flex;align-items:center;justify-content:center;gap:10px;font-size:10px;letter-spacing:.064em;color:var(--mute);white-space:nowrap}
#tutBar .tp{display:flex;gap:3px}#tutBar .tp i{width:9px;height:9px;background:#ffffff1f}#tutBar .tp i.d{background:var(--acc)}#tutBar .tp i.l{width:14px;height:4px}#tutBar .tp i.l.d{background:var(--ink)}#tutBar .tp i.l.c{background:var(--acc)}
#tutBar .tt{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 7px;min-height:26px;margin-top:5px;font-weight:600;font-size:14px;letter-spacing:.033em;color:var(--ink)}
#tutBar .tt kbd{margin:0;padding:5px 7px;font-size:12px;white-space:nowrap}#tutBar .tt.ok{color:#8fd6a8}#tutBar .tt.no{color:var(--acc)}
.tutoring svg.tk{width:12px;height:14px;vertical-align:-3px}#tutBar kbd svg,#tutKey kbd svg{width:14px;height:14px;vertical-align:-3px}#tutBar .tr{width:18px;height:18px;border:3px solid var(--r);border-radius:50%;background:#f2efe6}#tutBar .tr.b{background:var(--r);border-color:#f2efe6}
#tutHint{position:fixed;right:22px;top:70px;z-index:4;font-size:10px;letter-spacing:.051em;color:var(--mute);pointer-events:none}#tutHint kbd{font-size:10px;padding:3px 4px}
#tutKey .gl{zoom:1.5}.tutoring #itemBar.mid{bottom:138px}#tutKey{position:fixed;left:0;top:0;z-index:3;pointer-events:none;will-change:transform}#tutKey kbd{display:block;margin:0;padding:8px 10px;font-size:15px;border-color:var(--acc);border-bottom-width:4px;background:#1c1a14f0;color:var(--ink);white-space:nowrap;animation:tutP .7s steps(2,jump-none) infinite}@keyframes tutP{0%,45%{transform:none}55%,100%{transform:translateY(3px);border-bottom-width:1px}}
#mobile button.tutGlow,#itemBar button.tutGlow{border-color:var(--acc);box-shadow:0 0 0 3px #f0b44c66}
.tutoring #itemTip,.tutoring #loadout,.tutoring #pauseMenu [data-p=replay],.tutoring #pauseMenu [data-p=photo],.tutoring #pauseMenu [data-p=help],.tutoring #pauseMenu .puLeg,.tutoring #pauseMenu h3,body:not(.tutoring) #pauseMenu .tutP{display:none!important}
#tutNote{margin:0 0 10px;padding:9px 12px;border:1px solid var(--acc);color:var(--ink);font-size:13px;font-weight:600;letter-spacing:.04em}
#tutDlg{width:min(560px,95vw);padding:20px}#tutDlg h2{display:flex;justify-content:space-between;align-items:center;gap:12px}#tutDlg .tx{min-width:40px;min-height:40px;font-size:16px}#tutDlg p{margin:4px 0 14px;color:var(--mute);font-size:13px}
#tutDlg .tl{display:grid;gap:6px;margin:0 0 14px}#tutDlg .tl button{display:grid;grid-template-columns:26px 24px 1fr auto;align-items:center;gap:10px;min-height:46px;padding:4px 14px;text-align:left;border:1px solid var(--line2);border-radius:var(--r1);background:#11131e}
#tutDlg .tl button:hover,#tutDlg .tl button:focus-visible{border-color:var(--ink);background:#151826}#tutDlg .tl .now{border-color:var(--acc)}#tutDlg .tl b{font-size:13px;letter-spacing:.042em}#tutDlg .tl small{display:block;color:var(--mute);font-size:11px}#tutDlg .tl em{font-style:normal;color:var(--mute);font-weight:700}#tutDlg .tl .px{width:18px;height:18px;fill:currentColor;stroke:none}#tutDlg .tl u{text-decoration:none;color:#8fd6a8;font-size:16px}
#tutDlg .seg{display:flex}#tutDlg .seg button{flex:1;min-height:40px}#tutDlg .tv{display:flex;align-items:center;gap:12px;margin:0 0 14px}#tutDlg .tv .seg{flex:1}#tutDlg .tv span{font-size:11px;letter-spacing:.064em;color:var(--mute)}
#tutDlg .tb{display:flex;gap:8px}#tutDlg .tb .primary{flex:1;margin:0;min-height:48px;justify-content:center}#tutDlg .tb .g{min-height:48px;padding:0 16px;border:1px solid var(--line2);border-radius:var(--r1);font-size:12px;letter-spacing:.046em}#tutDlg .tb .g:hover{border-color:var(--ink)}
#tutDlg .tg{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:16px 0}#tutDlg .tg i{height:8px;background:var(--acc)}#tutDlg .tg i.o{background:#ffffff1f}
#tutOffer{position:fixed;right:22px;bottom:22px;z-index:6;width:min(330px,92vw);padding:14px 16px;background:#0c0e17f5;border:1px solid var(--line2);border-left:3px solid var(--acc);border-radius:var(--r1)}#tutOffer b{display:block;font-size:14px;letter-spacing:.038em}#tutOffer span{display:block;margin:3px 0 12px;color:var(--mute);font-size:12px}#tutOffer div{display:flex;gap:8px}#tutOffer button{min-height:40px;padding:0 14px;border:1px solid var(--line2);border-radius:var(--r1);font-size:12px;font-weight:600;letter-spacing:.042em}#tutOffer .y{flex:1;background:var(--acc);border-color:var(--acc);color:#16110a}
@media(max-aspect-ratio:9/10){#tutBar{top:52px;width:94vw}#tutHint{top:auto;right:auto;left:12px;bottom:96px;display:none}#tutOffer{left:4vw;right:4vw;width:auto;bottom:auto;top:64px}}
@media(max-height:520px){#tutBar{top:6px;padding:4px 10px 5px;}#tutBar .tt{font-size:12px;margin-top:2px;min-height:22px}#tutHint{top:56px}#tutDlg{padding:12px}#tutDlg p{display:none}#tutDlg .tl{grid-template-columns:1fr 1fr;margin:8px 0}#tutDlg .tl button{min-height:44px;padding:2px 10px}#tutDlg .tv{margin:0 0 8px}}
@media(pointer:coarse){#tutDlg .seg button,#tutOffer button{min-height:44px}}@media(prefers-reduced-motion:reduce){#tutKey kbd{animation:none}}`;document.head.append(css);
 const mk=(id,tag='div')=>{const e=document.createElement(tag);e.id=id;e.hidden=tag==='div';document.body.append(e);return e},bar=mk('tutBar'),hint=mk('tutHint'),keyEl=mk('tutKey');bar.setAttribute('role','status');bar.setAttribute('aria-live','polite');
 const put=(e,h)=>{if(e._h!==h){e._h=h;e.innerHTML=h}};
 function ui(){if(!A.on||!L)return;const s=L.s,lv=LEVELS.map((_,i)=>'<i class="l '+(i<L.i?'d':i===L.i?'c':'')+'"></i>').join('');
  const big=L.over?['ok','✓ LEVEL '+(L.i+1)+' DONE']:L.intro>0?['',L.V.txt.toUpperCase()]:L.ok?['ok','✓ '+(s.n>1?'WELL DONE':'YES!')]:L.msgT>0?['no',L.msg]:L.shop>0?['ok','✓ GOAL! TIME FOR THE SHOP']:['',s.say()];
  put(bar,'<div class="th"><span class="tp">'+lv+'</span><span>'+(L.i+1)+' · '+L.V.name+'</span>'+(s.n>1&&!(L.intro>0)&&!L.over?'<span class="tp">'+Array.from({length:s.n},(_,i)=>'<i class="'+(i<L.got?'d':'')+'"></i>').join('')+'</span>':'')+'</div><div class="tt '+big[0]+'">'+big[1].replace(/ · /g,' <span style="color:var(--mute)">·</span> ')+'</div>');
  put(hint,touch()?'':key('pause')+' SKIP OR EXIT');bar.hidden=hint.hidden=paused;
  const nv=document.querySelector('nav')?.getBoundingClientRect(),wide=nv?.width&&W>H*.9;bar.style.maxWidth=wide?Math.max(260,2*(nv.left-10-W/2))+'px':'';if(wide)hint.style.top=nv.bottom+5+'px'} // clear of the buttons in the corner
 // the on-screen button to tap glows (touch, item bar)
 function glow(a){const id=a&&(touch()?{mag:'#mag',fire:'#pulse',boost:'#boost2'}[a]:'')||(a==='item'?'#itemBar [data-k]:not([data-k=ult])':a==='ult'?'#itemBar [data-k=ult]':''),e=id?document.querySelector(id):null;for(const x of document.querySelectorAll('.tutGlow'))if(x!==e)x.classList.remove('tutGlow');e?.classList.add('tutGlow');if(!a)keyEl.hidden=true;return e}
 // ---------- pictures in the arena: marks, arrows, the open goal ----------
 const OKC='#8fd6a8';
 function dots(x,y,r,col,n=20,h=3,al=.9){for(let i=0;i<n;i++){const a=i/n*tau+clock*.5,[px,py]=fieldPoint(x+Math.cos(a)*r,y+Math.sin(a)*r,h);if(px<-99)continue;const s=fp()?cl(FPV.px*4,2,7):3;g.globalAlpha=al;g.fillStyle='#05060b';g.fillRect(Math.round(px-s/2)-1,Math.round(py-s/2)-1,s+2,s+2);g.fillStyle=col;g.fillRect(Math.round(px-s/2),Math.round(py-s/2),s,s)}g.globalAlpha=1}
 // pixel chevron: dir 0 = down, -1 / 1 = left / right
 function chev(x,y,dir,col,u=3,al=1){for(const o of [1,0]){g.globalAlpha=al;g.fillStyle=o?'#05060b':col;for(let i=-3;i<=3;i++){const k=(3-Math.abs(i))*u,px=dir?x+dir*k:x+i*u,py=dir?y+i*u:y+k;g.fillRect(Math.round(px)-o,Math.round(py)-o,(dir?2*u:u)+2*o,(dir?u:2*u)+2*o)}}g.globalAlpha=1}
 const bob=()=>rm()?0:Math.round(Math.sin(clock*6)*4);
 // first person: just beyond the hood, where you can see the floor; covered = the green mark on your hood says it already
 function mark(u,ok){const F=fp(),y=room.c.PY-(F?78:6),[a,b]=fieldPoint(u,y,F?8:52);dots(u,y,F?22:30,ok?OKC:UI.acc,18,3);if(a>-99&&!(F&&ok))chev(a,b+bob()-(F?24:14),0,ok?OKC:UI.acc,3)}
 function draw(){
  if(!A.on||!L||!playing||paused||L.over||L.intro>0)return glow();const s=L.s,p=me(),c=room.c;g.save();
  if(!L.ok&&room.ph==='play'){
   if(s.spot)mark(L.spot*LIM(),Math.abs(p.u-L.spot*LIM())<60);
   if(s.land)for(const b of room.balls){if(b.last===0||b.cap>=0)continue;const ok=Math.abs(b.tg-p.u)<width(p);mark(b.tg,ok);
    for(let k=1;k<9;k++){const f=((k+clock*2)%9)/9,[x,y]=fieldPoint(b.x+(b.tg-b.x)*f,b.y+(c.PY-b.y)*f,8);if(x>-99){g.globalAlpha=.55*(1-f*.4);g.fillStyle=UI.ink;g.fillRect(Math.round(x)-1,Math.round(y)-1,3,3)}}g.globalAlpha=1;
    if(s.rush&&!ok){const d=Math.sign(b.tg-p.u),n=Math.max(2,Math.floor(Math.abs(b.tg-p.u)/110));for(let k=1;k<n;k++){const [x,y]=fieldPoint(p.u+(b.tg-p.u)*k/n,c.PY-4,10);if(x>-99)chev(x,y,d,UI.acc,2,.35+.65*(((k-clock*7)%3+3)%3<1))}}}
   if(s.goal&&(held()||s.goals)){const x0=L.side>0?-c.G+14:14,x1=L.side>0?-14:c.G-14,q=[[x0,0],[x1,0],[x1,46],[x0,46]].map(([x,h])=>fieldPoint(x,-c.A+4,h));
    if(q.every(z=>z[0]>-99)){const al=rm()?.8:.65+.35*Math.sin(clock*5);path(q,OKC+'26',OKC,2);g.globalAlpha=al;path([...q,q[0]],null,OKC,2);g.globalAlpha=1;const m=fieldPoint((x0+x1)/2,-c.A+4,46);chev(m[0],m[1]+(fp()?-26:-22)+bob(),0,OKC,3)}}
   if(s.goals)for(let i=1;i<room.N;i++){const [x,y]=Engine.toW(c,i,0,c.A-34),q=fieldPoint(x,y,12);if(q[0]>-99&&L.t<9)chev(q[0],q[1]-20+bob(),0,OKC,3,Math.min(1,9-L.t))}
   if(s.box)for(const q of room.pu){const [x,y]=fieldPoint(q.x,q.y,50);if(x>-99)chev(x,y-16+bob(),0,UI.acc,3)}
   if(s.ring){const hot=!!s.cue();dots(p.u,c.PY,pulseRange(p),hot?OKC:UI.mute,34,4,hot?.95:.5)}
   if(L.s.id==='move'&&!fp()&&L.t<4){const [x,y]=view?view.ship(0):fieldPoint(p.u,c.PY);chev(x,y-42+bob(),0,C[0],3)}}
  g.restore();
  // the button to press right now, next to your ship (first person: right below the crosshair's side, never on it)
  const a=!L.ok&&room.ph==='play'?s.cue?.():'';if(!a){glow();return}if(glow(a)||touch()){keyEl.hidden=true;return}
  put(keyEl,key(a));keyEl.hidden=false;let x,y;if(fp()){x=W/2+Math.min(150,W*.16);y=H*.5+34}else{[x,y]=view?view.ship(0):fieldPoint(p.u,c.PY);x+=Math.max(54,scale*width(p)+18);y-=16;if(x>W-120)x-=2*Math.max(54,scale*width(p)+18)+keyEl.offsetWidth}
  keyEl.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)'}
 // ---------- start card, end card, offer ----------
 const dlg=mk('tutDlg','dialog');dlg.setAttribute('aria-labelledby','tutH');
 function card(k,view){vsel=view||(FPV.want()?'first':'fixed');const nx=LEVELS.findIndex((_,i)=>!T.done[i]),now=nx<0?0:nx,end=k==='end',all=nx<0;
  const seg='<div class="tv"><span>VIEW</span><div class="seg" role="group" aria-label="View"><button type="button" data-tv="fixed">ARENA</button><button type="button" data-tv="first">FIRST PERSON</button></div></div>';
  dlg.innerHTML='<h2 id="tutH">'+(end?all?'YOU\'RE READY':'TUTORIAL':'TUTORIAL')+'<button type="button" class="tx" data-back aria-label="Close">✕</button></h2>'+(end
   ?'<p>'+(all?'You know every move. Now win a match.':'You can finish the other levels any time.')+'</p><div class="tg">'+LEVELS.map((_,i)=>'<i class="'+(T.done[i]?'':'o')+'"></i>').join('')+'</div>'+seg+'<div class="tb"><button type="button" class="g" data-tl>LEVELS</button><button type="button" class="primary" data-tp>PLAY A MATCH</button></div>'
   :'<p>Five short levels. You learn by doing.</p><div class="tl">'+LEVELS.map((V,i)=>'<button type="button" data-ti="'+i+'" class="'+(i===now?'now':'')+'"><em>'+(i+1)+'</em>'+UIP.pix(V.ic)+'<span><b>'+V.name+'</b><small>'+V.txt+'</small></span><u>'+(T.done[i]?'✓':'')+'</u></button>').join('')+'</div>'+seg+'<div class="tb"><button type="button" class="primary" data-ti="'+now+'">'+(T.done.some(Boolean)&&!all?'CONTINUE':'START')+'</button></div>');
  seg1();if(!dlg.open)dlg.showModal();dlg.querySelector('.primary').focus({preventScroll:true})}
 function seg1(){for(const b of dlg.querySelectorAll('[data-tv]')){const on=(b.dataset.tv==='first')===(vsel==='first');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}}
 dlg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.tv){vsel=D.tv;seg1()}else if(D.ti!=null){dlg.close();begin(+D.ti,vsel)}else if('tl' in D)card('');else if('tp' in D){dlg.close();if((vsel==='first')!==FPV.want())VFX.set('cam',vsel==='first'?'first':VFX.arenaCam||'fixed');$('go').click()}else dlg.close()});
 function open(){if(A.on)return;if(playing){if(Net.role)return;UIP.toast('question','TUTORIAL','Finish or leave this match first');return}offer(false);card('')}
 // offered once to someone who never played; any answer (or simply playing a match) and it never comes back
 const off=mk('tutOffer');off.innerHTML='<b>NEW HERE?</b><span>Learn the game in 4 minutes.</span><div><button type="button" class="y">SHOW ME</button><button type="button" class="n">NO THANKS</button></div>';
 off.querySelector('.y').onclick=()=>{T.seen=1;save();open()};off.querySelector('.n').onclick=()=>{T.seen=1;save();offer(false)};
 function offer(on){if(off.hidden===on)off.hidden=!on}
 function offerTick(){if(T.seen)return offer(false);if(playing||UIP.profile.S?.matches>0){T.seen=1;save();return offer(false)}offer(performance.now()>1200&&!onlineMode&&!document.querySelector('dialog[open]')&&!document.querySelector('#lobbyDlg:not([hidden])'))}
 // pause menu: two more buttons during a lesson
 (()=>{const q=document.querySelector('#pauseMenu [data-p=quit]');if(!q)return;q.insertAdjacentHTML('beforebegin','<button class="tutP" data-tut="skip">Skip this level</button><button class="tutP" data-tut="list">All levels</button>');
  $('pauseMenu').addEventListener('click',e=>{const b=e.target.closest('[data-tut]');if(!b)return;if(b.dataset.tut==='skip')skip();else{stop();open()}})})();
 // the shop and the cards, explained once inside their own window
 const note1=()=>{const d=$('draft');let n=$('tutNote');if(!A.on||!d.open){n?.remove();return}if(!n){n=document.createElement('p');n.id='tutNote';d.prepend(n)}
  put(n,d.classList.contains('shopStep')?'SHOP · Every round pays coins. Buy something if you like, then go on.':'CARDS · Pick 1 of 3. It makes your ship stronger until the match ends.')};
 new MutationObserver(note1).observe($('draft'),{attributes:true,attributeFilter:['class','open']});
 A.tick=tick;A.draw=draw;
 // until the home page has its own button
 setTimeout(()=>{let b=$('tutBtn');if(!b){b=document.createElement('button');b.id='tutBtn';b.type='button';b.innerHTML=UIP.pix('question')+' Tutorial';b.style.cssText='align-self:flex-start;display:flex;align-items:center;gap:8px;min-height:36px;font-size:12px;letter-spacing:.038em';b.firstChild.style.fill='currentColor';b.firstChild.style.stroke='none';b.onclick=open;($('ctlBtn')||$('go'))?.after(b)}},0);
 return A})();
