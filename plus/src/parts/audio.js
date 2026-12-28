
// ===== AUDIO (owned by the sound pass) =====
// Swarm Arena sound: a small 8-bit "console" (pulse / triangle / sine / noise voices) with layered envelopes
// (click + body + tail), a shared room reverb + ping-pong echo for music and selected effects, per-sound rate limits,
// density control and a voice cap, plus an adaptive two-song chiptune score with a separate sudden-death track.
// Public API used by the rest of the game: mixer(), sound(f,len,end,type,v,pan), arcadeImpact(k,x,s,e),
// syncFields(), updateMute(). Extra: musicVolume(v) (0..1, persisted; the bindable "Music" action in controls.js calls it).
// PLUS: separate buses (master / music / effects / interface / voice / ambience), mono mode, low "thump" option,
// biome songs + instrument kits + reverb rooms + ambience beds, a formant-synth announcer, adaptive stems, sound test.
// ---- tuning knobs ----
const AU_SAVE=(()=>{try{return JSON.parse(localStorage.getItem('swarmAudio')||'{}')}catch(e){return {}}})();
const AUD={master:.8,   // overall level (into a gentle compressor)
 sfx:1,                 // effects bus
 music:.26,             // music bus (keeps the score well under the effects)
 rv:.22, ec:.16,        // reverb / echo return levels (shared "room")
 walls:1.25,            // wall / corner-post clunk level
 land:1,                // bowl-ball landing patter level
 maxVoices:32,          // effects above this many live voices are dropped (important ones never are)
 musicOn:localStorage.getItem('swarmMusic')!=='0',musicVol:+(localStorage.getItem('swarmMusicVol')??1),
 // player volumes per bus (0..1) and options; persisted in localStorage.swarmAudio
 vol:Object.assign({master:1,music:1,sfx:1,ui:.8,voice:.8,amb:.6},AU_SAVE.vol||{}),
 opt:Object.assign({voice:true,amb:true,mono:false,thump:false,uiSfx:true,stems:true,cabin:true,cue:true},AU_SAVE.opt||{}),
 off:0,gain:1};         // off: time offset (offline renders only); gain: per-call density scale (internal)
AUD.vol.music=AUD.musicOn?AUD.musicVol:0;
let mix,crackle,sfxBus,uiBus,voxBus,ambBus,musBus,musDuck,musLP,rvIn,ecIn,ecL,ecR,musRvL,musEcL,musRvD,musEcD,auConv,auComp,auMono,WV={};
const fields=new Map(),hits=new Map(),voiceEnds=[];let auDep=0; // auDep: depth of the event being played (set by arcadeImpact)
const auMtof=m=>440*Math.pow(2,(m-69)/12),auClamp=(v,a,b)=>Math.max(a,Math.min(b,v)),auNow=()=>ac.currentTime+AUD.off;
const auSave=()=>{try{localStorage.setItem('swarmAudio',JSON.stringify({vol:AUD.vol,opt:AUD.opt}))}catch(e){}};
// generated stereo room impulse: len seconds, decay rate, brightness (higher = brighter tail)
function auIR(len,decay,bright){
 const sr=ac.sampleRate,n=Math.ceil(sr*len),ir=ac.createBuffer(2,n,sr);
 for(let c=0;c<2;c++){const d=ir.getChannelData(c);let y=0;for(let i=Math.ceil(sr*.012);i<n;i++){const k=i/n,x=(Math.random()*2-1)*Math.pow(1-k,2.2)*Math.exp(-i/sr*decay);y+=(x-y)*(bright-(bright-.18)*k);d[i]=y}}
 return ir
}
function mixer(){
 if(mix)return mix;
 const sr=ac.sampleRate,G=v=>{const g=ac.createGain();g.gain.value=v;return g};
 // master: everything -> mute/master gain -> gentle top cut -> soft compressor -> (mono fold) -> out
 const comp=auComp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=10;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.22;
 const shelf=ac.createBiquadFilter();shelf.type='highshelf';shelf.frequency.value=4800;shelf.gain.value=-4;
 const top=ac.createBiquadFilter();top.type='lowpass';top.frequency.value=11000;top.Q.value=.5;
 mix=G(muted?0:AUD.master*AUD.vol.master);mix.connect(shelf).connect(top).connect(comp);
 auMono=G(1);auMono.channelCount=1;auMono.channelCountMode='explicit';auMono.channelInterpretation='speakers';auMono.connect(ac.destination);
 auRoute();
 sfxBus=G(AUD.sfx*AUD.vol.sfx);sfxBus.connect(mix);
 uiBus=G(AUD.vol.ui);uiBus.connect(mix);
 voxBus=G(AUD.vol.voice);voxBus.connect(mix);
 ambBus=G(0);ambBus.connect(mix);
 musDuck=G(1);musLP=ac.createBiquadFilter();musLP.type='lowpass';musLP.frequency.value=18000;musLP.Q.value=.8;
 musDuck.connect(musLP).connect(mix);musBus=G(0);musBus.connect(musDuck);
 // room reverb (re-generated per biome, see auBiomeApply). Low end is cut before it (bass stays mono and tight).
 auConv=ac.createConvolver();auConv.buffer=auIR(1.3,2.6,.8);const rvHp=ac.createBiquadFilter();rvHp.type='highpass';rvHp.frequency.value=260;
 rvIn=G(1);rvIn.connect(rvHp).connect(auConv).connect(G(AUD.rv)).connect(mix);
 // ping-pong echo (dotted eighth of the current song), darkened each repeat
 ecIn=G(1);ecL=ac.createDelay(1.5);ecR=ac.createDelay(1.5);ecL.delayTime.value=ecR.delayTime.value=.43;
 const fb=G(.32),ecLp=ac.createBiquadFilter(),ret=G(AUD.ec);ecLp.type='lowpass';ecLp.frequency.value=2600;
 const pan=v=>{if(!ac.createStereoPanner)return G(1);const p=ac.createStereoPanner();p.pan.value=v;return p},pL=pan(-.55),pR=pan(.55);
 const ecHp=ac.createBiquadFilter();ecHp.type='highpass';ecHp.frequency.value=300;
 ecIn.connect(ecHp).connect(ecL);ecL.connect(pL).connect(ret);ecL.connect(ecR);ecR.connect(pR).connect(ret);ecR.connect(ecLp).connect(fb).connect(ecL);ret.connect(mix);
 // music sends follow the music level and ducking too
 musRvL=G(0);musRvD=G(1);musRvL.connect(musRvD).connect(rvIn);musEcL=G(0);musEcD=G(1);musEcL.connect(musEcD).connect(ecIn);
 auSetMusic(0);
 // white noise + short 93-step "metal" noise (the NES short-mode LFSR flavour)
 crackle=ac.createBuffer(1,Math.ceil(sr*.6),sr);
 const w=crackle.getChannelData(0);for(let i=0;i<w.length;i++)w[i]=2*Math.random()-1;
 WV.metal=ac.createBuffer(1,Math.ceil(sr*.25),sr);{const m=WV.metal.getChannelData(0);let r=1,hold=Math.round(sr/9000),v=1;for(let i=0;i<m.length;i++){if(i%hold===0){const b=((r>>0)^(r>>6))&1;r=(r>>1)|(b<<14);v=r&1?.8:-.8}m[i]=v}}
 // band-limited pulse waves (12.5 / 25 / 50 %) - softer than raw oscillator squares; a soft saw for the announcer voice
 const pulse=d=>{const n=28,re=new Float32Array(n),im=new Float32Array(n);for(let k=1;k<n;k++)re[k]=2/(k*Math.PI)*Math.sin(k*Math.PI*d)*Math.pow(.93,k);return ac.createPeriodicWave(re,im)};
 WV.p12=pulse(.125);WV.p25=pulse(.25);WV.p50=pulse(.5);
 {const n=40,re=new Float32Array(n),im=new Float32Array(n);for(let k=1;k<n;k++)im[k]=1/k*Math.pow(.96,k);WV.saw=ac.createPeriodicWave(re,im)}
 auBiomeApply(true);
 return mix
}
function auRoute(){ // mono mode: fold everything to one channel before the speakers
 if(!auComp)return;try{auComp.disconnect()}catch(e){}
 auComp.connect(AUD.opt.mono?auMono:ac.destination)
}
function auSetMusic(tc=.1){ // music level (volume x on/off x pause dip) applied to the dry bus and its sends
 if(!musBus)return;const v=AUD.musicOn?AUD.music*AUD.musicVol*(auMus.dip??1):0,t=ac.currentTime;
 for(const p of [musBus.gain,musRvL.gain,musEcL.gain])tc?p.setTargetAtTime(v,t,tc):p.value=v;
 // paused / settings open: the score goes "underwater" (low-pass) instead of only dipping
 musLP&&musLP.frequency.setTargetAtTime((auMus.dip??1)<1?650:18000,t,tc||.01)
}
function auSetBuses(){
 if(!mix)return;const t=ac.currentTime;
 mix.gain.setTargetAtTime(muted?0:AUD.master*AUD.vol.master,t,.02);
 sfxBus.gain.setTargetAtTime(AUD.sfx*AUD.vol.sfx,t,.02);uiBus.gain.setTargetAtTime(AUD.vol.ui,t,.02);voxBus.gain.setTargetAtTime(AUD.vol.voice,t,.02);
 auAmbLevel()
}
// spatial: stereo pan from x, plus depth (0 = at your goal, 1 = far side) -> quieter and darker far away
function spatial(pan,dep=0,dest){
 mixer();dest=dest||sfxBus;
 if(dep>.05){const lp=ac.createBiquadFilter(),g=ac.createGain();lp.type='lowpass';lp.frequency.value=13000*Math.pow(.2,dep);lp.Q.value=.5;g.gain.value=1-.38*dep;lp.connect(g).connect(dest);dest=lp}
 if(!ac.createStereoPanner||!pan)return dest;
 const node=ac.createStereoPanner();node.pan.value=auClamp(pan,-.75,.75);node.connect(dest);return node
}
function auBusy(){const t=auNow();while(voiceEnds.length&&voiceEnds[0]<t)voiceEnds.shift();return voiceEnds.length}
function auClaim(end){let i=voiceEnds.length;while(i&&voiceEnds[i-1]>end)i--;voiceEnds.splice(i,0,end)}
// One voice. o:{w:'p12'|'p25'|'p50'|'tri'|'sine'|'noise'|'metal', f, f2, gl (glide s), at (delay), a (attack), d (decay),
//  hold (sustain inside d), v (peak), lp/lp2 hp bp/bp2 (filter Hz, *2 = sweep target), q, pan, ch (chorus: +-cents, two oscs),
//  rv / ec (reverb / echo send 0..1), out (destination bus), must (ignore voice cap), rate (noise playback rate)}
function auVoice(o){
 if(!ac)return;mixer();
 const t=auNow()+(o.at||0),a=o.a??.004,d=o.d??.12,end=t+a+d,mus=o.out===musBus;
 if(!o.out&&!o.must&&auBusy()>=AUD.maxVoices)return;
 auClaim(end);
 const g=ac.createGain(),srcs=[];g.gain.value=0;let head;
 if(o.w==='noise'||o.w==='metal'){const s=ac.createBufferSource();s.buffer=o.w==='noise'?crackle:WV.metal;s.loop=true;if(o.rate)s.playbackRate.value=o.rate;srcs.push(s);head=s}
 else{
  const mk=det=>{const s=ac.createOscillator();if(WV[o.w])s.setPeriodicWave(WV[o.w]);else s.type=o.w==='tri'?'triangle':o.w||'triangle';
   s.frequency.setValueAtTime(o.f,t);if(o.f2)s.frequency.exponentialRampToValueAtTime(o.f2,t+(o.gl??d));if(det)s.detune.value=det;srcs.push(s);return s};
  if(o.ch){head=ac.createGain();head.gain.value=.62;mk(-o.ch).connect(head);mk(o.ch).connect(head)}else head=mk(0)
 }
 const filt=(type,f,f2)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+(o.gl??d));b.Q.value=o.q??(type==='bandpass'?1.2:.7);head.connect(b);head=b};
 if(o.bp)filt('bandpass',o.bp,o.bp2);if(o.lp)filt('lowpass',o.lp,o.lp2);if(o.hp)filt('highpass',o.hp);
 const pv=o.v*(o.out?1:AUD.gain);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pv,t+a);
 if(o.hold)g.gain.setValueAtTime(pv,t+a+o.hold);
 g.gain.exponentialRampToValueAtTime(.0005,end);
 const sp=!o.out&&auSpot&&!(o.pan==null&&o.dep===0)?auSpot:null; // first person: every voice of one event shares one head-relative spot
 head.connect(g).connect(sp?auSpotIn(sp,end):o.out&&!o.pan?o.out:spatial(o.pan||0,o.out?0:(o.dep??auDep),o.out));
 if(o.rv){const s=ac.createGain();s.gain.value=o.rv*(sp?sp.w:1);g.connect(s).connect(mus?musRvL:rvIn)}
 if(o.ec){const s=ac.createGain();s.gain.value=o.ec*(sp?sp.w:1);g.connect(s).connect(mus?musEcL:ecIn)}
 for(const s of srcs){s.start(t,o.w==='noise'?Math.random()*.3:0);s.stop(end+.02)}
}
// ---- first person: you hear from inside the ship ----
// A "spot" is one place in the arena: low-pass -> gain -> panner, shared by all voices of an event and re-aimed every frame while it
// sounds, so turning your head moves it. Outside spots also pass the cabin filter. In every other camera auSpot stays null.
const AUF={pan:.82,near:45,fall:700,dark:620,back:.3, // pan width, pan softening near the ear, distance to half level, darkening distance, loss behind you (levels include make-up for the panner's -3 dB)
 air:.15,cue:.03,eng:1};                              // levels: ball air, miss tone, engine hum
let auSpot=null,auCab=null,auCk=null;const auSpots=new Set();
const auFp=()=>typeof FPV!=='undefined'&&FPV.on();
function auEar(x,y,own,k=1){ // world point -> what the ears get for the current head angle
 const dx=x-FPV.eye[0],dy=y-FPV.eye[2],h=Math.hypot(dx,dy),rel=Math.atan2(dx,-dy)-FPV.yaw,n=h/(h+AUF.near),beh=own?0:(1-Math.cos(rel))/2*n,d=Math.hypot(h,44);
 return {d,pan:Math.sin(rel)*n*AUF.pan*k,g:(own?1.4:1.2)*(1-k*(1-(1-AUF.back*beh)/(own?1:1+d/AUF.fall))),lp:own?15000:Math.max(900,15000*Math.exp(-d*k/AUF.dark)*(1-.5*beh*k))}
}
function auCabin(){ // the hull between you and the arena: a little less top, a little body
 if(auCab)return auCab;mixer();const a=ac.createBiquadFilter(),b=ac.createBiquadFilter();
 a.type='highshelf';a.frequency.value=2600;a.gain.value=-4.5;b.type='peaking';b.frequency.value=280;b.Q.value=.8;b.gain.value=2.5;a.connect(b).connect(sfxBus);return auCab=a
}
function auAt(x,y,own=false,k=1){ // null outside first person. own = on your ship (no hull filter); k < 1 = less strictly placed
 if(!auFp()||!Number.isFinite(x)||!Number.isFinite(y))return null;
 const e=auEar(x,y,own,k);return {x,y,own,k,end:0,w:Math.min(1,Math.sqrt(e.g))*AUD.vol.sfx}
}
function auSpotIn(s,end){
 s.end=Math.max(s.end,end);
 if(!s.lp){const e=auEar(s.x,s.y,s.own,s.k);s.lp=ac.createBiquadFilter();s.lp.type='lowpass';s.lp.Q.value=.5;s.lp.frequency.value=e.lp;s.g=ac.createGain();s.g.gain.value=e.g;
  s.pn=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();if(s.pn.pan)s.pn.pan.value=e.pan;s.lp.connect(s.g).connect(s.pn).connect(s.own?sfxBus:auCabin());auSpots.add(s)}
 return s.lp
}
function auEvSpot(k,x,s,e){ // where an engine event sounds from in first person (null = in your head: rewards, announcements)
 if(!auFp()||!e)return null;
 if(k==='wave')return auTilt(e[3]??room.aim?.ang);
 if(k==='use'){const i=e[1];if(!i)return null;const q=Engine.toW(room.c,i,room.P[i]?.u||0,room.c.PY);return auAt(q[0],q[1])}
 if(AU_HEAD.has(k)||s===0&&AU_MINE.has(k))return null;
 return auAt(e[1],e[2],s===0&&AU_OWN.has(k),k==='g'&&s!==0&&e[5]===0?.5:1)
}
const auTilt=a=>auAt(Math.cos(a??1.57)*230,Math.sin(a??1.57)*230); // the bowl over the middle, leaning toward its targets
const AU_HEAD=new Set(['lv','rend','out','sw','mend','mevp','mevw','mevs','meve','mevt']),AU_MINE=new Set(['tr','cb','coin','cfx','ko','ls','crown','rsp']),
 AU_OWN=new Set(['h','bl','mp','pulse','ult','g','shb','pg','phoenix','mevf','mevg']);
