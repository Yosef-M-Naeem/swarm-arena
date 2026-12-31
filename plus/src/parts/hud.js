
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
// ===== HUD: sharp vector type and glass panels on the 2D overlay. Panels are cached pictures, redrawn only when what they show changes. =====
const UI={ink:'#f3efe6',mute:'#a9aec1',dim:'#ffffff26',acc:'#f0b44c',warn:'#ee6a55',plate:'#0b0e18c8',edge:'#ffffff1c'};
let HUDZ=1; // HUD text scale (accessibility: text size)
const FONT=(px,w=700)=>w+' '+px.toFixed(2)+'px Space,system-ui,sans-serif',LSP='letterSpacing' in CanvasRenderingContext2D.prototype,twC=new Map();
const snap=v=>Math.round(v*d)/d; // to whole device pixels: plates and bars keep hard edges
function twidth(t,px,w,sp){const k=px.toFixed(1)+w+t;let v=twC.get(k);if(v==null){if(twC.size>900)twC.clear();g.font=FONT(px,w);if(LSP)g.letterSpacing='0px';twC.set(k,v=g.measureText(t).width+(LSP?t.length*px*sp:0))}return v}
document.fonts?.ready.then(()=>{twC.clear();STP.clear();for(const k in HC)HC[k].k=''});
// one line of type, y = middle of the capitals; shade = thin dark rim, for text that stands on the picture itself
function type(t,x,y,px,w,sp,col,align,shade){const tw=twidth(t,px,w,sp),X=align==='center'?x-(tw-(LSP?px*sp:0))/2:align==='right'?x-tw+(LSP?px*sp:0):x,Y=y+px*.35;g.font=FONT(px,w);if(LSP)g.letterSpacing=(px*sp).toFixed(2)+'px';g.textAlign='left';g.textBaseline='alphabetic';
 if(shade){g.strokeStyle='#05070d99';g.lineWidth=Math.max(2.2,px*.13);g.lineJoin='round';g.strokeText(t,X,Y+px*.03)}g.fillStyle=col;g.fillText(t,X,Y);if(LSP)g.letterSpacing='0px';return tw}
// headline type; s = size step (10 px each). align: 'center' | 'left' | 'right'
const psp=s=>s>=3?.05:.02;
function pxWidth(t,s){return twidth(String(t).toUpperCase(),10*s*HUDZ,700,psp(s))}
function ptext(t,x,y,s,col=UI.ink,align='center',shade=true){return type(String(t).toUpperCase(),x,y,10*s*HUDZ,700,psp(s),col,align,shade)}
// small label
function hcap(t,x,y,col=UI.mute,align='center',size=10,shade=false){type(String(t).toUpperCase(),x,y,(size+1)*HUDZ,600,.05,col,align,shade)}
function capW(t,size=10){return twidth(String(t).toUpperCase(),(size+1)*HUDZ,600,.05)}
function rrect(x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,Math.min(r,h/2,w/2));else g.rect(x,y,w,h)}
// glass panel with a soft drop shadow and a hairline edge
function hplate(x,y,w,h,edge=UI.edge,fill=UI.plate,r=9){x=snap(x);y=snap(y);w=snap(w);h=snap(h);const p=1/d;g.fillStyle='#04060c33';rrect(x-1,y+1,w+2,h+2,r+1);g.fill();g.fillStyle=fill;rrect(x,y,w,h,r);g.fill();g.strokeStyle=edge;g.lineWidth=Math.max(p,1);rrect(x+.5,y+.5,w-1,h-1,r-.5);g.stroke()}
// smooth bar, f = 0..1
function hbar(x,y,w,h,f,col,bg=UI.dim){x=snap(x);y=snap(y);h=Math.max(1/d,snap(h));g.fillStyle=bg;rrect(x,y,w,h,h/2);g.fill();f=Math.max(0,Math.min(1,f));if(f>0){g.fillStyle=col;rrect(x,y,Math.max(h,w*f),h,h/2);g.fill()}}
// row of equal steps (lives, waves); n may be broken: the last step is filled partly
function hsteps(x,y,w,h,n,max,col,bg=UI.dim){const gp=max>14?1:2,c=(w-gp*(max-1))/max;x=snap(x);y=snap(y);h=snap(h);for(let i=0;i<max;i++){const f=Math.max(0,Math.min(1,n-i)),X=x+i*(c+gp);if(f<1){g.fillStyle=bg;rrect(X,y,c,h,1.5);g.fill()}if(f>0){g.fillStyle=col;rrect(X,y,Math.max(1,c*f),h,1.5);g.fill()}}}
function hpips(x,y,n,max,col,sz=5,gap=2,emptyCol=UI.dim){const w=max*(sz+gap)-gap;hsteps(x,y,w,sz,n,max,col,emptyCol);return w}
const hico=(n,x,y,s,col,a)=>VEC.draw(g,n,x,y,s*HUDZ,col,a);
// a picture that is only redrawn when its key changes; fn draws in local coordinates (0,0 = top left)
const HC={},PADC=8;
function cached(id,key,x,y,w,h,fn){const c=HC[id]??={k:'',cv:document.createElement('canvas')},k=key+'|'+w.toFixed(1)+'|'+h+'|'+d+'|'+HUDZ+UI.plate,cw=Math.ceil((w+2*PADC)*d),ch=Math.ceil((h+2*PADC)*d);
 if(c.k!==k){c.k=k;if(c.cv.width!==cw||c.cv.height!==ch){c.cv.width=cw;c.cv.height=ch}const o=g;g=c.cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cw,ch);g.setTransform(d,0,0,d,PADC*d,PADC*d);fn(w,h);g=o}
 g.drawImage(c.cv,snap(x-PADC),snap(y-PADC),cw/d,ch/d)}
