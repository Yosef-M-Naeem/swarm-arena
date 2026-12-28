// =====================================================================================
// GFX: the picture. Presets and sliders (what the player can set), one linear-light rule for every lit material,
// rounded geometry, reflections, and the final passes (occlusion, glow, motion blur, tone, grade, edges).
//
// Colour rule: the scene buffer holds display colours that may go above 1 ("root encoded": light = value squared). Hand-written
// shaders and MeshBasicMaterial just write the colour they want to see; lit materials calculate in light and write its root.
// Alpha in that buffer: LAMP (.6) = a real light, it glows; 0 = a ball; 1 = everything else.
// =====================================================================================
{ // every lit three.js material (also those of other files): colours are squared before the light is added, the result is rooted
 const L=THREE.ShaderLib,put=(k,f)=>{L[k].fragmentShader=f(L[k].fragmentShader)};
 for(const k of ['standard','physical','lambert','phong'])if(L[k])put(k,s=>s.replace('vec3 totalEmissiveRadiance = emissive;','vec3 totalEmissiveRadiance = emissive*emissive;').replace('#include <alphatest_fragment>','diffuseColor.rgb*=diffuseColor.rgb;\n#include <alphatest_fragment>').replace('#include <tonemapping_fragment>','gl_FragColor.rgb=sqrt(max(gl_FragColor.rgb,0.));'));
 // shadowRadius is used as their strength. Soft shadows: an even 4 x 4 grid with weighted edges (as smooth as 3 x 3 filtered reads). "PCF" = high, "BASIC" = medium with 9 reads.
 const K='shadowmap_pars_fragment',soft=n=>`{vec2 ts=1./shadowMapSize,q=shadowCoord.xy*shadowMapSize-${n&1?'1.':'.5'},f=fract(q),b=(floor(q)+.5)*ts;float s=0.,w=0.;
   for(int j=0;j<${n};j++)for(int i=0;i<${n};i++){vec2 o=vec2(float(i),float(j)),k=mix(vec2(1.),mix(1.-f,f,step(vec2(.5),o)),step(vec2(${n-1}.-.5),abs(o*2.-${n-1}.)));
    float a=k.x*k.y;s+=a*texture2DCompare(shadowMap,b+(o-${(n>>1)-1}.)*ts,shadowCoord.z);w+=a;}shadow=mix(1.,s/w,shadowRadius);}`;
 const c=THREE.ShaderChunk[K],i=c.indexOf('#if defined( SHADOWMAP_TYPE_PCF )',c.indexOf('float getShadow(')),e=c.indexOf('#endif',i);
 if(i>0&&e>i)THREE.ShaderChunk[K]=c.slice(0,i)+`#if defined( SHADOWMAP_TYPE_PCF )\n${soft(4)}\n#else\n${soft(3)}\n`+c.slice(e);
}
const GFX=(()=>{
 // ---------- what the player can set ----------
 // key: [name, min, max, step (all in %), what it does]. A preset sets the "machine" keys; taste (brightness, colour ...) stays as you left it.
 const S={bright:['Brightness',50,150,5,''],light:['Lighting',40,160,5,'Sun and lamps'],contrast:['Contrast',50,150,5,''],sat:['Colour',0,160,5,'0 = black and white'],
  shadow:['Shadows',0,150,10,'How dark. 0 = off, much faster'],ao:['Corner shade',0,150,10,'Soft shade where things touch'],refl:['Reflections',0,150,10,'Floor and balls'],bloom:['Glow',0,200,10,'Around lamps and fire'],
  blur:['Motion blur',0,100,5,'0 = off'],parts:['Particles',0,200,10,'How many'],partSize:['Particle size',50,200,10,''],world:['World detail',0,150,10,'Life around the arena'],haze:['Haze',0,200,10,'Air in the distance'],shake:['Camera shake',0,150,10,''],
  sharp:['Sharpness',0,200,10,''],res:['Resolution',50,150,5,'Lower = faster'],aa:['Smooth edges',0,2,1,'']};
 const GROUPS=[['Light and colour',['bright','light','contrast','sat']],['Effects',['shadow','ao','refl','bloom','haze','blur']],['Action',['parts','partSize','shake','world']],['Sharpness and speed',['res','aa','sharp']]];
 const AA=['Off','Simple','Best'];
 const PRE={low:{shadow:0,ao:0,refl:0,bloom:0,blur:0,parts:.4,world:.4,res:.8,aa:1},med:{shadow:1,ao:0,refl:.6,bloom:1,blur:.25,parts:.7,world:.7,res:1,aa:1},high:{shadow:1,ao:1,refl:1,bloom:1,blur:.35,parts:1,world:1,res:1,aa:2},
  ultra:{shadow:1,ao:1,refl:1.1,bloom:1,blur:.35,parts:1.4,world:1.3,res:1.2,aa:2},retro:{shadow:1,ao:0,refl:.4,bloom:.8,blur:0,parts:.7,world:.7,res:1,aa:0}};
 const NAMES={auto:'Auto',low:'Low',med:'Medium',high:'High',ultra:'Ultra',retro:'Retro'},MACHINE=Object.keys(PRE.high);
 const DEF={bright:1,light:1,contrast:1,sat:1,partSize:1,haze:1,shake:1,sharp:1,...PRE.high,fps:0,fpsShow:0,own:[]};
 const css=document.createElement('style');css.textContent=`
#gfxPane{max-height:calc(64dvh/var(--tz,1));overflow:auto;padding:12px 6px 4px 0;touch-action:pan-y}
#gfxPane .gPre{display:grid;grid-template-columns:repeat(6,1fr);width:100%}#gfxPane .gPre button{min-height:40px;padding:4px 2px;font-size:11px;letter-spacing:.06em}
#gfxPane .gSay{font-size:12px;color:var(--mute);margin:8px 2px 2px;line-height:1.45;min-height:1.5em}
#gfxPane h4{font-size:11px;letter-spacing:.2em;color:var(--mute);margin:16px 0 4px;text-transform:uppercase}
#gfxPane .gRow{display:grid;grid-template-columns:minmax(96px,150px) 1fr 52px;gap:12px;align-items:center;min-height:38px;margin:0;font-size:13px}#gfxPane .gRow small{display:block;font-size:11px;color:var(--mute);line-height:1.2}
#gfxPane .gRow input{width:100%;margin:0;min-height:30px}#gfxPane .gRow output{text-align:right;font-variant-numeric:tabular-nums;color:var(--ink)}
#gfxPane .gRow.own output{color:var(--acc)}#gfxPane .gFoot{display:flex;gap:8px;margin-top:14px}#gfxPane .gFoot button{flex:1;min-height:40px;border:1px solid var(--line2);font-size:12px;letter-spacing:.1em}
#panel.gfx{margin-right:14px;background:var(--panel2,#0d1019f2)}#panel.gfx::backdrop{background:none;backdrop-filter:none}
@media(max-width:900px){#panel.gfx{margin:auto auto 0;background:#0d1019;max-height:58dvh}#panel.gfx #gfxPane{max-height:34dvh}}
@media(max-width:520px){#gfxPane .gPre{grid-template-columns:repeat(3,1fr)}#gfxPane .gRow{grid-template-columns:104px 1fr 44px;gap:8px}#gfxPane .gRow small{display:none}}
#fpsTag{position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:19;pointer-events:none;font:600 12px/1 ui-monospace,monospace;color:#ece7da;background:#07080ecc;padding:5px 8px;border-radius:3px;font-variant-numeric:tabular-nums}
.vfxRow select{min-width:150px}`;document.head.appendChild(css);
 const say=q=>q==='auto'?'Picks what your computer can keep smooth. Now: '+NAMES[VFX.tier()]+'.':{low:'Fastest. For older laptops and phones.',med:'Good looks, light on the machine.',high:'The full picture.',ultra:'Extra sharp. For a strong graphics card.',retro:'Big pixels and ink lines.'}[q];
 const txt=(k,v)=>k==='aa'?AA[v]:Math.round(v*100)+'%';
 let host=null;
 // ---------- the GRAPHICS page: plain buttons, ranges and selects, so every controller and keyboard can use it ----------
 function ui(el,FIELDS,o,set){host=el;
  const sel=([k,n,l])=>'<label class="vfxRow"><span>'+n+'</span><select data-k="'+k+'">'+l.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>';
  el.innerHTML='<div class="seg gPre" role="group" aria-label="Picture quality">'+Object.keys(NAMES).map(q=>'<button type="button" data-q="'+q+'">'+NAMES[q]+'</button>').join('')+'</div><p class="gSay" aria-live="polite"></p>'
   +GROUPS.map(([t,L])=>'<h4>'+t+'</h4>'+L.filter(k=>k!=='world'||typeof WORLD!=='undefined').map(k=>{const [n,a,b,s,h]=S[k];return '<label class="gRow" data-r="'+k+'"><span>'+n+(h?'<small>'+h+'</small>':'')+'</span><input type="range" data-g="'+k+'" min="'+a+'" max="'+b+'" step="'+s+'"><output></output></label>'}).join('')).join('')
   +sel(['fps','Frame limit',[[0,'Screen (V-Sync)'],[30,'30'],[60,'60'],[90,'90'],[120,'120'],[144,'144']]])+sel(['fpsShow','Frame counter',[[0,'Off'],[1,'On']]])
   +'<h4>View and looks</h4>'+FIELDS.map(sel).join('')+'<div class="gFoot"><button type="button" data-reset>Reset picture</button></div>';
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.q)set('quality',b.dataset.q);else if('reset' in b.dataset){for(const k in S)if(!MACHINE.includes(k))o[k]=1;o.fps=0;o.own=[];set('quality','auto')}};
  el.oninput=e=>{const k=e.target.dataset.g;if(k)set(k,k==='aa'?+e.target.value:+e.target.value/100)};
  el.querySelectorAll('select').forEach(s=>s.onchange=()=>set(s.dataset.k,s.value));sync(o)}
 function sync(o){if(!host)return;host.querySelectorAll('select').forEach(s=>s.value=String(+o[s.dataset.k]||o[s.dataset.k]));host.querySelectorAll('[data-q]').forEach(b=>{const on=b.dataset.q===o.quality;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  host.querySelectorAll('[data-g]').forEach(i=>{const k=i.dataset.g,v=o[k];if(document.activeElement!==i||+i.value/(k==='aa'?1:100)!==v)i.value=k==='aa'?v:Math.round(v*100);i.nextElementSibling.value=txt(k,v);i.parentElement.classList.toggle('own',o.own.includes(k))});
  host.querySelector('.gSay').textContent=say(o.quality)+(o.own.some(k=>MACHINE.includes(k))?' With your own changes.':'')}
 // write the values of a preset, but never over something the player set by hand
 const apply=(o,q)=>{for(const k of MACHINE)if(!o.own.includes(k))o[k]=PRE[q][k]};

 // ---------- frame limit and counter ----------
 let next=0,tag=null,fN=0,fT=0;
 const skip=t=>{const f=+VFX.opt.fps;if(!f)return false;if(t<next-1.2)return true;next=Math.max(t-1000/f*.5,next)+1000/f;return false};
 function count_(now){const on=+VFX.opt.fpsShow;if(!on){if(tag)tag.hidden=true;return}tag??=Object.assign(document.createElement('div'),{id:'fpsTag'});if(!tag.isConnected)document.body.append(tag);tag.hidden=false;fN++;if(now-fT>500){tag.textContent=Math.round(fN*1000/(now-fT))+' FPS';fN=0;fT=now}}

 // ---------- a first guess from the name of the graphics chip ----------
 function guess(gl,phone){let n='';try{const x=gl.getExtension('WEBGL_debug_renderer_info');n=String(gl.getParameter(x?x.UNMASKED_RENDERER_WEBGL:gl.RENDERER))}catch{}
  return {n,q:/swiftshader|llvmpipe|basic render|software/i.test(n)?'low':phone?'med':/HD Graphics [2-5]\d{3}\b|HD Graphics\b(?!.*[6-9]\d\d)|GMA|Mali-[4T]|Adreno \(TM\) [3-5]/i.test(n)?'low':/UHD|HD Graphics|Mali|Adreno|PowerVR|Vega [23568]\b/i.test(n)?'med':'high'}}

 // ---------- geometry ----------
 // box with rounded edges; k = steps per edge (1 = a soft bevel). Rounded from the start, so it catches the light on every edge.
 const cache={};
 function rbox(w,h,d,r=2,k=2){const key=[w,h,d,r,k].join();if(cache[key])return cache[key];r=Math.min(r,w/2,h/2,d/2);const n=2*k+1,g=new THREE.BoxGeometry(1,1,1,n,n,n),P=g.attributes.position,N=g.attributes.normal,s=[w/2,h/2,d/2],p=[0,0,0],c=[0,0,0];
  for(let i=0;i<P.count;i++){p[0]=P.getX(i);p[1]=P.getY(i);p[2]=P.getZ(i);let l=0;for(let a=0;a<3;a++){const j=Math.round((p[a]+.5)*n),q=j<=k?-s[a]+r*(1-Math.cos(j/k*Math.PI/2)):s[a]-r*(1-Math.cos((n-j)/k*Math.PI/2)),i2=Math.max(-s[a]+r,Math.min(s[a]-r,q));p[a]=q-i2;c[a]=i2}
   // corner zones: put the point on the sphere / cylinder around the inner box
   l=Math.hypot(...p);const o=[N.getX(i),N.getY(i),N.getZ(i)],ax=o.findIndex(v=>v);if(l<1e-6){p[0]=o[0];p[1]=o[1];p[2]=o[2];l=1}else p[ax]=o[ax]*r,l=Math.hypot(...p);
   P.setXYZ(i,c[0]+p[0]/l*r,c[1]+p[1]/l*r,c[2]+p[2]/l*r);N.setXYZ(i,p[0]/l,p[1]/l,p[2]/l)}
  g.userData.keep=true;return cache[key]=g}
 // join geometries that share one material: [geometry, matrix][] -> one non-indexed geometry
 function join(list){let n=0;const L=list.map(([g,m])=>{const q=g.index?g.toNonIndexed():g.clone();q.applyMatrix4(m);n+=q.attributes.position.count;return q}),P=new Float32Array(n*3),N=new Float32Array(n*3);let o=0;for(const q of L){P.set(q.attributes.position.array,o);N.set(q.attributes.normal.array,o);o+=q.attributes.position.array.length}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));return g}

 // ---------- reflections: a small cube picture of the sky and the landscape, one side renewed every few frames ----------
 // GLSL env(R, rough) = light coming from there. Without WebGL2 (or on low) a gradient of the same sky colours.
 const ENV=cube=>cube?`uniform samplerCube uEnv;uniform float uEnvK;vec3 env(vec3 R,float r){vec3 c=textureCubeLodEXT(uEnv,R,r*6.5).rgb;return c*c*uEnvK;}`
  :`uniform vec3 uETop,uEHor,uEBot;uniform float uEnvK;vec3 env(vec3 R,float r){float k=mix(.25,1.,r);vec3 c=R.y>0.?mix(uEHor,uETop,smoothstep(0.,.8*k+.1,R.y)):mix(uEHor,uEBot,smoothstep(0.,.7*k,-R.y));return c*c*uEnvK;}`;
 // Two cubes: one is shown while the other is drawn (things in the landscape shine too).
 function envMap(renderer,scene,size){const mk=()=>new THREE.WebGLCubeRenderTarget(size,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter}),rt=[mk(),mk()],cams=[],T=new THREE.Vector3();
  for(const [t,u] of [[[1,0,0],[0,-1,0]],[[-1,0,0],[0,-1,0]],[[0,1,0],[0,0,1]],[[0,-1,0],[0,0,-1]],[[0,0,1],[0,-1,0]],[[0,0,-1],[0,-1,0]]]){const c=new THREE.PerspectiveCamera(90,1,10,40000);c.position.set(0,60,0);c.up.set(...u);c.lookAt(T.set(...t).add(c.position));c.updateMatrixWorld();cams.push(c)}
  let f=0,made=0;const uni={value:rt[0].texture};
  return {uni,step(hide){for(let i=0,n=made?1:6;i<n;i++){hide(true);renderer.setRenderTarget(rt[1],f);renderer.render(scene,cams[f]);hide(false);if(++f===6){f=0;rt.reverse();uni.value=rt[0].texture}}made=1},dispose(){for(const r of rt)r.dispose()}}}

 // ---------- the final passes ----------
 const QV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const DEP=`uniform sampler2D tD;uniform vec2 uNF;float lz(float r){float z=r*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}float lin(vec2 uv){return lz(texture2D(tD,uv).r);}`;
 const LUM='const vec3 LW=vec3(.299,.587,.114);';
 // tone: straight up to the middle tones, then a soft film shoulder; very bright colours wash towards white like on film
 const TONE=`vec3 tone(vec3 c){float m=max(c.r,max(c.g,c.b));c=mix(c,vec3(m),smoothstep(1.,7.,m)*.55);vec3 x=max(c-.5,0.);return min(c,.5)+.5*(1.-exp(-x*1.35))*1.02;}`;
 const FILT=`if(uFilter>.5){float l=dot(c,LW);if(uFilter<1.5)c=mix(c,vec3(l*1.08+.05,l*.95+.02,l*.76),.7);else if(uFilter<2.5)c=mix(c,c*vec3(.8,.95,1.16),.85);else if(uFilter<3.5)c=vec3(l);
   else{float q=floor(clamp(l*1.25,0.,.999)*4.+hatch*.6-.3);c=q<1.?vec3(.06,.22,.06):q<2.?vec3(.19,.38,.19):q<3.?vec3(.55,.67,.06):vec3(.61,.74,.06);}}
   c*=step(uBars,vUv.y)*step(vUv.y,1.-uBars);`;
 function post({renderer,LAMP,hdr,depth,grade,uAir,ink,haze,shim,near1=5}){
  const F=THREE.LinearFilter,TY=hdr?THREE.HalfFloatType:THREE.UnsignedByteType,mk=(t=THREE.UnsignedByteType)=>new THREE.WebGLRenderTarget(4,4,{minFilter:F,magFilter:F,depthBuffer:false,type:t});
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;sc.add(quad);
  let S=null,ms=-1,w=4,h=4,ao=null,bl=null;const mats=[],O=()=>VFX.opt;
  const mat=(f,u,x)=>{const m=new THREE.ShaderMaterial(Object.assign({uniforms:u,vertexShader:QV,fragmentShader:(renderer.capabilities.isWebGL2?'#undef texture2D\n#define texture2D(s,u) textureLod(s,u,0.)\n':'')+f,depthTest:false,depthWrite:false},x));mats.push(m);return m};
  const v2=(x=1,y=1)=>({value:new THREE.Vector2(x,y)}),U={tS:{value:null},tD:{value:null},tB:{value:null},tA:{value:null},uLow:v2(),uNF:v2(10,40000),uGr:v2(grade[0],grade[1]),uLift:{value:new THREE.Color(grade[2])},uGain:{value:new THREE.Color(grade[3])},uAir:{value:uAir},uInk:{value:ink},
   uHz:{value:0},uTime:{value:0},uFlash:{value:0},uFilter:{value:0},uBars:{value:0},uShim:{value:shim?1:0},uExp:{value:1},uBl:{value:0},uAo:{value:0},uSharp:{value:0},uAA:{value:0},uCon:{value:1},uLev:{value:30},
   uMB:{value:0},uIVP:{value:new THREE.Matrix4()},uPVP:{value:new THREE.Matrix4()},uMv:{value:Array.from({length:6},()=>new THREE.Vector4())},uMr:{value:new Float32Array(6)},uAsp:{value:1}};
  const HEAD=`uniform sampler2D tS,tB,tA;uniform vec2 uLow,uGr;uniform float uFlash,uTime,uShim,uFilter,uBars,uHz,uLev,uExp,uBl,uAo,uSharp,uAA,uCon,uMB,uAsp;uniform vec3 uInk,uLift,uGain,uAir;varying vec2 vUv;${LUM}${depth?DEP:'uniform vec2 uNF;'}
   vec3 T_(vec2 u){return texture2D(tS,u).rgb;}float L_(vec3 c){return min(dot(c,LW),1.);}`;
  const GRADE=`c*=uExp;c=tone(c);c=sqrt(c);float lu=dot(c,LW);c=max(mix(vec3(lu),c,uGr.y),0.);c=mix(uLift,uGain,c);c=mix(c,c*c*(3.-2.*c),uGr.x);c=clamp((c-.42)*uCon+.42,0.,1.);`;
  const lampK=`float lamp=step(${(LAMP-.05).toFixed(2)},t0.a)*step(t0.a,${(LAMP+.05).toFixed(2)});`;
  // modern picture: one pass at full size
  const fine=mat(`${HEAD}${TONE}uniform mat4 uIVP,uPVP;uniform vec4 uMv[6];uniform float uMr[6];
   float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
   // smooth edges: a short blur along the edge, only where there is one
   vec3 aa(vec2 uv,vec3 m){vec2 p=1./uLow;float a=L_(T_(uv+p*vec2(-.5,-.5))),b=L_(T_(uv+p*vec2(.5,-.5))),c=L_(T_(uv+p*vec2(-.5,.5))),d=L_(T_(uv+p*.5)),o=L_(m),lo=min(o,min(min(a,b),min(c,d))),hi=max(o,max(max(a,b),max(c,d)));
    if(hi-lo<max(.03,hi*.1))return m;vec2 r=vec2((c+d)-(a+b),(a+c)-(b+d));float k=1./(min(abs(r.x),abs(r.y))+max((a+b+c+d)*.03,.008));r=clamp(r*k,-7.,7.)*p;
    vec3 A=.5*(T_(uv-r*.1667)+T_(uv+r*.1667)),B=A*.5+.25*(T_(uv-r*.5)+T_(uv+r*.5));float l=L_(B);return l<lo||l>hi?A:B;}
   void main(){vec2 uv=vUv,px=1./uLow;float rz=1.,d=9e4;${depth?'rz=texture2D(tD,uv).r;d=lz(rz);if(uShim>.5&&d>2200.)uv.x+=sin(uv.y*230.+uTime*3.)*.0007*smoothstep(2200.,5000.,d);':''}
    vec4 t0=texture2D(tS,uv);vec3 c=t0.rgb;${lampK}
    vec2 v=vec2(0.);
    ${depth?`if(uMB>0.){if(rz>.0102){vec4 w=uIVP*vec4(vUv*2.-1.,rz*2.-1.,1.);w=uPVP*vec4(w.xyz/w.w,1.);v=(vUv-(w.xy/w.w*.5+.5));
      for(int i=0;i<6;i++){vec4 q=uMv[i];float r=uMr[i];if(r<=0.)continue;vec2 k=vec2(uAsp,1.),e=(vUv-q.xy)*k,b=q.zw*k*.5;float l=dot(b,b),s=clamp(dot(e,b)/max(l,1e-9),-1.,1.);if(length(e-b*s)<r)v=q.zw;}}
     v*=uMB;float m=length(v);if(m>.03)v*=.03/m;}
    if(dot(v*uLow,v*uLow)>2.2){float j=ign(gl_FragCoord.xy)-.5;vec3 s=c;for(int i=0;i<8;i++)s+=T_(uv+v*((float(i)+.5+j*.9)/8.-.5));c=s/9.;}else`:''}
    {float eg=0.;if(uAA>.5&&uAA<1.5){vec3 q=aa(uv,c);eg=smoothstep(.004,.03,distance(q,c));c=q;}
     if(uSharp>0.&&eg<.99){vec3 a=T_(uv+vec2(px.x,0.)),b=T_(uv-vec2(px.x,0.)),e=T_(uv+vec2(0.,px.y)),f=T_(uv-vec2(0.,px.y)),lo=min(min(a,b),min(e,f)),hi=max(max(a,b),max(e,f));c=clamp(c+(c*4.-a-b-e-f)*.11*uSharp*(1.-eg),min(lo,c),max(hi,c));}}
    c*=c;c*=1.+lamp*.55;
    ${depth?`if(uAo>0.)c*=mix(1.,pow(texture2D(tA,vUv).r,uAo*1.5),(1.-lamp)*(1.-smoothstep(1800.,3200.,d)));
    if(uHz>0.&&t0.a>.02&&rz>.0102)c=mix(c,uAir*uAir,uHz*(uNF.x<${near1}.?.8*smoothstep(300.,1500.,d)*(1.-smoothstep(2600.,4200.,d)):.1));`:''}
    if(uBl>0.)c+=texture2D(tB,vUv).rgb*uBl;
    ${GRADE}
    vec2 q=vUv-.5;c*=1.-dot(q,q)*.32;c+=uFlash*vec3(.9,.92,1.);float hatch=ign(gl_FragCoord.xy);
    ${FILT}
    c+=(hatch-.5)/255.; // far below what you can see: only keeps soft skies free of steps
    gl_FragColor=vec4(c,1.);}`,U);
  // retro picture: big pixels, ink lines, few tones
  const DR=depth?`float ln(vec2 o){return texture2D(tS,o).a>.02?lin(o):-1.;}`:'';
  const old=mat(`${HEAD}${TONE}${DR}float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float bayer(vec2 a){return b2(.5*a)*.25+b2(a);}
   void main(){vec2 cell=floor(vUv*uLow),uv=(cell+.5)/uLow,px=1./uLow;vec4 t0=texture2D(tS,uv);vec3 c=t0.rgb;float ed=0.;${lampK}
   ${depth?`{float d=lin(uv),m=d;m=min(m,lin(uv+vec2(px.x,0.)));m=min(m,lin(uv-vec2(px.x,0.)));m=min(m,lin(uv+vec2(0.,px.y)));m=min(m,lin(uv-vec2(0.,px.y)));float th=4.+d*.005;ed=step(th,d-m)*step(d,2000.);
    if(uNF.x<${near1}.&&ed>.5){float w=2./d,l=ln(uv-vec2(px.x,0.)),r=ln(uv+vec2(px.x,0.)),u=ln(uv+vec2(0.,px.y)),b=ln(uv-vec2(0.,px.y));
     if(l<0.)l=r<0.?d:1./max(1e-5,w-1./r);if(r<0.)r=1./max(1e-5,w-1./l);if(u<0.)u=b<0.?d:1./max(1e-5,w-1./b);if(b<0.)b=1./max(1e-5,w-1./u);
     ed=max(max(step(th,1./max(1e-5,w-1./r)-l),step(th,1./max(1e-5,w-1./l)-r)),max(step(th,1./max(1e-5,w-1./b)-u),step(th,1./max(1e-5,w-1./u)-b)));}}`:''}
   c*=c;if(uBl>0.)c+=texture2D(tB,vUv).rgb*uBl;${GRADE}c=mix(c,c*.26+uInk*.35,ed*.9);vec2 q=vUv-.5;c*=1.-dot(q,q)*.35;float hatch=bayer(cell);c=floor(c*uLev+hatch*.95)/uLev;c+=uFlash*vec3(.9,.92,1.);${FILT}gl_FragColor=vec4(c,1.);}`,U);
  // glow: lamps and everything brighter than white, collected at a quarter size, spread over four sizes
  const bU={tS:{value:null},uP:v2(),uK:{value:1}},pick=mat(`uniform sampler2D tS;uniform vec2 uP;varying vec2 vUv;void main(){vec3 s=vec3(0.);vec2 b=floor(vUv/uP/4.)*4.;
    for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec4 t=texture2D(tS,(b+vec2(float(i),float(j))+.5)*uP);float m=max(t.r,max(t.g,t.b)),l=step(${(LAMP-.05).toFixed(2)},t.a)*step(t.a,${(LAMP+.05).toFixed(2)});s+=min(t.rgb*t.rgb,6.)*max(l,smoothstep(1.02,1.5,m));}gl_FragColor=vec4(s/16.,1.);}`,bU),
   down=mat(`uniform sampler2D tS;uniform vec2 uP;varying vec2 vUv;void main(){gl_FragColor=vec4((texture2D(tS,vUv+uP).rgb+texture2D(tS,vUv-uP).rgb+texture2D(tS,vUv+vec2(uP.x,-uP.y)).rgb+texture2D(tS,vUv+vec2(-uP.x,uP.y)).rgb)*.25,1.);}`,bU),
   up=mat(`uniform sampler2D tS;uniform vec2 uP;uniform float uK;varying vec2 vUv;void main(){vec3 s=texture2D(tS,vUv).rgb*.25;for(int j=-1;j<=1;j+=2){float f=float(j);s+=(texture2D(tS,vUv+uP*vec2(f,0.)).rgb+texture2D(tS,vUv+uP*vec2(0.,f)).rgb)*.125+(texture2D(tS,vUv+uP*f).rgb+texture2D(tS,vUv+uP*vec2(f,-f)).rgb)*.0625;}gl_FragColor=vec4(s*uK,1.);}`,bU,{blending:THREE.AdditiveBlending,transparent:true});
  // corner shade: half size, 8 depth reads on a turned spiral, then an even 4 x 4 blur that keeps edges
  const aU={tD:U.tD,uNF:U.uNF,uPx:v2(),uPj:{value:new THREE.Vector4()}},shade=depth?mat(`${DEP}uniform vec2 uPx;uniform vec4 uPj;varying vec2 vUv;
    vec3 P(vec2 u){float z=lin(u);return vec3((u*2.-1.+uPj.zw)*uPj.xy*z,-z);}
    void main(){float rz=texture2D(tD,vUv).r;vec3 p=P(vUv);float d=-p.z;if(d>3200.||rz<.0102){gl_FragColor=vec4(1.,fract(d*vec2(1./4096.,1./16.)),1.);return;}
     vec3 a=P(vUv+vec2(uPx.x,0.))-p,a2=p-P(vUv-vec2(uPx.x,0.)),b=P(vUv+vec2(0.,uPx.y))-p,b2=p-P(vUv-vec2(0.,uPx.y));a=abs(a.z)<abs(a2.z)?a:a2;b=abs(b.z)<abs(b2.z)?b:b2;vec3 n=normalize(cross(a,b));
     vec2 g=mod(floor(gl_FragCoord.xy),4.);float t=(g.x+g.y*4.)*2.4,o=0.,R=mix(16.,34.,smoothstep(100.,900.,d)),s=min(R/(d*uPj.y*2.),.14);
     for(int i=0;i<8;i++){float f=(float(i)+.6)/8.,q=t+float(i)*2.4;vec3 v=P(vUv+vec2(cos(q)*uPj.y/uPj.x,sin(q))*s*f)-p;float l=dot(v,v);o+=max(0.,dot(v,n)-.02*d*.05-.4)/(sqrt(l)+1.)*(1.-smoothstep(R*R*.4,R*R*2.2,l));}
     gl_FragColor=vec4(clamp(1.-o*.2,0.,1.),fract(d*vec2(1./4096.,1./16.)),1.);}`,aU):null,
   sU={tS:{value:null},uP:v2()},soft=depth?mat(`uniform sampler2D tS;uniform vec2 uP;varying vec2 vUv;float D(vec3 t){return (floor(t.g*256.)+t.b)*16.;}
    void main(){vec4 c=texture2D(tS,vUv);float d=D(c.rgb),s=0.,w=0.,e=d*.02+4.;for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec4 t=texture2D(tS,vUv+(vec2(float(i),float(j))-1.5)*uP);float k=step(abs(D(t.rgb)-d),e)+.001;s+=t.r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`,sU):null;
  const pass=(m,t)=>{quad.material=m;renderer.setRenderTarget(t);renderer.render(sc,cam)};
  function build(n){ // scene buffer: with n samples per pixel
   S?.depthTexture?.dispose();S?.dispose();const o={minFilter:F,magFilter:F,depthBuffer:true,type:TY};S=n?new THREE.WebGLMultisampleRenderTarget(w,h,o):new THREE.WebGLRenderTarget(w,h,o);if(n)S.samples=n;
   if(depth){S.depthTexture=new THREE.DepthTexture(w,h);S.depthTexture.type=THREE.UnsignedIntType}ms=n;U.tS.value=S.texture;U.tD.value=S.depthTexture||null}
  const pj=new THREE.Matrix4(),nowVP=new THREE.Matrix4(),prevVP=new THREE.Matrix4();let had=false,nMv=0;
  return {U,get rt(){return S},
   size(W2,H2,retro){w=W2;h=H2;const n=!retro&&O().aa>=2&&depth&&renderer.capabilities.isWebGL2?4:0;if(n!==ms)build(n);S.setSize(w,h);U.uLow.value.set(w,h);
    if(ao)for(const t of ao)t.setSize(w+1>>1,h+1>>1);if(bl)bl.forEach((t,i)=>t.setSize(Math.max(2,Math.ceil(w/(4<<i))),Math.max(2,Math.ceil(h/(4<<i)))));had=false},
   // balls that move: their path on the screen since the last frame (uv), so they get a soft smear of their own
   move(i,x,y,vx,vy,r){if(i<6){U.uMv.value[i].set(x,y,vx,vy);U.uMr.value[i]=r;nMv=i+1}},
   run(cam3,dt,{retro,calm}){
    const o=O(),q=cam3.projectionMatrix.elements;U.uNF.value.set(cam3.near,cam3.far);
    U.uExp.value=.55*o.bright**1.8+.45*o.bright;U.uCon.value=o.contrast;U.uGr.value.y=grade[1]*o.sat;U.uHz.value=depth&&!retro?haze*o.haze:0;U.uSharp.value=retro?0:o.sharp;U.uAA.value=o.aa;
    // motion: how far everything moved since the last frame, as if the shutter were open for a part of 1/60 s
    nowVP.multiplyMatrices(cam3.projectionMatrix,cam3.matrixWorldInverse);let mb=0;
    if(depth&&!calm&&!retro&&o.blur>0&&had&&dt>.002&&dt<.12){let e=0;for(let i=0;i<16;i++)e=Math.max(e,Math.abs(nowVP.elements[i]-prevVP.elements[i])/(1+Math.abs(prevVP.elements[i])));
     if(e>2e-4||nMv){mb=o.blur*1.5*Math.min(1.5,1/60/dt);U.uIVP.value.copy(nowVP).invert();U.uPVP.value.copy(prevVP)}}
    for(let i=nMv;i<6;i++)U.uMr.value[i]=0;nMv=0;prevVP.copy(nowVP);had=true;U.uMB.value=mb;U.uAsp.value=w/h;
    if(depth&&o.ao>0&&!retro){if(!ao){ao=[mk(),mk()];for(const t of ao){t.setSize(w+1>>1,h+1>>1);t.texture.minFilter=t.texture.magFilter=F}ao[0].texture.minFilter=ao[0].texture.magFilter=THREE.NearestFilter}
     aU.uPx.value.set(1/w,1/h);aU.uPj.value.set(1/q[0],1/q[5],q[8],q[9]);pass(shade,ao[0]);sU.tS.value=ao[0].texture;sU.uP.value.set(1/ao[0].width,1/ao[0].height);pass(soft,ao[1]);U.tA.value=ao[1].texture;U.uAo.value=o.ao}else U.uAo.value=0;
    if(hdr&&o.bloom>0){if(!bl){bl=[0,1,2,3].map(()=>mk(TY));bl.forEach((t,i)=>t.setSize(Math.max(2,Math.ceil(w/(4<<i))),Math.max(2,Math.ceil(h/(4<<i)))))}
     bU.tS.value=S.texture;bU.uP.value.set(1/w,1/h);pass(pick,bl[0]);for(let i=1;i<4;i++){bU.tS.value=bl[i-1].texture;bU.uP.value.set(1/bl[i-1].width,1/bl[i-1].height);pass(down,bl[i])}
     const a=renderer.autoClear;renderer.autoClear=false;for(let i=3;i>0;i--){bU.tS.value=bl[i].texture;bU.uP.value.set(1.2/bl[i].width,1.2/bl[i].height);bU.uK.value=[0,.85,.9,.9][i];pass(up,bl[i-1])}renderer.autoClear=a;U.tB.value=bl[0].texture;U.uBl.value=.42*o.bloom}else U.uBl.value=0;
    pass(retro?old:fine,null)},
   warm(retro){for(const m of mats)if(m!==(retro?fine:old)){quad.material=m;renderer.compile(sc,cam)}},
   dispose(){S?.depthTexture?.dispose();for(const t of [S,...(ao||[]),...(bl||[]),...mats,quad.geometry])t?.dispose()}}}
 return {S,GROUPS,PRE,NAMES,MACHINE,DEF,ui,sync,apply,skip,count:count_,guess,rbox,join,ENV,envMap,post}})();
