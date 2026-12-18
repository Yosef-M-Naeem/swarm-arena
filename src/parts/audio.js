
// ===== AUDIO (owned by the sound pass) =====
// Swarm Arena sound: a small 8-bit "console" (pulse / triangle / noise voices) with soft envelopes,
// stereo position, per-sound rate limits and a voice cap, plus an adaptive chiptune score.
// Public API kept for the rest of the game: mixer(), sound(f,len,end,type,v,pan), arcadeImpact(k,x,s),
// syncFields(), updateMute(). Extra: musicVolume(v) (0..1, persisted; key N toggles music).
// ---- tuning knobs ----
const AUD={master:.8,sfx:1,music:.26, // overall / effects / music bus levels (music sits well under SFX)
 musicOn:localStorage.getItem('swarmMusic')!=='0',musicVol:+(localStorage.getItem('swarmMusicVol')??1),
 maxVoices:30,off:0,gain:1}; // off: time offset (used only by offline tests)
let mix,crackle,sfxBus,musBus,musDuck,WV={};const fields=new Map(),hits=new Map(),voiceEnds=[];
const auMtof=m=>440*Math.pow(2,(m-69)/12),auClamp=(v,a,b)=>Math.max(a,Math.min(b,v)),auNow=()=>ac.currentTime+AUD.off;
function mixer(){
 if(mix)return mix;
 // master chain: buses -> mute gain -> gentle top cut -> soft compressor/limiter -> out
 const comp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=10;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.22;
 const shelf=ac.createBiquadFilter();shelf.type='highshelf';shelf.frequency.value=4800;shelf.gain.value=-4;
 const top=ac.createBiquadFilter();top.type='lowpass';top.frequency.value=11000;top.Q.value=.5;
 mix=ac.createGain();mix.gain.value=muted?0:AUD.master;mix.connect(shelf).connect(top).connect(comp).connect(ac.destination);
 sfxBus=ac.createGain();sfxBus.gain.value=AUD.sfx;sfxBus.connect(mix);
 musDuck=ac.createGain();musDuck.connect(mix);
 musBus=ac.createGain();musBus.gain.value=AUD.musicOn?AUD.music*AUD.musicVol:0;musBus.connect(musDuck);
 // white noise + short 93-step "metal" noise (the NES short-mode LFSR flavour)
 const sr=ac.sampleRate;crackle=ac.createBuffer(1,Math.ceil(sr*.6),sr);
 const w=crackle.getChannelData(0);for(let i=0;i<w.length;i++)w[i]=2*Math.random()-1;
 WV.metal=ac.createBuffer(1,Math.ceil(sr*.25),sr);{const m=WV.metal.getChannelData(0);let r=1,hold=Math.round(sr/9000),v=1;for(let i=0;i<m.length;i++){if(i%hold===0){const b=((r>>0)^(r>>6))&1;r=(r>>1)|(b<<14);v=r&1?.8:-.8}m[i]=v}}
 // band-limited pulse waves (12.5 / 25 / 50 %) - softer than raw oscillator squares
 const pulse=d=>{const n=28,re=new Float32Array(n),im=new Float32Array(n);for(let k=1;k<n;k++)re[k]=2/(k*Math.PI)*Math.sin(k*Math.PI*d)*Math.pow(.93,k);return ac.createPeriodicWave(re,im)};
 WV.p12=pulse(.125);WV.p25=pulse(.25);WV.p50=pulse(.5);
 return mix
}
function spatial(pan){
 mixer();
 if(!ac.createStereoPanner||!pan)return sfxBus;
 const node=ac.createStereoPanner();node.pan.value=auClamp(pan,-.75,.75);node.connect(sfxBus);return node
}
function auBusy(){const t=auNow();while(voiceEnds.length&&voiceEnds[0]<t)voiceEnds.shift();return voiceEnds.length}
function auClaim(end){let i=voiceEnds.length;while(i&&voiceEnds[i-1]>end)i--;voiceEnds.splice(i,0,end)}
// One voice. o:{w:'p12'|'p25'|'p50'|'tri'|'sine'|'noise'|'metal', f, f2, gl (glide s), at (delay), a (attack), d (decay length),
//  v (peak), lp/hp/bp (filter Hz), q, pan, out (destination), vib}
function auVoice(o){
 if(!ac)return;mixer();
 const t=auNow()+(o.at||0),a=o.a??.004,d=o.d??.12,end=t+a+d,g=ac.createGain();
 if(!o.out&&!o.must&&auBusy()>=AUD.maxVoices)return;
 auClaim(end);
 let src,freqParam;
 if(o.w==='noise'||o.w==='metal'){src=ac.createBufferSource();src.buffer=o.w==='noise'?crackle:WV.metal;src.loop=true;if(o.rate)src.playbackRate.value=o.rate}
 else{src=ac.createOscillator();if(WV[o.w])src.setPeriodicWave(WV[o.w]);else src.type=o.w==='tri'?'triangle':o.w||'triangle';freqParam=src.frequency;
  freqParam.setValueAtTime(o.f,t);if(o.f2)freqParam.exponentialRampToValueAtTime(o.f2,t+(o.gl??d));if(o.det)src.detune.value=o.det}
 let head=src;
 const filt=(type,f,f2)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+(o.gl??d));b.Q.value=o.q??(type==='bandpass'?1.2:.7);head.connect(b);head=b};
 if(o.bp)filt('bandpass',o.bp,o.bp2);if(o.lp)filt('lowpass',o.lp,o.lp2);if(o.hp)filt('highpass',o.hp);
 g.gain.value=0;g.gain.setValueAtTime(0,t);const pv=o.v*(o.out?1:AUD.gain);g.gain.linearRampToValueAtTime(pv,t+a);
 if(o.hold)g.gain.setValueAtTime(pv,t+a+o.hold);
 g.gain.exponentialRampToValueAtTime(.0005,end);
 head.connect(g).connect(o.out||spatial(o.pan||0));
 src.start(t,o.w==='noise'?Math.random()*.3:0);src.stop(end+.02)
}
// ---- musical helpers: SFX share the score's key so the whole game sounds "in tune" ----
const PENTA=[57,60,62,64,67,69,72,74,76,79,81,84];          // A minor pentatonic
const CHORDS={Am:[57,60,64],F:[53,57,60],C:[48,52,55],G:[55,59,62],Em:[52,55,59],Bb:[58,62,65]};
const PROG=['Am','F','C','G','F','G','Em','Am'];
let auMus={on:false,next:0,step:0,bar:0,level:-1,want:0,timer:0,quietTill:0,chord:'Am'};
const auChordNow=()=>CHORDS[auMus.chord]||CHORDS.Am;
const auRnd=(a,b)=>a+Math.random()*(b-a);
function auRate(key,gap){const t=auNow();if(t-(hits.get(key)??-9)<gap)return false;hits.set(key,t);return true}
function auDuck(depth=.35,hold=.25,back=.8){if(!musDuck)return;const t=auNow(),p=musDuck.gain;p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(depth,t+.03);p.setValueAtTime(depth,t+.03+hold);p.linearRampToValueAtTime(1,t+.03+hold+back)}
const auPanX=x=>auClamp((x||0)/((room?.c?.A)||520),-1,1)*.6;
// ---- sound palette ----
const SFX={
 hit(x,s){ // paddle hit: a plucked pulse note picked from the pentatonic by where on the field it happened
  const me=s===0,i=auClamp(Math.floor(((x||0)/((room?.c?.A)||520)+1)/2*7)+(me?3:2),0,PENTA.length-1),f=auMtof(PENTA[i]+12),pan=auPanX(x),k=me?1:.5;
  auVoice({w:'p25',f:f*1.5,f2:f,gl:.012,d:.13,v:.075*k,lp:3600,pan});
  auVoice({w:'tri',f:f/2,d:.09,v:.06*k,pan});
 },
 wall(x){const pan=auPanX(x),f=auRnd(150,175);auVoice({w:'tri',f,f2:f*.55,d:.08,v:.075,pan});auVoice({w:'metal',d:.025,v:.016,hp:3000,pan})},
 bump(x){const pan=auPanX(x),f=auRnd(210,235);auVoice({w:'p50',f,f2:f*.62,d:.11,v:.05,lp:900,pan});auVoice({w:'tri',f:f/2,f2:f*.3,d:.12,v:.07,pan})},
 clack(x){auVoice({w:'metal',d:.022,v:.018,bp:auRnd(4200,5600),q:2,pan:auPanX(x)});auVoice({w:'p12',f:auRnd(1900,2200),d:.025,v:.012,pan:auPanX(x)})},
 land(x){const pan=auPanX(x);auVoice({w:'sine',f:110,f2:55,d:.09,v:.07,pan});auVoice({w:'noise',d:.05,v:.03,lp:700,pan})},
 wave(n){ // bowl burst: a soft "whoomp" and an upward run of chord tones; more balls = longer, fuller run
  const c=auChordNow(),q=auClamp(n/12,0,1),steps=1+Math.min(5,Math.ceil(Math.log2(n+1)));
  auVoice({w:'noise',a:.06,d:.22,v:.03+.035*q,bp:300,bp2:1800,q:1.1,gl:.25,must:1});
  auVoice({w:'tri',f:70,f2:140,d:.22,v:.09,must:1});
  for(let j=0;j<steps;j++){const m=c[j%3]+12*(1+Math.floor(j/3));auVoice({w:'p25',f:auMtof(m),at:.05+j*.045,d:.12,v:.03+.015*q,lp:2800,pan:(j%2?.25:-.25)*q,must:1})}
 },
 goal(x,s){ // a player loses a life. Yours is unmistakable (falling minor third + crunch); others' is a short neutral blip
  const pan=auPanX(x);
  if(s===0){auDuck(.25,.35,.9);[[64,0],[60,.11]].forEach(([m,at])=>{auVoice({w:'p50',f:auMtof(m),at,d:.22,v:.07,lp:1800,must:1});auVoice({w:'tri',f:auMtof(m-12),at,d:.25,v:.09,must:1})});auVoice({w:'noise',d:.3,v:.07,lp:2400,lp2:200,must:1})}
  else{auDuck(.6,.1,.5);auVoice({w:'p25',f:auMtof(76),f2:auMtof(69),gl:.09,d:.16,v:.045,lp:2600,pan});auVoice({w:'noise',d:.12,v:.03,lp:1400,pan})}
 },
 out(me){ // elimination
  if(me){auDuck(.15,1.2,1.5);[69,67,64,60,57,45].forEach((m,j)=>auVoice({w:j>4?'tri':'p50',f:auMtof(m),at:j*.14,d:j>4?.9:.2,v:j>4?.12:.06,lp:1600,must:1}))}
  else{auDuck(.5,.2,.6);auVoice({w:'p50',f:420,f2:60,gl:.45,d:.5,v:.045,lp:1200,must:1});auVoice({w:'tri',f:110,f2:40,d:.4,v:.07,must:1})}
 },
 boom(x){const pan=auPanX(x);auDuck(.3,.2,.8);auVoice({w:'noise',a:.002,d:.55,v:.13,lp:3200,lp2:160,gl:.5,pan,must:1});auVoice({w:'sine',f:120,f2:34,d:.4,v:.2,pan,must:1});auVoice({w:'metal',d:.18,v:.03,lp:2500,pan,rate:.5})},
 phoenix(x){const pan=auPanX(x);[57,61,64,69,73,76].forEach((m,j)=>auVoice({w:'p25',f:auMtof(m+12),at:j*.06,d:.2,v:.045,lp:4000,pan,must:1}));auVoice({w:'tri',f:110,f2:220,d:.6,v:.08,must:1})},
 shot(x,s){ // aimed shot / bomb launch: a tidy "pew"
  const me=s===0,pan=auPanX(x),k=me?1:.55;
  auVoice({w:'p12',f:1100,f2:260,gl:.12,d:.14,v:.06*k,lp:5000,pan});auVoice({w:'tri',f:180,f2:70,d:.12,v:.075*k,pan});auVoice({w:'noise',d:.04,v:.03*k,hp:2500,pan})
 },
 pulse(x,s){const pan=auPanX(x),k=s===0?1:.55;auVoice({w:'tri',f:260,f2:520,gl:.08,d:.14,v:.08*k,pan});auVoice({w:'noise',a:.02,d:.14,v:.03*k,bp:900,bp2:2400,pan})},
 roundStart(){[[69,0],[76,.12],[81,.24]].forEach(([m,at],j)=>auVoice({w:'p25',f:auMtof(m),at,d:j===2?.35:.12,v:.05,lp:3500,must:1}));auVoice({w:'tri',f:auMtof(45),at:.24,d:.4,v:.09,must:1})},
 roundClear(){auDuck(.12,1.1,1.2);[[69,0],[73,.09],[76,.18],[81,.27],[85,.36]].forEach(([m,at],j)=>{auVoice({w:'p25',f:auMtof(m),at,d:j===4?.5:.14,v:.045,lp:3800,must:1});if(j%2===0)auVoice({w:'tri',f:auMtof(m-24),at,d:.3,v:.07,must:1})})},
 victory(){auDuck(0,2.6,1.5);[[69,0,.14],[73,.14,.14],[76,.28,.14],[81,.42,.3],[79,.75,.14],[81,.9,.7]].forEach(([m,at,d])=>{auVoice({w:'p25',f:auMtof(m),at,d,v:.05,lp:3800,must:1,hold:d*.4});auVoice({w:'tri',f:auMtof(m-24),at,d,v:.07,must:1})});auVoice({w:'metal',at:.9,d:.4,v:.02,hp:5000,must:1})},
 defeat(){auDuck(0,2.2,1.5);[[64,0],[63,.25],[62,.5],[57,.75]].forEach(([m,at],j)=>{auVoice({w:'p50',f:auMtof(m),at,d:j===3?.9:.22,v:.05,lp:1500,must:1});auVoice({w:'tri',f:auMtof(m-24),at,d:j===3?1:.25,v:.08,must:1})})},
 fuse(f){ // sudden-death fuse tick: alternating tock/tick that gets slightly brighter and louder
  const hi=(auMus.ft=(auMus.ft|0)+1)%2,q=auClamp(f/10,0,1);
  auVoice({w:'p50',f:hi?1046:784,d:.05,v:.025+.03*q,lp:1800+2000*q,must:1});auVoice({w:'metal',d:.02,v:.012+.015*q,hp:4000,must:1})
 },
 ui(kind){
  if(kind==='go'){auVoice({w:'p25',f:auMtof(69),d:.1,v:.05,lp:3500,must:1});auVoice({w:'p25',f:auMtof(76),at:.08,d:.22,v:.05,lp:3500,must:1});auVoice({w:'tri',f:auMtof(45),d:.25,v:.07,must:1})}
  else if(kind==='draft'){auVoice({w:'p12',f:auMtof(76),d:.12,v:.035,lp:3000,must:1});auVoice({w:'p12',f:auMtof(81),at:.1,d:.25,v:.035,lp:3000,must:1})}
  else if(kind==='pick'){auVoice({w:'p25',f:auMtof(81),d:.06,v:.045,lp:4000,must:1});auVoice({w:'p25',f:auMtof(88),at:.06,d:.18,v:.045,lp:4000,must:1})}
  else if(kind==='join'){auVoice({w:'p25',f:auMtof(72),d:.08,v:.04,lp:3500,must:1});auVoice({w:'p25',f:auMtof(79),at:.07,d:.14,v:.04,lp:3500,must:1})}
  else auVoice({w:'p25',f:auMtof(81),d:.05,v:.035,lp:3500,must:1})
 },
 grab(n){ // you caught a ball with the magnet: climbing note per held ball (5 = top)
  const m=[69,72,74,76,79,81][auClamp(n-1,0,5)];auVoice({w:'p12',f:auMtof(m+12),d:.09,v:.04,lp:4500,must:1});auVoice({w:'tri',f:auMtof(m),d:.08,v:.05,must:1})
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
 if(sig==='160|0.22|820')return SFX.shot(0,0); // your bomb launch
 if(sig==='400|0.4|880')return SFX.roundStart();
 if(sig==='120|0.4|35'){ // elimination (seat isn't passed): work out who just went out
  const gone=room.P.map((p,i)=>i).filter(i=>room.P[i].lives<=0&&!outSeen.has(i));gone.forEach(i=>outSeen.add(i));
  const alive=room.P.filter(p=>!p.disabled&&p.lives>0).length;
  if(gone.includes(0))return SFX.defeat();          // you're out: the defeat phrase
  if(alive<=1&&room.P[0].lives>0)return SFX.victory(); // last one standing
  return SFX.out(false)}
 if(len===.18&&type==='square'&&v===.03){if(f===523){SFX.roundClear();auMus.quietTill=auNow()+1.6}return} // round-clear jingle
 if(sig==='300|0.6|1200')return; // phoenix: handled by the event
 if(len===.07&&end===360)return SFX.fuse(room.fuse);
 auVoice({w:type==='square'?'p25':type==='sawtooth'?'p12':type==='noise'?'noise':type==='sine'?'sine':'tri',f,f2:end!==f&&type!=='noise'?end:0,d:len,v:Math.min(v,.05),lp:type==='noise'?0:3500,bp:type==='noise'?f:0,pan})
}
function arcadeImpact(k,x,s){
 if(!ac||muted)return;
 const gate={h:.035,wall:.05,bump:.05,clack:.08,ld:.06,g:.05,bl:.04,mp:.06,boom:.08,phoenix:.3,wave:.15},key=k==='h'||k==='bl'||k==='mp'?k+s:k;
 if(gate[k]&&!auRate(key,gate[k]))return;
 // density control: many impacts of one kind close together get progressively quieter (no noise soup)
 const t=auNow(),d=dens[k]||(dens[k]={n:0,t});d.n=d.n*Math.exp(-(t-d.t)/.12)+1;d.t=t;AUD.gain=1/d.n;
 if(k==='h')SFX.hit(x,s);
 else if(k==='wall')SFX.wall(x);
 else if(k==='bump')SFX.bump(x);
 else if(k==='clack')SFX.clack(x);
 else if(k==='ld')SFX.land(x);
 else if(k==='wave')SFX.wave(room.waves?.[x]??1);
 else if(k==='g')SFX.goal(x,s);
 else if(k==='boom')SFX.boom(x);
 else if(k==='phoenix')SFX.phoenix(x);
 else if(k==='bl')SFX.shot(x,s);
 else if(k==='mp')SFX.pulse(x,s);
 AUD.gain=1
}
// ---- magnet hold loop: a soft pulse hum through a low-pass that opens with charge; more held balls = higher, faster shimmer
let lastHeld=0;
function syncFields(){
 if(!ac)return;
 const t=auNow(),awake=playing&&!paused&&!muted&&!document.hidden&&!panel.open&&!$('draft')?.open;
 room.P.forEach((p,i)=>{if(p.lives>0)outSeen.delete(i)});
 for(const [i,v] of fields){
  const p=room.P[i];
  if(awake&&p?.mag&&!p.pulse&&p.lives>0)continue;
  v.amp.gain.cancelScheduledValues(t);v.amp.gain.setTargetAtTime(0,t,.03);v.nodes.forEach(o=>o.stop(t+.2));fields.delete(i)
 }
 if(!awake){lastHeld=0;return}
 mixer();
 room.P.forEach((p,i)=>{
  if(!p.mag||p.pulse||p.lives<=0)return;
  const me=i===0;if(!me&&room.N>4&&i>3)return; // only a few distant hums at once
  let v=fields.get(i);
  if(!v){
   const amp=ac.createGain(),a=ac.createOscillator(),b=ac.createOscillator(),lfo=ac.createOscillator(),depth=ac.createGain(),lp=ac.createBiquadFilter(),
    pan=me?0:-.6*Math.sin(i*2*Math.PI/room.P.length);
   a.setPeriodicWave(WV.p25);b.type='triangle';lp.type='lowpass';lp.Q.value=2;lp.frequency.value=300;
   amp.gain.value=0;a.connect(lp);b.connect(lp);lp.connect(amp).connect(spatial(pan));
   depth.gain.value=0;lfo.frequency.value=5;lfo.connect(depth).connect(amp.gain);
   v={amp,lp,depth,lfo,nodes:[a,b,lfo],osc:[a,b]};fields.set(i,v);v.nodes.forEach(o=>o.start(t));
   if(me)auVoice({w:'tri',f:auMtof(45),f2:auMtof(57),gl:.12,d:.16,v:.06,must:1})
  }
  const held=room.balls.filter(b=>b.cap===i).length,q=auClamp(p.ch/charge(p),0,1),
   base=auMtof(45+[0,3,5,7,10,12][Math.min(5,held)])*(1+q*.12),lvl=(me?.035:.01)*(.7+.3*q);
  v.osc[0].frequency.setTargetAtTime(base,t,.03);v.osc[1].frequency.setTargetAtTime(base*1.5,t,.03);
  v.lp.frequency.setTargetAtTime(350+q*1400+held*120,t,.05);
  v.lfo.frequency.setTargetAtTime(4+held*1.6+q*3,t,.1);v.depth.gain.setTargetAtTime(lvl*.35,t,.05);
  v.amp.gain.setTargetAtTime(lvl,t,.04);
  if(me){if(held>lastHeld)SFX.grab(held);lastHeld=held}
 })
}
function updateMute(){
 if(!ac)return;mixer();
 mix.gain.setTargetAtTime(muted?0:AUD.master,ac.currentTime,.01);
 if(muted){auMus.next=0}syncFields()
}
function musicVolume(v){ // 0..1; 0 = music off. Persists.
 if(v!=null){AUD.musicVol=auClamp(+v,0,1);AUD.musicOn=AUD.musicVol>0;localStorage.setItem('swarmMusicVol',AUD.musicVol||1);localStorage.setItem('swarmMusic',AUD.musicOn?'1':'0')}
 if(musBus)musBus.gain.setTargetAtTime(AUD.musicOn?AUD.music*AUD.musicVol:0,ac.currentTime,.1);
 return AUD.musicOn?AUD.musicVol:0
}
// ---- adaptive chiptune score -------------------------------------------------------------
// 104 bpm, 16th-note grid, 8-bar loop in A minor (Am F C G | F G Em Am).
// level 0 menu / lobby / draft: bass in long notes, slow arpeggio, soft triangle melody, no drums
// level 1 early waves: bass 8ths, 8th arpeggio, kick + off-beat hats
// level 2 later waves / rounds: + snare, 16th arpeggio, pulse lead melody
// level 3 sudden death (room.fuse>0): A / Bb pedal pulse, 16th hats, four-on-the-floor; melody drops out
const AU_MEL=[[[0,76,4],[4,72,2],[6,74,2],[8,76,4],[12,79,2],[14,76,2]],[[0,77,4],[4,76,2],[6,72,2],[8,69,6],[14,72,2]],
 [[0,72,2],[2,74,2],[4,76,4],[8,79,4],[12,76,4]],[[0,74,6],[6,71,2],[8,74,4],[12,79,4]],[[0,77,3],[3,76,3],[6,74,2],[8,72,4],[12,69,4]],
 [[0,71,2],[2,74,2],[4,79,4],[8,77,2],[10,76,2],[12,74,4]],[[0,71,4],[4,76,4],[8,74,2],[10,72,2],[12,71,4]],[[0,69,8],[8,72,2],[10,71,2],[12,69,4]]];
const AU_STEP=60/104/4;
function musicLevel(){
 if(!playing||room.ph!=='play'||$('draft')?.open)return 0;
 if(room.fuse>0)return 3;
 return room.wi>=4||room.lv>=3?2:1
}
function auMv(o){o.out=musBus;o.must=1;auVoice(o)}
function musicStep(t,step,bar){
 const L=auMus.level,s=step,b=bar%8,sd=L===3,ch=sd?(bar%2?CHORDS.Bb:CHORDS.Am):CHORDS[PROG[b]],root=ch[0]-12,rel=t-auNow(),fz=room.fuse||0;
 auMus.chord=sd?'Am':PROG[b];
 const at=Math.max(0,rel),q=AU_STEP;
 // bass (triangle)
 if(L===0){if(s===0||s===8)auMv({w:'tri',f:auMtof(root),at,a:.02,d:q*7.5,hold:q*3,v:.16})}
 else if(sd){auMv({w:'tri',f:auMtof(root+(s%4===2?12:0)),at,a:.003,d:q*.9,v:.17})}
 else{const pat=[0,0,12,0,7,0,12,7];if(s%2===0)auMv({w:'tri',f:auMtof(root+(L===1&&s%4?0:pat[s/2])),at,a:.004,d:q*1.7,hold:q*.6,v:.17})}
 // arpeggio (12.5% pulse, filtered)
 const arp=ch.map(m=>m+12).concat(ch[0]+24),cut=1400+Math.min(room.lv||1,10)*140+fz*120;
 if(!sd){const every=L===0?4:L===1?2:1;if(s%every===0)auMv({w:'p12',f:auMtof(arp[(s/every)%4]),at,d:q*(L===0?3:1.3),v:L===0?.045:.04,lp:cut})}
 // melody
 if(!sd&&L!==1)for(const [st,m,len] of AU_MEL[b])if(st===s){
  if(L===0){if(bar%16<8)auMv({w:'tri',f:auMtof(m),at,a:.01,d:q*len*.95,hold:q*len*.3,v:.07})}
  else auMv({w:'p25',f:auMtof(m),at,a:.006,d:q*len*.9,hold:q*len*.4,v:.045,lp:2600})
 }
 // drums
 if(L>=1){
  const kick=sd?s%4===0:(s===0||s===8||(L===2&&s===10));
  if(kick)auMv({w:'sine',f:150,f2:45,gl:.08,at,d:.12,v:.22});
  if((L===2&&(s===4||s===12))||(sd&&(s===4||s===12)&&fz>4)){auMv({w:'noise',at,d:.11,v:.06,bp:1900,q:.8});auMv({w:'tri',f:190,f2:120,at,d:.06,v:.05})}
  const hat=sd?true:L===2?s%2===0:s%4===2;
  if(hat)auMv({w:'metal',at,d:s%4===2?.05:.025,v:sd?.012+.002*fz:.014,hp:6500})
 }
}
function musicPump(){
 if(!ac||ac.state!=='running'||muted||!AUD.musicOn||document.hidden){auMus.next=0;return}
 mixer();
 const t=auNow(),horizon=t+.2;
 // pause -> music sits low; round-clear sting -> wait for it
 const tgt=paused||panel.open?.35:1;if(Math.abs(musBus.gain.value-AUD.music*AUD.musicVol*tgt)>.01)musBus.gain.setTargetAtTime(AUD.music*AUD.musicVol*tgt,t,.2);
 if(!auMus.next||auMus.next<t-.25){auMus.next=t+.06;auMus.step=0}
 while(auMus.next<horizon){
  if(auMus.step===0){const w=musicLevel();if(w!==auMus.level){auMus.level=w}}
  else if(auMus.step%4===0&&auMus.level!==3&&musicLevel()===3){auMus.level=3}
  else if(auMus.level===3&&auMus.step%4===0&&musicLevel()!==3){auMus.level=musicLevel();auMus.step=0}
  if(auMus.next>=auMus.quietTill)musicStep(auMus.next,auMus.step,auMus.bar);
  auMus.next+=AU_STEP;auMus.step=(auMus.step+1)%16;if(!auMus.step)auMus.bar++
 }
}
setInterval(musicPump,45);
// Start the audio clock on the first gesture so the menu has music too (the Play button does the same).
const auWake=()=>{try{ac??=new AudioContext();ac.resume?.()}catch(e){}};
addEventListener('pointerdown',auWake,{once:true,capture:true});addEventListener('keydown',auWake,{once:true,capture:true});
addEventListener('keydown',e=>{if(e.code==='KeyN'&&!e.repeat&&!e.target.closest?.('input')){musicVolume(AUD.musicOn?0:AUD.musicVol||1)}});
document.addEventListener('visibilitychange',syncFields);