// small things that stand on the picture and move (numbers, signs): painted once, then only copied. fn draws around 0,0
const STP=new Map();
function stamp2d(k,w,h,x,y,fn){k+='|'+d+HUDZ;let c=STP.get(k);if(!c){if(STP.size>200)STP.clear();c=document.createElement('canvas');c.width=Math.ceil(w*d/2)*2;c.height=Math.ceil(h*d/2)*2;const o=g;g=c.getContext('2d');g.setTransform(d,0,0,d,c.width/2,c.height/2);fn();g=o;STP.set(k,c)}
 g.drawImage(c,snap(x-c.width/2/d),snap(y-c.height/2/d),c.width/d,c.height/d)}
const stext=(t,x,y,s,col=UI.ink)=>stamp2d('t'+t+'|'+s+col,pxWidth(t,s)+12*s,26*s*HUDZ,x,y,()=>ptext(t,0,0,s,col)),scap=(t,x,y,col=UI.mute,size=10)=>stamp2d('c'+t+'|'+size+col,capW(t,size)+size*1.4,size*2.6*HUDZ,x,y,()=>hcap(t,0,0,col,'center',size,true));
const hud={wi:-1,spMax:1,btm:60,nav:null,mob:null};
// where the page's own buttons are; measured only when the window, the text size or the touch layout changes
function hudRects(){if(DECK_?.on){hud.mob=null;hud.nav=DECK_.up?document.querySelector('nav').getBoundingClientRect():null;if(hud.nk!=='dk'+W+H){hud.nk='dk'+W+H;hud.evY=null}return}const m=$('mobile'),k=W+'x'+H+'x'+HUDZ+m.hidden+m.className+playing;if(hud.nk===k)return;hud.nk=k;const r=document.querySelector('nav')?.getBoundingClientRect(),q=m.hidden?null:m.getBoundingClientRect();hud.nav=r&&r.width?r:null;hud.mob=q&&q.height?q:null;hud.evY=null}
// Top centre: round, wave steps, balls still to come, clock. Sudden death: fuse and who touched the ball last.
function hopper(){
 hudRects();const small=W<520,upright=W<=H,hot=room.fuse>0,Z=HUDZ,h=Math.round((small?34:38)*Z),s=small?1.6:1.8;const dk=!!DECK_?.on;let y0=dk?8:upright?56:14;
 if(room.wi!==hud.wi){hud.wi=room.wi;hud.spMax=Math.max(.6,room.spT)}
 const left=room.total-room.spawned,nw=room.waves.length||1,rT=room.rounds||cfg.rounds||0,rV=rT?Math.min(room.lv,rT)+'':String(room.lv),rS=rT?'/'+rT:'',pad=small?11:14,tm=W>=700&&typeof UIP!=='undefined'?UIP.time():null;
 const cols=[{w:capW('ROUND')+6+pxWidth(rV,s)+(rS?capW(rS,11):0),f:x=>{hcap('ROUND',x,h/2,UI.mute,'left');x+=capW('ROUND')+6;ptext(rV,x,h/2,s,UI.ink,'left',false);if(rS)hcap(rS,x+pxWidth(rV,s),h/2+1*Z,UI.mute,'left',11)}}];let key;
 if(hot){const f=room.balls[0],who=f&&f.last>=0?names[f.last]:'',tl=Math.max(0,10-room.fuse).toFixed(1),wt=capW('SUDDEN DEATH');key=tl+who;
  cols.push({w:wt+8+pxWidth('0.0',s),f:x=>{hcap('SUDDEN DEATH',x,h/2,UI.warn,'left');ptext(tl,x+wt+8,h/2,s,UI.warn,'left',false)}});
  if(who&&!small){const lt=capW('LAST TOUCH');cols.push({w:lt+7+pxWidth(who,1.3),f:x=>{hcap('LAST TOUCH',x,h/2,UI.mute,'left');ptext(who,x+lt+7,h/2,1.3,C[f.last]||UI.ink,'left',false)}})}
 }else{const prog=room.wi<nw?Math.round(Math.min(1,Math.max(0,1-room.spT/hud.spMax))*40)/40:1,bw=Math.min(small?84:120,nw*(small?15:20))*Math.min(Z,1.2),play=room.ph==='play',n=Math.min(room.wi,nw)+(play&&room.wi<nw?prog:0);key=n.toFixed(3)+'/'+nw+play+left+(tm!=null?Math.floor(tm):'');
  cols.push({w:bw,f:x=>{hsteps(x,h/2-3,bw,6,Math.floor(n),nw,UI.ink);if(play&&room.wi<nw){const c=(bw+2)/nw;hbar(x+room.wi*c,h/2-3,c-2,6,prog,UI.acc,UI.dim)}}});
  cols.push({w:19*Z+pxWidth('00',s),f:x=>{hico('ball',x+7*Z,h/2,13,UI.mute);ptext(left,x+19*Z,h/2,s,UI.ink,'left',false)}});
  if(tm!=null)cols.push({w:capW('00:00',12),f:x=>hcap(Math.floor(tm/60)+':'+String(Math.floor(tm%60)).padStart(2,'0'),x,h/2,UI.mute,'left',12)})}
 const total=Math.round(cols.reduce((a,c)=>a+c.w,0)+pad*2*cols.length);let x=dk&&upright?Math.max(6,Math.min(W/2-total/2,(hud.nav?.left||W)-6-total)):dk&&W<900?W-6-total:W/2-total/2;
 if(!upright&&hud.nav&&x+total>hud.nav.left-8){if(hud.nav.left-8-total>W*.24)x=hud.nav.left-8-total;else y0=Math.round(hud.nav.bottom+6)} // clear of the buttons in the corner
 hud.btm=y0+h;hud.topX=x;
 cached('top','t'+room.lv+rT+hot+key,x,y0,total,h,()=>{hplate(0,0,total,h,hot?UI.warn+'aa':UI.edge);let X=0;cols.forEach((c,i)=>{if(i){g.fillStyle=UI.edge;g.fillRect(snap(X),h*.28,1,h*.44)}c.f(X+pad);X+=c.w+pad*2})});
 // short notices (player out, reborn, left) under the panel
 if(clock<until&&note&&!(typeof WAVES!=='undefined'&&WAVES.includes(note))){g.globalAlpha=Math.min(1,(until-clock)*3);const w=capW(note,11)+28,q=26*Z;hplate(W/2-w/2,hud.btm+6,w,q);hcap(note,W/2,hud.btm+6+q/2,UI.ink,'center',11);g.globalAlpha=1}
}
// Name tag: name in the player's colour, lives as a number and as thin steps along the lower edge, shield, full ultimate
function seatLabel(i,x,y){
 const p=room.P[i];if(p.disabled)return;const Z=HUDZ,small=W<520,alive=p.lives>0,s=small?1.05:1.2,h=Math.round((alive?small?20:23:18)*Z),max=room.c.LIVES||6,nm=names[i],lv=String(p.lives),nw=pxWidth(nm,s),u=(p.ult||0)>=1,ic=12*Z,gd=p.guard>0;
 const w=Math.round(18+nw+(alive?8+pxWidth(lv,s)+(gd?ic+3:0)+(u?ic+3:0):capW(' OUT',9)));
 if(hud.btm&&y-h/2<hud.btm+4&&Math.abs(x-W/2)<(W/2-(hud.topX||0))+w/2)y=hud.btm+4+h/2;
 if(DECK_?.on&&!FPV.was)x=Math.max(w/2+4,Math.min(W-w/2-4,x)); // names stay whole at the edge of a small picture
 const far=FPV.was&&Math.abs(x-W/2)<W*.09?.7:1;g.globalAlpha=alive?far:.6;
 cached('s'+i,nm+lv+(p.chip||0)+C[i]+alive+gd+u+max+(hud.aim===i),x-w/2,y-h/2,w,h,()=>{hplate(0,0,w,h,hud.aim===i?UI.ink:u&&alive?UI.acc+'99':UI.edge,hud.aim===i?'#39415c':UI.plate,7);const m=alive?h/2-1.5*Z:h/2;let X=9;ptext(nm,X,m,s,alive?C[i]:UI.mute,'left',false);X+=nw+8;
  if(!alive){hcap('OUT',X-4,m,UI.mute,'left',9);return}
  ptext(lv,X,m,s,p.lives===1?UI.warn:UI.ink,'left',false);X+=pxWidth(lv,s)+3;if(gd){hico('shield',X+ic/2,m,11,'#8fc3d9');X+=ic+3}if(u)hico('ult',X+ic/2,m,12,UI.acc);
  const n=p.lives-(p.chip||0);if(p.lives>max)hbar(7,h-5,w-14,2.5,1,C[i]);else hsteps(7,h-5,w-14,2.5,n,max,C[i])});
 g.globalAlpha=1}