function auHull(v){ // something struck your own ship: a short soft knock you feel through the seat
 auVoice({w:'sine',f:122,f2:60,gl:.08,a:.003,d:.2,v:.085*v,must:1});auVoice({w:'noise',a:.003,d:.075,v:.05*v,lp:420,must:1});auVoice({w:'tri',f:176,f2:158,a:.004,d:.12,v:.022*v,lp:700,rv:.12,must:1})
}
// Continuous cockpit layer: three air voices for passing balls, one soft tone for a ball you are about to miss, engine hum.
// Built when first person starts, silent while paused, removed when it ends.
function auCkMake(){
 mixer();const t=auNow(),L=auCk={src:[],air:[],duty:0,v:0,t,live:false};auCabin();
 const F=(type,f,q)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b},G=()=>{const g=ac.createGain();g.gain.value=0;return g},
  P=()=>ac.createStereoPanner?ac.createStereoPanner():ac.createGain(),O=(w,f)=>{const o=ac.createOscillator();if(WV[w])o.setPeriodicWave(WV[w]);else o.type=w;o.frequency.value=f;L.src.push([o,0]);return o};
 for(let i=0;i<3;i++){const n=ac.createBufferSource(),bp=F('bandpass',600,1.1),lp=F('lowpass',2500,.5),g=G(),pn=P();n.buffer=WV.long||crackle;n.loop=true;L.src.push([n,i*1.3%n.buffer.duration]);
  n.connect(bp).connect(lp).connect(g).connect(pn).connect(auCab);L.air.push({n,bp,lp,g,pn,id:null,l:0,free:0})}
 {const o=O('triangle',220),lp=F('lowpass',400,.6),g=G(),pn=P();o.connect(lp).connect(g).connect(pn).connect(sfxBus);L.cue={o,lp,g,pn,id:null}}
 {const a=O('saw',52),b=O('triangle',104),lp=F('lowpass',180,.7),g=G();a.connect(lp);b.connect(lp);lp.connect(g).connect(sfxBus);L.eng={a,b,lp,g}}
 L.src.forEach(([n,o])=>n.buffer?n.start(t,o):n.start(t));return L
}
function auCkHush(L,t){L.live=false;for(const v of L.air){v.id=null;v.l=0;v.free=t+.2;v.g.gain.setTargetAtTime(0,t,.03)}L.cue.id=null;L.cue.g.gain.setTargetAtTime(0,t,.03);L.eng.g.gain.setTargetAtTime(0,t,.05)}
function auCockpit(awake){
 const t=auNow(),fp=auFp();
 for(const s of auSpots){if(s.end+.25<t){s.pn.disconnect();s.g.disconnect();s.lp.disconnect();auSpots.delete(s);continue}
  if(fp){const e=auEar(s.x,s.y,s.own,s.k);s.lp.frequency.setTargetAtTime(e.lp,t,.03);s.g.gain.setTargetAtTime(e.g,t,.03);s.pn.pan?.setTargetAtTime(e.pan,t,.03)}}
 let L=auCk;const live=awake&&fp&&room.ph!=='over'&&AUD.opt.cabin;
 if(!live){if(L){if(L.live)auCkHush(L,t);if(!fp||!AUD.opt.cabin){L.src.forEach(([n])=>n.stop(t+.5));auCk=null}}return}
 if(!L)L=auCkMake();L.live=true;
 const dt=Math.min(.1,t-L.t);L.t=t;const c=room.c,p=room.P[0],base=c.base?.(room.lv)||500,wide=width(p)*.5+(c.BR||10),cand=[];let miss=null;
 if(room.ph==='play')for(const b of room.balls){
  if(b.cap>=0||b.z>40)continue;const sp=Math.hypot(b.vx,b.vy);if(sp<60)continue;
  const e=auEar(b.x,b.y);
  if(e.d<420){ // air: louder when fast, close and coming at you; your own shots leaving stay faint
   const vc=-(b.vx*(b.x-FPV.eye[0])+b.vy*(b.y-FPV.eye[2]))/e.d,q=auClamp((sp/base-.5)/1.6,0,1),px=(1-e.d/420)**2,w=auClamp((vc/sp+.3)/.9,0,1);
   cand.push({b,e,vc,q,px,l:(.35+.65*q)*px*(.35+.65*w*w*(3-2*w))*(b.last===0&&vc<0?.25:1)})}
  if(b.vy>30&&b.y<c.PY&&!FPV.veiled(b)){const tt=(c.PY-b.y)/b.vy,u=b.x+b.vx*tt,m=L.cue.id===b.id?-3:6;
   if(tt<.85&&Math.abs(u)<c.G+10&&Math.abs(u-p.u)>wide+m&&(L.cue.id===b.id||tt>.12)&&(!miss||tt<miss.tt))miss={b,u,tt}}
 }
 // --- air voices: a voice keeps its ball; it only moves to another one after fading out
 cand.sort((a,b)=>b.l-a.l);const by=new Map(cand.map(k=>[k.b.id,k]));let sum=0;
 const drop=v=>{v.id=null;v.l=0;v.free=t+.18;v.g.gain.setTargetAtTime(0,t,.035)};
 for(const v of L.air)if(v.id!=null){const k=by.get(v.id);if(!k||k.l<.008)drop(v);else v.l=k.l}
 for(const k of cand.slice(0,3)){if(k.l<.03||L.air.some(v=>v.id===k.b.id))continue;
  const v=L.air.find(v=>v.id==null&&v.free<=t);if(v){v.id=k.b.id;v.l=k.l;v.fresh=1;continue}
  if(L.air.every(v=>v.id!=null)){const w=L.air.reduce((a,b)=>a.l<b.l?a:b);if(k.l>w.l*1.4)drop(w)}}
 for(const v of L.air)if(v.id!=null)sum+=v.l;
 const sc=AUF.air/Math.max(1,Math.sqrt(sum*1.6));
 for(const v of L.air){if(v.id==null)continue;const k=by.get(v.id),dp=auClamp(1/(1-k.vc/4200),.82,1.28),tc=v.fresh?.001:.035;v.fresh=0; // slight doppler
  v.n.playbackRate.setTargetAtTime(dp,t,tc);v.bp.frequency.setTargetAtTime((420+900*k.q)*(.7+.6*k.px)*dp*(1-.25*(1-k.e.lp/15000)),t,tc);
  v.lp.frequency.setTargetAtTime(1900+3000*k.px,t,tc);v.pn.pan?.setTargetAtTime(k.e.pan,t,tc);v.g.gain.setTargetAtTime(k.l*sc*k.e.g,t,.045)}
 // --- miss tone: chord root, swells over the last .85 s, placed where the ball will cross; backs off when it would sound often
 const cu=L.cue;L.duty+=((miss?1:0)-L.duty)*dt/8;
 if(miss&&AUD.opt.cue){const k=1-miss.tt/.85,e=auEar(miss.u,c.PY),f=auMtof(auChordNow()[0]);
  if(cu.id==null)cu.o.frequency.setTargetAtTime(f,t,.004);cu.id=miss.b.id;
  cu.pn.pan?.setTargetAtTime(e.pan,t,.04);cu.lp.frequency.setTargetAtTime(320+500*k,t,.05);
  cu.g.gain.setTargetAtTime(AUF.cue*k*(p.mag&&!p.pulse?.4:1)/(1+2.5*L.duty),t,.05)}
 else if(cu.id!=null){cu.id=null;cu.g.gain.setTargetAtTime(0,t,.07)}
 // --- engine: follows how fast the ship slides, a little more on boost
 const vv=auClamp(Math.abs(p.vu||0)/Math.max(1,(cfg.move||460)*(c.SP||1)),0,1.6),bo=p.fast&&vv>.2?1:0;L.v+=(vv-L.v)*(1-Math.exp(-dt*7));
 const E=L.eng,f=52*(1+.32*L.v+.12*bo);E.a.frequency.setTargetAtTime(f,t,.08);E.b.frequency.setTargetAtTime(f*2.008,t,.08);
 E.lp.frequency.setTargetAtTime(170+150*L.v+70*bo,t,.08);E.g.gain.setTargetAtTime((.006+.007*L.v+.003*bo)*AUF.eng,t,.1)
}
const auClick=(pan,v=.02,hp=4500,at=0)=>auVoice({w:'metal',at,d:.014,v,hp,pan});
// ---- shared musical material: SFX use the score's key so the whole game sounds "in tune" ----
const PENTA=[57,60,62,64,67,69,72,74,76,79,81,84];          // A minor pentatonic
const CHORDS={Am:[57,60,64],F:[53,57,60],C:[48,52,55],G:[55,59,62],Em:[52,55,59],Dm:[50,53,57],E:[52,56,59],
 Bb:[46,50,53],A:[57,61,64],Gm:[55,58,62],E5:[52,59,64],F5:[53,60,65],G5:[55,62,67]};
