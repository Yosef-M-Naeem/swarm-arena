// ===== WILD: what else happens in the map events of the Jungle and the Glacier =====
// Glacier: ice pillars that shoot up where the floor cracks: stones, short walls, a gate, a ring, a marching row.
// Jungle: little spiders that carry one ball each, roots that grow over the floor, puff flowers that throw balls in the air.
// Engine side (host/solo): WILD.tick / ball, called from MEV. State: room.me.wild = {i:formations, b:little spiders, v:roots, s:flowers}.
// Every place is worked out from a few numbers and an age in seconds, so guests know the same pillars and roots and can let balls bounce themselves.
const WILD=(()=>{
 const tau2=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),R=Math.round,cl1=v=>v<0?0:v>1?1:v;
 const EDGE=150,IR=22,WARN=.85,RISE=.16,SINK=.7,LREACH=17,FR=19,FCD=2.6,FLIFE=13; // IR: radius of a pillar, FR: of a flower
 const RWARN=.7,RGROW=1.2,RHOLD=6.2,RGO=1.1,RL=RWARN+RGROW+RHOLD+RGO,RN=24;
 // ---- ice: kinds of formations. up = seconds a pillar stands, dl = delay from pillar to pillar ----
 const IK=[{n:4,up:4.2,dl:.12},{n:4,up:4.6,dl:.05},{n:6,up:4.6,dl:.06},{n:7,up:3.8,dl:.09},{n:6,up:1.5,dl:.34}],[STONES,WALL,GATE,RING,MARCH]=[0,1,2,3,4];
 const SD=[285,170,240,130],P=[0,0];
 function post(f,i){ // place of pillar i of formation f -> P
  let a=f.a,d=f.d,o=0;
  if(f.k===STONES){a+=i*1.75;d=SD[i]}else if(f.k===WALL)o=(i-(f.n-1)/2)*45;else if(f.k===GATE){const h=f.n>>1,j=i%h;o=(i<h?-1:1)*(80+j*45)}else a+=f.k===RING?i/f.n*tau2:(i-(f.n-1)/2)*105/d*f.q;
  const t=f.a+Math.PI/2+f.q;P[0]=Math.cos(a)*d+(o?Math.cos(t)*o:0);P[1]=Math.sin(a)*d+(o?Math.sin(t)*o:0);return P}
 const life=f=>WARN+f.n*IK[f.k].dl+RISE+IK[f.k].up+SINK;
 // how far pillar i is out of the floor: 0..1; below 0 = still only cracks (-1 .. 0)
 function high(f,i){const K=IK[f.k],t=f.t-i*K.dl-WARN;if(t<0)return Math.max(-1,t/WARN);if(t<RISE){const q=1-t/RISE;return 1-q*q}const e=t-RISE-K.up;return e<=0?1:e<SINK?1-(e/SINK)**2:0}
 const solid=(f,i)=>{const h=high(f,i);return h>.4};
 const side=(c,x,y)=>{let m=-1e9;for(let s=0;s<c.N;s++){const l=-x*c.sn[s]+y*c.cs[s];if(l>m)m=l}return m}; // distance from the middle toward the nearest goal line
 function newForm(r,w){
  const last=w.lk??-1;let k=0;
  for(let j=0;j<90;j++){if(j%30===0)do k=Math.floor(Math.random()*5);while(k===last); // 30 tries for one kind, then another
   const n=k===WALL?[3,4,5,5][Math.floor(Math.random()*4)]:k===GATE?(Math.random()<.5?4:6):IK[k].n,f={k,a:rnd(0,tau2),d:k===RING?rnd(140,165):k===MARCH?rnd(200,250):rnd(150,300),n,q:k===MARCH?(Math.random()<.5?1:-1):k===WALL||k===GATE?rnd(-.7,.7):0,t:0,m:0};
   let ok=true;
   for(let i=0;i<n&&ok;i++){const [x,y]=post(f,i);if(side(r.c,x,y)+IR>r.c.A-EDGE||Math.hypot(x,y)<92)ok=false;
    for(const g of w.i)for(let h=0;h<g.n&&ok;h++){post(g,h);if(Math.hypot(P[0]-x,P[1]-y)<108)ok=false}
    for(const h of r.hz)if(h.k==='ip'&&Math.hypot(h.x-x,h.y-y)<102)ok=false}
   if(ok){w.lk=k;return f}}
  return null}
 // ---- jungle roots: a winding line of RN pieces from (x,y), heading a, length l, bend c ----
 const wind=(o,u)=>o.a+o.c*(u-.5)+.42*Math.sin(u*8+o.x);
 function path(o){const p=o.p=new Float32Array((RN+1)*2),h=o.l/RN;let x=o.x,y=o.y;p[0]=x;p[1]=y;for(let i=1;i<=RN;i++){const a=wind(o,(i-.5)/RN);p[i*2]=x+=Math.cos(a)*h;p[i*2+1]=y+=Math.sin(a)*h}return o}
 const grown=o=>{const t=o.t-RWARN;return t<=0?0:t<RGROW?1-(1-t/RGROW)**2:1},wilt=o=>cl1((o.t-RWARN-RGROW-RHOLD)/RGO),rootR=u=>13.5-5.5*u;
 const clearOf=(r,w,x,y,q)=>{const c=r.c,m=r.me;if(side(c,x,y)+q>c.A-EDGE||Math.hypot(x,y)<80+q)return false;for(const b of m.webs)if(Math.hypot(b.x-x,b.y-y)<b.r+q+24)return false;for(const f of w.s)if(Math.hypot(f.x-x,f.y-y)<FR+q+26)return false;
  for(const o of w.v)for(let i=0;i<=RN;i+=2)if(Math.hypot(o.p[i*2]-x,o.p[i*2+1]-y)<12+q+30)return false;return true};
 function newRoot(r,w){for(let j=0;j<60;j++){const o=path({x:rnd(-360,360),y:rnd(-360,360),a:rnd(0,tau2),l:rnd(170,270),c:rnd(-1.3,1.3),t:0});let ok=true;for(let i=0;i<=RN&&ok;i+=2)ok=clearOf(r,w,o.p[i*2],o.p[i*2+1],12);if(ok)return o}return null}
 function newFlower(r,w){for(let j=0;j<30;j++){const x=rnd(-330,330),y=rnd(-330,330);if(clearOf(r,w,x,y,FR))return {x,y,t:0,h:0}}return null}
 function newLittle(r,w){const ws=r.me.webs.filter(b=>!(b.off>0));if(!ws.length)return null;const b=ws[Math.floor(Math.random()*ws.length)];w.id=(w.id||0)%60+1;return {id:w.id,x:b.x,y:b.y,a:rnd(0,tau2),t:0,s:0,b:0,c:0,gx:0,gy:0}}
 // ---- bounces ----
 // off a circle: the ball goes back to the moment of contact, then turns round there. 0 = no contact, 1 = touching, 2 = bounced
 function bump(b,x,y,q,k){
  let dx=b.x-x,dy=b.y-y;const d2=dx*dx+dy*dy;if(d2>=q*q)return 0;
  const vv=b.vx*b.vx+b.vy*b.vy,dv=dx*b.vx+dy*b.vy;if(dv<0&&vv>1){const t=Math.min(.012,(dv+Math.sqrt(dv*dv+vv*(q*q-d2)))/vv);dx-=b.vx*t;dy-=b.vy*t}
  let d=Math.hypot(dx,dy);if(d<.01){dx=1;dy=0;d=1}const nx=dx/d,ny=dy/d,vn=b.vx*nx+b.vy*ny;b.x=x+nx*(q+.01);b.y=y+ny*(q+.01);if(vn>=0)return 1;if(vv>2e6)k=1;b.vx=(b.vx-2*vn*nx)*k;b.vy=(b.vy-2*vn*ny)*k;return 2}
 function offRoot(b,br,o){const g=grown(o)*RN;if(g<1||wilt(o)>.55)return 0;const p=o.p;let bd=1e9,bx=0,by=0,bu=0;
  for(let i=0;i<g;i+=2){const x0=p[i*2],y0=p[i*2+1],e=Math.min(1,(g-i)/2),dx=(p[i*2+4]-x0)*e,dy=(p[i*2+5]-y0)*e,l=dx*dx+dy*dy||1,t=cl1(((b.x-x0)*dx+(b.y-y0)*dy)/l),x=x0+dx*t,y=y0+dy*t,d=(b.x-x)**2+(b.y-y)**2;if(d<bd){bd=d;bx=x;by=y;bu=(i+t*2)/RN}}
  return bump(b,bx,by,rootR(bu)+br,1.04)}
 const ownBall=b=>!b.bomb&&b.t!=='gi'&&b.t!=='su';
 // per ball on the floor. true = something holds it
 function ball(r,b,br,dt){
  const w=r.me.wild;if(!w){if(b.web<0)b.web=0;return false}
  if(r.biome==='Glacier'){
   for(const f of w.i)for(let i=0;i<f.n;i++){post(f,i);const dx=b.x-P[0],dy=b.y-P[1],q=IR+br;if(dx*dx+dy*dy<q*q&&solid(f,i)&&bump(b,P[0],P[1],q,1.04)===2){b.bk++;b.cap=-1;r.ev.push(['wall',R(b.x),R(b.y),-1,2])}}
   return false}
  if(b.web<0){const o=w.b.find(o=>o.b===b.id&&o.s===1);if(!o){b.web=0;b.wcd=.5;return false} // carried in front of its head
   const x=o.x+Math.cos(o.a)*LREACH,y=o.y+Math.sin(o.a)*LREACH,k=Math.min(1,dt*16);b.cap=-1;b.x+=(x-b.x)*k;b.y+=(y-b.y)*k;const v=o.c>.35?o.v:0;b.vx=Math.cos(o.a)*v;b.vy=Math.sin(o.a)*v;return true}
  for(const o of w.v)if(offRoot(b,br,o)===2){b.bk++;b.cap=-1;r.ev.push(['wroot',R(b.x),R(b.y),b.last])}
  for(const f of w.s)if(f.t>.9&&f.t<FLIFE&&!(f.h>0)&&!b.bomb&&Math.hypot(b.x-f.x,b.y-f.y)<FR+br){ // thrown up in a new direction; it always comes down well inside the arena
   const c=r.c,v=c.base(r.lv)*1.1,T=.56,h=Math.atan2(b.vy,b.vx);let a=h;for(let j=0;j<12;j++){a=j<11?h+rnd(-.5-j*.25,.5+j*.25):Math.atan2(-f.y,-f.x);if(side(c,f.x+Math.cos(a)*v*T,f.y+Math.sin(a)*v*T)<c.A-EDGE)break}
   f.h=FCD;b.x=f.x;b.y=f.y;b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.z=1;b.vz=1500*T/2;b.cap=-1;b.spn=0;b.wcd=.2;b.bk++;r.ev.push(['wpuff',R(f.x),R(f.y),b.last]);return true}
  if(b.cap<0)for(const o of w.b){if(o.s>1||Math.hypot(b.x-o.x,b.y-o.y)>14+br)continue;
   if(o.s===0){if(b.wcd>0||o.t<.5||!ownBall(b))continue;o.s=1;o.b=b.id;aim(r,o,b);b.web=-1;b.hot=b.bolt=b.spn=0;r.ev.push(['wgrab',R(b.x),R(b.y),b.last]);return true}
   if(bump(b,o.x,o.y,14+br,1)===2&&b.last>=0){const p=r.P[b.last];p.score+=40;Engine.ultGain(p,.03);chase(r,o);r.ev.push(['wsq',R(o.x),R(o.y),b.last])}}
  return false}
 // where a little spider takes its ball: some way toward the goal of someone else than the last player who touched it
 function aim(r,o,b){const al=MEV.alive(r),q=al.filter(s=>s!==b.last),s=(q.length?q:al)[Math.floor(Math.random()*(q.length||al.length))]??0;[o.gx,o.gy]=Engine.toW(r.c,s,rnd(-.6,.6)*r.c.G,r.c.A);o.c=rnd(1.6,2.4);o.v=105}
 function chase(r,o){if(o.b)for(const b of r.balls)if(b.id===o.b&&b.web<0){const v=r.c.base(r.lv),a=o.a;b.web=0;b.wcd=.5;b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v}o.b=0;o.s=2;o.c=.9}
 const turn=(o,a,k)=>{const d=((a-o.a)%tau2+tau2*1.5)%tau2-Math.PI;o.a+=Math.max(-k,Math.min(k,d))};
 function little(r,o,dt){o.t+=dt;
  if(o.s===2){o.c-=dt;o.x+=Math.cos(o.a+2.6)*170*dt;o.y+=Math.sin(o.a+2.6)*170*dt;return}
  if(o.s===1){o.c-=dt;turn(o,Math.atan2(o.gy-o.y,o.gx-o.x),dt*7);if(o.c>.35){if(side(r.c,o.x,o.y)>r.c.A-230)o.c=.35;else{o.x+=Math.cos(o.a)*o.v*dt;o.y+=Math.sin(o.a)*o.v*dt}}
   else if(o.c<=0){for(const b of r.balls)if(b.id===o.b&&b.web<0){const a=Math.atan2(o.gy-b.y,o.gx-b.x),v=r.c.base(r.lv)*1.3;b.web=0;b.wcd=.7;b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.surge=.5;r.ev.push(['wthrow',R(b.x),R(b.y),b.last])}o.b=0;o.s=3;o.c=.7}return}
  if(o.s===3){o.c-=dt;return} // it digs itself in
  if(o.t>9){o.s=3;o.c=.7;return}
  let g=null,gd=1e9;for(const b of r.balls){if(b.web||b.z>0||b.cap>=0||!ownBall(b))continue;const d=Math.hypot(b.x+b.vx*.4-o.x,b.y+b.vy*.4-o.y);if(d<gd){gd=d;g=b}}
  if(g)turn(o,Math.atan2(g.y+g.vy*.4-o.y,g.x+g.vx*.4-o.x),dt*6);else o.a+=Math.sin(o.t*1.7+o.id)*dt*1.6; // nothing to catch: it strolls about
  const v=!g||o.t<.5?45:135,x=o.x+Math.cos(o.a)*v*dt,y=o.y+Math.sin(o.a)*v*dt,q=side(r.c,x,y);if(q<r.c.A-EDGE-20||q<side(r.c,o.x,o.y)){o.x=x;o.y=y}else if(!g)o.a+=dt*3}
 const TURN=['b','v','b','s','b','s'];
 function tick(r,dt){
  const m=r.me,w=m.wild??={i:[],b:[],v:[],s:[],nt:1.2,k:Math.floor(Math.random()*6)};w.nt-=dt;const big=r.N>4;
  if(r.biome==='Glacier'){
   for(const f of w.i){f.t+=dt;for(let i=0;i<f.n;i++)if(!(f.m>>i&1)&&solid(f,i)){f.m|=1<<i;post(f,i);const [x,y]=P; // a pillar comes up right under a ball: it pops away
     for(const b of r.balls){const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy),br=BALL_TYPES[b.t]?.r||10;if(b.z>0||b.web||d>IR+br-2)continue;const a=d>1?Math.atan2(dy,dx):rnd(0,tau2),v=Math.min(330,r.c.base(r.lv));b.x=x+Math.cos(a)*(IR+br+1);b.y=y+Math.sin(a)*(IR+br+1);b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.cap=-1;b.spn=0;b.z=1;b.vz=210;r.ev.push(['wpop',R(x),R(y),b.last])}}}
   if(w.i.length&&w.i[0].t>life(w.i[0]))w.i.shift();
   if(w.nt<=0){w.nt=.5;if(w.i.length<2&&m.t>8){const f=newForm(r,w);if(f){w.i.push(f);w.nt=rnd(3.2,4.2)}}}
   return}
  for(const o of w.b)little(r,o,dt);for(const o of w.v)o.t+=dt;for(const f of w.s){f.t+=dt;if(f.h>0)f.h-=dt}
  for(let i=w.b.length;i--;)if(w.b[i].s>1&&w.b[i].c<=0)w.b.splice(i,1);
  for(let i=w.v.length;i--;)if(w.v[i].t>RL)w.v.splice(i,1);
  for(let i=w.s.length;i--;)if(w.s[i].t>FLIFE+.7)w.s.splice(i,1);
  if(m.t<1.2)for(const o of w.b)if(o.s<2){if(o.s===1)chase(r,o);o.s=3;o.c=.7}
  if(w.nt<=0){const k=TURN[w.k++%6],L=w[k],max=k==='b'?(big?3:2):k==='v'?(big?2:1):big?3:2;w.nt=.4;if(L.length<max&&m.t>(k==='b'?8:k==='v'?RL:6)){const o=k==='b'?newLittle(r,w):k==='v'?newRoot(r,w):newFlower(r,w);if(o){L.push(o);w.nt=rnd(2.2,3.2)}}}}
 // bots: a ball that will hit a pillar or a root on its way to the ship is not coming yet
 function screened(r,s,b){const w=r.me?.wild;if(!w||!w.i.length&&!w.v.length)return false;const c=r.c,v=Math.hypot(b.vx,b.vy);if(v<30)return false;const ux=b.vx/v,uy=b.vy/v,vy=-ux*c.sn[s]+uy*c.cs[s];if(vy<.05)return false;const L=(c.PY-20-(-b.x*c.sn[s]+b.y*c.cs[s]))/vy;
  const hit=(x,y,q)=>{const dx=x-b.x,dy=y-b.y,t=dx*ux+dy*uy;return t>0&&t<L&&Math.abs(dx*uy-dy*ux)<q};
  for(const f of w.i)for(let i=0;i<f.n;i++)if(solid(f,i)&&(post(f,i),hit(P[0],P[1],IR+7)))return true;
  for(const o of w.v)if(wilt(o)<.4){const g=grown(o)*RN;for(let i=0;i<=g;i+=2)if(hit(o.p[i*2],o.p[i*2+1],17))return true}
  return false}
 // ---- online ----
 const r1_=v=>Math.round(v*10)/10,r2_=v=>Math.round(v*100)/100,r3_=v=>Math.round(v*1000)/1000;
 function pack(r){const w=r.me?.wild;if(!w||!(w.i.length||w.b.length||w.v.length||w.s.length))return 0;
  return [w.i.map(f=>[f.k,r3_(f.a),R(f.d),f.n,r2_(f.q),r2_(f.t)]),w.b.map(o=>[o.id,R(o.x),R(o.y),r2_(o.a%tau2),o.s,r1_(o.s===1?o.c>.35?1:0:o.s?o.c:o.t)]),w.v.map(o=>[r1_(o.x),r1_(o.y),r3_(o.a),R(o.l),r2_(o.c),r2_(o.t)]),w.s.map(f=>[R(f.x),R(f.y),r1_(f.t),f.h>0?r1_(f.h):0])]}
 function unpack(r,a,my){const m=r.me;if(!m)return;if(!Array.isArray(a)){m.wild=null;return}
  const rot=my*tau2/r.N,L=(x,y)=>Engine.toL(r.c,my,x,y),lead=Math.min(.14,((typeof SOC!=='undefined'&&SOC.rtt)||0)/1000),A_=i=>Array.isArray(a[i])?a[i]:[],old=m.wild?.v||[]; // ages run ahead by the ping, like the balls
  m.wild={i:A_(0).filter(f=>IK[f[0]]).map(f=>({k:f[0],a:f[1]-rot,d:f[2],n:Math.min(12,f[3]),q:f[4],t:f[5]+lead})),
   b:A_(1).map(o=>{const [x,y]=L(o[1],o[2]);return {id:o[0],x,y,a:o[3]-rot,s:o[4],c:o[5],t:o[4]?9:o[5]}}),
   v:A_(2).map(o=>{const [x,y]=L(o[0],o[1]),k=old.find(q=>Math.abs(q.sx-o[0])<.2&&Math.abs(q.sy-o[1])<.2);if(k){k.t=o[5]+lead;return k}const n={x:o[0],y:o[1],a:o[2],l:o[3],c:o[4],t:o[5]+lead,sx:o[0],sy:o[1]};path(n);for(let i=0;i<n.p.length;i+=2)[n.p[i],n.p[i+1]]=L(n.p[i],n.p[i+1]);n.x=x;n.y=y;return n}), // the shape is worked out in the host's view, then turned
   s:A_(3).map(f=>{const [x,y]=L(f[0],f[1]);return {x,y,t:f[2],h:f[3]}})}}
 // between two snapshots, on a guest
 function run(r,dt){const w=r.me?.wild;if(!w||!(dt>0))return;for(const f of w.i)f.t+=dt;for(const o of w.v)o.t+=dt}
 function bounce(r,b){const w=r.me?.wild;if(!w||b.z>0)return;const br=BALL_TYPES[b.t]?.r||10;
  for(const f of w.i)for(let i=0;i<f.n;i++){post(f,i);const dx=b.x-P[0],dy=b.y-P[1],q=IR+br;if(dx*dx+dy*dy<q*q&&solid(f,i))bump(b,P[0],P[1],q,1.04)}
  if(w.v.length&&!w.b.some(o=>o.s===1&&Math.hypot(o.x-b.x,o.y-b.y)<24))for(const o of w.v)offRoot(b,br,o)}
 return {tick,ball,pack,unpack,run,bounce,screened,post,high,solid,life,grown,wilt,rootR,side,force:(r,k,o)=>{r.me.wild[k].push(k==='v'?path(o):o)},IR,FR,RN,FLIFE,FCD,RWARN,EDGE}})();

