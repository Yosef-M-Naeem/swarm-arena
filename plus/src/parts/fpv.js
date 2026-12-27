// ===== First-person view: you sit inside your ship. FPV owns the look angles, the eye position, looking/aiming input and the 2D helpers. =====
// yaw > 0 = right, pitch > 0 = up. Seat 0 is at the bottom of the arena, so seat-local and world coordinates are the same for the player.
const FPV=(()=>{
 const YMAX=1.75,PUP=.8,DOWN=.5,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t);
 // The seat for the "view height" setting: high = eye above the floor, REST = where you look when sitting still. The higher you sit the more you look down,
 // so your ship always lies right above the dashboard (which is built around REST) and the far goals stay in the picture.
 const far=()=>62*Math.max(0,(cfg.fpHigh??35)-35)/65; // from high up the seat also moves back, or the dashboard would cover the ship
 const seat=back=>{const k=(cfg.fpHigh??35)/100,h=Math.min(100,cfg.fpFov||74)*Math.PI/360,dash=Math.atan(.56*Math.tan(h));
  const lim=Math.max(.06,Math.atan(Math.tan(h)*(.9-2*Math.ceil((hud.btm||66)/22)*22/H))); // look down no further than this: the far goals and their names stay below the top panel
  const high=Math.min(36+84*k**1.15+(back-far()-50)*(.62-.3*k),15+Math.tan(Math.min(1.3,lim+dash-.05))*(back+17)),f=Math.atan((high-15)/(back+17)),r=Math.atan((high-15)/(back-17));
  return {high,rest:-cl(f+.03+(r-f)*k*.8-dash,.04,lim)}};
 const F={REST:-.2,high:56,seatH:56,back:50,lift:0,lv:0,cab:0,yaw:0,pitch:-.2,padY:0,u:0,vy:0,roll:0,fov:74,markY:.69,was:false,eye:[0,60,520],lx:null,ly:null,
  want:()=>VFX.opt.cam==='first',
  // live = the picture is first person right now (knocked out, watching online, menu, photo mode and couch 2P use the arena camera)
  on:()=>F.want()&&playing&&!!view&&couchSeat==null&&!Net.spec&&!VFX.photoOn&&room.P[0].lives>0&&!room.P[0].disabled,
  // key reminder above the hood at the start and whenever the view is switched on; it leaves as soon as you have moved and looked around
  teach:null,
  tip(){if(!F.on())return;const L=a=>(CTL.binds()[a]||[]).filter(Boolean).map(CTL.label)[0]||'',l=L('left'),r=L('right'),v=L('camMode'),pad=CTL.scheme==='pad',touch=isTouch(),mouse=F.mouseSteers();
   const mv=touch?'THUMB STICK MOVES':pad?'LEFT STICK MOVES':mouse?'MOUSE MOVES YOUR SHIP':l&&r?l+' '+r+' MOVE YOUR SHIP':'';
   const lk=touch?'DRAG THE '+(INP.left?'LEFT':'RIGHT')+' SIDE TO LOOK':pad?'RIGHT STICK LOOKS':mouse?'HOLD '+L('mag')+' TO AIM':CTL.pointer()?'MOUSE LOOKS':L('aimL')+' '+L('aimR')+' LOOK';
   const bo=touch?'':(!pad&&!mouse&&INP.dash?'TAP TWICE':L('boost'))+' = BOOST';
   F.teach={t:clock+(F.learned?4:14),a:mv,b:[lk,bo,!touch&&v?v+' = VIEW':''].filter(Boolean).join(' · '),u:room.P[0].u,moved:0}},
  reset(){F.REST=seat(F.back).rest;F.yaw=0;F.pitch=F.REST;F.lift=F.lv=F.padY=0;F.seat=0;F.u=room.P[0].u;F.roll=0;F.lx=null},
  turn(dx,dy){F.yaw=Math.max(-YMAX,Math.min(YMAX,F.yaw+dx));const lo=F.REST-DOWN,q=dy>0?F.pitch-lo:PUP-F.pitch;F.pitch=cl(F.pitch-dy*Math.min(1,.12+q*6),lo,PUP)}, // the last bit goes softly,
  mouseSteers:()=>CTL.scheme==='mouse'&&!isTouch(),
  // mouse / touch: movement turns your head. In the "Mouse only" scheme it slides the ship while the magnet is off (your head only leans along and
  // comes back, so you never end up at the far end staring at the wall) and turns your head while the magnet is held.
  pointer(e){let mx,my;
   if(LOCK.on()){mx=e.movementX||0;my=e.movementY||0;F.lx=null;if(!(performance.now()>LOCK.live)||Math.abs(mx)>250||Math.abs(my)>250)return}
   else{if(e.pointerType==='mouse'&&e.target!==cv&&e.target.closest?.('dialog,button,input,select')){F.lx=null;return}
    if(e.pointerType==='touch'){if(e.type!=='pointermove'){F.pid=e.pointerId;F.lx=e.clientX;F.ly=e.clientY;return}if(e.pointerId!==F.pid)return} // the newest finger looks; two fingers must not pull the view between them
    mx=F.lx==null?0:e.clientX-F.lx;my=F.lx==null?0:e.clientY-F.ly;F.lx=e.clientX;F.ly=e.clientY}
   if(e.pointerType==='mouse'&&!CTL.pointer())return;
   const k=(e.pointerType==='touch'?.0055:.0021)*INP.sens*(cfg.fpSens||1),st=e.pointerType==='mouse'&&F.mouseSteers()&&!holding();if(my)F.padY=0;F.turn(mx*k*(st?.3:1),my*k);
   if(st)target=Math.max(-1,Math.min(1,target+mx*k*1.5))},
  // sticks and aim keys turn the view too; called once per frame from input()
  look(dt,gp,keysX){const dz=Math.max(.16,INP.dz),cv=v=>Math.abs(v)<dz?0:Math.sign(v)*((Math.abs(v)-dz)/(1-dz))**1.6,s=cfg.fpSens||1;
   const x=cv(gp?.axes[2]||0)*2.9+keysX*1.7,y=cv(gp?.axes[3]||0)*1.7;if(x||y)F.turn(x*dt*s,y*dt*s);
   // controller: let go of the stick and your head slowly comes back to its normal height (the mouse stays where you put it)
   if(y)F.padY=.35;else if(F.padY>0&&(F.padY-=dt)<=0){F.padY=1e-6;F.pitch+=(F.REST-F.pitch)*(1-Math.exp(-dt*1.8));if(Math.abs(F.pitch-F.REST)<.004)F.padY=0}
  if(F.mouseSteers()&&!holding())F.yaw*=Math.exp(-dt*1.6)},
  // the shot leaves the ship but must land where the crosshair points: aim at the wall point the eye sees
  aim(p){const c=room.c,ya=Math.max(-1.45,Math.min(1.45,F.yaw)),dx=Math.sin(ya),dy=-Math.cos(ya),g=c.G-2;
   const x0=Math.max(-g,Math.min(g,p.u+dx*F.back/-dy)),[tx,ty]=Engine.rayHit(c,x0,c.PY-1,dx,dy);
   p.aim=Math.max(-1,Math.min(1,Math.atan2(tx-p.u,-(ty-c.PY+36))/1.48))}, // 36 = how far in front of the ship held balls sit
  // the sandstorm hides balls from everyone unless they are close (same distance as the arena view): hints must not give them away
  veiled:b=>LOADOUT.hid(b)||MEV.hidden(room,b.x,b.y)&&Math.hypot(b.x-room.P[0].u,b.y-room.c.PY)>=300,
  // balls that will cross your line, soonest first: {u, t, b}
  threats(){const c=room.c,o=[];for(const b of room.balls){if(b.z>40||b.cap>=0||b.vy<=30||b.y>=c.PY||F.veiled(b))continue;const [u,t]=Engine.arrive(c,b);if(t>1.5)continue;if(Math.abs(u)<c.G+10)o.push({u,t,b})}return o.sort((p,q)=>p.t-q.t)},
  threat:()=>F.threats()[0]||null,
  // 2D layer on top of the 3D picture: crosshair, landing marks, arrows to balls you cannot see
  hud(){const c=room.c,p=room.P[0],X=W/2,Y=H/2,hold=p.mag&&!p.pulse,rm=window.PLUS_A11Y?.rm,z=Math.min(1.5,Math.max(1,H/720));
   g.save();g.lineCap='round';
   // two passes: a dark rim first, so it reads on every ground
   const ln=(col,w,f)=>{for(const o of [1,0]){g.strokeStyle=o?'#05070d88':col;g.lineWidth=o?w+2.4:w;g.beginPath();f();g.stroke()}},tri=(x,y,dx,dy,n,col)=>{for(const o of [1,0]){const s=n*(o?1.28:1),k=o?n*.12:0;g.fillStyle=o?'#05070d99':col;g.beginPath();if(dy){g.moveTo(x,y+s*.55);g.lineTo(x-s*.72,y-s*.5-k);g.lineTo(x+s*.72,y-s*.5-k)}else{g.moveTo(x+dx*s*.55,y);g.lineTo(x-dx*(s*.5+k),y-s*.72);g.lineTo(x-dx*(s*.5+k),y+s*.72)}g.fill()}};
   const col=hold?C[0]:UI.ink,f=hold?Math.min(1,p.ch/charge(p)):0,r=(hold?13-5*f:9)*z;
   g.globalAlpha=hold?1:.85;disc(X,Y,2.7*z,'#05070d88');disc(X,Y,1.7*z,col);ln(col,1.8*z,()=>{for(const a of hold?[0,1,2,3]:[0,1,2]){const q=a*Math.PI/2,cx=Math.cos(q),sy=Math.sin(q);g.moveTo(X+cx*r,Y+sy*r);g.lineTo(X+cx*(r+5*z),Y+sy*(r+5*z))}});
   if(hold&&f>0)ln(f>=1?UI.acc:col,1.8*z,()=>g.arc(X,Y,r+9*z,-Math.PI/2,-Math.PI/2+tau*f));g.globalAlpha=1;
   // Where the next two balls will land. Covered: a green mark on the front edge of your ship, at the very spot. Not covered: the little scale
   // above the hood = the goal mouth, brackets = your ship, red arrow = the ball. Bring the arrow into the brackets; a double arrow means boost.
   const th=F.threats(),wd=width(p);
   if(th.length&&room.ph==='play'){const K=Math.min(190*z,W*.3)/(2*c.G),half=Math.max(11,wd*K),yy=H*F.markY,spd=cfg.move*c.SP*(1+p.m.speed)*magSlow(p,0),k=1-th[0].t/1.5;
    const list=th.slice(0,2).map((q,i)=>({off:q.u-p.u,t:q.t,i,u:q.u,safe:Math.abs(q.u-p.u)<wd}));
    if(list.some(q=>!q.safe)){g.globalAlpha=.85;ln(UI.ink,2*z,()=>{for(const s of [-1,1]){const x=X+s*half;g.moveTo(x-s*4*z,yy-8*z);g.lineTo(x,yy-8*z);g.lineTo(x,yy+8*z);g.lineTo(x-s*4*z,yy+8*z)}});
     for(const q of list.reverse()){const x=X+Math.sign(q.off)*(q.safe?Math.min(half-6*z,Math.abs(q.off)*K):half+7*z+(Math.abs(q.off)-wd)*K);
      if(q.i){g.globalAlpha=.6;disc(x,yy,3*z,UI.ink)}else if(!q.safe){const dd=Math.sign(q.off),far=Math.abs(q.off)-wd>spd*q.t;g.globalAlpha=.65+.35*k;tri(x+dd*6*z,yy,dd,0,14*z,UI.warn);if(far)tri(x+dd*17*z,yy,dd,0,14*z,UI.warn)}}}
    for(const q of list)if(q.safe){const [a,b]=view.project(q.u,c.PY-Engine.HD,view.height(q.u,c.PY-Engine.HD)+22);if(a>10&&a<W-10&&b>0&&b<H){g.globalAlpha=q.i?.45:.6+.4*k;tri(a,b-4,0,1,(q.i?10:15)*z,'#8fe0ab')}}
    g.globalAlpha=1}
   // key reminder: one line right under the top panel, above every name tag
   const T=F.teach;if(T){if(room.ph==='play'&&!paused){T.moved+=Math.abs(p.u-T.u)>.2?1:0;if(Math.abs(p.u-T.u)>90&&T.t>clock+1.5){F.learned=true;T.t=clock+1.5}}
    if(clock>T.t)F.teach=null;else{const all=[T.a,...T.b.split(' · ')].filter(Boolean),fit=W-24;let s=11,w;const wide=()=>all.reduce((a,t)=>a+capW(t,s)+18,14);while((w=wide())>fit&&s>7)s-=.5;const h=26*HUDZ,y=(W<=H?hud.evY||hud.btm:hud.btm)+7;g.globalAlpha=Math.min(1,(T.t-clock)*2);
     cached('teach',all+s,X-w/2,y,w,h,()=>{hplate(0,0,w,h);let x=16;all.forEach((t,i)=>{hcap(t,x,h/2,i?UI.ink:UI.acc,'left',s);x+=capW(t,s)+18;if(i<all.length-1)disc(x-9.5,h/2,1.4,UI.mute)})});g.globalAlpha=1}}
   // balls beside you that you cannot see: a soft arrow at the edge of the picture
   for(const b of room.balls){if(b.z>60||b.cap===0||b.vy<60||F.veiled(b))continue;const rel=Math.atan2(b.x-F.eye[0],-(b.y-F.eye[2]))-F.yaw,h=F.hf*.5*.94;if(Math.abs(rel)<h||Math.hypot(b.x-p.u,b.y-c.PY)>330)continue;
    const s=Math.sign(rel),x=s>0?W-22:22,y=Y+Math.min(H*.2,Math.max(-H*.2,(b.y-c.PY+165)*.6)),o=rm?0:Math.sin(clock*9)*2;ln(C[b.last]||UI.ink,3.4*z,()=>{for(const j of [0,8*z]){g.moveTo(x+s*(o-j-5*z),y-9*z);g.lineTo(x+s*(o-j+3*z),y);g.lineTo(x+s*(o-j-5*z),y+9*z)}})}
   g.restore()},
  // place the camera; called by the 3D view after its own camera work. Returns true while first person is live.
  camera(cam,dt,fl,shake,calm,world){const p=room.P[0],c=room.c;
   // you sit in the ship: no lag between the eye and the paddle (guests get their own ship smoothed)
   if(Net.role==='client')F.u+=(p.u-F.u)*(Math.abs(p.u-F.u)>160?1:1-Math.exp(-dt*45));else F.u=p.u;
   // seat position: far enough back (and a bit higher) to see both ends of the paddle, whatever its width, your window or your field of view
   const base=cfg.fpFov||74,rest=W/H<1?Math.min(92,base+16):base,bk=Math.max(50,Math.min(W/H<1?112:118,width(p)/(.84*Math.tan(rest*Math.PI/360)*W/H)-17))+far();F.back+=(bk-F.back)*(F.seat?1-Math.exp(-dt*4):1);const S=seat(F.back);
   if(F.REST!==S.rest){F.pitch+=S.rest-F.REST;F.REST=S.rest}F.seatH+=(S.high-F.seatH)*(F.seat?1-Math.exp(-dt*6):1);F.seat=1;
   // look down and you rise above your ship, look up and you sink a little (a smooth crane, never faster than your eyes can follow)
   const o=F.pitch-F.REST,to=calm?0:o<0?44*ease(cl(-o/DOWN,0,1)):-Math.min(14,F.seatH-32)*ease(cl(o/.6,0,1)),n=Math.ceil(dt/.01);
   for(let i=0,h=dt/n;i<n;i++){F.lv+=(49*(to-F.lift)-14*F.lv)*h;F.lift+=F.lv*h}F.high=F.seatH+F.lift;
   F.cab+=(Math.min(0,o)*.9*Math.max(0,Math.cos(F.yaw))-F.cab)*(1-Math.exp(-dt*16)); // the dashboard tips along, so it never covers the ship you are looking at

   const v=(p.vu||0)/Math.max(1,cfg.boost);
   F.roll+=((calm?0:-Math.max(-1,Math.min(1,v))*.02)-F.roll)*Math.min(1,dt*5);
   const want=base+(!calm&&p.fast&&Math.abs(v)>.3?2.5:0);F.fov+=(want-F.fov)*Math.min(1,dt*6);
   const e=F.eye;e[0]=F.u;e[1]=fl(F.u,c.PY)+F.high;e[2]=c.PY+F.back;
   cam.fov=W/H<1?Math.min(92,F.fov+16):F.fov;cam.aspect=W/H;cam.near=3;cam.updateProjectionMatrix();F.hf=2*Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect);
   F.markY=cl(.45+.5*Math.tan(Math.min(1.4,Math.atan((F.high-15)/(F.back+17))+F.pitch))/Math.tan(cam.fov*Math.PI/360),.57,.71); // the landing scale floats just in front of the ship
  
   cam.up.set(0,1,0);cam.rotation.order='YXZ';
   const q=shake>0?shake*.012:0;cam.rotation.set(F.pitch+(Math.random()-.5)*q,-F.yaw+(Math.random()-.5)*q,0);
   world.updateWorldMatrix(true,false); // the ship leans, your head turns inside it, and a tilting arena carries both
   cam.quaternion.premultiply(Q.setFromAxisAngle(ZA,F.roll)).premultiply(world.quaternion);cam.position.set(e[0],e[1],e[2]).applyMatrix4(world.matrixWorld);cam.updateMatrixWorld();return true}};
 const Q=new THREE.Quaternion(),ZA=new THREE.Vector3(0,0,1);
 return F})();
setTimeout(()=>{const b=$('viewSeg');for(const e of b.children){e.onclick=()=>VFX.set('cam',e.dataset.v);e.classList.toggle('on',(e.dataset.v==='first')===FPV.want())}},0);