let auMus={next:0,step:0,bar:0,level:-1,song:'A',quietTill:0,chord:'Am',dip:1,menuLoops:0,streak:0,best:0,ladder:0,lastHit:-9,kit:'space',biome:'',force:null};
const auChordNow=()=>CHORDS[auMus.chord]||CHORDS.Am;
const auRnd=(a,b)=>a+Math.random()*(b-a);
function auRate(key,gap){const t=auNow();if(t-(hits.get(key)??-9)<gap)return false;hits.set(key,t);return true}
function auDuck(depth=.35,hold=.25,back=.8){if(!musDuck)return;const t=auNow();for(const p of [musDuck.gain,musRvD.gain,musEcD.gain]){p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(depth,t+.03);p.setValueAtTime(depth,t+.03+hold);p.linearRampToValueAtTime(1,t+.03+hold+back)}}
const auPanX=x=>auClamp((x||0)/((room?.c?.A)||520),-1,1)*.6;
const auPanAng=a=>auClamp(Math.cos(a||0),-1,1)*.45;          // bowl tilt direction -> stereo
const auDepY=y=>{const A=(room?.c?.A)||520;return auClamp((A-(y??A))/(2*A),0,1)}; // world y -> depth (your goal is at +A)
const auDepAng=a=>auClamp((1-Math.sin(a||0))/2,0,1)*.8;      // bowl tilt toward you = near
// speed of the ball nearest a world point, relative to the round's base speed (~1 normal, up to ~2.5)
function auSpeedAt(x,y){
 let best=null,bd=60*60;for(const b of room?.balls||[]){const d=(b.x-x)**2+(b.y-y)**2;if(d<bd){bd=d;best=b}}
 const base=room?.c?.base?.(room.lv)||500;return best?auClamp(Math.hypot(best.vx,best.vy)/base,.4,2.5):1
}
// ---- sound palette ----
const SFX={
 hit(x,s){ // paddle hit: click + plucked pulse note picked from the pentatonic by field position + triangle body
  const me=s===0,t=auNow();let i=auClamp(Math.floor(((x||0)/((room?.c?.A)||520)+1)/2*7)+(me?3:2),0,PENTA.length-1);
  if(me){auMus.ladder=t-auMus.lastHit<3.2?auMus.ladder+1:0;auMus.lastHit=t;i=auClamp(2+auMus.ladder,0,PENTA.length-1)} // Peggle-style ladder: quick consecutive returns climb the scale
  const f=auMtof(PENTA[i]+12),pan=auPanX(x),k=me?1:.5;
  if(me&&auMus.ladder>=PENTA.length-2)auVoice({w:'p12',f:f*2,at:.04,d:.12,v:.014,lp:6000,pan,rv:.3}); // top of the ladder: sparkle
  auClick(pan,.018*k,5000);
  auVoice({w:'p25',f:f*1.5,f2:f,gl:.012,d:.15,v:.068*k,lp:3800,ch:me?6:0,pan,rv:me?.12:0});
  auVoice({w:'tri',f:f/2,d:.09,v:.055*k,pan});
 },
 // Walls are metal: an impact transient, a resonant body of inharmonic partials (a struck bar: 1, 2.76, 5.4) and a short ring.
 // kick (cfg.kick 1..1.6) = springiness: a stronger kick adds an upward "boing" glide, more brightness and a livelier ring.
 // sp = ball speed (relative) = weight/loudness/brightness. Posts are smaller and brighter, with a longer ring.
 wall(x,post,sp=1,kick=(typeof cfg!=='undefined'&&cfg.kick)||1.33){
  const pan=auPanX(x),kq=auClamp((kick-1)/.6,0,1),s=auClamp(sp,.4,2.5),loud=(.55+.25*Math.min(s,1.8))*AUD.walls,
   f0=(post?520:196)*auRnd(.97,1.03)*(1+.04*(s-1)),ring=(post?.32:.16)*(1+.6*kq),up=1+.035+.1*kq;
  auVoice({w:'noise',d:.022,v:.05*loud,bp:post?3800:2200+900*kq,q:.9,pan});                    // impact
  auVoice({w:'tri',f:f0*.5,f2:f0*.5*up,gl:.05,d:.08+.04*kq,v:.07*loud,pan});                   // body thunk (springs up with kick)
  [[1,.045],[2.76,.022],[5.4,.011]].forEach(([r,v],j)=>auVoice({w:'sine',f:f0*r,f2:f0*r*up,gl:.04+.03*kq,d:ring*(1-j*.25),v:v*loud*(1+.4*kq*(j>0)),pan,rv:post?.25:.1}));
  if(kq>.35)auVoice({w:'p12',f:f0*2,f2:f0*2*(1+.25*kq),gl:.07,at:.01,d:.06,v:.012*loud*kq,lp:5000,pan});  // spring zing at high kick
  const mat=auBiomeAu().mat; // biome flavour on top of the metal: wood tok, sandstone thud, ice ring
  if(mat==='wood'){auVoice({w:'sine',f:f0*1.6,d:.06,v:.035*loud,pan});auVoice({w:'sine',f:f0*1.6*2.57,d:.03,v:.012*loud,pan})}
  else if(mat==='stone'){auVoice({w:'noise',d:.06,v:.03*loud,lp:900,pan});auVoice({w:'sine',f:110,f2:70,d:.07,v:.04*loud,pan})}
  else if(mat==='ice'){[[4,.012],[4*2.76,.006]].forEach(([r,v])=>auVoice({w:'sine',f:f0*r,d:post?.4:.25,v:v*loud,pan,rv:.35}))}
 },
 bump(x){const pan=auPanX(x),f=auRnd(210,232);auClick(pan,.012,3500);auVoice({w:'p50',f,f2:f*.62,d:.12,v:.048,lp:900,pan,rv:.15});auVoice({w:'tri',f:f/2,f2:f*.3,d:.13,v:.07,pan})},
 clack(x){auVoice({w:'metal',d:.022,v:.016,bp:auRnd(4200,5600),q:2,pan:auPanX(x)});auVoice({w:'p12',f:auRnd(1900,2200),d:.025,v:.011,pan:auPanX(x)})},
 land(x){ // a ball from the bowl touches down: soft thud + a tiny chord-tone plink, so a 12-ball wave lands as a patter
  const pan=auPanX(x),c=auChordNow(),k=AUD.land;
  const mat=auBiomeAu().mat;
  auVoice({w:'sine',f:auRnd(120,150),f2:60,d:.08,v:.055*k,pan});
  if(mat==='stone')auVoice({w:'noise',a:.005,d:.13,v:.022*k,lp:auRnd(450,650),pan}); // sand puff
  else if(mat==='ice')auVoice({w:'sine',f:auRnd(2800,4200),d:.05,v:.008*k,pan,rv:.3}); // ice tink
  else if(mat==='wood')auVoice({w:'tri',f:auRnd(190,230),f2:110,d:.06,v:.028*k,pan}); // leafy thud
  else auVoice({w:'noise',d:.03,v:.018*k,lp:800,pan});
  auVoice({w:'tri',f:auMtof(c[Math.random()*3|0]+24),d:.07,v:.014*k,pan,rv:.08})
 },
 bowlCharge(dur,n,ang){ // the floating bowl tilts toward its targets: metal creak, filtered swell, rising sub, quickening ticks
  const q=auClamp(n/12,0,1),c=auChordNow(),pan=auPanAng(ang);dur=Math.max(.3,dur);auDep=auDepAng(ang);auSpot=auTilt(ang);
  auVoice({w:'metal',a:dur*.5,d:dur*.5,v:.01,bp:700,bp2:1100,gl:dur,q:5,rate:.18,pan,must:1});   // tilt creak
  auVoice({w:'noise',a:dur,d:.06,v:.016+.02*q,bp:220,bp2:1500,gl:dur,q:1.6,pan,must:1,rv:.2});
  auVoice({w:'tri',f:55,f2:110,gl:dur,a:dur*.9,d:.08,v:.05+.03*q,must:1});
  [.35,.62,.82].forEach((k,j)=>auVoice({w:'p12',f:auMtof(c[j]+12),at:dur*k,d:.06,v:.016+.01*j,lp:3000,pan,must:1}));auDep=0;auSpot=null
 },
 wave(n,ang){ // bowl pours: sub push + noise whoosh + a cascade of release ticks (one per ball, up to 12) toward the tilt side
  const c=auChordNow(),q=auClamp(n/12,0,1),pan=auPanAng(ang),span=.08+.22*q;auDep=auDepAng(ang)*.8;if(n>=6)SFX.thump(.5+.5*q);
  auVoice({w:'sine',f:90,f2:40,d:.24,v:.11+.05*q,must:1});
  auVoice({w:'noise',a:.02,d:.2+span,v:.025+.03*q,bp:1800,bp2:500,gl:.2+span,q:.9,pan,must:1,rv:.25});
  for(let j=0;j<Math.min(12,n);j++){const m=c[j%3]+12*(1+Math.floor(j/3)%2);auVoice({w:'p25',f:auMtof(m),at:.02+j*span/Math.max(1,Math.min(12,n)),d:.08,v:.024+.01*q,lp:3200,ch:4,pan:pan+auRnd(-.12,.12),must:1,rv:.1,ec:j===n-1||j===11?.18:0})}
 },
 catch(n){ // magnet catch: one rising note per held ball; the 5th (full hands) adds an octave sparkle
  const m=[69,72,74,76,79][auClamp(n-1,0,4)];
  auClick(0,.014,6000);
  auVoice({w:'p12',f:auMtof(m+12),d:.13,v:.045,lp:4500,ch:5,must:1,rv:.12,ec:.12});
  auVoice({w:'tri',f:auMtof(m),d:.09,v:.05,must:1});
  if(n>=5)auVoice({w:'p12',f:auMtof(m+24),at:.05,d:.2,v:.022,lp:6000,must:1,rv:.3})
 },
 chargeStep(k,pulse){ // charge build-up: five soft ascending ticks across the charge time
  const m=[64,67,69,72,74][auClamp(k-1,0,4)]+(pulse?0:12);
  auVoice({w:'p12',f:auMtof(m),d:.07,v:.018+.005*k,lp:3200,must:1,rv:.1})
 },
 fullCharge(pulse){ // fully charged: a clean octave chime with a short shimmer
  const o=pulse?-12:0;
  auVoice({w:'p25',f:auMtof(81+o),d:.3,v:.04,lp:4200,ch:7,must:1,rv:.3,ec:.2});
  auVoice({w:'p25',f:auMtof(88+o),at:.06,d:.4,v:.034,lp:4800,ch:7,must:1,rv:.35,ec:.2});
  auVoice({w:'tri',f:auMtof(69+o),d:.25,v:.05,must:1});
  auVoice({w:'metal',a:.02,d:.25,v:.008,hp:7000,must:1,rv:.4})
 },
 shot(x,s,f=.5,n=1){ // aimed shot release: click + punchy sub + falling "pew"; charge and balls held make it bigger
  const me=s===0,pan=auPanX(x),k=me?1:.5,p=.72+.28*auClamp(f,0,1);
  auClick(pan,.03*k,4000);
  auVoice({w:'sine',f:170,f2:45,d:.15,v:.15*k*p,must:me});
  auVoice({w:'p12',f:1100+500*f,f2:230,gl:.13,d:.17,v:.055*k*p,lp:5200,ch:me?8:0,pan,must:me,rv:me?.15:0});
  auVoice({w:'noise',d:.18,v:.03*k,bp:1900,bp2:600,gl:.18,pan});
  if(me&&n>1){const c=auChordNow();for(let j=1;j<Math.min(5,n);j++)auVoice({w:'p25',f:auMtof(c[j%3]+12*(1+(j>2))),at:j*.018,d:.1,v:.022,lp:4500,pan,must:1})}
  if(me&&f>.85)SFX.thump(.7);
  if(f>.85){auVoice({w:'noise',d:.07,v:.05*k,hp:3000,pan,must:me});auVoice({w:'tri',f:auMtof(81),f2:auMtof(69),gl:.3,d:.35,v:.04*k,pan,must:me,rv:me?.35:0,ec:me?.15:0})}
 },
 radial(x,s,f=.5){ // pulse blast (radial): low swell + ring
  const k=s===0?1:.5,pan=auPanX(x);
  auVoice({w:'sine',f:120,f2:40,d:.3,v:.16*k*(.7+.3*f),must:s===0});
  auVoice({w:'noise',a:.005,d:.35,v:.05*k,bp:300,bp2:2800,gl:.2,pan,rv:.3});
  auVoice({w:'p25',f:auMtof(57),f2:auMtof(69),gl:.08,d:.3,v:.04*k,lp:2400,ch:8,pan,rv:.25})
 },
 pulse(x,s){const pan=auPanX(x),k=s===0?1:.55;auVoice({w:'noise',a:.02,d:.2,v:.033*k,bp:500,bp2:2200,pan,rv:.15});auVoice({w:'tri',f:220,f2:440,gl:.08,d:.15,v:.065*k,pan});auVoice({w:'sine',f:90,f2:60,d:.12,v:.07*k})},
 goal(x,victim,last){
  const pan=auPanX(x);
  if(victim===0){ // you got scored on: falling minor third + crunch + sub drop, music dips
   auDuck(.25,.35,.9);SFX.thump(1);auMus.streak=0;auMus.ladder=0;
   [[64,0],[60,.11]].forEach(([m,at])=>{auVoice({w:'p50',f:auMtof(m),at,d:.22,v:.065,lp:1800,must:1});auVoice({w:'tri',f:auMtof(m-12),at,d:.25,v:.085,must:1})});
   auVoice({w:'noise',d:.32,v:.065,lp:2400,lp2:200,must:1});auVoice({w:'sine',f:80,f2:35,d:.3,v:.12,must:1})
  }else if(last===0){ // you scored on someone: a bright rising "coin" figure
   auDuck(.6,.2,.6);SFX.thump(.6);
   [[76,0,.1],[81,.06,.1],[88,.12,.32]].forEach(([m,at,d])=>auVoice({w:'p25',f:auMtof(m),at,d,v:.048,lp:4500,ch:6,pan:pan*.5,must:1,rv:.2,ec:at>.1?.25:0}));
   auVoice({w:'tri',f:auMtof(57),d:.25,v:.07,must:1});auClick(pan,.02,6000)
  }else{auDuck(.7,.1,.4);auVoice({w:'p25',f:auMtof(76),f2:auMtof(69),gl:.09,d:.15,v:.035,lp:2600,pan});auVoice({w:'noise',d:.1,v:.022,lp:1400,pan})}
 },
 out(){auDuck(.5,.2,.6);auVoice({w:'p50',f:420,f2:60,gl:.45,d:.5,v:.042,lp:1200,must:1,rv:.25});auVoice({w:'tri',f:110,f2:40,d:.4,v:.065,must:1})},
 boom(x){const pan=auPanX(x);auDuck(.3,.2,.8);SFX.thump(1);auVoice({w:'noise',a:.002,d:.55,v:.12,lp:3200,lp2:160,gl:.5,pan,must:1,rv:.3});auVoice({w:'sine',f:120,f2:34,d:.4,v:.19,must:1});auVoice({w:'metal',d:.18,v:.028,lp:2500,pan,rate:.5})},
 phoenix(x){const pan=auPanX(x);[57,61,64,69,73,76].forEach((m,j)=>auVoice({w:'p25',f:auMtof(m+12),at:j*.06,d:.2,v:.04,lp:4000,ch:6,pan,must:1,rv:.3,ec:j===5?.3:0}));auVoice({w:'tri',f:110,f2:220,d:.6,v:.075,must:1})},
 roundStart(){auSay('ROUND '+auNum(room?.lv||1),{at:.55});[[69,0],[76,.12],[81,.24]].forEach(([m,at],j)=>auVoice({w:'p25',f:auMtof(m),at,d:j===2?.4:.12,v:.048,lp:3500,ch:6,must:1,rv:.2,ec:j===2?.25:0}));auVoice({w:'tri',f:auMtof(45),at:.24,d:.45,v:.085,must:1})},
 roundClear(){auDuck(.12,1.1,1.2);[[69,0],[73,.09],[76,.18],[81,.27],[85,.36]].forEach(([m,at],j)=>{auVoice({w:'p25',f:auMtof(m),at,d:j===4?.55:.14,v:.043,lp:3800,ch:6,must:1,rv:.25,ec:j===4?.3:0});if(j%2===0)auVoice({w:'tri',f:auMtof(m-24),at,d:.3,v:.065,must:1})});auVoice({w:'metal',at:.36,a:.02,d:.4,v:.008,hp:7000,must:1,rv:.4})},
 victory(){auMus.endT=auNow();auTheme('win');auSay('VICTORY',{at:.2,up:1});auDuck(0,2.6,1.5);[[69,0,.14],[73,.14,.14],[76,.28,.14],[81,.42,.3],[79,.75,.14],[81,.9,.8]].forEach(([m,at,d])=>{auVoice({w:'p25',f:auMtof(m),at,d,v:.046,lp:3800,ch:7,must:1,hold:d*.4,rv:.3,ec:at>.8?.3:0});auVoice({w:'tri',f:auMtof(m-24),at,d,v:.065,must:1})});auVoice({w:'metal',at:.9,a:.03,d:.6,v:.012,hp:6500,must:1,rv:.4})},
 defeat(){auMus.endT=auNow();auTheme('lose');auSay('GAME OVER',{at:.3});auDuck(0,2.2,1.5);[[64,0],[63,.25],[62,.5],[57,.75]].forEach(([m,at],j)=>{auVoice({w:'p50',f:auMtof(m),at,d:j===3?1:.22,v:.048,lp:1500,ch:j===3?9:0,must:1,rv:.3});auVoice({w:'tri',f:auMtof(m-24),at,d:j===3?1.1:.25,v:.075,must:1})})},
 fuse(f){ // sudden-death fuse tick: alternating tick/tock that gets slightly brighter and louder
  const hi=(auMus.ft=(auMus.ft|0)+1)%2,q=auClamp(f/10,0,1);
  auVoice({w:'p50',f:hi?1046:784,d:.05,v:.022+.028*q,lp:1800+2000*q,must:1,rv:.12});auVoice({w:'metal',d:.02,v:.01+.014*q,hp:4000,must:1})
 },
 thump(v=1){ // optional low "haptic" thump (Settings: Low thump)
  if(!AUD.opt.thump)return;auVoice({w:'sine',f:58,f2:31,gl:.16,a:.006,d:.24,v:.13*v,must:1,dep:0})
 },
 nearMiss(x){ // a ball skimmed the corner post of your goal: airy rising "phew" + a short filter dip in the score
  const pan=auPanX(x),c=auChordNow();
  auVoice({w:'noise',a:.04,d:.32,v:.07,bp:900,bp2:3200,gl:.3,q:1.4,pan,must:1,rv:.3,dep:0});
  auVoice({w:'p12',f:auMtof(c[2]+24),f2:auMtof(c[2]+12),gl:.2,at:.05,d:.24,v:.035,lp:3500,pan,must:1,ec:.2,dep:0});
  if(musLP){const t=ac.currentTime;musLP.frequency.cancelScheduledValues(t);musLP.frequency.setValueAtTime(musLP.frequency.value,t);musLP.frequency.linearRampToValueAtTime(1100,t+.05);musLP.frequency.setTargetAtTime((auMus.dip??1)<1?650:18000,t+.35,.25)}
 },
 whoosh(x,sp){ // Lethal League-style: a very fast ball rushing at your goal
  const pan=auPanX(x),q=auClamp((sp-1.3)/1.2,0,1);
  auVoice({w:'noise',a:.06,d:.28,v:.05+.05*q,bp:600+900*q,bp2:2600+1800*q,gl:.3,q:1.8,pan,dep:.1});
  auVoice({w:'p12',f:500+300*q,f2:240,gl:.3,a:.05,d:.28,v:.018+.014*q,lp:1800,pan,dep:.1})
 },
 streak(n){ // combo milestone: a chord-tone chime that climbs with the streak
  const c=auChordNow(),o=Math.min(2,Math.floor(n/10));
  [0,1,2].forEach(j=>auVoice({w:'p25',f:auMtof(c[j]+24+12*(o>1)),at:j*.05,d:.18+.08*j,v:.03,lp:4500,ch:6,must:1,rv:.25,ec:j===2?.25:0,dep:0}))
 },
 uiTick(v=.5){auVoice({w:'p12',f:auMtof(84+Math.round(v*7)),d:.03,v:.012,lp:4000,must:1,out:uiBus})},
 motif(b){ // biome preview motif in the biome's own instrument
  const B=BIOME_AU[b]||auBiomeAu();B.motif.forEach((m,j)=>auInst(B.kit,'lead',m,j*.13,j===3?.5:.14,.05,uiBus,0))
 },
 generic(k,x){ // fallback for new events without a designed sound: a soft in-key blip chosen from the event name
  let h=0;for(const ch of String(k))h=(h*31+ch.charCodeAt(0))|0;const c=auChordNow(),m=c[Math.abs(h)%3]+24;
  auVoice({w:'p25',f:auMtof(m),d:.1,v:.026,lp:3800,ch:4,pan:auPanX(x),rv:.15});auVoice({w:'tri',f:auMtof(m-12),d:.08,v:.03,pan:auPanX(x)})
 },
 ui(kind){
  const n=(m,at,d,v=.045)=>auVoice({w:'p25',f:auMtof(m),at,d,v,lp:3800,ch:5,must:1,rv:.15,out:uiBus});
  mixer();if(kind==='go'){n(69,0,.1);n(76,.08,.25);auVoice({w:'tri',f:auMtof(45),d:.28,v:.065,must:1,out:uiBus})}
  else if(kind==='draft'){n(76,0,.12,.032);n(81,.1,.28,.032)}
  else if(kind==='pick'){n(81,0,.06);n(88,.06,.2)}
  else if(kind==='join'){n(72,0,.08,.04);n(79,.07,.15,.04)}
  else n(81,0,.05,.035)
 }
};
// Legacy entry point. Other files call sound() with fixed argument lists for specific moments; those are routed to
// the designed sounds above, anything else plays as a soft generic voice.
const outSeen=new Set(),dens={};
function sound(f,len=.08,end=f,type='sine',v=.04,pan=0){
 if(!ac||muted)return;
 const sig=f+'|'+len+'|'+end;
 if(sig==='240|0.4|900')return SFX.ui('go');
 if(sig==='330|0.3|990')return SFX.ui('draft');
 if(sig==='500|0.25|1100')return SFX.ui('pick');
 if(sig==='600|0.15|900')return SFX.ui('join');
 if(sig==='160|0.22|820')return SFX.shot(0,0,.6,1); // your bomb launch
 if(sig==='400|0.4|880')return SFX.roundStart();
 if(sig==='120|0.4|35'){ // elimination (seat isn't passed): work out who just went out
  const gone=room.P.map((p,i)=>i).filter(i=>room.P[i].lives<=0&&!outSeen.has(i));gone.forEach(i=>outSeen.add(i));
  const alive=room.P.filter(p=>!p.disabled&&p.lives>0).length;
  if(gone.includes(0))return SFX.defeat();             // you're out
  if(alive<=1&&room.P[0].lives>0)return SFX.victory(); // last one standing
  return SFX.out()}
 if(len===.18&&type==='square'&&v===.03){if(f===523){SFX.roundClear();auMus.quietTill=auNow()+1.6}return} // round-clear jingle
 if(sig==='300|0.6|1200')return; // phoenix: handled by the event
 if(len===.07&&end===360)return SFX.fuse(room.fuse);
 auVoice({w:type==='square'?'p25':type==='sawtooth'?'p12':type==='noise'?'noise':type==='sine'?'sine':'tri',f,f2:end!==f&&type!=='noise'?end:0,d:len,v:Math.min(v,.05),lp:type==='noise'?0:3500,bp:type==='noise'?f:0,pan})
}
let auLastHeld=0;
// Sounds for events added by other agents (see plus/features/EVENTS.md). key -> fn(x,s,e). Unknown kinds get SFX.generic.
const auPK=i=>typeof PU_KEYS!=='undefined'?PU_KEYS[i]:'',auBT=i=>typeof BT_KEYS!=='undefined'?BT_KEYS[i]:'';
const auNote=(m,at,d,v,o={})=>auVoice(Object.assign({w:'p25',f:auMtof(m),at,d,v,lp:4200,ch:5,must:1,rv:.2},o));
const AU_PG_SAY={sh:'SHIELD',fz:'FREEZE',mb:'MULTI BALL',bn:'BONUS',hp:'POWER UP'};
const EV_SFX={
 // PLUS fixes: 3D pulse (short dry whump that thins with its radius), ultimate blast (deep, wide, calm), item use, ultimate ready
 pulse(x,s,e){if(!auRate('rp',.08))return;const me=s===0,k=me?1:.45,pan=auPanX(x),r=e?.[4]||140,f=auClamp(e?.[5]??.7,.3,1);
  // snap, deep drop, body, then an airy ring that rolls off
  auVoice({w:'noise',a:.001,d:.03,v:.075*k,bp:2300,q:.8,pan,must:me});
  auVoice({w:'sine',f:240,f2:44,gl:.17,a:.002,d:.42,v:.2*k*(.6+.4*f),must:me});auVoice({w:'tri',f:330,f2:82,gl:.13,a:.002,d:.2,v:.085*k,lp:1500,pan,must:me});
  auVoice({w:'noise',a:.012,d:.4,v:.04*k,bp:900+r*3,bp2:240,gl:.36,q:.9,pan,rv:.4});
  if(me)[69,76,81].forEach((m,j)=>auVoice({w:'sine',f:auMtof(m),at:.05+j*.035,a:.006,d:.34-j*.05,v:.017*f,pan,rv:.6,ec:.18}))},
 ult(x,s,e){const me=s===0,pan=auPanX(x);auDuck(.3,.5,1.2);SFX.thump(1);
  // rise and slam, a warm shield chord that holds for as long as the shield does, then a soft power-down
  const L=Math.max(1.5,+cfg.ultDur||5),k=me?1:.35;
  auVoice({w:'noise',a:.16,d:.05,v:.05*k,bp:500,bp2:3800,gl:.2,pan,must:1});auVoice({w:'sine',f:160,f2:34,gl:.5,at:.17,a:.003,d:1,v:.22*k,must:1});auVoice({w:'noise',at:.17,a:.002,d:.7,v:.06*k,lp:3200,lp2:200,gl:.6,pan,must:1,rv:.6});
  [57,64,69,76,81].forEach((m,j)=>auNote(m,.17+j*.04,.8,.024*k,{w:'tri',rv:.5,ec:.2,pan}));
  [45,52,57,61].forEach((m,j)=>auVoice({w:j?'tri':'sine',f:auMtof(m),at:.3+j*.05,a:.5,hold:Math.max(.1,L-1.7),d:.8,v:(j?.017:.05)*k,ch:j?6:0,lp:1500,pan,rv:.35,must:1}));
  for(let t=1,j=0;t<L-.6;t+=.5,j++)auVoice({w:'sine',f:auMtof([81,88,85,93][j%4]),at:t,a:.01,d:.35,v:.011*k,pan,rv:.6,ec:.25,must:1});
  [76,69,64,57].forEach((m,j)=>auNote(m,L-.4+j*.09,.3,.02*k,{w:'tri',rv:.5,pan}));auVoice({w:'sine',f:190,f2:48,gl:.5,at:L-.4,d:.6,v:.07*k,must:1});
  if(me)auSay('ULTIMATE',{at:.45,pitch:96,force:1})},
 shb(x,s){if(!auRate('shb',.05))return;const v=s===0?1:.4,pan=auPanX(x);auVoice({w:'metal',d:.12,v:.012*v,hp:4200,pan,rv:.25});auVoice({w:'tri',f:auMtof(76),f2:auMtof(88),gl:.05,d:.08,v:.03*v,pan})},
 // map events: near, warning, start, end, roulette tick, tommy gun, volcano shot, hit, freeze, web
 mevp(){auVoice({w:'sine',f:46,f2:38,gl:1.2,a:.3,d:1.4,v:.1,must:1});auNote(57,.2,.5,.018,{w:'tri',rv:.5})},
 mevw(){auDuck(.3,1.2,1.4);[0,.5,1,1.5].forEach((at,j)=>auVoice({w:'p25',f:auMtof(j%2?64:69),at,a:.02,d:.42,v:.034,lp:2200,must:1,rv:.35}));auVoice({w:'sine',f:55,f2:40,gl:2,a:.1,d:2.2,v:.12,must:1});auSay(MEV.info(room).name,{at:1.1,pitch:100,force:1})},
 mevs(x,s){SFX.thump(1);auVoice({w:'noise',a:.02,d:1,v:.045,lp:2400,lp2:200,gl:.9,must:1,rv:.5});[57,64,69].forEach((m,j)=>auNote(m,j*.06,.6,.025,{w:'p25',lp:2400,rv:.4}));if(room.biome==='City')auSay(s===0?'YOU ARE THE MAFIA':'YOU ARE A COP',{at:.35,force:1})},
 meve(x,s,e){[e?.[4]?69:64,e?.[4]?76:60,e?.[4]?81:57].forEach((m,j)=>auNote(m,j*.11,.3,.028,{w:'tri',rv:.4,ec:.2}))},
 mevt(){if(auRate('mevt',.03))auVoice({w:'metal',d:.05,v:.014,hp:3000,must:1})},
 mevg(x,s){const v=s===0?1:.55,pan=auPanX(x);auVoice({w:'noise',d:.05,v:.07*v,bp:2600,bp2:900,gl:.05,pan,must:1});auVoice({w:'sine',f:170,f2:55,gl:.05,d:.09,v:.11*v,pan,must:1});auVoice({w:'metal',at:.09,d:.05,v:.005*v,hp:6000,pan})},
 mevv(){auVoice({w:'sine',f:90,f2:36,gl:.35,d:.4,v:.12});auVoice({w:'noise',d:.3,v:.03,lp:900,lp2:200,gl:.3,rv:.3})},
 mevh(x){const pan=auPanX(x);SFX.thump(.6);auVoice({w:'noise',d:.22,v:.05,bp:1400,bp2:300,gl:.2,pan,must:1});auNote(45,0,.2,.04,{w:'p25',lp:1200,pan})},
 mevf(x,s){const v=s===0?1:.4,pan=auPanX(x);[93,88,84,79,76].forEach((m,j)=>auVoice({w:'sine',f:auMtof(m),at:j*.045,d:.4,v:.03*v,must:1,rv:.5,pan}));if(s===0)auSay('FROZEN',{at:.2,force:1})},
 mevn(x){auVoice({w:'tri',f:auMtof(57),f2:auMtof(45),gl:.12,d:.14,v:.035,lp:1500,pan:auPanX(x)})},
 mevb(x){const pan=auPanX(x);[64,69,74].forEach((m,j)=>auVoice({w:'p12',f:auMtof(m),at:j*.03,d:.08,v:.02,lp:4000,pan}))},
 mevx(x,s){if(!auRate('mevx',.06))return;const pan=auPanX(x);auVoice({w:'sine',f:52,f2:240,gl:.16,a:.01,d:.3,v:.13,pan,must:1});auVoice({w:'noise',a:.04,d:.45,v:.035,bp:400,bp2:3600,gl:.3,pan,rv:.5});[81,88].forEach((m,j)=>auVoice({w:'sine',f:auMtof(m),f2:auMtof(m+7),gl:.3,at:.06+j*.05,d:.4,v:.014,pan,rv:.6,ec:.3}))},
 mevk(x){STORM.sfx.wave(x)},mevu(x){STORM.sfx.sling(x)},
 mevc(x){auVoice({w:'noise',a:.25,d:.6,v:.022,bp:900,bp2:4200,gl:.7,pan:auPanX(x),rv:.4})},
 use(x,s,e){const me=e?.[1]===0,v=me?1:.4,k=e?.[2];
  if(k==='bomb'){auVoice({w:'p25',f:auMtof(52),f2:auMtof(40),gl:.15,d:.18,v:.05*v,lp:1800,must:me});auVoice({w:'noise',d:.12,v:.02*v,bp:2500,must:me})}
  else{auNote(76,0,.08,.025*v,{w:'p12'});auNote(83,.06,.16,.022*v,{w:'p12',rv:.3})}},
 ultReady(){if(!ac||muted||!auRate('ultR',2))return;[69,76,81,88].forEach((m,j)=>auNote(m,j*.06,j===3?.5:.12,.028,{w:'tri',rv:.4,ec:.2}));auSay('ULTIMATE READY',{at:.35,up:1})},
 sw(x,s,e){const k=auBT(e?.[4]); // special wave announcement
  if(k==='gi'){auDuck(.3,.6,1);auVoice({w:'sine',f:55,f2:41,gl:1.2,a:.02,d:1.6,v:.12,must:1});auVoice({w:'metal',a:.01,d:1.4,v:.012,bp:420,q:4,rate:.3,must:1,rv:.5});auSay('BOSS WAVE',{at:.35,pitch:104,force:1})}
  else if(k==='au'){[81,85,88,93].forEach((m,j)=>auNote(m,j*.07,.25,.03,{rv:.35,ec:.2}));auSay('GOLD RUSH',{at:.35,up:1,force:1})}
  else{[57,60,64,67,72].forEach((m,j)=>auNote(m+12,j*.045,.12,.026,{w:'p12'}));auSay('SWARM',{at:.3,force:1})}},
 pu(x){const c=auChordNow(),pan=auPanX(x);[0,1].forEach(j=>auNote(c[j+1]+24,j*.08,.18,.02,{w:'p12',pan,rv:.35,ec:.15}))}, // pick-up appears
 pg(x,s,e){const k=auPK(e?.[4]),me=s===0,v=me?1:.45,pan=auPanX(x);if(me)auDuck(.6,.2,.5); // pick-up claimed
  if(k==='sh'){auVoice({w:'metal',d:.25,v:.012*v,hp:5000,must:1,rv:.4,pan});[76,83,88].forEach((m,j)=>auNote(m,j*.04,.3,.03*v,{pan}))}
  else if(k==='wd'){auVoice({w:'p25',f:auMtof(64),f2:auMtof(76),gl:.18,d:.25,v:.035*v,lp:3000,ch:6,must:1,pan,rv:.2})}
  else if(k==='sl'){auVoice({w:'tri',f:auMtof(76),f2:auMtof(64),gl:.5,d:.6,v:.05*v,must:1,pan,rv:.4});auVoice({w:'sine',f:auMtof(88),f2:auMtof(76),gl:.5,d:.5,v:.015*v,must:1,pan,rv:.4})}
  else if(k==='mb'){[0,.06,.12].forEach((at,j)=>auNote(72+j*4,at,.1,.03*v,{pan:pan+(j-1)*.3}))}
  else if(k==='fz'){[88,84,81,76].forEach((m,j)=>auVoice({w:'sine',f:auMtof(m),at:j*.07,d:.35,v:.03*v,must:1,rv:.4,pan}))}
  else if(k==='hp'){[69,73,76,81].forEach((m,j)=>auNote(m,j*.08,.28,.032*v,{w:'tri',pan}))}
  else if(k==='mg'){auVoice({w:'p12',f:auMtof(45),f2:auMtof(57),gl:.3,a:.1,d:.35,v:.04*v,lp:900,lp2:2400,must:1,pan,rv:.2})}
  else if(k==='bn'){EV_SFX.coin(x,s,[0,0,0,s,3])}
  else SFX.generic('pg'+k,x);
  if(me&&AU_PG_SAY[k])auSay(AU_PG_SAY[k],{at:.25,up:1})},
 tr(x,s,e){if(s!==0){auNote(84,0,.08,.012,{pan:auPanX(x)});return} // your trick-shot bonus: a bright ding, pitch by trick
  const code=e?.[4]|0,m=[76,79,81,84,88,86,84][code]||79;auNote(m,0,.12,.035);auNote(m+7,.08,.3,.03,{ec:.25});auClick(0,.012,7000)},
 cb(x,s,e){if(s!==0)return;const mu=e?.[4]||2;SFX.streak(mu*5);auSay(['','','NICE','GREAT','SUPERB','COMBO'][Math.min(5,mu)],{at:.15,up:1})},
 sp(x){const pan=auPanX(x);[-.3,0,.3].forEach((d,j)=>auVoice({w:'p12',f:auMtof(79+j*5),at:j*.03,d:.06,v:.02,lp:5000,pan:pan+d}))},
 ko(x,s,e){if(s!==0)return;auDuck(.4,.4,.8);[[57,0],[64,0],[69,0],[76,.12]].forEach(([m,at])=>auNote(m+12,at,.4,.028,{ec:.2}));auVoice({w:'sine',f:110,f2:40,d:.35,v:.12,must:1});SFX.thump(.8);auSay('KNOCK OUT',{at:.3,up:1,force:1})},
 ls(x,s){if(s!==0)return;auVoice({w:'tri',f:auMtof(45),f2:auMtof(52),gl:.8,a:.3,d:.9,v:.06,must:1,rv:.3});auSay('LAST STAND',{at:.3,pitch:110})},
 rsp(x){auVoice({w:'p12',f:auMtof(57),f2:auMtof(69),gl:.25,a:.05,d:.3,v:.015,lp:2500,pan:auPanX(x),rv:.3})},
 crown(x,s){const me=s===0;[[67,0],[72,.1],[76,.2],[79,.3]].forEach(([m,at],j)=>auNote(m,at,j===3?.45:.12,(me?.035:.018),{w:'p50',lp:2200,pan:auPanX(x)}));if(me)auSay('KING',{at:.5,up:1})},
 mend(x,s,e){const t=auNow();if(t-(auMus.endT||-9)<3)return;const P=room.P?.[0],win=e?.[3]===0||room.mode==='team'&&room.wt!=null&&room.wt===P?.team;win?SFX.victory():SFX.defeat()},
 coin(x,s,e){if(s!==0)return;const n=Math.min(4,e?.[4]||1);for(let j=0;j<Math.min(3,n);j++){auNote(83,j*.09,.05,.02,{w:'p50',lp:3500});auNote(88,j*.09+.045,.16,.02,{w:'p50',lp:3500})}},
 cfx(x,s,e){const k=e?.[4],me=s===0,v=me?1:.4,pan=auPanX(x);
  if(k==='crit')auVoice({w:'noise',d:.25,v:.03*v,bp:3500,bp2:900,gl:.25,pan,must:me});
  else if(k==='split')EV_SFX.sp(x);
  else if(k==='heal')[69,73,76].forEach((m,j)=>auNote(m,j*.07,.22,.026*v,{w:'tri',pan}));
  else if(k==='shield')auVoice({w:'metal',d:.3,v:.012*v,hp:5000,must:1,rv:.4,pan});
  else if(k==='echo')auVoice({w:'p25',f:auMtof(69),f2:auMtof(81),gl:.3,a:.25,d:.08,v:.025*v,lp:3000,must:1,pan,rv:.3});
  else if(k==='phoenix')SFX.phoenix(x);
  else if(k==='set'&&me){auDuck(.5,.4,.6);[[69,0],[73,.08],[76,.16],[81,.24],[85,.32]].forEach(([m,at])=>auNote(m,at,.3,.03,{ec:.2}))}
  else if(k==='evo'&&me){auDuck(.5,.5,.6);[57,64,69,76,81,88].forEach((m,j)=>auVoice({w:'sine',f:auMtof(m),at:j*.06,d:.5,v:.025,must:1,rv:.4}))}
  else if(k==='buy'&&me){EV_SFX.coin(x,0,[0,0,0,0,2]);auClick(0,.02,5000,.18)}
  else if(k==='skip'&&me)auVoice({w:'noise',a:.05,d:.2,v:.02,bp:800,bp2:2500,gl:.25,must:1})}
};
const AU_SKIP=new Set(['out','lv','rend']); // handled through sound() routes
// e = the whole engine event (p3 passes it): goal e[5] = last touch, wall e[4] = corner post, wave e[2] = count / e[3] = tilt angle, bl e[4] = charge
function arcadeImpact(k,x,s,e){
 if(!ac||muted)return;
 const post=k==='wall'&&!!e?.[4],
  gate={h:.035,wall:post?.06:.045,bump:.05,clack:.08,ld:.032,g:.05,bl:.04,mp:.06,boom:.08,phoenix:.3,wave:.15},
  key=k==='h'||k==='bl'||k==='mp'?k+s:post?'post':k;
 if(gate[k]&&!auRate(key,gate[k]))return;
 if(!gate[k]&&!EV_SFX[k]&&!auRate('ev'+k,.12))return;
 // density control: many impacts of one kind close together get progressively quieter (no noise soup)
 const t=auNow(),dk=post?'post':k,d=dens[dk]||(dens[dk]={n:0,t});d.n=d.n*Math.exp(-Math.max(0,t-d.t)/(k==='ld'?.25:.12))+1;d.t=t;AUD.gain=1/(k==='ld'?Math.sqrt(d.n):d.n);
 // depth: events with a world position sound further away when they happen on the far side of the arena
 auDep=k==='wave'||k==='lv'?0:typeof e?.[2]==='number'&&typeof x==='number'&&Math.abs(e[2])<2000?auDepY(e[2]):0;
 if(k==='h'&&s===0){auDep=0;auMus.streak++;auMus.best=Math.max(auMus.best,auMus.streak);const n=auMus.streak;
  if(n%5===0){SFX.streak(n);if(typeof PU_KEYS==='undefined'){const w={5:'NICE',10:'GREAT',15:'SUPERB'}[n]||(n%10===0?'COMBO':'');if(w)auSay(w,{at:.12,up:1})}}}
 auSpot=auEvSpot(k,x,s,e);if(!auSpot&&auFp())auDep=0;
 if(auSpot?.own&&(k==='h'||k==='g'||k==='shb'||k==='mevf'))auHull(k==='h'?.7:k==='g'?.7:.5);
 if(k==='h')SFX.hit(x,s);
 else if(k==='wall'&&e?.[4]===2){const pan=auPanX(x);auVoice({w:'noise',d:.02,v:.04,bp:4200,pan});[[1,.04],[2.76,.02],[5.4,.01]].forEach(([r,v])=>auVoice({w:'sine',f:820*r,d:.35,v,pan,rv:.35}))} // ice pillar
 else if(k==='wall'){SFX.wall(x,post,e?auSpeedAt(e[1],e[2]):1);if(post&&s===0&&room.P?.[0]?.lives>0&&auRate('phew',1.5))SFX.nearMiss(x)}
 else if(k==='bump')SFX.bump(x);
 else if(k==='clack')SFX.clack(x);
 else if(k==='ld')SFX.land(x);
 else if(k==='wave')SFX.wave(e?.[2]??room.waves?.[x]??1,e?.[3]??room.aim?.ang);
 else if(k==='g')SFX.goal(x,s,e?.[5]);
 else if(k==='boom')SFX.boom(x);
 else if(k==='phoenix')SFX.phoenix(x);
 else if(k==='bl'&&e?.[5]==='r'){} // radial: sound comes from the 'pulse' event
 else if(k==='bl'){const f=e?.[4]??.5;if(s===0&&!auLastHeld&&room.P[0]?.pulse){if(auRate('rp',.08))SFX.radial(x,s,f)}else SFX.shot(x,s,f,s===0?auLastHeld:1)}
 else if(k==='mp')SFX.pulse(x,s);
 else if(EV_SFX[k])EV_SFX[k](x,s,e);
 else if(!AU_SKIP.has(k))SFX.generic(k,x);
 AUD.gain=1;auDep=0;auSpot=null
}
// ---- continuous voices: magnet hum (all seats, quiet for others) + your charge riser; bowl wind-up ----
// hazard loops (RULES room.hz): dust devils swirl (wind), gravity wells throb (sub hum); panned and depth-scaled to their position
const auHz=new Map();
function auHazards(awake){
 const list=awake&&room.ph==='play'&&Array.isArray(room.hz)?room.hz:[],t=ac.currentTime,want=new Set();
 list.forEach((h,i)=>{if(h.k!=='dd'&&h.k!=='gw')return;const key=h.k+i;want.add(key);
  let v=auHz.get(key);
  if(!v){mixer();const g=ac.createGain(),pn=ac.createStereoPanner?ac.createStereoPanner():ac.createGain(),nodes=[];g.gain.value=0;g.connect(pn).connect(sfxBus);
   if(h.k==='dd'){const n=ac.createBufferSource();n.buffer=crackle;n.loop=true;const bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=2.5;bp.frequency.value=700;
    const l=ac.createOscillator(),ld=ac.createGain();l.frequency.value=.8;ld.gain.value=380;l.connect(ld).connect(bp.frequency);n.connect(bp).connect(g);nodes.push(n,l)}
   else{[41,43.5].forEach(f=>{const o=ac.createOscillator();o.frequency.value=f;o.connect(g);nodes.push(o)})}
   nodes.forEach(n=>n.start(t));v={g,pn,nodes,k:h.k};auHz.set(key,v)}
  let hx=h.x,hy=h.y;try{[hx,hy]=Engine.hzPos(room,h)}catch(e){}
  if(auFp()){const e=auEar(hx,hy);v.pn.pan?.setTargetAtTime(e.pan,t,.04);v.g.gain.setTargetAtTime((h.k==='dd'?.035:.03)*e.g,t,.1);return}
  const dep=auDepY(hy);if(v.pn.pan)v.pn.pan.setTargetAtTime(auPanX(hx)*1.2,t,.1);
  v.g.gain.setTargetAtTime((h.k==='dd'?.035:.03)*(1-.6*dep),t,.2)});
 for(const [key,v] of auHz)if(!want.has(key)){v.g.gain.setTargetAtTime(0,t,.15);v.nodes.forEach(n=>{try{n.stop(t+.6)}catch(e){}});auHz.delete(key)}
}
let auStepK=0,auBowlWi=-1;const auWhooshed=new Set();
function syncFields(){
 if(!ac)return;
 const t=auNow(),awake=playing&&!paused&&!muted&&!document.hidden&&!panel.open&&!$('draft')?.open;
 room.P.forEach((p,i)=>{if(p.lives>0)outSeen.delete(i)});
 const on=(p,i)=>awake&&p?.mag&&p.lives>0&&(i===0||!p.pulse);
 for(const [i,v] of fields){
  if(on(room.P[i],i)&&v.pulse===!!room.P[i].pulse&&(i===0||!!v.sp===auFp()))continue;
  if(v.sp)v.sp.end=t+.2;
  for(const g of v.gains){g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.03)}v.nodes.forEach(o=>o.stop(t+.2));fields.delete(i)
 }
 auHazards(awake);auCockpit(awake);
 if(!awake){auLastHeld=0;auStepK=0;return}
 mixer();
 // bowl wind-up: the last ~1.2 s before a wave, while it tilts toward its targets
 if(room.ph==='play'&&room.wi<room.waves.length&&room.spT>0&&room.spT<1.2&&auBowlWi!==room.wi+room.lv*100){auBowlWi=room.wi+room.lv*100;SFX.bowlCharge(room.spT,room.waves[room.wi],room.aim?.ang)}
 // speed whoosh: a very fast ball rushing at your goal (once per ball per approach); the cockpit's air voices replace it in first person
 if(room.ph==='play'&&room.P[0]?.lives>0&&!(auCk&&auCk.live)){const A=room.c.A,base=room.c.base?.(room.lv)||500;
  for(const b of room.balls){if(b.z>0||b.cap>=0||b.last===0||b.vy<=0)continue;const sp=Math.hypot(b.vx,b.vy)/base;
   if(sp>1.45&&b.y>A-300&&b.y<A-80&&Math.abs(b.x)<A&&!auWhooshed.has(b.id)&&auRate('whoosh',.25)){auWhooshed.add(b.id);SFX.whoosh(b.x,sp)}}
  if(auWhooshed.size>64)auWhooshed.clear();
  for(const id of auWhooshed){const b=room.balls.find(o=>o.id===id);if(!b||b.vy<0)auWhooshed.delete(id)}}
 room.P.forEach((p,i)=>{
  if(!on(p,i))return;
  const me=i===0;if(!me&&i>3)return; // only a few distant hums at once
  let v=fields.get(i);
  if(!v){
   const amp=ac.createGain(),a=ac.createOscillator(),b=ac.createOscillator(),lfo=ac.createOscillator(),depth=ac.createGain(),lp=ac.createBiquadFilter(),
    pan=me?0:-.6*Math.sin(i*2*Math.PI/room.P.length);
   a.setPeriodicWave(WV.p25);b.type='triangle';lp.type='lowpass';lp.Q.value=2;lp.frequency.value=300;
   amp.gain.value=0;a.connect(lp);b.connect(lp);const q=me||!auFp()?null:Engine.toW(room.c,i,p.u,room.c.PY),sp=q&&auAt(q[0],q[1]);lp.connect(amp).connect(sp?auSpotIn(sp,1e9):spatial(pan));
   depth.gain.value=0;lfo.frequency.value=5;lfo.connect(depth).connect(amp.gain);
   v={sp,amp,lp,depth,lfo,nodes:[a,b,lfo],osc:[a,b],gains:[amp],pulse:!!p.pulse};
   if(me){ // charge riser: detuned 12.5% pulse pair sweeping up an octave across the charge, low-passed, sent to the room
    const r1=ac.createOscillator(),r2=ac.createOscillator(),rlp=ac.createBiquadFilter(),rg=ac.createGain(),rs=ac.createGain();
    r1.setPeriodicWave(WV.p12);r2.setPeriodicWave(WV.p12);r2.detune.value=9;rlp.type='lowpass';rlp.Q.value=4;rlp.frequency.value=500;rg.gain.value=0;rs.gain.value=.25;
    r1.connect(rlp);r2.connect(rlp);rlp.connect(rg).connect(sfxBus);rg.connect(rs).connect(rvIn);
    v.riser={o:[r1,r2],lp:rlp,g:rg};v.nodes.push(r1,r2);v.gains.push(rg);
    auStepK=0;auVoice({w:'tri',f:auMtof(45),f2:auMtof(57),gl:.12,d:.16,v:.055,must:1})
   }
   fields.set(i,v);v.nodes.forEach(o=>o.start(t))
  }
  const held=room.balls.filter(b=>b.cap===i).length,q=auClamp(p.ch/charge(p),0,1),full=q>=1,
   base=auMtof((p.pulse?33:45)+[0,3,5,7,10,12][Math.min(5,held)])*(1+q*.12),lvl=(me?.03:.009)*(.7+.3*q);
  if(v.sp)[v.sp.x,v.sp.y]=Engine.toW(room.c,i,p.u,room.c.PY);
  v.osc[0].frequency.setTargetAtTime(base,t,.03);v.osc[1].frequency.setTargetAtTime(base*1.5,t,.03);
  v.lp.frequency.setTargetAtTime(350+q*1200+held*120,t,.05);
  v.lfo.frequency.setTargetAtTime(full?9:4+held*1.4+q*3,t,.1);v.depth.gain.setTargetAtTime(lvl*(full?.5:.3),t,.05);
  v.amp.gain.setTargetAtTime(lvl,t,.04);
  if(me){
   const r=v.riser,rf=auMtof(p.pulse?45:57)*Math.pow(2,q);
   r.o.forEach(o=>o.frequency.setTargetAtTime(rf,t,.04));r.lp.frequency.setTargetAtTime(500+2600*q,t,.05);
   r.g.gain.setTargetAtTime(q>.02?(full?.012:.008+.016*q):0,t,.06);
   const k=Math.min(6,Math.floor(q*6+1e-6));
   if(k>auStepK){if(k>=6)SFX.fullCharge(p.pulse);else if(k>=1)SFX.chargeStep(k,p.pulse);auStepK=k}
   if(q<.02)auStepK=0;
   if(!p.pulse&&held>auLastHeld)SFX.catch(held);auLastHeld=held
  }
 });
 if(!room.P[0]?.mag)auStepK=0
}
function updateMute(){
 if(!ac)return;mixer();auSetBuses();
 if(muted){auMus.next=0}syncFields()
}
function musicVolume(v){ // 0..1; 0 = music off. Persists.
 if(v!=null){AUD.musicVol=auClamp(+v,0,1);AUD.musicOn=AUD.musicVol>0;AUD.vol.music=AUD.musicVol;localStorage.setItem('swarmMusicVol',AUD.musicVol||1);localStorage.setItem('swarmMusic',AUD.musicOn?'1':'0');auSave()}
 auSetMusic(.1);
 return AUD.musicOn?AUD.musicVol:0
}
// ---- player audio settings (for the UI agent; auBuildSettings renders them) ----
const AUDIO_BUSES=[['master','Master'],['music','Music'],['sfx','Effects'],['ui','Interface'],['voice','Announcer'],['amb','Ambience']];
const AUDIO_SETTINGS=AUDIO_BUSES.map(([key,label])=>({key,label,type:'range'})).concat([
 {key:'voice',label:'Announcer voice',type:'toggle',opt:1},{key:'amb',label:'Biome ambience',type:'toggle',opt:1},
 {key:'stems',label:'Adaptive music layers',type:'toggle',opt:1},{key:'uiSfx',label:'Menu sounds',type:'toggle',opt:1},
 {key:'cabin',label:'Cockpit air and engine (first person)',type:'toggle',opt:1},{key:'cue',label:'Soft miss tone (first person)',type:'toggle',opt:1},
 {key:'thump',label:'Low thump (haptic feel)',type:'toggle',opt:1},{key:'mono',label:'Mono audio',type:'toggle',opt:1}]);
