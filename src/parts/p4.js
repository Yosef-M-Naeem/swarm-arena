// =====================================================================================
// Swarm Arena renderer: calm, crisp "8-bit brought to life in 3D".
// Low-res nearest-neighbour pixel buffer, flat-shaded voxel models, one key light with
// hard pixel shadows, 1-px depth outlines, a light ordered dither. No bloom, no glow.
// Four biomes; each has its own floor/rim materials and a slow, living backdrop below
// the floating arena. A voxel bowl hovers over the centre and pours each wave out.
// =====================================================================================
// Biome registry (the realm <select> values). kind: 0 jungle stone, 1 space metal, 2 desert sandstone, 3 glacier ice
const PALETTES={
 Space:{kind:1,a:0xf2b766,bg:0x05060b,top:0x05060b,hor:0x0d1022,bot:0x05060b,floor:0x262a38,f2:0x30364a,hull:0x464b5e,trim:0xe6e1d6,rock:0x3d3a4c,
  sun:0xfff0dc,sunI:1.05,hemiS:0xb8c4e8,hemiG:0x1a1622,hemiI:.75,stars:1,sunS:0},
 Jungle:{kind:0,a:0xeac25a,bg:0x0e2016,top:0x4e8a8c,hor:0xb9d6b0,bot:0x10261a,floor:0x3b3e35,f2:0x3a4a2c,haze:0x18301f,hull:0x5a5e4e,trim:0xd8d3b6,rock:0x4d4c3f,
  sun:0xfff0c8,sunI:1.1,hemiS:0xcfe8d0,hemiG:0x1e2e18,hemiI:.72,stars:0,sunS:.004},
 Desert:{kind:2,a:0x3fc2b8,bg:0x6a4026,top:0x5e94c4,hor:0xf2cc96,bot:0x8a5630,floor:0x55392a,f2:0x7a553a,haze:0xa06e48,hull:0x9a7450,trim:0xf0dcc0,rock:0x9a6440,
  sun:0xffe2b0,sunI:1.25,hemiS:0xf0d8b8,hemiG:0x4a2a18,hemiI:.62,stars:0,sunS:.012},
 Glacier:{kind:3,a:0x8ff0c8,bg:0x081426,top:0x060c1c,hor:0x2a4868,bot:0x0c2236,floor:0x2a4660,f2:0x9cc4dc,haze:0x16283e,hull:0x7d94aa,trim:0xeef4f8,rock:0xcfe0ec,
  sun:0xd8e8ff,sunI:.95,hemiS:0xb8d8f0,hemiG:0x10202e,hemiI:.85,stars:.45,sunS:.003}};
