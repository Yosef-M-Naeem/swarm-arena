// ===== FX: every particle, trail, ring, dome and weather streak in the arena. Fine, soft and calm; the balls are always drawn on top. =====
// GPU side: particles are stateless. A burst writes spawn data once into a ring buffer, the vertex shader works out drag, gravity, bounces
// on the curved floor, swirl, size and fade from the clock. Ribbons, floor decals and domes are small buffers rebuilt each frame without garbage.
// Coordinates of the public calls are engine coordinates: x, y = place on the floor, z = height above the floor. See plus/features/EVENTS.md.
const FX=(()=>{
const NZ=`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){return .5*n1(p)+.25*n1(p*2.03+7.1)+.125*n1(p*4.01+3.3)+.0625*n1(p*8.1+1.7);}`;
// ---------- sprite atlas, painted once by the GPU: 4 x 4 pictures of 256 px. R = density, G B = surface direction, A = hot core ----------
const SP={dot:0,spark:1,smoke:2,shard:6,flake:8,leaf:9,glint:10,bubble:11,ember:12,drop:13,paper:14,plus:15};
let ATL=null;
function atlas(R){
 if(ATL&&ATL.R===R)return ATL.t;
 const rt=new THREE.WebGLRenderTarget(1024,1024,{minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,depthBuffer:false});
 const m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 v;${NZ}
  float puff(vec2 p,float s){vec2 w=p*1.7+s*11.;w+=.55*vec2(fb(w*1.3+3.),fb(w*1.3+8.));float r=length(p),n=fb(w*1.6)*1.08;return clamp((n*1.5+.42)*(1.-smoothstep(.12,.93,r+.22*(n1(w*1.4)-.5)))-.06,0.,1.);}
  void main(){vec2 g=v*4.,c=floor(g),p=(fract(g)*2.-1.)*1.04;float id=c.x+c.y*4.,r=length(p),a=atan(p.y,p.x),d=0.,k=0.;vec2 n=vec2(0.);
   if(id<.5){d=.5*exp(-r*r*4.)+smoothstep(.56,.34,r);k=smoothstep(.5,.1,r);}
   else if(id<1.5){float x=p.x*.5+.5,w=.14+.36*x*x;d=exp(-p.y*p.y/(w*w))*smoothstep(0.,.75,x)*smoothstep(1.,.86,x);k=exp(-p.y*p.y/(w*w*.16))*smoothstep(.25,.9,x)*smoothstep(1.,.88,x);}
   else if(id<5.5){float s=id-1.,e=.035;d=puff(p,s);n=vec2(puff(p-vec2(e,0.),s)-puff(p+vec2(e,0.),s),puff(p-vec2(0.,e),s)-puff(p+vec2(0.,e),s))*3.2+p*.55;}
   else if(id<7.5){float s=id*3.7,m=-9.;for(int i=0;i<6;i++){float f=float(i),q=f*1.047+.7*(h1(vec2(s,f))-.5);m=max(m,dot(p,vec2(cos(q),sin(q)))-(.4+.42*h1(vec2(f,s))));}
    d=smoothstep(.015,-.015,m);float q=floor((a+s)/2.1);n=(vec2(h1(vec2(q,s)),h1(vec2(s,q+3.)))-.5)*1.5;k=.5*smoothstep(-.07,-.01,m);}
   else if(id<8.5){float t=mod(a+.5236,1.0472)-.5236;vec2 q=r*vec2(cos(t),abs(sin(t)));float l=q.y;l=min(l,min(abs(q.y-(q.x-.42)*1.2),abs(q.y-(q.x-.62)*1.2))*.64+step(q.x,.42)*9.+step(.24,q.y)*9.);
    d=smoothstep(.055,.02,l)*(1.-smoothstep(.82,.88,r))+.2*exp(-r*r*7.);k=smoothstep(.03,.0,l)*.7*(1.-smoothstep(.6,.88,r));}
   else if(id<9.5){float y=p.y/(.42*sqrt(max(0.,1.-p.x*p.x))*(1.-.35*p.x)+1e-3);d=smoothstep(1.,.86,abs(y))*step(abs(p.x),.9);n=vec2(.1,y*.8);k=0.;d*=1.-.35*smoothstep(.09,.0,abs(p.y))-.12*smoothstep(.2,.0,abs(fract((p.x+abs(p.y))*5.)-.5));}
   else if(id<10.5){float s=sqrt(abs(p.x))+sqrt(abs(p.y));d=smoothstep(1.,.42,s)+.3*exp(-r*r*14.);k=smoothstep(.62,.2,s);}
   else if(id<11.5){float w=abs(r-.78);d=smoothstep(.1,.0,w)*.75+.12*smoothstep(.8,.4,r)+smoothstep(.16,.05,length(p-vec2(-.34,.4)))*.8;k=smoothstep(.12,.0,length(p-vec2(-.34,.4)));}
   else if(id<12.5){float q=r+.16*(fb(p*3.+4.)-.5);d=.45*exp(-r*r*4.)+smoothstep(.5,.34,q);k=smoothstep(.36,.1,q);}
   else if(id<13.5){d=smoothstep(.6,.54,r);n=p*1.5;k=smoothstep(.16,.02,length(p-vec2(-.2,.24)))+.4*smoothstep(.46,.56,r);}
   else if(id<14.5){vec2 q=abs(p)-vec2(.62,.36);d=smoothstep(.09,.05,length(max(q,0.)));n=vec2(p.x*.5,p.y);}
   else{vec2 q=abs(p);if(q.y>q.x)q=q.yx;q-=vec2(.6,.18);float e=length(max(q,0.))+min(max(q.x,q.y),0.);d=smoothstep(.1,.04,e)+.25*exp(-r*r*5.);k=smoothstep(.0,-.1,e);}
   d*=1.-smoothstep(.93,1.,max(abs(p.x),abs(p.y)));gl_FragColor=vec4(clamp(d,0.,1.),clamp(n,-1.,1.)*.5+.5,clamp(k,0.,1.));}`});
 const s=new THREE.Scene(),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m),c=new THREE.OrthographicCamera(-1,1,1,-1,0,1);q.frustumCulled=false;s.add(q);
 const was=R.getRenderTarget();R.setRenderTarget(rt);R.render(s,c);R.setRenderTarget(was);m.dispose();q.geometry.dispose();rt.texture.anisotropy=2;ATL={R,t:rt.texture,rt};return ATL.t}
// premultiplied colour: one draw call can mix glowing and solid things. The alpha of the picture (the lamp mark) is left alone.
const MIX={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor};
const tau=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,rnd=Math.random;

// ---------- burst recipes: n, speed, up, size at start, size at end, life, picture, alpha, glow, drag, gravity, stretch (s), swirl ----------
const KINDS={
 spark:[22,270,150,1.7,.6,.5,1,1,1,1.15,430,.03,0],   // hot metal, bounces
 fine:[18,150,100,1.5,.5,.75,0,.95,1,1.3,220,0,4],       // tiny glowing specks
 glow:[1,0,0,16,26,.22,0,.5,1,1,0,0,0],                 // one soft flash
 glint:[6,60,70,5,.8,.8,10,.9,1,1.5,60,0,2],            // slow little stars
 ember:[14,80,110,2,.7,1.5,12,1,1,1.1,-26,0,16],      // rising, drifting
 fire:[12,90,46,12,30,.75,3,.85,.8,3.4,-60,0,5],         // rolling flame that turns to smoke
 smoke:[9,42,30,10,34,1.7,2,.34,0,2.2,-14,0,9],
 dust:[10,80,18,4,17,.8,4,.3,0,3.4,-4,0,3],
 shard:[9,210,190,2.8,2.2,1.15,6,1,0,.8,520,0,0],        // solid chips, bounce and roll
 ice:[12,190,180,2.8,1.6,1,7,.95,.25,.9,480,0,0],
 snow:[14,80,60,2.2,1.2,1.4,8,.9,.4,2.4,50,0,10],
 drop:[14,130,170,1.5,.9,.7,13,.85,.2,1.2,520,.012,0],
 leaf:[7,60,90,4,3.6,1.8,9,1,0,1.9,60,0,14],
 paper:[26,170,330,2.6,2.4,2.6,14,1,0,1.5,150,0,18],
 heal:[8,34,90,3,1.4,1,15,.9,.6,1.4,-20,0,5],
 bubble:[8,40,60,2.6,3.4,1,11,.7,.4,2,-30,0,7]};
const FIRE=new Set(['fire']);
let I=null;const own=f=>(...a)=>I?I[f](...a):undefined;

function make(o){
 const {world,renderer:R,PC,PAL,KIND,N,A,RIM,PY,BOWL,fl,toW,wl,QL,RED,sun}=o,Q=QL==='low'?.35:QL==='med'?.65:1;
 const day=[1,0,1,.45,0,1,.2,0][KIND]; // bright places: glow is drawn a little more solid so it still shows
 const U={uT:{value:0},uAtl:{value:atlas(R)},uPx:{value:700},uSz:{value:1},uEye:{value:new THREE.Vector3()},uWell:{value:new THREE.Vector4()},uSun:{value:new THREE.Vector3(0,1,0)},uLit:{value:new THREE.Color(1,1,1)},uAmb:{value:new THREE.Color(.5,.5,.5)},uAd:{value:1-.42*day},uFp:{value:0}};
 const FLG=`uniform vec4 uWell;float side(vec2 p){float th=${(tau/N).toFixed(6)},s=floor(atan(-p.x,p.y)/th+.5)*th;return -p.x*sin(s)+p.y*cos(s);}
  float fl(vec2 p){float c=clamp((side(p)-${(A-RIM).toFixed(1)})/${RIM.toFixed(1)},0.,1.);vec2 q=p-uWell.xy;return 34.*c*c-uWell.z*exp(-dot(q,q)/uWell.w);}`;
 // size on screen: never thinner than a pixel (it fades instead of flickering), never a big blob in your face
 const PXG=`uniform float uPx,uSz,uFp;float fit(inout float s,float z){float px=s*uPx/z,a=1.;if(px<.8){a=px/.8;a*=a;s*=.8/px;}a*=1.-smoothstep(.1,.3,s/z);return a*smoothstep(mix(6.,24.,uFp),mix(20.,95.,uFp),z);}`;
 const mesh=(g,m,ord,parent=world)=>{const x=new THREE.Mesh(g,m);x.frustumCulled=false;x.renderOrder=ord;parent.add(x);return x};
 const mat=(vs,fs,u,x)=>new THREE.ShaderMaterial(Object.assign({uniforms:u?Object.assign({},U,u):U,vertexShader:vs,fragmentShader:fs,extensions:{derivatives:true}},MIX,x));
 const quadG=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);return g};
 // ---- picture of one sprite: used by the particles, the magnet dust and the weather
 const SPF=`uniform sampler2D uAtl;uniform vec3 uSun,uLit,uAmb;uniform float uAd;varying vec2 vQ,vR;varying vec4 vC,vM;varying float vH;
  void main(){float sp=vM.z,k=vM.y;vec2 q=vQ;vec4 s=texture2D(uAtl,(vec2(mod(sp,4.),floor(sp/4.))+clamp(q*.5+.5,.01,.99))*.25);float a=s.r,ad=vM.x;vec3 c=vC.rgb;
   if(sp>1.5&&sp<5.5)a=smoothstep(k*.62,k*.62+.5,s.r*(.7+.5*s.r))*smoothstep(-1.5,vM.w,vH);
   if(sp>1.5&&sp<7.5||sp>8.5&&sp<9.5||sp>12.5&&sp<14.5){vec2 n=s.gb*2.-1.;n=vec2(vR.x*n.x-vR.y*n.y,vR.y*n.x+vR.x*n.y);vec3 nn=vec3(n,sqrt(max(.08,1.-dot(n,n))));float l=dot(nn,uSun);
    vec3 L=uAmb+uLit*(sp<5.5?.5+.5*l:max(l,0.)*.95+.12);c=mix(c*L,c,ad*.8);if(sp>5.5)c+=(uLit*.5+.2)*s.a*.6;}
   else c=mix(c,vec3(1.),s.a*.82*(1.-k*.7));
   a*=vC.a;if(a<.003)discard;gl_FragColor=vec4(c*a,a*(1.-ad*uAd));}`;
 // ---------- 1. particles ----------
 const PN=QL==='high'?4096:QL==='med'?2048:1024,ST=20,pd=new Float32Array(PN*ST),pb=new THREE.InstancedInterleavedBuffer(pd,ST,1).setUsage(THREE.DynamicDrawUsage),pg=quadG();
 for(let i=0;i<5;i++)pg.setAttribute('a'+i,new THREE.InterleavedBufferAttribute(pb,4,i*4));for(let i=0;i<PN;i++)pd[i*ST+3]=-99;
 const partM=mesh(pg,mat(`attribute vec4 a0,a1,a2,a3,a4;uniform float uT;varying vec2 vQ,vR;varying vec4 vC,vM;varying float vH;${FLG}${PXG}
  void main(){float t=uT-a0.w,life=a1.w;gl_Position=vec4(2.,2.,2.,1.);vQ=position.xy;if(t<0.||t>=life)return;
   float k=t/life,dr=a4.x,g=a4.y,e=(1.-exp(-dr*t))/max(dr,.01),sd=fract(a0.w*7.31+dot(a1.xyz,vec3(.137,.291,.173))+a0.x*.317),sp=a3.z,s=mix(a3.x,a3.y,sp>1.5&&sp<5.5?sqrt(k):k*k)*uSz;
   vec3 p=a0.xyz,v=vec3(a1.xz*exp(-dr*t),0.).xzy;p.xz+=a1.xz*e;
   if(g>0.){float h=max(0.,a0.y-fl(a0.xz)),vy=a1.y,q=t,y=0.;for(int i=0;i<3;i++){if(q<0.)break;float th=(vy+sqrt(max(0.,vy*vy+2.*g*h)))/g;if(q<th){y=h+vy*q-.5*g*q*q;v.y=vy-g*q;q=-1.;}else{q-=th;vy=abs(vy-g*th)*.4;h=0.;}}p.y=fl(p.xz)+y+s*.35;}
   else{p.y+=a1.y*e-.5*g*t*t;v.y=a1.y*exp(-dr*t)-g*t;}
   float w=a4.w*min(1.,k*2.);p+=w*vec3(sin(t*2.3+sd*40.),.6*sin(t*1.9+sd*71.),cos(t*2.1+sd*57.));
   float al=a3.w*(sp>1.5&&sp<5.5?smoothstep(0.,.08,k)*(1.-smoothstep(.45,1.,k)):1.-k*k*k);al*=1.-smoothstep(${(A+48).toFixed(1)},${(A+90).toFixed(1)},side(p.xz)); // nothing hangs in the air beyond the wall
   vec4 c=viewMatrix*modelMatrix*vec4(p,1.);float z=-c.z;if(z<4.)return;al*=fit(s,z);if(al<.004)return;
   vec2 q=position.xy,ax=vec2(1.,0.);float sx=s,sy=s;
   if(a4.z>0.){vec3 d=mat3(viewMatrix)*mat3(modelMatrix)*v*a4.z;vec2 m=d.xy+c.xy*d.z/z;float l=length(m);ax=l>.001?m/l:ax;sx=s*1.6+l;sy=s*1.5;}
   else{float r=sd*6.2832+t*(sd-.5)*(sp>5.5&&sp<7.5||sp>13.5&&sp<14.5||sp>8.5&&sp<9.5?17.:sp>7.5&&sp<8.5?3.:1.4)*step(1.5,sp)*(sp>9.5&&sp<10.5||sp>14.5?0.:1.);if(sp>9.5&&sp<10.5||sp>14.5)r=0.;ax=vec2(cos(r),sin(r));if(sp>13.5&&sp<14.5||sp>8.5&&sp<9.5)sy*=.18+.82*abs(cos(t*(5.+6.*sd)+sd*9.));}
   c.xy+=ax*q.x*sx+vec2(-ax.y,ax.x)*q.y*sy;gl_Position=projectionMatrix*c;vR=ax;
   vec3 col=a2.rgb;float ad=a2.w;if(ad>1.5){float h=k+.12*(sd-.5);col=mix(mix(vec3(1.,.93,.7),vec3(1.,.52,.16),smoothstep(0.,.22,h)),mix(vec3(.5,.16,.06),a2.rgb,smoothstep(.34,.6,h)),smoothstep(.2,.45,h));ad=.6*(1.-smoothstep(.12,.45,h));} // fire: white hot, orange, then smoke
   else if(sp>5.5&&sp<7.5)col*=.8+.4*sd;
   vC=vec4(col,al);vM=vec4(ad,k,sp,s*.55);vH=p.y+ax.y*q.x*sx+ax.x*q.y*sy-fl(p.xz);}`,SPF),-.5);partM.visible=false;
 let pi=0,lo=PN,hi=-1,pTop=0,T=0,amt=1,amtB=1;const dead=i=>pd[i*ST+3]+pd[i*ST+7]<=T; // pTop = places in use: only those are drawn; amtB = amount for the big moments
 // the only thing a particle ever costs the CPU: 20 numbers, written once
 function emit(x,y,z,vx,vy,vz,life,r,g,b,add,s0,s1,spr,al,drag,grav,str,tur){
  if(pi<pTop&&pTop<PN&&!dead(pi))pi=pTop;const i=pi,k=i*ST;pd[k]=x;pd[k+1]=y;pd[k+2]=z;pd[k+3]=T;pd[k+4]=vx;pd[k+5]=vy;pd[k+6]=vz;pd[k+7]=life;pd[k+8]=r;pd[k+9]=g;pd[k+10]=b;pd[k+11]=add;pd[k+12]=s0;pd[k+13]=s1;pd[k+14]=spr;pd[k+15]=al;pd[k+16]=drag;pd[k+17]=grav;pd[k+18]=str;pd[k+19]=RED?tur*.3:tur;
  if(i<lo)lo=i;if(i>hi)hi=i;if(i>=pTop)pTop=i+1;if(++pi>=PN)pi=0}
 const tc=new THREE.Color(),cA=[1,1,1],cB=[1,1,1],setC=(q,c)=>{if(c==null)return;if(c.isColor)tc.copy(c);else tc.set(c);q[0]=tc.r;q[1]=tc.g;q[2]=tc.b};
 // how many of n to spawn now: scaled by the settings, the left-over fraction decided by chance
 const cnt=n=>{n*=amt;const k=Math.floor(n);return k+(rnd()<n-k?1:0)};
 const NO={};let glows=0;
 function burst(kind,x,y,z=8,o=NO){
  if(kind==='glow'){if(glows>7)return;glows++} // soft flashes are the biggest see-through spots: only a few at once
  const K=KINDS[kind]||KINDS.spark,n=Math.min(400,o.n===1?(amt>.05?1:0):Math.max(amt>.05?1:0,cnt(o.n??K[0]))),sp=o.speed??K[1],up=o.up??K[2],sz=o.size??1,lf=(o.life??1)*K[5],add=FIRE.has(kind)?2:o.glow??K[8],pic=o.pic!=null?SP[o.pic]??o.pic:K[6],al=o.alpha??K[7],sw=(o.swirl??1)*K[12],drag=o.drag??K[9],gr=o.grav??K[10];
  setC(cA,o.col??0xffffff);if(o.col2!=null)setC(cB,o.col2);else{cB[0]=cA[0];cB[1]=cA[1];cB[2]=cA[2]}
  const h0=fl(x,y)+z,da=o.dir,wd=o.spread??tau,rr=o.r||0,ring=o.ring,vx0=o.vx||0,vy0=o.vy||0;
  for(let j=0;j<n;j++){
   const a=da==null?rnd()*tau:da+(rnd()+rnd()-1)*wd*.5,q=.3+.7*rnd(),v=sp*(ring?.9+.2*rnd():q*q+.12),m=rnd(),c1=Math.cos(a),s1=Math.sin(a),ro=ring?rr:rr*Math.sqrt(rnd()),oa=ring?a:rnd()*tau,s=sz*(.65+.7*rnd());
   emit(x+Math.cos(oa)*ro,h0+(o.h?rnd()*o.h:0),y+Math.sin(oa)*ro,c1*v+vx0,up*(.35+.9*rnd()),s1*v+vy0,lf*(.6+.75*rnd()),cA[0]+(cB[0]-cA[0])*m,cA[1]+(cB[1]-cA[1])*m,cA[2]+(cB[2]-cA[2])*m,add,K[3]*s,K[4]*s,pic===2||pic===3||pic===4?2+(rnd()*4|0):pic===6||pic===7?6+(rnd()*2|0):pic,al,drag,gr,o.stretch??K[11],sw)}}
 // ---------- 2. floor decals: shock rings, scorch, frost, webs, magnet field, hazards ... draped over the curved floor ----------
 const DN=80,DS=16,dd=new Float32Array(DN*DS),db=new THREE.InstancedInterleavedBuffer(dd,DS,1).setUsage(THREE.DynamicDrawUsage),dg=new THREE.InstancedBufferGeometry();
 {const sg=QL==='low'?40:72,rn=6,P=[],X=[];for(let j=0;j<=rn;j++)for(let i=0;i<=sg;i++)P.push(i/sg,j/rn,0);for(let j=0;j<rn;j++)for(let i=0;i<sg;i++){const a=j*(sg+1)+i,b=a+1,c=a+sg+1;X.push(a,b,c,b,c+1,c)}
  dg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));dg.setIndex(X);for(let i=0;i<4;i++)dg.setAttribute('d'+i,new THREE.InterleavedBufferAttribute(db,4,i*4))}
 const DK={ring:1,soft:2,scorch:3,web:4,field:5,arc:6,frost:7,hazard:8,pick:9,mark:10,pool:11};
 const decM=mesh(dg,mat(`attribute vec4 d0,d1,d2,d3;varying vec2 vL;varying vec4 vD,vC,vA;varying vec2 vRr;varying float vZ,vS_;${FLG}
  void main(){float a=position.x*6.283185,r=mix(d0.z,d0.w,position.y);vL=vec2(cos(a),sin(a))*r;vec2 p=d0.xy+vL;vD=d1;vC=d2;vA=d3;vRr=d0.zw;vS_=d3.x>=0.?side(p):0.;vec4 w=modelMatrix*vec4(p.x,(d3.x>=0.?fl(p)+d3.x:-d3.x),p.y,1.);vec4 c=viewMatrix*w;vZ=-c.z;c.xyz*=1.-min(.004,2./max(20.,vZ));gl_Position=projectionMatrix*c;}`,
  `uniform float uT,uAd,uFp;varying vec2 vL;varying vec4 vD,vC,vA;varying vec2 vRr;varying float vZ,vS_;${NZ}
  float ln(float d,float w,float f){return (1.-smoothstep(w,w+f*1.4,abs(d)))*min(1.,(w*2.+f)/(f*2.));}
  void main(){float kd=vD.x,k=vD.y,p=vD.z,al=vD.w,r=length(vL),a=atan(vL.y,vL.x),R=vRr.y,x=(r-vRr.x)/max(.01,R-vRr.x),fr=max(fwidth(r),.05),q=r/R,o=0.,ad=vC.w,e=1.-smoothstep(.97,1.,q);vec3 c=vC.rgb;
   if(kd<1.5){float ca=cos(a),sa=sin(a),s=n1(vec2(ca,sa)*13.+p)*.6+n1(vec2(ca,sa)*37.+p*3.)*.4,f=R-3.5-p*1.2;
    o=ln(r-f,.8+p*.6,fr)*.95+pow(max(0.,x),4.)*step(r,f+1.)*(.2+.5*s)+.3*exp(-abs(r-f)*.16);c=mix(c,vec3(1.),ln(r-f,.5,fr)*.55);o*=pow(1.-k,1.4);o*=smoothstep(0.,.1,x);}
   else if(kd<2.5){o=exp(-pow((x-.5)*3.6,2.));c=mix(c,vec3(1.),.35*pow(o,6.));}
   else if(kd<3.5){vec2 v=vL/R;float n=fb(v*3.4+p*9.),ry=n1(vec2(a*5.+p*7.,q*1.4)),m=1.-smoothstep(.2,.98,q+.5*(n-.42)-.24*(ry-.5));float hot=pow(max(0.,1.-abs(2.*fb(v*5.+p*4.)-.94)*3.6),3.)*exp(-k*7.)*smoothstep(.95,.1,q);
    c=mix(vec3(.05,.038,.03),vec3(1.,.42,.12),hot);o=m*(.75+.25*n);ad=hot*.7;o=max(o,hot);}
   else if(kd<4.5){float ns=11.,sf=a/6.2831853*ns+.18*sin(a*3.+p*5.),s=fract(sf)-.5,id=floor(sf),br=1.+.05*sin(id*7.+p);float w=.42+.25*vA.z,sag=r/(1.-.2*(1.-4.*s*s))*br,g=sag/(R*.125)+.12*sin(id*3.7+p);
    float sp=ln((abs(s)-.5)*r*6.2831853/ns,w,fr),t=abs(fract(g)-.5)*R*.125,th=ln(R*.0625-t,w*.72,fr)*step(1.,g)*step(sag,R*.98);float dew=step(.9,h1(vec2(id,floor(g+.5))))*smoothstep(3.2,.0,length(vec2(s*r*.57,R*.0625-t)));
    o=max(max(sp,th)*.86,dew)*e;o*=.75+.35*n1(vL*.12+p);c=mix(c,vec3(1.),dew*.8);o*=1.+.25*sin(uT*3.+r*.1)*vA.z;c+=vec3(.5,.2,.1)*vA.z*.4;}
   else if(kd<5.5){float c1=vA.z,pu=p,th=a-vA.y,st=abs(sin(th)),C=r/max(st*st,.0004),L=log2(C)*2.6;float f=fwidth(L),ld=abs(fract(L)-.5)/max(f,.001);
    float fld=pu>.5?0.:(1.-smoothstep(.5,1.5,ld))*min(1.,.9/max(f*2.,.001))*(.35+.65*smoothstep(.2,1.,sin(th*5.-uT*3.+floor(L)*2.1)))*smoothstep(.98,.55,q)*smoothstep(.12,.3,q);
    float wv=pu>.5?0.:pow(.5+.5*sin(r*.2+uT*7.),14.)*.12*q;
    float rm=ln(r-R+2.5,.55,fr),ar=step(fract((a-vA.y)/6.2831853+.5),c1);
    float gl=exp(-(R-r)*.09)*.2;if(pu>.5){float sp=fract((a*3./6.2831853)+q*1.3-uT*.35);gl=exp(-(R-r)*.05)*.16*c1+pow(sp,7.)*.22*c1*smoothstep(1.,.4,q)*smoothstep(.1,.4,q);}
    o=rm*(.4+.5*ar)+ln(r-R+6.5,1.,fr)*ar*.9+gl+fld*.46+wv;o*=e;c=mix(c,vec3(1.),rm*.25+ar*ln(r-R+6.5,1.,fr)*.35);}
   else if(kd<6.5){float u=fract((a-vA.y)/6.2831853+1.),m=.5*(vRr.x+R),w=.5*(R-vRr.x)-1.6,b=1.-smoothstep(w,w+fr*1.4,abs(r-m)),on=1.-smoothstep(p-.002,p+.002,u),tk=smoothstep(.0,.05,abs(fract(u*40.)-.5)-.03);
    float hd=exp(-abs(u-p)*260.)*step(.004,p)*step(p,.996);vec3 bg=vec3(.03,.035,.05);c=mix(bg,c*(.62+.38*vA.z)+hd*.5,max(on,hd));o=b*mix(.42,.95,max(on,hd))*(.55+.45*tk);o+=exp(-max(0.,abs(r-m)-w)*.55)*on*.2*(1.-b);ad*=on;}
   else if(kd<7.5){vec2 v=vL/R;float n=fb(v*4.+p*9.),m=1.-smoothstep(.3,1.,q+.55*(n-.45));vec2 g=vL*.06+p*3.;float vr=pow(max(0.,1.-abs(2.*fb(g+.5*fb(g*2.))-.95)*3.2),2.);float sp=pow(h1(floor(vL*.9)),40.);o=m*(.34+.6*vr+.6*sp);c=mix(c,vec3(1.),vr*.6+sp);}
   else if(kd<8.5){float b=ln(r-R+1.5,.7,fr),t=vA.y;vec2 v=vL*.03+t;
    if(p<.5){float g=0.;for(int i=0;i<2;i++){float f=float(i),w=a*(3.+f*2.)+sin(r*.07+f*2.+t)*1.3+f*1.7,s=abs(fract(w/6.2831853)-.5)*r*6.2831853/(3.+f*2.);g=max(g,ln(s,1.5-.5*f,fr)*smoothstep(1.02,.7,q));}float lf=step(.62,h1(floor(vL/7.)+t))*smoothstep(.42,.3,length((fract(vL/7.)-.5)*vec2(1.,1.5)));o=max(g,lf*.85*smoothstep(1.,.8,q))*.95+.14*e;c*=.75+.5*n1(vL*.3);b*=.7;}
    else if(p<1.5){float s=sin(r*.42+uT*2.2+2.6*n1(v*3.)+a);c=mix(c*.6,c*1.18,smoothstep(-.8,.9,s));c*=mix(.42,1.,smoothstep(0.,.5,q));o=.8*smoothstep(1.,.82,q);}
    else if(p<2.5){float s=fract(a/6.2831853*3.+log(q+.05)*.9-uT*1.1);o=(pow(s,3.)*.6+.12)*smoothstep(1.,.6,q)*(.6+.6*n1(v*5.));}
    else if(p<3.5){float s=pow(max(0.,1.-abs(2.*fb(vL*.045+t)-.95)*4.),2.);o=(.36+.5*s+.25*smoothstep(.55,.75,n1(vec2(vL.x+vL.y,vL.x-vL.y)*vec2(.02,.16))))*smoothstep(1.,.86,q);c=mix(c,vec3(1.),s*.6);}
    else{float s=fract(a/6.2831853*2.+log(q+.04)*1.3-uT*.45),d=smoothstep(.34,.08,q);o=pow(s,4.)*.75*smoothstep(1.,.5,q)+d*.85;c=mix(c,vec3(.03,.02,.06),d);ad*=1.-d;}
    o=max(o,b*.75);}
   else if(kd<9.5){float g=ln(r-R*.86,.8,fr)*smoothstep(.12,.16,abs(fract(a/6.2831853*3.+uT*.18)-.5)),h=exp(-q*q*4.5)*.5;o=(g*.85+h)*e;c=mix(c,vec3(1.),g*.3);}
   else if(kd<10.5){float g=ln(r-R*.8,.9,fr),t=ln(min(abs(vL.x),abs(vL.y)),.8,fr)*step(.6,q);o=max(g,t)*e*.9+exp(-q*q*6.)*.25;}
   else o=exp(-q*q*4.)*e;
   o*=al*(1.-smoothstep(${(A-6).toFixed(1)},${(A+8).toFixed(1)},vS_));if(uFp>.5)o*=smoothstep(26.,70.,vZ);if(o<.004)discard;o=min(o,1.);gl_FragColor=vec4(c*o,o*(1.-ad*uAd));}`,null,{side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),-3);
 let dn=0;
 function dec(kd,x,z,r0,r1,k,p,al,c,add,yo=1.4,ang=0,q1=0,q2=0){if(dn>=DN||al<.004||r1<.5)return;const i=dn++*DS;dd[i]=x;dd[i+1]=z;dd[i+2]=r0;dd[i+3]=r1;dd[i+4]=kd;dd[i+5]=k;dd[i+6]=p;dd[i+7]=al;dd[i+8]=c.r;dd[i+9]=c.g;dd[i+10]=c.b;dd[i+11]=add;dd[i+12]=yo;dd[i+13]=ang;dd[i+14]=q1;dd[i+15]=q2}
 const slot=n=>Array.from({length:n},()=>({k:0,x:0,y:0,r:0,t:9,d:0,al:1,w:1,p:0,z:1.4,c:new THREE.Color()}));
 const rings=slot(20),marks=slot(12);let ri=0,mi=0;
 const put=(L,i,k,x,y,r,d,al,c,w,z)=>{const s=L[i];s.k=k;s.x=x;s.y=y;s.r=r;s.t=0;s.d=d;s.al=al;s.w=w;s.z=z;s.p=rnd();if(c&&c.isColor)s.c.copy(c);else s.c.set(c??0xffffff)};
 // a wave running over the floor. o: col, life (s), alpha, width, z (height above the floor)
 function ring(x,y,r,o=NO){let j=-1,q=-1;for(let i=1;i<=20;i++){const k=(ri+i)%20,s=rings[k],f=s.t/(s.d||1);if(f>=1){j=k;break}if(f>q){q=f;j=k}else if(j<0)j=k}
  if(q>=0&&rings[j].t<rings[j].d&&r<70)return;ri=j; // all in use: small rings wait, a big one takes the place of the one that is nearly over
  put(rings,ri,1,x,y,r,o.life??.5,(o.alpha??.7)*(RED?.6:1),o.col,o.width??1,o.z??1.6)}
 const mark=(k,x,y,r,d,al,c)=>put(marks,mi=(mi+1)%12,k,x,y,r,d,al,c,1,1.1);
 // ---------- 3. domes: shields, the pulse shell, ultimates, pick-up bubbles. Glass: clear in the middle, bright and slightly dark-lined at the rim ----------
 const GN=32,GS=16,gd=new Float32Array(GN*GS),gb=new THREE.InstancedInterleavedBuffer(gd,GS,1).setUsage(THREE.DynamicDrawUsage),gg=new THREE.InstancedBufferGeometry();
 {const s=new THREE.SphereGeometry(1,QL==='low'?20:36,QL==='low'?12:22);gg.setAttribute('position',s.attributes.position);gg.setIndex(s.index);for(let i=0;i<4;i++)gg.setAttribute('g'+i,new THREE.InterleavedBufferAttribute(gb,4,i*4))}
 const domM=mesh(gg,mat(`attribute vec4 g0,g1,g2,g3;varying vec3 vO,vN,vW;varying vec4 vC,vD,vH;varying float vY,vZ,vS_;${FLG}void main(){vO=position;vC=g2;vD=vec4(g1.yzw,g0.w);vH=g3;vec3 p=vec3(g0.x,g0.y,g0.z)+position*vec3(g0.w,g0.w*g1.x,g0.w);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(position/vec3(1.,g1.x,1.));vS_=side(p.xz);vY=p.y-fl(p.xz);vec4 c=viewMatrix*w;vZ=-c.z;gl_Position=projectionMatrix*c;}`,
  `uniform float uT,uAd,uFp;uniform vec3 uSun;varying vec3 vO,vN,vW;varying vec4 vC,vD,vH;varying float vY,vZ,vS_;${NZ}
  vec2 hex(vec2 p){vec2 s=vec2(1.,1.7320508);vec4 h=vec4(floor(p/s),floor((p-vec2(.5,.8660254))/s))+.5;vec4 q=vec4(p-h.xy*s,p-(h.zw+.5)*s);vec2 d=dot(q.xy,q.xy)<dot(q.zw,q.zw)?q.xy:q.zw;vec2 a=abs(d);return vec2(.5-max(dot(a,s*.5),a.x),h1(dot(q.xy,q.xy)<dot(q.zw,q.zw)?h.xy:h.zw+9.));}
  void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vW);if(vY<-1.)discard;float nv=abs(dot(n,V)),f=1.-nv,k=vD.y,al=vD.z,kd=vD.x,o=0.,ad=vC.w;vec3 c=vC.rgb;
   float rim=pow(f,4.),dk=smoothstep(.35,.62,f)*(1.-smoothstep(.62,.86,f)),foot=exp(-max(vY,0.)*.22);
   if(kd<.5){vec2 hp=vO.xz/(1.+max(vO.y,0.))*7.5;vec2 h=hex(hp);float fw=fwidth(hp.x)+fwidth(hp.y),l=(1.-smoothstep(.02,.02+fw,h.x))*min(1.,.05/max(fw*.6,.001)+.25),sw=.5+.5*sin(vO.y*5.-uT*1.6+h.y*3.);
    float hd=distance(vO,normalize(vec3(cos(vH.y),.35,sin(vH.y)))),hw=exp(-pow((hd-vH.x*2.2)*7.,2.))*max(0.,1.-vH.x*1.6)+exp(-hd*hd*9.)*max(0.,1.-vH.x*3.);
    o=rim*.75+l*(.1+.2*f+.12*sw+.8*hw)+foot*.4+.045+hw*.3+h.y*sw*.05*(.4+f);c=mix(c,vec3(1.),rim*.35+hw*.5+foot*.2);
    if(uFp>.5&&vH.z>.5)o*=.42;}
   else if(kd<1.5){float e=pow(1.-k,1.5);o=(rim*.9+foot*.35+pow(f,1.5)*.1)*e;c=mix(c,vec3(1.),rim*.6);c+=vec3(.12,-.02,-.1)*smoothstep(.7,.95,f)-vec3(.1,0.,-.12)*smoothstep(.5,.75,f)*(1.-smoothstep(.75,.95,f));float dd=dk*.2*e;o=max(o,dd);c=mix(c,c*.25,step(rim*.9*e+foot*.35*e,dd)*.8);ad*=1.-.8*step(rim*.9*e,dd);}
   else{float g=pow(max(0.,dot(reflect(-V,n),uSun)),40.);o=.08+rim*.7+dk*.05+g*.8;c=mix(c,vec3(1.),rim*.4+g);}
   o*=al*(1.-smoothstep(${(A+2).toFixed(1)},${(A+30).toFixed(1)},vS_));if(uFp>.5)o*=smoothstep(8.,60.,vZ);if(o<.004)discard;o=min(o,1.);gl_FragColor=vec4(c*o,o*(1.-ad*uAd));}`,null,{side:THREE.DoubleSide}),-1.5);
 let gn=0;
 function dome(kd,x,y,z,r,sq,k,al,c,add=.6,h0=9,h1_=0,h2=0){if(gn>=GN||al<.004||r<.5)return;const i=gn++*GS;gd[i]=x;gd[i+1]=y;gd[i+2]=z;gd[i+3]=r;gd[i+4]=sq;gd[i+5]=kd;gd[i+6]=k;gd[i+7]=al;gd[i+8]=c.r;gd[i+9]=c.g;gd[i+10]=c.b;gd[i+11]=add;gd[i+12]=h0;gd[i+13]=h1_;gd[i+14]=h2;gd[i+15]=0}
 const shells=slot(8);let si=0;
 // a glassy shell that opens from a point (pulse, ultimate). o: col, life, alpha, flat (height / radius)
 function shell(x,y,r,o=NO){put(shells,si=(si+1)%8,1,x,y,r,o.life??.35,(o.alpha??.9)*(RED?.6:1),o.col,o.flat??.55,0)}
 // ---------- 4. ribbons: ball trails, tethers, aim line, charge arcs ----------
 const RN=QL==='low'?1500:3600,RS=16,rd=new Float32Array(RN*RS),rb=new THREE.InterleavedBuffer(rd,RS).setUsage(THREE.DynamicDrawUsage),rg=new THREE.BufferGeometry();
 {const X=new Uint16Array((RN/2-1)*6);for(let i=0;i<RN/2-1;i++){const a=i*2;X.set([a,a+1,a+2,a+1,a+3,a+2],i*6)}rg.setIndex(new THREE.BufferAttribute(X,1));[['position',3,0],['tn',3,3],['wd',2,6],['cl',4,8],['st',4,12]].forEach(([n,s,o])=>rg.setAttribute(n,new THREE.InterleavedBufferAttribute(rb,s,o)))}
 const ribM=mesh(rg,mat(`attribute vec3 tn;attribute vec2 wd;attribute vec4 cl,st;uniform vec3 uEye;varying vec4 vC,vS;varying float vV;${PXG}
  void main(){vec3 s=cross(tn,uEye-position);float l=length(s);s=l>1e-4?s/l:vec3(1.,0.,0.);vec4 c=viewMatrix*modelMatrix*vec4(position,1.);float z=max(-c.z,1.),w=wd.y,a=1.,px=w*uPx/z;if(w>0.&&px<.9){a=px/.9;w*=.9/px;}
   a*=smoothstep(mix(6.,26.,uFp),mix(20.,110.,uFp),z)*(1.-.7*smoothstep(.03,.1,w/z));vC=cl;vC.a*=a;vS=st;vV=wd.x;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position+s*wd.x*w,1.);}`,
  `uniform float uT,uAd;varying vec4 vC,vS;varying float vV;${NZ}
  void main(){float v=abs(vV),u=vS.x,sty=vS.y,ad=vS.w,s=1.-v*v,o=s*s;vec3 c=vC.rgb;
   if(sty<.5){c=mix(c,vec3(1.),pow(s,9.)*.6*(1.-u));}
   else if(sty<1.5){float n=n1(vec2(vS.z*.05-uT*2.,vV*3.2+4.))*.6+n1(vec2(vS.z*.11-uT*3.,vV*7.))*.4;o=s*smoothstep(u*.85-.12,u*.85+.35,n*s+.18)+pow(s,8.)*(1.-u)*.6;c=mix(c,vec3(1.,.97,.9),pow(s,6.)*(1.-u)*.75);}
   else if(sty<2.5){float p=pow(.5+.5*sin(vS.z*.16-uT*9.),4.);o=pow(s,3.)*(.4+.6*p);c=mix(c,vec3(1.),pow(s,10.)*.5);}
   else{float d=fract(vS.z/20.-uT*1.4),f=fwidth(vS.z/20.)*1.2;o=smoothstep(1.,.55,v)*smoothstep(.0,f+.04,d)*(1.-smoothstep(.5,.54+f,d));c=mix(c,vec3(1.),.25);}
   o*=vC.a;if(o<.004)discard;gl_FragColor=vec4(c*o,o*(1.-ad*uAd));}`,null,{side:THREE.DoubleSide}),-2);
 let rn=0,rx=0,ry=0,rz=0,rDst=0;
 const pair=(x,y,z,tx,ty,tz,w,r,g,b,a,u,st,ds,add)=>{for(let s=-1;s<2;s+=2){const i=rn++*RS;rd[i]=x;rd[i+1]=y;rd[i+2]=z;rd[i+3]=tx;rd[i+4]=ty;rd[i+5]=tz;rd[i+6]=s;rd[i+7]=w;rd[i+8]=r;rd[i+9]=g;rd[i+10]=b;rd[i+11]=a;rd[i+12]=u;rd[i+13]=st;rd[i+14]=ds;rd[i+15]=add}};
 // a straight or waving line between two points (world height). st 2 = flowing energy, 3 = dashes
 function line(x0,y0,z0,x1,y1,z1,w,c,al,st=2,wob=0,add=.7,n=8,floor=-1){if(rn+n*2+6>RN)return;const dx=(x1-x0)/n,dy=(y1-y0)/n,dz=(z1-z0)/n,L=Math.hypot(dx,dy,dz)*n,nx=-dz/(L/n||1),nz=dx/(L/n||1);if(L<1)return;
  for(let i=-1;i<=n+1;i++){const j=cl(i,0,n),f=j/n,s=wob*Math.sin(f*Math.PI)*Math.sin(f*9+T*6),X=x0+dx*j+nx*s,Z=z0+dz*j+nz*s,Y=floor>=0?fl(X,Z)+floor:y0+dy*j+Math.sin(f*Math.PI)*wob*.7;pair(X,Y,Z,dx,dy,dz,i<0||i>n?0:w,c.r,c.g,c.b,al,f*.6,st,f*L,add)}}
 // trail memory: a ring of places per ball id (or per key of FX.trail)
 const HN=48,SLN=48,HS=Array.from({length:SLN},()=>({id:null,q:new Float32Array(HN*4),n:0,h:0,seen:-1,cap:-1,x:0,y:0,ck:0,ext:false,c:new THREE.Color(),w:6,lf:.2,st:0,al:.5,add:.6,em:0}));
 function slotOf(id){let f=null;for(let i=0;i<SLN;i++){const s=HS[i];if(s.id===id)return s;if(s.id===null)f??=s}if(!f){f=HS[0];for(const s of HS)if(s.seen<f.seen)f=s}f.id=id;f.n=f.h=0;f.cap=-1;f.ext=false;f.em=0;f.ck=-1;return f}
 function push(s,x,y,z,t){const i=s.h*4;s.q[i]=x;s.q[i+1]=y;s.q[i+2]=z;s.q[i+3]=t;s.h=(s.h+1)%HN;if(s.n<HN)s.n++}
 function ribbon(s,x,y,z,life,w,r,g,b,al,st,add,r2,g2,b2){ // from the head back to the oldest place still alive
  if(rn+s.n*2+6>RN)return;let px=x,py=y,pz=z,u=0,ds=0,ok=false,tx=0,ty=0,tz=0;const q=s.q,n0=rn;
  for(let j=1;j<=s.n;j++){const i=((s.h-j+HN)%HN)*4,k=(T-q[i+3])/life,X=q[i],Y=q[i+1],Z=q[i+2],dx=px-X,dy=py-Y,dz=pz-Z,L=Math.hypot(dx,dy,dz);if(L<2.5&&k<1)continue;if(L>170)break;tx=dx;ty=dy;tz=dz;
   if(!ok){ok=true;pair(px,py,pz,tx,ty,tz,0,r,g,b,0,0,st,0,add);pair(px,py,pz,tx,ty,tz,w,r,g,b,al,0,st,0,add)}
   const e=cl(k,0,1),m=r2==null?0:e,sw=w*(st===1?1-.5*e:Math.pow(1-e,.7));ds+=L;pair(X,Y,Z,tx,ty,tz,sw,r2==null?r:r+(r2-r)*m,r2==null?g:g+(g2-g)*m,r2==null?b:b+(b2-b)*m,al*(1-e)*(1-.4*e),e,st,-ds,add);px=X;py=Y;pz=Z;if(k>=1)break}
  if(rn>n0)pair(px,py,pz,tx,ty,tz,0,r,g,b,0,1,st,-ds,add)}
 // a trail for your own thing: call it every frame with the same key. o: col, width, life, alpha, style 'smooth' | 'plasma' | 'energy'
 function trail(key,x,y,z=10,o=NO){const s=slotOf(key);s.ext=true;s.seen=T;const c=o.col??0xffffff;if(c.isColor)s.c.copy(c);else s.c.set(c);s.w=o.width??6;s.lf=o.life??.3;s.al=o.alpha??.5;s.add=o.glow??.7;s.st=o.style==='plasma'?1:o.style==='energy'?2:0;push(s,x,fl(x,y)+z,y,T)}
 function smoke(x,y,z=8,o=NO){burst('smoke',x,y,z,Object.assign({col:0xb8bcc4,r:10},o))}
 // ---------- 5. dust that streams into magnets (seats 0-7) and the black hole (8) ----------
 const MN=Math.round(150*Q),ms=new Float32Array((N+1)*MN*4),mg=quadG(),MU={uM:{value:Array.from({length:9},()=>new THREE.Vector4(0,0,1,0))},uC:{value:Array.from({length:9},()=>new THREE.Vector4(1,1,1,0))}};
 for(let i=0;i<(N+1)*MN;i++){ms[i*4]=i<N*MN?i%N:8;ms[i*4+1]=rnd();ms[i*4+2]=rnd();ms[i*4+3]=rnd()}mg.setAttribute('sd',new THREE.InstancedBufferAttribute(ms,4));
 const magM=mesh(mg,mat(`attribute vec4 sd;uniform float uT;uniform vec4 uM[9],uC[9];varying vec2 vQ,vR;varying vec4 vC,vM;varying float vH;${FLG}${PXG}
  vec3 at(float f,vec4 m,float md){float a=sd.w*6.2832,r=m.z*pow(1.-f,md>1.5?1.25:.8)*(.75+.25*sd.y)+(md>1.5?46.:9.);a+=md>1.5?md*0.+uC[8].w*0.+3.4*pow(f,1.6)*sign(m.w):md>.5?2.6*f:.5*f*sin(sd.y*9.);vec2 p=m.xy+vec2(cos(a),sin(a))*r;return vec3(p.x,fl(p)+2.+(md>1.5?6.*sd.z:26.*sd.z*(1.-f)+8.*f),p.y);}
  void main(){int s=int(sd.x+.5);vec4 m=vec4(0.),col=vec4(0.);for(int i=0;i<9;i++)if(i==s){m=uM[i];col=uC[i];}gl_Position=vec4(2.,2.,2.,1.);vQ=position.xy;float md=col.w,st=abs(m.w);if(st<.02)return;
   float f=fract(uT*(md>1.5?.22+.14*sd.y:.75+.5*sd.y)+sd.z*7.+sd.y*3.);vec3 p0=at(f,m,md),p1=at(min(1.,f+(md>1.5?.012:.035)),m,md);vec4 c=viewMatrix*modelMatrix*vec4(p0,1.),c1=viewMatrix*modelMatrix*vec4(p1,1.);float z=-c.z,w=(md>1.5?1.5:1.05)*(.6+.8*sd.y)*uSz;if(z<5.)return;
   float al=smoothstep(0.,.2,f)*smoothstep(1.,.86,f)*st*fit(w,z)*(md>1.5?.95:.8);vec2 d=c1.xy/-c1.z-c.xy/z;d*=z;float l=length(d);vec2 ax=l>.001?d/l:vec2(1.,0.);c.xy+=ax*(position.x*(l*.6+w*1.5))+vec2(-ax.y,ax.x)*position.y*w*1.5;gl_Position=projectionMatrix*c;
   vR=ax;vC=vec4(mix(col.rgb,vec3(1.),.25*sd.y),al);vM=vec4(1.,.3,1.,0.);vH=9.;}`,SPF,MU),-.6);magM.visible=false;
 const pull=new Float32Array(9);
 // ---------- 6. air: a few hundred motes that wrap around in a box, and the weather with the same shader ----------
 const airs=[];
 // c: n, box (half width), y0, y1, size, picture, col, col2, alpha, glow, sway, stretch, vel [x,y,z]
 function air(c,ord=-.7){const n=Math.max(6,Math.round(c.n*Q)),s=new Float32Array(n*4),g_=quadG();for(let i=0;i<n*4;i++)s[i]=rnd();g_.setAttribute('sd',new THREE.InstancedBufferAttribute(s,4));
  const u={uOff:{value:new THREE.Vector3()},uVel:{value:new THREE.Vector3(...c.vel)},uK:{value:0},uSec:{value:new THREE.Vector3(0,0,0)},uBx:{value:new THREE.Vector4(c.box,c.y0,c.y1,c.size)},uP:{value:new THREE.Vector4(c.pic,c.glow,c.sway,c.stretch||0)},c1:{value:new THREE.Color(c.col)},c2:{value:new THREE.Color(c.col2??c.col)},uA:{value:c.alpha}};
  const m=mesh(g_,mat(`attribute vec4 sd;uniform float uT,uK,uA;uniform vec3 uOff,uVel,uSec,c1,c2;uniform vec4 uBx,uP;varying vec2 vQ,vR;varying vec4 vC,vM;varying float vH;${FLG}${PXG}
   void main(){gl_Position=vec4(2.,2.,2.,1.);vQ=position.xy;if(uK<.01||fract(sd.w*7.7)>uK)return;float b=uBx.x,h=uBx.z-uBx.y;vec3 p=vec3(mod(sd.x*2.*b+uOff.x*(.75+.5*sd.w),2.*b)-b,uBx.y+mod(sd.y*h+uOff.y*(.7+.6*sd.w),h),mod(sd.z*2.*b+uOff.z*(.75+.5*sd.w),2.*b)-b);
    p+=uP.z*vec3(sin(uT*.7+sd.x*50.),.5*sin(uT*.9+sd.y*60.),cos(uT*.6+sd.z*40.));float al=uA*(.45+.55*sd.w)*min(1.,uK*2.);
    al*=smoothstep(1.,.86,abs(p.x)/b)*smoothstep(1.,.86,abs(p.z)/b)*smoothstep(uBx.y,uBx.y+h*.12,p.y)*smoothstep(uBx.z,uBx.z-h*.2,p.y);
    float si=side(p.xz),fy=fl(p.xz);if(si<${(A+50).toFixed(1)}&&p.y<fy+2.)return;
    if(uSec.z>0.){float r=length(p.xz),q=cos(atan(p.z,p.x)-uSec.x);al*=smoothstep(uSec.y,uSec.y+.1,q)*smoothstep(${(A+80).toFixed(1)},${(A+30).toFixed(1)},r)*smoothstep(34.,70.,r);}
    vec4 c=viewMatrix*modelMatrix*vec4(p,1.);float z=-c.z,s=uBx.w*(.6+.8*sd.w)*uSz;if(z<5.||al<.004)return;if(uP.x>.5&&uP.x<1.5&&uFp>.5)al*=smoothstep(60.,200.,z);
    float big=step(20.,uBx.w);al*=big>.5?smoothstep(60.,240.,z):fit(s,z);if(al<.004)return;float r=sd.w*6.283+uT*(sd.x-.5)*(uP.x>8.5&&uP.x<9.5?3.:.5);vec2 ax=vec2(cos(r),sin(r));float sx=s,sy=s;
    if(uP.w>0.){vec3 d=mat3(viewMatrix)*mat3(modelMatrix)*uVel*uP.w;vec2 m=d.xy+c.xy*d.z/z;float l=length(m);ax=l>.001?m/l:ax;sx=s*1.5+l;}else if(uP.x>8.5&&uP.x<9.5)sy*=.2+.8*abs(cos(uT*(1.5+2.*sd.x)+sd.y*9.));
    c.xy+=ax*position.x*sx+vec2(-ax.y,ax.x)*position.y*sy;gl_Position=projectionMatrix*c;vR=ax;float tw=uP.x>11.5&&uP.x<12.5?.55+.45*sin(uT*(2.+3.*sd.x)+sd.y*30.):1.;vC=vec4(mix(c1,c2,fract(sd.w*3.3)),al*tw);vM=vec4(uP.y,big>.5?.12:.25,uP.x+(big>.5?floor(sd.x*3.99):0.),big>.5?s*.4:0.);vH=si<${(A+20).toFixed(1)}?p.y+ax.y*position.x*sx+ax.x*position.y*sy-fy:99.;}`,SPF,u),ord);
  const a={m,u,c,k:0,w:1,set(k){this.k=k;u.uK.value=k;m.visible=k>.01},step(dt){const v=u.uVel.value,f=u.uOff.value;f.x+=v.x*dt*a.w;f.y+=v.y*dt*a.w;f.z+=v.z*dt*a.w}};airs.push(a);m.visible=false;return a}
 // what floats in the air of every arena, all the time: small and quiet
 const MOTE=[ // jungle pollen + leaves, space dust, desert dust, glacier snow, volcano embers, reef spray, city dust, moon dust
  [{n:150,size:1,pic:0,col:0xf0f0b0,col2:0xc8e08a,alpha:.5,glow:.8,sway:26,vel:[7,-3,4]},{n:26,size:5,pic:9,col:0x7aa83e,col2:0xc8a040,alpha:.95,glow:0,sway:34,vel:[20,-22,10]}],
  [{n:170,size:.8,pic:0,col:0xc8d4ff,col2:0xf2d8a8,alpha:.42,glow:1,sway:12,vel:[3,2,-2]}],
  [{n:210,size:.95,pic:0,col:0xf4dcb0,col2:0xe0b880,alpha:.5,glow:.3,sway:10,vel:[70,-3,22]}],
  [{n:230,size:1.5,pic:0,col:0xffffff,col2:0xd8ecff,alpha:.75,glow:.4,sway:18,vel:[14,-34,6]},{n:36,size:3,pic:8,col:0xf4faff,alpha:.7,glow:.4,sway:22,vel:[12,-28,6]}],
  [{n:130,size:1.5,pic:12,col:0xff9040,col2:0xffc060,alpha:.8,glow:1,sway:26,vel:[8,30,5]},{n:80,size:1.4,pic:0,col:0x8a807c,alpha:.5,glow:0,sway:20,vel:[10,-14,4]}],
  [{n:170,size:1.05,pic:0,col:0xffffff,col2:0xc0ecf4,alpha:.55,glow:.5,sway:18,vel:[26,-6,-9]}],
  [{n:150,size:.9,pic:0,col:0xffd8a0,col2:0xe8c0b8,alpha:.4,glow:.8,sway:20,vel:[6,4,3]}],
  [{n:150,size:.85,pic:0,col:0xe8ecf4,col2:0xb8c8e8,alpha:.42,glow:.6,sway:8,vel:[2,3,1]}]][KIND].map(c=>air(Object.assign({box:760,y0:-40,y1:330},c)));
 // weather fronts: 'weather(k, dt)' is driven by the arena; 'wind' is the hurricane's own rain
 const WX=[['rain',{n:760,box:1000,y0:-200,y1:620,size:.7,pic:1,col:0xc4dce4,alpha:.34,glow:.5,sway:0,stretch:.021,vel:[120,-1500,40]}],null,
  ['sand',{n:620,box:1000,y0:-120,y1:360,size:1.1,pic:1,col:0xf4dcb4,col2:0xd8a868,alpha:.5,glow:.1,sway:12,stretch:.02,vel:[1050,-16,150]}],
  ['snow',{n:820,box:950,y0:-120,y1:480,size:1.7,pic:0,col:0xffffff,col2:0xd4e8fa,alpha:.8,glow:.3,sway:14,stretch:.012,vel:[330,-170,30]}],
  ['ash',{n:420,box:900,y0:-120,y1:480,size:1.9,pic:4,col:0x8a8078,col2:0x5a504c,alpha:.75,glow:0,sway:26,vel:[50,-95,14]}],
  ['rain',{n:760,box:1000,y0:-200,y1:620,size:.7,pic:1,col:0xdcf0f6,alpha:.36,glow:.5,sway:0,stretch:.021,vel:[160,-1480,40]}],
  ['rain',{n:760,box:1000,y0:-200,y1:620,size:.7,pic:1,col:0xc8c8dc,alpha:.34,glow:.5,sway:0,stretch:.021,vel:[120,-1500,40]}],null][KIND],wx=WX&&air(WX[1]);let shoot=0;
 function weather(k,dt){k*=RED?.5:1;if(wx)wx.set(k*Math.min(1.3,amt/Q));
  else if(k>.2&&dt>0&&(shoot-=dt)<=0){shoot=.25+rnd()*1.1;const a=rnd()*tau,r=3600+rnd()*3000,s=rnd()<.5?1:-1;far(Math.cos(a)*r,900+rnd()*2400,Math.sin(a)*r,-Math.sin(a)*s*2600,-900-rnd()*700,Math.cos(a)*s*2600)}}
 // distant shooting star (its own little ribbon: particles end at the arena wall)
 const stars=Array.from({length:6},()=>({t:9,x:0,y:0,z:0,a:0,b:0,c:0}));let sti=0;const starC=new THREE.Color(0xfff4e0);
 function far(x,y,z,a,b,c){Object.assign(stars[sti=(sti+1)%6],{t:0,x,y,z,a,b,c})}
 // ---------- 7. sandstorm: sheets of dust sliding over each other, billows and grit inside the same wedge as before ----------
 const LIM=STORM.LIM,HA=Math.acos(LIM)+.035; // cos of half the wedge: the same number MEV.hidden uses
 let storm=null;
 if(KIND===2){const g=new THREE.InstancedBufferGeometry(),s=new THREE.CircleGeometry(A+58,3);const P=[];{const nr=5,na=36;for(let j=0;j<=nr;j++)for(let i=0;i<=na;i++)P.push(j/nr,(i/na*2-1)*HA,0);const X=[];for(let j=0;j<nr;j++)for(let i=0;i<na;i++){const a=j*(na+1)+i;X.push(a,a+1,a+na+1,a+1,a+na+2,a+na+1)}g.setIndex(X)}s.dispose();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));const LY=QL==='low'?3:6,la=new Float32Array(LY);for(let i=0;i<LY;i++)la[i]=(i+.5)/LY;g.setAttribute('ly',new THREE.InstancedBufferAttribute(la,1));
  const u={uK:{value:0},uAng:{value:0},uDir:{value:1},uFlow:{value:0},uC1:{value:new THREE.Color(0xe6bf86)},uC2:{value:new THREE.Color(0xa8733f)}};
  const m=mesh(g,mat(`attribute float ly;uniform float uAng,uK;varying vec2 vP;varying float vL,vA_,vR;varying vec3 vW;${FLG}void main(){float r=mix(36.,${(A+58).toFixed(1)},position.x),a=uAng+position.y;vec2 p=vec2(cos(a),sin(a))*r;vP=p;vL=ly;vA_=position.y;vR=r;vec4 w=modelMatrix*vec4(p.x,min(fl(p),20.)+10.+ly*100.,p.y,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   `uniform float uT,uK,uDir,uFlow,uFp;uniform vec3 uC1,uC2,uLit,uAmb;varying vec2 vP;varying float vL,vA_,vR;varying vec3 vW;${NZ}void main(){float w=uFlow*(.8+vL*.7)*uDir;vec2 q=mat2(cos(w),sin(w),-sin(w),cos(w))*vP;float a=atan(q.y,q.x),lr=log(vR);vec2 s=vec2(cos(a+lr*.5),sin(a+lr*.5));
     float n=fb(q*.011+vL*7.+.6*fb(q*.02+vL*3.)),st=n1(vec2(vR*.075+vL*9.,dot(s,vec2(3.,5.))*2.6))*.6+n1(vec2(vR*.17+vL*4.,s.x*9.+s.y*6.))*.4,e=smoothstep(${HA.toFixed(3)},${(HA-.15).toFixed(3)},abs(vA_)+.16*(n-.45))*smoothstep(36.,80.,vR)*smoothstep(${(A+58).toFixed(1)},${(A+18).toFixed(1)},vR+n*20.);
     float o=e*uK*(.1+.23*smoothstep(.28,.72,n*.75+st*.35))*${(6/LY).toFixed(2)};vec3 V=normalize(cameraPosition-vW);o*=smoothstep(.03,.3,abs(V.y));vec3 c=mix(uC2,uC1,clamp(n*1.1+st*.4-.1+vL*.15,0.,1.))*(uAmb*.6+uLit*.72);gl_FragColor=vec4(c*o,o);}`,u,{side:THREE.DoubleSide}),2);m.visible=false;
  const bil=air({n:64,box:A+60,y0:6,y1:120,size:78,pic:2,col:0xe0b67e,col2:0xb98650,alpha:.26,glow:0,sway:16,vel:[0,0,0]},2.1),grit=air({n:900,box:A+60,y0:3,y1:150,size:1,pic:0,col:0xfae6c4,col2:0xc89458,alpha:.8,glow:.1,sway:9,vel:[0,0,0]},2.2);
  storm={m,u,k:0,step(k,ang,dir,dt){m.visible=k>.02;u.uK.value=k;u.uAng.value=ang;u.uDir.value=dir;u.uFlow.value+=dt*.55*(RED?.5:1);for(const a of [bil,grit]){a.set(k>.02?k:0);a.u.uSec.value.set(ang,LIM-.02,1);const v=a===bil?70:240;a.u.uVel.value.set(-Math.sin(ang)*dir*v,-6,Math.cos(ang)*dir*v);a.u.uP.value.w=a===grit?.03:0}}}}
 // hurricane: rain and spray thrown the way the deck tips
 const gust=KIND===5?air({n:900,box:A+120,y0:2,y1:260,size:.8,pic:1,col:0xe4f6fa,alpha:.42,glow:.4,sway:0,stretch:.02,vel:[0,-700,0]}):null,mist=KIND===5?air({n:46,box:A+60,y0:4,y1:70,size:62,pic:2,col:0xe8f6f8,alpha:.1,glow:.2,sway:12,vel:[0,0,0]}):null;
 function rainWind(on,x,z){if(!gust)return;const k=+on;gust.set(k*Math.min(1,amt/Q));mist.set(k);if(on){gust.u.uVel.value.set(x*760,-620,z*760);mist.u.uVel.value.set(x*300,0,z*300)}}
 // ---------- 8. models for the map events ----------
 // ice: clear facets with a bright rim. unit width; frozen paddles stretch it, pillars stand it up
 const iceMat=mat(`varying vec3 vW,vL;void main(){vL=position;vec4 p=vec4(position,1.);
   #ifdef USE_INSTANCING
   p=instanceMatrix*p;
   #endif
   vec4 w=modelMatrix*p;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  `uniform vec3 uLit,uAmb;uniform float uAd;varying vec3 vW,vL;${NZ}void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW))),V=normalize(cameraPosition-vW);if(dot(n,V)<0.)n=-n;float f=pow(1.-dot(n,V),2.5),l=.55+.45*n.y,cr=pow(max(0.,1.-abs(2.*fb(vW.xz*.05+vW.y*.06)-.94)*4.),2.);
   float g=pow(max(0.,dot(reflect(-V,n),normalize(vec3(-.6,.8,.35)))),24.);vec3 c=mix(vec3(.42,.7,.86),vec3(.93,.99,1.),clamp(f+cr*.7+l*.35,0.,1.))*(.45+.6*(uAmb+uLit*.5));c+=g*.9;float o=clamp(.34+f*.55+cr*.35+g,0.,.95);gl_FragColor=vec4(c*o,o*.92);}`);
 function iceGeo(kind){ // merged hexagonal crystals
  const P=[],cr=(x,z,y,r,h,tx,tz)=>{const ring=(yy,rr,dx,dz)=>Array.from({length:6},(_,i)=>{const a=(i+.2)/6*tau;return [x+dx+Math.cos(a)*rr,yy,z+dz+Math.sin(a)*rr]}),a=ring(y,r,0,0),b=ring(y+h*.72,r*.92,tx*.72,tz*.72),t=[x+tx*1.05,y+h,z+tz*1.05];
    for(let i=0;i<6;i++){const j=(i+1)%6;P.push(...a[i],...b[i],...b[j],...a[i],...b[j],...a[j],...b[i],...t,...b[j])}};
  if(kind==='pillar'){cr(0,0,0,.78,1,.05,.02);cr(.5,.35,0,.4,.6,.2,.12);cr(-.55,.2,0,.36,.48,-.22,.05);cr(.1,-.6,0,.38,.42,.05,-.2)}
  else for(let i=0;i<13;i++){const u=i/12-.5,s=Math.sin(i*5.3);cr(u*.98,(i%2?13:-13)+s*3,-4,.06+.025*Math.abs(s),32+16*Math.abs(Math.sin(i*2.1)),u*.05,s*5-(i%2?5:-5))}
  const g=new THREE.BufferGeometry(),a=new Float32Array(P);
  g.setAttribute('position',new THREE.BufferAttribute(a,3));return g}
 const iceA=iceGeo('pad');{const a=iceA.attributes.position.array;for(let i=2;i<a.length;i+=3)a[i]*=1.6}
 let pil=null;const pm=new THREE.Matrix4();
 function pillar(j,x,y,r,h){if(!pil){pil=new THREE.InstancedMesh(iceGeo('pillar'),iceMat,8);pil.frustumCulled=false;pil.count=0;world.add(pil)}if(j>=8)return;pm.makeScale(r,h,r).setPosition(x,fl(x,y)-1,y);pil.setMatrixAt(j,pm);pil.count=Math.max(pil.count,j+1);pil.instanceMatrix.needsUpdate=true}
 // volcano: one noisy cone with a crater, lava running down the gullies
 function volcano(V){
  const S=QL==='low'?40:88,H=26,P=[],X=[],ns=(a,h)=>Math.sin(a*5+h*2.1)*.5+Math.sin(a*9-h*3.3+1)*.3+Math.sin(a*17+h*7)*.2,top=106;
  for(let j=0;j<=H;j++)for(let i=0;i<=S;i++){const f=j/H,a=i%S/S*tau;let r,y;if(f<.82){const q=f/.82;y=top*Math.pow(q,.92);r=V*(1.0-.62*Math.pow(q,.72));r*=1+.075*ns(a,q*3)*(1-.3*q);y+=3.5*ns(a*1.3+2,q*5)*Math.sin(q*Math.PI)}else{const q=(f-.82)/.18;y=top+3*Math.sin(q*Math.PI*.6)-12*q*q+2.5*ns(a,3);r=V*.38*(1-q*.96)*(1+.05*ns(a,3))}P.push(Math.cos(a)*r,y,Math.sin(a)*r)}
  for(let j=0;j<H;j++)for(let i=0;i<S;i++){const a=j*(S+1)+i,b=a+1,c=a+S+1;X.push(a,c,b,b,c,c+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(X);g.computeVertexNormals();
  const u={uHit:{value:0},uHeat:{value:1}},m=new THREE.Mesh(g,mat(`varying vec3 vP,vN,vW;void main(){vP=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   `uniform float uT,uHit,uHeat;uniform vec3 uLit,uAmb,uSunW;varying vec3 vP,vN,vW;${NZ}
   void main(){float a=atan(vP.z,vP.x),h=vP.y/${top.toFixed(1)},r=length(vP.xz);vec2 ca=vec2(cos(a),sin(a));vec2 q=vec2(ca.x*3.+ca.y*2.,h*3.);float n=fb(vP.xz*.07+h*4.),n2=fb(vP.zy*.16+vP.x*.09);vec3 N=normalize(vN+.5*vec3(fb(vP.xy*.22)-.45,0.,fb(vP.zy*.22+5.)-.45));
    float l=max(dot(N,uSunW),0.);vec3 c=mix(vec3(.13,.105,.105),vec3(.33,.26,.24),n*.9+n2*.5-.15);c*=.7+.5*smoothstep(0.,1.,h);c=c*(uAmb*.95+uLit*(.18+.9*l));c+=vec3(.5,.2,.1)*pow(1.-abs(dot(N,normalize(cameraPosition-vW))),3.)*.25;
    float w=a*1.0+.35*sin(h*7.+a*3.)+.25*fb(vec2(h*5.,a*2.)),ch=abs(fract(w*7./6.2831853)-.5)*2.,id=floor(w*7./6.2831853),wd=(.1+.1*h)*step(.25,h1(vec2(id,3.))),run=smoothstep(wd*2.2,wd*.5,ch)*smoothstep(.03+.35*h1(vec2(id,9.)),.35+.35*h1(vec2(id,9.)),h);
    float fw=n1(vec2(ch*4.+id*7.,h*9.-1.+uT*.55))*.6+n1(vec2(ch*9.,h*22.+uT*1.1))*.4,pool=smoothstep(${(V*.35).toFixed(1)},${(V*.29).toFixed(1)},r)*step(.8,h);
    float crk=pow(max(0.,1.-abs(2.*fb(vec2(a*6.,h*6.))-.95)*6.),3.)*smoothstep(.15,.6,h)*.5;float lava=max(run*(.45+.75*fw),crk);if(pool>0.){float cr=fb(vP.xz*.12+vec2(uT*.12,-uT*.08));lava=mix(lava,.62+.6*smoothstep(.3,.6,cr),pool);}
    lava*=(.55+.45*uHeat)*(1.+uHit*.8);vec3 hot=mix(vec3(.55,.09,.02),mix(vec3(1.,.4,.09),vec3(1.,.83,.45),smoothstep(.75,1.15,lava)),smoothstep(.15,.7,lava));c=mix(c,hot,smoothstep(.12,.42,lava));c+=vec3(.9,.3,.08)*exp(-abs(ch)*5.)*run*.12+vec3(1.,.4,.1)*uHit*.12+vec3(.8,.3,.08)*smoothstep(.7,1.,h)*.12;gl_FragColor=vec4(c,1.);}`,Object.assign(u,{uSunW:{value:o.sunD}}),{transparent:false,depthWrite:true,blending:THREE.NoBlending}));
  m.castShadow=true;return {m,u}}
 // spider: smooth body, jointed legs that lift as it walks
 function spider(std){
  const g=new THREE.Group(),dk=std(0x33262e,.62),md=std(0x54404a,.7),sp=new THREE.SphereGeometry(1,20,14),b=(m,sx,sy,sz,x,y,z)=>{const q=new THREE.Mesh(sp,m);q.scale.set(sx,sy,sz);q.position.set(x,y,z);q.castShadow=true;g.add(q);return q};
  dk.flatShading=md.flatShading=false;b(dk,17,13,15,-15,20,0);b(md,10.5,8,9.5,8,16,0);b(dk,5,4,3,16,13.5,-3);b(dk,5,4,3,16,13.5,3);
  const red=new THREE.MeshBasicMaterial({color:0xd8604a}),eye=new THREE.MeshBasicMaterial({color:0xffe6c0});for(const [x,s] of [[-12,4],[-19,3],[-6,2.6]])b(red,s,1,s*.8,x,20+13*Math.sqrt(Math.max(0,1-((x+15)/17)**2))-.4,0).castShadow=false;
  for(const [y,z,s] of [[19,-3,1.7],[19,3,1.7],[21,-5.4,1.1],[21,5.4,1.1]])b(eye,s,s,s,16.2-(s<1.5?1.6:0),y,z).castShadow=false;
  g.legs=[];const seg=(p,l,r0,r1,m)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,l,8),m);q.position.y=l/2;q.castShadow=true;p.add(q)};
  for(let j=0;j<8;j++){const sd=j<4?1:-1,L=new THREE.Group();L.position.set(12-(j%4)*5.5,16,sd*6);L.rotation.y=sd*((j%4)-1.5)*-.42;g.add(L);const up=new THREE.Group();up.rotation.x=sd*.95;L.add(up);seg(up,23,2,1.6,dk);const kn=new THREE.Group();kn.position.y=23;kn.rotation.x=sd*1.42;up.add(kn);seg(kn,17,1.6,1.2,md);const an=new THREE.Group();an.position.y=17;an.rotation.x=sd*.35;kn.add(an);seg(an,17,1.2,.35,dk);g.legs.push(L)}
  return g}
 // fedora and siren domes for mafia night
 const hatG=std=>{const g=new THREE.Group(),k=std(0x24222c,.8),b=std(0xd8b04a,.5);const la=(p,m,sx=1)=>{const q=new THREE.Mesh(new THREE.LatheGeometry(p.map(([x,y])=>new THREE.Vector2(x,y)),28),m);q.scale.x=sx;q.castShadow=true;g.add(q)};k.side=b.side=THREE.DoubleSide;k.flatShading=b.flatShading=false;
  la([[0,.6],[17,.6],[21,1.6],[24,3.4],[23,3.6],[20,2.6],[13,2.2]],k,1.05);la([[13.2,2],[12.7,6.6]],b);la([[13,6.4],[12,13],[10.5,17],[7,18.4],[3,16.6],[0,15.6]],k);return g};
 const sirenG=new THREE.SphereGeometry(5,16,8,0,tau,0,Math.PI/2);
 // bowl thrusters: four soft jets
 const jetG=pods=>{const P=[],V=[];for(const [x,z] of pods)for(let i=0;i<12;i++){const a=i/12*tau,b=(i+1)/12*tau,q=(t,l)=>{P.push(x,-14-l*30,z);V.push(Math.cos(t),l,Math.sin(t))};q(a,0);q(b,0);q(b,1);q(a,0);q(b,1);q(a,1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('nv',new THREE.Float32BufferAttribute(V,3));return g};
 function jets(pods,parent,c){const u={uJ:{value:1},uC:{value:c}};return Object.assign(mesh(jetG(pods),mat(`attribute vec3 nv;uniform float uJ;varying float vL;varying vec3 vN,vV;void main(){vL=nv.y;vec3 n=vec3(nv.x,0.,nv.z),p=position;p.y=mix(-14.,p.y,uJ);p+=n*mix(5.,1.5,nv.y);vec4 w=modelMatrix*vec4(p,1.);vN=mat3(modelMatrix)*n;vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   `uniform float uT,uAd;uniform vec3 uC;varying float vL;varying vec3 vN,vV;${NZ}void main(){float f=abs(dot(normalize(vN),normalize(vV))),o=pow(1.-vL,1.6)*f*f*(.55+.35*n1(vec2(vL*6.-uT*9.,1.)));gl_FragColor=vec4(mix(uC,vec3(1.),.6*(1.-vL)*f)*o,o*(1.-uAd));}`,u,{side:THREE.DoubleSide}),-1,parent),{u})}
 // ---------- 9. the events: what every hit, goal, bomb ... looks like ----------
 const W0=new THREE.Color(0xffffff),CR=new THREE.Color(0xf4f0e6),GOLD=new THREE.Color(0xf2c45a),ORG=new THREE.Color(0xff8a3a),ICE=new THREE.Color(0xbfe8fa),ACC=new THREE.Color(PAL.a),IDLE=new THREE.Color(0xe9e3d3),VIO=new THREE.Color(0xb48ae8),RED_=new THREE.Color(0xe05a4a),SMK=new THREE.Color(0x6a6462),PALE=new THREE.Color(0xcfe8ff);
 const pc=s=>PC[s]||W0,inw=(x,y)=>Math.atan2(-y,-x);
 // what the walls are made of: [sparks, dust, chips, spark colour, dust colour, chip colour, chip kind]
 const WALL=[[5,7,4,0xffe8b0,0x8a8a70,0x7c7a62,'shard'],[17,2,0,0xffdca0,0x9aa0b8,0,0],[4,11,5,0xffe2b0,0xe0b480,0xb88a5a,'shard'],[3,6,8,0xe8f8ff,0xe8f4ff,0xd4f0fc,'ice'],[12,6,5,0xff9a4a,0x6a5a54,0x4a3e3c,'shard'],[7,5,4,0xfff0d0,0xd8e8e4,0xc0a884,'shard'],[15,4,2,0xffd890,0xa8a4a4,0x8a8a90,'shard'],[8,10,3,0xf4f4ff,0xc8c8cc,0x9a9a9e,'shard']][KIND];
 const near=(x,y)=>o.fp()&&Math.hypot(x-o.eye[0],y-o.eye[2])<150?.5:1; // calmer right in front of your nose
 const shipP=s=>{const p=room.P[s];return toW(s,p?.u||0,PY)};
 const EVF={
  h(x,y,s){const c=pc(s),d=inw(x,y),k=near(x,y);burst('spark',x,y,11,{n:15*k,col:c,col2:CR,dir:d,spread:2.5,speed:250,up:80,size:.85,life:.8});burst('fine',x,y,11,{n:9*k,col:c,col2:W0,dir:d,spread:2.9,speed:90,up:40});burst('glow',x,y,11,{n:1,col:c,size:.8*k,alpha:.42});ring(x,y,34,{col:c,life:.24,alpha:.42})},
  wall(x,y,s,e){const d=inw(x,y),W=WALL,ice=e[4]===2;if(ice){burst('ice',x,y,14,{n:12,col:0xd4f0fc,speed:120});burst('snow',x,y,12,{n:8,col:0xffffff});return}
   burst('spark',x,y,12,{n:W[0],col:W[3],col2:W0,dir:d,spread:2.4,speed:260,up:100,size:.8});burst('dust',x,y,8,{n:W[1],col:W[4],dir:d,spread:2.8});if(W[2])burst(W[6],x,y,12,{n:W[2],col:W[5],dir:d,spread:2.4,size:.7,speed:120,up:120,life:.7});burst('glow',x,y,12,{n:1,col:W[3],size:.55,alpha:.35});ring(x,y,26,{col:W[3],life:.2,alpha:.3})},
  clack(x,y){burst('spark',x,y,12,{n:9,col:0xfff4dc,speed:210,up:60,size:.7,life:.6});burst('glow',x,y,12,{n:1,col:0xfff4e0,size:.5,alpha:.4});ring(x,y,22,{col:CR,life:.18,alpha:.3})},
  ld(x,y){burst('dust',x,y,3,{n:9,col:WALL[4],ring:1,r:7,speed:60,up:6,size:.8});ring(x,y,30,{col:CR,life:.26,alpha:.25})},
  bl(x,y,s,e){if(e[5]==='r')return;const c=pc(s),p=room.P[s],d=inw(x,y)+0*(p?.aim||0),f=e[4]||.5;burst('spark',x,y,12,{n:9+9*f,col:c,col2:W0,dir:d,spread:1.5,speed:300,up:40,size:.8,life:.7});burst('glow',x,y,12,{n:1,col:c,size:.9,alpha:.45});ring(x,y,40+30*f,{col:c,life:.26,alpha:.45})},
  mp(x,y,s){ring(x,y,60,{col:pc(s),life:.24,alpha:.3})},
  g(x,y,s,e){const c=pc(s),d=inw(x,y),n=Math.min(3,.7+(e[4]||.4)*.5);burst('spark',x,y,14,{n:34*n,col:c,col2:CR,dir:d,spread:2.9,speed:520,up:250,life:1.35,size:1.15});burst('fine',x,y,14,{n:50*n,col:c,col2:W0,dir:d,spread:3,speed:300,up:230,life:1.8,grav:150,size:1.25});burst('glint',x,y,16,{n:9,col:c,col2:W0,dir:d,spread:2.8,speed:170,up:170,life:1.4});burst('shard',x,y,20,{n:6*n,col:c,dir:d,spread:3,size:.8});burst('dust',x,y,6,{n:7,col:c,dir:d,spread:3,alpha:.14,size:1.5});
   burst('glow',x,y,14,{n:1,col:c,size:2.4,alpha:.5,life:1.5});ring(x,y,150,{col:c,life:.62,alpha:.72,width:1.3});ring(x,y,82,{col:CR,life:.4,alpha:.35})},
  boom(x,y,s,e){burst('glow',x,y,16,{n:1,col:0xffc070,size:4,alpha:.75,life:1});burst('fire',x,y,12,{n:26,col:0x4a4340,speed:170,up:90,r:16,size:1.3});burst('smoke',x,y,20,{n:13,col:0x5c5452,col2:0x8a807a,speed:80,up:80,r:24,size:1.4,alpha:.34,life:1.1});burst('spark',x,y,14,{n:64,col:0xffb050,col2:0xfff0c0,speed:480,up:260,life:1.5,size:1.05});burst('ember',x,y,14,{n:30,col:0xff8030,col2:0xffc060,speed:160,up:170,r:16});burst('shard',x,y,10,{n:18,col:0x3a3230,col2:WALL[5]||0x5a5250,speed:300,up:260,life:1.2});burst('dust',x,y,4,{n:18,col:WALL[4],ring:1,r:20,speed:210,up:8,size:1.3,alpha:.26});ring(x,y,190,{col:0xffa860,life:.55,alpha:.8,width:1.6});shell(x,y,95,{col:0xffc890,life:.3,alpha:.55,flat:.6});mark(DK.scorch,x,y,64,11,.8,0)},
  out(x){const [gx,gz]=toW(x,0,A),[sx,sz]=shipP(x),c=pc(x),n=near(sx,sz);burst('glow',sx,sz,16,{n:1,col:0xffc890,size:3.4*n,alpha:.65,life:1.3});burst('fire',sx,sz,10,{n:16*n,col:0x5a5452,r:26,speed:80});burst('smoke',sx,sz,14,{n:16*n,col:0x5a585c,col2:0x8a868a,r:30,up:58,life:1.7,alpha:.36,size:1.15});burst('shard',sx,sz,12,{n:26,col:0xe4e4e2,col2:0x9a9aa2,r:22,speed:290,up:310,life:1.6,size:1.1});burst('shard',sx,sz,12,{n:20,col:c,r:22,speed:260,up:300,life:1.6});burst('spark',sx,sz,12,{n:60,col:0xffc070,col2:c,r:16,speed:400,up:280,life:1.7});burst('ember',sx,sz,12,{n:26,col:0xff9040,r:26,up:130,life:1.4});ring(gx,gz,230,{col:c,life:.8,alpha:.8,width:1.6});ring(sx,sz,120,{col:0xffd0a0,life:.45,alpha:.5})},
  ko(x,y,s){ring(x,y,170,{col:pc(s),life:.6,alpha:.6});burst('glint',x,y,16,{n:12,col:GOLD,col2:W0,speed:120,up:160,life:1.4})},
  phoenix(x,y){burst('ember',x,y,6,{n:60,col:0xffb040,col2:0xffe090,r:30,up:190,speed:70,life:1.4});burst('fire',x,y,6,{n:12,col:0x8a5a3a,r:22,up:90,speed:40});burst('glint',x,y,10,{n:12,col:GOLD,r:26,up:150});ring(x,y,170,{col:GOLD,life:.8,alpha:.7});shell(x,y,70,{col:GOLD,life:.6,flat:1})},
  sw(){ring(0,0,330,{col:ACC,life:.9,alpha:.6,width:1.4});burst('glint',0,0,o.bowl()-20,{n:18,col:ACC,col2:W0,speed:150,up:90,life:1.4,r:30});burst('fine',0,0,o.bowl()-20,{n:50,col:ACC,col2:CR,speed:220,up:90,life:1.6,r:30})},
  wave(x,y,s,e){const a=e[3]??0,all=o.aimAll();burst('fine',Math.cos(a)*BOWL*(all?0:1),Math.sin(a)*BOWL*(all?0:1),o.bowl(),{n:26,col:ACC,col2:W0,dir:all?null:a,spread:1.7,speed:110,up:80,r:all?BOWL:6,life:1.1,grav:300})},
  pu(x,y){ring(x,y,48,{col:CR,life:.5,alpha:.5});burst('fine',x,y,3,{n:16,col:CR,col2:ACC,r:14,ring:1,speed:12,up:150,grav:-20,life:1.2})},
  pg(x,y,s,e){const c=pc(s),k=PU_KEYS?.[e[4]],col=ICONS[k]?.col||'#ffffff';burst('fine',x,y,12,{n:26,col,col2:W0,speed:120,up:150,life:1.2});burst('glint',x,y,14,{n:7,col,col2:W0,up:130});if(k==='hp')burst('heal',x,y,8,{n:9,col:0x7ae0a4,r:30});burst('glow',x,y,14,{n:1,col,size:1.4});ring(x,y,74,{col:c,life:.42,alpha:.6});shell(x,y,30,{col,life:.28,alpha:.7,flat:1})},
  tr(x,y,s,e){burst('glint',x,y,12,{n:9+(e[5]>200?6:0),col:GOLD,col2:W0,speed:90,up:190,life:1.5});burst('fine',x,y,12,{n:22,col:GOLD,col2:pc(s),speed:120,up:190,life:1.4});ring(x,y,90,{col:GOLD,life:.5,alpha:.5})},
  cb(x,y,s,e){const [a,b]=shipP(s);burst('glint',a,b,10,{n:3+2*(e[4]||2),col:pc(s),col2:W0,r:36,speed:20,up:130,life:1.1})},
  sp(x,y){burst('spark',x,y,10,{n:20,col:CR,speed:260,up:80});burst('fine',x,y,10,{n:16,col:CR,speed:120});ring(x,y,60,{col:CR,life:.3,alpha:.5})},
  ls(x,y,s){const [a,b]=toW(s,0,A);ring(a,b,170,{col:RED_,life:.8,alpha:.55});burst('ember',a,b,8,{n:16,col:RED_,r:70,up:80})},
  rsp(x,y,s){const [a,b]=shipP(s),c=pc(s);burst('fine',a,b,2,{n:44,col:c,col2:W0,r:46,speed:8,up:170,grav:-30,life:1.5});ring(a,b,100,{col:c,life:.6,alpha:.6});shell(a,b,64,{col:c,life:.6,flat:.8,alpha:.7})},
  crown(x,y,s){const [a,b]=shipP(s);burst('glint',a,b,14,{n:16,col:GOLD,col2:W0,r:30,speed:40,up:190,life:1.6});burst('fine',a,b,14,{n:26,col:GOLD,r:30,speed:50,up:190,life:1.5});ring(a,b,90,{col:GOLD,life:.6,alpha:.5})},
  pulse(x,y,s,e){const r=e[4]||140,c=pc(s);shell(x,y,r,{col:c,life:.36,flat:.42,alpha:.95});ring(x,y,r,{col:c,life:.36,alpha:.9,width:1.7});burst('dust',x,y,3,{n:16,col:WALL[4],ring:1,r:18,speed:r*2.6,up:4,size:.9,alpha:.17,life:.7});burst('fine',x,y,8,{n:26,col:c,col2:W0,ring:1,r:14,speed:r*3,up:26,drag:4,life:.75,size:.9});burst('glow',x,y,12,{n:1,col:c,size:1.6*near(x,y),alpha:.35})},
  shb(x,y,s){const c=pc(s);hits[s]=0;hitA[s]=Math.atan2(y-shipP(s)[1],x-shipP(s)[0]);burst('spark',x,y,14,{n:12,col:c,col2:W0,dir:hitA[s],spread:2.2,speed:220,up:70,size:.8,life:.7});burst('glow',x,y,14,{n:1,col:c,size:.7});ring(x,y,30,{col:c,life:.2,alpha:.4})},
  ult(x,y,s,e){const r=e[4]||300,c=pc(s),n=near(x,y);shell(x,y,r,{col:c,life:.75,flat:.6,alpha:1});ring(x,y,r*1.15,{col:c,life:.75,alpha:.95,width:2.2});ring(x,y,r*.7,{col:W0,life:.5,alpha:.4});burst('dust',x,y,4,{n:26,col:WALL[4],ring:1,r:26,speed:r*2.1,up:8,size:1.4,alpha:.2,life:1.1});burst('fine',x,y,10,{n:80,col:c,col2:W0,ring:1,r:18,speed:r*2.4,up:90,drag:3,life:1.5});burst('glint',x,y,14,{n:14,col:c,col2:W0,speed:200,up:150,life:1.4});burst('glow',x,y,16,{n:1,col:c,size:3*n,alpha:.45,life:1.8})},
  use(x){const [a,b]=shipP(x),c=pc(x);burst('fine',a,b,8,{n:26,col:c,col2:W0,r:30,speed:40,up:130});burst('glint',a,b,10,{n:6,col:W0,r:30,up:100});ring(a,b,70,{col:c,life:.35,alpha:.45})},
  rend(){for(let i=0;i<N;i++){const p=room.P[i];if(p.lives>0&&!p.disabled){const [a,b]=shipP(i),k=near(a,b);burst('paper',a,b,10,{n:16*k,col:pc(i),col2:CR,r:24,speed:90,up:330});burst('fine',a,b,10,{n:18*k,col:pc(i),col2:W0,r:24,speed:90,up:300,life:1.8,grav:140})}}},
  mend(){burst('glint',0,0,30,{n:24,col:GOLD,col2:W0,speed:160,up:260,life:2})},
  coin(x,y,s,e){burst('glint',x,y,14,{n:Math.min(6,2+(e[4]||1)),col:GOLD,col2:W0,r:20,speed:24,up:120})},
  cfx(x,y,s,e){const k=e[4],c=k==='heal'?0x7ae0a4:k==='shield'?0x8fc3d9:k==='crit'?0xff8a3a:k==='phoenix'?0xffc050:pc(s);if(k==='skip'||k==='buy')return;burst(k==='heal'?'heal':'glint',x,y,12,{n:7,col:c,col2:k==='heal'?c:W0,r:18});burst('fine',x,y,10,{n:14,col:c,col2:W0});ring(x,y,44,{col:c,life:.32,alpha:.4})},
  // map events
  mevh(x,y,s){const c=pc(s);if(KIND===4){burst('fire',x,y,20,{n:12,col:0x4a403c});burst('spark',x,y,18,{n:40,col:0xffb050,col2:0xfff0c0,dir:Math.atan2(y,x),spread:2.6,speed:320,up:220,life:1.3});burst('shard',x,y,18,{n:12,col:0x3a3030,dir:Math.atan2(y,x),spread:2.6,speed:190,up:230});burst('ember',x,y,18,{n:14,col:0xff9040})}else{burst('spark',x,y,16,{n:30,col:c,col2:W0,speed:270,up:160});burst('shard',x,y,16,{n:8,col:KIND===0?0x54404a:c})}burst('glow',x,y,18,{n:1,col:KIND===4?0xffb060:c,size:2});ring(x,y,120,{col:c,life:.45,alpha:.7})},
  mevx(x,y,s){const c=s>=0?pc(s):PALE;burst('spark',x,y,14,{n:34,col:0xffd8a0,col2:VIO,speed:480,up:70,life:1.2});burst('fine',x,y,14,{n:30,col:c,col2:W0,speed:260,up:80,life:1.4});ring(x,y,150,{col:0xf2c48a,life:.42,alpha:.8,width:1.5});ring(x,y,80,{col:VIO,life:.32,alpha:.6});shell(x,y,60,{col:0xffe0b0,life:.26,flat:1,alpha:.6})},
  mevv(){burst('fire',0,0,122,{n:9,col:0x5a504c,r:14,up:150,speed:50});burst('spark',0,0,122,{n:34,col:0xffa040,col2:0xffe0a0,r:10,speed:150,up:400,life:2,drag:.8});burst('smoke',0,0,126,{n:6,col:0x5a5250,r:14,up:80,alpha:.4,size:1.4})},
  mevg(x,y,s){const d=inw(x,y);burst('glow',x,y,13,{n:1,col:0xffe0a0,size:.8*near(x,y),alpha:.75,life:.4});burst('spark',x,y,13,{n:8,col:0xffd070,col2:W0,dir:d,spread:.9,speed:380,up:30,size:.8,life:.4});burst('smoke',x,y,13,{n:2,col:0xb0acb0,size:.42,alpha:.2,dir:d,spread:.8,speed:70,up:22,life:.5});burst('shard',x,y,14,{n:1,col:0xd8a840,size:.8,dir:d+1.9,spread:.6,speed:90,up:170})},
  mevf(x,y){burst('ice',x,y,14,{n:30,col:0xcfeefa,col2:W0,speed:190,up:220});burst('snow',x,y,14,{n:26,col:W0,speed:110,up:90});burst('smoke',x,y,8,{n:7,col:0xe4f4fc,alpha:.22});ring(x,y,130,{col:ICE,life:.5,alpha:.8});mark(DK.frost,x,y,86,5,.8,ICE)},
  mevb(x,y){burst('fine',x,y,8,{n:36,col:0xf0f4e4,speed:240,up:120});burst('paper',x,y,8,{n:14,col:0xe8ecdc,speed:180,up:100,size:.6,life:.6,alpha:.7});burst('dust',x,y,5,{n:8,col:0xd8e0c8,alpha:.16});ring(x,y,120,{col:0xe4eadc,life:.4,alpha:.7})},
  mevn(x,y){burst('fine',x,y,8,{n:9,col:0xf0f4e4,speed:50,up:50});ring(x,y,40,{col:0xe4eadc,life:.3,alpha:.35})},
  mevc(x,y){burst('glow',x*.5,y*.5,200,{n:1,col:PALE})},
  mevp(){ring(0,0,130,{col:EVC,life:.7,alpha:.6});burst('fine',0,0,4,{n:26,col:EVC,col2:W0,ring:1,r:104,speed:10,up:120,grav:-20,life:1.2})},
  mevw(){ring(0,0,260,{col:EVC,life:.9,alpha:.75,width:1.8});burst('fine',0,0,4,{n:40,col:EVC,col2:W0,ring:1,r:104,speed:26,up:150,grav:-20,life:1.5})},
  mevs(){ring(0,0,420,{col:EVC,life:1,alpha:.8,width:2});burst('fine',0,0,12,{n:70,col:EVC,col2:CR,speed:300,up:240,life:1.7});burst('dust',0,0,4,{n:26,col:WALL[4],ring:1,r:40,speed:260,up:10,size:1.8,alpha:.22,life:1.4})},
  meve(x,y,s,e){ring(0,0,380,{col:CR,life:.9,alpha:.5});if(KIND===4&&e[4]){burst('glow',0,0,60,{n:1,col:0xffb060,size:6,alpha:.7,life:2});burst('fire',0,0,50,{n:34,col:0x4a4240,r:44,h:50,speed:150,up:120,size:1.7,life:1.5});burst('smoke',0,0,50,{n:26,col:0x4e4644,col2:0x7a6e68,r:56,h:40,speed:90,up:80,size:2.2,life:1.7,alpha:.5});burst('shard',0,0,60,{n:60,col:0x4a4040,col2:0x2e2828,r:44,h:50,speed:360,up:430,size:2.2,life:1.7});burst('spark',0,0,60,{n:110,col:0xffa040,col2:0xffe8b0,r:30,speed:520,up:460,life:2.1,size:1.2});burst('ember',0,0,60,{n:60,col:0xff8a30,r:60,speed:150,up:170,life:1.7,size:1.2});shell(0,0,200,{col:0xffb070,life:.5,alpha:.7});mark(DK.scorch,0,0,110,12,.8,0)}}};
 const EVC=new THREE.Color(o.evc||0xf0b44c),hits=new Float32Array(8).fill(9),hitA=new Float32Array(8);
 const BIG=new Set(['g','boom','out','ult','phoenix','rend','mend','meve','mevs']); // goals and other big moments keep most of their sparks, however full the arena is
 function event(e){const f=EVF[e[0]];if(!f)return;const a=amt;if(BIG.has(e[0]))amt=amtB;f(e[1],e[2],e[3],e);amt=a}
 // ---------- 10. every frame: trails, fields, shields, hazards; then one upload each ----------
 const emT={};let hzN=0;const rate=(b,r,dt)=>{b.em+=r*dt*amt;const n=Math.floor(b.em);b.em-=n;return Math.min(n,4)};
 const TS={}; // trail looks: life, width, alpha, style, glow
 function balls(SB,live,dt){const tk=1-.42*cl((SB.length-14)/40,0,1); // many balls: shorter trails
  for(let i=0;i<SB.length;i++){const b=SB[i],s=slotOf(b.id??i),z=b.z||0,h=fl(b.x,b.y)+BR0+z,q=b.t,o_=b.last>=0?PC[b.last]:IDLE;
   if(s.seen>=0&&T-s.seen>.4){s.n=0}
   if(s.n){const dx=b.x-s.x,dy=b.y-s.y;if(dx*dx+dy*dy>170*170)s.n=0}
   if(s.cap<0&&b.cap>=0&&live){const c=pc(b.cap);ring(b.x,b.y,26,{col:c,life:.22,alpha:.45});burst('fine',b.x,b.y,12,{n:9,col:c,col2:W0,speed:46,up:36,life:.6})} // caught by a magnet
   s.cap=b.cap??-1;s.seen=T;
   // corners between two frames come from the engine's own short memory
   if(live&&b.trail&&!z&&s.ck>=0)for(let j=Math.max(0,b.trail.length-8);j<b.trail.length-1;j++){const t=b.trail[j];if(t[2]>s.ck+.004)push(s,t[0],fl(t[0],t[1])+BR0,t[1],T-Math.max(0,clock-t[2]))}
   s.ck=live?clock:-1;push(s,b.x,h,b.y,T);s.x=b.x;s.y=b.y;
   if(b.web>0&&b.web<9||b.cap===0&&FP||MEV.hidden(room,b.x,b.y))continue;
   const sp=Math.hypot(b.vx||0,b.vy||0),R0=(BALL_TYPES[q]?.r||10)/10*BR0,m=cl((sp-140)/420,0,1);
   if(b.t==='gh'&&!Engine.ghostVis(room,b))continue;
   if(q==='co')ribbon(s,b.x,h,b.y,.62*tk,R0*1.05,.86,.95,1,.66,1,.9,o_.r*.6+.2,o_.g*.6+.25,o_.b*.6+.4);
   else if(b.cz>0)ribbon(s,b.x,h,b.y,.55*tk,R0*1.1,1,.84,.6,.6,1,.9,.66,.5,.95);
   else if(q==='fb')ribbon(s,b.x,h,b.y,.3*tk,R0*1.05,1,.6,.2,.7,1,.9,.6,.14,.05);
   else if(b.hot>0)ribbon(s,b.x,h,b.y,.26*tk,R0*.95,1,.56,.24,.66,1,.85,o_.r,o_.g,o_.b);
   else if(q==='bu')ribbon(s,b.x,h,b.y,.13,R0*.55,1,.86,.5,.8,0,.9);
   else if(b.bolt>0)ribbon(s,b.x,h,b.y,.24*tk,R0*.8,o_.r,o_.g,o_.b,.7,0,.8);
   else if(q==='gv')ribbon(s,b.x,h,b.y,.34*tk,R0*1.05,.72,.62,1,.6,1,.7,.36,.26,.7);
   else if(q==='mr')ribbon(s,b.x,h,b.y,.3*tk,R0*.9,.72,.72,.76,.3,1,.1);
   else if(m>0)ribbon(s,b.x,h,b.y,.17*tk,R0*.74,o_.r,o_.g,o_.b,.42*m,0,.5);
   if(!live||dt<=0)continue;
   if(q==='fb'||b.hot>0){for(let n=rate(s,q==='fb'?46:26,dt);n--;)emit(b.x+(rnd()-.5)*8,h+rnd()*5,b.y+(rnd()-.5)*8,(rnd()-.5)*50+b.vx*.12,30+rnd()*50,(rnd()-.5)*50+b.vy*.12,.35+rnd()*.5,1,.55+rnd()*.3,.2,1,1.3+rnd(),.3,12,.95,2,-20,0,6);
    if(q==='fb'&&rnd()<dt*16*amt)emit(b.x,h,b.y,b.vx*.1,26,b.vy*.1,.5,.3,.26,.25,2,6,15,2+(rnd()*4|0),.6,2,-40,0,4)}
   else if(q==='co'){for(let n=rate(s,60,dt);n--;)emit(b.x+(rnd()-.5)*10,h+(rnd()-.5)*8,b.y+(rnd()-.5)*10,(rnd()-.5)*60+b.vx*.2,(rnd()-.3)*50,(rnd()-.5)*60+b.vy*.2,.4+rnd()*.7,.8,.93,1,1,1.2+rnd()*.8,.2,rnd()<.25?10:0,.9,1.8,z>2?-1:60,0,5)}
   else if(q==='mr'){for(let n=rate(s,z>2?30:9,dt);n--;)emit(b.x+(rnd()-.5)*14,h-4,b.y+(rnd()-.5)*14,(rnd()-.5)*30,8,(rnd()-.5)*30,.8,.7,.7,.72,0,3,10,2+(rnd()*4|0),.28,2,-2,0,3)}
   else if(q==='gv'){for(let n=rate(s,34,dt);n--;){const a=rnd()*tau,R=40+rnd()*70;emit(b.x+Math.cos(a)*R,h-2+rnd()*8,b.y+Math.sin(a)*R,b.vx-Math.cos(a)*R*1.9-Math.sin(a)*60,4,b.vy-Math.sin(a)*R*1.9+Math.cos(a)*60,.5,.68,.58,1,.8,1.1,.4,0,.8,.3,-1,0,0)}}
   else if(q==='sm'){for(let n=rate(s,14,dt);n--;)emit(b.x+(rnd()-.5)*10,h+rnd()*4,b.y+(rnd()-.5)*10,(rnd()-.5)*18+b.vx*.08,12+rnd()*12,(rnd()-.5)*18+b.vy*.08,.9,.72,.74,.8,0,3,9,2+(rnd()*4|0),.3,1.5,-6,0,4)}
   else if(q==='fr'){for(let n=rate(s,15,dt);n--;)emit(b.x+(rnd()-.5)*14,h+(rnd()-.4)*12,b.y+(rnd()-.5)*14,(rnd()-.5)*22,8+rnd()*16,(rnd()-.5)*22,.7+rnd()*.5,.86,.96,1,.5,1.5+rnd(),.6,rnd()<.4?8:0,.85,1.5,20,0,8)}
   else if(b.bomb){for(let n=rate(s,30,dt);n--;)emit(b.x,h+R0*1.15,b.y,(rnd()-.5)*70,40+rnd()*70,(rnd()-.5)*70,.18+rnd()*.25,1,.78,.4,1,.9,.3,1,1,3,240,.03,0);if(rnd()<dt*10*amt)emit(b.x,h+R0*1.2,b.y,0,24,0,.8,.5,.48,.48,0,2,8,2+(rnd()*4|0),.3,1,-10,0,4)}
   else if(b.cz>0){for(let n=rate(s,40,dt);n--;)emit(b.x+(rnd()-.5)*12,h+(rnd()-.5)*10,b.y+(rnd()-.5)*12,(rnd()-.5)*50,(rnd()-.5)*40,(rnd()-.5)*50,.4+rnd()*.5,rnd()<.5?1:.7,.75,rnd()<.5?.6:1,1,1.3,.3,0,.9,1.5,-1,0,6)}}
  for(let i=0;i<SLN;i++){const s=HS[i];if(s.id===null)continue;if(s.ext){const j=((s.h-1+HN)%HN)*4;ribbon(s,s.q[j],s.q[j+1],s.q[j+2],s.lf,s.w,s.c.r,s.c.g,s.c.b,s.al,s.st,s.add);if(T-s.seen>s.lf)s.id=null}else if(T-s.seen>.5||s.seen>T)s.id=null}}
 let BR0=o.BR,FP=false;const eyeW=new THREE.Vector3(),sv=new THREE.Vector3();
 function seatsFx(SP,live,dt,playing_){
  for(let i=0;i<N;i++){const p=SP[i],on=p.lives>0&&!p.disabled,c=PC[i],m=on&&!!p.mag;hits[i]+=dt;
   pull[i]+=((m?1:0)-pull[i])*Math.min(1,dt*(m?14:9));if(!m&&pull[i]<.02)pull[i]=0;const mu=MU.uM.value[i],[x,z]=toW(i,p.u,PY);
   if(pull[i]>.02){const pu=!!p.pulse,rr=m?(pu?pulseRange(p):reach(p)):mu.z,q=m?Math.min(1,p.ch/(pu?pulseCharge(p):charge(p))):0,cc=pu&&i===0?CR:c;mu.set(x,z,rr,pull[i]*(pu?.55+.45*q:1));MU.uC.value[i].set(cc.r,cc.g,cc.b,pu?1:0);
    dec(DK.field,x,z,0,rr,0,pu?1:0,.72*pull[i],cc,.65,1.6,(i*tau/N)-Math.PI/2+(m&&!pu?(p.aim||0)*1.48:0),q);
    if(pu&&q>.05)dome(1,x,fl(x,z)+4,z,26+20*q+(q>=1&&!RED?1.5*Math.sin(T*5):0),.7,.25,.2+.5*q,cc,.7);magM.visible=true}
   else mu.w=0;
   // the shield: a glass dome of fine hexagons that opens softly and thins out before it ends
   const s=room.P[i].shd||0;if(s>0&&p.lives>0){const R0=shieldR(p)*Math.min(1,.55+(1-Math.max(0,s-Math.max(1,cfg.ultDur)+.25)*4)*.45),fd=s<1.2?.5+.5*Math.cos(s*(RED?0:6)):1;dome(0,x,fl(x,z)-2,z,R0,.62,0,.45+.55*fd,c,.55,hits[i],hitA[i],i===0?1:0);dec(DK.soft,x,z,R0-9,R0+5,0,0,.38*(.5+.5*fd),c,.8,1.8)}
   if(!on)continue;
   if(p.ult>=1&&!(FP&&i===0)){const w=width(p)*.5+20,al=.75;for(let a2=0;a2<2;a2++){const a0=T*1.5+a2*Math.PI;if(rn+40>RN)break;for(let j=-1;j<=15;j++){const f=cl(j,0,14)/14,a=a0-f*1.9,X=p.u+Math.cos(a)*w,Y=PY+Math.sin(a)*27,hx=fl(p.u,PY)+17+5*Math.sin(a*2+T),[wx_,wz_]=toW(i,X,Y),[tx,tz]=toW(i,-Math.sin(a)*w,Math.cos(a)*27);pair(wx_,hx,wz_,tx,5,tz,j<0||j>14?0:2.6*(1-f),c.r*.5+.5,c.g*.5+.5,c.b*.5+.5,al*(1-f),f,0,0,.9)}}} // ultimate ready: two quiet arcs circle the ship
   if(live&&dt>0&&Math.abs(p.vu)>(cfg.move||460)*1.3){emT[i]=(emT[i]||0)+dt*46*amt;while(emT[i]>=1){emT[i]--;const sd=-Math.sign(p.vu),[ex,ez]=toW(i,p.u+sd*width(p)*.95,PY+(rnd()-.5)*22),[vx,vz]=toW(i,sd*(60+rnd()*90),(rnd()-.5)*30);emit(ex,fl(ex,ez)+5+rnd()*8,ez,vx,6+rnd()*20,vz,.22+rnd()*.3,c.r*.6+.4,c.g*.6+.4,c.b*.6+.4,1,1.3,.3,1,.8,2,-1,.03,1)}}
  }
  // tethers, bright lines from ship to every held ball
  for(let i=0;i<fSB.length;i++){const b=fSB[i];if(b.cap<0||b.cap===0&&FP)continue;const p=SP[b.cap];if(!p||!p.mag)continue;const [x,z]=toW(b.cap,p.u,PY-14);line(x,fl(x,z)+14,z,b.x,fl(b.x,b.y)+BR0,b.y,1.5,PC[b.cap],.75,2,5,.8,8)}}
 let fSB=[];
 // the aim line: thin flowing dashes to the wall it will reach, the first bounce fainter
 function aim(i){const h=room.P[i];if(!h||!(h.mag&&!h.pulse||MEV.isGun(room,i))||h.lives<=0||h.disabled)return;const me=i===0,C_=room.c;let x,y;if(FP&&me){x=h.u;y=PY-36}else{[x,y]=toW(i,h.u,PY-40);for(const b of room.balls)if(b.cap===i){x=b.x;y=b.y;break}}
  let [dx,dy]=toW(i,Math.sin(h.aim*1.48),-Math.cos(h.aim*1.48));for(let g=0;g<2;g++){const [u,v,ix]=Engine.rayHit(C_,x,y,dx,dy),lx=u*C_.cs[ix]+v*C_.sn[ix],ok=room.P[ix].lives>0&&Math.abs(lx)<C_.G,c=me?ok?PC[ix]:CR:PC[i],L=Math.hypot(u-x,v-y);line(x,0,y,u,0,v,FP?1.1:me?1.5:1.2,c,(g?.34:.85)*(me?1:.62),3,0,.4,Math.max(4,Math.min(me?36:18,Math.ceil(L/(me?26:44)))),12);
   if(ok){dec(DK.mark,u,v,0,me?13:10,0,0,(g?.5:.95)*(me?1:.7),c,.5,3);break}const nx=-C_.sn[ix],ny=C_.cs[ix],d=dx*nx+dy*ny;dx-=2*d*nx;dy-=2*d*ny;x=u-nx*2;y=v-ny*2}}
 const HK={vn:0,sd:1,dd:2,ic:3,gw:4},hzC={};
 function hazards(dt){let np=0;if(room.ph!=='lobby'&&playing)for(const h of room.hz||[]){const [x,y]=Engine.hzPos(room,h),gt=room.gt||0,k=room.mode==='practice'||room.mode==='daily'&&(room.tw||[]).includes('storm')?1:cl((gt-50)/15,0,1),a=.42+.5*k,c=hzC[h.k]??=new THREE.Color(HAZARDS[h.k]?.col||'#fff');
   if(h.k==='ip'){pillar(np++,x,y,h.r*1.05,50);dec(DK.frost,x,y,0,h.r*1.9,0,.3,.55*a,ICE,.2);continue}
   dec(DK.hazard,x,y,0,h.r,0,HK[h.k]??1,a,c,h.k==='gw'?.7:h.k==='dd'?.1:0,1.5,(h.x*.013+h.r)%7);
   if(dt>0&&(h.k==='dd'||h.k==='gw')){emT[h.k]=(emT[h.k]||0)+dt*(h.k==='dd'?70:22)*amt;while(emT[h.k]>=1){emT[h.k]--;const q=rnd()*tau,f=rnd(),r=h.k==='dd'?6+h.r*.62*f:h.r*(.4+.6*f),v=h.k==='dd'?190:60;emit(x+Math.cos(q)*r,fl(x,y)+3+(h.k==='dd'?f*62:rnd()*8),y+Math.sin(q)*r,-Math.sin(q)*v-Math.cos(q)*r*1.6,h.k==='dd'?34:4,Math.cos(q)*v-Math.sin(q)*r*1.6,.55,c.r,c.g,c.b,h.k==='dd'?.1:1,h.k==='dd'?(rnd()<.2?6:1.1):1.2,h.k==='dd'?.8:.3,h.k==='dd'&&rnd()<.2?2+(rnd()*4|0):0,h.k==='dd'?.6:.8,2.4,-1,0,2)}}}
  if(pil)pil.count=np}
 const puC={};
 function pickups(){if(!playing)return;for(const q of room.pu||[]){const c=puC[q.k]??=new THREE.Color(ICONS[q.k]?.col||PICKUPS[q.k]?.col||'#fff'),al=q.t<3?.55+.45*Math.cos(q.t*(RED?0:7)):1,h=14+Math.sin(clock*3+q.id)*4;dec(DK.pick,q.x,q.y,0,25,0,0,.8*al,c,.75);dome(2,q.x,fl(q.x,q.y)+h,q.y,15.5,1,0,al,c,.35)}}
 function frame(dt,f){
  T+=dt;U.uT.value=T;glows=Math.max(0,glows-dt*30);amtB=Q*cl(VFX.opt.parts??1,0,2)*(VFX.reduced()?.5:1);amt=amtB*(f.thin??1);amtB=Math.max(amt,amtB*.7);U.uSz.value=.6+.4*cl(VFX.opt.partSize??1,.2,3);FP=o.fp();U.uFp.value=FP?1:0;U.uPx.value=f.px;U.uEye.value.copy(f.eyeL);U.uWell.value.set(wl.x,wl.z,wl.k*o.WELL,o.WELLW);
  U.uSun.value.copy(o.sunD).transformDirection(f.cam.matrixWorldInverse);U.uLit.value.copy(sun.color).multiplyScalar(cl(sun.intensity*.85,.3,1.2));U.uAmb.value.copy(f.hemi.color).multiplyScalar(cl(f.hemi.intensity*.62,.25,.8));
  // immediate things (calls from other files since the last frame are already in the buffers)
  fSB=f.SB;if(f.playing){balls(f.SB,f.live,dt);magM.visible=false;seatsFx(f.SP,f.live,dt);if(f.live)for(let i=N;i--;)aim(i);hazards(dt);pickups()}else{magM.visible=false;balls(f.SB,f.live,dt);seatsFx(f.SP,f.live,dt)}
  const H8=MU.uM.value[8];if(wl.k>.02){H8.set(wl.x,wl.z,215,wl.k*(f.dir||1));MU.uC.value[8].set(1,.74,.46,2);magM.visible=true}else H8.w=0;
  for(const s of rings)if(s.t<s.d){s.t+=dt;const k=Math.min(1,s.t/s.d),e=1-(1-k)*(1-k)*(1-k),r=Math.max(5,s.r*e);dec(1,s.x,s.y,Math.max(0,r*.62-8),r+5,k,s.w,s.al,s.c,.8,s.z)}
  for(const s of marks)if(s.t<s.d){s.t+=dt;const k=s.t/s.d;dec(s.k,s.x,s.y,0,s.r,k,s.p,s.al*Math.min(1,s.t*12)*Math.min(1,(1-k)*3),s.c,s.k===DK.frost?.2:0,1)}
  for(const s of shells)if(s.t<s.d){s.t+=dt;const k=Math.min(1,s.t/s.d),e=1-(1-k)*(1-k)*(1-k);dome(1,s.x,fl(s.x,s.y)+2,s.y,s.r*e,s.w,k,s.al,s.c,.65)}
  for(const s of stars)if(s.t<1.1){s.t+=dt;const a=Math.sin(Math.min(1,s.t/1.1)*Math.PI),x=s.x+s.a*s.t,y=s.y+s.b*s.t,z=s.z+s.c*s.t;if(rn+24<RN)line(x-s.a*.22*a,y-s.b*.22*a,z-s.c*.22*a,x,y,z,7,starC,.8*a,0,0,1,4)}
  for(const a of airs)if(a.m.visible||a.k>0)a.step(dt);for(const a of MOTE)a.set((RED?.5:1)*cl(VFX.opt.parts??1,0,1)*(f.calm??1));
  const up=(b,m,n,s)=>{m.visible=n>0;if(n){b.updateRange.offset=0;b.updateRange.count=n*s;b.needsUpdate=true}};
  up(db,decM,dn,DS);dg.instanceCount=dn;up(gb,domM,gn,GS);gg.instanceCount=gn;up(rb,ribM,rn,RS);rg.setDrawRange(0,Math.max(0,rn/2-1)*6);api_.stat.d=dn;api_.stat.g=gn;api_.stat.r=rn;dn=gn=rn=0;
if(hi>=0){const u=pb.updateRange;if(u.count!==-1){lo=Math.min(lo,u.offset/ST);hi=Math.max(hi,(u.offset+u.count)/ST-1)}u.offset=lo*ST;u.count=(hi-lo+1)*ST;pb.needsUpdate=true}lo=PN;hi=-1;
  while(pTop>0&&dead(pTop-1))pTop--;if(pi>pTop)pi=pTop;if(pi>=256){let j=0;while(j<256&&dead(j))j+=5;if(j>=256)pi=0} // start again at the front as soon as it is free there
  partM.visible=pTop>0;pg.instanceCount=Math.max(1,pTop);api_.stat.p=pTop;
 }
 const api_={burst,emit,ring,shell,trail,smoke,event,frame,weather,far,storm,rainWind,kit:{mesh,mat,air,quadG,FLG,PXG,SPF},jets,volcano,spider,hatG,sirenG,iceA,iceMat,stat:{d:0,g:0,r:0,p:0},DK,amount:()=>amt,
  scorch:(x,y,r=60,life=10)=>mark(DK.scorch,x,y,r,life,.8,0),frost:(x,y,r=80,life=5,col=ICE)=>mark(DK.frost,x,y,r,life,.8,col),
  // for one frame (call again every frame): a dome, a floor picture, a line. Heights here are above the floor
  dome:(x,y,z,r,o=NO)=>{setCol(o.col);dome(o.kind==='shield'?0:o.kind==='wave'?1:2,x,fl(x,y)+z,y,r,o.flat??1,o.k??0,o.alpha??1,tcc,o.glow??.5)},
  decal:(kind,x,y,r,o=NO)=>{setCol(o.col);dec(DK[kind]||11,x,y,o.r0||0,r,o.k??0,o.p??0,o.alpha??.8,tcc,o.glow??.5,1.5,o.ang||0,o.q||0)},
  web:(x,y,r,p,full_,al,c)=>dec(DK.web,x,y,0,r,0,p,al,c,.15,3,0,full_),arc:(r0,r1,f,al,c,on)=>dec(DK.arc,0,0,r0,r1,0,f,al,c,.35,1.8,-Math.PI/2,on),halo:(x,y,h,r0,r1,al,c)=>dec(DK.soft,x,y,r0,r1,0,0,al,c,.8,-h),
  beam:(x0,y0,z0,x1,y1,z1,o=NO)=>{setCol(o.col);line(x0,fl(x0,y0)+z0,y0,x1,fl(x1,y1)+z1,y1,o.width??2,tcc,o.alpha??.8,o.style==='dash'?3:o.style==='smooth'?0:2,o.wave??0,o.glow??.8,o.n??10)},
  dispose(){if(I===api_)I=null}};
 const tcc=new THREE.Color(),setCol=c=>{if(c==null)tcc.set(0xffffff);else if(c.isColor)tcc.copy(c);else tcc.set(c)};
 I=api_;return api_}
return {make,KINDS,SP,atlasRT:()=>ATL&&ATL.rt,burst:own('burst'),ring:own('ring'),shell:own('shell'),trail:own('trail'),smoke:own('smoke'),dome:own('dome'),decal:own('decal'),beam:own('beam'),scorch:own('scorch'),frost:own('frost'),event:own('event'),get on(){return !!I},get now(){return I}}})();
