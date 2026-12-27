// ===== HULL: the bodies of the ship classes, and the little stage that shows ships in the menus. =====
// Every body fills the same box the engine uses for hits: 110 wide (stretched to the real width), 35 deep, front = -z. HULL.build(id) = {solid, glow} geometry with vertex colours; HULL.make(id, colour, material, glowMaterial) = a group for the arena.
// HULL.vox[id](x,y,z) = a rough voxel version: the hood of the cockpit is made from it.
const HULL=(()=>{
 const PAL=c=>{const k=new THREE.Color(c),W=new THREE.Color(0xffffff);return {w:new THREE.Color(0xe9e6dd),l:new THREE.Color(0xb7b9c2),g:new THREE.Color(0x747a8c),k:new THREE.Color(0x262a38),b:new THREE.Color(0x12141d),p:k.clone(),d:k.clone().multiplyScalar(.5),h:k.clone().lerp(W,.35),e:k.clone().lerp(W,.55),c:new THREE.Color(0x23425f),a:new THREE.Color(0xf0b44c)}};
 function kit(col){
  const S={p:[],n:[],c:[]},G={p:[],n:[],c:[]},P=PAL(col),o={P},v=new THREE.Vector3(),n=new THREE.Vector3(),nm=new THREE.Matrix3();
  const add=(geo,ch,m,shade)=>{const g=geo.index?geo.toNonIndexed():geo,a=g.attributes.position,q=g.attributes.normal,T=ch==='e'?G:S,c=P[ch];if(m)nm.getNormalMatrix(m);
   for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);n.fromBufferAttribute(q,i);if(m){v.applyMatrix4(m);n.applyMatrix3(nm).normalize()}T.p.push(v.x,v.y,v.z);T.n.push(n.x,n.y,n.z);const k=ch==='e'?1:shade??1;T.c.push(c.r*k,c.g*k,c.b*k)}g.dispose();geo.dispose();return o};
  const M=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
  o.add=add;o.M=M;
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
  o.geo=()=>{const mk=T=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(T.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(T.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(T.c,3));return g};return {solid:mk(S),glow:mk(G)}};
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
   o.tube(0,4.6,-3.4,8.4,9.2,5,'k','y',20);o.dome(0,7,-3.4,7.6,7,7.6,'c');o.ring(0,8,-3.4,8.8,.8,'e');o.box(0,8.6,-15.2,9,2.4,3,'p')}};
 const cube=(id,col)=>{const o=kit(col),f=SHIP.vox?SHIP.vox(id):SHIP.fn(id),m={p:'p',d:'d',w:'w',l:'l',k:'k',c:'c',g:'g',s:'h',e:'e'};for(let y=0;y<5;y++)for(let z=0;z<7;z++)for(let x=-11;x<=11;x++){const v=m[f(x,y,z)];if(v)o.box(x*110/23,y*4.5+2.2,(z-3)*5,110/23-.25,4.3,4.8,v)}return o.geo()};
 const build=(id,col)=>{if(!B[id])return cube(id,col);const o=kit(col);B[id](o);return o.geo()};
 function make(id,col,mat,glow){const q=build(id,col),g=new THREE.Group(),m=new THREE.Mesh(q.solid,mat);m.castShadow=m.receiveShadow=true;g.add(m,new THREE.Mesh(q.glow,glow));return g}
 // the same body with its light painted on, for the cockpit (nothing in there is lit)
 function hood(id,col){const q=build(id,col),P=[],K=[],U=[];for(const [g,lit] of [[q.solid,1],[q.glow,0]]){const a=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array;for(let i=0;i<a.length;i+=3){P.push(a[i],a[i+1],a[i+2]);const k=lit?.42+.42*Math.max(0,n[i+1])+.14*Math.max(0,n[i+2])+.08*Math.max(0,-n[i]):.95;K.push(c[i]*k,c[i+1]*k,c[i+2]*k);U.push(a[i]/16,a[i+2]/16)}g.dispose()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g}
 const vox={
  razor:(x,y,z)=>{const a=Math.abs(x);if(y===0)return a<=11&&z<=2+(a<5?4:0)?'k':'';if(y===1)return a<=1?'w':z<=1&&a<=11?(z===0&&a<9?'w':'p'):z<=3-(a>8?1:0)&&a<=10?'p':a>=2&&a<=3&&z<=6?(z===6?'e':'g'):'';if(y===2)return a<=1&&z>=1&&z<=3?'c':a<=1&&z<=5?'w':a===11&&z<=2?'e':'';return ''},
  bastion:(x,y,z)=>{const a=Math.abs(x);if(y===0)return 'k';if(y===1)return a>=9?'w':z<=1?(Math.floor((a+1)/3)%2?'p':'w'):z<=5?'d':'k';if(y===2)return a>=9&&z>=1&&z<=5?'p':a<=2&&z>=2&&z<=5?'w':z===0&&a<=7?(Math.floor((a+1)/3)%2?'p':'w'):'';if(y===3)return a<=1&&z>=3&&z<=4?'c':a===10&&z>=2&&z<=4?'g':'';return ''},
  phantom:(x,y,z)=>{const a=Math.abs(x),r=Math.hypot((a-8)*1.05,z-3.3);if(y===0)return z<=1||r<3.4||a<=1&&z<=4?'k':'';if(y===1)return r<3.5?(r>2.1?'p':r>1.2?'k':'w'):z===0&&a<=7?'w':z===1&&a<=5?'d':a<=1&&z<=3?'c':'';if(y===2)return r<1.2?'w':a<=0&&z>=2&&z<=3?'c':'';return ''}};
 // ---------- the stage: one small renderer for all menu pictures; other canvases copy from it ----------
 let st=null;const cache=new Map();
 function stage(){if(st)return st;const cv=document.createElement('canvas'),r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.outputEncoding=THREE.sRGBEncoding;
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,2,1,900);sc.add(new THREE.HemisphereLight(0xcfe0ff,0x2a2430,.75));const sun=new THREE.DirectionalLight(0xfff0dc,1.15);sun.position.set(-60,110,-70);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:10,far:300});sun.shadow.bias=-.002;sc.add(sun);const rim=new THREE.DirectionalLight(0x7f9cff,.55);rim.position.set(70,40,90);sc.add(rim);
  const fl=new THREE.Mesh(new THREE.CircleGeometry(150,40),new THREE.ShadowMaterial({opacity:.42}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;sc.add(fl);
  const lin=m=>(m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=pow(vColor,vec3(2.2));')},m);
  return st={cv,r,sc,cam,g:new THREE.Group(),mat:lin(new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.42,metalness:.15})),glow:lin(new THREE.MeshBasicMaterial({vertexColors:true})),key:'',ship:null}}
 // draw ship id in colour col on canvas cv, turned by a (radians), wide = its width compared to normal
 function show(cv,id,col,a=-.5,wide=1,up=.5){try{const s=stage(),w=cv.width,h=cv.height,k=id+col;if(s.key!==k){if(s.ship){s.sc.remove(s.ship);s.ship.traverse(o=>o.geometry?.dispose())}s.sc.add(s.ship=make(id,col,s.mat,s.glow));s.key=k}
   s.ship.scale.set(wide,1,1);s.ship.rotation.y=a+Math.PI;s.ship.position.y=4;s.cam.aspect=w/h;const D=168*Math.max(1,1.85/(w/h));s.cam.position.set(0,D*Math.sin(up),D*Math.cos(up));s.cam.lookAt(0,7,0);s.cam.updateProjectionMatrix();s.r.setSize(w,h,false);s.r.render(s.sc,s.cam);
   const x=cv.getContext('2d');x.clearRect(0,0,w,h);x.drawImage(s.cv,0,0);return true}catch(e){return false}}
 function pic(id,col,w=156,h=80){const k=[id,col,w,h].join();if(!cache.has(k)){if(cache.size>40)cache.clear();const cv=document.createElement('canvas');cv.width=w;cv.height=h;show(cv,id,col,-.45,1,.62);cache.set(k,cv.toDataURL())}return cache.get(k)}
 return {build,make,hood,vox,show,pic,has:id=>!!B[id]}
})();