function audioVolume(bus,v){ // bus: master|music|sfx|ui|voice|amb ; v 0..1 ; returns the current value
 if(bus==='music')return musicVolume(v);
 if(!(bus in AUD.vol))return 0;
 if(v!=null){AUD.vol[bus]=auClamp(+v,0,1);auSave();auSetBuses()}
 return AUD.vol[bus]
}
function audioOption(key,v){ // key: voice|amb|stems|uiSfx|cabin|cue|thump|mono ; returns the current value
 if(!(key in AUD.opt))return false;
 if(v!=null){AUD.opt[key]=!!v;auSave();if(key==='mono')auRoute();if(key==='amb')auAmbLevel();if(key==='thump'&&v&&ac)SFX.thump(1)}
 return AUD.opt[key]
}
// ---- adaptive chiptune score ---------------------------------------------------------------
// Two songs rotate by round (odd rounds "A", even rounds "B"); each is a 16-bar A/B form with drum fills at phrase ends.
// The menu alternates the two songs in their calm form. Sudden death switches (on the next beat) to its own track "SD".
// level 0 menu / lobby / between rounds: bass in long notes, slow arpeggio, soft triangle melody with room reverb, no drums
// level 1 early waves: groove bass, 8th arpeggio, kick + hats; melody (soft) only in the B section
// level 2 later waves / rounds: + snare, crash on sections, faster arpeggio, chorused pulse lead with echo
// level 3 sudden death: E/F phrygian pedal, 16th bass + hats, four-on-the-floor, siren pad; snare and fills as the fuse burns
const SONGS={
 A:{bpm:104,bass:[[0,0],[2,0],[4,12],[6,0],[8,7],[10,0],[12,12],[14,7]],arp:[[0,1,2,3],[3,2,1,0]],arpW:'p12',
  kick:[0,8],kick2:[0,8,10],hat1:[2,6,10,14],sec:[
  {prog:['Am','F','C','G','F','G','Em','Am'],mel:[[[0,76,4],[4,72,2],[6,74,2],[8,76,4],[12,79,2],[14,76,2]],[[0,77,4],[4,76,2],[6,72,2],[8,69,6],[14,72,2]],
   [[0,72,2],[2,74,2],[4,76,4],[8,79,4],[12,76,4]],[[0,74,6],[6,71,2],[8,74,4],[12,79,4]],[[0,77,3],[3,76,3],[6,74,2],[8,72,4],[12,69,4]],
   [[0,71,2],[2,74,2],[4,79,4],[8,77,2],[10,76,2],[12,74,4]],[[0,71,4],[4,76,4],[8,74,2],[10,72,2],[12,71,4]],[[0,69,8],[8,72,2],[10,71,2],[12,69,4]]]},
  {prog:['Dm','Am','F','E','Dm','Am','E','Am'],mel:[[[0,74,4],[4,77,4],[8,81,6],[14,79,2]],[[0,76,6],[6,72,2],[8,76,4],[12,74,4]],
   [[0,72,4],[4,77,4],[8,76,2],[10,74,2],[12,72,4]],[[0,71,6],[6,68,2],[8,71,4],[12,76,4]],[[0,77,4],[4,74,2],[6,77,2],[8,81,4],[12,84,4]],
   [[0,81,4],[4,79,2],[6,76,2],[8,72,4],[12,76,4]],[[0,74,4],[4,71,4],[8,68,4],[12,71,4]],[[0,69,10],[12,64,2],[14,67,2]]]}]},
 B:{bpm:112,bass:[[0,0],[3,12],[6,0],[8,7],[10,0],[11,12],[14,10]],arp:[[0,2,1,3,2,1,3,2],[3,1,2,0,1,2,0,1]],arpW:'p25',
  kick:[0,6,10],kick2:[0,6,8,10],hat1:[0,2,4,6,8,10,12,14],sec:[
  {prog:['Dm','C','Bb','C','Dm','C','Bb','A'],mel:[[[0,74,3],[3,77,3],[6,81,2],[8,79,2],[10,77,2],[12,76,4]],[[0,76,3],[3,72,3],[6,76,2],[8,79,8]],
   [[0,77,3],[3,74,3],[6,70,2],[8,74,4],[12,77,4]],[[0,76,6],[6,79,2],[8,76,4],[12,72,4]],[[0,74,3],[3,77,3],[6,81,2],[8,84,4],[12,81,4]],
   [[0,79,3],[3,76,3],[6,72,2],[8,76,4],[12,79,4]],[[0,77,4],[4,74,4],[8,70,4],[12,74,4]],[[0,73,8],[8,76,4],[12,69,4]]]},
  {prog:['Bb','F','C','Dm','Bb','F','A','A'],mel:[[[0,70,2],[2,74,2],[4,77,4],[8,82,4],[12,81,4]],[[0,81,4],[4,77,4],[8,72,4],[12,77,4]],
   [[0,79,2],[2,76,2],[4,72,4],[8,76,2],[10,79,2],[12,84,4]],[[0,81,6],[6,77,2],[8,74,8]],[[0,74,2],[2,77,2],[4,82,4],[8,81,2],[10,79,2],[12,77,4]],
   [[0,77,4],[4,81,4],[8,84,4],[12,81,4]],[[0,81,4],[4,79,2],[6,76,2],[8,73,4],[12,76,4]],[[0,69,8],[8,73,4],[12,76,4]]]}]},
 // ---- PLUS biome songs ----
 // Jungle "Canopy": A minor pentatonic over a tresillo bass, marimba arpeggio, log drums and shakers
 J:{bpm:100,bass:[[0,0],[3,7],[6,12],[8,0],[11,7],[14,12]],arp:[[0,1,2,3,2,1,0,2],[3,2,0,1,3,1,2,0]],arpW:'p12',
  kick:[0,6,10],kick2:[0,3,6,10],hat1:[2,6,10,14],sec:[
  {prog:['Am','G','F','G','Am','G','F','E'],mel:[[[0,76,2],[2,79,2],[4,81,4],[10,79,2],[12,76,4]],[[0,74,2],[2,76,2],[4,74,2],[6,72,2],[8,74,8]],
   [[0,72,2],[2,74,2],[4,76,4],[8,72,2],[10,69,2],[12,72,4]],[[0,74,6],[6,76,2],[8,79,4],[12,74,4]],[[0,76,2],[2,79,2],[4,81,2],[6,84,2],[8,81,4],[12,79,4]],
   [[0,76,4],[4,74,2],[6,76,2],[8,79,8]],[[0,77,4],[4,76,2],[6,74,2],[8,72,4],[12,74,4]],[[0,71,6],[6,68,2],[8,69,8]]]},
  {prog:['F','C','G','Am','F','C','E','Am'],mel:[[[0,72,4],[4,77,4],[8,81,6],[14,79,2]],[[0,79,4],[4,76,4],[8,72,8]],
   [[0,74,2],[2,79,2],[4,83,4],[8,81,2],[10,79,2],[12,74,4]],[[0,76,8],[8,72,4],[12,69,4]],[[0,77,2],[2,81,2],[4,84,4],[8,81,4],[12,77,4]],
   [[0,79,4],[4,76,2],[6,79,2],[8,84,4],[12,79,4]],[[0,80,4],[4,76,4],[8,74,2],[10,71,2],[12,68,4]],[[0,69,10],[12,72,2],[14,76,2]]]}]},
 // Desert "Mirage": A phrygian-dominant, oud plucks, doumbek dum/tek (maqsum-like), finger zills
 D:{bpm:94,bass:[[0,0],[3,0],[6,7],[8,0],[10,7],[12,12]],arp:[[0,1,2,1,0,1,2,3],[3,2,1,2,0,2,1,2]],arpW:'p25',
  kick:[0,6,8],kick2:[0,6,8,14],hat1:[3,10,12],snr:[3,10,12],sec:[
  {prog:['A','A','Bb','A','Dm','Bb','A','A'],mel:[[[0,76,4],[4,77,2],[6,76,2],[8,73,4],[12,74,2],[14,73,2]],[[0,70,4],[4,69,12]],
   [[0,74,2],[2,76,2],[4,77,4],[8,76,2],[10,74,2],[12,73,4]],[[0,76,8],[8,73,2],[10,74,2],[12,76,4]],[[0,81,4],[4,79,2],[6,77,2],[8,76,4],[12,77,4]],
   [[0,74,4],[4,73,2],[6,74,2],[8,70,8]],[[0,73,2],[2,74,2],[4,76,2],[6,77,2],[8,76,4],[12,73,4]],[[0,69,12],[12,70,2],[14,73,2]]]},
  {prog:['Dm','Dm','Gm','A','Bb','Gm','A','A'],mel:[[[0,74,4],[4,77,4],[8,81,4],[12,82,4]],[[0,81,6],[6,77,2],[8,74,8]],
   [[0,79,4],[4,82,4],[8,79,2],[10,77,2],[12,74,4]],[[0,76,6],[6,73,2],[8,76,4],[12,81,4]],[[0,82,4],[4,81,2],[6,79,2],[8,77,4],[12,74,4]],
   [[0,79,4],[4,77,2],[6,74,2],[8,70,4],[12,74,4]],[[0,73,4],[4,76,4],[8,79,2],[10,77,2],[12,76,4]],[[0,81,8],[8,77,2],[10,76,2],[12,73,4]]]}]},
 // Glacier "Aurora": slow F lydian, glass bells, soft kick and brushes
 G:{bpm:84,bass:[[0,0],[6,7],[8,12],[12,7]],arp:[[0,2,1,3],[3,1,2,0]],arpW:'p12',
  kick:[0],kick2:[0,10],hat1:[4,12],sec:[
  {prog:['F','C','Am','G','F','C','Dm','G'],mel:[[[0,77,6],[6,79,2],[8,81,8]],[[0,79,4],[4,76,4],[8,72,8]],
   [[0,76,4],[4,81,4],[8,84,6],[14,83,2]],[[0,83,8],[8,79,4],[12,74,4]],[[0,77,4],[4,81,2],[6,83,2],[8,84,8]],
   [[0,79,6],[6,76,2],[8,72,4],[12,76,4]],[[0,77,4],[4,74,4],[8,69,4],[12,74,4]],[[0,71,8],[8,74,4],[12,79,4]]]},
  {prog:['Dm','Am','F','C','Dm','Am','Bb','C'],mel:[[[0,74,4],[4,77,4],[8,81,4],[12,77,4]],[[0,76,8],[8,72,4],[12,76,4]],
   [[0,77,4],[4,81,4],[8,84,4],[12,83,4]],[[0,79,12],[12,76,4]],[[0,81,4],[4,77,4],[8,74,4],[12,77,4]],
   [[0,76,6],[6,79,2],[8,84,8]],[[0,82,4],[4,77,4],[8,74,4],[12,70,4]],[[0,72,12],[12,76,4]]]}]},
 // Volcano "Magma": E phrygian, heavy pedal bass with a flat-two growl, oud/doumbek kit
 V:{bpm:108,bass:[[0,0],[2,0],[3,12],[6,0],[8,0],[10,1],[11,0],[14,7]],arp:[[0,1,2,1,3,1,2,1],[0,2,1,2,3,2,1,2]],arpW:'p25',
  kick:[0,8,11],kick2:[0,3,8,11],hat1:[4,12],sec:[
  {prog:['Em','Em','F','Em','Am','G','F','E'],mel:[[[0,76,3],[3,79,3],[6,77,2],[8,76,4],[12,74,2],[14,76,2]],[[0,71,4],[4,72,2],[6,71,2],[8,64,8]],
   [[0,77,3],[3,76,3],[6,72,2],[8,77,4],[12,81,4]],[[0,79,6],[6,77,2],[8,76,8]],[[0,81,3],[3,84,3],[6,83,2],[8,81,4],[12,76,4]],
   [[0,79,4],[4,74,4],[8,71,4],[12,74,4]],[[0,77,4],[4,76,2],[6,74,2],[8,72,4],[12,71,4]],[[0,68,4],[4,71,4],[8,76,8]]]},
  {prog:['Am','F','C','E','Am','F','Dm','E'],mel:[[[0,81,4],[4,84,4],[8,83,4],[12,81,4]],[[0,77,6],[6,76,2],[8,72,8]],
   [[0,79,3],[3,76,3],[6,72,2],[8,79,4],[12,84,4]],[[0,83,8],[8,80,4],[12,76,4]],[[0,81,2],[2,83,2],[4,84,4],[8,88,4],[12,84,4]],
   [[0,81,4],[4,77,4],[8,72,4],[12,77,4]],[[0,74,4],[4,77,4],[8,81,2],[10,79,2],[12,77,4]],[[0,76,8],[8,71,4],[12,68,4]]]}]},
 SD:{bpm:120,prog:['E5','E5','F5','E5','E5','E5','F5','G5']}
};
// ---- biomes: song pair, instrument kit, reverb room (len s, decay, brightness), ambience bed, wall/landing material, preview motif ----
const BIOME_AU={
 Space:{song:'A',song2:'B',kit:'space',ir:[2.2,1.9,.6],amb:'space',mat:'metal',motif:[69,76,81,88]},
 Jungle:{song:'J',song2:'A',kit:'wood',ir:[1,3.6,.78],amb:'jungle',mat:'wood',motif:[69,72,76,79]},
 Desert:{song:'D',song2:'B',kit:'hand',ir:[.8,4.4,.75],amb:'desert',mat:'stone',motif:[69,70,73,76]},
 Glacier:{song:'G',song2:'A',kit:'glass',ir:[2.8,1.3,.88],amb:'glacier',mat:'ice',motif:[77,81,83,88]},
 // VISUALS' new biomes
 Volcano:{song:'V',song2:'D',kit:'hand',ir:[1.5,2.6,.5],amb:'volcano',mat:'stone',motif:[64,65,71,76]},
 Reef:{song:'J',song2:'G',kit:'steel',ir:[1.2,3,.8],amb:'reef',mat:'wood',motif:[72,76,79,84]},
 City:{song:'B',song2:'V',kit:'space',ir:[1.6,2.4,.6],amb:'city',mat:'metal',motif:[74,77,81,86]},
 Moon:{song:'G',song2:'A',kit:'glass',ir:[3.2,1.1,.7],amb:'moon',mat:'metal',motif:[69,76,83,88]}};
