// ===== HULL: the bodies of the ship classes, and the little stage that shows ships in the menus. =====
// Every body fills the same box the engine uses for hits: 110 wide (stretched to the real width), 35 deep, front = -z. HULL.build(id) = {solid, glow} geometry with vertex colours; HULL.make(id, colour, material, glowMaterial) = a group for the arena.
// A design string from the ship designer ('#...') is a body too: hullform.js turns it into plates. HULL.build keeps the last designs, so a ship is built once per design and colour.
// aK (what the material is made of): 0 paint, 1 rubber, 2 glass, 3 metal.
const HULL=(()=>{
 const PAL=c=>{const k=new THREE.Color(c),W=new THREE.Color(0xffffff);return {w:new THREE.Color(0xe9e6dd),l:new THREE.Color(0xb7b9c2),g:new THREE.Color(0x747a8c),k:new THREE.Color(0x262a38),b:new THREE.Color(0x12141d),p:k.clone(),d:k.clone().multiplyScalar(.5),q:k.clone().multiplyScalar(.4),h:k.clone().lerp(W,.45),e:k.clone().lerp(W,.55),c:new THREE.Color(0x23425f),a:new THREE.Color(0xf0b44c)}};
 function kit(col){
  const S={p:[],n:[],c:[],k:[]},G={p:[],n:[],c:[]},MK={k:1,b:1,c:2,g:3,l:3},P=PAL(col),o={P},v=new THREE.Vector3(),n=new THREE.Vector3(),nm=new THREE.Matrix3();
  const add=(geo,ch,m,shade)=>{const g=geo.index?geo.toNonIndexed():geo,a=g.attributes.position,q=g.attributes.normal,T=ch==='e'?G:S,c=P[ch];if(m)nm.getNormalMatrix(m);
   for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);n.fromBufferAttribute(q,i);if(m){v.applyMatrix4(m);n.applyMatrix3(nm).normalize()}T.p.push(v.x,v.y,v.z);T.n.push(n.x,n.y,n.z);const k=ch==='e'?1:shade??1;T.c.push(c.r*k,c.g*k,c.b*k);T.k?.push(MK[ch]||0)}g.dispose();geo.dispose();return o};
  const M=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
  o.add=add;o.M=M;
  // one triangle of [x,y,z,nx,ny,nz] corners, turned to face along its normals
  o.tri=(a,b,c,ch,k=1)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],x=u[1]*w[2]-u[2]*w[1],y=u[2]*w[0]-u[0]*w[2],z=u[0]*w[1]-u[1]*w[0],q=P[ch];if(x*x+y*y+z*z<1e-6)return o;if(x*(a[3]+b[3]+c[3])+y*(a[4]+b[4]+c[4])+z*(a[5]+b[5]+c[5])<0)[b,c]=[c,b];
   for(const e of [a,b,c]){const l=Math.hypot(e[3],e[4],e[5])||1;S.p.push(e[0],e[1],e[2]);S.n.push(e[3]/l,e[4]/l,e[5]/l);S.c.push(q.r*k,q.g*k,q.b*k);S.k.push(MK[ch]||0)}return o};
  // scale the height by f(x,z); f may have a bend at the planes x = X[i] and z = Z[i], triangles are cut there
  o.bend=(X,Z,f)=>{for(const T of [S,G]){const F=['p','n','c','k'].filter(k=>T[k]),w=k=>k==='k'?1:3;let t=[];for(let i=0;i<T.p.length/3;i+=3)t.push([0,1,2].map(j=>F.flatMap(k=>T[k].slice((i+j)*w(k),(i+j)*w(k)+w(k)))));
    for(const [ax,l] of [[0,X],[2,Z]])for(const c of l){const n=[];for(const q of t){const s=q.map(v=>v[ax]-c);if(s.every(v=>v>-.01)||s.every(v=>v<.01)){n.push(q);continue}
      for(const sg of [1,-1]){const r=[];for(let i=0;i<3;i++){const j=(i+1)%3,a=s[i]*sg,b=s[j]*sg;if(a>=0)r.push(q[i]);if(a*b<0){const m=a/(a-b);r.push(q[i].map((v,h)=>v+(q[j][h]-v)*m))}}for(let i=2;i<r.length;i++)n.push([r[0],r[i-1],r[i]])}}t=n}
    for(const k of F)T[k]=[];const e=.05;for(const v of t.flat()){const [x,y,z]=v,g=f(x,z),gx=(f(x+e,z)-f(x-e,z))/e/2,gz=(f(x,z+e)-f(x,z-e))/e/2,a=v[3]-gx*y/g*v[4],b=v[4]/g,c=v[5]-gz*y/g*v[4],l=Math.hypot(a,b,c)||1;T.p.push(x,y*g,z);T.n.push(a/l,b/l,c/l);T.c.push(v[6],v[7],v[8]);T.k?.push(v[9])}}return o};
  // plate: outline [[x,z],...] from y0 to y1, the top edge cut off by b
  o.plate=(pts,y0,y1,b,ch,top)=>{const sh=new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,-z))),g=new THREE.ExtrudeGeometry(sh,{depth:Math.max(.01,y1-y0-b),bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:1});g.rotateX(-Math.PI/2);g.translate(0,y0,0);
   if(!top)return add(g,ch);const f=g.index?g.toNonIndexed():g,a=f.attributes.position,A=[],B=[];for(let i=0;i<a.count;i+=3){const up=[0,1,2].every(j=>a.getY(i+j)>y1-.05);for(let j=0;j<3;j++)(up?B:A).push(a.getX(i+j),a.getY(i+j),a.getZ(i+j))}
   for(const [q,k] of [[A,ch],[B,top]])if(q.length){const x=new THREE.BufferGeometry();x.setAttribute('position',new THREE.Float32BufferAttribute(q,3));x.computeVertexNormals();add(x,k)}f.dispose();return o};
  o.box=(x,y,z,w,h,d,ch,rx=0,ry=0,rz=0)=>add(new THREE.BoxGeometry(w,h,d),ch,M(x,y,z,rx,ry,rz));
  // round bar along z (a='z') or x or y
  o.tube=(x,y,z,r1,r2,len,ch,a='z',seg=16)=>add(new THREE.CylinderGeometry(r1,r2,len,seg),ch,a==='z'?M(x,y,z,Math.PI/2):a==='x'?M(x,y,z,0,0,Math.PI/2):M(x,y,z));
  o.dome=(x,y,z,rx,ry,rz,ch)=>add(new THREE.SphereGeometry(1,20,10,0,Math.PI*2,0,Math.PI/2),ch,M(x,y,z,0,0,0,rx,ry,rz));
  o.ring=(x,y,z,R,r,ch,rx=Math.PI/2)=>add(new THREE.TorusGeometry(R,r,8,28),ch,M(x,y,z,rx));
  o.both=f=>{f(1);f(-1);return o};
  o.geo=()=>{const mk=T=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(T.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(T.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(T.c,3));if(T.k)g.setAttribute('aK',new THREE.Float32BufferAttribute(T.k,1));return g};return {solid:mk(S),glow:mk(G)}};
  return o}
 const flip=(s,p)=>s>0?p:p.map(([x,z])=>[-x,z]).reverse();
 const B={
  // a thin blade in front, swept wings, a long needle body, two big engines
  razor(o){
   o.plate([[-41,-17.5],[41,-17.5],[51,-13.5],[55,-6],[55,-1],[24,4],[-24,4],[-55,-1],[-55,-6],[-51,-13.5]],2,6.5,1.5,'k');
   o.both(s=>{o.plate(flip(s,[[7,-15.5],[41,-15.5],[49.5,-11.5],[52,-5],[50,-2.5],[20,3],[7,9]]),5.5,9,1.4,'p');o.plate(flip(s,[[11,-14.2],[39,-14.2],[46,-11],[13,-8.5]]),8.6,9.8,.5,'w');
    o.box(s*30,9.2,-3.6,22,.7,1.1,'b',0,s*.17);o.box(s*52.6,8.4,-5.2,2.6,8,11,'w',0,0,s*-.14);o.box(s*53.4,12.4,-4.6,1.1,1.1,8,'e');
    o.plate(flip(s,[[9,2],[17,3],[15,15],[11,15]]),6,10,1,'d');o.tube(s*13,9,9.5,4.4,5,13,'g');o.tube(s*13,9,15.8,4.7,4,3,'b');o.tube(s*13,9,17.1,3,3,.7,'e');o.tube(s*13,9,3,5.2,4.4,2,'l');
    o.box(s*13,15.4,11.4,.9,7,8,'p',-.35,0,s*-.22);o.box(s*24,10,-11.8,1.1,.7,3.6,'e')});
   o.plate([[-4,-17.2],[4,-17.2],[8,-6],[7,9],[4.5,15],[-4.5,15],[-8,9],[-8,-6]],5,12,2.4,'w');
   o.dome(0,11.2,-4,4.6,5,9,'c');o.box(0,16,-4,.7,.5,9,'l');o.box(0,12.4,8,3,2.2,8,'p');o.box(0,8,-17,34,.8,1,'e');o.box(0,4,-17.1,70,1,1,'d')},
  // a rolling wall: thick front plates, two square towers, a turret
  bastion(o){
   o.plate([[-41,-17.5],[41,-17.5],[51,-13.5],[55,-6],[55,15],[51,17.5],[-51,17.5],[-55,15],[-55,-6],[-51,-13.5]],0,9,1.8,'k');
   for(let i=-2;i<=2;i++){o.plate([[i*15.4-7,-17],[i*15.4+7,-17],[i*15.4+7,-7],[i*15.4-7,-7]],6,i?14.5:16,2.6,i%2?'p':'w');o.box(i*15.4,i?10.4:11,-17.1,8.5,1,.8,i%2?'w':'p')}
   o.both(s=>{o.plate(flip(s,[[39.5,-15],[44,-15],[50.5,-11.5],[53.5,-5],[53.5,13],[50,16],[39.5,16]]),8,19,2.4,'w','p');o.box(s*46.5,20,2,7,2.4,15,'k');for(const z of [-3.4,.2,3.8,7.4])o.box(s*46.5,21.4,z,5.4,.6,1.5,'g');
    o.box(s*46,14,-15,7,1.6,2.4,'e');o.box(s*53.6,13,4,.9,4,12,'d');for(const z of [0,4,8])o.box(s*54.1,13,z,.6,2.4,1.6,'a');
    o.plate(flip(s,[[13,-4],[37,-4],[37,14],[13,14]]),8,11.5,1.2,'d');o.box(s*25,12,5,18,1.2,2,'g');o.box(s*25,12,9.4,18,1.2,2,'g');o.box(s*25,12,.6,18,1.2,2,'g');
    o.tube(s*25,6.5,17,3.6,4.2,2.6,'b');o.tube(s*25,6.5,18.2,2.6,2.6,.6,'e')});
   o.tube(0,12.5,4.5,10.5,12,5,'w','y',12);o.tube(0,16.4,4.5,8,10.2,3,'p','y',12);o.dome(0,17.6,4.5,5.4,4.4,5.4,'c');o.box(0,16.2,-5,3,3,11,'g');o.box(0,16.2,-10.8,4.2,4.2,2.4,'k')},
  // two ring pods joined by a slim bow: open in the middle, a core floats between them
  phantom(o){
   o.plate([[-41,-17.5],[41,-17.5],[50,-14],[54,-8.5],[-54,-8.5],[-50,-14]],2.5,8,1.6,'k');o.plate([[-33,-16.6],[33,-16.6],[25,-10.5],[-25,-10.5]],7.4,10,1,'w');
   o.both(s=>{const x=s*39;o.tube(x,6,1.4,15.6,15.9,5.5,'k','y',28);o.ring(x,9,1.4,12.6,3.1,'p');o.ring(x,11.9,1.4,12.6,.75,'e');o.tube(x,8,1.4,9.4,9.4,2.4,'b','y',24);o.dome(x,9,1.4,5.6,5.4,5.6,'w');o.tube(x,14.3,1.4,1.2,1.7,1.6,'e','y',10);
    for(let i=0;i<4;i++)o.box(x+Math.cos(i*Math.PI/2+.8)*7.4,9.6,1.4+Math.sin(i*Math.PI/2+.8)*7.4,6,1,1.4,'g',0,-(i*Math.PI/2+.8));
    o.plate(flip(s,[[7,-13],[27,-11],[24.5,-5],[10,-7]]),5,8.6,1.2,'d');o.box(s*30,10.4,-14.2,14,.8,1,'e',0,s*-.06);
    o.box(s*50.4,12,8.6,1.1,11,6.5,'w',-.3,0,s*-.3);o.box(s*28.6,11,9.6,1,8,5,'p',-.3,0,s*.3)});
   o.tube(0,4.6,-3.4,8.4,9.2,5,'k','y',20);o.dome(0,7,-3.4,7.6,7,7.6,'c');o.ring(0,8,-3.4,8.8,.8,'e');o.box(0,8.6,-15.2,9,2.4,3,'p')},
  // the first ship: a white bow bar, a white body, two coloured wing blocks with fins
  classic(o){
   o.plate([[-45,-12.5],[45,-12.5],[53,-8],[55,-3],[55,6],[50,11],[-50,11],[-55,6],[-55,-3],[-53,-8]],0,5,1.6,'k');
   o.plate([[-39,-17.5],[39,-17.5],[46,-14.5],[47,-11.5],[-47,-11.5],[-46,-14.5]],3,10,2.4,'w');o.box(0,6,-17.3,58,.9,.8,'b');
   o.both(s=>{o.plate(flip(s,[[26,-10.5],[48,-10.5],[53,-6],[54.6,-1],[54.6,5],[50,11.5],[28,11.5],[26,9]]),4,10,2,'p');o.plate(flip(s,[[29,-7],[42,-7],[42,7],[29,7]]),9.6,12.4,1.4,'d');for(const z of [-3.6,0,3.6])o.box(s*35.5,12.5,z,9.5,.3,1.2,'b');
    o.plate(flip(s,[[45,-1],[50.5,2],[50.5,11],[45,11]]),9,16.5,1.8,'p');o.box(s*47.8,17,7.4,1.6,5,6.6,'d',-.28);o.box(s*51.6,9,-6.6,1,.9,7,'e',0,s*.62);
    o.plate(flip(s,[[19,-10.5],[24.6,-10.5],[24.6,8],[19,8]]),4,8.4,1,'g');
    for(const [x,r] of [[34,3.6],[11,3]]){o.tube(s*x,6.6,12.4,r*1.1,r,6,'g');o.tube(s*x,6.6,15.8,r*1.12,r*1.12,1.4,'l');o.tube(s*x,6.6,16.3,r*.8,r*.8,.9,'b');o.tube(s*x,6.6,16.6,r*.56,r*.56,.7,'e')}});
   o.plate([[-14,-10.5],[14,-10.5],[18,-7],[18,8],[13,13],[-13,13],[-18,8],[-18,-7]],3,13,3,'w');o.box(0,13.05,8.6,16,.25,.5,'b');o.both(s=>o.box(s*10.6,13.05,-1,.45,.25,13,'b'));
   o.dome(0,12.6,-1.5,6.4,1.4,8.8,'k');o.dome(0,12.8,-1.5,5.4,5,7.8,'c');o.box(0,17.7,-1.5,.7,.5,6,'k');o.box(0,14.8,8,1.5,5,6.4,'p',-.25)},
  // a rounded cargo glider with coloured ends and a tail
  shuttle(o){
   o.plate([[-43,-12.5],[43,-12.5],[52,-7],[55,-1],[55,4],[48,12],[-48,12],[-55,4],[-55,-1],[-52,-7]],0,5,1.6,'k');
   o.plate([[-27,-17.5],[27,-17.5],[36,-13],[36,11],[28,14],[-28,14],[-36,11],[-36,-13]],3,10.5,3,'w');
   o.both(s=>{o.plate(flip(s,[[36.6,-12],[45,-11],[52,-6],[54.8,-1],[54.8,4],[47,11.5],[36.6,11.5]]),3.4,9.4,2.2,'p');o.plate(flip(s,[[42,-4],[48,0],[48,11],[42,11]]),8.6,14,1.8,'p');o.box(s*45,14.6,6.6,1.4,5,6,'d',-.3);o.box(s*50.6,8,-7.4,1,.9,6.4,'e',0,s*.75);
    o.box(s*31,10.5,-1,.45,.25,18,'b');o.tube(s*10,7,13.4,4.4,4,6,'g');o.tube(s*10,7,16.6,4.6,4.6,1.4,'l');o.tube(s*10,7,17,3.4,3.4,.9,'b');o.tube(s*10,7,17.2,2.4,2.4,.7,'e')});
   o.plate([[-20,-11],[20,-11],[25,-7],[25,8],[19,12],[-19,12],[-25,8],[-25,-7]],9,15,3,'w');o.dome(0,13.6,-4.6,9.6,1.6,6.8,'k');o.dome(0,13.8,-4.6,8.6,5,5.8,'c');o.box(0,18.6,-4.6,.7,.5,5,'k');o.box(0,18,7.4,1.8,8,7,'p',-.35)},
  // a flat racer with a coloured spine and lamps at both ends
  hover(o){
   o.plate([[-44,-13],[44,-13],[53,-7],[55,0],[53,7],[44,13],[-44,13],[-53,7],[-55,0],[-53,-7]],0,5,1.8,'k');
   o.plate([[-36,-17.5],[36,-17.5],[41,-13],[41,-4.4],[-41,-4.4],[-41,-13]],3.4,9.6,2.6,'w');o.plate([[-41,4.4],[41,4.4],[41,13],[36,17],[-36,17],[-41,13]],3.4,9.6,2.6,'w');o.plate([[-41,-4],[41,-4],[41,4],[-41,4]],3.6,10.6,1.4,'p');
   o.both(s=>{o.plate(flip(s,[[41.6,-16],[46,-14.5],[53,-8],[54.8,0],[53,8],[46,14.5],[41.6,16]]),3.6,10.4,2.4,'p');o.tube(s*47,10.2,0,4.6,5.2,2.4,'k','y',24);o.ring(s*47,11.4,0,3.5,.7,'e');o.dome(s*47,10.6,0,2.4,1.8,2.4,'g');o.box(s*20,9.65,-11,.45,.25,8,'b');o.box(s*20,9.65,10.6,.45,.25,8,'b');
    o.tube(s*22,5.6,15.4,2.8,2.6,4,'g');o.tube(s*22,5.6,17.2,1.8,1.8,.7,'e')});
   o.dome(0,10.2,0,8.6,1.4,6.2,'k');o.dome(0,10.4,0,7.6,4.6,5.2,'c');o.box(0,14.8,0,.7,.5,4.6,'k')},
  // the plain bar of the old arcade: slim, round, coloured caps
  retro(o){
   o.tube(0,5.6,0,5.4,5.4,84,'w','x',28);for(const x of [-30,-15,0,15,30])o.tube(x,5.6,0,5.52,5.52,.5,'b','x',28);
   o.both(s=>{o.tube(s*47,5.6,0,6,6,10,'p','x',28);o.tube(s*41.4,5.6,0,6.2,6.2,1.4,'l','x',28);o.tube(s*53.2,5.6,0,s>0?6:4,s>0?4:6,2.6,'p','x',28);o.tube(s*54.6,5.6,0,2.2,2.2,.8,'e','x',20)});o.box(0,10.9,0,40,.7,1.6,'l')},
  // a long carrier: coloured deck, white containers, four engines
  hauler(o){
   o.plate([[-44,-12.5],[44,-12.5],[53,-8],[55,-3],[55,9],[51,12.5],[-51,12.5],[-55,9],[-55,-3],[-53,-8]],0,5,1.6,'k');o.plate([[-42,-17.5],[42,-17.5],[51,-13],[54.8,-7],[54.8,11],[51,14],[-51,14],[-54.8,11],[-54.8,-7],[-51,-13]],3,9.4,2.4,'p');o.box(0,6.6,-17.2,60,.9,.8,'e');
   o.both(s=>{for(const [x,w] of [[19,6.4],[40.5,9]]){o.plate(flip(s,[[x-w,-6],[x+w,-6],[x+w,10],[x-w,10]]),8.4,15.4,1.6,'w');for(let i=-1;i<=1;i++)o.box(s*(x+i*w*.5),15.45,2,.5,.25,13,'b');o.box(s*x,12,-6,w*1.2,1.2,.5,'g');o.tube(s*x,6.4,15.4,3.2,2.8,4,'g');o.tube(s*x,6.4,17.2,2,2,.7,'e')}o.box(s*40.5,16,-1,9,1.2,4,'l');o.box(s*19,16,5,6,1.2,4,'l')});
   o.plate([[-7,-13],[7,-13],[9,-9],[9,6],[-9,6],[-9,-9]],8,13.4,2.2,'w');o.dome(0,12.6,-5,6.6,1.4,6.6,'k');o.dome(0,12.8,-5,5.6,4.6,5.6,'c')}};
 const kept=new Map(),body=id=>id[0]==='#'?o=>HULLFORM(o,SHIP.dec(id)):B[id]||B.classic;
 const build=(id,col)=>{const k=id+new THREE.Color(col).getHexString();let q=kept.get(k);if(!q){const o=kit(col);body(id)(o);q=o.geo();if(kept.size>23)kept.delete(kept.keys().next().value);kept.set(k,q)}return q};
 function make(id,col,mat,glow){const q=build(id,col),g=new THREE.Group(),m=new THREE.Mesh(q.solid,mat);m.castShadow=m.receiveShadow=true;g.add(m,new THREE.Mesh(q.glow,glow));return g}
 // ---------- the stage: one small renderer for all menu pictures; other canvases copy from it ----------
 let st=null;const cache=new Map();
 function stage(){if(st)return st;const cv=document.createElement('canvas'),r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.outputEncoding=THREE.sRGBEncoding;
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,2,1,900);sc.add(new THREE.HemisphereLight(0xcfe0ff,0x2a2430,.62));const sun=new THREE.DirectionalLight(0xfff0dc,.98);sun.position.set(-60,110,-70);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:10,far:300});sun.shadow.bias=-.002;sc.add(sun);const rim=new THREE.DirectionalLight(0x7f9cff,.55);rim.position.set(70,40,90);sc.add(rim);
  const fl=new THREE.Mesh(new THREE.CircleGeometry(150,40),new THREE.ShadowMaterial({opacity:.42}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;sc.add(fl);
  // same materials as in the arena (paint with a clear coat, rubber, glass, metal), reflecting a soft made-up studio
  const lin=(m,k)=>(m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=pow(vColor,vec3(2.2));');if(!k)return;
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aK;varying float vK;').replace('#include <begin_vertex>','#include <begin_vertex>\nvK=aK;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vK;vec3 stu(vec3 r,float b){float u=r.y;vec3 c=mix(vec3(.05,.055,.08),vec3(.3,.36,.5),smoothstep(-.25-b,.5+b,u));return c+vec3(1.,.95,.86)*(1.-b)*smoothstep(.62-b*.3,.78+b*.3,u)*(.35+.65*smoothstep(-.6,.6,r.x+r.z*.4))*1.1;}')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nroughnessFactor=vK<.5?.38:vK<1.5?.8:vK<2.5?.08:.32;metalnessFactor=vK>2.5?.8:0.;')
    .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{vec3 N=inverseTransformDirection(normal,viewMatrix),R=inverseTransformDirection(reflect(-geometry.viewDir,normal),viewMatrix);float f=pow(1.-saturate(dot(normal,geometry.viewDir)),5.),ro=material.specularRoughness;reflectedLight.indirectSpecular+=stu(R,ro)*(material.specularColor+(1.-ro)*(1.-material.specularColor)*f)*(vK>.5&&vK<1.5?.12:vK>1.5&&vK<2.5?1.2:.8)*(vK>1.5&&vK<2.5?vec3(.5,.75,1.15):vec3(1.));}')},m);
  return st={cv,r,sc,cam,g:new THREE.Group(),mat:lin(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:0}),1),glow:lin(new THREE.MeshBasicMaterial({vertexColors:true})),key:'',ship:null}}
 // draw ship id in colour col on canvas cv, turned by a (radians), wide = its width compared to normal
 function show(cv,id,col,a=-.5,wide=1,up=.5){try{const s=stage(),w=cv.width,h=cv.height,k=id+col;if(s.key!==k){if(s.ship){s.sc.remove(s.ship);s.ship.traverse(o=>o.geometry?.dispose())}s.sc.add(s.ship=make(id,col,s.mat,s.glow));s.key=k}
   s.ship.scale.set(wide,1,1);s.ship.rotation.y=a+Math.PI;s.ship.position.y=4;s.cam.aspect=w/h;const D=168*(w/h>2.3?.7+.36*Math.abs(Math.sin(a)):Math.max(1,1.85/(w/h)));s.cam.position.set(0,D*Math.sin(up),D*Math.cos(up));s.cam.lookAt(0,7,0);s.cam.updateProjectionMatrix();if(s.cv.width!==w||s.cv.height!==h)s.r.setSize(w,h,false);s.r.render(s.sc,s.cam);
   const x=cv.getContext('2d');x.clearRect(0,0,w,h);x.drawImage(s.cv,0,0);return true}catch(e){return false}}
 function pic(id,col,w=156,h=80){const k=[id,col,w,h].join();if(!cache.has(k)){if(cache.size>40)cache.clear();const cv=document.createElement('canvas');cv.width=w;cv.height=h;show(cv,id,col,-.45,1,.62);cache.set(k,cv.toDataURL())}return cache.get(k)}
 return {kit,build,make,show,pic,has:id=>id[0]==='#'||!!B[id]}
})();
