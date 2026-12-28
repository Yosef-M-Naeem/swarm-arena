// The eight landscapes of world.js. Each one gets the tool box G and puts its things into the scene. Index = PALETTES kind.
(()=>{
 const tau=Math.PI*2,rad=Math.PI/180,L=WORLD.LANDS;
 const xz=(d,r)=>[Math.sin(d*rad)*r,-Math.cos(d*rad)*r];
 // a gliding bird: body, tail and two flapping wings (+z = forward)
 function bird(G,body,wing,tip,span=1){const b=G.B();b.lathe([[0,-13],[1.6,-10],[3.4,-3],[3.6,4],[2.3,10],[2.2,13],[0,17]],7,{r:[Math.PI/2,0,0],c:body,k:4});
  b.box(5,.5,7,0,0,-14,wing,4);for(const s of [-1,1]){b.box(17*span,.7,9,s*(2+8.5*span),.6,1.5,wing,7);b.box(13*span,.5,6,s*(2+23*span),.6,-1,tip,7,s*.32)}return b.done()}
 const flock=(G,g,n,o)=>G.many(g,Array.from({length:n},(_,i)=>{const s=i%2&&o.both?-1:1;return [[G.rnd(-1,1)*(o.cx||200),G.rnd(-1,1)*(o.cx||200)+(o.cz||0),G.rnd(...o.r),G.rnd(...o.r)],[G.rnd(...o.y),s*G.rnd(...o.sp),o.group?Math.floor(i/o.group)*2.1+G.rnd(.35):G.rnd(tau)],[G.rnd(...o.s),G.rnd(6,26),G.rnd(.25,.6),s*-(o.bank??.22)]]}),'orbit',{life:1,flap:o.flap||5,bobr:.12});
 // ===== 0 JUNGLE: a green bowl of hills, giant trees with vines, karst towers with waterfalls, a stepped temple, birds and butterflies =====
 L[0]=G=>{const {A,GY,rnd,fbm,ridge,ss,mix,B}=G;
  const H=(x,z,r=Math.hypot(x,z))=>GY+ss(700,5200,r)*430+ss(4200,9000,r)*560+(fbm(x/900+3,z/900+7)-.45)*mix(120,520,ss(600,3400,r))+ridge(x/3600+4,z/3600+1)*1250*ss(4200,8200,r);
  G.land(H,`float m=fbm(p/170.),l=vn(p/34.),k=f3(vW/300.);n=bump(n,p/46.,.9);vec3 g=mix(vec3(.09,.2,.075),vec3(.3,.46,.13),smoothstep(.2,.75,m*.8+l*.35));g=mix(g,vec3(.44,.5,.18),smoothstep(.62,.8,k)*.5);
   float st=smoothstep(.72,.55,n.y);g=mix(g,vec3(.34,.31,.24)*(.7+.5*l),st*.8);
   float rv=abs(p.x-420.-520.*sin(p.y/1500.)-180.*sin(p.y/520.)),w=smoothstep(120.,95.,rv)*step(vW.y,${GY+260}.);c=lit(g,n,.3);
   if(w>0.){vec3 r=reflect(-v,normalize(vec3(vn(p/20.+uT*.4)-.5,7.,vn(p/20.-uT*.3)-.5)));c=mix(c,mix(vec3(.05,.2,.18),skyAt(r),.25+.6*pow(1.-v.y,3.)),w);}
   c*=1.-.45*shade(p);`);
  // the forest: round crowns, thinner towards the horizon
  const rows=[],n=G.LO?330:G.HI?720:480;while(rows.length<n){const r=560+Math.pow(rnd(),.62)*5000,a=rnd(tau),x=Math.cos(a)*r,z=Math.sin(a)*r,h=H(x,z,r);if(Math.abs(x-420-520*Math.sin(z/1500)-180*Math.sin(z/520))<190)continue;const s=rnd(80,150)*(1+r/5200),t=rnd();rows.push([[x,h+s*.55,z,s],[rnd(tau),rnd(.75,1.2),0],null,t<.12?[1.25,1.05,.5]:[rnd(.7,1.1),rnd(.8,1.1),rnd(.6,.95)]])}
  const crown=G.lump(1,.34,3,true);{const c=[],k=[];for(let i=0;i<crown.attributes.position.count;i++){c.push(.24,.4,.13);k.push(3)}crown.setAttribute('color',new THREE.Float32BufferAttribute(c,3));crown.setAttribute('aK',new THREE.Float32BufferAttribute(k,1))}
  G.many(crown,rows.map(r=>[r[0],r[1],null,r[3]]),'scatter',{sway:1});
  // karst towers
  const b=B(),rock=(x,z,top,R,sd)=>{const y0=H(x,z)-80,h=top-y0,rg=[];for(let j=0;j<=11;j++){const t=j/11;rg.push([R*(1.22-.42*t+.2*Math.sin(t*9+sd))*(t>.93?.72:1),t*h])}rg.push([R*.3,h+R*.16],[0,h+R*.2]);
   b.lathe(rg,G.LO?14:26,{p:[x,y0,z],bend:(a,t)=>.8+.5*fbm(Math.cos(a)*1.7+sd*3,Math.sin(a)*1.7+t*3.4,3),c:(X,Y,Z)=>{const t=Y/h,g=fbm(X/60+sd,Z/60+Y/90,3);return t>.95||g>.56?[.24,.38,.13]:[.52*(.8+.4*g),.5*(.8+.4*g),.42*(.8+.4*g)]},k:0});
   const m=G.LO?4:9;for(let i=0;i<m;i++){const a=rnd(tau),q=rnd(.1,.8)*R;b.geo(crown,{p:[x+Math.cos(a)*q,top+R*.12,z+Math.sin(a)*q],s:[rnd(38,70),rnd(34,60),rnd(38,70)],c:[0x3f6a24,0x55803a,0x6d8c34][i%3],k:3})}};
  const KA=[[-31,2900,640,190],[-24,3400,880,230],[-15,4300,760,240],[24,3000,560,170],[33,3700,900,250],[44,2700,480,180],[12,5200,900,260],[-52,2900,700,220],[-78,3300,820,260],[70,3100,760,230],[104,3300,700,230],[140,3500,820,250],[-120,3300,760,240],[-160,3600,860,260],[180,3300,640,220]];
  const falls=[];KA.forEach(([d,r,t,R],i)=>{const [x,z]=xz(d,r);rock(x,z,t,R,i+1);if([1,4,7,9,12].includes(i)){const l=Math.hypot(x,z),k=R*1.02;falls.push([x-x/l*k,t-40,z-z/l*k,R*.42,t-40-H(x,z)])}});
  // giant trees: buttress roots, branches, layered crowns, hanging vines
  const tree=(x,z,top,R)=>{const y0=H(x,z)-30,h=top-y0,c=0x6a5540;b.lathe([[R*3.2,0],[R*1.9,h*.05],[R*1.25,h*.14],[R,h*.35],[R*.86,h*.7],[R*.6,h*.9],[0,h]],16,{p:[x,y0,z],bend:(a,t)=>1+.32*Math.max(0,1-t*2.6)*Math.sin(a*5)+.08*Math.sin(a*9),c:(X,Y,Z)=>{const g=.75+.5*fbm(X/14,Y/60+Z/14,2);return [.43*g,.34*g,.25*g]}});
   const nb=G.LO?4:7;for(let i=0;i<nb;i++){const a=i/nb*tau+rnd(.6),q=rnd(R*4.5,R*8.5),yb=top-h*rnd(.1,.3),e=[x+Math.cos(a)*q,yb+rnd(30,110),z+Math.sin(a)*q],s=rnd(R*3,R*4.6);b.bar([x,yb-40,z],e,R*.34,c);
    for(const [ox,oy,oz,f] of [[0,0,0,1],[s*.55,-s*.14,s*.3,.66]])b.geo(G.big,{p:[e[0]+ox,e[1]+s*.2+oy,e[2]+oz],r:[0,rnd(6),0],s:[s*f,s*.52*f,s*f],c:[0x3d6622,0x4c7a2c,0x618a34,0x33591f][(i+(f<1?1:0))%4],k:3});
    if(!G.LO)for(let v=0;v<4;v++){const vx=e[0]+rnd(-s,s)*.8,vz=e[2]+rnd(-s,s)*.8,vl=rnd(90,330);b.bar([vx,e[1],vz],[vx+rnd(-8,8),e[1]-vl,vz],3.2,0x4d7030);if(v<2)b.geo(crown,{p:[vx,e[1]-vl*rnd(.3,1),vz],s:[9,20,9],c:0x6a9038,k:3})}}
   b.geo(G.big,{p:[x,top+R*1.4,z],s:[R*4.6,R*2.5,R*4.6],c:0x567f2e,k:3})};
  G.big=G.lump(G.LO?1:3,.36,8,true);
  for(const [d,r,t,R] of [[-41,1500,560,44],[-20,2250,520,46],[37,1650,600,46],[55,1450,520,42],[17,2500,560,48],[-66,1500,640,48],[-95,1700,560,46],[88,1500,600,46],[120,1700,560,46],[158,1800,620,48],[-140,1700,600,48],[-172,1900,560,46]])tree(...xz(d,r),t,R);
  // stepped temple in a clearing
  {const [x,z]=xz(-8.5,3000),y0=H(x,z)-60,top=560,st=8,h=(top-y0)/st,ry=.32,W=1060;
   const pl=(w,hh,d,ox,oy,oz,c,k=8)=>{const cs=Math.cos(ry),sn=Math.sin(ry);b.box(w,hh,d,x+cs*ox+sn*oz,oy,z-sn*ox+cs*oz,c,k,ry)};
   for(let i=0;i<st;i++){const w=W*(1-i*.098);pl(w,h,w,0,y0+h*(i+.5),0,i%2?0x9c947a:0x8d866c);pl(w+18,14,w+18,0,y0+h*(i+1)-5,0,0x6f7a48)}
   for(let i=0;i<st*3;i++){const t=(i+.5)/(st*3),w=W*(1-t*st*.098);pl(170,h/3+6,60,0,y0+h*st*t,w/2+22,0xb0a888,8)}for(const s of [-1,1])for(let i=0;i<st;i++){const w=W*(1-i*.098);pl(26,h+14,84,s*102,y0+h*(i+.5),w/2+24,0x7f785f)}
   const tw=W*.2;for(let i=0;i<4;i++)pl(24,96,24,(i-1.5)*62,top+48,tw/2,0xa39b80);pl(tw,96,tw*.6,0,top+48,-20,0x6a6450);pl(56,74,8,0,top+37,tw/2-60,0x15140f,0);pl(tw+40,30,tw+50,0,top+110,0,0x8d866c);pl(tw*.7,60,tw*.6,0,top+150,0,0x9c947a);pl(tw*.8,12,tw*.7,0,top+184,0,0x6f7a48);
   for(const s of [-1,1]){pl(20,22,20,s*150,y0+h*st*.62,W*.36,0xffb45a,1)}}
  G.solid(b);
  // waterfalls
  {const P=[],U2=[],I=[];falls.forEach(([x,y,z,w,h],i)=>{const l=Math.hypot(x,z),tx=-z/l*w/2,tz=x/l*w/2,ox=-x/l,oz=-z/l,b0=P.length/3;for(let j=0;j<=8;j++){const t=j/8,o=22+38*Math.pow(t,.5);for(const s of [-1,1]){P.push(x+tx*s*(1+t*.5)+ox*o,y+14-t*h,z+tz*s*(1+t*.5)+oz*o);U2.push(s*.5+.5+i*3,1-t)}}for(let j=0;j<8;j++){const a=b0+j*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}});
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U2,2));g.setIndex(I);
   G.add(g,new THREE.ShaderMaterial({uniforms:G.U,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec3 vW;varying vec2 vU;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:`${G.GL}varying vec3 vW;varying vec2 vU;void main(){float x=fract(vU.x/3.)*3.,t=(1.-vU.y);float q=sqrt(t+.04)*9.;float s=fbm(vec2(vU.x*9.,q-uT*1.15))*.6+fbm(vec2(vU.x*23.,q*1.7-uT*1.9))*.5;float e=smoothstep(0.,.2+.1*s,x)*smoothstep(1.,.8-.1*s,x);vec3 c=mix(vec3(.5,.7,.74),vec3(.97,.99,1.),smoothstep(.28,.62,s))*(uAmbS*1.2+uSunC*.5);gl_FragColor=vec4(air(c,vW),e*smoothstep(.12,.42,s+.12+t*.1));}`}),4);
   const uF={uF:{value:falls.map(f=>new THREE.Vector4(f[0],f[1]-f[4]*.72,f[2],f[3]))}};
   G.motes(60,`int i=int(floor(idx*5.));vec4 f=uF[0];for(int k=0;k<5;k++)if(k==i)f=uF[k];float t=fract(aR.x+uT*.1);w=vec3(f.x*(1.-.03*t),f.y+t*150.,f.z*(1.-.03*t))+(aR.yzw-.5)*vec3(1.6,.5,1.6)*f.w;s=60.+120.*t;vA=.3*sin(t*3.14);vC=mix(uHor,vec3(1.),.5);`,{u:uF,decl:'uniform vec4 uF[5];',frag:G.PUFF,max:220})}
  // macaws in pairs, white egrets far off, butterflies near the rim
  flock(G,bird(G,0xc8452c,0x2f6fb4,0xe8b83a),8,{r:[850,1250],y:[190,330],sp:[.09,.13],s:[1.15,1.5],flap:9,group:2,cx:80});
  flock(G,bird(G,0xf0eee4,0xf6f4ec,0xd8d8d0),14,{r:[1900,2500],y:[330,520],sp:[.035,.05],s:[2,2.6],flap:4,group:7,cx:160});
  G.motes(260,`float p=aR.w*6.28;w=vec3((aR.x-.5)*3000.,-140.+aR.y*460.,(aR.z-.5)*3000.)+vec3(sin(uT*.3*(.5+aR.w)+p)*46.,sin(uT*.5+p*3.)*22.,cos(uT*.26+p*2.)*46.);float b=pow(max(0.,sin(uT*(.6+aR.w)+p*5.)),2.);s=3.2;vA=(.25+.75*b)*mix(.45,1.,1.-uDay);vC=mix(vec3(.95,.93,.6),vec3(.8,1.,.42),1.-uDay);`,{add:1,max:7});
 };
 // ===== 1 SPACE: a ringed giant, a living blue world, moons, a turning station, an asteroid stream, ships, rockets and meteors =====
 L[1]=G=>{const {rnd,B,ridge}=G;
  const P1=xz(-30,13500),P2=xz(33,14500),P3=xz(9,15500),P4=xz(118,13000),P5=xz(-128,14000);
  // the giant: storm bands that shear past each other, a red eye, the shadow of its ring
  const tl=.36,big=G.planet(`vec3 q=spin(vO,uT*.02);float lat=q.y+.018*f3(q*vec3(5.,14.,5.))-.01,w=f3(vec3(q.x*3.,lat*26.,q.z*3.)+f3(q*vec3(7.,20.,7.))*1.1),b=.5+.5*sin(lat*27.+w*2.2);c=mix(vec3(.55,.33,.24),vec3(.93,.77,.58),smoothstep(.15,.85,b));c=mix(c,vec3(.98,.92,.8),smoothstep(.62,.95,w+.25*b));c=mix(c,vec3(.42,.3,.34),smoothstep(.55,1.,abs(vO.y))*.7);
    vec2 e=vec2(atan(q.x,q.z)-.4,q.y+.34)*vec2(1.,2.3);float r=length(e);c=mix(c,vec3(.78,.32,.2)*(.8+.4*sin(r*60.+w*6.)),smoothstep(.24,.17,r));at_=vec3(.85,.66,.5);
    vec3 up=vec3(sin(-uTilt),cos(uTilt),.34);up=normalize(up);float s=dot(-vN,up)/dot(uSunD2,up);vec3 h=vN+uSunD2*s;float l=length(h);if(s>0.)sh=1.-.55*smoothstep(1.3,1.36,l)*smoothstep(2.2,2.1,l)*(.6+.4*sin(l*60.));`,2350,P1[0],3150,P1[1],{tilt:tl,halo:0x7a5a40});
  {const g=new THREE.RingGeometry(1.28,2.25,G.LO?64:160,1),m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:G.U,side:THREE.DoubleSide,transparent:true,depthWrite:false,vertexShader:'varying vec3 vP,vO;void main(){vO=position;vP=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 uSunD2;varying vec3 vP,vO;${G.NOISE}void main(){float r=length(vO.xy),b=vn(vec2(r*34.,1.))*.5+vn(vec2(r*110.,5.))*.35+.2;float gap=smoothstep(.012,.03,abs(r-1.86))*smoothstep(.006,.014,abs(r-1.52));float a=smoothstep(1.28,1.36,r)*smoothstep(2.25,2.12,r)*b*gap;
     vec3 p=vP/2350.;float t=dot(p,uSunD2);float l=length(p-uSunD2*t);float s=t<0.?smoothstep(.95,1.04,l):1.;gl_FragColor=vec4(mix(vec3(.62,.5,.42),vec3(.98,.9,.78),b)*(.12+1.*s),a*.92);}`}));
   m.position.copy(big.position);m.scale.setScalar(2350);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(Math.sin(-tl),Math.cos(tl),.34).normalize());m.frustumCulled=false;m.renderOrder=5;G.scene.add(m)}
  G.planet(L.earth('.03','.038'),1050,P2[0],3500,P2[1],{tilt:-.3,halo:0x4a84d8});
  const ROCKY=(a,b,s)=>`vec3 q=spin(vO,uT*.012);float m=f3(q*3.+${s}),d2=f3(q*9.);vec2 g;float cr=0.;for(int i=0;i<2;i++){vec3 p=q*(i==0?4.:9.),ip=floor(p),fp=fract(p)-.5-(vec3(h31(ip),h31(ip+3.),h31(ip+8.))-.5)*.4;float r=length(fp),R=.16+.2*h31(ip+5.);cr+=(smoothstep(R,R*.6,r)*.3-smoothstep(.05,0.,abs(r-R))*.22)*step(.35,h31(ip+9.));}c=mix(${a},${b},m*1.1)*(.8+.35*d2)*(1.-cr);at_=vec3(.4,.38,.42);`;
  G.planet(ROCKY('vec3(.3,.29,.31)','vec3(.72,.69,.66)','4.'),300,P2[0]-2300,5000,P2[1]+500,{air:.25});
  G.planet(ROCKY('vec3(.36,.16,.12)','vec3(.82,.48,.3)','9.'),620,P3[0],1150,P3[1],{halo:0x7a3a24});
  G.planet(`vec3 q=spin(vO,uT*.02);float w=f3(vec3(q.x*2.,q.y*12.,q.z*2.));c=mix(vec3(.2,.46,.54),vec3(.66,.86,.86),w);at_=vec3(.5,.85,.95);`,1500,P4[0],2600,P4[1],{halo:0x3a8a90});
  G.planet(ROCKY('vec3(.26,.22,.34)','vec3(.62,.52,.7)','2.'),1200,P5[0],2900,P5[1],{halo:0x5a4a80});
  // the station: hub, spokes, two rings with lit windows, solar wings
  {const b=B(),R=360,T=(r,t,y,c,k)=>b.geo(new THREE.TorusGeometry(r,t,10,G.LO?32:72),{p:[0,y,0],r:[Math.PI/2,0,0],c,k});T(R,30,0,0xc9ccd4,4);T(R*.62,16,60,0x9a9eac,4);for(let i=0;i<48;i++){const a=i/48*tau;if(i%4)b.box(4,9,16,Math.cos(a)*(R+29),4,Math.sin(a)*(R+29),i%3?0xffd79a:0xcfe4ff,1,-a);b.box(12,64,12,Math.cos(a)*(R-6),0,Math.sin(a)*(R-6),0x7e8494,4,-a)}
   b.lathe([[0,-260],[16,-255],[16,-150],[54,-130],[66,-60],[66,70],[46,110],[46,150],[20,170],[16,280],[0,300]],20,{c:0xd4d6dc,k:4});for(let j=0;j<3;j++)for(let i=0;i<12;i++){const a=i/12*tau;b.box(3,8,9,Math.cos(a)*66,-40+j*40,Math.sin(a)*66,0xffe0b0,1,-a)}
   for(let i=0;i<6;i++){const a=i/6*tau;b.bar([Math.cos(a)*50,0,Math.sin(a)*50],[Math.cos(a)*(R-20),0,Math.sin(a)*(R-20)],15,0x8a90a0,4)}
   for(const s of [-1,1]){b.bar([s*40,-190,0],[s*430,-190,0],8,0x8a90a0,4);for(let i=0;i<4;i++){b.box(82,3,150,s*(110+i*92),-190,0,0x2b4478,4);b.box(78,4,3,s*(110+i*92),-188,0,0xb8c4d8,4)}}b.box(10,10,10,0,306,0,0xff5a48,1);
   const m=G.solid(b);m.material=G.smat('orbit',{tex:1});const [x,z]=xz(27,2900),g=m.geometry,ig=new THREE.InstancedBufferGeometry();ig.index=g.index;for(const k in g.attributes)ig.setAttribute(k,g.attributes[k]);ig.setAttribute('iP',new THREE.InstancedBufferAttribute(new Float32Array([x,z,.001,.001]),4));ig.setAttribute('iQ',new THREE.InstancedBufferAttribute(new Float32Array([420,.045,0]),3));ig.setAttribute('iR',new THREE.InstancedBufferAttribute(new Float32Array([1,14,.2,.34]),4));ig.instanceCount=1;m.geometry=ig}
  // asteroid stream: a wide tilted belt round the arena
  const as=G.lump(G.LO?1:3,.42,5);G.many(as,Array.from({length:G.LO?50:120},(_,i)=>{const r=rnd(1500,3300),s=8+Math.pow(rnd(),4)*92,k=rnd(.7,1.15);return [[0,0,r,r*rnd(.94,1.06)],[rnd(-420,360)*(i%3?1:.4),rnd(.006,.018),rnd(tau)],[s,rnd(10,60),rnd(.05,.2),rnd(6.28)],[.42*k,.39*k,.4*k]]}),'orbit',{life:1,tex:60,k:0});
  // ships: a sleek freighter and small craft with engine light
  const ship=B();ship.lathe([[0,-60],[13,-58],[15,-30],[17,10],[12,48],[5,74],[0,82]],12,{r:[Math.PI/2,0,0],s:[1.5,.7,1],c:0xd6d8de,k:4});for(const s of [-1,1]){ship.box(46,3,34,s*32,0,-26,0xa8adba,4,s*.35);ship.box(10,10,56,s*50,0,-30,0x70778a,4);ship.box(7,7,3,s*50,0,-59,0x9fd0ff,1);ship.box(4,3,10,s*8,8,34,0xffdf9a,1)}ship.box(4,22,26,0,16,-40,0xc86a3c,4);ship.box(14,8,3,0,0,-61,0x9fd0ff,1);
  const sr=[[1500,2300,250,.05,1.35,-.9],[2500,1900,520,-.038,2.1,1.2],[3300,3000,760,.022,4.2,2.4],[1200,1700,-160,-.06,1,.2],[2100,2600,900,.03,1.5,3.6]].map(([a,b,y,s,k,p])=>[[0,0,a,b],[y,s,p],[k,20,.2,s>0?-.2:.2]]);
  G.many(ship.done(),sr,'orbit',{life:1});G.many(G.trail(340,9,0x86b8ff,-58,1),sr,'orbit',{mat:G.glowMat('orbit',{k:.8}),ro:7,life:1});
  // rockets that climb past the arena
  const rk=B();rk.lathe([[0,-70],[13,-68],[10,-56],[16,-46],[17,20],[13,52],[6,74],[0,84]],14,{r:[Math.PI/2,0,0],c:(x,y)=>y>40?[.82,.32,.22]:y>-10&&y<4?[.2,.24,.34]:[.92,.91,.88],k:4});for(let i=0;i<3;i++){const a=i/3*tau;rk.box(3,28,34,Math.cos(a)*22,Math.sin(a)*22,-46,0xd05a3c,4,0,0,a-Math.PI/2)}
  const [a1,b1]=xz(-13,3000),[a2,b2]=xz(41,2500),[a3,b3]=xz(-95,2600),rr=[[[a1,-1500,b1,34],[500,5200,-900],[1.9,0,.55,1]],[[a2,-1500,b2,46],[-900,4800,-300],[1.5,.45,.5,1]],[[a3,-1500,b3,52],[300,5000,700],[1.8,.7,.5,1]]];
  G.many(rk.done(),rr,'line',{});G.many(G.trail(620,13,0xffb870,-62,30),rr,'line',{mat:G.glowMat('line',{k:1.1}),ro:7});
  meteors(G,14,0xfff0d4);
 };
 function meteors(G,n,c){const R=G.rnd,rows=Array.from({length:n},(_,i)=>{const d=i%2?R(-52,52):R(-180,180),[x,z]=xz(d,R(5200,8000)),s=i%3?-1:1;return [[x,R(2300,4600),z,R(9,24)],[s*R(1500,3400),-R(1500,2600),R(-900,900)],[R(.7,1.5),R(),R(.05,.09),0]]});
  G.many(G.trail(900,8,c,0,1),rows,'line',{mat:G.glowMat('line',{k:.95,pow:2.4}),ro:7,life:1})}
 // ===== 2 DESERT: great pyramids, a sphinx, temple columns, dunes with a caravan on the crest, palms, blowing sand =====
 L[2]=G=>{const {GY,rnd,vn,fbm,ss,mix,B}=G,CR=1720;
  const D=(x,z)=>{const w=x*.82+z*.57+vn(x/1500,z/1500)*900,a=w/560,f=a-Math.floor(a);return (f<.72?Math.pow(f/.72,1.5):Math.pow((1-f)/.28,1.15))*(.35+.8*vn(x/900+4,z/900))};
  const H=(x,z,r=Math.hypot(x,z))=>{const y=GY+ss(600,3000,r)*330+D(x,z)*mix(60,215,ss(700,2600,r))+ss(5200,9500,r)*(120+420*ss(.42,.7,fbm(x/2600+2,z/2600+5,3))),c=ss(280,0,Math.abs(r-CR));return mix(y,64+18*Math.sin(Math.atan2(x,z)*5),c*c)};
  G.land(H,`vec2 q=p+vec2(vn(p/90.)*30.,0.);float rp=sin(dot(q,vec2(.82,.57))/5.2+vn(p/60.)*5.)*FADE(p,9.);n=normalize(n+vec3(.82,0.,.57)*rp*.13+vec3(vn(p/21.)-.5,0.,vn(p/21.+9.)-.5)*.22*near_);
   float g=fbm(p/420.);vec3 s=mix(vec3(.8,.56,.34),vec3(.95,.76,.5),smoothstep(.25,.7,g));s*=.93+.12*vn(p/7.)*near_;s=mix(s,vec3(.66,.42,.28),smoothstep(.93,.7,n.y)*.6);
   float hi=smoothstep(320.,700.,vW.y);s=mix(s,mix(vec3(.74,.44,.3),vec3(.86,.6,.42),step(.5,fract(vW.y/70.+vn(p/300.)))),hi);c=lit(s,n,.1);
   float bl=smoothstep(.62,.9,vn(vec2(dot(p,vec2(.57,-.82))/60.,dot(p,vec2(.82,.57))/500.-uT*.35)))*smoothstep(.4,.7,vn(p/900.+uT*.03));c=mix(c,vec3(1.,.86,.64)*(uSunC*.6+uAmbS*.7),bl*(.22+.4*uDanger)*near_);c*=1.-.4*shade(p);`);
  const b=B();
  // pyramids: courses of stone, a smooth casing left at the top, gold tip on the greatest
  const pyr=(d,r,top,w,ry,gold)=>{const [x,z]=xz(d,r),y0=H(x,z)-130,h=top-y0,cap=.8;b.geo(cone4(G,1,cap),{p:[x,y0,z],r:[0,ry,0],s:[w,h,w],c:0xd9b483,k:8});b.geo(cone4(G,1-cap,1),{p:[x,y0+h*cap,z],r:[0,ry,0],s:[w*1.05,h*(1.05-cap),w*1.05],c:0xf0dcb8,k:4});if(gold)b.geo(cone4(G,.06,1),{p:[x,y0+h*.955,z],r:[0,ry,0],s:[w*1.25,h*.085,w*1.25],c:0xf6c65a,k:4});
   // the way in and a few fallen blocks
   for(let i=0;i<14;i++){const a=rnd(tau),q=w*rnd(.75,1.05);const X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q,s=rnd(16,44);b.box(s*1.4,s,s,X,H(X,Z)+s*.3,Z,0xc89c6a,0,rnd(3),rnd(.4))}};
  pyr(-24,3300,1120,900,.62,1);pyr(-6.5,4600,1080,900,.62);pyr(17,3500,820,680,.5);pyr(29,5200,1060,900,.7);pyr(-41,4300,760,620,.4);pyr(-98,3000,900,760,.9,1);pyr(-122,3900,900,760,.8);pyr(92,3600,980,820,.3);pyr(150,3400,900,760,.5,1);pyr(-170,4200,1000,820,.2);
  // the sphinx, looking across the arena
  {const [x,z]=xz(37,2050),y0=H(x,z)-40,f=y0+120,ry=Math.atan2(-x,-z)+.5,cs=Math.cos(ry),sn=Math.sin(ry),s=1.5,C=0xd8b07c,C2=0xc39562,w=(X,Y,Z)=>[x+(cs*X+sn*Z)*s,f+Y*s,z+(-sn*X+cs*Z)*s];
   const bx=(W,h,d,X,Y,Z,c=C,k=0,rx=0)=>b.box(W*s,h*s,d*s,...w(X,Y,Z),c,k,ry,rx),el=(rx,ryy,rz,X,Y,Z,c=C)=>b.geo(sph,{p:w(X,Y,Z),r:[0,ry,0],s:[rx*s,ryy*s,rz*s],c}),sph=new THREE.SphereGeometry(1,24,16);
   bx(230,90,560,0,-70,-20,C2,8);el(76,86,215,0,38,-70);el(84,96,96,0,38,-215);el(64,100,72,0,70,95);for(const q of [-1,1]){el(26,26,130,q*52,6,210);el(28,24,34,q*52,6,320);el(34,66,84,q*72,24,-215)}
   // head with the striped cloth
   el(44,56,46,0,196,122);bx(16,20,14,0,176,166,C2);bx(62,9,8,0,212,163,C2);for(let i=0;i<9;i++){const t=i/8;bx(108+t*44-(t>.8?14:0),14,70-t*14,0,240-i*15.5,88,i%2?0x3f8f8a:0xe6bf7e,0)}el(56,24,58,0,240,108,0xe6bf7e);bx(10,34,10,0,262,158,0xf0c050,4);bx(12,46,12,0,122,160,C2)}
  // a row of columns, two obelisks
  for(let i=0;i<7;i++){const [x,z]=xz(-37+i*2.1,2150+i*26),y0=H(x,z)-30,h=i===4?190:330;b.lathe([[34,0],[34,16],[24,22],[21,h*.86],[33,h*.95],[36,h],[0,h]],16,{p:[x,y0,z],bend:a=>1+.05*Math.cos(a*12),c:0xe2c08e});if(i<3||i===5)b.box(110,34,56,x+36,y0+h+17,z+14,0xd4ae7a,8,-(-37+i*2)*rad+.1)}
  for(const d of [47.5,53]){const [x,z]=xz(d,1900),y0=H(x,z)-20;b.lathe([[42,0],[42,30],[30,32],[20,440],[0,486]],4,{p:[x,y0,z],r:[0,.5,0],c:0xd8a878,k:8})}
  // palms round a water hole, on the ground in the hollow
  const palm=(x,z,h)=>{const y=H(x,z)-8,lean=rnd(-50,50),lz=rnd(-40,40);for(let i=0;i<5;i++){const t=i/5,t2=(i+1)/5;b.bar([x+lean*t*t,y+h*t,z+lz*t*t],[x+lean*t2*t2,y+h*t2+3,z+lz*t2*t2],13-t*5,0x8a6844)}
   for(let i=0;i<9;i++){const a=i/9*tau+rnd(.3),l=rnd(74,100);let p=[x+lean,y+h,z+lz];for(let j=1;j<=3;j++){const t=j/3,q=[x+lean+Math.cos(a)*l*t,y+h+26*Math.sin(t*2.4)-t*t*46,z+lz+Math.sin(a)*l*t];b.bar(p,q,17-j*4,[0x5d7f35,0x6f8f3c,0x4b6f30][i%3]);p=q}}};
  for(const [d,r] of [[8,1980],[10,2060],[11.5,1960],[13,2080],[6.5,2100],[-52,1980],[-54,2060],[62,1960],[65,2050],[67,1980],[-80,1960],[-84,2020],[110,2000],[114,2080],[135,2000],[-140,2050]])palm(...xz(d,r),rnd(190,270));
  G.solid(b);
  // the caravan walks round on the crest
  const cm=B(),cc=0xa9774a;cm.lathe([[0,-26],[9,-22],[12,-8],[12,10],[8,22],[0,25]],10,{p:[0,38,0],r:[Math.PI/2,0,0],c:cc});cm.geo(new THREE.SphereGeometry(1,10,8),{p:[0,52,-2],s:[8,13,11],c:cc});for(const [x,z] of [[-6,-17],[6,-17],[-6,15],[6,15]])cm.bar([x,34,z],[x,0,z+rnd(-4,4)],4,0x8f6038);cm.bar([0,42,22],[0,64,38],6,cc);cm.box(7,8,16,0,67,43,cc);cm.box(24,3,18,0,59,-2,0xb8463a);cm.box(6,16,10,-13,48,-2,0x2f8a86);cm.box(6,16,10,13,48,-2,0xd8a040);cm.lathe([[9,0],[7,14],[4,20],[4.5,24],[0,29]],8,{p:[0,62,-2],c:0xf0e6d0});
  G.many(cm.done(),Array.from({length:12},(_,i)=>[[0,0,CR,CR],[66,.006,-2.05+(i%6)*.052+(i>5?3:0)+rnd(.008)],[1.55*rnd(.92,1.06),3,2.2,0]]),'orbit',{bobr:.03,life:1});
  // hawks high above, a hot-air balloon or three
  flock(G,bird(G,0x6a4a30,0x7a5638,0x3a2a1e,1.25),5,{r:[1100,1700],y:[330,480],sp:[.04,.06],s:[1.3,1.7],flap:1.6,cx:250});
  balloons(G,[[2300,2500,420,.006,-.95,1.1,0xd8583c,0xf4e2c0],[3000,2800,640,-.004,-2.1,1.25,0x2f8f8a,0xf0c878],[2600,3000,520,.005,2.4,1.1,0xe0a03c,0x8a3a34]]);
  G.motes(520,`w=vec3(mod(aR.x*3400.+uT*(150.+130.*aR.w)*(1.+uDanger),3400.)-1700.,-120.+aR.y*aR.y*420.+sin(uT+aR.w*20.)*9.,(aR.z-.5)*3400.);s=2.;vA=.5;vC=vec3(1.,.87,.66)*(uSunC*.6+uAmbS*.7);`,{max:5});
  G.motes(46,`float t=fract(aR.x+uT*.02);float a=aR.y*6.28;float r=1500.+aR.z*1500.;w=vec3(cos(a)*r+t*900.,-40.+aR.w*70.+t*60.,sin(a)*r+t*300.);s=170.+t*150.;vA=.17*sin(t*3.14)*(1.+uDanger);vC=vec3(.98,.8,.56)*(uSunC*.6+uAmbS*.7);`,{frag:G.PUFF,max:260,ro:5});
 };
 // four-sided cone from height 0..cut (1 = full tip); unit base half width 1, unit height
 function cone4(G,w,cut){const g=new THREE.BufferGeometry(),p=[],full=w===1,b=full?1:w,t=full?1-cut:0,h=full?cut:1,c=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let i=0;i<4;i++){const [ax,az]=c[i],[bx,bz]=c[(i+1)%4],A=[ax*b,0,az*b],B=[bx*b,0,bz*b],C=[bx*t,h,bz*t],D=[ax*t,h,az*t];p.push(...A,...C,...B,...A,...D,...C)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g}
 function balloons(G,L){const b=G.B();const st=(a,b2)=>(X,Y,Z)=>Math.floor((Math.atan2(Z,X)/tau+.5)*16)%2?a:b2;b.lathe([[0,-10],[16,-8],[34,22],[62,62],[78,108],[74,150],[48,184],[0,198]],32,{c:st([1,1,1],[.42,.42,.42]),k:4});b.box(30,22,30,0,-64,0,0x7a5434,4);for(const [x,z] of [[-13,-13],[13,-13],[13,13],[-13,13]])b.bar([x,-54,z],[x*1.6,4,z*1.6],1.6,0x3a2a1c);b.box(8,8,8,0,-34,0,0xffb04a,1);
  G.many(b.done(),L.map(([a,b2,y,s,p,k,c,c2])=>{cl.set(c);return [[0,0,a,b2],[y,s,p],[k,24,.25,0],[cl.r,cl.g,cl.b]]}),'orbit',{life:1})}
 const cl=new THREE.Color();
 // ===== water of reef and glacier: long swells that roll in, short waves on top; foam on the crests and round the hull =====
 const WAVE=(lev,amp,st)=>`${st?'uniform float uStorm;':''}const float LEV=${lev.toFixed(1)};float wave(vec2 p){float r=length(p),e=mix(${st?'mix(.2,.34,uStorm)':'.2'},1.,smoothstep(640.,1700.,r))*(1.-.75*smoothstep(4200.,8500.,r))*${amp.toFixed(2)}${st?'*(1.+.6*uStorm)':''},y=0.,s;
   s=.5+.5*sin(dot(p,vec2(.0021,.0066))-uT*.95+1.3*sin(p.x*.0011));y+=88.*s*s*s;s=.5+.5*sin(dot(p,vec2(.0082,.0075))-uT*1.35);y+=30.*s*s;y+=13.*sin(dot(p,vec2(-.012,.0145))-uT*1.7);y+=6.*sin(dot(p,vec2(.031,.019))+uT*2.3);return y*e${st?'-uStorm*85.*(1.-smoothstep(820.,1900.,r))':''};}`;
 const SEA=(deep,mid,shal,o='')=>`float e0=wave(p),eX=wave(p+vec2(6.,0.)),eZ=wave(p+vec2(0.,6.));n=normalize(vec3(e0-eX,6.,e0-eZ));float ff=1.-smoothstep(500.,3800.,d);vec2 r1=p/26.+vec2(uT*.55,uT*.3),r2=p/11.-vec2(uT*.7,-uT*.5);n=normalize(n+vec3(vn(r1)-.5+(vn(r2)-.5)*.6,0.,vn(r1+7.)-.5+(vn(r2+5.)-.5)*.6)*mix(.1,.34,ff));
   float cr=e0/${'${AMP}'},fr=.03+.9*pow(1.-max(dot(n,v),0.),4.2);vec3 rf=reflect(-v,n);rf.y=abs(rf.y);float sh=fbm(p/900.+3.);vec3 w=mix(${deep},${mid},smoothstep(.2,.8,sh+cr*.004));${o}
   w*=uAmbS*1.25+uSunC*.42;w+=${shal}*smoothstep(35.,115.,cr)*(.35+.65*uDay)*.55;c=mix(w,skyAt(rf),fr);c+=uSunC*(pow(max(dot(rf,uSunD2),0.),170.)*1.7+pow(max(dot(rf,uSunD2),0.),22.)*.16)*mix(.4,1.,uDay);
   float th=6.2831853/uNs,an=mod(atan(p.y,p.x)+1.5707963+th*.5,th)-th*.5,pd=length(p)*cos(an)-uA,fo=fbm(p/38.+vec2(uT*.12,-uT*.1))+.4*vn(p/9.-uT*.3);
   float foam=smoothstep(.62,.86,fo*.62+smoothstep(48.,120.,cr)*.62)*.9;foam=max(foam,smoothstep(150.,20.,pd+34.*sin(uT*.95-dot(p,vec2(.0021,.0066))))*smoothstep(.3,.62,fo));vec3 fc=vec3(.96,.99,1.)*(uAmbS*.95+uSunC*.5);`;
 // ===== 3 GLACIER: sharp snow peaks, an ice sea with drifting bergs, northern lights, snow =====
 L[3]=G=>{const {A,GY,rnd,vn,fbm,ridge,ss,mix,B}=G;
  const H=(x,z,r=Math.hypot(x,z))=>{const m=ss(2500,4600,r);return GY-60+m*(140+ridge(x/2300+1,z/2300+8,5)*2500*(.35+.65*ss(.3,.62,fbm(x/4200+3,z/4200,2)))+90*fbm(x/300,z/300,3))+ss(6000,11000,r)*ridge(x/4200+7,z/4200+2,4)*1500};
  G.land(H,`float g=f3(vW/130.),h=f3(vW/48.);float sn=smoothstep(.64,.8,n.y+.34*(g-.5)+.16*(h-.5)+.1*smoothstep(300.,1700.,vW.y));n=normalize(n+(vec3(g,h,f3(vW/70.+4.))-.5)*mix(1.,.42,sn));vec3 rk=mix(vec3(.19,.23,.31),vec3(.4,.45,.54),g)*(.8+.4*h);c=lit(mix(rk,vec3(.88,.93,1.),sn),n,.25);c+=vec3(.08,.2,.3)*(1.-sn)*.25+vec3(.1,.5,.36)*max(n.y,0.)*(1.-uDay*.8)*.12;c*=1.-.3*shade(p);`,{rings:74,seg:400,r0:1500});
  // the sea with broken floes
  G.U.uNs={value:G.N};
  G.land(null,(SEA('vec3(.02,.09,.16)','vec3(.05,.2,.3)','vec3(.1,.42,.48)').replace('${AMP}','.34'))+`
   vec2 q=p/310.+vec2(uT*.006,uT*.003),ip=floor(q),fp=fract(q);float f1=9.,f2=9.,id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+h22(ip+g)-fp;float dd=dot(r,r);if(dd<f1){f2=f1;f1=dd;id=h21(ip+g);}else if(dd<f2)f2=dd;}
   float ed=sqrt(f2)-sqrt(f1)+.05*(fo-.5),fl_=step(.34,id)*smoothstep(.07,.085,ed)*step(30.,pd),sb=step(.34,id)*smoothstep(.03,.07,ed)*step(30.,pd);c=mix(c,vec3(.2,.56,.66)*(uAmbS*1.2+uSunC*.4),sb*.75);vec3 ice=lit(mix(vec3(.72,.84,.94),vec3(.95,.98,1.),smoothstep(.09,.2,ed)*(.6+.5*vn(p/40.))),bump(vec3(0.,1.,0.),p/26.,.5*near_),.3);c=mix(c,ice,fl_);c=mix(c,fc,foam*.5*(1.-fl_));c*=1.-.35*shade(p);`,{wave:WAVE(GY,.34),rings:58,seg:240,r0:300,r1:16000});
  // icebergs: a few big ones on their way round, small ones between
  const bg=(sd,det)=>{const g=G.lump(det,.5,sd,0,1),p=g.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i);y=y>0?Math.pow(y,.75)*1.25+.22*Math.max(0,p.getX(i)):y*.5;p.setY(i,y)}g.computeVertexNormals();return g};
  const b=B(),sm=B();b.geo(bg(3,G.LO?1:3),{c:0xdcecf6,k:9});b.geo(bg(9,G.LO?1:3),{p:[.95,-.1,.3],s:[.5,.62,.55],c:0xcfe4f2,k:9});sm.geo(bg(6,1),{c:0xe2f0f8,k:9});
  const R=(n,r0,r1,s0,s1,g)=>G.many(g,Array.from({length:n},(_,i)=>{const r=rnd(r0,r1),s=rnd(s0,s1);return [[0,0,r,r],[GY+20,rnd(.0012,.003)*(i%2?1:-1),i/n*tau+rnd(.3)],[s,s*.03,.5,rnd(-.06,.06)]]}),'orbit',{tex:200,bobr:.02});
  R(11,1500,2500,250,400,b.done());R(G.LO?14:34,760,2300,34,110,sm.done());
  // a small base on the shore with warm windows, a red ice breaker, snow geese
  const c=B();
  const [bx,bz]=xz(20,2350);c.geo(G.lump(3,.3,4),{p:[bx,GY+40,bz],s:[420,150,320],c:0xeaf3f9,k:9});for(let i=0;i<4;i++){const x=bx-190+i*128,z=bz+60-(i%2)*70,y=GY+176;c.lathe([[56,0],[56,34],[48,62],[28,82],[0,90]],20,{p:[x,y,z],c:[0xd0603c,0xe8e6de,0x3a7a9a,0xe0a23c][i],k:4});for(let j=0;j<8;j++){const a=j/8*tau;c.box(14,14,4,x+Math.sin(a)*56,y+24,z+Math.cos(a)*56,0xffd48a,1,a)}}
  c.bar([bx+230,GY+140,bz],[bx+230,GY+520,bz],9,0xc8ccd4,4);for(const s of [-1,1])c.bar([bx+230+s*50,GY+160,bz],[bx+230,GY+430,bz],3,0xc8ccd4,4);c.box(14,14,14,bx+230,GY+526,bz,0xff5a48,1);c.lathe([[0,0],[34,8],[46,22],[48,26],[44,26],[0,6]],20,{p:[bx+140,GY+260,bz-30],r:[.9,.4,0],c:0xe8ecf0,k:4});c.bar([bx+140,GY+160,bz-30],[bx+140,GY+262,bz-30],10,0x9aa2ac,4);G.solid(c);
  G.many(icebreaker(G),[[[0,0,1250,1500],[GY+26,.014,-1.2],[1.35,5,.7,0]]],'orbit',{life:1,bobr:.02});
  flock(G,bird(G,0xf2f2ee,0xffffff,0x3a3e46),16,{r:[950,1350],y:[230,330],sp:[.06,.064],s:[1.2,1.5],flap:6,group:8,cx:60});
  G.motes(900,`float v=36.+34.*aR.w;w=vec3(mod(aR.x*3000.+uT*26.+sin(uT*.6+aR.w*30.)*34.,3000.)-1500.,mod(aR.y*1100.-uT*v,1100.)-240.,(aR.z-.5)*3000.+cos(uT*.5+aR.w*17.)*30.);float r=length(w.xz);s=2.6+1.6*aR.w;vA=.85*mix(.22,1.,smoothstep(560.,800.,r));vC=vec3(.95,.98,1.)*(uAmbS+uSunC*.45);`,{free:1,max:6});
  G.motes(40,`float a=aR.y*6.28+uT*.004,r=1500.+1800.*aR.z;w=vec3(cos(a)*r,${GY+90}.+aR.w*110.,sin(a)*r);s=320.+200.*aR.x;vA=.12;vC=mix(uHor,vec3(.8,.9,1.),.35);`,{frag:G.PUFF,max:300,ro:5});
 };
 function hull(b,l,w,h,c,c2){const n=10;for(let i=0;i<n;i++){const t=i/n,t2=(i+1)/n,f=t=>t<.25?.72+t*1.1:t>.62?1-Math.pow((t-.62)/.38,2)*.94:1,z=-l/2+l*(t+.5/n),W=w*(f(t)+f(t2))/2;b.box(W,h*.55,l/n+1,0,h*.72,z,c,4);b.box(W*.84,h*.5,l/n+1,0,h*.25,z,c2,4)}}
 function icebreaker(G){const b=G.B();hull(b,230,52,44,0xb8402c,0x5a2420);b.box(44,26,70,0,56,-50,0xf0eee6,10);b.box(38,22,46,0,80,-54,0xf0eee6,10);b.box(46,12,26,0,96,-46,0xf4f2ea,10);b.box(16,34,18,0,104,-84,0xd8a03c,4);b.bar([0,96,-40],[0,156,-40],3,0xd8dade,4);b.box(6,6,6,0,158,-40,0xff6a50,1);b.bar([0,48,40],[24,104,62],4,0xe0b040,4);b.box(30,14,40,0,52,30,0x7a4436,4);return b.done()}
 // ===== 4 VOLCANO: an erupting cone with lava streams, side cones, basalt towers with lava falls, a lava sea, ash and embers =====
 L[4]=G=>{const {GY,rnd,vn,fbm,ridge,ss,mix,B}=G,[VX,VZ]=xz(20,5000),CS=[[VX,VZ,1500,2350,270],[...xz(-30,6400),1150,1900,200],[...xz(-112,5400),1300,2100,240],[...xz(140,6000),1250,2100,230]];
  const cone=(x,z,[cx,cz,h,R,m])=>{const d=Math.hypot(x-cx,z-cz),a=Math.atan2(z-cz,x-cx),q=Math.max(0,1-d/R);let y=h*Math.pow(q,1.75)*2.1;const top=h*Math.pow(1-m/R,1.75)*2.1;y=Math.min(y,top-(m-d)*.9*(d<m?1:0));return y*(1+.05*Math.sin(a*17+fbm(d/200,a*3,2)*7)*ss(0,.5,q)*(d>m?1:0))};
  const H=(x,z,r=Math.hypot(x,z))=>{let y=GY-70+ss(1500,3600,r)*230+ridge(x/2100+3,z/2100+6)*mix(0,640,ss(2000,5200,r))+(fbm(x/420,z/420)-.45)*mix(60,210,ss(900,3000,r));let c=0;for(const k of CS)c=Math.max(c,cone(x,z,k));return y*(1-ss(0,700,c)*.4)+c};
  const cg=CS.map(c=>`{vec2 o=p-vec2(${c[0].toFixed(1)},${c[1].toFixed(1)});float r=length(o),a=atan(o.y,o.x);if(r<${(c[3]*1.15).toFixed(1)}){float w=vn(vec2(a*2.6,r/800.))*1.7+.25*vn(vec2(a*9.,r/150.)),s=abs(fract(a*1.6+w)-.5);float t=smoothstep(.0,.05+.03*r/${c[3].toFixed(1)},s);lv=max(lv,(1.-t)*smoothstep(${(c[3]*1.12).toFixed(1)},${(c[3]*.5).toFixed(1)},r)*(.45+.55*vn(vec2(a*20.,r/60.-uT*.5))));if(r<${(c[4]*1.05).toFixed(1)})lv=1.;}}`).join('');
  const LAVA=`vec3 lavaC(float k){return mix(vec3(.55,.07,.02),mix(vec3(.98,.36,.07),vec3(1.,.8,.42),smoothstep(.6,1.,k)),smoothstep(.1,.6,k));}`;
  G.land(H,`float g=f3(vW/80.),h=vn(p/22.);n=normalize(n+(vec3(g,h,f3(vW/40.+4.))-.5)*.9*mix(.4,1.,near_));vec3 rk=mix(vec3(.12,.095,.095),vec3(.31,.25,.235),g*.8+h*.25);rk=mix(rk,vec3(.42,.36,.33),smoothstep(.8,.95,n.y)*.35);c=lit(rk,n,.15);float lv=0.;${cg}
   // the lava sea fills the low ground
   float sea=smoothstep(${GY+18}.,${GY-8}.,vW.y);if(sea>0.){vec2 q=p/330.+vec2(uT*.006,uT*.004),ip=floor(q),fp=fract(q);float f1=9.,f2=9.,id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g2=vec2(float(i),float(j)),r=g2+h22(ip+g2)-fp;float dd=dot(r,r);if(dd<f1){f2=f1;f1=dd;id=h21(ip+g2);}else if(dd<f2)f2=dd;}float ed=sqrt(f2)-sqrt(f1)+.1*(vn(p/28.)-.5);vec3 cr=lit(mix(vec3(.1,.075,.075),vec3(.22,.17,.16),id)*(.7+.6*vn(p/30.)),bump(vec3(0.,1.,0.),p/24.,.9*near_),.1);float hot=smoothstep(.13,.0,ed)*(.65+.35*sin(uT*.6+id*6.28));c=mix(c,cr,sea);lv=max(lv,hot*.95*sea);}
   vec3 lc=mix(vec3(.5,.06,.02),mix(vec3(.96,.34,.07),vec3(1.,.78,.4),smoothstep(.62,1.,lv)),smoothstep(.1,.6,lv));c=mix(c,lc,smoothstep(.04,.3,lv));c*=1.-.3*shade(p)*(1.-lv);if(lv>.55)al=${G.LAMP};`,{rings:74,seg:400,r0:200});
  // basalt towers, some with a lava fall
  const b=B(),falls=[],tw=(d,r,top,R,sd,f)=>{const [x,z]=xz(d,r),y0=H(x,z)-60;for(let i=0;i<(G.LO?5:15);i++){const a=i*2.4,q=R*.2*Math.sqrt(i)*1.25,h=(top-y0)*(1-.035*i-rnd(.1)),w=R*.27;b.lathe([[w*1.06,0],[w,h*.4],[w*.96,h],[0,h+2]],6,{p:[x+Math.cos(a)*q,y0,z+Math.sin(a)*q],r:[0,sd,0],c:(X,Y,Z)=>{const g=.75+.5*vn(Y/36+i*7,i);return [.27*g,.225*g,.22*g]}})}if(f){const l=Math.hypot(x,z);falls.push([x-x/l*R*.98,top*.9,z-z/l*R*.98,R*.3,top*.9-y0-60])}};
  [[-44,1900,430,170,0,1],[-31,2500,560,190,.4,0],[-17,3300,520,180,.2,1],[4,3100,360,170,.6,0],[38,2300,520,190,.1,1],[51,1900,460,170,.5,0],[-72,2000,560,190,.3,0],[-92,2400,600,200,.2,1],[80,2100,560,200,0,0],[104,2400,620,200,.4,1],[150,2300,560,190,.3,0],[-150,2300,600,200,.6,1],[178,2700,560,190,.1,0]].forEach(a=>tw(...a));
  // arches and dead trees give the middle distance a scale
  for(let i=0;i<(G.LO?16:46);i++){const a=rnd(tau),r=rnd(1100,2600),x=Math.cos(a)*r,z=Math.sin(a)*r,h=rnd(120,330),y=H(x,z)-20;b.lathe([[h*.2,0],[h*.15,h*.4],[h*.08,h*.8],[0,h]],7,{p:[x,y,z],r:[rnd(-.16,.16),rnd(6),rnd(-.16,.16)],bend:a=>1+.3*Math.sin(a*2+i),c:0x3e3432})}
  G.solid(b);
  {const P=[],U2=[],I=[];falls.forEach(([x,y,z,w,h],i)=>{const l=Math.hypot(x,z),tx=-z/l*w/2,tz=x/l*w/2,b0=P.length/3;for(let j=0;j<=6;j++){const t=j/6,o=8+26*Math.sqrt(t);for(const s of [-1,1]){P.push(x+tx*s-x/l*o,y-t*h,z+tz*s-z/l*o);U2.push(s*.5+.5+i*3,1-t)}}for(let j=0;j<6;j++){const a=b0+j*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U2,2));g.setIndex(I);
   G.add(g,new THREE.ShaderMaterial({uniforms:G.U,side:THREE.DoubleSide,vertexShader:'varying vec3 vW;varying vec2 vU;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`${G.GL}${LAVA}varying vec3 vW;varying vec2 vU;void main(){float x=fract(vU.x/3.)*3.,s=fbm(vec2(vU.x*5.,vU.y*7.+uT*.5))*.7+vn(vec2(vU.x*14.,vU.y*18.+uT*.9))*.35;if(abs(x-.5)*2.>.72+.4*(s-.4))discard;gl_FragColor=vec4(air(lavaC(s*1.15+.1),vW),${G.LAMP});}`}),4)}
  // the eruption: a fountain of glowing rock, a tall smoke column that drifts away, both from GPU points
  const top=H(VX+300,VZ,1e4);G.motes(420,`float p=2.6+aR.w*1.6,t=fract(uT/p+aR.x)*p,cy=floor(uT/p+aR.x),a=fract(aR.y+cy*.37)*6.28,v=420.+520.*aR.z;float gu=.6+.4*sin(uT*.35);w=vec3(${VX.toFixed(1)},${top.toFixed(1)},${VZ.toFixed(1)})+vec3(cos(a)*v*.42,v*1.25*gu,sin(a)*v*.42)*t;w.y-=230.*t*t;s=22.*(1.-t/p*.6);vA=smoothstep(p,p*.6,t);vC=mix(vec3(1.,.82,.45),vec3(.95,.26,.06),t/p);`,{add:1,max:16,free:1,ro:8});
  G.motes(150,`float c=step(.72,aR.w),t=fract(aR.x+uT*.022),a=aR.y*6.28;vec3 o=c<.5?vec3(${VX.toFixed(1)},${(top-40).toFixed(1)},${VZ.toFixed(1)}):vec3(${CS[1][0].toFixed(1)},900.,${CS[1][1].toFixed(1)});float sp=(90.+t*820.)*(1.-.35*c);w=o+vec3(cos(a)*sp*aR.z-pow(t,1.4)*2600.,pow(t,.72)*2700.,sin(a)*sp*aR.z);s=(260.+t*1050.)*(1.-.35*c);vA=smoothstep(0.,.05,t)*smoothstep(1.,.55,t)*.8;vC=mix(vec3(.95,.38,.12),vec3(.2,.16,.165),smoothstep(0.,.13,t))*(.75+.5*uDay)*(.8+.4*aR.z);`,{frag:G.PUFF,max:420,free:1,ro:5});
  G.motes(380,`float v=60.+90.*aR.w;w=vec3((aR.x-.5)*3000.+sin(uT*.7+aR.w*40.)*30.,mod(aR.y*900.+uT*v,900.)-330.,(aR.z-.5)*3000.+cos(uT*.6+aR.w*23.)*30.);float k=(w.y+330.)/900.;s=3.;vA=(1.-k)*(.55+.45*sin(uT*5.*aR.w+aR.x*90.));vC=mix(vec3(1.,.74,.34),vec3(1.,.36,.1),k);`,{add:1,max:6});
  G.motes(420,`w=vec3(mod(aR.x*3000.-uT*22.,3000.)-1500.,mod(aR.y*900.-uT*(24.+20.*aR.w),900.)-200.,(aR.z-.5)*3000.+sin(uT*.4+aR.w*30.)*26.);s=2.4;vA=.5;vC=vec3(.42,.38,.37);`,{max:4});
  flock(G,bird(G,0x2a2222,0x241c1c,0x140e0e,1.3),7,{r:[1100,1700],y:[260,420],sp:[.05,.07],s:[1.7,2.3],flap:3,cx:200});
 };
 // ===== 5 OCEAN REEF: rolling swells that break against the arena, islands with palms, a lighthouse, sailing ships, gulls, dolphins =====
 L[5]=G=>{const {A,GY,N,rnd,vn,fbm,ss,mix,B,U}=G;U.uNs={value:N};
  G.land(null,SEA('vec3(.015,.16,.27)','vec3(.03,.4,.47)','vec3(.12,.66,.6)','float lag=smoothstep(.55,.72,sh)*smoothstep(3600.,1500.,length(p));w=mix(w,vec3(.12,.68,.66),lag*.75);float cau=abs(sin(fbm(p/70.+vec2(uT*.06,uT*.04))*13.+uT*.4));w+=vec3(.2,.28,.24)*smoothstep(.93,1.,cau)*lag*near_;').replace('${AMP}','1.')+`foam=max(foam,uStorm*.75*smoothstep(.52,.8,fo*.7+smoothstep(40.,150.,cr)*.5));c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.8,1.,1.08),uStorm*.45)*(1.-.5*uStorm);c=mix(c,fc*(1.-.25*uStorm),foam);c*=1.-.32*shade(p);`,{wave:WAVE(GY,1,1),rings:G.LO?60:92,seg:G.LO?220:330,r0:300,r1:18000});
  const b=B(),leaf=G.lump(1,.6,3,true);
  const palm=(x,y,z,h)=>{const lean=rnd(-60,60),lz=rnd(-50,50);for(let i=0;i<5;i++){const t=i/5,t2=(i+1)/5;b.bar([x+lean*t*t,y+h*t,z+lz*t*t],[x+lean*t2*t2,y+h*t2+3,z+lz*t2*t2],12-t*5,0x94704a)}
   for(let i=0;i<9;i++){const a=i/9*tau+rnd(.3),l=rnd(74,100);let p=[x+lean,y+h,z+lz];for(let j=1;j<=3;j++){const t=j/3,q=[x+lean+Math.cos(a)*l*t,y+h+26*Math.sin(t*2.4)-t*t*46,z+lz+Math.sin(a)*l*t];b.bar(p,q,18-j*4,[0x4f8a38,0x67a040,0x3f7834][i%3]);p=q}}};
  const isle=(d,r,top,R,sd,palms)=>{const [x,z]=xz(d,r),h=top-GY+90;b.lathe([[R*1.5,0],[R*1.32,h*.3],[R*1.2,h*.42],[R*.98,h*.5],[R*.78,h*.66],[R*.5,h*.86],[R*.24,h*.97],[0,h]],G.LO?20:44,{p:[x,GY-90,z],bend:(a,t)=>.72+.62*fbm(Math.cos(a)*1.6+sd,Math.sin(a)*1.6+t*2.2+sd,4),c:(X,Y,Z)=>{const t=Y/h,g=fbm(X/110+sd,Z/110,3);return t<.44?[.93,.84,.63]:t>.5&&g>.3?[.26+.22*g,.36+.14*g,.15]:[.55*(.7+.6*g),.5*(.7+.6*g),.42*(.7+.6*g)]}});
   const n=G.LO?10:G.HI?64:36;for(let i=0;i<n;i++){const a=rnd(tau),q=Math.sqrt(rnd())*.84,w=R*rnd(.075,.15);b.geo(leaf,{p:[x+Math.cos(a)*R*q,GY-90+h*(1-.55*q*q)+w*.12,z+Math.sin(a)*R*q],r:[0,rnd(6),0],s:[w,w*rnd(.6,.8),w],c:[0x3f7030,0x55883a,0x6a9a40][i%3],k:3})}
   for(let i=0;i<palms;i++){const a=rnd(tau),q=R*rnd(.72,.98);palm(x+Math.cos(a)*q,GY-90+h*.46,z+Math.sin(a)*q,rnd(170,250))}};
  isle(-17,3500,560,560,1,7);isle(-9,5200,760,820,5,0);isle(30,4300,700,760,2,6);isle(43,2900,360,380,7,8);isle(-58,3300,520,560,3,7);isle(-104,3000,480,520,4,8);isle(84,3400,620,660,6,7);isle(128,3100,440,480,8,8);isle(-150,3600,600,640,9,7);isle(176,4200,700,760,10,5);
  // lighthouse on its rock
  const [lx,lz]=xz(-33,2150);b.lathe([[260,0],[215,70],[170,120],[120,165],[0,175]],26,{p:[lx,GY-70,lz],bend:(a,t)=>.75+.55*fbm(Math.cos(a)*2,Math.sin(a)*2+t*3,3),c:0x8a8276});const y0=GY+95;
  b.lathe([[62,0],[60,10],[50,14],[34,330],[0,330]],28,{p:[lx,y0,lz],c:(X,Y)=>Math.floor((Y-14)/53)%2?[.78,.24,.18]:[.95,.94,.9],k:4});b.lathe([[46,0],[48,6],[48,12],[0,12]],24,{p:[lx,y0+330,lz],c:0x3c4048,k:4});for(let i=0;i<14;i++){const a=i/14*tau;b.bar([lx+Math.cos(a)*46,y0+340,lz+Math.sin(a)*46],[lx+Math.cos(a)*46,y0+360,lz+Math.sin(a)*46],2,0x3c4048,4)}
  b.lathe([[26,0],[26,46],[0,46]],16,{p:[lx,y0+342,lz],c:0xfff0c4,k:1});for(let i=0;i<8;i++){const a=i/8*tau;b.bar([lx+Math.cos(a)*27,y0+340,lz+Math.sin(a)*27],[lx+Math.cos(a)*27,y0+390,lz+Math.sin(a)*27],3,0x3c4048,4)}b.lathe([[34,0],[30,10],[14,32],[4,40],[0,56]],18,{p:[lx,y0+388,lz],c:0xb83c2c,k:4});b.box(110,54,70,lx+96,y0+20,lz+20,0xf0ece0,10,.4);b.geo(new THREE.CylinderGeometry(44,44,118,3,1),{p:[lx+96,y0+62,lz+20],r:[0,.4+Math.PI/2,Math.PI/2],s:[1,1,1],c:0xb85a3c,k:4});
  for(let i=0;i<4;i++){const h=60+i*30;b.box(8,16,4,lx+Math.sin(.5)*(50-h*.05),y0+h,lz+Math.cos(.5)*(50-h*.05),0xffe2a0,1,.5)}
  G.solid(b);
  // its beam sweeps round when it gets dark
  {const g=G.trail(2600,150,0xfff0c8,0,16);const m=new THREE.Mesh(g,G.glowMat('still',{k:.4,pow:1.3,night:1}));const p=g.attributes.position.array.slice();m.frustumCulled=false;m.renderOrder=7;G.scene.add(m);G.tick.push((t,o)=>{m.visible=o.day<.75;if(!m.visible)return;const a=g.attributes.position,c=Math.cos(t*.35),s=Math.sin(t*.35);for(let i=0;i<a.count;i++){const x=p[i*3],y=p[i*3+1],z=p[i*3+2];a.setXYZ(i,lx+c*x+s*z,y0+365+y,lz-s*x+c*z)}a.needsUpdate=true})}
  // tall ships and small boats
  const sh=B();hull(sh,300,66,58,0x6a4428,0x3e281a);sh.box(60,4,250,0,58,-10,0xb88c5a,4);sh.box(58,34,60,0,74,-116,0x7a5030,10);sh.bar([0,60,130],[0,104,218],5,0x8a6238,4);for(const [z,h] of [[64,250],[-14,290],[-96,220]]){sh.bar([0,54,z],[0,54+h,z],7,0x7a5634,4);const c=z===-14?0xe88a62:0xf6f0e0,L=z===-96?66:72,n=6;
   // gaff sails with a belly, a topsail above
   for(let k=0;k<n;k++){const t=k/n,t2=(k+1)/n,bl=t=>15*Math.sin(t*Math.PI),y=(t,top)=>top?54+h*.74+t*h*.14:62;const p=[bl(t),y(t,0),z-4-L*t],q=[bl(t2),y(t2,0),z-4-L*t2],r=[bl(t2)*.8,y(t2,1),z-4-L*t2*.86],u=[bl(t)*.8,y(t,1),z-4-L*t*.86];sh.tri(p,q,r,c,4);sh.tri(p,r,u,c,4)}
   sh.tri([0,54+h*.76,z-4],[4,54+h*.89,z-4-L*.82],[0,54+h*.98,z-4],0xf6f0e0,4);sh.bar([0,62,z],[0,62,z-L-4],4,0x7a5634,4);sh.tri([0,58+h,z],[0,46+h,z],[0,52+h,z-26],0xd8503c,4)}
  for(const [a,t] of [[212,240],[168,190]])sh.tri([0,96,a],[0,54+t,66],[9,78,82],0xf6f0e0,4);
  G.many(sh.done(),[[[0,-200,2300,2200],[GY+44,.012,-1.05],[1.25,26,.75,-.03]],[[0,0,3300,3000],[GY+44,-.008,-2.2],[1.35,26,.7,.03]],[[0,0,2700,3400],[GY+44,.009,1.7],[1.25,26,.8,-.03]]],'orbit',{life:1,bobr:.05});
  const bo=B();hull(bo,64,20,15,0xf2efe6,0x3a7a94);bo.bar([0,12,4],[0,104,4],2.4,0xd8d4c8,4);bo.tri([0,18,2],[5,18,-27],[0,102,2],0xffffff,4);bo.tri([0,16,30],[4,18,7],[0,86,5],0xf0845c,4);
  G.many(bo.done(),Array.from({length:7},(_,i)=>{const s=i%2?1:-1;return [[0,0,1250+i*160,1350+i*130],[GY+40,s*rnd(.014,.022),i*.95-2.2],[1.7,24,.95,.12*s]]}),'orbit',{life:1,bobr:.07});
  // gulls: a close, slow circle just outside the rim and a far cloud of them round the lighthouse
  const gull=bird(G,0xf6f6f2,0xe6eaee,0x4a5058,1.15);flock(G,gull,15,{r:[640,980],y:[270,400],sp:[.09,.15],s:[1.1,1.45],flap:4.2,cx:120,both:1});
  G.many(gull,Array.from({length:9},(_,i)=>[[lx,lz,rnd(120,420),rnd(120,420)],[rnd(260,480),rnd(.15,.25)*(i%2?1:-1),rnd(tau)],[1.5,14,.5,.25]]),'orbit',{life:1,flap:5,bobr:.1});
  // dolphins jump in arcs
  const dl=B();dl.lathe([[0,-46],[3,-42],[6,-26],[11,-4],[11,12],[7,28],[3,34],[2.4,44],[0,47]],12,{r:[Math.PI/2,0,0],c:(x,y,z)=>z>2?[.86,.9,.92]:[.34,.46,.55],k:4});dl.box(2.4,15,10,0,13,-2,0x567282,4,0,-.6);dl.box(26,2,9,0,0,-46,0x567282,4);for(const s of [-1,1])dl.box(16,2,8,s*13,-4,10,0x567282,4,s*.5,0,s*-.4);
  G.many(dl.done(),Array.from({length:6},(_,i)=>{const r=i<3?1120+i*46:1350+i*40;return [[0,0,r,r],[GY-20,i<3?.1:-.09,(i<3?-1.9:.6)+i*.045],[1.7,170,1.15,0]]}),'orbit',{life:1});
  // spray: every swell that reaches the hull throws up a plume there. Phase = the main swell of WAVE at that spot.
  const TH=tau/N,Q=G.LO?10:18;G.motes(3000,`float i=floor(idx*${Q}.),a=(i+.5+(h1(i)-.5)*.6)/${Q}.*6.2831853,th=${TH.toFixed(5)},m=mod(a+th*.5,th)-th*.5,R=(uA+82.)/cos(m);vec2 o=vec2(sin(a),-cos(a)),p=o*R;
    float ph=uT*.95-dot(p,vec2(.0021,.0066))-1.3*sin(p.x*.0011)+1.2,cy=floor(ph/6.2831853),big=.45+.55*h1(i*7.+cy);float t=(ph/6.2831853-cy)*6.6-aR.w*.4;float fine=step(.3,aR.x);vec2 sd=vec2(-o.y,o.x);
    vec3 v=vec3((o*(18.+70.*aR.y)+sd*(aR.z-.5)*150.),0.);float u7=fract(aR.x*7.13),up=(230.+330.*u7*u7+110.*aR.y)*big*mix(.82,1.,fine);w=vec3(p.x+v.x*t+sd.x*(aR.z-.5)*90.,-64.+up*t-180.*t*t,p.y+v.y*t+sd.y*(aR.z-.5)*90.);
    float life=up/180.+.1,k=t/life;s=mix(46.+80.*k,5.,fine);vA=step(0.,t)*step(k,1.)*(1.-k*k)*mix(.34,1.,fine)*smoothstep(0.,.08,t);vC=vec3(.96,.99,1.)*(uAmbS*.75+uSunC*.6);`,{free:1,max:120,ro:7,frag:`varying vec3 vC;varying float vA;varying float vR;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(vC,vA*(1.-r)*(1.-r));}`});
  // wind-torn foam off the far crests
  G.motes(260,`float t=fract(aR.x+uT*.16),a=aR.y*6.2831853,r=1100.+2300.*aR.z;w=vec3(cos(a)*r+t*60.,${GY+58}.+aR.w*50.+t*26.-t*t*50.,sin(a)*r+t*90.);s=26.+46.*t;vA=.22*sin(t*3.14);vC=vec3(.97,1.,1.)*(uAmbS*.75+uSunC*.6);`,{max:60});
 };
 // ===== 6 DUSK CITY: a forest of glass towers higher than the arena, a great bridge, sky bridges, signs, flying cars, an airship, searchlights =====
 L[6]=G=>{const {GY,rnd,vn,fbm,ss,mix,B}=G,BL=420;
  G.land(null,`vec2 g=mod(p,420.);float rx=step(g.x,72.),rz=step(g.y,72.),road=min(1.,rx+rz);vec2 bk=floor(p/420.);float fd=FADE(p,60.);vec3 a=mix(vec3(.2,.19,.22)*(.8+.4*h21(bk)),vec3(.075,.075,.09),road*mix(.6,1.,fd));if(h21(bk+7.)>.84)a=mix(a,vec3(.1,.17,.1)*(.7+.6*vn(p/24.)),1.-road);c=lit(a,vec3(0.,1.,0.),.1);
   float nt=1.-uDay;c+=vec3(1.,.66,.32)*exp(-length(mod(p-36.,vec2(420.,140.))-vec2(0.,70.))/16.)*rx*nt*.8*fd;c+=vec3(1.,.66,.32)*road*nt*.12;
   // traffic: white towards you, red away
   vec2 l=rx>.5?vec2(g.x-36.,p.y):vec2(g.y-36.,p.x);float s=sign(l.x),cl_=h21(vec2(floor(l.y/46.+s*uT*1.7),bk.x*3.+bk.y+s*9.)),cx=abs(fract(l.y/46.+s*uT*1.7)-.5);float car=step(.52,cl_)*smoothstep(.17,.1,cx)*smoothstep(7.,3.,abs(abs(l.x)-16.))*road*step(rx+rz,1.5);c=mix(c,s>0.?vec3(1.,.93,.76):vec3(.95,.2,.13),car*(.5+.5*nt)*mix(.35,1.,fd));if(car>.5&&fd>.5)al=${G.LAMP};
   c*=1.-.3*shade(p);`,{rings:24,seg:96,r0:60});
  const b=B(),GC=[0x5a6478,0x4d5a72,0x6b6474,0x7a6a66,0x54687a,0x8a7a70],CC=[0x8c7f78,0x75707a,0x9a8a7c,0x6a6874],tops=[];
  // one tower: podium, shaft of one of six kinds, crown, roof things, sometimes a mast with a red lamp
  const tower=(x,z,top,w,d,kind,ry=0)=>{const h=top-GY,gl=rnd()<.62,c=gl?GC[rnd(6)|0]:CC[rnd(4)|0],k=gl?2:10,lx=(W,H,D,Y,cc=c,kk=k,ox=0,oz=0)=>{const cs=Math.cos(ry),sn=Math.sin(ry);b.box(W,H,D,x+cs*ox+sn*oz,GY+Y,z-sn*ox+cs*oz,cc,kk,ry)};
   if(kind===0){lx(w,h,d,h/2);lx(w+5,12,d+5,h+4,0x4a4650,4);lx(w*.4,26,d*.4,h+22,0x5a5660,4,w*.15)}
   else if(kind===1){const n=4;let y=0;for(let i=0;i<n;i++){const H=h*[.52,.23,.15,.1][i],s=1-i*.2;lx(w*s,H,d*s,y+H/2);lx(w*s+5,7,d*s+5,y+H,0x4f4a54,4);y+=H}b.bar([x,GY+y,z],[x,GY+y+120,z],6,0x8a8690,4);b.box(8,8,8,x,GY+y+122,z,0xff5040,1)}
   else if(kind===2){b.lathe([[w*.6,0],[w*.6,h*.94],[w*.5,h],[0,h+4]],28,{p:[x,GY,z],c,k:2.4});b.lathe([[w*.62,0],[w*.62,16],[0,16]],28,{p:[x,GY+h*.94,z],c:0xf0c890,k:1})}
   else if(kind===3){const n=G.LO?6:14;for(let i=0;i<n;i++){const t=i/n;b.box(w*(1-.32*t),h/n+1,d*(1-.32*t),x,GY+h*(t+.5/n),z,c,2,ry+t*.95)}b.box(w*.5,18,d*.5,x,GY+h+8,z,0x4a4650,4,ry+.95)}
   else if(kind===4){lx(w*.44,h,d,h/2,c,k,-w*.29);lx(w*.44,h*.86,d,h*.43,c,k,w*.29);lx(w*.3,26,d*.5,h*.62,0xd8d4cc,10);lx(w*.3,26,d*.5,h*.34,0xd8d4cc,10);lx(w*.3,10,d*.7,h+4,0xf0b868,1,-w*.29)}
   else {lx(w,h*.9,d,h*.45);b.geo(cone4(G,.5,1),{p:[x,GY+h*.9,z],r:[0,ry,0],s:[w,h*.13,d],c:0x8a94a4,k:2});b.bar([x,GY+h,z],[x,GY+h+150,z],5,0xa09aa0,4)}
   // light along the edges of a few roofs, ribs on concrete ones
   if(!gl&&kind===0)for(const s of [-1,1]){lx(5,h,4,h/2,0x5a5458,4,s*w*.25,d/2+1);lx(5,h,4,h/2,0x5a5458,4,s*w*.25,-d/2-1)}
   tops.push([x,z,top,w])};
  // hero towers by hand, in three depths; then blocks on the street grid
  const hero=[[-47,1650,560,210,210,3],[-37,2150,820,250,230,1],[-28.5,1750,420,200,190,0],[-22,2700,980,260,250,5],[-12.5,3200,820,260,250,2],[-6,4300,1150,300,300,1],[7,3700,980,280,260,3],[14.5,2600,700,230,210,4],[21,3300,1180,290,280,1],[28,2050,600,220,200,2],[34,2500,900,240,240,0],[43,1700,620,210,210,5],[54,2100,840,240,230,3],[-60,2000,760,240,230,2],[-72,1700,560,220,210,0],[-85,2300,900,260,250,1],[-100,1800,640,220,220,4],[-118,2400,920,260,250,3],[-135,1900,640,230,220,5],[-158,2300,860,250,240,1],[-178,2000,700,230,220,2],[70,1800,600,220,210,1],[82,2400,940,260,250,0],[97,1900,680,230,220,3],[112,2300,880,250,240,2],[130,1800,600,220,210,4],[148,2400,900,260,250,1],[164,2100,720,240,220,0]];
  const free=(x,z,m)=>!tops.some(t=>Math.abs(t[0]-x)<m+t[3]*.7&&Math.abs(t[1]-z)<m+t[3]*.7);
  for(const [d,r,t,w,dd,k] of hero)tower(...xz(d,r),t,w,dd,k,d*-rad*.5);
  const n=G.LO?7:G.HI?14:11;for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const cx=i*BL+BL/2+36,cz=j*BL+BL/2+36,r=Math.hypot(cx,cz);if(r<930||r>BL*n)continue;const two=rnd()<.45&&r<3600;for(let q=0;q<(two?2:1);q++){const x=cx+(two?(q?82:-82):0),z=cz+rnd(-20,20);if(!free(x,z,90))continue;
    const far=ss(1100,5200,r),t=mix(-880,-60,far)+Math.pow(rnd(),2.2)*mix(560,1150,far);tower(x,z,t,two?130:rnd(170,280),rnd(170,280),rnd()<.5?0:[1,2,4,5,0][rnd(5)|0])}}
  // sky bridges between neighbours
  const pair=(a,b2,y)=>{const A=hero[a],B2=hero[b2],p=xz(A[0],A[1]),q=xz(B2[0],B2[1]);b.bar([p[0],y,p[1]],[q[0],y,q[1]],34,0xb8b0a8,10);b.bar([p[0],y+22,p[1]],[q[0],y+22,q[1]],8,0xf0c078,1)};pair(0,1,250);pair(9,10,330);pair(13,14,300);pair(21,22,320);
  // the great bridge on the right side of the view, between the towers
  {const [x1,z1]=xz(37,3500),[x2,z2]=xz(66,3300),L1=Math.hypot(x2-x1,z2-z1),y=110,pt=t=>[x1+(x2-x1)*t,z1+(z2-z1)*t],C=0xb8583c;b.bar([...[pt(-.35)]].map(p=>[p[0],y,p[1]])[0],[...[pt(1.35)]].map(p=>[p[0],y,p[1]])[0],46,0x6a5a5a,4);
   for(const t of [.12,.88]){const [x,z]=pt(t),ry=Math.atan2(x2-x1,z2-z1);for(const s of [-1,1])b.box(34,2200,34,x+Math.cos(ry)*s*62,y-560,z-Math.sin(ry)*s*62,C,4,ry);for(const Y of [330,460,150])b.box(150,30,26,x,y+Y-10,z,C,4,ry);b.box(12,12,12,x,y+560,z,0xff5040,1)}
   const cab=t=>{const u=(t-.12)/.76;return u<0||u>1?y+530*Math.max(0,1-(u<0?-u:u-1)*1.7):y+40+490*Math.pow(2*u-1,2)};for(let i=0;i<48;i++){const t=-.3+i/48*1.6,t2=-.3+(i+1)/48*1.6,p=pt(t),q=pt(t2);b.bar([p[0],cab(t),p[1]],[q[0],cab(t2),q[1]],11,C,4);if(i%2)b.bar([p[0],y,p[1]],[p[0],cab(t),p[1]],4,0xc89a88,4);if(!(i%3))b.box(8,8,8,p[0],y+34,p[1],0xffd89a,1)}}
  // signs on facades that face the arena
  const SC=[0xe0705a,0xe8b050,0x5ab0c0,0xd8d0c0,0x8a78d0,0x70b888];hero.forEach(([d,r,t,w],i)=>{if(i%3===2)return;const [x,z]=xz(d,r-w*.62),ry=-d*rad;const tall=i%2;b.box(tall?46:150,tall?210:62,8,x,t-(tall?190:110),z,SC[i%6],5,ry);b.box((tall?46:150)+10,(tall?210:62)+10,5,x+Math.sin(d*rad)*6,t-(tall?190:110),z-Math.cos(d*rad)*6,0x2a2830,4,ry)});
  G.solid(b);
  // flying cars on three levels of lanes between the towers
  const car=B();car.lathe([[0,-21],[8,-19],[10.5,-6],[10,8],[6,18],[0,21]],10,{r:[Math.PI/2,0,0],s:[1.15,.5,1],c:0xffffff,k:4});car.lathe([[0,-10],[6,-7],[7,0],[4,7],[0,9]],10,{r:[Math.PI/2,0,0],p:[0,4,-1],s:[1,.7,1],c:0x1e2430,k:4});for(const s of [-1,1]){car.box(4,2.4,2,s*7,0,18,0xfff2d0,1);car.box(5,2.4,2,s*7,0,-19,0xff4a38,1);car.box(5,2,16,s*12,-3,-2,0x7ad0e0,1)}
  const cr=[],lanes=[[1180,1320,170,.045],[1240,1160,60,-.052],[1420,1500,330,.036],[1500,1380,-140,-.04],[2350,2500,440,.022],[2300,2380,230,-.024]];for(let i=0;i<66;i++){const l=lanes[i%6];cl.setHSL([.02,.1,.55,.6,.0,.12][i%6],[.6,.55,.3,.35,.02,.1][(i*7)%6],.62);cr.push([[0,0,l[0]+(i%3-1)*26,l[1]+(i%3-1)*26],[l[2]+(i%4)*9,l[3],i/66*tau*1.0+rnd(.25)],[i%6>3?2.6:1.55,5,.5,l[3]>0?-.1:.1],[cl.r,cl.g,cl.b]])}
  G.many(car.done(),cr,'orbit',{life:1});G.many(G.trail(80,6,0xff6a4a,-19,1),cr,'orbit',{mat:G.glowMat('orbit',{k:.5}),ro:7,life:1});
  // the airship with a lit belly sign, and searchlights at night
  const am=B();am.lathe([[0,-150],[14,-146],[34,-110],[52,-40],[54,30],[42,96],[20,138],[0,150]],24,{r:[Math.PI/2,0,0],c:(x,y,z)=>Math.abs(y-10)<16?[.9,.45,.3]:[.88,.86,.82],k:4});am.box(26,18,70,0,-60,14,0x4a4650,10);for(let i=0;i<4;i++){const a=i/4*tau+.78;am.box(4,52,44,Math.cos(a)*36,Math.sin(a)*36,-124,0xd86a48,4,0,0,a-Math.PI/2)}for(const s of [-1,1])am.box(3,30,120,s*53.5,-2,0,0xf0b860,5);
  G.many(am.done(),[[[0,0,1900,1800],[500,.013,-1.95],[1.3,16,.2,0]]],'orbit',{life:1});
  {const L2=[-34,18,49,100,-110].map((d,i)=>{const [x,z]=xz(d,2900),g=G.trail(3400,240,0xc8d4f0,0,14),p=g.attributes.position.array.slice();return {x,z,g,p,i}});const mg=L2.map(l=>{const m=new THREE.Mesh(l.g,l0??=G.glowMat('still',{k:.2,pow:1.2,night:1}));m.frustumCulled=false;m.renderOrder=7;G.scene.add(m);return m});
   G.tick.push((t,o)=>{const on=o.day<.8;L2.forEach((l,i)=>{mg[i].visible=on;if(!on)return;const a=l.g.attributes.position,rx=.42*Math.sin(t*.13+l.i*2),rz=.42*Math.cos(t*.11+l.i*1.3);for(let k=0;k<a.count;k++){const x=l.p[k*3],y=-l.p[k*3+2],z=l.p[k*3+1];a.setXYZ(k,l.x+x+rx*y,-300+y,l.z+z+rz*y)}a.needsUpdate=true})})}
  flock(G,bird(G,0x3a3640,0x44404a,0x2a2830),12,{r:[900,1300],y:[240,400],sp:[.07,.1],s:[1,1.3],flap:6,group:6,cx:90});
 };
 let l0=null;
 // ===== 7 MOON BASE: grey hills and craters, glass domes, a launch pad with a rocket that leaves, dish, solar field, rovers, the turning Earth =====
 L[7]=G=>{const {GY,rnd,vn,fbm,ridge,ss,mix,B}=G,CRS=[];for(let i=0;i<150;i++){const r=700+Math.pow(rnd(),.7)*7000,a=rnd(tau);CRS.push([Math.cos(a)*r,Math.sin(a)*r,40+Math.pow(rnd(),3)*620*(r>2200?1:.35)])}CRS.push([...xz(-14,3900),900],[...xz(52,3600),760]);
  const flat=[[...xz(23,2300),620],[...xz(-37,2150),520]];
  const H=(x,z,r=Math.hypot(x,z))=>{let y=GY+ss(600,2400,r)*300+(fbm(x/700,z/700)-.45)*mix(70,240,ss(700,2600,r))+ss(3600,7600,r)*(ridge(x/3000+2,z/3000+9)*1250+120);for(const [cx,cz,R] of CRS){const dx=x-cx,dz=z-cz,q=dx*dx+dz*dz;if(q>R*R*2.9)continue;const d=Math.sqrt(q)/R;y+=R*(d<1?.3*(d*d-1)+.12:.12*Math.exp(-(d-1)*4.2))}for(const [cx,cz,R] of flat){const k=ss(R*1.25,R*.75,Math.hypot(x-cx,z-cz));y=mix(y,24,k)}return y};
  G.land(H,`float g=fbm(p/240.),h=vn(p/13.);n=bump(n,p/30.,mix(.3,.8,uFP)*mix(.35,1.,near_));vec3 s=mix(vec3(.46,.46,.475),vec3(.76,.75,.735),g*1.1)*(.86+.24*h*near_);
   for(int k=0;k<3;k++){float sc=k==0?260.:k==1?90.:33.;float fd=FADE(p,sc*.12);if(fd<.02)continue;vec2 q=p/sc+float(k)*7.,ip=floor(q),fp=fract(q)-.5-(h22(ip)-.5)*.45;float dd=length(fp),rr=.09+.2*h21(ip+5.),has=step(.42,h21(ip+9.))*fd;vec2 o=fp/max(dd,1e-3);n=normalize(n+vec3(o.x,0.,o.y)*has*(.75*smoothstep(rr,rr*.7,dd)*smoothstep(0.,rr*.7,dd)*-1.+.5*smoothstep(rr*1.5,rr,dd)*smoothstep(rr*.9,rr,dd))*-1.);s*=1.-.16*has*smoothstep(rr,rr*.6,dd);}
   c=lit(s,n,.02);c+=s*vec3(.09,.13,.2)*max(n.y,0.)*.6;c*=1.-.5*shade(p);`,{rings:80,seg:420,r0:200});
  const b=B();
  const dome=(x,z,R,y=24)=>{b.lathe([[R*1.12,0],[R*1.12,R*.12],[R*1.02,R*.17],[0,R*.17]],36,{p:[x,y,z],c:0xd6d6da,k:4});b.lathe(Array.from({length:11},(_,j)=>[R*Math.cos(j/10*Math.PI/2)+(j===10?0:.01),R*.96*Math.sin(j/10*Math.PI/2)]),G.LO?20:40,{p:[x,y+R*.16,z],c:0x3a5a66,k:6});for(let i=0;i<16;i++){const a=i/16*tau;b.box(R*.16,R*.06,4,x+Math.sin(a)*R*1.125,y+R*.07,z+Math.cos(a)*R*1.125,0xffd89c,1,a)}},tube=(p,q,w=30)=>{b.bar([p[0],46,p[1]],[q[0],46,q[1]],w,0xc4c6cc,4);const n=6;for(let i=1;i<n;i++){const t=i/n;b.box(w+8,w+8,8,mix(p[0],q[0],t),46,mix(p[1],q[1],t),0x8f939c,4,Math.atan2(q[0]-p[0],q[1]-p[1]))}};
  const [ax,az]=xz(23,2300),D=[[ax,az,250],[ax-420,az+90,150],[ax+390,az-60,175],[ax+110,az+360,115],[ax-190,az-330,150]];for(const d of D)dome(...d);for(let i=1;i<D.length;i++)tube(D[0],D[i]);
  b.lathe([[34,0],[30,20],[22,24],[20,420],[52,440],[60,470],[44,496],[0,502]],20,{p:[ax-90,-26,az+150],c:(X,Y)=>Y>436&&Y<474?[.55,.75,.85]:[.86,.86,.88],k:4});b.bar([ax-90,470,az+150],[ax-90,600,az+150],5,0xd0d2d8,4);b.box(12,12,12,ax-90,604,az+150,0xff5a48,1);
  // dish, solar field
  b.lathe([[0,0],[50,8],[96,34],[122,66],[126,72],[118,70],[90,42],[46,18],[0,10]],32,{p:[ax+430,150,az+120],r:[-.7,-.6,0],c:0xe6e6ea,k:4});b.lathe([[46,0],[24,150],[20,190],[0,190]],14,{p:[ax+430,-26,az+120],c:0x9a9ea8,k:4});
  for(let i=0;i<8;i++)for(let j=0;j<3;j++){const [x,z]=xz(-7+i*2.6,2050+j*110),y=H(x,z);b.box(84,3,52,x,y+58,z,0x24386a,4,.3,-.62);b.box(86,2,4,x,y+59,z,0xc8d0dc,4,.3,-.62);b.bar([x,y,z],[x,y+56,z],6,0x9a9ea8,4)}
  // launch pad and gantry on the left
  const [px,pz]=xz(-37,2150);b.lathe([[250,0],[240,22],[150,26],[0,26]],40,{p:[px,-40,pz],c:0x8e9098,k:4});for(let i=0;i<20;i++){const a=i/20*tau;b.box(12,6,12,px+Math.cos(a)*200,-14,pz+Math.sin(a)*200,i%2?0xffc870:0xff6a4a,1)}
  for(const [ox,oz] of [[-26,-26],[26,-26],[26,26],[-26,26]])b.bar([px+130+ox,-20,pz+ox*0+oz],[px+130+ox,470,pz+oz],7,0xc4603c,4);for(let i=0;i<11;i++){const y=i*44;b.box(60,5,60,px+130,y,pz,0xa8583c,4);b.bar([px+104,y,pz+26],[px+156,y+44,pz+26],4,0xc4603c,4)}for(const y of [180,330])b.box(84,10,16,px+76,y,pz,0xd8d8dc,4);b.box(10,10,10,px+130,480,pz,0xff5040,1);
  // more domes all round
  for(const [d,r,R] of [[-100,2300,170],[-108,2500,110],[88,2400,160],[95,2200,100],[150,2300,180],[-158,2400,150],[-150,2200,90]]){const [x,z]=xz(d,r);dome(x,z,R,H(x,z)-10)}
  // boulders
  const rk=G.lump(2,.4,6);for(let i=0;i<(G.LO?30:90);i++){const a=rnd(tau),r=rnd(850,3000),x=Math.cos(a)*r,z=Math.sin(a)*r,s=6+Math.pow(rnd(),3)*60;b.geo(rk,{p:[x,H(x,z)+s*.3,z],r:[rnd(3),rnd(3),0],s:[s*1.2,s*.8,s],c:0x8c8a88})}
  G.solid(b);
  // the rocket stands on the pad, then leaves; the next one is ready after a while
  const ro=B();ro.lathe([[0,-118],[20,-116],[14,-96],[26,-88],[27,40],[22,92],[10,128],[0,142]],20,{r:[Math.PI/2,0,0],c:(x,y,z)=>y>60?[.84,.36,.24]:(y>-30&&y<-8)?[.22,.26,.36]:[.94,.93,.9],k:4});for(let i=0;i<4;i++){const a=i/4*tau;ro.box(4,40,52,Math.cos(a)*36,Math.sin(a)*36,-84,0xd05a3c,4,0,0,a-Math.PI/2)}
  const rr=[[[px,105,pz,40],[600,9000,-3800],[1.15,.18,1,0]]];
  const lm=G.smat('line'),lg=G.glowMat('line',{k:1.2,pow:1.8});for(const m of [lm,lg])m.vertexShader=m.vertexShader.replace('k=mix(k,k*k,iR.w);','float go=max(0.,k-.42)/.58;k=go*go;vA=smoothstep(.0,.03,go)*smoothstep(1.,.8,go);').replace('vec3 f=normalize(iQ),','vec3 f=normalize(mix(vec3(0.,1.,0.),normalize(iQ),smoothstep(0.,.5,k))),').replace('iQ*min(k,1.)','vec3(iQ.x*k*k,iQ.y*k,iQ.z*k*k)');
  G.many(ro.done(),rr,'line',{mat:lm});G.many(G.trail(700,24,0xffc080,-104,64),rr,'line',{mat:lg,ro:7});
  // rovers follow the crest near the rim; a supply ship passes
  const rv=B();rv.box(46,12,74,0,22,0,0xe4e2dc,4);rv.lathe([[0,0],[21,0],[21,14],[14,26],[0,30]],16,{p:[0,28,16],c:0x4a7088,k:6});rv.box(30,18,26,0,36,-20,0xd8803c,4);rv.bar([12,40,-28],[12,92,-28],2.5,0xc8c8cc,4);rv.lathe([[0,0],[9,3],[12,8],[0,2]],12,{p:[12,92,-28],c:0xf0f0f0,k:4});for(const x of [-28,28])for(const z of [-26,0,26])rv.geo(new THREE.CylinderGeometry(12,12,9,14),{p:[x,12,z],r:[0,0,Math.PI/2],c:0x34343a});for(const s of [-1,1])rv.box(6,5,3,s*15,24,38,0xfff0c8,1);
  // their track: a level road scraped into the slope
  G.many(rv.done(),[[ax-560,az+260,380,170,.05,0,1.2],[ax-560,az+260,380,170,.05,.5,1.2],[px+420,pz+260,330,150,-.045,2,1.2]].map(([x,z,a,b2,s,p,k])=>[[x,z,a,b2],[Math.max(H(x+a,z),H(x-a,z),H(x,z+b2),H(x,z-b2))+6,s,p],[k,0,1,0]]),'orbit',{life:1,tex:1});
  const sp=B();sp.lathe([[0,-50],[16,-48],[20,-20],[20,24],[12,44],[0,50]],14,{r:[Math.PI/2,0,0],c:0xdedee2,k:4});for(const s of [-1,1]){sp.box(70,2,24,s*56,0,-6,0x27407a,4);sp.box(8,8,4,s*10,0,-50,0xa8d4ff,1)}const sr=[[[0,0,2100,2500],[620,.03,-1.6],[1.3,30,.2,-.1]],[[0,0,2900,2300],[860,-.022,-.4],[1.5,30,.2,.1]]];G.many(sp.done(),sr,'orbit',{life:1});G.many(G.trail(260,7,0x9cc8ff,-50,1),sr,'orbit',{mat:G.glowMat('orbit',{k:.7}),ro:7,life:1});
  // the Earth turns once in a good two minutes
  const e=xz(-13,13500);G.planet(L.earth('.05','.058'),1850,e[0],3900,e[1],{tilt:-.4,halo:0x4a88e0});
  meteors(G,7,0xf4f6ff);
  G.motes(200,`w=vec3((aR.x-.5)*3200.+sin(uT*.1+aR.w*30.)*60.,-160.+aR.y*330.+sin(uT*.2+aR.w*9.)*14.,(aR.z-.5)*3200.);s=2.;vA=.4;vC=vec3(.85,.86,.9);`,{max:4});
 };
 L.earth=(a,b)=>`vec3 q=spin(vO,uT*${a}),cq=spin(vO,uT*${b});float l=f3(q*2.1+2.)*.75+f3(q*5.3)*.3,h=smoothstep(.5,.525,l);c=mix(vec3(.03,.12,.3),vec3(.06,.3,.46),smoothstep(.38,.5,l));spec=1.-h;c=mix(c,mix(vec3(.16,.32,.13),vec3(.55,.45,.27),smoothstep(.55,.72,f3(q*3.+7.))),h);c=mix(c,vec3(.93,.96,1.),smoothstep(.8,.87,abs(vO.y)+.1*f3(q*6.)-.04));
   float wx=f3(cq*vec3(2.2,4.5,2.2)+f3(cq*4.)*1.4),cl=smoothstep(.46,.66,wx);c=mix(c,vec3(.97,.98,1.),cl*.92);spec*=1.-cl;at_=vec3(.36,.62,1.);nightc=vec3(1.,.68,.34)*h*(1.-cl)*step(.62,n3(q*46.))*smoothstep(.45,.7,f3(q*7.))*.75;`;
})();
