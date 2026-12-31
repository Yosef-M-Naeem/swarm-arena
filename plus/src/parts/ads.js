// ===== FLYING ADS: one carrier per map pulls the words 'made by Gochila' past the arena, as rarely as the city Zeppelin always came by =====
// One mesh, one material and one picture of the text for all maps. Rhythm (measured on the old Zeppelin): one turn in 2 pi / .013 = 483 s, 161 s of it in view.
// It always flies beyond the far edge of the arena, so it can never cover the floor or a ball. Tests: ADS.show() brings it into view at once.
const ADS=(()=>{
 const TXT='made by Gochila',tau=Math.PI*2,PER=tau/.013,WIN=230,MID=29.5,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),ss=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)};
 let pic=null,cur=null;
 // top of the picture: the words on one line (1024 x 140), below on two lines for the flag (640 x 320)
 function text(){if(pic)return pic;const c=document.createElement('canvas');c.width=1024;c.height=512;pic=new THREE.CanvasTexture(c);pic.anisotropy=8;pic.userData={keep:true};
  // two hands: a quiet 'made by' and the name in brush letters
  const w=(g,s,x,y,z)=>{g.font=(s==='Gochila'?'400 '+z+'px Gochi':'500 '+z+'px Space')+',system-ui,sans-serif';g.fillText(s,x,y);return g.measureText(s).width};
  const draw=()=>{const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,512);g.fillStyle='#fff';g.textBaseline='alphabetic';g.textAlign='left';if('letterSpacing' in g)g.letterSpacing='5px';w(g,'made by',150,92,60);if('letterSpacing' in g)g.letterSpacing='1px';w(g,'Gochila',462,106,132);
   g.textAlign='center';if('letterSpacing' in g)g.letterSpacing='6px';w(g,'made by',320,262,74);if('letterSpacing' in g)g.letterSpacing='1px';w(g,'Gochila',314,412,170);if('letterSpacing' in g)g.letterSpacing='0px';pic.needsUpdate=true};
  draw();Promise.all([document.fonts?.load('500 90px Space'),document.fonts?.load('90px Gochi','Gochila')]).then(draw,()=>{});return pic}

 // ---------- models: +x = forward, +z = towards you. aP = hub + how a part moves: 1 propeller, 2 rotor, 3 cloth, 4 wing, 5 flame, 6 cloth on a flagpole. aQ = roll ----------
 // k: 0 paint, 1 lamp, 2 the text, 3 glass
 function kit(G){const b=G.B(),n=b.n,tags=[],sg=[],o={b,
   tag(f,p,q){const a=n();f();tags.push([a,n(),p||[0,0,0,0],q||0]);return o},
   // turned body along x: rings [[radius, x], ...]
   hull:(r,c,k=0,p=[0,0,0],s=[1,1,1],seg=16)=>b.lathe(r,seg,{p,r:[0,0,-Math.PI/2],s:[s[1],s[0],s[2]],c,k}),
   sign:(x0,x1,y,h,z,c,p,two)=>sg.push([x0,x1,y,h,z,c,p||[0,0,0,0],two]),
   banner(x1,w,y,c,rod=0xd8d0c0){const h=w/7.3;o.sign(x1-w,x1,y,h,.7,c,[x1,w,0,3]);o.tag(()=>{b.box(3.5,h+10,3.5,x1+1,y,0,rod)});return h},
   done(){const g=b.done(),N=n(),P=[...g.attributes.position.array],R=[...g.attributes.normal.array],C=[...g.attributes.color.array],K=[...g.attributes.aK.array],I=[...g.index.array],U=new Array(N*2).fill(0),A=new Array(N*4).fill(0),Q=new Array(N).fill(0),cc=new THREE.Color();
    for(const [a,e,p,q] of tags)for(let i=a;i<e;i++){for(let j=0;j<4;j++)A[i*4+j]=p[j];Q[i]=q}
    // both sides carry their own words, so they are never mirrored
    for(const [x0,x1,y,h,z,c,p,two] of sg)for(const s of [1,-1]){const o0=P.length/3,m=24;cc.set(c);for(let i=0;i<=m;i++)for(const e of [0,1]){const t=i/m;P.push(x0+(x1-x0)*t,y+(e-.5)*h,z*s);R.push(0,0,s);C.push(cc.r,cc.g,cc.b);K.push(2);const u=s>0?t:1-t;U.push(...(two?[u*.625,1-(492-e*320)/512]:[u,1-(140-e*140)/512]));A.push(...p);Q.push(0)}
     for(let i=0;i<m;i++){const a=o0+i*2;I.push(...(s>0?[a,a+2,a+1,a+1,a+2,a+3]:[a,a+1,a+2,a+1,a+3,a+2]))}}
    const r=new THREE.BufferGeometry();for(const [k,v,s] of [['position',P,3],['normal',R,3],['color',C,3],['aK',K,1],['uv',U,2],['aP',A,4],['aQ',Q,1]])r.setAttribute(k,new THREE.Float32BufferAttribute(v,s));r.setIndex(I);return r}};return o}
 const propeller=(m,x,y,z,r,q,c=0x3a3632)=>m.tag(()=>{m.b.box(3,r*2,5,x,y,z,c);m.b.box(3,5,r*2,x,y,z,c)},[x,y,z,1],q);
 // small high-wing plane; feet: floats or skis
 function plane(m,X,o){const b=m.b,q=.3;m.tag(()=>{
   m.hull([[0,-78],[5,-76],[9,-50],[17,-14],[20,14],[18,42],[13,56],[0,60]],(x,y)=>new THREE.Color(Math.abs(y+30)<7||Math.abs(y+46)<3?o.s:o.c).toArray(),0,[X,0,0],[1,1.12,.86]);
   m.hull([[0,-22],[12,-14],[15,4],[9,20],[0,26]],0x24384a,3,[X+16,13,0],[1,1,.8]);
   b.box(46,5,196,X+12,27,0,o.w);b.box(47,5.4,16,X+12,27,88,o.s);b.box(47,5.4,16,X+12,27,-88,o.s);b.box(24,3.4,70,X-68,8,0,o.w);b.box(30,38,4,X-68,22,0,o.s,0,0,0,.22);
   for(const s of [-1,1]){b.bar([X+16,-8,s*13],[X+16,25,s*58],3.4,o.w);for(const f of [-14,30])b.bar([X+f,-8,s*10],[X+f+3,-36,s*24],3.2,0x8a8e96);
    if(o.ski){b.box(66,3,10,X+12,-38,s*25,o.f);b.box(16,3,10,X+50,-34,s*25,o.f,0,0,0,.5)}else m.hull([[0,-50],[7,-44],[10,-10],[10,26],[6,44],[0,50]],o.f,0,[X+10,-41,s*26],[1,.8,1],10)}
   if(o.twin)for(const s of [-1,1])m.hull([[0,-28],[8,-20],[10,8],[8,22],[0,24]],o.s,0,[X+30,20,s*50],[1,1,1],10);else m.hull([[15,0],[14,8],[0,14]],o.s,0,[X+54,0,0],[1,1.1,.9])
  },null,q);if(o.twin)for(const s of [-1,1])propeller(m,X+56,20,s*50,24,q);else propeller(m,X+70,0,0,32,q)}
 const M=[
 // 0 jungle: an old helicopter overgrown with vines
 G=>{const m=kit(G),b=m.b,X=330;m.tag(()=>{m.hull([[0,-46],[16,-38],[26,-14],[27,14],[19,38],[0,48]],0xd8963a,0,[X,0,0],[1,1.05,1]);m.hull([[0,-22],[17,-12],[20,6],[13,24],[0,32]],0x9ab8b4,3,[X+24,3,0]);b.bar([X-36,8,0],[X-134,16,0],10,0xc88632);b.box(20,40,4,X-134,28,0,0xb8432c,0,0,0,.25);b.box(26,3,38,X-116,17,0,0xf0e6cc);b.bar([X-2,24,0],[X-2,46,0],8,0x4a4a40);b.box(38,12,22,X-6,30,0,0xb8432c);
   for(const s of [-1,1]){b.bar([X-46,-42,s*22],[X+44,-42,s*22],4,0x4a4a40);for(const f of [-22,22])b.bar([X+f,-20,s*14],[X+f,-42,s*22],3.4,0x4a4a40)}
   const v=[[-40,38],[-20,54],[4,30],[24,46],[-90,34],[-110,24],[38,26]];v.forEach(([x,l],i)=>{const z=i%2?-20:22,y=x<-60?12:-40;b.bar([X+x,y,z*(x<-60?.2:1)],[X+x+5,y-l,z*(x<-60?.2:1)],2.6,0x4d7030);for(let j=1;j<=3;j++)b.box(9,6,9,X+x+5*j/3+(j%2?4:-4),y-l*j/3,z*(x<-60?.2:1),[0x5f8f36,0x79a440,0x4a7a30][j%3],0,j,.4)});
   for(let i=0;i<8;i++)b.box(16,5,14,X-34+i*9,24+Math.sin(i*2.1)*5,(i%3-1)*13,[0x5f8f36,0x79a440,0x4a7a30][i%3],0,i,.3)},null,.12);
  m.tag(()=>{b.box(190,3,9,X-2,48,0,0x34362e);b.box(9,3,190,X-2,48,0,0x34362e)},[X-2,48,0,2]);m.tag(()=>{b.box(5,38,3,X-138,30,7,0x34362e);b.box(38,5,3,X-138,30,7,0x34362e)});
  b.bar([X-30,-16,0],[X-150,6,0],2,0x4d7030);b.bar([X-30,-16,0],[X-150,-70,0],2,0x4d7030);m.banner(X-150,640,-32,0xf4ead0,0x7a5a34);return {g:m.done(),ink:0x2c5a2a,n:2,len:900,h:150,climb:1}},
 // 1 space: a rocket with a lit board behind it
 G=>{const m=kit(G),b=m.b,X=330;m.hull([[0,-74],[15,-72],[12,-60],[20,-48],[23,0],[21,44],[13,76],[5,94],[0,100]],(x,y)=>y>50?[.8,.3,.2]:y>4&&y<14||y>-44&&y<-36?[.2,.26,.38]:[.93,.92,.89],0,[X,0,0]);
  for(let i=0;i<4;i++){const a=i/4*tau+.5;b.box(44,30,4,X-52,Math.sin(a)*30,Math.cos(a)*30,0xc8512f,0,0,Math.PI/2-a)}for(const x of [22,38])for(const s of [-1,1])b.geo(new THREE.SphereGeometry(6.5,10,8),{p:[X+x,5,s*17],s:[1,1,.6],c:0xffe0a0,k:1});
  m.tag(()=>m.hull([[0,-60],[6,-38],[11,-8],[9,0]],0xffb060,1,[X-74,0,0],[1,1,1],10),[X-74,0,0,5]);m.tag(()=>m.hull([[0,-26],[6,-8],[5,0]],0xfff0d0,1,[X-73,0,0],[1,1,1],8),[X-74,0,0,5]);
  const w=640,h=88,x1=X-160,y=0;m.sign(x1-w,x1,y,h,4,0x14223c);b.box(w+8,h+8,6,x1-w/2,y,0,0x2a3448);for(const s of [-1,1]){b.box(w+10,3,11,x1-w/2,y+s*(h/2+4),0,0x9fd4f4,1);b.box(3,h+8,11,x1-w/2+s*(w/2+4),y,0,0x9fd4f4,1);b.bar([X-50,s*18,0],[x1+4,y+s*(h/2),0],2.4,0xa8adba)}
  for(const s of [-1,1])b.box(34,18,18,x1-w/2+s*w*.32,y-h/2-14,0,0xa8adba);return {g:m.done(),ink:0xc4ecff,lit:1,n:3,len:900,h:120}},
 // 2 desert: two hot-air balloons hold the cloth between them
 G=>{const m=kit(G),b=m.b;for(const [s,c1,c2] of [[-1,[.8,.3,.2],[.96,.88,.72]],[1,[.16,.5,.48],[.96,.8,.46]]]){const X=s*392;b.lathe([[7,-30],[16,-22],[42,2],[58,30],[60,52],[46,78],[22,92],[0,96]],24,{p:[X,0,0],c:(x,y,z)=>Math.floor((Math.atan2(z,x)/tau+.5)*12)%2?c1:c2});b.lathe([[10,0],[14,18],[13,20],[0,14]],10,{p:[X,-74,0],c:0x8a5c34});
   for(const [x,z] of [[-9,-9],[9,-9],[9,9],[-9,9]])b.bar([X+x,-56,z],[X+x*1.5,-22,z*1.5],1.6,0x4a3424);b.geo(new THREE.SphereGeometry(5,8,6),{p:[X,-44,0],c:0xffb850,k:1});b.bar([X-s*10,-58,0],[s*321,-16,0],2,0xe8d8b8);b.bar([X-s*10,-60,0],[s*321,-104,0],2,0xe8d8b8)}
  m.sign(-320,320,-60,88,.7,0xf6e6c6,[320,640,1,3]);for(const s of [-1,1])b.box(4,98,4,s*321,-60,0,0x7a5434);return {g:m.done(),ink:0x8a2c20,n:1,len:900,h:200}},
 // 3 glacier: a red twin-engine plane on skis
 G=>{const m=kit(G),X=330;plane(m,X,{c:0xc23a30,w:0xf2f4f6,s:0xf2b040,f:0xe8ecf0,ski:1,twin:1});m.b.bar([X-76,6,0],[X-150,40,0],1.8,0xe8ecf0);m.b.bar([X-76,6,0],[X-150,-44,0],1.8,0xe8ecf0);m.banner(X-150,640,-2,0xc23a30,0xf2f4f6);return {g:m.done(),ink:0xffffff,n:3,len:900,h:120}},
 // 4 volcano: a dragon with the banner on chains
 G=>{const m=kit(G),b=m.b,X=300,C=0x8a3428,D=0x5c2420,Y=0xe0a050;m.hull([[0,-60],[9,-54],[20,-20],[25,10],[19,36],[11,56],[9,60]],(x,y,z)=>x>7?[.88,.62,.34]:[.56,.2,.15],0,[X,0,0],[1,1,.9]);
  b.bar([X+50,4,0],[X+92,34,0],19,C);b.bar([X+84,34,0],[X+116,42,0],17,C);b.box(42,20,22,X+128,43,0,C,0,0,0,-.08);b.box(30,11,17,X+156,38,0,D);b.box(26,5,15,X+150,29,0,Y,0,0,0,-.22);for(const s of [-1,1]){b.bar([X+116,52,s*7],[X+92,70,s*12],4.4,Y);b.box(6,5,3,X+138,49,s*11,0xffd060,1)}
  for(let i=0;i<4;i++){const a=X-50-i*27;b.bar([a,Math.sin(i*.9)*6,0],[a-28,Math.sin(i*.9+.9)*6,0],15-i*3.4,C)}b.tri([X-156,-2,0],[X-182,16,0],[X-184,-18,0],Y);for(let i=0;i<9;i++)b.tri([X+42-i*17,22-Math.abs(i-2)*2,0],[X+30-i*17,22-Math.abs(i-2)*2,0],[X+32-i*17,38-i*2,0],Y);
  for(const s of [-1,1]){for(const f of [-22,24])b.bar([X+f,-14,s*13],[X+f-12,-38,s*15],7,D);
   m.tag(()=>{const S=[X+34,12,s*16],T=[X+20,12,s*150],R=[[X-60,12,s*132],[X-66,12,s*84],[X-52,12,s*44],[X-36,12,s*14]];b.bar(S,T,7,C);let p=T;R.forEach((r,i)=>{b.tri(S,p,r,i%2?0xc06a38:0xb05a30);if(i<3)b.bar(S,r,3,D);p=r})},[X,12,16,4])}
  const x1=X-196,y=-24;for(const e of [-1,1])for(let i=0;i<7;i++){const t=(i+.5)/7,xx=X-30+(x1-X+30)*t,yy=-36+(y+e*44+36)*t;b.box(13,3.4,3.4,xx,yy,0,0x8a8480,0,0,i%2?.8:0,-Math.atan2(y+e*44+36,X-30-x1))}
  m.banner(x1,640,y,0x401a16,0x8a8480);return {g:m.done(),ink:0xffbe60,lit:1,n:2,len:940,h:150}},
 // 5 reef: a yellow seaplane
 G=>{const m=kit(G),X=330;plane(m,X,{c:0xf2b838,w:0xf8f2e2,s:0xd8503c,f:0xf8f2e2});m.b.bar([X-76,6,0],[X-150,40,0],1.8,0xf0e8d8);m.b.bar([X-76,6,0],[X-150,-44,0],1.8,0xf0e8d8);m.banner(X-150,640,-2,0xfaf3e0,0xd8503c);return {g:m.done(),ink:0xb8321f,n:3,len:900,h:120}},
 // 6 city: the Zeppelin; its belly sign breathes
 G=>{const m=kit(G),b=m.b,R=76;m.hull([[0,-380],[16,-374],[42,-330],[66,-270],[R,-200],[R,240],[66,300],[42,350],[16,376],[0,380]],(x,y)=>Math.abs(y-286)<11||Math.abs(y+262)<11?[.85,.42,.28]:[.88,.86,.81],0,[0,8,0],[1,1,1],28);b.box(150,26,34,40,-80,0,0x4a4650);for(let i=0;i<6;i++)for(const s of [-1,1])b.box(14,9,2,-12+i*21,-78,s*17.5,0xffd890,1);
  for(let i=0;i<4;i++){const a=i/4*tau;b.box(92,66,5,-330,8+Math.sin(a)*54,Math.cos(a)*54,0xd0643f,0,0,Math.PI/2-a)}for(const s of [-1,1]){m.hull([[0,-22],[9,-14],[11,6],[7,18],[0,20]],0x5a5660,0,[-110,-66,s*40],[1,1,1],10);propeller(m,-134,-66,s*40,22,0)}
  const w=496,h=68;m.sign(20-w/2,20+w/2,2,h,82,0x241e2c);for(const s of [-1,1]){b.box(w+12,h+12,14,20,2,s*73.5,0x39323e);for(const e of [-1,1])b.box(w+12,2.6,3,20,2+e*(h/2+4.5),s*81,0xf0b860,1)}return {g:m.done(),ink:0xffd070,lit:1,blink:1,n:1,len:790,h:200}},
 // 7 moon: a hopper carries the big flag past; on the ground two astronauts hoist another one
 G=>{const m=kit(G),b=m.b,X=150,man=(b,x,y,z,s,k)=>{const q=(w,h,d,X,Y,Z,c,t=0,rz=0)=>b.box(w*s,h*s,d*s,x+X*s,y+Y*s,z+Z*s,c,t,0,0,rz);q(15,20,14,0,29,0,0xf2f2ee);q(10,20,13,-12,30,0,0xc8ccd4);q(7,19,6,0,10,4,0xe4e4e0);q(7,19,6,0,10,-4,0xe4e4e0);q(20,6,6,12,36,k||5,0xf2f2ee,0,.35);b.geo(new THREE.SphereGeometry(8.5*s,12,10),{p:[x,y+47*s,z],c:0xf4f4f0});b.geo(new THREE.SphereGeometry(7*s,12,10),{p:[x+3.4*s,y+47*s,z],c:0xd8a040,k:3})};
  b.lathe([[0,-26],[34,-24],[46,-10],[46,8],[36,20],[0,22]],8,{p:[X+70,0,0],c:0xd0a24a});b.lathe([[0,0],[24,2],[26,30],[16,44],[0,46]],8,{p:[X+92,20,0],c:0xd8dade});b.box(16,14,2,X+92,42,24,0x203040,3);b.lathe([[0,0],[16,5],[22,12],[14,7],[0,3]],12,{p:[X+92,72,0],r:[.5,0,-.5],c:0xeceef2});b.bar([X+92,62,0],[X+92,76,0],3,0x9a9ea8);
  for(let i=0;i<4;i++){const a=i/4*tau+.78,x=X+70+Math.cos(a)*78,z=Math.sin(a)*78;b.bar([X+70+Math.cos(a)*40,4,Math.sin(a)*40],[x,-54,z],5,0xb8bcc4);b.lathe([[14,0],[12,5],[0,6]],10,{p:[x,-58,z],c:0xc8ccd4})}b.lathe([[14,-18],[8,0],[0,0]],12,{p:[X+70,-26,0],c:0x5a5e68});
  m.tag(()=>b.lathe([[0,-44],[7,-26],[10,0]],10,{p:[X+70,-44,0],c:0xa8d4ff,k:1}),[X+70,-44,0,7]);man(b,X+38,22,16,.95);
  b.bar([X+24,-10,0],[X+24,128,0],5,0xd8dade);b.bar([X+24,126,0],[X-296,126,0],3.4,0xd8dade);m.sign(X-294,X+20,46,157,.7,0xf4f4f0,[X+20,314,0,3],1);
  // the flag on the ground
  const f=kit(G),p=f.b;p.bar([0,-20,0],[0,250,0],7,0xd8dade);p.geo(new THREE.SphereGeometry(8,10,8),{p:[0,254,0],c:0xe0b050});f.tag(()=>p.bar([0,240,0],[250,240,0],4,0xd8dade),[0,0,0,6]);f.sign(4,248,178,122,.8,0xf4f4f0,[0,0,0,6],1);man(p,-44,0,10,1.5);man(p,-104,0,34,1.5);
  return {g:m.done(),ink:0x22386a,n:2,len:560,h:195,dy:-52,wave:.35,ground:f.done(),at:[11,2030]}}];

 function make(G,KIND){const S=M[KIND](G),RED=G.RED,uni={uAd:{value:text()},uInk:{value:new THREE.Color(S.ink)},uLit:{value:S.lit||0},uB:{value:1},uD:{value:1},uUp:{value:0},uWv:{value:S.wave??1}};
  const mat=()=>new THREE.ShaderMaterial({uniforms:Object.assign(uni,G.U),extensions:{derivatives:true},
   vertexShader:`attribute vec3 color;attribute float aK,aQ;attribute vec4 aP;varying vec3 vW,vN,vC;varying vec2 vU;varying float vK;uniform float uT,uD,uUp,uWv;
    void main(){vec3 p=position,n=normal,h=aP.xyz;float w=aP.w,c,s;
     if(w>.5&&w<1.5){c=cos(uT*15.);s=sin(uT*15.);mat2 m=mat2(c,s,-s,c);p.yz=m*(p.yz-h.yz)+h.yz;n.yz=m*n.yz;}
     else if(w>1.5&&w<2.5){c=cos(uT*11.);s=sin(uT*11.);mat2 m=mat2(c,s,-s,c);p.xz=m*(p.xz-h.xz)+h.xz;n.xz=m*n.xz;}
     else if(w>2.5&&w<3.5){float k=(h.x-p.x)/h.y,a=(h.z>.5?sin(k*3.1416)*.8:min(1.,k*1.6))*uWv,q=p.x*.019+uT*2.6;p.z+=a*13.*sin(q);p.y+=a*4.*sin(q*.7+1.);n=normalize(n+vec3(-n.z*a*.3*cos(q),0.,0.));}
     else if(w>3.5&&w<4.5){float q=(abs(p.z)-h.z)*(.5*sin(uT*2.3)+.18*sin(uT*2.3-abs(p.z)*.014)+.12);p.y+=q;n=normalize(n+vec3(0.,0.,-sign(p.z)*.4*cos(uT*2.3)*sign(n.y)));}
     else if(w>4.5&&w<5.5)p.x=h.x+(p.x-h.x)*(.85+.15*sin(uT*9.));
     else if(w>5.5&&w<6.5)p.y-=(1.-uUp)*112.;
     else if(w>6.5)p.y=h.y+(p.y-h.y)*(.8+.2*sin(uT*7.));
     c=cos(aQ);s=sin(aQ)*uD;mat2 m=mat2(c,s,-s,c);p.yz=m*p.yz;n.yz=m*n.yz;
     vec4 q=modelMatrix*vec4(p,1.);vW=q.xyz;vN=mat3(modelMatrix)*n;vC=color;vK=aK;vU=uv;gl_Position=projectionMatrix*viewMatrix*q;}`,
   fragmentShader:`${G.GL}varying vec3 vW,vN,vC;varying vec2 vU;varying float vK;uniform sampler2D uAd;uniform vec3 uInk;uniform float uLit,uB;
    void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW),a=vC,c;float al=1.,tx=texture2D(uAd,vU).r;
     if(vK<.5||vK>2.5){c=lit(a,n,.4)+a*(uAmbS*.25+.05);c+=uSunC*pow(max(dot(n,normalize(v+uSunW)),0.),40.)*.25+uTop*pow(1.-max(dot(n,v),0.),4.)*.3;if(vK>2.5)c=mix(c,skyAt(vec3(n.x,abs(n.y),n.z)),.3)+uSunC*pow(max(dot(reflect(-v,n),uSunD2),0.),60.)*.6;c=air(c,vW);}
     else if(vK<1.5){c=a;al=${G.LAMP};}
     else{float t=smoothstep(.3,.62,tx);vec3 li=uAmbS*.95+uSunC*(.3+.35*max(dot(n,uSunW),0.))+.2;vec3 bg=a*li*(1.+n.x*.9*(1.-uLit));vec3 k=mix(uInk*li,uInk*uB*.95,uLit);c=mix(bg,k,t);c=mix(c,air(c,vW),.55);if(uLit>.5&&t>.5&&uB>.72)al=${G.LAMP};}
     gl_FragColor=vec4(c,al);}`});
  const o=G.add(S.g,mat(),2);o.visible=false;o.rotation.order='YXZ';
  let gnd=null;if(S.ground){const [d,r]=S.at,x=Math.sin(d*Math.PI/180)*r,z=-Math.cos(d*Math.PI/180)*r;gnd=G.add(S.ground,o.material,2);gnd.position.set(x,24,z);gnd.scale.setScalar(.85)}
  const v=new THREE.Vector3(),f=new THREE.Vector3(),A=G.A,P={yaw:0,tilt:0,x:0,z:0,y:0,X:1,s:1,off:0};let T=0,off=0,hold=null,fp=false,ok=false;
  // where it flies. Seat view: a straight line far beyond the arena, below the top row of the display. From above: the strip between the display and the far edge of the arena.
  function path(cam){if(fp){Object.assign(P,{yaw:0,tilt:0,x:0,z:-800,y:FPV.chase?315:265,X:2300,s:.8});ok=true;return}
   if(ok&&(VFX.photoOn||(typeof view!=='undefined'&&view?.replaying())))return; // free camera and replays: it keeps its way
   ok=true;cam.getWorldDirection(f);const e=cam.projectionMatrix.elements,yaw=Math.atan2(-f.x,-f.z),sx=-Math.sin(yaw),sz=-Math.cos(yaw),cx=cam.position.x,cz=cam.position.z,D=-(cx*sx+cz*sz)+A+150;
   v.set(sx*(A+20),78,sz*(A+20)).project(cam);const top=cl(v.y,-.6,.9),ny=top+(1-top)*.36,
    d=(q,o)=>{o.set(cx+sx*D,q,cz+sz*D).project(cam);return o.y};let lo=-3000,hi=3000;for(let i=0;i<22;i++){const q=(lo+hi)/2;d(q,v)<ny?lo=q:hi=q}
   v.set(cx+sx*D,lo,cz+sz*D);const dist=v.sub(cam.position).dot(f),half=dist/e[0];P.s=.8*Math.min(1.15,(1-top)*.62*dist/e[5]/S.h,half*1.5/S.len);
   Object.assign(P,{yaw,tilt:Math.atan2(cam.position.y-lo,D)*.7,x:cx+sx*D,z:cz+sz*D,y:lo,X:half*1.46,off:e[8]*half})}
  const A0={mesh:o,
   // q -1..1 = where on its way (0 = in the middle), dir 1 = flies to the right, still = it stays there
   show(q=-.3,still=false,dir=1){hold=still?{q,dir}:null;off=MID-WIN/2+((q+1)/2+(dir<0&&S.n>1?1:0))*WIN/S.n-T;return S},
   auto(){hold=null;off=0},
   tick(t,op){T=t;fp=op.fp;const bl=S.blink&&!RED?.72+.28*Math.cos(t*tau):1;uni.uB.value=bl},
   frame(cam){let t=(((T+off-MID+WIN/2)%PER)+PER)%PER;const on=!!hold||t<WIN;o.visible=on;
    if(gnd)uni.uUp.value=hold?1:ss(0,12,t)*ss(WIN,WIN-12,t);if(!on){ok=false;return}
    path(cam);const n=Math.min(S.n-1,Math.floor(t/WIN*S.n)),dir=hold?hold.dir:n%2?-1:1,q=hold?hold.q:(t/WIN*S.n-n)*2-1,x=q*dir*P.X+(fp?0:P.off),e=ss(1,.93,Math.abs(q)),cs=Math.cos(P.yaw),sn=Math.sin(P.yaw);
    let y=P.y+(S.dy||0)*P.s+Math.sin(T*.55)*7*P.s;if(S.climb)y+=ss(fp?1000:800,1500,Math.abs(x))*420;
    o.position.set(P.x+cs*x,y,P.z-sn*x);o.scale.setScalar(Math.max(.001,P.s*e));o.rotation.set(P.tilt*dir,P.yaw+(dir<0?Math.PI:0),Math.sin(T*.4+1)*.018);uni.uD.value=dir;o.updateMatrixWorld()}};
  return cur=A0}
 return {TXT,make,show:(...a)=>cur?.show(...a),auto:()=>cur?.auto(),get cur(){return cur}}})();
