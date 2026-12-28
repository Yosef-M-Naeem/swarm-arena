// ===== One icon set for everything: menus, items, powers, touch buttons, emotes. Vector, 24 x 24, chunky shapes with cut corners. =====
// Data: layers split by '|'. First letter = how the layer is painted: none = main colour, '~' = main colour, soft; '^' = light; '_' = dark; 's' / 'h' / 'd' = line in main / light / dark.
// UIP.pix(name) -> SVG in the text colour · ICONS[kind] = {col, draw(g,cx,cy,s,a), url(size), svg(cls)} for things with an own colour (s = 1/8 of the icon size).
const VEC=(()=>{
 const O=(x,y,r)=>'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+-2*r+' 0z'; // a circle
 const HEART='M7 3h3l2 2.5L14 3h3l5 5v4.5l-10 9-10-9V8z',FLAKE='M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9 3.5l3 3 3-3M9 20.5l3-3 3 3',MAG='M3 3h6.5v10l1.5 2h2l1.5-2V3H21v11l-5 7H8l-5-7z|^M3 3h6.5v4H3zM14.5 3H21v4h-6.5z',BOMB=O(10,14.5,7.5)+'|sM14.6 9l3-3h1.6|^M20.5 1.5l1 2.5L24 5l-2.5 1-1 2.5-1-2.5L17 5l2.5-1zM5.6 13.6L9 10.2h2.2L7.6 14v2.4h-2z',SKULL='M8 2h8l5 5v7l-3 2.5V21h-3v-3h-1.8v3h-2.4v-3H9v3H6v-4.500l-3-2.500V7zM6.800 9v4.200h4V9zM13.200 9v4.200h4V9z',FIRE='M13 1.500c1 5 6.500 7 6.500 13a7.500 7.500 0 0 1-15 0c0-3.500 2-5.500 3-8l2.500 3c1.500-2 3-4.500 3-8z|^M12 13l2.800 3.600a3 3 0 1 1-5.600 0z',FACE=O(12,12,10);
 const D={
  star:'M12 1.800l3.100 6.700 7.100.8-5.300 4.900 1.500 7.300-6.400-3.700-6.400 3.700 1.500-7.300L1.800 9.300l7.100-.8z',heart:HEART,bolt:'M14 1.500L4 13.500h6.500l-2.500 9L20 10h-6.800z',
  ghost:'M8 3h8l4 4v14.500L17 19l-2.500 2.500L12 19l-2.500 2.500L7 19l-3 2.500V7zM7.500 9v3.500H10V9zM14 9v3.500h2.500V9z',cat:'M4 2.500L9 7h6l5-4.500V16l-4 5.500H8L4 16zM7.500 11v3H10v-3zM14 11v3h2.500v-3zM10.500 16.500h3L12 18.500z',
  robot:'M11 1.500h2V5h6l2 2v12l-2 2H5l-2-2V7l2-2h6zM7 9.500V13h3V9.500zM14 9.500V13h3V9.500zM8 16v2h8v-2z',alien:'M8 2.500h8L21.500 8v5.500l-6.500 8H9l-6.500-8V8zM6 10l1.200 4 3.800 1-1.200-4zM18 10l-1.200 4-3.800 1 1.200-4z',
  rocket:'M12 1l5 6v8.500H7V7zM12 7.200a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400z|~M5.500 11v7l-3 2.500V14zM18.500 11v7l3 2.500V14zM9 17h6l-3 6z',leaf:'M21.500 2.500v9.200L14.200 19H8l-1.600-1.600L15 8.500 5 16V9.800l7.300-7.300zM4.800 17.800l1.400 1.400L3.900 21.500l-1.400-1.400z',
  cactus:'M10 2.500h4v18h-4zM3.500 7.500h3v5H9v3H5.500l-2-2zM20.500 6h-3v5H15v3h3.500l2-2z|~M5 20.500h14v2H5z',snow:'s'+FLAKE,crown:'M2.500 5.500l5.300 5L12 3l4.200 7.500 5.300-5L20 17H4z|~M4 18.800h16v2.700H4z',
  ship:'~M8 5h8l2 4H6z|M1.500 13l4-4h13l4 4v4l-2 2h-17l-2-2zM5 13.200v2.300h3.500v-2.300zM15.500 13.200v2.300H19v-2.300z',trophy:'M6 2.500h12v8L14 15v3h3v3.500H7V18h3v-3l-4-4.500z|~M1.800 4.500h3V9l1.500 3-3.200-.8L1.800 9zM22.200 4.500h-3V9l-1.500 3 3.200-.8L22.200 9z',
  chart:'M3 13h4.600v8.500H3zM9.700 8h4.600v13.500H9.700zM16.400 2.500H21v19h-4.600z',book:'~M2.500 6L12 2.500l1.300 3.500H7v12.500l-1 .4z|M9 7.500h12.500v14H9zM12.800 11v6.500h4.900V11z',note:'M8 4l12.500-2v14.500a3.600 3 0 1 1-3-3V7L11 8.200v10.300a3.600 3 0 1 1-3-3z',
  question:O(12,12,10.500)+'M7.800 9.600C7.800 4.400 16.300 4.500 16.300 9.500c0 2.700-2.900 3-2.900 5.200h-2.800c0-3.600 2.800-3.600 2.800-5.200 0-1.700-2.800-1.700-2.800.1zM10.500 16.300h3v2.700h-3z',plus:'M9.700 3h4.600v6.700H21v4.600h-6.700V21H9.700v-6.700H3V9.700h6.700z',
  user:'M9 1.800h6L17.500 4v5L15 12H9L6.500 9V4zM7 13.800h10l4 4v4.200H3v-4.200z',eye:'M12 4.500c5 0 8.700 3.500 10.700 7.500-2 4-5.700 7.500-10.700 7.500S3.300 16 1.300 12C3.300 8 7 4.500 12 4.500zM12 7.800a4.200 4.200 0 1 0 0 8.400 4.200 4.200 0 0 0 0-8.400z|'+O(12,12,2),
  flag:'M3.500 2h2.700v20H3.500z|M8 3h13.500l-4 5 4 5H8z',target:'s'+O(12,12,7.500)+'M12 1v6M12 17v6M1 12h6M17 12h6|'+O(12,12,2.200),shield:'M12 1.800l9 3V13l-4 6-5 3.500z|~M12 1.800l-9 3V13l4 6 5 3.500z',clock:'s'+O(12,12,9.200)+'M12 6.500V12.500l4 2.300',
  lock:'M4 10.500h16v11.500H4zM10.800 14.500v4h2.400v-4z|sM7.500 11V6.500L10 3.300h4l2.500 3.200V11',ball:O(12,12,10)+'|^M6 10.500L10.500 6h2.800L7.500 12v2.500H6z',play:'M6 2.500L20.500 12 6 21.500z',pause:'M5 3.500h5v17H5zM14 3.500h5v17h-5z',
  gear:'M10 1.500h4l.7 3.200 2.200 1.300 3.100-1 2 3.500-2.400 2.200v2.600l2.400 2.200-2 3.500-3.100-1-2.200 1.300-.7 3.200h-4l-.7-3.200L7.100 18l-3.100 1-2-3.500 2.400-2.200v-2.600L2 8.500 4 5l3.100 1 2.200-1.300zM12 8.300a3.700 3.700 0 1 0 0 7.400 3.700 3.700 0 0 0 0-7.400z',
  pad:'M6.500 5.500h11l4 5 .8 7.500-2.800 2-4-4.500h-7l-4 4.500-2.800-2 .8-7.500zM7 8.300v1.900H5.100v2H7V14h2v-1.800h1.900v-2H9V8.300zM14.500 11.200v2.200h2.200v-2.200zM17 8.500v2.200h2.200V8.500z',
  x:'M5 2.300l7 7 7-7L21.700 5l-7 7 7 7-2.700 2.700-7-7-7 7L2.300 19l7-7-7-7z',check:'M20 4l2.800 2.800L9.500 20 1.500 12l2.800-2.800 5.200 5.200z',arrow:'M13 4l9 8-9 8v-5.500H2v-5h11z',back:'M11 4l-9 8 9 8v-5.500h11v-5H11z',fire:FIRE,skull:SKULL,
  coin:O(12,12,10)+'M12 6.500L17.500 12 12 17.500 6.500 12z',cards:'~M2.500 6L12 2.500l1.300 3.500H7v12.500l-1 .4z|M9 7.500h12.500v14H9z',
  die:'M5 2.500h14L21.500 5v14L19 21.500H5L2.500 19V5zM6.500 6.500v3h3v-3zM10.500 10.500v3h3v-3zM14.500 14.500v3h3v-3z',tag:'M2.500 2.500h9l10 10-9 9-10-10zM6.800 5a1.900 1.900 0 1 0 0 3.800 1.900 1.900 0 0 0 0-3.800z',prism:'M12 2L23 21H1z|^M12 6.500V18.500H5z',
  // items on the floor and in the hand
  sh:'M12 1.800l9 3V13l-4 6-5 3.500z|~M12 1.800l-9 3V13l4 6 5 3.500z|^M12 5.500v13l2.500-1.800L17.500 12V7.300z',wd:'M7 4.500v4.700h10V4.500l6.500 7.500-6.500 7.500v-4.700H7v4.700L.5 12z|^M7.500 11h9v2h-9z',sl:'M4 2h16v3.500L14.500 12l5.500 6.500V22H4v-3.500L9.500 12 4 5.500z|^M8 5.500h8L12 10zM8.500 19.500L12 15l3.500 4.500z',
  mb:O(6.700,7.500,5)+O(17.300,7.500,5)+O(12,17,5)+'|^M4.500 6.500h2v2h-2zM15.100 6.500h2v2h-2zM9.800 16h2v2h-2z',fz:'s'+FLAKE,hp:HEART+'|^M10.600 7.500h2.800v2.900h2.900v2.700h-2.900V16h-2.800v-2.900H7.700v-2.700h2.900z',mg:MAG,bn:O(12,12,10)+'|_M12 5.500l6.500 6.500-6.500 6.500L5.500 12z|^M12 8.500l3.500 3.500-3.500 3.500L8.500 12z',bomb:BOMB,
  pulse:'sM5.300 4.700a10.300 10.300 0 0 0 0 14.600M18.700 4.700a10.300 10.300 0 0 1 0 14.600M8.300 8a5.600 5.600 0 0 0 0 8M15.700 8a5.600 5.600 0 0 1 0 8|^'+O(12,12,2.200),ult:'M12 .8l2.700 5.700 6-2.200-2.200 6 5.700 2.700-5.700 2.700 2.200 6-6-2.200L12 24l-2.700-5-6 2.200 2.200-6L-.2 12.500l5.700-2.200-2.200-6 6 2.200z|^'+O(12,12.300,3.300),mag:MAG,
  boost:'M3 4h5l6 8-6 8H3l6-8zM12 4h5l6 8-6 8h-5l6-8z',emo:'M3 3h18v13h-9l-6 5.500V16H3zM7 7v3h2.500V7zM14.500 7v3H17V7zM8 11.500V13h8v-1.500z',
  // powers (loadout)
  lo_shield:'sM3 17.500a9 9.500 0 0 1 18 0|^M6.500 15a5.800 6.500 0 0 1 4.200-5.700v2.200A4 4.500 0 0 0 8.500 15z|M1.500 18.500h21v3h-21z',lo_twin:'~M5.500 3.500h13l3.500 4V10H2V7.500z|M5.500 13h13l3.500 4v3.500H2V17z|^M9 16h6v2H9z',
  lo_swarm:'sM2 14l6-6M3 21.500L14 10.500M11 21.500l5.500-5.500|'+O(10,5.500,3)+O(17,7.500,3.300)+O(19,14,3),lo_smoke:'M7.500 18.500a5 5 0 0 1-.8-9.900 6 6 0 0 1 11.300 1.200 4.500 4.500 0 0 1-.5 8.700z|~M4 20.500h8v2H4zM14 20.500h5.500v2H14z|^M8 11.500l3-3h2.500l-4 4.200H8z',
  lo_freeze:O(12,12,10.800)+'|_M11 4h2v16h-2zM4.600 8.600l1-1.700 13.800 8.500-1 1.700zM19.400 8.600l-1-1.700L4.600 15.400l1 1.700z',lo_wall:'M1.500 4.500h10V9h-10zM13 4.500h9.500V9H13zM1.500 15.500h10V20h-10zM13 15.500h9.500V20H13z|~M1.500 10.200H6v4.100H1.500zM7.500 10.200h9v4.100h-9zM18 10.200h4.500v4.100H18z',
  lo_hook:'sM15 6.500V15a5.500 5.500 0 0 1-11 0v-1|M.8 15.500L4 9.500l3.200 6z|s'+O(15,4,2.300),lo_dash:'M10.500 4.500l12 7.500-12 7.500z|~M1 7h8v2.800H1zM3.500 14.200H9V17H3.500z',lo_mine:'sM12 .5v5M12 18.500v5M.5 12h5M18.500 12h5M4 4l3.500 3.500M16.500 16.500L20 20M20 4l-3.500 3.500M7.500 16.500L4 20|'+O(12,12,6.800)+'|^'+O(12,12,2.400),
  lo_curve:'sM5 16C5.500 9.500 8.500 7.500 14 7.500|M13.500 2l9.500 5.500-9.500 5.500z|'+O(5,19,3.500),
  // emotes
  em0:HEART,em1:'M10 10l3-8.500h2.500L17 4l-1 5.500h5.500l1 2-2 8.500-2 1.500H10z|~M2 10.500h6v11H2z',em2:FACE+'|_M5.500 10.500l2.700-3 2.700 3-1 .9-1.700-1.700-1.700 1.700zM13.100 10.500l2.700-3 2.700 3-1 .9-1.700-1.700-1.700 1.700zM6.500 13.500h11c0 7-11 7-11 0z',em3:FACE+'|_M5.500 7l5 2.800v2.700H7V10zM18.500 7l-5 2.800v2.700H17V10zM7.500 18.500v-2l2-1.500h5l2 1.500v2z',
  em4:'M9.500 2h5l-1 12.500h-3zM10 17.500h4V22h-4z',em5:'M6 8.500C6 .5 18.200.5 18.200 8c0 4.300-4.400 4.300-4.400 7.500h-3.900c0-5.200 4.300-5 4.300-7.500 0-2.600-4.200-2.600-4.200.5zM9.900 18h3.900v4H9.900z',em6:SKULL,em7:FIRE};
 const cut=n=>(D[n]||D.star).split('|').map(p=>/^[~^_shd]/.test(p)?[p[0],p.slice(1)]:['',p]),P2={},LIGHT='#f6f1e6',DARK='#0b0e18';
 function svg(n,cls='',col=''){return '<svg class="px '+cls+'" viewBox="0 0 24 24" aria-hidden="true"'+(col?' style="color:'+col+'"':'')+'>'+inner(n)+'</svg>'}
 const inner=n=>cut(n).map(([k,p])=>{const c=/[\^h]/.test(k)?LIGHT:/[_d]/.test(k)?DARK:'';
  return /[shd]/.test(k)?'<path d="'+p+'" style="fill:none;stroke:'+(c||'currentColor')+';stroke-width:2.4;stroke-linejoin:miter"/>':'<path fill-rule="evenodd" d="'+p+'"'+(k==='~'?' opacity=".5"':'')+(c?' style="fill:'+c+'"':'')+'/>'}).join('');
 // size = full height of the icon in canvas units
 function draw(q,n,cx,cy,size,col,a=1){const L=P2[n]??=cut(n).map(([k,p])=>[k,new Path2D(p)]),z=size/24,a0=q.globalAlpha;q.save();q.translate(cx-size/2,cy-size/2);q.scale(z,z);q.lineWidth=2.4;q.lineJoin='miter';q.lineCap='butt';
  for(const [k,p] of L){const c=/[\^h]/.test(k)?LIGHT:/[_d]/.test(k)?DARK:col;q.globalAlpha=a0*a*(k==='~'?.5:1);if(/[shd]/.test(k)){q.strokeStyle=c;q.stroke(p)}else{q.fillStyle=c;q.fill(p,'evenodd')}}q.restore()}
 return {svg,inner,draw,names:Object.keys(D)}})();
