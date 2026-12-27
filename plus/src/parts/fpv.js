// ===== First-person view: you sit inside your ship. FPV owns the look angles, the eye position, looking/aiming input and the 2D helpers. =====
// yaw > 0 = right, pitch > 0 = up. Seat 0 is at the bottom of the arena, so seat-local and world coordinates are the same for the player.
const FPV=(()=>{
 const YMAX=1.75,PUP=.85,PDN=-.42,REST=-.17; // REST = where you look when sitting still; the dashboard is built around it
 const F={REST,high:53,back:50,yaw:0,pitch:REST,u:0,vy:0,roll:0,fov:74,was:false,eye:[0,60,520],lx:null,ly:null,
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
  reset(){F.yaw=0;F.pitch=REST;F.seat=0;F.u=room.P[0].u;F.roll=0;F.lx=null},
  turn(dx,dy){F.yaw=Math.max(-YMAX,Math.min(YMAX,F.yaw+dx));F.pitch=Math.max(PDN,Math.min(PUP,F.pitch-dy))},
  mouseSteers:()=>CTL.scheme==='mouse'&&!isTouch(),
  // mouse / touch: movement turns your head. In the "Mouse only" scheme it slides the ship while the magnet is off (your head only leans along and
  // comes back, so you never end up at the far end staring at the wall) and turns your head while the magnet is held.
  pointer(e){let mx,my;
   if(LOCK.on()){mx=e.movementX||0;my=e.movementY||0;F.lx=null;if(!(performance.now()>LOCK.live)||Math.abs(mx)>250||Math.abs(my)>250)return}
   else{if(e.pointerType==='mouse'&&e.target!==cv&&e.target.closest?.('dialog,button,input,select')){F.lx=null;return}
    if(e.pointerType==='touch'){if(e.type!=='pointermove'){F.pid=e.pointerId;F.lx=e.clientX;F.ly=e.clientY;return}if(e.pointerId!==F.pid)return} // the newest finger looks; two fingers must not pull the view between them
    mx=F.lx==null?0:e.clientX-F.lx;my=F.lx==null?0:e.clientY-F.ly;F.lx=e.clientX;F.ly=e.clientY}
   if(e.pointerType==='mouse'&&!CTL.pointer())return;
   const k=(e.pointerType==='touch'?.0055:.0021)*INP.sens*(cfg.fpSens||1),st=e.pointerType==='mouse'&&F.mouseSteers()&&!holding();F.turn(mx*k*(st?.3:1),my*k);
   if(st)target=Math.max(-1,Math.min(1,target+mx*k*1.5))},
  // sticks and aim keys turn the view too; called once per frame from input()
  look(dt,gp,keysX){const dz=Math.max(.16,INP.dz),cv=v=>Math.abs(v)<dz?0:Math.sign(v)*((Math.abs(v)-dz)/(1-dz))**1.6,s=cfg.fpSens||1;
   const x=cv(gp?.axes[2]||0)*2.9+keysX*1.7,y=cv(gp?.axes[3]||0)*1.7;if(x||y)F.turn(x*dt*s,y*dt*s);if(F.mouseSteers()&&!holding())F.yaw*=Math.exp(-dt*1.6)},
  // the shot leaves the ship but must land where the crosshair points: aim at the wall point the eye sees
  aim(p){const c=room.c,ya=Math.max(-1.45,Math.min(1.45,F.yaw)),dx=Math.sin(ya),dy=-Math.cos(ya),g=c.G-2;
   const x0=Math.max(-g,Math.min(g,p.u+dx*F.back/-dy)),[tx,ty]=Engine.rayHit(c,x0,c.PY-1,dx,dy);
   p.aim=Math.max(-1,Math.min(1,Math.atan2(tx-p.u,-(ty-c.PY))/1.48))},
  // the sandstorm hides balls from everyone unless they are close (same distance as the arena view): hints must not give them away
  veiled:b=>LOADOUT.hid(b)||MEV.hidden(room,b.x,b.y)&&Math.hypot(b.x-room.P[0].u,b.y-room.c.PY)>=300,
  // balls that will cross your line, soonest first: {u, t, b}
  threats(){const c=room.c,o=[];for(const b of room.balls){if(b.z>40||b.cap>=0||b.vy<=30||b.y>=c.PY||F.veiled(b))continue;const t=(c.PY-b.y)/b.vy;if(t>1.5)continue;const u=b.x+b.vx*t;if(Math.abs(u)<c.G+10)o.push({u,t,b})}return o.sort((p,q)=>p.t-q.t)},
  threat:()=>F.threats()[0]||null,
  // 2D layer on top of the 3D picture: crosshair, landing marks, arrows to balls you cannot see
  hud(){const c=room.c,p=room.P[0],X=W/2,Y=H/2,s=W<520?1:1.25,hold=p.mag&&!p.pulse;
   g.save();g.lineWidth=1;
   const dot=(x,y,w,h,col)=>{g.fillStyle='#05060baa';g.fillRect(Math.round(x-w/2)-1,Math.round(y-h/2)-1,w+2,h+2);g.fillStyle=col;g.fillRect(Math.round(x-w/2),Math.round(y-h/2),w,h)};
   const col=hold?C[0]:UI.ink,r=hold?7+7*(1-Math.min(1,p.ch/charge(p))):9;
   dot(X,Y,3,3,col);dot(X-r-4,Y,8,2,col);dot(X+r+4,Y,8,2,col);dot(X,Y+r+4,2,8,col);if(hold)dot(X,Y-r-4,2,8,col);
   // Where the next two balls will land. Covered: a green mark on the front edge of your ship, at the very spot. Not covered: the little scale
   // above the hood = the goal mouth, brackets = your ship, red arrow = the ball. Bring the arrow into the brackets; a double arrow means boost.
   const th=F.threats(),wd=width(p);
   if(th.length&&room.ph==='play'){const K=Math.min(190,W*.3)/(2*c.G),half=Math.max(9,wd*K),yy=Math.round(H*.69),spd=cfg.move*c.SP*(1+p.m.speed)*magSlow(p,0),k=1-th[0].t/1.5;
    const tri=(x,y,dx,dy,n,cl)=>{for(const o of [1,0]){g.fillStyle=o?'#05060bcc':cl;for(let j=0;j<n;j++){const l=(j*2+1)*2;if(dy)g.fillRect(Math.round(x-l/2)-o,Math.round(y-j*2)-o,l+2*o,2+2*o);else g.fillRect(Math.round(x-dx*j*2)-o,Math.round(y-l/2)-o,2+2*o,l+2*o)}}};
    const list=th.slice(0,2).map((q,i)=>({off:q.u-p.u,t:q.t,i,u:q.u,safe:Math.abs(q.u-p.u)<wd}));
    if(list.some(q=>!q.safe)){g.globalAlpha=.7;for(const s of [-1,1]){dot(X+s*half,yy,2,14,UI.ink);dot(X+s*(half-3),yy-6,4,2,UI.ink);dot(X+s*(half-3),yy+6,4,2,UI.ink)}
     for(const q of list.reverse()){const x=X+Math.sign(q.off)*(q.safe?Math.min(half-5,Math.abs(q.off)*K):half+6+(Math.abs(q.off)-wd)*K);
      if(q.i){g.globalAlpha=.55;dot(x,yy,4,4,UI.ink)}else if(!q.safe){const dd=Math.sign(q.off),far=Math.abs(q.off)-wd>spd*q.t;g.globalAlpha=.6+.4*k;tri(x+dd*8,yy,dd,0,5,UI.warn);if(far)tri(x+dd*17,yy,dd,0,5,UI.warn)}}}
    for(const q of list)if(q.safe){const [a,b]=view.project(q.u,c.PY-8,view.height(q.u,c.PY-8)+21);if(a>10&&a<W-10&&b>0&&b<H){g.globalAlpha=q.i?.4:.55+.45*k;tri(a,b-4,0,1,q.i?4:6,'#8fd6a8')}}
    g.globalAlpha=1}
   const T=F.teach;if(T){if(room.ph==='play'&&!paused){T.moved+=Math.abs(p.u-T.u)>.2?1:0;if(Math.abs(p.u-T.u)>90&&T.t>clock+1.5){F.learned=true;T.t=clock+1.5}}
    if(clock>T.t)F.teach=null;else{g.globalAlpha=Math.min(1,(T.t-clock)*2);const y=Math.round(H*(W>H?.285:.355)),z=W<520?1.5:2;if(T.a)ptext(T.a,X,y,z,UI.ink);const w=capW(T.b,W<520?9:11)+18;g.fillStyle='#07080ecc';g.fillRect(Math.round(X-w/2),y+14,Math.round(w),20);hcap(T.b,X,y+24,UI.acc,'center',W<520?9:11);g.globalAlpha=1}}
   for(const b of room.balls){if(b.z>60||b.cap===0||b.vy<60||F.veiled(b))continue;const rel=Math.atan2(b.x-F.eye[0],-(b.y-F.eye[2]))-F.yaw,h=F.hf*.5*.94;if(Math.abs(rel)<h||Math.hypot(b.x-p.u,b.y-c.PY)>330)continue;
    const d=Math.sign(rel),x=d>0?W-20:20,y=Y+Math.min(H*.2,Math.max(-H*.2,(b.y-c.PY+165)*.6));g.fillStyle=C[b.last]||UI.ink;g.globalAlpha=.85;for(let j=0;j<5;j++)g.fillRect(Math.round(x+d*(j*3-6)),Math.round(y-(4-j)*3-1),3,(4-j)*6+3)}
   g.restore()},
  // place the camera; called by the 3D view after its own camera work. Returns true while first person is live.
  camera(cam,dt,fl,shake,calm,world){const p=room.P[0],c=room.c;
   // you sit in the ship: no lag between the eye and the paddle (guests get their own ship smoothed)
   if(Net.role==='client')F.u+=(p.u-F.u)*(Math.abs(p.u-F.u)>160?1:1-Math.exp(-dt*45));else F.u=p.u;
   // seat position: far enough back (and a bit higher) to see both ends of the paddle, whatever its width, your window or your field of view
   const base=cfg.fpFov||74,rest=W/H<1?Math.min(92,base+16):base,bk=Math.max(50,Math.min(W/H<1?112:118,width(p)/(.84*Math.tan(rest*Math.PI/360)*W/H)-8));F.back+=(bk-F.back)*(F.seat?1-Math.exp(-dt*4):1);F.seat=1;F.high=53+(F.back-50)*.62;
   const v=(p.vu||0)/Math.max(1,cfg.boost);
   F.roll+=((calm?0:-Math.max(-1,Math.min(1,v))*.02)-F.roll)*Math.min(1,dt*5);
   const want=base+(!calm&&p.fast&&Math.abs(v)>.3?2.5:0);F.fov+=(want-F.fov)*Math.min(1,dt*6);
   const e=F.eye;e[0]=F.u;e[1]=fl(F.u,c.PY)+F.high;e[2]=c.PY+F.back;
   cam.fov=W/H<1?Math.min(92,F.fov+16):F.fov;cam.aspect=W/H;cam.near=3;cam.updateProjectionMatrix();F.hf=2*Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect);
   cam.up.set(0,1,0);cam.rotation.order='YXZ';
   const q=shake>0?shake*.012:0;cam.rotation.set(F.pitch+(Math.random()-.5)*q,-F.yaw+(Math.random()-.5)*q,0);
   world.updateWorldMatrix(true,false); // the ship leans, your head turns inside it, and a tilting arena carries both
   cam.quaternion.premultiply(Q.setFromAxisAngle(ZA,F.roll)).premultiply(world.quaternion);cam.position.set(e[0],e[1],e[2]).applyMatrix4(world.matrixWorld);cam.updateMatrixWorld();return true}};
 const Q=new THREE.Quaternion(),ZA=new THREE.Vector3(0,0,1);
 return F})();
setTimeout(()=>{const b=$('viewSeg');for(const e of b.children){e.onclick=()=>VFX.set('cam',e.dataset.v);e.classList.toggle('on',(e.dataset.v==='first')===FPV.want())}},0);
