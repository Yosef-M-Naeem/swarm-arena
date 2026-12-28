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
 Jungle:{kind:0,a:0xeac25a,bg:0x0e2016,top:0x4a92c4,hor:0xd0e2ca,bot:0x10261a,floor:0x3b3e35,f2:0x3a4a2c,haze:0x18301f,hull:0x5a5e4e,trim:0xd8d3b6,rock:0x4d4c3f,
  sun:0xfff0c8,sunI:1.1,hemiS:0xcfe8d0,hemiG:0x1e2e18,hemiI:.72,stars:0,sunS:.004},
 Desert:{kind:2,a:0x3fc2b8,bg:0x6a4026,top:0x5e94c4,hor:0xf2cc96,bot:0x8a5630,floor:0x55392a,f2:0x7a553a,haze:0xa06e48,hull:0x9a7450,trim:0xf0dcc0,rock:0x9a6440,
  sun:0xffe2b0,sunI:1.25,hemiS:0xf0d8b8,hemiG:0x4a2a18,hemiI:.62,stars:0,sunS:.012},
 Glacier:{kind:3,a:0x8ff0c8,bg:0x081426,top:0x060c1c,hor:0x2a4868,bot:0x0c2236,floor:0x2a4660,f2:0x9cc4dc,haze:0x16283e,hull:0x7d94aa,trim:0xeef4f8,rock:0xcfe0ec,
  sun:0xd8e8ff,sunI:.95,hemiS:0xb8d8f0,hemiG:0x10202e,hemiI:.85,stars:.45,sunS:.003},
 // PLUS biomes (VISUALS): 4 volcano basalt, 5 reef sandstone, 6 city concrete, 7 moon regolith
 Volcano:{kind:4,a:0xf0a050,bg:0x1a0e0c,top:0x2a2430,hor:0x945a42,bot:0x1a0c0a,floor:0x302a2a,f2:0x6a3218,haze:0x2a1410,hull:0x4c4444,trim:0xe2d4c4,rock:0x3a3030,
  sun:0xffd4a8,sunI:1.0,hemiS:0xe0b4a4,hemiG:0x301410,hemiI:.72,stars:0,sunS:.006,name:'Volcano',sky:'#f0a050'},
 Reef:{kind:5,a:0xf08a6a,bg:0x0e3a4a,top:0x3f8fc8,hor:0xcfeaf0,bot:0x0e4a5a,floor:0x6a6250,f2:0x3a8a8a,haze:0x2a7a8a,hull:0x7c7c74,trim:0xf4efe0,rock:0x8a7a60,
  sun:0xfff4dc,sunI:1.06,hemiS:0xd8f0f4,hemiG:0x1a3a40,hemiI:.7,stars:0,sunS:.01,name:'Ocean Reef',sky:'#5ec8d8'},
 City:{kind:6,a:0xf0b45c,bg:0x1c1a2a,top:0x2c3a78,hor:0xf0a070,bot:0x14141e,floor:0x46454c,f2:0x9a8656,haze:0x3a3048,hull:0x5a5a66,trim:0xe8e0d0,rock:0x4a4a52,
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
 const bench=()=>{if(opt.quality!=='auto'||au.ok||playing||document.hidden||!view?.bench||benchN>3)return;if(!view.ready()){setTimeout(bench,600);return}benchN++;const ms=view.bench();if(ms>14.5&&au.q!=='low'){down();au.ok=0;setTimeout(bench,1200)}else{au.ok=1;saveAu()}};setTimeout(bench,2500);
 // detail follows the load without a jump. First the particles and the dust in the air thin out (always, a little with every ball beyond 14; more
 // when frames take too long), then the resolution goes down in small steps, and only between rounds a whole preset.
 let thin=1,slow=1,ft=0,ft0=0,floorT=0,rest=0;const STEP=[1,.93,.86,.79,.72];
 const pace=(dt,safe,balls=0)=>{if(dt<=0||document.hidden)return;const own=opt.own.includes('parts');
  if(dt<.09)ft+=(dt*1000-ft)*(ft?Math.min(1,dt*3):1);const want=Math.max(16.7,1000/(+opt.fps||999)),late=ft>want*1.2,t=Math.min(dt,.05);
  if(rest>0)rest-=t;
  if(late&&!stuck&&!own&&rest<=0){if(slow>=1)ft0=ft;slow=Math.max(.35,slow-t*.3);if(slow<=.35&&(floorT+=t)>3&&ft>ft0*.93){rest=600;floorT=0}}else{floorT=0;slow=Math.min(1,slow+t*(late?.2:.04))} // it did not help: the screen or the battery saver sets the pace
  const goal=slow*(own?1:1-.55*Math.max(0,Math.min(1,(balls-14)/46)));thin+=(goal-thin)*Math.min(1,t*1.5);
  if(opt.quality!=='auto'||stuck)return;if(dt>.09)safe=true;if(late&&!own&&slow>.35&&rest<=0){slowN=slowT=0;return} // particles first
  slowN++;slowT+=dt;if(slowT<(slowT/slowN>.06?1.5:2.5))return;const ms=slowT/slowN*1000;slowN=slowT=0;
  if(ms<want*1.22){before=null;return}
  const i=STEP.indexOf(dyn);if(i<=0)before=ms;
  if(i===3&&before&&ms>before*.95){dyn=1;before=null;if(ms<45||!down())stuck=true;return} // a smaller picture did not help: keep the good one
  if(i<STEP.length-1)dyn=STEP[i+1];else if(safe&&!down())stuck=true};
 const C0=C.slice(),CB=['#f0e442','#56b4e9','#009e73','#cc79a7','#e69f00','#d55e00','#0072b2','#dddddd'];
 const applyPal=()=>{const s=opt.palette==='cb'?CB:C0;for(let i=0;i<C.length;i++)C[i]=s[i%s.length]};applyPal();
 const REBUILD=['palette','paddle','ball'];
 const yn=[[1,'On'],[0,'Off']];
 const FIELDS=[['cam','Camera mode',[['fixed','Fixed'],['chase','Third person'],['first','First person'],['follow','Follow action'],['orbit','Cinematic']]],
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
 const api={opt,SKINS,reduced,quality,tier,chip,pace,get dyn(){return dyn},get thin(){return thin},toast,mount,photoOn:false,photoCam:{yaw:0,pitch:0,zoom:1},filter:0,wantShot:false,replayReq:false,
  set(k,v){if(!(k in D))return;if(k==='cam'&&Net.role==='client'&&Net.cam){toast('The host picks the view');FPV.seg();return}
   if(k==='cam'&&v!=='first'&&v!=='chase')api.arenaCam=v;const s0=sig();opt[k]=typeof D[k]==='number'?+v:v;
   if(k in GFX.S&&!opt.own.includes(k))opt.own.push(k); // set by hand: automatic steps leave it alone
   if(k==='quality'){opt.own=opt.own.filter(x=>!GFX.MACHINE.includes(x));dyn=1;stuck=false;before=null;GFX.apply(opt,tier());const px=v==='retro'?3:v!=='auto'&&cfg.pix>1||s0.startsWith('retro')?1:0;if(px)change('pix',px)}
   try{localStorage.swarmVfx=JSON.stringify(opt)}catch{}if(sig()!==s0)fresh();
   if(k==='palette'){applyPal();try{cache=''}catch{}}if(REBUILD.includes(k)){sceneKey='';ensureView()}if(k==='paddle')SHIP.publish();if(k==='cam'&&playing)touchLayout();if(k==='cam'){FPV.fresh();if(Net.role==='host')netLobby()}sync()},
  photo(on=!api.photoOn){if(!view)return;api.photoOn=on;document.body.classList.toggle('vfxPhoto',on);api.photoCam={yaw:0,pitch:0,zoom:1};
   if(playing&&!Net.role){if(on&&!paused){paused=true;api.pp=true}else if(!on&&api.pp){paused=false;api.pp=false}}
   const h=el('vfxHint');h.hidden=!on;NAV.photoHint(h)},
  nextCam(){if(Net.role==='client'&&Net.cam)return toast('The host picks the view');const n=opt.cam==='first'?api.arenaCam||'fixed':opt.cam==='chase'?'first':'chase';api.set('cam',n);toast(n==='chase'?'Third person · '+(CTL.label((CTL.binds().cam||[]).filter(Boolean)[0]||'')||'C')+' = camera sliders':'Camera: '+{fixed:'Fixed',first:'First person',follow:'Follow action',orbit:'Cinematic'}[n])},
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
 renderer.debug.checkShaderErrors=!!window.GLCHK; // asking for errors would wait for every single shader
 const QT=VFX.tier(),QL=VFX.quality(),QK=QL==='low'?.35:QL==='med'?.65:1,RED=VFX.reduced(),LO=QL==='low',HI=QL==='high',RETRO=QT==='retro',WG2=renderer.capabilities.isWebGL2,LAMP=.6,SHD=!LO&&VFX.opt.shadow>0,CUBE=WG2&&!LO&&VFX.opt.refl>0,MIRR=CUBE&&HI;
 renderer.shadowMap.enabled=SHD;renderer.shadowMap.type=HI?THREE.PCFShadowMap:THREE.BasicShadowMap;renderer.autoClear=true;renderer.setClearColor(PAL.bg,1);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,10,40000);
 let T=0,danger=0,shake=0,flash=0,rendT=-99,away=0,waveT=-99,waveA=0,waveAll=false,tiltD=0,tiltM=0;
 const SUNP=new THREE.Vector3(...LK.sun),SUND=SUNP.clone().normalize();
 const SH=new THREE.Vector2(); // where the arena's shadow lands on the ground (set by WLD)

 // ---------- shared GLSL ----------
 const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*19.7));}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){return .5*vn(p)+.25*vn(p*2.03+7.1)+.125*vn(p*4.01+3.3);}`;
 const WV='varying vec3 vW;varying vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';

 // ---------- lights: sky + one key with soft shadows + a rim light from behind ----------
 const lgt=h=>{const k=col(h);return k.multiply(k)},HEMI=PAL.hemiI*(LO?.95:.72),SUNI=PAL.sunI*(LO?1.05:1.5),hemi=new THREE.HemisphereLight(PAL.hemiS,lgt(PAL.hemiG).multiplyScalar(2),HEMI);scene.add(hemi);
 const sunC=col(PAL.sun),sun=new THREE.DirectionalLight(PAL.sun,SUNI);sun.position.copy(SUNP);sun.castShadow=SHD;
 Object.assign(sun.shadow.camera,{left:-720,right:720,top:720,bottom:-720,near:100,far:2600});{const m=QT==='ultra'?1536:HI?1280:896;sun.shadow.mapSize.set(m,m)}sun.shadow.bias=-.0012;sun.shadow.normalBias=1.2;scene.add(sun);
 const fill=new THREE.DirectionalLight(LK.rim,.3);fill.position.set(560,330,-840);scene.add(fill);
 // local light: up to LN soft lamps per frame (hot balls, bombs, magnets, shields, impacts). lamps() picks the strongest.
 const LN=LO?0:QL==='med'?4:8,litU={uLt:{value:Array.from({length:Math.max(1,LN)},()=>new THREE.Vector4(0,-999,0,1))},uLtC:{value:Array.from({length:Math.max(1,LN)},()=>new THREE.Color(0))},uFog:{value:col(PAL.hor)},uRim:{value:col(LK.rim)},uDayL:{value:1},uSunL:{value:SUND},uSunK:{value:col(PAL.sun)},uFl:{value:col(0)},uRefl:{value:1}};
 // what shiny things see: a small cube picture of the surroundings (gradient of the sky on low)
 const WLD=WORLD.make({scene,room,PAL,LK,KIND,N,A,QL,LO,RED,LAMP,NOISE,SUNP,SUND,SH,sun,hemi,camera,col,renderer}),skyU=WLD.skyU;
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
  uN:{value:N},uAp:{value:A},uG:{value:G},uBowl:{value:BOWL},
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
  varying vec3 vW,vSl;uniform float uTime,uN,uAp,uG,uBowl,uSweep,uDanger,uGls,uDayL,uRefl;uniform vec3 uSeatC[8],uShp[8],uFloor,uF2,uAcc,uSunD,uSunK,uEye;${MIRR?'uniform sampler2D uMir;uniform mat4 uMirM;uniform float uMirK;':''}uniform float uAlive[8],uSide[8],uAim[8];
  float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  ${NOISE}${LOCAL}${ENVG}
  vec2 bv=vec2(0.),fp=vec2(1.),gL=vec2(0.),gCS=vec2(0.,1.);vec3 gC=vec3(0.),gS=vec3(0.),gBase=vec3(0.);float gls=0.,det=0.,gA=0.,gD=0.,gM=0.,gW=0.,gSh=1.,hot=0.,ember=0.;
  float mx(vec2 a){return max(a.x,a.y);}
  ${LO?'float vd(vec2 p){return .5;}':'float vd(vec2 p){return vn(p);}'} // fine detail, not on low
  float tl(vec2 f,vec2 S,float w,float b){vec2 a=(f-.5)*S,d=S*.5-abs(a),j=(1.-smoothstep(w-fp*.6,w+fp*.6,d))*min(vec2(1.),1.6*w/fp);bv+=sign(a)*(1.-smoothstep(vec2(w),vec2(w+b),d))*min(vec2(1.),b/fp);return mx(j);}
  ${KIND===1?`uniform vec4 uHole;
  // the accretion disc is part of the floor: hot gas streaming down the walls of the well
  vec4 gasDisc(vec2 p){vec2 q=p-uHole.xy;float r=length(q)/${MEV.HR.toFixed(1)},a=atan(q.y,q.x),k=(r-1.05)/2.7;if(uHole.z<.02||k<0.||k>1.)return vec4(0.);
   float sp=uTime*uHole.w*(3./r),v_=a-sp+log(r)*1.6;vec2 dv=vec2(cos(v_),sin(v_));float n=vn(vec2(r*7.+uTime*1.2,dv.x*2.4+dv.y*1.3+3.))*.42+vn(vec2(r*17.+uTime*1.2,dv.y*3.4+dv.x*2.+5.))*.33+vn(vec2(r*39.+uTime*1.4,dv.x*7.+dv.y*5.+9.))*.25;
   float h=(1.-k)*(.2+1.25*n*n*1.5)*(.8+.34*cos(a+3.14));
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
    if(uSweep>=0.){float rad=uSweep*820.;vec3 sw=mix(uAcc,vec3(1.),.4);e+=sw*sw*(1.-smoothstep(2.,8.,abs(r-rad)))*.5*(1.-uSweep*.7);}
    totalEmissiveRadiance+=e;}`);
 };
 const floor=new THREE.Mesh(fg,floorMat);floor.receiveShadow=true;floor.renderOrder=-2;floor.userData.noMir=1;world.add(floor);

 // ---------- corners: rounded blocks, a bevelled kerb, a light line, and a small beacon tower ----------
 const pillars=[];
 {const RF=c.RF,O=A+9,sh=new THREE.Shape(),arc=f=>[G+Math.sin(f)*RF,A-RF+Math.cos(f)*RF];sh.moveTo(G,-O);for(let j=0;j<=20;j++){const [ax,az]=arc(j/20*TH);sh.lineTo(ax,-az)}
  {const [ax,az]=arc(TH);sh.lineTo(ax+Math.sin(TH)*9,-(az+Math.cos(TH)*9))}sh.lineTo(O*TAN,-O);sh.closePath();
  // the block fills the corner outside the arc the balls bounce off (same circle as the engine: centre G,A-RF, radius RF)
  const eg=new THREE.ExtrudeGeometry(sh,{depth:66,bevelEnabled:false});eg.rotateX(-Math.PI/2);
  const lathe=(pts,seg=28)=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg),blocks=[],kerb=[[],[]],towL=[],towD=[];
  const base=lathe([[0,0],[13,0],[13.4,.6],[13.4,3],[12.6,4],[9.6,4.4],[8.6,5.4],[7.6,24],[7.4,25]]),neck=lathe([[7.2,22],[9.2,25],[9.6,26],[9.6,29],[9,30],[5,30.4],[0,30.4]]),band=lathe([[8.7,11],[9.1,11.5],[8.8,16],[8.4,16.5]]),cage=lathe([[5.4,39.6],[5.8,40],[5.6,41],[3,43],[0,43.6]]),dome=lathe([[4.8,30],[5.2,31],[5.2,39],[4.6,40]],20);
  let lite0=null;
  for(let k=0;k<N;k++){const S=seatM(k);blocks.push([eg,M4(0,-26,0,0,S)]);
   for(let j=0;j<8;j++){const f=(j+.5)/8*TH,w=RF*TH/8;kerb[j%2].push([BX(w+1.2,5,5,1,1),M4(G+Math.sin(f)*(RF+1.5),41,A-RF+Math.cos(f)*(RF+1.5),f,S)])}
   const [x,z]=toW(k,(A+32)*TAN,A+32),T0=M4(x,40,z);towL.push([base,T0],[neck,T0]);towD.push([band,T0],[cage,T0]);
   if(!k){const lite=[[dome,T0]];for(let j=0;j<12;j++){const f=(j+.5)/12*TH;lite.push([BX(RF*TH/12+.6,3,2,.9,1),M4(G+Math.sin(f)*(RF-.6),fl(G,A)+16,A-RF+Math.cos(f)*(RF-.6),f,S)])}
    lite0=pillars.I=new THREE.InstancedMesh(GFX.join(lite),lampMat(),N);lite0.frustumCulled=false;world.add(lite0)}
   lite0.setMatrixAt(k,S);lite0.setColorAt(k,col(PAL.a));pillars.push({capM:{color:col(PAL.a)},hit:0,x,z})}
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
 const shipPal=sc=>({w:{c:col(0xecebe6)},l:{c:col(0xc8c8cc)},k:{c:col(0x2a2c38),m:1},p:{c:sc},d:{c:sc.clone().multiplyScalar(.62)},c:{c:col(0x1c3454),m:2},g:{c:col(0x9ea3b2),m:3},s:{c:sc.clone().multiplyScalar(.95).lerp(col(0xffffff),.26)},e:{c:sc.clone().lerp(col(0xffffff),.45),glow:1}});
 const seats=[];
 const GSEG=12,gateGeo=new THREE.BoxGeometry(1,3,3),wallG=GFX.join([[BX(2*G-8,46,26,3),M4(0,0,A+13)],...[-2,-1,0,1,2].map(j=>[BX(2*G*.17,30,5,2),M4(j*G*.385,-1,A-1)])]),fieldGeo=new THREE.PlaneGeometry(1,1);
 const NIL=new THREE.Matrix4().makeScale(0,0,0),sockM=[],fieldI=(()=>{const g=fieldGeo.clone();g.setAttribute('iC',new THREE.InstancedBufferAttribute(new Float32Array(N*4),4));const o=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'attribute vec4 iC;varying vec4 v;void main(){v=iC;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 v;void main(){gl_FragColor=v;}'}),N);o.frustumCulled=false;world.add(o);return o})(),
  setF=(j,c,a)=>{const q=fieldI.geometry.attributes.iC.array;j*=4;q[j]=c.r;q[j+1]=c.g;q[j+2]=c.b;q[j+3]=a},segI=new THREE.InstancedMesh(BX(2*G/GSEG-1.6,5.4,4.6,1.7,LO?1:2),lampMat(),N*GSEG),sockI=new THREE.InstancedMesh(BX(2*G,1.2,6.4,.5,1),part(0xffffff,.3,.5),N);segI.frustumCulled=sockI.frustumCulled=false;world.add(segI,sockI);
 for(let s=0;s<N;s++){
  const g=new THREE.Group();g.rotation.y=-s*TH;world.add(g);const sc=PC[s];
  const pal=shipPal(sc);
  const ship=HULL.make(SHIP.of(s),sc,voxMat,voxGlow);g.add(ship);
  const gateM=new THREE.MeshBasicMaterial({color:sc});const gate=new THREE.Mesh(gateGeo,gateM);gate.scale.set(2*G,1,1);gate.position.set(0,fl(0,A)+2,A);g.add(gate);gate.scale.y=.001;
  // goal strip as 12 bricks that crack off as lives drop and pop back when healed
  sockM[s]=M4(0,34.5,A-3.6,0,seatM(s));sockI.setMatrixAt(s,sockM[s]);sockI.setColorAt(s,sc.clone().multiplyScalar(.3)); // flush dark socket under the bricks
  for(let j=0;j<GSEG;j++)segI.setColorAt(s*GSEG+j,sc);
  const order=Array.from({length:GSEG},(_,j)=>j).sort((a,b)=>Math.sin(a*12.9+s*7.3)-Math.sin(b*12.9+s*7.3));
  const segs=order.map(()=>({h:1,glint:0}));
  fieldI.setMatrixAt(s,M4(0,fl(0,A)+14,A+1,0,seatM(s),2*G,26,1));setF(s,sc,.07);const field={visible:true},fieldM={opacity:.07},sock={visible:null};
  const wall=new THREE.Group();g.add(wall);
  const wb=new THREE.Mesh(wallG,hull);wb.castShadow=wb.receiveShadow=true;wall.add(wb);
  const trimM=new THREE.MeshBasicMaterial({color:0x56617f});const trim=new THREE.Mesh(BX(2*G-14,4,5,1.6),trimM);trim.position.set(0,24,A+2);wall.add(trim);
  seats.push({sock,g,ship,gate,gateM,field,fieldM,wall,trimM,order,segs,sm:seatM(s),lit:-1,hit:0,wallY:-80,bump:0,puff:0});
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
 const pods=[];for(let j=0;j<4;j++){const a=(j+.5)/4*tau;pods.push([Math.cos(a)*R*.62,Math.sin(a)*R*.62])}bowl.add(new THREE.Mesh(GFX.join(pods.map(([x,z])=>[podG,M4(x,-12,z)])),podM));
 const TEETH=16,lamps=new THREE.InstancedMesh(BX(R*.22,2.4,2.6,1.1,LO?1:2),lampMat(),TEETH);bowl.add(lamps);
 for(let j=0;j<TEETH;j++)lamps.setColorAt(j,tc.set(0));
 const shadowBlob=new THREE.Mesh(new THREE.PlaneGeometry(R*3.2,R*3.2),new THREE.ShaderMaterial({uniforms:{uO:{value:.24}},transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uO;varying vec2 v;void main(){gl_FragColor=vec4(0.,0.,0.,uO*(1.-smoothstep(.1,1.,length(v))));}'}));shadowBlob.rotation.x=-Math.PI/2;shadowBlob.position.y=1;world.add(shadowBlob);
 const accC=col(PAL.a),lampOff=hc.clone().multiplyScalar(.35);

 // ---------- balls: true spheres, ray-cast per pixel inside a small hull (round at any distance, soft edge, soft contact shadow) ----------
 // The cube and gem skins stay faceted on purpose; without WebGL2 every skin falls back to a plain mesh.
 const BSK=VFX.opt.ball,FACET=BSK==='cube'||BSK==='gem',SMOOTH=!FACET&&renderer.capabilities.isWebGL2,BALLR=BR*(BSK==='ringed'?.95:BSK==='orb'?1.1:1.05),BPAT=BSK==='ringed'?1:BSK==='orb'?2:0,bvs=[];
 const ballGeo=BSK==='cube'?BX(BR*1.7,BR*1.7,BR*1.7,2.2):BSK==='gem'?new THREE.OctahedronGeometry(BR*1.3,0):SMOOTH?new THREE.IcosahedronGeometry(BALLR*1.3,1):new THREE.SphereGeometry(BALLR,28,18);
 // Balls leave alpha 0 in the pixel buffer: the post pass then skips its jagged 1-px outline around them (they bring their own soft one).
 const SOFT={transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor};
 const ballL={uL:{value:SUND},uSunC:{value:col(PAL.sun)},uSky:{value:col(PAL.hemiS)},uFl:litU.uFl,uRefl:litU.uRefl,uSeatC:floorU.uSeatC,uAlive:floorU.uAlive,uMirP:{value:0},...envU}; // follows the scene lights, see the ball loop
 const ballVS=`attribute vec4 iC;attribute float iP;varying vec4 vI;varying float vPt;varying vec3 vO,vP,vW;varying vec4 vZ,vC;varying mat3 vN;
  void main(){vI=iC;vPt=iP;mat4 M=modelMatrix;
   #ifdef USE_INSTANCING
   M=M*instanceMatrix;
   #endif
   vec4 w=M*vec4(position,1.);vW=w.xyz;M=M*mat4(mat3(${BALLR.toFixed(3)}));vP=position/${BALLR.toFixed(3)};
   mat4 I=inverse(M);vO=(I*vec4(cameraPosition,1.)).xyz;vN=transpose(mat3(I));
   mat4 K=transpose(projectionMatrix*viewMatrix*M);vZ=K[2];vC=K[3];gl_Position=projectionMatrix*viewMatrix*w;}`;
 // A lacquered ball: soft light, the surroundings, the floor and the goal lamps mirrored in it, one clear highlight.
 const ballFS=`#define uC vI.rgb
  #define uE (vI.rgb*vI.a)
  #define uPat vPt
  uniform vec3 uL,uSunC,uSky,uFl,uSeatC[8];varying vec4 vI;varying float vPt;uniform float uRefl,uMirP,uAlive[8];varying vec3 vO,vP,vW;varying vec4 vZ,vC;varying mat3 vN;${ENVG}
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
 // built-in materials (faceted skins, no WebGL2) get the same per-ball colour patched in
 const instC=m=>{const f=m.onBeforeCompile;m.onBeforeCompile=sh=>{f.call(m,sh);sh.vertexShader='attribute vec4 iC;varying vec4 vI;\n'+sh.vertexShader.replace('void main() {','void main() {vI=iC;');sh.fragmentShader='varying vec4 vI;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vI.rgb;').replace('emissive*emissive','vI.rgb*vI.rgb*vI.a*vI.a')};return m};
 const ballMat=()=>{if(!SMOOTH){const m=part(0xffffff,.2,1);m.flatShading=FACET;return instC(m)}
  return new THREE.ShaderMaterial(Object.assign({uniforms:ballL,vertexShader:ballVS,fragmentShader:ballFS},SOFT))};
 // rings (ball type, and the planet skin's own): rounded hoops, so they still read edge-on from paddle height
 const hoop=(r,t,flat)=>{const g=new THREE.TorusGeometry(r,t,8,48);g.scale(1,1,flat);return g};
 const ringGeo=BSK==='ringed'?hoop(BR*1.52,BR*.22,.2):null,bandGeo=hoop(BR*1.46,BR*.19,.5);
 const hoopMat=()=>{if(!renderer.capabilities.isWebGL2)return instC(new THREE.MeshBasicMaterial()); // this shader needs WebGL2
  return new THREE.ShaderMaterial(Object.assign({uniforms:ballL,
  vertexShader:'attribute vec4 iC;varying vec3 uC,vN,vW;void main(){uC=iC.rgb;mat4 M=modelMatrix*instanceMatrix;vec4 w=M*vec4(position,1.);vW=w.xyz;vN=normalize(transpose(inverse(mat3(M)))*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform vec3 uL;varying vec3 uC,vN,vW;void main(){vec3 n=normalize(vN);float v=dot(n,normalize(cameraPosition-vW)),e=v/clamp(fwidth(v),1e-4,.3);if(e<-.45)discard;
   vec3 R=reflect(-normalize(cameraPosition-vW),n);gl_FragColor=vec4(uC*(.66+.4*smoothstep(-.4,1.,dot(n,uL)))*mix(.7,1.,smoothstep(0.,1.4,e))+.7*smoothstep(.93,.99,dot(R,uL)),clamp(e+.5,0.,1.));}`},SOFT))};
 // floor shadow: dark where the ball touches, plus a soft disc thrown away from the sun; a plain fading disc under airborne balls
 const blobGeo=new THREE.PlaneGeometry(4.4,4.4);
 const ballDepth=SMOOTH&&!LO?new THREE.ShaderMaterial({vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(normalize(position)*${(BALLR*.98).toFixed(3)},1.);}`,fragmentShader:'#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}'}):null;
 const blobU={uS:{value:1}},blobMat=()=>new THREE.ShaderMaterial({uniforms:blobU,transparent:true,depthWrite:false,
  vertexShader:'attribute vec4 iC,iB;varying vec3 uT;varying float uZ;varying vec2 vQ;void main(){vec3 uP=iB.xyz;uZ=iB.w;uT=iC.rgb;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vQ=(w.xz-uP.xy)/uP.z;gl_Position=projectionMatrix*viewMatrix*w;w.xyz+=normalize(cameraPosition-w.xyz)*(2.+uP.z*.25);w=projectionMatrix*viewMatrix*w;gl_Position.z=w.z/w.w*gl_Position.w;}',
  fragmentShader:`uniform float uS;varying float uZ;varying vec3 uT;varying vec2 vQ;const vec2 S=vec2(${(-SUND.x/Math.hypot(SUND.x,SUND.z)).toFixed(4)},${(-SUND.z/Math.hypot(SUND.x,SUND.z)).toFixed(4)});
   void main(){float l=length(vQ);vec2 q=vQ-S*${(Math.hypot(SUND.x,SUND.z)/SUND.y).toFixed(4)};q=vec2(dot(q,S)*${SUND.y.toFixed(4)},dot(q,vec2(-S.y,S.x)));
    float ao=1.-smoothstep(0.,1.1,l),sh=1.-smoothstep(.62,1.15,length(q)),air=1.-smoothstep(.35,1.1,l);
    gl_FragColor=vec4(uT*.16*(1.-uZ),mix(1.-(1.-.42*uS*sh)*(1.-.62*ao),.36*air,uZ));}`});
 const IDLE=col(0xe9e3d3);
 // All balls are four draw calls at most, however many are in play: bodies, type rings, the planet skin's hoops, floor shadows.
 // A ball itself (bvs[i]) only keeps numbers; packBalls() writes them into the shared buffers, the farthest ball first (their edges are soft).
 const BI={cap:96,L:[]};if(ringGeo)ringGeo.rotateX(-Math.PI/2+.45);bandGeo.rotateX(-Math.PI/2);
 const ballI=(g0,m,n,ord,ex)=>{const g=g0.clone();g.userData={};g.setAttribute('iC',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(THREE.DynamicDrawUsage));if(ex)g.setAttribute(ex[0],new THREE.InstancedBufferAttribute(new Float32Array(n*ex[1]).fill(BPAT),ex[1]).setUsage(THREE.DynamicDrawUsage));
  const o=new THREE.InstancedMesh(g,m,n);o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);o.frustumCulled=false;o.renderOrder=ord;o.count=0;return o};
 function ballPool(){ // built once; built again at twice the size should there ever be more balls
  const old=BI.L.slice(),n=BI.cap,m=(j,f)=>old[j]?old[j].material:f();BI.ord=new Int32Array(n);BI.key=new Float32Array(n);
  BI.body=ballI(ballGeo,m(0,ballMat),n,0,['iP',1]);BI.blob=ballI(blobGeo,m(1,blobMat),n,-1,['iB',4]);BI.band=ballI(bandGeo,m(2,hoopMat),n,1);BI.hoop=ringGeo?ballI(ringGeo,m(3,hoopMat),n,1):null;
  BI.body.castShadow=FACET||!!ballDepth;if(ballDepth)BI.body.customDepthMaterial=ballDepth;BI.L=[BI.body,BI.blob,BI.band,BI.hoop].filter(Boolean);for(const o of BI.L)world.add(o);for(const o of old){world.remove(o);o.geometry.dispose();o.dispose()}}
 ballPool();
 function mkBall(){const v={band:{visible:false,color:new THREE.Color()},grp:{visible:false,position:new THREE.Vector3(),scale:new THREE.Vector3(1,1,1),hoop:{visible:true}},mat:{color:new THREE.Color()},blob:{visible:false,s:1,n:new THREE.Vector3(0,1,0)},em:.2,pat:BPAT,dx:1,dz:0,air:0,sq:0,roll:new THREE.Quaternion(),id:null,x:0,z:0};bvs.push(v);return v}
 const setI=(o,j,c,a)=>{const q=o.geometry.attributes.iC.array;j*=4;q[j]=c.r;q[j+1]=c.g;q[j+2]=c.b;q[j+3]=a};
 // write 16 numbers: three axes and a place
 const put16=(o,j,ax,ay,az,bx,by,bz,cx,cy,cz,p,h=0)=>{const m=o.instanceMatrix.array;j*=16;m[j]=ax;m[j+1]=ay;m[j+2]=az;m[j+3]=0;m[j+4]=bx;m[j+5]=by;m[j+6]=bz;m[j+7]=0;m[j+8]=cx;m[j+9]=cy;m[j+10]=cz;m[j+11]=0;m[j+12]=p.x;m[j+13]=p.y+h;m[j+14]=p.z;m[j+15]=1};
 const blobP=new THREE.Vector3(),flush=(o,n,b)=>{o.count=n;o.visible=n>0;if(!n)return;for(const a of [o.instanceMatrix,o.geometry.attributes.iC,b]){if(!a)continue;a.updateRange.count=n*a.itemSize;a.needsUpdate=true}};
 function packBalls(n){
  if(n>BI.cap){while(BI.cap<n)BI.cap*=2;ballPool()}
  const O=BI.ord,K=BI.key,e=camera.matrixWorldInverse.elements;let m=0,nb=0,nr=0,nh=0;
  for(let i=0;i<n;i++){const v=bvs[i];if(!v.grp.visible&&!v.blob.visible)continue;const p=v.grp.position,k=e[2]*p.x+e[6]*p.y+e[10]*p.z;let j=m++-1;while(j>=0&&K[j]>k){K[j+1]=K[j];O[j+1]=O[j];j--}K[j+1]=k;O[j+1]=i}
  let c=0;const pat=BI.body.geometry.attributes.iP,bb=BI.blob.geometry.attributes.iB,B=bb.array;
  for(let k=0;k<m;k++){const v=bvs[O[k]],p=v.grp.position;
   if(v.blob.visible){const N_=v.blob.n,s=v.blob.s,l=Math.sqrt(N_.y*N_.y+N_.z*N_.z)||1,x1=l,y1=-N_.x*N_.y/l,z1=-N_.x*N_.z/l,x2=0,y2=-N_.z/l,z2=N_.y/l; // a flat square on the slope
    put16(BI.blob,nb,x1*s,y1*s,z1*s,-x2*s,-y2*s,-z2*s,N_.x*s,N_.y*s,N_.z*s,blobP.set(v.x,v.fy+1,v.z));setI(BI.blob,nb,v.mat.color,1);B[nb*4]=v.x;B[nb*4+1]=v.z;B[nb*4+2]=s;B[nb*4+3]=v.air;nb++}
   if(!v.grp.visible)continue;
   const s=v.grp.scale,dx=v.dx,dz=v.dz,q=v.roll,x=q.x,y=q.y,z=q.z,w=q.w,f=s.x-s.y; // rolled, then stretched along its path
   const a0=1-2*(y*y+z*z),a1=2*(x*y+w*z),a2=2*(x*z-w*y),b0=2*(x*y-w*z),b1=1-2*(x*x+z*z),b2=2*(y*z+w*x),c0=2*(x*z+w*y),c1=2*(y*z-w*x),c2=1-2*(x*x+y*y),da=(a0*dx+a2*dz)*f,db=(b0*dx+b2*dz)*f,dc=(c0*dx+c2*dz)*f;
   put16(BI.body,c,a0*s.y+da*dx,a1*s.y,a2*s.y+da*dz,b0*s.y+db*dx,b1*s.y,b2*s.y+db*dz,c0*s.y+dc*dx,c1*s.y,c2*s.y+dc*dz,p);setI(BI.body,c,v.mat.color,v.em);pat.array[c]=v.pat;c++;
   const r=v.band.visible?BI.band:v.grp.hoop.visible?BI.hoop:null;if(r){const j=r===BI.band?nr++:nh++;put16(r,j,dx*s.x,0,dz*s.x,0,s.y,0,-dz*s.z,0,dx*s.z,p);setI(r,j,r===BI.band?v.band.color:v.mat.color,1)}}
  flush(BI.body,c,pat);flush(BI.blob,nb,bb);flush(BI.band,nr);if(BI.hoop)flush(BI.hoop,nh)}
 const rollQ=new THREE.Quaternion(),rollA=new THREE.Vector3();
 const queue=ballI(ballGeo,BI.body.material,7,0,['iP',1]);for(let j=0;j<7;j++)setI(queue,j,IDLE,0);bowl.add(queue);
 const QP=n=>n<=1?[[0,0]]:n===2?[[-11,0],[11,0]]:n===3?[[0,-12],[10.4,6],[-10.4,6]]:[[0,0],...Array.from({length:Math.min(6,n-1)},(_,j)=>[Math.cos(j/6*tau)*19,Math.sin(j/6*tau)*19])];

 // =================== THE WORLD AROUND THE ARENA: world.js + lands.js ===================

 // ---------- weather fronts: rain / blizzard / sand gusts / ash / shooting stars. FX draws them; here is only when they come and how strong ----------
 let wxI=0,wxOn=0,wxNext=T+35+Math.random()*35,bolt=0,boltNext=0;const rainy=KIND===0||KIND===5||KIND===6;
 function updWeather(dt){
  if(T>wxNext){wxOn=wxOn?0:1;wxNext=T+(wxOn?18+Math.random()*8:60+Math.random()*50)}
  wxI+=((VFX.opt.weather&&wxOn?1:0)-wxI)*Math.min(1,dt*.4);if(wxI<.004&&!wxOn)wxI=0;stv?.level(dt);fxs.weather(KIND===5&&stv.k?Math.max(wxI,stv.k):wxI,dt);
  if((KIND===0||KIND===6)&&wxI>.7&&!VFX.reduced()&&T>boltNext){boltNext=T+7+Math.random()*7;bolt=1}
 }
 // ---------- day / night: a slow 4-minute loop for the biomes with an atmosphere ----------
 const DAYAMP=[1,0,1,1,.6,1,1,0][KIND],skyTop=col(PAL.top),skyHor=col(PAL.hor),skyBot=col(PAL.bot),nightT=col(0x05070f),nightH=col(KIND===6?0x55384a:0x161c2e),overC=col(0x6a7078),boltC=col(0xdce0f0);
 const floorL=lgt(PAL.floor);let dayV=1,dusk=0,nightK=0,dnK=1;const duskC=col(0xff9c60),moonC=col(0x9cb8f0);
 function dayNight(dt){
  let dn=1;if(DAYAMP&&VFX.opt.cycle)dn=.5+.5*Math.cos(T/240*tau+(KIND===6?1.35:0));else if(KIND===6)dn=.55;
  dnK=dn;dusk=4*dn*(1-dn)*DAYAMP;const night=nightK=(1-dn)*DAYAMP*.8,oc=wxI*(rainy?.45:KIND===1||KIND===7?0:.25);bolt=Math.max(0,bolt-dt*1.6);dayV=1-night;
  skyU.uTop.value.copy(skyTop).lerp(nightT,night).lerp(overC,oc*.5).lerp(boltC,bolt*.45);
  skyU.uHor.value.copy(skyHor).lerp(nightH,night*.85).lerp(overC,oc*.6).lerp(boltC,bolt*.5);
  skyU.uBot.value.copy(skyBot).lerp(nightT,night*.6);
  const lk=VFX.opt.light;sun.intensity=SUNI*lk*(1-.55*night)*(1-.35*oc);hemi.intensity=(HEMI*(1-.3*night)*(1-.15*oc)+bolt*.5)*(.5+.5*lk)*(1-.3*Math.max(0,VFX.opt.shadow-1));sun.shadow.radius=Math.min(1,VFX.opt.shadow);fill.intensity=.3*lk;envU.uEnvK.value=.35+.65*dayV;litU.uRefl.value=VFX.opt.refl;
  stv?.sky?.(skyU,sun,hemi);
  litU.uSunK.value.copy(sun.color).multiplyScalar(sun.intensity);litU.uFl.value.copy(floorL).multiplyScalar(hemi.intensity*.8+sun.intensity*SUND.y)}
 // ---------- local lamps: everything that shines for real lights the floor, walls and ships around it ----------
 const flr=[];let flrI=0;
 function flare(x,z,h,c,r,k,dur){flr[flrI++%6]={x,y:fl(x,z)+h,z,c:col(c),r,k:RED?k*.5:k,t:0,dur}} // a short soft light that only fades
 const LQ=Array.from({length:LN+1},()=>({x:0,y:0,z:0,r:0,k:0,c:null,w:0})); // only the strongest LN are kept, sorted while they come in
 LQ.n=0;function addLamp(x,y,z,r,k,c){const w=k*r;if(k<=.02||LQ.n===LN&&w<=LQ[LN-1].w)return;const o=LQ[LN];let j=Math.min(LQ.n,LN-1);LQ[LN]=LQ[j];while(j>0&&LQ[j-1].w<w){LQ[j]=LQ[j-1];j--}LQ[j]=o;o.x=x;o.y=y;o.z=z;o.r=r;o.k=k;o.c=c;o.w=w;if(LQ.n<LN)LQ.n++}
 function lamps_(dt,SP,SB){if(!LN)return;LQ.n=0;const add=addLamp;
  for(const f of flr){f.t+=dt;if(f.t<f.dur)add(f.x,f.y,f.z,f.r,f.k*(1-f.t/f.dur)**2,f.c)}
  for(const b of SB){if(MEV.hidden(room,b.x,b.y))continue;const y=fl(b.x,b.y)+BR+(b.z||0)+8;if(b.bomb)add(b.x,y,b.y,130,.75+.2*Math.sin(T*4),Kd83a3a);else if(b.t==='fb'||b.t==='co')add(b.x,y,b.y,130,.7,b.t==='co'?K9cc8ff:Kf09040);else if(b.hot>0)add(b.x,y,b.y,105,.8,Kf09040)}
  for(let i=0;i<N;i++){const p=SP[i];if(p.lives<=0||p.disabled)continue;const [x,z]=toW(i,p.u,PY),y=fl(p.u,PY)+14;
   if(i===0&&FPV.in){if(room.P[0].shd>0)add(x,y,z,shieldR(p)*1.5,.12,PC[0]);continue} // from the cockpit your own lamp would only blind you
  if(room.P[i].shd>0)add(x,y,z,shieldR(p)*1.5,.55,PC[i]);else if(p.mag)add(x,y,z,Math.min(220,(p.pulse?pulseRange(p):reach(p))*1.25),.3+.45*Math.min(1,p.ch/charge(p)),p.pulse?Kf4f0e6:PC[i]);else if(room.P[i].ovr>0)add(x,y,z,120,.5,Kf09040);else if(p.ult>=1)add(x,y,z,90,.3,PC[i])}
  if(volc&&volc.visible)add(0,volcY+130,0,380,.95,Kf09040);
  if(wl.k>.02)add(wl.x,20,wl.z,250,.6*wl.k,Kf09040);
  for(let i=0;i<LN;i++){const o=LQ[i];if(i<LQ.n){litU.uLt.value[i].set(o.x,o.y,o.z,o.r);litU.uLtC.value[i].copy(o.c).multiply(o.c).multiplyScalar(o.k*1.3*VFX.opt.light)}else litU.uLtC.value[i].setScalar(0)}}
 // ---------- effects: particles, trails, rings, domes, weather, event models (fx.js) ----------
 const fxs=FX.make({world,renderer,PC,PAL,KIND,N,A,RIM,PY,BR,BOWL,WELL,WELLW,fl,toW,wl,QL,RED,sun,sunD:SUND,evc:MAPEV[BIOME]?.col,fp:()=>FPV.in,eye:FPV.eye,bowl:()=>BOWLZ,aimAll:()=>aimAll()}),jet=fxs.jets(pods,bowl,col(PAL.a).lerp(col(0xffffff),.35));
 const stv=KIND===5||KIND===2?STORM.vis({fxs,WLD,world,KIND,A,N,QL,RED,wg2:WG2,TAN,fl,camera}):null;
 // ---------- victory podium: the last ship standing rises on a voxel pillar in the middle ----------
 const pod=new THREE.Group();pod.visible=false;world.add(pod);
 for(const [w,h,y,m] of [[90,20,-10,hullDark],[74,24,-32,hull],[60,22,-55,hullLight]]){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),m);b.position.y=y;b.castShadow=b.receiveShadow=true;pod.add(b)}
 const podTrim=new THREE.Mesh(new THREE.BoxGeometry(92,3,92),new THREE.MeshBasicMaterial({color:PAL.a}));podTrim.position.y=-1;pod.add(podTrim);
 let podium=null;
 function podiumStart(w){if(podium?.ship)pod.remove(podium.ship);const sh=seats[w].ship.clone();sh.position.set(0,1,0);sh.rotation.set(0,0,0);sh.scale.setScalar(1.25);sh.visible=true;pod.add(sh);podium={t:0,w,ship:sh,cf:0};podTrim.material.color.set(PCs[w])}
 function updPodium(dt){if(!podium){pod.visible=false;return}podium.t+=dt;const t=podium.t,up=t<1.2?1-Math.pow(1-t/1.2,3):t>8?Math.max(0,1-(t-8)/1.2):1;
  pod.visible=true;pod.position.set(0,-70+up*70,0);podium.ship.rotation.y+=dt*.7;
  if(t<4.5&&(podium.cf-=dt)<=0){podium.cf=.3;fxs.burst('paper',0,0,pod.position.y+26,{n:14,col:PC[podium.w],col2:0xf4f0e6,speed:130,up:430});fxs.burst('fine',0,0,pod.position.y+26,{n:18,col:PC[podium.w],col2:PAL.a,speed:120,up:380,grav:200,life:2});fxs.burst('glint',0,0,pod.position.y+20,{n:3,col:PAL.a,col2:0xffffff,r:46,up:120,life:1.3})}
  if(t>9.2){pod.remove(podium.ship);podium=null;pod.visible=false}}
 // ---------- replay recorder: the last few seconds of balls + paddles, kept client-side ----------
 const REC=[],RECMAX=4.2;let clip=null,pend=null,rp=null,lastF=null,photoF=null,hold=0,autoAt=0,evBuf=[],lastNow=0,orbitA=0;
 const fol=new THREE.Vector3(),look2=new THREE.Vector3(),camUp=new THREE.Vector3(0,1,0),Yax=new THREE.Vector3(0,1,0),sph=new THREE.Spherical();
 // Snapshots are kept in a pool and written over: a long round with many balls must not leave thousands of objects behind. keep = part of the clip.
 const POOL=[],free=f=>{if(!f.keep&&POOL.length<400)POOL.push(f)},copyBall=(()=>{try{return new Function('o','b',Object.keys(BALL0).map(k=>'o.'+k+'=b.'+k).join(';'))}catch{return Object.assign}})(),PK=['u','vu','aim','mag','pulse','lives','disabled','ch','guard'];
 const snap=()=>{const f=POOL.pop()||{b:[],B:[],p:[],ev:[]},L=room.balls;f.t=T;f.keep=f.rec=false;f.ev=evBuf.length?evBuf.splice(0):NOEV;f.b.length=L.length;
  for(let i=0;i<L.length;i++){const b=L[i],o=f.b[i]=f.B[i]??={...BALL0};copyBall(o,b);o.trail=null;o.z=b.z||0;o.vx=b.vx||0;o.vy=b.vy||0}
  f.p.length=room.P.length;for(let i=0;i<room.P.length;i++){const p=room.P[i];let o=f.p[i];if(!o||Object.getPrototypeOf(o)!==p)o=f.p[i]=Object.create(p);for(let k=0;k<9;k++)o[PK[k]]=p[PK[k]]}return f},NOEV=[];
 const tagEl=()=>{let e=document.getElementById('vfxTag');if(!e){e=document.createElement('div');e.id='vfxTag';e.setAttribute('role','status');document.body.appendChild(e)}return e};
 function startReplay(auto){if(!clip||clip.f.length<4){VFX.toast('No goal recorded yet');return}rp={c:clip,t:0,sp:.5,i:0,auto};const e=tagEl();e.hidden=false;e.textContent='REPLAY · ½ speed'+(clip.big?' · knockout':'')}
 function endReplay(){rp=null;const e=document.getElementById('vfxTag');if(e)e.hidden=true}
 // ---------- the final passes (gfx.js) ----------
 const gl2=WG2||!!renderer.extensions.get('WEBGL_depth_texture'),G0=LK.g,PIC=GFX.post({renderer,LAMP,hdr:WG2&&!LO&&!!renderer.extensions.get('EXT_color_buffer_float'),depth:gl2&&(!LO||RETRO),grade:G0,uAir:skyU.uHor.value,ink:col(PAL.bg).multiplyScalar(.5),haze:LK.haze,shim:KIND===2&&!RED}),finalU=PIC.U;
 // the mirror: the same view from below the floor, at half size, without floor and platform
 const mCam=new THREE.PerspectiveCamera(),mV=new THREE.Matrix4(),mP=new THREE.Plane(),mq4=new THREE.Vector4(),mN=new THREE.Vector3(),mF=new THREE.Matrix4().makeScale(-1,1,1),mS=new THREE.Matrix4().makeScale(1,-1,1),hidden=[];mCam.matrixAutoUpdate=false;
 const hideAll=(L,f)=>{for(const o of L)if(o.visible&&f(o)){o.visible=false;hidden.push(o)}},showAll=()=>{for(const o of hidden)o.visible=true;hidden.length=0};
 const isBg=o=>o!==world&&!o.isLight,noMir=o=>o.userData.noMir,hideWorld=on=>{if(on)hideAll([world],()=>true);else showAll()};
 function mirror(){mirU.uMirK.value=MIRR&&VFX.opt.refl>.05?1:0;if(!mirU.uMirK.value)return;
  mV.copy(world.matrixWorld).multiply(mS).multiply(vecM.copy(world.matrixWorld).invert());mCam.matrixWorldInverse.copy(mF).multiply(camera.matrixWorldInverse).multiply(mV);mCam.matrixWorld.copy(mCam.matrixWorldInverse).invert();mCam.matrix.copy(mCam.matrixWorld);
  const e=mCam.projectionMatrix.copy(camera.projectionMatrix).elements;e[8]*=-1;
  // cut away what is below the floor: the near plane is laid into it
  mP.setFromNormalAndCoplanarPoint(mN.set(0,1,0).transformDirection(world.matrixWorld),vec.set(0,-1,0).applyMatrix4(world.matrixWorld)).applyMatrix4(mCam.matrixWorldInverse);mq4.set(mP.normal.x,mP.normal.y,mP.normal.z,mP.constant);
  const qx=(Math.sign(mq4.x)+e[8])/e[0],qy=(Math.sign(mq4.y)+e[9])/e[5],qw=(1+e[10])/e[14],k=2/(mq4.x*qx+mq4.y*qy-mq4.z+mq4.w*qw);e[2]=mq4.x*k;e[6]=mq4.y*k;e[10]=mq4.z*k+1;e[14]=mq4.w*k;
  mCam.projectionMatrixInverse.copy(mCam.projectionMatrix).invert();mirU.uMirM.value.copy(mCam.projectionMatrix).multiply(mCam.matrixWorldInverse).multiply(world.matrixWorld);
  mirU.uMirM.value.elements[0]*=1;hideAll(scene.children,isBg);hideAll(world.children,noMir);const ck=cock.group.visible;cock.group.visible=false;ballL.uMirP.value=1;
  renderer.setClearColor(0,0);renderer.setRenderTarget(mirR);renderer.render(scene,mCam);renderer.setClearColor(PAL.bg,1);ballL.uMirP.value=0;cock.group.visible=ck;showAll()}
 let envT=0,mirF=false;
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
  if(envM&&(envT-=dt)<=0){envT=.14;envM.step(hideWorld)}if(VFX.thin>.8||(mirF=!mirF))mirror(); // a full arena: reflections every second frame (they keep their own matrix, so they stay in place)
  sh.autoUpdate=true;renderer.setRenderTarget(PIC.rt);renderer.render(scene,camera);scene.autoUpdate=true;
  smear(SB);PIC.run(camera,dt,{retro:RETRO,calm:VFX.reduced()||VFX.photoOn})}

 // ---------- camera fit ----------
 const vec=new THREE.Vector3(),vecM=new THREE.Matrix4();
 function project(x,y,h){if(FPV.in&&COCKPIT.hides(x,y,h))return [-9999,-9999];vec.set(x,h,y).applyMatrix4(world.matrixWorld);if(FPV.was){vec.applyMatrix4(camera.matrixWorldInverse);if(vec.z>-12)return [-9999,-9999];FPV.px=H/(2*Math.tan(camera.fov*Math.PI/360)*-vec.z);vec.applyMatrix4(camera.projectionMatrix)}else vec.project(camera);return [(1+vec.x)*W/2,(1-vec.y)*H/2]}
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
  const lw=Math.max(64,Math.round(W*fine)),lh=Math.max(48,Math.round(H*fine));PIC.size(lw,lh,RETRO);mirR?.setSize(Math.max(64,lw>>1),Math.max(48,lh>>1));mirF=false;
  WLD.fit(lh);
 }

 // ---------- event hooks: small, readable reactions; nothing strobes ----------
 const shipW=s=>{const p=room.P[s],[x,z]=toW(s,p?.u||0,PY);return [x,fl(x,z)+8,z]};
 // visual-only part (also re-fired while a replay plays back)
 function fxVis(e){
  const [k,x,y,s]=e;fxs.event(e);lo.fx(e);wildV?.ev(e);brkV.fx(e);if(k==='mevh')volcHit=1;
  const sh=k==='mevh'?.18:k==='mevx'?.14:k==='mevp'?.12:k==='mevw'?.3:k==='mevs'?.35:k==='meve'&&KIND===4&&e[4]?.6:0;if(sh)shake=Math.max(shake,sh);
  if(k==='mevt'){if(seats[s])seats[s].hit=1}
  // the short soft light that goes with it
  const c=PCs[s]||'#ffffff';
  if(k==='g')flare(x,y,24,c,210,.9,.7);else if(k==='h')flare(x,y,16,c,85,.55,.28);else if(k==='boom')flare(x,y,40,0xff9a50,330,1.3,.9);else if(k==='out'){const [gx,gz]=toW(x,0,A);flare(gx,gz,40,0xffa860,300,1.1,1)}
  else if(k==='phoenix')flare(x,y,30,0xf0c050,240,.8,1);else if(k==='pulse')flare(x,y,20,c,(e[4]||140)*1.1,.6,.35);else if(k==='ult')flare(x,y,40,c,Math.min(380,(e[4]||300)*1.1),.9,.9);else if(k==='mevg')flare(x,y,14,0xffd890,120,.6,.12);else if(k==='meve'&&KIND===4&&e[4])flare(0,0,60,0xffa050,380,1.3,1.6)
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
  else if(k==='wave'){waveT=T;waveA=e[3]??room.aim?.ang??0;waveAll=aimAll()}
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
 const EVC=col(MAPEV[BIOME]?.col||'#f0b44c');
 // ice block for frozen paddles, hat and siren lights for mafia and cops
 const iceG=new THREE.BoxGeometry(1,34,44),iceMt=new THREE.MeshBasicMaterial({color:0xbfe8f8,transparent:true,opacity:.5,depthWrite:false}),deco=seats.map(v=>{const ice=new THREE.Mesh(iceG,iceMt);ice.visible=false;v.g.add(ice);const o={ice};if(KIND===6){o.hat=fxs.hatG(std);v.g.add(o.hat);o.hat.visible=false;o.hat.scale.setScalar(.8);o.sr=[0,1].map(j=>{const b=new THREE.Mesh(fxs.sirenG,lampMat());b.visible=false;v.g.add(b);return b})}return o});
 let volc=null,lava=null,volcY=-190,volcHit=0,spider=null,stormK=0,ship=null,bowlUp=0,puffT=0,orbT=0;
 if(KIND===4){const v=fxs.volcano(MEV.VR);volc=new THREE.Group();volc.add(v.m);world.add(volc);lava=v.u;volc.visible=false}
 if(KIND===0){spider=fxs.spider(std);world.add(spider);spider.visible=false}
 if(KIND===5){ // the bowl becomes a ship; rain and spray blow the way it sways
  ship=new THREE.Group();tiltG.add(ship);const wd=std(0x7a5638,.9),sl=std(0xf0e8d4,.9,{side:THREE.DoubleSide}),mast=new THREE.Mesh(new THREE.BoxGeometry(5,92,5),wd);mast.position.y=70;mast.castShadow=true;ship.add(mast);
  const sail=new THREE.Mesh(new THREE.BoxGeometry(62,50,2),sl);sail.position.set(0,82,3);sail.castShadow=true;ship.add(sail);const yard=new THREE.Mesh(new THREE.BoxGeometry(74,4,4),wd);yard.position.set(0,108,0);ship.add(yard);
  for(const [x,rz] of [[BOWL*1.25,-.5],[-BOWL*1.25,.5]]){const b=new THREE.Mesh(new THREE.BoxGeometry(34,16,30),wd);b.position.set(x,24,0);b.rotation.z=-rz;ship.add(b)}
  const fl2=new THREE.Mesh(new THREE.BoxGeometry(18,10,2),new THREE.MeshBasicMaterial({color:PAL.a}));fl2.position.set(9,118,0);ship.add(fl2);ship.visible=false;}
 // black hole (Space): a pure black sphere, a thin photon ring, the far side of the disc bent over the top, and a spinning disc of gas
 const wildV=KIND===0||KIND===3?WILDFX({world,fxs,std,fl,KIND,LO,RED}):null;
 let tiltW=0,tiltA=0,tiltX=0,tiltY=0,hole=null,holeK=0;
 if(KIND===1){
  const HR=MEV.HR,HN=`float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}`;
  hole=new THREE.Group();world.add(hole);hole.u={uT:{value:0},uK:{value:0}};
  hole.add(hole.ball=new THREE.Mesh(new THREE.SphereGeometry(HR,28,18),new THREE.MeshBasicMaterial({color:0x000000})));
  const gas=`vec3 gas(float h){return mix(vec3(.55,.2,.1),mix(vec3(.95,.62,.32),vec3(1.,.93,.8),smoothstep(.55,1.,h)),smoothstep(.1,.6,h));}`;
  const halo=hole.halo=new THREE.Mesh(new THREE.PlaneGeometry(HR*4,HR*4),new THREE.ShaderMaterial({uniforms:hole.u,transparent:true,depthWrite:false,vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 vP;uniform float uT,uK;${HN}${gas}void main(){float r=length(vP)/${HR.toFixed(1)},a=atan(vP.y,vP.x);if(r<1.)discard;float up=.45+.55*smoothstep(-.9,.9,sin(a));
    float ring=1.-smoothstep(.0,.05,abs(r-1.05));float n=n2(vec2(r*12.,cos(a+uT*.5)*3.+4.))*.6+n2(vec2(r*34.,sin(a+uT*.7)*7.+4.))*.4;float arc=smoothstep(1.06,1.14,r)*(1.-smoothstep(1.22,1.62,r+n*.12))*up*(.55+.45*n);float h=arc*.95+ring;
    float al=max(ring*.95,arc*.85);if(al<.03)discard;gl_FragColor=vec4(gas(h)*(.9+.3*h),al*uK);}`}));hole.add(halo);
  hole.visible=false;}
 function mevVis(dt,SP,SB){
  const m=room.me||{st:'idle',bar:0,webs:[]},on=m.st==='on',ease=(v,t,k)=>v+(t-v)*Math.min(1,dt*k);volcHit=Math.max(0,volcHit-dt*3);
  // charge ring (hidden under the volcano)
  const f=m.st==='idle'?m.bar:on?m.t/Math.max(1,m.dur):1,off=!playing||room.mode==='potato'||(KIND===4&&on);
  if(!off)fxs.arc(98.5,109.5,f,m.st==='warn'?(RED?.9:.72+.28*Math.sin(T*7)):.9,EVC,m.st==='warn'||m.bar>.75?1:.3);
  // small biome hints while the bar is nearly full
  if(playing&&dt>0&&(m.st==='warn'||m.st==='idle'&&m.bar>.6)&&(puffT-=dt)<=0){puffT=m.st==='warn'?.12:1.2-m.bar;const a=Math.random()*tau,r=60+Math.random()*(A-120),X=Math.cos(a)*r,Y=Math.sin(a)*r;fxs.burst(KIND===3?'snow':KIND===4?'ember':'fine',X,Y,3,{n:5,col:KIND===3?0xffffff:EVC,col2:0xf4f0e6,speed:24,up:KIND===4?210:120,r:10});if(KIND===4||KIND===2)fxs.burst('dust',X,Y,2,{n:2,col:KIND===4?0x5a504c:0xd8b080,up:40,alpha:.22})}
  for(let i=0;i<N;i++){const p=SP[i];
   // frozen, mafia, cops
   const dd=deco[i],alive=p.lives>0&&!p.disabled,y=fl(p.u,PY);dd.ice.visible=alive&&room.P[i].fx?.ice>0;if(dd.ice.visible){dd.ice.position.set(p.u,y+15,PY);dd.ice.scale.x=width(p)*2.1}
   if(dd.hat){const boss=on&&m.boss===i&&alive,cop=on&&m.boss>=0&&!boss&&alive;dd.hat.visible=boss&&!(i===0&&FPV.in);if(boss)dd.hat.position.set(p.u,y+21+Math.sin(T*3)*1.2,PY);dd.sr.forEach((b,j)=>{b.visible=cop&&!(i===0&&FPV.in);if(cop){b.position.set(p.u+(j?9:-9),y+26,PY);b.material.color.set(j?0x4a7ae0:0xd84a4a).multiplyScalar(RED?.8:.42+.58*(.5+.5*Math.sin(T*6+j*Math.PI)))}})
    if(m.st==='spin')floorU.uAim.value[i]=m.lit===i?1:floorU.uAim.value[i]*.9;else if(boss)floorU.uAim.value[i]=Math.max(floorU.uAim.value[i],.7)}}
  // roulette wheel on the bowl's lamps points at the lit seat
  if(KIND===6&&m.st==='spin'&&m.lit>=0){const [lx,lz]=toW(m.lit,0,A),la=Math.atan2(lz,lx);for(let j=0;j<TEETH;j++){const a=j/TEETH*tau,near=Math.max(0,Math.cos(angD(a,la)));lamps.setColorAt(j,tc.copy(PC[m.lit]).multiplyScalar(near>.9?1.2:.18))}lamps.instanceColor.needsUpdate=true;tiltD=la;tiltM=.22}
  // volcano pushes up, the bowl flies out of its way
  if(volc){const w=on?1:0;volcY=ease(volcY,w?0:-190,on?2.2:3.5);volc.visible=volcY>-150;volc.position.set((Math.random()-.5)*volcHit*6,volcY,(Math.random()-.5)*volcHit*6);bowlUp=ease(bowlUp,on||m.st==='warn'&&m.t<1.6?1:0,1.6);
   const hp=m.hpm?m.hp/m.hpm:1;lava.uHit.value=volcHit;lava.uHeat.value=.4+.6*hp;volc.scale.set(1,on?.72+.28*hp:1,1);
   if(on&&(orbT-=dt)<=0&&dt>0){orbT=.11;const y=112*volc.scale.y;fxs.burst('smoke',0,0,y,{n:2,col:0x5e5654,col2:0x7e7472,r:12,speed:22,up:95,size:1.25,life:1.6,alpha:.3});fxs.burst('ember',0,0,y,{n:4,col:0xff8a30,col2:0xffd080,r:14,speed:46,up:150,life:1.2})}
   rig.position.y+=bowlUp*bowlUp*900;rig.visible=bowlUp<.97;shadowBlob.visible=bowlUp<.5}
  if(hole){const S=m.spd;holeK=ease(holeK,on&&S&&m.t>.5?1:0,on?1.6:4);const vis=holeK>.02;hole.visible=vis;floorU.uHole.value.set(wl.x,wl.z,wl.k=vis?holeK:0,m.dir||1);
   if(vis){if(S){const f=hole.init?Math.min(1,dt*14):1;hole.position.x+=(S.x-hole.position.x)*f;hole.position.z+=(S.y-hole.position.z)*f;hole.init=true}const hx=wl.x=hole.position.x,hz=wl.z=hole.position.z;floorU.uHole.value.x=hx;floorU.uHole.value.y=hz;hole.position.y=-6-60*(1-holeK)+Math.sin(T*1.1)*2;hole.scale.setScalar(Math.max(.01,holeK));
    hole.u.uT.value=T;hole.u.uK.value=holeK;hole.halo.quaternion.copy(camera.quaternion);}else hole.init=false}
  if(spider){const ws=on?m.webs:[];for(let i=0;i<ws.length;i++){const w=ws[i];if(w.off>0)continue;fxs.web(w.x,w.y,w.r,i*3.7+1,w.n>=3?1:w.n*.12,.95,WEBC)}
   const S=m.spd;spider.visible=!!(on&&S);if(spider.visible){spider.position.set(S.x,1+(S.st>0?-4:0),S.y);spider.rotation.y=-(S.a||0);spider.legs.forEach((l,j)=>{const q=T*11+(j%2+(j>>2))*Math.PI+(j%4)*.5;l.position.y=16+(S.st>0?0:Math.max(0,Math.sin(q))*2.5);l.rotation.y=(j<4?1:-1)*((j%4)-1.5)*-.42+(S.st>0?0:Math.cos(q)*.16)})}}
  wildV?.frame(dt,on?m.wild:null,T);
  if(fxs.storm){stormK=ease(stormK,on?1:0,1.5);if(stormK<.003)stormK=0;fxs.storm.step(stormK,m.ang||0,m.dir||1,dt)}
  stv?.step(dt,T);
  if(ship){const K=on&&stv.lean,q=on?9:2;tiltX=ease(tiltX,K?K.x:0,q);tiltY=ease(tiltY,K?K.y:0,q);tiltW=Math.hypot(tiltX,tiltY);tiltA=Math.atan2(tiltY,tiltX);const fpT=playing&&FPV.on(),ta=tiltW*(RED?.03:fpT?(FPV.chase?.12:.09):.15);world.quaternion.setFromAxisAngle(axis.set(Math.sin(tiltA),0,-Math.cos(tiltA)),ta);world.position.y=on||Math.abs(tiltW)>.01?Math.sin(T*1.5)*(RED?2:fpT?3:9)*Math.min(1,Math.abs(tiltW)*3+.2):0;
   ship.visible=on;if(on){const sx=Math.cos(tiltA),sz=Math.sin(tiltA),w=tiltW;rig.position.x+=sx*w*34;rig.position.z+=sz*w*34;rig.position.y+=Math.sin(T*1.9)*9;axis.set(sz,0,-sx);tiltG.quaternion.setFromAxisAngle(axis,w*.26);if(K)ship.rotation.y=-Math.atan2(K.gy,K.gx)+Math.PI/2;}}
 }
 const fxF={cam:camera,hemi,eyeL},WEBC=col(0xeef2e2),LIVES0=room.c.LIVES||6;let ultWas=false;
 function draw(dtv,red){
  const nowS=performance.now()/1000,rdt=Math.min(.5,lastNow?nowS-lastNow:0);lastNow=nowS;
  const photo=VFX.photoOn,redM=VFX.reduced();
  dtv=photo?0:Math.max(0,dtv); // the first frame of a match can come with a clock that runs backwards
  T+=dtv;
  let key=[W,H,d,cfg.angle,deep,playing,cfg.pix,VFX.opt.res,VFX.dyn,VFX.opt.aa].join();if(size!==key){fit();size=key}
  const ph=room.ph;
  VFX.pace(rdt,!playing||ph==='inter',room.balls.length);
  BOWLZ=(playing&&ph!=='lobby'?room.c.BOWLZ:cfg.bowlH)||room.c.BOWLZ||150;
  // ---- which state to show: live, a frozen hit-stop frame, the photo freeze, or a replay frame
  const simLive=!(typeof paused!=='undefined'&&paused)&&!panel.open;
  if(VFX.replayReq){VFX.replayReq=false;if(playing&&ph==='play'&&!paused)VFX.toast('Replays play between rounds or while paused');else startReplay(false)}
  if(autoAt&&T>=autoAt){autoAt=0;if(clip&&T-clip.at<8)startReplay(true)}
  if(rp&&rp.auto&&playing&&ph==='play'&&simLive&&!$('draft')?.open&&rp.t>.5&&room.lv!==rp.lv)endReplay();
  if(pend&&T>=pend.t+.45&&!rp){if(clip)for(const f of clip.f){f.keep=false;if(!f.rec)free(f)}clip={f:REC.filter(f=>f.t>=pend.t-2.2&&(f.keep=true)),x:pend.x,y:pend.y,big:pend.big,at:T};pend=null}
  hold=Math.max(0,hold-rdt);
  let F=null;
  if(rp){if(rp.lv==null)rp.lv=room.lv;rp.t+=rdt*rp.sp;const f=rp.c.f,t0=f[0].t;while(rp.i<f.length-1&&f[rp.i+1].t-t0<=rp.t){rp.i++;for(const e of f[rp.i].ev)fxVis(e)}F=f[rp.i];if(rp.t>f.at(-1).t-t0+.3)endReplay()}
  else if(photo){photoF??=lastF||snap();F=photoF}
  else if(hold>0&&lastF)F=lastF;
  if(!photo)photoF=null;
  if(!F&&!rp){if(dtv>0&&simLive&&ph==='play'){lastF=snap();lastF.rec=true;REC.push(lastF);while(REC.length>1&&T-REC[0].t>RECMAX){const f=REC.shift();f.rec=false;free(f)}}else{if(lastF&&!lastF.rec&&lastF!==photoF)free(lastF);lastF=snap()}}
  const SB=F?F.b:room.balls,SP=F?F.p:room.P;
  const dTarget=room.fuse>0?1:room.solo>0?.12+.18*Math.min(1,room.solo/20):0;danger+=(dTarget-danger)*Math.min(1,dtv*1.5);
  const sinceEnd=T-rendT;
  if(ph==='inter')away=Math.min(1,away+dtv*.8);else away=Math.max(0,away-dtv*.6);
  shake=Math.max(0,shake-dtv*3);flash=Math.max(0,flash-dtv*1.5);
  const endGlow=sinceEnd<1.8?Math.sin(sinceEnd/1.8*Math.PI):0;
  updWeather(dtv);dayNight(dtv);
  litU.uDayL.value=dayV;litU.uFog.value.copy(skyU.uHor.value);
  floorU.uTime.value=T;floorU.uDanger.value=danger;floorU.uSweep.value=sinceEnd<1.8?sinceEnd/1.8:-1;
  finalU.uFlash.value=redM?0:flash;finalU.uTime.value=T;finalU.uFilter.value=photo?VFX.filter:0;
  finalU.uBars.value+=((rp?.075:0)-finalU.uBars.value)*Math.min(1,rdt*6);
  sun.color.copy(sunC).lerp(duskC,.4*dusk).lerp(moonC,.75*nightK).multiply(tc.setRGB(1,1-.1*danger,1-.16*danger));
  WLD.update(T,dtv,{day:Math.max(.12,dayV),night:nightK,cyc:DAYAMP?dnK:null,danger,flash:endGlow+flash*3,thin:VFX.thin,fp:!rp&&FPV.on()});stv?.world?.(dtv);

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
   v.ship.position.set(p.u,y,PY);v.ship.scale.set(width(p)/(1-BREAKER.STEP*(p.brk||0))/55,1,1);v.lean=(v.lean||0)+(clamp(-(p.vu||0)*.00005,-.05,.05)-(v.lean||0))*Math.min(1,dtv*8);v.ship.rotation.set(0,-p.aim*.16*(p.mag&&!p.pulse?1:0),v.lean); // subtle: at most ~3 degrees, boost included
   v.wallY+=((on?-80:23)-v.wallY)*Math.min(1,dtv*4);v.wall.position.y=v.wallY+fl(0,A)-10;v.wall.visible=v.wallY>-70;
   v.trimM.color.copy(PC[i]).multiplyScalar(.35).lerp(Kffffff,v.hit*.6);
   v.gate.visible=false;if(v.sock.visible!==on){v.sock.visible=on;sockI.setMatrixAt(i,on?sockM[i]:NIL);sockI.instanceMatrix.needsUpdate=true}v.field.visible=on;v.fieldM.opacity=.05+.18*v.hit+.06*floorU.uAim.value[i];
   // goal-strip bricks: crack off as lives drop, pop back with a glint when healed
   let segN=v.segOn!==on||v.hit>0||v.lit>0;v.segOn=on;v.lit=v.hit; // the bricks are written again only while something about them changes
   const intact=on?Math.round(GSEG*clamp(p.lives/LIVES0,0,1)):GSEG,gw=2*G/GSEG;
   for(let j=0;j<GSEG;j++){const idx=v.order[j],sg=v.segs[idx],tg=j<intact?1:0,lx=-G+(idx+.5)*gw;
    if(sg.tg!=null&&tg<sg.tg&&on&&!F){const [wx,wz]=toW(i,lx,A);fxs.burst('shard',wx,wz,6,{n:6,col:PC[i],col2:0x2a2c38,speed:110,up:150,size:.9});fxs.burst('spark',wx,wz,6,{n:5,col:PC[i],size:.7})}
    if(sg.tg!=null&&tg>sg.tg)sg.glint=1;if(sg.tg!==tg||sg.glint>0||Math.abs(tg-sg.h)>1e-3||T<1)segN=true;sg.tg=tg;sg.h+=(tg-sg.h)*Math.min(1,dtv*(tg?4:12));if(Math.abs(tg-sg.h)<=1e-3)sg.h=tg;sg.glint=Math.max(0,sg.glint-dtv*1.5);
    if(!segN)continue;dm.position.set(lx,34.8+3*sg.h,A-3.6);dm.rotation.set(0,0,0);dm.scale.set(sg.h<.03?.001:.9+.1*sg.h,Math.max(.001,sg.h),sg.h<.03?.001:1); // a lost brick sinks flat into its socket: no tilt, nothing pokes through
    dm.updateMatrix();segI.setMatrixAt(i*GSEG+idx,on?dm.matrix.premultiply(v.sm):NIL);
    segI.setColorAt(i*GSEG+idx,tc.copy(sg.h>.5?PC[i]:K2a2c38).multiplyScalar(.3+.7*sg.h).lerp(Kffffff,Math.max(sg.glint*.8,v.hit*.7)))}
   if(segN)segI.instanceMatrix.needsUpdate=segI.instanceColor.needsUpdate=true;
   const ur=on&&p.ult>=1;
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
  for(let i=0;i<N;i++){const p=pillars[i];p.hit=Math.max(0,p.hit-dtv*3);p.capM.color.copy(accC).multiplyScalar(.85).lerp(Kc03030,danger*.8).lerp(Kffffff,p.hit*.8);pillars.I.setColorAt(i,p.capM.color)}pillars.I.instanceColor.needsUpdate=true;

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
  jet.u.uJ.value=.7+.3*chg+.5*pour;if(BIOME!=='Volcano'||bowlUp<.3)for(let j=0;j<3;j++){const k=(T*.3+j/3)%1,r=R*(.5+k*.5);fxs.halo(rig.position.x,rig.position.z,(BOWLZ-LIP-20)*(1-k)+3,r-7,r+4,.34*Math.sin(k*Math.PI)*(.6+.8*chg),accC)}
  shadowBlob.scale.setScalar(1-bob*.004+tiltM*.2);shadowBlob.material.uniforms.uO.value=(LO?.4:.3)+.04*Math.sin(T*1.3);
  const qn=next?Math.min(7,room.waves[room.wi]):0,qp=QP(qn);queue.count=qn;
  for(let j=0;j<qn;j++){const [qx,qz]=qp[j];dm.position.set(qx,plateY+BR*1.08+Math.max(0,chg-.6)*Math.abs(Math.sin(T*24+j*1.7))*3,qz);dm.rotation.set(j,j*2,0);dm.scale.setScalar(1);dm.updateMatrix();queue.setMatrixAt(j,dm.matrix)}
  queue.instanceMatrix.needsUpdate=true;

  // balls (with squash & stretch along their velocity)
  const bk=clamp((SUNI+HEMI)*.92/(sun.intensity+hemi.intensity),1,1.7);ballL.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity*bk);ballL.uSky.value.copy(hemi.color).multiplyScalar(hemi.intensity*bk); // bk: balls stay bright at night
  for(let i=0;i<Math.max(bvs.length,SB.length);i++){
   const b=SB[i],v=bvs[i]||mkBall();v.grp.visible=!!b;v.blob.visible=!!b;if(!b)continue;
   const h=fl(b.x,b.y),z=b.z||0;v.grp.position.set(b.x,h+BR+z,b.y);
   v.sq=Math.max(0,v.sq-rdt*6);const spd=Math.hypot(b.vx||0,b.vy||0),st=redM?1:1+clamp((spd-300)/2400,0,.22)-.3*v.sq,sw=1/Math.sqrt(st);
   {const vx=b.vx||(b.vy?0:1),vl=Math.hypot(vx,b.vy||0);v.dx=vx/vl;v.dz=(b.vy||0)/vl}v.grp.scale.set(st,sw,sw);
   // Ball colour = whoever touched it last (hit, pulse, magnet, shield), always. Hot, bomb and type show as a ring around it.
   let own=b.cap>=0?b.cap:b.last>=0?b.last:-1,cc=own>=0?PC[own]:IDLE,em=b.cap>=0?.3:own>=0?.2:.12,bc=null;
   if(b.bomb)bc=b.bomb%.5<.22?Kd83a3a:Kf4f0e6;else if(b.hot>0)bc=Kf09040;
   const lk=b.t&&typeof RULES_LOOK==='function'&&RULES_LOOK(b);if(lk){if(own<0){cc=lk[0];em=lk[1]}bc??=lk[0];v.grp.visible=lk[2];v.grp.scale.multiplyScalar(lk[3]);v.grp.position.y+=BR*(lk[3]-1)} // RULES hook: ball types (see EVENTS.md)
   if(room.fuse){bc=red?Ke04a3a:Kf4f0e6;em=red?.45:.2}
   v.band.visible=!!bc;if(v.grp.hoop)v.grp.hoop.visible=!bc; /* the planet skin's ring gives way to a type ring */if(bc)v.band.color.copy(bc);
   // rolling: turn about the axis across the path; the spin eases off at speed so fast balls do not flicker
   const br=BR*(lk?lk[3]:1),mx=b.x-v.x,mz=b.y-v.z,ml=v.id===b.id?Math.hypot(mx,mz):0;v.id=b.id;v.x=b.x;v.z=b.y;v.fy=h;
   if(ml>.01&&ml<150){const w=ml/br;v.roll.premultiply(rollQ.setFromAxisAngle(rollA.set(mz/ml,0,-mx/ml),w/(1+w/(rdt*22+1e-3)))).normalize()}
   if(b.spn)v.roll.premultiply(rollQ.setFromAxisAngle(Yax,-b.spn*rdt*14)); // side spin from a slicing hit
   v.pat=b.t==='mr'?2:BPAT;
   if(b.t==='mr'&&!z&&b.cap<0)v.grp.position.y+=Math.abs(Math.sin(T*2.1+b.id))*24; // low gravity: moon rocks bound along
   v.mat.color.copy(cc);v.em=em;
   if(KIND===2)v.grp.position.y+=STORM.lift(v,b,dtv);
   const air=clamp((v.grp.position.y-h-br)/30,0,1),bs=br*(1+.25*air)*(1-.45*clamp(z/220,0,1)); // the shadow lies on the slope of the bowl and hides with a hidden ghost
   v.blob.visible=v.grp.visible;v.blob.s=bs;v.air=air;v.blob.n.set(fl(b.x-4,b.y)-fl(b.x+4,b.y),8,fl(b.x,b.y-4)-fl(b.x,b.y+4)).normalize();
   if(LOADOUT.hid(b))v.grp.visible=v.blob.visible=false} // in a rival's smoke
  blobU.uS.value=ballDepth?0:Math.min(1,sun.intensity);packBalls(SB.length);
  lamps_(dtv,SP,SB);

  // biome backdrop + juice systems
  mevVis(dtv,SP,SB);lo.draw(dtv,!!rp);brkV.draw(dtv,!!rp,SB);
  updPodium(dtv);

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
  const fpNow=!rp&&FPV.on();if(fpNow)FPV.camera(camera,rdt,fl,redM?0:shake*VFX.opt.shake,redM,world);const inNow=fpNow&&!FPV.chase;if(inNow)cock.update(rdt,dayV,redM,VFX.opt.shake);else if(FPV.was){cock.hide();if(!fpNow){camera.near=10;camera.rotation.order='XYZ';fit()}}
  FPV.was=fpNow;if(inNow){seats[0].ship.visible=seats[0].field.visible=deco[0].ice.visible=false;if(deco[0].hat){deco[0].hat.visible=false;for(const o of deco[0].sr)o.visible=false}}
  world.updateMatrixWorld(true);eyeL.copy(camera.position).applyMatrix4(vecM.copy(world.matrixWorld).invert());
  fxF.SB=SB;fxF.SP=SP;fxF.live=!F&&dtv>0;fxF.playing=playing;fxF.px=finalU.uLow.value.y*.5*camera.projectionMatrix.elements[5];fxF.dir=room.me?.dir||1;fxF.calm=fxF.thin=VFX.thin;fxs.frame(photo?0:rp?rdt*rp.sp:dtv,fxF);
  WLD.seen(camera);
  for(let i=0;i<N;i++){const v=seats[i];setF(i,PC[i],v.field.visible?v.fieldM.opacity:0)}fieldI.geometry.attributes.iC.needsUpdate=true;

  picture(rdt,SB);if(inNow)cock.overlay(camera);
  if(VFX.wantShot){VFX.wantShot=false;try{const a=document.createElement('a');a.download='swarm-arena-'+BIOME.toLowerCase()+'-'+Date.now()+'.png';a.href=renderer.domElement.toDataURL('image/png');a.click();VFX.toast('Saved PNG')}catch(err){VFX.toast('Could not save')}}
 }
 const cock=COCKPIT.make({mat:voxNew,world,renderer,PC,PAL,fl,sun,low:LO,body:SHIP.of(0)});
 const brkV=BREAKER.vis({world,seats,PC,fl,N,PY,toW,BR,fx:fxs,eye:()=>eyeL,low:LO});
 const lo=LOADOUT.vis({world,seats,PC,fl,N,PY,toW,BR,fx:fxs});
 function dispose(){
  cock.dispose();fxs.dispose();WLD.dispose();
  const assets=new Set([ballGeo,ballDepth,blobGeo,ringGeo,bandGeo,mirR,envM,PIC,wallG,podG,gateGeo,fieldGeo,sun.shadow.map]);
  scene.traverse(o=>{assets.add(o.geometry);assets.add(o.material);assets.add(o.material?.map);if(o.isInstancedMesh)o.dispose?.()});
  for(let o of assets)if(!o?.userData?.keep)o?.dispose?.();
  renderer.setRenderTarget(null);renderer.renderLists.dispose()
 }
 const span=()=>{const p=room.P[0],lim=Math.max(1,G-width(p));return project(lim,PY,fl(lim,PY)+10)[0]-project(0,PY,10)[0]};
 // everything is compiled before the first match: also what is still hidden (shields, events, the cockpit)
 function warm(){const vis=[];scene.traverse(o=>{if(!o.visible){vis.push(o);o.visible=true}});if(!size){fit();size='-'}renderer.setRenderTarget(PIC.rt);renderer.compile(scene,camera);for(const o of vis)o.visible=false;PIC.warm(RETRO);renderer.setRenderTarget(null)}
 const onePx=new Uint8Array(4),bench=()=>{const gl=renderer.getContext(),T=[];for(let i=0;i<6;i++){const t=performance.now();draw(.016,0);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,onePx);T.push(performance.now()-t)}return T.sort((a,b)=>a-b)[2]};
 warm();
 // false while the graphics driver is still building shaders (the first start of a map on Windows takes seconds)
 const psc=renderer.getContext().getExtension('KHR_parallel_shader_compile'),born=performance.now();let set=!psc;
 const ready=()=>{if(set)return true;const gl=renderer.getContext();if(performance.now()-born<25e3)for(const p of renderer.info.programs)if(!p.built){if(gl.getProgramParameter(p.program,psc.COMPLETION_STATUS_KHR)===false)return false;p.built=1}return set=true};
 return {bench,ready,dbg:{PIC,renderer,scene,world,camera,mirR,envM,weather(on=1){wxOn=on;wxNext=T+40;wxI=on},time(t){T=t}},dispose,height:fl,project,draw,fx,span,frozen:()=>!!(rp||VFX.photoOn),replaying:()=>!!rp,
  ship:s=>{if(FPV.in&&s===0)return [W/2,H*.68];const [x,y,z]=shipW(s);return project(x,z,y)},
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

// 2D overlay drawn on top of the 3D view each frame: pictures in the pick-ups, inventory, bomb timers (trails and rings live in fx.js)
function worldOverlay(){
   const P=pixSize;if(view?.frozen?.())return;
   // floor pick-ups: the picture of what it does, inside the glass ball that FX draws
   if(typeof PICKUPS!=='undefined')for(const q of room.pu||[]){if(!PICKUPS[q.k]||!ICONS[q.k])continue;if(q.t<3&&(clock*6|0)%2)continue;
    const [x,y]=view.project(q.x,q.y,view.height(q.x,q.y)+14+Math.sin(clock*3+q.id)*4),w=(FPV.was?FPV.px:scale)*20;if(x<-99)continue;
    g.globalAlpha=.62;g.fillStyle='#0b0d15';g.beginPath();g.arc(x,y,w*.72,0,tau);g.fill();ICONS[q.k].draw(g,x,y,Math.max(1,Math.round(w/8)))}
   // inventory: small icons under each paddle (p.inv, max 3)
   if(view.ship&&room.ph!=='lobby')for(let i=FPV.was?room.N:0;i<room.N;i++){const p=room.P[i],inv=p?.inv;if(!inv||!inv.length||p.lives<=0||p.disabled||i===0&&playing)continue; /* your own items are on the buttons */
    const [sx,sy]=view.ship(i),z=Math.max(13,scale*17),cw=z+5,cy=sy+Math.max(24,scale*34);
    for(let j=0;j<inv.length;j++){const cx=sx+(j-(inv.length-1)/2)*(cw+3);g.globalAlpha=.85;g.fillStyle='#0b0e18';rrect(cx-cw/2,cy-cw/2,cw,cw,5);g.fill();g.globalAlpha=1;iconDraw(inv[j],g,cx,cy,z/8.4)}}
   g.globalAlpha=1;
   if(playing)for(const b of room.balls){const ic=b.t&&BALL_TYPES[b.t].ic;if(!ic||b.bomb||b.z>60||b.cap===0||MEV.hidden(room,b.x,b.y)||LOADOUT.hid(b))continue;const t=BALL_TYPES[b.t],r=t.r||10,[x,y]=view.project(b.x,b.y,view.height(b.x,b.y)+r*2.1+16);if(x<-99||x>W+20)continue;const z=Math.max(11,Math.min(26,(FPV.was?FPV.px:scale)*19));const q=Math.round(z);g.globalAlpha=.9;stamp2d('b'+b.t+q,q*1.5+2,q*1.5+2,x,y,()=>{g.fillStyle='#0b0d15';g.beginPath();g.arc(0,0,q*.68,0,tau);g.fill();VEC.draw(g,ic,0,0,q,'#'+t.col.toString(16).padStart(6,'0'))});g.globalAlpha=1}
   for(let b of room.balls)if(b.bomb){let [x,y]=view.project(b.x,b.y,view.height(b.x,b.y)+42);stext(Math.ceil(b.bomb),x,y,1.9,'#ffb4a6')}
}
