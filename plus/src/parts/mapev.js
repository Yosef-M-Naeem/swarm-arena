// ===== MAP EVENTS: every biome has one. All players' XP fills a shared bar -> warning -> 30-60 s event -> back to normal.
// Engine side (host/solo): MEV.tick / ball / goal / gun / move ... are called from Engine.step0 (p2.js). Guests get MEV.pack state.
// State: room.me = {st:'idle'|'warn'|'spin'|'on', bar 0..1, t seconds left, dur, ...event data}
const MAPEV={
 Volcano:{name:'ERUPTION',col:'#f07a3a',lines:['A VOLCANO RISES IN THE MIDDLE','KNOCK ITS FIREBALLS BACK INTO IT TO DESTROY IT'],goal:'HIT THE VOLCANO WITH FIREBALLS',tick:'THE GROUND IS SHAKING'},
 Glacier:{name:'DEEP FREEZE',col:'#9fdcf4',lines:['A FROZEN BALL IN YOUR GOAL FREEZES YOU FOR 2 SECONDS','ICE PILLARS SHOOT UP WHERE THE FLOOR CRACKS'],goal:'WATCH THE CRACKS · FREEZE RIVALS',tick:'IT IS GETTING COLDER'},
 Space:{name:'BLACK HOLE',col:'#f2c48a',lines:['A BLACK HOLE CROSSES THE ARENA','IT BENDS EVERY BALL AND SLINGS THEM OUT 3X FASTER'],goal:'WATCH THE EVENT HORIZON',tick:'SPACE IS BENDING'},
 Desert:{name:'TWIN TORNADOES',col:'#e0b070',lines:['TWO TORNADOES WANDER OVER THE SAND','THEY SUCK BALLS IN AND SLING THEM AT SOMEBODY'],goal:'WATCH FOR SLUNG BALLS',tick:'THE WIND PICKS UP'},
 City:{name:'MAFIA',col:'#e8c45a',lines:['THE ROULETTE PICKS ONE PLAYER AS THE MAFIA','NO WAVES, ONLY HIS BULLETS · KNOCK THEM BACK AT HIM'],goal:'',tick:'SIRENS IN THE DISTANCE'},
 Reef:{name:'HURRICANE',col:'#5ec8d8',lines:['BIG WAVES BREAK OVER THE DECK AND WASH THE BALLS ALONG','WIND AND THE TILTING DECK PUSH EVERY BALL'],goal:'WATCH THE WAVES AND THE TILT',tick:'THE SEA IS RISING'},
 Jungle:{name:'SPIDER NEST',col:'#b8d890',lines:['WEBS AND LITTLE SPIDERS TAKE BALLS · HIT THE BIG SPIDER TO END IT','ROOTS BLOCK THE WAY · FLOWERS THROW BALLS IN THE AIR'],goal:'HIT THE SPIDER',tick:'SOMETHING IS CRAWLING'},
 Moon:{name:'METEOR SHOWER',col:'#cfe8ff',lines:['FAST COMETS AND BIG MOON ROCKS FLY IN FROM SPACE','A ROCK COSTS 2 LIVES'],goal:'A ROCK COSTS 2 LIVES',tick:'COMETS ON THE RADAR'}};
