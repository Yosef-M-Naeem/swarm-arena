// =====================================================================================
// Swarm Arena renderer: calm, crisp "8-bit brought to life in 3D".
// Low-res nearest-neighbour pixel buffer, flat-shaded voxel models, one key light with
// hard pixel shadows, 1-px depth outlines, a light ordered dither. No bloom, no glow.
// =====================================================================================
const PALETTES={
 // a: accent light (bowl, lamps)  b: planet shade  c: planet light  bg: space  rock: asteroids
 // floor/hull tint the station, sky is the faint horizon tint
 Caldera:{a:0xf0a050,b:0x6b3a3a,c:0xe8b27a,bg:0x07060a,rock:0x4a3a3c,floor:0x2c2a31,hull:0x4a4650,sky:0x1a0f12},
 Glacier:{a:0x7cd6e8,b:0x2d4a6b,c:0xa9d8e6,bg:0x04070b,rock:0x37424f,floor:0x252c36,hull:0x434c5a,sky:0x0a1420},
 Cosmos:{a:0xb79cf0,b:0x3e3366,c:0xe0a6c8,bg:0x06050c,rock:0x3d3a4c,floor:0x29283a,hull:0x46445c,sky:0x120e22}};
let pixSize=2; // size of one art pixel in CSS px (worldOverlay snaps trails to it)
function retroView(){
 const stage=$('stage'),c=room.c,N=room.N,TH=tau/N,BR=c.BR,G=c.G,LS=c.L,PY=c.PY,RIM=c.rim,SN=c.sn,CS=c.cs,TAN=Math.tan(TH/2),BOWL=c.BOWL||46,clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
 const fl=(x,z)=>{let m=-1e9;for(let s=0;s<N;s++){const l=-x*SN[s]+z*CS[s];if(l>m)m=l}return 34*Math.pow(clamp((m-(A-RIM))/RIM,0,1),2)};
 const toW=(s,x,y)=>[x*CS[s]-y*SN[s],x*SN[s]+y*CS[s]];
 const PAL=PALETTES[themeKey()]||PALETTES.Cosmos,col=h=>new THREE.Color(h);
 // player colours, calmed for 3D: same hue, saturation capped, lightness evened out
 const PC=C.map(h=>{const k=col(h),o={};k.getHSL(o);return k.setHSL(o.h,Math.min(o.s,.78),clamp(o.l,.52,.62))});
 const PCs=PC.map(k=>'#'+k.getHexString());
 const renderer=new THREE.WebGLRenderer({canvas:stage,antialias:false,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.BasicShadowMap;renderer.autoClear=true;renderer.setClearColor(PAL.bg,1);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,10,40000);
 let T=0,danger=0,shake=0,flash=0,rendT=-99,lvT=-99,away=0,waveT=-99,bumpT=-99,bumpA=0;

 // ---------- sky: near-black space, faint horizon tint, crisp sparse pixel stars ----------
 const skyU={uDanger:{value:0},uFlash:{value:0},uBg:{value:col(PAL.bg)},uTint:{value:col(PAL.sky)},uAcc:{value:col(PAL.a)}};
 const sky=new THREE.Mesh(new THREE.SphereGeometry(20000,16,8),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,depthTest:false,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uDanger,uFlash;uniform vec3 uBg,uTint,uAcc;varying vec3 vD;
  void main(){vec3 d=normalize(vD);float h=1.-abs(d.y);
   vec3 c=uBg+uTint*pow(h,3.)*.9;
   c+=vec3(.20,.03,.04)*uDanger*pow(h,2.);
   c+=uFlash*uAcc*pow(h,4.)*.22;
   gl_FragColor=vec4(c,1.);}`}));
 sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
 const starSets=[];
 for(const [n,sz,br] of [[700,1,.55],[90,2,.95]]){
  const pp=[],cc=[];
  for(let i=0;i<n;i++){
   let u=Math.random()*2-1,a=Math.random()*tau,r=Math.sqrt(1-u*u);pp.push(Math.cos(a)*r*15000,u*15000,Math.sin(a)*r*15000);
   const t=Math.random(),k=br*(.45+.55*Math.random()),tint=t<.12?[1,.82,.7]:t<.25?[.75,.85,1]:[1,1,1];cc.push(tint[0]*k,tint[1]*k,tint[2]*k)}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));sg.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));
  const sm=new THREE.PointsMaterial({size:sz,sizeAttenuation:false,vertexColors:true,depthWrite:false});
  const pts=new THREE.Points(sg,sm);pts.renderOrder=-9;pts.frustumCulled=false;scene.add(pts);starSets.push([pts,sz])}

 // ---------- lights: cool ambient + one warm key with hard (pixel) shadows ----------
 const hemi=new THREE.HemisphereLight(0xb8c4e8,0x1a1622,.75);scene.add(hemi);
 const sun=new THREE.DirectionalLight(0xfff0dc,1.05);sun.position.set(-520,1100,620);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-760,right:760,top:760,bottom:-760,near:100,far:3400});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0015;scene.add(sun);
 const fill=new THREE.DirectionalLight(PAL.a,.18);fill.position.set(600,300,-800);scene.add(fill);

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
   for(let fI=0;fI<6;fI++){const o=NB[fI];if(at(x+o[0],y+o[1],z+o[2])&&!palette[at(x+o[0],y+o[1],z+o[2])].glow===!spec.glow)continue;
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
 const hc=col(PAL.hull);
 const hull=new THREE.MeshStandardMaterial({color:hc,flatShading:true,roughness:.85,metalness:.05});
 const hullDark=new THREE.MeshStandardMaterial({color:hc.clone().multiplyScalar(.5),flatShading:true,roughness:.9,metalness:.05});
 const hullLight=new THREE.MeshStandardMaterial({color:hc.clone().lerp(col(0xe8e4dc),.7),flatShading:true,roughness:.75,metalness:.05});
 for(const [a0,a1,y0,y1,m] of [[A+3,A+48,-26,40,hull],[A+48,A+56,-8,32,hullLight],[A+22,A+26,38,41,hullDark],[A-30,A+70,-90,-26,hullDark],[0,A+30,-140,-90,hull],[0,A-80,-200,-140,hullDark],[0,A-200,-250,-200,hull]]){
  const m2=new THREE.Mesh(prism(a0,a1,y0,y1),m);m2.receiveShadow=true;m2.castShadow=y1>0;world.add(m2)}

 // ---------- arena floor: matte slate tiles, painted lines, goal strips (state shown, never flashing) ----------
 const floorU={uTime:{value:0},uSeatC:{value:PC.slice(0,8).concat(Array(8).fill(col(0))).slice(0,8)},uAlive:{value:new Array(8).fill(1)},uSide:{value:new Array(8).fill(0)},
  uN:{value:N},uAp:{value:A},uG:{value:G},uBowl:{value:BOWL},uRip:{value:Array.from({length:6},()=>new THREE.Vector4(0,0,-99,0))},uRipC:{value:Array.from({length:6},()=>new THREE.Color())},
  uSweep:{value:-1},uDanger:{value:0},uFloor:{value:col(PAL.floor)},uAcc:{value:col(PAL.a)}};
 const SEG=N*14,RNG=30,pos=[],idx=[];
 for(let j=0;j<=RNG;j++)for(let i=0;i<=SEG;i++){const al=i/SEG*tau,dd=(((al-Math.PI/2+TH/2)%TH)+TH)%TH-TH/2,r=A/Math.cos(dd)*j/RNG,x=Math.cos(al)*r,z=Math.sin(al)*r;pos.push(x,fl(x,z),z)}
 for(let j=0;j<RNG;j++)for(let i=0;i<SEG;i++){const a=j*(SEG+1)+i,b=a+1,cc=a+SEG+1,d=cc+1;idx.push(a,b,cc,b,d,cc)}
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));fg.setIndex(idx);fg.computeVertexNormals();
 const floorMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92,metalness:0});
 floorMat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,floorU);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
  varying vec3 vW;uniform float uTime,uN,uAp,uG,uBowl,uSweep,uDanger;uniform vec3 uSeatC[8],uRipC[6],uFloor,uAcc;uniform float uAlive[8],uSide[8];uniform vec4 uRip[6];
  float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void seat(vec2 p,out vec2 l,out vec3 sc,out float al,out float sd){
   float th=6.2831853/uN,a=atan(-p.x,p.y),sf=floor(a/th+.5),si=mod(sf+uN,uN),an=sf*th,s=sin(an),c=cos(an);
   l=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);sc=vec3(0.);al=0.;sd=0.;
   for(int i=0;i<8;i++){if(abs(float(i)-si)<.5){sc=uSeatC[i];al=uAlive[i];sd=uSide[i];}}}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
   {vec2 p=vW.xz,l;vec3 sc;float al,sd;seat(p,l,sc,al,sd);float r=length(p),th=6.2831853/uN;
    vec2 tile=floor(p/32.),gv=abs(fract(p/32.)-.5);
    float chk=mod(tile.x+tile.y,2.);
    vec3 base=uFloor*(1.+.045*chk+.03*(hh(tile)-.5));
    base*=1.-.13*step(.46,max(gv.x,gv.y));
    base=mix(base,base*.8+sc*.09,smoothstep(uAp-140.,uAp-40.,l.y)*al);
    base=mix(base,base*.72,step(r,uBowl+62.));
    base+=uAcc*.12*step(abs(r-uBowl-64.),2.);
    float spoke=step(abs(abs(l.x)-l.y*tan(th*.5)),1.8)*step(uBowl+64.,r)*step(r,uAp-20.);base+=vec3(.045)*spoke;
    float dead=(1.-al)*step(uAp-30.,l.y)*step(.5,fract((l.x+l.y)/24.));base=mix(base,vec3(.24,.21,.14),dead*.8);
    diffuseColor.rgb*=base;}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {vec2 p=vW.xz,l;vec3 sc;float al,sd;seat(p,l,sc,al,sd);float r=length(p);
    vec3 e=sc*step(uAp-7.,l.y)*step(abs(l.x),uG)*al*(.42+sd*.5);
    vec2 gv=abs(fract(p/32.)-.5);float gl=step(.455,max(gv.x,gv.y));
    e+=vec3(.55,.08,.06)*gl*uDanger*(.10+.05*sin(uTime*2.4));
    for(int i=0;i<6;i++){vec4 q=uRip[i];float age=uTime-q.z;if(age<0.||age>.7)continue;float d=abs(length(p-q.xy)-age*q.w);e+=uRipC[i]*step(d,3.)*(1.-age/.7)*.32;}
    if(uSweep>=0.){float rad=uSweep*820.;e+=mix(uAcc,vec3(1.),.4)*step(abs(r-rad),6.)*.6*(1.-uSweep*.7);}
    totalEmissiveRadiance+=e;}`);
 };
 const floor=new THREE.Mesh(fg,floorMat);floor.receiveShadow=true;world.add(floor);
 let ripN=0;function ripple(x,y,colr,speed=420){const k=ripN++%6;floorU.uRip.value[k].set(x,y,T,speed);floorU.uRipC.value[k].set(colr)}

 // ---------- corner posts: little voxel towers with a quiet lamp ----------
 const postPal={h:{c:hc.clone().lerp(col(0xffffff),.15)},l:{c:hc.clone().lerp(col(0xe8e4dc),.7)},k:{c:hc.clone().multiplyScalar(.45)}};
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

 // ---------- the bowl: a squat voxel-era dispenser in the exact centre that pushes balls out in waves ----------
 const bowl=new THREE.Group();bowl.position.set(0,fl(0,0),0);world.add(bowl);
 const R=BOWL;
 const lathe=(pts,m)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),16),m);o.rotation.y=Math.PI/16;o.castShadow=o.receiveShadow=true;bowl.add(o);return o};
 const sm=(c,r=.8)=>new THREE.MeshStandardMaterial({color:c,flatShading:true,roughness:r,metalness:.05,side:THREE.DoubleSide});
 const bowlIn=sm(hc.clone().multiplyScalar(.42)),bowlLip=sm(col(0xe6e1d6),.6),bowlOut=sm(col(PAL.a).multiplyScalar(.62),.7),bowlFoot=sm(hc.clone().multiplyScalar(.7));
 lathe([[R*.66,7],[R*.8,12],[R*.92,27]],bowlIn);
 lathe([[R*.92,27],[R*.95,31],[R*1.04,31],[R*1.09,27]],bowlLip);
 lathe([[R*1.09,27],[R*1.1,14]],bowlOut);
 lathe([[R*1.1,14],[R*1.04,11],[R*1.24,9],[R*1.3,5],[R*1.3,0]],bowlFoot);
 const vaneV=voxF(3,3,4,(x,y,z)=>y===2?(z<3?'l':''):(z===3&&y===1?'':'k'),4,4,5,{k:{c:hc.clone().multiplyScalar(.62)},l:{c:hc.clone().lerp(col(0xe6e1d6),.5)}});
 for(let j=0;j<8;j++){const a=(j+.5)/8*tau,vm=voxMesh(vaneV,bowl);vm.position.set(Math.cos(a)*R*1.36,0,Math.sin(a)*R*1.36);vm.rotation.y=-a+Math.PI/2;vm.rotation.y=Math.PI/2-a}
 const plinth=new THREE.Mesh(new THREE.CylinderGeometry(R*1.42,R*1.5,6,16),hullDark);plinth.position.y=0;plinth.rotation.y=Math.PI/16;plinth.receiveShadow=true;bowl.add(plinth);
 const plateM=new THREE.MeshStandardMaterial({color:hc.clone().multiplyScalar(.55),flatShading:true,roughness:.8});
 const plate=new THREE.Mesh(new THREE.CylinderGeometry(R*.68,R*.68,4,16),plateM);plate.rotation.y=Math.PI/16;plate.receiveShadow=true;bowl.add(plate);
 const coreM=new THREE.MeshBasicMaterial({color:PAL.a});const core=new THREE.Mesh(new THREE.BoxGeometry(8,2,8),coreM);bowl.add(core);
 const TEETH=16,lamps=new THREE.InstancedMesh(new THREE.BoxGeometry(R*.24,3,5),new THREE.MeshBasicMaterial(),TEETH),teeth=lamps;bowl.add(lamps);

 for(let j=0;j<TEETH;j++)lamps.setColorAt(j,tc.set(0));
 const SPARKS=28,sparks=new THREE.InstancedMesh(new THREE.BoxGeometry(4,4,4),new THREE.MeshBasicMaterial({color:0xffffff}),SPARKS),spk=[];sparks.frustumCulled=false;bowl.add(sparks);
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
 // queued balls resting in the bowl
 const qMat=new THREE.MeshStandardMaterial({color:0xe9e3d3,flatShading:true,roughness:.55});
 const queue=new THREE.InstancedMesh(ballGeo,qMat,7);queue.castShadow=true;queue.count=0;bowl.add(queue);
 const QP=n=>n<=1?[[0,0]]:n===2?[[-11,0],[11,0]]:n===3?[[0,-12],[10.4,6],[-10.4,6]]:[[0,0],...Array.from({length:Math.min(6,n-1)},(_,j)=>[Math.cos(j/6*tau)*19,Math.sin(j/6*tau)*19])];

 // ---------- backdrop: a banded planet, two distant cruisers, a few slow rocks ----------
 const cruisePal={w:{c:col(0xd8d6d0)},r:{c:col(0x9a4a44)},k:{c:col(0x3a3d4c)},b:{c:accC.clone().multiplyScalar(.8),glow:1},y:{c:col(0xd8a060),glow:1}};
 const cruiserV=voxF(10,3,8,(x,y,z)=>{const rows=[
  ['....ww....','...wwww...','..wwrrww..','.wwwrrwww.','kwwwwwwwwk','kwwrwwrwwk','.kwwwwwwk.','..bbkkbb..'],
  ['..........','....ww....','...wrrw...','..wwrrww..','..wwwwww..','.y.wwww.y.','...wwww...','..........'],
  ['..........','..........','....kk....','...wwww...','...w..w...','..........','..........','..........']];return rows[y][z][x+4.5]},22,16,26,cruisePal);
 const cruisers=[0,1].map(i=>{const m=voxMesh(cruiserV,scene,false);m.scale.setScalar(i?1.3:1);return {m,a:i?2.2:4.6,r:i?2500:2100,y:i?-760:-520,sp:i?.008:.012}});
 const RN=16,rockGeo=new THREE.DodecahedronGeometry(1,0),rocks=new THREE.InstancedMesh(rockGeo,new THREE.MeshStandardMaterial({color:PAL.rock,flatShading:true,roughness:1}),RN),rState=[];
 for(let i=0;i<RN;i++){rState.push({a:Math.random()*tau,r:1400+Math.random()*1600,y:-350-Math.random()*900,s:10+Math.random()**3*40,sp:.004+Math.random()*.01,rx:Math.random()*6,ry:Math.random()*6})}
 rocks.frustumCulled=false;scene.add(rocks);
 const planetGeo=new THREE.SphereGeometry(1,40,24).toNonIndexed(),pc=[];const pb=col(PAL.b),pcl=col(PAL.c);
 const pp=planetGeo.attributes.position;for(let i=0;i<pp.count;i+=3){const y=(pp.getY(i)+pp.getY(i+1)+pp.getY(i+2))/3,x=(pp.getX(i)+pp.getX(i+1)+pp.getX(i+2))/3,k=Math.sin(y*9+Math.sin(x*2.5)*.18);const cc=k>.45?pcl.clone():k>-.2?pb.clone().lerp(pcl,.5):pb.clone();for(let j=0;j<3;j++)pc.push(cc.r,cc.g,cc.b)}
 planetGeo.setAttribute('color',new THREE.Float32BufferAttribute(pc,3));
 const planet=new THREE.Mesh(planetGeo,new THREE.MeshLambertMaterial({vertexColors:true}));planet.scale.setScalar(1000);planet.position.set(-4600,-2600,-5600);scene.add(planet);
 const pring=new THREE.Mesh(new THREE.RingGeometry(1.4,1.7,32,1),new THREE.MeshBasicMaterial({color:pcl.clone().multiplyScalar(.55),side:THREE.DoubleSide}));pring.rotation.x=1.2;pring.rotation.y=.3;planet.add(pring);

 // ---------- post: pixel buffer -> 1px depth outline + light ordered dither ----------
 const gl2=renderer.capabilities.isWebGL2||!!renderer.extensions.get('WEBGL_depth_texture');
 const rtS=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:true});
 if(gl2){rtS.depthTexture=new THREE.DepthTexture(4,4);rtS.depthTexture.type=THREE.UnsignedIntType}
 const qCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qScene=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;qScene.add(quad);
 const QV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const finalU={tS:{value:rtS.texture},tD:{value:rtS.depthTexture||null},uLow:{value:new THREE.Vector2(1,1)},uFlash:{value:0},uLine:{value:gl2?1:0},uNF:{value:new THREE.Vector2(10,40000)},uInk:{value:col(PAL.bg).multiplyScalar(.6)}};
 const finalM=new THREE.ShaderMaterial({uniforms:finalU,vertexShader:QV,fragmentShader:`uniform sampler2D tS,tD;uniform vec2 uLow,uNF;uniform float uFlash,uLine;uniform vec3 uInk;varying vec2 vUv;
  float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
  float bayer(vec2 a){return b2(.5*a)*.25+b2(a);}
  float lin(vec2 uv){float z=texture2D(tD,uv).r*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}
  void main(){
   vec2 cell=floor(vUv*uLow),uv=(cell+.5)/uLow,px=1./uLow;
   vec3 c=texture2D(tS,uv).rgb;
   if(uLine>.5){float d=lin(uv),m=d;
    m=min(m,lin(uv+vec2(px.x,0.)));m=min(m,lin(uv-vec2(px.x,0.)));m=min(m,lin(uv+vec2(0.,px.y)));m=min(m,lin(uv-vec2(0.,px.y)));
    float e=step(4.+d*.005,d-m);c=mix(c,uInk,e*.85);}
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
  // Art-pixel size: one step finer than the Tuning slider (default 3 -> 2 px), scaled gently with screen height.
  const PX=Math.max(1,Math.round(Math.max(1,cfg.pix-1)*clamp(H/900,.75,1.6)));pixSize=PX;
  const lw=Math.max(64,Math.round(W/PX)),lh=Math.max(48,Math.round(H/PX));
  rtS.setSize(lw,lh);finalU.uLow.value.set(lw,lh);
  const pr=renderer.getPixelRatio();for(const [pts,sz] of starSets)pts.material.size=sz/pr;
 }

 // ---------- event hooks: small, readable reactions; nothing strobes ----------
 function fx(e){
  const [k,x,y,s]=e;
  if(k==='g'){ripple(x,y,PCs[s]||'#ffffff',380);if(seats[s]){seats[s].hit=1;floorU.uSide.value[s]=1}shake=Math.max(shake,.25)}
  else if(k==='h'){if(seats[s])seats[s].bump=1}
  else if(k==='bl'){shake=Math.max(shake,.08+.08*(e[4]||0))}
  else if(k==='wall'){let best=null,bd=1e9;for(const p of pillars){const dd=Math.hypot(p.x-x,p.z-y);if(dd<bd){bd=dd;best=p}}if(best&&bd<120)best.hit=1;if(seats[s]&&e[4]===0)seats[s].hit=Math.max(seats[s].hit,.35)}
  else if(k==='bump'){bumpT=T;bumpA=Math.atan2(y,x)}
  else if(k==='wave'){waveT=T;for(let j=0;j<SPARKS;j++){const a=j/SPARKS*tau+Math.random()*.2,sp=60+Math.random()*70,o=spk[j];Object.assign(o,{t:0,x:Math.cos(a)*R,y:33,z:Math.sin(a)*R,vx:Math.cos(a)*sp,vy:80+Math.random()*80,vz:Math.sin(a)*sp})}}
  else if(k==='boom'){ripple(x,y,'#e05a4a',560);shake=Math.max(shake,.6);flash=.06}
  else if(k==='out'){const [gx,gz]=toW(x,0,A);ripple(gx,gz,PCs[x]||'#ffffff',600);shake=Math.max(shake,.35);if(seats[x])seats[x].hit=1}
  else if(k==='phoenix'){ripple(x,y,'#f0c050',600)}
  else if(k==='rend'){rendT=T;flash=.05}
  else if(k==='lv'){lvT=T}
 }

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
  floorU.uTime.value=T;floorU.uDanger.value=danger;floorU.uSweep.value=sinceEnd<1.8?sinceEnd/1.8:-1;
  finalU.uFlash.value=flash;finalU.uNF.value.set(camera.near,camera.far);
  sun.color.setRGB(1,.94-.1*danger,.86-.16*danger);

  // seats
  for(let i=0;i<N;i++){
   const p=room.P[i],v=seats[i],alive=p.lives>0,on=alive&&!p.disabled;
   floorU.uAlive.value[i]=on?1:0;floorU.uSide.value[i]=Math.max(0,floorU.uSide.value[i]-dtv*2);
   v.hit=Math.max(0,v.hit-dtv*2);v.bump=Math.max(0,v.bump-dtv*7);
   v.ship.visible=on;
   const y=fl(p.u,PY)+3-v.bump*2;
   v.ship.position.set(p.u,y,PY);v.ship.scale.set(width(p)/55,1,1);v.ship.rotation.set(0,-p.aim*.3*(p.mag&&!p.pulse?1:0),-p.vu*.0003);
   v.wallY+=((on?-80:23)-v.wallY)*Math.min(1,dtv*4);v.wall.position.y=v.wallY+fl(0,A)-10;v.wall.visible=v.wallY>-70;
   v.trimM.color.copy(PC[i]).multiplyScalar(.35).lerp(Kffffff,v.hit*.6);
   v.gate.visible=v.field.visible=on;v.gateM.color.copy(PC[i]).lerp(Kffffff,v.hit*.7);v.fieldM.opacity=.05+.18*v.hit;
   // magnet: a slow ring of small cubes on the floor; filled cubes show the charge
   const m=on&&p.mag,rr=p.pulse?pulseRange(p):reach(p),q=Math.min(1,p.ch/charge(p));
   v.ringM.visible=m;
   if(m){const n=28;for(let j=0;j<n;j++){const a=j/n*tau+T*(p.pulse?-.9:.5),rad=rr;const lit=j<q*n;dm.position.set(p.u+Math.cos(a)*rad,fl(p.u,PY)+3+(lit?2:0),PY+Math.sin(a)*rad);dm.rotation.set(0,-a,0);const sz=lit?1:.6;dm.scale.set(sz,sz,sz);dm.updateMatrix();v.ringM.setMatrixAt(j,dm.matrix)}
    v.ringM.instanceMatrix.needsUpdate=true;v.ringM.material.color.copy(p.pulse?Kf4f0e6:PC[i])}
   for(let j=0;j<PIPS;j++){const k=i*PIPS+j;pips.setColorAt(k,tc.set(p.disabled||j>=Math.max(6,p.lives)?0x000000:0x1c2033));if(!p.disabled&&j<p.lives)pips.setColorAt(k,PC[i]);if(j<p.guard&&j<p.lives)pips.setColorAt(k,tc.set(0xf4f0e6))}
  }
  pips.instanceColor.needsUpdate=true;
  // rim panels: steady seat colour; one slow white sweep at round end; slow red breathing in sudden death
  for(let k=0;k<N;k++)for(let j=0;j<LIGHTS;j++){
   const idx=k*LIGHTS+j,ph2=(k*LIGHTS+j)/(N*LIGHTS),on=room.P[k].lives>0&&!room.P[k].disabled;
   tc.copy(on?PC[k]:K2a2e40).multiplyScalar(on?.55:1);
   if(room.fuse>0)tc.lerp(Kc03030,.55+.25*Math.sin(T*2.2));
   if(sinceEnd<2){const w=Math.abs(ph2-sinceEnd/2);tc.lerp(Kffffff,Math.max(0,1-w*14))}
   rimLights.setColorAt(idx,tc)}
  rimLights.instanceColor.needsUpdate=true;
  for(const p of pillars){p.hit=Math.max(0,p.hit-dtv*3);p.capM.color.copy(accC).multiplyScalar(.85).lerp(Kc03030,danger*.8).lerp(Kffffff,p.hit*.8)}

  // bowl: plate rises and lamps fill in the last second before a wave, then a tidy burst
  const next=room.wi<room.waves.length&&ph==='play',chg=next?clamp(1-room.spT/1.1,0,1):0,sinceW=T-waveT,sinceB=T-bumpT;
  const kick=sinceW<.5?Math.sin(Math.min(1,sinceW/.5)*Math.PI)*(1-sinceW/.5):0;
  const plateY=7+chg*chg*9-kick*4;plate.position.y=plateY-2;core.position.y=plateY+.5;
  coreM.color.copy(accC).multiplyScalar(.35+.65*chg).lerp(Kffffff,kick*.6);
  const lit=chg*TEETH,wob=sinceB<.35?(1-sinceB/.35):0;
  for(let j=0;j<TEETH;j++){const a=j/TEETH*tau,near=wob*Math.max(0,Math.cos(a-bumpA));
   const lift=sinceW<.45?Math.max(0,Math.sin((sinceW-j%2*.05)/.45*Math.PI))*4:0;
   dm.position.set(Math.cos(a)*R*.995*(1-near*.03),31.2+lift,Math.sin(a)*R*.995*(1-near*.03));dm.rotation.set(0,-a+Math.PI/2,0);dm.scale.set(1,1,1);dm.updateMatrix();teeth.setMatrixAt(j,dm.matrix);
   tc.copy(lampOff);if(j<lit)tc.copy(accC).multiplyScalar(.55+.45*clamp(lit-j,0,1));if(kick>0)tc.lerp(Kffffff,kick);if(near>.6)tc.lerp(accC,near);
   if(room.fuse>0&&!next)tc.copy(K802020).multiplyScalar(.6+.4*Math.sin(T*2.2));
   lamps.setColorAt(j,tc)}
  teeth.instanceMatrix.needsUpdate=true;lamps.instanceColor.needsUpdate=true;
  bowl.scale.set(1+wob*.025,1-wob*.04+kick*.03,1+wob*.025);
  for(let j=0;j<SPARKS;j++){const o=spk[j];if(o.t<.7){o.t+=dtv;o.vy-=420*dtv;o.x+=o.vx*dtv;o.y=Math.max(2,o.y+o.vy*dtv);o.z+=o.vz*dtv}
   const s=o.t<.7?(1-o.t/.7):0;dm.position.set(o.x,o.y,o.z);dm.rotation.set(0,0,0);dm.scale.setScalar(s);dm.updateMatrix();sparks.setMatrixAt(j,dm.matrix)}
  sparks.instanceMatrix.needsUpdate=true;sparks.material.color.copy(accC).lerp(Kffffff,.5);
  // queued balls waiting in the bowl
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
   v.blob.position.set(b.x,h+1.2,b.y);const bs=z>0?BR*(1.1-Math.min(.6,z/120)):0;v.blob.visible=z>0;v.blob.scale.setScalar(Math.max(.01,bs))}

  // backdrop: slow, sparse; at round end the cruisers jump away, and drift back in
  for(const cr of cruisers){const a=cr.a+T*cr.sp,hx=-Math.sin(a),hz=Math.cos(a),boost=away*away*6000;cr.m.position.set(Math.cos(a)*cr.r+hx*boost,cr.y,Math.sin(a)*cr.r+hz*boost);cr.m.rotation.y=Math.atan2(hx,hz)+Math.PI;cr.m.scale.z=cr.m.scale.x*(1+2.5*Math.sin(away*Math.PI));cr.m.visible=away<.97}
  for(let i=0;i<RN;i++){const s=rState[i],a=s.a+T*s.sp;dm.position.set(Math.cos(a)*s.r,s.y,Math.sin(a)*s.r);dm.rotation.set(s.rx+T*.1,s.ry+T*.07,0);dm.scale.setScalar(s.s);dm.updateMatrix();rocks.setMatrixAt(i,dm.matrix)}
  rocks.instanceMatrix.needsUpdate=true;planet.rotation.y=T*.004;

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