const AU_KIND=['Jungle','Space','Desert','Glacier','Volcano','Reef','City','Moon']; // PALETTES[k].kind -> nearest audio biome (new biomes from VISUALS)
function auBiomeKey(){try{return typeof themeKey==='function'?themeKey():'Space'}catch(e){return 'Space'}}
function auBiomeAu(k=auBiomeKey()){
 if(BIOME_AU[k])return BIOME_AU[k];
 const P=typeof PALETTES!=='undefined'?PALETTES[k]:null;
 return BIOME_AU[P?.audio]||BIOME_AU[AU_KIND[P?.kind]]||BIOME_AU.Space
}
function auBiomeApply(first){
 const k=auBiomeKey(),B=auBiomeAu(k),was=auMus.biome;auMus.biome=k;auMus.kit=B.kit;
 if(auConv)try{auConv.buffer=auIR(...B.ir)}catch(e){}
 auAmbStart(B.amb);
 if(!first&&was&&was!==k){auMus.switchNow=1;if(!playing&&AUD.opt.uiSfx)SFX.motif(k)}
}
const auStep=()=>60/SONGS[auMus.song].bpm/4;
function musicLevel(){
 if(auMus.force&&!playing)return auMus.force.song==='SD'?3:2;
 if(!playing||room.ph!=='play'||$('draft')?.open)return 0;
 if(room.fuse>0)return 3;
 return room.wi>=4||room.lv>=3?2:1
}
function auMv(o){o.out=o.out||musBus;o.must=1;auVoice(o)}
// one note in a biome instrument. role: arp | lead
function auInst(kit,role,m,at,dur,v,out=musBus,ec=0){
 const f=auMtof(m),V=x=>auVoice(Object.assign({at,must:1,out},x));
 if(kit==='wood'){V({w:'sine',f,a:.002,d:Math.min(dur,.4)+.08,v:v*1.25,rv:.12,ec});V({w:'sine',f:f*4,a:.001,d:.035,v:v*.28});return}
 if(kit==='hand'){if(role==='lead'&&dur>.3)V({w:'tri',f,a:.04,d:dur,hold:dur*.4,v:v*1.5,ch:5,rv:.25,ec}); // ney flute on long notes
  else V({w:'p25',f:f*1.012,f2:f,gl:.04,a:.002,d:Math.min(dur,.5)+.05,v,lp:2400,lp2:700,ec,rv:.08});return}         // oud pluck
 if(kit==='steel'){V({w:'sine',f,a:.002,d:Math.min(dur,.5)+.12,v:v*1.1,rv:.15,ec});V({w:'sine',f:f*2.01,a:.002,d:.14,v:v*.35});V({w:'sine',f:f*3.03,a:.001,d:.05,v:v*.12});return} // steel pan
 if(kit==='glass'){V({w:'sine',f,a:.002,d:dur+.35,v:v*1.15,rv:.3,ec});V({w:'sine',f:f*3.01,a:.001,d:.25,v:v*.2,rv:.3});return}
 V({w:role==='arp'?'p12':'p25',f,a:.006,d:dur,v,lp:3200,ch:role==='lead'?7:0,ec,rv:.12})
}
function auDrum(kind,at,v=1,out){
 const K=auMus.kit==='steel'?'wood':auMus.kit,M=o=>auMv(Object.assign(o,{at,out}));
 if(K==='wood'){ // log drum, bongo, shaker
  if(kind==='k')M({w:'sine',f:120,f2:72,gl:.06,d:.16,v:.18*v});
  else if(kind==='s'){M({w:'tri',f:420,f2:330,gl:.04,d:.07,v:.06*v});M({w:'noise',d:.025,v:.02*v,bp:2600})}
  else if(kind==='h')M({w:'noise',a:.008,d:.03,v:.011*v,hp:6500});
  else if(kind==='o')M({w:'noise',a:.015,d:.07,v:.011*v,hp:6000});
  else if(kind==='c')M({w:'noise',a:.08,d:.6,v:.01*v,hp:4500,rv:.3});
  return}
 if(K==='hand'){ // doumbek dum / tek, finger zills
  if(kind==='k'){M({w:'sine',f:105,f2:58,gl:.1,d:.2,v:.19*v});M({w:'noise',d:.04,v:.025*v,lp:400})}
  else if(kind==='s'){M({w:'noise',d:.045,v:.045*v,bp:3200,q:1.5});M({w:'metal',d:.02,v:.008*v,hp:5000})}
  else if(kind==='h')M({w:'noise',d:.02,v:.016*v,bp:2200,q:1.2});
  else if(kind==='o'||kind==='c')M({w:'metal',a:.002,d:kind==='c'?.5:.22,v:.007*v,hp:7000,rv:.3});
  return}
 if(K==='glass'){ // soft kick, brushes, tiny bell ticks
  if(kind==='k')M({w:'sine',f:120,f2:48,gl:.09,a:.004,d:.2,v:.13*v});
  else if(kind==='s')M({w:'noise',a:.02,d:.15,v:.028*v,lp:4200,rv:.15});
  else if(kind==='h')M({w:'sine',f:5274,d:.03,v:.0055*v});
  else if(kind==='o')M({w:'sine',f:4186,d:.1,v:.006*v,rv:.2});
  else if(kind==='c')M({w:'noise',a:.05,d:1.1,v:.01*v,hp:6000,rv:.5});
  return}
 if(kind==='k')M({w:'sine',f:150,f2:45,gl:.08,d:.13,v:.2*v});
 else if(kind==='s'){M({w:'noise',d:.12,v:.055*v,bp:1900,q:.8,rv:.18});M({w:'tri',f:190,f2:120,at,d:.06,v:.045*v})}
 else if(kind==='h')M({w:'metal',d:.03,v:.013*v,hp:6500});
 else if(kind==='o')M({w:'metal',d:.09,v:.011*v,hp:6000});
 else if(kind==='c'){M({w:'noise',d:.7,v:.016*v,hp:5000,rv:.3});M({w:'metal',d:.5,v:.008*v,hp:7000})}
}
function auTom(s,at){auMv({w:'tri',f:[220,185,155,130][s-12],f2:[110,92,78,65][s-12],at,d:.12,v:.09})}
function musicStep(t,step,bar){
 const L=auMus.level,s=step,q=auStep(),at=Math.max(0,t-auNow()),fz=room.fuse||0,K=auMus.kit;
 // danger stem: on your last life a soft heartbeat sits under the score
 if(AUD.opt.stems&&playing&&L>=1&&room.P?.[0]?.lives===1){if(s===0)auMv({w:'sine',f:72,f2:44,gl:.1,at,d:.14,v:.1});if(s===3)auMv({w:'sine',f:66,f2:42,gl:.1,at,d:.12,v:.06})}
 if(auMus.song==='SD'){ // ---- sudden death track ----
  const ch=CHORDS[SONGS.SD.prog[bar%8]],root=ch[0]-12;auMus.chord='Am';
  auMv({w:'tri',f:auMtof(root+(s%4===2?12:0)),at,a:.003,d:q*.9,v:.16});
  if(s%2===0||fz>5)auMv({w:'p12',f:auMtof(ch[[0,2,1,2][s%4]]+12),at,d:q*.9,v:.022,lp:1400+fz*200});
  if(s===0&&bar%2===0)auMv({w:'p25',f:auMtof(ch[0]+24),f2:auMtof(ch[0]+25),gl:q*30,at,a:.3,d:q*30,hold:q*12,v:.018,lp:2200,ch:9,rv:.35,ec:.2});
  const fill=fz>6&&bar%4===3&&s>=12;
  if(s%4===0)auDrum('k',at);
  if(fill){auTom(s,at);if(s>=14)auDrum('s',at,.8)}
  else{if(fz>3&&(s===4||s===12))auDrum('s',at);auDrum('h',at,s%4===2?1.2:.7+.04*fz)}
  return
 }
 const S=SONGS[auMus.song],secB=Math.floor(bar/8)%2===1,sec=S.sec[secB?1:0],b=bar%8,ch=CHORDS[sec.prog[b]],root=ch[0]-12;
 auMus.chord=sec.prog[b];
 const fill=L>=1&&b===7&&s>=12,st=AUD.opt.stems&&playing&&L>=1?auMus.streak:0,crowd=AUD.opt.stems&&playing&&L>=1&&(room.balls?.length||0)>=10;
 // bass (triangle, mono)
 if(L===0){if(s===0||s===8)auMv({w:'tri',f:auMtof(root),at,a:.02,d:q*7.5,hold:q*3,v:.15})}
 else for(const [st0,iv] of S.bass)if(st0===s&&!(L===1&&iv===10))auMv({w:'tri',f:auMtof(root+(L===1&&st0%4?0:iv)),at,a:.004,d:q*(auMus.song==='B'?1.3:1.7),hold:q*.5,v:.16});
 // arpeggio (streak 12+ opens its filter; a crowded field doubles it)
 const tones=ch.map(m=>m+12).concat(ch[0]+24),pat=S.arp[secB?1:0],cut=1400+Math.min(room.lv||1,10)*130+(st>=12?900:0);
 const every=L===0?4:crowd?1:L===1?2:auMus.song==='B'?2:1;
 if(s%every===0){const m=tones[pat[(s/every)%pat.length]];
  if(K==='space')auMv({w:S.arpW,f:auMtof(m),at,d:q*(L===0?3:1.3),v:L===0?.04:.034,lp:cut,ec:auMus.song==='B'?.3:.08,rv:L===0?.2:.05});
  else auInst(K,'arp',m,at,q*(L===0?3:1.3),L===0?.036:.03,musBus,auMus.song==='B'?.25:.08)}
 if(L===2&&auMus.song==='B'&&s%4===3)auMv({w:'p12',f:auMtof(tones[3]+12),at,d:q*.6,v:.014,lp:cut,ec:.25});
 // melody
 const playMel=L===0?Math.floor(bar/16)%2===0:L===1?secB||st>=8:true;
 if(playMel)for(const [st0,m,len] of sec.mel[b])if(st0===s){
  if(L===2){if(K==='space')auMv({w:'p25',f:auMtof(m),at,a:.006,d:q*len*.9,hold:q*len*.4,v:.04,lp:2600,ch:7,ec:.2,rv:.15});else auInst(K,'lead',m,at,q*len*.9,.042,musBus,.2)}
  else auMv({w:'tri',f:auMtof(m),at,a:.01,d:q*len*.95,hold:q*len*.3,v:.065,rv:.3,ec:L===1?.12:0});
  if(st>=8)auMv({w:'p12',f:auMtof(m+12),at:at+.01,d:q*len*.7,v:.012,lp:3000,rv:.2}) // streak stem: octave harmony
 }
 // drums
 if(L>=1){
  if(st>=4&&s%2===1)auDrum('h',at,.4); // streak stem: offbeat shaker / hats
  if(L===2&&b===0&&s===0&&bar>0)auDrum('c',at);
  if((L===2?S.kick2:S.kick).includes(s))auDrum('k',at);
  if(fill){auTom(s,at);if(L===2&&s>=14)auDrum('s',at,.7);return}
  if(L===2&&(S.snr||[4,12]).includes(s))auDrum('s',at);
  if(L===2&&auMus.song==='B'&&s===15)auDrum('s',at,.35);
  if(L===1?S.hat1.includes(s):auMus.song==='B'?true:s%2===0)auDrum(L===2&&s%4===2?'o':'h',at,s%4===2?1:.7)
 }
}
function auPickSong(L){
 if(auMus.force&&!playing)return auMus.force.song;
 if(L===3)return 'SD';
 const B=auBiomeAu();
 if(L===0)return auMus.menuLoops%2?B.song2:B.song;
 return (room.lv||1)%2?B.song:B.song2
}
function auSwitch(song){
 if(song!==auMus.song){auMus.song=song;auMus.bar=0;if(ecL){const d=60/SONGS[song].bpm*.75;ecL.delayTime.setTargetAtTime(d,ac.currentTime,.05);ecR.delayTime.setTargetAtTime(d,ac.currentTime,.05)}}
}
// ---- victory / defeat themes: backing band in the biome kit under the fanfare (plays even with music off) ----
function auTheme(kind){
 if(!ac)return;mixer();const K=auMus.kit,o=sfxBus;auMus.quietTill=auNow()+(kind==='win'?4.4:3.6);
 const bass=(m,at,d,v=.1)=>auVoice({w:'tri',f:auMtof(m),at,a:.005,d,hold:d*.4,v,must:1,out:o});
 const dr=(k,at,v)=>{auDrum(k,at,v,o)};
 if(kind==='win'){
  [[45,0],[50,.45],[52,.9],[45,1.35]].forEach(([m,at],j)=>{bass(m,at,j===3?1.4:.4);dr('k',at,.8);if(j)dr('s',at+.225,.6)});dr('c',1.35,1);
  [69,73,76,81,85].forEach((m,j)=>auInst(K,'arp',m,1.8+j*.11,.3,.03,o,.15));
  [57,61,64,69].forEach((m,j)=>auInst(K,'lead',m+12,2.45,1.6,.022,o,.2));bass(45,2.45,1.8,.09)
 }else{
  [[45,0],[44,.6],[43,1.2],[38,1.8]].forEach(([m,at],j)=>bass(m,at,j===3?1.6:.55,.08));dr('k',0,.6);dr('k',1.8,.5);
  [76,72,69,64].forEach((m,j)=>auInst(K,'lead',m,1.9+j*.28,j===3?1.2:.3,.026,o,.2))
 }
}
// ---- biome ambience beds (own bus, quieter during play) ----
const auAmb={kind:'',out:null,nodes:[],next:0,lv:-1};
function auAmbLevel(){
 if(!ambBus)return;const v=AUD.opt.amb&&!muted?AUD.vol.amb*(playing&&!paused?.55:1)*(document.hidden?0:1):0;
 if(Math.abs(v-auAmb.lv)<.001)return;auAmb.lv=v;ambBus.gain.setTargetAtTime(v,ac.currentTime,.4)
}
function auAmbStart(kind){
 if(!ac||!ambBus||kind===auAmb.kind)return;
 const t=ac.currentTime,sr=ac.sampleRate;
 if(auAmb.out){const g=auAmb.out;g.gain.setTargetAtTime(0,t,.5);auAmb.nodes.forEach(n=>{try{n.stop(t+3)}catch(e){}})}
 auAmb.kind=kind;auAmb.nodes=[];auAmb.next=t+2;
 if(!WV.long){WV.long=ac.createBuffer(1,Math.ceil(sr*4),sr);const d=WV.long.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=2*Math.random()-1}
 const out=auAmb.out=ac.createGain();out.gain.value=0;out.gain.setTargetAtTime(1,t,.8);out.connect(ambBus);
 const N=()=>{const s=ac.createBufferSource();s.buffer=WV.long;s.loop=true;auAmb.nodes.push(s);return s},
  O=(type,f)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;auAmb.nodes.push(o);return o},
  F=(type,f,q=.7)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b},
  Gn=v=>{const g=ac.createGain();g.gain.value=v;return g},
  lfo=(f,depth,param)=>{const o=O('sine',f),g=Gn(depth);o.connect(g).connect(param)};
 if(kind==='space'){ // cosmic hum + deep rumble
  const hum=Gn(.007);O('sine',55).connect(hum);O('sine',82.7).connect(hum);lfo(.06,.003,hum.gain);hum.connect(out);
  N().connect(F('lowpass',170)).connect(Gn(.04)).connect(out)}
 else if(kind==='jungle'){ // two cicada layers (tremolo-gated narrow noise) + humid low air
  [[5200,23,.04],[3600,17,.025]].forEach(([f,tr,v])=>{const g=Gn(.5),env=Gn(v);N().connect(F('bandpass',f,9)).connect(g).connect(env).connect(out);lfo(tr,.5,g.gain);lfo(.13+tr/200,v*.8,env.gain)});
  N().connect(F('lowpass',300)).connect(Gn(.08)).connect(out)}
 else if(kind==='desert'){ // shifting wind
  const bp=F('bandpass',450,.9),g=Gn(.055);N().connect(bp).connect(g).connect(out);lfo(.05,250,bp.frequency);lfo(.08,.035,g.gain)}
 else if(kind==='glacier'){ // whistling wind + low cold air
  const bp=F('bandpass',1300,14),g=Gn(.08);N().connect(bp).connect(g).connect(out);lfo(.07,350,bp.frequency);lfo(.11,.05,g.gain);
  N().connect(F('lowpass',350)).connect(Gn(.035)).connect(out)}
 else if(kind==='volcano'){ // deep lava rumble that breathes
  const g=Gn(.09);N().connect(F('lowpass',110,1.2)).connect(g).connect(out);lfo(.09,.05,g.gain)}
 else if(kind==='reef'){ // surf: slow swells of soft noise
  const g=Gn(.03),lp=F('lowpass',800);N().connect(lp).connect(g).connect(out);lfo(.11,.028,g.gain);lfo(.11,350,lp.frequency)}
 else if(kind==='city'){ // distant traffic hum far below
  N().connect(F('bandpass',260,.8)).connect(Gn(.03)).connect(out);const h=Gn(.004);O('sine',60).connect(h);h.connect(out)}
 else if(kind==='moon'){ // thin airless hum
  const h=Gn(.004);O('sine',110).connect(h);O('sine',164.8).connect(h);lfo(.04,.002,h.gain);h.connect(out)}
 auAmb.nodes.forEach(n=>n.start(t))
}
function auAmbTick(){ // occasional events in the bed: blips, birds, frogs, gusts, creaks, tinkles
 if(!auAmb.out||!AUD.opt.amb||auAmb.lv<=0)return;const t=ac.currentTime;if(t<auAmb.next)return;
 const V=o=>auVoice(Object.assign({must:1,out:auAmb.out,pan:auRnd(-.7,.7)},o)),k=auAmb.kind;let gap=6;
 if(k==='space'){const f=auRnd(1700,2600);V({w:'sine',f,d:.06,v:.009,rv:.6});V({w:'sine',f:f*1.5,at:.12,d:.08,v:.007,rv:.6});gap=auRnd(5,10)}
 else if(k==='jungle'){if(Math.random()<.7){const f=auRnd(2200,3200),n=2+(Math.random()*3|0),pan=auRnd(-.8,.8);for(let j=0;j<n;j++)V({w:'sine',f,f2:f*1.35,gl:.05,at:j*.11,d:.07,v:.009,pan,rv:.25})}
  else{const pan=auRnd(-.8,.8);for(let j=0;j<3;j++)V({w:'tri',f:auRnd(120,140),at:j*.13,d:.05,v:.02,lp:600,pan})}gap=auRnd(2.5,6)}
 else if(k==='desert'){V({w:'noise',a:1.2,d:1.6,v:.035,bp:600,bp2:1500,gl:2.6,q:1.2});gap=auRnd(7,13)}
 else if(k==='glacier'){if(Math.random()<.5)V({w:'metal',a:.25,d:.5,v:.01,bp:380,bp2:260,gl:.7,q:6,rate:.12});
  else{const pan=auRnd(-.8,.8);for(let j=0;j<2+(Math.random()*2|0);j++)V({w:'sine',f:auRnd(3000,5200),at:j*.09,d:.2,v:.005,pan,rv:.6})}gap=auRnd(4,9)}
 else if(k==='volcano'){if(Math.random()<.75){const pan=auRnd(-.8,.8);for(let j=0;j<1+(Math.random()*3|0);j++)V({w:'sine',f:auRnd(160,240),f2:auRnd(500,700),gl:.05,at:j*auRnd(.08,.2),d:.06,v:.014,pan,lp:900})} // lava blups
  else V({w:'noise',a:.6,d:2,v:.05,lp:220,lp2:90,gl:2.4});gap=auRnd(3,7)} // distant eruption
 else if(k==='reef'){const pan=auRnd(-.8,.8);[0,.28].forEach((at,j)=>V({w:'tri',f:j?1500:1300,f2:j?1050:1600,gl:.18,at,d:.22,v:.008,lp:2500,pan,rv:.3}));gap=auRnd(5,11)} // gulls
 else if(k==='city'){const pan=auRnd(-.8,.8),f=auRnd(300,360);V({w:'p25',f,d:.35,hold:.2,v:.006,lp:1100,pan,rv:.4});V({w:'p25',f:f*1.26,d:.35,hold:.2,v:.005,lp:1100,pan,rv:.4});gap=auRnd(8,16)} // far horn
 else if(k==='moon'){const f=auRnd(1400,2000);V({w:'noise',d:.08,v:.006,bp:2500,q:2});V({w:'sine',f,at:.08,d:.05,v:.007,rv:.6});V({w:'sine',f:f*1.2,at:.2,d:.05,v:.006,rv:.6});gap=auRnd(6,12)}
 auAmb.next=t+gap
}
// ---- chiptune announcer: a tiny formant synthesiser (saw source -> 3 formant band-passes, noise for consonants) ----
const AU_V={a:[730,1090,2440],ae:[660,1720,2410],e:[530,1840,2480],i:[300,2250,3000],ih:[400,1900,2550],o:[570,840,2410],u:[320,900,2250],uh:[620,1200,2400],er:[490,1350,1690],
 r:[420,1300,1600,.5],l:[380,1000,2600,.55],w:[320,700,2200,.45],y:[280,2200,3000,.5],n:[280,1600,2500,.35],m:[280,1100,2300,.35]};
