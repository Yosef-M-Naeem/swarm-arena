// ===== SHIP BREAKING: a held ball, shot with a full charge, is a BREAKER. Who only blocks it loses a block at each end of the ship; a pulse in time defends. =====
// Ball field: b.brk = shooter's seat + 1 (0 = normal). It counts while b.last is still that seat, the ball is hot and nobody holds it (BREAKER.live).
// Player fields: p.brk = blocks lost at each end (0..3; width(p) uses it), p.brt = seconds until one comes back, p.brg = short grace after a break.
// Serve one yourself: BREAKER.arm(room, ball, seat, heat). Switch: RULES.brk / room.opt.brk.
// Events: bks [x,y,shooter] breaker shot · bkp [x,y,seat,blocks lost now,shooter] piece broken · bkd [x,y,seat,points,shooter] defended · bkr [x,y,seat,blocks still lost] a piece came back
const BREAKER=(()=>{
 const MAX=3,STEP=.1,BACK=20,GRACE=.7,POINTS=40,R=Math.round,W=(r,s,x,y)=>Engine.toW(r.c,s,x,y),L=(r,s,x,y)=>Engine.toL(r.c,s,x,y);
 const mate=(r,a,b)=>a===b||r.mode==='team'&&a>=0&&b>=0&&r.P[a].team===r.P[b].team;
 const live=b=>b.brk>0&&b.hot>0&&b.cap<0&&b.last===b.brk-1,foe=(r,s,b)=>live(b)&&!mate(r,s,b.brk-1);
 function arm(r,b,s,heat){if(b.bomb||b.t==='au'||b.t==='md'||b.t==='bu')return false;touch(b,s);b.brk=s+1;b.cap=-1;b.hot=heat||Math.max(b.hot,3);return true}
 // every blast that reaches the ball ends it; a rival's pulse is the defence
 function pushed(r,s,b,mode){if(mode==='radial'&&foe(r,s,b)){const p=r.P[s];p.score+=POINTS;Engine.ultGain(p,.05);r.ev.push(['bkd',R(b.x),R(b.y),s,POINTS,b.brk-1])}b.brk=0}
 // it bounced off the ship itself
 function block(r,s,b){const p=r.P[s],k=b.brk-1;if(foe(r,s,b)&&!(p.brg>0)&&!(p.shd>0)&&!(p.gr>0)&&!MEV.isGun(r,s)){p.brg=GRACE;
   if((p.brk||0)<MAX){p.brk=(p.brk||0)+1;p.brt=BACK;r.P[k].score+=25;r.ev.push(['bkp',R(b.x),R(b.y),s,p.brk,k])}else p.brt=BACK}
  b.brk=0}
 function reset(r){for(const p of r.P)p.brk=p.brt=p.brg=0;for(const b of r.balls)b.brk=0}
 function tick(r,dt){for(let s=0;s<r.N;s++){const p=r.P[s];if(p.brg>0)p.brg-=dt;if(!(p.brk>0))continue;if(!(p.lives>0)){p.brk=p.brt=0;continue}
   if((p.brt-=dt)<=0){p.brk--;p.brt=p.brk?BACK:0;const [x,y]=W(r,s,p.u,r.c.PY);r.ev.push(['bkr',R(x),R(y),s,p.brk])}}}
 // bots: decide once per ball whether they see it, then charge a pulse so that it goes off just before the ball arrives
 const SEE={easy:.12,normal:.4,hard:.75,nightmare:.95},JIT={easy:.3,normal:.16,hard:.08,nightmare:.03};
 function think(r,s){if(!r.opt.brk||r.fuse)return;const p=r.P[s],c=r.c;if(p.mag&&!p.pulse||!p.mag&&p.pc>0)return;let q=null,qt=9;
  for(const b of r.balls){if(!b.brk||b.z>0||!foe(r,s,b)||LOADOUT.smoked(r,s,b)||MEV.blind(r,s,b))continue;const [lx,ly]=L(r,s,b.x,b.y),[vx,vy]=L(r,s,b.vx,b.vy);if(vy<40||ly>c.PY)continue;
   const t=(c.PY-Engine.HD-10-ly)/vy;if(t<qt&&Math.abs(lx+vx*t-p.u)<width(p)+50){qt=t;q=b}}
  if(!q)return;if(p.bkid!==q.id){p.bkid=q.id;p.bkat=Math.random()<(SEE[r.diff]??.4)?pulseCharge(p)+.1+(Math.random()-.5)*2*(JIT[r.diff]??.16):-1}
  if(p.mag)p.alt=qt>.07&&p.held<pulseCharge(p)+.7;else if(p.bkat>0&&qt<p.bkat){p.pull=false;p.alt=true}}

 // ---------- cutting a finished ship: works on any group of meshes, so every hull and every self built ship can break ----------
 const whole=new WeakMap(); // cut geometry -> the full one
 const hash=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)};
 // the part of mesh o between lo and hi (x in ship space). sect = collects where the surface was cut: {side:[[y,z,y,z]...]}
 function slab(o,g0,M,lo,hi,sect){
  const ks=Object.keys(g0.attributes),A=ks.map(k=>g0.attributes[k]),n0=(g0.index||A[0]).count,ix=g0.index?.array,out=ks.map(()=>[]),e=M.elements,pi=ks.indexOf('position');
  const gs=Array.isArray(o.material)&&g0.groups.length?g0.groups:[{start:0,count:n0,materialIndex:0}],groups=[];let made=0;
  const vert=i=>{const v=A.map(a=>{const q=[];for(let j=0;j<a.itemSize;j++)q.push(a.array[i*a.itemSize+j]);return q}),p=v[pi];v.X=e[0]*p[0]+e[4]*p[1]+e[8]*p[2]+e[12];return v};
  const mix=(a,b,t)=>{const v=a.map((q,k)=>q.map((x,j)=>x+(b[k][j]-x)*t));v.X=a.X+(b.X-a.X)*t;return v};
  const clip=(P,L,sg)=>{const N=[],cut=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=sg*(a.X-L),db=sg*(b.X-L);if(da>=0)N.push(a);if(da>=0!==db>=0){const m=mix(a,b,da/(da-db));N.push(m);cut.push(m)}}
   if(sect&&cut.length>1)(sect[-sg]||(sect[-sg]=[])).push(cut.slice(0,2).map(m=>{const p=m[pi];return [e[1]*p[0]+e[5]*p[1]+e[9]*p[2]+e[13],e[2]*p[0]+e[6]*p[1]+e[10]*p[2]+e[14]]}).flat());return N};
  for(const g of gs){const m0=made;for(let i=g.start;i<Math.min(n0,g.start+g.count);i+=3){let P=[0,1,2].map(j=>vert(ix?ix[i+j]:i+j)),a=Math.min(P[0].X,P[1].X,P[2].X),b=Math.max(P[0].X,P[1].X,P[2].X);if(b<=lo||a>=hi)continue;
    if(a<lo)P=clip(P,lo,1);if(b>hi)P=clip(P,hi,-1);
    for(let j=2;j<P.length;j++)for(const v of [P[0],P[j-1],P[j]]){v.forEach((q,k)=>{for(const x of q)out[k].push(x)});made++}}
   groups.push([m0,made-m0,g.materialIndex])}
  return {ks,A,out,groups,get n(){return made},geo(){if(!made)return new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([],3));const g=new THREE.BufferGeometry();ks.forEach((k,i)=>g.setAttribute(k,new THREE.BufferAttribute(new A[i].array.constructor(out[i]),A[i].itemSize,A[i].normalized)));if(Array.isArray(o.material))for(const q of groups)g.addGroup(...q);return g}}}
 // ragged, burnt blocks where a piece was torn off: they follow the outline of the cut
 function caps(S,M,sect,L){const inv=M.clone().invert(),v=new THREE.Vector3(),Z=2.9,F=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  for(const sg of [1,-1]){const bins=new Map();for(const [y0,z0,y1,z1] of sect[sg]||[]){const a=Math.min(z0,z1),b=Math.max(z0,z1);for(let k=Math.floor(a/Z);k<=Math.floor(b/Z);k++){const f=z=>b-a<.01?0:Math.max(0,Math.min(1,(z-z0)/(z1-z0))),ya=y0+(y1-y0)*f(k*Z),yb=y0+(y1-y0)*f(k*Z+Z),q=bins.get(k)||[1e9,-1e9];bins.set(k,[Math.min(q[0],ya,yb,b-a<.01?y1:1e9),Math.max(q[1],ya,yb,b-a<.01?y1:-1e9)])}}
   for(const [k,[a,b]] of bins){const h=b-a;if(h<.8)continue;const n=Math.max(1,Math.min(5,Math.round(h/3)));
    for(let j=0;j<n;j++){const q=hash(k*3.1+L,j*7.7+sg),len=.3+4*q*q,hot=q<.5&&hash(k+9,j+sg*3+L)>.8,c=hot?[.5,.17,.05]:[.07+.07*q,.066+.06*q,.08+.065*q],bx=[(L-3+(len+3)/2)*sg,a+(j+.5)*h/n,(k+.5)*Z],s=[(len+3)/2,h/n/2*.94,Z/2*.92];
     for(const f of F){const u=f[0]?[0,1,0]:[1,0,0],w=[f[1]*u[2]-f[2]*u[1],f[2]*u[0]-f[0]*u[2],f[0]*u[1]-f[1]*u[0]];
      for(const [p,r] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){v.set(...[0,1,2].map(i=>bx[i]+s[i]*(f[i]+u[i]*p+w[i]*r))).applyMatrix4(inv);
       S.ks.forEach((K,i)=>{const N=S.A[i].itemSize,g=S.A[i].normalized?S.A[i].array instanceof Uint16Array?65535:255:1,D=K==='position'?[v.x,v.y,v.z]:K==='normal'?f:K==='color'?[c[0]*g,c[1]*g,c[2]*g,g]:[0,0,0,0];for(let t=0;t<N;t++)S.out[i].push(D[t]??0)})}}}}}}
 // one breakable ship. HALF = half length of the models. set(level) swaps the shapes; chunk(level) = the two pieces that just came off
 const HALF=55,len=l=>HALF*(1-STEP*l);
 function body(grp){const parts=[];let done=0,lev=0;
  const scan=()=>{if(done)return;done=1;const save=[grp.position.clone(),grp.quaternion.clone(),grp.scale.clone()];grp.position.set(0,0,0);grp.quaternion.identity();grp.scale.set(1,1,1);grp.updateMatrixWorld(true);const I=grp.matrixWorld.clone().invert();
   grp.traverse(o=>{if(!o.isMesh)return;const M=I.clone().multiply(o.matrixWorld);if(o.isInstancedMesh)parts.push({o,M,im:o.instanceMatrix.array.slice()});else if(o.geometry?.attributes?.position)parts.push({o,M,g:o.geometry,cut:[]})});
   grp.position.copy(save[0]);grp.quaternion.copy(save[1]);grp.scale.copy(save[2]);grp.updateMatrixWorld(true)};
  const cut=l=>{if(parts.some(q=>q.g&&!q.cut[l])){const sect={},made=parts.map(q=>q.g?slab(q.o,q.g,q.M,-len(l),len(l),q.o.material.isMeshBasicMaterial&&parts.length>1?null:sect):null);
    let big=-1;parts.forEach((q,i)=>{if(q.g&&q.g.attributes.color&&(big<0||q.g.attributes.position.count>parts[big].g.attributes.position.count)&&!(q.o.material.isMeshBasicMaterial&&parts.length>1))big=i});
    if(big>=0){const S=made[big],n=S.out[0].length/S.A[0].itemSize;caps(S,parts[big].M,sect,len(l));const m=S.out[0].length/S.A[0].itemSize-n;if(S.groups.length)S.groups[S.groups.length-1][1]+=m;S.more=m}
    parts.forEach((q,i)=>{if(q.g){q.cut[l]=made[i].geo();whole.set(q.cut[l],q.g)}})}};
  return {get level(){return lev},set(l){if(l===lev)return;scan();if(l)cut(l);lev=l;
    for(const q of parts)if(q.g){const g=l?q.cut[l]:q.g;if(q.o.geometry!==g){q.o.geometry.dispose();q.o.geometry=g}}else{const a=q.o.instanceMatrix.array,e=q.M.elements;for(let i=0;i<a.length;i+=16){const X=e[0]*q.im[i+12]+e[4]*q.im[i+13]+e[8]*q.im[i+14]+e[12],k=l&&Math.abs(X)>len(l)?0:1;for(let j=0;j<11;j++)a[i+j]=q.im[i+j]*k}q.o.instanceMatrix.needsUpdate=true}},
   chunk(l,sg){scan();const g=new THREE.Group(),mid=sg*(len(l)+len(l-1))/2,a=sg>0?len(l):-len(l-1)-(l<2?20:0),b=sg>0?len(l-1)+(l<2?20:0):-len(l),T=new THREE.Matrix4().makeTranslation(-mid,-8,0);
    for(const q of parts){if(!q.g)continue;const S=slab(q.o,q.g,q.M,a,b);if(!S.n)continue;const G=S.geo();G.applyMatrix4(T.clone().multiply(q.M));const m=new THREE.Mesh(G,q.o.material);m.castShadow=q.o.castShadow;g.add(m)}
    g.mid=mid;return g}}}

 // ---------- 3D: one per arena view. Spikes round every breaker (one shared draw), the broken ships, the pieces that fly away ----------
 function vis({world,seats,PC,fl,N,PY,toW,BR,fx,eye,low}){
  const PER=9,NB=12,sp=new THREE.InstancedMesh(new THREE.ConeGeometry(2.1,11,3),new THREE.MeshBasicMaterial(),PER*NB),dm=new THREE.Object3D(),d=new THREE.Vector3(),n=new THREE.Vector3(),U=new THREE.Vector3(),V=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),HOT=new THREE.Color(0xf58a3a),DARK=new THREE.Color(0x9a3216),INK=new THREE.Color(0xf4f0e6);
  sp.frustumCulled=false;sp.visible=false;for(let i=0;i<PER*NB;i++)sp.setColorAt(i,i%PER%2?DARK:HOT);world.add(sp);
  const ships=[],bits=[],calm=()=>window.PLUS_A11Y?.rm||VFX.reduced?.();let T=0,em=0,room0=null,rnd=Math.random;
  const drop=o=>{o.p.remove(o.g);o.g.traverse(q=>q.geometry?.dispose())};
  return {
   ship:i=>ships[i]??=body(seats[i].ship),
   fx(e){const [k,x,y,s]=e,c=PC[s]||INK;
    if(k==='bkp'){fx.burst('shard',x,y,14,{n:low?8:18,col:c,col2:0x24262f,speed:230,up:210});fx.burst('spark',x,y,14,{n:14,col:0xffb060,col2:INK,speed:260,up:120,size:.8});fx.burst('smoke',x,y,12,{n:4,col:0x55504c,col2:0x77726c,size:.8,alpha:.3});fx.ring(x,y,70,{col:HOT,life:.35,alpha:.55})}
    else if(k==='bkd'){fx.ring(x,y,95,{col:c,life:.45,alpha:.8,width:1.4});fx.burst('glint',x,y,14,{n:8,col:c,col2:INK,up:140});fx.burst('ember',x,y,12,{n:14,col:0xffa050,col2:0xffd8a0})}
    else if(k==='bkr'){const p=room.P[s];if(p)for(const q of [-1,1]){const [a,b]=toW(s,p.u+q*width(p),PY);fx.burst('glint',a,b,12,{n:4,col:c,col2:INK,up:90})}}},
   draw(dt,off,SB){T+=dt;const r=room;if(r!==room0){room0=r;for(const o of bits)drop(o);bits.length=0;ships.forEach(q=>q&&(q.fresh=1))}
    // ships: a new break sends the two end pieces flying, in the space of that side of the arena (x along the goal line)
    for(let i=0;i<N;i++){const p=r.P[i],l=p.lives>0?p.brk||0:0;if(!l&&!ships[i])continue;const q=this.ship(i);if(q.level===l)continue;
     if(l>q.level&&!q.fresh&&!off){const k=width(p)/(1-STEP*l)/55;for(const sg of [-1,1]){const g=q.chunk(l,sg);g.scale.x=k;g.position.set(p.u+g.mid*k,fl(p.u,PY)+11,PY);seats[i].g.add(g);bits.push({g,p:seats[i].g,t:0,k,v:[sg*(80+rnd()*70)+(p.vu||0)*.3,150+rnd()*70,-30-rnd()*70],w:[rnd()*8-4,rnd()*6-3,-sg*(4+rnd()*5)],s:i})}}
     q.set(l);q.fresh=0}
    for(let i=bits.length-1;i>=0;i--){const o=bits[i],g=o.g,P=g.position;o.t+=dt;if(o.t>2.1||off){drop(o);bits.splice(i,1);continue}o.v[1]-=460*dt;P.x+=o.v[0]*dt;P.y+=o.v[1]*dt;P.z+=o.v[2]*dt;const f=fl(P.x,P.z)+5;
     if(P.y<f&&o.v[1]<0){P.y=f;o.v[1]*=-.38;o.v[0]*=.6;o.v[2]*=.6;for(let j=0;j<3;j++)o.w[j]*=.5}
     if(!calm()){g.rotation.x+=o.w[0]*dt;g.rotation.y+=o.w[1]*dt;g.rotation.z+=o.w[2]*dt}const z=o.t>1.6?Math.max(.001,1-(o.t-1.6)/.5):1;g.scale.set(o.k*z,z,z)}
    // breakers: a jagged ring that always shows you its full face
    let m=0;const E=eye(),D=off?[]:SB||r.balls;for(const b of D){if(m>=NB||!live(b)||b.z>0||LOADOUT.hid(b)||MEV.hidden(r,b.x,b.y))continue;const k=(BALL_TYPES[b.t]?.r||10)/10,h=fl(b.x,b.y)+BR*k;n.set(E.x-b.x,E.y-h,E.z-b.y).normalize();U.crossVectors(Y,n).normalize();if(!(U.lengthSq()>.5))U.set(1,0,0);V.crossVectors(n,U);
     const fade=Math.min(1,b.hot/.3),spin=calm()?0:-T*2.4;
     for(let j=0;j<PER;j++){const a=j/PER*tau+spin+(j%3)*.12,z=(.75+.5*((j*5)%4)/3)*(.9+.1*Math.sin(T*9+j*2))*fade;d.copy(U).multiplyScalar(Math.cos(a)).addScaledVector(V,Math.sin(a));dm.position.set(b.x,h,b.y).addScaledVector(d,BR*k*1.25+4*z);d.multiplyScalar(.8).addScaledVector(U,Math.sin(a)*.6).addScaledVector(V,-Math.cos(a)*.6);dm.quaternion.setFromUnitVectors(Y,d);dm.scale.set(.95*fade+.001,z+.001,.95*fade+.001);dm.updateMatrix();sp.setMatrixAt(m*PER+j,dm.matrix)}
     m++;if(dt>0&&(em-=dt)<=0){em=.06;fx.burst('ember',b.x,b.y,10,{n:1,col:0xff9040,col2:0xffd090,speed:20,up:40})}}
    sp.count=m*PER;sp.visible=m>0;if(m)sp.instanceMatrix.needsUpdate=true}}}

 // ---------- HUD: your ship as a row of blocks, lost ones empty, the next one filling up. Only there while something is missing ----------
 function sign(q,x,y,w,h,p){const n=12,g=1.5,b=(w-g*(n-1))/n,l=p.brk||0,f=Math.max(0,Math.min(1,1-(p.brt||0)/BACK));
  for(let i=0;i<n;i++){const e=Math.min(i,n-1-i),X=x+i*(b+g),t=e<2?h*.14:0,H=h-t,gone=e<l;if(gone){q.fillStyle='#ffffff1c';q.fillRect(X,y+t,b,H);q.strokeStyle=UI.warn;q.lineWidth=1;q.strokeRect(X+.5,y+t+.5,b-1,H-1);if(e===l-1){q.globalAlpha*=.6;q.fillStyle=C[0];q.fillRect(X,y+h-H*f,b,H*f);q.globalAlpha/=.6}}
   else{q.fillStyle=C[0];q.fillRect(X,y+t,b,H);q.fillStyle='#ffffff40';q.fillRect(X,y+t,b,1.5)}}}
 function hud(m){const p=room.P[0];if(!m||!playing||!(p.brk>0)||!(p.lives>0))return;const Z=HUDZ,w=Math.round(104*Z),h=Math.round(34*Z);let x=m.x+m.w+8,y=m.y+(m.h-h)/2;if(x+w>W-4){x=m.x+m.w-w;y=m.y-h-22*Z}
  hplate(x,y,w,h,UI.warn+'88');hcap('SHIP',x+9*Z,y+10*Z,UI.mute,'left',9);hcap('-'+R(p.brk*STEP*100)+'%',x+w-9*Z,y+10*Z,UI.warn,'right',9);sign(g,x+9*Z,y+18*Z,w-18*Z,9*Z,p)}
 // a breaker is on its way to you: say so the first few times
 let told=0,tm=null;
 function warn(){if(!playing||Net.spec||room.ph!=='play')return;if(tm!==room.P[0]){tm=room.P[0];told=0}if(told>=3||clock<until)return;const c=room.c,p=tm;if(!(p.lives>0)||MEV.isGun(room,0))return;
  for(const b of room.balls){if(b.z>0||!foe(room,0,b)||LOADOUT.hid(b)||b.vy<60)continue;const t=(c.PY-b.y)/b.vy;if(t>0&&t<1.1&&Math.abs(b.x+b.vx*t)<c.G){told++;const k=isTouch()?'':LOADOUT.key('fire');note='BREAKER BALL · PULSE IT'+(k?' · '+k:'');until=clock+1.1;return}}}
 setTimeout(()=>{
  const N=(x,s,k=1)=>({pan:auPanX(x),v:(s===0?1:.45)*k});
  EV_SFX.bks=(x,s)=>{const {pan,v}=N(x,s);auVoice({w:'metal',a:.002,d:.22,v:.014*v,bp:1900,q:3,pan});auVoice({w:'noise',a:.01,d:.3,v:.03*v,bp:2600,bp2:700,gl:.26,pan})};
  // wood and plate giving way: two dry cracks, a low knock, small pieces landing
  EV_SFX.bkp=(x,s)=>{const {pan,v}=N(x,s);[0,.045].forEach((at,j)=>auVoice({w:'noise',a:.001,at,d:.05+j*.05,v:(.1-.03*j)*v,bp:1500-j*600,pan,must:1}));auVoice({w:'sine',f:150,f2:52,gl:.12,d:.26,v:.17*v,pan,must:1});auVoice({w:'metal',at:.02,d:.3,v:.014*v,bp:900,q:3,rate:.6,pan,rv:.3});
   [.3,.42,.5,.71].forEach((at,j)=>auVoice({w:'noise',a:.001,at,d:.035,v:(.03-.005*j)*v,bp:1000+j*320,pan}));if(s===0)auSay('BROKEN',{at:.25,force:1})};
  EV_SFX.bkd=(x,s)=>{const {pan,v}=N(x,s);auVoice({w:'metal',a:.001,d:.4,v:.02*v,bp:2400,q:4,pan,rv:.4,must:1});[76,83].forEach((m,j)=>auVoice({w:'tri',f:auMtof(m),at:.02+j*.07,d:.3,v:.04*v,pan,rv:.4,must:1}));if(s===0)auSay('DEFENDED',{at:.12,force:1})};
  EV_SFX.bkr=(x,s)=>{const {pan,v}=N(x,s,.8);[0,.09].forEach((at,j)=>auVoice({w:'sine',f:330+j*110,at,d:.07,v:.05*v,pan}));auVoice({w:'noise',at:.09,d:.03,v:.03*v,bp:2200,pan})};
  for(const k of ['bkp','bkd'])AU_OWN.add(k);
  const ev0=rulesEvents;rulesEvents=function(){warn();for(const e of room.ev){const [k,x,y,s]=e;if(k==='bkp'){if(s===0&&playing){note='SHIP BROKEN · PULSE TO DEFEND';until=clock+2.2}else rulesPop(x,y,'BROKEN',e[5]===0?C[0]:C[s],e[5]===0)}
    else if(k==='bkd')rulesPop(x,y,'DEFENDED +'+e[4],C[s],s===0)}return ev0()}},0);
 return {MAX,STEP,BACK,live,foe,arm,pushed,block,reset,tick,think,body,vis,hud,sign,whole:g=>whole.get(g)||g,
  pack:p=>p.brk>0?p.brk*100+Math.ceil(p.brt||0):0,unpack(p,v){v=+v||0;p.brk=Math.min(MAX,Math.floor(v/100));p.brt=v%100}}
})();
