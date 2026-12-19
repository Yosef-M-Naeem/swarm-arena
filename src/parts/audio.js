
// ===== AUDIO (owned by the sound pass) =====
// Swarm Arena sound: a small 8-bit "console" (pulse / triangle / sine / noise voices) with layered envelopes
// (click + body + tail), a shared room reverb + ping-pong echo for music and selected effects, per-sound rate limits,
// density control and a voice cap, plus an adaptive two-song chiptune score with a separate sudden-death track.
// Public API used by the rest of the game: mixer(), sound(f,len,end,type,v,pan), arcadeImpact(k,x,s,e),
// syncFields(), updateMute(). Extra: musicVolume(v) (0..1, persisted; the bindable "Music" action in controls.js calls it).
// ---- tuning knobs ----
const AUD={master:.8,   // overall level (into a gentle compressor)
 sfx:1,                 // effects bus
 music:.26,             // music bus (keeps the score well under the effects)
 rv:.22, ec:.16,        // reverb / echo return levels (shared "room")
 walls:1.25,            // wall / corner-post clunk level
 land:1,                // bowl-ball landing patter level
 maxVoices:32,          // effects above this many live voices are dropped (important ones never are)
 musicOn:localStorage.getItem('swarmMusic')!=='0',musicVol:+(localStorage.getItem('swarmMusicVol')??1),
 off:0,gain:1};         // off: time offset (offline renders only); gain: per-call density scale (internal)
let mix,crackle,sfxBus,musBus,musDuck,rvIn,ecIn,ecL,ecR,musRvL,musEcL,musRvD,musEcD,WV={};
const fields=new Map(),hits=new Map(),voiceEnds=[];
const auMtof=m=>440*Math.pow(2,(m-69)/12),auClamp=(v,a,b)=>Math.max(a,Math.min(b,v)),auNow=()=>ac.currentTime+AUD.off;
function mixer(){
 if(mix)return mix;
 const sr=ac.sampleRate,G=v=>{const g=ac.createGain();g.gain.value=v;return g};
 // master: everything -> mute/master gain -> gentle top cut -> soft compressor -> out
 const comp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=10;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.22;
 const shelf=ac.createBiquadFilter();shelf.type='highshelf';shelf.frequency.value=4800;shelf.gain.value=-4;
 const top=ac.createBiquadFilter();top.type='lowpass';top.frequency.value=11000;top.Q.value=.5;
 mix=G(muted?0:AUD.master);mix.connect(shelf).connect(top).connect(comp).connect(ac.destination);
 sfxBus=G(AUD.sfx);sfxBus.connect(mix);
 musDuck=G(1);musDuck.connect(mix);musBus=G(0);musBus.connect(musDuck);
 // room reverb: generated stereo impulse (12 ms pre-delay, 1.3 s darkening tail). Low end is cut before it (bass stays mono and tight).
 const conv=ac.createConvolver(),len=Math.ceil(sr*1.3),ir=ac.createBuffer(2,len,sr);
 for(let c=0;c<2;c++){const d=ir.getChannelData(c);let y=0;for(let i=Math.ceil(sr*.012);i<len;i++){const k=i/len,x=(Math.random()*2-1)*Math.pow(1-k,2.2)*Math.exp(-i/sr*2.6);y+=(x-y)*(.8-.62*k);d[i]=y}}
 conv.buffer=ir;const rvHp=ac.createBiquadFilter();rvHp.type='highpass';rvHp.frequency.value=260;
 rvIn=G(1);rvIn.connect(rvHp).connect(conv).connect(G(AUD.rv)).connect(mix);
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
 // band-limited pulse waves (12.5 / 25 / 50 %) - softer than raw oscillator squares
 const pulse=d=>{const n=28,re=new Float32Array(n),im=new Float32Array(n);for(let k=1;k<n;k++)re[k]=2/(k*Math.PI)*Math.sin(k*Math.PI*d)*Math.pow(.93,k);return ac.createPeriodicWave(re,im)};
 WV.p12=pulse(.125);WV.p25=pulse(.25);WV.p50=pulse(.5);
 return mix
}
function auSetMusic(tc=.1){ // music level (volume x on/off x pause dip) applied to the dry bus and its sends
 if(!musBus)return;const v=AUD.musicOn?AUD.music*AUD.musicVol*(auMus.dip??1):0,t=ac.currentTime;
 for(const p of [musBus.gain,musRvL.gain,musEcL.gain])tc?p.setTargetAtTime(v,t,tc):p.value=v
}
function spatial(pan){
 mixer();
 if(!ac.createStereoPanner||!pan)return sfxBus;
 const node=ac.createStereoPanner();node.pan.value=auClamp(pan,-.75,.75);node.connect(sfxBus);return node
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
 head.connect(g).connect(o.out||spatial(o.pan||0));
 if(o.rv){const s=ac.createGain();s.gain.value=o.rv;g.connect(s).connect(mus?musRvL:rvIn)}
 if(o.ec){const s=ac.createGain();s.gain.value=o.ec;g.connect(s).connect(mus?musEcL:ecIn)}
 for(const s of srcs){s.start(t,o.w==='noise'?Math.random()*.3:0);s.stop(end+.02)}
}
const auClick=(pan,v=.02,hp=4500,at=0)=>auVoice({w:'metal',at,d:.014,v,hp,pan});
// ---- shared musical material: SFX use the score's key so the whole game sounds "in tune" ----
const PENTA=[57,60,62,64,67,69,72,74,76,79,81,84];          // A minor pentatonic
const CHORDS={Am:[57,60,64],F:[53,57,60],C:[48,52,55],G:[55,59,62],Em:[52,55,59],Dm:[50,53,57],E:[52,56,59],
 Bb:[46,50,53],A:[57,61,64],E5:[52,59,64],F5:[53,60,65],G5:[55,62,67]};
