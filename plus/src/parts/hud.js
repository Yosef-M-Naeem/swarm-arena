
// ===== 2D HUD helpers, 2D fallback renderer and HUD widgets =====
const sin=Math.sin,cos=Math.cos;
function path(points,fill,stroke,w=1){g.beginPath();for(let [x,y] of points)g.lineTo(x,y);if(fill){g.closePath();g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
function line(x,y,X,Y,c,w=1){path([[x,y],[X,Y]],null,c,w)}
function disc(x,y,r,c,stroke,w=1){g.beginPath();g.arc(x,y,r,0,tau);if(c){g.fillStyle=c;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
function radial(x,y,r,...cols){let a=g.createRadialGradient(x,y,0,x,y,r);cols.forEach((c,i)=>a.addColorStop(i/(cols.length-1),c));return a}
function glow(x,y,r,c,a=.5){g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=a*.4;disc(x,y,r,radial(x,y,r,c,c+'44',c+'00'));g.restore()}
function neon(x,y,X,Y,c,w){g.save();g.lineCap='butt';line(x,y,X,Y,c,w);g.restore()} // plain bar (2D fallback)
function text(t,x,y,size,c='#fff',font='Space'){g.fillStyle=c;g.font=size+'px '+font;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y)}
function plane(z=0){g.save();g.translate(cx,cy-z*scale*tilt);g.scale(scale,scale*squash);g.rotate(rot)}
function oct(a,fill,stroke,w){let pts=[];for(let i=0;i<=room.N;i++)pts.push([a*Math.tan(T/2)*cos(i*T)-a*sin(i*T),a*Math.tan(T/2)*sin(i*T)+a*cos(i*T)]);path(pts,fill,stroke,w)}
function screen(x,y,z=0){return [cx+scale*(x*cos(rot)-y*sin(rot)),cy+scale*((x*sin(rot)+y*cos(rot))*squash-z*tilt)]}
function paint(){
let old=g;g=back.getContext('2d');g.setTransform(d,0,0,d,0,0);g.fillStyle='#050615';g.fillRect(0,0,W,H);
let seed=72,rand=()=>((seed=seed*16807%2147483647)/2147483647);
glow(cx,cy,H*.85,'#3434a4',.52);glow(cx+W*.18,cy-H*.19,H*.46,'#8024bf',.4);
for(let i=0;i<1900;i++){let x=rand()*W,y=rand()*H,r=rand()**5*1.6+.2;disc(x,y,r,['#858aff88','#ffffff99','#56bcff88'][i%3]);if(r>1.6)glow(x,y,9,'#827aff',.6)}
plane(-95);
for(let j=680;j<1900;j+=90)oct(j,null,'#7987ff1a',2);
for(let i=0;i<160;i++){g.rotate(tau/160);let y=720+rand()*790;line(0,640,0,2000,'#677fff13',1);line(0,y,0,y+rand()*210,'#6674ee33',rand()*4)}
for(let j=0;j<800;j++){g.rotate(.454);let y=660+rand()*540;g.fillStyle=['#6876ed55','#633cc344','#155dc433'][j%3];g.fillRect(0,y,2+rand()*6,rand()*20)}
g.restore();
for(let z=-90;z<=0;z+=5){plane(z);oct(568+z*.22,z%20?'#101229':'#26284b','#383b64',1);
for(let i=0;i<room.N;i++){let c=C[i];if(z===-65||z===-20)neon(-166,565+z*.22,166,565+z*.22,c,5);if(z===-55)glow(0,580,195,c,.45);g.rotate(T)}g.restore()}
plane();oct(568,'#212945','#8694bb',3);oct(556,'#090d21','#050714',5);oct(532,'#384667','#505e82',4);
oct(520,radial(0,0,610,'#182351','#121c40','#080e24'),'#5a6495',2);
g.save();g.clip();for(let j=-540;j<=540;j+=36){line(-600,j,600,j,'#96baff15');line(j,-600,j,600,'#96baff15')}
for(let i=0;i<room.N;i++){let c=C[i];glow(0,518,288,c,.32);line(L,520,0,0,'#b3caff30',2);
for(let j=-150;j<=150;j+=10)line(j,520,j*.9,470-rand()*90,c+'19',rand()*6);
for(let j=-3;j<=3;j++)path([[j*35-9,417],[j*35,406],[j*35+9,417]],null,c+'88',3);
g.rotate(T)}g.restore();
for(let r of [112,123,202,210,368])disc(0,0,r,null,'#7bbfff44',2);
for(let i=0;i<120;i++){g.rotate(tau/120);line(0,212,0,i%5?218:230,'#83bdff88',2)}
oct(450,null,'#859cf633',2);
for(let i=0;i<room.N;i++){
let c=C[i];
 if(count===2&&i%2){line(-L,520,L,520,'#627294',14);g.rotate(T);continue}
 for(let sign of [-1,1]){
 line(sign*175,521,sign*L,521,'#455172',18);
 line(sign*175,516,sign*L,516,'#98a8d1',2)}
 line(-room.c.G,520,room.c.G,520,c,5);neon(-room.c.G,558,room.c.G,558,c,4);
for(let sign of [-1,1]){g.save();g.scale(sign,1);
path([[169,541],[169,515],[195,500],[211,500],[232,560],[183,560]],'#070d22','#59668a',3);
path([[175,533],[175,514],[208,501],[226,546],[191,546]],'#394461','#96a1ce',2);
for(let j=0;j<3;j++)line(186+10*j,539,180+10*j,522,'#101427',5);
disc(182,508,13,'#0a1429',c,4);glow(182,508,44,c);disc(182,508,6,'#fff');g.restore()}
g.rotate(T)}
g.restore();
if(!playing&&W/H>=.9){let fade=g.createLinearGradient(0,0,W*.51,0);fade.addColorStop(0,'#050615');fade.addColorStop(.52,'#050615ea');fade.addColorStop(1,'#05061500');g.fillStyle=fade;g.fillRect(0,0,W,H)}
g=old
}
// ===== Pixel HUD (UI agent): crisp 5x7 bitmap type, calm palette, minimal widgets =====
const UI={ink:'#ece7da',mute:'#8a8ea1',dim:'#3a3d4c',acc:'#f0b44c',warn:'#e0614f',plate:'#090a12d9',edge:'#ffffff24'};
const PF=(()=>{const t={
A:'01110 10001 10001 11111 10001 10001 10001',B:'11110 10001 10001 11110 10001 10001 11110',C:'01110 10001 10000 10000 10000 10001 01110',
D:'11110 10001 10001 10001 10001 10001 11110',E:'11111 10000 10000 11110 10000 10000 11111',F:'11111 10000 10000 11110 10000 10000 10000',
G:'01110 10001 10000 10111 10001 10001 01111',H:'10001 10001 10001 11111 10001 10001 10001',I:'01110 00100 00100 00100 00100 00100 01110',
J:'00111 00010 00010 00010 00010 10010 01100',K:'10001 10010 10100 11000 10100 10010 10001',L:'10000 10000 10000 10000 10000 10000 11111',
M:'10001 11011 10101 10101 10001 10001 10001',N:'10001 10001 11001 10101 10011 10001 10001',O:'01110 10001 10001 10001 10001 10001 01110',
P:'11110 10001 10001 11110 10000 10000 10000',Q:'01110 10001 10001 10001 10101 10010 01101',R:'11110 10001 10001 11110 10100 10010 10001',
S:'01111 10000 10000 01110 00001 00001 11110',T:'11111 00100 00100 00100 00100 00100 00100',U:'10001 10001 10001 10001 10001 10001 01110',
V:'10001 10001 10001 10001 10001 01010 00100',W:'10001 10001 10001 10101 10101 10101 01010',X:'10001 10001 01010 00100 01010 10001 10001',
Y:'10001 10001 01010 00100 00100 00100 00100',Z:'11111 00001 00010 00100 01000 10000 11111',
0:'01110 10001 10011 10101 11001 10001 01110',1:'00100 01100 00100 00100 00100 00100 01110',2:'01110 10001 00001 00010 00100 01000 11111',
3:'11111 00010 00100 00010 00001 10001 01110',4:'00010 00110 01010 10010 11111 00010 00010',5:'11111 10000 11110 00001 00001 10001 01110',
6:'00110 01000 10000 11110 10001 10001 01110',7:'11111 00001 00010 00100 01000 01000 01000',8:'01110 10001 10001 01110 10001 10001 01110',
9:'01110 10001 10001 01111 00001 00010 01100','.':'00000 00000 00000 00000 00000 01100 01100',':':'00000 01100 01100 00000 01100 01100 00000',
'/':'00001 00010 00010 00100 01000 01000 10000','-':'00000 00000 00000 01110 00000 00000 00000','+':'00000 00100 00100 11111 00100 00100 00000',
'!':'00100 00100 00100 00100 00100 00000 00100','?':'01110 10001 00001 00010 00100 00000 00100',"'":'00100 00100 01000 00000 00000 00000 00000',
'·':'00000 00000 00000 01100 01100 00000 00000','%':'11001 11010 00010 00100 01000 01011 10011','(':'00010 00100 01000 01000 01000 00100 00010',
')':'01000 00100 00010 00010 00010 00100 01000','_':'00000 00000 00000 00000 00000 00000 11111','#':'01010 11111 01010 01010 11111 01010 00000',
'×':'00000 10001 01010 00100 01010 10001 00000'};
for(const k in t)t[k]=t[k].split(' ');return t})();
const pxCache=new Map();let HUDZ=1; // HUD text scale (accessibility: text size)
// unit = one font pixel in device pixels (always an integer, so glyphs stay razor sharp)
function pxUnit(s){return Math.max(1,Math.round(s*d*HUDZ))}
function pxWidth(t,s){return (String(t).length*6-1)*pxUnit(s)/d}
function pxImg(t,s,col,shade){
 t=String(t).toUpperCase();const u=pxUnit(s),key=t+'|'+u+'|'+col+'|'+shade;let c=pxCache.get(key);if(c)return c;
 if(pxCache.size>600)pxCache.clear();
 c=document.createElement('canvas');c.width=Math.max(1,(t.length*6-1)*u);c.height=(shade?8:7)*u;const x=c.getContext('2d');
 for(const pass of shade?[0,1]:[1]){x.fillStyle=pass?col:'#05060be6';
  for(let i=0;i<t.length;i++){const gl=PF[t[i]];if(!gl)continue;
   for(let r=0;r<7;r++)for(let k=0;k<5;k++)if(gl[r][k]==='1')x.fillRect((i*6+k)*u,(r+(pass?0:1))*u,u,u)}}
 pxCache.set(key,c);return c}
// Pixel text. align: 'center' | 'left' | 'right'; y is the vertical centre of the caps.
function ptext(t,x,y,s,col=UI.ink,align='center',shade=true){
 const c=pxImg(t,s,col,shade),w=c.width/d,h=c.height/d,u=pxUnit(s)/d;
 let X=align==='center'?x-w/2:align==='right'?x-w:x;X=Math.round(X*d)/d;const Y=Math.round((y-3.5*u)*d)/d;
 g.drawImage(c,X,Y,w,h);return w}
function hcap(t,x,y,col=UI.mute,align='center',size=10){size*=HUDZ;g.font='600 '+size+'px Space,monospace';g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';
 if(g.letterSpacing!==undefined)g.letterSpacing='1.6px';g.fillText(String(t).toUpperCase(),x,y);if(g.letterSpacing!==undefined)g.letterSpacing='0px'}
function capW(t,size=10){size*=HUDZ;g.font='600 '+size+'px Space,monospace';return g.measureText(String(t).toUpperCase()).width+String(t).length*1.6}
function hplate(x,y,w,h,edge=UI.edge,fill=UI.plate){x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);g.fillStyle=fill;g.fillRect(x,y,w,h);g.fillStyle=edge;g.fillRect(x,y,w,1);g.fillRect(x,y+h-1,w,1);g.fillRect(x,y,1,h);g.fillRect(x+w-1,y,1,h)}
function hpips(x,y,n,max,col,sz=5,gap=2,emptyCol=UI.dim){x=Math.round(x);y=Math.round(y);for(let i=0;i<max;i++){const f=Math.max(0,Math.min(1,n-i));if(f<1){g.fillStyle=emptyCol;g.fillRect(x+i*(sz+gap),y,sz,sz)}if(f>0){const hh=Math.max(1,Math.round(sz*f));g.fillStyle=col;g.fillRect(x+i*(sz+gap),y+sz-hh,sz,hh)}}return max*(sz+gap)-gap}
const hud={wi:-1,spMax:1};
// Top-centre status panel: round, bowl wave progress, balls still to come, balls in play / sudden death.
function hopper(){
 const mobile=W<=H,s=W<520?1.5:2,hot=room.fuse>0;let y0=mobile?54:16;const h=Math.round((s>1.5?50:42)*HUDZ),Z=HUDZ;
 if(room.wi!==hud.wi){hud.wi=room.wi;hud.spMax=Math.max(.6,room.spT)}
 const left=room.total-room.spawned,inPlay=room.balls.length,nw=room.waves.length||1;
 const cols=[],pad=s>1.5?16:11;
 const rT=room.rounds||cfg.rounds||0,rV=rT?Math.min(room.lv,rT)+'/'+rT:String(room.lv).padStart(2,'0'); // round X/Y (UI fix)
 cols.push({c:'ROUND',v:rV,w:Math.max(capW('ROUND'),pxWidth(rV,s*1.5))});
 if(hot){
  const f=room.balls[0],who=f&&f.last>=0?names[f.last]:'',tl=Math.max(0,10-room.fuse);
  cols.push({c:'SUDDEN DEATH',v:tl.toFixed(1),col:UI.warn,w:Math.max(capW('SUDDEN DEATH'),pxWidth('0.0',s*1.5))});
  cols.push({c:'LAST TOUCH',v:who||'—',vc:C[f?.last]||UI.mute,small:true,w:Math.max(capW('LAST TOUCH'),pxWidth(who||'-',s))});
 }else{
  const segW=nw>12?5:nw>8?7:s>1.5?12:9,bw=nw*(segW+2)-2;
  cols.push({c:room.ph==='inter'?'CLEAR':'WAVE '+Math.min(room.wi+(room.wi<nw?1:0),nw)+'/'+nw,bar:true,segW,w:Math.max(capW('WAVE 00/00'),bw)});
  cols.push({c:'INCOMING',v:String(left),w:Math.max(capW('INCOMING'),pxWidth('00',s*1.5))});
  cols.push({c:'IN PLAY',v:String(inPlay),w:Math.max(capW('IN PLAY'),pxWidth('00',s*1.5))});
  if(typeof UIP!=='undefined'&&UIP.time()!=null&&W>=420){const tm=UIP.time();cols.push({c:'TIME',v:Math.floor(tm/60)+':'+String(Math.floor(tm%60)).padStart(2,'0'),small:true,w:Math.max(capW('TIME'),pxWidth('00:00',s))})}
 }
 const total=cols.reduce((a,c)=>a+c.w,0)+pad*2*cols.length;let x=W/2-total/2;
 // keep clear of the top-right buttons (bigger text sizes): drop below them when the panel would overlap
 const nk=W+'x'+H+'x'+HUDZ;if(hud.nk!==nk){hud.nk=nk;const r=document.querySelector('nav')?.getBoundingClientRect();hud.nav=r&&r.width?r:null}
 if(!mobile&&hud.nav&&x+total>hud.nav.left-8)y0=Math.round(hud.nav.bottom+8);
 hud.btm=y0+h;hplate(x,y0,total,h,hot?UI.warn+'99':UI.edge);
 cols.forEach((c,i)=>{
  const cx2=x+pad+c.w/2;
  if(i){g.fillStyle=UI.edge;g.fillRect(Math.round(x),y0+8,1,h-16)}
  hcap(c.c,cx2,y0+12*Z,c.col||UI.mute);
  const vy=y0+h-16*Z;
  if(c.bar){
   const n=room.waves.length;let bx=Math.round(cx2-(n*(c.segW+2)-2)/2);
   const prog=room.wi<n?Math.min(1,Math.max(0,1-room.spT/hud.spMax)):1;
   for(let k=0;k<n;k++){const X=bx+k*(c.segW+2),Y=Math.round(vy-4);
    g.fillStyle=k<room.wi?UI.ink:UI.dim;g.fillRect(X,Y,c.segW,8);
    if(k===room.wi&&room.ph==='play'){g.fillStyle=UI.acc;g.fillRect(X,Y,Math.round(c.segW*prog),8)}}
  }else ptext(c.v,cx2,vy,c.small?s:s*1.5,c.vc||(c.col||UI.ink));
  x+=c.w+pad*2});
 // short notices (player out, reborn, left) under the panel
 if(clock<until&&note&&!(typeof WAVES!=='undefined'&&WAVES.includes(note))){
  const a=Math.min(1,(until-clock)*2);g.globalAlpha=a;const w=capW(note,11)+24;hplate(W/2-w/2,y0+h+6,w,24);hcap(note,W/2,y0+h+18,UI.ink,'center',11);g.globalAlpha=1}
}
// Seat label: name in the player's colour with lives as pips underneath
function seatLabel(i,x,y){
 const p=room.P[i];if(p.disabled)return;const s=W<520?1:1.5,alive=p.lives>0,col=alive?C[i]:UI.mute;
 const nm=names[i]+(alive?'':' OUT'),tw=pxWidth(nm,s),max=Math.max(room.c.LIVES||6,p.lives),pw=alive?max*6-2:0,w=Math.max(tw,pw)+14,h=alive?(s>1?28:22):(s>1?20:16);
 hplate(x-w/2,y-h/2,w,h,'#ffffff14','#07080ecc');g.fillStyle=col;g.fillRect(Math.round(x-w/2),Math.round(y-h/2),2,Math.round(h));
 ptext(nm,x+1,alive?y-(s>1?5:4):y,s,col,'center',false);
 if(alive){hpips(x+1-pw/2,y+(s>1?5:3),p.lives-(p.chip||0),max,C[i],4,2,'#ffffff1c');if(p.guard)ptext('+'+p.guard,x+w/2+4,y,s,UI.ink,'left');const u=Math.min(1,p.ult||0);if(u>0){const bx=Math.round(x-w/2+2),by=Math.round(y+h/2-2),bw=Math.round(w-2);g.fillStyle='#ffffff1c';g.fillRect(bx,by,bw,2);g.fillStyle=u>=1?UI.acc:UI.ink;g.fillRect(bx,by,Math.round(bw*u),2)}}
}
// Your own meter: lives, held balls (x/5, more = slower), shot charge / cooldown
function youMeter(){
 const p=room.P[0];if(p.disabled||COCKPIT.on())return; // first person: the dashboard shows all of this
 const held=room.balls.filter(b=>b.cap===0).length,s=W<520?1:1.5,small=W<520;
 const Z=HUDZ,touch=!$('mobile').hidden,h=Math.round((small?40:46)*Z),w=Math.min(W-20,(small?300:400)*Math.min(Z,1.25)),x=W/2-w/2,y=touch?H-h-84:H-h-14;
 const last=p.lives===1,blink=last&&!(window.PLUS_A11Y?.rm)&&Math.floor(clock*2.5)%2;
 hplate(x,y,w,h,last?(blink?UI.warn:UI.warn+'99'):UI.edge); // low-life warning: red frame (steady with reduced motion)
 const max=Math.max(room.c.LIVES||6,p.lives),col=C[0];
 // lives
 let X=x+12;ptext(last?'LAST LIFE':'YOU',X,y+13*Z,s,last?UI.warn:col,'left',false);
 if(p.lives>0)hpips(X,y+h-15*Z,p.lives-(p.chip||0),max,col,small?4:5,2,'#ffffff1c');else ptext('OUT',X,y+h-13,s,UI.mute,'left',false);
 if(p.guard)hcap('+'+p.guard+' shield',X+max*(small?6:7)+4,y+h-12,UI.ink,'left',9);
 // held balls
 const mid=x+w*.44;hcap('HELD '+held+'/'+MAGMAX,mid,y+13*Z,held>=MAGMAX?UI.acc:UI.mute);
 const sz=small?7:9,gp=3,bw=MAGMAX*(sz+gp)-gp;let hx=Math.round(mid-bw/2);
 for(let k=0;k<MAGMAX;k++){g.fillStyle=k<held?(held>=MAGMAX?UI.acc:UI.ink):'#ffffff1c';g.fillRect(hx+k*(sz+gp),Math.round(y+h-12-sz/2),sz,sz)}
 // charge, then separate magnet (p.cd) and pulse (p.pc) cooldowns, ultimate meter (p.ult) on top
 const rx=x+w*.68,rw=x+w-12-rx;
 if(p.mag&&!(p.cd>0)){const f=Math.min(1,p.ch/charge(p));hcap((p.pulse?'PULSE ':'AIM ')+Math.round(f*100)+'%',rx,y+13*Z,UI.mute,'left');
  g.fillStyle='#ffffff1c';g.fillRect(Math.round(rx),Math.round(y+h-15),Math.round(rw),5);g.fillStyle=f>=1?UI.acc:UI.ink;g.fillRect(Math.round(rx),Math.round(y+h-15),Math.round(rw*f),5)}
 else{const hw=Math.floor((rw-6)/2);
  [['MAG',p.cd||0,cfg.cool||1,rx],['PULSE',p.pc||0,cfg.pulseCool||1,rx+hw+6]].forEach(([n,cd,mx,bx])=>{
   hcap(cd>0?n+' '+cd.toFixed(1):n,bx,y+13*Z,cd>0?UI.mute:UI.ink,'left',small?8:9);const f=cd>0?Math.max(0,1-cd/mx):1;
   g.fillStyle='#ffffff1c';g.fillRect(Math.round(bx),Math.round(y+h-15),hw,5);g.fillStyle=cd>0?UI.mute:UI.ink;g.fillRect(Math.round(bx),Math.round(y+h-15),Math.round(hw*f),5)})}
 LOADOUT.hud(x,y,w,h);
 const left=LOADOUT.left(p),u=left||Math.min(1,p.ult||0),ready=!left&&u>=1,uy=Math.round(y-7);
 g.fillStyle='#090a12d9';g.fillRect(Math.round(x),uy,Math.round(w),5);g.fillStyle=ready||left?UI.acc:'#b9a6ea';g.fillRect(Math.round(x),uy+1,Math.round(w*u),3);
 if(ready){const a=window.PLUS_A11Y?.rm?1:.65+.35*Math.sin(clock*6);g.globalAlpha=a;g.strokeStyle=UI.acc;g.lineWidth=1;g.strokeRect(Math.round(x)-1.5,uy-1.5,Math.round(w)+3,8);g.globalAlpha=1;
  const kb=(typeof CTL!=='undefined'&&CTL.binds().ult||[]).filter(Boolean)[0];hcap(LOADOUT.name(p)+' READY'+(kb?' · '+CTL.label(kb):''),W/2,uy-10,UI.acc,'center',small?9:10)}
 else if(left)hcap(LOADOUT.name(p),x+w-2,uy-8,UI.acc,'right',8);
 else if(u>0)hcap(LOADOUT.name(p)+' '+Math.floor(u*100)+'%',x+w-2,uy-8,UI.mute,'right',8)
}
function bowl2d(){plane();disc(0,0,room.c?.BOWL||46,'#141724','#5a5e70',3);disc(0,0,(room.c?.BOWL||46)*.6,'#0b0c14','#2a2d3a',2);g.restore()}
function sphere(now){bowl2d()} // 2D fallback: the centre bowl
function ball(x,y,z,vx,vy,c,r,red,trail){
let [a,b]=screen(x,y,z),[u,v]=screen(x,y),[tx,ty]=screen(x-vx*.19,y-vy*.19,z);
disc(u,v+3,r*1.16,'#02041699');if(z>20)disc(u,v,r*(1+z/95),null,'#ffffff88',1.5);
if(trail){
g.save();g.lineCap='round';
let X=a,Y=b;
for(let i=trail.length-1;i>=0;i--){
 let [x1,y1,t]=trail[i],f=1-(clock-t)/.16;
 if(f<=0)break;
 let [X1,Y1]=screen(x1,y1);
 g.globalAlpha=f*.66;line(X,Y,X1,Y1,c,r*1.35*f);line(X,Y,X1,Y1,'#ffffffaa',r*.44*f);X=X1;Y=Y1;
}
g.restore()
}else{
g.save();g.translate(a,b);g.rotate(Math.atan2(ty-b,tx-a));let len=Math.hypot(tx-a,ty-b);
let grad=g.createLinearGradient(0,0,len||1,0);grad.addColorStop(0,c+'ed');grad.addColorStop(1,c+'00');
path([[0,-r],[len*1.5,0],[0,r]],grad);line(0,0,len,0,grad,r*.64);g.restore()}
glow(a,b,r*3.9,c,.75);disc(a,b,r,radial(a-r*.35,b-r*.36,r*1.5,'white',red?c:'#f0ffff',c,'#141534'),'#fff',1);disc(a-r*.32,b-r*.4,r*.22,'white')
}
let last=performance.now(),acc=0;
function themeKey(){return $('realm').value}
$('realm').addEventListener('change',()=>{$('realm').style.setProperty('--sky',({Space:'#f2b766',Jungle:'#8fd06a',Desert:'#e8a860',Glacier:'#8fe0f0'})[themeKey()]);cache='';ensureView()});
