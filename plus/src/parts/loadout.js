// ===== LOADOUT: every ship carries one ultimate and one tactical. =====
// Part 1, rules: host / solo only, called from Engine.step0 (p2.js). Guests get pack() inside the snapshot. Part 2 (below): 3D looks. Part 3: buttons, sounds, choice screen.
// Player fields: p.ultk / p.tack (ids), p.tc (tactical cooldown left), p.twn + p.twu (twin: seconds left, place), p.swm (swarm call: seconds left), p.dsh + p.dtx (dash), p.pw (hot return window)
// room.tb = things in the arena: {k:'shell'|'smoke'|'wall'|'mine'|'hook'|'curve', id, s owner, x, y, t seconds left, ...}
const LOADOUT=(()=>{
 const ULTS=[
  {id:'shield',name:'Shield',desc:'A bubble that throws every ball back.',bars:[2,5,2],icon:'lo_shield',time:()=>Math.max(1,+cfg.ultDur||10)},
  {id:'twin',name:'Twin',desc:'A second ship guards the other half.',bars:[3,4,3],icon:'lo_twin',time:()=>TWIN},
  {id:'swarm',name:'Swarm Call',short:'Swarm',desc:'Every ball turns on your rivals.',bars:[5,2,3],icon:'lo_swarm',time:()=>SWARM}];
 const TACS=[
  {id:'smoke',name:'Smoke',desc:'A cloud hides the balls from a rival.',bars:[4,1,3],icon:'lo_smoke',cd:9},
  {id:'freeze',name:'Freeze',desc:'Ice locks the ship where it lands.',bars:[4,1,4],icon:'lo_freeze',cd:7.5},
  {id:'wall',name:'Wall',desc:'Bricks in front of you stop 3 balls.',bars:[1,5,2],icon:'lo_wall',cd:10},
  {id:'hook',name:'Hook',desc:'Yanks a ball to you, even a held one.',bars:[3,2,5],icon:'lo_hook',cd:16},
  {id:'dash',name:'Dash',desc:'Zip sideways. Your next return is hot.',bars:[3,4,2],icon:'lo_dash',cd:5},
  {id:'mine',name:'Mine',desc:'Pulls balls in, then slings them at rivals.',bars:[4,2,4],icon:'lo_mine',cd:9.5},
  {id:'curve',name:'Curve',desc:'Your flying balls turn to where you aim.',bars:[5,1,3],icon:'lo_curve',cd:7}];
 const TWIN=10,SWARM=5,FREEZE=1.5,SMOKE=5.2,SMR=140,MINE=2.6,MR=165,HOOKR=520,DASHV=1700,ASSIST=42;
 const KIND=['shell','smoke','wall','mine','hook','curve'],tau2=Math.PI*2;
 const ult=id=>ULTS.find(u=>u.id===id)||ULTS[0],tac=id=>TACS.find(u=>u.id===id)||null,ti=id=>TACS.findIndex(u=>u.id===id);
 const rnd=(a,b)=>a+Math.random()*(b-a),any=l=>l[Math.floor(Math.random()*l.length)],R=Math.round,W=(r,s,x,y)=>Engine.toW(r.c,s,x,y),L=(r,s,x,y)=>Engine.toL(r.c,s,x,y);
 const mate=(r,a,b)=>a===b||r.mode==='team'&&a>=0&&b>=0&&r.P[a].team===r.P[b].team;
 const rivals=(r,s)=>r.P.map((p,i)=>i).filter(i=>!mate(r,i,s)&&r.P[i].lives>0&&!r.P[i].disabled);
 const ev=(r,...e)=>r.ev.push(e),bomb=b=>b.bomb||b.t==='bu';
 const put=(r,o)=>{r.tb.push(Object.assign({id:r.nid++,x:0,y:0,t:1},o));return r.tb.at(-1)};
 const dashD=r=>230*r.c.SP,wide=r=>Math.sqrt(r.c.SP); // reach grows with the arena
 // ---------- where a throw goes: along the aim, or at the rival nearest to straight ahead when you are not aiming ----------
 function aimed(r,s,at){const c=r.c,p=r.P[s],[x,y]=W(r,s,p.u,c.PY-24);let th=p.aim*1.48;
  if(at)return line(r,x,y,at[0],at[1]);
  if(!p.mag&&Math.abs(p.aim)<.01){let best=-1,bd=9;for(const i of rivals(r,s)){const [gx,gy]=W(r,i,0,c.A),[lx,ly]=L(r,s,gx,gy),a=Math.abs(Math.atan2(lx-p.u,-(ly-c.PY)));if(a<bd){bd=a;best=i}}
   if(best>=0){const [gx,gy]=W(r,best,r.P[best].u,c.A);return line(r,x,y,gx,gy)}}
  const [dx,dy]=W(r,s,Math.sin(th),-Math.cos(th)),[hx,hy]=Engine.rayHit(c,x,y,dx,dy);return line(r,x,y,hx,hy)}
 const line=(r,x,y,X,Y)=>{const d=Math.hypot(X-x,Y-y)||1;return {x,y,X,Y,d,dx:(X-x)/d,dy:(Y-y)/d}};
 function shell(r,s,k,q,back,v=950){const d=Math.max(90,q.d-back);put(r,{k:'shell',s,tk:k,x:q.x,y:q.y,vx:q.dx*v,vy:q.dy*v,t:d/v})}
 // the ball a hook would take: in reach, closest to where you aim; balls in a rival's magnet count too
 function hookBall(r,s){const c=r.c,p=r.P[s],th=p.aim*1.48;let best=null,bd=1e9;
  for(const b of r.balls){if(b.z>0||b.web||b.mn||b.hk!=null||bomb(b)||b.cap===s||b.cap>=0&&mate(r,b.cap,s))continue;const [lx,ly]=L(r,s,b.x,b.y),dx=lx-p.u,dy=c.PY-ly,d=Math.hypot(dx,dy);if(d>HOOKR*wide(r)||d<60||dy<0)continue;
   const v=d+Math.abs(Math.atan2(dx,dy)-th)*260-(b.cap>=0?120:0);if(v<bd){bd=v;best=b}}return best}
 const mine=(r,s)=>r.balls.filter(b=>b.last===s&&!(b.z>0)&&b.cap<0&&!b.web&&!b.mn&&b.hk==null&&!bomb(b));
 // null = ready, else a short reason for the player
 function why(r,s){const p=r.P[s];if(!p.tack||p.lives<=0||p.disabled||r.ph!=='play')return '';if(MEV.isGun(r,s))return 'NO TACTICAL FOR THE MAFIA';if(r.fuse)return 'NOT IN SUDDEN DEATH';if(p.tc>0)return '';if(p.fx.ice>0)return 'FROZEN';
  if(p.tack==='hook'&&!hookBall(r,s))return 'NO BALL IN REACH';if(p.tack==='curve'&&!mine(r,s).length)return 'NONE OF YOUR BALLS IS FLYING';return null}
 // o.at = world point to aim at (bots), o.u = place to dash to
 function use(r,s,o={}){if(why(r,s)!==null)return false;const p=r.P[s],c=r.c,k=p.tack,[ox,oy]=W(r,s,p.u,c.PY-20);let x=ox,y=oy;
  if(k==='smoke')shell(r,s,k,aimed(r,s,o.at),175);
  else if(k==='freeze')shell(r,s,k,aimed(r,s,o.at),26);
  else if(k==='mine'){const q=aimed(r,s,o.at);shell(r,s,k,q,Math.max(q.d*.45,q.d-430),700)}
  else if(k==='wall'){const u=o.u??p.u,w=62*c.SP,lim=c.G-w*.6;const v=Math.max(-lim,Math.min(lim,u));r.tb=r.tb.filter(q=>q.k!=='wall'||q.s!==s);[x,y]=W(r,s,v,c.PY-32);put(r,{k:'wall',s,x,y,u:v,w,hp:3,t:8})}
  else if(k==='hook'){const b=hookBall(r,s);b.hk=s;b.cap=-1;b.bolt=0;b.seek=0;put(r,{k:'hook',s,x:b.x,y:b.y,b:b.id,t:1.3})}
  else if(k==='dash'){const lim=padLim(p),D=dashD(r),u=+o.u;p.dtx=Math.max(-lim,Math.min(lim,Math.max(p.u-D,Math.min(p.u+D,isFinite(u)?u:p.u))));p.dsh=.3;p.pw=1.6}
  else if(k==='curve'){const q=aimed(r,s,o.at),bs=c.base(r.lv);for(const b of mine(r,s)){b.seek=1.3;b.tx=q.X;b.ty=q.Y;b.sk=s;b.surge=1.3;const v=Math.hypot(b.vx,b.vy)||1,n=Math.max(v*1.12,bs*1.25);b.vx*=n/v;b.vy*=n/v}put(r,{k:'curve',s,x:q.X,y:q.Y,t:1.3})}
  p.tc=tac(k).cd*(k==='dash'?c.SP:1);ev(r,'tac',R(x),R(y),s,ti(k));return true}
 function ultimate(r,s){const p=r.P[s];if(p.ultk==='shield'||!p.ultk)return false;
  p.ult=0;p.st.pu++;if(p.ultk==='twin'){p.twn=TWIN;p.twu=p.u}
  else{p.swm=SWARM;for(const b of r.balls)claim(r,b,s,true)}
  const [x,y]=W(r,s,p.u,r.c.PY);ev(r,'ulx',R(x),R(y),s,ULTS.findIndex(u=>u.id===p.ultk));return true}
 const busy=p=>p.shd>0||p.twn>0||p.swm>0;
 // swarm call: the ball takes your colour and gets a rival goal to fly to. Bombs and the sudden death ball keep their owner (touching those is bad for you).
 function claim(r,b,s,now){if(b.z>0||b.cap>=0||b.web||b.mn||b.hk!=null||b.t==='bu')return;const al=rivals(r,s);if(!al.length)return;
  if(!b.bomb&&!r.fuse)touch(b,s);b.cs=s;b.cl=b.last;const v=any(al);[b.gx,b.gy]=W(r,v,rnd(-.8,.8)*r.c.G,r.c.A+20);if(now)b.surge=1}
 // ---------- once per step ----------
 function reset(r,round){r.tb=[];for(const p of r.P){p.twn=p.swm=p.dsh=p.pw=p.fzt=0;p.tacQ=null;if(round)p.tc=Math.min(p.tc||0,2)}for(const b of r.balls){b.mn=0;b.hk=null}}
 function tick(r,dt){
  for(const q of r.tb){q.t-=dt;
   if(q.k==='shell'){q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.t<=0)burst(r,q)}
   else if(q.k==='hook'){const b=r.balls.find(b=>b.id===q.b);if(!b||b.hk!==q.s){q.t=0;continue}q.x=b.x;q.y=b.y;if(q.t<=0)b.hk=null}
   else if(q.k==='mine'&&q.t<=0)fling(r,q)}
  r.tb=r.tb.filter(q=>q.t>0)}
 function burst(r,q){const c=r.c,s=q.s;ev(r,'tbx',R(q.x),R(q.y),s,ti(q.tk));
  if(q.tk==='smoke')r.tb.push({k:'smoke',id:r.nid++,s,x:q.x,y:q.y,r:SMR*Math.min(1.25,c.SP),t:SMOKE});
  else if(q.tk==='mine')r.tb.push({k:'mine',id:r.nid++,s,x:q.x,y:q.y,t:MINE,n:0});
  else for(const i of rivals(r,s)){const p=r.P[i],[x,y]=W(r,i,p.u,c.PY);if(p.shd>0||p.fx.icd>0||Math.hypot(x-q.x,y-q.y)>130*Math.min(1.25,c.SP))continue; // the bubble keeps ice out, and nobody is frozen twice in a row
   p.fx.ice=FREEZE;p.fx.icd=FREEZE+3;p.fzb=s;p.fzt=r.gt+FREEZE+.6;ev(r,'tfz',R(x),R(y),i)}}
 function fling(r,q){const al=rivals(r,q.s),bs=r.c.base(r.lv);let k=0;ev(r,'tbx',R(q.x),R(q.y),q.s,TACS.length);
  for(const b of r.balls){if(b.mn!==q.id)continue;const v=al.length?al[k++%al.length]:-1,[gx,gy]=v>=0?W(r,v,rnd(-.7,.7)*r.c.G,r.c.A):[q.x+rnd(-1,1),q.y+rnd(-1,1)],d=Math.hypot(gx-q.x,gy-q.y)||1,sp=Math.min(1400,bs*1.8);
   b.mn=0;b.mcd=1;b.vx=(gx-q.x)/d*sp;b.vy=(gy-q.y)/d*sp;b.surge=.9;b.cap=-1;b.bk=0;if(!b.bomb)touch(b,q.s)}}
 // one ship: timers, the button, the twin's own steering, bot decisions
 function seat(r,s,dt){const p=r.P[s],c=r.c;if(p.tc>0)p.tc=Math.max(0,p.tc-dt);if(p.pw>0)p.pw-=dt;if(p.swm>0)p.swm=Math.max(0,p.swm-dt);
  if(r.mode==='potato'){if(p.fx.ice>0)p.fx.ice=Math.max(0,p.fx.ice-dt);if(p.fx.icd>0)p.fx.icd-=dt} // map events count these down, but they are off in this mode
  if(p.twn>0){p.twn=Math.max(0,p.twn-dt);const w=width(p),lim=c.G-w*.9;let to=null,bt=1.7;
   for(const b of r.balls){if(b.z>0||b.cap>=0||b.web)continue;const [lx,ly]=L(r,s,b.x,b.y),[vx,vy]=L(r,s,b.vx,b.vy);if(vy<20||ly>c.PY)continue;const t=(c.PY-ly)/vy,u=lx+vx*t;if(t<bt&&Math.abs(u)<c.G+10&&Math.abs(u-p.u)>w*.8){bt=t;to=u}}
   to??=Math.abs(p.u)>w?-p.u:(p.twu<p.u?-1:1)*1.9*w;const mx=480*c.SP*dt;p.twu=Math.max(-lim,Math.min(lim,p.twu+Math.max(-mx,Math.min(mx,to-p.twu))))}
  const q=p.tacQ;if(q){if(use(r,s,q)||(q.w=(q.w??.3)-dt)<=0)p.tacQ=null} // a press just before it is ready still counts
  if(!r.seats[s]&&(p.lt=(p.lt||0)-dt)<=0){p.lt=.06;bot(r,s)}}
 // ---------- bots: the same tools, used when they make sense; how often they notice depends on the level ----------
 const RATE={easy:.35,normal:1.2,hard:3,nightmare:7};
 function bot(r,s){const p=r.P[s],c=r.c;if(Math.random()>(RATE[r.diff]||1)*.06||r.fuse)return;
  const free=r.balls.filter(b=>!(b.z>0)&&!b.web&&!b.mn&&b.cap<0&&!MEV.blind(r,s,b)&&!smoked(r,s,b));
  if(p.ult>=1&&!p.ultQ){const n=p.ultk==='swarm'?free.filter(b=>!bomb(b)).length:threats(r,s,free).length+(p.lives<=2?1:0);if(n>=(p.ultk==='swarm'?3:2))p.ultQ=true}
  const k=p.tack;if(!k||p.tc>0)return;
  if(k==='smoke'||k==='freeze'){let best=null,bt=k==='smoke'?1.9:1.6; // when a ball is on its way to a rival's goal
   for(const i of rivals(r,s))for(const b of free){if(b.last!==s)continue;const [lx,ly]=L(r,i,b.x,b.y),[vx,vy]=L(r,i,b.vx,b.vy);if(vy<60||ly>c.PY)continue;const t=(c.PY-ly)/vy;if(t>.5&&t<bt&&Math.abs(lx+vx*t)<c.G){bt=t;best=i}}
   if(best!=null)use(r,s,{at:W(r,best,r.P[best].u,c.A)})}
  else if(k==='wall'){const t=threats(r,s,free);if(t.length>1||t.length&&(p.lives<=2||Math.abs(t[0].u-p.u)>width(p)))use(r,s,{u:t[0].u})}
  else if(k==='dash'){const t=threats(r,s,free)[0];if(t&&Math.abs(t.u-p.u)>width(p)&&(Math.abs(t.u-p.u)-width(p))/(330*c.SP)>t.t*.4)use(r,s,{u:t.u+rnd(-20,20)})}
  else if(k==='hook'){if(p.cd<=0&&!p.mag&&hookBall(r,s)){const b=hookBall(r,s);if(b.last!==s)use(r,s)}}
  else if(k==='mine'){const n=free.filter(b=>Math.hypot(b.x,b.y)<240*c.SP).length;if(n>=2){const q=free.find(b=>Math.hypot(b.x,b.y)<240*c.SP),[x,y]=W(r,s,p.u,c.PY-24),d=Math.hypot(q.x-x,q.y-y)||1;const h=Engine.rayHit(c,x,y,(q.x-x)/d,(q.y-y)/d);use(r,s,{at:h})}}
  else if(k==='curve'){const m=mine(r,s);if(m.length&&!(p.mag)){const v=rivals(r,s);if(v.length){const i=v.sort((a,b)=>r.P[a].lives-r.P[b].lives+rnd(-3,3))[0];use(r,s,{at:W(r,i,(r.P[i].u>0?-1:1)*rnd(.3,.8)*c.G,c.A)})}}}}
 function threats(r,s,free){const c=r.c,o=[];for(const b of free){const [lx,ly]=L(r,s,b.x,b.y),[vx,vy]=L(r,s,b.vx,b.vy);if(vy<30||ly>c.PY)continue;const t=(c.PY-ly)/vy,u=lx+vx*t;if(t<1.5&&Math.abs(u)<c.G)o.push({t,u})}return o.sort((a,b)=>a.t-b.t)}
 // ---------- movement: a dash overrides everything else (also run by guests for their own ship) ----------
 function move(r,s,m,dt){const p=r.P[s];if(!(p.dsh>0))return m;if(p.fx?.ice>0){p.dsh=0;return 0}p.dsh-=dt;const d=p.dtx-p.u,v=DASHV*r.c.SP*dt;if(Math.abs(d)<=v){p.dsh=0;return d}return Math.sign(d)*v}
 // ---------- balls. ball(): before the magnets; true = it is on a hook or in a mine, skip the rest of its step ----------
 function ball(r,b,br,dt){const c=r.c;if(b.mcd>0)b.mcd-=dt;
  if(b.sk!=null&&b.last!==b.sk){b.seek=0;b.sk=null} // a rival touched it: the curve is over
  if(b.hk!=null){const s=b.hk,p=r.P[s],[lx,ly]=L(r,s,b.x,b.y),dx=p.u-lx,dy=c.PY-26-ly,d=Math.hypot(dx,dy)||1,v=Math.min(1150,500+d*3);b.cap=-1;
   if(p.lives<=0){b.hk=null;return false}
   if(d<26||ly>c.PY-22){b.hk=null;touch(b,s);b.surge=.4;[b.vx,b.vy]=W(r,s,p.vu*.3,c.base(r.lv)*.8);return false}
   [b.vx,b.vy]=W(r,s,dx/d*v,dy/d*v);b.x+=b.vx*dt;b.y+=b.vy*dt;return true}
  if(b.mn){const q=r.tb.find(q=>q.id===b.mn);if(!q){b.mn=0;return false}const a=b.id*2.4+r.gt*7,tx=q.x+Math.cos(a)*30,ty=q.y+Math.sin(a)*30,k=Math.min(1,dt*9);b.cap=-1;b.vx=-Math.sin(a)*210;b.vy=Math.cos(a)*210;b.x+=(tx-b.x)*k;b.y+=(ty-b.y)*k;return true}
  for(const q of r.tb){if(q.k==='smoke'){if(Math.hypot(b.x-q.x,b.y-q.y)<q.r){b.smo=q.s;b.smt=r.gt+1}continue}if(q.k!=='mine'||b.cap>=0||b.mcd>0||b.bd||q.n>=5||b.t==='gi')continue;const dx=q.x-b.x,dy=q.y-b.y,d=Math.hypot(dx,dy)||1;if(d>MR*wide(r))continue;
   if(d<44){b.mn=q.id;q.n++;b.bolt=0;b.seek=0;b.hot=0;return true}const f=2600*dt,h=1-2.2*dt;b.vx=b.vx*h+dx/d*f;b.vy=b.vy*h+dy/d*f}
  const cs=b.cs!=null&&b.cap<0?r.P[b.cs]:null;
  if(cs?.swm>0&&b.last===b.cl){const v=Math.hypot(b.vx,b.vy)||1,want=Math.atan2(b.gy-b.y,b.gx-b.x),a0=Math.atan2(b.vy,b.vx),da=((want-a0+3*Math.PI)%tau2)-Math.PI,w=(b.t==='gi'||b.t==='hv'?1.5:2.8)*dt,a=a0+Math.max(-w,Math.min(w,da)),n=Math.max(v,c.base(r.lv)*1.2);b.vx=Math.cos(a)*n;b.vy=Math.sin(a)*n}
  else if(!(cs?.swm>0)||b.last===b.cs)for(let s=0;s<r.N;s++)if(r.P[s].swm>0&&(b.last<0&&b.cs!==s||b.last===s&&(b.cs!==s||b.cl!==s)))claim(r,b,s); // balls that land or that you return during the call join in
  return false}
 // after(): right after the ball moved. Walls and twins return it like a paddle.
 function after(r,b,br){const c=r.c;
  for(const q of r.tb)if(q.k==='wall'&&b.cap!==q.s){const [lx,ly]=L(r,q.s,b.x,b.y),y=c.PY-32;if(ly+br<y-7||ly-br>y+7||Math.abs(lx-q.u)>q.w+br*.6)continue;
   if(back(r,q.s,b,lx,y-7-br,0)){credit(r,q.s);q.hp-=b.t==='gi'?3:1;ev(r,'twl',R(b.x),R(b.y),q.s,Math.max(0,q.hp));if(q.hp<=0)q.t=0}}
  for(let s=0;s<r.N;s++){const p=r.P[s];if(!(p.twn>0)||p.lives<=0||b.cap===s)continue;const [lx,ly]=L(r,s,b.x,b.y),w=width(p)*.9;if(ly+br<c.PY-8||ly-br>c.PY+8||Math.abs(lx-p.twu)>w+br*.6)continue;
   if(back(r,s,b,lx,c.PY-8-br,(lx-p.twu)/w*160)){credit(r,s);ev(r,'h',R(b.x),R(b.y),s)}}}
 function credit(r,s){const p=r.P[s];p.st.hits++;p.st.h++;p.cb++;p.score++;Engine.ultGain(p,.012)} // counts like a return with your own ship
 // a goal against a ship you froze, or with a ball that just came out of your smoke, pays you too
 function goal(r,s,b){const q=(p2,v=ASSIST)=>{if(p2!=null&&!mate(r,p2,s)&&r.P[p2]){r.P[p2].score+=v;Engine.ultGain(r.P[p2],.05)}};const p=r.P[s];if(p.fzt>r.gt)q(p.fzb,140);else if(b.smt>r.gt)q(b.smo)}
 function back(r,s,b,lx,y,push){let [vx,vy]=L(r,s,b.vx,b.vy);if(vy<=0)return false;const v=Math.min(1550,Math.hypot(vx,vy)*1.06+10);vx+=push;vy=-Math.max(Math.abs(vy),.4*v);const n=v/(Math.hypot(vx,vy)||1);[b.vx,b.vy]=W(r,s,vx*n,vy*n);[b.x,b.y]=W(r,s,lx,y);
  if(b.last!==s&&b.last>=0)r.P[s].st.saves++;touch(b,s);b.bk=0;b.seek=0;return true}
 // a paddle return right after a dash is a hot ball
 function hit(r,s,b){const p=r.P[s];if(p.pw>0&&!bomb(b)){p.pw=0;b.hot=3;b.xd=p.m.dmg;p.score+=20}}
 // ---------- smoke: hides balls from everyone but the owner's side ----------
 const smoked=(r,s,b)=>{for(const q of r.tb||[])if(q.k==='smoke'&&q.t<SMOKE-.25&&!mate(r,q.s,s)&&Math.hypot(b.x-q.x,b.y-q.y)<q.r-8)return true;return false};
 const hid=b=>!(b.z>30)&&b.cap!==0&&smoked(room,0,b);
 // ---------- who carries what ----------
 const ok=a=>Array.isArray(a)&&ULTS.some(u=>u.id===a[0])&&TACS.some(u=>u.id===a[1]);
 const guests={};let cur=['shield','smoke'],ask=1;try{const v=JSON.parse(localStorage.swarmLoad||'null');if(ok(v)){cur=[v[0],v[1]];ask=v[2]===0?0:1}}catch{}
 const wear=(p,a)=>{p.ultk=a[0];p.tack=a[1]};
 function deal(r){r.tb=[];r.P.forEach((p,s)=>{const st=r.seats[s];wear(p,st&&s===0?cur:st?.remote&&ok(guests[s])?guests[s]:[any(ULTS).id,any(TACS).id]);p.tc=3})}
 const early=r=>r.lv===1&&r.wi===0&&!r.pour&&r.ph==='play';
 // ---------- online: snapshot part, seats and positions are turned into the guest's view ----------
 const pack=r=>[r.P.map(p=>[Math.max(0,ULTS.findIndex(u=>u.id===p.ultk))*8+ti(p.tack)+1,p.tc>0?r1(p.tc):0,p.twn>0?r1(p.twn):0,p.twn>0?R(p.twu):0,p.swm>0?r1(p.swm):0]),
  r.tb.map(q=>[KIND.indexOf(q.k),q.id,R(q.x),R(q.y),q.s,r1(q.t),q.k==='shell'?ti(q.tk):q.k==='wall'?q.hp:q.k==='hook'?q.b:q.k==='smoke'?R(q.r):0])];
 function unpack(r,a,my,Rr){if(!Array.isArray(a))return;
  a[0].forEach((v,i)=>{const p=r.P[Rr(i)];if(!p)return;p.ultk=ULTS[v[0]>>3]?.id;p.tack=TACS[(v[0]&7)-1]?.id||null;p.tc=v[1];p.twn=v[2];p.twu=v[3];p.swm=v[4]});
  r.tb=a[1].map(v=>{const [x,y]=L(r,my,v[2],v[3]),q={k:KIND[v[0]],id:v[1],x,y,s:Rr(v[4]),t:v[5]};if(q.k==='shell')q.tk=TACS[v[6]]?.id;else if(q.k==='wall'){q.hp=v[6];q.w=62*r.c.SP;q.u=L(r,q.s,x,y)[0]}else if(q.k==='hook')q.b=v[6];else if(q.k==='smoke')q.r=v[6];return q}).filter(q=>q.k)}
 return {ULTS,TACS,ult,tac,use,why,ultimate,busy,reset,tick,seat,move,ball,after,hit,goal,smoked,hid,deal,early,wear,pack,unpack,ok,guests,dashD,T:{SMOKE,MR,MINE},get:()=>({ult:cur[0],tac:cur[1]}),
  get ask(){return ask},set(u,t,q=ask){if(!ok([u,t]))return false;cur=[u,t];ask=q?1:0;try{localStorage.swarmLoad=JSON.stringify([u,t,ask])}catch{}return true}}
})();

