// ===== HULLFORM: turns a ship design (23 x 7 cells, 4 layers) into a smooth machined hull for hulls.js. =====
// Per layer: cells of one paint become one plate. Its outline runs through the middle of every stair step, so stairs turn into slanted edges; outer edges are rounded, neighbours share a fine seam.
// Then the shape decides the rest: engines at the back, glass at the top middle, light strips on plates in your colour, panel lines, thinner wing tips and nose.
const HULLFORM=(()=>{
 const L=23,D=7,H=4,CW=110/L,CZ=5,CH=4.5,key=(i,j)=>i*8+j,V=k=>[k>>3,k&7],ek=(a,b)=>a<b?a*1000+b:b*1000+a;
 // the four sides of a cell, clockwise seen from above: neighbour, start and end corner
 const SIDE=[[0,-1,0,0,1,0],[1,0,1,0,1,1],[0,1,1,1,0,1],[-1,0,0,1,0,0]];
 // closed outlines of the cells where is(x,z) is true: lists of {a,b,x,z,nx,nz} (corner to corner, own cell, cell on the other side)
 function loops(is){const out=[],E=new Map();
  for(let x=0;x<L;x++)for(let z=0;z<D;z++)if(is(x,z))SIDE.forEach(([nx,nz,ax,az,bx,bz],s)=>{if(!is(x+nx,z+nz))E.set((x*D+z)*4+s,{a:key(x+ax,z+az),b:key(x+bx,z+bz),x,z,nx:x+nx,nz:z+nz,s})});
  const from=new Map();for(const e of E.values())(from.get(e.a)||from.set(e.a,[]).get(e.a)).push(e);
  for(const e0 of E.values()){if(e0.on)continue;const l=[];let e=e0;while(!e.on){e.on=1;l.push(e);const n=from.get(e.b).filter(q=>!q.on);if(!n.length)break;e=n.find(q=>q.x===l[l.length-1].x&&q.z===l[l.length-1].z)||n[0]}out.push(l)}
  return out}
 // rounds a chain of corners: pos = where a corner of the grid ends up, ext = extra points between two corners
 function smooth(v,closed,pos,ext){const n=v.length-(closed?0:1),P=v.map(V),at=i=>P[(i+v.length)%v.length],dir=i=>{const a=at(i),b=at(i+1);return [b[0]-a[0],b[1]-a[1]]},K=[];
  for(let i=closed?0:1;i<n;i++){const a=dir(i-1),b=dir(i),c=a[0]*b[1]-a[1]*b[0];if(c)K.push({i,c,a,b})}
  const fix=k=>{if(!pos.has(k))pos.set(k,V(k))};if(!closed){fix(v[0]);fix(v[v.length-1])}
  K.forEach((k,j)=>{const N=K[j+1]||(closed?K[0]:null),M=K[j-1]||(closed?K[K.length-1]:null),cut=(o,len)=>!o||o.c!==k.c?Math.min(len/2,2):Math.min(len*.34,.5);
   const l1=N?((N.i-k.i+v.length)%v.length||v.length):n-k.i,l0=M?((k.i-M.i+v.length)%v.length||v.length):k.i,ci=cut(M,l0),co=cut(N,l1),c=at(k.i),A=[c[0]-k.a[0]*ci,c[1]-k.a[1]*ci],B=[c[0]+k.b[0]*co,c[1]+k.b[1]*co];
   for(let s=-Math.floor(ci);s<=Math.floor(co);s++){const q=v[(k.i+s+v.length)%v.length],t=(s+ci)/(ci+co);if(!pos.has(q))pos.set(q,[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t])}
   for(const [p,c2,s,d] of [[A,ci,-1,k.a],[B,co,1,k.b]])if(c2%1){const f=Math.floor(c2),u=v[(k.i+s*f+v.length)%v.length],w=v[(k.i+s*(f+1)+v.length)%v.length],e=ek(u,w);(ext.get(e)||ext.set(e,[]).get(e)).push(p)}});
  for(const q of v)fix(q)}
 function build(o,des){
  const at=(x,y,z)=>x>=0&&x<L&&z>=0&&z<D&&y>=0&&y<H?des[y*L*D+z*L+x]:0,INK=['','w','p','g','h'],W=(i,j)=>[(i-L/2)*CW,(j-D/2)*CZ],tris=[];
  // ---------- plates ----------
  const lay=[];
  for(let y=0;y<H;y++){const id=new Int16Array(L*D).fill(-1),R=[];
   for(let x=0;x<L;x++)for(let z=0;z<D;z++){const v=at(x,y,z);if(!v||id[z*L+x]>=0)continue;const q=[[x,z]],cells=[];id[z*L+x]=R.length;while(q.length){const [a,b]=q.pop();cells.push(b*L+a);for(const [nx,nz] of SIDE)if(at(a+nx,y,b+nz)===v&&id[(b+nz)*L+a+nx]<0){id[(b+nz)*L+a+nx]=R.length;q.push([a+nx,b+nz])}}R.push({v,k:cells.sort((a,b)=>a-b).join(),n:cells.length,y0:y,y1:y})}
   lay.push({id,R})}
  for(let y=0;y<H;y++){const {id,R}=lay[y];if(!R.length)continue;
   const pos=new Map(),ext=new Map(),deg=new Map(),nb=new Map();
   // outer edge first, then the borders between two paints
   for(const l of loops((x,z)=>at(x,y,z)>0))smooth(l.map(e=>e.a),true,pos,ext);
   const link=(a,b)=>{nb.set(a,[...nb.get(a)||[],b]);nb.set(b,[...nb.get(b)||[],a])};
   for(let x=0;x<L;x++)for(let z=0;z<D;z++){if(!at(x,y,z))continue;const r=id[z*L+x];if(at(x+1,y,z)&&id[z*L+x+1]!==r)link(key(x+1,z),key(x+1,z+1));if(at(x,y,z+1)&&id[(z+1)*L+x]!==r)link(key(x,z+1),key(x+1,z+1))}
   const seen=new Set(),end=k=>pos.has(k)||nb.get(k).length!==2,walk=(a,b)=>{const v=[a];while(!seen.has(ek(a,b))){seen.add(ek(a,b));v.push(b);if(end(b))break;const c=nb.get(b).find(q=>q!==a);a=b;b=c}return v},ends=[...nb.keys()].filter(end),open=[];
   for(const a of ends)for(const b of nb.get(a))if(!seen.has(ek(a,b)))open.push(walk(a,b));
   const ring=[];for(const [a,l] of nb)for(const b of l)if(!seen.has(ek(a,b)))ring.push(walk(a,b));
   for(const v of open)smooth(v,false,pos,ext);for(const v of ring)smooth(v.slice(0,-1),true,pos,ext);
   R.forEach((r,ri)=>{if(r.gone)return;let up=y;for(;up+1<H;up++){const q=lay[up+1].R.find(q=>q.k===r.k&&q.v===r.v);if(!q)break;q.gone=1}
    const y0=y*CH,y1=(up+1)*CH,h=y1-y0,ch=INK[r.v],Y=[y0,y0+1.2,y1-2.3,y1-.67,y1],fat=r.n>9?1.9:1.4,A=[],free=[];
    for(const l of loops((x,z)=>x>=0&&x<L&&z>=0&&z<D&&id[z*L+x]===ri)){const p=[];
     for(const e of l){const inn=at(e.nx,y,e.nz)>0,over=at(e.x,up+1,e.z)>0,low=at(e.x,y-1,e.z)>0,by=at(e.nx,y-1,e.nz)>0,d=inn?.42:over?.35:fat,b=inn?0:!low?1.1:by?-1.1:.25;
      const pt=q=>({q:W(q[0],q[1]),d,b,inn,over});p.push(pt(pos.get(e.a)));const a=V(e.a),x=(ext.get(ek(e.a,e.b))||[]).map(q=>[q,Math.abs(q[0]-a[0])+Math.abs(q[1]-a[1])]).sort((m,n)=>m[1]-n[1]);for(const [q] of x)p.push(pt(q))}
     // drop doubles and points on a straight line
     let c=p.filter((q,i)=>{const n=p[(i+1)%p.length];return Math.hypot(q.q[0]-n.q[0],q.q[1]-n.q[1])>.05});
     for(let i=0;i<c.length&&c.length>3;i++){const m=c[(i+c.length-1)%c.length],q=c[i],n=c[(i+1)%c.length],ux=q.q[0]-m.q[0],uz=q.q[1]-m.q[1],wx=n.q[0]-q.q[0],wz=n.q[1]-q.q[1];if(m.d===q.d&&m.b===q.b&&Math.abs(ux*wz-uz*wx)<.02*Math.hypot(ux,uz)*Math.hypot(wx,wz)&&ux*wx+uz*wz>0){c.splice(i,1);i=Math.max(-1,i-2)}}
     const n=c.length,N=c.map((q,i)=>{const w=c[(i+1)%n].q,dx=w[0]-q.q[0],dz=w[1]-q.q[1],k=Math.hypot(dx,dz);q.len=k;return [-dz/k,dx/k]}); // points inwards
     const off=f=>c.map((q,i)=>{const m=(i+n-1)%n,a=f(c[m]),b=f(q),[ax,az]=N[m],[bx,bz]=N[i],det=ax*bz-az*bx;if(Math.abs(det)>.25)return [q.q[0]+(a*bz-b*az)/det,q.q[1]+(b*ax-a*bx)/det];const sx=ax+bx,sz=az+bz,s=Math.hypot(sx,sz)||1;return [q.q[0]+sx/s*(a+b)/2,q.q[1]+sz/s*(a+b)/2]});
     const rings=[off(q=>q.b),off(()=>0),off(()=>0),off(q=>q.d*.29),off(q=>q.d)];A.push({c,rings});
     c.forEach((q,i)=>{const j=(i+1)%n,[ix,iz]=N[i],nr=[q.b>.5?[.75,-.66]:q.b<-.5?[.75,.66]:[1,0],[1,0],[1,0],q.inn?[.95,.3]:[.71,.71],q.inn?[.8,.6]:[.12,.99]];
      for(let k=q.inn?2:0;k<4;k++){const a=rings[k],b=rings[k+1],p=(r,s,t)=>[r[t][0],Y[s],r[t][1],-ix*nr[s][0],nr[s][1],-iz*nr[s][0]],m=[p(a,k,i),p(a,k,j),p(b,k+1,j),p(b,k+1,i)];o.tri(m[0],m[1],m[2],ch,q.inn?.38:1);o.tri(m[0],m[2],m[3],ch,q.inn?.38:1)}
      if(r.v===2&&!q.inn&&!q.over&&q.len>5.5&&(iz>.45||Math.abs(ix)>.8)){const w=c[j].q;o.box((q.q[0]+w[0])/2-ix*.02,y1-2.9,(q.q[1]+w[1])/2-iz*.02,q.len-2.6,.75,.5,'e',0,Math.atan2(-(w[1]-q.q[1]),w[0]-q.q[0]))}})}
    // flat top and underside
    const area=l=>l.reduce((s,q,i)=>{const w=l[(i+1)%l.length];return s+q[0]*w[1]-w[0]*q[1]},0);
    for(const [k,s] of [[4,1],[0,-1]]){if(s<0&&y>0&&r.k.split(',').every(c=>at(c%L,y-1,c/L|0)))continue;const all=A.map(q=>q.rings[k].map(([x,z])=>new THREE.Vector2(x,z))),main=A.findIndex(q=>area(q.c.map(p=>p.q))>0);if(main<0)continue;const holes=all.filter((_,i)=>i!==main),pts=[all[main],...holes].flat();
     for(const t of THREE.ShapeUtils.triangulateShape(all[main],holes))o.tri(...t.map(i=>[pts[i].x,Y[k],pts[i].y,0,s,0]),ch,s<0?.7:1)}
    // panel lines on the open part of the plate
    const mine=(x,z)=>x>=0&&x<L&&z>=0&&z<D&&id[z*L+x]===ri&&!at(x,up+1,z);
    for(const i of [4,8,15,19])for(let z=0;z<D;z++){let e=z;while(e<D&&mine(i-1,e)&&mine(i,e)&&mine(i-2,e)&&mine(i+1,e))e++;if(e-z>1)o.box(W(i,0)[0],y1,(W(0,z)[1]+W(0,e)[1])/2,.45,.14,(e-z)*CZ-4.4,r.v===3?'k':'b');z=Math.max(z,e)}
    if(r.v===3)for(let z=0;z<D;z++)for(let x=0;x<L;x++){let e=x;while(e<L&&mine(e,z))e++;if(e-x>1)o.box((W(x,0)[0]+W(e,0)[0])/2,y1,W(0,z+.5)[1],(e-x)*CW-4.6,.3,1.3,'k');x=Math.max(x,e)}
   })}
  // ---------- keel: always there, exactly as wide as the paddle ----------
  o.plate([[-53.5,-1.8],[53.5,-1.8],[55,-.6],[55,.9],[53.5,2],[-53.5,2],[-55,.9],[-55,-.6]],.7,3,.6,'k');o.both(s=>o.box(s*54.2,2.9,.1,1.2,.6,1.6,'e'));
  // ---------- engines: on the rear edge of the ship ----------
  const back=[];for(let x=0;x<L;x++){let z=D-1;while(z>=0&&![0,1,2,3].some(y=>at(x,y,z)))z--;const y=[0,1,2,3].findIndex(y=>at(x,y,z));back.push(z<0?null:{z,y,h:at(x,y+1,z)?2:1})}
  const far=Math.max(...back.map(b=>b?b.z:-1)),G=[];back.forEach((b,x)=>{if(!b||b.z<far-1||b.z<2)return;const g=G[G.length-1];if(g&&g.x+g.n===x&&g.z===b.z&&g.y===b.y&&g.h===b.h)g.n++;else G.push({x,n:1,...b})});
  const big=G.filter(g=>g.n>1).sort((a,b)=>b.n-a.n||Math.abs(a.x+a.n/2-L/2)-Math.abs(b.x+b.n/2-L/2)).slice(0,4);
  for(const g of big.length?big:G.slice(0,2)){const n=g.n>12?4:g.n>5?2:1,rr=Math.min(g.h>1?3.5:2,g.n*CW*.4/n),ze=(g.z+1-D/2)*CZ,yy=(g.y+g.h/2)*CH;
   for(let i=0;i<n;i++){const X=W(g.x+g.n*(i+.5)/n,0)[0];o.tube(X,yy,ze-2.2,rr*1.12,rr,6,'g','z',18);o.tube(X,yy,ze+.4,rr*1.12,rr*1.12,.9,'l','z',18);o.tube(X,yy,ze+.55,rr*.86,rr*.86,.9,'b','z',18);o.tube(X,yy,ze+.75,rr*.6,rr*.6,.7,'e','z',14)}}
  // ---------- glass on the highest place in the middle ----------
  let ty=-1;for(let y=0;y<H;y++)for(let z=0;z<D;z++)if(at(11,y,z))ty=y;
  let z0=D,z1=-1;for(let z=0;z<D;z++)if(ty<0?z===3:at(11,ty,z)){z0=Math.min(z0,z);z1=z}
  {let w=0;while(ty>=0&&w<3&&[1,-1].every(s=>at(11+s*(w+1),ty,z0)||at(11+s*(w+1),ty,z1)))w++;const len=Math.min(4,z1-z0+1)*CZ,rx=w?Math.min(5.2,2.6+w*1.2):1.9,rz=Math.max(2.1,Math.min(7.5,len/2-.6)),y=ty<0?3.4:(ty+1)*CH-.2,zc=(z0-D/2)*CZ+len/2;
   o.dome(0,y-.35,zc,rx+.8,1.3,rz+.8,'k');o.dome(0,y,zc,rx,w?3.9:2.6,rz,'c');o.box(0,y+(w?3.75:2.5),zc,.6,.4,rz*.7,'k')}
  // ---------- thinner towards the wing tips and the nose ----------
  o.bend([30,-30],[-4],(x,z)=>(1-.34*Math.max(0,(Math.abs(x)-30)/25))*(1-.3*Math.max(0,(-z-4)/13.5)));
 }
 return build})();
