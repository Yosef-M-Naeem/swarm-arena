// =====================================================================================
// Swarm Arena renderer: a small, softly lit model world. The final picture, the presets and the shared helpers are in gfx.js.
// One key light with soft shadows, a sky fill, a rim light, local light from lamps and hot balls, reflections of the real
// surroundings, a mirror for the polished floor, and a colour grade per biome. Real lights write alpha LAMP, balls write 0.
// Eight biomes; each has its own floor/rim materials and a slow, living backdrop below
// the floating arena. A voxel bowl hovers over the centre and pours each wave out.
// =====================================================================================
// Biome registry (the realm <select> values). kind: 0 jungle stone, 1 space metal, 2 desert sandstone, 3 glacier ice
const PALETTES={
 Space:{kind:1,a:0xf2b766,bg:0x05060b,top:0x05060b,hor:0x0d1022,bot:0x05060b,floor:0x262a38,f2:0x30364a,hull:0x464b5e,trim:0xe6e1d6,rock:0x3d3a4c,
  sun:0xfff0dc,sunI:1.05,hemiS:0xb8c4e8,hemiG:0x1a1622,hemiI:.75,stars:1,sunS:0},
 Jungle:{kind:0,a:0xeac25a,bg:0x0e2016,top:0x4a86a0,hor:0xc6d8bc,bot:0x10261a,floor:0x3b3e35,f2:0x3a4a2c,haze:0x18301f,hull:0x5a5e4e,trim:0xd8d3b6,rock:0x4d4c3f,
  sun:0xfff0c8,sunI:1.1,hemiS:0xcfe8d0,hemiG:0x1e2e18,hemiI:.72,stars:0,sunS:.004},
 Desert:{kind:2,a:0x3fc2b8,bg:0x6a4026,top:0x5e94c4,hor:0xf2cc96,bot:0x8a5630,floor:0x55392a,f2:0x7a553a,haze:0xa06e48,hull:0x9a7450,trim:0xf0dcc0,rock:0x9a6440,
  sun:0xffe2b0,sunI:1.25,hemiS:0xf0d8b8,hemiG:0x4a2a18,hemiI:.62,stars:0,sunS:.012},
 Glacier:{kind:3,a:0x8ff0c8,bg:0x081426,top:0x060c1c,hor:0x2a4868,bot:0x0c2236,floor:0x2a4660,f2:0x9cc4dc,haze:0x16283e,hull:0x7d94aa,trim:0xeef4f8,rock:0xcfe0ec,
  sun:0xd8e8ff,sunI:.95,hemiS:0xb8d8f0,hemiG:0x10202e,hemiI:.85,stars:.45,sunS:.003},
 // PLUS biomes (VISUALS): 4 volcano basalt, 5 reef sandstone, 6 city concrete, 7 moon regolith
 Volcano:{kind:4,a:0xf0a050,bg:0x1a0e0c,top:0x2c1c1e,hor:0x8a4c36,bot:0x1a0c0a,floor:0x302a2a,f2:0x6a3218,haze:0x2a1410,hull:0x4c4444,trim:0xe2d4c4,rock:0x3a3030,
  sun:0xffd4a8,sunI:1.0,hemiS:0xe0b4a4,hemiG:0x301410,hemiI:.72,stars:0,sunS:.006,name:'Volcano',sky:'#f0a050'},
 Reef:{kind:5,a:0xf08a6a,bg:0x0e3a4a,top:0x3f8fc8,hor:0xcfeaf0,bot:0x0e4a5a,floor:0x6a6250,f2:0x3a8a8a,haze:0x2a7a8a,hull:0x7c7c74,trim:0xf4efe0,rock:0x8a7a60,
  sun:0xfff4dc,sunI:1.06,hemiS:0xd8f0f4,hemiG:0x1a3a40,hemiI:.7,stars:0,sunS:.01,name:'Ocean Reef',sky:'#5ec8d8'},
 City:{kind:6,a:0xf0b45c,bg:0x1c1a2a,top:0x2a3058,hor:0xe0986c,bot:0x14141e,floor:0x46454c,f2:0x9a8656,haze:0x3a3048,hull:0x5a5a66,trim:0xe8e0d0,rock:0x4a4a52,
  sun:0xffc890,sunI:1.0,hemiS:0xd0b8c8,hemiG:0x1a1a24,hemiI:.7,stars:.25,sunS:.01,name:'Dusk City',sky:'#d89a78'},
 Moon:{kind:7,a:0x9fd0f0,bg:0x040508,top:0x030408,hor:0x0c0e16,bot:0x040508,floor:0x505158,f2:0x5a5c62,haze:0x202228,hull:0x6a6c74,trim:0xeceae4,rock:0x8a8a8c,
  sun:0xfffaf0,sunI:1.2,hemiS:0xc0c4d0,hemiG:0x141418,hemiI:.6,stars:1,sunS:0,name:'Moon Base',sky:'#c8ccd8'}};
// Light and colour per biome. sun = where the key light stands, rim = colour of the light from behind, gls = how much the floor mirrors,
// g = grade: contrast, saturation, shadow tint, light tint. haze = how much the far side of the arena fades into the air.
const LOOKS={
 Space:{sun:[-760,1000,380],rim:0x8fa6f0,gls:.5,haze:.1,g:[.3,1.06,0x05060f,0xfffdf8]},
 Jungle:{sun:[-700,1000,420],rim:0xf0e0a0,gls:.16,haze:.3,g:[.26,1.04,0x04100c,0xfffbee]},
 Desert:{sun:[-940,820,330],rim:0xf0b890,gls:.05,haze:.3,g:[.24,.96,0x120a10,0xfff6e8]},
 Glacier:{sun:[-820,900,360],rim:0x8ff0d0,gls:.62,haze:.24,g:[.22,.92,0x060a18,0xf8fcff]},
 Volcano:{sun:[-820,900,300],rim:0xf07840,gls:.24,haze:.26,g:[.26,1.0,0x100608,0xfff6ee]},
 Reef:{sun:[-640,1080,400],rim:0xbfeaf4,gls:.3,haze:.22,g:[.22,1.02,0x020c14,0xfffdf4]},
 City:{sun:[-1000,760,260],rim:0xf0905c,gls:.36,haze:.3,g:[.14,1.06,0x100c18,0xfff6ec]},
 Moon:{sun:[-900,860,300],rim:0x7fa8e0,gls:.04,haze:0,g:[.34,.9,0x04050a,0xfffefa]}};
let RENDERER=null; // one WebGL renderer for the whole session: rebuilding an arena only swaps the scene
// ---------- VISUALS options, skins registry, settings group, photo/replay/camera keys ----------
const SKINS={
 paddle:[{id:'classic',name:'Classic',desc:'Twin-engine racer'},{id:'shuttle',name:'Shuttle',desc:'Round nose, tall tail fin'},{id:'hover',name:'Hover sled',desc:'Flat sled with side pods'},{id:'retro',name:'Retro bar',desc:'The 1972 paddle'},{id:'hauler',name:'Hauler',desc:'Chunky cargo tug'},{id:'custom',name:'My ship',desc:'Your own design',lv:1}],
 ball:[{id:'classic',name:'Classic',desc:'Smooth ball with a seam that rolls'},{id:'cube',name:'Voxel cube',desc:'A rolling die'},{id:'gem',name:'Gem',desc:'Cut octahedron'},{id:'ringed',name:'Ringed planet',desc:'Tiny world with a ring'},{id:'orb',name:'Rough orb',desc:'Round stone full of craters'}]};
const VFX=(()=>{
 const D={...GFX.DEF,quality:'auto',cam:'fixed',palette:'normal',motion:'auto',hitstop:1,cycle:1,weather:1,replay:1,paddle:'classic',ball:'classic'};
 const opt=Object.assign({},D);try{Object.assign(opt,JSON.parse(localStorage.swarmVfx||'{}'))}catch{}if(!Array.isArray(opt.own))opt.own=[];if(!GFX.NAMES[opt.quality])opt.quality='auto';
 const mq=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const reduced=()=>opt.motion==='on'||(opt.motion==='auto'&&!!mq?.matches);
 const phone=()=>!!window.matchMedia?.('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<820;
 // auto: a first guess from the graphics chip, one short measurement in the menu, then step down whenever the machine cannot keep up:
 // first the resolution (no hitch), then the preset (between rounds). What the player set by hand is never touched.
 let au={q:'',n:'',at:0,ok:0},dyn=1,slowN=0,slowT=0,before=null,stuck=false,benchN=0;try{au=Object.assign(au,JSON.parse(localStorage.swarmAuto||'{}'))}catch{}if(Date.now()-au.at>6048e5)au.q='';
 const saveAu=()=>{au.at=Date.now();try{localStorage.swarmAuto=JSON.stringify(au)}catch{}};
 const tier=()=>opt.quality==='auto'?au.q||(phone()?'med':'high'):opt.quality,quality=()=>({ultra:'high',retro:'med'})[tier()]||tier(); // quality(): low, med or high, for everyone who scales by it
 const sig=()=>tier()+(opt.shadow>0)+(opt.refl>0),fresh=()=>setTimeout(()=>{sceneKey='';ensureView()},0);
 GFX.apply(opt,tier());
 const chip=gl=>{const g=GFX.guess(gl,phone());if(!au.q||au.n!==g.n){au={q:g.q,n:g.n,at:0,ok:0};saveAu();if(opt.quality==='auto')GFX.apply(opt,au.q)}};
 const down=()=>{const q=au.q==='high'?'med':'low';if(au.q==='low')return false;au.q=q;au.ok=1;dyn=1;saveAu();GFX.apply(opt,q);GFX.sync(opt);fresh();return true};
 // the measurement: a few whole frames, waited for; only once per computer, in the menu
 const bench=()=>{if(opt.quality!=='auto'||au.ok||playing||document.hidden||!view?.bench||benchN>3)return;benchN++;const ms=view.bench();if(ms>14.5&&au.q!=='low'){down();au.ok=0;setTimeout(bench,1200)}else{au.ok=1;saveAu()}};setTimeout(bench,2500);
 const pace=(dt,safe)=>{if(opt.quality!=='auto'||stuck||dt<=0||dt>.09||document.hidden)return;slowN++;slowT+=dt;if(slowT<4)return;const ms=slowT/slowN*1000,want=Math.max(16.7,1000/(+opt.fps||999));slowN=slowT=0;
  if(before&&ms>before*.95){dyn=1;stuck=true;return} // a smaller picture did not help (the screen or the battery saver sets the pace): keep the good one
  before=null;if(ms<want*1.22)return;if(dyn>.75){before=ms;dyn=dyn>.9?.85:.7}else if(safe&&!down())stuck=true};
 const C0=C.slice(),CB=['#f0e442','#56b4e9','#009e73','#cc79a7','#e69f00','#d55e00','#0072b2','#dddddd'];
 const applyPal=()=>{const s=opt.palette==='cb'?CB:C0;for(let i=0;i<C.length;i++)C[i]=s[i%s.length]};applyPal();
 const REBUILD=['palette','paddle','ball'];
 const yn=[[1,'On'],[0,'Off']];
 const FIELDS=[['cam','Camera mode',[['fixed','Fixed'],['first','First person'],['follow','Follow action'],['orbit','Cinematic']]],
  ['paddle','Your ship',SKINS.paddle.map(s=>[s.id,s.name])],['ball','Ball skin',SKINS.ball.map(s=>[s.id,s.name])],['palette','Player colours',[['normal','Standard'],['cb','Colour-blind safe']]],
  ['motion','Reduced motion',[['auto','Follow system'],['on','On'],['off','Off']]],['hitstop','Hit-stop on goals',yn],['cycle','Day / night cycle',yn],['weather','Weather',yn],['replay','Goal replays',yn]];
 let mounted=null,toastT=0;
 const css=document.createElement('style');css.textContent=`.vfxRow{display:flex!important;align-items:center;justify-content:space-between;gap:10px;margin:6px 0!important;min-height:36px}
  .vfxRow select{font:600 12px Space,ui-monospace,monospace;letter-spacing:.06em;color:var(--ink,#ece7da);background:#0b0d15;border:1px solid var(--line2,#ffffff30);border-radius:2px;padding:6px 8px;min-height:36px;min-width:150px;cursor:pointer}
  .vfxRow select:focus-visible{outline:2px solid var(--acc,#f0b44c);outline-offset:2px}
  #vfxToast,#vfxTag,#vfxHint{position:fixed;z-index:20;pointer-events:none;font:600 12px Space,ui-monospace,monospace;letter-spacing:.18em;text-transform:uppercase;color:#ece7da;background:#07080ee6;border:1px solid #ffffff30;padding:8px 12px;border-radius:2px}
  #vfxToast{left:50%;bottom:84px;transform:translateX(-50%);transition:opacity .25s}#vfxTag{left:22px;top:12%;color:#f0b44c}#vfxHint{left:50%;bottom:18px;transform:translateX(-50%);letter-spacing:.12em;text-transform:none;pointer-events:auto;display:flex;gap:8px;align-items:center}#vfxHint button{display:flex;gap:6px;align-items:center;min-height:36px;padding:0 10px;border:1px solid #ffffff30}#vfxHint .gl svg{height:18px}
  body.vfxPhoto>*:not(#stage):not(#vfxHint):not(#vfxToast):not(script):not(style){visibility:hidden!important}body.vfxPhoto #stage{cursor:grab}`;
 document.head.appendChild(css);
 const el=(id)=>{let e=document.getElementById(id);if(!e){e=document.createElement('div');e.id=id;e.hidden=true;e.setAttribute('role','status');document.body.appendChild(e)}return e};
 function toast(t){const e=el('vfxToast');e.textContent=t;e.hidden=false;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>{e.style.opacity=0;setTimeout(()=>e.hidden=true,260)},1400)}
 const sync=()=>GFX.sync(opt);
 function mount(host){mounted=host;GFX.ui(host,FIELDS,opt,(k,v)=>api.set(k,v))}
 const api={opt,SKINS,reduced,quality,tier,chip,pace,get dyn(){return dyn},toast,mount,photoOn:false,photoCam:{yaw:0,pitch:0,zoom:1},filter:0,wantShot:false,replayReq:false,
  set(k,v){if(!(k in D))return;const s0=sig();opt[k]=typeof D[k]==='number'?+v:v;
   if(k in GFX.S&&!opt.own.includes(k))opt.own.push(k); // set by hand: automatic steps leave it alone
   if(k==='quality'){opt.own=opt.own.filter(x=>!GFX.MACHINE.includes(x));dyn=1;stuck=false;before=null;GFX.apply(opt,tier());const px=v==='retro'?3:v!=='auto'&&cfg.pix>1||s0.startsWith('retro')?1:0;if(px)change('pix',px)}
   try{localStorage.swarmVfx=JSON.stringify(opt)}catch{}if(sig()!==s0)fresh();
   if(k==='palette'){applyPal();try{cache=''}catch{}}if(REBUILD.includes(k)){sceneKey='';ensureView()}if(k==='paddle')SHIP.publish();if(k==='cam'&&playing)touchLayout();if(k==='cam'&&v==='first'&&playing){FPV.reset();LOCK.want();FPV.tip()}$('viewSeg')?.querySelectorAll('button').forEach(b=>b.classList.toggle('on',(b.dataset.v==='first')===(opt.cam==='first')));sync()},
  photo(on=!api.photoOn){if(!view)return;api.photoOn=on;document.body.classList.toggle('vfxPhoto',on);api.photoCam={yaw:0,pitch:0,zoom:1};
   if(playing&&!Net.role){if(on&&!paused){paused=true;api.pp=true}else if(!on&&api.pp){paused=false;api.pp=false}}
   const h=el('vfxHint');h.hidden=!on;NAV.photoHint(h)},
  nextCam(){let n='first';if(opt.cam==='first')n=api.arenaCam||'fixed';else api.arenaCam=opt.cam;api.set('cam',n);toast('Camera: '+{fixed:'Fixed',first:'First person',follow:'Follow action',orbit:'Cinematic'}[n])},
  replay(){api.replayReq=true}};
 setTimeout(()=>{if(!mounted&&$('gfxPane'))mount($('gfxPane'))},0);
 // new biomes in the arena picker (the realm select lives in the UI markup)
 const realm=$('realm');
 if(realm){for(const [k,p] of Object.entries(PALETTES))if(p.name&&![...realm.options].some(o=>o.value===k))realm.add(new Option(p.name,k));
  realm.addEventListener('change',()=>{const p=PALETTES[realm.value];if(p?.sky)realm.style.setProperty('--sky',p.sky)})}
 let drag=null;
 addEventListener('pointerdown',e=>{if(api.photoOn&&e.target.id==='stage'){drag=[e.clientX,e.clientY];e.preventDefault();e.stopImmediatePropagation()}},true);
 addEventListener('pointermove',e=>{if(!api.photoOn||!drag)return;const c=api.photoCam;c.yaw-=(e.clientX-drag[0])*.006;c.pitch+=(e.clientY-drag[1])*.004;drag=[e.clientX,e.clientY]},true);
 addEventListener('pointerup',()=>drag=null,true);
 addEventListener('wheel',e=>{if(!api.photoOn)return;api.photoCam.zoom=Math.max(.25,Math.min(2.5,api.photoCam.zoom*(e.deltaY>0?1.1:.9)))},{passive:true});
 addEventListener('keydown',e=>{
  if((typeof CTL!=='undefined'&&CTL.capturing)||e.target.closest?.('input,select,textarea'))return;
  if(api.photoOn){e.preventDefault();e.stopImmediatePropagation();if(e.repeat&&!/Arrow/.test(e.code))return;const c=api.photoCam;
   if(e.code==='KeyO'||e.code==='Escape')api.photo(false);else if(e.code==='KeyF'){api.filter=(api.filter+1)%5;toast('Filter: '+['None','Warm print','Cool','Mono','Handheld'][api.filter])}
   else if(e.code==='KeyS')api.wantShot=true;else if(e.code==='ArrowLeft')c.yaw+=.05;else if(e.code==='ArrowRight')c.yaw-=.05;else if(e.code==='ArrowUp')c.pitch-=.04;else if(e.code==='ArrowDown')c.pitch+=.04;
   else if(e.code==='Equal'||e.code==='NumpadAdd')c.zoom=Math.max(.25,c.zoom*.9);else if(e.code==='Minus'||e.code==='NumpadSubtract')c.zoom=Math.min(2.5,c.zoom*1.1);return}
  if(e.repeat||panel.open||$('draft')?.open)return;
  if(typeof CTL!=='undefined'&&CTL.bound('k:'+e.code))return; // hook (INPUT+SOCIAL): a user binding wins over the fixed V/O/R keys
  if(e.code==='KeyV'){api.nextCam()}
  else if(e.code==='KeyO'){api.photo(true)}
  else if(e.code==='KeyR'){api.replay()}
 },true);
 return api})();

// ---------- shared pixel icon set (VISUALS). ICONS[kind] = {col, px:[8 rows], draw(g,cx,cy,s,a=1), url(size=32)}
// '#' = kind colour, 'w' = light, 'k' = dark outline, '.' = empty. Used for floor pick-ups, the inventory under
// each paddle, and free for the HUD / legend / end screen (see plus/features/EVENTS.md).
const ICONS=(()=>{const D={
 sh:['#8fc3d9',['.######.','#wwwwww#','#w####w#','#w####w#','#w####w#','.#w##w#.','..#ww#..','...##...']],
 wd:['#f0b44c',['........','.k....k.','kk....kk','wwwwwwww','########','kk....kk','.k....k.','........']],
 sl:['#9aa7e8',['########','.#wwww#.','..#ww#..','...##...','...##...','..#..#..','.#.ww.#.','########']],
 mb:['#7cc6d6',['.##..##.','#ww##ww#','#w####w#','.##..##.','...##...','..#ww#..','..#w##..','...##...']],
 fz:['#cfe8f0',['...#....','.#.#.#..','..###...','#######.','..###...','.#.#.#..','...#....','........']],
 hp:['#6fd89e',['..####..','..#ww#..','###ww###','#wwwwww#','#wwwwww#','###ww###','..#ww#..','..####..']],
 mg:['#e08ab8',['ww....ww','##....##','##....##','##....##','##....##','.##..##.','..####..','........']],
 bn:['#e8b83c',['..####..','.##ww##.','##w#####','###ww###','#####w##','.##ww##.','..####..','........']],
 bomb:['#d85a5a',['.....ww.','....w...','..####..','.##w###.','.#w####.','.######.','.######.','..####..']],
 shield:null,freeze:null,heal:null,wide:null,
 pulse:['#f4f0e6',['..####..','.#....#.','#..##..#','#.#ww#.#','#.#ww#.#','#..##..#','.#....#.','..####..']],
 ult:['#f0c050',['...##...','.#.##.#.','..####..','########','..####..','.#.##.#.','...##...','........']],
 mag:['#e08ab8',['########','##....##','##....##','........','...ww...','..wwww..','...ww...','........']]};
 const al={bm:'bomb',shield:'sh',freeze:'fz',heal:'hp',wide:'wd',stasis:'sl',multi:'mb',magnet:'mg',bounty:'bn'},LIGHT='#f4f0e6',DARK='#0b0d15',I={};
 for(const k in D){const d=D[k]||D[al[k]];I[k]={col:d[0],px:d[1],
  draw(g,cx,cy,s,a=1){s=Math.max(1,Math.round(s));const x0=Math.round(cx-4*s),y0=Math.round(cy-4*s);g.globalAlpha=a;
   for(let r=0;r<8;r++)for(let c=0;c<8;c++){const ch=d[1][r][c];if(ch==='.')continue;g.fillStyle=ch==='#'?d[0]:ch==='w'?LIGHT:DARK;g.fillRect(x0+c*s,y0+r*s,s,s)}
   g.globalAlpha=1},
  url(size=32){const cv=document.createElement('canvas');cv.width=cv.height=size;const x=cv.getContext('2d');this.draw(x,size/2,size/2,size/8);return cv.toDataURL()}}}
 for(const k in al)if(!I[k])I[k]=I[al[k]];
 return I})();
