// ===== Cockpit: the inside of your ship in first person. Hood, dashboard with live screens, doors, canopy, seat. Drawn only while FPV is live. =====
// Everything is in ship space: origin = your eye, -z = into the arena, y = up. It rides (and leans) with the ship and never turns with your head.
// The hood is the honest part: it is your ship at its true size (same outline as the engine's hull), so a ball stops exactly where it touches it.
const COCKPIT=(()=>{
 const HOOD=15,PT=Engine.HD,CW=22;let SILL=-19; // hood height above the floor, half depth of the ship, cabin half width, door top (lower when you sit higher)
 const NONE=()=>false,A={make,hides:NONE,panel:null,on:()=>FPV.was&&!!A.panel};
 // Screen layout. One "dot" (u) is a whole number of device pixels, so every glyph stays razor sharp when you look ahead.
 function layout(){
  const touch=!$('mobile').hidden,land=W/H>=1,u0=Math.max((W<520?1.5:1.3)*d,H*d/675*2)*HUDZ,mr=touch?$('mobile').getBoundingClientRect():null,narrow=W*d*.97/280<u0||land&&mr&&W/2+140*u0/d>mr.left-6;
  const wide=narrow?196:280,u=Math.max(1,Math.min(Math.round(u0),Math.floor(W*d*.98/wide),Math.max(1.3*d,Math.floor(H*d*.22/54))));
  return {u,w:wide,h:54,side:narrow?68:108,css:u/d,lift:mr&&W/2+wide*u/d/2>mr.left-4?Math.round(H-mr.top+6):5,btn:mr?H-mr.top:0}}
 const fovOf=()=>{const b=cfg.fpFov||74;return W/H<1?Math.min(92,b+16):b};

 // ---------- box builder: shaded boxes with bevelled edges and vertex colours, darker towards the bottom, one shared fine-grain texture ----------
 function builder(gz=1){
  const P=[],K=[],U=[],m=new THREE.Matrix4(),v=new THREE.Vector3(),n=new THREE.Vector3(),c=new THREE.Color(),q=new THREE.Quaternion(),a=new THREE.Vector3(),b2=new THREE.Vector3(),o={};
  // face: normal, 4 corners (counter-clockwise from outside), axes for the grain
  const F=[[[1,0,0],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],2,1],[[-1,0,0],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],2,1],[[0,1,0],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],0,2],[[0,-1,0],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],0,2],[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],0,1],[[0,0,-1],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],0,1]];
  o.m=m;o.reset=()=>(m.identity(),o);
  // box: centre, size, colour, k = brightness (1 = plain), g = how much darker the lower edge gets
  o.b=(x,y,z,w,h,dp,col,k=1,g=.25)=>{c.set(col);const s=[w/2,h/2,dp/2],e=Math.min(.32,.16*Math.min(w,h,dp)),bev=e>.03?e:0;
   const lit=(N,y1)=>{n.set(...N).normalize().transformDirection(m);return (.76+.24*n.y+.1*n.z-.05*n.x)*k*(N[1]>.9?1:1-g*(y1<0?1:0))};
   const vert=(q,f,ax,ay)=>{v.set(...q).applyMatrix4(m);P.push(v.x,v.y,v.z);K.push(c.r*f,c.g*f,c.b*f);U.push(q[ax]*(ax===2?gz:1)/16,q[ay]*(ay===2?gz:1)/16)};
   // corner (signs co) of the face on axis a: the other two axes are pulled in by the bevel
   const at=(co,a)=>[0,1,2].map(i=>[x,y,z][i]+co[i]*(s[i]-(i===a?0:bev)));
   for(const [no,co,ax,ay] of F){const a=no.findIndex(t=>t);for(const i of [0,1,2,0,2,3])vert(at(co[i],a),lit(no,co[i][1]),ax,ay)}
   if(bev)for(let a=0;a<3;a++)for(let b=a+1;b<3;b++){const r=3-a-b;for(const i of [-1,1])for(const j of [-1,1]){const A=[0,0,0],B=[0,0,0],N=[0,0,0];A[a]=B[a]=N[a]=i;A[b]=B[b]=N[b]=j;A[r]=-1;B[r]=1;const L=lit(N,N[1])*1.12,q=[at(A,a),at(B,a),at(B,b),at(A,b)],o_=i*j*(b-a===1?1:-1)<0?[0,1,2,0,2,3]:[0,2,1,0,3,2];for(const t of o_)vert(q[t],L,a===0?1:0,2)}}
   return o};
  // beam from p to r, tw wide and th high
  o.beam=(p,r,tw,th,col,k)=>{const M=m.clone();a.set(...p);b2.set(...r);const len=a.distanceTo(b2),mid=a.clone().lerp(b2,.5);v.copy(b2).sub(a).normalize();q.setFromUnitVectors(new THREE.Vector3(0,1,0),v);m.multiply(new THREE.Matrix4().compose(mid,q,new THREE.Vector3(1,1,1)));o.b(0,0,0,tw,len,th,col,k,.1);m.copy(M);return o};
  o.geo=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g};
  return o}
 // Sunlight through the canopy: every cabin surface looks along the sun ray and asks whether it leaves through glass or hits a post, a rib or the roof frame.
 // sun = direction in ship space (it shifts a little as you slide and lean, so the patches of light wander over the dash), gl = roof half width, height, front, rear.
 function sunlit(m,o){m.extensions={derivatives:true};m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,o);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vC;').replace('#include <begin_vertex>','#include <begin_vertex>\nvC=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vC;uniform vec3 uSun,uSunC;float cSp=0.;uniform vec4 uGlass;
   float win(float v,float a,float b,float s){return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v));}`).replace('#include <color_fragment>',`#include <color_fragment>
   {vec3 n=normalize(cross(dFdx(vC),dFdy(vC)));if(dot(n,vC)>0.)n=-n;vec3 L=uSun;float s=.7,sx=L.x<0.?-1.:1.;
    vec2 a=(vC+L*((uGlass.y-vC.y)/L.y)).xz;float mid=(uGlass.z+uGlass.w)*.5; // where the ray meets the roof
    float roof=win(a.x,-uGlass.x+.6,uGlass.x-.6,s)*win(a.y,uGlass.z+4.8,uGlass.w-.8,s)*(1.-win(a.x,-.45,.45,.3))*(1.-win(a.y,mid-.9,mid+.1,.3));
    vec3 b=vC+L*((sx*${CW}.-vC.x)/L.x);float side=win(b.y,${SILL.toFixed(2)}+.4,uGlass.y-.6,s)*win(b.z,uGlass.z*1.3+.8,9.,s)*step(abs(a.x),900.); // or the side window
    float up=max(roof,side),k=up*max(dot(n,L),0.);
    float nv=max(dot(n,-normalize(vC)),0.);diffuseColor.rgb*=.74+uSunC*(1.35*k);diffuseColor.rgb+=uSunC*up*(.02*k+.3*pow(max(dot(reflect(normalize(vC),n),L),0.),22.))+(.35*diffuseColor.rgb+.02)*pow(1.-nv,4.);}`)};return m}
 function grain(){const n=128,t=document.createElement('canvas');t.width=t.height=n;const x=t.getContext('2d'),I=x.createImageData(n,n);let s=7;const r=()=>(s=s*16807%2147483647)/2147483647,a=new Float32Array(n*n);
  for(const [c,k] of [[8,.5],[32,.3],[128,.2]]){const q=Array.from({length:c*c},r),z=n/c;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=i/z,v=j/z,i0=u|0,j0=v|0,f=u-i0,g=v-j0,G=(A,B)=>q[(B%c)*c+A%c];a[j*n+i]+=k*((G(i0,j0)*(1-f)+G(i0+1,j0)*f)*(1-g)+(G(i0,j0+1)*(1-f)+G(i0+1,j0+1)*f)*g)}}
  for(let i=0;i<n*n;i++){const v=Math.round((.95+.1*(a[i]-.5))*255);I.data.set([v,v,v,255],i*4)}x.putImageData(I,0,0);
  const T=new THREE.CanvasTexture(t);T.wrapS=T.wrapT=THREE.RepeatWrapping;T.minFilter=THREE.LinearMipmapLinearFilter;T.magFilter=THREE.LinearFilter;return T}

 // body = ship class id. make(env): one cockpit per arena view. env: sun (the key light), low (low quality: no light patches), world (arena group), renderer, PC (seat colours), PAL (arena palette), shipFn (voxel design of your ship), fl (floor height), vox(f) (the ship as a bevelled model), mat() (a new lacquer / metal / glass material for it)
 function make({world,renderer,PC,PAL,shipFn,body,fl,sun,low,vox,mat}){
  const gl=renderer.getContext(),me=PC[0].clone(),hex=k=>'#'+k.getHexString(),mix=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),t);
  const D0='#141722',D1='#232736',D2='#30354a',D3='#434960',IV='#c9c4b4',LEA='#503a2e',LE2='#6a4d3a',BR='#a8864c',T1=hex(me),T2=hex(me.clone().multiplyScalar(.6)),T3=hex(me.clone().multiplyScalar(.36));
  const ship=new THREE.Group();ship.visible=false;world.add(ship);
  const cab=new THREE.Group();ship.add(cab); // sways a little; the hood does not
  const tex=grain(),sunU={uSun:{value:new THREE.Vector3(-.5,.8,.2)},uSunC:{value:new THREE.Color(1,1,1)},uGlass:{value:new THREE.Vector4(14.5,17,-16,6)}},cabM=(low?m=>m:sunlit)(new THREE.MeshBasicMaterial({vertexColors:true,map:tex}),sunU),hoodM=mat(),neckM=new THREE.MeshBasicMaterial({vertexColors:true,map:tex});
  // The cockpit always wins against the world outside (it is closer than anything), without clearing the depth picture the outline pass needs.
  const near=o=>{o.frustumCulled=false;o.renderOrder=-5; /* first: what the cabin covers is never shaded */o.onBeforeRender=()=>gl.depthRange(0,.01);o.onAfterRender=()=>gl.depthRange(0,1);return o};
  let cabin=null,panel=null,key='',L=null,geo=null;

  // ---------- hood: the top view of your own ship design, stretched to the exact catching width ----------
  // The same bevelled model as seen from outside, only lower, with a rounded bumper right on the surface balls touch.
  const hood=(()=>{const g=new THREE.Group(),cw=110/23,cz=5,HR=14; // the real body: 35 deep, round front corners; only the width stretches with the paddle
   const out=(x,z)=>{const X=(x-11)*cw,Z=(z-3)*cz;return z<3&&Math.hypot(Math.max(0,Math.abs(X)-55+HR),Math.max(0,-Z-PT+HR))>HR};
   const top=vox((x,y,z)=>out(x+11,z)?'':HULL.has(body)?(y===0?'q':''):shipFn(x,y,z)||(y===0?'q':''));top.scale.y=.36;top.position.y=-2.6;g.add(top);
   if(HULL.has(body)){const q=HULL.build(body,me);for(const k of ['solid','glow']){const h=new THREE.Mesh(q[k],hoodM);h.position.y=-7;h.scale.y=.8;g.add(h)}}
   // bumper: a rounded bar around the front, swept along the outline
   const path=[],R2=[];path.push([-55,PT,-1,0]);for(let j=0;j<=10;j++){const a=j/10*Math.PI/2;path.push([-55+HR-Math.cos(a)*HR,-PT+HR-Math.sin(a)*HR,-Math.cos(a),-Math.sin(a)])}for(let j=10;j>=0;j--){const a=j/10*Math.PI/2;path.push([55-HR+Math.cos(a)*HR,-PT+HR-Math.sin(a)*HR,Math.cos(a),-Math.sin(a)])}path.push([55,PT,1,0]);
   for(let j=0;j<=12;j++){const a=j/12*Math.PI*2,q=v=>Math.sign(v)*Math.pow(Math.abs(v),.6);R2.push([-1.5+1.5*q(Math.cos(a)),-.4+2.3*q(Math.sin(a)),Math.cos(a),Math.sin(a)])}
   const P=[],N=[],Cc=[],Kk=[],I=[],tc=new THREE.Color(T1),n=R2.length;
   for(const [x,z,nx,nz] of path)for(const [o,y,no,ny] of R2){P.push(x+nx*o,y,z+nz*o);N.push(nx*no,ny,nz*no);Cc.push(tc.r,tc.g,tc.b);Kk.push(0)}
   for(let i=0;i<path.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;I.push(a,a+1,b,b,a+1,b+1)}
   const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));bg.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));bg.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));bg.setAttribute('aK',new THREE.Float32BufferAttribute(Kk,1));bg.setIndex(I);g.add(new THREE.Mesh(bg,hoodM));
   g.traverse(o=>{if(o.isMesh){near(o);o.receiveShadow=true;o.castShadow=false;if(!o.material.isMeshBasicMaterial)o.material=hoodM}});ship.add(g);return g})();
  // the narrow body between your ship and the cabin (z runs 0 .. 1 from the ship to under your seat)
  const neck=(()=>{const B=builder(30);B.b(0,-9,.5,38,11,1,D1,.9,.5).b(0,-3.2,.5,38,.8,1,D2,1,0).b(0,-2.4,.5,9,1,1,T2,.95,0);for(const s of [-1,1])B.b(s*18.6,-2.6,.5,1.2,1,1,D3,1,0).b(s*11,-2.4,.5,5,.7,.9,D0,.9,0);const m=near(new THREE.Mesh(B.geo(),neckM));ship.add(m);return m})();

  // ---------- small moving parts and lamps: one instanced mesh ----------
  const ND=32,dyn=near(new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),ND)),dm=new THREE.Object3D(),tc=new THREE.Color(),tint=new THREE.Color(),tintH=new THREE.Color(),K0=new THREE.Color(0),KRED=new THREE.Color(.95,.28,.2),KACC=new THREE.Color('#f0b44c'),KIV=new THREE.Color(IV),KGR=new THREE.Color('#5c5f6b'),KD=new THREE.Color('#2a2e3e'),KICE=new THREE.Color(.62,.86,1);
  cab.add(dyn);dyn.instanceMatrix.setUsage?.(THREE.DynamicDrawUsage);
  const put=(i,x,y,z,w,h,dp,c,rx=0,rz=0)=>{dm.position.set(x,y,z);dm.rotation.set(rx,0,rz);dm.scale.set(w,h,dp);dm.updateMatrix();dyn.setMatrixAt(i,dm.matrix);dyn.setColorAt(i,c)};
  for(let i=0;i<ND;i++)put(i,0,-999,0,.001,.001,.001,K0);

  // lane lights: two rows of small studs on the floor, straight ahead of the paddle ends, so you can judge a ball while it is still far away
  const NL=7,lane=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:me.clone().lerp(new THREE.Color('#ffffff'),.15).multiplyScalar(.8)}),NL*2);lane.frustumCulled=false;lane.visible=false;lane.userData.noMir=1;world.add(lane);
  function lanes(p,c,wd){let i=0;for(const s of [-1,1])for(let j=0;j<NL;j++){const X=p.u+s*wd,Z=c.PY-PT-14-j*24;dm.position.set(X,fl(X,Z)+.6,Z);dm.rotation.set(0,0,0);dm.scale.set(2.6-j*.12,1,8-j*.7);dm.updateMatrix();lane.setMatrixAt(i++,dm.matrix)}lane.instanceMatrix.needsUpdate=true}

  // ---------- the screens: one canvas, drawn over the finished picture at full resolution ----------
  const cvs=document.createElement('canvas'),x=cvs.getContext('2d'),ov=new THREE.Scene(),ovG=new THREE.Group();ov.add(ovG);ovG.matrixAutoUpdate=false;
  const ptex=new THREE.CanvasTexture(cvs);ptex.minFilter=ptex.magFilter=THREE.LinearFilter;ptex.generateMipmaps=false;
  const pM=new THREE.ShaderMaterial({uniforms:{t:{value:ptex}},transparent:true,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=texture2D(t,v);}'});

  // Interior, built for this window size and field of view, so the screens sit at the bottom of the view and the canopy frames it.
  function build(){
   SILL=-19-34*Math.max(0,-FPV.REST-.17)/.3;L=layout();const hf=Math.tan(fovOf()*Math.PI/360),asp=W/H,ZD=24,per=2*ZD*hf/(H*d),pw=L.w*L.u*per,ph=L.h*L.u*per,u=L.u*per,sw=L.side*u,rw=pw-2*sw;
   const cy=-ZD*hf+L.lift*d*per+ph/2,rest=new THREE.Matrix4().makeRotationX(FPV.REST),top=cy+ph/2,sTop=top-8*u,hw=Math.min(CW-1,pw/2+.7);
   if(cabin){cab.remove(cabin);cabin.geometry.dispose();ovG.remove(panel);panel.geometry.dispose()}
   const B=builder(),R=-FPV.REST,wy=(py,z=ZD)=>py*Math.cos(R)-z*Math.sin(R),wz=(py,z=ZD)=>-py*Math.sin(R)-z*Math.cos(R);
   // screen housing, square to your eyes
   B.m.copy(rest);const bw=Math.max(.35,1.6*u);
   for(const s of [-1,1]){const px=s*(pw/2-sw/2);B.b(px,cy-4*u,-ZD-.55,sw+bw,ph-8*u+bw,1,D1,.8);
    B.b(px,sTop+bw/2,-ZD+.1,sw+bw*2,bw,1.3,D3,1).b(px,sTop+bw+.12,-ZD-.1,sw+bw*2,.24,.9,T2,1,0).b(px,cy-ph/2-bw/2,-ZD+.1,sw+bw*2,bw,1.3,D2,.9).b(s*(pw/2+bw/2),cy-4*u,-ZD+.1,bw,ph-8*u+bw,1.3,D2,1)}
   for(let i=-2;i<=2;i++){const w=i*i===4?.62:i*i===1?.86:1,hh=rw/5;B.b(i*hh,cy,-ZD-.7,hh+.02,ph*w+bw*1.6,1,i?D2:D3,.95)}
   B.b(0,cy-ph/2-6.6,-ZD-.2,pw+bw*2,13,1.2,D1,.8,.5).b(0,cy-ph/2-bw-.9,-ZD+.5,pw*.9,.3,.3,T2,.9);
   for(const s of [-1,1]){B.b(s*pw*.33,cy-ph/2-bw-4.6,-ZD+.5,pw*.24,4.6,.4,D2,.95).b(s*pw*.33,cy-ph/2-bw-3.2,-ZD+.8,pw*.07,.5,.4,BR,1)}
   for(let i=0;i<5;i++)B.b(0,cy-ph/2-bw-2.6-i,-ZD+.5,pw*.24,.45,.4,i===2?T2:D3,.95,0);
   B.reset();
   // wings of the dashboard: lower than the screens, so the ends of the hood stay in view
   const yw=wy(sTop-ph*.36),zw=wz(sTop-ph*.36),ww=CW-hw;
   for(const s of [-1,1])if(ww>.5){const cx=s*(hw+ww/2);B.b(cx,yw-7,zw-.8,ww+.6,14,2.6,D1,.95,.5).b(cx,yw+.15,zw-.9,ww+.6,.4,2.9,D3,1).b(cx,yw-.7,zw+.6,ww+.4,.75,.2,D0,.95,0);
    if(ww>4){B.b(cx,yw-3.2,zw+.55,ww*.7,3.2,.3,D0,1,0);for(let i=0;i<4;i++)B.b(cx+(i-1.5)*ww*.15,yw-3.2,zw+.75,ww*.06,1.3,.4,i===1?BR:D3,1)}}
   // doors: sill, coloured trim line, armrest, handle, vents
   const zf=-24.5,zb=17;for(const s of [-1,1]){const X=s*CW,zl=zb-zf,zc=(zb+zf)/2;
    B.b(X+s*1.7,SILL-.6,zc,3.8,1.2,zl,D3,.95).b(X+s*1.7,SILL+.12,zc,1,.3,zl,D2,.8).b(X+s*.3,SILL-1.7,zc,.6,.5,zl,T2,1,0).b(X+s*1.6,SILL-13,zc,3,24,zl,D1,1,.55);
    for(let i=0;i<6;i++)B.b(X,SILL-8,zf+4+i*7,.5,10,.5,D0,1,0);
    B.b(X-s*1,SILL-5.6,1,2.6,1.6,17,LEA,1).b(X-s*2.2,SILL-5.2,1,.3,.9,17,LE2,1,0).b(X-s*.3,SILL-3.4,-10,.9,.7,5,BR,1).b(X-s*.7,SILL-3.4,-12.2,.7,1.4,.7,BR,.9).b(X-s*.7,SILL-3.4,-7.8,.7,1.4,.7,BR,.9);
    for(let i=0;i<5;i++)B.b(X-s*.1,SILL-4+-i*1.1,-18.5,.5,.45,4,D3,1,0);
    for(let i=0;i<9;i++)B.b(X+s*2.9,SILL+.25,zf+2+i*4.8,.5,.25,.5,IV,.55,0)}
   // canopy: slim posts at the edge of the view, header with overhead switches, glass roof with a rib
   const tx=Math.max(.85,Math.min(1.75,hf*asp*.99)),zs=Math.max(-23,Math.min(-12.5,-(CW+.6)/tx)),TY=17,TX=14.5,zt=zs*.72,zr=6;
   for(const s of [-1,1]){const p=[s*(CW+1.6),SILL,zs],r=[s*TX,TY,zt];B.beam(p,r,.55,.75,D3,1).beam([p[0]-s*.3,p[1],p[2]+.3],[r[0]-s*.3,r[1],r[2]+.3],.16,.24,T2,.9).b(p[0],SILL+.6,zs,2,1.4,2.2,D2,1);
    B.beam([s*(CW+1.6),SILL,10],[s*TX,TY,zr],1.5,2.2,D2,1).beam([s*(CW+.8),SILL,10],[s*(TX-.8),TY,zr],.3,.8,T3,1).beam([s*TX,TY,zt],[s*TX,TY,zr],1.2,1.2,D3,.95)}
   B.b(0,TY,zt,TX*2,1.2,1.5,D3,1.05).b(0,TY-.75,zt+.3,TX*2-2,.3,.5,T2,1,0).b(0,TY+.2,zr,TX*2,1.4,1.6,D3,1.05).b(0,TY+.4,(zt+zr)/2,.8,.9,zr-zt,D2,1.1).b(0,TY+.4,(zt+zr)/2-.5,TX*2,.6,.6,D2,1.1);
   B.b(0,TY-.5,zt+3,11,1.8,3.8,D2,1.25).b(0,TY-1.5,zt+3,10,.3,3,D0,1.3);
   for(let i=0;i<6;i++)B.b(-3.9+i*1.56,TY-1.9,zt+2.4,.6,.8,.9,[IV,BR,T1,IV,IV,'#b05a4a'][i],1.5,0).b(-3.9+i*1.56,TY-1.75,zt+4,.8,.3,.35,i%2?T2:D3,1.6,0);
   // rear: quarter panels, bulkhead with pipes, vents and a reading lamp, the seat
   for(const s of [-1,1]){B.b(s*(CW+1.2),-1,14.5,1.8,37,7,D1,1.05,.3).b(s*(CW+.1),SILL+6,14.5,.4,.5,6.4,T2,1,0);for(let i=0;i<4;i++)B.b(s*(CW+.1),4-i*1.6,14.5,.4,.7,4.4,D0,1,0)}
   B.b(0,-8,18.4,CW*2+4,52,1.6,D1,1,.45).b(0,TY+.6,12.5,CW*2+2,1.4,14,D2,1.05).b(0,2,17.4,CW*2,.6,.4,T2,1,0);
   for(const s of [-1,1]){for(let i=0;i<3;i++)B.b(s*(12+i*3.4),-8,17.3,.7,19,.7,i===1?BR:D3,.9,.3);B.b(s*15.4,8.5,17.2,8,6,.6,D2,1.05).b(s*15.4,8.5,16.9,6.8,4.8,.3,D0,1,0);for(let i=0;i<4;i++)B.b(s*15.4,6.9+i*1.1,16.7,6,.4,.3,D3,1,0);B.b(s*15.4,14,17,3,1,.6,'#e2c58a',1.35,0)}
   B.b(0,-22,10.5,17,28,3.4,LEA,1,.4).b(0,-4.2,10.8,10,7.5,3,LEA,1.05,.3).b(0,-4.2,9.4,6.5,5,.5,LE2,1,.2).b(0,-.3,10.8,10.4,.4,3.2,T2,1,0);
   for(const s of [-1,1])B.b(s*6,-4.2,9.3,2.2,6.8,4.6,LEA,1.1,.3).b(s*9.4,-20,8.6,2.2,22,5.6,LEA,1.05,.4).b(s*7.1,-4.2,9.1,.3,6.8,4.7,T2,1,0);
   B.b(0,SILL-23,-3,CW*2,1.5,44,D0,1).b(0,SILL-22,-8,14,.4,18,D2,.9);for(const s of [-1,1])B.b(s*6,SILL-15,-19,4.4,.8,5,BR,.85).b(s*6,SILL-18,-21,.8,6,.8,D3,1);
   cabin=near(new THREE.Mesh(B.geo(),cabM));cab.add(cabin);
   const pg=new THREE.PlaneGeometry(pw,ph);pg.applyMatrix4(new THREE.Matrix4().makeTranslation(0,cy,-ZD+.02));pg.applyMatrix4(rest);panel=new THREE.Mesh(pg,pM);panel.frustumCulled=false;ovG.add(panel);
   cvs.width=L.w*L.u;cvs.height=L.h*L.u;ptex.dispose();ptex.needsUpdate=true;A.panel={w:L.w*L.css,h:L.h*L.css,lift:L.lift,btn:L.btn};
   const t=py=>-wy(py)/-wz(py);
   geo={hw,yw,zw,ww,sTop:wy(sTop),zTop:wz(sTop),qs:t(sTop+bw+.24),zr,qr:t(top+bw*.8),qw:-(yw+.35)/-(zw-2.3),pr:hw/ZD,rr:rw/2/ZD*.8,zs,zt,TX,TY};
   last=-1}

  // ---------- screens ----------
  let last=-1,U=1;
  const R=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(Math.round(a*U),Math.round(b*U),Math.max(1,Math.round(w*U)),Math.max(1,Math.round(h*U)))};
  const txt=(s,a,b,c,k=1,al=0)=>{const im=pxImg(s,U*k/(d*HUDZ),c,false),wd=im.width/U;x.drawImage(im,Math.round((a-(al===2?wd:al===1?wd/2:0))*U),Math.round(b*U));return wd};
  const BG='#0a0e16',GRID='#141b28',DIM='#2b3346',MUT='#8f95a9',INK='#ece7da';
  function screens(p){
   const c=room.c,N=room.N,S=L.side,wd=S>80,X2=L.w-S,rr=(L.w-2*S)/2,rx=L.w/2,ry=L.h/2,y0=8,one=p.lives===1,cl=C[0];U=L.u;x.clearRect(0,0,cvs.width,cvs.height);x.imageSmoothingEnabled=false;
   for(const a of [0,X2]){R(a,y0,S,L.h-y0,BG);for(let j=1;j<6;j++)R(a,y0+j*8,S,.34,GRID)}
   // left: lives, shield, items
   const max=Math.max(c.LIVES||6,p.lives),n=Math.max(0,p.lives-(p.chip||0)),pw=S-10;
   txt(one?'LAST':'LIVES',5,y0+4,one?UI.warn:MUT);txt(one?'LIFE':'',5,y0+13,UI.warn);if(p.guard)txt('+'+p.guard,wd?40:5,y0+(wd?4:13),INK);
   txt(String(p.lives),S-4,y0+3,one?UI.warn:cl,2,2);
   {const k=Math.min(8,(pw+1)/max),g=k>=3?1:k>=2?.6:0;for(let i=0;i<max;i++){const f=Math.max(0,Math.min(1,n-i));R(5+i*k,y0+21,k-g,5,DIM);if(f>0)R(5+i*k,y0+21+5*(1-f),k-g,5*f,one?UI.warn:cl)}}
   const inv=p.inv||[];if(wd)txt('ITEMS',5,y0+34,MUT);for(let i=0;i<3;i++){const a=(wd?44:5)+i*(wd?20:20),b=y0+30;R(a,b,14,14,DIM);R(a+.67,b+.67,12.67,12.67,BG);if(inv[i]&&ICONS[inv[i]]){const px=ICONS[inv[i]].px,ic=ICONS[inv[i]].col;for(let r=0;r<8;r++)for(let q=0;q<8;q++){const ch=px[r][q];if(ch!=='.')R(a+3+q,b+3+r,1,1,ch==='#'?ic:ch==='w'?'#f4f0e6':'#05060b')}}}
   // right: held balls, magnet, pulse, ultimate
   let held=0;for(const b of room.balls)if(b.cap===0)held++;
   const full=held>=MAGMAX,cs=wd?9:5,cg=wd?3:2;txt('HELD',X2+5,y0+2,full?UI.acc:MUT);for(let i=0;i<MAGMAX;i++)R(L.w-5-(MAGMAX-i)*(cs+cg)+cg,y0+2+(7-Math.min(7,cs))/2,cs,Math.min(7,cs),i<held?(full?UI.acc:INK):DIM);
   const aim=p.mag&&!p.pulse,pul=p.mag&&p.pulse,u=Math.min(1,p.ult||0),lw=wd?42:23,bx=X2+5+lw,bw=S-10-lw;
   const row=(i,t,f,col,tc2)=>{const b=y0+12+i*8.5;if(ICONS[t]){const px=ICONS[t].px;for(let r=0;r<8;r++)for(let q=0;q<8;q++)if(px[r][q]!=='.')R(X2+7+q,b-.5+r,1,1,px[r][q]==='#'?tc2:px[r][q]==='w'?INK:'#05060b')}else txt(t,X2+5,b,tc2);R(bx,b+1,bw,5,DIM);if(f>0)R(bx,b+1,bw*Math.min(1,f),5,col)};
   const cdf=(v,m)=>v>0?Math.max(0,1-v/m):1;
   if(aim){const f=p.ch/charge(p);row(0,wd?'CHARGE':'CHG',f,f>=1?UI.acc:INK,f>=1?UI.acc:INK)}else row(0,wd?'MAGNET':'MAG',cdf(p.cd||0,cfg.cool||1),p.cd>0?MUT:cl,p.cd>0?MUT:INK);
   if(pul){const f=p.ch/pulseCharge(p);row(1,wd?'PULSE':'PUL',f,UI.acc,UI.acc)}else row(1,wd?'PULSE':'PUL',cdf(p.pc||0,cfg.pulseCool||1),p.pc>0?MUT:cl,p.pc>0?MUT:INK);
   {const on=LOADOUT.left(p),t=LOADOUT.tac(p.tack),f=t?1-Math.min(1,(p.tc||0)/t.cd):0;row(2,wd?LOADOUT.name(p):LOADOUT.ult(p.ultk).icon,on||u,u>=1||on?UI.acc:'#b9a6ea',u>=1||on?UI.acc:MUT);
    if(t)row(3,wd?t.name.toUpperCase():t.icon,f,f>=1?cl:MUT,f>=1?INK:MUT)}
   // radar: the arena from above, you at the bottom; the light wedge is where you look
   const r0=rr-1.5,k=(r0-3)/(c.A/Math.cos(Math.PI/N)+6),px=(X,Y)=>rx+X*k,py=(X,Y)=>ry+Y*k;
   const disc=(r,col)=>{x.fillStyle=col;for(let j=-Math.ceil(r);j<r;j++){const h=Math.sqrt(Math.max(0,r*r-(j+.5)*(j+.5)));x.fillRect(Math.round((rx-Math.round(h))*U),Math.round((ry+j)*U),Math.round(2*Math.round(h)*U),Math.round(U))}};
   disc(rr-.2,'#3a4054');disc(rr-1.2,'#0b0d15');disc(rr-2,'#0c1420');
   x.save();x.beginPath();x.arc(rx*U,ry*U,(rr-2.2)*U,0,tau);x.clip();
   const poly=()=>{x.beginPath();for(let i=0;i<N;i++){const a=(i+.5)*tau/N,q=c.A/Math.cos(Math.PI/N);x[i?'lineTo':'moveTo'](px(Math.sin(a)*q)*U,py(0,Math.cos(a)*q)*U)}x.closePath()};
   poly();x.fillStyle='#152233';x.fill();x.save();x.clip();
   {const ex=FPV.eye[0],ez=c.PY,h=Math.min(1.2,FPV.hf/2),q=1500,ln=(a,w,al)=>{x.strokeStyle='#ece7da'+al;x.lineWidth=w*U;x.beginPath();x.moveTo(px(ex)*U,py(0,ez)*U);x.lineTo(px(ex+Math.sin(a)*q)*U,py(0,ez-Math.cos(a)*q)*U);x.stroke()};x.beginPath();x.moveTo(px(ex)*U,py(0,ez)*U);for(const s of [-1,1])x.lineTo(px(ex+Math.sin(FPV.yaw+s*h)*q)*U,py(0,ez-Math.cos(FPV.yaw+s*h)*q)*U);x.closePath();x.fillStyle='#ece7da16';x.fill();ln(FPV.yaw-h,.7,'66');ln(FPV.yaw+h,.7,'66');ln(FPV.yaw,1,'44')}
   x.restore();R(rx-1.5,ry-1.5,3,3,'#33425a');
   for(let s=0;s<N;s++){const P=room.P[s],on=P.lives>0&&!P.disabled,cc=c.cs[s],sn=c.sn[s],a0=-c.G*cc-c.A*sn,b0=-c.G*sn+c.A*cc,a1=c.G*cc-c.A*sn,b1=c.G*sn+c.A*cc;
    x.strokeStyle=on?C[s]:'#333a4a';x.globalAlpha=on?.55:.8;x.lineWidth=U*.8;x.beginPath();x.moveTo(px(a0)*U,py(0,b0)*U);x.lineTo(px(a1)*U,py(0,b1)*U);x.stroke();x.globalAlpha=1;
    if(on){const hw=width(P)*1.05,y1=c.PY-14,q0=P.u-hw,q1=P.u+hw;x.strokeStyle=C[s];x.lineWidth=U*(s?2:2.4);x.beginPath();x.moveTo(px(q0*cc-y1*sn)*U,py(0,q0*sn+y1*cc)*U);x.lineTo(px(q1*cc-y1*sn)*U,py(0,q1*sn+y1*cc)*U);x.stroke()}}
   const th=FPV.threat()?.b;
   LOADOUT.radar(px,py,k,R);
   for(const b of room.balls){if(MEV.hidden(room,b.x,b.y)||LOADOUT.hid(b)||b.t==='gh'&&!Engine.ghostVis(room,b))continue;const z=b===th?3.4:b.z>60?1.4:2.4,a=px(b.x),q=py(0,b.y);R(a-z/2-.5,q-z/2-.5,z+1,z+1,'#05070c');R(a-z/2,q-z/2,z,z,b.bomb?UI.warn:C[b.last]||INK)}
   x.restore();ptex.needsUpdate=true}

  // ---------- per frame ----------
  const CRACK=[[0,1,.9,2.1],[.9,2.1,1.3,3.7],[1.3,3.7,2.3,4.6],[.9,2.1,2.4,2.3],[2.4,2.3,3.1,1.5],[1.3,3.7,1,5.2]]; // from, to
  let sw=0,hit=0,lives=0,lev=0,mg=0,clk=0,dv=1,ice=0;
  const sunT=new THREE.Color(PAL.sun).lerp(new THREE.Color('#ffffff'),.6),amb=new THREE.Color(PAL.hor||'#808080').lerp(new THREE.Color('#ffffff'),.72);
  function update(dt,day,calm,shk){
   const p=room.P[0],c=room.c,F=FPV,k2=W+'x'+H+'x'+d+'x'+HUDZ+'x'+cfg.fpFov+'x'+FPV.REST.toFixed(3)+'x'+$('mobile').hidden+'x'+$('mobile').offsetTop;if(k2!==key){key=k2;build()}
   clk+=dt;ship.position.set(F.eye[0],F.eye[1],F.eye[2]);ship.rotation.set(0,0,F.roll);
   const v=Math.max(-1,Math.min(1,(p.vu||0)/Math.max(1,cfg.boost))),wd=width(p),g=geo;
   const s=calm||!shk?0:1;lev+=(v*1.4-lev)*Math.min(1,dt*10);sw+=(-v*s-sw)*Math.min(1,dt*5);
   cab.position.set(sw*.22,s*Math.sin(clk*1.15)*.045,0);cab.rotation.x=F.cab;cab.rotation.z=s*(sw*.006+Math.sin(clk*.8)*.0012);
   // hood: exactly on the paddle line, exactly as wide as the paddle
   hood.position.set(p.u-F.eye[0],-(F.high-HOOD),-F.back);hood.scale.x=wd/55;neck.position.set(p.u-F.eye[0],-(F.high-HOOD),PT-F.back);neck.scale.z=F.back+2;
   if(p.lives<lives)hit=1;lives=p.lives;hit=Math.max(0,hit-dt*.85);
   const mt=p.mag?.45+.55*Math.min(1,p.ch/(p.pulse?pulseCharge(p):charge(p))):0;mg+=(mt-mg)*Math.min(1,dt*7);ice+=((p.fx?.ice>0||p.fx?.fz>0?1:0)-ice)*Math.min(1,dt*3);
   {const L=sunU.uSun.value.copy(sun.position);L.x-=F.eye[0]*2.2;L.applyAxisAngle(ZA,-F.roll*4-cab.rotation.z);L.applyQuaternion(TQ.copy(world.quaternion).invert()).normalize();sunU.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity*(1-.4*hit))}
   sunU.uGlass.value.set(g.TX,g.TY,g.zt,g.zr);
   dv=.62+.38*day;const hs=hit*hit*(3-2*hit);
   tint.copy(amb).multiplyScalar(dv).lerp(me,mg*.1).lerp(KICE,ice*.4).lerp(KRED,hs*.5);cabM.color.copy(tint);
   tintH.copy(sunT).multiplyScalar(dv).lerp(KICE,ice*.6).lerp(KRED,hs*.2);neckM.color.copy(tintH);hoodM.color.setRGB(1,1,1).lerp(KICE,ice*.6).lerp(KRED,hs*.35);
   // lamps, lever, needle
   const one=p.lives===1,warn=hs>.02?hs:one?(calm?.7:.55+.3*Math.sin(clk*2.2)):p.lives===2?.3:.08;
   const hw=g.hw,ww=g.ww,yw=g.yw,zw=g.zw,cx=hw+ww/2;let i=0;
   tc.copy(me).multiplyScalar(.5).lerp(KIV,mg*.12).lerp(me,Math.min(1,mg*1.15)).lerp(KRED,hs);
   for(const q of [-1,1])put(i++,q*cx,yw-.7,zw+.72,ww+.3,.36,.16,tc); // magnet glow along the edge of the wings
   if(ww>4){
    tc.copy(KD).lerp(KRED,warn);put(i++,-(hw+ww*.2),yw+.75,zw-.6,1.3,.7,1,tc);
    // lever on the left wing rocks with your steering
    const lx=-(hw+ww*.6),rz=-lev*.55;put(i++,lx,yw+.55,zw-.5,2.6,.5,1.6,KGR);put(i++,lx-Math.sin(rz)*1.5,yw+.6+Math.cos(rz)*1.5,zw-.5,.45,3,.45,KIV,0,rz);tc.copy(me);put(i++,lx-Math.sin(rz)*3.1,yw+.6+Math.cos(rz)*3.1,zw-.5,1.15,1.15,1.15,tc,0,rz);
    // right wing: slide gauge = where your ship stands in the goal mouth, and three ready lamps
    const gx=hw+ww*.5,gw=ww*.7,lim=Math.max(1,c.G-wd-10);put(i++,gx,yw+.5,zw+.15,gw,.3,.35,KGR);put(i++,gx+Math.max(-1,Math.min(1,p.u/lim))*gw*.46,yw+.7,zw+.15,.55,.75,.6,KIV);
    [[p.cd>0?0:1,me],[p.pc>0?0:1,me],[p.ult>=1?1:0,KACC]].forEach(([on,col],j)=>{tc.copy(KD).lerp(col,on?.95:.05);put(i++,gx+(j-1)*gw*.38,yw+.5,zw-1.6,1.3,.45,.9,tc)})}
   else for(;i<11;)put(i++,0,-999,0,.001,.001,.001,K0);
   // cabin lamp overhead turns red after a hit
   tc.set('#8a7448').lerp(KRED,Math.max(hs,one?warn*.8:0));for(const q of [-1,1])put(i++,q*4.8,g.TY-1.8,g.zt+3,.9,.5,2.4,tc);
   // damage: a crack at the foot of the left post, and a thin wisp of smoke from the wing on the last life
   const cr=p.lives<=2?1:.001,sx=-(CW+1.1),sy=SILL+2,sz=g.zs+.8;tc.copy(KIV).multiplyScalar(.75);
   for(const [a,b,e,f] of CRACK){const l=Math.hypot(e-a,f-b);put(i++,sx+(a+e)/2,sy+(b+f)/2,sz,.09*cr,(l+.05)*cr,.09*cr,tc,0,Math.atan2(a-e,f-b))}
   for(let j=0;j<6;j++){const t=(clk*.22+j/6)%1,on=one&&!calm&&ww>3?1:0,sc=on*(.35+t*1.3)*(1-t);tc.copy(KGR).multiplyScalar(.55+.5*t);put(i++,-(hw+ww*.88)+Math.sin(t*5+j*2)*.5-t*1.4,yw+.6+t*8,zw-1.5,Math.max(.001,sc),Math.max(.001,sc),Math.max(.001,sc),tc,t*2,t*3)}
   dyn.instanceMatrix.needsUpdate=true;dyn.instanceColor.needsUpdate=true;
   if(last<0||clk-last>1/15){last=clk;screens(p)}
   lanes(p,c,wd);lane.visible=ship.visible=true;Object.assign(H0,{q:g,wd,a:F.cab,hz:F.back+PT,hy:F.high-HOOD,hx:p.u-F.eye[0]});A.hides=hides}
  const H0={q:null,a:0,wd:55,hz:58,hy:38,hx:0};
  const ZA=new THREE.Vector3(0,0,1),TQ=new THREE.Quaternion();
  // is this floor point (world x, z, height) behind the lower part of the cockpit? used by the 2D layer
  function hides(X,Y,hh){const e=FPV.eye,dx=X-e[0],dz=e[2]-Y,dy=e[1]-hh,ax=Math.abs(dx),g=H0.q,ca=Math.cos(H0.a),sa=-Math.sin(H0.a),cz=dz*ca+dy*sa,cy=dy*ca-dz*sa;if(dy<=0)return false; // cz, cy: the same direction seen from the tipped cabin
   if(cy>ax*(-SILL/CW))if(cz<=0||ax/cz>CW/24)return true;
   if(dz<=0)return false;const q=cy/Math.max(.1,cz),s=ax/Math.max(.1,cz);if(q>(s<g.rr?g.qr:s<g.pr?g.qs:g.qw)&&s<CW/22)return true;
   const t=H0.hy/dy;if(t<1){const z=dz*t;if(z<H0.hz&&Math.abs(dx*t-H0.hx)<(z>H0.hz-2*PT?H0.wd:19))return true}
   return false}
  return {update,group:ship,
   hide(){if(ship.visible){ship.visible=lane.visible=false;A.hides=NONE;lives=0;hit=0}},
   // the screens go on top of the finished picture, at full resolution
   overlay(cam){if(!ship.visible)return;cab.updateWorldMatrix(true,false);ovG.matrix.copy(cab.matrixWorld);ovG.matrixWorldNeedsUpdate=true;const a=renderer.autoClear;renderer.autoClear=false;renderer.render(ov,cam);renderer.autoClear=a},
   dispose(){world.remove(ship);world.remove(lane);hood.traverse(o=>o.geometry?.dispose());for(const o of [cabin,neck,dyn,lane])if(o){o.geometry.dispose();o.dispose?.()}panel?.geometry.dispose();for(const o of [tex,ptex,cabM,hoodM,neckM,dyn.material,lane.material,pM])o.dispose();A.hides=NONE;A.panel=null}}}
 return A})();
