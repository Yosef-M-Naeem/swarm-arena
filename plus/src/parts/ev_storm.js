// ===== STORMS: the hurricane of Ocean Reef and the two tornadoes of the Desert. Rules first, pictures below. =====
// Everything that moves balls here is a pure function of three numbers: r.me.e (seconds since the start), a0 (random start angle) and dir.
// Host, solo and online guests work out the same tilt, gusts, waves and tornado places from them. Only which balls a tornado holds is sent.
const STORM=(()=>{
 const LIM=.72; // cos of half the sand wedge of the desert: 88 degrees wide, so two tornadoes and the wedge together never hide half the floor
 const TAU=Math.PI*2,sm=(a,b,v)=>{v=(v-a)/(b-a);v=v<0?0:v>1?1:v;return v*v*(3-2*v)},CS=Math.cos,SN=Math.sin;
 // ---------- hurricane ----------
 const W0=3.2,WP=6.4,RISE=1.25,WV=640,BAND=250; // first wave, seconds between waves, seconds it rises before it breaks, its speed, how deep the pushing water is
 // the wave of this moment. t = seconds since it began to rise (-1: none), a = the way it runs, f = where its front is along that way
 function wave(r,o){const m=r.me,c=r.c,q=m.e-W0,i=Math.floor(q/WP),t=q-i*WP;o.i=i;if(q<0||W0+i*WP+RISE+2.6>m.dur){o.t=-1;return o}
  const N=r.N,s=((Math.floor(m.a0/TAU*N)+i*(N%3?3:N-1))%N+N)%N; // every side in turn: over one event all seats are treated alike
  o.s=s;o.a=s*TAU/N-Math.PI/2;o.t=t;o.f=-c.A-40+WV*(t-RISE);if(o.f-BAND>c.A+60)o.t=-1;return o}
 const wv={},K={x:0,y:0,g:0,gx:0,gy:0};
 // the lean of the deck (x, y: length 1 = as far as it goes) and the gust (g 0..1, blowing toward gx, gy). The 3D arena leans by exactly this.
 function lean(r){const m=r.me,e=m.e,as=m.a0+.7+m.dir*.33*e,sw=.85*SN(e*1.05)*sm(0,2.5,e),q=e<2?0:(e-2)%5.3,g=sm(0,.4,q)*(1-sm(1.3,2.1,q)),aw=m.a0+2.6+m.dir*.21*e;
  K.g=g;K.gx=CS(aw);K.gy=SN(aw);let x=CS(as)*sw+K.gx*g*.35,y=SN(as)*sw+K.gy*g*.35;wave(r,wv);
  if(wv.t>0){const k=.6*sm(RISE-.1,RISE+.25,wv.t)*(1-sm(RISE+.5,RISE+1.6,wv.t));x+=CS(wv.a)*k;y+=SN(wv.a)*k}
  const l=Math.hypot(x,y);if(l>1.1){x*=1.1/l;y*=1.1/l}const out=1-sm(m.dur-1.2,m.dur,e);K.x=x*out;K.y=y*out;K.g*=out;return K}
 // the same forces for host and guest. They turn a ball and speed it up, but only to a limit, so it always stays playable
 function push(r,b,ax,ay,h,top){const v0=Math.hypot(b.vx,b.vy);b.vx+=ax*h;b.vy+=ay*h;const v=Math.hypot(b.vx,b.vy),lim=Math.max(v0,top);if(v>lim){b.vx*=lim/v;b.vy*=lim/v}}
 function sea(r,b,h){const top=r.c.base(r.lv)*1.5;push(r,b,K.x*350+K.gx*K.g*260,K.y*350+K.gy*K.g*260,h,top);
  if(wv.t>RISE){const dx=CS(wv.a),dy=SN(wv.a),q=wv.f-(b.x*dx+b.y*dy);if(q>0&&q<BAND){const w=sm(0,30,q)*(1-sm(BAND*.5,BAND,q)),vd=b.vx*dx+b.vy*dy,want=Math.min(WV,top*1.05);if(vd<want){const k=(want-vd)*Math.min(1,4.2*h)*w;b.vx+=dx*k;b.vy+=dy*k}}}}
 // ---------- tornadoes ----------
 const REACH=190,GRAB=42,ROOM=4,OM=8.6; // how far one pulls, where it takes a ball, how many it holds, how fast they go round
 const tors=[{x:0,y:0,g:0,a:0},{x:0,y:0,g:0,a:0}];
 // place of tornado k: they walk round on opposite sides of the bowl, so they cannot meet, and stay 250 or more away from every goal line
 function tor(r,k,o=tors[k]){const m=r.me,e=m.e,a=m.a0+k*Math.PI+m.dir*.34*e+.3*SN(e*.43+k*2.1),d=r.c.A*(.405+.11*SN(e*.55+k*2.7+1));o.x=CS(a)*d;o.y=SN(a)*d;o.g=sm(0,1.6,e)*(1-sm(m.dur-1.3,m.dur-.2,e));o.a=a;return o}
 const free=b=>!b.bomb&&!b.mn&&b.hk==null&&!(b.cap>=0);
 function suck(r,b,h){for(let k=0;k<2;k++){const o=tors[k];if(o.g<.5||o.n>=ROOM)continue;const dx=o.x-b.x,dy=o.y-b.y,d=Math.hypot(dx,dy)||1;if(d>REACH)continue;const f=1500*(1-d/REACH)*o.g;push(r,b,(dx-dy*r.me.dir*-.55)/d*f,(dy+dx*r.me.dir*-.55)/d*f,h,r.c.base(r.lv)*1.4)}}
 // a held ball: round and round with the funnel, every ball on its own ring
 function spin(r,b,k,h){const o=tors[k],dx=b.x-o.x,dy=b.y-o.y,d=Math.hypot(dx,dy),R=24+b.id%4*10,q=d+(R-d)*Math.min(1,h*6),a=Math.atan2(dy,dx)+r.me.dir*OM*h,x=o.x+CS(a)*q,y=o.y+SN(a)*q;b.vx=(x-b.x)/h;b.vy=(y-b.y)/h;const v=Math.hypot(b.vx,b.vy);if(v>620){b.vx*=620/v;b.vy*=620/v}b.x+=b.vx*h;b.y+=b.vy*h}
 function sand(r,b,h){const m=r.me;if(b.hcd>0)b.hcd-=h;
  if(b.web>=9){const k=b.web-9,o=tors[k];b.th=(b.th||0)+h;b.cap=-1;spin(r,b,k,h);
   if(b.th>.75||o.g<.9){let s=b.ts;if(!(r.P[s]?.lives>0)){const al=MEV.alive(r);s=b.ts=al[Math.floor(Math.random()*al.length)]??0}
    const [gx,gy]=Engine.toW(r.c,s,(b.tx||0)*r.c.G,r.c.A),a=Math.atan2(gy-b.y,gx-b.x),v=Math.atan2(b.vy,b.vx),d=Math.abs(((a-v)%TAU+TAU+Math.PI)%TAU-Math.PI);
    if(d<.3||b.th>1.35||o.g<.9){const sp=r.c.base(r.lv)*1.4;b.vx=CS(a)*sp;b.vy=SN(a)*sp;b.web=0;b.th=0;b.hcd=1.4;b.surge=.8;b.spn=0;r.ev.push(['mevu',Math.round(b.x),Math.round(b.y),b.last])}}
   return true}
  if(b.hcd>0||!free(b))return false;suck(r,b,h);
  for(let k=0;k<2;k++){const o=tors[k];if(o.g<.95||o.n>=ROOM||m.dur-m.e<2.6||Math.hypot(b.x-o.x,b.y-o.y)>GRAB)continue;o.n++;b.web=9+k;b.th=0;b.hot=0;b.bolt=0;b.seek=0;const al=MEV.alive(r).filter(i=>i!==b.last);b.ts=al.length?al[Math.floor(Math.random()*al.length)]:0;b.tx=Math.random()*1.5-.75;return true}
  return false}
 // ---------- hooks for mapev.js and p6.js ----------
 const is=r=>r.me?.st==='on'&&(r.biome==='Reef'||r.biome==='Desert');
 function start(r){const m=r.me;m.e=0;m.wk=-1;m.a0=(Math.floor(Math.random()*r.N)+.15+Math.random()*.7)*TAU/r.N;m.dir=Math.random()<.5?1:-1}
 function prep(r){if(r.biome==='Reef')lean(r);else for(let k=0;k<2;k++){const o=tor(r,k);o.n=0;for(const b of r.balls)if(b.web===9+k)o.n++}}
 function tick(r){const m=r.me;m.e=m.dur-m.t;prep(r);if(r.biome==='Reef'&&wv.t>=RISE&&m.wk!==wv.i){m.wk=wv.i;r.ev.push(['mevk',Math.round(-CS(wv.a)*r.c.A),Math.round(-SN(wv.a)*r.c.A),-1])}}
 const ball=(r,b,h)=>r.biome==='Desert'?sand(r,b,h):(b.cap>=0||b.mn||b.hk!=null||sea(r,b,h),false);
 // online: [a0, e, [id, tornado or 2 = just thrown, ...]]
 function pack(r){const m=r.me;if(!is(r))return 0;const h=[];if(r.biome==='Desert')for(const b of r.balls)if(b.web>=9)h.push(b.id,b.web-9);else if(b.hcd>0)h.push(b.id,2);return [Math.round(m.a0*1e3)/1e3,Math.round(m.e*100)/100,h]}
 function unpack(r,a,rot){const m=r.me;if(!Array.isArray(a)||!is(r)){m.hd=null;return}m.a0=a[0]-rot;const e=a[1]+Math.min(.14,((typeof SOC!=='undefined'&&SOC.rtt)||0)/1000);m.e=m.e==null||Math.abs(m.e-e)>.3?e:m.e+(e-m.e)*.25;const h=m.hd={};for(let i=0;i<(a[2]||[]).length;i+=2)h[a[2][i]]=a[2][i+1];for(const b of r.balls)b.web=h[b.id]<2?9+h[b.id]:0;prep(r)}
 function guest(dt){const m=room.me;if(!is(room)||m.e==null)return;m.e=Math.min(m.dur,m.e+dt);prep(room)}
 // one small step of a ball on the guest's screen; true = the tornado moves it
 function guestBall(b,h){const m=room.me;if(!is(room)||m.e==null)return false;if(room.biome==='Reef'){sea(room,b,h);return false}const w=m.hd?.[b.id];if(w<2){spin(room,b,w,h);return true}if(w!==2&&free(b))suck(room,b,h);return false}
 const sfx={
  wave(x){const pan=auPanX(x);auVoice({w:'noise',a:.35,d:1.7,v:.075,lp:700,lp2:2600,gl:.5,pan,rv:.4,must:1});auVoice({w:'noise',at:.35,a:.15,d:1.6,v:.03,bp:2600,bp2:900,gl:1.4,pan,rv:.4});auVoice({w:'sine',f:62,f2:34,gl:.6,a:.05,d:.8,v:.12,pan})},
  sling(x){if(!auRate('mevu',.08))return;auVoice({w:'noise',a:.05,d:.32,v:.03,bp:500,bp2:2400,gl:.22,pan:auPanX(x),rv:.3})},
  gust(){if(ac&&!muted)auVoice({w:'noise',a:.5,d:1.5,v:.028,bp:420,bp2:760,gl:1,q:2.2,rv:.4})},
  thunder(k){if(ac&&!muted&&auRate('thun',3))auVoice({w:'noise',at:.5+k,a:.25,d:2.6,v:.05,lp:240,lp2:70,gl:2.2,rv:.6})}};

 // =================== PICTURES ===================
 // noise read from the shared little picture (world.js): one lookup instead of a long sum
 const NZ=wg2=>`uniform highp sampler2D uN3;float tz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return ${wg2?'textureLod(uN3,(mod(i,256.)+f+.5)/256.,0.)':'texture2D(uN3,(mod(i,256.)+f+.5)/256.)'}.r;}`;
 // the sky of the hurricane, laid over the fair one: a low torn ceiling that races past, a pale strip at the horizon, far light inside the clouds
 const SKY=`if(uStorm>.003){float yy=max(y,0.)+.085;vec2 cp=d.xz/yy*.62+vec2(uT*.05,uT*.021);float a=tz(cp*1.4),b=tz(cp*2.9+a*1.8+7.),e=tz(cp*6.3-a*1.5+21.),f=tz(cp*13.+b*2.+3.),n=a*.45+b*.3+e*.17+f*.08;
   float dk=smoothstep(.3,.68,n);vec3 g=mix(vec3(.036,.05,.062),vec3(.21,.262,.295),dk);g=mix(g,vec3(.12,.155,.18),.5*smoothstep(.55,1.,y));
   float hz=exp(-max(y,0.)*13.);g=mix(g,vec3(.27,.335,.36)*(.82+.3*n),hz*.8);float rs=tz(vec2(atan(d.x,-d.z)*11.+y*5.,2.))*tz(vec2(atan(d.x,-d.z)*37.+y*9.,5.));g*=1.-.55*smoothstep(.2,.55,rs)*exp(-pow((y-.09)*9.,2.));
   if(uBolt.z>.004){float m=max(dot(q,uBolt.xy),0.),z=(m-.9)*10.;g+=vec3(.5,.56,.68)*uBolt.z*pow(m,26.)*exp(-pow((y-.17)*5.5,2.))*(.25+1.1*dk);}
   if(y<0.)g=mix(vec3(.2,.26,.285),vec3(.02,.06,.075),1.-exp(y*7.));c=mix(c,g*mix(.62,1.,uDay),uStorm);sun_*=1.-uStorm;}`;
 function vis(o){
  const {fxs,WLD,world,KIND,A,N,QL,RED,wg2,TAN}=o,kit=fxs.kit,Q=QL==='low'?.4:QL==='med'?.7:1,U=WLD.U,col=h=>new THREE.Color(h),un=NZ(wg2);
  let k=0,s=0,gk=0,bt=4,bv=0,lastW=-1,lastG=false,fw=0;const me=()=>room.me,on=()=>is(room)&&me().e!=null;
  const v={dim:1,k:0};
  // 0..1: how much of the storm is here. It comes and goes in about 2.5 seconds; the warning already darkens the sky a little
  const level=dt=>{const m=me(),want=!playing||!m?0:m.st==='on'?1:m.st==='warn'?.22:0;k+=Math.max(-dt/2.5,Math.min(dt/2.5,want-k));s=v.k=k*k*(3-2*k)};
  if(KIND===5){
   const top=col(0x0f151b),hor=col(0x38464e),bot=col(0x06131a),haze=col(0x0c1a20),air0=U.uAir.value.x,haze0=U.uHaze.value.clone();
   // the breaker: a wall of water behind the rim that lifts, curls over and falls onto the deck
   const nu=QL==='low'?36:72,nv=QL==='low'?14:24,P=[],X=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(i/nu*2-1,j/nv,0);for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;X.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1)}
   const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));bg.setIndex(X);
   const u={uN3:U.uN3,uD:{value:new THREE.Vector2(1,0)},uR:{value:0},uB:{value:0},uF:{value:-9999},uW:{value:Math.min(690,A*TAN*1.22+90)},uS:{value:0},uV:{value:1}};
   const LIT='uniform vec3 uLit,uAmb;',br=kit.mesh(bg,kit.mat(`uniform vec2 uD;uniform float uR,uB,uW,uT;varying vec3 vW;varying vec2 vQ;varying float vE;${un}
     void main(){float a=position.x,v=position.y,ed=1.-smoothstep(.3,1.,abs(a)),n=tz(vec2(a*5.+uT*.35,uT*.5)),h=uR*ed*(.8+.4*n)*(1.-.75*uB*uB),H=290.*h,cu=mix(.25,1.,smoothstep(.55,1.,uR))*(.8+.3*n),R=46.*h+2.,x,y;
      float bs=-176.;if(v<.62){float q=v/.62;x=-330.*(1.-q);y=H*pow(q*q*(3.-2.*q),1.35);}else{float q=(v-.62)/.38,t=1.5708-q*(1.2+2.1*cu);x=cos(t)*R*1.35;y=H-R+sin(t)*R;}
      x+=26.*(tz(vec2(a*9.,v*3.-uT*.8))-.5)*ed;float X=-${(A+74).toFixed(1)}+uB*150.+x,Y=bs+y-uB*uB*18.;vec3 p=vec3(uD.x*X-uD.y*a*uW,Y,uD.y*X+uD.x*a*uW);vQ=vec2(a*uW,v);vE=ed*uR;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `uniform float uT,uB,uV;${LIT}varying vec3 vW;varying vec2 vQ;varying float vE;${un}
     void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW))),V=normalize(cameraPosition-vW);if(dot(n,V)<0.)n=-n;float a=tz(vec2(vQ.x*.035,vQ.y*9.-uT*2.6)),b=tz(vec2(vQ.x*.11+a*2.,vQ.y*22.-uT*4.)),l=.45+.55*max(0.,n.y*.6+n.x*.3+.4);
      float lip=smoothstep(.5,.72,vQ.y),st=smoothstep(.5,.72,a*.5+b*.42+lip*.34+uB*.5);vec3 L=uAmb*.75+uLit*.42;vec3 c=mix(vec3(.018,.1,.13),vec3(.09,.36,.38),smoothstep(.15,.75,vQ.y)*(.6+.4*b))*(.5+l)*L*1.25;
      c+=vec3(.05,.2,.19)*pow(1.-abs(dot(n,V)),2.)*L;c=mix(c,vec3(.86,.94,.96)*min(L*1.75,vec3(1.))*(.7+.4*l),st*(.4+.6*max(lip,uB)));float al=smoothstep(0.,.16,vE)*(1.-smoothstep(.22,.62,uB))*smoothstep(0.,.1,vQ.y);al*=mix(1.,smoothstep(.4,.62,b*.7+.5*a),min(1.,uB*2.2));al*=uV*smoothstep(90.,300.,distance(vW,cameraPosition));if(al<.02)discard;gl_FragColor=vec4(c*al,al);}`,u,{side:THREE.DoubleSide,depthWrite:true}),-4);
   // the wash: water and foam lying on the deck, one sheet draped over the curved floor
   const sg=QL==='low'?48:96,sr=14,Ps=[],Xs=[],R1=A/Math.cos(Math.PI/N)+4;for(let j=0;j<=sr;j++)for(let i=0;i<=sg;i++){const t=i/sg*TAU,r=R1*j/sr,x=CS(t)*r,z=SN(t)*r;Ps.push(x,o.fl(x,z)+2.6,z)}for(let j=0;j<sr;j++)for(let i=0;i<sg;i++){const a=j*(sg+1)+i;Xs.push(a,a+1,a+sg+1,a+1,a+sg+2,a+sg+1)}
   const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(Ps,3));wg.setIndex(Xs);
   const wash=kit.mesh(wg,kit.mat(`varying vec2 vP;varying float vS;varying vec3 vW;${kit.FLG}void main(){vP=position.xz;vS=side(vP);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `uniform float uT,uF,uS;uniform vec2 uD;${LIT}varying vec2 vP;varying float vS;varying vec3 vW;${un}
     void main(){float s=dot(vP,uD),t=dot(vP,vec2(-uD.y,uD.x)),w=tz(vec2(t*.011,uT*.35))*.62+tz(vec2(t*.035+4.,uT*.7))*.38,x=uF+(w-.5)*120.-s;if(x<0.||x>620.||vS>${(A+1).toFixed(1)})discard;
      vec2 p=vec2(s-uF*.72,t);float a=tz(p*.03+uT*.15),b=tz(p*.075+a*1.6),e=tz(p*.19+b),c1=abs(a*.5+b*.35+e*.15-.5)*2.;
      float lead=1.-smoothstep(10.,64.,x+34.*(e-.5)+20.*(b-.5)),lace=1.-smoothstep(.05,mix(.42,.1,smoothstep(20.,330.,x)),c1),deep=1.-smoothstep(120.,330.,x),wet=1.-smoothstep(260.,620.,x);
      float foam=max(lead*(.72+.28*e),lace*(.25+.6*deep)*wet)*smoothstep(0.,5.,x);vec3 V=normalize(cameraPosition-vW),L=uAmb*.75+uLit*.42;float fr=pow(1.-max(V.y,0.),3.);
      vec3 wa=mix(vec3(.03,.17,.2),vec3(.13,.42,.43),b)*L+vec3(.3,.36,.4)*fr*.5;float o=max(foam*.88,deep*.42+wet*.16)*uS;vec3 c=mix(wa,vec3(.88,.95,.97)*min(L*1.7,vec3(1.)),foam);gl_FragColor=vec4(c*o,o);}`,u,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),-3.5);
   for(const m of [br,wash]){m.visible=false;m.userData.noMir=1}
   // what the gusts carry: long pale streaks low over the deck
   const wind=kit.air({n:RED?40:170,box:A+90,y0:6,y1:150,size:1.9,pic:1,col:0xf2fafc,col2:0xc4dce4,alpha:.85,glow:.35,sway:5,stretch:.075,vel:[0,0,0]},2.2);
   v.sky=(sky,sun,hemi)=>{if(!s)return;sky.uTop.value.lerp(top,s);sky.uHor.value.lerp(hor,s*.92);sky.uBot.value.lerp(bot,s);sun.intensity*=1-.34*s;hemi.intensity*=1-.05*s};
   v.world=dt=>{U.uStorm.value=s;U.uAir.value.x=air0*(1+.8*s);U.uHaze.value.copy(haze0).lerp(haze,s);if(s){U.uSunC.value.multiplyScalar(1-.72*s);U.uAmbS.value.multiplyScalar(1-.4*s);U.uAmbG.value.multiplyScalar(1-.4*s)}
    // far lightning: slow and soft, only inside the clouds
    if(s>.8&&dt>0&&!RED&&(bt-=dt)<=0){bt=6+Math.random()*6;bv=1;const a=(Math.random()-.5)*2.6;U.uBolt.value.set(SN(a),-CS(a),0);if(on())sfx.thunder(Math.random())}
    bv=Math.max(0,bv-dt*.85);U.uBolt.value.z=s*bv*sm(0,.2,1-bv)*(.8+.2*SN(bv*21))};
   v.step=(dt,T)=>{const w=on(),f=w?lean(room):null;v.lean=f;
    fxs.rainWind(s,f?f.gx*(.22+.7*f.g)+f.x*.3:0,f?f.gy*(.22+.7*f.g)+f.y*.3:0);
    gk+=((f?f.g:0)-gk)*Math.min(1,dt*6);wind.set(gk*Math.min(1,fxs.amount()/(QL==='low'?.35:QL==='med'?.65:1)));if(f){wind.u.uVel.value.set(f.gx*1350,-14,f.gy*1350);if(f.g>.2&&!lastG&&dt>0)sfx.gust();lastG=f.g>.2}
    const run=w&&wv.t>=0;br.visible=run&&wv.t<RISE+.75;wash.visible=run&&wv.t>RISE;if(!run)return;
    const c=CS(wv.a),z=SN(wv.a),b=Math.max(0,Math.min(1,(wv.t-RISE+.12)/.75));u.uD.value.set(c,z);u.uR.value=sm(0,RISE,wv.t);u.uB.value=b;u.uF.value=wv.f;u.uS.value=s;
    // a wave that comes from your own side stands between you and your ship: seen from behind it is thin, and right behind your ship it is not drawn
    const q=o.camera.position,far=-(q.x*c+q.z*z)/Math.max(1,Math.hypot(q.x,q.y*.5,q.z)),FPn=playing&&FPV.on();u.uV.value=FPn&&FPV.chase?1-sm(.5,.8,far):1-(FPn?.55:.62)*sm(.35,.75,far);
    // spray: a white burst where it hits the rim, then drops along the running front
    if(dt<=0)return;if(wv.t>=RISE&&lastW!==wv.i){lastW=wv.i;for(let j=-4;j<=4;j++){const q=j/4*A*TAN*.92,X=-c*(A-26)-z*q,Y=-z*(A-26)+c*q;fxs.burst('smoke',X,Y,34,{n:3,col:0xdfeef2,col2:0xb8d2da,r:34,dir:wv.a,spread:1.1,speed:150,up:120,size:1.15,life:.75,alpha:.4});fxs.burst('drop',X,Y,40,{n:16,col:0xf2fbff,col2:0xa8d4de,r:36,dir:wv.a,spread:1.3,speed:330,up:300,size:1.3,life:1.2})}}
    if(wv.t>RISE&&(fw-=dt)<=0&&wv.f<A-40){fw=.05;const q=(Math.random()*2-1)*A*.85,X=c*(wv.f-14)-z*q,Y=z*(wv.f-14)+c*q;if(Math.hypot(X,Y)<A-20)fxs.burst('drop',X,Y,5,{n:7,col:0xffffff,col2:0xbfe2ea,r:26,dir:wv.a,spread:1.2,speed:240,up:130,life:.8})}}}
  else{ // ---- desert: both funnels are one drawing, the dust and grit round them another
   const TP=[new THREE.Vector4(),new THREE.Vector4()],u={uN3:U.uN3,uTor:{value:TP},uDir:{value:1}},nu=QL==='low'?28:48,nv=QL==='low'?16:30,L=QL==='low'?2:3,P=[],X=[];
   for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(i/nu,j/nv,0);for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;X.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1)}
   const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(X);const ly=[];for(let q=0;q<L;q++)for(let t=0;t<2;t++)ly.push(t,L===2?[.62,1][q]:[.42,.72,1][q],q*.37+t*.19);g.setAttribute('ly',new THREE.InstancedBufferAttribute(new Float32Array(ly),3));g.instanceCount=L*2;
   const BEND=`vec2 bend(float v,float k){return (vec2(sin(v*2.9+uT*1.25+k*2.4),cos(v*2.3+uT*1.02+k*4.1))*30.+vec2(sin(v*6.1-uT*2.1+k),cos(v*5.3-uT*1.8))*8.)*v;}`;
   const fun=kit.mesh(g,kit.mat(`attribute vec3 ly;uniform vec4 uTor[2];uniform float uDir;uniform float uT;varying vec3 vW,vN;varying vec4 vL;${kit.FLG}${BEND}
     void main(){vec4 t=ly.x<.5?uTor[0]:uTor[1];float a=position.x*6.2831853,v=position.y,H=262.*mix(.35,1.,t.z),r=(13.+86.*pow(v,1.75)+15.*exp(-v*15.))*ly.y*mix(.25,1.,t.z);r*=1.+.1*sin(a*2.+v*8.-uT*5.*uDir)+.06*sin(a*3.-v*15.-uT*7.*uDir);
      vec2 b=bend(v,ly.x),q=vec2(cos(a),sin(a));vec3 p=vec3(t.x+b.x+q.x*r,0.,t.y+b.y+q.y*r);p.y=fl(t.xy)+3.+v*H;vL=vec4(a,v,ly.z,t.z);vN=normalize(mat3(modelMatrix)*vec3(q.x,-.35,q.y));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `uniform float uT,uDir;uniform vec3 uLit,uAmb,uSunW2;varying vec3 vW,vN;varying vec4 vL;${un}
     void main(){float v=vL.y,a=vL.x-uDir*(v*-4.6+uT*(6.4-vL.z*2.2));vec2 q=vec2(cos(a),sin(a));float n=tz(q*2.1+vec2(20.+vL.z*31.,v*5.-uT*1.1)),m=tz(q*5.5+vec2(60.+vL.z*17.,v*11.-uT*2.)),s=tz(vec2(dot(q,vec2(3.,7.))+90.,v*3.+vL.z*9.));
      vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float e=abs(dot(N,V)),d=n*.55+m*.3+s*.15;float o=smoothstep(.0,.5,e)*(.16+.7*smoothstep(.32,.68,d))*vL.w;o*=1.-smoothstep(.6,1.,v+(n-.5)*.35);o*=.62+.38*smoothstep(.02,.2,v);o*=smoothstep(60.,190.,length(cameraPosition-vW));
      float l=.5+.5*dot(N,uSunW2);vec3 c=mix(vec3(.5,.31,.17),vec3(.97,.8,.55),clamp(d*1.1+.35*l-.18,0.,1.))*(uAmb*.62+uLit*(.42+.42*l));if(o<.004)discard;gl_FragColor=vec4(c*o,o);}`,Object.assign(u,{uSunW2:U.uSunD2}),{side:THREE.DoubleSide}),2.4);
   // foot: rolling dust, and grit that climbs in the funnel
   const n1=Math.round(34*Q),n2=Math.round(120*Q),n=(n1+n2)*2,sd=new Float32Array(n*4),fg=kit.quadG();for(let i=0;i<n;i++){sd[i*4]=i&1;sd[i*4+1]=Math.random();sd[i*4+2]=Math.random();sd[i*4+3]=i<n1*2?Math.random()*.99:1+Math.random()*.99}fg.setAttribute('sd',new THREE.InstancedBufferAttribute(sd,4));
   const foot=kit.mesh(fg,kit.mat(`attribute vec4 sd;uniform vec4 uTor[2];uniform float uDir;uniform float uT;varying vec2 vQ,vR;varying vec4 vC,vM;varying float vH;${kit.FLG}${kit.PXG}${BEND}
     void main(){vec4 t=sd.x<.5?uTor[0]:uTor[1];gl_Position=vec4(2.,2.,2.,1.);vQ=position.xy;if(t.z<.02)return;float gr=step(1.,sd.w),f=fract(uT*mix(.42,.3+.35*sd.z,gr)+sd.y),a=sd.z*6.2831853+uDir*(uT*mix(1.7,4.6,gr)+f*mix(2.4,9.,gr)),r,y,s,al;vec2 c0=vec2(0.);
      if(gr<.5){r=mix(16.,104.,pow(f,.75))*(.75+.4*fract(sd.w*7.3));y=5.+34.*f*fract(sd.w*3.1);s=mix(20.,58.,f);al=.3*smoothstep(0.,.12,f)*(1.-smoothstep(.35,1.,f));}
      else{float v=f*.86;r=(19.+92.*pow(v,1.7))*(.75+.5*fract(sd.w*5.7));y=v*262.;c0=bend(v,sd.x);s=1.1+1.3*fract(sd.w*9.1);al=.85*smoothstep(0.,.06,f)*(1.-smoothstep(.6,1.,f));}
      vec3 p=vec3(t.x+c0.x+cos(a)*r*t.z,0.,t.y+c0.y+sin(a)*r*t.z);p.y=fl(gr<.5?p.xz:t.xy)+2.+y*t.z;vec4 c=viewMatrix*modelMatrix*vec4(p,1.);float z=-c.z;if(z<5.)return;al*=t.z*(gr<.5?smoothstep(60.,240.,z):fit(s,z));if(al<.004)return;
      float q=sd.y*6.28+f*2.*uDir;vec2 ax=vec2(cos(q),sin(q));c.xy+=ax*position.x*s+vec2(-ax.y,ax.x)*position.y*s;gl_Position=projectionMatrix*c;vR=ax;vC=vec4(mix(vec3(.72,.49,.28),vec3(.97,.83,.6),fract(sd.w*4.7)),al);vM=vec4(.05,gr<.5?.1+.35*f:.25,gr<.5?2.+floor(sd.y*3.99):0.,s*.5);vH=gr<.5?p.y-fl(p.xz)+ax.y*position.x*s+ax.x*position.y*s:99.;}`,kit.SPF,u),2.5);
   for(const m of [fun,foot]){m.visible=false;m.userData.noMir=1}
   const dark=col(0x1c0f08),dust=col(0xe8c48c);let i0=false;
   v.step=(dt,T)=>{const w=on();u.uDir.value=me()?.dir||1;for(let t=0;t<2;t++){const p=TP[t];if(w){const q=tor(room,t);p.set(q.x,q.y,q.g,0)}else p.z*=Math.max(0,1-dt*3);if(p.z<.02)p.z=0;
      else{fxs.decal('soft',p.x,p.y,92,{col:dark,alpha:.5*p.z,glow:0});fxs.decal('hazard',p.x,p.y,REACH*.62,{p:2,col:dust,alpha:.5*p.z,glow:.05,q:t*2})}}
     fun.visible=foot.visible=TP[0].z>0||TP[1].z>0}}
  v.level=level;return v}
 // a held ball climbs a little inside the funnel (only the picture: the rules keep it on the floor)
 const lift=(v,b,dt)=>{const w=b.web>=9?12+b.id%4*15:0;v.lf=v.id===b.id?(v.lf||0)+(w-(v.lf||0))*Math.min(1,dt*(w?5:9)):w;return v.lf};
 return {LIM,start,tick,ball,pack,unpack,guest,guestBall,tor,lean,wave,vis,lift,SKY,NZ,sfx,W0,WP,RISE}
})();