const ICONS=(()=>{const I={},C={sh:'#8fc3d9',wd:'#f0b44c',sl:'#9aa7e8',mb:'#7cc6d6',fz:'#cfe8f0',hp:'#6fd89e',mg:'#e08ab8',bn:'#e8b83c',bomb:'#e0614f',pulse:'#f4f0e6',ult:'#f0c050',mag:'#e08ab8',
  lo_shield:'#8fc3d9',lo_twin:'#b9a6ea',lo_swarm:'#f0b44c',lo_smoke:'#b4b8c4',lo_freeze:'#9fdcf4',lo_wall:'#d08a5a',lo_hook:'#d8d2c4',lo_dash:'#6fd89e',lo_mine:'#e08ab8',lo_curve:'#7cc6d6'},
 al={bm:'bomb',shield:'sh',freeze:'fz',heal:'hp',wide:'wd',stasis:'sl',multi:'mb',magnet:'mg',bounty:'bn'};
 for(const k in C){let u='';const v={col:C[k],px:1,vec:k,draw(q,cx,cy,s,a=1){VEC.draw(q,k,cx,cy,Math.max(1,s)*8.4,C[k],a)},svg:cls=>VEC.svg(k,cls,C[k]),
  url:()=>u||(u='data:image/svg+xml,'+encodeURIComponent(VEC.svg(k).replace('<svg','<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" color="'+C[k]+'"').replace('class="px "','fill="'+C[k]+'"')))};
  Object.defineProperty(I,k,{value:v,enumerable:true})} // read-only: a part that still brings its own 8 x 8 picture for one of these names keeps this one
 for(const k in al)I[k]=I[al[k]];return I})();
function iconDraw(k,g2,x,y,s,a){const i=ICONS[k];if(i)i.draw(g2,x,y,s,a);return !!i}