// Your own panel: lives, held balls (more = slower), magnet and pulse (or the charge while you hold), ultimate along the lower edge.
function youMeter(){
 if(DECK_?.on&&!hud.dk){try{DECK_.you((w,h)=>{hud.dk=[w,h];youMeter()})}finally{hud.dk=null;hud.you={x:10,y:H-8,w:W-20,h:0}}return}
 const p=room.P[0],dk=hud.dk,[DW,DH]=dk||[];if(p.disabled||COCKPIT.on()&&!dk)return; // first person: the dashboard shows all of this
 let held=0;for(const b of room.balls)if(b.cap===0)held++;
 const Z=dk?Math.min(HUDZ,1.15):HUDZ,small=dk?DW<300:W<520,m=hud.mob,side=!!m&&W>H,h=dk?DH-2:Math.round((small||side?42:46)*Z),w=dk?DW-2:Math.round(Math.min(side?m.left-24:W-20,(small?330:side?300:400)*Math.min(Z,1.25))),x=dk?1:side?12:Math.round(W/2-w/2),y=dk?1:Math.round(m&&!side?m.top-h-12:H-h-(side?10:12)); // phone on its side: in the corner, so your ship stays in view
 hud.you={x,y,w,h};
 const last=p.lives===1,rm=window.PLUS_A11Y?.rm,blink=last&&!rm&&Math.floor(clock*2.5)%2,left=LOADOUT.left(p),u=Math.round((left||Math.min(1,p.ult||0))*200)/200,ready=!left&&u>=1,full=held>=MAGMAX,hold=p.mag&&!(p.cd>0),max=room.c.LIVES||6;
 const ch=hold?Math.round(Math.min(1,p.ch/(p.pulse?pulseCharge(p):charge(p)))*60)/60:0,q=v=>Math.round(v*50)/50,mf=p.cd>0?q(1-p.cd/(cfg.cool||1)):1,pf=p.pc>0?q(1-p.pc/(cfg.pulseCool||1)):1;
 cached('you',[p.lives,p.chip,p.guard,held,hold,p.pulse,ch,mf,pf,u,ready,left>0,blink,C[0]].join(),x,y,w,h,()=>{
  const cy=h/2-2*Z,c1=last?UI.warn:C[0];hplate(0,0,w,h,last?blink?UI.warn:UI.warn+'88':ready?UI.acc+'aa':UI.edge,UI.plate,11);
  let X=14;hico('heart',X+8*Z,cy,17,c1);X+=22*Z;const n=p.lives>0?String(p.lives):'OUT';ptext(n,X,cy,2,p.lives>0?UI.ink:UI.mute,'left',false);X+=pxWidth(n,2)+9;
  const e=w*.4;if(p.guard){const gx=e-20*Z;hico('shield',gx,cy,14,'#8fc3d9');hcap(p.guard,gx+10*Z,cy,UI.ink,'left',11)}
  if(last)hcap('LAST LIFE',X,cy,UI.warn,'left',10);else if(p.lives>0){const pw=e-X-(p.guard?34*Z:6);if(p.lives>max)hbar(X,cy-3,pw,6,1,c1);else hsteps(X,cy-3,pw,6,p.lives-(p.chip||0),max,c1)}
  const nar=dk&&w<300,gp=(small||side?12:14)*Z,bx=nar?w*.6:w*.52-gp*2;if(nar&&hold){hico(p.pulse?'pulse':'mag',w*.52,cy,14,ch>=1?UI.acc:UI.ink);hbar(w*.52+12,cy-3,w*.48-28,6,ch,ch>=1?UI.acc:UI.ink)}else for(let k=0;k<MAGMAX;k++)disc(bx+k*gp,cy,(small||side?4:4.6)*Z,k<held?full?UI.acc:UI.ink:UI.dim);
  const rx=w*.65,rw=w-14-rx;
  if(nar);else if(hold){hico(p.pulse?'pulse':'mag',rx+7*Z,cy,14,ch>=1?UI.acc:UI.ink);hbar(rx+20*Z,cy-3,rw-20*Z,6,ch,ch>=1?UI.acc:UI.ink)}
  else{const g2=(rw-10)/2;[['mag',mf],['pulse',pf]].forEach(([k,f],j)=>{const a=rx+j*(g2+10);hico(k,a+7*Z,cy,14,f>=1?UI.ink:UI.mute,f>=1?1:.6);hbar(a+19*Z,cy-2.5,g2-19*Z,5,f,f>=1?UI.ink:UI.mute)})}
  hbar(14,h-8*Z,w-28,3.5*Z,u,ready||left?UI.acc:'#b9a6ea','#ffffff1a')});
 if(ready&&!rm){g.globalAlpha=.25+.25*Math.sin(clock*5);g.strokeStyle=UI.acc;g.lineWidth=2;rrect(x-2.5,y-2.5,w+5,h+5,13);g.stroke();g.globalAlpha=1}
 if(dk)return;LOADOUT.hud(x,y,w,h);BREAKER.hud(hud.you);
 {const uy=y-10*Z;if(ready){const kb=isTouch()?'':LOADOUT.key('ult');hcap(LOADOUT.name(p)+' READY'+(kb?' · '+kb:''),x+w/2,uy,UI.acc,'center',11)}else if(left)hcap(LOADOUT.name(p),x+w/2,uy,UI.acc,'center',11)}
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