function iconDraw(k,g2,x,y,s,a){const i=ICONS[k];if(i)i.draw(g2,x,y,s,a);return !!i}
let pixSize=2; // size of one art pixel in CSS px (worldOverlay snaps trails to it)
function retroView(){
 let BOWLZ=room.c.BOWLZ||150;
 const stage=$('stage'),c=room.c,N=room.N,TH=tau/N,BR=c.BR,G=c.G,LS=c.L,PY=c.PY,RIM=c.rim,SN=c.sn,CS=c.cs,TAN=Math.tan(TH/2),BOWL=c.BOWL||46,clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
 // the black hole bends the floor itself: a gravity well (WELL deep, WELLW wide) that every height lookup and the floor shader share
 const WELL=82,WELLW=12500,wl={x:0,z:0,k:0};
 const fl=(x,z)=>{let m=-1e9;for(let s=0;s<N;s++){const l=-x*SN[s]+z*CS[s];if(l>m)m=l}let h=34*Math.pow(clamp((m-(A-RIM))/RIM,0,1),2);if(wl.k>0)h-=wl.k*WELL*Math.exp(-((x-wl.x)**2+(z-wl.z)**2)/WELLW);return h};
 const toW=(s,x,y)=>[x*CS[s]-y*SN[s],x*SN[s]+y*CS[s]];
 const BIOME=PALETTES[themeKey()]?themeKey():'Space',PAL=PALETTES[BIOME],LK=LOOKS[BIOME],KIND=PAL.kind,col=h=>new THREE.Color(h);
 // player colours, calmed for 3D: same hue, saturation capped, lightness evened out
 if(PAL.sky)$('realm')?.style.setProperty('--sky',PAL.sky);
 const PC=C.map(h=>{const k=col(h),o={};k.getHSL(o);return k.setHSL(o.h,Math.min(o.s,.78),clamp(o.l,.52,.62))});
 const PCs=PC.map(k=>'#'+k.getHexString());
 const renderer=RENDERER??=new THREE.WebGLRenderer({canvas:stage,antialias:false,powerPreference:'high-performance'});VFX.chip(renderer.getContext());
 const QT=VFX.tier(),QL=VFX.quality(),QK=QL==='low'?.35:QL==='med'?.65:1,RED=VFX.reduced(),LO=QL==='low',HI=QL==='high',RETRO=QT==='retro',WG2=renderer.capabilities.isWebGL2,LAMP=.6,SHD=!LO&&VFX.opt.shadow>0,CUBE=WG2&&!LO&&VFX.opt.refl>0,MIRR=CUBE&&HI;
 renderer.shadowMap.enabled=SHD;renderer.shadowMap.type=HI?THREE.PCFShadowMap:THREE.BasicShadowMap;renderer.autoClear=true;renderer.setClearColor(PAL.bg,1);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,10,40000);
 let T=0,danger=0,shake=0,flash=0,rendT=-99,away=0,waveT=-99,waveA=0,waveAll=false,tiltD=0,tiltM=0;
 const GY=-1500; // ground level of the biome far below the floating arena
 const SUNP=new THREE.Vector3(...LK.sun),SUND=SUNP.clone().normalize();
 const SH=new THREE.Vector2(-SUND.x/SUND.y*-GY,-SUND.z/SUND.y*-GY); // where the arena's shadow lands on the ground

 // ---------- shared GLSL ----------
 const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*19.7));}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){return .5*vn(p)+.25*vn(p*2.03+7.1)+.125*vn(p*4.01+3.3);}`;
 const WV='varying vec3 vW;varying vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';

 // ---------- sky: per-biome gradient + sun disc; faint horizon accent on round end ----------
 const SKYK=[
  // jungle: three hazy hill lines with tree tops
  `for(int i=0;i<3;i++){float k=float(i),h=.115-.034*k+.09*(vn(q*(3.+k*2.)+k*9.)-.5)+.012*vn(q*(46.+k*22.));c=mix(c,uHor*mix(vec3(.74,.84,.8),vec3(.3,.42,.36),k*.5),ed(h));}`,
  // space: a quiet band of dust and a cool giant just over the horizon
  `vec2 np=d.xz*1.5+d.y*vec2(.8,-1.2);float bd=dot(d,normalize(vec3(.42,.72,.55)))*2.2,nb=fbm(np*2.4+fbm(np*3.1));
   c+=exp(-bd*bd)*nb*nb*mix(vec3(.2,.26,.62),vec3(.62,.34,.38),smoothstep(.3,.7,vn(np*1.4+4.)))*1.1;
   vec3 D=normalize(vec3(-.58,.13,-.8)),e3=(d-D*dot(d,D))/.19;float r=length(e3);
   if(dot(d,D)>0.){if(r<1.02){vec3 n=e3-D*sqrt(max(0.,1.-r*r));float k=smoothstep(-.12,.85,dot(n,uSunD)),b=n.y*1.0+n.x*.28,w=.5+.5*sin(b*17.+1.2*vn(vec2(b*9.,n.x*3.+n.z)));
     vec3 g=mix(vec3(.2,.3,.46),vec3(.5,.62,.74),w*.7)*(.05+1.05*k)+vec3(.3,.45,.7)*pow(r,6.)*k*.6;c=mix(g,c,smoothstep(1.-w1(r),1.,r));}
    c+=vec3(.16,.24,.42)*exp(-max(0.,r-1.)*14.)*step(1.,r)*(.35+.65*smoothstep(-.4,.9,dot(normalize(e3),uSunD)));}`,
  // desert: far mesas with strata, warm dust along the horizon
  `for(int i=0;i<2;i++){float k=float(i),m=vn(q*(5.+3.*k)+k*11.+2.),h=.012+.055*smoothstep(.42,.5,m)+.045*smoothstep(.6,.66,m)+.012*vn(q*30.)-.02*k;
    vec3 rk=uHor*mix(vec3(.86,.72,.68),vec3(.7,.46,.38),k);rk*=.93+.07*step(.5,fract(y*70.+k*.3));c=mix(c,rk,ed(h));}
   c=mix(c,uHor*1.04,.5*exp(-abs(y)*26.));`,
  // glacier: sharp snow mountains and slow northern lights
  `for(int i=0;i<3;i++){float k=float(i),a=fract(sin(k*12.)*43.),x=q.x*(2.2+k)+q.y*(1.6-k)*1.3+uT*.012*(1.+k*.4)+k*4.,w=y-.16-.09*k-.07*sin(x*2.1+uT*.03)-.03*sin(x*5.3);
    float ray=.6+.4*vn(vec2(x*26.,uT*.15+k)),au=smoothstep(-.012,.02,w)*exp(-max(w,0.)*(9.-k*1.5))*smoothstep(.25,.6,vn(vec2(x*1.3,k*7.+uT*.02)));
    c+=mix(vec3(.12,.5,.36),vec3(.24,.2,.5),smoothstep(.0,.26,w))*au*ray*(.62-.12*k)*(1.15-uDay*.45);}
   for(int i=0;i<2;i++){float k=float(i),f=5.+4.*k,n=1.-abs(2.*vn(q*f+k*5.)-1.),n2=1.-abs(2.*vn(q*f*2.7+k*3.)-1.),h=.02+(.13-.05*k)*n*(.55+.45*n2)-.012*k;
    float sn=smoothstep(.35,.62,vn(q*f*6.+y*30.)+(y/h-.62));vec3 rk=mix(uHor*mix(.78,.55,k),mix(uHor,vec3(.72,.82,.95),.5+.2*uDay)*mix(.95,.8,k),sn);c=mix(c,rk,ed(h));}`,
  // volcano: black ridges in front of a glowing horizon
  `c+=vec3(.42,.15,.04)*exp(-abs(y)*13.)*(.8+.2*sin(uT*.5));
   for(int i=0;i<2;i++){float k=float(i),n=1.-abs(2.*vn(q*(4.+3.*k)+k*7.)-1.),h=.01+.1*n*n+.02*vn(q*19.)-.025*k;c=mix(c,mix(uHor*.62,vec3(.09,.06,.06),.25+.6*k)*(1.-.0*y),ed(h));}`,
  // reef: a line of piled-up clouds and small green islands
  `float cb=0.;for(int i=0;i<3;i++){float k=float(i);cb=max(cb,ed(.03+(.12-.03*k)*smoothstep(.32,.8,vn(q*(3.+k)+k*8.+uT*.004))+.022*vn(q*(15.+9.*k)+k)+.01*vn(q*44.)));}
   c=mix(c,mix(uHor*.93,vec3(1.,.99,.96)*(.35+.65*uDay),smoothstep(.0,.13,y)),cb*.9);
   float is=smoothstep(.62,.78,vn(q*5.+3.)),ih=-.012+is*(.045+.016*vn(q*60.));c=mix(c,mix(uHor*vec3(.5,.68,.62),uHor*vec3(.36,.56,.42),smoothstep(0.,.03,y)),ed(ih)*step(.01,is));`,
  // city: two rows of towers, lit windows when it gets dark
  `float az=atan(d.x,-d.z);for(int i=0;i<2;i++){float k=float(i),n=112.-34.*k,f=az*n/6.2831853+k*.37,id=floor(f),u=fract(f),r=h21(vec2(id,k+3.)),r2=h21(vec2(id,k+17.));
     float h=.02+.115*r*r+.03*r2-.012*k+.012*step(.35,u)*step(u,.65)*step(.5,r2),wx=.06*r2,in_=ed(h)*step(wx,u);
     vec2 wv=vec2(u*7.,y*170.),wc=floor(wv),wf=fract(wv);float on=step(h21(wc+id*vec2(3.,7.)+k*50.),.12+.5*(1.-uDay))*step(.22,wf.x)*step(wf.x,.74)*step(.25,wf.y)*step(wf.y,.7)*step(y,h-.008);
     vec3 tw=mix(uHor*vec3(.66,.6,.72),uHor*.24+vec3(.03,.03,.055),.35+.5*k);tw=mix(tw,mix(vec3(1.,.74,.42),vec3(.9,.86,.8),step(.75,r2)),on*(.4+.35*k));c=mix(c,tw,in_);}
   c+=uHor*.35*exp(-abs(y)*20.);`,
  // moon: sunlit crater rims under a black sky
  `for(int i=0;i<2;i++){float k=float(i),n=vn(q*(4.+3.*k)+k*6.),h=.004+.085*n*n+.014*vn(q*23.)-.016*k,sl=vn((q+vec2(.02,.01))*(4.+3.*k)+k*6.)-n;
    c=mix(c,vec3(.3,.3,.315)*(.42+.3*k+clamp(sl*9.,-.24,.6)+.12*vn(q*60.+y*50.)),ed(h));}`][KIND];
 const CLOUD=[.34,0,.2,.2,.42,.34,.42,0][KIND]; // high clouds: how much
 const skyU={uDanger:{value:0},uFlash:{value:0},uT:{value:0},uDay:{value:1},uTop:{value:col(PAL.top)},uHor:{value:col(PAL.hor)},uBot:{value:col(PAL.bot)},uAcc:{value:col(PAL.a)},uSunC:{value:col(PAL.sun)},uSunD:{value:SUND},uSunS:{value:PAL.sunS}};
 // Drawn after all solid things and only where nothing covers it.
 const sky=new THREE.Mesh(new THREE.SphereGeometry(20000,24,12),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,transparent:true,blending:THREE.NoBlending,extensions:{derivatives:true},
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
  fragmentShader:`uniform float uDanger,uFlash,uSunS,uT,uDay;uniform vec3 uTop,uHor,uBot,uAcc,uSunC,uSunD;varying vec3 vD;${NOISE}
  float y,ey;float ed(float h){return 1.-smoothstep(h-ey,h+ey,y);}float w1(float r){return clamp(ey*8.,.005,.2);}
  void main(){vec3 d=normalize(vD);y=d.y;ey=max(fwidth(y)*.75,1e-4);float h=1.-abs(y);vec2 q=d.xz/max(length(d.xz),1e-4);
   vec3 c=y>0.?mix(uHor,uTop,pow(y,.55)):mix(uHor,uBot,pow(-y,.45));
   float s=dot(d,uSunD),sn=step(.0001,uSunS),al=1.;
   ${CLOUD&&QL==='high'?`if(y>.02){vec2 cp=d.xz/(y+.22)*vec2(${KIND===2?'.5,2.4':'1.,1.5'})+uT*.006;float n=fbm(cp*1.7+vn(cp*2.6)*.5);c=mix(c,mix(uHor,uSunC,.35+.3*max(s,0.))*mix(.55,1.05,uDay)*${KIND===4?'.42':'1.'},smoothstep(.42,.68,n)*smoothstep(.02,.24,y)*${CLOUD});}`:''}
   c+=uSunC*sn*(.16*pow(max(s,0.),24.)+.3*pow(max(s,0.),420.))*mix(.3,1.,uDay);
   float dk=smoothstep(1.-uSunS*.55-.0006,1.-uSunS*.55,s)*sn;c=mix(c,mix(uSunC,vec3(1.),.4),dk);if(dk>.5)al=${LAMP};
   ${LO?KIND===1?'':SKYK.replace(/i<[23];/g,'i<1;'):SKYK}
   c=mix(c,c*.55+vec3(.22,.03,.04),uDanger*.55*pow(h,2.));
   c+=uFlash*uAcc*pow(h,4.)*.22;
   gl_FragColor=vec4(c,al);}`}));
 sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
 const starSets=[];
 if(PAL.stars)for(const [n,sz,br,sp] of [[700,1,.55,.004],[90,2,.95,.009]]){
  const pp=[],cc=[];
  for(let i=0;i<n;i++){
   let u=Math.random()*2-1,a=Math.random()*tau,r=Math.sqrt(1-u*u);if(KIND===3&&u<.05){u=.05+Math.random()*.95;r=Math.sqrt(1-u*u)}if((KIND===3||KIND===6||KIND===7)&&u<.14)u=.14+Math.random()*.86,r=Math.sqrt(1-u*u);pp.push(Math.cos(a)*r*15000,u*15000,Math.sin(a)*r*15000);
   const t=Math.random(),k=br*PAL.stars*(.45+.55*Math.random()),tint=t<.12?[1,.82,.7]:t<.25?[.75,.85,1]:[1,1,1];cc.push(tint[0]*k,tint[1]*k,tint[2]*k)}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));sg.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));
  const sm=new THREE.PointsMaterial({size:sz,sizeAttenuation:false,vertexColors:true,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending});
  const pts=new THREE.Points(sg,sm);pts.renderOrder=-9;pts.frustumCulled=false;scene.add(pts);starSets.push([pts,sz,sp])}

 // ---------- lights: sky + one key with soft shadows + a rim light from behind ----------
 const lgt=h=>{const k=col(h);return k.multiply(k)},HEMI=PAL.hemiI*(LO?.95:.72),SUNI=PAL.sunI*(LO?1.05:1.5),hemi=new THREE.HemisphereLight(PAL.hemiS,lgt(PAL.hemiG).multiplyScalar(2),HEMI);scene.add(hemi);
 const sunC=col(PAL.sun),sun=new THREE.DirectionalLight(PAL.sun,SUNI);sun.position.copy(SUNP);sun.castShadow=SHD;
 Object.assign(sun.shadow.camera,{left:-720,right:720,top:720,bottom:-720,near:100,far:2600});{const m=QT==='ultra'?1536:HI?1280:896;sun.shadow.mapSize.set(m,m)}sun.shadow.bias=-.0012;sun.shadow.normalBias=1.2;scene.add(sun);
 const fill=new THREE.DirectionalLight(LK.rim,.3);fill.position.set(560,330,-840);scene.add(fill);
 // local light: up to LN soft lamps per frame (hot balls, bombs, magnets, shields, impacts). lamps() picks the strongest.
 const LN=LO?0:QL==='med'?4:8,litU={uLt:{value:Array.from({length:Math.max(1,LN)},()=>new THREE.Vector4(0,-999,0,1))},uLtC:{value:Array.from({length:Math.max(1,LN)},()=>new THREE.Color(0))},uFog:{value:col(PAL.hor)},uRim:{value:col(LK.rim)},uDayL:{value:1},uSunL:{value:SUND},uSunK:{value:col(PAL.sun)},uFl:{value:col(0)},uRefl:{value:1}};
 // what shiny things see: a small cube picture of the surroundings (gradient of the sky on low)
 const envM=CUBE?GFX.envMap(renderer,scene,QT==='ultra'?256:128):null,envU=CUBE?{uEnv:envM.uni,uEnvK:{value:1}}:{uETop:skyU.uTop,uEHor:skyU.uHor,uEBot:skyU.uBot,uEnvK:{value:1}},ENVG=GFX.ENV(CUBE);
 const LOCAL=LN?`uniform vec4 uLt[${LN}];uniform vec3 uLtC[${LN}];
  vec3 local(vec3 w){vec3 s=vec3(0.);for(int i=0;i<${LN};i++){vec3 d=uLt[i].xyz-w;float q=max(0.,1.-dot(d,d)/(uLt[i].w*uLt[i].w));s+=uLtC[i]*q*q;}return s;}`:'vec3 local(vec3 w){return vec3(0.);}';

 // ---------- voxel builder: function -> merged boxes, hidden faces culled, vertex colours ----------
 const NB=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 function voxF(X,Y,Z,f,sx,sy,sz,palette){
  const solid={p:[],n:[],c:[],k:[]},glow={p:[],n:[],c:[]};
  const grid=new Map(),at=(x,y,z)=>grid.get(x+','+y+','+z);
  for(let x=0;x<X;x++)for(let y=0;y<Y;y++)for(let z=0;z<Z;z++){const ch=f(x-(X-1)/2,y,z);if(palette[ch])grid.set(x+','+y+','+z,ch)}
  const B=Math.min(sx,sy,sz)*(LO||RETRO?0:.17),H=[sx/2,sy/2,sz/2],AX=[[1,2],[1,2],[0,2],[0,2],[0,1],[0,1]];
  for(const [k,ch] of grid){
   const [x,y,z]=k.split(',').map(Number),spec=palette[ch],t=spec.glow?glow:solid,cc=spec.c,C0=[(x-(X-1)/2)*sx,y*sy,(z-(Z-1)/2)*sz],K=spec.m||0;
   const same=(a,b,c)=>{const n=at(a,b,c);return n&&!palette[n].glow===!spec.glow},put=(p,n,k)=>{t.p.push(p[0],p[1],p[2]);t.n.push(n[0],n[1],n[2]);t.c.push(cc.r*k,cc.g*k,cc.b*k);t.k?.push(K)};
   const tri=(a,b,c,n,k)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];if((u[1]*v[2]-u[2]*v[1])*n[0]+(u[2]*v[0]-u[0]*v[2])*n[1]+(u[0]*v[1]-u[1]*v[0])*n[2]<0)[b,c]=[c,b];put(a,n,k);put(b,n,k);put(c,n,k)};
   // corner of face fI on side (su, sv): pulled in along every free edge, so the bevel has room
   const open=NB.map(o=>!same(x+o[0],y+o[1],z+o[2])),side=(a,s)=>a*2+(s<0?1:0),corner=(fI,su,sv)=>{const [u,v]=AX[fI],p=[...C0],a=fI>>1;p[a]+=(fI%2?-1:1)*H[a];p[u]+=su*(H[u]-(open[side(u,su)]?B:0));p[v]+=sv*(H[v]-(open[side(v,sv)]?B:0));return p};
   for(let fI=0;fI<6;fI++){if(!open[fI])continue;const o=NB[fI],[u,v]=AX[fI],e=[0,0,0],f2=[0,0,0],q=[];
    for(const [su,sv] of [[-1,-1],[1,-1],[1,1],[-1,1]]){let k=1; // baked: corners are darker
     if(!spec.glow){e[u]=su;f2[v]=sv;const a=at(x+o[0]+e[0],y+o[1]+e[1],z+o[2]+e[2])?1:0,b=at(x+o[0]+f2[0],y+o[1]+f2[1],z+o[2]+f2[2])?1:0,d=at(x+o[0]+e[0]+f2[0],y+o[1]+e[1]+f2[1],z+o[2]+e[2]+f2[2])?1:0;k=a&&b?.6:1-.13*(a+b+d)}q.push([corner(fI,su,sv),k])}
    const T=(a,b,c)=>{const n=o,A=[q[a][0],q[b][0],q[c][0]],k=[q[a][1],q[b][1],q[c][1]],m=[A[1][0]-A[0][0],A[1][1]-A[0][1],A[1][2]-A[0][2]],w=[A[2][0]-A[0][0],A[2][1]-A[0][1],A[2][2]-A[0][2]],i=(m[1]*w[2]-m[2]*w[1])*n[0]+(m[2]*w[0]-m[0]*w[2])*n[1]+(m[0]*w[1]-m[1]*w[0])*n[2]<0?[0,2,1]:[0,1,2];for(const j of i)put(A[j],n,k[j])};
    T(0,1,2);T(0,2,3);if(!B)continue;
    // bevels: one strip along every free edge, shared by two faces; the lower face number draws it
    for(const [w,o2] of [[u,v],[v,u]])for(const s of [-1,1]){const g2=side(w,s);if(!open[g2]||g2<fI)continue;const c=(f,r)=>{const [a,b]=AX[f],q1=f===fI?[w,s]:[fI>>1,fI%2?-1:1];return corner(f,a===o2?r:q1[1],b===o2?r:q1[1])},n=[0,0,0];n[fI>>1]=(fI%2?-1:1)*.7071;n[w]=s*.7071;
     const a=c(fI,-1),b=c(fI,1),d=c(g2,-1),f=c(g2,1);tri(a,b,f,n,1.04);tri(a,f,d,n,1.04);
     for(const r of [-1,1]){const g3=side(o2,r);if(open[g3]){if(g3>g2){const m=[...n];m[o2]=r*.7071;const c3=(()=>{const [a,b]=AX[g3],V=ax=>ax===(fI>>1)?(fI%2?-1:1):s;return corner(g3,V(a),V(b))})();tri(r<0?a:b,r<0?d:f,c3,m,1.04)}}
      else{const w2=NB[g3],free=f=>!same(x+w2[0]+NB[f][0],y+w2[1]+NB[f][1],z+w2[2]+NB[f][2]);if(free(fI)&&free(g2))continue;const m=[0,0,0];m[o2]=r;const V=[...C0];V[fI>>1]+=(fI%2?-1:1)*H[fI>>1];V[w]+=s*H[w];V[o2]+=r*H[o2];tri(r<0?a:b,r<0?d:f,V,m.map(q=>-q),.6);tri(r<0?a:b,r<0?d:f,V,m,.6)}}}}
  }
  const mk=d=>{if(!d.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(d.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(d.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(d.c,3));if(d.k)g.setAttribute('aK',new THREE.Float32BufferAttribute(d.k,1));return g};
  return {solid:mk(solid),glow:mk(glow)};
 }
 // Every solid material: reflections of the surroundings, an optional clear coat (define COAT), local lamp light, light on the edges you
 // look along, and air between you and the far landscape. RIM (the platform) adds panel seams, dirt running down and light from the goals.
 // KINDS (voxel models): attribute aK = 0 paint, 1 rubber, 2 glass, 3 metal.
 function matFx(sh){Object.assign(sh.uniforms,litU,floorU,envU);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;\n#ifdef KINDS\nattribute float aK;varying float vK;\n#endif').replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef KINDS
   vK=aK;
   #endif
   #ifdef USE_INSTANCING
   vWp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   #else
   vWp=(modelMatrix*vec4(position,1.)).xyz;
   #endif`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vWp;uniform vec3 uFog,uRim,uSunL,uSunK,uFl;uniform float uDayL,uRefl;${LOCAL}${ENVG}
   #ifdef KINDS
   varying float vK;
   #endif
   #ifdef RIM
   uniform float uN,uAp,uG;uniform vec3 uSeatC[8];uniform float uAlive[8],uSide[8];
   float g21(vec2 p){p=fract(p*vec2(.1031,.1127));p+=dot(p,p.yx+33.3);return fract((p.x+p.y)*p.x);}
   float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(g21(i),g21(i+vec2(1,0)),f.x),mix(g21(i+vec2(0,1)),g21(i+vec2(1,1)),f.x),f.y);}
   #endif`).replace('#include <color_fragment>',`#include <color_fragment>
   vec3 wV=normalize(cameraPosition-vWp);float wd=length(cameraPosition-vWp),near_=1.-smoothstep(500.,1700.,wd);vec3 spill=vec3(0.);
   #ifdef RIM
   {vec3 wN=normalize(cross(dFdx(vWp),dFdy(vWp)));if(dot(wN,wV)<0.)wN=-wN;
    float th=6.2831853/uN,a=atan(-vWp.x,vWp.z),sf=floor(a/th+.5),si=mod(sf+uN,uN),s_=sin(sf*th),c_=cos(sf*th);vec2 l=vec2(vWp.x*c_+vWp.z*s_,-vWp.x*s_+vWp.z*c_);
    float seam=abs(fract(l.x/62.)-.5)*62.,fw=max(fwidth(l.x),.2);seam=(1.-smoothstep(.45,.45+fw,31.-seam))*min(1.,.9/fw);
    if(wN.y>.7){float o=l.y-uAp;diffuseColor.rgb*=1.-.34*seam;diffuseColor.rgb*=(.95+.1*gn(vec2(l.x*.8,o*.05)*2.))*(.96+.08*gn(l*.06));diffuseColor.rgb*=1.-.12*smoothstep(8.,24.,o)*(1.-smoothstep(28.,44.,o));
     vec2 bo=abs(vec2(31.-abs(fract(l.x/62.)-.5)*62.-5.,abs(o-25.)-14.));float br=length(bo),bw=max(fwidth(o),.2);diffuseColor.rgb*=1.-.4*(1.-smoothstep(1.1,1.1+bw,br))*min(1.,1./bw)*step(3.,o);
     float al=0.,sd=0.;vec3 sc=vec3(0.);for(int i=0;i<8;i++)if(abs(float(i)-si)<.5){sc=uSeatC[i];al=uAlive[i];sd=uSide[i];}
     spill=sc*sc*al*(1.1+1.6*sd)*exp(-max(0.,o)/13.)*(1.-smoothstep(uG-10.,uG+26.,abs(l.x)));}
    else{diffuseColor.rgb*=(1.-.25*seam)*mix(.5,1.04,smoothstep(-90.,34.,vWp.y))*(.94+.12*gn(vec2(l.x*.09,vWp.y*.012)*3.));}}
   #endif`).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
   #ifdef KINDS
   roughnessFactor=vK<.5?.4:vK<1.5?.82:vK<2.5?.1:.34;metalnessFactor=vK>2.5?.85:0.;
   #endif`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {vec3 Nw=inverseTransformDirection(normal,viewMatrix),Rw=reflect(-wV,Nw);float nv=max(dot(Nw,wV),0.),f5=pow(1.-nv,5.),ro=material.specularRoughness;
    float coat=0.;
    #ifdef COAT
    coat=COAT;
    #endif
    #ifdef KINDS
    coat=vK<.5?.8:vK>1.5&&vK<2.5?1.6:0.;
    #endif
    float dn=smoothstep(.12,-.3,Rw.y);vec3 F=material.specularColor+(max(vec3(1.-ro),material.specularColor)-material.specularColor)*f5;
    reflectedLight.indirectSpecular+=mix(env(Rw,ro),uFl,dn)*F*(1.-.45*ro)*uRefl;
    if(coat>0.){float co=min(1.,coat*(.045+.8*f5));reflectedLight.indirectSpecular+=mix(env(Rw,.14),uFl,dn)*co*uRefl;reflectedLight.directSpecular+=uSunK*pow(max(dot(Rw,uSunL),0.),260.)*coat*1.5;}
    reflectedLight.directDiffuse+=material.diffuseColor*(local(vWp)*1.7+spill);
    reflectedLight.indirectSpecular+=uRim*uRim*f5*.35*(.4+.6*max(Nw.y,0.))*uDayL*near_;}`).replace('#include <dithering_fragment>',`#include <dithering_fragment>
   gl_FragColor.rgb=mix(gl_FragColor.rgb,uFog,max(smoothstep(2400.,9000.,wd)*.6,smoothstep(-250.,-1700.,vWp.y)*.18));`)}
 const fxMat=m=>{if(!LO){m.onBeforeCompile=matFx;m.extensions={derivatives:true}}return m};
 const voxNew=()=>{const m=fxMat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:0}));m.defines.KINDS=1;return m},voxMat=voxNew();
 const lampMat=o=>new THREE.MeshBasicMaterial(Object.assign({opacity:LAMP},o)); // a real light: it glows softly in the final picture
 const voxGlow=lampMat({vertexColors:true});
 function voxMesh(v,parent,shadow=true){const g=new THREE.Group();if(v.solid){const m=new THREE.Mesh(v.solid,voxMat);m.castShadow=shadow;g.add(m)}if(v.glow)g.add(new THREE.Mesh(v.glow,voxGlow));parent?.add(g);return g}

 // ---------- station platform: outlines [distance out, height] swept around the polygon, every edge bevelled ----------
 function prism(L){
  const P=[],q=(a,b,c,d)=>P.push(...a,...c,...b,...a,...d,...c);
  for(let k=0;k<N;k++){const p=(s,[a,y])=>{const [x,z]=toW(k,s*a*TAN,a);return [x,y,z]};
   for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1];q(p(-1,a),p(1,a),p(1,b),p(-1,b))}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g}

 const world=new THREE.Group();scene.add(world);
 const hc=col(PAL.hull),trimC=col(PAL.trim);
 const std=(c,r=.85,extra)=>fxMat(new THREE.MeshStandardMaterial(Object.assign({color:c,flatShading:true,roughness:r,metalness:0},extra)));
 // smooth = rounded parts, coat = lacquer on top (0..1), metal = bare metal
 const part=(c,r,coat=0,metal=0,side=THREE.FrontSide)=>{const m=std(c,r,{flatShading:false,metalness:LO?metal*.4:metal,side});if(!LO&&coat)m.defines.COAT=coat.toFixed(2);return m},BX=GFX.rbox,M4=(x,y,z,ry=0,g=null,sx=1,sy=1,sz=1)=>{const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(sx,sy,sz));return g?m.premultiply(g):m},seatM=k=>new THREE.Matrix4().makeRotationY(-k*TH);
 const rimM=m=>{if(!LO)m.defines.RIM=1;return m};
 const hull=part(hc,.55,.35),hullP=rimM(std(hc,.5)),hullDark=std(hc.clone().multiplyScalar(.5),.7),hullLight=std(hc.clone().lerp(trimC,.7),.45),trimS=part(hc.clone().lerp(trimC,.75),.4,.5),darkS=part(hc.clone().multiplyScalar(.42),.5,0,.5);if(!LO)hullP.defines.COAT='0.35',hullLight.defines.COAT='0.5';
 const hullBand=KIND===0?part(col(PAL.f2).multiplyScalar(.9),.9):KIND===2?part(col(PAL.a).multiplyScalar(.7),.5,.4):KIND===3?part(trimC.clone().multiplyScalar(.95),.3,.6):darkS;
 for(const [L,m,top] of [[[[A+3,-26],[A+3,37],[A+5.5,40],[A+21,40],[A+22,39],[A+26,39],[A+27,40],[A+45,40],[A+48,37],[A+48,30]],hullP,1],[[[A+48,32],[A+53.5,32],[A+56,29.5],[A+56,-4],[A+53,-8],[A+48,-8]],hullLight,1],
  [[[A+50,-8],[A+66,-26],[A+70,-31],[A+70,-82],[A+62,-90],[A+30,-90]],hullDark],[[[A+40,-90],[A+30,-98],[A+30,-132],[A+20,-140],[A-90,-140]],hullP],[[[A-60,-140],[A-80,-152],[A-80,-190],[A-92,-200],[A-210,-200]],hullDark],[[[A-180,-200],[A-200,-212],[A-200,-240],[A-215,-250],[0,-250]],hullP]]){
  const m2=new THREE.Mesh(prism(L),m);m2.receiveShadow=true;m2.castShadow=!!top;m2.renderOrder=top?-1:1;m2.userData.noMir=1;world.add(m2)} // front things first, the hidden underside last: nothing is shaded twice

 // ---------- arena floor: biome material (stone+moss / metal / sandstone / ice), painted lines, goal strips ----------
 const eyeL=new THREE.Vector3(); // the camera in arena space
 const mirR=MIRR?new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true}):null,mirU={uMir:{value:mirR?.texture||null},uMirM:{value:new THREE.Matrix4()},uMirK:{value:0}};
 const floorU={uTime:{value:0},uSeatC:{value:PC.slice(0,8)},uAlive:{value:new Array(8).fill(1)},uSide:{value:new Array(8).fill(0)},uAim:{value:new Array(8).fill(0)},
  uN:{value:N},uAp:{value:A},uG:{value:G},uBowl:{value:BOWL},uRip:{value:Array.from({length:6},()=>new THREE.Vector4(0,0,-99,0))},uRipC:{value:Array.from({length:6},()=>new THREE.Color())},
  uHole:{value:new THREE.Vector4(0,0,0,1)},uSweep:{value:-1},uShp:{value:Array.from({length:8},()=>new THREE.Vector3(0,55,0))},uDanger:{value:0},uFloor:{value:col(PAL.floor)},uF2:{value:col(PAL.f2)},uAcc:{value:col(PAL.a)}};
 // Joints are drawn exactly as thin as the screen can show and fade out far away (no crawling lines); bv = bevel, tilts the light at tile edges; gls = how wet or polished
 const FLOORK=[
  // jungle: rough stone slabs, moss creeping out of the joints
  `vec2 tile=floor(p/36.);float gr=tl(fract(p/36.),vec2(36.),1.1,2.6);
   vec3 base=uFloor*(.88+.24*hh(tile));base*=1.+.1*det*(vn(p*1.1)-.5)+.14*(vd(p/7.)-.5);float ms=vn(p/95.)+.25*vn(p/23.)+.1*vd(p/6.),mo=smoothstep(.86,.95,ms);
   base*=1.-.34*gr;base=mix(base,uF2*(.82+.3*vd(p/5.))*(1.+.35*det*(vn(p*.8)-.5)),max(mo*.85,gr*.55*smoothstep(.55,.8,ms)));bv*=1.-mo;gls=uGls*(.7+.6*hh(tile+2.))*(1.-mo);`,
  // space: metal deck plates with a checker, wider grooves every third plate, small rivets
  `vec2 tile=floor(p/32.),fr=fract(p/32.);float chk=mod(tile.x+tile.y,2.),gr=tl(fr,vec2(32.),.6,1.6),g3=tl(fract(p/96.),vec2(96.),1.1,2.2);
   vec3 base=uFloor*(1.+.05*chk+.06*(hh(tile)-.5)+.05*(vd(p*vec2(.02,.4))-.5)*det);base*=1.-.2*gr;base*=1.-.3*g3;
   vec2 rv=abs(abs(fr-.5)*32.-13.);base=mix(base,uF2*1.15,.6*(1.-smoothstep(1.,1.+mx(fp),length(rv)))*min(1.,1.5/mx(fp)));gls=uGls*(.75+.5*hh(tile+9.));`,
  // desert: offset sandstone blocks, wind-blown sand pooling over them
  `vec2 q=p/vec2(64.,32.);q.x+=.5*mod(floor(q.y),2.);vec2 tile=floor(q);float gr=tl(fract(q),vec2(64.,32.),1.2,3.);
   vec3 base=uFloor*(.88+.22*hh(tile))*(1.+.12*(vd(p/vec2(16.,5.))-.5)+.12*det*(vn(p*1.1)-.5));base*=1.-.32*gr;
   float sd_=smoothstep(.5,.78,vn(p/90.)+.18*vd(p/14.)-.08);sd_=max(sd_*.75,gr*.5);base=mix(base,uF2*(.92+.12*sin(p.x*.35+p.y*.22+6.*vd(p/40.))*det+.1*det*(vn(p*1.1+7.)-.5)),sd_*.8);bv*=1.-sd_;gls=uGls;`,
  // glacier: clear ice tiles with hairline cracks, trapped bubbles and a cold sheen
  `vec2 tile=floor(p/48.);float gr=tl(fract(p/48.),vec2(48.),.7,2.4);vec3 base=uFloor*(.88+.16*hh(tile)+.2*(vd(p/60.+3.)-.5));base*=1.-.16*gr;
   vec2 q=p/70.,ip=floor(q),f_=fract(q);float f1=9.,f2=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+h22(ip+g)-f_;float d=dot(r,r);if(d<f1){f2=f1;f1=d;}else if(d<f2)f2=d;}
   float ck=(sqrt(f2)-sqrt(f1))*35.,cm=smoothstep(.45,.75,vn(p/120.));base=mix(base,uF2,(1.-smoothstep(.5,.5+mx(fp),ck))*min(1.,1./mx(fp))*cm*.42+(1.-smoothstep(0.,9.,ck))*cm*.1);
   base+=uF2*.05*smoothstep(.72,.8,vd(p/9.))*det;float fr_=smoothstep(.55,.85,vd(p/46.+20.));base=mix(base,uF2*.8,fr_*.16);gls=uGls*(1.-.6*fr_);`,
  // volcano: basalt columns (cells) with dark joints and a faint warm seam breathing in some joints
  `vec2 q=p/44.,ip=floor(q),f_=fract(q),r1=vec2(0.),r2=vec2(0.);float f1=9.,f2=9.,id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+h22(ip+g)-f_;float d=dot(r,r);if(d<f1){f2=f1;r2=r1;f1=d;r1=r;id=h21(ip+g);}else if(d<f2){f2=d;r2=r;}}
   float ew=mx(fp),eb=dot(.5*(r1+r2),normalize(r2-r1+1e-4))*44.;vec3 base=uFloor*(.8+.36*id)*(1.+.12*det*(vn(p*1.1)-.5)+.12*(vd(p/9.)-.5));
   bv+=normalize(r2-r1+1e-4)*(1.-smoothstep(1.2,4.2,eb))*min(1.,3./ew)*.9;base*=1.-.5*(1.-smoothstep(.9,.9+ew,eb))*min(1.,1.8/ew);
   hot=smoothstep(.52,.72,vn(p/150.+uTime*.03))*(.62+.22*sin(uTime*.9+id*6.));ember=hot*((1.-smoothstep(.35,.35+ew,eb))*min(1.,1.1/ew)+.22*(1.-smoothstep(0.,7.,eb)));gls=uGls*(.6+.8*id);`,
  // reef: sun-bleached planks with damp patches that slowly come and go
  `vec2 q=p/vec2(22.,64.);q.y+=.5*mod(floor(q.x),2.)+.21*hh(vec2(floor(q.x),4.));vec2 tile=floor(q),fr=fract(q);float gr=tl(fr,vec2(22.,64.),.7,1.8);vec3 base=uFloor*(.86+.24*hh(tile));
   base*=1.+.16*(vd(vec2(p.x*.55+hh(tile)*30.,p.y*.045))-.5)*(.4+.6*det)+.08*det*(vn(p*1.1)-.5);base*=1.-.34*gr;
   vec2 rv=abs(vec2(abs(fr.x-.5)*22.-6.,abs(fr.y-.5)*64.-28.));base*=1.-.4*(1.-smoothstep(.9,.9+mx(fp),length(rv)))*min(1.,1.2/mx(fp));
   float wet=smoothstep(.55,.72,vn(p/170.+uTime*.015)+.12*vd(p/15.));base=mix(base,base*.66+uF2*.22,wet*.62);gls=uGls*(.25+1.2*wet);`,
  // city: poured concrete slabs, expansion joints, faint oil stains, a painted bay line, shallow puddles
  `vec2 tile=floor(p/56.);float gr=tl(fract(p/56.),vec2(56.),.9,1.8);vec3 base=uFloor*(.9+.13*hh(tile)+.12*vn(p/12.)+.1*det*(vn(p*1.1)-.5));base*=1.-.34*gr;
   base*=1.-.16*smoothstep(.74,.84,vn(p/34.+7.));float bx_=abs(abs(fract(p.x/56.)-.5)-.3)*56.;base=mix(base,uF2,(1.-smoothstep(.7,.7+fp.x,bx_))*min(1.,1.2/fp.x)*step(.5,hh(tile+3.))*smoothstep(.2,.45,vd(p/6.))*.55);
   float pd=smoothstep(.6,.68,vd(p/105.+31.)+.06*vd(p/11.));base*=1.-.2*pd;bv*=1.-pd;gls=uGls*(.35+1.2*pd);`,
  // moon: dusty regolith with small craters and bright rims, a survey grid
  `vec3 base=uFloor*(.86+.2*vn(p/18.)+.1*det*(vn(p*1.1)-.5));
   for(int k=0;k<2;k++){float sc=k==0?96.:37.;vec2 q=p/sc+float(k)*5.3,ip=floor(q),f_=fract(q)-.5-(h22(ip)-.5)*.3;float d=length(f_),rr=.1+.2*h21(ip+3.),cr=step(h21(ip+9.),.55),t=d/rr;
    bv+=f_/max(d,.01)*cr*(-smoothstep(.35,.85,t)*(1.-smoothstep(.85,1.,t))+.8*smoothstep(.95,1.05,t)*(1.-smoothstep(1.05,1.5,t)))*1.1;base*=1.-cr*.13*(1.-smoothstep(.75,1.,t));}
   base*=1.-.12*tl(fract(p/48.),vec2(48.),.6,.01);gls=uGls;`][KIND];
 const SEG=N*14,RNG=30,pos=[],idx=[];
 for(let j=0;j<=RNG;j++)for(let i=0;i<=SEG;i++){const al=i/SEG*tau,dd=(((al-Math.PI/2+TH/2)%TH)+TH)%TH-TH/2,r=A/Math.cos(dd)*j/RNG,x=Math.cos(al)*r,z=Math.sin(al)*r;pos.push(x,fl(x,z),z)}
 for(let j=0;j<RNG;j++)for(let i=0;i<SEG;i++){const a=j*(SEG+1)+i,b=a+1,cc=a+SEG+1,d=cc+1;idx.push(a,b,cc,b,d,cc)}
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));fg.setIndex(idx);fg.computeVertexNormals();
 const floorMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92,metalness:0});floorMat.extensions={derivatives:true};
 floorMat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,floorU,litU,envU,mirU,{uGls:{value:LK.gls},uSunD:{value:SUND},uEye:{value:eyeL}});
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vSl;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=transformed;'+(KIND===1?`{vec2 q=transformed.xz-uHole.xy;transformed.y-=uHole.z*${WELL.toFixed(1)}*exp(-dot(q,q)/${WELLW.toFixed(1)});}`:'')+'vSl=objectNormal;');
  if(KIND===1)sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec4 uHole;').replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   {vec2 q=position.xz-uHole.xy;q*=uHole.z*${(2*WELL/WELLW).toFixed(6)}*exp(-dot(q,q)/${WELLW.toFixed(1)});objectNormal=normalize(objectNormal+vec3(-q.x,0.,-q.y));}`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
  varying vec3 vW,vSl;uniform float uTime,uN,uAp,uG,uBowl,uSweep,uDanger,uGls,uDayL,uRefl;uniform vec3 uSeatC[8],uRipC[6],uShp[8],uFloor,uF2,uAcc,uSunD,uSunK,uEye;${MIRR?'uniform sampler2D uMir;uniform mat4 uMirM;uniform float uMirK;':''}uniform float uAlive[8],uSide[8],uAim[8];uniform vec4 uRip[6];
  float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  ${NOISE}${LOCAL}${ENVG}
  vec2 bv=vec2(0.),fp=vec2(1.),gL=vec2(0.),gCS=vec2(0.,1.);vec3 gC=vec3(0.),gS=vec3(0.),gBase=vec3(0.);float gls=0.,det=0.,gA=0.,gD=0.,gM=0.,gW=0.,gSh=1.,hot=0.,ember=0.;
  float mx(vec2 a){return max(a.x,a.y);}
  ${LO?'float vd(vec2 p){return .5;}':'float vd(vec2 p){return vn(p);}'} // fine detail, not on low
  float tl(vec2 f,vec2 S,float w,float b){vec2 a=(f-.5)*S,d=S*.5-abs(a),j=(1.-smoothstep(w-fp*.6,w+fp*.6,d))*min(vec2(1.),1.6*w/fp);bv+=sign(a)*(1.-smoothstep(vec2(w),vec2(w+b),d))*min(vec2(1.),b/fp);return mx(j);}
  ${KIND===1?`uniform vec4 uHole;
  // the accretion disc is part of the floor: hot gas streaming down the walls of the well
  vec4 gasDisc(vec2 p){vec2 q=p-uHole.xy;float r=length(q)/${MEV.HR.toFixed(1)},a=atan(q.y,q.x),k=(r-1.05)/2.7;if(uHole.z<.02||k<0.||k>1.)return vec4(0.);
   float sp=uTime*uHole.w*(3./r),n=vn(vec2(r*7.-uTime*-1.2,(cos(a-sp)*2.4+3.)*1.4))*.55+vn(vec2(r*13.-uTime*-1.2,sin(a-sp)*3.+5.))*.45;
   float h=(1.-k)*(.4+.85*n)*(.8+.3*cos(a+3.14));
   vec3 c=mix(vec3(.5,.17,.09),mix(vec3(.95,.6,.3),vec3(1.,.93,.8),smoothstep(.55,1.,h)),smoothstep(.1,.6,h));
   return vec4(c*(.75+.4*h),smoothstep(0.,.04,k)*(1.-smoothstep(.35,1.,k+n*.35))*(.5+.6*n)*uHole.z);}`:''}
  void seat(vec2 p,out vec2 l,out vec3 sc,out float al,out float sd,out float am,out vec3 sp){
   float th=6.2831853/uN,a=atan(-p.x,p.y),sf=floor(a/th+.5),si=mod(sf+uN,uN),an=sf*th,s=sin(an),c=cos(an);gCS=vec2(s,c);
   l=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);sc=sp=vec3(0.);al=0.;sd=0.;am=0.;
   ${WG2?'int i=int(si+.5);sc=uSeatC[i];al=uAlive[i];sd=uSide[i];am=uAim[i];sp=uShp[i];':'for(int i=0;i<8;i++){if(abs(float(i)-si)<.5){sc=uSeatC[i];al=uAlive[i];sd=uSide[i];am=uAim[i];sp=uShp[i];}}'}}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
   {vec2 p=vW.xz,l;vec3 sc,sp;float al,sd,am;seat(p,l,sc,al,sd,am,sp);float r=length(p),th=6.2831853/uN;gL=l;gC=sc;gA=al;gD=sd;gM=am;fp=max(fwidth(p),vec2(.02));det=1.-smoothstep(.7,2.6,mx(fp));
    ${KIND===1?`vec2 p0=p,hq=p-uHole.xy;float hr=length(hq),he=uHole.z*exp(-hr*hr/14000.),ha=1.9*he*uHole.w;p=uHole.xy+mat2(cos(ha),-sin(ha),sin(ha),cos(ha))*hq*(1.+.45*he);`:''}
    ${FLOORK}
    ${KIND===1?`p=p0;base*=1.-.8*uHole.z*(1.-smoothstep(40.,190.,hr));vec4 gd=gasDisc(p);base*=1.-min(1.,gd.a);`:''}
    base=mix(base,base*.8+sc*.09,smoothstep(uAp-140.,uAp-40.,l.y)*al);
    float rf=fwidth(r);base+=uAcc*.14*(1.-smoothstep(1.4,1.4+rf,abs(r-uBowl-16.)))*min(1.,2.2/rf);
    float sq=abs(abs(l.x)-l.y*tan(th*.5)),spoke=(1.-smoothstep(1.4,1.4+mx(fp),sq))*min(1.,2.2/mx(fp))*step(uBowl+40.,r)*step(r,uAp-20.);base+=vec3(.04)*spoke;
    float dead=(1.-al)*step(uAp-30.,l.y)*step(.5,fract((l.x+l.y)/24.));base=mix(base,vec3(.24,.21,.14),dead*.8);
    // contact shade: along the walls and round corners, and under every ship
    float cy=l.y-(uAp-${c.RF.toFixed(2)}),cx=abs(l.x)-uG;gW=cx>0.&&cy>0.?${c.RF.toFixed(2)}-length(vec2(cx,cy)):uAp-l.y;gW=max(gW,0.);
    gSh=1.-.42*exp(-gW/7.)-.2*exp(-gW/42.);
    vec2 sb=max(abs(vec2(l.x-sp.x,l.y-${PY.toFixed(1)}))-vec2(sp.y-8.,8.),0.);gSh*=1.-.5*sp.z*(1.-smoothstep(0.,17.,length(sb)));
    base*=gSh;gBase=base;diffuseColor.rgb*=base;}`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.95,.42,clamp(gls,0.,1.));')
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(bv.x,0.,bv.y,0.)).xyz*.42);')
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {vec2 p=vW.xz,l=gL;vec3 sc=gC;float al=gA,sd=gD,am=gM;float r=length(p),strip=step(uAp-7.,l.y)*step(abs(l.x),uG)*al;
    vec3 s2=sc*sc,gb2=gBase*gBase,e=s2*strip*(.5+sd*.9+am*.6);if(strip>.5)diffuseColor.a=${LAMP}; // from here on in light, not in display colours
    // light from the goal lamps falling on the floor, then the free lamps
    e+=(gb2*1.5+.006)*s2*al*(1.+2.*sd+1.2*am)*exp(-gW/38.)*(1.-smoothstep(uG-46.,uG+4.,abs(l.x)))*step(7.,uAp-l.y);
    ${LN?'e+=(gb2*3.2+.012)*local(vW);':''}
    ${KIND===4?`e+=mix(vec3(.3,.03,.003),vec3(1.1,.34,.06),ember)*ember*1.2;if(ember>.5)diffuseColor.a=${LAMP};`:''}
    ${LO?'':`if(uRefl>0.){ // polish: the sky, the landscape and everything that stands on the floor, seen in the floor
     vec3 v=normalize(vW-uEye),n=normalize(vSl+vec3(bv.x,0.,bv.y)*.035),R=reflect(v,n);R.y=abs(R.y);float g_=clamp(gls,0.,1.),f5=pow(1.-max(dot(-v,n),0.),5.),ro=.6-.5*g_,fr=min(1.,uRefl*gSh*(.015+.24*g_+(.25+.75*g_)*f5*(.3+.7*smoothstep(0.,.3,g_))));
     vec2 rl=vec2(R.x*gCS.y+R.z*gCS.x,-R.x*gCS.x+R.z*gCS.y);float t=rl.y>.02?(uAp-l.y)/rl.y:600.;vec3 rc=env(R,ro);
     ${MIRR?`if(uMirK>0.){float hs=smoothstep(0.,1.5,vW.y);vec4 q=uMirM*vec4(vW+R*min(max(t-24.,0.),500.)*hs+vec3(bv.x,0.,bv.y)*2.,1.);vec2 uv=q.xy/q.w*.5+.5;float lod=.4+ro*4.;vec2 o=vec2(.0009,.0016)*(1.+ro*6.);
      vec4 m=(textureLod(uMir,uv+o*vec2(1.,.4),lod)+textureLod(uMir,uv-o*vec2(1.,.4),lod)+textureLod(uMir,uv+o*vec2(-.4,1.),lod)+textureLod(uMir,uv-o*vec2(-.4,1.),lod))*.25;float cv=clamp(m.a*1.3,0.,1.);rc=mix(rc,m.rgb*m.rgb/max(cv,.2),cv);}else`:''}
     if(rl.y>.02){float hh_=R.y*t,lx=l.x+rl.x*t,b=2.+t*.035;rc+=s2*al*2.*(1.-smoothstep(3.,5.+b*2.,abs(hh_-4.)))*(1.-smoothstep(uG-b,uG+b,abs(lx)))/(1.+t*.004);}
     rc+=uSunK*pow(max(dot(R,uSunD),0.),mix(40.,240.,g_))*uDayL*g_*2.;
     diffuseColor.rgb*=1.-fr;e+=rc*fr;}`}
    e+=s2*am*al*.03*smoothstep(uAp-170.,uAp-10.,l.y)*step(abs(l.x),uG);
    ${KIND===1?`vec4 gd=gasDisc(p);e=mix(e,gd.rgb*gd.rgb*1.4,min(1.,gd.a));`:''}
    vec2 gv=16.-abs(fract(p/32.)-.5)*32.;float gl=mx((1.-smoothstep(.8-fp*.5,.8+fp*.5,gv))*min(vec2(1.),1.4/fp));
    e+=vec3(.5,.02,.012)*gl*uDanger*(.12+.06*sin(uTime*2.4));
    for(int i=0;i<6;i++){vec4 q=uRip[i];float age=uTime-q.z;if(age<0.||age>.7)continue;float d=abs(length(p-q.xy)-age*q.w);e+=uRipC[i]*uRipC[i]*(1.-smoothstep(.8,3.6,d)+.22*(1.-smoothstep(0.,26.,d)))*(1.-age/.7)*.3;}
    if(uSweep>=0.){float rad=uSweep*820.;vec3 sw=mix(uAcc,vec3(1.),.4);e+=sw*sw*(1.-smoothstep(2.,8.,abs(r-rad)))*.5*(1.-uSweep*.7);}
    totalEmissiveRadiance+=e;}`);
 };
 const floor=new THREE.Mesh(fg,floorMat);floor.receiveShadow=true;floor.renderOrder=-2;floor.userData.noMir=1;world.add(floor);
 let ripN=0;function ripple(x,y,colr,speed=420){const k=ripN++%6;floorU.uRip.value[k].set(x,y,T,speed);floorU.uRipC.value[k].set(colr)}

 // ---------- corners: rounded blocks, a bevelled kerb, a light line, and a small beacon tower ----------
 const pillars=[];
 {const RF=c.RF,O=A+9,sh=new THREE.Shape(),arc=f=>[G+Math.sin(f)*RF,A-RF+Math.cos(f)*RF];sh.moveTo(G,-O);for(let j=0;j<=20;j++){const [ax,az]=arc(j/20*TH);sh.lineTo(ax,-az)}
  {const [ax,az]=arc(TH);sh.lineTo(ax+Math.sin(TH)*9,-(az+Math.cos(TH)*9))}sh.lineTo(O*TAN,-O);sh.closePath();
  // the block fills the corner outside the arc the balls bounce off (same circle as the engine: centre G,A-RF, radius RF)
  const eg=new THREE.ExtrudeGeometry(sh,{depth:66,bevelEnabled:false});eg.rotateX(-Math.PI/2);
  const lathe=(pts,seg=28)=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg),blocks=[],kerb=[[],[]],towL=[],towD=[];
  const base=lathe([[0,0],[13,0],[13.4,.6],[13.4,3],[12.6,4],[9.6,4.4],[8.6,5.4],[7.6,24],[7.4,25]]),neck=lathe([[7.2,22],[9.2,25],[9.6,26],[9.6,29],[9,30],[5,30.4],[0,30.4]]),band=lathe([[8.7,11],[9.1,11.5],[8.8,16],[8.4,16.5]]),cage=lathe([[5.4,39.6],[5.8,40],[5.6,41],[3,43],[0,43.6]]),dome=lathe([[4.8,30],[5.2,31],[5.2,39],[4.6,40]],20);
  for(let k=0;k<N;k++){const S=seatM(k);blocks.push([eg,M4(0,-26,0,0,S)]);
   for(let j=0;j<8;j++){const f=(j+.5)/8*TH,w=RF*TH/8;kerb[j%2].push([BX(w+1.2,5,5,1,1),M4(G+Math.sin(f)*(RF+1.5),41,A-RF+Math.cos(f)*(RF+1.5),f,S)])}
   const [x,z]=toW(k,(A+32)*TAN,A+32),T0=M4(x,40,z);towL.push([base,T0],[neck,T0]);towD.push([band,T0],[cage,T0]);
   const lite=[[dome,T0]];for(let j=0;j<12;j++){const f=(j+.5)/12*TH;lite.push([BX(RF*TH/12+.6,3,2,.9,1),M4(G+Math.sin(f)*(RF-.6),fl(G,A)+16,A-RF+Math.cos(f)*(RF-.6),f,S)])}
   const capM=lampMat({color:PAL.a});world.add(new THREE.Mesh(GFX.join(lite),capM));pillars.push({capM,hit:0,x,z})}
  for(const [L,m] of [[blocks,hullP],[kerb[0],hullBand],[kerb[1],trimS],[towL,trimS],[towD,darkS]]){const o=new THREE.Mesh(GFX.join(L),m);o.castShadow=o.receiveShadow=true;world.add(o)}
  for(const g of [eg,base,neck,band,cage,dome])g.dispose()}

 // ---------- rim panel lights (static, seat-coloured) + life pips ----------
 const LIGHTS=10,rimLights=new THREE.InstancedMesh(BX(12,4,4,1.9,LO?1:2),lampMat(),N*LIGHTS),dm=new THREE.Object3D(),tc=new THREE.Color();
 for(let k=0;k<N;k++)for(let j=0;j<LIGHTS;j++){const lx=(j/(LIGHTS-1)-.5)*2*(LS+40*TAN)*.86,[x,z]=toW(k,lx,A+57);dm.position.set(x,16,z);dm.rotation.set(0,-k*TH,0);dm.updateMatrix();rimLights.setMatrixAt(k*LIGHTS+j,dm.matrix);rimLights.setColorAt(k*LIGHTS+j,tc.set(0x222233))}
 world.add(rimLights);
 const PIPS=9,pips=new THREE.InstancedMesh(BX(10,4,10,1.6,LO?1:2),part(0xffffff,.35,.6),N*PIPS);
 for(let k=0;k<N;k++)for(let j=0;j<PIPS;j++){const [x,z]=toW(k,(j-(PIPS-1)/2)*16,A+30);dm.position.set(x,41.6,z);dm.rotation.set(0,-k*TH,0);dm.updateMatrix();pips.setMatrixAt(k*PIPS+j,dm.matrix);pips.setColorAt(k*PIPS+j,tc.set(0))}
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
 // paddle skins (SKINS.paddle): same 23x7 footprint so the hitbox reads identically
 const SHIPS={classic:shipF,
  shuttle:(x,y,z)=>{const ax=Math.abs(x);
   if(y===0)return ax<=9&&z>=1&&z<=5?'k':'';
   if(y===1){if(z===0)return ax<=6?'w':'';if(z===6)return ax<=3?(ax===2?'e':'k'):'';return ax<=10&&!(ax===10&&(z<2||z>4))?(ax>=8?'p':'w'):''}
   if(y===2){if(ax<=2&&z>=1&&z<=3)return 'c';if(ax<=5&&z>=1&&z<=5)return 'w';if(ax>=9&&ax<=10&&z>=2&&z<=5)return 'p';return ''}
   if(y===3)return ax===0&&z>=3&&z<=6?'p':ax<=1&&z===2?'c':'';
   if(y===4)return ax===0&&z>=4&&z<=6?'d':'';return ''},
  hover:(x,y,z)=>{const ax=Math.abs(x);
   if(y===0)return ax<=11&&z>=1&&z<=5?(ax>=9?'d':'k'):'';
   if(y===1)return ax<=11&&!(ax===11&&(z===0||z===6))?(z===3||ax>=9?'p':'w'):'';
   if(y===2)return ax<=1&&z>=2&&z<=4?'c':ax>=9&&ax<=10&&z>=2&&z<=4?'e':'';return ''},
  retro:(x,y,z)=>{const ax=Math.abs(x);if(y>2||ax>11||z<2||z>4)return '';return ax>=10?'p':y===2?'l':'w'},
  hauler:(x,y,z)=>{const ax=Math.abs(x);
   if(y===0)return ax<=11&&z>=1&&z<=5?'k':'';
   if(y===1){if(ax>11)return '';if(z===6)return ax===3||ax===8?'e':ax<=10?'k':'';return ax===11||z===0?'d':'p'}
   if(y===2){if(ax<=1&&z>=1&&z<=3)return 'c';return ((ax>=3&&ax<=5)||(ax>=7&&ax<=10))&&z>=2&&z<=5?'w':''}
   if(y===3)return ax>=3&&ax<=4&&z>=3&&z<=4?'l':ax>=8&&ax<=9&&z>=2&&z<=3?'l':'';return ''}};
 SHIP.vox=q=>q[0]==='#'?SHIP.fn(q):HULL.vox[q]||SHIPS[q]||shipF; // home page preview
 const shipPal=sc=>({w:{c:col(0xecebe6)},l:{c:col(0xc8c8cc)},k:{c:col(0x2a2c38),m:1},p:{c:sc},d:{c:sc.clone().multiplyScalar(.62)},c:{c:col(0x1c3454),m:2},g:{c:col(0x9ea3b2),m:3},s:{c:sc.clone().multiplyScalar(.95).lerp(col(0xffffff),.26)},e:{c:sc.clone().lerp(col(0xffffff),.45),glow:1}});
 const seats=[];
 const GSEG=12,gateGeo=new THREE.BoxGeometry(1,3,3),wallG=GFX.join([[BX(2*G-8,46,26,3),M4(0,0,A+13)],...[-2,-1,0,1,2].map(j=>[BX(2*G*.17,30,5,2),M4(j*G*.385,-1,A-1)])]),fieldGeo=new THREE.PlaneGeometry(1,1);
 for(let s=0;s<N;s++){
  const g=new THREE.Group();g.rotation.y=-s*TH;world.add(g);const sc=PC[s];
  const pal=shipPal(sc);
  const id=SHIP.of(s),ship=HULL.has(id)?HULL.make(id,sc,voxMat,voxGlow):voxMesh(voxF(23,5,7,(q=>q[0]==='#'?SHIP.fn(q):SHIPS[q]||shipF)(SHIP.of(s)),110/23,4.5,5,pal),g);if(!ship.parent)g.add(ship);
  const gateM=new THREE.MeshBasicMaterial({color:sc});const gate=new THREE.Mesh(gateGeo,gateM);gate.scale.set(2*G,1,1);gate.position.set(0,fl(0,A)+2,A);g.add(gate);gate.scale.y=.001;
  // goal strip as 12 bricks that crack off as lives drop and pop back when healed
  const segM=new THREE.InstancedMesh(BX(2*G/GSEG-1.6,5.4,4.6,1.7,LO?1:2),lampMat(),GSEG);segM.frustumCulled=false;g.add(segM);
  const sock=new THREE.Mesh(BX(2*G,1.2,6.4,.5,1),part(sc.clone().multiplyScalar(.3),.3,.5));sock.position.set(0,34.5,A-3.6);g.add(sock); // flush dark socket under the bricks
  const order=Array.from({length:GSEG},(_,j)=>j).sort((a,b)=>Math.sin(a*12.9+s*7.3)-Math.sin(b*12.9+s*7.3));
  const segs=order.map(()=>({h:1,glint:0}));
  const fieldM=new THREE.MeshBasicMaterial({color:sc,transparent:true,opacity:.07,depthWrite:false,side:THREE.DoubleSide});
  const field=new THREE.Mesh(fieldGeo,fieldM);field.scale.set(2*G,26,1);field.position.set(0,fl(0,A)+14,A+1);g.add(field);
  const wall=new THREE.Group();g.add(wall);
  const wb=new THREE.Mesh(wallG,hull);wb.castShadow=wb.receiveShadow=true;wall.add(wb);
  const trimM=new THREE.MeshBasicMaterial({color:0x56617f});const trim=new THREE.Mesh(BX(2*G-14,4,5,1.6),trimM);trim.position.set(0,24,A+2);wall.add(trim);
  const ringM=new THREE.InstancedMesh(BX(5,2.4,5,1.1,1),lampMat({color:sc}),28);ringM.frustumCulled=false;g.add(ringM);
  const ultM=new THREE.InstancedMesh(new THREE.OctahedronGeometry(3.6,1),lampMat({color:sc}),6);ultM.frustumCulled=false;ultM.visible=false;g.add(ultM);
  seats.push({sock,g,ship,gate,gateM,field,fieldM,wall,trimM,ringM,ultM,segM,order,segs,hit:0,wallY:-80,bump:0,puff:0});
 }

 // ---------- the floating bowl: hovers BOWLZ above the centre, tips toward the next wave's players and pours ----------
 const R=BOWL,LIP=31;
 const rig=new THREE.Group();world.add(rig);
 const tiltG=new THREE.Group();rig.add(tiltG);
 const bowl=new THREE.Group();tiltG.add(bowl);
 const lathe=(pts,m)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(pts.reverse().map(([r,y])=>new THREE.Vector2(r,y)),LO?28:64),m);o.castShadow=o.receiveShadow=true;bowl.add(o);return o};
 const DS=THREE.DoubleSide;
 lathe([[R*.6,6],[R*.68,7.4],[R*.8,12],[R*.88,19],[R*.925,27],[R*.93,29]],part(hc.clone().multiplyScalar(.5),.32,0,.7,DS)); // inside: brushed metal
 lathe([[R*.93,28],[R*.935,LIP-1],[R*.95,LIP],[R*.97,LIP+.3],[R*1.04,LIP+.3],[R*1.075,LIP-.4],[R*1.09,LIP-2],[R*1.095,26.6],[R*1.09,26]],part(col(0xe6e1d6),.3,.8,0,DS)); // rolled lip
 lathe([[R*1.075,26.4],[R*1.082,25.6],[R*1.082,24.6],[R*1.075,24]],lampMat({color:col(PAL.a).multiplyScalar(.9)}));
 lathe([[R*1.09,24.2],[R*1.1,23.6],[R*1.105,18],[R*1.1,14.6],[R*1.08,14]],part(col(PAL.a).multiplyScalar(.62),.35,.8)); // painted belt
 lathe([[R*1.075,14.2],[R*1.06,12.6],[R*.99,6.6],[R*.88,2],[R*.74,-1.6],[R*.6,-5],[R*.46,-8],[R*.32,-10.2],[R*.3,-11.6],[R*.27,-12],[R*.2,-12],[0,-12]],part(hc.clone().lerp(trimC,.12),.36,.6));
 const plate=new THREE.Mesh(new THREE.CylinderGeometry(R*.68,R*.68,4,48),part(hc.clone().multiplyScalar(.55),.4,0,.6));plate.castShadow=plate.receiveShadow=true;bowl.add(plate);
 const coreM=lampMat({color:PAL.a});const core=new THREE.Mesh(new THREE.CylinderGeometry(4.6,5,2,24),coreM);bowl.add(core);
 // four little thruster pods underneath, each with a pixel exhaust that trickles down
 const podG=new THREE.LatheGeometry([[0,12],[4,12],[6,10.6],[6.6,8],[6.2,4],[7,1],[6.6,0],[5,.6],[4.4,3],[0,3]].reverse().map(([r,y])=>new THREE.Vector2(r,y)),LO?12:24),podM=part(hc.clone().lerp(trimC,.35),.38,.5);
 const EX=4*4,exM=new THREE.InstancedMesh(new THREE.BoxGeometry(3,3,3),lampMat({color:col(PAL.a).lerp(col(0xffffff),.35)}),EX);exM.frustumCulled=false;bowl.add(exM);
 const pods=[];for(let j=0;j<4;j++){const a=(j+.5)/4*tau,pv=new THREE.Mesh(podG,podM);bowl.add(pv);pv.position.set(Math.cos(a)*R*.62,-12,Math.sin(a)*R*.62);pods.push([Math.cos(a)*R*.62,Math.sin(a)*R*.62])}
 const TEETH=16,lamps=new THREE.InstancedMesh(BX(R*.22,2.4,2.6,1.1,LO?1:2),lampMat(),TEETH);bowl.add(lamps);
 for(let j=0;j<TEETH;j++)lamps.setColorAt(j,tc.set(0));
 // anti-grav rings: three faint discs sinking from the bowl to the floor
 const agM=[],ag=[];for(let j=0;j<3;j++){const m=new THREE.MeshBasicMaterial({color:PAL.a,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});const r=new THREE.Mesh(new THREE.RingGeometry(R*.5,R*.53,64),m);r.rotation.x=-Math.PI/2;world.add(r);ag.push(r);agM.push(m)}
 const shadowBlob=new THREE.Mesh(new THREE.PlaneGeometry(R*3.2,R*3.2),new THREE.ShaderMaterial({uniforms:{uO:{value:.24}},transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uO;varying vec2 v;void main(){gl_FragColor=vec4(0.,0.,0.,uO*(1.-smoothstep(.1,1.,length(v))));}'}));shadowBlob.rotation.x=-Math.PI/2;shadowBlob.position.y=1;world.add(shadowBlob);
 const SPARKS=20,sparks=new THREE.InstancedMesh(new THREE.BoxGeometry(4,4,4),lampMat({color:col(PAL.a).lerp(col(0xffffff),.5)}),SPARKS),spk=[];sparks.frustumCulled=false;world.add(sparks);
 for(let j=0;j<SPARKS;j++)spk.push({t:9,x:0,y:0,z:0,vx:0,vy:0,vz:0});
 // ---------- voxel shockwaves: 'pulse' (small, fast, 3D shell) and 'ult' (wide, slow, calm) ----------
 const SWN=8,SWC=36,SWL=3,swM=new THREE.InstancedMesh(new THREE.BoxGeometry(7,6,7),lampMat(),SWN*SWC*SWL);swM.frustumCulled=false;world.add(swM);
 const sws=[];let swI=0;for(let j=0;j<SWN*SWC*SWL;j++)swM.setColorAt(j,tc.set(0xffffff));
 function shock(x,y,r,colr,dur,big){sws[swI]={x,y,r,t:0,dur,big,c:col(colr)};swI=(swI+1)%SWN}
 function updShock(dtv){for(let k=0;k<SWN;k++){const o=sws[k];if(o&&o.t<o.dur)o.t+=dtv;const live=o&&o.t<o.dur,f=live?o.t/o.dur:1,e=1-Math.pow(1-f,3);
   for(let L=0;L<SWL;L++){const el=L*(o?.big?.22:.45),rad=live?o.r*e*Math.cos(el):0,hy=live?o.r*e*Math.sin(el)*(o.big?.35:.6):0;
    for(let j=0;j<SWC;j++){const idx=(k*SWL+L)*SWC+j;if(!live||L&&j%2){dm.scale.setScalar(.001);dm.position.set(0,-999,0)}
     else{const a=j/SWC*tau+L*.09+k;dm.position.set(o.x+Math.cos(a)*rad,fl(o.x,o.y)+9+hy,o.y+Math.sin(a)*rad);dm.scale.setScalar(Math.max(.01,(1-f)*(o.big?1.6:1)*(1-L*.25)));
      swM.setColorAt(idx,tc.copy(o.c).lerp(Kf4f0e6,f*.5+L*.2))}
     dm.rotation.set(0,0,0);dm.updateMatrix();swM.setMatrixAt(idx,dm.matrix)}}}
  swM.instanceMatrix.needsUpdate=true;if(swM.instanceColor)swM.instanceColor.needsUpdate=true}
 const accC=col(PAL.a),lampOff=hc.clone().multiplyScalar(.35);

 // ---------- balls: true spheres, ray-cast per pixel inside a small hull (round at any distance, soft edge, soft contact shadow) ----------
 // The cube and gem skins stay faceted on purpose; without WebGL2 every skin falls back to a plain mesh.
 const BSK=VFX.opt.ball,FACET=BSK==='cube'||BSK==='gem',SMOOTH=!FACET&&renderer.capabilities.isWebGL2,BALLR=BR*(BSK==='ringed'?.95:BSK==='orb'?1.1:1.05),BPAT=BSK==='ringed'?1:BSK==='orb'?2:0,bvs=[];
 const ballGeo=BSK==='cube'?BX(BR*1.7,BR*1.7,BR*1.7,2.2):BSK==='gem'?new THREE.OctahedronGeometry(BR*1.3,0):SMOOTH?new THREE.IcosahedronGeometry(BALLR*1.3,1):new THREE.SphereGeometry(BALLR,28,18);
 // Balls leave alpha 0 in the pixel buffer: the post pass then skips its jagged 1-px outline around them (they bring their own soft one).
 const SOFT={transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor};
 const ballL={uL:{value:SUND},uSunC:{value:col(PAL.sun)},uSky:{value:col(PAL.hemiS)},uFl:litU.uFl,uRefl:litU.uRefl,uSeatC:floorU.uSeatC,uAlive:floorU.uAlive,uMirP:{value:0},...envU}; // follows the scene lights, see the ball loop
 const ballVS=`varying vec3 vO,vP,vW;varying vec4 vZ,vC;varying mat3 vN;
  void main(){mat4 M=modelMatrix;
   #ifdef USE_INSTANCING
   M=M*instanceMatrix;
   #endif
   vec4 w=M*vec4(position,1.);vW=w.xyz;M=M*mat4(mat3(${BALLR.toFixed(3)}));vP=position/${BALLR.toFixed(3)};
   mat4 I=inverse(M);vO=(I*vec4(cameraPosition,1.)).xyz;vN=transpose(mat3(I));
   mat4 K=transpose(projectionMatrix*viewMatrix*M);vZ=K[2];vC=K[3];gl_Position=projectionMatrix*viewMatrix*w;}`;
 // A lacquered ball: soft light, the surroundings, the floor and the goal lamps mirrored in it, one clear highlight.
 const ballFS=`uniform vec3 uC,uE,uL,uSunC,uSky,uFl,uSeatC[8];uniform float uPat,uRefl,uMirP,uAlive[8];varying vec3 vO,vP,vW;varying vec4 vZ,vC;varying mat3 vN;${ENVG}
  void main(){
   vec3 d=normalize(vP-vO),e=vO-dot(vO,d)*d;float r=length(e),w=max(fwidth(r),1e-4),in_=(1.-r)/w,a=clamp(in_+.5,0.,1.);
   if(a<.03)discard;
   vec3 p=normalize(e-d*sqrt(max(0.,1.-r*r))),n=normalize(vN*p),V=normalize(cameraPosition-vW);
   vec4 hp=vec4(p,1.);gl_FragDepth=clamp(dot(vZ,hp)/dot(vC,hp)*.5+.5,0.,1.);
   float px=clamp(w/max(.25,sqrt(max(0.,1.-r*r))),.002,.5),lum=dot(uC,vec3(.3,.59,.11)),matte=0.;vec3 c=uC,lite=lum>.8?uC*.72:mix(uC,vec3(1.,.97,.92),.6);
   if(uPat<.5){ // one closed seam curve, like a tennis ball: no axis it can roll around without showing
    float f=.8*p.z+.95*(p.x*p.x-p.y*p.y);vec3 gr=vec3(1.9*p.x,-1.9*p.y,.8);gr-=p*dot(gr,p);float s=abs(f)/max(length(gr),.3);
    c=mix(c,lite,1.-smoothstep(.13-px,.13+px,s));c*=1.-.42*(1.-smoothstep(.012,.012+px,abs(s-.15)))*clamp(1.-px*7.,0.,1.);
   }else if(uPat<1.5){ // planet: soft cloud belts and one storm
    float y=p.y+.05*sin(p.x*5.+p.z*3.),q=.5+.5*sin(y*9.);c=mix(c*.8,lite,smoothstep(.5-px*5.,.5+px*5.,q)*.75);
    c=mix(c,uC*.55,1.-smoothstep(.26-px,.26+px,length((p-vec3(.81,-.28,.51))*vec3(1.,1.6,1.))));
   }else{ // stone: craters with a lit lip
    matte=.8;c*=.94+.06*sin(p.x*7.+2.*sin(p.y*6.))*sin(p.z*8.+p.y*3.);
    for(int i=0;i<13;i++){float k=float(i),y=1.-(k+.5)*2./13.,g=k*2.4,m=sqrt(1.-y*y),R=.17+.17*fract(k*.618+.2),q=length(p-vec3(cos(g)*m,y,sin(g)*m));
     c*=1.-.34*(1.-smoothstep(R-px-.03,R+px,q));c=mix(c,lite,.4*(1.-smoothstep(.02,.05+px,abs(q-R-.035))));}
   }
   c*=c;float k=dot(n,uL),up=.5+.5*n.y,nv=max(dot(n,V),0.),f5=pow(1.-nv,5.);
   vec3 sky=mix(uSky,vec3(dot(uSky,vec3(.33))),.55),sn=mix(uSunC,vec3(dot(uSunC,vec3(.33))),.45); // mostly white light: a player's colour stays that colour in every biome
   vec3 lit=mix(uFl*1.2+sky*.14,sky*.62,smoothstep(0.,1.,up))+sn*.74*smoothstep(-.18,1.,k)*(1.+.35*k);
   c=c*lit+uC*uC*.05+uE*uE*.9;
   vec3 R=reflect(-V,n),rc=env(R,.06+matte*.6);
   float dn=smoothstep(.03,-.12,R.y);rc=mix(rc,uFl*(1.-.6*smoothstep(-.3,-1.,R.y)),dn); // below: the floor, darker right under the ball
   {float A_=dot(R.xz,R.xz),B_=dot(vW.xz,R.xz),D_=B_*B_-A_*(dot(vW.xz,vW.xz)-${(A*A).toFixed(1)});if(D_>0.&&A_>1e-3){float t=(sqrt(D_)-B_)/A_;vec3 q=vW+R*t;float th=${TH.toFixed(6)},an=atan(-q.x,q.z)/th,sf=floor(an+.5),i_=mod(sf+${N}.,${N}.),b=5.+t*.05; // the goal lamps around the arena
     vec3 sc=vec3(0.);for(int i=0;i<${N};i++)if(abs(float(i)-i_)<.5)sc=uSeatC[i]*uAlive[i];
     rc+=sc*sc*2.6*(1.-smoothstep(b*.4,b+3.,abs(q.y-33.)))*(1.-smoothstep(.32,.44,abs(an-sf)));}}
   c+=rc*(.05+.95*f5*(1.-matte*.7))*uRefl*(1.-matte*.6);
   float s=dot(R,uL);c+=uSunC*(1.-matte)*(2.6*smoothstep(.972,.985,s)+.10*pow(max(s,0.),18.)); // a round, sharp window of light and a wide sheen
   c+=sky*.16*pow(1.-nv,3.)*(.3+.7*up);
   c*=mix(.55,1.,smoothstep(0.,1.3,in_)); // a thin soft edge keeps it readable on any floor
   gl_FragColor=vec4(sqrt(c),uMirP>.5?1.:a);}`;
 const ballMat=(c,pat=BPAT)=>{
  if(!SMOOTH){const m=part(c,.2,1);m.flatShading=FACET;return m}
  const m=new THREE.ShaderMaterial(Object.assign({uniforms:Object.assign({uC:{value:col(c)},uE:{value:col(0)},uPat:{value:pat}},ballL),vertexShader:ballVS,fragmentShader:ballFS},SOFT));
  m.color=m.uniforms.uC.value;m.emissive=m.uniforms.uE.value;return m};
 // rings (ball type, and the planet skin's own): rounded hoops, so they still read edge-on from paddle height
 const hoop=(r,t,flat)=>{const g=new THREE.TorusGeometry(r,t,8,48);g.scale(1,1,flat);return g};
 const ringGeo=BSK==='ringed'?hoop(BR*1.52,BR*.22,.2):null,bandGeo=hoop(BR*1.46,BR*.19,.5);
 const hoopMat=()=>{if(!renderer.capabilities.isWebGL2)return new THREE.MeshBasicMaterial(); // this shader needs WebGL2
  const m=new THREE.ShaderMaterial(Object.assign({uniforms:Object.assign({uC:{value:col(0xffffff)}},ballL),
  vertexShader:'varying vec3 vN,vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(transpose(inverse(mat3(modelMatrix)))*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform vec3 uC,uL;varying vec3 vN,vW;void main(){vec3 n=normalize(vN);float v=dot(n,normalize(cameraPosition-vW)),e=v/clamp(fwidth(v),1e-4,.3);if(e<-.45)discard;
   vec3 R=reflect(-normalize(cameraPosition-vW),n);gl_FragColor=vec4(uC*(.66+.4*smoothstep(-.4,1.,dot(n,uL)))*mix(.7,1.,smoothstep(0.,1.4,e))+.7*smoothstep(.93,.99,dot(R,uL)),clamp(e+.5,0.,1.));}`},SOFT));m.color=m.uniforms.uC.value;return m};
 // floor shadow: dark where the ball touches, plus a soft disc thrown away from the sun; a plain fading disc under airborne balls
 const blobGeo=new THREE.PlaneGeometry(4.4,4.4);
 const ballDepth=SMOOTH&&!LO?new THREE.ShaderMaterial({vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(normalize(position)*${(BALLR*.98).toFixed(3)},1.);}`,fragmentShader:'#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}'}):null;
 const blobMat=c=>new THREE.ShaderMaterial({uniforms:{uP:{value:new THREE.Vector3()},uZ:{value:0},uS:{value:1},uT:{value:c}},transparent:true,depthWrite:false,
  vertexShader:'uniform vec3 uP;varying vec2 vQ;void main(){vec4 w=modelMatrix*vec4(position,1.);vQ=(w.xz-uP.xy)/uP.z;gl_Position=projectionMatrix*viewMatrix*w;w.xyz+=normalize(cameraPosition-w.xyz)*(2.+uP.z*.25);w=projectionMatrix*viewMatrix*w;gl_Position.z=w.z/w.w*gl_Position.w;}',
  fragmentShader:`uniform float uZ,uS;uniform vec3 uT;varying vec2 vQ;const vec2 S=vec2(${(-SUND.x/Math.hypot(SUND.x,SUND.z)).toFixed(4)},${(-SUND.z/Math.hypot(SUND.x,SUND.z)).toFixed(4)});
   void main(){float l=length(vQ);vec2 q=vQ-S*${(Math.hypot(SUND.x,SUND.z)/SUND.y).toFixed(4)};q=vec2(dot(q,S)*${SUND.y.toFixed(4)},dot(q,vec2(-S.y,S.x)));
    float ao=1.-smoothstep(0.,1.1,l),sh=1.-smoothstep(.62,1.15,length(q)),air=1.-smoothstep(.35,1.1,l);
    gl_FragColor=vec4(uT*.16*(1.-uZ),mix(1.-(1.-.42*uS*sh)*(1.-.62*ao),.36*air,uZ));}`});
 const IDLE=col(0xe9e3d3);
 function mkBall(){
  const mat=ballMat(0xe9e3d3),grp=new THREE.Group(),mesh=new THREE.Mesh(ballGeo,mat);mesh.castShadow=FACET||!!ballDepth;if(ballDepth)mesh.customDepthMaterial=ballDepth;grp.add(mesh);
  if(ringGeo){const rg=new THREE.Mesh(ringGeo,hoopMat());rg.material.color=mat.color;if(rg.material.uniforms)rg.material.uniforms.uC.value=mat.color;rg.rotation.x=-Math.PI/2+.45;rg.renderOrder=1;grp.add(rg);grp.hoop=rg}
  const blob=new THREE.Mesh(blobGeo,blobMat(mat.color));blob.renderOrder=-1;
  const band=new THREE.Mesh(bandGeo,hoopMat());band.rotation.x=-Math.PI/2;band.visible=false;band.renderOrder=1;grp.add(band);
  world.add(grp,blob);const v={band,mesh,grp,mat,blob,sq:0,roll:new THREE.Quaternion(),id:null,x:0,z:0};bvs.push(v);return v}
 const rollQ=new THREE.Quaternion(),rollA=new THREE.Vector3(),Zax=new THREE.Vector3(0,0,1);
 const queue=new THREE.InstancedMesh(ballGeo,ballMat(0xe9e3d3),7);queue.count=0;bowl.add(queue);
 const QP=n=>n<=1?[[0,0]]:n===2?[[-11,0],[11,0]]:n===3?[[0,-12],[10.4,6],[-10.4,6]]:[[0,0],...Array.from({length:Math.min(6,n-1)},(_,j)=>[Math.cos(j/6*tau)*19,Math.sin(j/6*tau)*19])];

 // =================== BIOME BACKDROPS (all below / around the floating arena) ===================
 const bgU={uT:{value:0},uDanger:{value:0},uEnd:{value:0},uSh:{value:SH},uA:{value:A},uFog:{value:col(PAL.hor)},uHaze:{value:col(PAL.haze??PAL.bg)},uDay:{value:1}};
 const groundFrag=body=>`uniform float uT,uDanger,uEnd,uA,uDay;uniform vec2 uSh;uniform vec3 uFog,uHaze;varying vec3 vW;varying vec2 vUv;${NOISE}
  float shade(vec2 p){return smoothstep(uA*1.25,uA*.92,length(p-uSh));}
  void main(){vec2 p=vW.xz;vec3 c;float al=1.;${body}
   c*=1.-.38*shade(p);c*=mix(.5,1.,uDay);c=mix(c,uHaze*mix(.55,1.,uDay),.38);
   c=mix(c,c*vec3(1.08,.62,.56),uDanger*.45);
   c=mix(c,uFog,smoothstep(3000.,14000.,length(vW-cameraPosition)));
   gl_FragColor=vec4(c,al);}`;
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
 // a loose flock of voxel birds gliding in slow circles (gulls, crows...)
 function flock(n,colr,y0,rx,rz){const bodyM=std(colr,1),wgL=new THREE.BoxGeometry(26,2,9).translate(-13,0,0),wgR=new THREE.BoxGeometry(26,2,9).translate(13,0,0);
  const bodies=new THREE.InstancedMesh(new THREE.BoxGeometry(8,6,20),bodyM,n),wl=new THREE.InstancedMesh(wgL,bodyM,n),wr=new THREE.InstancedMesh(wgR,bodyM,n);
  for(const m of [bodies,wl,wr]){m.frustumCulled=false;scene.add(m)}
  const bs=Array.from({length:n},()=>({ox:(Math.random()-.5)*320,oz:(Math.random()-.5)*320,oy:(Math.random()-.5)*120,ph:Math.random()*tau}));
  const q=new THREE.Quaternion(),e=new THREE.Euler(),mtx=new THREE.Matrix4(),v1=new THREE.Vector3(),s1=new THREE.Vector3(1,1,1);
  anim.push(t=>{const fa=t*.06,cx=Math.cos(fa)*rx,cz=Math.sin(fa)*rz-300,hd=Math.atan2(-Math.sin(fa)*rx,Math.cos(fa)*rz);
   bs.forEach((b,i)=>{const y=y0+b.oy+Math.sin(t*.8+b.ph)*30;v1.set(cx+b.ox,y,cz+b.oz);e.set(0,hd+Math.PI/2,Math.sin(t*.5+b.ph)*.2);q.setFromEuler(e);mtx.compose(v1,q,s1);bodies.setMatrixAt(i,mtx);
    const f2=Math.sin(t*5+b.ph)*.5;for(const [m,sg] of [[wl,1],[wr,-1]]){e.set(0,hd+Math.PI/2,Math.sin(t*.5+b.ph)*.2+f2*sg);q.setFromEuler(e);mtx.compose(v1,q,s1);m.setMatrixAt(i,mtx)}});
   bodies.instanceMatrix.needsUpdate=wl.instanceMatrix.needsUpdate=wr.instanceMatrix.needsUpdate=true})}
 function particleSet(n,size,colr,init){n=Math.max(8,Math.round(n*QK));const pp=new Float32Array(n*3),cc=new Float32Array(n*3),st=[];for(let i=0;i<n;i++)st.push(init(i));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pp,3));g.setAttribute('color',new THREE.BufferAttribute(cc,3));
  const m=new THREE.PointsMaterial({size,sizeAttenuation:false,vertexColors:true,depthWrite:false,transparent:true});const pts=new THREE.Points(g,m);pts.frustumCulled=false;scene.add(pts);
  return {pts,st,pp,cc,base:col(colr),size}}

 // planets: smooth shaded in the shader, lit by the same sun
 const globe=(body,r,seg=32)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,seg,seg*3>>2),new THREE.ShaderMaterial({uniforms:{uS:{value:SUND},uT:bgU.uT},vertexShader:'varying vec3 vO,vN,vW;void main(){vO=normalize(position);vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform vec3 uS;uniform float uT;varying vec3 vO,vN,vW;${NOISE}void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vW),c,air=vec3(.3);float k=dot(n,uS),rim=pow(1.-max(dot(n,V),0.),3.);${body}
   gl_FragColor=vec4(c*(.07+1.02*smoothstep(-.12,.9,k))+air*rim*smoothstep(-.3,.7,k),1.);}`}));scene.add(m);return m};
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
  const pcl=col(0xd59a72);
  const planet=globe(`float w=vO.y*9.+.5*vn(vec2(vO.x*4.+uT*.01,vO.y*14.))+.22*vn(vec2(atan(vO.x,vO.z)*6.,vO.y*30.)),b=.5+.5*sin(w*1.35);c=mix(vec3(.2,.26,.46),vec3(.86,.62,.46),smoothstep(.25,.75,b));c=mix(c,vec3(.94,.82,.68),smoothstep(.8,.97,b)*.7);
   vec2 st=(vec2(atan(vO.x,vO.z),vO.y)-vec2(.7,-.32))*vec2(1.,2.2);c=mix(c,vec3(.7,.36,.28),1.-smoothstep(.2,.26,length(st)));air=vec3(.4,.4,.6);`,1,48);planet.scale.setScalar(1000);planet.position.set(-4600,-2600,-5600);
  const pring=new THREE.Mesh(new THREE.RingGeometry(1.38,1.78,72,1),new THREE.MeshBasicMaterial({color:pcl.clone().multiplyScalar(.55),side:THREE.DoubleSide}));pring.rotation.x=1.2;pring.rotation.y=.3;planet.add(pring);
  const cr=(a,b)=>`vec2 q=vec2(atan(vO.x,vO.z)*2.2,vO.y*4.);float m=vn(q*1.6)*.6+vn(q*5.)*.4,h=smoothstep(.62,.7,vn(q*3.+9.));c=mix(vec3(${a}),vec3(${b}),m)*(1.-.22*h);`;
  const moon=globe(cr('.52,.5,.56','.86,.84,.9'),220),far=globe(cr('.34,.24,.42','.6,.44,.62'),400);far.position.set(6200,-3800,-7400);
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
 else if(KIND===3){ // ----- GLACIER: drifting ice floes on a dark sea, icebergs, cold mist, falling snow, aurora ribbons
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
 else if(KIND===4){ // ----- VOLCANO: crusted lava sea with breathing seams, basalt stacks, a smoking cone, rising embers, ash
  plane(groundFrag(`vec2 q=p/380.+vec2(uT*.004,uT*.002),ip=floor(q),fp=fract(q);float f1=9.,f2=9.,id=0.;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+h22(ip+g)-fp;float d=dot(r,r);if(d<f1){f2=f1;f1=d;id=h21(ip+g);}else if(d<f2)f2=d;}
   float ed=sqrt(f2)-sqrt(f1),pul=.7+.3*sin(uT*.7+id*6.2831);
   c=mix(vec3(.11,.085,.08),vec3(.2,.15,.13),id)*(.9+.12*vn(p/60.));
   c=mix(c,vec3(.78,.3,.1)*pul,smoothstep(.06,.0,ed)*.85);c=mix(c,vec3(1.,.7,.34),smoothstep(.02,.0,ed)*pul*.7);if(ed<.035)al=.6;
   c=mix(c,vec3(.9,.4,.12)*pul,step(.985,vn(p/90.+uT*.02))*.5);`),GY);
  const basM=std(0x2c2626,.95),capM=std(0x3e3434,.95);
  for(const [x,z,h,r] of [[-2000,-1700,900,200],[2200,-1400,760,240],[-2700,400,560,180],[2600,600,680,200],[-900,-2800,820,220]])spire(x,z,h,r,basM,capM);
  const cone=new THREE.Mesh(new THREE.CylinderGeometry(260,1500,2000,8,1),std(0x2a2222,1));cone.position.set(3400,GY+1000,-5200);scene.add(cone);
  const mouth=new THREE.Mesh(new THREE.CylinderGeometry(230,230,20,8),lampMat({color:0xe07a30}));mouth.position.set(3400,GY+2005,-5200);scene.add(mouth);
  const PN=Math.round(26*QK)+6,plume=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),std(0x4a4442,1),PN);plume.frustumCulled=false;scene.add(plume);
  const pst=Array.from({length:PN},(_,i)=>({k:i/PN,ox:(Math.random()-.5)*160,oz:(Math.random()-.5)*160,r:Math.random()*6}));
  curtain(`uniform float uT,uDanger;varying vec3 vW;varying vec2 vUv;${NOISE}void main(){float n=fbm(vec2(vUv.x*10.+uT*.03,vUv.y*2.5-uT*.02));
   float a=smoothstep(.4,.75,n)*(1.-vUv.y)*smoothstep(0.,.08,vUv.x)*smoothstep(1.,.92,vUv.x)*(.35+.35*uDanger);gl_FragColor=vec4(mix(vec3(.22,.18,.17),vec3(.45,.32,.26),n),a);}`,5400,GY,2000,-Math.PI/2+.6,2.4);
  parts=particleSet(160,2,0xf0a060,i=>({x:(Math.random()-.5)*2600,y:-1300+Math.random()*1100,z:(Math.random()-.5)*2600,ph:Math.random()*tau,f:40+Math.random()*60}));
  anim.push(t=>{for(let i=0;i<PN;i++){const s=pst[i],k=(s.k+t*.025)%1,w=60+k*520;dm.position.set(3400+s.ox*(1+k*3)+k*900,GY+2040+k*1900,-5200+s.oz*(1+k*3));dm.rotation.set(s.r+t*.05,s.r,0);dm.scale.setScalar(w*(k<.1?k*10:1));dm.updateMatrix();plume.setMatrixAt(i,dm.matrix)}
   plume.instanceMatrix.needsUpdate=true;mouth.material.color.setRGB(.88,.48+.06*Math.sin(t*.8),.19)});
 }
 else if(KIND===5){ // ----- OCEAN REEF: turquoise sea with caustics, sandbars and coral, sea stacks, sail boats, gulls, a passing whale shadow
  plane(groundFrag(`float n=fbm(p/900.),isl=smoothstep(.63,.66,n),shal=smoothstep(.48,.63,n);
   c=mix(vec3(.04,.25,.36),vec3(.1,.52,.56),shal);
   float ca=abs(sin(fbm(p/150.+vec2(uT*.05,uT*.03))*13.+uT*.35));c+=vec3(.12,.18,.16)*step(.94,ca)*(.35+shal);
   c=mix(c,vec3(.74,.42,.38),step(.72,vn(p/48.))*shal*(1.-isl)*.5);
   vec2 wp=vec2(sin(uT*.018)*2300.,cos(uT*.018)*1500.);c*=1.-.28*smoothstep(240.,150.,length((p-wp)*vec2(1.,2.4)))*(1.-shal);
   c=mix(c,vec3(.86,.78,.58),isl);c=mix(c,vec3(.95,.97,.94),step(abs(n-.625),.005)*.8);
   c+=vec3(.1)*step(.97,fract((p.x+p.y*.3)/260.+uT*.04+vn(p/300.)*.8))*(1.-shal);`),GY);
  const stM=std(0x8a7a60,.95),grM=std(0x5a8a42,.95);
  for(const [x,z,h,r] of [[-2200,-1600,520,160],[2300,-1200,420,190],[-2600,700,360,150],[1200,-2600,600,170]])spire(x,z,h,r,stM,grM);
  const boatV=voxF(5,7,9,(x,y,z)=>{const ax=Math.abs(x);if(y===0)return ax<=1&&z>=1&&z<=7?'h':'';if(y===1)return ax<=2&&z>=0&&z<=8?(ax===2?'h':'d'):'';
   if(y>=2&&x===0&&z===4)return 'm';if(y>=2&&y<=6&&x===1&&z>=2&&z<=6-(y>>1)+1&&z<=6)return 's';if(y>=3&&y<=5&&x===-1&&z>=5&&z<=6)return 'r';return ''},7,8,7,{h:{c:col(0x6a4a30)},d:{c:col(0xb08a5a)},m:{c:col(0x3a3020)},s:{c:col(0xf4f0e4)},r:{c:col(PAL.a)}});
  const boats=[0,1,2,3].map(i=>({m:voxMesh(boatV,scene,false),a:i*1.6,r:1600+i*420,sp:(.006+i*.002)*(i%2?1:-1)}));for(const b of boats)b.m.scale.setScalar(2.6);
  anim.push(t=>{for(const b of boats){const a=b.a+t*b.sp,s=Math.sign(b.sp);b.m.position.set(Math.cos(a)*b.r,GY+4+Math.sin(t*1.3+b.a)*2,Math.sin(a)*b.r);b.m.rotation.set(Math.sin(t*1.1+b.a)*.06,Math.atan2(-Math.sin(a)*s,Math.cos(a)*s),0)}});
  flock(9,0xeeeae0,-600,1200,800);
 }
 else if(KIND===6){ // ----- DUSK CITY: blocks of towers whose windows light up as night falls, traffic along the avenues, a slow blimp
  const BL=420;
  plane(groundFrag(`vec2 g=mod(p,${BL}.);float road=min(1.,step(g.x,60.)+step(g.y,60.));vec2 bk=floor(p/${BL}.);
   c=mix(vec3(.17,.17,.2)*(.9+.2*h21(bk)),vec3(.09,.09,.11),road);if(h21(bk+7.)>.86&&road<.5)c=vec3(.13,.22,.14)*(.8+.3*vn(p/30.));
   float lane=step(abs(g.x-30.),1.5)*step(.5,fract(p.y/40.))+step(abs(g.y-30.),1.5)*step(.5,fract(p.x/40.));c+=vec3(.25,.22,.12)*lane*.5;
   c+=vec3(1.,.72,.38)*step(length(mod(p,140.)-vec2(70.)),6.)*road*(1.-uDay)*.9;`),GY);
  const bpos=[],seed=[];
  for(let bx=-11;bx<=11;bx++)for(let bz=-11;bz<=11;bz++){const cx=bx*BL+BL/2+30,cz=bz*BL+BL/2+30,r=Math.hypot(cx,cz);if(r<500||r>4800)continue;
   const n=1+Math.floor(Math.random()*3);for(let j=0;j<n;j++){const w=90+Math.random()*130,dd=80+Math.random()*130,h=(120+Math.random()**2*900)*(r<1500?.5:1);bpos.push([cx+(j-(n-1)/2)*(BL-60)/n*.9,cz+(Math.random()-.5)*60,w*.9*(n>1?.6:1),h,dd]);seed.push(Math.random())}}
  const BN=bpos.length,bGeo=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);bGeo.setAttribute('aSeed',new THREE.InstancedBufferAttribute(new Float32Array(seed),1));
  const bMat=new THREE.ShaderMaterial({uniforms:bgU,vertexShader:`attribute float aSeed;varying vec3 vW,vN;varying float vS;void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(m)*normal);vS=aSeed;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`uniform float uDay,uDanger;uniform vec3 uFog,uHaze;varying vec3 vW,vN;varying float vS;${NOISE}
   void main(){vec3 base=mix(vec3(.2,.2,.25),vec3(.34,.29,.28),vS);float lit=max(dot(vN,normalize(vec3(-.5,.8,.6))),0.);vec3 c=base*(.5+.5*lit*(.35+.65*uDay))*mix(.55,1.05,smoothstep(0.,320.,vW.y-(${GY}.)));float al=1.;
    if(abs(vN.y)<.5){vec2 f=vec2(abs(vN.x)>.5?vW.z:vW.x,vW.y-(${GY}.));vec2 cell=floor(f/vec2(16.,22.)),fr=fract(f/vec2(16.,22.));
     float win=step(.25,fr.x)*step(fr.x,.75)*step(.3,fr.y)*step(fr.y,.78)*step(30.,f.y);float on=step(h21(cell+vS*31.),.08+.6*(1.-uDay));
     c=mix(c,mix(vec3(.1,.12,.16),vec3(1.,.8,.5),on),win*.85);if(on*win>.5)al=.6;}
    else c=base*.75;
    c=mix(c,uHaze,.25);c=mix(c,c*vec3(1.08,.62,.56),uDanger*.45);c=mix(c,uFog,smoothstep(3000.,14000.,length(vW-cameraPosition)));gl_FragColor=vec4(c,al);}`});
  const towers=new THREE.InstancedMesh(bGeo,bMat,BN);bpos.forEach(([x,z,w,h,dd],i)=>{dm.position.set(x,GY,z);dm.rotation.set(0,0,0);dm.scale.set(w,h,dd);dm.updateMatrix();towers.setMatrixAt(i,dm.matrix)});dm.scale.set(1,1,1);towers.frustumCulled=false;scene.add(towers);
  const blimpV=voxF(13,5,5,(x,y,z)=>{const ex=x/6.5,ey=(y-2)/2.5,ez=(z-2)/2.5;if(ex*ex+ey*ey+ez*ez>1)return '';return Math.abs(x)===2?'b':y===0&&Math.abs(x)<2&&z===2?'k':'g'},18,18,18,{g:{c:col(0xbab6ae)},b:{c:col(PAL.a)},k:{c:col(0x3a3a44)}});
  const blimp=voxMesh(blimpV,scene,false);
  parts=particleSet(220,2,0xfff0d0,i=>{const ax=Math.random()<.5,dir=Math.random()<.5?1:-1;return {ax,dir,l:(Math.floor(Math.random()*14)-7)*BL+30+dir*10,x:(Math.random()-.5)*5000,y:GY+6,z:0,ph:Math.random()*tau,f:80+Math.random()*90,car:1}});
  anim.push(t=>{const a=t*.01;blimp.position.set(Math.cos(a)*2300,-420+Math.sin(t*.3)*20,Math.sin(a)*1700-300);blimp.rotation.y=-a});
 }
 else if(KIND===7){ // ----- MOON BASE: cratered regolith, Earth hanging in the sky, domes with lit windows, a rover, drifting dust
  plane(groundFrag(`c=vec3(.34,.34,.36)*(.8+.35*fbm(p/700.))+.05*vn(p/40.);
   for(int k=0;k<2;k++){float sc=k==0?520.:170.;vec2 q=p/sc+float(k)*7.,ip=floor(q),fp=fract(q)-.5-(h22(ip)-.5)*.4;float d=length(fp),rr=.1+.22*h21(ip+5.),has=step(.4,h21(ip+9.));
    c*=1.-has*(.28*smoothstep(rr,rr*.5,d)-.22*smoothstep(.04,0.,abs(d-rr)));}`),GY);
  const earth=globe(`vec2 q=vec2(atan(vO.x,vO.z)*1.9,vO.y*3.2);float ld=fbm(q*1.3+2.)+.25*vn(q*5.),cl=fbm(q*vec2(1.6,3.)+vec2(uT*.01,4.));c=mix(vec3(.07,.2,.42),vec3(.12,.36,.56),smoothstep(.4,.52,ld));c=mix(c,mix(vec3(.26,.42,.22),vec3(.6,.5,.34),smoothstep(.55,.75,ld)),smoothstep(.52,.54,ld));
   c=mix(c,vec3(.93,.95,.98),max(smoothstep(.44,.6,cl)*.85,smoothstep(.82,.88,abs(vO.y)+.06*vn(q*4.))));air=vec3(.35,.6,1.);`,1,48);earth.scale.setScalar(900);earth.position.set(-4600,900,-9000);earth.rotation.z=.35;
  const domeM=std(0xa8a6a2,.7),winM=lampMat({color:0xf0d8a0}),domes=[];
  for(const [x,z,r] of [[-2100,-1700,170],[-1750,-2050,110],[2300,-1500,150],[2650,-1800,90],[-700,-2700,130]]){const d=new THREE.Mesh(new THREE.SphereGeometry(r,10,5,0,tau,0,Math.PI/2),domeM);d.position.set(x,GY,z);scene.add(d);
   const w=new THREE.Mesh(new THREE.BoxGeometry(r*.5,r*.12,r*1.94),winM);w.position.set(x,GY+r*.35,z);scene.add(w);domes.push(d)}
  const mast=new THREE.Mesh(new THREE.BoxGeometry(14,420,14),std(0x8a8a8c,.8));mast.position.set(-1500,GY+210,-1500);scene.add(mast);
  const beacon=new THREE.Mesh(new THREE.BoxGeometry(26,18,26),lampMat({color:0xd05040}));beacon.position.set(-1500,GY+430,-1500);scene.add(beacon);
  const roverV=voxF(7,3,5,(x,y,z)=>{const ax=Math.abs(x);if(y===0)return (ax===3)&&(z===0||z===4)?'k':'';if(y===1)return ax<=3&&z>=1&&z<=3?'w':'';return x===-2&&z===2?'a':x>=1&&x<=2&&z>=1&&z<=3?'c':''},16,14,16,{k:{c:col(0x2a2a30)},w:{c:col(0xe8e6e0)},a:{c:col(PAL.a)},c:{c:col(0x3a5a7a)}});
  const rover=voxMesh(roverV,scene,false);
  parts=particleSet(110,1,0xd8d8dc,i=>({x:(Math.random()-.5)*2800,y:-1450+Math.random()*500,z:(Math.random()-.5)*2800,ph:Math.random()*tau,f:6+Math.random()*10}));
  anim.push(t=>{const a=t*.03;rover.position.set(-400+Math.cos(a)*900,GY+2,-1700+Math.sin(a)*500);rover.rotation.y=-a;earth.rotation.y=t*.006;beacon.material.color.setScalar(.25).lerp(tc.set(0xd05040),.5+.5*Math.sin(t*1.6))});
 }
 function updParts(dt){if(!parts)return;const {st,pp,cc,base}=parts;
  for(let i=0;i<st.length;i++){const s=st[i];let k=1;
   if(KIND===0){s.x+=Math.sin(T*.3*s.f+s.ph)*12*dt;s.y+=Math.cos(T*.4*s.f+s.ph)*8*dt;s.z+=Math.cos(T*.25*s.f+s.ph*2)*12*dt;k=.25+.75*Math.max(0,Math.sin(T*s.f+s.ph))**2*(1+.6*bgU.uEnd.value)}
   else if(KIND===2){s.x+=s.f*(1+danger*2+wxI*4)*dt;s.y+=Math.sin(T+s.ph)*6*dt;if(s.x>1400)s.x-=2800;k=.75+.25*Math.sin(s.ph)}
   else if(KIND===4){s.y+=s.f*dt*(1+danger);s.x+=Math.sin(T*.7+s.ph)*14*dt;s.z+=Math.cos(T*.6+s.ph)*14*dt;if(s.y>-150)s.y-=1150;k=Math.max(0,Math.min(1,(-150-s.y)/300))*(.6+.4*Math.sin(T*3+s.ph))}
   else if(KIND===6){s.x+=s.dir*s.f*dt;if(s.x>2600)s.x-=5200;if(s.x<-2600)s.x+=5200;const ax=s.ax?s.x:s.l,az=s.ax?s.l:s.x;pp[i*3]=ax;pp[i*3+1]=s.y;pp[i*3+2]=az;
    const kk=.55+.45*(1-bgU.uDay.value);if(s.dir>0){cc[i*3]=1*kk;cc[i*3+1]=.92*kk;cc[i*3+2]=.75*kk}else{cc[i*3]=.85*kk;cc[i*3+1]=.22*kk;cc[i*3+2]=.18*kk}continue}
   else if(KIND===7){s.x+=Math.sin(T*.1+s.ph)*s.f*dt;s.z+=Math.cos(T*.1+s.ph)*s.f*dt;s.y+=Math.sin(T*.3+s.ph)*3*dt;k=.5+.3*Math.sin(s.ph)}
   else{s.y-=s.f*dt*(KIND===3?1+wxI*2.5:1);s.x+=Math.sin(T*.5+s.ph)*10*dt+(KIND===3?wxI*260*dt:0);if(s.x>1400)s.x-=2800;if(s.y<-900)s.y+=1300;k=.85+.15*Math.sin(s.ph)}
   pp[i*3]=s.x;pp[i*3+1]=s.y;pp[i*3+2]=s.z;cc[i*3]=base.r*k;cc[i*3+1]=base.g*k;cc[i*3+2]=base.b*k}
  parts.pts.geometry.attributes.position.needsUpdate=parts.pts.geometry.attributes.color.needsUpdate=true}

 // ---------- weather fronts: rain / blizzard / sand gusts / ash / meteor showers (line streaks around the arena) ----------
 const WX=[['rain',0xb8c8d0,520,.42],['meteor',0xfff0d8,36,.9],['sand',0xf0d8b0,380,.5],['snow',0xf4f8ff,420,.8],['ash',0x9a9290,300,.6],['rain',0xd0e4ec,520,.42],['rain',0xb8b8c8,520,.42],['meteor',0xfff4e8,36,.9]][KIND];
 const wxN=Math.max(12,Math.round(WX[2]*QK*(RED?.5:1))),wxP=new Float32Array(wxN*6),wxS=[];
 const wxG=new THREE.BufferGeometry();wxG.setAttribute('position',new THREE.BufferAttribute(wxP,3));
 const wxM=new THREE.LineBasicMaterial({color:WX[1],transparent:true,opacity:0,depthWrite:false}),wxL=new THREE.LineSegments(wxG,wxM);wxL.frustumCulled=false;wxL.visible=false;scene.add(wxL);
 const R1=(a,b)=>a+Math.random()*(b-a);
 function wxSpawn(o,any){const ty=WX[0];
  if(ty==='meteor'){const a=R1(0,tau),r=R1(4000,7000);Object.assign(o,{x:Math.cos(a)*r,y:R1(1200,3200),z:Math.sin(a)*r,vx:R1(-1,1)*1400,vy:-R1(900,1500),vz:R1(-1,1)*1400,len:.1,wait:any?R1(0,6):R1(.5,5)});return o}
  Object.assign(o,{x:R1(-1300,1300),y:any?R1(-700,900):900,z:R1(-1300,1300),wait:0});
  if(ty==='rain')Object.assign(o,{vx:120,vy:-R1(1300,1700),vz:40,len:.022});
  else if(ty==='snow')Object.assign(o,{vx:R1(220,380),vy:-R1(140,230),vz:R1(-30,30),len:.03});
  else if(ty==='sand'){Object.assign(o,{x:any?R1(-1400,1400):-1400,y:R1(-500,300),vx:R1(900,1300),vy:-R1(5,30),vz:R1(60,160),len:.022})}
  else Object.assign(o,{vx:R1(20,60),vy:-R1(80,130),vz:R1(-20,30),len:.05});
  return o}
 for(let i=0;i<wxN;i++)wxS.push(wxSpawn({},true));
 let wxI=0,wxOn=0,wxNext=T+R1(35,70),bolt=0,boltNext=0;
 const rainy=WX[0]==='rain';
 function updWeather(dt){
  if(T>wxNext){wxOn=wxOn?0:1;wxNext=T+(wxOn?R1(18,26):R1(60,110))}
  wxI+=((VFX.opt.weather&&wxOn?1:0)-wxI)*Math.min(1,dt*.4);
  wxL.visible=wxI>.01;if(!wxL.visible)return;
  for(let i=0;i<wxN;i++){const o=wxS[i];
   if(o.wait>0){o.wait-=dt;wxP.fill(0,i*6,i*6+6);continue}
   o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;
   if(WX[0]==='meteor'){if(o.y<-400)wxSpawn(o)}else{if(o.y<-700||o.x>1500)wxSpawn(o);if(i/wxN>wxI){wxP.fill(0,i*6,i*6+6);continue}}
   wxP[i*6]=o.x;wxP[i*6+1]=o.y;wxP[i*6+2]=o.z;wxP[i*6+3]=o.x-o.vx*o.len;wxP[i*6+4]=o.y-o.vy*o.len;wxP[i*6+5]=o.z-o.vz*o.len}
  wxG.attributes.position.needsUpdate=true;wxM.opacity=WX[3]*Math.min(1,wxI*1.5);
  if(rainy&&(KIND===0||KIND===6)&&wxI>.7&&!VFX.reduced()&&T>boltNext){boltNext=T+R1(7,14);bolt=1}
 }
 // ---------- day / night: a slow 4-minute loop for the biomes with an atmosphere ----------
 const DAYAMP=[1,0,1,1,.6,1,1,0][KIND],skyTop=col(PAL.top),skyHor=col(PAL.hor),skyBot=col(PAL.bot),nightT=col(0x05070f),nightH=col(KIND===6?0x55384a:0x161c2e),overC=col(0x6a7078),boltC=col(0xdce0f0);
 const floorL=lgt(PAL.floor);let dayV=1,dusk=0,nightK=0;const duskC=col(0xff9c60),moonC=col(0x9cb8f0);
 function dayNight(dt){
  let dn=1;if(DAYAMP&&VFX.opt.cycle)dn=.5+.5*Math.cos(T/240*tau+(KIND===6?1.9:0));else if(KIND===6)dn=.35;
  dusk=4*dn*(1-dn)*DAYAMP;const night=nightK=(1-dn)*DAYAMP*.8,oc=wxI*(rainy?.45:WX[0]==='meteor'?0:.25);bolt=Math.max(0,bolt-dt*1.6);dayV=1-night;
  skyU.uTop.value.copy(skyTop).lerp(nightT,night).lerp(overC,oc*.5).lerp(boltC,bolt*.45);
  skyU.uHor.value.copy(skyHor).lerp(nightH,night*.85).lerp(overC,oc*.6).lerp(boltC,bolt*.5);
  skyU.uBot.value.copy(skyBot).lerp(nightT,night*.6);
  const lk=VFX.opt.light;sun.intensity=SUNI*lk*(1-.55*night)*(1-.35*oc);hemi.intensity=(HEMI*(1-.3*night)*(1-.15*oc)+bolt*.5)*(.5+.5*lk)*(1-.3*Math.max(0,VFX.opt.shadow-1));sun.shadow.radius=Math.min(1,VFX.opt.shadow);fill.intensity=.3*lk;envU.uEnvK.value=.35+.65*dayV;litU.uRefl.value=VFX.opt.refl;
  litU.uSunK.value.copy(sun.color).multiplyScalar(sun.intensity);litU.uFl.value.copy(floorL).multiplyScalar(hemi.intensity*.8+sun.intensity*SUND.y)
  bgU.uDay.value=Math.max(.15,dayV*(1-.3*oc))}
 // ---------- local lamps: everything that shines for real lights the floor, walls and ships around it ----------
 const flr=[];let flrI=0;
 function flare(x,z,h,c,r,k,dur){flr[flrI++%6]={x,y:fl(x,z)+h,z,c:col(c),r,k:RED?k*.5:k,t:0,dur}} // a short soft light that only fades
 function lamps_(dt,SP,SB){if(!LN)return;const L=[],add=(x,y,z,r,k,c)=>{if(k>.02)L.push({x,y,z,r,k,c,w:k*r})};
  for(const f of flr){f.t+=dt;if(f.t<f.dur)add(f.x,f.y,f.z,f.r,f.k*(1-f.t/f.dur)**2,f.c)}
  for(const b of SB){if(MEV.hidden(room,b.x,b.y))continue;const y=fl(b.x,b.y)+BR+(b.z||0)+8;if(b.bomb)add(b.x,y,b.y,130,.75+.2*Math.sin(T*4),Kd83a3a);else if(b.t==='fb'||b.t==='co')add(b.x,y,b.y,130,.7,b.t==='co'?K9cc8ff:Kf09040);else if(b.hot>0)add(b.x,y,b.y,105,.8,Kf09040)}
  for(let i=0;i<N;i++){const p=SP[i];if(p.lives<=0||p.disabled)continue;const [x,z]=toW(i,p.u,PY),y=fl(p.u,PY)+14;
   if(room.P[i].shd>0)add(x,y,z,shieldR(p)*1.5,.55,PC[i]);else if(p.mag)add(x,y,z,Math.min(220,(p.pulse?pulseRange(p):reach(p))*1.25),.3+.45*Math.min(1,p.ch/charge(p)),p.pulse?Kf4f0e6:PC[i]);else if(p.ult>=1)add(x,y,z,90,.3,PC[i])}
  if(volc&&volc.visible)add(0,volcY+130,0,380,.95,Kf09040);
  if(wl.k>.02)add(wl.x,20,wl.z,250,.6*wl.k,Kf09040);
  L.sort((a,b)=>b.w-a.w);for(let i=0;i<LN;i++){const o=L[i];if(o){litU.uLt.value[i].set(o.x,o.y,o.z,o.r);litU.uLtC.value[i].copy(o.c).multiply(o.c).multiplyScalar(o.k*1.3*VFX.opt.light)}else litU.uLtC.value[i].setScalar(0)}}
 // ---------- voxel debris: cubes with gravity that bounce on the floor and fade ----------
 const DN=Math.round(240*QK),dbM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial(),DN),dbs=[];dbM.frustumCulled=false;world.add(dbM);
 for(let i=0;i<DN;i++){dbs.push({t:9,life:1,x:0,y:-999,z:0,s:0});dbM.setColorAt(i,tc.set(0))}
 let dbI=0;
 function debris(x,y,z,n,colors,sp=160,up=160,size=4,life=1.1,grav=1,grow=0){if(!(VFX.opt.parts>0))return;n=Math.max(1,Math.round(n*VFX.opt.parts));size*=VFX.opt.partSize;
  for(let j=0;j<n;j++){const k=dbI,o=dbs[k];dbI=(dbI+1)%DN;const a=Math.random()*tau,v=sp*(.35+.65*Math.random());
   Object.assign(o,{t:0,life:life*(.7+.6*Math.random()),x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:up*(.5+Math.random()*.8),rx:Math.random()*6,ry:Math.random()*6,s:size*(.6+.8*Math.random()),g:grav,grow});
   dbM.setColorAt(k,tc.set(colors[j%colors.length]))}dbM.instanceColor.needsUpdate=true}
 function updDebris(dt){for(let i=0;i<DN;i++){const o=dbs[i];let s=0;
  if(o.t<o.life){o.t+=dt;o.vy-=520*o.g*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;
   if(o.g>0&&Math.hypot(o.x,o.z)<A+40){const fh=fl(o.x,o.z)+o.s/2;if(o.y<fh){o.y=fh;o.vy*=-.35;o.vx*=.72;o.vz*=.72}}
   if(o.grow){o.vx*=1-dt;o.vz*=1-dt}const k=o.t/o.life;s=o.s*(1+k*o.grow)*(k>.7?(1-k)/.3:1)}
  dm.position.set(o.x,o.y,o.z);dm.rotation.set(o.rx+o.t*4,o.ry+o.t*3,0);dm.scale.setScalar(Math.max(.001,s));dm.updateMatrix();dbM.setMatrixAt(i,dm.matrix)}dbM.instanceMatrix.needsUpdate=true}
 // ---------- scorch decals left by bombs ----------
 const scorch=[0,1,2,3,4,5].map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(2.3,2.3),new THREE.ShaderMaterial({uniforms:{uO:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv*2.3-1.15;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uO;varying vec2 v;void main(){float a=atan(v.y,v.x),r=length(v)+.07*sin(a*5.)+.04*sin(a*11.+2.);gl_FragColor=vec4(.04,.03,.024,uO*(1.-smoothstep(.35,1.02,r)));}',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.rotation.x=-Math.PI/2;m.visible=false;world.add(m);return {m,t:99}});let scI=0;
 const scorchAt=(x,y,r)=>{const o=scorch[scI++%6];o.t=0;o.m.position.set(x,fl(x,y)+.8,y);o.m.scale.setScalar(r)};
 // ---------- victory podium: the last ship standing rises on a voxel pillar in the middle ----------
 const pod=new THREE.Group();pod.visible=false;world.add(pod);
 for(const [w,h,y,m] of [[90,20,-10,hullDark],[74,24,-32,hull],[60,22,-55,hullLight]]){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),m);b.position.y=y;b.castShadow=b.receiveShadow=true;pod.add(b)}
 const podTrim=new THREE.Mesh(new THREE.BoxGeometry(92,3,92),new THREE.MeshBasicMaterial({color:PAL.a}));podTrim.position.y=-1;pod.add(podTrim);
 let podium=null;
 function podiumStart(w){if(podium?.ship)pod.remove(podium.ship);const sh=seats[w].ship.clone();sh.position.set(0,1,0);sh.rotation.set(0,0,0);sh.scale.setScalar(1.25);sh.visible=true;pod.add(sh);podium={t:0,w,ship:sh,cf:0};podTrim.material.color.set(PCs[w])}
 function updPodium(dt){if(!podium){pod.visible=false;return}podium.t+=dt;const t=podium.t,up=t<1.2?1-Math.pow(1-t/1.2,3):t>8?Math.max(0,1-(t-8)/1.2):1;
  pod.visible=true;pod.position.set(0,-70+up*70,0);podium.ship.rotation.y+=dt*.7;
  if(t<4.5&&(podium.cf-=dt)<=0){podium.cf=.3;debris(0,pod.position.y+30,0,8,[PCs[podium.w],0xf4f0e6,PAL.a],120,420,3.5,2.4,.45)}
  if(t>9.2){pod.remove(podium.ship);podium=null;pod.visible=false}}
 // ---------- replay recorder: the last few seconds of balls + paddles, kept client-side ----------
 const REC=[],RECMAX=4.2;let clip=null,pend=null,rp=null,lastF=null,photoF=null,hold=0,autoAt=0,evBuf=[],lastNow=0,orbitA=0;
 const fol=new THREE.Vector3(),look2=new THREE.Vector3(),camUp=new THREE.Vector3(0,1,0),Yax=new THREE.Vector3(0,1,0),sph=new THREE.Spherical();
 const snap=()=>({t:T,ev:evBuf.splice(0),b:room.balls.map(b=>({...b,z:b.z||0,vx:b.vx||0,vy:b.vy||0})),
  p:room.P.map(p=>Object.assign(Object.create(p),{u:p.u,vu:p.vu,aim:p.aim,mag:p.mag,pulse:p.pulse,lives:p.lives,disabled:p.disabled,ch:p.ch,guard:p.guard}))});
 const tagEl=()=>{let e=document.getElementById('vfxTag');if(!e){e=document.createElement('div');e.id='vfxTag';e.setAttribute('role','status');document.body.appendChild(e)}return e};
 function startReplay(auto){if(!clip||clip.f.length<4){VFX.toast('No goal recorded yet');return}rp={c:clip,t:0,sp:.5,i:0,auto};const e=tagEl();e.hidden=false;e.textContent='REPLAY · ½ speed'+(clip.big?' · knockout':'')}
 function endReplay(){rp=null;const e=document.getElementById('vfxTag');if(e)e.hidden=true}
 const WALLC=[[0x8a8a70,0x5a6a3a],[0xffe0a0,0xd8dce8],[0xe8c090,0xb88a5a],[0xe0f0ff,0x9cc4dc],[0xf09050,0x3a3030],[0xd8f4f8,0x9ad8dc],[0xb0b0b0,0x6a6a70],[0xc8c8c8,0x8a8a8c]][KIND];
 // ---------- the final passes (gfx.js) ----------
 const gl2=WG2||!!renderer.extensions.get('WEBGL_depth_texture'),G0=LK.g,PIC=GFX.post({renderer,LAMP,hdr:WG2&&!LO&&!!renderer.extensions.get('EXT_color_buffer_float'),depth:gl2&&(!LO||RETRO),grade:G0,uAir:skyU.uHor.value,ink:col(PAL.bg).multiplyScalar(.5),haze:LK.haze,shim:KIND===2&&!RED}),finalU=PIC.U;
 // the mirror: the same view from below the floor, at half size, without floor and platform
 const mCam=new THREE.PerspectiveCamera(),mV=new THREE.Matrix4(),mP=new THREE.Plane(),mq4=new THREE.Vector4(),mN=new THREE.Vector3(),mF=new THREE.Matrix4().makeScale(-1,1,1),mS=new THREE.Matrix4().makeScale(1,-1,1),hidden=[];mCam.matrixAutoUpdate=false;
 const hideAll=(L,f)=>{for(const o of L)if(o.visible&&f(o)){o.visible=false;hidden.push(o)}},showAll=()=>{for(const o of hidden)o.visible=true;hidden.length=0};
 const isBg=o=>o!==world&&!o.isLight,noMir=o=>o.userData.noMir,hideWorld=on=>{if(on)hideAll([world,wxL],()=>true);else showAll()};
 function mirror(){mirU.uMirK.value=MIRR&&VFX.opt.refl>.05?1:0;if(!mirU.uMirK.value)return;
  mV.copy(world.matrixWorld).multiply(mS).multiply(vecM.copy(world.matrixWorld).invert());mCam.matrixWorldInverse.copy(mF).multiply(camera.matrixWorldInverse).multiply(mV);mCam.matrixWorld.copy(mCam.matrixWorldInverse).invert();mCam.matrix.copy(mCam.matrixWorld);
  const e=mCam.projectionMatrix.copy(camera.projectionMatrix).elements;e[8]*=-1;
  // cut away what is below the floor: the near plane is laid into it
  mP.setFromNormalAndCoplanarPoint(mN.set(0,1,0).transformDirection(world.matrixWorld),vec.set(0,-1,0).applyMatrix4(world.matrixWorld)).applyMatrix4(mCam.matrixWorldInverse);mq4.set(mP.normal.x,mP.normal.y,mP.normal.z,mP.constant);
  const qx=(Math.sign(mq4.x)+e[8])/e[0],qy=(Math.sign(mq4.y)+e[9])/e[5],qw=(1+e[10])/e[14],k=2/(mq4.x*qx+mq4.y*qy-mq4.z+mq4.w*qw);e[2]=mq4.x*k;e[6]=mq4.y*k;e[10]=mq4.z*k+1;e[14]=mq4.w*k;
  mCam.projectionMatrixInverse.copy(mCam.projectionMatrix).invert();mirU.uMirM.value.copy(mCam.projectionMatrix).multiply(mCam.matrixWorldInverse).multiply(world.matrixWorld);
  mirU.uMirM.value.elements[0]*=1;hideAll(scene.children,isBg);hideAll(world.children,noMir);const ck=cock.group.visible;cock.group.visible=false;ballL.uMirP.value=1;
  renderer.setClearColor(0,0);renderer.setRenderTarget(mirR);renderer.render(scene,mCam);renderer.setClearColor(PAL.bg,1);ballL.uMirP.value=0;cock.group.visible=ck;showAll()}
 let envT=0;
 // the fastest balls on the screen leave a soft smear: their place now and one frame ago
 const mvId=new Int32Array(6).fill(-1),mvP=new Float32Array(12),mvN=new Int32Array(6),mvQ=new Float32Array(12);
 function smear(SB){if(!(VFX.opt.blur>0)||RETRO||!SB)return;let n=0;const e5=camera.projectionMatrix.elements[5];
  for(let i=0;i<SB.length&&n<6;i++){const b=SB[i];if(b.cap>=0||b.vx*b.vx+b.vy*b.vy<14400)continue;
   vec.set(b.x,fl(b.x,b.y)+(b.z||0)+BR,b.y).applyMatrix4(world.matrixWorld).applyMatrix4(camera.matrixWorldInverse);const w=-vec.z;if(w<camera.near)continue;vec.applyMatrix4(camera.projectionMatrix);
   const x=vec.x*.5+.5,y=vec.y*.5+.5;let j=0;while(j<6&&mvId[j]!==b.id)j++;const vx=j<6?x-mvP[j*2]:0,vy=j<6?y-mvP[j*2+1]:0;
   mvN[n]=b.id;mvQ[n*2]=x;mvQ[n*2+1]=y;PIC.move(n++,x,y,vx,vy,BR*1.12*e5/(2*w))}
  for(let i=0;i<6;i++)mvId[i]=i<n?mvN[i]:-1;mvP.set(mvQ)}
 function picture(dt,SB){ // reflections first, then the scene, then the final passes
  scene.updateMatrixWorld();scene.autoUpdate=false;const sh=renderer.shadowMap;sh.autoUpdate=false;
  if(envM&&(envT-=dt)<=0){envT=.14;envM.step(hideWorld)}mirror();
  sh.autoUpdate=true;renderer.setRenderTarget(PIC.rt);renderer.render(scene,camera);scene.autoUpdate=true;
  smear(SB);PIC.run(camera,dt,{retro:RETRO,calm:VFX.reduced()||VFX.photoOn})}

 // ---------- camera fit ----------
 const vec=new THREE.Vector3(),vecM=new THREE.Matrix4();
 function project(x,y,h){if(FPV.was&&COCKPIT.hides(x,y,h))return [-9999,-9999];vec.set(x,h,y).applyMatrix4(world.matrixWorld);if(FPV.was){vec.applyMatrix4(camera.matrixWorldInverse);if(vec.z>-12)return [-9999,-9999];FPV.px=H/(2*Math.tan(camera.fov*Math.PI/360)*-vec.z);vec.applyMatrix4(camera.projectionMatrix)}else vec.project(camera);return [(1+vec.x)*W/2,(1-vec.y)*H/2]}
 let size='',camPos=new THREE.Vector3(),look=new THREE.Vector3();
 function fit(){
  world.quaternion.identity();world.position.set(0,0,0);world.updateMatrixWorld(true);
  renderer.setPixelRatio(Math.min(QL==='high'?2:1.5,d));renderer.setSize(W,H,false);
  camera.aspect=W/H;camera.clearViewOffset();
  const a=(deep?Math.max(18,cfg.angle*.55):cfg.angle)*Math.PI/180;camera.fov=deep?66:45;camera.updateProjectionMatrix();
  camera.up.set(0,Math.cos(a),-Math.sin(a));camUp.copy(camera.up);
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
  // Pixel size in CSS px from the Settings slider: 1 = as fine as the screen, more = the retro look.
  const PX=RETRO?Math.max(2,Math.round(cfg.pix)):Math.max(1,Math.round(cfg.pix)),fine=PX>1?1/PX:Math.min(d,QT==='ultra'?2:HI?1.5:1)*VFX.opt.res*VFX.dyn;pixSize=RETRO?PX:1;
  const lw=Math.max(64,Math.round(W*fine)),lh=Math.max(48,Math.round(H*fine));PIC.size(lw,lh,RETRO);mirR?.setSize(Math.max(64,lw>>1),Math.max(48,lh>>1));
  const pr=renderer.getPixelRatio();for(const [pts,sz] of starSets)pts.material.size=sz*Math.max(1,fine)/pr;if(parts)parts.pts.material.size=parts.size*Math.max(1,fine*1.4)/pr;
 }

 // ---------- event hooks: small, readable reactions; nothing strobes ----------
 const shipW=s=>{const p=room.P[s],[x,z]=toW(s,p?.u||0,PY);return [x,fl(x,z)+8,z]};
 // visual-only part (also re-fired while a replay plays back)
 function fxVis(e){
  const [k,x,y,s]=e,fh=(a,b)=>fl(a,b);
  lo.fx(e); // tacticals and new ultimates (loadout.js); ignores the rest
  if(k==='g'){flare(x,y,24,PCs[s]||'#ffffff',210,.9,.7);ripple(x,y,PCs[s]||'#ffffff',380);debris(x,fh(x,y)+6,y,12+4*(e[4]||1),[PCs[s]||0xffffff,0xf4f0e6,PCs[s]||0xffffff],170,220,4.5,1.2)}
  else if(k==='h'){flare(x,y,16,PCs[s]||'#ffffff',85,.55,.28);debris(x,fh(x,y)+10,y,5,[PCs[s]||0xffffff,0xffffff],130,90,2.5,.45,.6)}
  else if(k==='wall'){debris(x,fh(x,y)+12,y,5,WALLC,110,130,3,.75)}
  else if(k==='boom'){flare(x,y,40,0xff9a50,330,1.3,.9);ripple(x,y,'#e05a4a',560);debris(x,fh(x,y)+8,y,26,[0x2a2422,0xd85a3a,0xf0a050,0x5a5250],300,280,6,1.6);debris(x,fh(x,y)+14,y,6,[0x5a5658,0x6a6668],40,50,6,2,-.08,1.2);scorchAt(x,y,70)}
  else if(k==='out'){const [gx,gz]=toW(x,0,A);flare(gx,gz,40,0xffa860,300,1.1,1);ripple(gx,gz,PCs[x]||'#ffffff',600);const [sx,sy,sz]=shipW(x);
   debris(sx,sy,sz,40,[0xecebe6,PCs[x]||0xffffff,0x2a2c38,PCs[x]||0xffffff,0xf0a050],280,320,6,1.8);debris(sx,sy+6,sz,8,[0x55555c,0x66666c,0x48484e],50,50,6,2,-.1,1.2)}
  else if(k==='phoenix'){flare(x,y,30,0xf0c050,240,.8,1);ripple(x,y,'#f0c050',600);debris(x,fh(x,y)+6,y,24,[0xf0c050,0xf4f0e6,0xe8944a],140,120,4,2,-.25)}
  else if(k==='sw'){ripple(0,0,'#'+accC.getHexString(),700);debris(0,BOWLZ-20,0,24,[PAL.a,0xf4f0e6],220,160,4,1.4)}
  else if(k==='pu'){ripple(x,y,'#f4f0e6',300);debris(x,fh(x,y)+4,y,6,[0xf4f0e6,PAL.a],40,260,3,1,.5)}
  else if(k==='pg'){ripple(x,y,PCs[s]||'#ffffff',360);debris(x,fh(x,y)+6,y,12,[PCs[s]||0xffffff,0xf4f0e6],150,220,3.5,1)}
  else if(k==='tr'){ripple(x,y,'#f0c050',420);debris(x,fh(x,y)+8,y,10+2*(e[5]>200?4:0),[0xf0c050,PCs[s]||0xffffff,0xf4f0e6],120,320,3.5,1.5,.5)}
  else if(k==='cb'&&seats[s]){const [sx,sy,sz]=shipW(s);debris(sx,sy+4,sz,4+2*(e[4]||2),[PCs[s],0xf4f0e6],70,300,3,1.1,.6)}
  else if(k==='sp'){debris(x,fh(x,y)+10,y,10,[0xf4f0e6,0xd8d2c4],160,120,3,.7)}
  else if(k==='ko'){ripple(x,y,PCs[s]||'#ffffff',520)}
  else if(k==='ls'&&seats[s]){const [gx,gz]=toW(s,0,A);ripple(gx,gz,'#d85a5a',480)}
  else if(k==='rsp'&&seats[s]){const [sx,sy,sz]=shipW(s);ripple(sx,sz,PCs[s],360);debris(sx,sy,sz,14,[PCs[s],0xf4f0e6],60,260,3.5,1.4,-.2)}
  else if(k==='crown'&&seats[s]){const [sx,sy,sz]=shipW(s);debris(sx,sy+10,sz,14,[0xf0c050,0xf8e0a0],50,340,4,1.6,.5)}
  else if(k==='pulse'){const r=e[4]||140;flare(x,y,20,PCs[s]||'#ffffff',r*1.1,.6,.35);shock(x,y,r,PCs[s]||0xf4f0e6,.28,false);debris(x,fh(x,y)+8,y,6,[PCs[s]||0xffffff,0xf4f0e6],r*1.4,60,2.5,.35,.4)}
  else if(k==='shb'){debris(x,fh(x,y)+12,y,5,[PCs[s]||0xffffff,0xf4f0e6],150,90,2.5,.4,.5)}
  else if(k.startsWith('mev'))mevFx(e);
  else if(k==='ult'){const r=e[4]||300;flare(x,y,40,PCs[s]||'#ffffff',Math.min(380,r*1.1),.9,.9);shock(x,y,r,PCs[s]||0xf4f0e6,.6,false);ripple(x,y,PCs[s]||'#ffffff',r*1.2);debris(x,fh(x,y)+10,y,14,[PCs[s]||0xffffff,0xf4f0e6],r*1.1,160,4,1.3,.4)}
  else if(k==='use'&&seats[x]){const [sx,sy,sz]=shipW(x);debris(sx,sy+6,sz,10,[PCs[x],0xf4f0e6],90,200,3,.8,.4)}
  else if(k==='rend'){for(let i=0;i<N;i++){const p=room.P[i];if(p.lives>0&&!p.disabled){const [sx,sy,sz]=shipW(i);debris(sx,sy,sz,10,[PCs[i],0xf4f0e6],90,380,3.5,2.2,.35)}}}
 }
 function fx(e){
  const [k,x,y,s]=e;
  if(!rp&&!VFX.photoOn)evBuf.push(e);
  fxVis(e);
  const hs=VFX.opt.hitstop&&!VFX.reduced();
  if(k==='g'){if(seats[s]){seats[s].hit=1;floorU.uSide.value[s]=1}shake=Math.max(shake,.25);if(hs)hold=Math.max(hold,.06);if(!rp&&(!pend||!pend.big))pend={t:T,x,y,big:false}}
  else if(k==='h'){if(seats[s])seats[s].bump=1;squashNear(x,y)}
  else if(k==='bl'){shake=Math.max(shake,.08+.08*(e[4]||0))}
  else if(k==='wall'){let best=null,bd=1e9;for(const p of pillars){const dd=Math.hypot(p.x-x,p.z-y);if(dd<bd){bd=dd;best=p}}if(best&&bd<120)best.hit=1;if(seats[s]&&e[4]===0)seats[s].hit=Math.max(seats[s].hit,.35);squashNear(x,y)}
  else if(k==='wave'){waveT=T;waveA=e[3]??room.aim?.ang??0;waveAll=aimAll();
   for(let j=0;j<SPARKS;j++){const a=waveA+(waveAll?j/SPARKS*tau:(Math.random()-.5)*1.6),sp=50+Math.random()*60,o=spk[j];Object.assign(o,{t:0,x:Math.cos(a)*R,y:BOWLZ,z:Math.sin(a)*R,vx:Math.cos(a)*sp,vy:40+Math.random()*60,vz:Math.sin(a)*sp})}}
  else if(k==='boom'){shake=Math.max(shake,.6);flash=.06}
  else if(k==='out'){shake=Math.max(shake,.35);if(seats[x])seats[x].hit=1;if(hs)hold=Math.max(hold,.15);
   const [gx,gz]=toW(x,0,A);if(!rp)pend={t:T,x:gx,y:gz,big:true};
   const alive=room.P.map((p,i)=>i).filter(i=>room.P[i].lives>0&&!room.P[i].disabled);
   if(alive.length===1&&N>1&&(!podium||podium.t>2)){podiumStart(alive[0]);if(playing&&VFX.opt.replay&&!VFX.reduced()&&!FPV.on())autoAt=T+.75}}
  else if(k==='rend'){rendT=T;flash=.05;if(playing&&!FPV.on()&&VFX.opt.replay&&!VFX.reduced()&&!autoAt)autoAt=T+.65}
  else if(k==='ko'){shake=Math.max(shake,.4)}
  else if(k==='ult'){shake=Math.max(shake,.3)}
  else if(k==='pulse'&&s===0){shake=Math.max(shake,.06)}
  else if(k==='sw'){flash=.04;shake=Math.max(shake,.2)}
  else if(k==='mend'&&s>=0&&seats[s]&&!podium){podiumStart(s);if(playing&&VFX.opt.replay&&!VFX.reduced()&&!autoAt)autoAt=T+.75}
 }
 function squashNear(x,y){let bi=-1,bd=60;room.balls.forEach((b,i)=>{const d=Math.hypot(b.x-x,b.y-y);if(d<bd){bd=d;bi=i}});if(bi>=0&&bvs[bi])bvs[bi].sq=1}
 const aliveN=()=>room.P.filter(p=>p.lives>0&&!p.disabled).length;
 const aimAll=()=>(room.aim?.seats?.length||0)>=Math.max(3,aliveN());
 const angD=(a,b)=>{let d=(a-b)%tau;if(d>Math.PI)d-=tau;if(d<-Math.PI)d+=tau;return d};
 const axis=new THREE.Vector3();

 const Kffffff=col(0xffffff),Kf4f0e6=col(0xf4f0e6),K2a2e40=col(0x2a2e40),Kc03030=col(0xc03030),K802020=col(0x802020),Kf09040=col(0xf2622c),Kd83a3a=col(0xd83a3a),Ke04a3a=col(0xe04a3a),K2a2c38=col(0x2a2c38),tc2=new THREE.Color(),K9cc8ff=col(0x9cc8ff);
 // =================== MAP EVENTS (mapev.js) + ultimate shield: everything they show in the arena ===================
 const EVC=col(MAPEV[BIOME]?.col||'#f0b44c'),inst=(geo,mat,n)=>{const m=new THREE.InstancedMesh(geo,mat,n);m.frustumCulled=false;world.add(m);return m},hideI=(m,j)=>{dm.position.set(0,-999,0);dm.scale.setScalar(.001);dm.updateMatrix();m.setMatrixAt(j,dm.matrix)};
 // charge ring on the floor around the bowl: the shared XP bar, in the arena
 const CRN=40,crM=inst(BX(11,2.4,4,1.1,LO?1:2),new THREE.MeshBasicMaterial(),CRN);crM.userData.noMir=1;
 // shields: a dome of cubes per seat
 const SHN=44,shM=inst(new THREE.BoxGeometry(8,8,8),lampMat(),N*SHN),shDome=PC.slice(0,N).map((k,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,14,5,0,tau,0,Math.PI/2),new THREE.MeshBasicMaterial({color:k,transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide}));m.visible=false;seats[i].g.add(m);return m});
 // ice block for frozen paddles, hat and siren lights for mafia and cops
 const iceG=new THREE.BoxGeometry(1,34,44),iceMat=new THREE.MeshBasicMaterial({color:0xbfe8f8,transparent:true,opacity:.5,depthWrite:false});
 const hatV=KIND===6?voxF(9,5,7,(x,y,z)=>{const ax=Math.abs(x);if(y===0)return ax<=4&&!(ax===4&&(z===0||z===6))?'k':'';if(ax>2||z<1||z>5)return '';return y===1?'b':y<4||ax<2?'k':''},6,5,6,{k:{c:col(0x23222c)},b:{c:col(0xe8c45a)}}):null;
 const deco=seats.map(v=>{const ice=new THREE.Mesh(iceG,iceMat);ice.visible=false;v.g.add(ice);const o={ice};if(hatV){o.hat=voxMesh(hatV,v.g);o.hat.visible=false;o.hat.scale.setScalar(.7);o.sr=[0,1].map(j=>{const b=new THREE.Mesh(new THREE.BoxGeometry(10,8,8),lampMat());b.visible=false;v.g.add(b);return b})}return o});
 const eyeV=new THREE.Vector3();let volc=null,lavaM=null,volcY=-190,volcHit=0,webM=null,spider=null,stormM=null,stormS=[],stormD=[],stormK=0,ship=null,rainM=null,rainS=[],bowlUp=0,puffT=0,orbT=0;
 if(KIND===4){ // volcano: stacked basalt drums with glowing cracks, a lava pool on top
  volc=new THREE.Group();world.add(volc);const V=MEV.VR,bas=[std(0x4a4040,1),std(0x3a3232,1),std(0x564a46,1)];lavaM=lampMat({color:0xff8a3a});
  for(const [r0,r1,y0,h,k] of [[V,V*.9,0,26,0],[V*.86,V*.74,26,28,1],[V*.7,V*.56,54,30,2],[V*.54,V*.44,84,28,0]]){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,h,10,1),bas[k]);o.position.y=y0+h/2;o.castShadow=o.receiveShadow=true;volc.add(o)}
  const pool=new THREE.Mesh(new THREE.CylinderGeometry(V*.38,V*.38,3,10),lavaM);pool.position.y=112;volc.add(pool);
  for(let j=0;j<7;j++){const a=j/7*tau+.3;for(let q=0;q<4;q++){const y=100-q*27,r=V*(.47+q*.15),b=new THREE.Mesh(new THREE.BoxGeometry(8,24,7),lavaM);b.position.set(Math.cos(a+q*.07)*r,y,Math.sin(a+q*.07)*r);b.rotation.y=-a;b.visible=(j*3+q*5)%4!==0;volc.add(b)}}
  volc.visible=false}
 if(KIND===0){ // webs + the spider
  webM=inst(new THREE.BoxGeometry(1,1.6,2.6),new THREE.MeshBasicMaterial({color:0xe4eadc}),4*28);
  spider=new THREE.Group();world.add(spider);const dk=std(0x3a2a34,.9),rd=new THREE.MeshBasicMaterial({color:0xe05a4a}),bx=(w,h,dd,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,dd),m);o.position.set(x,y,z);o.castShadow=true;spider.add(o);return o};
  bx(30,20,28,-12,20,0,dk);bx(18,14,18,13,17,0,dk);bx(14,3,8,-12,31,0,rd);for(const z of [-5,5])bx(3,4,4,23,20,z,rd);
  spider.legs=[];for(let j=0;j<8;j++){const sd=j<4?1:-1,g=new THREE.Group();g.position.set(12-(j%4)*8,18,sd*9);spider.add(g);for(const [w,y,z,h] of [[4,7,12,4],[4,-3,24,22]]){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h===4?4:h,h===4?26:4),dk);o.position.set(0,y,sd*z);g.add(o)}g.rotation.y=sd*((j%4)-1.5)*-.35;spider.legs.push(g)}
  spider.visible=false}
 if(KIND===2){ // sandstorm: half the arena under layers of sand and swirling grit
  const n=Math.round(300*QK);stormM=inst(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xe8dccc}),n);
  for(let j=0;j<n;j++){stormS.push({r:Math.sqrt(Math.random())*(A+70),a:(Math.random()-.5)*2.44,y:12+Math.random()*120,s:4+Math.random()*7,sp:.1+Math.random()*.35,ph:Math.random()*tau});stormM.setColorAt(j,tc.set([0xd8a868,0xc89458,0xe6bf86,0xb8844c][j%4]))}
  for(const [y,o] of [[34,.3],[72,.2]]){const m=new THREE.Mesh(new THREE.CircleGeometry(A+58,28,Math.PI/2-1.22,2.44),new THREE.MeshBasicMaterial({color:0xcf9e62,transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide}));m.rotation.order='YXZ';m.rotation.x=-Math.PI/2;m.position.y=y;m.userData.o=o;m.visible=false;world.add(m);stormD.push(m)}}
 if(KIND===5){ // the bowl becomes a ship; rain and spray blow the way it sways
  ship=new THREE.Group();tiltG.add(ship);const wd=std(0x7a5638,.9),sl=std(0xf0e8d4,.9,{side:THREE.DoubleSide}),mast=new THREE.Mesh(new THREE.BoxGeometry(5,92,5),wd);mast.position.y=70;mast.castShadow=true;ship.add(mast);
  const sail=new THREE.Mesh(new THREE.BoxGeometry(62,50,2),sl);sail.position.set(0,82,3);sail.castShadow=true;ship.add(sail);const yard=new THREE.Mesh(new THREE.BoxGeometry(74,4,4),wd);yard.position.set(0,108,0);ship.add(yard);
  for(const [x,rz] of [[BOWL*1.25,-.5],[-BOWL*1.25,.5]]){const b=new THREE.Mesh(new THREE.BoxGeometry(34,16,30),wd);b.position.set(x,24,0);b.rotation.z=-rz;ship.add(b)}
  const fl2=new THREE.Mesh(new THREE.BoxGeometry(18,10,2),new THREE.MeshBasicMaterial({color:PAL.a}));fl2.position.set(9,118,0);ship.add(fl2);ship.visible=false;
  const n=Math.round(150*QK);rainM=inst(new THREE.BoxGeometry(26,1.8,1.8),new THREE.MeshBasicMaterial({color:0xdaf2f6}),n);for(let j=0;j<n;j++)rainS.push({x:(Math.random()-.5)*2*A,z:(Math.random()-.5)*2*A,y:Math.random()*120})}
 // black hole (Space): a pure black sphere, a thin photon ring, the far side of the disc bent over the top, and a spinning disc of gas
 let tiltW=0,tiltA=0,hole=null,holeK=0,infall=null,infS=[];
 if(KIND===1){
  const HR=MEV.HR,HN=`float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}`;
  hole=new THREE.Group();world.add(hole);hole.u={uT:{value:0},uK:{value:0}};
  hole.add(hole.ball=new THREE.Mesh(new THREE.SphereGeometry(HR,28,18),new THREE.MeshBasicMaterial({color:0x000000})));
  const gas=`vec3 gas(float h){return mix(vec3(.55,.2,.1),mix(vec3(.95,.62,.32),vec3(1.,.93,.8),smoothstep(.55,1.,h)),smoothstep(.1,.6,h));}`;
  const halo=hole.halo=new THREE.Mesh(new THREE.PlaneGeometry(HR*4,HR*4),new THREE.ShaderMaterial({uniforms:hole.u,transparent:true,depthWrite:false,vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 vP;uniform float uT,uK;${HN}${gas}void main(){float r=length(vP)/${HR.toFixed(1)},a=atan(vP.y,vP.x);if(r<1.)discard;float up=.45+.55*smoothstep(-.9,.9,sin(a));
    float ring=1.-smoothstep(.0,.05,abs(r-1.05));float n=n2(vec2(r*12.,cos(a+uT*.5)*3.+4.));float arc=smoothstep(1.06,1.14,r)*(1.-smoothstep(1.22,1.62,r+n*.12))*up*(.55+.45*n);float h=arc*.95+ring;
    float al=max(ring*.95,arc*.85);if(al<.03)discard;gl_FragColor=vec4(gas(h)*(.9+.3*h),al*uK);}`}));hole.add(halo);
  hole.visible=false;
  infall=inst(new THREE.BoxGeometry(5,5,5),new THREE.MeshBasicMaterial(),60);for(let j=0;j<60;j++){infS.push({a:Math.random()*tau,r:.3+Math.random()*.7,s:.4+Math.random()*.6});infall.setColorAt(j,tc.set([0xf2c48a,0xf4f0e6,0xb48ae8,0xe08a4a][j%4]))}infall.visible=false}
 function mevFx(e){const [k,x,y,s]=e,h=4;
  if(k==='mevh'){volcHit=1;debris(x,fl(x,y)+16,y,16,KIND===4?[0xff9a4a,0xffc860,0x3a3030]:[PCs[s]||0xffffff,0xf4f0e6],190,260,5,1.1);ripple(x,y,PCs[s]||'#ffffff',420);shake=Math.max(shake,.18)}
  else if(k==='mevx'){debris(x,fl(x,y)+16,y,14,[0xf2c48a,0xb48ae8,0xf4f0e6,s>=0?PCs[s]:0x7fb4f0],300,160,4,.9,.2);ripple(x,y,'#f2c48a',620);shake=Math.max(shake,.14)}
  else if(k==='mevv')debris(0,122,0,9,[0xff9a4a,0xffc860,0xd85a3a],120,330,5,1.1)
  else if(k==='mevg'){debris(x,fl(x,y)+16,y,4,[0xffe08a,0xf4f0e6],150,60,3,.25,.3);debris(x,fl(x,y)+16,y,1,[0xc8a040],70,220,3,.8)}
  else if(k==='mevf'){debris(x,fl(x,y)+16,y,20,[0xcfeefa,0x9fdcf4,0xffffff],150,220,5,1.2);ripple(x,y,'#cfeefa',420)}
  else if(k==='mevb'){debris(x,h+8,y,16,[0xe4eadc,0xc8d4b8],200,160,4,.9,.4);ripple(x,y,'#e4eadc',420)}
  else if(k==='mevn')debris(x,h+8,y,5,[0xe4eadc],60,80,3,.6,.4)
  else if(k==='mevt'){if(seats[s])seats[s].hit=1}
  else if(k==='mevp'){ripple(0,0,'#'+EVC.getHexString(),260);debris(0,8,0,14,[EVC.getHex(),0xf4f0e6],130,200,4,1.4,.4);shake=Math.max(shake,.12)}
  else if(k==='mevw'){ripple(0,0,'#'+EVC.getHexString(),420);shake=Math.max(shake,.3)}
  else if(k==='mevs'){ripple(0,0,'#'+EVC.getHexString(),640);debris(0,20,0,24,[EVC.getHex(),0xf4f0e6],260,260,5,1.3);shake=Math.max(shake,.35)}
  else if(k==='meve'){ripple(0,0,'#f4f0e6',520);if(KIND===4&&e[4]){debris(0,60,0,60,[0x4a4040,0xff9a4a,0x3a3232,0xffc860],330,420,9,1.9);shake=Math.max(shake,.6)}}}
 function mevVis(dt,SP,SB){
  const m=room.me||{st:'idle',bar:0,webs:[]},on=m.st==='on',ease=(v,t,k)=>v+(t-v)*Math.min(1,dt*k);volcHit=Math.max(0,volcHit-dt*3);
  // charge ring (hidden under the volcano)
  const f=m.st==='idle'?m.bar:on?m.t/Math.max(1,m.dur):1,off=!playing||room.mode==='potato'||(KIND===4&&on);crM.visible=!off;
  if(!off){for(let j=0;j<CRN;j++){const a=-Math.PI/2+j/CRN*tau,l=j/CRN<f,al=m.st==='warn'?.6+.4*Math.sin(T*7-j*.3):m.bar>.75?.75+.25*Math.sin(T*4+j*.4):.8;{const cx=Math.cos(a)*104,cz=Math.sin(a)*104;dm.position.set(cx,(l?3:1.4)+(wl.k>0?fl(cx,cz):0),cz)}dm.rotation.set(0,Math.PI/2-a,0);dm.scale.set(1,1,1);dm.updateMatrix();crM.setMatrixAt(j,dm.matrix);crM.setColorAt(j,tc.copy(EVC).multiplyScalar(l?al:.24))}crM.instanceMatrix.needsUpdate=crM.instanceColor.needsUpdate=true}
  // small biome hints while the bar is nearly full
  if(playing&&dt>0&&(m.st==='warn'||m.st==='idle'&&m.bar>.6)&&(puffT-=dt)<=0){puffT=m.st==='warn'?.12:1.2-m.bar;const a=Math.random()*tau,r=60+Math.random()*(A-120);debris(Math.cos(a)*r,3,Math.sin(a)*r,2,KIND===3?[0xffffff,0xbfe8f8]:[EVC.getHex(),0xf4f0e6],24,KIND===4?210:110,3.5,1.2,KIND===3?.15:.4)}
  // shields
  shM.visible=false;for(let i=0;i<N;i++){const p=SP[i],s=room.P[i].shd||0,o=s>0&&p.lives>0;shDome[i].visible=o;if(o)shM.visible=true;const R0=o?shieldR(p)*Math.min(1,.55+(1-Math.max(0,s-Math.max(1,cfg.ultDur)+.25)*4)*.45):0,fade=s<1.2?.45+.55*Math.abs(Math.sin(s*7)):1;
   if(o){shDome[i].position.set(p.u,fl(p.u,PY)-2,PY);shDome[i].scale.set(R0,R0*.62,R0);shDome[i].material.opacity=.13*fade}
   for(let j=0;j<SHN;j++){const k=i*SHN+j;if(!o){hideI(shM,k);continue}const L=j<26?0:j<38?1:2,nL=[26,12,6][L],b=L===0?j:L===1?j-26:j-38,el=[.04,.55,1.05][L],a=b/nL*tau+T*(L%2?-.5:.4),[wx,wz]=toW(i,p.u+Math.cos(a)*R0*Math.cos(el),PY+Math.sin(a)*R0*Math.cos(el));
    dm.position.set(wx,fl(p.u,PY)+6+R0*.62*Math.sin(el),wz);dm.rotation.set(0,-a,0);dm.scale.setScalar(L?.7:1);dm.updateMatrix();shM.setMatrixAt(k,dm.matrix);shM.setColorAt(k,tc.copy(PC[i]).lerp(Kffffff,.35+.2*Math.sin(T*5+j)).multiplyScalar(fade))}
   // frozen, mafia, cops
   const dd=deco[i],alive=p.lives>0&&!p.disabled,y=fl(p.u,PY);dd.ice.visible=alive&&room.P[i].fx?.ice>0;if(dd.ice.visible){dd.ice.position.set(p.u,y+15,PY);dd.ice.scale.x=width(p)*2.1}
   if(dd.hat){const boss=on&&m.boss===i&&alive,cop=on&&m.boss>=0&&!boss&&alive;dd.hat.visible=boss&&!(i===0&&FPV.was);if(boss)dd.hat.position.set(p.u,y+24+Math.sin(T*3)*1.5,PY);dd.sr.forEach((b,j)=>{b.visible=cop&&!(i===0&&FPV.was);if(cop){b.position.set(p.u+(j?9:-9),y+26,PY);b.material.color.set(j?0x4a7ae0:0xd84a4a).multiplyScalar(Math.floor(T*2.5)%2===j?1:.35)}})
    if(m.st==='spin')floorU.uAim.value[i]=m.lit===i?1:floorU.uAim.value[i]*.9;else if(boss)floorU.uAim.value[i]=Math.max(floorU.uAim.value[i],.7)}}
  shM.instanceMatrix.needsUpdate=true;if(shM.instanceColor)shM.instanceColor.needsUpdate=true;
  // roulette wheel on the bowl's lamps points at the lit seat
  if(KIND===6&&m.st==='spin'&&m.lit>=0){const [lx,lz]=toW(m.lit,0,A),la=Math.atan2(lz,lx);for(let j=0;j<TEETH;j++){const a=j/TEETH*tau,near=Math.max(0,Math.cos(angD(a,la)));lamps.setColorAt(j,tc.copy(PC[m.lit]).multiplyScalar(near>.9?1.2:.18))}lamps.instanceColor.needsUpdate=true;tiltD=la;tiltM=.22}
  // volcano pushes up, the bowl flies out of its way
  if(volc){const w=on?1:0;volcY=ease(volcY,w?0:-190,on?2.2:3.5);volc.visible=volcY>-150;volc.position.set((Math.random()-.5)*volcHit*6,volcY,(Math.random()-.5)*volcHit*6);bowlUp=ease(bowlUp,on||m.st==='warn'&&m.t<1.6?1:0,1.6);
   const hp=m.hpm?m.hp/m.hpm:1;lavaM.color.set(0xff8a3a).multiplyScalar(.75+.2*Math.sin(T*3)).lerp(Kffffff,volcHit*.6);volc.scale.set(1,on?.72+.28*hp:1,1);
   if(on&&(orbT-=dt)<=0&&dt>0){orbT=.16;debris(0,118*volc.scale.y,0,1,[0x5a5254,0x6a6062],20,120,8,2.2,-.12,1.4)}
   rig.position.y+=bowlUp*bowlUp*900;rig.visible=bowlUp<.97;for(const r of ag)r.visible=bowlUp<.3;shadowBlob.visible=bowlUp<.5}
  if(hole){const S=m.spd;holeK=ease(holeK,on&&S&&m.t>.5?1:0,on?1.6:4);const vis=holeK>.02;hole.visible=infall.visible=vis;floorU.uHole.value.set(wl.x,wl.z,wl.k=vis?holeK:0,m.dir||1);
   if(vis){if(S){const f=hole.init?Math.min(1,dt*14):1;hole.position.x+=(S.x-hole.position.x)*f;hole.position.z+=(S.y-hole.position.z)*f;hole.init=true}const hx=wl.x=hole.position.x,hz=wl.z=hole.position.z;floorU.uHole.value.x=hx;floorU.uHole.value.y=hz;hole.position.y=-6-60*(1-holeK)+Math.sin(T*1.1)*2;hole.scale.setScalar(Math.max(.01,holeK));
    hole.u.uT.value=T;hole.u.uK.value=holeK;hole.halo.quaternion.copy(camera.quaternion);
    infS.forEach((o,j)=>{o.r-=dt*o.s*(.25+.12/o.r);o.a+=dt*(m.dir||1)*(1.1/o.r);if(o.r<.22){o.r=1;o.a=Math.random()*tau}const rr=o.r*230;const ix=hx+Math.cos(o.a)*rr,iz=hz+Math.sin(o.a)*rr;dm.position.set(ix,fl(ix,iz)+4,iz);dm.rotation.set(0,-o.a,0);dm.scale.set(.6,.6,1+1.6*(1-o.r)).multiplyScalar(holeK*Math.min(1,(1-o.r)*6));dm.updateMatrix();infall.setMatrixAt(j,dm.matrix)});infall.instanceMatrix.needsUpdate=true}else hole.init=false}
  if(webM){const ws=on?m.webs:[];for(let i=0;i<4;i++){const w=ws[i],full=w&&w.n>=3;for(let j=0;j<28;j++){const k=i*28+j;if(!w||w.off>0){hideI(webM,k);continue}const wob=full?Math.sin(T*30+j)*1.5:0;
     if(j<8){const a=j/8*tau;dm.position.set(w.x+Math.cos(a)*w.r*.55,4+wob,w.y+Math.sin(a)*w.r*.55);dm.rotation.set(0,-a,0);dm.scale.set(w.r*1.1,1,1)}
     else{const q=j-8,ring=q<8?1:q<16?.66:.36,nq=q<16?8:4,a=(q%8+.5)/nq*tau,rr=w.r*ring;dm.position.set(w.x+Math.cos(a)*rr*.93,4.5+wob,w.y+Math.sin(a)*rr*.93);dm.rotation.set(0,-a+Math.PI/2,0);dm.scale.set(rr*(nq===8?.78:1.45),1,1)}
     dm.updateMatrix();webM.setMatrixAt(k,dm.matrix)}}webM.instanceMatrix.needsUpdate=true;
   const S=m.spd;spider.visible=!!(on&&S);if(spider.visible){spider.position.set(S.x,1+(S.st>0?-4:0),S.y);spider.rotation.y=-(S.a||0);spider.legs.forEach((l,j)=>l.rotation.x=S.st>0?0:Math.sin(T*13+j*1.9)*.16)}}
  if(stormM){stormK=ease(stormK,on?1:0,1.5);stormM.visible=stormK>.02;const a0=m.ang||0,dr=m.dir||1;
   for(const q of stormD){q.visible=stormK>.02;q.material.opacity=q.userData.o*stormK;q.rotation.y=-a0-Math.PI/2;}
   if(stormM.visible){stormS.forEach((o,j)=>{o.a+=dr*o.sp*dt;if(o.a>1.22)o.a-=2.44;if(o.a<-1.22)o.a+=2.44;const e=Math.min(1,(1.22-Math.abs(o.a))*4),a=a0+o.a;dm.position.set(Math.cos(a)*o.r,o.y+Math.sin(T*1.7+o.ph)*9,Math.sin(a)*o.r);dm.rotation.set(o.ph,T*.8+o.ph,0);dm.scale.setScalar(Math.max(.01,o.s*e*stormK*(FPV.was?clamp((dm.position.distanceTo(eyeV.set(...FPV.eye))-70)/200,0,1):1)));dm.updateMatrix();stormM.setMatrixAt(j,dm.matrix)});stormM.instanceMatrix.needsUpdate=true}}
  if(ship){tiltW=ease(tiltW,on?m.sw||0:0,on?7:2);if(on)tiltA=m.ang||0;const fpT=playing&&FPV.on(),ta=tiltW*(RED?.03:fpT?.065:.14);world.quaternion.setFromAxisAngle(axis.set(Math.sin(tiltA),0,-Math.cos(tiltA)),ta);world.position.y=on||Math.abs(tiltW)>.01?Math.sin(T*1.5)*(RED?2:fpT?3:9)*Math.min(1,Math.abs(tiltW)*3+.2):0;
   ship.visible=on;rainM.visible=on;if(on){const sx=Math.cos(m.ang||0),sz=Math.sin(m.ang||0),w=m.sw||0;rig.position.x+=sx*w*34;rig.position.z+=sz*w*34;rig.position.y+=Math.sin(T*1.9)*9;axis.set(sz,0,-sx);tiltG.quaternion.setFromAxisAngle(axis,w*.26);ship.rotation.y=-Math.atan2(sz,sx)+Math.PI/2;
    rainS.forEach((o,j)=>{const v=w*760;o.x+=sx*v*dt;o.z+=sz*v*dt;o.y-=60*dt;if(o.y<2)o.y=120;if(Math.hypot(o.x,o.z)>A*1.05){const a=Math.random()*tau,r=Math.sqrt(Math.random())*A;o.x=Math.cos(a)*r;o.z=Math.sin(a)*r}dm.position.set(o.x,Math.max(4,fl(o.x,o.z)+4)+o.y*.5,o.z);dm.rotation.set(0,-Math.atan2(sz,sx),0);dm.scale.set(.15+Math.abs(w)*1.3,1,1);dm.updateMatrix();rainM.setMatrixAt(j,dm.matrix)});rainM.instanceMatrix.needsUpdate=true}}
  // comets and fireballs shed sparks, also while still in the air
  if(on&&dt>0&&(KIND===7||KIND===4))for(const b of SB)if(b.t==='co'||b.t==='fb'||b.t==='mr'&&b.z)if(Math.random()<dt*(b.t==='co'?38:14))debris(b.x,fl(b.x,b.y)+(b.z||0)+BR,b.y,1,b.t==='co'?[b.last>=0?PCs[b.last]:0xcfe8ff,0xf4f0e6]:[0xff9a4a,0xffc860],26,30,b.t==='co'?5:4,.55,.05)
 }
 const LIVES0=room.c.LIVES||6;let ultWas=false;
 function draw(dtv,red){
  const nowS=performance.now()/1000,rdt=Math.min(.1,lastNow?nowS-lastNow:0);lastNow=nowS;
  const photo=VFX.photoOn,redM=VFX.reduced();
  dtv=photo?0:Math.max(0,dtv); // the first frame of a match can come with a clock that runs backwards
  T+=dtv;
  let key=[W,H,d,cfg.angle,deep,playing,cfg.pix,VFX.opt.res,VFX.dyn,VFX.opt.aa].join();if(size!==key){fit();size=key}
  const ph=room.ph;
  VFX.pace(rdt,!playing||ph==='inter');
  BOWLZ=(playing&&ph!=='lobby'?room.c.BOWLZ:cfg.bowlH)||room.c.BOWLZ||150;updShock(dtv);
  // ---- which state to show: live, a frozen hit-stop frame, the photo freeze, or a replay frame
  const simLive=!(typeof paused!=='undefined'&&paused)&&!panel.open;
  if(VFX.replayReq){VFX.replayReq=false;if(playing&&ph==='play'&&!paused)VFX.toast('Replays play between rounds or while paused');else startReplay(false)}
  if(autoAt&&T>=autoAt){autoAt=0;if(clip&&T-clip.at<8)startReplay(true)}
  if(rp&&rp.auto&&playing&&ph==='play'&&simLive&&!$('draft')?.open&&rp.t>.5&&room.lv!==rp.lv)endReplay();
  if(pend&&T>=pend.t+.45&&!rp){clip={f:REC.filter(f=>f.t>=pend.t-2.2),x:pend.x,y:pend.y,big:pend.big,at:T};pend=null}
  hold=Math.max(0,hold-rdt);
  let F=null;
  if(rp){if(rp.lv==null)rp.lv=room.lv;rp.t+=rdt*rp.sp;const f=rp.c.f,t0=f[0].t;while(rp.i<f.length-1&&f[rp.i+1].t-t0<=rp.t){rp.i++;for(const e of f[rp.i].ev)fxVis(e)}F=f[rp.i];if(rp.t>f.at(-1).t-t0+.3)endReplay()}
  else if(photo){photoF??=lastF||snap();F=photoF}
  else if(hold>0&&lastF)F=lastF;
  if(!photo)photoF=null;
  if(!F&&!rp){if(dtv>0&&simLive&&ph==='play'){lastF=snap();REC.push(lastF);while(REC.length&&T-REC[0].t>RECMAX)REC.shift()}else lastF=snap()}
  const SB=F?F.b:room.balls,SP=F?F.p:room.P;
  const dTarget=room.fuse>0?1:room.solo>0?.12+.18*Math.min(1,room.solo/20):0;danger+=(dTarget-danger)*Math.min(1,dtv*1.5);
  const sinceEnd=T-rendT;
  if(ph==='inter')away=Math.min(1,away+dtv*.8);else away=Math.max(0,away-dtv*.6);
  shake=Math.max(0,shake-dtv*3);flash=Math.max(0,flash-dtv*1.5);
  const endGlow=sinceEnd<1.8?Math.sin(sinceEnd/1.8*Math.PI):0;
  updWeather(dtv);dayNight(dtv);
  skyU.uT.value=T;skyU.uDay.value=bgU.uDay.value;litU.uDayL.value=dayV;litU.uFog.value.copy(skyU.uHor.value);bgU.uFog.value.copy(skyU.uHor.value);skyU.uDanger.value=danger;skyU.uFlash.value=endGlow+flash*3;for(const [pts] of starSets)pts.material.color.setScalar(1+endGlow*.7);
  bgU.uT.value=T;bgU.uDanger.value=danger;bgU.uEnd.value=Math.max(endGlow,away*.6);
  floorU.uTime.value=T;floorU.uDanger.value=danger;floorU.uSweep.value=sinceEnd<1.8?sinceEnd/1.8:-1;
  finalU.uFlash.value=redM?0:flash;finalU.uTime.value=T;finalU.uFilter.value=photo?VFX.filter:0;
  finalU.uBars.value+=((rp?.075:0)-finalU.uBars.value)*Math.min(1,rdt*6);
  sun.color.copy(sunC).lerp(duskC,.4*dusk).lerp(moonC,.75*nightK).multiply(tc.setRGB(1,1-.1*danger,1-.16*danger));

  // bowl state
  const next=room.wi<room.waves.length&&ph==='play',chg=next?clamp(1-room.spT/1.2,0,1):0,sinceW=T-waveT,all=next&&aimAll();
  const pour=sinceW<1.1?(sinceW<.15?Math.sin(sinceW/.15*Math.PI/2):Math.pow(1-(sinceW-.15)/.95,2)):0;
  const pourAll=sinceW<1.1&&waveAll,ease=chg*chg*(3-2*chg);

  // seats
  for(let i=0;i<N;i++){
   const p=SP[i],v=seats[i],alive=p.lives>0,on=alive&&!p.disabled;
   floorU.uAlive.value[i]=on?1:0;floorU.uSide.value[i]=Math.max(0,floorU.uSide.value[i]-dtv*2);
   const tgt=next&&room.aim?.seats?.includes(i)?ease*(all?.45:1):0;floorU.uAim.value[i]+=(tgt-floorU.uAim.value[i])*Math.min(1,dtv*6);
   v.hit=Math.max(0,v.hit-dtv*2);v.bump=Math.max(0,v.bump-dtv*7);
   v.ship.visible=on;
   floorU.uShp.value[i].set(p.u,width(p),on?1:0);
   const y=fl(p.u,PY)+3-v.bump*2;
   v.ship.position.set(p.u,y,PY);v.ship.scale.set(width(p)/55,1,1);v.lean=(v.lean||0)+(clamp(-(p.vu||0)*.00005,-.05,.05)-(v.lean||0))*Math.min(1,dtv*8);v.ship.rotation.set(0,-p.aim*.16*(p.mag&&!p.pulse?1:0),v.lean); // subtle: at most ~3 degrees, boost included
   v.wallY+=((on?-80:23)-v.wallY)*Math.min(1,dtv*4);v.wall.position.y=v.wallY+fl(0,A)-10;v.wall.visible=v.wallY>-70;
   v.trimM.color.copy(PC[i]).multiplyScalar(.35).lerp(Kffffff,v.hit*.6);
   v.gate.visible=false;v.sock.visible=on;v.field.visible=v.segM.visible=on;v.gateM.color.copy(PC[i]).lerp(Kffffff,v.hit*.7);v.fieldM.opacity=.05+.18*v.hit+.06*floorU.uAim.value[i];
   // goal-strip bricks: crack off as lives drop, pop back with a glint when healed
   const intact=on?Math.round(GSEG*clamp(p.lives/LIVES0,0,1)):GSEG,gw=2*G/GSEG;
   for(let j=0;j<GSEG;j++){const idx=v.order[j],sg=v.segs[idx],tg=j<intact?1:0,lx=-G+(idx+.5)*gw;
    if(sg.tg!=null&&tg<sg.tg&&on&&!F){const [wx,wz]=toW(i,lx,A);debris(wx,fl(0,A)+4,wz,4,[PCs[i],0x2a2c38],90,150,3,.9)}
    if(sg.tg!=null&&tg>sg.tg)sg.glint=1;sg.tg=tg;sg.h+=(tg-sg.h)*Math.min(1,dtv*(tg?4:12));sg.glint=Math.max(0,sg.glint-dtv*1.5);
    dm.position.set(lx,34.8+3*sg.h,A-3.6);dm.rotation.set(0,0,0);dm.scale.set(sg.h<.03?.001:.9+.1*sg.h,Math.max(.001,sg.h),sg.h<.03?.001:1); // a lost brick sinks flat into its socket: no tilt, nothing pokes through
    dm.updateMatrix();v.segM.setMatrixAt(idx,dm.matrix);
    v.segM.setColorAt(idx,tc.copy(sg.h>.5?PC[i]:K2a2c38).multiplyScalar(.3+.7*sg.h).lerp(Kffffff,Math.max(sg.glint*.8,v.hit*.7)))}
   v.segM.instanceMatrix.needsUpdate=true;if(v.segM.instanceColor)v.segM.instanceColor.needsUpdate=true;
   // boost exhaust puffs
   if(on&&!F&&dtv>0&&Math.abs(p.vu)>(cfg.move||460)*1.3&&(v.puff-=dtv)<=0){v.puff=.05;const [ex,ez]=toW(i,p.u-Math.sign(p.vu)*width(p)*.52,PY+6);debris(ex,fl(ex,ez)+6,ez,1,[tc2.copy(PC[i]).lerp(Kffffff,.5)],18,20,3.5,.35,.05)}
   const m=on&&p.mag,rr=p.pulse?pulseRange(p):reach(p),q=Math.min(1,p.ch/charge(p));
   v.ringM.visible=m;
   if(m){const n=28;for(let j=0;j<n;j++){const a=j/n*tau+T*(p.pulse?-.9:.5),rad=rr;const lit=j<q*n;dm.position.set(p.u+Math.cos(a)*rad,fl(p.u,PY)+3+(lit?2:0),PY+Math.sin(a)*rad);dm.rotation.set(0,-a,0);const sz=lit?1:.6;dm.scale.set(sz,sz,sz);dm.updateMatrix();v.ringM.setMatrixAt(j,dm.matrix)}
    v.ringM.instanceMatrix.needsUpdate=true;v.ringM.material.color.copy(p.pulse?Kf4f0e6:PC[i])}
   const ur=on&&p.ult>=1;v.ultM.visible=ur;
   if(ur){for(let j=0;j<6;j++){const a=j/6*tau+T*1.6;dm.position.set(p.u+Math.cos(a)*(width(p)*.5+16),fl(p.u,PY)+16+Math.sin(T*3+j)*3,PY+Math.sin(a)*26);dm.rotation.set(0,a,0);dm.scale.setScalar(.8+.2*Math.sin(T*4+j));dm.updateMatrix();v.ultM.setMatrixAt(j,dm.matrix)}
    v.ultM.instanceMatrix.needsUpdate=true;v.ultM.material.color.copy(PC[i]).lerp(Kf4f0e6,.6+.2*Math.sin(T*2))}
   if(i===0&&!F){if(ur&&!ultWas&&typeof EV_SFX!=='undefined')EV_SFX.ultReady?.();ultWas=ur}
   for(let j=0;j<PIPS;j++){const k=i*PIPS+j;pips.setColorAt(k,tc.set(p.disabled||j>=Math.max(6,p.lives)?(FPV.was?0x3a3e4e:0x000000):0x1c2033));if(!p.disabled&&j<p.lives)pips.setColorAt(k,PC[i]);if(j<p.guard&&j<p.lives)pips.setColorAt(k,Kf4f0e6)}
  }
  pips.instanceColor.needsUpdate=true;
  for(let k=0;k<N;k++)for(let j=0;j<LIGHTS;j++){
   const idx=k*LIGHTS+j,ph2=(k*LIGHTS+j)/(N*LIGHTS),on=SP[k].lives>0&&!SP[k].disabled;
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
   dm.position.set(Math.cos(a)*R*1.005,LIP+.4+lift,Math.sin(a)*R*1.005);dm.rotation.set(0,-a+Math.PI/2,0);dm.scale.set(1,1,1);dm.updateMatrix();lamps.setMatrixAt(j,dm.matrix);
   tc.copy(lampOff);if(j<lit)tc.copy(accC).multiplyScalar(.45+.35*clamp(lit-j,0,1)+(all?0:.2*face));if(kick>0)tc.lerp(Kffffff,kick*(waveAll?1:face));
   if(room.fuse>0&&!next)tc.copy(K802020).multiplyScalar(.6+.4*Math.sin(T*2.2));
   lamps.setColorAt(j,tc)}
  lamps.instanceMatrix.needsUpdate=true;lamps.instanceColor.needsUpdate=true;
  for(let j=0;j<EX;j++){const pI=j>>2,k=((j&3)+T*2.2+pI*.37)%4,[px,pz]=pods[pI],s=(1-k/4)*(.7+.5*chg+.6*pour);
   dm.position.set(px,-16-k*6,pz);dm.rotation.set(0,0,0);dm.scale.setScalar(Math.max(.01,s));dm.updateMatrix();exM.setMatrixAt(j,dm.matrix)}
  exM.instanceMatrix.needsUpdate=true;
  for(let j=0;j<3;j++){const k=((T*.35+j/3)%1),y=(BOWLZ-LIP-20)*(1-k);ag[j].position.set(0,y+2,0);ag[j].scale.setScalar(1+k*.9);agM[j].opacity=.22*Math.sin(k*Math.PI)*(.6+.8*chg)*(KIND===1?1:.8)}
  shadowBlob.scale.setScalar(1-bob*.004+tiltM*.2);shadowBlob.material.uniforms.uO.value=(LO?.4:.3)+.04*Math.sin(T*1.3);
  for(let j=0;j<SPARKS;j++){const o=spk[j];if(o.t<.8){o.t+=dtv;o.vy-=520*dtv;o.x+=o.vx*dtv;o.y=Math.max(2,o.y+o.vy*dtv);o.z+=o.vz*dtv}
   const s=o.t<.8?(1-o.t/.8):0;dm.position.set(o.x,o.y,o.z);dm.rotation.set(0,0,0);dm.scale.setScalar(Math.max(.01,s));dm.updateMatrix();sparks.setMatrixAt(j,dm.matrix)}
  sparks.instanceMatrix.needsUpdate=true;
  const qn=next?Math.min(7,room.waves[room.wi]):0,qp=QP(qn);queue.count=qn;
  for(let j=0;j<qn;j++){const [qx,qz]=qp[j];dm.position.set(qx,plateY+BR*1.08+Math.max(0,chg-.6)*Math.abs(Math.sin(T*24+j*1.7))*3,qz);dm.rotation.set(j,j*2,0);dm.scale.setScalar(1);dm.updateMatrix();queue.setMatrixAt(j,dm.matrix)}
  queue.instanceMatrix.needsUpdate=true;

  // balls (with squash & stretch along their velocity)
  const bk=clamp((SUNI+HEMI)*.92/(sun.intensity+hemi.intensity),1,1.7);ballL.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity*bk);ballL.uSky.value.copy(hemi.color).multiplyScalar(hemi.intensity*bk); // bk: balls stay bright at night
  for(let i=0;i<Math.max(bvs.length,SB.length);i++){
   const b=SB[i],v=bvs[i]||mkBall();v.grp.visible=!!b;v.blob.visible=!!b;if(!b)continue;
   const h=fl(b.x,b.y),z=b.z||0;v.grp.position.set(b.x,h+BR+z,b.y);
   v.sq=Math.max(0,v.sq-rdt*6);const spd=Math.hypot(b.vx||0,b.vy||0),st=redM?1:1+clamp((spd-300)/2400,0,.22)-.3*v.sq,sw=1/Math.sqrt(st);
   v.grp.rotation.set(0,-Math.atan2(b.vy||0,b.vx||1),0);v.grp.scale.set(st,sw,sw);
   // Ball colour = whoever touched it last (hit, pulse, magnet, shield), always. Hot, bomb and type show as a ring around it.
   let own=b.cap>=0?b.cap:b.last>=0?b.last:-1,cc=own>=0?PC[own]:IDLE,em=b.cap>=0?.3:own>=0?.2:.12,bc=null;
   if(b.bomb)bc=b.bomb%.5<.22?Kd83a3a:Kf4f0e6;else if(b.hot>0)bc=Kf09040;
   const lk=b.t&&typeof RULES_LOOK==='function'&&RULES_LOOK(b);if(lk){if(own<0){cc=lk[0];em=lk[1]}bc??=lk[0];v.grp.visible=lk[2];v.grp.scale.multiplyScalar(lk[3]);v.grp.position.y+=BR*(lk[3]-1)} // RULES hook: ball types (see EVENTS.md)
   if(room.fuse){bc=red?Ke04a3a:Kf4f0e6;em=red?.45:.2}
   v.band.visible=!!bc;if(v.grp.hoop)v.grp.hoop.visible=!bc; /* the planet skin's ring gives way to a type ring */if(bc)v.band.material.color.copy(bc);
   // rolling: turn about the axis across the path; the spin eases off at speed so fast balls do not flicker
   const br=BR*(lk?lk[3]:1),mx=b.x-v.x,mz=b.y-v.z,ml=v.id===b.id?Math.hypot(mx,mz):0;v.id=b.id;v.x=b.x;v.z=b.y;
   if(ml>.01&&ml<150){const w=ml/br;v.roll.premultiply(rollQ.setFromAxisAngle(rollA.set(mz/ml,0,-mx/ml),w/(1+w/(rdt*22+1e-3)))).normalize()}
   if(b.spn)v.roll.premultiply(rollQ.setFromAxisAngle(Yax,-b.spn*rdt*14)); // side spin from a slicing hit
   v.mesh.quaternion.copy(v.grp.quaternion).invert().multiply(v.roll);
   if(SMOOTH)v.mat.uniforms.uPat.value=b.t==='mr'?2:BPAT;
   if(b.t==='mr'&&!z&&b.cap<0)v.grp.position.y+=Math.abs(Math.sin(T*2.1+b.id))*24; // low gravity: moon rocks bound along
   v.mat.color.copy(cc);v.mat.emissive.copy(cc).multiplyScalar(em);
   const air=clamp((v.grp.position.y-h-br)/30,0,1),bs=br*(1+.25*air)*(1-.45*clamp(z/220,0,1)),bu=v.blob.material.uniforms; // the shadow lies on the slope of the bowl and hides with a hidden ghost
   v.blob.visible=v.grp.visible;v.blob.position.set(b.x,h+1,b.y);v.blob.scale.setScalar(bs);v.blob.quaternion.setFromUnitVectors(Zax,rollA.set(fl(b.x-4,b.y)-fl(b.x+4,b.y),8,fl(b.x,b.y-4)-fl(b.x,b.y+4)).normalize());
   bu.uP.value.set(b.x,b.y,bs);bu.uZ.value=air;bu.uS.value=ballDepth?0:Math.min(1,sun.intensity);
   if(LOADOUT.hid(b))v.grp.visible=v.blob.visible=false} // in a rival's smoke
  lamps_(dtv,SP,SB);

  // biome backdrop + juice systems
  for(const f of anim)f(T,dtv);updParts(dtv);mevVis(dtv,SP,SB);lo.draw(dtv,!!rp);
  updDebris(photo?0:rp?rdt*rp.sp:dtv);updPodium(dtv);
  for(const o of scorch){o.t+=dtv;o.m.visible=o.t<9;o.m.material.uniforms.uO.value=.42*Math.min(1,(9-o.t)/3)}
  for(const [pts,,sp] of starSets)pts.rotation.y=T*sp;

  // camera: fixed fit + optional follow / cinematic sway / menu orbit / replay push-in / photo free camera
  camera.position.copy(camPos);look2.copy(look);camera.up.copy(camUp);
  if(deep)camera.position.x+=SP[0].u*.35;
  const spect=playing&&SP[0].lives<=0&&!SP[0].disabled,mode=VFX.opt.cam;
  if(!redM&&(!playing||spect))orbitA+=rdt*(spect?.1:.045);else orbitA=angD(orbitA,0)*(1-Math.min(1,rdt*2.5));
  const yaw=orbitA+(!redM&&playing&&!spect&&mode==='orbit'?Math.sin(T*.12)*.09:0);
  if(yaw){camera.position.applyAxisAngle(Yax,yaw);look2.applyAxisAngle(Yax,yaw);camera.up.applyAxisAngle(Yax,yaw)}
  if(!redM&&playing&&mode==='follow'&&SB.length){let sx=0,sz=0;for(const b of SB){sx+=b.x;sz+=b.y}vec.set(sx/SB.length*.12,0,sz/SB.length*.1).clampLength(0,70);fol.lerp(vec,Math.min(1,rdt*2))}else fol.multiplyScalar(1-Math.min(1,rdt*2));
  camera.position.add(fol);look2.add(fol);
  if(rp){const k=Math.min(1,rp.t*2)*.22;vec.set(rp.c.x,0,rp.c.y);look2.lerp(vec,k);camera.position.lerp(vec,k*.7)}
  if(photo){const c=VFX.photoCam;vec.copy(camera.position).sub(look2);sph.setFromVector3(vec);sph.theta+=c.yaw;sph.phi=clamp(sph.phi+c.pitch,.08,1.45);sph.radius*=c.zoom;camera.position.copy(look2).add(vec.setFromSpherical(sph));camera.up.set(0,1,0)}
  if(shake>0&&VFX.opt.shake&&!redM&&!photo){const k=shake*8*VFX.opt.shake;camera.position.add(vec.set((Math.random()-.5)*k,(Math.random()-.5)*k,(Math.random()-.5)*k))}
  camera.lookAt(look2);camera.updateMatrixWorld();
  const fpNow=!rp&&FPV.on();if(fpNow)FPV.camera(camera,rdt,fl,redM?0:shake*VFX.opt.shake,redM,world),cock.update(rdt,dayV,redM,VFX.opt.shake);else if(FPV.was){cock.hide();camera.near=10;camera.rotation.order='XYZ';fit()}
  FPV.was=fpNow;if(fpNow){seats[0].ship.visible=seats[0].field.visible=seats[0].ultM.visible=deco[0].ice.visible=false;if(deco[0].hat){deco[0].hat.visible=false;for(const o of deco[0].sr)o.visible=false}}
  world.updateMatrixWorld(true);eyeL.copy(camera.position).applyMatrix4(vecM.copy(world.matrixWorld).invert());
  sky.position.copy(camera.position);for(const [pts] of starSets)pts.position.copy(camera.position);

  picture(rdt,SB);if(fpNow)cock.overlay(camera);
  if(VFX.wantShot){VFX.wantShot=false;try{const a=document.createElement('a');a.download='swarm-arena-'+BIOME.toLowerCase()+'-'+Date.now()+'.png';a.href=renderer.domElement.toDataURL('image/png');a.click();VFX.toast('Saved PNG')}catch(err){VFX.toast('Could not save')}}
 }
 const cock=COCKPIT.make({mat:voxNew,vox:f=>voxMesh(voxF(23,5,7,f,110/23,4.5,5,{...shipPal(PC[0]),q:{c:PC[0].clone().multiplyScalar(.4)}}),null,false),world,renderer,PC,PAL,fl,sun,low:LO,shipFn:SHIP.vox(SHIP.of(0)),body:SHIP.of(0)});
 const lo=LOADOUT.vis({world,seats,PC,fl,N,PY,toW,BR,debris,ripple,shock});
 function dispose(){
  cock.dispose();
  const assets=new Set([ballGeo,ballDepth,blobGeo,mirR,envM,PIC,wallG,podG,gateGeo,fieldGeo,sun.shadow.map]);
  scene.traverse(o=>{assets.add(o.geometry);assets.add(o.material);assets.add(o.material?.map);if(o.isInstancedMesh)o.dispose?.()});
  for(let o of assets)if(!o?.userData?.keep)o?.dispose?.();
  renderer.setRenderTarget(null);renderer.renderLists.dispose()
 }
 const span=()=>{const p=room.P[0],lim=Math.max(1,G-width(p));return project(lim,PY,fl(lim,PY)+10)[0]-project(0,PY,10)[0]};
 // everything is compiled before the first match: also what is still hidden (shields, events, the cockpit)
 function warm(){const vis=[];scene.traverse(o=>{if(!o.visible){vis.push(o);o.visible=true}});if(!size){fit();size='-'}renderer.setRenderTarget(PIC.rt);renderer.compile(scene,camera);for(const o of vis)o.visible=false;PIC.warm(RETRO);renderer.setRenderTarget(null)}
 const onePx=new Uint8Array(4),bench=()=>{const gl=renderer.getContext(),T=[];for(let i=0;i<6;i++){const t=performance.now();draw(.016,0);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,onePx);T.push(performance.now()-t)}return T.sort((a,b)=>a-b)[2]};
 warm();
 return {bench,dbg:{PIC,renderer,scene,world,camera,mirR,envM,weather(on=1){wxOn=on;wxNext=T+40;wxI=on},time(t){T=t}},dispose,height:fl,project,draw,fx,span,frozen:()=>!!(rp||VFX.photoOn),replaying:()=>!!rp,
  ship:s=>{if(FPV.was&&s===0)return [W/2,H*.68];const [x,y,z]=shipW(s);return project(x,z,y)},
  mouseX:u=>project(0,PY,10)[0]+u*span(),
  mouseU:x=>(x-project(0,PY,10)[0])/span(),
  label:s=>{const [x,z]=toW(s,0,A+92);const q=project(x,z,FPV.was?78:40);if(FPV.was)q[1]-=16;return q},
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
const COSMIC=['#b48ae8','#7f9cf0','#f2c48a','','#f4f0e6']; // black-hole trail; the gap is the owner's colour
function worldOverlay(){
   const P=pixSize,scale_=scale;if(view?.frozen?.())return;
   for(let b of room.balls){
    if(b.z||!b.trail||FPV.was&&b.cap===0)continue; // first person: no trail blocks over the balls you hold
    if(MEV.hidden(room,b.x,b.y)||LOADOUT.hid(b))continue;
    let col=C[b.last]||'#d8d2c4',life=MEV.life(b),br=BALL_TYPES[b.t]?.r||10; // no squares on top of the ball itself
    for(let i=0;i<b.trail.length;i++){const [x,y,t]=b.trail[i];let k=1-(clock-t)/life;if(k<=0||Math.hypot(x-b.x,y-b.y)<br)continue;
     let [px,py]=view.project(x,y,view.height(x,y)+10);if(px<-99)continue;const scale=FPV.was?Math.min(2.4,FPV.px*.8):scale_;let s=Math.max(P,Math.round(scale*(b.t==='co'||b.cz>0?17:b.t==='mr'?20:12)*k/P)*P);if(b.cz>0){const w=Math.sin(i*.7)*(1-k)*9*scale;px+=w;py+=Math.cos(i*.9)*(1-k)*6*scale}
     g.globalAlpha=k*(b.t==='co'||b.cz>0?.6:.28);g.fillStyle=b.cz>0?COSMIC[i%5]||col:col;g.fillRect(Math.round((px-s/2)/P)*P,Math.round((py-s/2)/P)*P,s,s)}
    g.globalAlpha=1
   }

   // floor pick-ups: replace RULES' letter with the picture of what it does (same plate, drawn on top)
   const S=v=>Math.max(P,Math.round(v/P)*P);
   if(typeof PICKUPS!=='undefined')for(const q of room.pu||[]){if(!PICKUPS[q.k]||!ICONS[q.k])continue;if(q.t<3&&(clock*6|0)%2)continue;
    const [x,y]=view.project(q.x,q.y,view.height(q.x,q.y)+14+Math.sin(clock*3+q.id)*4),w=S((FPV.was?FPV.px:scale)*26),iw=w-2*P;
    g.globalAlpha=1;g.fillStyle='#0b0d15';g.fillRect(Math.round(x-w/2)+P,Math.round(y-w/2)+P,iw,iw);ICONS[q.k].draw(g,x,y,Math.max(1,Math.floor(iw/8.5)))}
   // inventory: small icons under each paddle (p.inv, max 3)
   if(view.ship&&room.ph!=='lobby')for(let i=FPV.was?room.N:0;i<room.N;i++){const p=room.P[i],inv=p?.inv;if(!inv||!inv.length||p.lives<=0||p.disabled)continue;
    const [sx,sy]=view.ship(i),s=Math.max(2,Math.round(scale*2.2)),cw=s*10;
    for(let j=0;j<inv.length;j++){const cx=sx+(j-(inv.length-1)/2)*cw,cy=sy+Math.max(26,scale*34);
     g.globalAlpha=.8;g.fillStyle='#0b0d15';g.fillRect(Math.round(cx-cw/2+1),Math.round(cy-cw/2+1),cw-2,cw-2);iconDraw(inv[j],g,cx,cy,s)}}
   g.globalAlpha=1;
   for(let b of room.balls)if(b.bomb){let [x,y]=view.project(b.x,b.y,view.height(b.x,b.y)+42);text(Math.ceil(b.bomb),x,y,18,'#f0a0a0','Turbo')}
}
