 return '<button class="tier'+t+'" style="--tone:'+tone+';--mist:'+tone+'40;--rar:'+tc+'" onclick="pick('+j+')"><small>'+CTL.glyph('k:Digit'+(j+1)+'|')+'<span class="ty">'+type+'</span></small><svg aria-hidden="true" viewBox="0 0 160 110"><circle cx="80" cy="55" r="51" opacity=".3" stroke-dasharray="2 7"/>'+symbols[cat]+'</svg><strong>'+n+'</strong><span>'+txt+'</span><i>'+'★'.repeat(t+1)+' '+tn+'</i></button>'
}
function draft(){
 const p=room.P[0];offers=offerFor(p,room.lv);
 if(!offers.length){room.gate.delete(0);if(!room.gate.size)room.timer=1.3;return}
 showDraft(room.lv)
}
function showDraft(lv){
 $('reason').textContent='ROUND '+String(lv).padStart(2,'0')+' CLEAR   /   PICK ONE · IT WON\'T BE OFFERED AGAIN';
 $('cards').innerHTML=offers.map((i,j)=>upgradeCard(i,j)).join('');
 clearInput();$('draft').showModal();sound(330,.3,990,'square',.03)
}
function pick(j){if(!$('draft').open||offers[j]==null)return;if(Net.role==='client'){netSet({pk:[room.lv,j]})}else{grant(room.P[0],offers[j]);room.gate.delete(0);if(!room.gate.size)room.timer=1.3}offers=[];$('draft').close();clearInput();LOCK.want();sound(500,.25,1100)}
$('draft').oncancel=e=>e.preventDefault();
function selectCount(n,force){
 if(playing||(Net.role==='client'&&!force))return;
 count=n;
 room=Engine.mkRoom('solo',Math.max(4,n));
 T=tau/room.N;L=A*Math.tan(T/2);cache='';
 Engine.startGame(room);
 for(let el of $('seats').children)el.classList.toggle('active',+el.textContent===n);$('mode').textContent='SOLO  /  '+n+' PLAYERS';$('desc').textContent=typeof rulesDesc==='function'?rulesDesc():(['','','Duel','','Square','','Hexagon','','Octagon'][n])+' · You vs '+(n-1)+' bot'+(n===2?'':'s');
 if(typeof ensureView==='function')ensureView();
 if(Net.role==='host')netReseat();else if(Net.role)applyIdentity()}
$('depth').onclick=()=>{deep=!deep;$('depth').textContent=deep?'3D':'2.5D'};
function fire(){const p=room.P[0];if(Net.role==='client'){if(p.inv?.includes('bomb')||(p.m.bomb&&!(p.reload>0)))Net.bombN++;return}fireFor(0)}
function useItem(s,kind){if(Net.role==='client'){if(kind==='bomb')fire();else if(room.P[0].inv?.includes(kind))Net.itemQ=[(Net.itemQ?.[0]||0)+1,kind];return false}return kind==='bomb'?fireFor(s):Engine.useItem(room,s,kind)}
function ultimate(){const p=room.P[0];if(!(p.ult>=1))return;if(MEV.isGun(room,0)){note='NO ULTIMATE FOR THE MAFIA';until=clock+1.6;return}if(Net.role==='client'){Net.ultN=(Net.ultN||0)+1;return}p.ultQ=true}
function fireFor(s){
 const p=room.P[s],c=room.c;if(p.inv?.includes('bomb')&&Engine.useItem(room,s,'bomb')){if(s===0)sound(160,.22,820);return true}
 if(!p.m.bomb||p.reload>0||MEV.isGun(room,s)||room.fuse||room.ph!=='play')return false;
 p.reload=20;const th=p.aim*1.48,[x,y]=Engine.toW(c,s,p.u,450),[dx,dy]=Engine.toW(c,s,Math.sin(th),-Math.cos(th));
 room.balls.push(mkBall({id:room.nid++,x,y,vx:dx*610,vy:dy*610,last:s,bomb:6,bd:2,by:s}));if(s===0)sound(160,.22,820)
}

// ================= RULES (PLUS): game modes, bot levels, ball types, pick-ups, biome hazards =================
// Public API (documented in plus/features/EVENTS.md): GAME_MODES, BOT_LEVELS, PERSONAS, BALL_TYPES, PICKUPS, HAZARDS, RULES.
const GAME_MODES=[
 {id:'classic',name:'Classic',desc:'Rounds of waves and upgrade drafts. Last paddle standing wins.'},
 {id:'survival',name:'Survival',desc:'Endless. Bots come back after 8 s, you do not. Survive as long as you can.'},
 {id:'team',name:'Teams',desc:'Every other side is your team mate. Last team standing wins.',min:4},
 {id:'potato',name:'Hot Potato',desc:'Only ticking balls. Whoever touched it last when it blows loses a life.'},
 {id:'king',name:'King of the Bowl',desc:'3-minute points battle. Goals cost points, not lives. The leader wears the crown, scores double and draws the waves.'},
 {id:'daily',name:'Daily Challenge',desc:'Today\'s seed picks the arena, two twists and every roll. Same for everyone.'},
 {id:'practice',name:'Practice',desc:'No bots, lives never drop. Try every ball type, pick-up and hazard.'}];
const BOT_LEVELS=[
 {id:'easy',name:'Easy',desc:'Slow, forgiving bots that rarely shoot.',spd:.5,err:105,fire:.15,bank:0,react:.45,ult:.1},
 {id:'normal',name:'Normal',desc:'Relaxed bots that miss now and then.',spd:.68,err:70,fire:.4,bank:0,react:.22,ult:.3},
 {id:'hard',name:'Hard',desc:'Quicker bots that shoot back.',spd:.88,err:40,fire:.85,bank:0,react:.08,ult:.7},
 {id:'nightmare',name:'Nightmare',desc:'Good reads, full-charge corner shots, they hunt the leader.',spd:1.12,err:14,fire:1.6,bank:1,react:0,ult:1}];
const PERSONAS=[
 {id:'vulture',name:'Vulture',desc:'Shoots at whoever has the fewest lives',fire:1,hold:[.35,1.1]},
 {id:'brawler',name:'Brawler',desc:'Shoots often, at the leader',fire:1.7,hold:[.2,.6]},
 {id:'keeper',name:'Keeper',desc:'Defends first, shoots rarely',fire:.55,hold:[.3,.8]},
 {id:'sniper',name:'Sniper',desc:'Waits for full charge, aims at the corners',fire:.9,hold:[.9,1.6]},
 {id:'trick',name:'Trickster',desc:'Radial pulses and bank shots',fire:1.2,hold:[.35,1]}];
// r = radius, spd = speed factor, dmg = goal damage, grip = magnet grip factor, nomag = magnet-immune, col/em = look
const BALL_TYPES={
 hv:{name:'Heavy',r:13,spd:.82,dmg:2,grip:.4,mass:2.5,col:0x6a6e7e,em:.04},
 sp:{name:'Seed ball',ic:'leaf',col:0x7cc6d6,em:.18},
 gh:{name:'Mirage ball',ic:'ghost',col:0xc4cbe6,em:.35},
 au:{name:'Money ball',ic:'coin',col:0xe8b83c,em:.4,dmg:0},
 sl:{name:'Slippery ball',ic:'drop',col:0x9bd88a,em:.15,nomag:1},
 zz:{name:'Firefly',col:0xd08ac8,em:.18},
 mi:{name:'Mini',r:6,spd:1.22,dmg:1/3,col:0xf2efe6,em:.25},
 md:{name:'Health ball',ic:'heart',col:0x6fd89e,em:.3},
 gi:{name:'Boss ball',ic:'skull',r:28,spd:.62,dmg:5,grip:.12,mass:6,col:0xa84a3c,em:.12},
 gv:{name:'Gravity ball',ic:'orbit',r:12,spd:.9,mass:2,col:0x9a86e0,em:.4},
 sm:{name:'Smoke ball',ic:'cloud',r:11,col:0xb4b8c4,em:.12},
 // map-event balls (mapev.js)
 fb:{name:'Fireball',ic:'fire',r:12,spd:1.05,dmg:2,col:0xf07a30,em:.6},fr:{name:'Freeze ball',ic:'snow',r:11,col:0x9fdcf4,em:.35},co:{name:'Comet',ic:'bolt',r:9,spd:1.75,col:0xcfe8ff,em:.7},bu:{name:'Mafia bullet',r:7,spd:2,dmg:1/3,col:0xe8c45a,em:.5},pt:{name:'Hot potato',ic:'bomb',r:11,col:0xe8743a,em:.35},su:{name:'Super ball',ic:'star',r:20,spd:1.1,dmg:2,grip:.6,mass:4,col:0xf6e27a,em:.55},mr:{name:'Moon rock',r:17,spd:.7,dmg:2,grip:.6,mass:2.4,col:0x9a9aa0,em:.06}};
const BT_KEYS=Object.keys(BALL_TYPES),LV_BY=Object.fromEntries(BOT_LEVELS.map(l=>[l.id,l]));
// Every ball has the same fields from birth: the browser can then run the ball code at full speed. New per-ball fields go in here (0 / -1 / null = not set).
const BALL0={x:.5,y:.5,z:.5,vx:.5,vy:.5,vz:.5,hot:.5,bolt:.5,surge:.5,seek:.5,cz:.5,spn:.5,bomb:.5,xd:.5,tx:.5,ty:.5,zt:.5,ht:.5,hcd:.5,wcd:.5};
for(const k in BALL0)BALL0[k]=0;Object.assign(BALL0,{id:0,last:-1,prev:-1,cap:-1,pcap:-1,hs:-1,slot:0,t:'x',bk:0,zs:0,bd:0,by:-1,brk:0,web:0,ev:0,dead:false,trail:[]});BALL0.t=0;BALL0.trail=null;
const mkBall=o=>Object.assign({...BALL0},o);
{const q=mkBall({});for(const k in q){const v=q[k];q[k]=1;q[k]=v}} // tells the browser that every field changes later
const PICKUPS={
 sh:{name:'Shield',g:'S',col:'#8fc3d9'},wd:{name:'Wide',g:'W',col:'#f0b44c'},sl:{name:'Stasis',g:'T',col:'#9aa7e8'},mb:{name:'Multiball',g:'M',col:'#7cc6d6'},
 fz:{name:'Freeze',g:'F',col:'#cfe8f0'},hp:{name:'Heal',g:'H',col:'#6fd89e'},mg:{name:'Magnet+',g:'C',col:'#e08ab8'},bn:{name:'Bounty',g:'$',col:'#e8b83c'},bm:{name:'Bomb',g:'B',col:'#e07050'}};
const PU_KEYS=Object.keys(PICKUPS);
const HAZARDS={vn:{name:'Vines',col:'#5f9a4a'},sd:{name:'Sand trap',col:'#c8a060'},dd:{name:'Dust devil',col:'#d8b880'},ic:{name:'Ice slide',col:'#bfe4f2'},ip:{name:'Ice pillar',col:'#e6f6fc'},gw:{name:'Gravity well',col:'#9a86e0'}};
const HZ_KEYS=Object.keys(HAZARDS);
const TRICKS=['BANK','TRICK SHOT','REVENGE','MULTI','KO','GOLD STEAL','GOLD'];
const DAILY_TWISTS=[['swift','Swift balls +15%'],['ghosts','Power balls everywhere'],['giants','A boss every round'],['bounty','Double pick-ups'],['wide','Every paddle +20%'],['heavy','Heavy metal'],['storm','Hazards from the start, stronger']];
const RULES=(()=>{
 let s={};try{s=JSON.parse(localStorage.swarmRules||'{}')}catch{}
 const R={mode:'classic',diff:'normal',types:1,pickups:1,hazards:1,assist:0,brk:1,mix:0,...s,remote:null};
 if(!GAME_MODES.some(m=>m.id===R.mode))R.mode='classic';if(!BOT_LEVELS.some(m=>m.id===R.diff))R.diff='normal';
 R.save=()=>{try{localStorage.swarmRules=JSON.stringify({mode:R.mode,diff:R.diff,types:R.types,pickups:R.pickups,hazards:R.hazards,assist:R.assist,brk:R.brk,mix:R.mix})}catch{}};
 // current effective rules (a guest uses the host's)
 R.cur=()=>R.remote||R;
 R.modeInfo=id=>GAME_MODES.find(m=>m.id===(id||R.cur().mode))||GAME_MODES[0];
 R.diffInfo=id=>BOT_LEVELS.find(m=>m.id===(id||R.cur().diff))||BOT_LEVELS[1];
 // SOCIAL's menu (#botLv, INP.bots 0..3) and RULES share one difficulty
 R.diffNow=()=>{try{if(typeof INP==='object'&&INP&&BOT_LEVELS[INP.bots])return BOT_LEVELS[INP.bots].id}catch{}return R.diff};
 R.pack=()=>[R.mode,R.diffNow(),+R.types,+R.pickups,+R.hazards,+R.assist,+R.brk,+R.mix];
 R.unpack=a=>Array.isArray(a)?{mode:String(a[0]),diff:String(a[1]),types:+a[2],pickups:+a[3],hazards:+a[4],assist:+a[5],brk:+(a[6]??1),mix:+(a[7]||0)}:null;
 R.daySeed=(d=new Date())=>d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
 R.daily=(seed=R.daySeed())=>{const rng=mulberry(seed),biomes=['Space','Jungle','Desert','Glacier'],biome=biomes[Math.floor(rng()*4)],t=[...DAILY_TWISTS];const a=t.splice(Math.floor(rng()*t.length),1)[0],b=t.splice(Math.floor(rng()*t.length),1)[0];
  return {seed,biome,twists:[a[0],b[0]],text:[a[1],b[1]],best:R.best('daily-'+seed).score||0}};
 R.best=k=>{try{return JSON.parse(localStorage.swarmRulesBest||'{}')[k]||{}}catch{return {}}};
 R.record=(k,o)=>{let all={};try{all=JSON.parse(localStorage.swarmRulesBest||'{}')}catch{}const b=all[k]||{},nb={};let better=false;
  for(const f in o){if(o[f]>0&&!(o[f]<=(b[f]??0))){nb[f]=1;better=true}b[f]=Math.max(o[f],b[f]??0)}all[k]=b;try{localStorage.swarmRulesBest=JSON.stringify(all)}catch{}return better?nb:null};
 // set('mode','survival') / set('diff','hard') / set('hazards',0) ... the UI calls this; it re-seats the arena when needed
 R.set=(k,v)=>{if(typeof playing!=='undefined'&&playing)return;if(Net.role==='client')return;R[k]=k==='mode'||k==='diff'?String(v):+v;R.save();
  if(k==='mode'&&v==='daily'){const d=R.daily();if(typeof $==='function'&&$('realm')&&$('realm').value!==d.biome){$('realm').value=d.biome;$('realm').dispatchEvent(new Event('change'))}if(count!==6)selectCount(6)}
  if(k==='mode'&&v==='team'&&count<4)selectCount(4);
  if(typeof rulesMenuSync==='function')rulesMenuSync();if(Net.role==='host'&&typeof netLobby==='function')netLobby()};
 return R})();
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