// ---------- sounds: ice that cracks and shoots up, wood, a soft puff, small claws ----------
Object.assign(EV_SFX,{
 wice(x){if(!auRate('wice',.05))return;const pan=auPanX(x);auVoice({w:'noise',d:.16,v:.03,bp:2600,bp2:900,gl:.12,pan});auVoice({w:'metal',d:.22,v:.009,hp:3600,pan,rv:.4});auVoice({w:'sine',f:120,f2:210,gl:.12,d:.16,v:.05,pan})},
 wcrack(x){if(!auRate('wcrack',.2))return;const pan=auPanX(x);[0,.09,.21].forEach(at=>auVoice({w:'noise',at,d:.035,v:.022,bp:3400,q:2,pan,rv:.3}))},
 wpop(x){if(!auRate('wpop',.08))return;auVoice({w:'tri',f:auMtof(57),f2:auMtof(76),gl:.09,d:.13,v:.04,pan:auPanX(x)})},
 wroot(x){if(!auRate('wroot',.05))return;const pan=auPanX(x);auVoice({w:'tri',f:190,f2:120,gl:.05,d:.1,v:.06,lp:1400,pan});auVoice({w:'noise',d:.04,v:.025,bp:900,pan})},
 wgrow(x){if(!auRate('wgrow',.4))return;const pan=auPanX(x);auVoice({w:'noise',a:.2,d:.9,v:.02,bp:320,bp2:700,gl:1,q:1.5,pan,rv:.3})},
 wpuff(x){const pan=auPanX(x);auVoice({w:'noise',a:.01,d:.3,v:.032,lp:2600,lp2:500,gl:.25,pan,rv:.4});auVoice({w:'sine',f:auMtof(64),f2:auMtof(81),gl:.16,d:.24,v:.04,pan,rv:.4})},
 wgrab(x){const pan=auPanX(x);[0,.05,.1].forEach((at,j)=>auVoice({w:'p12',f:auMtof(69-j*3),at,d:.04,v:.016,lp:2600,pan}))},
 wthrow(x){auVoice({w:'tri',f:auMtof(52),f2:auMtof(69),gl:.08,d:.12,v:.035,lp:2200,pan:auPanX(x)})},
 wsq(x,s){const pan=auPanX(x);auVoice({w:'p12',f:auMtof(88),f2:auMtof(76),gl:.12,d:.14,v:.018,lp:4200,pan});auNote(s===0?81:76,.06,.14,.022,{w:'tri',pan})}});