let auMus={next:0,step:0,bar:0,level:-1,song:'A',quietTill:0,chord:'Am',dip:1,menuLoops:0};
const auChordNow=()=>CHORDS[auMus.chord]||CHORDS.Am;
const auRnd=(a,b)=>a+Math.random()*(b-a);
function auRate(key,gap){const t=auNow();if(t-(hits.get(key)??-9)<gap)return false;hits.set(key,t);return true}
function auDuck(depth=.35,hold=.25,back=.8){if(!musDuck)return;const t=auNow();for(const p of [musDuck.gain,musRvD.gain,musEcD.gain]){p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(depth,t+.03);p.setValueAtTime(depth,t+.03+hold);p.linearRampToValueAtTime(1,t+.03+hold+back)}}
const auPanX=x=>auClamp((x||0)/((room?.c?.A)||520),-1,1)*.6;
const auPanAng=a=>auClamp(Math.cos(a||0),-1,1)*.45;          // bowl tilt direction -> stereo
// speed of the ball nearest a world point, relative to the round's base speed (~1 normal, up to ~2.5)
function auSpeedAt(x,y){
 let best=null,bd=60*60;for(const b of room?.balls||[]){const d=(b.x-x)**2+(b.y-y)**2;if(d<bd){bd=d;best=b}}
 const base=room?.c?.base?.(room.lv)||500;return best?auClamp(Math.hypot(best.vx,best.vy)/base,.4,2.5):1
}
// ---- sound palette ----
const SFX={
 hit(x,s){ // paddle hit: click + plucked pulse note picked from the pentatonic by field position + triangle body
  const me=s===0,i=auClamp(Math.floor(((x||0)/((room?.c?.A)||520)+1)/2*7)+(me?3:2),0,PENTA.length-1),f=auMtof(PENTA[i]+12),pan=auPanX(x),k=me?1:.5;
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
 },
 bump(x){const pan=auPanX(x),f=auRnd(210,232);auClick(pan,.012,3500);auVoice({w:'p50',f,f2:f*.62,d:.12,v:.048,lp:900,pan,rv:.15});auVoice({w:'tri',f:f/2,f2:f*.3,d:.13,v:.07,pan})},
 clack(x){auVoice({w:'metal',d:.022,v:.016,bp:auRnd(4200,5600),q:2,pan:auPanX(x)});auVoice({w:'p12',f:auRnd(1900,2200),d:.025,v:.011,pan:auPanX(x)})},
 land(x){ // a ball from the bowl touches down: soft thud + a tiny chord-tone plink, so a 12-ball wave lands as a patter
  const pan=auPanX(x),c=auChordNow(),k=AUD.land;
  auVoice({w:'sine',f:auRnd(120,150),f2:60,d:.08,v:.055*k,pan});
  auVoice({w:'noise',d:.03,v:.018*k,lp:800,pan});
  auVoice({w:'tri',f:auMtof(c[Math.random()*3|0]+24),d:.07,v:.014*k,pan,rv:.08})
 },
 bowlCharge(dur,n,ang){ // the floating bowl tilts toward its targets: metal creak, filtered swell, rising sub, quickening ticks
  const q=auClamp(n/12,0,1),c=auChordNow(),pan=auPanAng(ang);dur=Math.max(.3,dur);
  auVoice({w:'metal',a:dur*.5,d:dur*.5,v:.01,bp:700,bp2:1100,gl:dur,q:5,rate:.18,pan,must:1});   // tilt creak
  auVoice({w:'noise',a:dur,d:.06,v:.016+.02*q,bp:220,bp2:1500,gl:dur,q:1.6,pan,must:1,rv:.2});
  auVoice({w:'tri',f:55,f2:110,gl:dur,a:dur*.9,d:.08,v:.05+.03*q,must:1});
  [.35,.62,.82].forEach((k,j)=>auVoice({w:'p12',f:auMtof(c[j]+12),at:dur*k,d:.06,v:.016+.01*j,lp:3000,pan,must:1}))
 },
 wave(n,ang){ // bowl pours: sub push + noise whoosh + a cascade of release ticks (one per ball, up to 12) toward the tilt side
  const c=auChordNow(),q=auClamp(n/12,0,1),pan=auPanAng(ang),span=.08+.22*q;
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
   auDuck(.25,.35,.9);
   [[64,0],[60,.11]].forEach(([m,at])=>{auVoice({w:'p50',f:auMtof(m),at,d:.22,v:.065,lp:1800,must:1});auVoice({w:'tri',f:auMtof(m-12),at,d:.25,v:.085,must:1})});
   auVoice({w:'noise',d:.32,v:.065,lp:2400,lp2:200,must:1});auVoice({w:'sine',f:80,f2:35,d:.3,v:.12,must:1})
  }else if(last===0){ // you scored on someone: a bright rising "coin" figure
   auDuck(.6,.2,.6);
   [[76,0,.1],[81,.06,.1],[88,.12,.32]].forEach(([m,at,d])=>auVoice({w:'p25',f:auMtof(m),at,d,v:.048,lp:4500,ch:6,pan:pan*.5,must:1,rv:.2,ec:at>.1?.25:0}));
   auVoice({w:'tri',f:auMtof(57),d:.25,v:.07,must:1});auClick(pan,.02,6000)
  }else{auDuck(.7,.1,.4);auVoice({w:'p25',f:auMtof(76),f2:auMtof(69),gl:.09,d:.15,v:.035,lp:2600,pan});auVoice({w:'noise',d:.1,v:.022,lp:1400,pan})}
 },
 out(){auDuck(.5,.2,.6);auVoice({w:'p50',f:420,f2:60,gl:.45,d:.5,v:.042,lp:1200,must:1,rv:.25});auVoice({w:'tri',f:110,f2:40,d:.4,v:.065,must:1})},
 boom(x){const pan=auPanX(x);auDuck(.3,.2,.8);auVoice({w:'noise',a:.002,d:.55,v:.12,lp:3200,lp2:160,gl:.5,pan,must:1,rv:.3});auVoice({w:'sine',f:120,f2:34,d:.4,v:.19,must:1});auVoice({w:'metal',d:.18,v:.028,lp:2500,pan,rate:.5})},
 phoenix(x){const pan=auPanX(x);[57,61,64,69,73,76].forEach((m,j)=>auVoice({w:'p25',f:auMtof(m+12),at:j*.06,d:.2,v:.04,lp:4000,ch:6,pan,must:1,rv:.3,ec:j===5?.3:0}));auVoice({w:'tri',f:110,f2:220,d:.6,v:.075,must:1})},
 roundStart(){[[69,0],[76,.12],[81,.24]].forEach(([m,at],j)=>auVoice({w:'p25',f:auMtof(m),at,d:j===2?.4:.12,v:.048,lp:3500,ch:6,must:1,rv:.2,ec:j===2?.25:0}));auVoice({w:'tri',f:auMtof(45),at:.24,d:.45,v:.085,must:1})},
 roundClear(){auDuck(.12,1.1,1.2);[[69,0],[73,.09],[76,.18],[81,.27],[85,.36]].forEach(([m,at],j)=>{auVoice({w:'p25',f:auMtof(m),at,d:j===4?.55:.14,v:.043,lp:3800,ch:6,must:1,rv:.25,ec:j===4?.3:0});if(j%2===0)auVoice({w:'tri',f:auMtof(m-24),at,d:.3,v:.065,must:1})});auVoice({w:'metal',at:.36,a:.02,d:.4,v:.008,hp:7000,must:1,rv:.4})},
 victory(){auDuck(0,2.6,1.5);[[69,0,.14],[73,.14,.14],[76,.28,.14],[81,.42,.3],[79,.75,.14],[81,.9,.8]].forEach(([m,at,d])=>{auVoice({w:'p25',f:auMtof(m),at,d,v:.046,lp:3800,ch:7,must:1,hold:d*.4,rv:.3,ec:at>.8?.3:0});auVoice({w:'tri',f:auMtof(m-24),at,d,v:.065,must:1})});auVoice({w:'metal',at:.9,a:.03,d:.6,v:.012,hp:6500,must:1,rv:.4})},
 defeat(){auDuck(0,2.2,1.5);[[64,0],[63,.25],[62,.5],[57,.75]].forEach(([m,at],j)=>{auVoice({w:'p50',f:auMtof(m),at,d:j===3?1:.22,v:.048,lp:1500,ch:j===3?9:0,must:1,rv:.3});auVoice({w:'tri',f:auMtof(m-24),at,d:j===3?1.1:.25,v:.075,must:1})})},
 fuse(f){ // sudden-death fuse tick: alternating tick/tock that gets slightly brighter and louder
  const hi=(auMus.ft=(auMus.ft|0)+1)%2,q=auClamp(f/10,0,1);
  auVoice({w:'p50',f:hi?1046:784,d:.05,v:.022+.028*q,lp:1800+2000*q,must:1,rv:.12});auVoice({w:'metal',d:.02,v:.01+.014*q,hp:4000,must:1})
 },
 ui(kind){
  const n=(m,at,d,v=.045)=>auVoice({w:'p25',f:auMtof(m),at,d,v,lp:3800,ch:5,must:1,rv:.15});
  if(kind==='go'){n(69,0,.1);n(76,.08,.25);auVoice({w:'tri',f:auMtof(45),d:.28,v:.065,must:1})}
  else if(kind==='draft'){n(76,0,.12,.032);n(81,.1,.28,.032)}
  else if(kind==='pick'){auClick(0,.015,6000);n(81,0,.06);n(88,.06,.2)}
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
// e = the whole engine event (p3 passes it): goal e[5] = last touch, wall e[4] = corner post, wave e[2] = count / e[3] = tilt angle, bl e[4] = charge
function arcadeImpact(k,x,s,e){
 if(!ac||muted)return;
 const post=k==='wall'&&!!e?.[4],
  gate={h:.035,wall:post?.06:.045,bump:.05,clack:.08,ld:.032,g:.05,bl:.04,mp:.06,boom:.08,phoenix:.3,wave:.15},
  key=k==='h'||k==='bl'||k==='mp'?k+s:post?'post':k;
 if(gate[k]&&!auRate(key,gate[k]))return;
 // density control: many impacts of one kind close together get progressively quieter (no noise soup)
 const t=auNow(),dk=post?'post':k,d=dens[dk]||(dens[dk]={n:0,t});d.n=d.n*Math.exp(-Math.max(0,t-d.t)/(k==='ld'?.25:.12))+1;d.t=t;AUD.gain=1/(k==='ld'?Math.sqrt(d.n):d.n);
 if(k==='h')SFX.hit(x,s);
 else if(k==='wall')SFX.wall(x,post,e?auSpeedAt(e[1],e[2]):1);
 else if(k==='bump')SFX.bump(x);
 else if(k==='clack')SFX.clack(x);
 else if(k==='ld')SFX.land(x);
 else if(k==='wave')SFX.wave(e?.[2]??room.waves?.[x]??1,e?.[3]??room.aim?.ang);
 else if(k==='g')SFX.goal(x,s,e?.[5]);
 else if(k==='boom')SFX.boom(x);
 else if(k==='phoenix')SFX.phoenix(x);
 else if(k==='bl'){const f=e?.[4]??.5;if(s===0&&!auLastHeld&&room.P[0]?.pulse)SFX.radial(x,s,f);else SFX.shot(x,s,f,s===0?auLastHeld:1)}
 else if(k==='mp')SFX.pulse(x,s);
 AUD.gain=1
}
// ---- continuous voices: magnet hum (all seats, quiet for others) + your charge riser; bowl wind-up ----
let auStepK=0,auBowlWi=-1;
function syncFields(){
 if(!ac)return;
 const t=auNow(),awake=playing&&!paused&&!muted&&!document.hidden&&!panel.open&&!$('draft')?.open;
 room.P.forEach((p,i)=>{if(p.lives>0)outSeen.delete(i)});
 const on=(p,i)=>awake&&p?.mag&&p.lives>0&&(i===0||!p.pulse);
 for(const [i,v] of fields){
  if(on(room.P[i],i)&&v.pulse===!!room.P[i].pulse)continue;
  for(const g of v.gains){g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.03)}v.nodes.forEach(o=>o.stop(t+.2));fields.delete(i)
 }
 if(!awake){auLastHeld=0;auStepK=0;return}
 mixer();
 // bowl wind-up: the last ~1.2 s before a wave, while it tilts toward its targets
 if(room.ph==='play'&&room.wi<room.waves.length&&room.spT>0&&room.spT<1.2&&auBowlWi!==room.wi+room.lv*100){auBowlWi=room.wi+room.lv*100;SFX.bowlCharge(room.spT,room.waves[room.wi],room.aim?.ang)}
 room.P.forEach((p,i)=>{
  if(!on(p,i))return;
  const me=i===0;if(!me&&i>3)return; // only a few distant hums at once
  let v=fields.get(i);
  if(!v){
   const amp=ac.createGain(),a=ac.createOscillator(),b=ac.createOscillator(),lfo=ac.createOscillator(),depth=ac.createGain(),lp=ac.createBiquadFilter(),
    pan=me?0:-.6*Math.sin(i*2*Math.PI/room.P.length);
   a.setPeriodicWave(WV.p25);b.type='triangle';lp.type='lowpass';lp.Q.value=2;lp.frequency.value=300;
   amp.gain.value=0;a.connect(lp);b.connect(lp);lp.connect(amp).connect(spatial(pan));
   depth.gain.value=0;lfo.frequency.value=5;lfo.connect(depth).connect(amp.gain);
   v={amp,lp,depth,lfo,nodes:[a,b,lfo],osc:[a,b],gains:[amp],pulse:!!p.pulse};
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
 if(!ac)return;mixer();
 mix.gain.setTargetAtTime(muted?0:AUD.master,ac.currentTime,.01);
 if(muted){auMus.next=0}syncFields()
}
function musicVolume(v){ // 0..1; 0 = music off. Persists.
 if(v!=null){AUD.musicVol=auClamp(+v,0,1);AUD.musicOn=AUD.musicVol>0;localStorage.setItem('swarmMusicVol',AUD.musicVol||1);localStorage.setItem('swarmMusic',AUD.musicOn?'1':'0')}
 auSetMusic(.1);
 return AUD.musicOn?AUD.musicVol:0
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
 SD:{bpm:120,prog:['E5','E5','F5','E5','E5','E5','F5','G5']}
};
const auStep=()=>60/SONGS[auMus.song].bpm/4;
function musicLevel(){
 if(!playing||room.ph!=='play'||$('draft')?.open)return 0;
 if(room.fuse>0)return 3;
 return room.wi>=4||room.lv>=3?2:1
}
function auMv(o){o.out=musBus;o.must=1;auVoice(o)}
function auDrum(kind,at,v=1){
 if(kind==='k')auMv({w:'sine',f:150,f2:45,gl:.08,at,d:.13,v:.2*v});
 else if(kind==='s'){auMv({w:'noise',at,d:.12,v:.055*v,bp:1900,q:.8,rv:.18});auMv({w:'tri',f:190,f2:120,at,d:.06,v:.045*v})}
 else if(kind==='h')auMv({w:'metal',at,d:.03,v:.013*v,hp:6500});
 else if(kind==='o')auMv({w:'metal',at,d:.09,v:.011*v,hp:6000});
 else if(kind==='c'){auMv({w:'noise',at,d:.7,v:.016*v,hp:5000,rv:.3});auMv({w:'metal',at,d:.5,v:.008*v,hp:7000})}
}
function auTom(s,at){auMv({w:'tri',f:[220,185,155,130][s-12],f2:[110,92,78,65][s-12],at,d:.12,v:.09})}
function musicStep(t,step,bar){
 const L=auMus.level,s=step,q=auStep(),at=Math.max(0,t-auNow()),fz=room.fuse||0;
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
 const fill=L>=1&&b===7&&s>=12;
 // bass (triangle, mono)
 if(L===0){if(s===0||s===8)auMv({w:'tri',f:auMtof(root),at,a:.02,d:q*7.5,hold:q*3,v:.15})}
 else for(const [st,iv] of S.bass)if(st===s&&!(L===1&&iv===10))auMv({w:'tri',f:auMtof(root+(L===1&&st%4?0:iv)),at,a:.004,d:q*(auMus.song==='B'?1.3:1.7),hold:q*.5,v:.16});
 // arpeggio
 const tones=ch.map(m=>m+12).concat(ch[0]+24),pat=S.arp[secB?1:0],cut=1400+Math.min(room.lv||1,10)*130;
 const every=L===0?4:L===1?2:auMus.song==='B'?2:1;
 if(s%every===0)auMv({w:S.arpW,f:auMtof(tones[pat[(s/every)%pat.length]]),at,d:q*(L===0?3:1.3),v:L===0?.04:.034,lp:cut,ec:auMus.song==='B'?.3:.08,rv:L===0?.2:.05});
 if(L===2&&auMus.song==='B'&&s%4===3)auMv({w:'p12',f:auMtof(tones[3]+12),at,d:q*.6,v:.014,lp:cut,ec:.25});
 // melody
 const playMel=L===0?Math.floor(bar/16)%2===0:L===1?secB:true;
 if(playMel)for(const [st,m,len] of sec.mel[b])if(st===s){
  if(L===2)auMv({w:'p25',f:auMtof(m),at,a:.006,d:q*len*.9,hold:q*len*.4,v:.04,lp:2600,ch:7,ec:.2,rv:.15});
  else auMv({w:'tri',f:auMtof(m),at,a:.01,d:q*len*.95,hold:q*len*.3,v:.065,rv:.3,ec:L===1?.12:0})
 }
 // drums
 if(L>=1){
  if(L===2&&b===0&&s===0&&bar>0)auDrum('c',at);
  if((L===2?S.kick2:S.kick).includes(s))auDrum('k',at);
  if(fill){auTom(s,at);if(L===2&&s>=14)auDrum('s',at,.7);return}
  if(L===2&&(s===4||s===12))auDrum('s',at);
  if(L===2&&auMus.song==='B'&&s===15)auDrum('s',at,.35);
  if(L===1?S.hat1.includes(s):auMus.song==='B'?true:s%2===0)auDrum(L===2&&s%4===2?'o':'h',at,s%4===2?1:.7)
 }
}
function auPickSong(L){
 if(L===3)return 'SD';
 if(L===0)return auMus.menuLoops%2?'B':'A';
 return (room.lv||1)%2?'A':'B'
}
function auSwitch(song){
 if(song!==auMus.song){auMus.song=song;auMus.bar=0;if(ecL){const d=60/SONGS[song].bpm*.75;ecL.delayTime.setTargetAtTime(d,ac.currentTime,.05);ecR.delayTime.setTargetAtTime(d,ac.currentTime,.05)}}
}
function musicPump(){
 if(!ac||ac.state!=='running'||muted||!AUD.musicOn||document.hidden){auMus.next=0;return}
 mixer();
 const t=auNow(),horizon=t+.2;
 const dip=paused||panel.open?.35:1;if(dip!==auMus.dip){auMus.dip=dip;auSetMusic(.2)}
 if(!auMus.next||auMus.next<t-.25){auMus.next=t+.06;auMus.step=0}
 while(auMus.next<horizon){
  const want=musicLevel();
  if(auMus.step===0){
   if(auMus.level===0&&want===0&&auMus.bar>0&&auMus.bar%16===0)auMus.menuLoops++;
   if(want!==auMus.level||(auPickSong(want)!==auMus.song&&auMus.bar%8===0)){auMus.level=want;auSwitch(auPickSong(want))}
  }else if(auMus.step%4===0&&(want===3)!==(auMus.level===3)){auMus.level=want;auSwitch(auPickSong(want));auMus.step=0}
  if(auMus.next>=auMus.quietTill)musicStep(auMus.next,auMus.step,auMus.bar);
  auMus.next+=auStep();auMus.step=(auMus.step+1)%16;if(!auMus.step)auMus.bar++
 }
}
setInterval(musicPump,45);
// Start the audio clock on the first gesture so the menu has music too (the Play button does the same).
const auWake=()=>{try{ac??=new AudioContext();ac.resume?.()}catch(e){}};
addEventListener('pointerdown',auWake,{once:true,capture:true});addEventListener('keydown',auWake,{once:true,capture:true});
document.addEventListener('visibilitychange',syncFields);