const Engine = (() => {
  const DT = 1 / 240, MAXHOLD = 4, tau = 2 * Math.PI;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mk = o => { o.PY = o.A - 24; o.cs = []; o.sn = []; for (let s = 0; s < o.N; s++) { const a = s * 2 * Math.PI / o.N; o.cs.push(Math.cos(a)); o.sn.push(Math.sin(a)); }
    o.L = o.A * Math.tan(Math.PI / o.N); o.T = Math.max(38, o.L * .1); o.RF = o.T / Math.tan(Math.PI / o.N); o.G = o.L - o.T; // every corner is a smooth arc (radius RF) that starts where the goal mouth ends
    o.SP = Math.sqrt(o.L / 215); o.PW = 55 * o.SP; return o; };
  const BASE = { A: 520, BR: 10, LIVES: 6, MR: 125, drop: 190, rim: 160, botBase: 318, gap: 0.40,
      base: lv => Math.min(330 + 26 * lv, 640) * cfg.speed, BOWL: 46, BOWLZ: 150,
      // The centre bowl pushes balls out in waves: 1, 2, 3, 3, then the rest of the round in waves of up to 5. 'Balls per round' scales it (more balls = bigger waves up to 8, then more waves).
      waves: lv => { const w = [1, 2, 3, 3]; let extra = Math.round(.4 * Math.min(78, (lv - 1) * 8 + Math.max(0, count - 4) * 2)); while (extra > 0) { const n = Math.min(5, extra);
        w.push(n); extra -= n; } return w; } };
  const CFGS = {}; for (const n of [4, 6, 8]) CFGS[n] = mk({ ...BASE, N: n });
  const toL = (c, s, x, y) => [x * c.cs[s] + y * c.sn[s], -x * c.sn[s] + y * c.cs[s]];
  const toW = (c, s, x, y) => [x * c.cs[s] - y * c.sn[s], x * c.sn[s] + y * c.cs[s]];
  // Cast a ray from a world point; returns [hitX, hitY, side, distance]
  function rayHit(c, x, y, dx, dy) {
    let best = [x, y, 0, Infinity];
    for (let i = 0; i < c.N; i++) { const m = dy * c.cs[i] - dx * c.sn[i]; if (m > 1e-6) { const d = (c.A + x * c.sn[i] - y * c.cs[i]) / m; if (d < best[3]) best = [x + dx * d, y + dy * d, i, d]; } }
    return best;
  }
  const newP = c => ({ m:newMods(),taken:new Set(),picks:0,guard:0,reload:0,aim:0,disabled:false,u: 0, tu: 0, vu: 0, lives: c.LIVES, score: 0, pulse:false, mag: false, pull:false, alt:false, fire:false, fast: false, ch: 0, cd: 0, held:0, name: 'BOT', bt: 0,
    fx:{}, cb:0, team:-1, pers:0, ls:0, rs:0, nem:-1, lg:-9, pc:0, ult:0, ultQ:false, shd:0, ultk:'shield', tack:null, tc:0, tacQ:null, twn:0, twu:0, ovr:0, brk:0, brt:0, brg:0, bkid:0, bkat:0, dsh:0, dtx:0, pw:0, v0:0, rt:0, ml:0, shE:-9, bw:false, mv:0, inv:[], chip:0, gr:0, sut:-1, sun:0, st:{h:0,g:0,ko:0,cb:0,pu:0,tr:0,gf:0,ga:0,hits:0,saves:0} });
  function mkRoom(code, N) {
    const c = CFGS[N];
    return { code, N, c, clients: new Set(), seats: Array(N).fill(null), P: Array.from({ length: N }, () => newP(c)),
      ph: 'lobby', lv: 1, balls: [], nid: 1, spawned: 0, total: 0, spT: 0, waves: [], wk: [], wi: 0, aim: { seats: [0], ang: 0 }, timer: 0, ev: [], tick: 0, win: -1, gate: new Set(),
      mode:'classic', diff:'normal', opt:{types:1,pickups:1,hazards:1,assist:0,brk:1}, gt:0, kt:0, crown:-1, wt:-1, miss:0, pu:[], tb:[], puT:0, hz:[], tw:[], biome:'Space' };
  }
  function resetPlayers(r) { r.P.forEach((p, i) => { Object.assign(p, newP(r.c), { name: r.seats[i] ? 'YOU' : 'BOT', pers: i % PERSONAS.length }); }); }
  const mates = (r, a, b) => r.mode === 'team' && a >= 0 && b >= 0 && r.P[a].team === r.P[b].team;
  const BT = b => BALL_TYPES[b.t] || NOBT, NOBT = {};
  const rad = b => (b.t && BALL_TYPES[b.t].r) || 10, mass = b => BT(b).mass || (rad(b) / 10) ** 2; // weight: by kind, else by size
  // ---- solid ships: the body is as wide as the paddle and as deep as the model, with round front corners (HR). Behind its middle the flanks run
  // straight on to the goal line, so nothing gets wedged behind a ship. Positions are relative to the middle of the ship, y < 0 = in front of it. ----
  const HD = 17.5, HR = 14, hn = [0, -1]; // half depth, corner radius, normal found by the last gap()
  function gap(w, x, y, br) { // free space between the hull and a ball of radius br
    const k = Math.min(HR, w), sg = x < 0 ? -1 : 1, qx = Math.abs(x) - w + k, qy = (y < 0 ? -y : 0) - HD + k;
    if (qx > 0 && qy > 0) { const d = Math.hypot(qx, qy); hn[0] = sg * qx / d; hn[1] = -qy / d; return d - k - br; }
    if (qy >= qx) { hn[0] = 0; hn[1] = -1; return qy - k - br; }
    hn[0] = sg; hn[1] = 0; return qx - k - br;
  }
  // first touch on the way from (x,y) to (x+mx,y+my): 0..1, or -1. No speed is too fast for it.
  function sweep(w, x, y, mx, my, br) {
    const len = Math.hypot(mx, my) || 1e-9; let t = 0;
    for (let i = 0; i < 14; i++) { const g = gap(w, x + mx * t, y + my * t, br); if (g < .02) return t; if ((t += g / len) > 1) return -1; }
    return t;
  }
  // push a ball out of every ship; bounce = also turn it round (guests, between two snapshots)
  function clear(r, b, bounce) {
    const c = r.c, br = rad(b);
    for (let s = 0; s < r.N; s++) { const p = r.P[s], ly = -b.x * c.sn[s] + b.y * c.cs[s]; if (!(p.lives > 0) || ly < c.PY - HD - br || ly > c.A) continue;
      const cs = c.cs[s], sn = c.sn[s], lx = b.x * cs + b.y * sn, g = gap(width(p), lx - p.u, ly - c.PY, br); if (g >= 0) continue;
      const nx = hn[0], ny = hn[1], X = lx - nx * g, Y = ly - ny * g; b.x = X * cs - Y * sn; b.y = X * sn + Y * cs;
      if (bounce) { const vx = b.vx * cs + b.vy * sn, vy = -b.vx * sn + b.vy * cs, vn = (vx - (p.vu || 0)) * nx + vy * ny; if (vn < 0) { const U = vx - 2 * vn * nx, V = Math.min(vy - 2 * vn * ny, 0); b.vx = U * cs - V * sn; b.vy = U * sn + V * cs; } } }
  }
  // spin bends the path a little and wears off
  const curve = (b, dt) => { const a = b.spn * dt, vx = b.vx; b.vx -= b.vy * a; b.vy += vx * a; b.spn *= 1 - 1.4 * dt; if (Math.abs(b.spn) < .01) b.spn = 0; };
  // where and when a ball reaches the front of seat 0's ship: [x, seconds]
  function arrive(c, b) {
    const Y = c.PY - HD - rad(b), t = (Y - b.y) / b.vy; if (!b.spn || t <= 0) return [b.x + b.vx * Math.max(0, t), Math.max(0, t)];
    const q = { x: b.x, y: b.y, vx: b.vx, vy: b.vy, spn: b.spn }, h = t / 8; let T = 0;
    while (T < t * 2) { curve(q, h); if (q.vy < 20) break; if (q.y + q.vy * h >= Y) { const l = (Y - q.y) / q.vy; return [q.x + q.vx * l, T + l]; } q.x += q.vx * h; q.y += q.vy * h; T += h; }
    return [b.x + b.vx * t, t];
  }
  // ships have weight: they pick up speed, brake and settle. Returns the way made in dt; max = top speed, k = how tightly it follows.
  function glide(p, to, max, dt, k = 32) {
    let d = 0; if (!(dt > 0)) return 0; // the first frame of a match can come with a small negative dt
    for (let n = Math.ceil(dt / .005), h = dt / n; n > 0; n--) { const a = Math.max(max, Math.abs(p.v0 || 0), 200) * 40 * h, want = Math.max(-max, Math.min(max, (to - p.u - d) * k)); p.v0 = (p.v0 || 0) + Math.max(-a, Math.min(a, want - (p.v0 || 0))); d += p.v0 * h; }
    return d;
  }
  const SLOT = [[0, 0], [-21, 0], [21, 0], [-10.5, -19], [10.5, -19], [-31.5, -19], [31.5, -19], [0, -38]]; // how held balls stack in front of the ship
  // Pick who the next wave is aimed at: consecutive living players, rotating every wave.
  // 1 ball -> one player, 3 -> three neighbours, bigger waves cover everyone. r.aim.ang = direction the bowl tips.
  function nextAim(r) {
    const c = r.c, al = r.P.map((p, i) => p.lives > 0 && !p.disabled ? i : -1).filter(i => i >= 0);
    if (!al.length) { r.aim = { seats: [0], ang: Math.PI / 2 }; return; }
    r.wrot = ((r.wrot ?? Math.floor(Math.random() * al.length)) + 1 + Math.floor(Math.random() * 2)) % al.length;
    const n = Math.min(r.waves[r.wi] || 1, al.length), seats = [];
    for (let k = 0; k < n; k++) seats.push(al[(r.wrot + k) % al.length]);
    // bowl mercy: a single ball usually skips someone on their last life
    if (n === 1 && al.length > 1 && r.P[seats[0]].lives === 1 && r.mode !== 'practice' && Math.random() < .6) seats[0] = al[(r.wrot + 1) % al.length];
    // King of the Bowl: the crown always draws fire
    if (r.mode === 'king' && r.crown >= 0 && r.P[r.crown].lives > 0 && !seats.includes(r.crown)) seats[0] = r.crown;
    let sx = 0, sy = 0; for (const s of seats) { const [x, y] = toW(c, s, 0, c.A); sx += x; sy += y; }
    r.aim = { seats, ang: Math.hypot(sx, sy) > 1 ? Math.atan2(sy, sx) : Math.atan2(...toW(c, seats[0], 0, c.A).reverse()) };
  }
  const twist = (r, k) => r.mode === 'daily' && r.tw.includes(k);
  // Biome hazards: static ones get a world position, moving ones orbit the centre (o = radius, a = phase, w = rad/s)
  function mkHazards(r) {
    r.hz = []; if (!r.opt.hazards || r.mode === 'potato') return;
    const a0 = Math.random() * tau, H = (k, rad, ang, size, w) => r.hz.push(w ? { k, x: 0, y: 0, r: size, o: rad, a: ang, w } : { k, x: Math.cos(ang) * rad, y: Math.sin(ang) * rad, r: size });
    const b = r.biome;
    if (b === 'Jungle') for (let i = 0; i < 3; i++) H('vn', rnd(200, 260), a0 + i * tau / 3, 62);
    else if (b === 'Desert') { H('sd', 215, a0, 58); H('sd', 215, a0 + Math.PI, 58); H('dd', 265, a0 + Math.PI / 2, 50, .22); }
    else if (b === 'Glacier') { H('ic', 240, a0, 76); H('ic', 240, a0 + Math.PI, 76); H('ip', 300, a0 + Math.PI / 2, 16); H('ip', 300, a0 - Math.PI / 2, 16); }
    else if (b === 'Space') { H('gw', 230, a0, 170, .16); H('gw', 230, a0 + Math.PI, 170, .16); }
  }
  function c0BowlZ(r) { r.c.BOWLZ = Math.max(60, Math.min(320, +cfg.bowlH || 150)); }
  const hzPos = (r, h) => h.o ? [Math.cos(h.a + h.w * r.gt) * h.o, Math.sin(h.a + h.w * r.gt) * h.o] : [h.x, h.y];
  function setup(r) {
    r.solo=0; r.fuse=0; r.waves = r.c.waves(r.lv); r.wk = r.waves.map(() => 0);
    if (r.mode === 'potato') { r.waves = Array(Math.round(.4 * (3 + Math.min(r.lv, 5)))).fill(1); r.wk = r.waves.map(() => 'pot'); }
    else if (r.lv >= 2) {
      const ins = (at, n, k) => { at = Math.min(at, r.waves.length); r.waves.splice(at, 0, n); r.wk.splice(at, 0, k); };
      if (r.lv % 4 === 2) { if (r.opt.types) { const k = BIO.mixed(r) || r.biome === 'Reef' ? 'mi' : BIO.sig(r); ins(3, k === 'mi' ? 6 : 3, k); } } // power wave: the map's own ball, minis on the reef
      if (r.lv % 4 === 3 && r.opt.types) ins(2, 2, BIO.sig(r));
      if (r.lv % 4 === 0 || twist(r, 'giants')) ins(99, 1, 'gi'); // boss
    }
    const q = +cfg.ballR || 1;
    if (q !== 1) { const w = [], k = []; let c = 0; r.waves.forEach((n, i) => { if (r.wk[i] === 'gi') { w.push(n); k.push('gi'); return; }
      c += n * q; let m = Math.round(c); c -= m; while (m > 0) { const x = Math.min(8, m); w.push(x); k.push(r.wk[i]); m -= x; } }); if (!w.length) { w.push(1); k.push(0); } r.waves = w; r.wk = k; }
    c0BowlZ(r);
    if (r.lv > 1 && r.rounds) r.P.forEach((p, i) => { if (p.disabled) return; const ml = p.ml || r.c.LIVES; if (p.lives < ml) { const was = p.lives; p.lives = ml; p.chip = 0; p.rs = 0; p.cb = 0; if (was <= 0) { const [x, y] = toW(r.c, i, 0, r.c.A); r.ev.push(['rsp', Math.round(x), Math.round(y), i]); } } });
    r.wi = 0; r.total = r.waves.reduce((a, b) => a + b, 0); r.spawned = 0; r.spT = 2.6; r.pour = null; r.balls = []; r.pu = []; r.puT = 10;
    mkHazards(r); nextAim(r); MEV.reset(r); LOADOUT.reset(r, true);
    if (r.opt.assist) r.P.forEach((p, i) => { if (r.seats[i] && p.lives > 0) p.guard = Math.max(p.guard, 1); });
  }
  function startGame(r) {
    const human = r.seats.some(Boolean), cur = RULES.cur();
    r.mode = human ? cur.mode : 'classic'; r.diff = human ? (RULES.remote ? cur.diff : RULES.diffNow()) : 'normal';
    if (r.mode === 'team' && (count < 4 || r.N < 4)) r.mode = 'classic';
    r.opt = { types: human ? +cur.types : 1, pickups: human ? +cur.pickups : 0, hazards: human ? +cur.hazards : 1, assist: human ? +cur.assist : 0, brk: human ? +(cur.brk ?? 1) : 1, mix: human ? +(cur.mix || 0) : 0 };
    r.biome = typeof themeKey === 'function' ? themeKey() : 'Space'; r.tw = []; r.rng = null;
    if (r.mode === 'daily') { const d = RULES.daily(); r.tw = d.twists; r.seed = d.seed; r.rng = mulberry(d.seed); r.opt = { types: 1, pickups: 1, hazards: 1, assist: 0, brk: 1 }; }
    resetPlayers(r);offers=[]; LOADOUT.deal(r); try { if (typeof applyIdentity === 'function') applyIdentity(); } catch {}
    let couch = -1; try { if (!Net.role && typeof INP === 'object' && INP && INP.couch) couch = r.N / 2; } catch {}
    r.P.forEach((p,i)=>{if(count===2 && i%2){p.disabled=true;p.lives=0} p.team = r.mode === 'team' ? i % 2 : -1;
      if (r.mode === 'practice' && !r.seats[i] && i !== couch) { p.disabled = true; p.lives = 0; }
      if (twist(r, 'wide')) p.m.width += .2; });
    r.rounds = ['classic', 'team', 'potato', 'daily'].includes(r.mode) ? Math.max(1, Math.min(15, Math.round(+cfg.rounds || 5))) : 0; r.P.forEach(p => p.ml = 0);
    r.lv = 1; r.mt = 0; r.gt = 0; r.kt = 0; r.crown = -1; r.wt = -1; r.miss = 0; r.win = -1; r.gate=new Set(); r.me = null; setup(r); r.ph = 'play'; r.ev.push(['lv',1]);
  }

  // mode: 'shot' = aimed power shot (pulse pressed while magnet held), 'minor' = magnet released without pulse, 'radial' = pulse on its own
  function shoot(r, s, mode) {
    const q = trigger(r, s, mode), had = mode === 'shot' ? r.balls.filter(b => b.cap === s && !b.bomb && b.t !== 'gi' && b.t !== 'su' && !(b.z > 0)) : 0;
    for (const b of r.balls) fling(r, b, s, q); { const k = mode === 'shot' && q.f > .85 && r.balls.find(b => b.brk === s + 1 && b.bolt > .28); if (k) r.ev.push(['bks', Math.round(k.x), Math.round(k.y), s]); }
    if (had.length) superShot(r, s, q, had); return q;
  }
  // Three aimed shots at the same rival: the third one turns a ball into a super ball (2x as big, 2x the damage).
  function aimedAt(r, s, th) {
    const c = r.c; let [x, y] = toW(c, s, r.P[s].u, c.PY), [dx, dy] = toW(c, s, Math.sin(th), -Math.cos(th));
    for (let k = 0; k < 2; k++) { const [hx, hy, i] = rayHit(c, x, y, dx, dy); if (i !== s && r.P[i].lives > 0 && Math.abs(hx * c.cs[i] + hy * c.sn[i]) < c.G) return mates(r, i, s) ? -1 : i;
      const nx = -c.sn[i], ny = c.cs[i], q = dx * nx + dy * ny; dx -= 2 * q * nx; dy -= 2 * q * ny; x = hx - nx * 2; y = hy - ny * 2; }
    return -1;
  }
  function superShot(r, s, q, had) {
    const p = r.P[s], v = aimedAt(r, s, q.theta); if (v < 0 || MEV.is(r, 'City')) return;
    p.sun = p.sut === v ? p.sun + 1 : 1; p.sut = v; const b = had.find(b => !b.t) || had[0];
    if (p.sun >= 3) { p.sun = 0; b.t = 'su'; clear(r, b); }
    r.ev.push(['su', Math.round(b.x), Math.round(b.y), s, p.sun || 3, v]);
  }
  function trigger(r, s, mode) {
    const c = r.c, p = r.P[s], radial = mode === 'radial', q = Math.min(1, p.ch / (radial ? pulseCharge(p) : charge(p)));
    const f = mode === 'shot' ? Math.max(.45, q) : mode === 'minor' ? 0 : Math.max(.35, q); // a quick tap still gives a real pulse
    p.mag = false; p.pulse = false; p.held = 0; p.ch = 0;
    const cdv = (mode === 'minor' ? cfg.magCool ?? .3 : radial ? cfg.pulseCool : cfg.cool) * (mode === 'minor' ? 1 : Math.max(.2, 1 - p.m.cool));
    if (radial) p.pc = cdv; else p.cd = cdv;
    const range = radial ? pulseRange(p) : reach(p), theta = p.aim * 1.48;
    const [ox, oy] = toW(c, s, p.u, c.PY), [adx, ady] = toW(c, s, Math.sin(theta), -Math.cos(theta)), hit = rayHit(c, ox, oy, adx, ady);
    r.ev.push([mode === 'minor' ? 'mp' : 'bl', Math.round(ox), Math.round(oy), s, f, radial ? 'r' : 0]);
    if (radial) r.ev.push(['pulse', Math.round(ox), Math.round(oy), s, Math.round(range), f]);
    return { mode, radial, f, range, theta, hx: hit[0], hy: hit[1], u: p.u, vu: p.vu };
  }
  function fling(r, b, s, q) {
      if (b.z > 0) return;
      const c = r.c, p = r.P[s], held = b.cap === s, { mode, radial, f, range, theta } = q, cs = c.cs[s], sn = c.sn[s], lx = b.x * cs + b.y * sn, ly = -b.x * sn + b.y * cs;
      const dd = Math.hypot(lx - q.u, ly - c.PY); if (dd > range) return;
      const fall = radial ? Math.max(.15, 1 - dd / range) : 1;
      let dx, dy;
      if (radial) { dx = lx - q.u + q.vu * .035; dy = ly - (c.A + 30); } else { dx = Math.sin(theta); dy = -Math.cos(theta); }
      const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      const sp = (mode === 'minor' ? c.base(r.lv) * 1.2 : Math.min(2300, (c.base(r.lv) * (radial ? .9 + .65 * fall : 1.55) + 760 * f * fall * (radial ? cfg.pulsePow : cfg.power)) * (1 + p.m.shot + (radial ? .1 : .15)))) * (b.t === 'gi' ? .6 : b.t === 'hv' ? .85 : 1);
      b.vx = (dx * cs - dy * sn) * sp; b.vy = (dx * sn + dy * cs) * sp; if (b.brk) BREAKER.pushed(r, s, b, mode); touch(b, s); b.cap = -1; b.bk = b.spn = 0;
      if (mode === 'minor') { b.surge = .35; }
      else { b.bolt = .29; b.trail = []; if (f > .85 || p.ovr > 0) { b.hot = 3; b.xd = p.m.dmg; if (held && mode === 'shot' && f > .85 && r.opt.brk) BREAKER.arm(r, b, s); } if (!radial && p.m.seek) { b.seek = 1.5; b.tx = q.hx; b.ty = q.hy; } }
  }

  function pickTarget(r, s) {
    const opts = r.P.map((p, i) => i).filter(i => i !== s && r.P[i].lives > 0 && !mates(r, i, s));
    if (!opts.length) return -1;
    const per = PERSONAS[r.P[s].pers]?.id, nm = r.diff === 'nightmare';
    if (r.mode === 'king' && r.crown >= 0 && opts.includes(r.crown) && Math.random() < .6) return r.crown;
    if (per === 'brawler' || (nm && Math.random() < .5)) { opts.sort((a, b) => r.P[b].score - r.P[a].score + (r.seats[b] ? 30 : 0) - (r.seats[a] ? 30 : 0)); return opts[0]; }
    if (per === 'sniper' || per === 'keeper' || per === 'trick') return opts[Math.floor(Math.random() * opts.length)];
    opts.sort((a, b) => r.P[a].lives - r.P[b].lives + (Math.random() - .5) * 8);
    return opts[0];
  }
  // Where (local x) a ball will cross my paddle line, following up to `bounces` wall reflections; null if it never comes.
  function predict(r, s, b, bounces) {
    const c = r.c; let x = b.x, y = b.y, sp = Math.hypot(b.vx, b.vy); if (sp < 30) return null; let dx = b.vx / sp, dy = b.vy / sp, dist = 0;
    for (let k = 0; k <= bounces; k++) {
      const [hx, hy, i, d] = rayHit(c, x, y, dx, dy); dist += d;
      if (i === s) { const [lx] = toL(c, s, hx, hy); return [lx, dist / sp]; }
      const nx = -c.sn[i], ny = c.cs[i], dot = dx * nx + dy * ny; dx -= 2 * dot * nx; dy -= 2 * dot * ny; x = hx - nx * 2; y = hy - ny * 2;
    }
    return null;
  }
  function botThink(r, s) {
    const c = r.c, p = r.P[s], L = LV_BY[r.diff] || BOT_LEVELS[1], per = PERSONAS[p.pers] || PERSONAS[0];
    if (r.ph !== 'play') { p.tu = 0; p.pull = p.alt = false; return; }
    if (L.react && (p.rt = (p.rt || 0) - DT) > 0 && !p.mag) return; // easy bots react late
    if (L.react) p.rt = L.react * rnd(.6, 1.4);
    let best = null, bt = 1e9, near = 0;
    const errK = L.err / 25, cs = c.cs[s], sn = c.sn[s], RC = reach(p) * .9;
    for (const b of r.balls) {
      if (b.z > 0 || b.web || b.mn || MEV.blind(r, s, b) || LOADOUT.smoked(r, s, b) || (b.t === 'gh' && L.id === 'easy' && !ghostVis(r, b))) continue;
      const lx = b.x * cs + b.y * sn, ly = -b.x * sn + b.y * cs, vx = b.vx * cs + b.vy * sn, vy = -b.vx * sn + b.vy * cs;
      if (Math.hypot(lx - p.u, ly - c.PY) < RC) near++;
      const jit = ((b.id * 37 + s * 5 + (b.bk || 0) * 3) % 11 - 5) * 5 * errK;
      if (vy > 10 && ly < c.PY) { const t = (c.PY - ly) / vy; if (t < bt) { bt = t; best = Math.max(-c.G, Math.min(c.G, lx + vx * t)) + jit; } }
      else if (L.bank) { const q = predict(r, s, b, L.bank); if (q && q[1] < bt) { bt = q[1]; best = Math.max(-c.G, Math.min(c.G, q[0])) + jit; } }
    }
    if (best === null && per.id === 'keeper') best = 0;
    if (p.ult >= 1 && r.ph === 'play') { const [ox, oy] = toW(c, s, p.u, c.PY); let k = 0; for (const b of r.balls) if (Math.hypot(b.x - ox, b.y - oy) < .5 * c.A) k++; if ((k >= 3 || (k >= 1 && p.lives <= 1)) && Math.random() < L.ult * .02) p.ultQ = true; }
    if (p.inv.length && p.inv[0] === 'bomb' && r.ph === 'play' && Math.random() < .004) { const tg = pickTarget(r, s); if (tg >= 0) { const [gx, gy] = toW(c, tg, 0, c.A), [lx, ly] = toL(c, s, gx, gy); p.aim = Math.max(-1, Math.min(1, Math.atan2(lx - p.u, -(ly - c.PY)) / 1.48)); useItem(r, s, 'bomb'); } }
    else if (p.inv.length && near && Math.random() < .004) useItem(r, s, p.inv[0]);
    p.tu = (best === null ? 0 : best) / (c.G - width(p));
    if (p.mag && p.pulse) { p.alt = p.held < pulseCharge(p); return; } // trickster: release the radial pulse once charged
    if (p.mag && !p.pulse) {
      p.pull = true; p.bt -= DT;
      if (p.bt <= 0 && (L.id !== 'nightmare' || p.ch >= charge(p) || p.held > 2)) {
        const tg = pickTarget(r, s), wide = per.id === 'sniper' || L.id === 'nightmare' ? rnd(.6, .9) * (Math.random() < .5 ? -1 : 1) : rnd(-.6, .6);
        if (tg >= 0) { const [gx, gy] = MEV.target(r, s) || toW(c, tg, wide * c.G, c.A), [lx, ly] = toL(c, s, gx, gy); p.aim = Math.max(-1, Math.min(1, Math.atan2(lx - p.u, -(ly - c.PY)) / 1.48)); }
        if (Math.random() < .75 + (L.fire > 1 ? .2 : 0)) p.fire = true; else p.pull = false;
      }
    } else {
      p.pull = false; p.alt = false;
      const skill = Math.min(1, .3 + r.lv * .07), rate = .0035 * (1 + 2 * skill) * L.fire * per.fire;
      if (p.pc <= 0 && near >= 2 && per.id === 'trick' && Math.random() < rate * .6) { p.alt = true; return; }
      if (p.cd <= 0 && near >= 1 && Math.random() < rate) { p.pull = true; p.bt = rnd(per.hold[0], per.hold[1]); }
    }
  }
  const ghostVis = (r, b) => ((r.gt * .9 + b.id * .37) % 1) < .58;
  // ---- ball types, pick-ups and scoring helpers ----
  function pickType(r, kind) {
    if (kind && kind !== 'pot') return kind;
    if (!r.opt.types) return 0;
    const pr = r.mode === 'practice' ? .5 : r.lv < 2 ? (r.spawned > 3 ? .22 : 0) : Math.min(.55, .3 + .04 * (r.lv - 2));
    if (Math.random() >= pr) return 0;
    const pool = BIO.balls(r);
    if (twist(r, 'ghosts') && Math.random() < .6) return BIO.sig(r); if (twist(r, 'heavy')) pool.push('hv', 'hv', 'hv', 'hv');
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const clone = (r, b, ang) => { const ca = Math.cos(ang), sa = Math.sin(ang); return Object.assign(mkBall(b), { id: r.nid++, vx: b.vx * ca - b.vy * sa, vy: b.vx * sa + b.vy * ca, t: 0, brk: 0, trail: [], cap: -1 }); };
  function split(r, b, add) { add.push(clone(r, b, .38), clone(r, b, -.38)); b.t = 0; r.ev.push(['sp', Math.round(b.x), Math.round(b.y), b.last]); }
  function trick(r, s, code, pts, x, y) { if (s < 0) return; const p = r.P[s]; p.score += pts; p.st.tr++; r.ev.push(['tr', Math.round(x), Math.round(y), s, code, pts]); }
  // A launched bomb takes b.bd lives (item 3, card 2) from whoever touched it last; if nobody returned it, the thrower loses 1.
  const bombDmg = (b, s) => b.bd ? (b.by === s ? 1 : b.bd) : 1;
  function blast(r, b) {
    const o = r.P[b.last]; if (!(o?.lives > 0)) return 0;
    const n = bombDmg(b, b.last), K = b.by >= 0 && b.by !== b.last && !mates(r, b.by, b.last) ? r.P[b.by] : null;
    if (r.mode === 'king') { o.score = Math.max(0, o.score - 150 * n); if (K) K.score += 100 * n; return 0; }
    if (r.mode === 'practice' && r.seats[b.last] || o.gr > 0 || MEV.is(r, 'City')) return 0;
    o.lives = Math.max(0, o.lives - n); o.cb = 0; if (K) { K.score += 50 * n; ultGain(K, .08); }
    if (!o.lives) { if (!rise(r, b.last, b.x, b.y)) { r.ev.push(['out', b.last]); if (K) { K.st.ko++; r.ev.push(['ko', Math.round(b.x), Math.round(b.y), b.by, b.last]); } } }
    return n;
  }
  // knocked out: true = Phoenix brings the player back with 2 lives and a shield, so the next ball cannot undo it
  function rise(r, s, x, y) {
    const p = r.P[s]; if (!(p.m.phoenix > 0)) return false;
    p.m.phoenix--; p.lives = 2; p.chip = 0; p.gr = 3; if (!MEV.isGun(r, s)) p.shd = Math.max(p.shd || 0, 3); r.ev.push(['phoenix', x, y, s]); return true;
  }
  const mult = p => 1 + Math.min(4, Math.floor(p.cb / 6));
  function tmp(p, k, t, on) { if (!(p.fx[k] > 0)) on(); p.fx[k] = Math.max(p.fx[k] || 0, t); }
  function grab(r, q, b, add) {
    const s = b.last, p = r.P[s], k = q.k; if (!p || p.lives <= 0) return false; p.st.pu++;
    if (k === 'sh') p.guard++;
    else if (k === 'wd' || k === 'fz' || k === 'bm') { if (p.inv.length < 3) p.inv.push({ wd: 'wide', fz: 'freeze', bm: 'bomb' }[k]); else p.score += 50; } // stored: the player decides when
    else if (k === 'sl') tmp(p, 'sl', 8, () => { p.fx.sl0 = p.m.slow; p.m.slow = 1; });
    else if (k === 'mb') split(r, b, add);
    else if (k === 'hp') { if (r.mode === 'king') p.score += 100; else p.lives = Math.min(9, p.lives + 1); }
    else if (k === 'mg') tmp(p, 'mg', 10, () => p.m.reach += 60);
    else if (k === 'bn') p.score += 150;
    else if (k === 'sg') { if (!b.t && !b.bomb) b.t = BIO.of(r).sig; else p.score += 50; }
    r.ev.push(['pg', Math.round(q.x), Math.round(q.y), s, PU_KEYS.indexOf(k)]); return true;
  }
  function tickFx(p, dt) {
    const f = p.fx;
    for (const k of ['wd', 'sl', 'mg', 'fz']) if (f[k] > 0 && (f[k] -= dt) <= 0) {
      f[k] = 0; if (k === 'wd') p.m.width -= .4; else if (k === 'mg') p.m.reach -= 60; else if (k === 'sl') p.m.slow = f.sl0 || 0;
    }
  }
  // Ultimate: charged by hits, saves and goals (p.ult 0..1, kept across rounds). A rebound shield around the paddle for cfg.ultDur seconds.
  const ultGain = (p, v) => { if (!LOADOUT.busy(p)) p.ult = Math.min(1, (p.ult || 0) + v); };
  function ultimate(r, s) {
    if (LOADOUT.ultimate(r, s)) return;
    const c = r.c, p = r.P[s], [ox, oy] = toW(c, s, p.u, c.PY);
    p.ult = 0; p.st.pu++; p.shd = Math.max(1, +cfg.ultDur || 6); p.shE = -9;
    r.ev.push(['ult', Math.round(ox), Math.round(oy), s, Math.round(shieldR(p))]);
  }
  function useItem(r, s, kind) {
    const p = r.P[s]; if (!p || p.lives <= 0 || r.ph !== 'play' || r.fuse || MEV.isGun(r, s)) return false;
    const i = p.inv.indexOf(kind); if (i < 0) return false;
    if (kind === 'bomb') {
      const th = p.aim * 1.48, [x, y] = toW(r.c, s, p.u, r.c.PY - 70), [dx, dy] = toW(r.c, s, Math.sin(th), -Math.cos(th));
      r.balls.push(mkBall({ id: r.nid++, x, y, vx: dx * 640, vy: dy * 640, last: s, bomb: 5, bd: 3, by: s }));
    }
    else if (kind === 'freeze') r.P.forEach((o, i) => { if (i !== s && !mates(r, i, s) && o.lives > 0) o.fx.fz = 4; });
    else if (kind === 'wide') tmp(p, 'wd', 10, () => p.m.width += .4);
    p.inv.splice(i, 1); r.ev.push(['use', s, kind]); return true;
  }
  function lastStand(r) {
    if (r.mode === 'king' || r.mode === 'practice') return;
    let strong = false; for (const p of r.P) if (p.lives >= 3) strong = true;
    for (let s = 0; s < r.N; s++) { const p = r.P[s], want = p.lives === 1 && strong && !p.disabled;
      if (want && !p.ls) { p.ls = 1; p.m.width += .25; p.m.reach += 25; const [gx, gy] = toW(r.c, s, 0, r.c.A); r.ev.push(['ls', Math.round(gx), Math.round(gy), s]); }
      else if (!want && p.ls) { p.ls = 0; p.m.width -= .25; p.m.reach -= 25; } }
  }

  // true for almost every step: more than one side stands, the waves go on, no clock ran out. Must say no whenever the checks below could end something.
  function nothingEnds(r) {
    if (r.mode === 'king' && r.kt >= 180 || r.wi >= r.waves.length && !r.pour && !r.balls.length) return false;
    let n = 0, hum = 0, human = 0, t0 = 0, t1 = 0; for (let i = 0; i < r.N; i++) { const p = r.P[i]; if (r.seats[i]) human++; if (!(p.lives > 0)) continue; n++; if (r.seats[i]) hum++; if (p.team === 1) t1++; else t0++; }
    return r.mode === 'king' ? true : r.mode === 'practice' ? hum > 0 : r.mode === 'team' ? t0 > 0 && t1 > 0 : r.mode === 'survival' ? (human ? hum > 0 : n > 1) : n > 1 && (!human || hum > 0);
  }
  function step(r) {
    if (r.rng) { const m = Math.random; Math.random = r.rng; try { step0(r); } finally { Math.random = m; } } else step0(r);
  }
  const HELD = new Float64Array(8), BX = new Float64Array(512), BY = new Float64Array(512); // scratch, so a step leaves no garbage
  let bs = 0, hzA = 0, add = []; // this step: base ball speed, hazard strength, balls to add
  const kf = sp => Math.min(1500, Math.max(sp * cfg.kick, bs * 1.15)) / (sp || 1); // walls hand the ball extra momentum
  // One step, in small functions on purpose: the browser optimises those within a second, one huge one never.
  function step0(r) {
    if (r.ph !== 'play') { seats(r, false); between(r); return; }
    seats(r, true); waves(r); add = [];
    for (const b of r.balls) ball(r, b);
    for (const q of r.pu) if (q.dead) { r.pu = r.pu.filter(q => !q.dead); break; }
    for (const q of add) if (!MEV.full(r)) r.balls.push(q);
    pairs(r); ends(r);
  }
  // ---- ships: timers, bots, movement, magnet, pulse, shots ----
  function seats(r, play) {
    const c = r.c, N = r.N, G = c.G, dt = DT, L = LV_BY[r.diff] || BOT_LEVELS[1];
    const held = HELD.fill(0); for (const b of r.balls) if (b.cap >= 0) held[b.cap]++;
    for (let s = 0; s < N; s++) {
      const p = r.P[s]; if (p.cd > 0) p.cd -= p.ovr > 0 ? dt * LOADOUT.OVC : dt; if (p.pc > 0) p.pc -= dt; tickFx(p, play ? dt : 0); if (play && r.lv === 1 && !p.ml && p.lives > 0) p.ml = p.lives;
      if (p.lives <= 0) { p.mag = false; p.fire = false;
        if (play && r.mode === 'survival' && !r.seats[s] && !p.disabled) { p.rs = (p.rs > 0 ? p.rs : 8.001) - dt; if (p.rs <= 0) { p.rs = 0; p.lives = 3; p.cb = 0; const [x, y] = toW(c, s, 0, c.A); r.ev.push(['rsp', Math.round(x), Math.round(y), s]); } }
        continue; }
      if (!r.seats[s]) botThink(r, s);
      p.reload=Math.max(0,p.reload-dt);const lim = Math.max(1, G - width(p) - 10), tg = Math.max(-1, Math.min(1, p.tu)) * lim;
      const mx = (r.seats[s] ? (p.fast ? cfg.boost : cfg.move) * (r.seats[s].remote ? 1.5 : 1) : (c.botBase + Math.min(r.lv, 12) * 16) * (typeof BOT_LV !== 'undefined' ? 1 : L.spd)) * c.SP * (1 + p.m.speed) * magSlow(p, held[s]) * (p.fx.fz > 0 ? .45 : 1);
      const m = MEV.move(r, s, glide(p, tg, mx, dt, r.seats[s]?.remote ? 90 : 32), dt), u0 = p.u; p.u = Math.max(-lim, Math.min(lim, p.u + LOADOUT.move(r, s, m, dt))); p.vu = (p.u - u0) / dt; if (!m || Math.abs(p.u) >= lim) p.v0 = p.vu;
      if (!play) { p.mag = p.pulse = p.fire = p.ultQ = false; p.ch = 0; continue; }
      if (p.ultQ) { p.ultQ = false; if (p.ult >= 1 && !MEV.isGun(r, s)) ultimate(r, s); }
      if (p.shd > 0) p.shd = Math.max(0, p.shd - dt);
      if (p.gr > 0) p.gr -= dt;
      LOADOUT.seat(r, s, dt);
      if (MEV.gun(r, s, dt)) { p.fire = false; continue; }
      if (p.mag && !p.pulse) {          // magnet held: pull balls in, charge the shot, aim
        p.ch = Math.min(charge(p), p.ch + (p.ovr > 0 ? dt * 8 : dt)); p.held += dt;
        if (p.fire) shoot(r, s, 'shot');
        else if (!p.pull || p.held > MAXHOLD) shoot(r, s, 'minor');
      } else if (p.mag && p.pulse) {    // pulse on its own: charge a radial blast
        p.ch = Math.min(pulseCharge(p), p.ch + dt); p.held += dt;
        if (!p.alt || p.held > pulseCharge(p) + .8) shoot(r, s, 'radial');
      } else if (p.pull && p.cd <= 0) { p.mag = true; p.pulse = false; p.ch = 0; p.held = 0; if (p.fire) shoot(r, s, 'shot'); }
      else if (p.alt && !p.pull && p.pc <= 0) { p.mag = true; p.pulse = true; p.ch = 0; p.held = 0; }
      p.fire = false;
    }
  }
  function between(r) {
    const dt = DT;
    if (r.ph === 'inter') { r.timer -= dt; if (r.timer <= 0 && !r.gate.size) { r.lv++; setup(r); r.ph = 'play'; r.ev.push(['lv', r.lv]); } }
    else if (r.ph === 'over') { if ((r.timer -= dt) <= 0) { r.ph = 'lobby'; r.balls = []; } }
  }
  // ---- waves, sudden death, pick-ups ----
  function waves(r) {
    const c = r.c, dt = DT;
    // Pace: the first minute or so is relaxed, then it ramps up. 'Wave pace' and 'Launch rate' scale it.
    r.mt = (r.mt || 0) + dt; r.gt += dt;
    if (r.mode === 'king') r.kt += dt;
    const warm = Math.min(1, r.mt / 90), pace = (cfg.wave || 1) * (.5 + .5 * warm * warm) * (1 + .06 * Math.min(10, r.lv - 1));
    MEV.tick(r, dt); LOADOUT.tick(r, dt); BIO.tick(r, dt);
    const potWait = (r.mode === 'potato' && r.balls.length > 0) || MEV.hold(r);
    // The next wave starts when every ball of the last one is gone (event balls do not count), or cfg.waveMax seconds
    // after the last wave STARTED, whichever comes first (0 = only when the floor is empty).
    const latest = r.mode === 'potato' ? 0 : +cfg.waveMax || 0;
    if (!potWait) r.wT = (r.wT || 0) + dt;
    if (!r.pour && !potWait) r.spT -= dt;
    const live = MEV.waveBalls(r);
    if (!r.pour && !potWait && r.wi > 0 && r.wi < r.waves.length) { if (live > 0) r.spT = Math.max(r.spT, 1.4 / pace); if (latest) r.spT = Math.min(r.spT, Math.max(0, latest - r.wT)); }
    r.stale = live > 0 && !r.pour ? (r.stale || 0) + dt : 0;
    if (!r.pour && !potWait && r.wi < r.waves.length && r.spT <= 0) {
      r.pour = { n: r.waves[r.wi], k: 0, t: 0, seats: r.aim.seats, kind: r.wk[r.wi] || 0 };
      r.ev.push(['wave', r.wi, r.pour.n, +r.aim.ang.toFixed(3)]);
      if (r.pour.kind && r.pour.kind !== 'pot') r.ev.push(['sw', 0, 0, -1, BT_KEYS.indexOf(r.pour.kind)]);
      r.wi++; r.wT = 0;
    }
    if (r.pour && !MEV.hold(r) && !MEV.full(r) && (r.pour.t -= dt) <= 0) {
      // The floating bowl tips toward the wave's target players and the balls fall out one after another.
      const P = r.pour, k = P.k, tg = P.seats, sp = c.base(r.lv) * .8 * (.8 + .2 * warm);
      const s = tg[k % tg.length], [gx, gy] = toW(c, s, rnd(-.55, .55) * c.G, c.A);
      const a = Math.atan2(gy, gx) + rnd(-.05, .05), ca = Math.cos(a), sa = Math.sin(a), t = MEV.type(r) || pickType(r, P.kind);
      const nb = mkBall({ id: r.nid++, x: ca * c.BOWL * .55, y: sa * c.BOWL * .55, z: c.BOWLZ, vz: 90 + rnd(-25, 25), vx: ca * sp, vy: sa * sp, t });
      if (P.kind === 'pot' || t === 'pt') nb.bomb = Math.max(6, rnd(10, 13) - r.lv * .5);
      r.balls.push(nb);
      r.spawned++; P.k++; P.t = .55 / ((cfg.rate || 1) * (.6 + .4 * warm)) * (P.kind === 'mi' ? .3 : 1);
      if (P.k >= P.n) { r.pour = null; r.spT = r.wi < r.waves.length ? 1.4 / pace : 0; if (r.wi < r.waves.length) nextAim(r); }
    }
    const final = r.wi>=r.waves.length && !r.pour && r.balls.length===1 && !r.balls[0].z && r.mode !== 'potato' && !MEV.live(r);
    r.solo=final?r.solo+dt:0;
    if(final && r.balls[0].last<0)r.solo=Math.min(r.solo,20.001);
    r.fuse=Math.max(0,r.solo-20);
    bs = (c.base(r.lv) * (.8 + .2 * warm) + r.fuse*64 + Math.min(640, Math.max(0, r.stale - 3) * 32)) * (twist(r, 'swift') ? 1.15 : 1);
    if(r.fuse>=10){
      const b=r.balls[0];
      if(b.last>=0 && r.P[b.last].lives>0){
        const v=r.P[b.last];
        if (r.mode === 'king') { v.score = Math.max(0, v.score - 200); }
        else if(!rise(r,b.last,b.x,b.y)){v.lives=0;r.ev.push(['out',b.last])}
        r.ev.push(['boom',b.x,b.y,b.last]);r.balls=[];
      }else r.fuse=r.solo=0;
    }
    // pick-ups: one every ~14 s (6 s in Practice) after the calm opening, at most 2 on the floor, each lasts 16 s
    if (r.opt.pickups && r.mode !== 'potato' && !MEV.is(r, 'City') && (r.gt > 40 || r.mode === 'practice')) {
      r.puT -= dt * (twist(r, 'bounty') ? 2 : 1);
      if (r.puT <= 0 && r.pu.length < 2) {
        r.puT = r.mode === 'practice' ? 6 : rnd(11, 17);
        const a = Math.random() * tau, d = rnd(110, 300), pool = BIO.items(r).filter(k => k !== 'hp' || r.P.some(p => p.lives > 0 && p.lives < c.LIVES));
        const q = { id: r.nid++, k: pool[Math.floor(Math.random() * pool.length)], x: Math.cos(a) * d, y: Math.sin(a) * d, t: 16 };
        r.pu.push(q); r.ev.push(['pu', Math.round(q.x), Math.round(q.y), -1, PU_KEYS.indexOf(q.k)]);
      }
      let gone = 0; for (const q of r.pu) if ((q.t -= dt) <= 0) gone = 1; if (gone) r.pu = r.pu.filter(q => q.t > 0);
    }
    hzA = r.mode === 'practice' || twist(r, 'storm') ? (twist(r, 'storm') ? 1.4 : 1) : Math.max(0, Math.min(1, (r.gt - 50) / 15));
    if (hzA > 0) for (const h of r.hz) { h.px = h.o ? Math.cos(h.a + h.w * r.gt) * h.o : h.x; h.py = h.o ? Math.sin(h.a + h.w * r.gt) * h.o : h.y; }
  }
  // ---- one ball ----
  function ball(r, b) {
      if (b.dead) return;
      const dt = DT, ty = BT(b), br = ty.r || r.c.BR, bsb = bs * (ty.spd || 1);
      if (b.z > 0) { b.vz = (b.vz || 0) - (b.t === 'mr' ? 520 : 1500) * dt; b.z += b.vz * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.z <= 0) { b.z = 0; b.vz = 0; r.ev.push(['ld', Math.round(b.x), Math.round(b.y)]); } return; }
      if(b.bomb && (b.bomb-=dt)<=0){r.ev.push(['boom',b.x,b.y,b.last,blast(r,b),b.by]);b.dead=true;return}
      if (MEV.ball(r, b, br, dt)) return;
      if(b.bolt>0)b.bolt-=dt;
      if(b.surge>0)b.surge-=dt;
      if (b.hot > 0) b.hot -= dt;
      if (b.brk && !BREAKER.live(b)) b.brk = 0;
      if (b.cz > 0) b.cz -= dt;
      if (b.seek > 0) home(b, dt);
      if (LOADOUT.ball(r, b, br, dt)) return;
      const was = b.cap; b.cap = -1;
      magnets(r, b, br, bsb, ty, was);
      if (b.cap < 0) flight(r, b, br, bsb);
      b.x += b.vx * dt; b.y += b.vy * dt;
      LOADOUT.after(r, b, br);
      // pick-ups: a ball you touched last claims what it rolls over
      if (b.last >= 0) for (const q of r.pu) if (!q.dead && Math.hypot(b.x - q.x, b.y - q.y) < 22 + br) { if (grab(r, q, b, add)) q.dead = true; }
      sides(r, b, br, ty);
  }
  const home = (b, dt) => { b.seek -= dt; const sp = Math.hypot(b.vx, b.vy); let ang = Math.atan2(b.vy, b.vx); const want = Math.atan2(b.ty - b.y, b.tx - b.x), da = ((want - ang + 3 * Math.PI) % (2 * Math.PI)) - Math.PI; ang += Math.max(-3.2 * dt, Math.min(3.2 * dt, da)); b.vx = Math.cos(ang) * sp; b.vy = Math.sin(ang) * sp; };
  // a magnet pulls: false = out of reach. u, vu = where the ship is (guests pass the past)
  function pull(r, s, b, u, vu, was, br, ty, dt) {
    const c = r.c, p = r.P[s], PY = c.PY;
        const cs = c.cs[s], sn = c.sn[s], lx = b.x * cs + b.y * sn, ly = -b.x * sn + b.y * cs;
        if (Math.hypot(lx - u, ly - PY) >= reach(p)) return false;
        let vx = b.vx * cs + b.vy * sn, vy = -b.vx * sn + b.vy * cs;
        if (was !== s) { let o = 0; for (const q of r.balls) if (q !== b && q.id !== b.id && q.cap === s) o |= 1 << q.slot; b.slot = 0; while (b.slot < 7 && o >> b.slot & 1) b.slot++; b.spn = 0; }
        const hx=u+SLOT[b.slot][0], hy=PY-HD-br-8.5+SLOT[b.slot][1];
        const grip=1-Math.exp(-dt*132*(ty.grip||1));
        vx+=((hx-lx)*24+vu*.85-vx)*grip; vy+=((hy-ly)*24-vy)*grip; b.bolt=0; b.seek=0;
        b.vx = vx * cs - vy * sn; b.vy = vx * sn + vy * cs; b.cap = s; return true;
  }
  // the shield bubble: 0 = not touching, 1 = inside, 2 = thrown back
  function bubble(r, s, b, u, br, bsb) {
    const c = r.c, R0 = shieldR(r.P[s]), cs = c.cs[s], sn = c.sn[s], dx = b.x * cs + b.y * sn - u, dy = -b.x * sn + b.y * cs - c.PY, d = Math.hypot(dx, dy) || 1; if (d >= R0 + br) return 0;
        let nx = dx / d, ny = dy / d; if (ny > -.3) { const n2 = Math.hypot(nx, .5) || 1; nx /= n2; ny = -.5 / n2; }
        let vx = b.vx * cs + b.vy * sn, vy = -b.vx * sn + b.vy * cs; const vn = vx * nx + vy * ny; b.cap = -1; if (vn >= 60) return 1;
        const sp = Math.min(1300, Math.max(bsb * 1.35, Math.hypot(vx, vy) * 1.08)); vx -= 2 * Math.min(vn, 0) * nx; vy -= 2 * Math.min(vn, 0) * ny; vx += nx * sp * .4; vy += ny * sp * .4; const n = Math.hypot(vx, vy) || 1; vx = vx / n * sp; vy = vy / n * sp; b.vx = vx * cs - vy * sn; b.vy = vx * sn + vy * cs; b.surge = .5; b.bk = 0; return 2;
  }
  // magnets and ultimate shields
  function magnets(r, b, br, bsb, ty, was) {
      const c = r.c, N = r.N, PY = c.PY, dt = DT;
      if (!ty.nomag) for (let s = 0; s < N; s++) { // magnets
        const p = r.P[s]; if (r.fuse || !p.mag || p.pulse || p.lives <= 0) continue;
        if (!pull(r, s, b, p.u, p.vu, was, br, ty, dt)) continue;
        if (b.pcap !== s && b.last >= 0 && b.last !== s) { p.st.saves++; ultGain(p, .03); } b.pcap = s; touch(b,s); break;
      }
      // Ultimate shield: a reverse magnet, every ball that reaches the bubble rebounds into the arena
      for (let s = 0; s < N; s++) { const p = r.P[s]; if (!(p.shd > 0) || p.lives <= 0 || b.cap === s) continue;
        const k = bubble(r, s, b, p.u, br, bsb); if (!k) continue;
        if (k === 2) { if (b.last !== s && b.last >= 0) p.st.saves++;
          if (!(r.gt - (p.shE || -9) < .06)) { p.shE = r.gt; r.ev.push(['shb', Math.round(b.x), Math.round(b.y), s]); } }
        touch(b, s); b.seek = 0; break; }
  }
  // free flight: speed, spin, rim, stasis fields, hazards
  function flight(r, b, br, bsb) {
      const c = r.c, N = r.N, A = c.A, dt = DT;
      {
        if (b.t === 'zz' && (b.zt = (b.zt || .65) - dt) <= 0) { b.zt = .65; const a = (b.id % 2 ? 1 : -1) * (b.zs = -(b.zs || -1)) * .6, ca = Math.cos(a), sa = Math.sin(a); [b.vx, b.vy] = [b.vx * ca - b.vy * sa, b.vx * sa + b.vy * ca]; }
        const sp = Math.hypot(b.vx, b.vy) || 1, hi = bsb * 1.25; let ns = sp;
        if (b.spn) curve(b, dt);
        if(sp===1 && !b.vx && !b.vy)b.vx=bsb; if (sp > hi && !(b.bolt>0) && !(b.surge>0)) ns = sp - (sp - hi) * 0.7 * dt; else if (sp < bsb * 0.9) ns = sp + (bsb - sp) * 2 * dt;
        b.vx *= ns / sp; b.vy *= ns / sp;
        let m = -1e9; for (let s = 0; s < N; s++) { const l = -b.x * c.sn[s] + b.y * c.cs[s]; if (l > m) m = l; }
        const k = Math.max(0, (m - (A - c.rim)) / c.rim); // raised rim: gentle push toward the middle
        if (k > 0) { const d = Math.hypot(b.x, b.y) || 1; b.vx -= b.x / d * 140 * k * dt; b.vy -= b.y / d * 140 * k * dt; }
        for (let s = 0; s < N; s++) { const p = r.P[s]; if (!p.m.slow || p.lives <= 0) continue; // stasis field
          if (-b.x * c.sn[s] + b.y * c.cs[s] > A - 170) { const v = Math.hypot(b.vx, b.vy), lo = bsb * .65; if (v > lo) { const q = Math.max(lo / v, 1 - 3 * dt); b.vx *= q; b.vy *= q; } } }
        // biome hazards
        if (hzA > 0) for (const h of r.hz) {
          const hx = h.px, hy = h.py, dx = b.x - hx, dy = b.y - hy, d = Math.hypot(dx, dy) || 1, v = Math.hypot(b.vx, b.vy) || 1;
          if (h.k === 'gw') { if (d < h.r && d > 18) { const f = Math.min(900, 2.4e6 / (d * d)) * hzA * dt; b.vx -= dx / d * f; b.vy -= dy / d * f; } continue; }
          if (h.k === 'ip') { if (d < h.r + br) { const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = hx + nx * (h.r + br); b.y = hy + ny * (h.r + br);
              if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; b.bk = (b.bk || 0) + 1; r.ev.push(['wall', Math.round(b.x), Math.round(b.y), -1, 2]); } } continue; }
          if (d >= h.r) continue;
          if (h.k === 'vn') { const lo = bsb * .5; if (v > lo) { const q = Math.max(lo / v, 1 - 2.6 * hzA * dt); b.vx *= q; b.vy *= q; } }
          else if (h.k === 'sd') { const lo = bsb * .55; if (v > lo) { const q = Math.max(lo / v, 1 - 2 * hzA * dt); b.vx *= q; b.vy *= q; } b.vx -= dx / d * 260 * hzA * dt; b.vy -= dy / d * 260 * hzA * dt; }
          else if (h.k === 'dd') { const f = 700 * hzA * dt * (1 - d / h.r); b.vx += -dy / d * f; b.vy += dx / d * f; }
          else if (h.k === 'ic') { const hi2 = bsb * 1.3; if (v < hi2) { const q = Math.min(hi2 / v, 1 + 1.1 * hzA * dt); b.vx *= q; b.vy *= q; } }
        }
      }
  }
  // ---- solid things, on H = the ball seen from one side (x along the goal line, y toward it). 0 = no contact, 1 = touching, 2 = bounced ----
  const H = { x: .5, y: .5, vx: .5, vy: .5 };
  const speedUp = b => { const q = kf(Math.hypot(H.vx, H.vy)); H.vx *= q; H.vy *= q; b.surge = .7; b.bk = (b.bk || 0) + 1; };
  // rounded corner: an arc of radius RF, tangent to both sides; this seat handles the half next to it
  function corner(c, b, br) {
    if (!(H.y > c.A - c.RF && Math.abs(H.x) > c.G)) return 0;
    const sg = Math.sign(H.x) || 1, dx = H.x - sg * c.G, dy = H.y - (c.A - c.RF), dist = Math.hypot(dx, dy), phi = Math.atan2(dx * sg, dy);
    if (!(phi > 0 && phi <= Math.PI / c.N + 1e-6 && dist > c.RF - br)) return 0;
    const nx = -dx / dist, ny = -dy / dist, vn = H.vx * nx + H.vy * ny, push = dist - (c.RF - br);
    H.x += nx * push; H.y += ny * push; if (vn >= 0) return 1;
    H.vx -= 2 * vn * nx; H.vy -= 2 * vn * ny; if (b.spn) { H.vx -= ny * b.spn * 80; H.vy += nx * b.spn * 80; b.spn *= .4; } speedUp(b); return 2;
  }
  // the goal of a side that is out is a wall
  function plank(c, b, br) { H.y = c.A - br; if (!(H.vy > 0)) return false; H.vy = -H.vy; if (b.spn) { H.vx += b.spn * 80; b.spn *= .4; } speedUp(b); return true; }
  // the ship itself, at u and moving with vu
  function hull(c, b, s, u, vu, rico, w, br, dt, gt) {
    const rx = H.x - u, ry = H.y - c.PY; if (!(ry > -HD - br - 12 && Math.abs(rx) < w + br + 20)) return 0;
    const mx = (H.vx - vu) * dt, my = H.vy * dt, t = b.cap === s ? (gap(w, rx, ry, br) < 0 ? 1 : -1) : sweep(w, rx - mx, ry - my, mx, my, br); if (t < 0) return 0;
    // surface touches surface: stop there, then rebound off the real contact normal
    let cx = rx - mx * (1 - t), cy = ry - my * (1 - t); const g = Math.min(0, gap(w, cx, cy, br)), nx = hn[0], ny = hn[1]; cx -= nx * g; cy -= ny * g;
    const vn = (H.vx - vu) * nx + H.vy * ny;
    if (vn >= 0) { const g2 = gap(w, rx, ry, br); if (g2 < 0) { H.x -= hn[0] * g2; H.y -= hn[1] * g2; } return 1; }
    H.x = u + cx; H.y = c.PY + cy;
    if (b.cap === s) { H.vx -= vn * nx; H.vy -= vn * ny; return 1; } // a held ball slides round the hull
    if (b.hs === s && gt - b.ht < .2) { H.vx -= 2 * vn * nx; H.vy = -Math.abs(H.vy - 2 * vn * ny); const n = Math.hypot(H.vx, H.vy); if (n > 1700) { H.vx *= 1700 / n; H.vy *= 1700 / n; } return 1; } // still brushing the same ship (or pinned between it and something): only a push, no second hit
    const ns = Math.min(Math.hypot(H.vx, H.vy) * (1.06 + rico) + 10 + Math.max(0, vu * nx) * .4, 1550), slip = H.vx - vu, sq = (b.spn || 0) * 90;
    H.vx -= 2 * vn * nx; H.vy -= 2 * vn * ny; H.vx -= ((cx / w) * 160 + vu * .25 + sq) * ny; // where you hit it steers, a moving ship drags it along, spin kicks
    b.spn = Math.max(-.5, Math.min(.5, (b.spn || 0) * .35 - slip * ny * .0004));
    const n = Math.hypot(H.vx, H.vy) || 1; const lo = -.35 - .5 * (1 + ny); // never flatter than this: a save goes back into the arena, off the flank even more so
    let dx = H.vx / n, dy = H.vy / n; if (dy > lo) { dy = lo; dx = ((ny > -.7 ? nx : dx) < 0 ? -1 : 1) * Math.sqrt(1 - lo * lo); }
    H.vx = dx * ns; H.vy = dy * ns; const out = (H.vx - vu) * nx + H.vy * ny; if (out < 40) { H.vx += (40 - out) * nx; H.vy += (40 - out) * ny; } // always leaves the hull
    return 2;
  }
  // walls, corners, goals and ships
  function sides(r, b, br, ty) {
      const c = r.c, N = r.N, A = c.A, G = c.G, PY = c.PY, dt = DT;
      for (let s = 0; s < N && !b.dead; s++) {
        if (-b.x * c.sn[s] + b.y * c.cs[s] + br + 14 < Math.min(A - c.RF, PY - HD)) continue; // nowhere near this side
        const p = r.P[s], alive = p.lives > 0;
        const cs = c.cs[s], sn = c.sn[s]; let ch = false; H.x = b.x * cs + b.y * sn; H.y = -b.x * sn + b.y * cs; H.vx = b.vx * cs + b.vy * sn; H.vy = -b.vx * sn + b.vy * cs;
        const k = corner(c, b, br); if (k) { ch = true; if (k === 2) r.ev.push(['wall',b.x,b.y,s,1]); }
        const lx = H.x, ly = H.y;
        if (ly + br > A) {
          if (alive && Math.abs(lx) < G) {
            if (ly >= A) {
              const [wx, wy] = toW(c, s, lx, A), sc = b.last >= 0 && b.last !== s && !mates(r, b.last, s) ? b.last : -1, K = sc >= 0 ? r.P[sc] : null;
              let dmg = b.t === 'fb' && MEV.is(r, 'Volcano') ? 1 : ty.dmg ?? 1; if (b.hot > 0) dmg += (1 + (b.xd || 0)) * (b.t === 'su' ? 2 : 1);
              if (b.bomb) { dmg = bombDmg(b, s); if (b.bd) r.ev.push(['boom', b.x, b.y, s, 0]); }
              if (b.t === 'gi') dmg = Math.min(dmg, Math.max(1, (p.ml || c.LIVES) - 1)); // a boss ball takes all but one of a full set of lives
              if (b.t === 'au') { if (K) { trick(r, sc, 5, 200, wx, wy); if (p.m.coin > 0) { p.m.coin--; cxCoin(r, sc, 1); } } dmg = 0; }
              if (p.gr > 0) dmg = 0; dmg = MEV.goal(r, s, b, dmg, wx, wy); if (p.gr > 0) dmg = 0;
              const raw = dmg; let chip = dmg % 1; if (chip > .01) { dmg = Math.floor(dmg); p.chip = (p.chip || 0) + chip; if (p.chip > .99) { p.chip = Math.max(0, p.chip - 1); if (p.chip < .02) p.chip = 0; dmg++; } } else chip = 0; // parts of a life add up: three mini balls = one life
              let blocked=Math.min(p.guard,dmg);p.guard-=blocked;dmg-=blocked;
              if (r.mode === 'practice' && r.seats[s]) { if (dmg || chip) r.miss++; dmg = 0; p.chip = 0; }
              if (r.mode === 'king' && dmg) {
                p.score = Math.max(0, p.score - 100 * dmg); p.cb = 0;
                if (K) { K.score += 100 * dmg * (sc === r.crown ? 2 : 1) * mult(K); K.st.g++; K.st.gf++; ultGain(K, .08); } p.st.ga++;
                r.ev.push(['g', Math.round(wx), Math.round(wy), s, dmg, b.last]); b.dead = true; break;
              }
              if (chip && !dmg && K) K.score += 15;
              if (dmg) LOADOUT.goal(r, s, b, wx, wy);
              if (dmg) { p.lives = Math.max(0, p.lives - dmg); p.cb = 0; p.st.ga++;
                if (K) { K.score += 50 * dmg * mult(K); K.st.g++; K.st.gf++; ultGain(K, .08);
                  if (b.bk >= 2) trick(r, sc, 1, 100, wx, wy); else if (b.bk >= 1) trick(r, sc, 0, 40, wx, wy);
                  if (K.nem === s) { trick(r, sc, 2, 60, wx, wy); K.nem = -1; }
                  if (r.gt - K.lg < 2) trick(r, sc, 3, 75, wx, wy); K.lg = r.gt;
                  p.nem = sc; }
                if (b.prev >= 0 && b.prev !== s && b.prev !== b.last && r.P[b.prev]) r.P[b.prev].score += 20; }
              r.ev.push(['g', Math.round(wx), Math.round(wy), s, dmg, b.last, +chip.toFixed(2), r.mode === 'practice' && r.seats[s] ? 0 : +Math.max(0, raw - blocked).toFixed(2)]);
              if (p.lives <= 0) { if (!rise(r, s, wx, wy)) { r.ev.push(['out', s]); if (K) { K.st.ko++; trick(r, sc, 4, 250, wx, wy); r.ev.push(['ko', Math.round(wx), Math.round(wy), sc, s]); } } }
              b.dead = true; break;
            }
          } else { if (plank(c, b, br)) r.ev.push(['wall',b.x,b.y,s,0]); ch = true; }
        }
        const k2 = alive ? hull(c, b, s, p.u, p.vu, p.m.rico, width(p), br, dt, r.gt) : 0, hit = k2 === 2; if (k2) ch = true;
        if (hit) {
          b.ht = r.gt; b.hs = s;
          const sv = b.last >= 0 && b.last !== s && b.pcap !== s; if (sv) { p.st.saves++; ultGain(p, .03); } else ultGain(p, .012); b.pcap = -1;
          if (b.brk) BREAKER.block(r, s, b);
          LOADOUT.hit(r, s, b);
          touch(b,s); b.bk = 0; const mu0 = mult(p); p.cb++; p.st.h++; p.st.hits++; p.st.cb = Math.max(p.st.cb, p.cb); p.score += mu0;
          const [wx, wy] = toW(c, s, H.x, H.y); r.ev.push(['h', Math.round(wx), Math.round(wy), s]);
          if (mult(p) > mu0) r.ev.push(['cb', Math.round(wx), Math.round(wy), s, mult(p)]);
          if (b.t === 'au') { trick(r, s, 6, 100, wx, wy); b.t = 0; }
          else if (b.t === 'md') { if (r.mode === 'king') p.score += 100; else p.lives = Math.min(c.LIVES, p.lives + 1); r.ev.push(['pg', Math.round(wx), Math.round(wy), s, PU_KEYS.indexOf('hp')]); b.t = 0; }
          else if (b.t === 'sm') { LOADOUT.puff(r, b, s, wx, wy); b.t = 0; }
          else if (b.t === 'sp') { [b.x, b.y] = toW(c, s, H.x, H.y); [b.vx, b.vy] = toW(c, s, H.vx, H.vy); ch = false; split(r, b, add); }
        }
        if (ch) { b.x = H.x * cs - H.y * sn; b.y = H.x * sn + H.y * cs; b.vx = H.vx * cs - H.vy * sn; b.vy = H.vx * sn + H.vy * cs; }
      }
  }
  // ---- balls against balls ----
  function pairs(r) {
    const dt = DT;
    const bl = r.balls, nb = Math.min(bl.length, 512);
    for (let i = 0; i < nb; i++) { BX[i] = bl[i].x; BY[i] = bl[i].y; }
    for (let i = 0; i < nb; i++) for (let j = i + 1; j < nb; j++) {
      if (Math.abs(BX[i] - BX[j]) > 60 || Math.abs(BY[i] - BY[j]) > 60) continue; const a = bl[i], b = bl[j]; if (a.dead || b.dead || a.web || b.web || a.z > 0 || b.z > 0 || a.t === 'gh' || b.t === 'gh') continue;
      const ra = rad(a), rb = rad(b), dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
      if (d2 < (ra + rb) * (ra + rb) && d2 > 0) {
        // go back to the moment they touched: that is where the true contact normal is
        const R = ra + rb, ux = b.vx - a.vx, uy = b.vy - a.vy, uu = ux * ux + uy * uy, ud = dx * ux + dy * uy; let nx = dx, ny = dy;
        if (ud < 0 && uu > 1) { const t = Math.min(dt * 1.5, (ud + Math.sqrt(ud * ud + uu * (R * R - d2))) / uu); nx -= ux * t; ny -= uy * t; }
        const d = Math.sqrt(d2), nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        const rel = ux * nx + uy * ny, ma = mass(a), mb = mass(b), wa = 2 * mb / (ma + mb), wb = 2 * ma / (ma + mb);
        if (rel < -200)r.ev.push(["clack",a.x,a.y]);if (rel < 0) { a.vx += rel * nx * wa; a.vy += rel * ny * wa; b.vx -= rel * nx * wb; b.vy -= rel * ny * wb; }
        const sep = R - d, sa = sep * mb / (ma + mb), sb = sep * ma / (ma + mb); a.x -= nx * sa; a.y -= ny * sa; b.x += nx * sb; b.y += ny * sb; clear(r, a); clear(r, b); BX[i] = a.x; BY[i] = a.y; BX[j] = b.x; BY[j] = b.y;
      }
    }
    for (let i = 0; i < bl.length; i++) if (bl[i].dead) { r.balls = bl.filter(b => !b.dead); break; }
  }
  // ---- crown, last stand, end of a round or match ----
  function ends(r) {
    const c = r.c;
    lastStand(r);
    if (r.mode === 'king') { let top = -1, ts = 0, tie = false; r.P.forEach((p, i) => { if (p.disabled) return; if (p.score > ts) { ts = p.score; top = i; tie = false; } else if (p.score === ts && ts > 0) tie = true; });
      if (!tie && top >= 0 && top !== r.crown) { r.crown = top; const [gx, gy] = toW(c, top, 0, c.A); r.ev.push(['crown', Math.round(gx), Math.round(gy), top]); } }
    if (nothingEnds(r)) return;
    const alive = r.P.map((p, i) => p.lives > 0 ? i : -1).filter(i => i >= 0);
    const humanAlive = alive.some(i => r.seats[i]), rank = (a, b) => (r.P[b].lives * 1e4 + r.P[b].score) - (r.P[a].lives * 1e4 + r.P[a].score);
    const teams = new Set(alive.map(i => r.P[i].team)), human = r.seats.some(Boolean);
    let over = false;
    if (r.mode === 'practice') over = !humanAlive;
    else if (r.mode === 'king') { if (r.kt >= 180) { over = true; const top = r.P.map((p, i) => i).filter(i => !r.P[i].disabled).sort((a, b) => r.P[b].score - r.P[a].score)[0]; r.win = r.P[top]?.score > 0 ? top : -1; } }
    else if (r.mode === 'survival') over = human ? !humanAlive : alive.length <= 1;
    else if (r.mode === 'team') { if (teams.size <= 1) { over = true; r.wt = alive.length ? r.P[alive[0]].team : -1; const tm = r.P.map((p, i) => i).filter(i => r.P[i].team === r.wt); r.win = tm.find(i => r.seats[i] && r.P[i].lives > 0) ?? tm.sort(rank)[0] ?? -1; } }
    else over = alive.length <= 1 || (human && !humanAlive);
    // Rounds: a round ends when one side/team is left or the waves run dry; after the last round the top score wins.
    const cleared = r.wi >= r.waves.length && !r.pour && !r.balls.length && !MEV.live(r);
    if (r.rounds && (over || cleared)) {
      if (r.lv >= r.rounds) {
        const act = r.P.map((p, i) => i).filter(i => !r.P[i].disabled);
        if (r.mode === 'team') { const ts = [0, 1].map(t => act.filter(i => r.P[i].team === t).reduce((a, i) => a + r.P[i].score, 0)); r.wt = ts[1] > ts[0] ? 1 : 0; const tm = act.filter(i => r.P[i].team === r.wt); r.win = tm.find(i => r.seats[i]) ?? tm.sort((a, b) => r.P[b].score - r.P[a].score)[0] ?? -1; }
        else r.win = act.sort((a, b) => r.P[b].score - r.P[a].score)[0] ?? -1;
        r.ph = 'over'; r.timer = 7; r.balls = []; r.pu = []; r.pour = null; r.ev.push(['mend', 0, 0, r.win]);
      } else {
        r.ph = 'inter'; r.timer = 2.4; r.balls = []; r.pour = null; r.pu = []; r.ev.push(['rend', r.lv]);
        r.gate = new Set(r.P.map((p, i) => i).filter(i => r.seats[i] && !r.P[i].disabled));
        r.P.forEach((p, i) => { if (!r.seats[i] && !p.disabled) { const o = offerFor(p, r.lv); if (o.length) grant(p, o[Math.floor(Math.random() * o.length)]); } });
      }
    } else if (over) {
      r.ph = 'over'; r.timer = 7; r.balls = []; r.pu = [];
      if (r.mode !== 'king' && r.mode !== 'team') r.win = alive.sort(rank)[0] ?? -1;
      r.ev.push(['mend', 0, 0, r.win]);
    } else if(cleared){
      // Round cleared: breather + global animation, then the upgrade draft (humans) / auto-pick (bots)
      r.ph='inter'; r.timer=2.4; r.gate=new Set(r.P.map((p,i)=>i).filter(i=>r.seats[i]&&r.P[i].lives>0)); r.ev.push(['rend',r.lv]); r.pu = [];
      r.P.forEach((p,i)=>{if(!r.seats[i]&&p.lives>0){const o=offerFor(p,r.lv);if(o.length)grant(p,o[Math.floor(Math.random()*o.length)])}});
    }
    if (r.ph !== 'play') { MEV.reset(r); LOADOUT.reset(r); }
  }
  function startGameR(r) { if (RULES.cur().mode === 'daily' && r.seats.some(Boolean)) { const m = Math.random; Math.random = mulberry(RULES.daily().seed ^ 0x5eed); try { startGame(r); } finally { Math.random = m; } } else startGame(r); }
  return {DT,mkRoom,startGame:startGameR,step,rayHit,toW,toL,hzPos,ghostVis,predict,useItem,ultimate,ultGain,clear,curve,arrive,glide,HD};
})();