// ---------- what you see of it (made once with the arena, hidden until the event) ----------
function WILDFX(o){
 const {world,fxs,std,fl,KIND,LO,RED}=o,tau2=Math.PI*2,M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),V=new THREE.Vector3(),S=new THREE.Vector3(),C1=new THREE.Color();
 const snd=(k,x)=>{if(ac&&!muted)EV_SFX[k](x)};
 const h1=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
 // a small builder: triangles and coloured copies of standard shapes, all in one piece
 const make=()=>{const p=[],c=[],n=[];return {tri(a,b,d,k1,k2=k1,k3=k1){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...m)||1;p.push(...a,...b,...d);c.push(...k1,...k2,...k3);for(let i=0;i<3;i++)n.push(m[0]/l,m[1]/l,m[2]/l)},
   add(g,m,k){g=g.index?g.toNonIndexed():g;g.applyMatrix4(m);const a=g.attributes.position.array,b=g.attributes.normal.array;for(let i=0;i<a.length;i+=3){p.push(a[i],a[i+1],a[i+2]);n.push(b[i],b[i+1],b[i+2]);const q=typeof k==='function'?k(a[i],a[i+1],a[i+2]):k;c.push(q[0],q[1],q[2])}g.dispose()},
   done(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g}}};
 const inst=(g,m,n)=>{const q=new THREE.InstancedMesh(g,m,n);q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.frustumCulled=false;q.count=0;q.visible=false;q.castShadow=true;world.add(q);return q};
 const set=(q,i,x,y,z,ry,sx,sy,sz)=>q.setMatrixAt(i,M.compose(V.set(x,y,z),Q.setFromAxisAngle(Y,ry),S.set(sx,sy,sz)));
 const show=(q,n)=>{q.count=n;q.visible=n>0;if(n)q.instanceMatrix.needsUpdate=true};
 let pre=3;const first=(...L)=>{if(!pre)return false;pre--;for(const q of L){set(q,0,0,-900,0,0,.001,.001,.001);show(q,pre?1:0)}return true}; // drawn unseen in the first frames, so nothing (also no shadow) has to be compiled when the event starts
 // ===== Glacier =====
 if(KIND===3){
  const H=68,NP=26,ICE=new THREE.Color(0xc4ecfb),DEEP=new THREE.Color(0x4f9cc4);
  const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),g=(()=>{const B=make(),lo=[.13,.38,.58],mi=[.42,.74,.9],hi=[.9,.98,1];
   // hexagonal crystals, each cut off at a slant; dark blue inside at the foot, nearly white at the edges
   const crystal=(x,z,r,h,tx,tz,sd)=>{const n=6,a0=h1(sd)*6,ring=(y,q,tilt)=>Array.from({length:n},(_,i)=>{const a=a0+i/n*tau2,w=q*(.86+.28*h1(sd+i*3.1));return [x+tx*y/h+Math.cos(a)*w,y+(tilt?Math.cos(a-sd)*q*tilt:0),z+tz*y/h+Math.sin(a)*w]}),b=ring(0,r*1.08,0),m=ring(h*.45,r,0),t=ring(h*.86,r*.8,.45),e=[x+tx*1.02,h*1.04,z+tz*1.02];b.forEach(p=>p[1]=-6);
    for(let i=0;i<n;i++){const j=(i+1)%n,k=.82+.36*h1(sd*7+i),s=(q,l=1)=>q.map(v=>v*k*l),A=s(lo),D=s(mix(lo,mi,.75)),E=s(mix(mi,hi,.45)),F=mix(hi,s(hi),.35);B.tri(b[i],m[i],m[j],A,D,D);B.tri(b[i],m[j],b[j],A,D,A);B.tri(m[i],t[i],t[j],D,E,E);B.tri(m[i],t[j],m[j],D,E,D);B.tri(t[i],e,t[j],E,F,E)}};
   crystal(0,0,13.5,H,2.5,1,1.3);crystal(9,5,7.5,H*.66,4,2,2.9);crystal(-9,4,8,H*.52,-4,2,4.1);crystal(-1,-10,7.5,H*.6,0,-4,5.7);crystal(3,11,6.5,H*.36,1,5,7.7);crystal(-10,-7,5.5,H*.3,-4,-2,9.3);
   // broken snow round the foot
   for(let i=0;i<11;i++){const a=i/11*tau2,b=(i+1)/11*tau2,r0=15,r=i=>21+3.5*h1(i%11+3),y=i=>4+4*h1(i%11+8),w=.8+.16*h1(i+40),k=[w,w*1.03,w*1.06],p=(q,R_,h)=>[Math.cos(q)*R_,h,Math.sin(q)*R_];B.tri(p(a,r0,y(i)),p(b,r0,y(i+1)),p(a,r(i),-1),k);B.tri(p(b,r0,y(i+1)),p(b,r(i+1),-1),p(a,r(i),-1),k);B.tri(p(a,r0,y(i)),[0,3,0],p(b,r0,y(i+1)),k)}
   return B.done()})();
  // the usual solid material, made to look like ice: edges you look along are bright, the middle lets some of the floor and the balls show through
  const m=std(0xffffff,.2,{vertexColors:true,transparent:true}),base=m.onBeforeCompile;m.defines=m.defines||{};if(!LO)m.defines.COAT='.6';
  m.onBeforeCompile=sh=>{if(!LO)base(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
   {float wf=1.-abs(dot(normalize(normal),normalize(vViewPosition))),wr=wf*wf;gl_FragColor.rgb=gl_FragColor.rgb*(.8+.15*wf)+vColor*vec3(.08,.12,.14)+vec3(.45,.64,.74)*wr*wf*.45;gl_FragColor.a=clamp(.7+.4*wr+.35*vColor.r*vColor.r,0.,1.);}`)};
  const q=inst(g,m,NP);q.receiveShadow=true;q.renderOrder=.5;const was=new Map();let idle=true;
  return {ev(e){if(e[0]==='wpop'){fxs.burst('snow',e[1],e[2],20,{n:10,col:0xffffff,speed:90,up:110});fxs.ring(e[1],e[2],54,{col:ICE,life:.35,alpha:.5})}},
   frame(dt,w,T){let n=0;if(first(q))return;if(!w||!w.i.length){if(!idle){show(q,0);was.clear();idle=true}return}idle=false;
    for(const f of w.i){const key=f.k+'|'+Math.round(f.d)+'|'+Math.round(((f.a%tau2)+tau2)%tau2*20);let st=was.get(key);if(!st){st={m:0,c:0,t:0};was.set(key,st)}
     for(let i=0;i<f.n&&n<NP;i++){const h=WILD.high(f,i),[x,y]=WILD.post(f,i),sd=i*1.7+f.d,bit=1<<i,z=fl(x,y);
      if(h<0){const k=1+h;if(k<=0)continue; // cracks spread, then a rim closes
       fxs.decal('frost',x,y,12+30*k,{col:0xeafaff,alpha:.95*Math.min(1,k*3),p:.1+h1(sd)*.8,glow:.1});fxs.decal('soft',x,y,WILD.IR+7,{r0:WILD.IR-7,col:DEEP,alpha:.9*k,glow:0});fxs.decal('mark',x,y,(WILD.IR+(1-k)*20)*1.25,{col:0xffffff,alpha:.35+.6*k,glow:.3});
       if(!st.c){st.c=1;snd('wcrack',x)}if(dt>0&&Math.random()<dt*7)fxs.burst('snow',x+(Math.random()-.5)*26,y+(Math.random()-.5)*26,2,{n:2,col:0xffffff,speed:18,up:40+40*k,life:.6});continue}
      if(h<=0)continue;
      if(!(st.m&bit)){st.m|=bit;if(dt>0){fxs.burst('ice',x,y,10,{n:9,col:0xd4f0fc,speed:120,up:190,size:.9});fxs.burst('snow',x,y,8,{n:12,col:0xffffff,r:14,speed:90,up:110});fxs.ring(x,y,50,{col:ICE,life:.35,alpha:.45});snd('wice',x)}}
      const sh=h<1&&f.t>2?Math.sin(T*70+i)*.7:0;fxs.decal('frost',x,y,36,{col:0xdff4fc,alpha:.62*Math.min(1,h*2),p:.1+h1(sd)*.8,glow:.1});
      if(sh&&dt>0&&Math.random()<dt*14)fxs.burst('snow',x+(Math.random()-.5)*30,y+(Math.random()-.5)*30,3,{n:2,col:0xffffff,speed:30,up:36});
      set(q,n++,x+sh,z-(H*1.12+8)*(1-h),y,h1(sd+2)*6.28,1.1+.12*h1(sd+4),.86+.26*h1(sd+6),1.1+.12*h1(sd+5))}
     st.t=T}
    for(const [k,s] of was)if(T-s.t>1||s.t>T)was.delete(k);show(q,n)}}}
 // ===== Jungle =====
 const mat=std(0xffffff,.72,{vertexColors:true,flatShading:false,side:THREE.DoubleSide}),T3=(x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz)),lin=h=>{C1.setHex(h);return [C1.r,C1.g,C1.b]};
 const sph=(a=12,b=9)=>new THREE.SphereGeometry(1,a,b),dk=lin(0x54383c),md=lin(0x86605c),lt=lin(0xecb878),eye=lin(0xfff0d0);
 // little spider: round striped back, big eyes, two sets of legs that step in turn
 const body=(()=>{const B=make();B.add(sph(16,12),T3(-8,10.5,0,10,8,8.6),(x,y)=>y>12&&Math.abs(((x+8)/4.2)%2)<.62?lt:dk);B.add(sph(),T3(4,8.5,0,6.4,5,5.8),md);for(const s of [-1,1]){B.add(sph(8,6),T3(9,10,s*2.6,1.9,1.9,1.9),eye);B.add(sph(6,5),T3(10.6,10.2,s*2.6,.8,.9,.9),[.02,.02,.03]);B.add(sph(6,5),T3(10,6,s*3,2.8,1.4,1.3),dk)}return B.done()})();
 const legs=odd=>{const B=make();for(let j=0;j<8;j++){const s=j<4?1:-1,i=j%4;if((i+(s>0?0:1))%2!==odd)continue;const a=(i-1.5)*.52,cx=Math.sin(-a),cz=s*Math.cos(a),pt=(d,y)=>[4-i*2.6+cx*d,y,s*3+cz*d],seg=(p,q,r0,r1,c)=>{const u=new THREE.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]),l=u.length(),g=new THREE.CylinderGeometry(r1,r0,l,6,1),m=new THREE.Matrix4().compose(new THREE.Vector3((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2),new THREE.Quaternion().setFromUnitVectors(Y,u.normalize()),new THREE.Vector3(1,1,1));B.add(g,m,c)};seg(pt(0,8),pt(10,16),1.5,1.2,dk);seg(pt(10,16),pt(18,7),1.25,.95,md);seg(pt(18,7),pt(21,0),.95,.4,dk)}return B.done()};
 const NB=4,qB=inst(body,mat,NB),qL=[inst(legs(0),mat,NB),inst(legs(1),mat,NB)],pos=new Map();
 // puff flower: a rosette of leaves, a ring of petals and a soft pale bulb
 const flower=(()=>{const B=make(),leaf=(a,r0,r1,w,y0,y1,yt,c0,c1)=>{const n=5,p=(t,s)=>{const r=r0+(r1-r0)*t,q=w*Math.sin(Math.PI*Math.min(1,.12+t*.88))**.8*s,y=y0+(y1-y0)*Math.sin(t*2)+yt*t*t-Math.abs(s)*-1.6*Math.sin(t*3);return [Math.cos(a)*r-Math.sin(a)*q,y,Math.sin(a)*r+Math.cos(a)*q]},k=t=>c0.map((v,i)=>v+(c1[i]-v)*t);for(let i=0;i<n;i++)for(const s of [-1,1]){const t=i/n,u=(i+1)/n,A=p(t,0),D=p(u,0),E=p(t,s),F=p(u,s),kt=k(t),ku=k(u),ke=kt.map(v=>v*.86),kf=ku.map(v=>v*.86);if(s>0){B.tri(A,E,D,kt,ke,ku);B.tri(D,E,F,ku,ke,kf)}else{B.tri(A,D,E,kt,ku,ke);B.tri(D,F,E,ku,kf,ke)}}};
   for(let i=0;i<6;i++)leaf(i/6*tau2+.3,6,29,6.5,2,5,-5,lin(0x3f7a38),lin(0x86b552));for(let i=0;i<8;i++)leaf(i/8*tau2,5,22,6.2,5,11,-3,lin(0xb8506a),lin(0xf4b4a4));
   // the puffball: squat, ribbed and dark at its mouth, so it never looks like a ball in play
   {const n=24,m=9,P_=[[0,0],[7,.3],[11,3],[12.4,7],[11,11],[7.6,13.6],[4.6,14.2],[3.2,12.6],[2.2,9],[0,8]],at=(i,j)=>{const a=i/n*tau2,q=P_[j][0]*(1-.12*Math.abs(Math.sin(a*4))),y=5+P_[j][1];return [Math.cos(a)*q,y,Math.sin(a)*q]},hue=(i,j)=>{const e=Math.abs(Math.sin(i/n*tau2*4)),k=j<7?j/6:0,c=j>6?[1.3,.86,.36]:[.52+.4*k,.16+.36*k*k,.26+.2*k];return c.map(v=>v*(1.08-.42*(1-e)**3))};for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=at(i,j),b=at(i+1,j),c=at(i,j+1),d=at(i+1,j+1);if(j)B.tri(a,c,b,hue(i,j),hue(i,j+1),hue(i+1,j));if(j<m-1)B.tri(b,c,d,hue(i+1,j),hue(i,j+1),hue(i+1,j+1));}}
   return B.done()})(),qF=inst(flower,mat,4);qF.receiveShadow=true;const fst=new Map(),GOLD=new THREE.Color(0xf6d690),ROSE=new THREE.Color(0xf0b0a0);
 // roots: one mesh, drawn anew only while something grows or withers. Per root a thick stem, a thin one wound round it, and leaves
 const NR=2,K=36,SD=7,TV=(K+1)*(SD+1),LV=12,VR=TV*2+LV*6,rp=new Float32Array(NR*VR*3),rn=new Float32Array(NR*VR*3),rc=new Float32Array(NR*VR*3),rg=new THREE.BufferGeometry(),IX=[];
 for(let r=0;r<NR;r++){for(let t=0;t<2;t++)for(let i=0;i<K;i++)for(let j=0;j<SD;j++){const a=r*VR+t*TV+i*(SD+1)+j,b=a+SD+1;IX.push(a,b,a+1,b,b+1,a+1)}for(let l=0;l<LV;l++){const a=r*VR+TV*2+l*6;IX.push(a,a+1,a+2,a+2,a+1,a+3,a+2,a+3,a+4,a+4,a+3,a+5)}}
 const dyn=a=>new THREE.BufferAttribute(a,3).setUsage(THREE.DynamicDrawUsage);rg.setAttribute('position',dyn(rp));rg.setAttribute('normal',dyn(rn));rg.setAttribute('color',dyn(rc));rg.setIndex(IX);const root=new THREE.Mesh(rg,mat);root.frustumCulled=false;root.castShadow=root.receiveShadow=true;root.visible=false;world.add(root);
 const slots=Array.from({length:NR},()=>({k:'',g:-1,o:null,q:0,w:0})),bark=lin(0x835a3c),bar2=lin(0xa67a50),moss=lin(0x76a048),lfA=lin(0x4f8a3c),lfB=lin(0xa4c860),ctr=new Float32Array((K+1)*3);
 function build(s,o,g,w){ // g = how much has grown, w = how far it has withered
  const p=o.p,RN=WILD.RN,b0=s*VR,put=(i,x,y,z,nx,ny,nz,k,f)=>{const j=(b0+i)*3;rp[j]=x;rp[j+1]=y;rp[j+2]=z;rn[j]=nx;rn[j+1]=ny;rn[j+2]=nz;rc[j]=k[0]*f;rc[j+1]=k[1]*f;rc[j+2]=k[2]*f},at=(u,c)=>{const f=Math.min(RN-1e-3,u*RN),i=Math.floor(f),q=f-i;c[0]=p[i*2]+(p[i*2+2]-p[i*2])*q;c[2]=p[i*2+1]+(p[i*2+3]-p[i*2+1])*q;c[3]=p[i*2+2]-p[i*2];c[4]=p[i*2+3]-p[i*2+1];const l=Math.hypot(c[3],c[4])||1;c[3]/=l;c[4]/=l;return c},c=[0,0,0,0,0],sd=o.p[0]*.05;
  for(let t=0;t<2;t++)for(let i=0;i<=K;i++){const u=i/K*g;at(u,c);const R0=WILD.rootR(u),tip=Math.min(1,Math.min((g-u)*7+.04,u*9+.03)),knob=1+.14*Math.sin(u*31+sd)+.1*Math.sin(u*53+sd*2),r=(t?3.6-1.2*u:R0*.86*knob)*Math.sqrt(tip)*(1-w*.45),nx=-c[4],nz=c[3],wv=u*o.l*.055+sd,ox=t?Math.cos(wv)*R0*.95*Math.sqrt(tip):0,oy=t?Math.sin(wv)*R0*.95*Math.sqrt(tip):0,h=fl(c[0],c[2])+R0*.42*tip+2.6*Math.sin(u*17+sd)*tip-w*19+oy-(1-tip)*6;
   for(let j=0;j<=SD;j++){const a=j/SD*tau2,ca=Math.cos(a),sa=Math.sin(a),rr=r*(1+.13*Math.sin(j*2.4+u*22+sd)),up=Math.max(0,sa),k=t?bar2:bark,ms=Math.max(0,up*1.25-.45)*(.5+.5*Math.sin(u*26+sd*3))*(1-w),f=(.62+.5*up)*(1-.25*w);const m=[k[0]+(moss[0]-k[0])*ms,k[1]+(moss[1]-k[1])*ms,k[2]+(moss[2]-k[2])*ms];put(t*TV+i*(SD+1)+j,c[0]+nx*(ca*rr+ox),h+sa*rr,c[2]+nz*(ca*rr+ox),nx*ca,sa,nz*ca,m,f)}}
  for(let l=0;l<LV;l++){const u=(l+.7)/LV*.96,q=Math.max(0,Math.min(1,(g-u)*6))*(1-w),sg=l%2?1:-1;at(u,c);const R0=WILD.rootR(u),a=Math.atan2(c[4],c[3])+sg*(.9+.5*h1(l+sd)),L=(12+7*h1(l*3+sd))*q,W_=(3.6+1.6*h1(l+9))*q,ca=Math.cos(a),sa=Math.sin(a),bx=c[0]-c[4]*sg*R0*.5,bz=c[2]+c[3]*sg*R0*.5,y=fl(bx,bz)+R0*.95-w*14,k=h1(l*7+sd)<.5?lfA:lfB,v=[[0,0,0],[.34,1,3],[.34,-1,3],[.72,.8,2],[.72,-.8,2],[1.05,0,-3]];
   for(let i=0;i<6;i++){const [d,e,z]=v[i];put(TV*2+l*6+i,bx+ca*L*d-sa*W_*e,y+z*q,bz+sa*L*d+ca*W_*e,ca*.25,.95,sa*.25,k,.8+.35*d)}}}
 let on=false;
 return {ev(e){const [k,x,y]=e;
   if(k==='wroot'){fxs.burst('leaf',x,y,14,{n:4,col:0x86a848,col2:0xb8c868,speed:90,up:90,life:.8});fxs.burst('dust',x,y,8,{n:5,col:0x9a8462,alpha:.25})}
   else if(k==='wpuff'){fxs.burst('fine',x,y,18,{n:46,col:GOLD,col2:0xfff2cc,speed:110,up:130,life:1.9,size:1.35});fxs.burst('dust',x,y,14,{n:12,col:0xf0dca8,speed:70,up:40,alpha:.3,size:1.4});fxs.ring(x,y,58,{col:GOLD,life:.45,alpha:.5})}
   else if(k==='wgrab')fxs.burst('fine',x,y,10,{n:8,col:0xf4f0e6,speed:50,up:40});
   else if(k==='wthrow'){fxs.burst('dust',x,y,6,{n:6,col:0x9a9070,speed:60});fxs.ring(x,y,34,{col:0xf4f0e6,life:.25,alpha:.4})}
   else if(k==='wsq'){fxs.burst('dust',x,y,6,{n:12,col:0xa89a78,ring:1,r:8,speed:90,up:20});fxs.burst('glint',x,y,14,{n:5,col:GOLD,speed:80,up:120});fxs.ring(x,y,44,{col:0xf4f0e6,life:.3,alpha:.45})}},
  frame(dt,w,T){if(first(qB,...qL,qF))return;
   if(!w||!(w.b.length||w.v.length||w.s.length)){if(!on)return;let busy=false;for(const s of slots)if(s.o&&s.w<1)busy=true;if(!busy){on=false;show(qB,0);show(qL[0],0);show(qL[1],0);show(qF,0);root.visible=false;pos.clear();fst.clear();for(const s of slots){s.k='';s.o=null}return}w=NONE}
   on=true;let n=0;
   for(const o of w.b){if(n>=NB)break;let p=pos.get(o.id);if(!p){p={x:o.x,y:o.y,a:o.a,t:T,w:0};pos.set(o.id,p)}const k=Math.min(1,dt*18),dx=(o.x-p.x)*k,dy=(o.y-p.y)*k;p.x+=dx;p.y+=dy;let da=((o.a-p.a)%tau2+tau2*1.5)%tau2-Math.PI;p.a+=da*k;p.w+=Math.hypot(dx,dy);p.t=T;
    const come=o.s===0?Math.min(1,o.t*2.2):1,go=o.s>1?Math.max(0,Math.min(1,o.c/.6)):1,s=1.15*come*(.35+.65*go),still=o.s===1&&o.c<=.35||o.s===3,ph=p.w*.2,y=fl(p.x,p.y)-(o.s===3?16*(1-go):0),dn=still&&o.s===1?-2.5:Math.abs(Math.sin(ph))*1.1,ry=-p.a;
    set(qB,n,p.x,y+dn,p.y,ry+(o.s===2?Math.sin(T*40)*.2:0),s,s*(o.s===2?.75:1),s);for(let j=0;j<2;j++){const q=ph+j*Math.PI;set(qL[j],n,p.x,y+Math.max(0,Math.sin(q))*2.4,p.y,ry+Math.cos(q)*.2,s,s,s)}
    if(come<1)fxs.decal('soft',p.x,p.y,30*come,{r0:10*come,col:0xeef2e2,alpha:.5*(1-come)});n++}
   show(qB,n);show(qL[0],n);show(qL[1],n);if(pos.size>8)for(const [k,p] of pos)if(T-p.t>1)pos.delete(k);
   // flowers: open, breathe, collapse when they have puffed and slowly fill again
   n=0;for(const f of w.s){if(n>=4)break;const key=Math.round(f.x)+','+Math.round(f.y);let q=fst.get(key);if(!q){q={h:1,t:T};fst.set(key,q)}q.t=T;const full=f.h>0?.42+.45*(1-f.h/WILD.FCD):1;q.h+=(full-q.h)*Math.min(1,dt*(f.h>WILD.FCD-.3?22:4));
    const g=Math.min(1,f.t/.9),e=1-(1-g)**3,end=Math.max(0,Math.min(1,(WILD.FLIFE+.7-f.t)/.7)),s=e*end,br=RED?0:Math.sin(T*2.1+f.x)*.035*q.h,z=fl(f.x,f.y);set(qF,n++,f.x,z-3*(1-s),f.y,f.x*.1+(1-e)*1.4,s*(1.02+(1-q.h)*.22+br),s*(q.h*1.02+br+.05),s*(1.02+(1-q.h)*.22+br));
    fxs.decal('pool',f.x,f.y,52,{col:GOLD,alpha:.3*s*q.h,glow:.8});fxs.decal('soft',f.x,f.y,WILD.FR+15,{r0:WILD.FR+7,col:ROSE,alpha:.4*s*q.h,glow:.3});
    if(dt>0&&!(f.h>0)&&s>.9&&Math.random()<dt*3)fxs.burst('fine',f.x,f.y,20,{n:1,col:GOLD,speed:14,up:34,life:2,r:8})}
   show(qF,n);if(fst.size>8)for(const [k,q] of fst)if(T-q.t>1)fst.delete(k);
   // roots
   let dirty=false,any=false;for(const o of w.v){const key=Math.round(o.x)+','+Math.round(o.y);let s=slots.find(s=>s.k===key)||slots.find(s=>!s.o);if(!s)continue;if(s.k!==key){s.k=key;s.o=o;s.g=-1;s.w=0;s.c=0}s.o=o;s.t=T}
   slots.forEach((s,i)=>{const o=s.o;if(!o)return;const live=s.t===T,g=live?WILD.grown(o):s.g,wl=live?WILD.wilt(o):Math.min(1,s.w+Math.max(dt,.001)*1.4),p=o.p,RN=WILD.RN;any=true; // gone early (event over): it still sinks away
    if(live&&o.t<WILD.RWARN+.5){const q=Math.min(1,o.t/WILD.RWARN)*Math.max(0,1-(o.t-WILD.RWARN)*2);for(let j=0;j<=6;j++){const u=j*RN/6|0;if(j/6>o.t/WILD.RWARN)break;fxs.decal('scorch',p[u*2],p[u*2+1],22,{col:0x3a2c1c,alpha:.5*q,p:h1(j+o.x),k:1,glow:0});fxs.decal('soft',p[u*2],p[u*2+1],16,{r0:4,col:0xd8c890,alpha:.4*q,glow:.2})}if(!s.c){s.c=1;snd('wgrow',o.x)}}
    if(live&&dt>0&&g>0&&g<1&&Math.random()<dt*40){const j=Math.min(RN,g*RN|0);fxs.burst('dust',p[j*2],p[j*2+1],4,{n:2,col:0x8a7450,speed:60,up:30,alpha:.3});if(Math.random()<.4)fxs.burst('leaf',p[j*2],p[j*2+1],10,{n:1,col:0x86a848,speed:50,up:80})}
    if(g!==s.g||wl!==s.w){build(i,o,g,wl);dirty=true;s.g=g;s.w=wl}
    if(wl>=1||!live&&!w.v.length&&s.w>=1){for(let j=i*VR*3,e=j+VR*3;j<e;j++)rp[j]=0;s.o=null;s.k='';dirty=true}});
   root.visible=any;if(dirty)for(const a of ['position','normal','color'])rg.attributes[a].needsUpdate=true}}}
const NONE={i:[],b:[],v:[],s:[]};
