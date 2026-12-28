// =====================================================================================
// WORLD: everything AROUND the arena. Sky, sun, moon, stars, landscape, landmarks, moving life. p4.js makes one per arena build:
//   const WLD=WORLD.make({...}); WLD.update(...) once per frame; WLD.fit(height in pixels) when the picture size changes.
// From above the land is kept quieter (uHaze), so the arena stays the brightest thing.
// Rules: seat 0 looks along -z and sees 0..25 degrees above the rim, so every landmark is placed by `at(degrees, distance)` and rises well over
// y=100. The ground climbs away from the arena for the same reason. From above, whatever stands between camera and arena dissolves (VEIL).
// Static things are merged into one mesh per arena; all life moves in vertex shaders. VFX.opt.world (0..2) scales how much life there is.
// =====================================================================================
const WORLD=(()=>{
 const tau=Math.PI*2,mix=(a,b,k)=>a+(b-a)*k,sat=v=>Math.max(0,Math.min(1,v)),ss=(a,b,v)=>{v=sat((v-a)/(b-a));return v*v*(3-2*v)};
 const at=(deg,r)=>[Math.sin(deg*Math.PI/180)*r,-Math.cos(deg*Math.PI/180)*r]; // 0 = straight ahead of seat 0, positive = right
 // small seeded random and noise: an arena looks the same every time it is built
 let sd=1;const rnd=(a=1,b)=>{sd=(sd*16807)%2147483647;const v=(sd&0xffffff)/0x1000000;return b==null?v*a:a+v*(b-a)};
 const hs=(x,y)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
 const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(hs(i,j),hs(i+1,j),f),mix(hs(i,j+1),hs(i+1,j+1),f),g)};
 const fbm=(x,y,o=4)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*vn(x,y);x=x*2.03+7.1;y=y*2.03+3.3;a*=.5}return s};
 const ridge=(x,y,o=4)=>{let s=0,a=.55,w=1;for(let i=0;i<o;i++){const n=1-Math.abs(2*vn(x,y)-1);s+=a*n*n*w;w=sat(n*1.7);x=x*2.07+5.7;y=y*2.07+9.1;a*=.54}return s};

 // ---------- mesh builder: many shapes -> one geometry. Attributes: position, normal, colour, k (what it is made of, see SOLID) ----------
 const V=new THREE.Vector3(),M4=new THREE.Matrix4(),N3=new THREE.Matrix3(),Q=new THREE.Quaternion(),E=new THREE.Euler(),S=new THREE.Vector3(),PP=new THREE.Vector3(),cc=new THREE.Color();
 function B(){const P=[],N=[],C=[],K=[],I=[];const boxG=new THREE.BoxGeometry(1,1,1);
  const o={P,n:()=>P.length/3,
   geo(g,{p=[0,0,0],r=[0,0,0],s=1,c=0xffffff,k=0}){const b=P.length/3,gp=g.attributes.position,gn=g.attributes.normal,fn=typeof c==='function';if(!fn)cc.set(c);
    M4.compose(PP.set(...p),Q.setFromEuler(E.set(...r)),Array.isArray(s)?S.set(...s):S.setScalar(s));N3.getNormalMatrix(M4);
    for(let i=0;i<gp.count;i++){V.fromBufferAttribute(gp,i);if(fn)cc.setRGB(...c(V.x,V.y,V.z));V.applyMatrix4(M4);P.push(V.x,V.y,V.z);V.fromBufferAttribute(gn,i).applyMatrix3(N3).normalize();N.push(V.x,V.y,V.z);C.push(cc.r,cc.g,cc.b);K.push(k)}
    if(g.index)for(const i of g.index.array)I.push(b+i);else for(let i=0;i<gp.count;i++)I.push(b+i);return o},
   box(w,h,d,x,y,z,c,k=0,ry=0,rx=0,rz=0){return o.geo(boxG,{p:[x,y,z],r:[rx,ry,rz],s:[w,h,d],c,k})},
   // turned shape: rings [[radius, y], ...] with a smooth closed skin; bend(angle, t) -> factor on the radius
   tri(a,b2,c2,c,k=0){cc.set(c);const u=new THREE.Vector3(...b2).sub(V.set(...a)),n=new THREE.Vector3(...c2).sub(V).cross(u).normalize();for(const s of [1,-1]){const b=P.length/3;for(const p of [a,b2,c2]){P.push(...p);N.push(n.x*-s,n.y*-s,n.z*-s);C.push(cc.r,cc.g,cc.b);K.push(k)}I.push(...(s>0?[b,b+1,b+2]:[b,b+2,b+1]))}return o},
   lathe(rings,seg,opt={}){return o.geo(lathe(rings,seg,opt.bend),opt)},
   // straight bar between two points
   bar(a,b,w,c,k=0){V.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const l=V.length(),ry=Math.atan2(V.x,V.z),rx=-Math.asin(V.y/l);M4.compose(PP.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),Q.setFromEuler(E.set(rx,ry,0,'YXZ')),S.set(w,w,l));E.order='XYZ';
    const g=boxG,b0=P.length/3;cc.set(c);N3.getNormalMatrix(M4);for(let i=0;i<24;i++){V.fromBufferAttribute(g.attributes.position,i).applyMatrix4(M4);P.push(V.x,V.y,V.z);V.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(N3).normalize();N.push(V.x,V.y,V.z);C.push(cc.r,cc.g,cc.b);K.push(k)}for(const i of g.index.array)I.push(b0+i);return o},
   done(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('aK',new THREE.Float32BufferAttribute(K,1));g.setIndex(I);return g}};
  return o}
 function lathe(rings,seg,bend){const P=[],I=[],n=rings.length;for(let j=0;j<n;j++)for(let i=0;i<seg;i++){const a=i/seg*tau,r=rings[j][0]*(bend?bend(a,j/(n-1)):1);P.push(Math.cos(a)*r,rings[j][1],Math.sin(a)*r)}
  for(let j=0;j<n-1;j++)for(let i=0;i<seg;i++){const a=j*seg+i,b=j*seg+(i+1)%seg,c=a+seg,d=b+seg;I.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
 // lumpy ball (tree crowns, rocks, ice, asteroids): soft = keep the round normals
 function lump(detail,amt,seed,soft,flat){const g=new THREE.IcosahedronGeometry(1,detail),p=g.attributes.position;for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i).normalize();const n=fbm(V.x*1.9+V.z*1.3+seed,V.y*1.9-V.z*.9+seed*2,3)/.875;V.multiplyScalar(1+(n-.5)*2*amt);p.setXYZ(i,V.x,V.y,V.z)}
  if(soft){const m=g.attributes.normal;for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i).normalize();m.setXYZ(i,V.x,V.y,V.z)}}else if(flat)g.computeVertexNormals();else{ // weld, so the light runs smoothly over it
   const id=new Map(),I=[],P=[];for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*4e3)).join();if(!id.has(k)){id.set(k,P.length/3);P.push(p.getX(i),p.getY(i),p.getZ(i))}I.push(id.get(k))}
   const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.Float32BufferAttribute(P,3));h.setIndex(I);h.computeVertexNormals();return h}return g}

 // ---------- shared GLSL ----------
 const N3D=`float h31(vec3 p){p=fract(p*vec3(.1031,.1127,.0973));p+=dot(p,p.yzx+33.3);return fract((p.x+p.y)*p.z);}
  float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(0.,1.);return mix(mix(mix(h31(i),h31(i+o.yxx),f.x),mix(h31(i+o.xyx),h31(i+o.yyx),f.x),f.y),mix(mix(h31(i+o.xxy),h31(i+o.yxy),f.x),mix(h31(i+o.xyy),h31(i+o.yyy),f.x),f.y),f.z);}
  float f3(vec3 p){return .55*n3(p)+.28*n3(p*2.1+3.7)+.17*n3(p*4.3+9.1);}`;
 // The same noise read from a small picture. Windows unrolls every call of the sum above: with it one material took 4 s to build, and the page stood still.
 const N3T=N3D.replace(/float n3\(vec3 p\)\{.*\}\n/,'uniform highp sampler2D uN3;float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 r=textureLod(uN3,(mod(i.xy+vec2(37.,17.)*i.z,256.)+f.xy+.5)/256.,0.).rg;return mix(r.x,r.y,f.z);}\n');
 let n3Tex=null;const n3Pic=()=>{if(n3Tex)return n3Tex;const n=256,a=new Uint8Array(n*n),d=new Uint8Array(n*n*4);let q=20011;for(let i=0;i<n*n;i++){q=Math.imul(q^q>>>15,2246822519)+i|0;q^=q>>>13;a[i]=q>>>8&255}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;d[i]=a[y*n+x];d[i+1]=a[(y+17)%n*n+(x+37)%n];d[i+3]=255}
  n3Tex=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);n3Tex.wrapS=n3Tex.wrapT=THREE.RepeatWrapping;n3Tex.magFilter=n3Tex.minFilter=THREE.LinearFilter;n3Tex.needsUpdate=true;return n3Tex};
 const COMMON=(noise,n3)=>`uniform float uT,uDay,uDanger,uFP,uGy,uHazeK;uniform vec3 uSunW,uSunD2,uSunC,uAmbS,uAmbG,uHor,uTop,uVeil;uniform vec4 uAir;uniform vec3 uCamF,uHaze;${noise}${n3}
  vec3 skyAt(vec3 r){return mix(uHor,uTop,pow(clamp(r.y,0.,1.),.5));}
  // air between you and the landscape: thicker far away and low down, warm towards the sun
  vec3 air(vec3 c,vec3 w){vec3 v=w-cameraPosition;float d=length(v),f=1.-exp(-pow(d*uAir.x,1.35));f=max(f,(1.-exp(-d*uAir.y))*smoothstep(uGy+uAir.z,uGy,w.y));float s=pow(max(dot(v/d,uSunD2),0.),5.);
   c=mix(c,c*vec3(1.1,.66,.6),uDanger*.4);c=mix(c,uHaze*(.35+.65*uDay),.3*(1.-uFP));return mix(c,mix(uHor,uSunC,s*.35)*uAir.w,clamp(f*uHazeK,0.,1.));}
  vec3 lit(vec3 a,vec3 n,float wrap){float k=dot(n,uSunW);return a*(mix(uAmbG,uAmbS,.5+.5*n.y)+uSunC*smoothstep(-wrap,1.,k)*1.05);}
  // seen from above, tall things between the camera and the arena dissolve
  void veil(vec3 w){if(uFP<.5){float k=dot(w-cameraPosition,uCamF)/uVeil.x,a=max(smoothstep(.62,.86,k),step(w.y,uVeil.y));if(a<.99&&a<fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))+.01)discard;}}
  #define FADE(p,s) (1.-smoothstep(.25,.7,max(fwidth((p).x),fwidth((p).y))/(s)))
 `;
 // how instances move. +z of a model is forward.
 const PLACE={
  still:`vec3 place(vec3 p){return p;}vec3 turn(vec3 n){return n;}`,
  scatter:`attribute vec4 iP;attribute vec3 iQ;vec3 ry(vec3 p){float c=cos(iQ.x),s=sin(iQ.x);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
   vec3 place(vec3 p){p=ry(p*vec3(1.,iQ.y,1.))*iP.w+iP.xyz;p.xz+=vec2(sin(uT*.9+iP.x*.01),cos(uT*.7+iP.z*.01))*iP.w*.018*SWAY*max(0.,position.y+.4);return p;}vec3 turn(vec3 n){return ry(n/vec3(1.,iQ.y,1.));}`,
  // an ellipse: iP centre x,z and radii, iQ height, speed, phase, iR size, bob, bob speed, bank
  orbit:`attribute vec4 iP,iR;attribute vec3 iQ;mat3 fr;vec3 at_(){float a=iQ.z+uT*iQ.y;vec2 d=normalize(vec2(-sin(a)*iP.z,cos(a)*iP.w))*sign(iQ.y);float b=uT*iR.z+iQ.z*7.;float rl=iR.w+BOBR*sin(b);
    vec3 f=normalize(vec3(d.x,cos(b)*iR.y*iR.z*.006,d.y)),r=normalize(cross(vec3(0.,1.,0.),f)),u=cross(f,r);fr=mat3(r*cos(rl)+u*sin(rl),u*cos(rl)-r*sin(rl),f);return vec3(iP.x+cos(a)*iP.z,iQ.x+sin(b)*iR.y,iP.y+sin(a)*iP.w);}
   vec3 place(vec3 p){vec3 o=at_();if(aK>6.5&&aK<7.5)p.y+=abs(p.x)*.62*sin(uT*FLAP+iQ.z*31.)*(.55+.45*sin(uT*.7+iQ.z*13.));return o+fr*p*iR.x;}vec3 turn(vec3 n){return fr*n;}`,
  // a straight run, again and again: iP start + period, iQ way, iR size, phase, share of the period in flight, 1 = starts slowly
  line:`attribute vec4 iP,iR;attribute vec3 iQ;varying float vA;mat3 fr;vec3 place(vec3 p){float k=fract(uT/iP.w+iR.y)/iR.z;vA=smoothstep(0.,.12,k)*smoothstep(1.,.75,k);float s=k>1.?0.:iR.x;k=mix(k,k*k,iR.w);
    vec3 f=normalize(iQ),r=normalize(cross(abs(f.y)>.98?vec3(1.,0.,0.):vec3(0.,1.,0.),f));fr=mat3(r,cross(f,r),f);return iP.xyz+iQ*min(k,1.)+fr*p*s;}vec3 turn(vec3 n){return fr*n;}`};
 // what things are made of (k): 0 stone, earth, wood  1 lamp  2 glass tower  3 leaves  4 painted metal  5 sign  6 glass dome  7 wings  8 brick courses  9 snow and ice  10 windows in a plain wall  2.4 round glass tower
 const SOLID=LAMP=>`varying vec3 vW,vN,vC,vO;varying float vK;
  void main(){veil(vW);vec3 n=normalize(vN),v=cameraPosition-vW;float d=length(v);v/=d;vec3 a=vC,c;float al=1.,near_=1.-smoothstep(1500.,5200.,d);
   if(vK<.5){vec3 q=vO/26.;float m=f3(vO/120.),g=f3(q);n=normalize(n+(vec3(g,n3(q*1.7+5.),n3(q*1.7+11.))-.5)*.62*near_);a*=.72+.34*m+.28*g*near_;a*=.94+.06*sin(vO.y*.09+m*6.);c=lit(a,n,.15);}
   else if(vK<1.5){gl_FragColor=vec4(mix(air(a,vW),a,.6),${LAMP});return;}
   else if(vK<2.5||(vK>9.5&&vK<10.5)){vec2 t=normalize(vec2(-n.z,n.x)+1e-4),q=vec2(vK>2.2&&vK<2.5?atan(n.x,n.z)*115.:dot(vW.xz,t),vW.y);float sd=floor(vC.b*977.)+floor(dot(n.xz,vec2(3.1,7.7))*3.);bool gl=vK<2.5;vec2 s=gl?vec2(13.,19.):vec2(20.,27.);
     if(abs(n.y)>.6){c=lit(a*(.55+.3*f3(vO/40.)),n,.1);}
     else{vec2 id=floor(q/s),f=fract(q/s);float fd=FADE(q,17.),r=h31(vec3(id,sd)),w=gl?smoothstep(.04,.1,f.x)*smoothstep(.96,.9,f.x)*smoothstep(.12,.2,f.y)*smoothstep(.95,.88,f.y):smoothstep(.22,.28,f.x)*smoothstep(.78,.72,f.x)*smoothstep(.25,.32,f.y)*smoothstep(.8,.74,f.y);
      float st_=fract(sd*.377);if(gl&&st_>.4){w=st_>.7?smoothstep(.1,.18,f.y)*smoothstep(.8,.72,f.y)*(1.-.35*smoothstep(.9,.98,f.x)):smoothstep(.16,.26,f.x)*smoothstep(.9,.8,f.x)*(1.-.4*smoothstep(.88,.97,f.y));}w=mix(gl?.66:.26,w,fd);float grp=n3(vec3(floor(q.x/s.x/3.),id.y*.7,sd)),nt=1.-uDay,on=step(1.-(.06+.4*nt),r*.62+grp*.38+.1*nt);on=mix(.05+.3*nt,on,fd);
      vec3 rf=reflect(-v,n);float fr_=.18+.6*pow(1.-max(dot(n,v),0.),3.);vec3 g=mix(a*.32,skyAt(vec3(rf.x,abs(rf.y),rf.z)),gl?fr_+.16:.15);g+=uSunC*pow(max(dot(rf,uSunD2),0.),60.)*.7;
      vec3 lamp=mix(vec3(1.,.74,.42),vec3(.86,.9,1.),step(.72,fract(r*7.3)))*(.55+.45*fract(r*13.7));g=mix(g,lamp,on*(gl?.78:.85)*(.35+.65*nt));
      vec3 wall=lit(a*(.86+.2*n3(vec3(q/90.,sd))),n,.12);if(on*w*fd*nt>.5)al=${LAMP};c=mix(wall,g,w);
      c*=mix(.42,1.,smoothstep(uGy,uGy+900.,vW.y));}}
   else if(vK<3.5){float l=n3(vO/9.),m=f3(vO/34.),e=dot(n,v);if(e<.42*l*near_+.02)discard;vec3 q=vO/24.;n=normalize(n+(vec3(n3(q),n3(q+7.3),n3(q+13.1))-.5)*1.5+(vec3(l,m,n3(vO/9.+7.))-.5)*1.1*mix(.2,1.,near_));a*=(.5+.7*m)*(.78+.5*l);a=mix(a,a*vec3(1.35,1.2,.6),smoothstep(.55,.8,m)*.5);
     c=lit(a,n,.45)*(.42+.58*smoothstep(-.7,.7,vN.y));c+=a*uSunC*.55*pow(max(dot(-v,uSunD2),0.),4.);}
   else if(vK<4.5||(vK>6.5&&vK<7.5)){float p=n3(vO/14.);a*=.9+.16*p;c=lit(a,n,.35)+a*uAmbS*.22;vec3 hv=normalize(v+uSunW);c+=uSunC*pow(max(dot(n,hv),0.),40.)*.28+uTop*pow(1.-max(dot(n,v),0.),4.)*.35;}
   else if(vK<5.5){vec2 q=vec2(dot(vO.xz,normalize(vec2(-n.z,n.x)+1e-4)),vO.y)/9.;float g=step(.35,h31(vec3(floor(q*vec2(.5,1.)),3.)))*step(.3,fract(q.y))*step(.18,abs(fract(q.y*.143)-.5));c=a*mix(.3,1.,g)*(.55+.4*(1.-uDay));al=${LAMP};}
   else if(vK<6.5){vec3 rf=reflect(-v,n);float f=.12+.75*pow(1.-max(dot(n,v),0.),2.5);vec2 g=abs(fract(vec2(atan(vO.x,vO.z)*3.82,vO.y/38.))-.5);float s=smoothstep(.44,.47,max(g.x,g.y));c=mix(a*(.35+.5*(1.-uDay))+vec3(1.,.8,.5)*.22*smoothstep(0.,.9,1.-n.y),skyAt(vec3(rf.x,abs(rf.y),rf.z))+.05,f);c+=uSunC*pow(max(dot(rf,uSunD2),0.),90.);c=mix(c,lit(vec3(.6,.6,.62),n,.1),s);}
   else if(vK<8.5){float y=vO.y/15.,r=floor(y),fw=FADE(vec2(y),1.);vec2 t=vec2(dot(vO.xz,normalize(vec2(-n.z,n.x)+1e-4))/27.+.5*mod(r,2.)+.3*h31(vec3(r,1.,2.)),y);vec2 f=fract(t);float j=max(smoothstep(.93,.98,f.y),smoothstep(.95,.98,f.x)*.7)*fw,b=h31(vec3(floor(t),4.));float w=f3(vO/140.);
     a*=(.8+.34*w)*(1.+(b-.5)*.22*fw)*(1.-.42*j);n=normalize(n+vec3(0.,(.5-f.y)*.5*fw,0.)+(f3(vO/12.)-.45)*.25*near_);c=lit(a,n,.12);}
   else{float g=f3(vO/44.),h=n3(vO/11.);n=normalize(n+(vec3(g,h,n3(vO/19.+4.))-.5)*.5*mix(.5,1.,near_));float up=smoothstep(.35,.62,n.y+.25*g);a=mix(a*mix(vec3(.5,.74,.92),vec3(1.),g),vec3(.93,.96,1.),up);c=lit(a,n,.35);c+=vec3(.1,.28,.4)*(1.-up)*pow(1.-max(dot(n,v),0.),2.)*.6+uSunC*pow(max(dot(n,normalize(v+uSunW)),0.),50.)*.25*(1.-up);}
   gl_FragColor=vec4(air(c,vW),al);}`;

 function make(X){
  const {scene,room,PAL,LK,KIND,N,A,QL,LO,RED,LAMP,NOISE,SUNP,SUND,SH,sun,hemi,camera,col,renderer}=X;sd=77+KIND*991;
  const HI=QL==='high',DT=LO?.45:HI?1:.72,GY=[-640,-1500,-430,-250,-440,-92,-1500,-330][KIND];
  const N3G=renderer.capabilities.isWebGL2?N3T:N3D,U={uN3:{value:n3Pic()},uT:{value:0},uDay:{value:1},uDanger:{value:0},uFP:{value:0},uGy:{value:GY},uHazeK:{value:1},uStorm:{value:0},uBolt:{value:new THREE.Vector3()},uSunW:{value:new THREE.Vector3(0,1,0)},uSunD2:{value:new THREE.Vector3(0,1,0)},uSunC:{value:col(PAL.sun)},uAmbS:{value:col(PAL.hemiS)},uAmbG:{value:col(PAL.hemiG)},
   uHor:{value:col(PAL.hor)},uTop:{value:col(PAL.top)},uHaze:{value:col(PAL.haze??PAL.bg)},uVeil:{value:new THREE.Vector3(1500,GY+260,0)},uCamF:{value:new THREE.Vector3(0,0,-1)},uSh:{value:SH},uA:{value:A},uPx:{value:700},
   uAir:{value:new THREE.Vector4(...[[1/9500,1/5200,420,1],[1/9e6,1e-7,1,1],[1/12500,1/9000,300,1],[1/15000,1/9000,200,1],[1/9000,1/5200,420,.9],[1/15000,1/14000,90,1],[1/11500,1/5200,1050,.9],[1/9e6,1e-7,1,1]][KIND])}};
  const GL=COMMON(NOISE,N3G),life=[],TW=RED?.4:1; // reduced motion: the world moves slowly
  const attrs='attribute vec3 color;attribute float aK;varying vec3 vW,vN,vC,vO;varying float vK;uniform float uT;';
  const smat=(place='still',o={})=>new THREE.ShaderMaterial({uniforms:U,side:o.two?THREE.DoubleSide:THREE.FrontSide,extensions:{derivatives:true},
   vertexShader:`${attrs}\n#define SWAY ${(o.sway||0).toFixed(2)}\n#define FLAP ${(o.flap||7).toFixed(2)}\n#define BOBR ${(o.bobr||0).toFixed(3)}\n${PLACE[place]}\nvoid main(){vec3 w=place(position);vW=w;vN=turn(normal);vC=color${o.tint?'*iC':''};vK=aK;vO=${place==='still'?'w':place==='scatter'?'position*iP.w+iP.xyz*.37':'position*'+(o.tex||40).toFixed(1)};gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`.replace('uniform float uT;',o.tint?'uniform float uT;attribute vec3 iC;':'uniform float uT;'),fragmentShader:GL+SOLID(LAMP)});
  const add=(g,m,ro=0)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=ro;scene.add(o);return o};
  let still=null;const solid=(b,o)=>add(b.done(),o?.two?smat('still',o):(still??=smat('still')),2); // the arena first: it hides much of the world
  // instances: rows = [[iP x4],[iQ x3],[iR x4],[iC x3]]; lf = share of them that opt.world may take away
  function many(g,rows,place,o={}){const ig=new THREE.InstancedBufferGeometry();ig.index=g.index;for(const k in g.attributes)ig.setAttribute(k,g.attributes[k]);
   if(!g.attributes.color){const n=g.attributes.position.count,c=new Float32Array(n*3).fill(1),k=new Float32Array(n).fill(o.k||0);ig.setAttribute('color',new THREE.BufferAttribute(c,3));ig.setAttribute('aK',new THREE.BufferAttribute(k,1))}
   ['iP','iQ','iR','iC'].forEach((nm,j)=>{if(rows[0]?.[j])ig.setAttribute(nm,new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap(r=>r[j])),rows[0][j].length))});
   ig.instanceCount=rows.length;const m=add(ig,o.mat||smat(place,Object.assign({tint:!!rows[0]?.[3]},o)),o.ro??2);if(o.life)life.push([ig,rows.length,m]);return m}
  // light without a body: trails, beams, glows. uv.y fades along, uv.x across
  const glowMat=(place,o={})=>new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
   vertexShader:`attribute vec3 color;attribute float aK;varying vec3 vC,vW;varying vec2 vU;uniform float uT;\n#define SWAY 0.\n#define FLAP 1.\n#define BOBR 0.\n${PLACE[place]}\nvoid main(){vU=uv;vC=color;vec3 w=place(position);vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`${GL}varying vec3 vC,vW;varying vec2 vU;${place==='line'?'varying float vA;':''}void main(){veil(vW);float x=1.-abs(vU.x*2.-1.),a=x*x*(3.-2.*x)*pow(vU.y,${(o.pow||1.6).toFixed(2)})${place==='line'?'*vA':''}${o.night?'*(1.-uDay*.9)':''};gl_FragColor=vec4(vC*a*${(o.k||1).toFixed(2)},0.);gl_FragColor.a=1.;}`});
  // two crossed quads behind a model: bright at z = z0, gone at z = z0-len
  function trail(len,w,c,z0=0,w1=w){const g=new THREE.BufferGeometry(),p=[],u=[],cl=[],I=[];cc.set(c);for(let j=0;j<2;j++){const b=p.length/3;for(const [s,e] of [[-1,1],[1,1],[1,0],[-1,0]]){const q=s*(e?w:w1);p.push(j?0:q,j?q:0,z0-(e?0:len));u.push(s*.5+.5,e);cl.push(cc.r,cc.g,cc.b)}I.push(b,b+1,b+2,b,b+2,b+3)}
   g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.setAttribute('aK',new THREE.Float32BufferAttribute(new Array(p.length/3).fill(0),1));g.setIndex(I);return g}
  // fine particles, moved on the GPU. body sets: vec3 w (place), float s (size in world units), vC, vA
  function motes(n,body,o={}){n=Math.round(n*(LO?.4:HI?1.4:1));const r=new Float32Array(n*4),z=new Float32Array(n*3);for(let i=0;i<r.length;i++)r[i]=rnd();for(let i=0;i<n;i++)z[i*3+1]=i*.6180339887%1;
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(z,3));g.setAttribute('aR',new THREE.BufferAttribute(r,4));
   const m=new THREE.ShaderMaterial({uniforms:Object.assign({},U,o.u),transparent:true,depthWrite:false,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending,
    vertexShader:`attribute vec4 aR;uniform float uT,uPx,uDay,uDanger,uFP,uA;uniform vec3 uSunC,uAmbS,uHor,uTop;varying vec3 vC;varying float vA;varying float vR;${o.decl||''}float h1(float n){return fract(sin(n*12.9898)*43758.5453);}void main(){vec3 w;float s=2.;vA=1.;vR=aR.x;vC=vec3(1.);float idx=position.y;${body}
     ${o.free?'':'vA*=mix(.0,1.,smoothstep(640.,900.,length(w.xz)));'}vec4 q=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*q;float ps=s*uPx/max(1.,-q.z);vA*=smoothstep(60.,260.,-q.z)*min(1.,ps*ps/1.6);gl_PointSize=clamp(ps,1.25,${o.max||60}.);if(vA<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader:o.frag||`varying vec3 vC;varying float vA;varying float vR;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(vC${o.add?'*vA*(1.-r)*(1.-r),1.':',vA*(1.-r)*(1.-r*.4)'});}`});
   const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=o.ro??6;scene.add(p);life.push([g,n,p,1]);return p}
  // soft round puffs with a lit side: smoke, mist, spray clouds
  const PUFF=`varying vec3 vC;varying float vA;varying float vR;${NOISE}void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),n=fbm(q*1.7+vR*40.);float a=smoothstep(1.,.25,r+(n-.42)*.9);if(a<.01)discard;gl_FragColor=vec4(vC*(.72+.5*n-.22*q.y),a*vA);}`;

  // ---------- the lie of the land: one round mesh, fine near the arena and wide at the horizon ----------
  function land(H,frag,o={}){const R=Math.round((o.rings||66)*(LO?.6:1)),SG=Math.round((o.seg||360)*(LO?.5:HI?1:.75)),r0=o.r0||90,r1=o.r1||17000,P=[],I=[];
   for(let j=0;j<=R;j++){const r=r0*Math.pow(r1/r0,j/R);for(let i=0;i<SG;i++){const a=(i+(j&1)*.5)/SG*tau,x=Math.cos(a)*r,z=Math.sin(a)*r;P.push(x,H?H(x,z,r):GY,z)}}
   for(let j=0;j<R;j++)for(let i=0;i<SG;i++){const a=j*SG+i,b=j*SG+(i+1)%SG,c=a+SG,d=b+SG;if(j&1)I.push(a,d,c,a,b,d);else I.push(a,b,c,b,d,c)}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);if(o.wave)g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(P.length),3));else g.computeVertexNormals();
   const m=new THREE.ShaderMaterial({uniforms:U,extensions:{derivatives:true},vertexShader:`varying vec3 vW,vN;uniform float uT,uA;${o.wave||''}void main(){vec3 w=position;${o.wave?'w.y+=wave(w.xz);':''}vW=w;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`${GL}varying vec3 vW,vN;uniform vec2 uSh;uniform float uA,uNs;${o.wave||''}
    float shade(vec2 p){return smoothstep(uA*1.25,uA*.9,length(p-uSh));} // the arena's own shadow
    vec3 bump(vec3 n,vec2 p,float k){float a=vn(p)+.5*vn(p*2.3+4.),b=vn(p+vec2(.35,0.))+.5*vn((p+vec2(.35,0.))*2.3+4.),c=vn(p+vec2(0.,.35))+.5*vn((p+vec2(0.,.35))*2.3+4.);return normalize(n+vec3(a-b,0.,a-c)*k);}
    void main(){vec2 p=vW.xz;vec3 v=cameraPosition-vW;float d=length(v),near_=1.-smoothstep(900.,4200.,d),al=1.;v/=d;vec3 n=normalize(vN),c;${frag}
     gl_FragColor=vec4(air(c,vW),al);}`});
   const o2=add(g,m,3);return o2}

  // ---------- sky ----------
  const CL=[[.52,.5],[0,0],[.3,.46],[.3,.5],[.8,.4],[.62,.5],[.6,.46],[0,0]][KIND]; // clouds: how much, how strong
  const skyU={uDanger:U.uDanger,uFlash:{value:0},uT:U.uT,uDay:U.uDay,uTop:U.uTop,uHor:U.uHor,uBot:{value:col(PAL.bot)},uAcc:{value:col(PAL.a)},uSunC:U.uSunC,uSunD:U.uSunD2,uMoonD:{value:new THREE.Vector3(0,-1,0)},uNight:{value:0},uNeb:{value:null},uN3:U.uN3,uStorm:U.uStorm,uBolt:U.uBolt};
  const SKYK=[``,
   `if(LOWQ<.5)c+=textureCube(uNeb,vec3(-d.x,d.yz)).rgb;`,``,
   // glacier: slow northern lights
   `for(int i=0;i<AUR;i++){float k=float(i),x=q.x*(1.7+k*.7)+q.y*(1.3-k)*1.2+uT*.01*(1.+k*.4)+k*4.,w=y-.13-.085*k-.075*sin(x*2.1+uT*.03)-.03*sin(x*5.3+uT*.05);
     float ray=.5+.5*vn(vec2(x*30.+3.*sin(x*4.),uT*.12+k)),au=smoothstep(-.014,.02,w)*exp(-max(w,0.)*(7.-k*1.3))*smoothstep(.22,.6,vn(vec2(x*1.3,k*7.+uT*.02)));
     c+=mix(vec3(.12,.62,.42),vec3(.3,.2,.6),smoothstep(.02,.28,w))*au*ray*(.8-.16*k)*(1.2-uDay*.5);}`,
   `c+=vec3(.5,.17,.04)*exp(-abs(y)*11.)*(.85+.15*sin(uT*.5));`,``,
   `c+=uHor*.3*exp(-abs(y)*16.);`,``][KIND];
  const sky=new THREE.Mesh(new THREE.SphereGeometry(20000,32,16),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,transparent:true,blending:THREE.NoBlending,extensions:{derivatives:true},
   vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
   fragmentShader:`#define LOWQ ${LO?'1.':'0.'}\n#define AUR ${LO?1:3}\nuniform float uDanger,uFlash,uT,uDay,uNight;uniform vec3 uTop,uHor,uBot,uAcc,uSunC,uSunD,uMoonD;uniform samplerCube uNeb;varying vec3 vD;${NOISE}${KIND===5?'uniform float uStorm;uniform vec3 uBolt;'+STORM.NZ(renderer.capabilities.isWebGL2):''}
   float fb5(vec2 p){float s=0.,a=.5;for(int i=0;i<${LO?2:HI?5:4};i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
   void main(){vec3 d=normalize(vD);float y=d.y,al=1.,h=1.-abs(y);vec2 q=d.xz/max(length(d.xz),1e-4);
    vec3 c=y>0.?mix(uHor,uTop,1.-exp(-y*3.4)):mix(uHor,uBot,1.-exp(y*5.));float s=max(dot(d,uSunD),0.),lum=step(.0001,${KIND===1||KIND===7?'0.':'1.'});
    ${KIND===1||KIND===7?'':`c+=uSunC*(.2*pow(s,7.)*h*h+.22*pow(s,60.)+.35*pow(s,700.))*mix(.25,1.,uDay);`}
    ${SKYK}
    float sun_=${KIND===1||KIND===4?'0.':KIND===7?'smoothstep(.99978,.99987,s)':'smoothstep(.99935,.99955,s)'};${KIND===7?'c+=uSunC*(.55*pow(s,900.)+.12*pow(s,40.));':''}
    c=mix(c,mix(uSunC,vec3(1.),.6)*1.05,sun_);
    ${KIND===1||KIND===7||KIND===4?'':`{float m=dot(d,uMoonD);if(m>.997){vec3 o=(d-uMoonD*m)/.05;float r=length(o),f=1.-smoothstep(.97,1.,r);vec3 mc=vec3(.86,.89,.96)*(.7+.3*vn(o.xy*5.+o.z*4.))*(.55+.5*sqrt(max(0.,1.-r*r)));c=mix(c,mc,f*uNight);}c+=vec3(.3,.36,.5)*.2*pow(max(m,0.),160.)*uNight;}`}
    ${CL[0]?`if(y>-.01){float yy=y+.075;vec2 cp=d.xz/yy*${KIND===2?'vec2(.35,.9)':'vec2(.62,.86)'}+vec2(uT*.0045,uT*.002);float n=fb5(cp),cov=${(1-CL[0]).toFixed(2)};float den=smoothstep(cov*.62+.2,cov*.62+.34,n);
      if(den>.003){float n2=${LO?'n':'fb5(cp-uSunD.xz*.22)'};float li=clamp((n-n2)*3.2+.52,0.,1.);vec3 lo=mix(uHor*.72,uTop*.8+.12*uHor,.45)${KIND===4?'*vec3(.62,.5,.5)+vec3(.2,.06,.015)*exp(-y*6.)':''},hi=mix(uHor*1.1,uSunC,.62)*mix(.42,1.08,uDay)${KIND===4?'*vec3(.5,.36,.32)':''};hi+=uSunC*pow(s,8.)*.35;${KIND===6?'hi=mix(hi,vec3(1.,.56,.38),.45)*(.6+.55*uDay);':''}
       c=mix(c,mix(lo,hi,li),den*smoothstep(-.005,.1,y)*(1.-sun_*.4)*${(CL[1]*1.7).toFixed(2)});}}`:''}
    ${KIND===5?STORM.SKY:''}
    if(sun_>.5)al=${LAMP};
    c=mix(c,c*.6+vec3(.2,.03,.04),uDanger*.45*pow(h,2.));c+=uFlash*uAcc*pow(h,4.)*.2;gl_FragColor=vec4(c,al);}`}));
  sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
  // stars: fine points of different size and colour that twinkle a little
  let stars=null;const SN=PAL.stars||[0,0,.5,0,0,.4,0,0][KIND];
  if(SN){const n=LO?600:KIND===1||KIND===7?2600:1300,p=[],c=[],r=[];for(let i=0;i<n;i++){const u=KIND===1?rnd(-1,1):rnd(.03,1),a=rnd(tau),q=Math.sqrt(1-u*u),b=Math.pow(rnd(),5),t=rnd();p.push(Math.cos(a)*q*15000,u*15000,Math.sin(a)*q*15000);const k=.3+.7*b+.2*rnd();c.push(...(t<.14?[1,.8,.64]:t<.32?[.7,.82,1]:[1,.98,.95]).map(v=>v*k));r.push(1.1+2.2*b,rnd(6.28))}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('aS',new THREE.Float32BufferAttribute(r,2));
   stars=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:Object.assign({uAmt:{value:1}},U),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec3 color;attribute vec2 aS;uniform float uT,uPx,uAmt;varying vec3 vC;void main(){vC=color*uAmt*(.82+.18*sin(uT*1.3+aS.y));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99998;gl_PointSize=max(1.2,aS.x*uPx/760.);}`,
    fragmentShader:'varying vec3 vC;void main(){vec2 q=gl_PointCoord*2.-1.;gl_FragColor=vec4(vC*max(0.,1.-dot(q,q)),1.);}'}));stars.renderOrder=-9;stars.frustumCulled=false;scene.add(stars)}
  let neb=null;
  if(KIND===1&&!LO){ // the nebula is painted once into a cube map; afterwards it costs one read
   neb=new THREE.WebGLCubeRenderTarget(HI?1024:512,{magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter,generateMipmaps:false});
   const s2=new THREE.Scene(),m=new THREE.Mesh(new THREE.BoxGeometry(10,10,10),new THREE.ShaderMaterial({uniforms:{uN3:U.uN3},side:THREE.BackSide,depthTest:false,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vD;${N3G}float f6(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
     void main(){vec3 d=normalize(vD),w=vec3(f6(d*2.+3.),f6(d*2.+17.),f6(d*2.+31.))-.5;vec3 ax=normalize(vec3(-.28,.86,.42));float b=dot(d,ax)+.12;float band=exp(-b*b*7.);float n=f6(d*2.6+w*1.9),dk=f6(d*4.2+w*2.6+9.),m=f6(d*1.3+5.);
      vec3 c=mix(vec3(.10,.13,.42),vec3(.46,.17,.38),smoothstep(.36,.62,m));c=mix(c,vec3(.12,.42,.5),smoothstep(.5,.72,f6(d*1.8+40.))*.6);
      float e=smoothstep(.34,.86,n)*(.25+band*1.15);c*=e*1.35;c+=vec3(.95,.72,.52)*pow(max(0.,n-.38),2.)*band*2.2;c*=1.-.82*smoothstep(.44,.62,dk)*band;
      vec3 sp=d*190.;float st=h31(floor(sp)),r=length(fract(sp)-.5);c+=vec3(.7,.76,.9)*step(.986-.02*band,st)*smoothstep(.34,.05,r)*.55*(.4+band);gl_FragColor=vec4(c,1.);}`}));
   s2.add(m);const cam=new THREE.CubeCamera(.1,50,neb),rt=renderer.getRenderTarget();cam.update(renderer,s2);renderer.setRenderTarget(rt);m.geometry.dispose();m.material.dispose();skyU.uNeb.value=neb.texture}

  // ---------- planets: lit by the sun of the sky, with air around the edge ----------
  function planet(body,r,x,y,z,o={}){const u=Object.assign({uTilt:{value:o.tilt||0}},U),vs=`uniform float uTilt;varying vec3 vO,vN,vW;void main(){float c=cos(uTilt),s=sin(uTilt);vO=normalize(position);mat3 m=mat3(c,s,0.,-s,c,0.,0.,0.,1.);vN=m*vO;vec4 w=modelMatrix*vec4(m*position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
   const m=add(new THREE.SphereGeometry(r,LO?32:72,LO?20:44),new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:`uniform vec3 uSunD2;uniform float uT,uTilt;varying vec3 vO,vN,vW;${NOISE}${N3G}
    vec3 spin(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
    void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW),c,at_=vec3(.3),nightc=vec3(0.),uL=normalize(uSunD2+v*${KIND===7?'.95':'.2'});float k=dot(n,uL),spec=0.,sh=1.;${body}
     float day=smoothstep(-.16,.55,k),rim=pow(1.-max(dot(n,v),0.),2.6);c=c*(.035+1.05*day*sh)+nightc*(1.-smoothstep(-.2,.12,k));c+=vec3(1.,.9,.75)*spec*pow(max(dot(n,normalize(v+uSunD2)),0.),50.)*.5;c=mix(c,at_*(.1+1.1*smoothstep(-.35,.6,k)),rim*${(o.air??.7).toFixed(2)});gl_FragColor=vec4(c,1.);}`}),5);
   m.position.set(x,y,z);
   if(o.halo){const g=add(new THREE.SphereGeometry(r*1.09,48,28),new THREE.ShaderMaterial({uniforms:Object.assign({uC:{value:col(o.halo)}},u),side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:vs,fragmentShader:`uniform vec3 uSunD2,uC;varying vec3 vO,vN,vW;void main(){vec3 n=normalize(vN),v=normalize(vW-cameraPosition);float e=clamp(dot(n,v)/.4,0.,1.);gl_FragColor=vec4(uC*pow(e,2.6)*(.06+.94*smoothstep(-.3,.7,dot(n,uSunD2)))*.9,1.);}`}),5);g.position.copy(m.position)}
   return m}
  const G={A,N,GY,LO,HI,DT,RED,LAMP,U,GL,NOISE,scene,room,col,PAL,B,lathe,lump,at,rnd,vn,fbm,ridge,mix,ss,sat,smat,add,solid,many,glowMat,trail,motes,PUFF,land,planet,tick:[]};
  LANDS[KIND](G);
  const AD=ADS.make(G,KIND); // the flying ad

  // ---------- once per frame ----------
  // Sun: the key light of the arena keeps its side; in the sky the disc stands lower, where you can see it from your seat. Moon Base: both travel round once in 7 minutes.
  const AZ=[-46,-112,-44,-60,-60,-42,-34,-50][KIND],EL=[22,30,20,17,24,21,9,15][KIND]*Math.PI/180,moon=KIND===7,kr=Math.hypot(SUNP.x,SUNP.z),ky=SUNP.y,GYS=GY;
  const F=new THREE.Vector3(),ship=c=>c;
  function update(T,dt,o){U.uT.value=T*TW;U.uDay.value=o.day;U.uDanger.value=o.danger;U.uFP.value=o.fp?1:0;skyU.uFlash.value=o.flash;skyU.uNight.value=o.night;U.uHazeK.value=VFX.opt.haze??1;
   let az=AZ*Math.PI/180,el=EL;
   if(moon){az+=T*TW*tau/400;const x=Math.sin(az)*kr,z=-Math.cos(az)*kr;SUNP.set(x,ky,z)}
   else if(o.cyc!=null){el=mix(-.12,EL,ss(0,.55,o.cyc));az-=(1-o.cyc)*.5}
   SUND.copy(SUNP).normalize();sun.position.copy(SUNP);SH.set(-SUND.x/SUND.y*-GYS,-SUND.z/SUND.y*-GYS);
   U.uSunD2.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));
   const e2=Math.max(.42,el),aw=o.night>.5?1.5:az-(moon||KIND===1?.35:.95);U.uSunW.value.set(Math.sin(aw)*Math.cos(e2),Math.sin(e2),-Math.cos(aw)*Math.cos(e2)); // the land is lit from the side, so what faces you has shape; at night by the moon on the right
   skyU.uMoonD.value.set(.42,mix(-.1,.24,ss(.2,.7,o.night)),-.86).normalize();
   U.uSunC.value.copy(sun.color).multiplyScalar(moon||KIND===1?1:mix(.3,1,o.day)*(KIND===6?1.3:1.08));const am=KIND===1?.5:moon?.3:mix(.36,.62,o.day);U.uAmbS.value.copy(hemi.color).lerp(U.uTop.value,KIND===6?.42:.24).multiplyScalar(am*1.12);U.uAmbG.value.copy(hemi.groundColor).multiplyScalar(am*1.1);
   if(stars){stars.material.uniforms.uAmt.value=(PAL.stars===1?1:Math.max(PAL.stars||0,o.night*1.3)*SN*1.6)*(1+o.flash*.4);stars.rotation.y=T*TW*.0035;stars.visible=stars.material.uniforms.uAmt.value>.03}
   const w=VFX.opt.world??1;for(const l of life){const k=Math.min(1,w*(l[3]?.7:1))*(l[3]?o.thin??1:1),n=Math.round(l[1]*k);l[2].visible=n>0;if(l[3])l[0].setDrawRange(0,n);else l[0].instanceCount=n}
   for(const f of G.tick)f(T*TW,o);AD.tick(T*TW,o)}
  // after the camera of this frame is known
  function seen(cam){sky.position.copy(cam.position);if(stars)stars.position.copy(cam.position);cam.getWorldDirection(F);U.uCamF.value.copy(F);U.uVeil.value.x=Math.max(300,-cam.position.dot(F));U.uPx.value=pxH*cam.projectionMatrix.elements[5]*.5;AD.frame(cam)}
  return {U,skyU,GY,update,seen,fit:h=>{pxH=h},dispose(){neb?.dispose()}}}
 const LANDS=[];return {make,LANDS}})();
