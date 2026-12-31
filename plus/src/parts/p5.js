
function paintField(){
 if(view)return aimName(); // tethers, shots and the aim line are 3D ribbons in fx.js
 const PY=room.c.PY;
 // magnet tether: one thin dotted line from paddle to each captured ball (2D fallback without WebGL)
 for(let i=0;i<room.P.length;i++){
  const p=room.P[i];if(!p.mag||!p.lives)continue;
  const sn=room.c.sn[i],cs=room.c.cs[i],x=p.u*cs-PY*sn,y=p.u*sn+PY*cs;
  const [a,b]=fieldPoint(x,y,17);g.fillStyle=C[i];g.globalAlpha=.55;
  for(let q of room.balls)if(q.cap===i){
   const [u,v]=fieldPoint(q.x,q.y);if(FPV.was)continue;const n=Math.max(2,Math.floor(Math.hypot(u-a,v-b)/7));
   g.beginPath();for(let k=1;k<n;k++){const f=k/n,X=a+(u-a)*f,Y=b+(v-b)*f;g.moveTo(X+1.1,Y);g.arc(X,Y,1.1,0,tau)}g.fill()
  }
 }
 g.globalAlpha=1;
 for(let q of room.balls)if(q.bolt>0){
  let [x,y]=fieldPoint(q.x,q.y),[a,b]=fieldPoint(...(q.trail?.slice(-3)[0]?.slice(0,2)||[q.x,q.y]));if(Math.min(x,a)<-9e3)continue; // one end hidden (first person): no streak to the screen corner
  g.globalAlpha=Math.min(1,q.bolt*7)*.8;g.lineCap='round';line(a,b,x,y,'#f0b44c',2.5)
 }
 g.globalAlpha=1;
 // Aim guide: a thin dotted beam to the goal it will reach, with the first bounce previewed faintly
 let hero=room.P[0];
 if((hero.mag&&!hero.pulse||MEV.isGun(room,0))&&hero.lives>0){
  let [x,y]=FPV.was?[hero.u,room.c.PY-36]:aimOrigin(hero),dx=sin(hero.aim*1.48),dy=-cos(hero.aim*1.48);
  for(let seg=0;seg<2;seg++){
   const [u,v,index]=Engine.rayHit(room.c,x,y,dx,dy);
   const lx=u*room.c.cs[index]+v*room.c.sn[index],valid=room.P[index].lives>0&&Math.abs(lx)<room.c.G;
   const c=valid?C[index]:'#d9d3c4',steps=Math.max(4,Math.floor(Math.hypot(u-x,v-y)/16));
   g.fillStyle=c;g.globalAlpha=seg?.35:.9;g.beginPath();
   for(let k=1;k<=steps;k++){const f=(k-(clock*1.5)%1)/steps;if(f<=0||f>1)continue;const [px,py]=fieldPoint(x+(u-x)*f,y+(v-y)*f,14),r=seg?1.1:1.7;if(px<-99)continue;g.moveTo(px+r,py);g.arc(px,py,r,0,tau)}g.fill();
   g.globalAlpha=1;
   const b=fieldPoint(u,v,14);
   if(valid){disc(b[0],b[1],8,null,'#05070d88',4);disc(b[0],b[1],8,null,c,2);disc(b[0],b[1],2.2,c);if(!FPV.was)ptext(names[index],b[0],b[1]-19,W<520?1.1:1.4,c,'center');break}
   const nx=-room.c.sn[index],ny=room.c.cs[index],dot=dx*nx+dy*ny;dx-=2*dot*nx;dy-=2*dot*ny;x=u-nx*2;y=v-ny*2;
  }
 }
 g.restore()
}
// 3D view: only the name of the goal the aim line reaches (the line itself is drawn by fx.js)
function aimName(){const h=room.P[0];hud.aim=-1;if(FPV.in||!(h.mag&&!h.pulse||MEV.isGun(room,0))||h.lives<=0)return;
 let [x,y]=aimOrigin(h),dx=sin(h.aim*1.48),dy=-cos(h.aim*1.48);const c=room.c;
 for(let i=0;i<2;i++){const [u,v,ix]=Engine.rayHit(c,x,y,dx,dy);if(room.P[ix].lives>0&&Math.abs(u*c.cs[ix]+v*c.sn[ix])<c.G){if(W<520){hud.aim=ix;return} /* little room: their name tag lights up instead */const b=fieldPoint(u,v,14);stext(names[ix],b[0],b[1]-20,W<520?1:1.5,C[ix]);return}
  const nx=-c.sn[ix],ny=c.cs[ix],q=dx*nx+dy*ny;dx-=2*q*nx;dy-=2*q*ny;x=u-nx*2;y=v-ny*2}}