let pixSize=2; // size of one art pixel in CSS px (worldOverlay snaps trails to it)
function retroView(){
 const stage=$('stage'),c=room.c,N=room.N,TH=tau/N,BR=c.BR,G=c.G,LS=c.L,PY=c.PY,RIM=c.rim,SN=c.sn,CS=c.cs,TAN=Math.tan(TH/2),BOWL=c.BOWL||46,BOWLZ=c.BOWLZ||150,clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
 const fl=(x,z)=>{let m=-1e9;for(let s=0;s<N;s++){const l=-x*SN[s]+z*CS[s];if(l>m)m=l}return 34*Math.pow(clamp((m-(A-RIM))/RIM,0,1),2)};
 const toW=(s,x,y)=>[x*CS[s]-y*SN[s],x*SN[s]+y*CS[s]];
 const BIOME=PALETTES[themeKey()]?themeKey():'Space',PAL=PALETTES[BIOME],KIND=PAL.kind,col=h=>new THREE.Color(h);
 // player colours, calmed for 3D: same hue, saturation capped, lightness evened out
 const PC=C.map(h=>{const k=col(h),o={};k.getHSL(o);return k.setHSL(o.h,Math.min(o.s,.78),clamp(o.l,.52,.62))});
 const PCs=PC.map(k=>'#'+k.getHexString());
 const renderer=new THREE.WebGLRenderer({canvas:stage,antialias:false,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.BasicShadowMap;renderer.autoClear=true;renderer.setClearColor(PAL.bg,1);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,10,40000);
 let T=0,danger=0,shake=0,flash=0,rendT=-99,away=0,waveT=-99,waveA=0,waveAll=false,tiltD=0,tiltM=0;
 const GY=-1500; // ground level of the biome far below the floating arena
 const SUNP=new THREE.Vector3(-520,1100,620),SUND=SUNP.clone().normalize();
 const SH=new THREE.Vector2(-SUND.x/SUND.y*-GY,-SUND.z/SUND.y*-GY); // where the arena's shadow lands on the ground

 // ---------- shared GLSL ----------
 const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*19.7));}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){return .5*vn(p)+.25*vn(p*2.03+7.1)+.125*vn(p*4.01+3.3);}`;
 const WV='varying vec3 vW;varying vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';

 // ---------- sky: per-biome gradient + sun disc; faint horizon accent on round end ----------
 const skyU={uDanger:{value:0},uFlash:{value:0},uTop:{value:col(PAL.top)},uHor:{value:col(PAL.hor)},uBot:{value:col(PAL.bot)},uAcc:{value:col(PAL.a)},uSunC:{value:col(PAL.sun)},uSunD:{value:SUND},uSunS:{value:PAL.sunS}};
 const sky=new THREE.Mesh(new THREE.SphereGeometry(20000,24,12),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,depthTest:false,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uDanger,uFlash,uSunS;uniform vec3 uTop,uHor,uBot,uAcc,uSunC,uSunD;varying vec3 vD;
  void main(){vec3 d=normalize(vD);float y=d.y,h=1.-abs(y);
   vec3 c=y>0.?mix(uHor,uTop,pow(y,.55)):mix(uHor,uBot,pow(-y,.45));
   float s=dot(d,uSunD);c=mix(c,uSunC,step(1.-uSunS,s)*step(.0001,uSunS));c+=uSunC*.12*smoothstep(1.-uSunS*8.,1.,s)*step(.0001,uSunS);
   c=mix(c,c*.55+vec3(.22,.03,.04),uDanger*.55*pow(h,2.));
   c+=uFlash*uAcc*pow(h,4.)*.22;
   gl_FragColor=vec4(c,1.);}`}));
 sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
 const starSets=[];
 if(PAL.stars)for(const [n,sz,br,sp] of [[700,1,.55,.004],[90,2,.95,.009]]){
  const pp=[],cc=[];
  for(let i=0;i<n;i++){
   let u=Math.random()*2-1,a=Math.random()*tau,r=Math.sqrt(1-u*u);if(KIND===3&&u<.05){u=.05+Math.random()*.95;r=Math.sqrt(1-u*u)}pp.push(Math.cos(a)*r*15000,u*15000,Math.sin(a)*r*15000);
   const t=Math.random(),k=br*PAL.stars*(.45+.55*Math.random()),tint=t<.12?[1,.82,.7]:t<.25?[.75,.85,1]:[1,1,1];cc.push(tint[0]*k,tint[1]*k,tint[2]*k)}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));sg.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));
  const sm=new THREE.PointsMaterial({size:sz,sizeAttenuation:false,vertexColors:true,depthWrite:false});
  const pts=new THREE.Points(sg,sm);pts.renderOrder=-9;pts.frustumCulled=false;scene.add(pts);starSets.push([pts,sz,sp])}

 // ---------- lights: ambient + one key with hard (pixel) shadows ----------
 const hemi=new THREE.HemisphereLight(PAL.hemiS,PAL.hemiG,PAL.hemiI);scene.add(hemi);
 const sunC=col(PAL.sun),sun=new THREE.DirectionalLight(PAL.sun,PAL.sunI);sun.position.copy(SUNP);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-760,right:760,top:760,bottom:-760,near:100,far:3400});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0015;scene.add(sun);
 const fill=new THREE.DirectionalLight(PAL.a,.16);fill.position.set(600,300,-800);scene.add(fill);

 // ---------- voxel builder: function -> merged boxes, hidden faces culled, vertex colours ----------
 const boxCache={},NB=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 function voxF(X,Y,Z,f,sx,sy,sz,palette){
  const key=sx+'_'+sy+'_'+sz;boxCache[key]??=new THREE.BoxGeometry(sx,sy,sz).toNonIndexed();
  const bp=boxCache[key].attributes.position.array,bn=boxCache[key].attributes.normal.array,solid={p:[],n:[],c:[]},glow={p:[],n:[],c:[]};
  const grid=new Map(),at=(x,y,z)=>grid.get(x+','+y+','+z);
  for(let x=0;x<X;x++)for(let y=0;y<Y;y++)for(let z=0;z<Z;z++){const ch=f(x-(X-1)/2,y,z);if(palette[ch])grid.set(x+','+y+','+z,ch)}
  for(const [k,ch] of grid){
   const [x,y,z]=k.split(',').map(Number),spec=palette[ch],t=spec.glow?glow:solid,cc=spec.c;
   const ox=(x-(X-1)/2)*sx,oy=y*sy,oz=(z-(Z-1)/2)*sz,sh=spec.glow?1:((x+y+z)%2?.955:1);
   for(let fI=0;fI<6;fI++){const o=NB[fI],nb=at(x+o[0],y+o[1],z+o[2]);if(nb&&!palette[nb].glow===!spec.glow)continue;
    for(let i=fI*18;i<fI*18+18;i+=3){t.p.push(bp[i]+ox,bp[i+1]+oy,bp[i+2]+oz);t.n.push(bn[i],bn[i+1],bn[i+2]);t.c.push(cc.r*sh,cc.g*sh,cc.b*sh)}}
  }
  const mk=d=>{if(!d.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(d.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(d.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(d.c,3));return g};
  return {solid:mk(solid),glow:mk(glow)};
 }
 const voxMat=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.8,metalness:.05});
 const voxGlow=new THREE.MeshBasicMaterial({vertexColors:true});
 function voxMesh(v,parent,shadow=true){const g=new THREE.Group();if(v.solid){const m=new THREE.Mesh(v.solid,voxMat);m.castShadow=shadow;g.add(m)}if(v.glow)g.add(new THREE.Mesh(v.glow,voxGlow));parent?.add(g);return g}

 // ---------- station platform (stacked polygon prisms) ----------
 function prism(aIn,aOut,y0,y1){
  const P=[];
  const tri=(a,b,cc,w)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[cc[0]-a[0],cc[1]-a[1],cc[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(n[0]*w[0]+n[1]*w[1]+n[2]*w[2]<0)[b,cc]=[cc,b];P.push(...a,...b,...cc)};
  const q=(a,b,cc,d,w)=>{tri(a,b,cc,w);tri(a,cc,d,w)};
  for(let k=0;k<N;k++){
   const p=(s,a,y)=>{const [x,z]=toW(k,s*a*TAN,a);return [x,y,z]},o=[-SN[k],0,CS[k]];
   if(aOut>aIn){q(p(-1,aIn,y1),p(1,aIn,y1),p(1,aOut,y1),p(-1,aOut,y1),[0,1,0]);q(p(-1,aIn,y0),p(1,aIn,y0),p(1,aOut,y0),p(-1,aOut,y0),[0,-1,0])}
   q(p(-1,aOut,y1),p(1,aOut,y1),p(1,aOut,y0),p(-1,aOut,y0),o);
   if(aIn>0)q(p(-1,aIn,y1),p(1,aIn,y1),p(1,aIn,y0),p(-1,aIn,y0),o.map(v=>-v));
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g}

 const world=new THREE.Group();scene.add(world);
 const hc=col(PAL.hull),trimC=col(PAL.trim);
 const std=(c,r=.85,extra)=>new THREE.MeshStandardMaterial(Object.assign({color:c,flatShading:true,roughness:r,metalness:.05},extra));
 const hull=std(hc),hullDark=std(hc.clone().multiplyScalar(.5),.9),hullLight=std(hc.clone().lerp(trimC,.7),.75);
 const hullBand=KIND===0?std(col(PAL.f2).multiplyScalar(.9),.95):KIND===2?std(col(PAL.a).multiplyScalar(.7)):KIND===3?std(trimC.clone().multiplyScalar(.95),.4):hullDark;
 for(const [a0,a1,y0,y1,m] of [[A+3,A+48,-26,40,hull],[A+48,A+56,-8,32,hullLight],[A+22,A+26,38,41,hullBand],[A-30,A+70,-90,-26,hullDark],[0,A+30,-140,-90,hull],[0,A-80,-200,-140,hullDark],[0,A-200,-250,-200,hull]]){
  const m2=new THREE.Mesh(prism(a0,a1,y0,y1),m);m2.receiveShadow=true;m2.castShadow=y1>0;world.add(m2)}

 // ---------- arena floor: biome material (stone+moss / metal / sandstone / ice), painted lines, goal strips ----------
 const floorU={uTime:{value:0},uSeatC:{value:PC.slice(0,8)},uAlive:{value:new Array(8).fill(1)},uSide:{value:new Array(8).fill(0)},uAim:{value:new Array(8).fill(0)},
  uN:{value:N},uAp:{value:A},uG:{value:G},uBowl:{value:BOWL},uRip:{value:Array.from({length:6},()=>new THREE.Vector4(0,0,-99,0))},uRipC:{value:Array.from({length:6},()=>new THREE.Color())},
  uSweep:{value:-1},uDanger:{value:0},uFloor:{value:col(PAL.floor)},uF2:{value:col(PAL.f2)},uAcc:{value:col(PAL.a)}};
 const FLOORK=[
  // jungle: rough stone slabs, moss creeping out of the joints
  `vec2 tile=floor(p/36.),gv=abs(fract(p/36.)-.5);float gr=step(.44,max(gv.x,gv.y));
   vec3 base=uFloor*(.86+.22*hh(tile));float ms=vn(p/95.)+.25*vn(p/23.);
   base=mix(base,uF2*(.85+.15*hh(tile+5.)),step(.9,ms)*.8);base*=1.-.2*gr;`,
  // space: metal deck plates with a checker and fine grooves
  `vec2 tile=floor(p/32.),gv=abs(fract(p/32.)-.5);float chk=mod(tile.x+tile.y,2.);
   vec3 base=uFloor*(1.+.045*chk+.03*(hh(tile)-.5));base*=1.-.13*step(.46,max(gv.x,gv.y));
   base=mix(base,uF2,.5*step(length(fract(p/32.)-.08),.035));`,
  // desert: offset sandstone blocks, wind-blown sand pooling over them
  `vec2 q=p/vec2(64.,32.);q.x+=.5*mod(floor(q.y),2.);vec2 tile=floor(q),gv=abs(fract(q)-.5)*vec2(64.,32.);
   vec3 base=uFloor*(.88+.2*hh(tile));base*=1.-.22*step(14.5,max(gv.x-16.,gv.y));
   base=mix(base,uF2,step(.82,hh(floor(p/4.)))*.25*step(.5,vn(p/90.)));`,
  // glacier: clear ice tiles with hairline cracks and a cold sheen
  `vec2 tile=floor(p/48.),gv=abs(fract(p/48.)-.5);vec3 base=uFloor*(.9+.16*hh(tile));base*=1.-.12*step(.465,max(gv.x,gv.y));
   vec2 q=p/70.,ip=floor(q),fp=fract(q);float f1=9.,f2=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+h22(ip+g)-fp;float d=dot(r,r);if(d<f1){f2=f1;f1=d;}else if(d<f2)f2=d;}
   base=mix(base,uF2,step(sqrt(f2)-sqrt(f1),.03)*step(.58,vn(p/120.))*.22);base+=uF2*.07*step(.93,fract((p.x+p.y)/170.));`][KIND];
 const SEG=N*14,RNG=30,pos=[],idx=[];
 for(let j=0;j<=RNG;j++)for(let i=0;i<=SEG;i++){const al=i/SEG*tau,dd=(((al-Math.PI/2+TH/2)%TH)+TH)%TH-TH/2,r=A/Math.cos(dd)*j/RNG,x=Math.cos(al)*r,z=Math.sin(al)*r;pos.push(x,fl(x,z),z)}
 for(let j=0;j<RNG;j++)for(let i=0;i<SEG;i++){const a=j*(SEG+1)+i,b=a+1,cc=a+SEG+1,d=cc+1;idx.push(a,b,cc,b,d,cc)}
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));fg.setIndex(idx);fg.computeVertexNormals();
 const floorMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:KIND===3?.55:.92,metalness:0});
 floorMat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,floorU);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
  varying vec3 vW;uniform float uTime,uN,uAp,uG,uBowl,uSweep,uDanger;uniform vec3 uSeatC[8],uRipC[6],uFloor,uF2,uAcc;uniform float uAlive[8],uSide[8],uAim[8];uniform vec4 uRip[6];
  float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  ${NOISE}
  void seat(vec2 p,out vec2 l,out vec3 sc,out float al,out float sd,out float am){
   float th=6.2831853/uN,a=atan(-p.x,p.y),sf=floor(a/th+.5),si=mod(sf+uN,uN),an=sf*th,s=sin(an),c=cos(an);
   l=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);sc=vec3(0.);al=0.;sd=0.;am=0.;
   for(int i=0;i<8;i++){if(abs(float(i)-si)<.5){sc=uSeatC[i];al=uAlive[i];sd=uSide[i];am=uAim[i];}}}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
   {vec2 p=vW.xz,l;vec3 sc;float al,sd,am;seat(p,l,sc,al,sd,am);float r=length(p),th=6.2831853/uN;
    ${FLOORK}
    base=mix(base,base*.8+sc*.09,smoothstep(uAp-140.,uAp-40.,l.y)*al);
    base+=uAcc*.14*step(abs(r-uBowl-16.),1.6);
    float spoke=step(abs(abs(l.x)-l.y*tan(th*.5)),1.8)*step(uBowl+40.,r)*step(r,uAp-20.);base+=vec3(.04)*spoke;
    float dead=(1.-al)*step(uAp-30.,l.y)*step(.5,fract((l.x+l.y)/24.));base=mix(base,vec3(.24,.21,.14),dead*.8);
    diffuseColor.rgb*=base;}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {vec2 p=vW.xz,l;vec3 sc;float al,sd,am;seat(p,l,sc,al,sd,am);float r=length(p);
    vec3 e=sc*step(uAp-7.,l.y)*step(abs(l.x),uG)*al*(.42+sd*.5+am*.35);
    e+=sc*am*al*.07*smoothstep(uAp-170.,uAp-10.,l.y)*step(abs(l.x),uG);
    vec2 gv=abs(fract(p/32.)-.5);float gl=step(.455,max(gv.x,gv.y));
    e+=vec3(.55,.08,.06)*gl*uDanger*(.10+.05*sin(uTime*2.4));
    for(int i=0;i<6;i++){vec4 q=uRip[i];float age=uTime-q.z;if(age<0.||age>.7)continue;float d=abs(length(p-q.xy)-age*q.w);e+=uRipC[i]*step(d,3.)*(1.-age/.7)*.32;}
    if(uSweep>=0.){float rad=uSweep*820.;e+=mix(uAcc,vec3(1.),.4)*step(abs(r-rad),6.)*.6*(1.-uSweep*.7);}
    totalEmissiveRadiance+=e;}`);
 };
 const floor=new THREE.Mesh(fg,floorMat);floor.receiveShadow=true;world.add(floor);
 let ripN=0;function ripple(x,y,colr,speed=420){const k=ripN++%6;floorU.uRip.value[k].set(x,y,T,speed);floorU.uRipC.value[k].set(colr)}

 // ---------- corner posts: little voxel towers with a quiet lamp ----------
 const postPal={h:{c:hc.clone().lerp(col(0xffffff),.15)},l:{c:hc.clone().lerp(trimC,.7)},k:{c:hc.clone().multiplyScalar(.45)}};
 const postV=voxF(8,13,8,(x,y,z)=>{const ax=Math.abs(x),az=Math.abs(z-3.5);
  if(y<9)return ax<=3.5&&az<=3.5?(y===8||y===0?'l':(ax>2.6&&az>2.6?'k':'h')):'';
  if(y<11)return ax<=2.5&&az<=2.5?'l':'';
  return ax<=1.5&&az<=1.5?'k':''},5,5,5,postPal);
 const lampGeo=new THREE.BoxGeometry(8,6,8),pillars=[];
 for(let k=0;k<N;k++){
  const [x,z]=toW(k,LS+6*TAN,A+6),gp=new THREE.Group();gp.position.set(x,fl(x,z)-6,z);gp.rotation.y=-k*TH;world.add(gp);
  voxMesh(postV,gp);
  const capM=new THREE.MeshBasicMaterial({color:PAL.a});const cap=new THREE.Mesh(lampGeo,capM);cap.position.y=68;gp.add(cap);
  pillars.push({gp,capM,hit:0,x,z})}

 // ---------- rim panel lights (static, seat-coloured) + life pips ----------
 const LIGHTS=10,rimLights=new THREE.InstancedMesh(new THREE.BoxGeometry(10,5,4),new THREE.MeshBasicMaterial(),N*LIGHTS),dm=new THREE.Object3D(),tc=new THREE.Color();
 for(let k=0;k<N;k++)for(let j=0;j<LIGHTS;j++){const lx=(j/(LIGHTS-1)-.5)*2*(LS+40*TAN)*.86,[x,z]=toW(k,lx,A+57);dm.position.set(x,16,z);dm.rotation.set(0,-k*TH,0);dm.updateMatrix();rimLights.setMatrixAt(k*LIGHTS+j,dm.matrix);rimLights.setColorAt(k*LIGHTS+j,tc.set(0x222233))}
 world.add(rimLights);
 const PIPS=9,pips=new THREE.InstancedMesh(new THREE.BoxGeometry(10,5,10),new THREE.MeshBasicMaterial(),N*PIPS);
 for(let k=0;k<N;k++)for(let j=0;j<PIPS;j++){const [x,z]=toW(k,(j-(PIPS-1)/2)*16,A+30);dm.position.set(x,42,z);dm.rotation.set(0,-k*TH,0);dm.updateMatrix();pips.setMatrixAt(k*PIPS+j,dm.matrix);pips.setColorAt(k*PIPS+j,tc.set(0))}
 world.add(pips);

 // ---------- the paddle ship: 23 x 7 voxels, white hull, seat-coloured wings, cockpit, engines ----------
 const shipF=(x,y,z)=>{const ax=Math.abs(x);
  if(y===0)return (ax<=10&&z>=1&&z<=5)||(ax<=11&&z>=2&&z<=4)?'k':'';
  if(y===1){if(z===0)return ax<=9?'w':'';
   if(z===6)return ax<=4?(ax===2?'e':'k'):(ax===7?'e':ax<=8&&ax>=6?'k':'');
   if(ax<=4)return 'w';if(ax<=11&&!(ax===11&&(z<2||z>4)))return ax===5?'k':'p';return ''}
  if(y===2){if(z===0)return ax<=8?'l':'';
   if(ax<=1&&z>=1&&z<=3)return 'c';if(ax<=3&&z>=1&&z<=5)return 'w';
   if(ax>=9&&ax<=10&&z>=3&&z<=5)return 'p';if(ax>=6&&ax<=8&&z>=2&&z<=4)return 'd';return ''}
  if(y===3){if(ax===0&&z>=2&&z<=3)return 'c';if(ax===10&&z>=4&&z<=5)return 'd';if(ax===0&&z>=4&&z<=5)return 'd';return ''}
  return ''};
 const seats=[];
 const gateGeo=new THREE.BoxGeometry(1,3,3),fieldGeo=new THREE.PlaneGeometry(1,1);
 for(let s=0;s<N;s++){
  const g=new THREE.Group();g.rotation.y=-s*TH;world.add(g);const sc=PC[s];
  const pal={w:{c:col(0xecebe6)},l:{c:col(0xc8c8cc)},k:{c:col(0x2a2c38)},p:{c:sc},d:{c:sc.clone().multiplyScalar(.62)},c:{c:col(0x253b5a)},e:{c:sc.clone().lerp(col(0xffffff),.45),glow:1}};
  const ship=voxMesh(voxF(23,4,7,shipF,110/23,4.5,5,pal),g);
  const gateM=new THREE.MeshBasicMaterial({color:sc});const gate=new THREE.Mesh(gateGeo,gateM);gate.scale.set(2*G,1,1);gate.position.set(0,fl(0,A)+2,A);g.add(gate);
  const fieldM=new THREE.MeshBasicMaterial({color:sc,transparent:true,opacity:.07,depthWrite:false,side:THREE.DoubleSide});
  const field=new THREE.Mesh(fieldGeo,fieldM);field.scale.set(2*G,26,1);field.position.set(0,fl(0,A)+14,A+1);g.add(field);
  const wall=new THREE.Group();g.add(wall);
  const wb=new THREE.Mesh(new THREE.BoxGeometry(2*LS+30,46,26),hull);wb.position.set(0,0,A+13);wb.castShadow=wb.receiveShadow=true;wall.add(wb);
  const trimM=new THREE.MeshBasicMaterial({color:0x56617f});const trim=new THREE.Mesh(new THREE.BoxGeometry(2*LS+12,5,5),trimM);trim.position.set(0,24,A+2);wall.add(trim);
  for(let j=-2;j<=2;j++){const st=new THREE.Mesh(new THREE.BoxGeometry(16,30,4),hullDark);st.position.set(j*LS*.38,0,A-1);wall.add(st)}
  const ringM=new THREE.InstancedMesh(new THREE.BoxGeometry(5,3,5),new THREE.MeshBasicMaterial({color:sc}),28);ringM.frustumCulled=false;g.add(ringM);
  seats.push({g,ship,gate,gateM,field,fieldM,wall,trimM,ringM,hit:0,wallY:-80,bump:0});
 }

 // ---------- the floating bowl: hovers BOWLZ above the centre, tips toward the next wave's players and pours ----------
 const R=BOWL,LIP=31;
 const rig=new THREE.Group();world.add(rig);
 const tiltG=new THREE.Group();rig.add(tiltG);
 const bowl=new THREE.Group();tiltG.add(bowl);
 const lathe=(pts,m)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),16),m);o.rotation.y=Math.PI/16;o.receiveShadow=true;bowl.add(o);return o};
 const sm=(c,r=.8)=>std(c,r,{side:THREE.DoubleSide});
 lathe([[R*.66,7],[R*.8,12],[R*.92,27]],sm(hc.clone().multiplyScalar(.42)));
 lathe([[R*.92,27],[R*.95,LIP],[R*1.04,LIP],[R*1.09,27]],sm(col(0xe6e1d6),.6));
 lathe([[R*1.09,27],[R*1.1,14]],sm(col(PAL.a).multiplyScalar(.62),.7));
 lathe([[R*1.1,14],[R*.98,6],[R*.74,-1],[R*.46,-8],[R*.22,-11],[0,-11]],sm(hc.clone().multiplyScalar(.72)));
 const plate=new THREE.Mesh(new THREE.CylinderGeometry(R*.68,R*.68,4,16),std(hc.clone().multiplyScalar(.55)));plate.rotation.y=Math.PI/16;plate.receiveShadow=true;bowl.add(plate);
 const coreM=new THREE.MeshBasicMaterial({color:PAL.a});const core=new THREE.Mesh(new THREE.BoxGeometry(8,2,8),coreM);bowl.add(core);
 // four little thruster pods underneath, each with a pixel exhaust that trickles down
 const podV=voxF(3,3,3,(x,y,z)=>y===0?(Math.abs(x)<1&&z===1?'k':''):y===1?'k':'h',5,4,5,{k:{c:hc.clone().multiplyScalar(.4)},h:{c:hc.clone().lerp(trimC,.5)}});
 const EX=4*4,exM=new THREE.InstancedMesh(new THREE.BoxGeometry(3,3,3),new THREE.MeshBasicMaterial({color:col(PAL.a).lerp(col(0xffffff),.35)}),EX);exM.frustumCulled=false;bowl.add(exM);
 const pods=[];for(let j=0;j<4;j++){const a=(j+.5)/4*tau,pv=voxMesh(podV,bowl,false);pv.position.set(Math.cos(a)*R*.62,-12,Math.sin(a)*R*.62);pods.push([Math.cos(a)*R*.62,Math.sin(a)*R*.62])}
 const TEETH=16,lamps=new THREE.InstancedMesh(new THREE.BoxGeometry(R*.24,3,5),new THREE.MeshBasicMaterial(),TEETH);bowl.add(lamps);
 for(let j=0;j<TEETH;j++)lamps.setColorAt(j,tc.set(0));
 // anti-grav rings: three faint discs sinking from the bowl to the floor
 const agM=[],ag=[];for(let j=0;j<3;j++){const m=new THREE.MeshBasicMaterial({color:PAL.a,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});const r=new THREE.Mesh(new THREE.RingGeometry(R*.5,R*.56,16),m);r.rotation.x=-Math.PI/2;world.add(r);ag.push(r);agM.push(m)}
 const shadowBlob=new THREE.Mesh(new THREE.CircleGeometry(R*1.15,20),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.24,depthWrite:false}));shadowBlob.rotation.x=-Math.PI/2;shadowBlob.position.y=1;world.add(shadowBlob);
 const SPARKS=20,sparks=new THREE.InstancedMesh(new THREE.BoxGeometry(4,4,4),new THREE.MeshBasicMaterial({color:col(PAL.a).lerp(col(0xffffff),.5)}),SPARKS),spk=[];sparks.frustumCulled=false;world.add(sparks);
 for(let j=0;j<SPARKS;j++)spk.push({t:9,x:0,y:0,z:0,vx:0,vy:0,vz:0});
 const accC=col(PAL.a),lampOff=hc.clone().multiplyScalar(.35);

 // ---------- balls: crisp faceted pixel balls, contact shadow under airborne ones ----------
 const ballGeo=new THREE.IcosahedronGeometry(BR*1.08,1),bvs=[];
 const blobGeo=new THREE.CircleGeometry(1,10),blobMat=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.32,depthWrite:false});
 const IDLE=col(0xe9e3d3);
 function mkBall(){
  const mat=new THREE.MeshStandardMaterial({color:0xe9e3d3,emissive:0x000000,flatShading:true,roughness:.55,metalness:0});
  const mesh=new THREE.Mesh(ballGeo,mat);mesh.castShadow=true;
  const blob=new THREE.Mesh(blobGeo,blobMat);blob.rotation.x=-Math.PI/2;
  world.add(mesh,blob);const v={mesh,mat,blob};bvs.push(v);return v}
 const queue=new THREE.InstancedMesh(ballGeo,std(0xe9e3d3,.55),7);queue.count=0;bowl.add(queue);
 const QP=n=>n<=1?[[0,0]]:n===2?[[-11,0],[11,0]]:n===3?[[0,-12],[10.4,6],[-10.4,6]]:[[0,0],...Array.from({length:Math.min(6,n-1)},(_,j)=>[Math.cos(j/6*tau)*19,Math.sin(j/6*tau)*19])];

 // =================== BIOME BACKDROPS (all below / around the floating arena) ===================
 const bgU={uT:{value:0},uDanger:{value:0},uEnd:{value:0},uSh:{value:SH},uA:{value:A},uFog:{value:col(PAL.hor)},uHaze:{value:col(PAL.haze??PAL.bg)}};
 const groundFrag=body=>`uniform float uT,uDanger,uEnd,uA;uniform vec2 uSh;uniform vec3 uFog,uHaze;varying vec3 vW;varying vec2 vUv;${NOISE}
  float shade(vec2 p){return smoothstep(uA*1.25,uA*.92,length(p-uSh));}
  void main(){vec2 p=vW.xz;vec3 c;${body}
   c*=1.-.38*shade(p);c=mix(c,uHaze,.38);
   c=mix(c,c*vec3(1.08,.62,.56),uDanger*.45);
   c=mix(c,uFog,smoothstep(3000.,14000.,length(vW-cameraPosition)));
   gl_FragColor=vec4(c,1.);}`;
 const plane=(frag,y,size=32000,transparent=false,extraU={})=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.ShaderMaterial({uniforms:Object.assign({},bgU,extraU),vertexShader:WV,fragmentShader:frag,transparent,depthWrite:!transparent}));m.rotation.x=-Math.PI/2;m.position.y=y;m.frustumCulled=false;scene.add(m);return m};
 const mistFrag=(colr,amt,scale)=>`uniform float uT,uDanger;varying vec3 vW;varying vec2 vUv;${NOISE}
  void main(){vec2 p=vW.xz;float n=fbm(p/${scale}.+vec2(uT*.011,uT*.006));float a=smoothstep(.5,.74,n)*${amt};
   a*=1.-smoothstep(9000.,15000.,length(vW-cameraPosition));
   vec3 c=mix(vec3(${colr}),vec3(.55,.2,.2),uDanger*.35);gl_FragColor=vec4(c,a);}`;
 // vertical curtain (aurora / sandstorm) bent along an arc far away
 const curtain=(frag,r0,y0,h,a0,span)=>{const g=new THREE.PlaneGeometry(1,1,48,1),P=g.attributes.position;
  for(let i=0;i<P.count;i++){const u=P.getX(i)+.5,v=P.getY(i)+.5,a=a0+(u-.5)*span;P.setXYZ(i,Math.cos(a)*r0,y0+v*h,Math.sin(a)*r0)}
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:bgU,vertexShader:'uniform float uT;'+WV.replace('vec4 w=modelMatrix*vec4(position,1.);','vec3 q=position;q.xz*=1.+.05*sin(uv.x*9.+uT*.25);vec4 w=modelMatrix*vec4(q,1.);'),fragmentShader:frag,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  m.frustumCulled=false;scene.add(m);return m};
 // voxel rock spire / mesa / iceberg built from stacked flat-shaded hexagonal drums
 const drum=(r0,r1,h,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,h,6,1),m);return o};
 function spire(x,z,h,r,m,capM,wf){const g=new THREE.Group();g.position.set(x,GY,z);let y=0,rr=r;
  while(y<h){const hh=Math.min(h-y,90+Math.random()*120),r2=rr*(.86+Math.random()*.12),d=drum(rr,r2,hh,m);d.position.y=y+hh/2;d.rotation.y=Math.random();g.add(d);y+=hh;rr=r2}
  if(capM){const cp=drum(rr*1.15,rr*.9,40,capM);cp.position.y=h+16;g.add(cp)}
  scene.add(g);return g}
 const anim=[]; // per-frame updaters for the biome
 let parts=null; // CPU particle set (fireflies / snow / dust)
 function particleSet(n,size,colr,init){const pp=new Float32Array(n*3),cc=new Float32Array(n*3),st=[];for(let i=0;i<n;i++)st.push(init(i));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pp,3));g.setAttribute('color',new THREE.BufferAttribute(cc,3));
  const m=new THREE.PointsMaterial({size,sizeAttenuation:false,vertexColors:true,depthWrite:false,transparent:true});const pts=new THREE.Points(g,m);pts.frustumCulled=false;scene.add(pts);
  return {pts,st,pp,cc,base:col(colr),size}}

 if(KIND===1){ // ----- SPACE: parallax stars, a banded planet with an orbiting moon, passing cruisers, slow rocks
  const cruisePal={w:{c:col(0xd8d6d0)},r:{c:col(0x9a4a44)},k:{c:col(0x3a3d4c)},b:{c:accC.clone().multiplyScalar(.8),glow:1},y:{c:col(0xd8a060),glow:1}};
  const cruiserV=voxF(10,3,8,(x,y,z)=>{const rows=[
   ['....ww....','...wwww...','..wwrrww..','.wwwrrwww.','kwwwwwwwwk','kwwrwwrwwk','.kwwwwwwk.','..bbkkbb..'],
   ['..........','....ww....','...wrrw...','..wwrrww..','..wwwwww..','.y.wwww.y.','...wwww...','..........'],
   ['..........','..........','....kk....','...wwww...','...w..w...','..........','..........','..........']];return rows[y][z][x+4.5]},22,16,26,cruisePal);
  const cruisers=[0,1,2].map(i=>{const m=voxMesh(cruiserV,scene,false);m.scale.setScalar([1,1.3,.7][i]);return {m,a:[4.6,2.2,1][i],r:[2100,2500,1700][i],y:[-520,-760,-380][i],sp:[.012,.008,-.02][i]}});
  const RN=18,rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),std(PAL.rock,1),RN),rState=[];
  for(let i=0;i<RN;i++)rState.push({a:Math.random()*tau,r:1400+Math.random()*1600,y:-350-Math.random()*900,s:10+Math.random()**3*40,sp:.004+Math.random()*.01,rx:Math.random()*6,ry:Math.random()*6});
  rocks.frustumCulled=false;scene.add(rocks);
  const planetGeo=new THREE.SphereGeometry(1,40,24).toNonIndexed(),pcs=[],pb=col(0x3c4a7a),pcl=col(0xd59a72),pp=planetGeo.attributes.position;
  for(let i=0;i<pp.count;i+=3){const y=(pp.getY(i)+pp.getY(i+1)+pp.getY(i+2))/3,x=(pp.getX(i)+pp.getX(i+1)+pp.getX(i+2))/3,k=Math.sin(y*9+Math.sin(x*2.5)*.18);const cc=k>.45?pcl:k>-.2?pb.clone().lerp(pcl,.5):pb;for(let j=0;j<3;j++)pcs.push(cc.r,cc.g,cc.b)}
  planetGeo.setAttribute('color',new THREE.Float32BufferAttribute(pcs,3));
  const planet=new THREE.Mesh(planetGeo,new THREE.MeshLambertMaterial({vertexColors:true}));planet.scale.setScalar(1000);planet.position.set(-4600,-2600,-5600);scene.add(planet);
  const pring=new THREE.Mesh(new THREE.RingGeometry(1.4,1.7,32,1),new THREE.MeshBasicMaterial({color:pcl.clone().multiplyScalar(.55),side:THREE.DoubleSide}));pring.rotation.x=1.2;pring.rotation.y=.3;planet.add(pring);
  const moon=new THREE.Mesh(new THREE.IcosahedronGeometry(220,1),new THREE.MeshLambertMaterial({color:0xb8b4c4}));scene.add(moon);
  const far=new THREE.Mesh(new THREE.IcosahedronGeometry(400,1),new THREE.MeshLambertMaterial({color:0x7a5a8a}));far.position.set(6200,-3800,-7400);scene.add(far);
  anim.push((t)=>{
   for(const cr of cruisers){const a=cr.a+t*cr.sp,s=Math.sign(cr.sp),hx=-Math.sin(a)*s,hz=Math.cos(a)*s,boost=away*away*6000;cr.m.position.set(Math.cos(a)*cr.r+hx*boost,cr.y,Math.sin(a)*cr.r+hz*boost);cr.m.rotation.y=Math.atan2(hx,hz)+Math.PI;cr.m.scale.z=cr.m.scale.x*(1+2.5*Math.sin(away*Math.PI));cr.m.visible=away<.97}
   for(let i=0;i<RN;i++){const s=rState[i],a=s.a+t*s.sp;dm.position.set(Math.cos(a)*s.r,s.y,Math.sin(a)*s.r);dm.rotation.set(s.rx+t*.1,s.ry+t*.07,0);dm.scale.setScalar(s.s);dm.updateMatrix();rocks.setMatrixAt(i,dm.matrix)}
   rocks.instanceMatrix.needsUpdate=true;planet.rotation.y=t*.01;
   const ma=t*.05;moon.position.set(planet.position.x+Math.cos(ma)*1900,planet.position.y+Math.sin(ma)*500,planet.position.z+Math.sin(ma)*1900);moon.rotation.y=t*.1;
  });
 }
 else if(KIND===0){ // ----- JUNGLE: swaying canopy far below, a winding river, mist, rock spires with a waterfall, birds, fireflies
  plane(groundFrag(`vec2 sw=vec2(sin(uT*.6+p.y*.004),cos(uT*.5+p.x*.004))*7.;
   float n=fbm((p+sw)/520.),m=vn((p+sw*2.2)/105.),v=n*.75+m*.35;
   c=v<.44?vec3(.05,.15,.08):v<.55?vec3(.1,.25,.11):v<.66?vec3(.2,.38,.15):vec3(.36,.52,.2);
   if(m>.82&&n>.42)c=vec3(.62,.66,.28);
   float rv=abs(p.y+1150.-650.*sin(p.x/2100.)-260.*sin(p.x/640.));
   if(rv<150.){c=vec3(.14,.32,.36)+vec3(.12,.15,.14)*step(.84,fract((p.x-uT*70.)/80.+vn(p/70.)*1.6))*step(rv,128.);}
   else if(rv<185.)c=vec3(.45,.42,.26);`),GY);
  plane(mistFrag('.82,.92,.84','.42','1100'),GY+420,32000,true);
  const rockM=std(0x4c4a40,.95),mossM=std(0x3e6a2a,.95);
  const spots=[[-1900,-1700,980],[2100,-1500,820],[-2600,300,700],[2500,500,640],[1100,-2700,1000]];
  const spires=spots.map(([x,z,h])=>spire(x,z,h,190,rockM,mossM));
  // waterfall down the tallest spire's front face
  const wf=new THREE.Mesh(new THREE.PlaneGeometry(70,1000,1,1),new THREE.ShaderMaterial({uniforms:bgU,vertexShader:WV,transparent:true,depthWrite:false,
   fragmentShader:`uniform float uT;varying vec3 vW;varying vec2 vUv;${NOISE}void main(){float s=step(.55,fract(vUv.y*14.+uT*1.6+vn(vec2(vUv.x*6.,vUv.y*3.))*.8));
    vec3 c=mix(vec3(.55,.75,.8),vec3(.9,.97,1.),s);float a=(.75+.25*s)*smoothstep(0.,.2,vUv.x)*smoothstep(1.,.8,vUv.x);gl_FragColor=vec4(c,a);}`}));
  wf.position.set(1100,GY+500,-2700+175);scene.add(wf);
  // birds: a loose flock gliding in slow circles below the arena
  const NBd=10,bodyM=std(0x2a2620,1),wingGeoL=new THREE.BoxGeometry(26,2,9).translate(-13,0,0),wingGeoR=new THREE.BoxGeometry(26,2,9).translate(13,0,0);
  const bodies=new THREE.InstancedMesh(new THREE.BoxGeometry(8,6,20),bodyM,NBd),wl=new THREE.InstancedMesh(wingGeoL,bodyM,NBd),wr=new THREE.InstancedMesh(wingGeoR,bodyM,NBd);
  for(const m of [bodies,wl,wr]){m.frustumCulled=false;scene.add(m)}
  const birds=Array.from({length:NBd},(_,i)=>({ox:(Math.random()-.5)*320,oz:(Math.random()-.5)*320,oy:(Math.random()-.5)*120,ph:Math.random()*tau}));
  const q=new THREE.Quaternion(),e=new THREE.Euler(),mtx=new THREE.Matrix4(),v1=new THREE.Vector3(),s1=new THREE.Vector3(1,1,1);
  parts=particleSet(140,2,0xd8f070,i=>({x:(Math.random()-.5)*2600,y:-700+Math.random()*540,z:(Math.random()-.5)*2600,ph:Math.random()*tau,f:.4+Math.random()*.8}));
  anim.push((t,dt)=>{
   const fa=t*.07,cx=Math.cos(fa)*1300,cz=Math.sin(fa)*900-400,hd=Math.atan2(-Math.sin(fa)*1300,Math.cos(fa)*900);
   birds.forEach((b,i)=>{const y=-650+b.oy+Math.sin(t*.8+b.ph)*30;v1.set(cx+b.ox,y,cz+b.oz);e.set(0,hd+Math.PI/2,Math.sin(t*.5+b.ph)*.2);q.setFromEuler(e);mtx.compose(v1,q,s1);bodies.setMatrixAt(i,mtx);
    const fl2=Math.sin(t*(away>0?14:6)+b.ph)*.55;for(const [m,sg] of [[wl,1],[wr,-1]]){e.set(0,hd+Math.PI/2,Math.sin(t*.5+b.ph)*.2+fl2*sg);q.setFromEuler(e);mtx.compose(v1,q,s1);m.setMatrixAt(i,mtx)}});
   bodies.instanceMatrix.needsUpdate=wl.instanceMatrix.needsUpdate=wr.instanceMatrix.needsUpdate=true;
  });
 }
 else if(KIND===2){ // ----- DESERT: rolling dunes with blowing sand, mesas, a camel caravan, a distant sandstorm, heat shimmer
  plane(groundFrag(`float w=fbm(p/1900.)*2.4;float a=(p.x*.8+p.y*.6)/560.+w,s=sin(a*6.2831),ds=cos(a*6.2831);
   c=ds>0.?(s>.55?vec3(.93,.72,.47):vec3(.85,.6,.37)):(s<-.45?vec3(.55,.33,.2):vec3(.7,.45,.28));
   c*=1.-.05*step(.72,fract(a*10.+vn(p/80.)*1.5));
   float st=step(.86,vn(vec2(p.x/650.-uT*.32,p.y/36.)))*step(.45,vn(p/1100.+vec2(uT*.03,0.)));
   c=mix(c,vec3(1.,.9,.74),st*(.3+.3*uDanger));`),GY);
  const sandM=std(0xa8683e,.95),capM=std(0xc8885a,.95);
  for(const [x,z,h,r] of [[-2100,-1600,760,260],[2300,-1300,620,300],[-2700,600,520,220],[2700,700,600,240],[600,-2900,900,340]])spire(x,z,h,r,sandM,capM);
  const camelV=voxF(7,6,3,(x,y,z)=>{const ax=x;if(y<2)return (ax===-2||ax===2)&&z!==1?'b':'';if(y===2||y===3)return Math.abs(ax)<=2?'b':ax===3&&y===3?'b':'';if(y===4)return (ax===0||ax===3)&&z===1?'b':ax===-1&&z===1?'r':'';if(y===5)return ax===3&&z===1?'b':'';return ''},9,9,9,{b:{c:col(0x8a5a36)},r:{c:col(0x2f8a8a)}});
  const camels=[];for(let i=0;i<7;i++){const m=voxMesh(camelV,scene,false);m.scale.setScalar(2.2);camels.push(m)}
  // distant sandstorm: a dusty curtain that thickens in sudden death
  curtain(`uniform float uT,uDanger;varying vec3 vW;varying vec2 vUv;${NOISE}void main(){float n=fbm(vec2(vUv.x*14.-uT*.06,vUv.y*3.+uT*.02));
   float a=smoothstep(.35,.7,n)*(1.-vUv.y)*smoothstep(0.,.08,vUv.x)*smoothstep(1.,.92,vUv.x)*(.45+.4*uDanger);gl_FragColor=vec4(mix(vec3(.82,.58,.36),vec3(.95,.8,.6),n),a);}`,5600,GY,2200,-Math.PI/2,2.6);
  parts=particleSet(160,1,0xf4dcb4,i=>({x:(Math.random()-.5)*2800,y:-900+Math.random()*700,z:(Math.random()-.5)*2800,ph:Math.random()*tau,f:120+Math.random()*120}));
  anim.push(t=>{camels.forEach((m,i)=>{const s=((t*14+i*70)%3600)-1800;m.position.set(s,GY+Math.abs(Math.sin(t*2+i))*3,1500+Math.sin(s/500)*120);m.rotation.y=Math.PI/2})});
 }
 else { // ----- GLACIER: drifting ice floes on a dark sea, icebergs, cold mist, falling snow, aurora ribbons
  plane(groundFrag(`vec2 q=p/400.+vec2(uT*.008,uT*.004),ip=floor(q),fp=fract(q);float f1=9.,f2=9.,id=0.;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+h22(ip+g)-fp;float d=dot(r,r);if(d<f1){f2=f1;f1=d;id=h21(ip+g);}else if(d<f2)f2=d;}
   float ed=sqrt(f2)-sqrt(f1);
   c=mix(vec3(.04,.12,.2),vec3(.06,.17,.27),step(.55,vn(p/240.+uT*.04)));
   if(id>.28){if(ed>.07)c=id>.78?vec3(.86,.92,.96):id>.52?vec3(.74,.84,.92):vec3(.62,.75,.86);else if(ed>.035)c=vec3(.42,.58,.72);}
   c*=.96+.04*step(.5,vn(p/50.));`),GY);
  plane(mistFrag('.78,.86,.95','.38','1300'),GY+380,32000,true);
  const iceM=std(0xdbe8f2,.5),iceM2=std(0x9fc0d8,.5),bergs=[];
  for(let i=0;i<9;i++){const g=new THREE.Mesh(new THREE.IcosahedronGeometry(1,0),i%3?iceM:iceM2);const s=90+Math.random()*160;g.scale.set(s*(1+Math.random()*.6),s*(.6+Math.random()*1.4),s);g.rotation.set(0,Math.random()*6,Math.random()*.3);scene.add(g);
   bergs.push({g,a:Math.random()*tau,r:1700+Math.random()*1900,sp:(.003+Math.random()*.004)*(i%2?1:-1)})}
  for(const [r0,a0,span,h] of [[5200,-1.95,1.5,1900],[5800,-1.2,1.3,1700],[4800,-2.6,1.1,1500]])
   curtain(`uniform float uT,uDanger,uEnd;varying vec3 vW;varying vec2 vUv;void main(){float y=vUv.y;
    float rays=.55+.45*sin(vUv.x*70.+uT*.5+sin(vUv.x*11.+uT*.3)*2.5);
    float a=pow(1.-y,1.6)*smoothstep(0.,.12,y)*smoothstep(0.,.1,vUv.x)*smoothstep(1.,.9,vUv.x)*rays*(.32+.25*uEnd);
    vec3 c=mix(vec3(.35,1.,.7),vec3(.55,.45,1.),smoothstep(.2,.9,y));c=mix(c,vec3(1.,.3,.35),uDanger*.7);gl_FragColor=vec4(c,a);}`,r0,GY,h,a0,span);
  parts=particleSet(320,2,0xf0f6ff,i=>({x:(Math.random()-.5)*2600,y:-900+Math.random()*1300,z:(Math.random()-.5)*2600,ph:Math.random()*tau,f:25+Math.random()*30}));
  anim.push(t=>{for(const b of bergs){const a=b.a+t*b.sp;b.g.position.set(Math.cos(a)*b.r,GY+10+Math.sin(t*.6+b.a)*4,Math.sin(a)*b.r);b.g.rotation.y+=b.sp*.2}});
 }
 function updParts(dt){if(!parts)return;const {st,pp,cc,base}=parts;
  for(let i=0;i<st.length;i++){const s=st[i];let k=1;
   if(KIND===0){s.x+=Math.sin(T*.3*s.f+s.ph)*12*dt;s.y+=Math.cos(T*.4*s.f+s.ph)*8*dt;s.z+=Math.cos(T*.25*s.f+s.ph*2)*12*dt;k=.25+.75*Math.max(0,Math.sin(T*s.f+s.ph))**2*(1+.6*bgU.uEnd.value)}
   else if(KIND===2){s.x+=s.f*(1+danger*2)*dt;s.y+=Math.sin(T+s.ph)*6*dt;if(s.x>1400)s.x-=2800;k=.75+.25*Math.sin(s.ph)}
   else{s.y-=s.f*dt;s.x+=Math.sin(T*.5+s.ph)*10*dt;if(s.y<-900)s.y+=1300;k=.85+.15*Math.sin(s.ph)}
   pp[i*3]=s.x;pp[i*3+1]=s.y;pp[i*3+2]=s.z;cc[i*3]=base.r*k;cc[i*3+1]=base.g*k;cc[i*3+2]=base.b*k}
  parts.pts.geometry.attributes.position.needsUpdate=parts.pts.geometry.attributes.color.needsUpdate=true}

 // ---------- post: pixel buffer -> 1px depth outline + light ordered dither (+ desert heat shimmer) ----------
 const gl2=renderer.capabilities.isWebGL2||!!renderer.extensions.get('WEBGL_depth_texture');
 const rtS=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:true});
 if(gl2){rtS.depthTexture=new THREE.DepthTexture(4,4);rtS.depthTexture.type=THREE.UnsignedIntType}
 const qCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qScene=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;qScene.add(quad);
 const QV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const finalU={tS:{value:rtS.texture},tD:{value:rtS.depthTexture||null},uLow:{value:new THREE.Vector2(1,1)},uFlash:{value:0},uLine:{value:gl2?1:0},uNF:{value:new THREE.Vector2(10,40000)},uInk:{value:col(PAL.bg).multiplyScalar(.6)},uTime:{value:0},uShim:{value:KIND===2&&gl2?1:0}};
 const finalM=new THREE.ShaderMaterial({uniforms:finalU,vertexShader:QV,fragmentShader:`uniform sampler2D tS,tD;uniform vec2 uLow,uNF;uniform float uFlash,uLine,uTime,uShim;uniform vec3 uInk;varying vec2 vUv;
  float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
  float bayer(vec2 a){return b2(.5*a)*.25+b2(a);}
  float lin(vec2 uv){float z=texture2D(tD,uv).r*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}
  void main(){
   vec2 cell=floor(vUv*uLow),uv=(cell+.5)/uLow,px=1./uLow;
   if(uShim>.5&&lin(uv)>2200.)uv.x+=floor(sin(cell.y*.45+uTime*3.)*1.6)*px.x;
   vec3 c=texture2D(tS,uv).rgb;
   if(uLine>.5){float d=lin(uv),m=d;
    m=min(m,lin(uv+vec2(px.x,0.)));m=min(m,lin(uv-vec2(px.x,0.)));m=min(m,lin(uv+vec2(0.,px.y)));m=min(m,lin(uv-vec2(0.,px.y)));
    float e=step(4.+d*.005,d-m)*step(d,2000.);c=mix(c,uInk,e*.85);}
   c=floor(c*30.+bayer(cell)*.95)/30.;
   vec2 q=vUv-.5;c*=1.-dot(q,q)*.35;
   c+=uFlash*vec3(.9,.92,1.);
   gl_FragColor=vec4(c,1.);}`});

 // ---------- camera fit ----------
 const vec=new THREE.Vector3();
 function project(x,y,h){vec.set(x,h,y).project(camera);return [(1+vec.x)*W/2,(1-vec.y)*H/2]}
 let size='',camPos=new THREE.Vector3(),look=new THREE.Vector3();
 function fit(){
  renderer.setPixelRatio(Math.min(2,d));renderer.setSize(W,H,false);
  camera.aspect=W/H;camera.clearViewOffset();
  const a=(deep?Math.max(18,cfg.angle*.55):cfg.angle)*Math.PI/180;camera.fov=deep?66:45;camera.updateProjectionMatrix();
  camera.up.set(0,Math.cos(a),-Math.sin(a));
  const markers=[];
  for(let i=0;i<N;i++){const pin=(x,y,z)=>{const [wx,wz]=toW(i,x,y);markers.push([wx,wz,z])};
   for(let h of [0,90])pin((A+60)*TAN,A+60,h);pin(0,A+64,50)}
  const menu=!playing,wide=W/H>=.9;
  const top=H*(menu?.08:.17),bottom=H-(menu?H*.08:Math.min(60,Math.max(40,H*.08)));
  let shift=0;
  const fits=dist=>{
   let low=Infinity,high=-Infinity,edge=Infinity;
   for(const dx of deep?[-42,42]:[0]){
    camera.position.set(dx,dist*Math.sin(a),dist*Math.cos(a));camera.lookAt(0,0,deep?85:100*Math.cos(a));camera.updateMatrixWorld();
    for(const pt of markers){let [x,y]=project(...pt);low=Math.min(low,y);high=Math.max(high,y);edge=Math.min(edge,x,W-x)}
   }
   shift=(top+bottom-high-low)/2;
   const need=menu&&wide?W*.2:Math.min(W*.05,36);
   return edge>need&&high-low<bottom-top
  };
  let near=700,far=30000;
  for(let j=0;j<18;j++){const mid=(near+far)/2;if(fits(mid))far=mid;else near=mid}
  fits(far);
  camera.position.x=0;look.set(0,0,deep?85:100*Math.cos(a));camera.lookAt(look);camera.updateMatrixWorld();camPos.copy(camera.position);
  camera.projectionMatrix.elements[9]=2*shift/H;
  if(menu&&wide)camera.projectionMatrix.elements[8]=-.36;
  if(menu&&!wide)camera.projectionMatrix.elements[9]-=.42;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  // Art-pixel size in CSS px, straight from the Settings slider (default 1 px).
  const PX=Math.max(1,Math.round(cfg.pix));pixSize=PX;
  const lw=Math.max(64,Math.round(W/PX)),lh=Math.max(48,Math.round(H/PX));
  rtS.setSize(lw,lh);finalU.uLow.value.set(lw,lh);
  const pr=renderer.getPixelRatio();for(const [pts,sz] of starSets)pts.material.size=sz/pr;if(parts)parts.pts.material.size=parts.size*Math.max(1,Math.round(2/PX))/pr;
 }

 // ---------- event hooks: small, readable reactions; nothing strobes ----------
 function fx(e){
  const [k,x,y,s]=e;
  if(k==='g'){ripple(x,y,PCs[s]||'#ffffff',380);if(seats[s]){seats[s].hit=1;floorU.uSide.value[s]=1}shake=Math.max(shake,.25)}
  else if(k==='h'){if(seats[s])seats[s].bump=1}
  else if(k==='bl'){shake=Math.max(shake,.08+.08*(e[4]||0))}
  else if(k==='wall'){let best=null,bd=1e9;for(const p of pillars){const dd=Math.hypot(p.x-x,p.z-y);if(dd<bd){bd=dd;best=p}}if(best&&bd<120)best.hit=1;if(seats[s]&&e[4]===0)seats[s].hit=Math.max(seats[s].hit,.35)}
  else if(k==='wave'){waveT=T;waveA=e[3]??room.aim?.ang??0;waveAll=aimAll();
   for(let j=0;j<SPARKS;j++){const a=waveA+(waveAll?j/SPARKS*tau:(Math.random()-.5)*1.6),sp=50+Math.random()*60,o=spk[j];Object.assign(o,{t:0,x:Math.cos(a)*R,y:BOWLZ,z:Math.sin(a)*R,vx:Math.cos(a)*sp,vy:40+Math.random()*60,vz:Math.sin(a)*sp})}}
  else if(k==='boom'){ripple(x,y,'#e05a4a',560);shake=Math.max(shake,.6);flash=.06}
  else if(k==='out'){const [gx,gz]=toW(x,0,A);ripple(gx,gz,PCs[x]||'#ffffff',600);shake=Math.max(shake,.35);if(seats[x])seats[x].hit=1}
  else if(k==='phoenix'){ripple(x,y,'#f0c050',600)}
  else if(k==='rend'){rendT=T;flash=.05}
 }
 const aliveN=()=>room.P.filter(p=>p.lives>0&&!p.disabled).length;
 const aimAll=()=>(room.aim?.seats?.length||0)>=Math.max(3,aliveN());
 const angD=(a,b)=>{let d=(a-b)%tau;if(d>Math.PI)d-=tau;if(d<-Math.PI)d+=tau;return d};
 const axis=new THREE.Vector3();

 const Kffffff=col(0xffffff),Kf4f0e6=col(0xf4f0e6),K2a2e40=col(0x2a2e40),Kc03030=col(0xc03030),K802020=col(0x802020),Kf09040=col(0xf09040),Kd83a3a=col(0xd83a3a),Ke04a3a=col(0xe04a3a);
 function draw(dtv,red){
  T+=dtv;
  let key=[W,H,d,cfg.angle,deep,playing,cfg.pix].join();if(size!==key){fit();size=key}
  const ph=room.ph;
  const dTarget=room.fuse>0?1:room.solo>0?.12+.18*Math.min(1,room.solo/20):0;danger+=(dTarget-danger)*Math.min(1,dtv*1.5);
  const sinceEnd=T-rendT;
  if(ph==='inter')away=Math.min(1,away+dtv*.8);else away=Math.max(0,away-dtv*.6);
  shake=Math.max(0,shake-dtv*3);flash=Math.max(0,flash-dtv*1.5);
  const endGlow=sinceEnd<1.8?Math.sin(sinceEnd/1.8*Math.PI):0;
  skyU.uDanger.value=danger;skyU.uFlash.value=endGlow+flash*3;for(const [pts] of starSets)pts.material.color.setScalar(1+endGlow*.7);
  bgU.uT.value=T;bgU.uDanger.value=danger;bgU.uEnd.value=Math.max(endGlow,away*.6);
  floorU.uTime.value=T;floorU.uDanger.value=danger;floorU.uSweep.value=sinceEnd<1.8?sinceEnd/1.8:-1;
  finalU.uFlash.value=flash;finalU.uNF.value.set(camera.near,camera.far);finalU.uTime.value=T;
  sun.color.copy(sunC).multiply(tc.setRGB(1,1-.1*danger,1-.16*danger));

  // bowl state
  const next=room.wi<room.waves.length&&ph==='play',chg=next?clamp(1-room.spT/1.2,0,1):0,sinceW=T-waveT,all=next&&aimAll();
  const pour=sinceW<1.1?(sinceW<.15?Math.sin(sinceW/.15*Math.PI/2):Math.pow(1-(sinceW-.15)/.95,2)):0;
  const pourAll=sinceW<1.1&&waveAll,ease=chg*chg*(3-2*chg);

  // seats
  for(let i=0;i<N;i++){
   const p=room.P[i],v=seats[i],alive=p.lives>0,on=alive&&!p.disabled;
   floorU.uAlive.value[i]=on?1:0;floorU.uSide.value[i]=Math.max(0,floorU.uSide.value[i]-dtv*2);
   const tgt=next&&room.aim?.seats?.includes(i)?ease*(all?.45:1):0;floorU.uAim.value[i]+=(tgt-floorU.uAim.value[i])*Math.min(1,dtv*6);
   v.hit=Math.max(0,v.hit-dtv*2);v.bump=Math.max(0,v.bump-dtv*7);
   v.ship.visible=on;
   const y=fl(p.u,PY)+3-v.bump*2;
   v.ship.position.set(p.u,y,PY);v.ship.scale.set(width(p)/55,1,1);v.ship.rotation.set(0,-p.aim*.3*(p.mag&&!p.pulse?1:0),-p.vu*.0003);
   v.wallY+=((on?-80:23)-v.wallY)*Math.min(1,dtv*4);v.wall.position.y=v.wallY+fl(0,A)-10;v.wall.visible=v.wallY>-70;
   v.trimM.color.copy(PC[i]).multiplyScalar(.35).lerp(Kffffff,v.hit*.6);
   v.gate.visible=v.field.visible=on;v.gateM.color.copy(PC[i]).lerp(Kffffff,v.hit*.7);v.fieldM.opacity=.05+.18*v.hit+.06*floorU.uAim.value[i];
   const m=on&&p.mag,rr=p.pulse?pulseRange(p):reach(p),q=Math.min(1,p.ch/charge(p));
   v.ringM.visible=m;
   if(m){const n=28;for(let j=0;j<n;j++){const a=j/n*tau+T*(p.pulse?-.9:.5),rad=rr;const lit=j<q*n;dm.position.set(p.u+Math.cos(a)*rad,fl(p.u,PY)+3+(lit?2:0),PY+Math.sin(a)*rad);dm.rotation.set(0,-a,0);const sz=lit?1:.6;dm.scale.set(sz,sz,sz);dm.updateMatrix();v.ringM.setMatrixAt(j,dm.matrix)}
    v.ringM.instanceMatrix.needsUpdate=true;v.ringM.material.color.copy(p.pulse?Kf4f0e6:PC[i])}
   for(let j=0;j<PIPS;j++){const k=i*PIPS+j;pips.setColorAt(k,tc.set(p.disabled||j>=Math.max(6,p.lives)?0x000000:0x1c2033));if(!p.disabled&&j<p.lives)pips.setColorAt(k,PC[i]);if(j<p.guard&&j<p.lives)pips.setColorAt(k,Kf4f0e6)}
  }
  pips.instanceColor.needsUpdate=true;
  for(let k=0;k<N;k++)for(let j=0;j<LIGHTS;j++){
   const idx=k*LIGHTS+j,ph2=(k*LIGHTS+j)/(N*LIGHTS),on=room.P[k].lives>0&&!room.P[k].disabled;
   tc.copy(on?PC[k]:K2a2e40).multiplyScalar(on?.55+.35*floorU.uAim.value[k]:1);
   if(room.fuse>0)tc.lerp(Kc03030,.55+.25*Math.sin(T*2.2));
   if(sinceEnd<2){const w=Math.abs(ph2-sinceEnd/2);tc.lerp(Kffffff,Math.max(0,1-w*14))}
   rimLights.setColorAt(idx,tc)}
  rimLights.instanceColor.needsUpdate=true;
  for(const p of pillars){p.hit=Math.max(0,p.hit-dtv*3);p.capM.color.copy(accC).multiplyScalar(.85).lerp(Kc03030,danger*.8).lerp(Kffffff,p.hit*.8)}

  // floating bowl: idle bob + slow turn; leans toward the target players while charging, tips hard on the pour, rights itself
  const bob=Math.sin(T*1.3)*3;rig.position.set(0,BOWLZ-LIP+bob,0);
  const wantD=sinceW<1.1?waveA:(room.aim?.ang??0);
  if(all&&chg>0||pourAll)tiltD-=dtv*(1.2+3*(pourAll?pour:chg));else tiltD+=angD(wantD,tiltD)*Math.min(1,dtv*6);
  const wantM=(all||pourAll)?.07*ease+.16*pour:.2*ease+.38*pour;tiltM+=(wantM-tiltM)*Math.min(1,dtv*8);
  axis.set(Math.sin(tiltD),0,-Math.cos(tiltD));tiltG.quaternion.setFromAxisAngle(axis,tiltM);
  bowl.rotation.y-=dtv*(.12+((all||pourAll)?1.5*Math.max(chg,pour):0));
  const kick=sinceW<.5?Math.sin(Math.min(1,sinceW/.5)*Math.PI)*(1-sinceW/.5):0;
  const plateY=7+ease*9-kick*4;plate.position.y=plateY-2;core.position.y=plateY+.5;
  coreM.color.copy(accC).multiplyScalar(.35+.65*chg).lerp(Kffffff,kick*.6);
  const lit=chg*TEETH;
  for(let j=0;j<TEETH;j++){const a=j/TEETH*tau,wa=a-bowl.rotation.y,face=Math.max(0,Math.cos(angD(wa,wantD)));
   const lift=sinceW<.45?Math.max(0,Math.sin((sinceW-j%2*.05)/.45*Math.PI))*3*(waveAll?1:face):0;
   dm.position.set(Math.cos(a)*R*.995,LIP+.2+lift,Math.sin(a)*R*.995);dm.rotation.set(0,-a+Math.PI/2,0);dm.scale.set(1,1,1);dm.updateMatrix();lamps.setMatrixAt(j,dm.matrix);
   tc.copy(lampOff);if(j<lit)tc.copy(accC).multiplyScalar(.45+.35*clamp(lit-j,0,1)+(all?0:.2*face));if(kick>0)tc.lerp(Kffffff,kick*(waveAll?1:face));
   if(room.fuse>0&&!next)tc.copy(K802020).multiplyScalar(.6+.4*Math.sin(T*2.2));
   lamps.setColorAt(j,tc)}
  lamps.instanceMatrix.needsUpdate=true;lamps.instanceColor.needsUpdate=true;
  for(let j=0;j<EX;j++){const pI=j>>2,k=((j&3)+T*2.2+pI*.37)%4,[px,pz]=pods[pI],s=(1-k/4)*(.7+.5*chg+.6*pour);
   dm.position.set(px,-16-k*6,pz);dm.rotation.set(0,0,0);dm.scale.setScalar(Math.max(.01,s));dm.updateMatrix();exM.setMatrixAt(j,dm.matrix)}
  exM.instanceMatrix.needsUpdate=true;
  for(let j=0;j<3;j++){const k=((T*.35+j/3)%1),y=(BOWLZ-LIP-20)*(1-k);ag[j].position.set(0,y+2,0);ag[j].scale.setScalar(1+k*.9);agM[j].opacity=.22*Math.sin(k*Math.PI)*(.6+.8*chg)*(KIND===1?1:.8)}
  shadowBlob.scale.setScalar(1-bob*.004+tiltM*.2);shadowBlob.material.opacity=.22+.04*Math.sin(T*1.3);
  for(let j=0;j<SPARKS;j++){const o=spk[j];if(o.t<.8){o.t+=dtv;o.vy-=520*dtv;o.x+=o.vx*dtv;o.y=Math.max(2,o.y+o.vy*dtv);o.z+=o.vz*dtv}
   const s=o.t<.8?(1-o.t/.8):0;dm.position.set(o.x,o.y,o.z);dm.rotation.set(0,0,0);dm.scale.setScalar(Math.max(.01,s));dm.updateMatrix();sparks.setMatrixAt(j,dm.matrix)}
  sparks.instanceMatrix.needsUpdate=true;
  const qn=next?Math.min(7,room.waves[room.wi]):0,qp=QP(qn);queue.count=qn;
  for(let j=0;j<qn;j++){const [qx,qz]=qp[j];dm.position.set(qx,plateY+BR*1.08+Math.max(0,chg-.6)*Math.abs(Math.sin(T*24+j*1.7))*3,qz);dm.rotation.set(j,j*2,0);dm.scale.setScalar(1);dm.updateMatrix();queue.setMatrixAt(j,dm.matrix)}
  queue.instanceMatrix.needsUpdate=true;

  // balls
  for(let i=0;i<Math.max(bvs.length,room.balls.length);i++){
   const b=room.balls[i],v=bvs[i]||mkBall();v.mesh.visible=!!b;v.blob.visible=!!b;if(!b)continue;
   const h=fl(b.x,b.y),z=b.z||0;v.mesh.position.set(b.x,h+BR+z,b.y);v.mesh.rotation.set(b.x*.04,b.y*.04,0);
   let cc=b.last>=0?PC[b.last]:IDLE,em=.12;
   if(b.cap>=0){cc=PC[b.cap];em=.3}
   if(b.hot>0){cc=Kf09040;em=.35}
   if(b.bomb){cc=b.bomb%.5<.22?Kd83a3a:Kf4f0e6;em=.35}
   if(room.fuse){cc=red?Ke04a3a:(b.last>=0?PC[b.last]:IDLE);em=red?.45:.2}
   v.mat.color.copy(cc);v.mat.emissive.copy(cc).multiplyScalar(em);
   v.blob.position.set(b.x,h+1.2,b.y);const bs=z>0?BR*(1.1-Math.min(.6,z/220)):0;v.blob.visible=z>0;v.blob.scale.setScalar(Math.max(.01,bs))}

  // biome backdrop
  for(const f of anim)f(T,dtv);updParts(dtv);
  for(const [pts,,sp] of starSets)pts.rotation.y=T*sp;

  // camera: a little shake on big hits only
  camera.position.copy(camPos);
  if(deep)camera.position.x+=room.P[0].u*.35;
  if(shake>0)camera.position.add(vec.set((Math.random()-.5)*shake*8,(Math.random()-.5)*shake*8,(Math.random()-.5)*shake*8));
  camera.lookAt(look);camera.updateMatrixWorld();
  sky.position.copy(camera.position);for(const [pts] of starSets)pts.position.copy(camera.position);

  renderer.setRenderTarget(rtS);renderer.render(scene,camera);
  quad.material=finalM;renderer.setRenderTarget(null);renderer.render(qScene,qCam);
 }
 function dispose(){
  const assets=new Set([ballGeo,blobGeo,blobMat,rtS,rtS.depthTexture,finalM,quad.geometry,lampGeo,gateGeo,fieldGeo,...Object.values(boxCache)]);
  scene.traverse(o=>{assets.add(o.geometry);assets.add(o.material);assets.add(o.material?.map);if(o.isInstancedMesh)o.dispose?.()});
  for(let o of assets)o?.dispose?.();
  renderer.dispose()
 }
 const span=()=>{const p=room.P[0],lim=Math.max(1,G-width(p));return project(lim,PY,fl(lim,PY)+10)[0]-project(0,PY,10)[0]};
 return {dispose,height:fl,project,draw,fx,span,
  mouseU:x=>(x-project(0,PY,10)[0])/span(),
  label:s=>{const [x,z]=toW(s,0,A+92);return project(x,z,40)},
  effect(e){let [x,y]=project(e.x,e.y,fl(e.x,e.y)+12);let k=project(e.x+1,e.y,0)[0]-project(e.x,e.y,0)[0];g.save();g.translate(x,y);g.scale(k,k*squash);g.translate(-e.x,-e.y)}}
}
let view,sceneKey='';
function ensureView(){
 const next=count+'-'+themeKey();
 if(view&&next===sceneKey)return;
 try{view?.dispose?.();view=null;view=retroView();sceneKey=next}
 catch(err){console.warn(err)}
}

// 2D overlay drawn on top of the 3D view each frame: short pixel-snapped ball trails, bomb timers
function worldOverlay(){
   const P=pixSize;
   for(let b of room.balls){
    if(b.z||!b.trail)continue;
    let col=b.bomb?'#d85a5a':b.hot>0?'#e8944a':C[b.last]||'#d8d2c4';
    for(let i=0;i<b.trail.length;i++){const [x,y,t]=b.trail[i];let k=1-(clock-t)/.11;if(k<=0)continue;
     let [px,py]=view.project(x,y,view.height(x,y)+10),s=Math.max(P,Math.round(scale*12*k/P)*P);
     g.globalAlpha=k*.28;g.fillStyle=col;g.fillRect(Math.round((px-s/2)/P)*P,Math.round((py-s/2)/P)*P,s,s)}
    g.globalAlpha=1
   }
   for(let b of room.balls)if(b.bomb){let [x,y]=view.project(b.x,b.y,42);text(Math.ceil(b.bomb),x,y,18,'#f0a0a0','Turbo')}
}