// ---------- Part 2, 3D looks. p4 makes one per arena view; everything lives under `world`, so the view's own dispose() cleans it up ----------
LOADOUT.vis=({world,seats,PC,fl,N,PY,toW,BR,debris,ripple,shock})=>{
 const {MR}=LOADOUT.T,box=new THREE.BoxGeometry(1,1,1),dm=new THREE.Object3D(),c=new THREE.Color(),K=h=>new THREE.Color(h);
 const mesh=(mat,n,sh)=>{const m=new THREE.InstancedMesh(box,mat,n);m.frustumCulled=false;m.castShadow=!!sh;m.receiveShadow=!!sh;m.setColorAt(0,c.set(0xffffff));m.count=0;m.n=0;m.max=n;world.add(m);return m};
 const solid=mesh(new THREE.MeshLambertMaterial(),760,true),glow=mesh(new THREE.MeshBasicMaterial(),260),faint=mesh(new THREE.MeshBasicMaterial({transparent:true,opacity:.2,depthWrite:false}),320),fog=mesh(new THREE.MeshLambertMaterial({emissive:0x23262f,transparent:true,opacity:.42,depthWrite:false}),900),all=[solid,glow,faint,fog];
 const put=(m,x,y,z,w,h,d,col,ry=0,rx=0)=>{if(m.n>=m.max)return;dm.position.set(x,y,z);dm.rotation.set(rx,ry,0);dm.scale.set(w,h,d);dm.updateMatrix();m.setMatrixAt(m.n,dm.matrix);m.setColorAt(m.n++,col)};
 const ICE=K(0xbfe6f6),ICE2=K(0xf2fbff),STEEL=K(0x3c4152),INK=K(0xf4f0e6),SM=[K(0xb9bcc6),K(0xa4a8b4),K(0xced0d6),K(0x9094a2)],COL={smoke:SM[0],freeze:ICE,mine:STEEL};
 const twins=[],mem=new Map(),ice=[],streak=[];let T=0;
 const twin=i=>twins[i]??=(()=>{const g=seats[i].ship.clone();g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.55;o.castShadow=false}});g.visible=false;seats[i].g.add(g);return {g,k:0,x:0}})();
 const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
 return {
  fx(e){const [k,x,y,s]=e,h=fl(x,y),pc=PC[s]||INK;
   if(k==='tac'){const id=LOADOUT.TACS[e[4]]?.id;debris(x,h+10,y,5,[pc,INK],90,120,2.6,.5,.5);
    if(id==='dash'){const p=room.P[s];streak.push({s,t:0,a:p.u,b:p.dtx||p.u})}
    else if(id==='wall')debris(x,h+4,y,10,[pc,STEEL],70,160,3.4,.7)}
   else if(k==='tbx'){const id=LOADOUT.TACS[e[4]]?.id;
    if(id==='freeze'){ripple(x,y,'#cfeefa',420);debris(x,h+8,y,18,[ICE,ICE2],150,170,4,1);ice.push({x,y,t:0})}
    else if(id==='smoke'){ripple(x,y,'#b9bcc6',360);debris(x,h+10,y,14,SM,130,110,6,.9,.1,.8)}
    else if(id==='mine'){ripple(x,y,'#'+pc.getHexString(),300)}
    else{ripple(x,y,'#'+pc.getHexString(),620);shock(x,y,90,pc,.4,false);debris(x,h+8,y,16,[pc,INK],240,140,3.4,.8)}}
   else if(k==='tfz'){debris(x,h+16,y,12,[ICE,ICE2],90,190,4,.9)}
   else if(k==='twl'){debris(x,h+12,y,e[4]?5:14,[pc,INK,STEEL],110,130,e[4]?3:4.5,.8)}
   else if(k==='ulx'){shock(x,y,170,pc,.6,false);ripple(x,y,'#'+pc.getHexString(),e[4]===2?760:420);debris(x,h+10,y,14,[pc,INK],180,180,4,1.2,.4)}},
  draw(dt,off){T+=dt;for(const m of all)m.n=0;const r=room,seen=new Set();
   if(!off)for(const q of r.tb||[]){seen.add(q.id);let o=mem.get(q.id);if(!o)mem.set(q.id,o={x:q.x,y:q.y,a:0,k:0,hp:3});
    const j=1-Math.exp(-dt*24);o.x+=(q.x-o.x)*j;o.y+=(q.y-o.y)*j;o.a+=dt;const x=o.x,z=o.y,h=fl(x,z),pc=PC[q.s]||INK;
    if(q.k==='shell'){const cc=COL[q.tk]||INK,b=Math.sin(o.a*9)*3;put(solid,x,h+20+b,z,13,13,13,cc,o.a*5,o.a*4);put(glow,x,h+20+b,z,17,4,4,pc,o.a*5);put(glow,x,h+20+b,z,4,4,17,pc,o.a*5);
     if(dt>0&&(o.k-=dt)<=0){o.k=.03;debris(x,h+18,z,1,[cc,pc],14,14,3.4,.4,.05)}}
    else if(q.k==='smoke'){ // low and wide: it covers the balls, but from your seat you still look over the top
     const mine=q.s===0||r.mode==='team'&&r.P[q.s].team===r.P[0].team,k=ease(o.a/.35)*ease(q.t/.8),m=mine?faint:fog,n=mine?60:210,R=q.r||125;
     for(let i=0;i<n;i++){const a=i*2.39996+T*.05*(i%2?1:-1),d=Math.sqrt((i+.5)/n)*(R-12)*(.55+.45*k),w=((mine?20:18)+i*7%13)*k,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;
      put(m,X,fl(X,Z)+(6+(i*5%7)*3.6*Math.sqrt(1-d/R))*k+Math.sin(T*1.3+i)*2,Z,w,w*.8,w,c.copy(SM[i%4]).lerp(pc,mine?.45:.05),i*1.3+T*(i%2?.25:-.2))}
     if(mine)for(let i=0;i<24;i++){const a=i/24*tau+T*.2,X=x+Math.cos(a)*R,Z=z+Math.sin(a)*R;put(glow,X,fl(X,Z)+2,Z,5*k,2,5*k,pc,-a)}}
    else if(q.k==='wall'){o.hp+=(q.hp-o.hp)*Math.min(1,dt*10);const up=ease(o.a/.25)*ease(q.t/.35),w=(q.w||62)*2/6,S=q.s;
     for(let row=0;row<3;row++)for(let i=0;i<6+row%2;i++){const f=Math.max(0,Math.min(1,o.hp-row));if(f<.05)continue;const half=row%2&&(i===0||i===6),u=(q.u||0)+(row%2?half?(i?3*w-w*.25:-3*w+w*.25):(i-3)*w:(i-2.5)*w),[X,Z]=toW(S,u,PY-32);
      put(solid,X,fl(X,Z)+(3.6+row*7.4)*up+(1-f)*6,Z,((half?.5:1)*w-1.6)*f,6.4*up*f,10*f,c.copy(pc).lerp(i%2?STEEL:INK,i%2?.3:.12),-S*tau/N)}}
    else if(q.k==='mine'){const k=ease(o.a/.3)*ease(q.t/.15),end=q.t<.6?1:0,y0=h+18+Math.sin(T*3)*2;put(solid,x,y0,z,20*k,20*k,20*k,STEEL,T*2.2,.6);put(glow,x,y0,z,(9+end*6*Math.abs(Math.sin(T*16)))*k+13,6*k,6*k,pc,T*2.2,.6);
     for(let i=0;i<5;i++){const f=(i/5+T*.55)%1,R=MR*Math.sqrt(r.c.SP)*(1-f),n=6;for(let v=0;v<n;v++){const a=v/n*tau+i*.6+f*2.4,X=x+Math.cos(a)*R,Z=z+Math.sin(a)*R;put(glow,X,fl(X,Z)+3+f*8,Z,(2+5*f)*k,2,(2+5*f)*k,c.copy(pc).lerp(STEEL,.6*(1-f)),-a)}}}
    else if(q.k==='hook'){const b=r.balls.find(b=>b.id===q.b),p=r.P[q.s],[sx,sz]=toW(q.s,p.u,PY-6),X=b?b.x:x,Z=b?b.y:z,d=Math.hypot(X-sx,Z-sz)||1,n=Math.min(34,Math.floor(d/13)),ry=Math.atan2(X-sx,Z-sz);
     for(let i=0;i<n;i++){const f=(i+.5)/n,A=sx+(X-sx)*f,B=sz+(Z-sz)*f;put(i%2?glow:solid,A,fl(A,B)+12+Math.sin(f*Math.PI)*Math.sin(T*24)*1.5,B,i%2?3:5,i%2?3:5,8,i%2?pc:INK,ry)}
     for(let i=0;i<3;i++){const a=ry+(i-1)*1.5;put(solid,X-Math.sin(a)*14,fl(X,Z)+12,Z-Math.cos(a)*14,4,8,10,INK,a)}}
    else if(q.k==='curve'){const k=ease(q.t/.3)*ease(o.a/.12);for(let i=0;i<4;i++){const a=i*tau/4+tau/8,R=22+8*(1-k)+Math.sin(T*8)*2;put(glow,x+Math.cos(a)*R,h+20,z+Math.sin(a)*R,9*k,4,4,pc,-a)}
     for(const b of r.balls)if(b.last===q.s&&!b.z&&b.cap<0){const v=Math.hypot(b.vx,b.vy)||1;for(let i=1;i<4;i++){const X=b.x-b.vx/v*i*15,Z=b.y-b.vy/v*i*15;put(glow,X,fl(X,Z)+BR,Z,(8-i*1.8)*k,3,3,pc,-Math.atan2(b.vy,b.vx)+Math.PI/2)}}}}
   for(const id of mem.keys())if(!seen.has(id))mem.delete(id);
   for(let i=ice.length-1;i>=0;i--){const o=ice[i];o.t+=dt;if(o.t>1.5||off){ice.splice(i,1);continue}const k=ease(o.t/.12)*ease((1.5-o.t)/.4);for(let j=0;j<14;j++){const a=j*2.39996,d=16+Math.sqrt(j/14)*88,X=o.x+Math.cos(a)*d,Z=o.y+Math.sin(a)*d;put(solid,X,fl(X,Z)+(8+j%4*3)*k*.5,Z,7,(12+j%4*7)*k,7,j%3?ICE:ICE2,a,.25*Math.cos(j))}}
   for(let i=streak.length-1;i>=0;i--){const o=streak[i];o.t+=dt;const p=r.P[o.s];if(o.t>.45||off||!p){streak.splice(i,1);continue}const f=1-o.t/.45,n=9,S=o.s,b=p.u;for(let j=0;j<n;j++)for(const v of [-12,0,12]){const u=o.a+(b-o.a)*(j+.5)/n,[X,Z]=toW(S,u,PY+v);put(glow,X,fl(X,Z)+12,Z,Math.abs(b-o.a)/n*.7,2.5*f*(j+2)/n+.4,2.5,c.copy(PC[S]).lerp(INK,v?0:.6),-S*tau/N)}}
   for(let i=0;i<N;i++){const p=r.P[i],on=!off&&p.lives>0&&!p.disabled;
    const w=twins[i],want=on&&p.twn>0?1:0;if(want||w){const t=w||twin(i);if(want&&t.k<.02)t.x=p.twu;t.k+=(want-t.k)*Math.min(1,dt*9);t.x+=((p.twu||0)-t.x)*(1-Math.exp(-dt*26));t.g.visible=t.k>.02;
     if(t.g.visible){const blink=p.twn<1.5&&want?.72+.28*Math.cos(T*12):1;t.g.position.set(t.x,fl(t.x,PY)+3+Math.sin(T*3)*1.5,PY);t.g.scale.set(width(p)*.9/55*t.k,t.k,t.k);t.g.traverse(o=>{if(o.isMesh)o.material.opacity=(.68+.12*Math.sin(T*3.2))*blink});
      for(const q of [-1,1]){const [X,Z]=toW(i,t.x+q*width(p)*.9*t.k,PY);put(glow,X,fl(X,Z)+13,Z,3,14*t.k,14*t.k,c.copy(PC[i]).lerp(INK,.35),-i*tau/N)}}}
    if(on&&p.swm>0){ // six motes circle the caller; every ball it leads pulls a short arrow
     const k=ease(p.swm/.5);if(i||!FPV.was)for(let j=0;j<6;j++){const a=j/6*tau+T*3,[X,Z]=toW(i,p.u+Math.cos(a)*46,PY+Math.sin(a)*24);put(glow,X,fl(X,Z)+30+Math.sin(T*5+j)*4,Z,6*k,6*k,6*k,j%2?PC[i]:INK,a)}
     for(const b of r.balls)if(b.last===i&&!b.z&&b.cap<0&&!LOADOUT.hid(b)){const v=Math.hypot(b.vx,b.vy)||1,dx=b.vx/v,dz=b.vy/v,ry=-Math.atan2(b.vy,b.vx);for(const q of [-1,1])for(let n=0;n<3;n++){const X=b.x-dx*(6+n*7)+dz*q*(5+n*5)+dx*12,Z=b.y-dz*(6+n*7)-dx*q*(5+n*5)+dz*12;put(glow,X,fl(X,Z)+3,Z,7*k,2,4*k,PC[i],ry+q*.6)}}}}
   for(const m of all){m.count=m.n;m.visible=m.n>0;if(m.n){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}}}
};
// radar on the dashboard: clouds, mines and walls. px,py = arena to screen, k = scale, R = rect
LOADOUT.radar=(px,py,k,R)=>{for(const q of room.tb||[]){const X=px(q.x),Y=py(0,q.y);
 if(q.k==='smoke'){const n=q.r*k;for(let j=-Math.ceil(n);j<n;j+=2){const h=Math.sqrt(Math.max(0,n*n-j*j));R(X-h,Y+j,2*h,1.6,q.s===0?'#aab0c04d':'#8d93a6e6')}}
 else if(q.k==='mine'){R(X-2.5,Y-2.5,5,5,C[q.s]);R(X-1,Y-1,2,2,'#05070c')}
 else if(q.k==='wall')R(X-1.5,Y-1.5,3,3,C[q.s]);else if(q.k==='shell')R(X-1,Y-1,2,2,'#ece7da')}};