const AU_STOP={p:[0,900],t:[0,4200],k:[0,2000],b:[1,800],d:[1,3000],g:[1,1800]};
const AU_FRIC={s:[0,6000,.55],sh:[0,2800,.45],f:[0,2200,.22],th:[0,3500,.18],h:[0,1500,.2],v:[1,2500,.15],z:[1,5500,.35]};
const AU_WORDS={ROUND:'r a:90 u:110 n d:40',ONE:'w uh:130 n:90',TWO:'t u:200',THREE:'th r i:200',FOUR:'f o:160 er:90',FIVE:'f a:120 i:100 v',
 SIX:'s ih:110 k s',SEVEN:'s e:110 v e:60 n',EIGHT:'e:130 i:80 t',NINE:'n a:130 i:100 n',TEN:'t e:150 n',GO:'g o:160 u:130',
 SUDDEN:'s uh:100 d ih:70 n',DEATH:'d e:160 th:130',WAVE:'w e:120 i:60 v',VICTORY:'v ih:80 k t o:90 r i:150',GAME:'g e:130 i:60 m:90',
 OVER:'o:130 u:50 v er:130',OVERDRIVE:'o:120 v er:110 d r a:120 i:90 v',BROKEN:'b r o:170 k uh:60 n',DEFENDED:'d ih:60 f e:130 n d e:60 d',NICE:'n a:130 i:80 s:130',GREAT:'g r e:140 i:60 t',COMBO:'k o:90 m b o:110 u:90',SUPERB:'s u:90 p er:160 b',
 LAST:'l ae:150 s t',BALL:'b o:150 l:110',OUT:'a:110 u:110 t',READY:'r e:90 d i:150',SWARM:'s w o:140 r m:110',BOSS:'b o:170 s:120',
 FINAL:'f a:90 i:60 n uh:50 l:90',BONUS:'b o:90 u:40 n uh:60 s',SHIELD:'sh i:160 l d',FAST:'f ae:150 s t',SLOW:'s l o:140 u:100',DOUBLE:'d uh:110 b uh:40 l:90',POWER:'p a:100 u:60 w er:130',UP:'uh:120 p',GOLD:'g o:150 u:40 l d',RUSH:'r uh:140 sh:140',KNOCK:'n o:130 k',STAND:'s t ae:150 n d',KING:'k ih:150 n:100',FREEZE:'f r i:200 z:120',MULTI:'m uh:90 l t i:120'};