const MEV_ST=['idle','warn','spin','on'];
const MEV=(()=>{
 const tau2=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),W=(r,s,x,y)=>Engine.toW(r.c,s,x,y),VR=74;
 const HPB=10,HPN=.3,HR=44,sup=n=>1+Math.round(n*.15); // black hole radius; balls kept in play once a round's own waves are used up
 const cap=()=>Math.max(2,+cfg.evMax||6),full=r=>r.me?.st==='on'&&r.balls.length>=cap(),half=()=>Math.ceil(cap()/2),dry=r=>r.wi>=r.waves.length&&!r.pour;
 // balls the next wave has to wait for: everything, except what an event brought in while that event runs
 const waveBalls=r=>r.me?.st==='on'?r.balls.reduce((a,b)=>a+(b.ev?0:1),0):r.balls.length;
 // the black hole wanders over the whole floor (t = seconds since it opened)
 const hole=(m,t)=>{const k=Math.min(1,t/2),a=(m.ang||0)+(m.dir||1)*t*.31,q=250*Math.sin(t*.47+.6);return {x:Math.cos(a)*q,y:Math.sin(a)*q*.9,a:0,st:0,k}};
 const alive=r=>r.P.map((p,i)=>i).filter(i=>r.P[i].lives>0&&!r.P[i].disabled);
 const fresh=()=>({st:'idle',bar:0,t:0,dur:0,xp:null,sp:0,boss:-1,lit:-1,webs:[]});
 const info=r=>MAPEV[r.biome]||MAPEV.Space;
 const is=(r,k)=>r.me?.st==='on'&&r.biome===k;
 const live=r=>!!r.me&&r.me.st!=='idle';
 const ev=(r,...e)=>r.ev.push(e),R=Math.round;
 const xpOf=r=>r.P.reduce((a,p)=>a+p.st.hits+p.st.saves*2+p.st.gf*3,0);
 const free=r=>r.balls.reduce((a,b)=>a+(b.web>0&&b.web<9?0:1),0),count=(r,t)=>r.balls.reduce((a,b)=>a+(b.t===t?1:0),0);
 const nextSeat=(r)=>{const al=alive(r);if(!al.length)return 0;r.me.rs=((r.me.rs??Math.floor(Math.random()*al.length))+1+Math.floor(Math.random()*2))%al.length;return al[r.me.rs]};
 function put(r,o){r.balls.push(mkBall({id:r.nid++,ev:1,...o}))}
 // a ball from the bowl (or the volcano's mouth) toward a living player
 function lob(r,t,z,vz,k=1){const c=r.c,s=nextSeat(r),[gx,gy]=W(r,s,rnd(-.6,.6)*c.G,c.A),a=Math.atan2(gy,gx),sp=c.base(r.lv)*.85*k;put(r,{x:Math.cos(a)*20,y:Math.sin(a)*20,z,vz,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t})}
 // the round's own waves keep coming during an event; this only fills in once they are used up
 function supply(r,dt,min,t=0){const m=r.me;if(dry(r)&&!full(r)&&free(r)<min&&!r.pour&&(m.sp-=dt)<=0){m.sp=1.4;lob(r,t,r.c.BOWLZ,90)}}
 function wide(r,s,on){const p=r.P[s];if(p&&!!p.bw!==on){p.bw=on;p.m.width+=on?.5:-.5}}
 function reset(r){if(!r.me)r.me=fresh();const m=r.me;r.P.forEach((p,i)=>{wide(r,i,false);p.fx.ice=0;p.mv=0});for(const b of r.balls)b.web=0;
  Object.assign(m,{st:'idle',t:0,sp:0,boss:-1,lit:-1,webs:[],spd:null,hp:0,wild:null});}
 function warn(r){const m=r.me;m.st='warn';m.t=m.dur=4.6;ev(r,'mevw',0,0,-1)}
 function force(r){if(!r.me||r.ph!=='play')return false;if(live(r))return false;m0(r);warn(r);return true}
 const m0=r=>{r.me.bar=1};
 function start(r){
  const m=r.me,c=r.c,al=alive(r),n=al.length,b=r.biome;
  if(b==='City'&&(m.st!=='spin'||n<2)){if(n<2){finish(r,0,-1);return}m.st='spin';m.t=m.dur=5;m.list=al;m.win=Math.floor(Math.random()*n);m.lit=al[0];return}
  m.st='on';m.t=m.dur=Math.max(30,Math.min(60,+cfg.evDur||40));m.sp=0;m.by={};const L=m.dur/40;
  if(b==='Volcano'){m.hp=m.hpm=Math.round((5+n*1.9)*L)}
  else if(b==='Glacier'){for(const q of r.balls)if(!q.bomb&&Math.random()<.5)q.t='fr'}
  else if(b==='Desert'){STORM.start(r);m.ang=m.a0+Math.PI/2}
  else if(b==='City'){m.boss=r.P[m.list[m.win]].lives>0?m.list[m.win]:al[Math.floor(Math.random()*n)];m.lit=m.boss;m.hp=m.hpm=Math.max(4,Math.round((HPB-n*HPN)*L));wide(r,m.boss,true);r.P[m.boss].shd=0;m.gt=1.2;r.balls=[];r.pu=[]} // the floor is cleared: from here on there are only his bullets
  else if(b==='Reef')STORM.start(r)
  else if(b==='Jungle'){const k=r.N<=4?3:4,a0=Math.random()*tau2;m.webs=Array.from({length:k},(_,i)=>({x:Math.cos(a0+i/k*tau2)*225,y:Math.sin(a0+i/k*tau2)*225,r:46,n:0,off:0}));m.hp=m.hpm=Math.round((3.5+n*.5)*L);m.spd={x:0,y:0,to:0,st:0}}
  else if(b==='Space'){m.ang=Math.random()*tau2;m.dir=Math.random()<.5?1:-1;m.spd=hole(m,0)}
  else if(b==='Moon')for(const q of r.balls)if(!q.bomb&&Math.random()<.5)q.t='mr';
  ev(r,'mevs',0,0,m.boss)}
 function letGo(r,w,i){let k=0;const bs=r.balls.filter(b=>b.web===i+1),a0=Math.random()*tau2;for(const b of bs){const a=a0+k++/bs.length*tau2,sp=r.c.base(r.lv)*1.25;b.web=0;b.wcd=.8;b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;b.surge=.5}w.n=0;if(bs.length)ev(r,'mevb',R(w.x),R(w.y),-1)}
 // code 1: the players beat it (or the cops won), 0: it ran out (or the mafia got away)
 function finish(r,code,s){
  const m=r.me,b=r.biome;
  if(m.st==='on'){
   if(b==='Volcano'){for(const q of r.balls)if(q.t==='fb')q.t=0;
    if(code){let top=-1,tv=0;for(const k in m.by){r.P[k].score+=80;if(m.by[k]>tv){tv=m.by[k];top=+k}}if(top>=0&&r.P[top].lives>0){r.P[top].lives=Math.min(9,r.P[top].lives+1);r.P[top].score+=150;s=top}}}
   else if(b==='City'&&m.boss>=0){const p=r.P[m.boss];wide(r,m.boss,false);
    if(code){p.lives=Math.max(1,p.lives-2);r.P.forEach((q,i)=>{if(i!==m.boss&&q.lives>0)q.score+=120});if(s>=0)r.P[s].score+=100}else{p.lives=Math.min(9,p.lives+1);p.score+=250;s=m.boss}}
   else if(b==='Jungle'){m.webs.forEach((w,i)=>letGo(r,w,i));if(code&&s>=0){r.P[s].guard++;r.P[s].score+=200}}
   if(b==='City')for(const q of r.balls)q.dead=true;
   for(const q of r.balls)if(q.ev&&['fr','co','mr','fb'].includes(q.t))q.t=0}
  const boss=m.boss;reset(r);m.bar=0;m.xp=xpOf(r);if(!r.pour)r.spT=Math.max(r.spT,2.2);ev(r,'meve',0,0,s,code);if(boss>=0)m.lastBoss=boss}
 function tick(r,dt){
  const m=r.me;if(!m||r.mode==='potato')return;const c=r.c,b=r.biome,al=alive(r),n=al.length;
  r.P.forEach(p=>{const f=p.fx;if(f.ice>0)f.ice=Math.max(0,f.ice-dt);if(f.icd>0)f.icd-=dt});
  if(m.st==='idle'){
   const rate=+cfg.evRate;if(!(rate>0))return;const x=xpOf(r),was=m.bar;m.xp??=x;
   if(x>m.xp){m.bar+=(x-m.xp)/(95+n*52)*rate;m.xp=x}m.bar=Math.min(1,m.bar+dt/240*rate);
   for(const k of [.5,.75,.9])if(was<k&&m.bar>=k)ev(r,'mevp',0,0,-1,k);
   if(m.bar>=1&&r.spawned>0&&(r.wi<r.waves.length||r.balls.length>2))warn(r);return}
  m.t-=dt;
  if(m.st==='warn'){if(m.t<=0)start(r);return}
  if(m.st==='spin'){ // roulette: fast, then slower and slower, stops on the mafia
   const f=1-Math.max(0,m.t)/m.dur,k=m.list.length,tot=Math.max(3,Math.round(22/k))*k+m.win+.5,i=m.list[Math.floor(tot*(1-Math.pow(1-Math.min(1,f*1.12),2.6)))%k];
   if(i!==m.lit){m.lit=i;ev(r,'mevt',0,0,i)}if(m.t<=0)start(r);return}
  if(m.t<=0){finish(r,0,-1);return}
  if(b==='Volcano'){m.up=Math.min(1,(m.dur-m.t)/1.6);
   if(m.up>=1&&(m.sp-=dt)<=0&&count(r,'fb')<1+Math.ceil(n*.35)&&!full(r)){m.sp=Math.max(.75,2.1-.14*n);lob(r,'fb',150,430,1.05);ev(r,'mevv',0,0,-1)}}
  else if(b==='Glacier'){supply(r,dt,sup(n),'fr');WILD.tick(r,dt)}
  else if(b==='Space'){const S=m.spd=hole(m,m.dur-m.t);if(m.t>1.5&&dry(r)&&!full(r)&&free(r)<sup(n)&&(m.sp-=dt)<=0){m.sp=1.3;const s=nextSeat(r),[gx,gy]=W(r,s,rnd(-.6,.6)*c.G,c.A),a=Math.atan2(gy-S.y,gx-S.x),sp=c.base(r.lv)*1.1;put(r,{x:S.x+Math.cos(a)*(HR+12),y:S.y+Math.sin(a)*(HR+12),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,cz:1.5,hcd:.8});ev(r,'mevx',R(S.x),R(S.y),-1)}}
  else if(b==='Moon'){if((m.sp-=dt)<=0&&!full(r)&&r.balls.reduce((a,b)=>a+(b.ev?1:0),0)<Math.min(sup(n)+1,half())){m.sp=rnd(1.4,2.4);const rock=Math.random()<.5,a=Math.random()*tau2,o=a+Math.PI+rnd(-.3,.3),D=c.A*1.95;
    put(r,{x:Math.cos(a)*D,y:Math.sin(a)*D,z:300,vz:rock?0:450,vx:Math.cos(o)*(rock?640:800),vy:Math.sin(o)*(rock?640:800),t:rock?'mr':'co',surge:rock?0:1.4});ev(r,'mevc',R(Math.cos(a)*D),R(Math.sin(a)*D),-1)}}
  else if(b==='Desert'){STORM.tick(r);m.ang+=m.dir*dt*tau2/16;supply(r,dt,sup(n))}
  else if(b==='City'){if(r.P[m.boss].lives<=0)finish(r,1,-1)}
  else if(b==='Reef'){STORM.tick(r);supply(r,dt,sup(n))}
  else if(b==='Jungle'){
   m.webs.forEach((w,i)=>{if(w.off>0){w.off-=dt;return}if(w.n>=3&&(w.pop=(w.pop??.7)-dt)<=0){w.pop=null;letGo(r,w,i);w.off=7}});
   const S=m.spd;if(S.st>0)S.st-=dt;else{const w=m.webs[S.to],dx=w.x-S.x,dy=w.y-S.y,d=Math.hypot(dx,dy);if(d<8)S.to=(S.to+1+Math.floor(Math.random()*(m.webs.length-1)))%m.webs.length;else{S.x+=dx/d*95*dt;S.y+=dy/d*95*dt;S.a=Math.atan2(dy,dx)}}
   supply(r,dt,sup(n));WILD.tick(r,dt)}
 }
 const c0=r=>r.c.base(r.lv)*.9;
 // waves keep coming during events; only the volcano (it stands where the bowl was) and the mafia pause them
 const hold=r=>live(r)&&(r.me.st==='spin'||r.biome==='Volcano'||is(r,'City'));
 const type=r=>is(r,'Glacier')?(Math.random()<.65?'fr':0):is(r,'Moon')&&Math.random()<.5?'mr':0;
 // bouncing off a round thing in the arena; true when the ball was moving into it
 function round(b,x,y,rad,k=1.1){const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy)||1;if(d>=rad)return 0;const nx=dx/d,ny=dy/d,vn=b.vx*nx+b.vy*ny;b.x=x+nx*rad;b.y=y+ny*rad;if(vn>=0)return 1;b.vx-=2*vn*nx;b.vy-=2*vn*ny;b.vx*=k;b.vy*=k;return 2}
 // per grounded ball, before magnets. true = the ball is held or gone, skip the rest of its step
 function ball(r,b,br,dt){
  const m=r.me;if(!m||m.st!=='on')return false;const k=r.biome;
  if(k==='Volcano'){
   if(m.up>.3&&Math.hypot(b.x,b.y)<VR*m.up+br){const mine=b.last;
    if(b.t==='fb'&&mine>=0){b.dead=true;m.hp--;m.by[mine]=(m.by[mine]||0)+1;const p=r.P[mine];p.score+=40;Engine.ultGain(p,.05);ev(r,'mevh',R(b.x),R(b.y),mine,m.hp);if(m.hp<=0)finish(r,1,mine);return true}
    if(round(b,0,0,VR*m.up+br)===2&&!b.bomb)b.t='fb'}} // an ordinary ball that touches the lava catches fire
  else if(k==='Space'){ // gravity bends every path; whatever reaches the horizon is slung out 3x faster in a new direction
   const S=m.spd;if(!S||b.bomb)return false;if(b.hcd>0)b.hcd-=dt;const dx=S.x-b.x,dy=S.y-b.y,d=Math.hypot(dx,dy)||1;
   if(d<HR+br&&!(b.hcd>0)){const a=Math.atan2(b.vy,b.vx)+(Math.random()<.5?-1:1)*rnd(.6,1.9),sp=Math.min(1250,c0(r)*3);b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;b.x=S.x+Math.cos(a)*(HR+br+2);b.y=S.y+Math.sin(a)*(HR+br+2);b.surge=1.1;b.cz=2.6;b.hcd=1;b.hot=0;b.cap=-1;ev(r,'mevx',R(b.x),R(b.y),b.last)}
   else if(d<230&&!(b.hcd>0)){const f=Math.min(1500,1.3e7/(d*d))*dt;b.vx+=dx/d*f;b.vy+=dy/d*f}}
  else if(k==='Desert'){const d=Math.hypot(b.x,b.y)||1;if(hidden(r,b.x,b.y)){b.vx+=-b.y/d*m.dir*110*dt;b.vy+=b.x/d*m.dir*110*dt}return STORM.ball(r,b,dt)}
  else if(k==='Reef')return STORM.ball(r,b,dt)
  else if(k==='Glacier')return WILD.ball(r,b,br,dt);
  else if(k==='Jungle'){
   if(!(b.web>0)&&WILD.ball(r,b,br,dt))return true;
   if(b.web){const w=m.webs[b.web-1];b.cap=-1;b.vx=b.vy=0;const a=b.id*2.4,tx=w.x+Math.cos(a)*17,ty=w.y+Math.sin(a)*17;b.x+=(tx-b.x)*Math.min(1,dt*9);b.y+=(ty-b.y)*Math.min(1,dt*9);return true}
   if(b.wcd>0)b.wcd-=dt;else if(!b.bomb)for(let i=0;i<m.webs.length;i++){const w=m.webs[i];if(w.off>0||w.n>=3||Math.hypot(b.x-w.x,b.y-w.y)>w.r)continue;b.web=i+1;w.n++;w.pop=null;b.cap=-1;b.hot=0;b.bolt=0;ev(r,'mevn',R(b.x),R(b.y),b.last);return true}
   const S=m.spd;if(round(b,S.x,S.y,26+br)===2&&b.last>=0&&!(S.st>0)){S.st=1.6;m.hp--;const p=r.P[b.last];p.score+=50;Engine.ultGain(p,.05);ev(r,'mevh',R(b.x),R(b.y),b.last,m.hp);if(m.hp<=0)finish(r,1,b.last)}}
  return false}
 // a ball crosses seat s's goal line: returns the damage it does
 function goal(r,s,b,dmg,x,y){
  const m=r.me,p=r.P[s];
  if(b.t==='fr'&&dmg>p.guard&&!(p.fx.icd>0)){p.fx.ice=2;p.fx.jam=0;p.fx.icd=5;ev(r,'mevf',R(x),R(y),s)}
  if(!m||m.st!=='on')return dmg;
  if(r.biome==='City'){const K=b.last;
   if(s===m.boss){if(K>=0&&K!==s){m.hp--;{r.P[K].score+=60;Engine.ultGain(r.P[K],.06)}ev(r,'mevh',R(x),R(y),K,m.hp);if(m.hp<=0)finish(r,1,K)}return 0}
   return K===m.boss?1/3:0} // only a bullet straight from the mafia hurts, and three of them make one life
  return dmg}
 const isGun=(r,s)=>is(r,'City')&&r.me.boss===s&&r.P[s]?.lives>0;
 // the mafia's magnet and fire buttons are a tommy gun: hold to shoot, no ammo, no cooldown
 function gun(r,s,dt){
  if(!isGun(r,s))return false;const m=r.me,p=r.P[s],c=r.c,cops=alive(r).length-1;
  if(!r.seats[s]){m.bt=(m.bt??0)-dt;if(m.bt<=0){m.bt=m.bf?rnd(.6,1.1):rnd(.9,1.6);m.bf=!m.bf;const t=alive(r).filter(i=>i!==s),v=t[Math.floor(Math.random()*t.length)];if(v!=null){const [gx,gy]=W(r,v,rnd(-.75,.75)*c.G,c.A),[lx,ly]=Engine.toL(c,s,gx,gy);p.aim=Math.max(-1,Math.min(1,Math.atan2(lx-p.u,-(ly-c.PY))/1.48))}}p.pull=!!m.bf}
  m.gt=(m.gt||0)-dt;
  if(r.seats[s]&&(p.mag&&p.pulse||p.alt&&!p.pull&&!(p.pc>0)))return false; // the normal pulse still works, magnet = tommy gun
  p.mag=p.pulse=false;p.ch=0;p.cd=0;
  if(p.pull&&m.gt<=0){m.gt=.2+.5/cops; // no ball limit for him: with very many bullets around, the oldest one goes
   if(r.balls.length>=36)r.balls.shift();const th=p.aim*1.4+rnd(-.05,.05),[x,y]=W(r,s,p.u+Math.sin(th)*20,c.PY-34),[dx,dy]=W(r,s,Math.sin(th),-Math.cos(th)),sp=c.base(r.lv)*2.7;
   put(r,{x,y,vx:dx*sp,vy:dy*sp,last:s,t:'bu',bolt:1.2});ev(r,'mevg',R(x),R(y),s)}
  return true}
 // how far a paddle really moves this step
 function move(r,s,d,dt){const p=r.P[s];if(p.fx?.ice>0){p.mv=0;return 0}
  if(isGun(r,s))return d*1.2;
  return d}
 const hidden=(r,x,y)=>is(r,'Desert')&&Math.hypot(x,y)>40&&Math.cos(Math.atan2(y,x)-r.me.ang)>STORM.LIM;
 const blind=(r,s,b)=>{if(WILD.screened(r,s,b))return true;if(!hidden(r,b.x,b.y))return false;const [x,y]=W(r,s,r.P[s].u,r.c.PY);return Math.hypot(b.x-x,b.y-y)>280}; // bots cannot see through sand either
 const target=(r,s)=>is(r,'Volcano')?[0,0]:is(r,'City')&&r.me.boss!==s?W(r,r.me.boss,rnd(-.6,.6)*r.c.G,r.c.A):is(r,'Jungle')&&Math.random()<.4?[r.me.spd.x,r.me.spd.y]:null;
 // ---- online: compact, world positions and seats are turned into the guest's view ----
 function pack(r){const m=r.me;if(!m)return 0;return [MEV_ST.indexOf(m.st),r3(m.bar),r1(m.t),r1(m.dur),r3(m.ang||0),r3(m.sw||0),m.hp|0,m.hpm|0,m.boss,m.lit,m.spd?[R(m.spd.x),R(m.spd.y),r3(m.spd.a||0),m.spd.st>0?1:0]:0,m.webs.map(w=>[R(w.x),R(w.y),w.off>0?1:0,w.n]),m.dir||1,STORM.pack(r)]}
 function unpack(r,a,my,Rr){if(!Array.isArray(a))return;const m=r.me||(r.me=fresh()),rot=my*tau2/r.N,L=(x,y)=>Engine.toL(r.c,my,x,y);
  m.st=MEV_ST[a[0]]||'idle';m.bar=a[1];m.t=a[2];m.dur=a[3];m.ang=a[4]-rot;m.sw=a[5];m.hp=a[6];m.hpm=a[7];m.boss=Rr(a[8]);m.lit=Rr(a[9]);m.dir=a[12];
  if(a[10]){const [x,y]=L(a[10][0],a[10][1]);m.spd={x,y,a:a[10][2]-rot,st:a[10][3]}}else m.spd=null;m.webs=(a[11]||[]).map(w=>{const [x,y]=L(w[0],w[1]);return {x,y,r:46,off:w[2],n:w[3]}});m.up=Math.min(1,(m.dur-m.t)/1.6);STORM.unpack(r,a[13],rot)}
 return {full,waveBalls,tick,ball,goal,gun,isGun,move,hold,type,live,is,hidden,blind,target,reset,force,info,pack,unpack,alive,VR,
  HR,trail:b=>b.t==='co'?70:b.cz>0?56:b.t==='mr'?30:16,life:b=>b.t==='co'?.7:b.cz>0?.55:b.t==='mr'?.28:.11}
})();