// ---------- Part 3, on your side: the button, HUD pieces, icons, sounds and the choice screen ----------
// Fire your tactical. ctl binds the action `tac` to this.
function useTac(){
 const p=room.P[0];if(!playing||paused||Net.spec||!(p.lives>0))return false;const w=LOADOUT.why(room,0);
 if(w){note=w;until=clock+1.4;sound(180,.08,140,'square',.02);return false}if(w===''&&p.tc>.3){LOADOUT.nope=clock;return false}
 const q={};if(p.tack==='dash')q.u=LOADOUT.dashTo(p);
 if(Net.role==='client'){Net.tacQ=[(Net.tacQ?.[0]||0)+1,r1(q.u||0)];if(p.tack==='dash'&&w===null){p.dtx=q.u;p.dsh=.3}}else p.tacQ=q;
 if(p.tack==='dash'&&w===null&&ptrT==null){target=q.u/padLim(p);sm.x=target;sm.v=0}return true}
Object.assign(LOADOUT,{nope:-9,quiet:false,
 // a dash goes to the mouse if it is far enough away, else the way you steer, else to the ball you are about to miss
 dashTo(p){const lim=padLim(p),D=LOADOUT.dashD(room),d=(ptrT??p.tu)*lim-p.u,cl=u=>Math.max(-lim,Math.min(lim,u));
  if(ptrT!=null&&Math.abs(d)>25)return cl(p.u+Math.max(-D,Math.min(D,d)));let s=Math.abs(p.vu)>40?Math.sign(p.vu):Math.abs(d)>8?Math.sign(d):0;
  if(!s){const t=FPV.threats().find(t=>Math.abs(t.u-p.u)>width(p));if(t)return cl(p.u+Math.max(-D,Math.min(D,t.u-p.u)));s=p.u>0?-1:1}return cl(p.u+s*D)},
 left:p=>p.shd>0?p.shd/LOADOUT.ULTS[0].time():p.twn>0?p.twn/LOADOUT.ULTS[1].time():p.swm>0?p.swm/LOADOUT.ULTS[2].time():0, // part of a running ultimate still to go
 name:p=>{const u=LOADOUT.ult(p.ultk);return (u.short||u.name).toUpperCase()},
 key:a=>{const l=(CTL.binds()[a]||[]).filter(Boolean),pad=CTL.scheme==='pad',c=l.find(x=>(x[0]==='g')===pad)||l[0];return c?CTL.label(c):''},
 // tactical box left of your meter (arena view, no touch): icon fills up while it recharges
 hud(x,y,w,h){const p=room.P[0],t=LOADOUT.tac(p.tack);if(!t||isTouch())return;const small=x-h-8<4,z=small?30:h,X=small?x:x-z-8,Y=small?y-z-24:y,f=1-Math.min(1,(p.tc||0)/t.cd),ok=f>=1,ic=ICONS[t.icon],s=Math.max(2,Math.floor(z*.62/8)),shy=clock-LOADOUT.nope<.25?Math.sin(clock*60)*2:0;
  if(ok&&!LOADOUT.was)LOADOUT.at=clock;LOADOUT.was=ok;const fresh=clock-(LOADOUT.at||-9)<.5;
  hplate(X+shy,Y,z,z,ok?(fresh?UI.ink:UI.acc+'aa'):UI.edge);const cx=X+z/2+shy,cy=Y+z/2;ic.draw(g,cx,cy,s,ok?1:.2);
  if(!ok){g.save();g.beginPath();g.rect(X,cy+4*s-8*s*f,z,8*s*f);g.clip();ic.draw(g,cx,cy,s,.45);g.restore();g.fillStyle='#0b0d15cc';g.fillRect(cx-11,cy-7,22,14);ptext(Math.ceil(p.tc),cx,cy,1.5,UI.ink)}
  const k=LOADOUT.key('tac');if(k){const kw=capW(k,9)+8;hplate(cx-kw/2,Y-9,kw,14,ok?UI.acc+'aa':UI.edge,'#0d0f18');hcap(k,cx+.8,Y-2,ok?UI.ink:UI.mute,'center',9)}},
 // what your ship carries, for the ship designer
 badge:()=>{const g=LOADOUT.get(),b=(x,l)=>'<span class="loB"><img alt="" src="'+ICONS[x.icon].url(32)+'"><span><small>'+l+'</small><b>'+x.name+'</b></span></span>';return '<div class="loBadge">'+b(LOADOUT.ult(g.ult),'Ultimate')+b(LOADOUT.tac(g.tac),'Tactical')+'<button type="button" id="loChange">Change</button></div>'},
 help:()=>{const l=(L)=>L.map(x=>'<li><img alt="" src="'+ICONS[x.icon].url(32)+'"><div><b>'+x.name+'</b><span>'+x.desc+'</span></div></li>').join('');return '<h3>Ultimates · pick one</h3><ul class="puLeg">'+l(LOADOUT.ULTS)+'</ul><h3>Tacticals · pick one</h3><ul class="puLeg">'+l(LOADOUT.TACS)+'</ul>'},
 // host: a guest's choice (checked); it can still change until the first wave
 guest(s,ld){if(!LOADOUT.ok(ld))return;ld=[ld[0],ld[1],ld[2]?1:0];LOADOUT.guests[s]=ld;if(playing&&LOADOUT.early(room)&&room.seats[s])LOADOUT.wear(room.P[s],ld)},
 net:()=>{const c=LOADOUT.get();return [c.ult,c.tac,LOADOUT.ask]}});