const auNum=n=>['','ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE','TEN'][n]||'';
function auSay(text,o={}){
 if(!ac||muted||!AUD.opt.voice||ac.state!=='running'&&!(ac instanceof OfflineAudioContext))return;
 mixer();if(!o.force&&!auRate('say',.7))return;
 const toks=[];String(text).toUpperCase().split(/\s+/).forEach((w,i)=>{const d=AU_WORDS[w];if(!d)return;if(toks.length)toks.push(['_',.06]);
  d.split(' ').forEach(x=>{const [ph,ms]=x.split(':');const def=AU_V[ph]?(AU_V[ph][3]?.07:.11):AU_STOP[ph]?.07:.1;toks.push([ph,(ms?+ms/1000:def)*(o.rate||1)])})});
 if(!toks.length)return;
 const t0=auNow()+(o.at||0),A=(o.v||.16),f0=o.pitch||124,total=toks.reduce((a,b)=>a+b[1],0),end=t0+total;
 const src=ac.createOscillator();src.setPeriodicWave(WV.saw);
 src.frequency.setValueAtTime(f0*(o.up?.98:1.08),t0);
 if(o.up){src.frequency.linearRampToValueAtTime(f0*1.2,t0+total*.45);src.frequency.linearRampToValueAtTime(f0*.9,end)}else src.frequency.linearRampToValueAtTime(f0*.8,end);
 const vib=ac.createOscillator(),vd=ac.createGain();vib.frequency.value=5.5;vd.gain.value=f0*.015;vib.connect(vd).connect(src.frequency);
 const vox=ac.createGain(),post=ac.createBiquadFilter(),outG=ac.createGain();vox.gain.value=0;post.type='lowpass';post.frequency.value=5200;outG.gain.value=A;
 const fl=[0,1,2].map(j=>{const b=ac.createBiquadFilter(),g=ac.createGain();b.type='bandpass';b.Q.value=[7,11,15][j];b.frequency.value=AU_V.a[j];g.gain.value=[1,.55,.28][j]*[1.6,2.4,3.2][j];src.connect(b).connect(g).connect(vox);return b});
 const nz=ac.createBufferSource();nz.buffer=crackle;nz.loop=true;const nbp=ac.createBiquadFilter(),ng=ac.createGain();nbp.type='bandpass';nbp.Q.value=1.2;ng.gain.value=0;nz.connect(nbp).connect(ng).connect(post);
 vox.connect(post).connect(outG).connect(voxBus);
 let t=t0;const V=(v,tc=.012)=>vox.gain.setTargetAtTime(v,t,tc),Nz=(v,tc=.01)=>ng.gain.setTargetAtTime(v,t,tc);
 for(const [ph,d] of toks){
  if(ph==='_'){V(0,.01);Nz(0)}
  else if(AU_V[ph]){const F=AU_V[ph];fl.forEach((b,j)=>b.frequency.setTargetAtTime(F[j],t,.018));V(F[3]??1);Nz(0)}
  else if(AU_STOP[ph]){const [vc,bf]=AU_STOP[ph],c=d*.6;V(vc?.12:0,.006);Nz(0,.005);nbp.frequency.setValueAtTime(bf,t+c);ng.gain.setTargetAtTime(.9,t+c,.002);ng.gain.setTargetAtTime(0,t+c+.016,.008)}
  else if(AU_FRIC[ph]){const [vc,bf,a]=AU_FRIC[ph];nbp.frequency.setTargetAtTime(bf,t,.005);Nz(a*1.6);V(vc?.3:0)}
  t+=d
 }
 vox.gain.setTargetAtTime(0,end,.02);ng.gain.setTargetAtTime(0,end,.01);
 for(const n of [src,vib,nz]){n.start(t0);n.stop(end+.3)}
 auDuck(.45,Math.max(0,total+(o.at||0)-.1),.5)
}
// ---- jukebox / sound test (Settings renders these; any UI can call auJukebox / auSoundTest) ----
const AUDIO_JUKEBOX=[{id:'A',name:'Orbit',biome:'Space'},{id:'B',name:'Nebula Run',biome:'Space'},{id:'J',name:'Canopy',biome:'Jungle'},
 {id:'D',name:'Mirage',biome:'Desert'},{id:'G',name:'Aurora',biome:'Glacier'},{id:'V',name:'Magma',biome:'Volcano'},{id:'L',song:'J',name:'Lagoon',biome:'Reef'},{id:'SD',name:'Last Ball',biome:null},{id:'win',name:'Victory theme'},{id:'lose',name:'Game over theme'}];