// ---------- screen side: shared XP bar, warning banner, live status, roulette result ----------
let mevBan=null,mevRes=null;
function mevKeyHint(){const b=(CTL.binds().mag||[]).filter(Boolean).pop();return b?CTL.label(b):'MAGNET'}
function mevUiEvent(e){
 const k=e[0],i=MEV.info(room),s=e[3];
 if(k==='mevw')mevBan={t:clock,d:4.4,small:'WARNING · MAP EVENT',name:i.name,lines:i.lines,col:i.col,foot:Math.round(cfg.evDur)+' SECONDS'};
 else if(k==='mevs'&&room.biome==='City'){const me=s===0;mevBan={t:clock,d:3,small:me?'THE ROULETTE CHOSE YOU':names[s]+' IS THE MAFIA',name:me?'YOU ARE THE MAFIA':'YOU ARE A COP',lines:me?['HOLD '+mevKeyHint()+' TO FIRE · FAST, ENDLESS BULLETS','3 HITS TAKE A LIFE · SURVIVE FOR +1 LIFE']:['KNOCK HIS BULLETS INTO HIS GOAL TO BUST HIM','3 HITS COST YOU A LIFE · NOTHING ELSE HURTS'],col:me?i.col:'#7fa8e8'}}
 else if(k==='mevp'){note=i.tick;until=clock+2}
 else if(k==='meve'){const b=room.biome,c=e[4];mevBan=null;
  mevRes={t:clock,col:i.col,txt:b==='City'?(c?'MAFIA BUSTED':'THE MAFIA GOT AWAY'):b==='Volcano'?(c?'VOLCANO DESTROYED':'THE VOLCANO SINKS AWAY'):b==='Jungle'?(c?'SPIDER BEATEN':'THE WEBS LET GO'):i.name+' OVER',
   sub:s>=0?(b==='City'?(c?'LAST SHOT: '+names[s]:names[s]+' +1 LIFE'):b==='Volcano'?names[s]+' +1 LIFE':b==='Jungle'?names[s]+' +1 SHIELD':''):''}}
 else if(k==='mevf'&&s===0){note='FROZEN FOR 2 SECONDS';until=clock+2}
}
const up0=()=>W<=H;
function mevHud(){
 const m=room.me;if(!m||!playing)return;const i=MEV.info(room),small=W<760,rm=window.PLUS_A11Y?.rm;
 // the shared event bar: top left, quiet while it fills, clear when it is nearly full or the event runs
 if(room.mode!=='potato'&&(+cfg.evRate>0||m.st!=='idle')){hudRects();
  const Z=HUDZ,on=m.st!=='idle',up=W<=H,w=Math.round((up?200:small?168:220)*Math.min(Z,1.3)),h=Math.round((on?46:29)*Z),x=up?Math.round(W/2-w/2):W>=960?16:DECK_?.on?6:12,y=up?hud.btm+7:14,f=Math.round((m.st==='on'?m.t/m.dur:on?1:m.bar)*80)/80,hot=m.bar>.75&&!on,lit=on||hot&&(rm||Math.sin(clock*5)>0);
  let goal='';if(on){goal=i.goal;if(m.st==='on'){if(room.biome==='City')goal=m.boss===0?'ARMOUR '+m.hp+'/'+m.hpm+' · HOLD TO FIRE':'BUST '+names[m.boss]+' · '+m.hp+'/'+m.hpm;else if(room.biome==='Volcano')goal='VOLCANO '+m.hp+'/'+m.hpm;else if(room.biome==='Jungle')goal='SPIDER '+m.hp+'/'+m.hpm}else goal=m.st==='spin'?'THE ROULETTE IS SPINNING':'GET READY'}
  const sec=m.st==='on'?Math.ceil(m.t)+' S':on?'!':'';g.globalAlpha=on||hot?1:FPV.was?.6:.75;
  if(hud.evY!==y+h){hud.evY=y+h;$('feed').style.top=y+h+8+'px'}
  cached('ev',i.name+f+lit+goal+sec,x,y,w,h,()=>{hplate(0,0,w,h,lit?i.col:UI.edge);hcap(on?i.name:'EVENT',11,12*Z,on?i.col:UI.mute,'left',9);if(!on)hcap(i.name,11+capW('EVENT',9)+7,12*Z,hot?i.col:UI.ink,'left',9);if(sec)hcap(sec,w-11,12*Z,UI.ink,'right',9);
   hbar(11,21*Z,w-22,3.5*Z,f,i.col);if(on)hcap(goal,11,35*Z,UI.ink,'left',8.5)});g.globalAlpha=1}
 // the warning: a card under the top panel, so the middle of the arena stays free
 const b=mevBan;if(b){const t=clock-b.t;if(t>b.d)mevBan=null;else{
  const a=Math.min(1,t*5)*Math.min(1,(b.d-t)*3),k=rm?1:1-(1-Math.min(1,t*3))**3,z=Math.min(W/660,H/560,1)*Math.min(HUDZ,1.25),wide=Math.max(...b.lines.map(l=>capW(l,11)))/HUDZ*z+48,w=Math.min(W-16,Math.max(wide,pxWidth(b.name,4)/HUDZ*z+130*z)),fz=Math.min(1,(w-24)/(wide-24)),h=Math.round((84+b.lines.length*18)*z),x=W/2-w/2,y=(up0()?hud.evY||hud.btm:hud.btm)+8-(1-k)*16;
  const Z0=HUDZ;HUDZ=z;g.globalAlpha=a*(t<2.4?1:.82);hplate(x,y,w,h,b.col+'99','#0b0e18e0',12);
  g.save();rrect(x+1,y+1,w-2,h-2,11);g.clip();g.fillStyle=b.col;const o=rm?0:(clock*18)%14;for(const q of [0,1]){for(let j=-2;j<4;j++){const X=q?x+w-34*z+j*14:x-8+j*14,Y=y;g.beginPath();g.moveTo(X+o,Y+5);g.lineTo(X+o+7,Y+5);g.lineTo(X+o+11,Y);g.lineTo(X+o+4,Y);g.fill()}}g.restore();
  hcap(b.small,W/2,y+19*z,b.col,'center',10);ptext(b.name,W/2,y+46*z,4,UI.ink,'center',false);HUDZ=z*fz;b.lines.forEach((l,k)=>hcap(l,W/2,y+(78+k*18)*z,UI.ink,'center',11));HUDZ=Z0;g.globalAlpha=1}}
 const q=mevRes;if(q){const t=clock-q.t;if(t>2.6)mevRes=null;else{g.globalAlpha=Math.min(1,t*5)*Math.min(1,(2.6-t)*3);const s=W<520?2:3.2,w=Math.max(pxWidth(q.txt,s),capW(q.sub,11))+44,h=(q.sub?66:46)*HUDZ,y=hud.btm+12;hplate(W/2-w/2,y,w,h,q.col+'aa');ptext(q.txt,W/2,y+24*HUDZ,s,q.col,'center',false);if(q.sub)hcap(q.sub,W/2,y+49*HUDZ,UI.ink,'center',11);g.globalAlpha=1}}
 if(view&&room.P[0].fx?.ice>0){const [x,y]=view.ship(0);ptext(room.P[0].fx.ice.toFixed(1),x,y-34,2.5,room.P[0].fx.jam?'#f4dc8c':'#cfe8f0')}
 if(view&&m.st==='on'&&room.biome==='City')for(let k=1;k<room.N;k++){if(room.P[k].lives<=0)continue;const [x,y]=view.label(k);hcap(k===m.boss?'MAFIA':'COP',x,y-32<(hud.btm||0)?y+20:y-20,k===m.boss?i.col:'#9dbdf2','center',9,true)}
 if(view&&MEV.is(room,'Desert')){const [ox,oy]=Engine.toW(room.c,0,room.P[0].u,room.c.PY);for(const q2 of room.balls)if(!q2.z&&MEV.hidden(room,q2.x,q2.y)&&Math.hypot(q2.x-ox,q2.y-oy)<300){const [x,y]=fieldPoint(q2.x,q2.y);g.globalAlpha=.85;disc(x,y,4.5,C[q2.last]||UI.ink);g.globalAlpha=1}}
}