// ================= RULES presentation: ball looks (p4 hook), floor overlay, popups, menu, online helpers =================
const RULES_COL={};
// p4 asks this for every typed ball: [THREE.Color, emissive, visible, scale]
function RULES_LOOK(b){const t=BALL_TYPES[b.t];if(!t)return null;const c=RULES_COL[b.t]??=new THREE.Color(t.col);return [c,t.em??.15,b.t!=='gh'||Engine.ghostVis(room,b),(t.r||10)/10]}
const RP=[];// floating popups {x,y,t,txt,col,big}
function rulesPop(x,y,txt,col,big){if(!isFinite(x)||!isFinite(y))return;const k=RP.filter(o=>clock-o.t<.5&&Math.hypot(o.x-x,o.y-y)<160).length;RP.push({x,y,t:clock,txt,col:col||'#ece7da',big,k});if(RP.length>14)RP.shift()}
const BANNER_SW={mi:['SWARM WAVE','MINI BALLS · 1/3 DAMAGE EACH','#8fc3d9'],au:['GOLD RUSH','RETURN THEM FOR POINTS','#e8b83c'],fb:['FIRE WAVE','A FIREBALL COSTS 2 LIVES','#f07a30'],fr:['ICE WAVE','A FREEZE BALL IN YOUR GOAL FREEZES YOU','#9fdcf4'],sm:['SMOKE WAVE','THEY BURST INTO SMOKE ON A SHIP','#b4b8c4'],gv:['GRAVITY WAVE','THEY BEND THE PATH OF OTHER BALLS','#9a86e0'],gh:['MIRAGE','NOW YOU SEE THEM, NOW YOU DON\'T','#c4cbe6'],sp:['SEED WAVE','A BLOCKED ONE TURNS INTO 3','#7cc6d6'],sl:['SLIPPERY WAVE','A MAGNET CANNOT HOLD THEM','#9bd88a'],gi:['BOSS WAVE','ONE HIT TAKES ALL BUT ONE LIFE','#e0614f']};
let rulesResult=null;
function rulesEvents(){
 for(const e of room.ev){const [k,x,y,s]=e;
  if(k==='sw'){const b=BANNER_SW[BT_KEYS[e[4]]];if(b&&playing){banner={t:clock,title:b[0],sub:b[1],col:b[2]}}}
  else if(k==='pu'){const q=PICKUPS[PU_KEYS[e[4]]];if(q)rulesPop(x,y,q.name,q.col)}
  else if(k==='pg'){const q=PICKUPS[PU_KEYS[e[4]]];if(q){rulesPop(x,y,q.name+'!',C[s]||q.col,s===0);if(s===0&&playing){note=q.name.toUpperCase()+(q.name==='Freeze'?' · RIVALS SLOWED':'');until=clock+1.6}}}
  else if(k==='tr')rulesPop(x,y,TRICKS[e[4]]+' +'+e[5],C[s],s===0);
  else if(k==='cb')rulesPop(x,y,'x'+e[4]+' COMBO',C[s],s===0);
  else if(k==='ld'&&playing){let q=null;for(const b of room.balls)if(b.t&&BALL_TYPES[b.t].ic&&!b.ev&&b.t!=='gi'&&Math.hypot(b.x-x,b.y-y)<14)q=BALL_TYPES[b.t];if(q)rulesPop(x,y,q.name.toUpperCase(),'#'+q.col.toString(16).padStart(6,'0'))}
  else if(k==='su'){if(e[4]>=3)rulesPop(x,y,'SUPER BALL!',C[s],true);else if(s===0)rulesPop(x,y,'SUPER '+e[4]+'/3 · '+names[e[5]],C[s])}
  else if(k==='sp')rulesPop(x,y,'SPLIT','#7cc6d6');
  else if(k==='rsp')rulesPop(x,y,names[s]+' IS BACK',C[s]);
  else if(k==='ls'&&playing){if(s===0){note='LAST STAND · PADDLE +25%';until=clock+2.2}else rulesPop(x,y,'LAST STAND',C[s])}
  else if(k==='crown'&&playing){note=names[s]+' WEARS THE CROWN';until=clock+1.8}
  else if(k==='ko'&&playing&&(s===0||e[4]===0)){note=names[s]+' KO '+names[e[4]];until=clock+2}
  else if(k==='mend'&&playing)rulesFinish();
 }
}
function rulesFinish(){
 const p=room.P[0],m=room.mode,key=m==='daily'?'daily-'+(room.seed||RULES.daySeed()):m,o={score:p.score,round:room.lv};
 if(m==='survival')o.time=Math.floor(room.gt);
 const nb=RULES.record(key,o);rulesResult={m,key,score:p.score,round:room.lv,time:room.gt,nb,best:RULES.best(key),team:room.mode==='team'?(p.team===room.wt):null,miss:room.miss,st:{...p.st},at:clock};
}
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
// One short line of mode status under the top panel
function rulesStatus(){
 const m=room.mode,p=room.P[0];let t='';
 if(m==='king')t='KING · '+mmss(Math.max(0,180-room.kt))+(room.crown>=0?' · CROWN '+names[room.crown]:'');
 else if(m==='survival')t='SURVIVAL · '+mmss(room.gt);
 else if(m==='practice')t='PRACTICE · MISSES '+room.miss;
 else if(m==='potato')t='HOT POTATO';
 else if(m==='team'){const a=room.P.filter(q=>q.team===0&&q.lives>0).length,b=room.P.filter(q=>q.team===1&&q.lives>0).length;t='TEAMS · '+(p.team===0?'YOU':'')+' A '+a+'  VS  B '+b+(p.team===1?' YOU':'')}
 else if(m==='daily')t='DAILY · '+(room.tw||[]).map(k=>(DAILY_TWISTS.find(d=>d[0]===k)||[,''])[1]).join(' · ');
 if(p.cb>=6)t+=(t?'   ':'')+'COMBO x'+(1+Math.min(4,Math.floor(p.cb/6)));
 if(p.fx?.fz>0)t+=(t?'   ':'')+'FROZEN';if(p.m.phoenix>0)t+=(t?'   ':'')+'PHOENIX READY';
 return t.toUpperCase()
}
function rulesOverlay(){
 if(!view||!view.project)return;const P=Math.max(1,typeof pixSize==='number'?pixSize:2),S=v=>Math.max(P,Math.round(v/P)*P);
 const px=(x,y,h=2)=>view.project(x,y,view.height(x,y)+h),dot=(x,y,s,col,a)=>{if(FPV.was){if(x<-99)return;s=Math.max(P,s*.7*FPV.px/scale);a*=.6}g.globalAlpha=a;g.fillStyle=col;g.fillRect(Math.round((x-s/2)/P)*P,Math.round((y-s/2)/P)*P,s,s)};
 
 g.save();
  // hazards and the glass balls of the pick-ups: fx.js draws them in 3D. Here: the picture of what a pick-up does, blinking before it expires
  for(const q of room.pu||[]){if(!PICKUPS[q.k]||q.t<3&&(clock*6|0)%2)continue;
   const [x,y]=px(q.x,q.y,14+Math.sin(clock*3+q.id)*4),w=(FPV.was?FPV.px:scale)*20;if(x<-99)continue;
   g.globalAlpha=.62;g.fillStyle='#0b0d15';g.beginPath();g.arc(x,y,w*.72,0,tau);g.fill();g.globalAlpha=1;iconDraw(q.k,g,x,y,w/8.4)}
 // hidden ghost balls keep a faint outline so nothing is unfair
 for(const b of room.balls)if(b.t==='gh'&&!b.z&&!Engine.ghostVis(room,b)){const n=10;for(let i=0;i<n;i++){const an=i/n*tau,[x,y]=px(b.x+Math.cos(an)*11,b.y+Math.sin(an)*11,10);dot(x,y,P,'#c4cbe6',.5)}}
 // team / personality tags under each seat label
 if(playing&&typeof hcap==='function')for(let i=1;i<room.N;i++){const p=room.P[i];if(p.disabled)continue;const [x,y]=view.label(i);
  const tag=room.mode==='team'?(p.team===room.P[0].team?'MATE':'RIVAL'):(!room.seats[i]&&room.ph!=='play'||room.mt<6)&&!(Net.role==='client'&&Net.humans[(i+Net.seat)%room.N])&&!(Net.role==='host'&&room.seats[i])?PERSONAS[p.pers]?.name:'';
  if(tag){g.globalAlpha=.85;scap(tag,x,y+(W<520?17:19)*HUDZ,room.mode==='team'&&p.team===room.P[0].team?'#8fc3d9':'#d5d8e4',8)}}
 // popups
 for(let i=RP.length-1;i>=0;i--){const o=RP[i],k=(clock-o.t)/1.3;if(k>=1||k<0){RP.splice(i,1);continue}
  const [x,y]=px(o.x,o.y,30-k*20);const yy=y+(W<520?24:28)*HUDZ+o.k*(W<520?13:17);/* below the name tag */g.globalAlpha=k<.7?1:1-(k-.7)/.3;stext(o.txt,x,yy,o.big?(W<520?1.6:2.1):1.25,o.col)}
 // mode line under the top panel
 if(playing&&typeof hcap==='function'){const t=rulesStatus();if(t){g.globalAlpha=.95;const y=hud.btm+(clock<until&&note?26*HUDZ+22:18);{const w=capW(t,9)+24;hplate(W/2-w/2,y-11*HUDZ,w,22*HUDZ)}hcap(t,W/2,y,UI.ink,'center',9)}}
 g.restore();g.globalAlpha=1
}
// ---------- menu (fallback controls when the UI has none) ----------
// Bridges for the UI agent's Modes panel (ui_plus.js) and SOCIAL's bot buttons
const DIFFICULTIES=BOT_LEVELS;
function getGameMode(){return RULES.cur().mode}
function setGameMode(id){RULES.set('mode',id)}
function getDifficulty(){return RULES.remote?RULES.remote.diff:RULES.diffNow()}
function setDifficulty(id){const i=BOT_LEVELS.findIndex(l=>l.id===id);if(i<0)return;RULES.set('diff',id);
 try{if(typeof INP==='object'&&INP){INP.bots=i;if(typeof saveINP==='function')saveINP()}}catch{}}