function auJukebox(id){ // id from AUDIO_JUKEBOX, or null to stop and return to the menu music
 if(!ac){try{ac=new AudioContext()}catch(e){return}}ac.resume?.();mixer();
 if(id==='win'||id==='lose'){auMus.force=null;return id==='win'?SFX.victory():SFX.defeat()}
 const j=AUDIO_JUKEBOX.find(x=>x.id===id);
 auMus.force=j?{song:j.song||j.id,kit:BIOME_AU[j.biome||auMus.biome]?.kit||auBiomeAu().kit}:null;auMus.switchNow=1;auMus.quietTill=0;
 if(auMus.force)auMus.kit=auMus.force.kit;else auMus.kit=auBiomeAu().kit;
 return auMus.force
}
const AUDIO_SFX_TEST=[['Pulse',()=>EV_SFX.pulse(0,0,['pulse',0,0,0,140,1])],['Ultimate',()=>EV_SFX.ult(0,0,['ult',0,0,0,300])],['Event warning',()=>EV_SFX.mevw()],['Tommy gun',()=>[0,.12,.24].forEach(t=>setTimeout(()=>EV_SFX.mevg(0,0),t*1000))],['Ultimate ready',()=>{hits.delete('ultR');EV_SFX.ultReady()}],['Bomb launch',()=>EV_SFX.use(0,0,['use',0,'bomb'])],['Boss wave',()=>EV_SFX.sw(0,-1,[0,0,0,-1,typeof BT_KEYS!=='undefined'?BT_KEYS.indexOf('gi'):-1])],['Gold rush',()=>EV_SFX.sw(0,-1,[0,0,0,-1,typeof BT_KEYS!=='undefined'?BT_KEYS.indexOf('au'):-1])],
 ['Pick-up appears',()=>EV_SFX.pu(100)],['Shield pick-up',()=>EV_SFX.pg(0,0,[0,0,0,0,typeof PU_KEYS!=='undefined'?PU_KEYS.indexOf('sh'):0])],['Freeze pick-up',()=>EV_SFX.pg(0,0,[0,0,0,0,typeof PU_KEYS!=='undefined'?PU_KEYS.indexOf('fz'):0])],
 ['Trick shot',()=>EV_SFX.tr(0,0,[0,0,0,0,1])],['Combo x3',()=>EV_SFX.cb(0,0,[0,0,0,0,3])],['Knockout',()=>EV_SFX.ko(0,0)],['Crown',()=>EV_SFX.crown(0,0)],['Coins',()=>EV_SFX.coin(0,0,[0,0,0,0,3])],
 ['Card evolution',()=>EV_SFX.cfx(0,0,[0,0,0,0,'evo'])],['Ice pillar',()=>arcadeImpact('wall',100,-1,['wall',100,0,-1,2])],['Paddle hit',()=>SFX.hit(0,0)],['Wall clunk',()=>SFX.wall(-200,false,1)],['Corner post',()=>SFX.wall(250,true,1.3)],
 ['Bowl pour (12)',()=>{SFX.bowlCharge(1.2,12,1.57);AUD.off+=1.2;SFX.wave(12,1.57);AUD.off-=1.2}],['Landing',()=>SFX.land(0)],['Magnet catch',()=>SFX.catch(3)],
 ['Full charge',()=>SFX.fullCharge()],['Aimed shot',()=>SFX.shot(0,0,1,3)],['Pulse blast',()=>SFX.radial(0,0,1)],['Goal for you',()=>SFX.goal(0,2,0)],
 ['Goal against you',()=>SFX.goal(0,0,3)],['Near miss',()=>SFX.nearMiss(200)],['Speed whoosh',()=>SFX.whoosh(-100,2.2)],['Combo chime',()=>SFX.streak(10)],
 ['Explosion',()=>SFX.boom(0)],['Phoenix',()=>SFX.phoenix(0)],['Round start',()=>SFX.roundStart()],['Round clear',()=>SFX.roundClear()],
 ['Fuse tick',()=>SFX.fuse(8)],['Biome motif',()=>SFX.motif(auBiomeKey())],['Announcer: sudden death',()=>auSay('SUDDEN DEATH',{force:1})],
 ['Announcer: combo',()=>auSay('COMBO',{force:1,up:1})],['Low thump',()=>{const o=AUD.opt.thump;AUD.opt.thump=true;SFX.thump(1);AUD.opt.thump=o}]];
function auSoundTest(name){if(!ac){try{ac=new AudioContext()}catch(e){return}}ac.resume?.();mixer();const e=AUDIO_SFX_TEST.find(x=>x[0]===name)||AUDIO_SFX_TEST[name|0];if(e){hits.clear();e[1]()}}
// ---- settings section: auBuildSettings(el) renders every audio control into el (keyboard + touch friendly) ----
let auSetEl=null;
function auBuildSettings(el){
 if(!el)return;auSetEl=el;
 if(!document.getElementById('auCss')){const st=document.createElement('style');st.id='auCss';st.textContent=
  '.au{display:flex;flex-direction:column;gap:6px;padding:4px 0 12px;border-bottom:1px solid var(--line,#ffffff17)}.au h3{margin:8px 0 2px;font-size:11px;letter-spacing:.068em;color:var(--mute,#8a8ea1);font-weight:600}'+
  '.au .aur{display:block}.au .aur .row{display:flex;justify-content:space-between}.au .aur input{width:100%}'+
  '.au .tg{display:grid;grid-template-columns:1fr 1fr;gap:6px}.au button{min-height:44px;border:1px solid var(--line2,#ffffff30);border-radius:var(--r1);padding:6px 10px;text-align:left;display:flex;justify-content:space-between;gap:8px;align-items:center}'+
  '.au button[aria-pressed=true] b{color:var(--acc,#f0b44c)}.au button b{font-weight:600}.au button:focus-visible,.au select:focus-visible,.au input:focus-visible{outline:2px solid var(--acc,#f0b44c);outline-offset:2px}'+
  '.au .jb{display:flex;gap:6px}.au select{flex:1;min-height:44px;background:#0b0d15;color:var(--ink,#ece7da);border:1px solid var(--line2,#ffffff30);border-radius:var(--r1);font:inherit;padding:0 8px}.au .jb button{justify-content:center;min-width:72px}';
  document.head.appendChild(st)}
 el.classList.add('au');
 el.innerHTML='<h3>AUDIO MIX</h3>'+AUDIO_BUSES.map(([k,l])=>'<label class="aur"><div class="row">'+l+'<output></output></div><input type="range" min="0" max="100" step="5" data-bus="'+k+'" aria-label="'+l+' volume"></label>').join('')+
  '<h3>AUDIO OPTIONS</h3><div class="tg">'+AUDIO_SETTINGS.filter(o=>o.opt).map(o=>'<button type="button" data-opt="'+o.key+'" aria-pressed="false">'+o.label+'<b></b></button>').join('')+'</div>'+
  '<h3>JUKEBOX</h3><div class="jb"><select aria-label="Song" data-jb>'+AUDIO_JUKEBOX.map(j=>'<option value="'+j.id+'">'+j.name+(j.biome?' · '+j.biome:'')+'</option>').join('')+'</select><button type="button" data-jbplay>Play</button><button type="button" data-jbstop>Stop</button></div>'+
  '<h3>SOUND TEST</h3><div class="jb"><select aria-label="Sound" data-st>'+AUDIO_SFX_TEST.map((x,i)=>'<option value="'+i+'">'+x[0]+'</option>').join('')+'</select><button type="button" data-stplay>Play</button></div>';
 el.querySelectorAll('[data-bus]').forEach(r=>r.oninput=()=>{audioVolume(r.dataset.bus,r.value/100);auSyncSettings();if(typeof syncMusic==='function'&&r.dataset.bus==='music')try{syncMusic()}catch(e){}});
 el.querySelectorAll('[data-opt]').forEach(b=>b.onclick=()=>{audioOption(b.dataset.opt,!audioOption(b.dataset.opt));auSyncSettings()});
 el.querySelector('[data-jbplay]').onclick=()=>auJukebox(el.querySelector('[data-jb]').value);
 el.querySelector('[data-jbstop]').onclick=()=>auJukebox(null);
 el.querySelector('[data-stplay]').onclick=()=>auSoundTest(+el.querySelector('[data-st]').value);
 auSyncSettings()
}
function auSyncSettings(){
 const el=auSetEl;if(!el||!el.isConnected)return;
 el.querySelectorAll('[data-bus]').forEach(r=>{const v=Math.round(audioVolume(r.dataset.bus)*100);if(document.activeElement!==r)r.value=v;r.previousElementSibling.lastChild.value=v?v+'%':'off'});
 el.querySelectorAll('[data-opt]').forEach(b=>{const v=audioOption(b.dataset.opt);b.setAttribute('aria-pressed',v);b.lastChild.textContent=v?'ON':'OFF'})
}
// Settings fallback: if the UI didn't provide <div id="audioOpts">, add one under the music row (and hide the old single slider).
addEventListener('load',()=>{setTimeout(()=>{
 let el=document.getElementById('audioOpts');
 if(!el){const row=document.getElementById('musicRow'),pane=row?.parentNode||document.getElementById('tunePane');if(!pane)return;el=document.createElement('div');el.id='audioOpts';
  row?row.after(el):pane.prepend(el);if(row)row.hidden=true}
 if(!el.childElementCount)auBuildSettings(el)},0)});
// interface sounds: soft ticks on hover / keyboard focus of menu controls and on slider moves (never during live play)
{const live=()=>playing&&!paused&&!panel?.open;
 const tick=(v)=>{if(!ac||ac.state!=='running'||muted||!AUD.opt.uiSfx||live()||!auRate('uitick',.05))return;mixer();SFX.uiTick(v)};
 addEventListener('pointerover',e=>{const b=e.target.closest?.('button,select,[role=button],summary');if(b&&!b.contains(e.relatedTarget))tick(.3)},true);
 addEventListener('focusin',e=>{if(e.target.matches?.('button,select,input,[role=button]'))tick(.5)},true);
 addEventListener('input',e=>{const r=e.target;if(r.type==='range')tick((r.value-r.min)/((r.max-r.min)||1))},true)}
function musicPump(){
 if(!ac||ac.state!=='running'||document.hidden){auMus.next=0;if(ambBus)auAmbLevel();return}
 mixer();
 if(auMus.biome!==auBiomeKey())auBiomeApply();
 if(playing&&auMus.force){auMus.force=null;auMus.kit=auBiomeAu().kit}
 auAmbLevel();auAmbTick();
 if(panel?.open&&auSetEl&&auRate('setsync',.5))auSyncSettings();
 const lv0=musicLevel();if(lv0===3&&auMus.lastWant!==3&&playing)auSay('SUDDEN DEATH',{force:1});auMus.lastWant=lv0;
 if(muted||!AUD.musicOn){auMus.next=0;return}
 const t=auNow(),horizon=t+.2;
 const dip=(paused||panel.open)&&!auMus.force?.35:1; // jukebox plays clear even inside Settings
 if(dip!==auMus.dip){auMus.dip=dip;auSetMusic(.2)}
 if(!auMus.next||auMus.next<t-.25){auMus.next=t+.06;auMus.step=0}
 while(auMus.next<horizon){
  const want=musicLevel();
  if(auMus.step===0){
   if(auMus.level===0&&want===0&&auMus.bar>0&&auMus.bar%16===0)auMus.menuLoops++;
   if(want!==auMus.level||(auPickSong(want)!==auMus.song&&(auMus.bar%8===0||auMus.switchNow))){auMus.level=want;auSwitch(auPickSong(want));auMus.switchNow=0}
  }else if(auMus.step%4===0&&((want===3)!==(auMus.level===3)||auMus.switchNow&&auPickSong(want)!==auMus.song)){auMus.level=want;auSwitch(auPickSong(want));auMus.switchNow=0;auMus.step=0}
  if(auMus.force&&!playing)auMus.kit=auMus.force.kit;
  if(auMus.next>=auMus.quietTill)musicStep(auMus.next,auMus.step,auMus.bar);
  auMus.next+=auStep();auMus.step=(auMus.step+1)%16;if(!auMus.step)auMus.bar++
 }
}
setInterval(musicPump,45);
// Start the audio clock on the first gesture so the menu has music too (the Play button does the same).
const auWake=()=>{try{ac??=new AudioContext();ac.resume?.()}catch(e){}};
addEventListener('pointerdown',auWake,{once:true,capture:true});addEventListener('keydown',auWake,{once:true,capture:true});
document.addEventListener('visibilitychange',()=>{syncFields();auAmbLevel()});