function pixelRing(x,y,r,c,w){const n=Math.max(8,Math.floor(r/5));g.fillStyle=c;for(let i=0;i<n;i++){const a=i/n*tau;g.fillRect(Math.round(x+Math.cos(a)*r-w/2),Math.round(y+Math.sin(a)*r*squashFx-w/2),w,w)}}
let squashFx=.6;
const BUILT=document.createElement('div');BUILT.id='built';BUILT.hidden=true;BUILT.setAttribute('role','status');BUILT.textContent='Building the world…';document.body.append(BUILT);
function frame(now){
 syncFields();
 let rdt=Math.max(0,Math.min(.1,(now-last)/1000));last=now; // never below 0: a frame stamped before the world was built would hold the balls still for that long

 const built=!view||view.ready();if(BUILT.hidden!==built)BUILT.hidden=built;
 const run=(built||!!Net.role)&&!paused&&(!panel.open||Net.role==='host')&&!$('draft').open,guest=Net.role==='client'&&playing;
 if(guest){if(run)input(rdt);else room.P[0].fire=false;netClientTick(rdt);UIP.ev();events()}
 else if(run){
  if(playing&&!panel.open)input(rdt);
  acc+=rdt*TUTOR.slow; // below 1 only for moments of a lesson
  while(acc>=Engine.DT){Engine.step(room);acc-=Engine.DT;clock+=Engine.DT;
   for(let b of room.balls)if(!b.z){
    b.trail??=[];if(!b.trail.length||clock-b.trail.at(-1)[2]>=.01)b.trail.push([b.x,b.y,clock]);
    if(b.trail.length>MEV.trail(b))b.trail.shift()
   }
   if(room.ph==='over'||(playing&&room.ph==='inter'&&room.gate.has(0)&&room.timer<=.2))break}
  UIP.ev();events();
  if(playing&&room.ph==='inter'&&room.gate.has(0)&&room.timer<=.2){acc=0;draft()}
  if(playing&&room.ph==='over'){
   UIP.over();
   $('mode').textContent=room.win===0?'VICTORY':'ELIMINATED';$('desc').textContent='Round '+room.lv+'   /   '+room.P[0].score+' points';$('go').firstElementChild.textContent='PLAY AGAIN';
   netHostTick(0);if(Net.role==='host'){netPushSnap();for(const t of [120,350,800])setTimeout(()=>{if(Net.role==='host'&&!playing&&Net.mine.s)netSet({s:Net.mine.s})},t)}room.seats=room.seats.map(()=>null);mode(false);renderLobby()}
  if(!playing&&(room.ph==='over'||room.ph==='lobby'))Engine.startGame(room); // attract mode keeps the bots playing behind the menu
 }
 netHostTick(rdt);UIP.tick();ITEMS.tick(rdt);TUTOR.tick(run?rdt:0);
 if(document.hidden)return; // host tab in the background: keep the match running, skip the drawing
 now/=1000;
 let portrait=W/H<.9;
 cx=W*(playing||portrait?.5:.683);cy=H*(playing?.485:portrait?.34:.483);rot=playing||room.N===4?0:-.16;
 squash=sin(cfg.angle*tau/360);tilt=cos(cfg.angle*tau/360);squashFx=squash;
 scale=Math.min(W*(playing?.94:portrait?.94:.61)/1250,H*(playing?.86:portrait?.45:.74)/(1280*squash+90*tilt));
 let key=[playing,cfg.angle,W,H].join();const real=!!view;
 $('stage').hidden=!real;$('fade').hidden=playing;
 if(!view){$('depth').disabled=true;$('depth').textContent='2D'}if(!real&&cache!==key){paint();cache=key}
 g.setTransform(1,0,0,1,0,0);if(real)g.clearRect(0,0,cv.width,cv.height);else g.drawImage(back,0,0);g.setTransform(d,0,0,d,0,0);
 let f=room.fuse,phase=f*1.25+f*f*.32,red=f>0&&phase%1<.4;
 if(playing){if(f&&tick!==Math.floor(phase)){tick=Math.floor(phase);sound(510+f*53,.07,360)}if(!f)tick=-1}
 if(real){
  if(built)view.draw(run?rdt:rdt*.25,red);
  if(playing){
   worldOverlay();
   for(let i=1;i<room.N;i++){const [x,y]=view.label(i);if(x>-99)seatLabel(i,x,y)}
  }
 }else{
  plane();
  for(let i=0;i<room.N;i++){
   let p=room.P[i],c=C[i],u=playing?p.u:sin(now*.74+i*8)*77,alive=!p.disabled&&(!playing||p.lives>0),wd=width(p)*.85;
   if(alive){
    for(let j=0;j<6;j++)line(j*27-77,540,j*27-56,540,!playing||j<p.lives?c:'#323955',9);
    if(playing&&p.mag){let range=p.pulse?pulseRange(p):reach(p);disc(u,496,range,radial(u,496,range,c+'38',c+'09'),p.pulse?'#fff':c,2);disc(u,496,range*p.ch/charge(p),null,c,4)}
    glow(u,482,103,c,.62);
    g.lineCap='round';line(u-wd,506,u+wd,506,'#050819',25);line(u-wd,499,u+wd,499,c,22);neon(u-wd,493,u+wd,493,c,17);
    line(u-wd,489,u+wd,489,'white',4);
    g.lineCap='butt'
   }else line(-L,520,L,520,'#535973',24);
   g.rotate(T)}
  g.restore();
  if(playing)for(let i=1;i<room.N;i++){let [x,y]=screen(-603*sin(i*T),603*cos(i*T));seatLabel(i,x,y)}
  sphere(now);
  if(!playing){
   for(let i=0;i<12;i++){
    let a=i*tau/12+.065*sin(now+i),r=310+98*sin(i*7+now*.55),x=cos(a)*r,y=sin(a)*r;
    ball(x,y,10,cos(a+.55)*760,sin(a+.55)*760,C[(i+5)%8],Math.max(4,scale*13),false)}
  }else for(let b of room.balls){let c=f?(red?'#ff1533':C[b.last]||'#ffffff'):b.hot>0?'#ff652a':C[b.last]||'#81eaff';
   if(!b.z)ball(b.x,b.y,b.z,b.vx,b.vy,c,Math.max(4,scale*10),!!f||b.hot>0,b.trail||[])}
 }
 if(playing){
  paintField();
  effects=effects.filter(e=>clock-e.t<.55);
  if(!real)for(let e of effects){let t=(clock-e.t)/.55;g.globalAlpha=1-t;
   let [px,py]=real?view.project(e.x,e.y,view.height(e.x,e.y)+18):screen(e.x,e.y,18);
      for(let j=0;j<(e.big?18:7);j++){
    let a=j*2.4,r=(e.big?140:55)*scale*t*(1+.35*sin(j*91)),x=px+r*cos(a),y=py+r*sin(a)*squash-r*(1-t)*1.6,b=Math.max(2,Math.round((1-t)*(e.big?7:4)));
    g.fillStyle=j%2?'#ffe351':e.col;g.fillRect(Math.round(x-b/2),Math.round(y-b/2),b,b)}
   pixelRing(px,py,t*(e.big?150:46)*scale*1.6,e.col,e.big?4:3);
   g.globalAlpha=1}
  if(banner){const t=clock-banner.t;if(t>2)banner=null;else{
   // round title: one big line that settles in, thin lines run out to both sides
   const rm=window.PLUS_A11Y?.rm,clear=/CLEAR/.test(banner.title),a=Math.min(1,t*6)*Math.min(1,(2-t)*3),y=H*(W<=H?.3:FPV.was?.4:.32),k=rm?1:1-(1-Math.min(1,t*2.6))**3,s=Math.min(6.4,Math.max(2.8,W/170))/Math.max(1,HUDZ*.85),z=1+(1-k)*.18;
   g.save();g.globalAlpha=a;g.translate(W/2,y);g.scale(z,z);const tw=ptext(banner.title,0,0,s,UI.ink),lw=Math.min(W*.16,170)*k,cl=clear?UI.acc:UI.ink;
   for(const q of [-1,1]){const x0=q*(tw/2+22),gr=g.createLinearGradient(x0,0,x0+q*lw,0);gr.addColorStop(0,cl);gr.addColorStop(1,cl+'00');line(x0,0,x0+q*lw,0,gr,2)}
   const sub=clear?(room.P[0].lives>0?'CHOOSE AN UPGRADE':''):room.total+' BALLS FROM THE BOWL';
   if(sub)hcap(sub,0,s*5*HUDZ+16,clear?UI.acc:UI.ink,'center',W<520?10:12,true);g.restore()}}
  if(FPV.was)FPV.hud();TUTOR.draw();
  hopper();youMeter();mevHud();UIP.draw();
 }
 if(paused&&!CAMT.on){g.fillStyle='#05060bcc';g.fillRect(0,0,W,H);if(Net.role)ptext('PAUSED',W/2,H/2-10,W<520?4:6,UI.ink)} // solo: the DOM pause menu (ui_plus.js) shows the options
 }
// The browser stops animation frames in a hidden tab, which used to freeze everyone when the host switched tabs. A worker clock keeps the host going.
function loop(t){requestAnimationFrame(loop);if(GFX.skip(t))return;frame(t);GFX.count(t)}
try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'],{type:'text/javascript'})));w.onmessage=()=>{if(playing&&Net.role&&(document.hidden||performance.now()-last>250))frame(performance.now())}}catch{}
// music volume slider in the settings panel (audio.js owns musicVolume)
function syncMusic(){if(typeof musicVolume!=='function'){$('musicRow').hidden=true;return}const v=Math.round(musicVolume()*100);$('musVol').value=v;$('musOut').value=v?v+'%':'off'}
$('musVol').oninput=e=>{musicVolume(e.target.value/100);syncMusic()};$('tune').addEventListener('click',syncMusic);syncMusic();
Engine.startGame(room);
// the menu is on the screen before the first world is built
BUILT.hidden=false;let booted=false;const boot=()=>{if(booted)return;booted=true;try{ensureView()}finally{requestAnimationFrame(loop)}};requestAnimationFrame(()=>setTimeout(boot,0));setTimeout(boot,400)
</script></html>