function rulesMenu(){
 if(typeof document==='undefined'||!$('matchSetup'))return;
 if(!$('ruleTog')){
  const tg=[['types','BALLS','Special ball types'],['pickups','ITEMS','Floor pick-ups'],['hazards','HAZARDS','Biome hazards'],['assist','ASSIST','Start each round with a 1-goal shield'],['brk','SHIP BREAKING','A fully charged shot breaks a piece off a ship that only blocks it. Pulse it in time to defend']];
  $('matchSetup').closest('.field').insertAdjacentHTML('afterend','<div class="field" id="rulesField"><span class="lab">Bots</span><div class="seg" id="ruleDiff" role="group" aria-label="Bot difficulty">'+BOT_LEVELS.map(l=>'<button type="button" data-d="'+l.id+'" title="'+l.desc+'">'+l.name.toUpperCase()+'</button>').join('')+'</div></div><div class="field" id="rulesOpts"><span class="lab">Extras</span><div class="seg" id="ruleTog" role="group" aria-label="Extras">'+tg.map(([k,n,t])=>'<button type="button" data-k="'+k+'" title="'+t+'" aria-pressed="false">'+n+'</button>').join('')+'</div></div><div class="field" id="mixField"><span class="lab">Mix match</span><div><div class="seg" id="mixSeg" role="group" aria-label="Mix match"><button type="button">OFF</button><button type="button">ON</button></div><p>Off: every map has its own balls, items and cards. On: those of all maps are mixed up here.</p></div></div>');
  [...$('mixSeg').children].forEach((b,i)=>b.onclick=()=>RULES.set('mix',i));
  for(const b of $('ruleDiff').children)b.onclick=()=>setDifficulty(b.dataset.d);
  for(const b of $('ruleTog').children)b.onclick=()=>RULES.set(b.dataset.k,RULES[b.dataset.k]?0:1);
 }
 rulesMenuSync()
}
function rulesMenuSync(){
 const c=RULES.cur(),guest=Net.role==='client';
 if($('ruleDiff'))for(const b of $('ruleDiff').children){const on=b.dataset.d===getDifficulty();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.disabled=guest||c.mode==='practice'}
 if($('mixSeg'))[...$('mixSeg').children].forEach((b,i)=>{const on=!!c.mix===!!i;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.disabled=guest});
 if($('ruleTog'))for(const b of $('ruleTog').children){const on=!!c[b.dataset.k];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.disabled=guest}
 if(!playing&&$('desc')&&/^\s*(SOLO|ONLINE)/.test($('mode').textContent))$('desc').textContent=rulesDesc(); // a result line stays until the setup changes
}
function rulesDesc(){
 const c=RULES.cur(),m=RULES.modeInfo();let t=m.desc;
 if(c.mode==='daily'){const dl=RULES.daily();t='Today: '+dl.biome+', '+dl.text.join(', ')+'. Same for everyone.'+(dl.best?' Best '+dl.best+'.':'')}
 else{const b=RULES.best(c.mode);if(b.score)t+=' Best '+b.score+(b.time?' · '+mmss(b.time):'')+'.'}
 return t
}
function rulesResultText(){
 const o=rulesResult;if(!o)return '';
 let t=RULES.modeInfo(o.m).name+' · round '+o.round+' · '+o.score+' points';
 if(o.m==='survival')t+=' · survived '+mmss(o.time);
 if(o.m==='practice')t+=' · '+o.miss+' misses';
 t+=' · best combo x'+(1+Math.min(4,Math.floor(o.st.cb/6)))+' ('+o.st.cb+' returns)';
 if(o.nb)t+=' · NEW BEST'+(o.nb.time?' TIME':o.nb.score?' SCORE':' ROUND');
 return t
}
// ---------- online: compact extra state on top of the snapshot ----------
function rulesSnap(r){
 return {gt:r1(r.gt||0),kt:r1(r.kt||0),cr:r.crown,wt:r.wt,mi:r.miss,
  E:MEV.pack(r),W:WILD.pack(r),L:LOADOUT.pack(r),X:r.P.map(p=>[p.fx.fz>0?r1(p.fx.fz):0,p.cb,p.ls?1:0,p.rs>0?r1(p.rs):0,p.team,p.pers,p.st.h,p.st.g,p.st.ko,p.st.cb,p.st.pu,p.st.tr,p.st.ga|0,p.st.saves|0,p.shd>0?r1(p.shd):0,p.fx.ice>0?(p.fx.jam?-1:1)*r1(p.fx.ice):0,p.chip?r3(p.chip):0,p.fx.wd>0?r1(p.fx.wd):0,BREAKER.pack(p)]),
  U:r.pu.map(q=>[q.id,PU_KEYS.indexOf(q.k),Math.round(q.x),Math.round(q.y),r1(q.t)]),
  H:r.hz.map(h=>[HZ_KEYS.indexOf(h.k),Math.round(h.x),Math.round(h.y),h.r,h.o||0,r3(h.a||0),h.w||0])}
}
function rulesApply(m,my,R){
 const r=room,c=r.c,rot=my*2*Math.PI/r.N;
 r.gt=+m.gt||0;r.kt=+m.kt||0;r.crown=R(m.cr??-1);r.wt=m.wt??-1;r.miss=m.mi||0;
 MEV.unpack(r,m.E,my,R);WILD.unpack(r,m.W,my);LOADOUT.unpack(r,m.L,my,R);
 (m.X||[]).forEach((a,i)=>{const p=r.P[R(i)];if(!p)return;p.fx.fz=a[0];p.shd=a[14]||0;p.fx.ice=Math.abs(a[15]||0);p.fx.jam=a[15]<0?1:0;p.chip=a[16]||0;p.fx.wd=a[17]||0;BREAKER.unpack(p,a[18]);p.cb=a[1];p.ls=a[2];p.rs=a[3];p.team=a[4];p.pers=a[5];p.st={h:a[6],g:a[7],ko:a[8],cb:a[9],pu:a[10],tr:a[11],gf:a[7],hits:a[6],ga:a[12]|0,saves:a[13]|0}});
 r.pu=(m.U||[]).map(a=>{const [x,y]=Engine.toL(c,my,a[2],a[3]);return {id:a[0],k:PU_KEYS[a[1]],x,y,t:a[4]}}).filter(q=>q.k);
 r.hz=(m.H||[]).map(a=>{const [x,y]=Engine.toL(c,my,a[1],a[2]);return {k:HZ_KEYS[a[0]],x,y,r:a[3],o:a[4],a:a[5]-rot,w:a[6]}}).filter(h=>h.k);
}
function rulesGuestStart(cf){
 RULES.remote=RULES.unpack(cf.ru)||RULES.remote;const c=RULES.cur(),r=room;
 r.mode=c.mode;r.diff=c.diff;r.opt={types:c.types,pickups:c.pickups,hazards:c.hazards,assist:c.assist,brk:c.brk??1,mix:c.mix||0};
 r.tw=c.mode==='daily'?RULES.daily().twists:[];r.seed=c.mode==='daily'?RULES.daily().seed:0;rulesResult=null;
}
// Install: wrap the shared overlay and event pump (called once from p6 after every part is defined)
function rulesInstall(){
 if(typeof worldOverlay==='function'){const wo=worldOverlay;worldOverlay=function(){rulesOverlay();return wo.apply(this,arguments)}}
 if(typeof events==='function'){const ev=events;events=function(){try{rulesEvents()}catch(e){console.warn(e)}return ev.apply(this,arguments)}}
 setTimeout(rulesMenu,0)
}