setTimeout(()=>{
 // ---------- icons, same 8 x 8 format as ICONS in p4 ----------
 const D={
  lo_shield:['#8fc3d9',['..####..','.#....#.','#..ww..#','#.w##w.#','#.w##w.#','#......#','........','.kkkkkk.']],
  lo_twin:['#b9a6ea',['...##...','..####..','.######.','........','...ww...','..wwww..','.wwwwww.','........']],
  lo_swarm:['#f0b44c',['...#....','..###..#','...w..##','.#.w...#','###.w...','.w...www','..www...','........']],
  lo_smoke:['#b4b8c4',['...##...','.######.','##w#####','#w######','########','.######.','..#..#..','.#..#...']],
  lo_freeze:['#9fdcf4',['..####..','.##ww##.','##w##w##','#w#ww#w#','#w#ww#w#','##w##w##','.##ww##.','..####..']],
  lo_wall:['#d08a5a',['........','###w###.','###w###.','........','.#w###w#','.#w###w#','........','###w###w']],
  lo_hook:['#d8d2c4',['....##..','....##..','....w...','....w...','#...w...','##..w..#','.##.#.##','..####..']],
  lo_dash:['#6fd89e',['........','ww..#...','....##..','wwww###.','wwww####','....###.','ww..##..','....#...']],
  lo_mine:['#e08ab8',['#..##..#','.#....#.','...ww...','#.wkkw.#','#.wkkw.#','...ww...','.#....#.','#..##..#']],
  lo_curve:['#7cc6d6',['.....#..','.....##.','..######','.###.##.','.##..#..','.##.....','..w.....','..ww....']]};
 for(const k in D)ICONS[k]={col:D[k][0],px:D[k][1],
  draw(g,cx,cy,s,a=1){s=Math.max(1,Math.round(s));const x0=Math.round(cx-4*s),y0=Math.round(cy-4*s);g.globalAlpha=a;for(let r=0;r<8;r++)for(let c=0;c<8;c++){const ch=this.px[r][c];if(ch!=='.'){g.fillStyle=ch==='#'?this.col:ch==='w'?'#f4f0e6':'#0b0d15';g.fillRect(x0+c*s,y0+r*s,s,s)}}g.globalAlpha=1},
  url(size=32){return this['u'+size]??=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=size;this.draw(cv.getContext('2d'),size/2,size/2,size/8);return cv.toDataURL()})()}};
 // ---------- sounds: short and dry; your own are louder ----------
 const N=(x,s,k=1)=>({pan:auPanX(x),v:(s===0?1:.45)*k});
 EV_SFX.tac=(x,s,e)=>{const {pan,v}=N(x,s),id=LOADOUT.TACS[e?.[4]]?.id;
  if(id==='dash'){auVoice({w:'noise',a:.004,d:.2,v:.055*v,bp:700,bp2:3800,gl:.14,pan,must:1});auVoice({w:'sine',f:130,f2:300,gl:.12,d:.16,v:.09*v,pan,must:1})}
  else if(id==='wall')[0,.06,.12].forEach((at,j)=>{auVoice({w:'noise',at,d:.05,v:.06*v,bp:900+j*250,pan,must:1});auVoice({w:'sine',f:110+j*22,f2:70,gl:.05,at,d:.09,v:.12*v,pan,must:1})});
  else if(id==='hook'){auVoice({w:'metal',d:.12,v:.016*v,hp:2600,pan,must:1});[0,.04,.08,.12,.16].forEach(at=>auVoice({w:'metal',at,d:.03,v:.009*v,hp:4200,pan,must:1}));auVoice({w:'tri',f:520,f2:170,gl:.22,at:.05,d:.26,v:.05*v,pan,must:1})}
  else if(id==='curve'){auVoice({w:'sine',f:420,f2:980,gl:.22,a:.01,d:.32,v:.05*v,pan,rv:.35,must:1});auVoice({w:'noise',a:.05,d:.24,v:.022*v,bp:1200,bp2:4200,gl:.2,pan,must:1})}
  else{auVoice({w:'sine',f:210,f2:90,gl:.1,d:.16,v:.14*v,pan,must:1});auVoice({w:'noise',d:.1,v:.045*v,bp:700,pan,must:1})}};
 EV_SFX.tbx=(x,s,e)=>{const {pan,v}=N(x,s),id=LOADOUT.TACS[e?.[4]]?.id;
  if(id==='smoke')auVoice({w:'noise',a:.02,d:.9,v:.07*v,lp:1500,lp2:260,gl:.8,pan,must:1,rv:.3});
  else if(id==='freeze'){auVoice({w:'noise',d:.14,v:.05*v,hp:3200,pan,must:1});[88,83,95,91].forEach((m,j)=>auVoice({w:'sine',f:auMtof(m),at:j*.035,d:.22,v:.022*v,pan,rv:.5,must:1}))}
  else if(id==='mine')auVoice({w:'sine',f:62,f2:128,gl:2.2,a:.15,hold:1.7,d:.5,v:.1*v,pan,must:1});
  else{auVoice({w:'sine',f:190,f2:46,gl:.2,d:.34,v:.17*v,pan,must:1});auVoice({w:'noise',a:.002,d:.3,v:.05*v,bp:2400,bp2:500,gl:.25,pan,rv:.35,must:1})}};
 EV_SFX.tfz=(x,s)=>{const {pan,v}=N(x,s,1);[93,86,81].forEach((m,j)=>auVoice({w:'sine',f:auMtof(m),at:j*.05,d:.35,v:.026*v,must:1,rv:.5,pan}));if(s===0)auSay('FROZEN',{at:.15,force:1})};
 EV_SFX.twl=(x,s,e)=>{const {pan,v}=N(x,s);auVoice({w:'noise',d:.06,v:.05*v,bp:1100,pan});auVoice({w:'sine',f:e?.[4]?170:110,f2:60,gl:.08,d:e?.[4]?.12:.26,v:.12*v,pan,must:1})};
 EV_SFX.ulx=(x,s,e)=>{const me=s===0,{pan,v}=N(x,s,me?1:.8),sw=e?.[4]===2;auDuck(.3,.4,1);SFX.thump(.8);auVoice({w:'noise',a:.14,d:.1,v:.045*v,bp:500,bp2:3600,gl:.2,pan,must:1});
  if(sw){[57,60,64,69,72,76].forEach((m,j)=>auVoice({w:'p25',f:auMtof(m),at:.12+j*.055,d:.4,v:.024*v,lp:2600,pan,rv:.35,must:1}));auVoice({w:'saw',f:55,f2:110,gl:1.4,at:.2,a:.2,hold:1.6,d:1,v:.03*v,lp:700,pan,must:1})}
  else [57,64,69].forEach((m,j)=>[0,.14].forEach(o=>auVoice({w:'tri',f:auMtof(m+(o?12:0)),at:.12+j*.07+o,d:.6,v:.03*v,pan,rv:.45,must:1})));if(me)auSay(sw?'SWARM':'ULTIMATE',{at:.4,pitch:96,force:1})};
 for(const k of ['tac','ulx','twl','tfz'])AU_OWN.add(k);
 // ---------- short notes ----------
 const ev0=rulesEvents;rulesEvents=function(){for(const e of room.ev){if(e[0]==='tfz'&&e[3]===0&&playing){note='FROZEN';until=clock+1.5}else if(e[0]==='ulx'&&!(e[3]===0&&FPV.on()))rulesPop(e[1],e[2],LOADOUT.ULTS[e[4]]?.name.toUpperCase(),C[e[3]],e[3]===0)}return ev0()};

 // ---------- the choice screen ----------
 const css=document.createElement('style');css.textContent=`
#tacBtn{flex-direction:column;gap:3px!important}#tacBtn img{width:24px;height:24px;image-rendering:pixelated}#tacBtn.wait img{opacity:.4}#tacBtn.wait{color:#9a9eb0}#tacBtn[hidden]{display:none}
@media(orientation:landscape){#mobile #tacBtn{position:absolute;left:0;bottom:calc(100% - 8px)}}@media(orientation:portrait){#tStick .hint{bottom:172px}}
#loadDlg{width:min(900px,96vw);padding:16px 18px}#loadDlg h2{margin:0;font-size:16px;letter-spacing:.2em}#loadDlg .top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}
#loadDlg .top button{min-width:44px;min-height:44px;border:1px solid var(--line2);border-radius:2px;display:grid;place-items:center}
#loG{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#loG .loL{grid-column:1/-1;margin-top:4px;font:600 11px Space,monospace;letter-spacing:.14em;text-transform:uppercase;color:#9a9eb0}#loG>div[role=radiogroup]{display:contents}
.loC{display:grid;grid-template-columns:32px 1fr;gap:4px 10px;align-content:start;text-align:left;padding:10px;min-height:116px;background:#12141f;border:1px solid var(--line2);border-radius:3px;position:relative;transition:background .12s,border-color .12s}
.loC img{width:32px;height:32px;image-rendering:pixelated}.loC b{align-self:center;font-size:13px;letter-spacing:.12em;text-transform:uppercase}.loC>span{grid-column:1/-1;font-size:12px;line-height:1.35;color:#c3c0b8;min-height:32px}
.loC:hover{border-color:#ffffff70}.loC[aria-checked=true]{border-color:var(--acc);background:#262013;box-shadow:inset 0 0 0 1px var(--acc)}.loC[aria-checked=true]::after{content:'✓';position:absolute;right:8px;top:7px;font:700 13px Space,monospace;color:var(--acc)}
.loC:focus-visible,#loadDlg .top button:focus-visible,#loGo:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.loBars{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0}.loBars i{font:600 9px Space,monospace;letter-spacing:.08em;color:#9a9eb0;display:grid;gap:3px}.loBars u{display:block;height:4px;background:linear-gradient(90deg,var(--bc) var(--v),#ffffff1c 0);-webkit-mask:repeating-linear-gradient(90deg,#000 0 calc(20% - 2px),#0000 0 20%);mask:repeating-linear-gradient(90deg,#000 0 calc(20% - 2px),#0000 0 20%)}
#loPrev{border:1px solid var(--line2);border-radius:3px;background:#0a0c14;overflow:hidden;position:relative;min-height:116px}#loPrev canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;object-fit:cover;z-index:auto}#loPrev em{position:absolute;left:8px;top:6px;font:600 9px Space,monospace;letter-spacing:.14em;color:#c3c0b8;text-transform:uppercase}
#loEnd{display:flex;flex-direction:column;justify-content:flex-end;gap:8px}#loEnd label{display:flex;align-items:center;gap:8px;min-height:36px;font-size:12px;color:#c3c0b8;cursor:pointer}#loEnd input{width:18px;height:18px;accent-color:var(--acc)}
#loGo{min-height:52px;background:var(--acc);color:#16110a;border-radius:2px;font:700 14px Space,monospace;letter-spacing:.14em;position:relative;overflow:hidden}#loGo i{position:absolute;left:0;bottom:0;height:4px;background:#16110a99}
.loBadge{display:flex;flex-wrap:wrap;gap:8px;align-items:stretch}.loB{display:flex;align-items:center;gap:10px;padding:6px 14px 6px 8px;border:1px solid var(--line2);border-radius:2px;background:#12141f;flex:1 1 150px}.loB img{width:32px;height:32px;image-rendering:pixelated}.loB small{display:block;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--mute)}.loB b{font-size:13px;letter-spacing:.08em}
.loBadge button{min-height:48px;padding:0 18px;border:1px solid var(--acc);color:var(--acc);border-radius:2px;font:600 11px Space,monospace;letter-spacing:.12em;text-transform:uppercase}.loBadge button:hover,.loBadge button:focus-visible{background:var(--acc);color:#16110a;outline:0}
@media(max-width:700px){#loG{grid-template-columns:1fr 1fr}#loPrev{min-height:104px;order:-1;grid-column:1/-1;position:sticky;top:-16px;z-index:1}#loPrev canvas{object-fit:contain}#loEnd{grid-column:1/-1;position:sticky;bottom:-16px;background:#0c0e17;padding:6px 0 4px}}
@media(max-height:520px){#loadDlg{padding:8px 12px}#loadDlg .top{margin-bottom:2px}.loC{min-height:78px;padding:6px 8px;gap:2px 8px}.loC>span{font-size:10.5px;min-height:28px}.loC img{width:24px;height:24px}.loC{grid-template-columns:24px 1fr}#loPrev{min-height:78px}#loG{gap:5px}#loG .loL{font-size:9px;margin-top:0}#loGo{min-height:44px}#loEnd label{min-height:28px}#loEnd{bottom:-8px}}`;document.head.appendChild(css);
 const dlg=document.createElement('dialog');dlg.id='loadDlg';dlg.setAttribute('aria-labelledby','loT');document.body.appendChild(dlg);
 let st=null,show='shield',t0=0,ph=0,raf=0,tm=0;
 const card=(x,g)=>'<button type="button" class="loC" role="radio" data-g="'+g+'" data-id="'+x.id+'" aria-checked="false"><img alt="" src="'+ICONS[x.icon].url(32)+'"><b>'+x.name+'</b><span>'+x.desc+'</span><div class="loBars" role="img" aria-label="Attack '+x.bars[0]+', defence '+x.bars[1]+', control '+x.bars[2]+' of 5">'+['ATT','DEF','CTL'].map((n,i)=>'<i>'+n+'<u style="--v:'+x.bars[i]*20+'%;--bc:'+['#e07a5a','#8fc3d9','#b9a6ea'][i]+'"></u></i>').join('')+'</div></button>';
 function sync(){const c=LOADOUT.get();for(const b of dlg.querySelectorAll('.loC'))b.setAttribute('aria-checked',b.dataset.id===(b.dataset.g==='u'?c.ult:c.tac))}
 // m: 'menu' (from the menu or the ship designer), 'solo' (before a match, go() starts it), 'live' (online, the match waits a few seconds)
 function openPicker(m='menu',go=null){if(dlg.open||m==='menu'&&playing)return;st={m,go,left:m==='live'?8:0,from:document.activeElement};
  dlg.innerHTML='<div class="top"><h2 id="loT">'+(m==='menu'?'YOUR LOADOUT':'READY YOUR SHIP')+'</h2><button type="button" data-back aria-label="'+(m==='live'?'Done':'Close')+'"><svg viewBox="0 0 8 8" shape-rendering="crispEdges" class="px"><path fill="currentColor" stroke="none" d="M0 0h2v1H0zM1 1h2v1H1zM2 2h4v1H2zM3 3h2v2H3zM2 5h4v1H2zM1 6h2v1H1zM0 7h2v1H0zM6 0h2v1H6zM5 1h2v1H5zM5 6h2v1H5zM6 7h2v1H6z"/></svg></button></div>'+
   '<div id="loG"><span class="loL" id="loU">Ultimate · charges as you play</span><div role="radiogroup" aria-labelledby="loU">'+LOADOUT.ULTS.map(x=>card(x,'u')).join('')+'</div><div id="loPrev" aria-hidden="true"><canvas width="208" height="124"></canvas><em></em></div>'+
   '<span class="loL" id="loK">Tactical · recharges by itself</span><div role="radiogroup" aria-labelledby="loK">'+LOADOUT.TACS.map(x=>card(x,'t')).join('')+'</div><div id="loEnd"><label><input type="checkbox" id="loAsk"'+(LOADOUT.ask?' checked':'')+'> Ask before every match</label><button type="button" id="loGo"><span>'+(m==='menu'?'DONE':m==='solo'?'START':'READY')+'</span><i></i></button></div></div>';
  show=LOADOUT.get().ult;sync();if(playing)clearInput();dlg.showModal();(m==='menu'?dlg.querySelector('[aria-checked=true]'):$('loGo')).focus({preventScroll:true});t0=0;ph=0;cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);if(m==='live')$('loGo').style.setProperty('--x',1)}
 function save(){const c=LOADOUT.get();LOADOUT.set(c.ult,c.tac,$('loAsk').checked);tell(st?.m==='live'?1:LOADOUT.ask)}
 function tell(ask){const c=LOADOUT.get();if(Net.role==='client')netSet({ld:[c.ult,c.tac,ask]});if(playing&&LOADOUT.early(room))LOADOUT.wear(room.P[0],[c.ult,c.tac]);const b=document.querySelector('.loBadge');if(b)b.outerHTML=LOADOUT.badge()}
 function done(start){if(!st)return;save();const s=st;st=null;cancelAnimationFrame(raf);dlg.close();
  if(s.m==='live'){tell(0);ready=true;LOCK.want()}else if(s.m==='solo'&&start)s.go();else s.from?.isConnected?s.from.focus({preventScroll:true}):$('loChange')?.focus()}
 dlg.addEventListener('click',e=>{const b=e.target.closest('button');if(e.target.id==='loAsk')return save();if(!b)return;
  if(b.dataset.id){const c=LOADOUT.get();show=b.dataset.id;ph=0;LOADOUT.set(b.dataset.g==='u'?show:c.ult,b.dataset.g==='u'?c.tac:show);save();sync();sound(520,.05,700,'square',.02)}
  else if(b.id==='loGo'){sound(500,.25,1100);done(true)}else done(false)});
 for(const t of ['pointerover','focusin'])dlg.addEventListener(t,e=>{const b=e.target.closest?.('.loC');if(b&&b.dataset.id!==show){show=b.dataset.id;ph=0}});
 dlg.addEventListener('cancel',e=>{e.preventDefault();done(false)});dlg.addEventListener('keydown',e=>{if(['Enter',' ','Escape','Tab'].includes(e.key))e.stopPropagation();if(e.key==='Escape'){e.preventDefault();done(false)}}); // these belong to the buttons here, not to the ship; arrows pass on to the menu navigation
 document.addEventListener('click',e=>{if(e.target.closest?.('#loChange'))openPicker()});
 // ---------- the little film: 104 x 62 fat pixels ----------
 function loop(t){if(!dlg.open||!st)return;raf=requestAnimationFrame(loop);const dt=Math.min(.1,(t-(t0||t))/1000);t0=t;ph=(ph+dt/3.4)%1;film(dlg.querySelector('canvas'),show,window.PLUS_A11Y?.rm?.55:ph);const x=LOADOUT.ULTS.find(u=>u.id===show)||LOADOUT.tac(show);dlg.querySelector('#loPrev em').textContent=x.name;
  if(st.m==='live'){if((st.left-=dt)<=0||!playing||!LOADOUT.early(room))return done(true);$('loGo').firstElementChild.textContent='READY · '+Math.ceil(st.left);$('loGo').lastElementChild.style.width=st.left/8*100+'%'}}
 function film(cv,id,t){const x=cv.getContext('2d'),ME=C[0]||'#f0b44c',RV='#e0705a',R2='#7fa8e8',W2='#ece7da',P=(a,b,w,h,c,al=1)=>{x.globalAlpha=al;x.fillStyle=c;x.fillRect(Math.round(a)*2,Math.round(b)*2,Math.round(w)*2,Math.round(h)*2);x.globalAlpha=1};
  P(0,0,104,62,'#0a0c14');for(let i=0;i<13;i++)for(let j=0;j<8;j++)if((i+j)%2)P(i*8,j*8,8,8,'#10131f');P(8,3,88,1,'#3a3f52');P(8,58,88,1,'#3a3f52');P(30,3,44,1,RV);P(30,58,44,1,ME);
  const S=(u,y,c,al=1,w=18)=>{P(u-w/2,y,w,3,c,al);P(u-3,y-1,6,1,W2,al)},B=(a,b,c,z=4)=>{P(a-z/2-1,b-z/2+2,z+1,z,'#000',.35);P(a-z/2,b-z/2,z,z,c);P(a-z/2,b-z/2,1,1,'#fff',.8)},M=(a,b,k)=>a+(b-a)*Math.max(0,Math.min(1,k)),q=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
  let me=52,rv=52;const rs=(c=RV)=>S(rv,7,c),ms=()=>S(me,52,ME);
  if(id==='shield'){ms();rs();for(let i=0;i<16;i++){const a=Math.PI+i/15*Math.PI,k=q(.05,.15)*(1-q(.92,1));P(52+Math.cos(a)*22*k-1,54+Math.sin(a)*20*k-1,2,2,ME,.9)}[[24,.1],[52,.3],[80,.5]].forEach(([u,o],i)=>{const k=q(o,o+.22),k2=q(o+.22,o+.5);if(t>o&&t<o+.5)k<1?B(M(u,52+(u-52)*.6,k),M(8,38-(i===1?3:0),k),RV):B(M(52+(u-52)*.6,u+(u-52)*.3,k2),M(36,4,k2),ME)})}
  else if(id==='twin'){me=34+Math.sin(t*6.28)*4;ms();rs();const tw=74+Math.sin(t*6.28+1)*8,k=q(.05,.14)*(1-q(.94,1));S(tw,52,ME,.6*k);P(tw-9,50,1,6,W2,k*.8);P(tw+8,50,1,6,W2,k*.8);[[.12,70,1],[.42,34,0],[.62,76,1]].forEach(([o,u])=>{const a=q(o,o+.16),b=q(o+.16,o+.36);if(t>o&&t<o+.36)a<1?B(u,M(10,49,a),RV):B(M(u,52,b),M(49,4,b),ME)})}
  else if(id==='swarm'){ms();rs();const f=q(.3,.36);if(t>.28&&t<.5)P(52-q(.28,.5)*52,50,q(.28,.5)*104,1,ME,.7*(1-q(.28,.5)));[[20,20,R2],[40,34,RV],[66,26,W2],[84,38,RV],[56,44,R2]].forEach(([u,y,c],i)=>{const a=t*5+i,k=q(.36+i*.05,.72+i*.05);if(k>=1)return;const X=M(u+Math.cos(a)*5*(1-f),40+i*6,k*k),Y=M(y+Math.sin(a)*4*(1-f),3,k*k);B(X,Y,f>=1?ME:c);if(k>0){P(X-1,Y+4,2,2,ME,.6);P(X-1,Y+7,1,1,ME,.4)}})}
  else if(id==='smoke'){ms();const k=q(0,.2),k2=q(.36,.86);rv=52+Math.sin(t*9)*5;rs();if(k<1)B(52,M(50,20,k),'#b4b8c4',5);if(k2>0&&k2<1)B(M(40,66,k2),M(50,3,k2),ME);const s=q(.2,.27)*(1-q(.9,1));for(let i=0;i<26;i++){const a=i*2.4,d=Math.sqrt(i/26)*24*s;P(54+Math.cos(a+t)*d-4*s,20+Math.sin(a+t)*d*.42-3*s,8*s,6*s,['#b9bcc6','#9094a2','#cfd1d8'][i%3])}}
  else if(id==='freeze'){ms();const k=q(0,.24),fz=t>.24&&t<.82;rv=t<.24?44+k*8:t<.82?52:52+q(.82,1)*-8;rs(fz?'#9fdcf4':RV);if(k<1)B(52,M(50,9,k),'#9fdcf4',5);if(fz){P(rv-11,4,22,8,'#bfe8f8',.55);for(let i=0;i<7;i++)P(30+i*7,11+i%2*3,2,4,'#e6f8ff')}const k2=q(.36,.66);if(k2>0&&k2<1)B(M(40,34,k2),M(50,3,k2),ME)}
  else if(id==='wall'){me=M(36,72,q(.22,.4));ms();rs();const s=q(.08,.18),hp=t<.5?3:t<.78?2:1;for(let r=0;r<hp;r++)for(let i=0;i<4;i++)P(24+i*7+(r%2?-2:0),44-r*3+(1-s)*6,6,2,i%2?ME:W2,s);[[.26,34],[.54,38]].forEach(([o,u])=>{const a=q(o,o+.22),b=q(o+.22,o+.42);if(t>o&&t<o+.42)a<1?B(u,M(9,36,a),RV):B(M(u,u+12,b),M(36,4,b),ME)})}
  else if(id==='hook'){ms();rs();const a=q(.12,.24),b=q(.26,.44),c=q(.62,.84),bx=c>0?M(52,40,c):M(70,52,b),by=c>0?M(47,3,c):M(16,47,b);if(a>0&&b<1){const X=M(52,70,a)*(1-b)+bx*b,Y=M(50,16,a)*(1-b)+by*b;for(let i=0;i<14;i++)P(M(52,X,i/13)-.5,M(50,Y,i/13),1,1,i%2?ME:W2)}if(c<1)B(bx,by,b>0?ME:RV)}
  else if(id==='dash'){const k=q(.3,.37),b=q(.9,1);me=M(26,80,k)-54*b;if(t>.3&&t<.52)for(let i=0;i<3;i++)P(26,51+i*2,M(0,46,k),1,i===1?W2:ME,.8*(1-q(.36,.52)));ms();rs();const a=q(.1,.42),c=q(.42,.66);if(c<1)a<1?B(80,M(9,49,a),RV):(B(M(80,44,c),M(49,3,c),'#f2622c',5),P(M(80,44,c)+2,M(49,3,c)+4,2,3,'#f0b44c',.7))}
  else if(id==='mine'){ms();rs();const k=q(0,.16);B(52,M(50,30,k),'#4a5066',6);if(k>=1&&t<.62){P(50,29,4,2,ME);for(let i=0;i<12;i++){const a=i/12*6.28+t*4,r=24*(1-(t*4+i%3/3)%1);P(52+Math.cos(a)*r,30+Math.sin(a)*r*.7,1,1,ME,.8)}}[[14,16,RV,30],[88,22,R2,52],[78,48,W2,72]].forEach(([u,y,c,g],i)=>{const a=q(.16,.42),f=q(.62,.84);if(f>=1)return;const an=t*22+i*2.1,X=M(u,52+Math.cos(an)*6,a*a),Y=M(y,30+Math.sin(an)*5,a*a);B(f>0?M(X,g,f):X,f>0?M(Y,3,f):Y,f>0?ME:c)})}
  else if(id==='curve'){ms();rs();rv=52;const k=q(.05,.85),X=k<.35?M(52,20,k/.35):20+Math.sin((k-.35)/.65*1.57)*46,Y=k<.35?M(48,32,k/.35):32-(1-Math.cos((k-.35)/.65*1.57))*29;if(k<1){B(X,Y,ME);if(k>.35)for(let i=1;i<4;i++){const j=(k-i*.04-.35)/.65*1.57;if(j>0)P(20+Math.sin(j)*46,32-(1-Math.cos(j))*29,2,2,ME,.7-i*.15)}}for(const [a,b] of [[-5,-4],[4,-4],[-5,3],[4,3]])if(k>.3)P(66+a,5+b,2,2,W2)}}
 // ---------- touch: a button of its own next to FIRE ----------
 const tb=document.createElement('button');tb.type='button';tb.id='tacBtn';tb.hidden=true;$('mobile').prepend(tb);let tsig='';
 for(const t of ['pointerdown','click'])tb.addEventListener(t,e=>{e.preventDefault();e.stopPropagation();if(t==='pointerdown'||e.detail===0)useTac()});
 function touchBtn(){const p=room.P[0],t=LOADOUT.tac(p.tack),on=playing&&!!t&&!MEV.isGun(room,0),s=on?t.id+Math.ceil(p.tc):'';if(s===tsig)return;tsig=s;tb.hidden=!on;if(!on)return;tb.className=p.tc>0?'wait':'';tb.setAttribute('aria-label',t.name);tb.innerHTML='<img alt="" src="'+ICONS[t.icon].url(24)+'"><span>'+(p.tc>0?Math.ceil(p.tc)+' S':t.name)+'</span>'}
 // ---------- when it opens by itself ----------
 let ready=false;const solo0=startSolo,begin0=beginMatch;
 startSolo=function(){if(LOADOUT.ask&&!Net.role&&!LOADOUT.quiet&&!UIP.tut)return openPicker('solo',solo0);return solo0()};
 beginMatch=function(){const r=begin0.apply(this,arguments);if(Net.role&&!Net.spec){ready=!LOADOUT.ask;if(!ready)openPicker('live');if(Net.role==='host'&&(LOADOUT.ask||waiting()))room.spT+=6.5}return r};
 // the host lets the first wave wait until everyone who still chooses is done (8 s at most)
 const waiting=()=>Object.values(Net.assign).some(s=>LOADOUT.guests[s]?.[2]);
 tm=setInterval(()=>{touchBtn();if(Net.role==='client'&&!playing&&Net.mine.ld&&JSON.stringify(Net.mine.ld)!==JSON.stringify(LOADOUT.net()))netSet({ld:LOADOUT.net()});
  if(Net.role==='host'&&playing&&LOADOUT.early(room)&&ready&&!waiting()&&room.spT>1.8)room.spT=1.8},200);
 LOADOUT.openPicker=()=>openPicker();if($('loadBtn'))$('loadBtn').onclick=()=>openPicker();
},0);
