 return '<button class="tier'+t+'" style="--tone:'+tone+';--mist:'+tone+'40;--rar:'+tc+'" onclick="pick('+j+')"><small><b>'+(j+1)+'</b>'+type+'</small><svg aria-hidden="true" viewBox="0 0 160 110"><circle cx="80" cy="55" r="51" opacity=".3" stroke-dasharray="2 7"/>'+symbols[cat]+'</svg><strong>'+n+'</strong><span>'+txt+'</span><i>'+'★'.repeat(t+1)+' '+tn+'</i></button>'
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
function pick(j){if(!$('draft').open||offers[j]==null)return;if(Net.role==='client'){netSet({pk:[room.lv,j]})}else{grant(room.P[0],offers[j]);room.gate.delete(0);if(!room.gate.size)room.timer=1.3}offers=[];$('draft').close();clearInput();sound(500,.25,1100)}
$('draft').oncancel=e=>e.preventDefault();
function selectCount(n,force){
 if(playing||(Net.role==='client'&&!force))return;
 count=n;
 room=Engine.mkRoom('solo',Math.max(4,n));
 T=tau/room.N;L=A*Math.tan(T/2);cache='';
 Engine.startGame(room);
 for(let el of $('seats').children)el.classList.toggle('active',+el.textContent===n);$('mode').textContent='SOLO  /  '+n+' PLAYERS';$('desc').textContent=(['','','Duel','','Square','','Hexagon','','Octagon'][n])+' · You vs '+(n-1)+' bot'+(n===2?'':'s');
 if(typeof ensureView==='function')ensureView();
 if(Net.role==='host')netReseat();else if(Net.role)applyIdentity()}
$('depth').onclick=()=>{deep=!deep;$('depth').textContent=deep?'3D':'2.5D'};
function fire(){const p=room.P[0];if(Net.role==='client'){if(p.m.bomb&&!(p.reload>0))Net.bombN++;return}fireFor(0)}
function fireFor(s){
 const p=room.P[s],c=room.c;if(!p.m.bomb||p.reload>0||room.fuse||room.ph!=='play')return;
 p.reload=20;const th=p.aim*1.48,[x,y]=Engine.toW(c,s,p.u,450),[dx,dy]=Engine.toW(c,s,Math.sin(th),-Math.cos(th));
 room.balls.push({id:room.nid++,x,y,z:0,vx:dx*610,vy:dy*610,last:s,prev:-1,cap:-1,hot:0,bomb:6});if(s===0)sound(160,.22,820)
}

const Engine = (() => {
  const DT = 1 / 240, PT = 8, MAXHOLD = 4;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mk = o => { o.PY = o.A - 24; o.cs = []; o.sn = []; for (let s = 0; s < o.N; s++) { const a = s * 2 * Math.PI / o.N; o.cs.push(Math.cos(a)); o.sn.push(Math.sin(a)); }
    o.L = o.A * Math.tan(Math.PI / o.N); o.G = o.L - 14; // goal mouth spans the whole side, corner posts sit on the vertices
    o.SP = Math.sqrt(o.L / 215); o.PW = 55 * o.SP; return o; };
  const BASE = { A: 520, BR: 10, LIVES: 6, MR: 125, drop: 190, rim: 160, botBase: 318, gap: 0.40,
      base: lv => Math.min(330 + 26 * lv, 640) * cfg.speed, BOWL: 46, BOWLZ: 150,
      // The centre bowl pushes balls out in waves: 1, 3, 6, 12, then the rest of the round in waves of up to 12.
      waves: lv => { const w = [1, 3, 6, 12]; let extra = Math.min(78, (lv - 1) * 8 + Math.max(0, count - 4) * 2); while (extra > 0) { const n = Math.min(12, extra); w.push(n); extra -= n; } return w; } };
  const CFGS = {}; for (const n of [4, 6, 8]) CFGS[n] = mk({ ...BASE, N: n });
  const toL = (c, s, x, y) => [x * c.cs[s] + y * c.sn[s], -x * c.sn[s] + y * c.cs[s]];
  const toW = (c, s, x, y) => [x * c.cs[s] - y * c.sn[s], x * c.sn[s] + y * c.cs[s]];
  // Cast a ray from a world point; returns [hitX, hitY, side, distance]
  function rayHit(c, x, y, dx, dy) {
    let best = [x, y, 0, Infinity];
    for (let i = 0; i < c.N; i++) { const m = dy * c.cs[i] - dx * c.sn[i]; if (m > 1e-6) { const d = (c.A + x * c.sn[i] - y * c.cs[i]) / m; if (d < best[3]) best = [x + dx * d, y + dy * d, i, d]; } }
    return best;
  }
  const newP = c => ({ m:newMods(),taken:new Set(),picks:0,guard:0,reload:0,aim:0,disabled:false,u: 0, tu: 0, vu: 0, lives: c.LIVES, score: 0, pulse:false, mag: false, pull:false, alt:false, fire:false, fast: false, ch: 0, cd: 0, held:0, name: 'BOT', bt: 0 });
  function mkRoom(code, N) {
    const c = CFGS[N];
    return { code, N, c, clients: new Set(), seats: Array(N).fill(null), P: Array.from({ length: N }, () => newP(c)),
      ph: 'lobby', lv: 1, balls: [], nid: 1, spawned: 0, total: 0, spT: 0, waves: [], wi: 0, aim: { seats: [0], ang: 0 }, timer: 0, ev: [], tick: 0, win: -1, gate: new Set() };
  }
  function resetPlayers(r) { r.P.forEach((p, i) => { Object.assign(p, newP(r.c), { name: r.seats[i] ? 'YOU' : 'BOT' }); }); }
  // Pick who the next wave is aimed at: consecutive living players, rotating every wave.
  // 1 ball -> one player, 3 -> three neighbours, bigger waves cover everyone. r.aim.ang = direction the bowl tips.
  function nextAim(r) {
    const c = r.c, al = r.P.map((p, i) => p.lives > 0 && !p.disabled ? i : -1).filter(i => i >= 0);
    if (!al.length) { r.aim = { seats: [0], ang: Math.PI / 2 }; return; }
    r.wrot = ((r.wrot ?? Math.floor(Math.random() * al.length)) + 1 + Math.floor(Math.random() * 2)) % al.length;
    const n = Math.min(r.waves[r.wi] || 1, al.length), seats = [];
    for (let k = 0; k < n; k++) seats.push(al[(r.wrot + k) % al.length]);
    let sx = 0, sy = 0; for (const s of seats) { const [x, y] = toW(c, s, 0, c.A); sx += x; sy += y; }
    r.aim = { seats, ang: Math.hypot(sx, sy) > 1 ? Math.atan2(sy, sx) : Math.atan2(...toW(c, seats[0], 0, c.A).reverse()) };
  }
  function setup(r) { r.solo=0; r.fuse=0; r.waves = r.c.waves(r.lv); r.wi = 0; r.total = r.waves.reduce((a, b) => a + b, 0); r.spawned = 0; r.spT = 2.6; r.pour = null; r.balls = []; nextAim(r); }
  function startGame(r) { resetPlayers(r);offers=[];r.P.forEach((p,i)=>{if(count===2 && i%2){p.disabled=true;p.lives=0}}); r.lv = 1; r.mt = 0; r.win = -1; r.gate=new Set(); setup(r); r.ph = 'play'; r.ev.push(['lv',1]); }

  // mode: 'shot' = aimed power shot (pulse pressed while magnet held), 'minor' = magnet released without pulse, 'radial' = pulse on its own
  function shoot(r, s, mode) {
    const c = r.c, p = r.P[s], radial = mode === 'radial', q = Math.min(1, p.ch / (radial ? pulseCharge(p) : charge(p)));
    const f = mode === 'shot' ? Math.max(.45, q) : mode === 'minor' ? 0 : Math.max(.35, q); // a quick tap still gives a real pulse
    p.mag = false; p.pulse = false; p.held = 0; p.ch = 0;
    p.cd = (mode === 'minor' ? .3 : radial ? cfg.pulseCool : cfg.cool) * (mode === 'minor' ? 1 : Math.max(.2, 1 - p.m.cool));
    const range = radial ? pulseRange(p) : reach(p), theta = p.aim * 1.48;
    const [ox, oy] = toW(c, s, p.u, c.PY), [adx, ady] = toW(c, s, Math.sin(theta), -Math.cos(theta)), hit = rayHit(c, ox, oy, adx, ady);
    for (const b of r.balls) {
      if (b.z > 0) continue;
      const [lx, ly] = toL(c, s, b.x, b.y);
      if (Math.hypot(lx - p.u, ly - c.PY) > range) continue;
      let dx, dy;
      if (radial) { dx = lx - p.u + p.vu * .035; dy = ly - (c.A + 30); } else { dx = Math.sin(theta); dy = -Math.cos(theta); }
      const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      const sp = mode === 'minor' ? c.base(r.lv) * 1.2 : Math.min(2300, (c.base(r.lv) * 1.55 + 760 * f * (radial ? cfg.pulsePow : cfg.power)) * (1 + p.m.shot + (radial ? .1 : .15)));
      const [wx, wy] = toW(c, s, dx, dy);
      b.vx = wx * sp; b.vy = wy * sp; touch(b, s); b.cap = -1;
      if (mode === 'minor') { b.surge = .35; }
      else { b.bolt = .29; b.trail = []; if (f > .85) { b.hot = 3; b.xd = p.m.dmg; } if (!radial && p.m.seek) { b.seek = 1.5; b.tx = hit[0]; b.ty = hit[1]; } }
    }
    r.ev.push([mode === 'minor' ? 'mp' : 'bl', Math.round(ox), Math.round(oy), s, f]);
  }

  function pickTarget(r, s) {
    const opts = r.P.map((p, i) => i).filter(i => i !== s && r.P[i].lives > 0);
    if (!opts.length) return -1;
    opts.sort((a, b) => r.P[a].lives - r.P[b].lives + (Math.random() - .5) * 8);
    return opts[0];
  }
  function botThink(r, s) {
    const c = r.c, p = r.P[s];
    if (r.ph !== 'play') { p.tu = 0; p.pull = p.alt = false; return; }
    let best = null, bt = 1e9, near = 0;
    for (const b of r.balls) {
      if (b.z > 0) continue;
      const [lx, ly] = toL(c, s, b.x, b.y), [vx, vy] = toL(c, s, b.vx, b.vy);
      if (Math.hypot(lx - p.u, ly - c.PY) < reach(p) * .9) near++;
      if (vy > 10 && ly < c.PY) { const t = (c.PY - ly) / vy; if (t < bt) { bt = t; best = Math.max(-c.G, Math.min(c.G, lx + vx * t)) + ((b.id * 37) % 11 - 5) * 5; } }
    }
    p.tu = (best === null ? 0 : best) / (c.G - width(p));
    if (p.mag && !p.pulse) {
      p.pull = true; p.bt -= DT;
      if (p.bt <= 0) {
        const tg = pickTarget(r, s);
        if (tg >= 0) { const [gx, gy] = toW(c, tg, rnd(-.6, .6) * c.G, c.A), [lx, ly] = toL(c, s, gx, gy); p.aim = Math.max(-1, Math.min(1, Math.atan2(lx - p.u, -(ly - c.PY)) / 1.48)); }
        if (Math.random() < .75) p.fire = true; else p.pull = false;
      }
    } else {
      p.pull = false;
      const skill = Math.min(1, .3 + r.lv * .07);
      if (p.cd <= 0 && near >= 1 && Math.random() < .0035 * (1 + 2 * skill)) { p.pull = true; p.bt = rnd(.35, 1.1); }
    }
  }

  function step(r) {
    const c = r.c, N = r.N, A = c.A, G = c.G, PY = c.PY, BR = c.BR, dt = DT, play = r.ph === 'play';
    const held = new Array(N).fill(0); for (const b of r.balls) if (b.cap >= 0) held[b.cap]++;
    for (let s = 0; s < N; s++) {
      const p = r.P[s]; if (p.cd > 0) p.cd -= dt;
      if (p.lives <= 0) { p.mag = false; p.fire = false; continue; }
      if (!r.seats[s]) botThink(r, s);
      p.reload=Math.max(0,p.reload-dt);const lim = G - width(p), tg = Math.max(-1, Math.min(1, p.tu)) * lim;
      const mx = (r.seats[s] ? (p.fast ? cfg.boost : cfg.move) : c.botBase + Math.min(r.lv, 12) * 16) * c.SP * dt * (1 + p.m.speed) * magSlow(p, held[s]);
      const m = Math.max(-mx, Math.min(mx, tg - p.u)); p.u += m; p.vu = m / dt;
      if (!play) { p.mag = p.pulse = p.fire = false; p.ch = 0; continue; }
      if (p.mag && !p.pulse) {          // magnet held: pull balls in, charge the shot, aim
        p.ch = Math.min(charge(p), p.ch + dt); p.held += dt;
        if (p.fire) shoot(r, s, 'shot');
        else if (!p.pull || p.held > MAXHOLD) shoot(r, s, 'minor');
      } else if (p.mag && p.pulse) {    // pulse on its own: charge a radial blast
        p.ch = Math.min(pulseCharge(p), p.ch + dt); p.held += dt;
        if (!p.alt || p.held > pulseCharge(p) + .8) shoot(r, s, 'radial');
      } else if (p.cd <= 0) {
        if (p.pull) { p.mag = true; p.pulse = false; p.ch = 0; p.held = 0; if (p.fire) shoot(r, s, 'shot'); }
        else if (p.alt) { p.mag = true; p.pulse = true; p.ch = 0; p.held = 0; }
      }
      p.fire = false;
    }
    if (r.ph === 'inter') { r.timer -= dt; if (r.timer <= 0 && !r.gate.size) { r.lv++; setup(r); r.ph = 'play'; r.ev.push(['lv', r.lv]); } }
    else if (r.ph === 'over') { if ((r.timer -= dt) <= 0) { r.ph = 'lobby'; r.balls = []; } }
    if (!play) return;

    // Pace: the first minute or so is relaxed, then it ramps up. 'Wave pace' and 'Launch rate' scale it.
    r.mt = (r.mt || 0) + dt;
    const warm = Math.min(1, r.mt / 90), pace = (cfg.wave || 1) * (.5 + .5 * warm * warm) * (1 + .06 * Math.min(10, r.lv - 1));
    if (!r.pour) r.spT -= dt;
    const live = r.balls.length;
    if (!r.pour && r.wi < r.waves.length && live <= 1 && r.spT > 1.6 / pace) r.spT = 1.6 / pace; // field nearly empty: next wave comes early
    if (!r.pour && r.wi < r.waves.length && r.spT <= 0) {
      r.pour = { n: r.waves[r.wi], k: 0, t: 0, seats: r.aim.seats };
      r.ev.push(['wave', r.wi, r.pour.n, +r.aim.ang.toFixed(3)]); r.wi++;
    }
    if (r.pour && (r.pour.t -= dt) <= 0) {
      // The floating bowl tips toward the wave's target players and the balls fall out one after another.
      const P = r.pour, k = P.k, tg = P.seats, sp = c.base(r.lv) * .8 * (.8 + .2 * warm);
      const s = tg[k % tg.length], [gx, gy] = toW(c, s, rnd(-.55, .55) * c.G, c.A);
      const a = Math.atan2(gy, gx) + rnd(-.05, .05), ca = Math.cos(a), sa = Math.sin(a);
      r.balls.push({ id: r.nid++, x: ca * c.BOWL * .55, y: sa * c.BOWL * .55, z: c.BOWLZ, vz: 90 + rnd(-25, 25), vx: ca * sp, vy: sa * sp, hot: 0, last: -1, prev: -1, cap: -1 });
      r.spawned++; P.k++; P.t = .55 / ((cfg.rate || 1) * (.6 + .4 * warm));
      if (P.k >= P.n) { r.pour = null; r.spT = r.wi < r.waves.length ? (4.6 + P.n * .45) / pace : 0; if (r.wi < r.waves.length) nextAim(r); }
    }
    const final = r.wi>=r.waves.length && !r.pour && r.balls.length===1 && !r.balls[0].z;
    r.solo=final?r.solo+dt:0;
    if(final && r.balls[0].last<0)r.solo=Math.min(r.solo,20.001);
    r.fuse=Math.max(0,r.solo-20);
    const bs = c.base(r.lv) * (.8 + .2 * warm) + r.fuse*64;
    if(r.fuse>=10){
      const b=r.balls[0];
      if(b.last>=0 && r.P[b.last].lives>0){
        const v=r.P[b.last];
        if(v.m.phoenix){v.m.phoenix=0;v.lives=2;r.ev.push(['phoenix',b.x,b.y,b.last])}else{v.lives=0;r.ev.push(['out',b.last])}
        r.ev.push(['boom',b.x,b.y,b.last]);r.balls=[];
      }else r.fuse=r.solo=0;
    }
    const kf = sp => Math.min(1500, Math.max(sp * cfg.kick, bs * 1.15)) / (sp || 1); // walls hand the ball extra momentum
    for (const b of r.balls) {
      if (b.z > 0) { b.vz = (b.vz || 0) - 1500 * dt; b.z += b.vz * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.z <= 0) { b.z = 0; b.vz = 0; r.ev.push(['ld', Math.round(b.x), Math.round(b.y)]); } continue; }
      if(b.bomb && (b.bomb-=dt)<=0){let owner=r.P[b.last];if(owner?.lives>0&&!--owner.lives)r.ev.push(['out',b.last]);r.ev.push(['boom',b.x,b.y,b.last]);b.dead=true;continue}
      if(b.bolt>0)b.bolt-=dt;
      if(b.surge>0)b.surge-=dt;
      if (b.hot > 0) b.hot -= dt;
      if (b.seek > 0) { b.seek -= dt; const sp = Math.hypot(b.vx, b.vy); let ang = Math.atan2(b.vy, b.vx); const want = Math.atan2(b.ty - b.y, b.tx - b.x), da = ((want - ang + 3 * Math.PI) % (2 * Math.PI)) - Math.PI; ang += Math.max(-3.2 * dt, Math.min(3.2 * dt, da)); b.vx = Math.cos(ang) * sp; b.vy = Math.sin(ang) * sp; }
      b.cap = -1;
      for (let s = 0; s < N; s++) { // magnets
        const p = r.P[s]; if (r.fuse || !p.mag || p.pulse || p.lives <= 0) continue;
        const [lx, ly] = toL(c, s, b.x, b.y);
        if (Math.hypot(lx - p.u, ly - PY) >= reach(p)) continue;
        let [vx, vy] = toL(c, s, b.vx, b.vy);
        const hx=p.u+((b.id%3)-1)*20, hy=PY-36-(b.id%2)*18;
        const grip=1-Math.exp(-dt*132);
        vx+=((hx-lx)*24+p.vu-vx)*grip; vy+=((hy-ly)*24-vy)*grip; b.bolt=0; b.seek=0;
        [b.vx, b.vy] = toW(c, s, vx, vy); b.cap = s; touch(b,s); break;
      }
      if (b.cap < 0) {
        const sp = Math.hypot(b.vx, b.vy) || 1, hi = bs * 1.25; let ns = sp;
        if(sp===1 && !b.vx && !b.vy)b.vx=bs; if (sp > hi && !(b.bolt>0) && !(b.surge>0)) ns = sp - (sp - hi) * 0.7 * dt; else if (sp < bs * 0.9) ns = sp + (bs - sp) * 2 * dt;
        b.vx *= ns / sp; b.vy *= ns / sp;
        let m = -1e9; for (let s = 0; s < N; s++) { const l = -b.x * c.sn[s] + b.y * c.cs[s]; if (l > m) m = l; }
        const k = Math.max(0, (m - (A - c.rim)) / c.rim); // raised rim: gentle push toward the middle
        if (k > 0) { const d = Math.hypot(b.x, b.y) || 1; b.vx -= b.x / d * 140 * k * dt; b.vy -= b.y / d * 140 * k * dt; }
        for (let s = 0; s < N; s++) { const p = r.P[s]; if (!p.m.slow || p.lives <= 0) continue; // stasis field
          if (-b.x * c.sn[s] + b.y * c.cs[s] > A - 170) { const v = Math.hypot(b.vx, b.vy), lo = bs * .65; if (v > lo) { const q = Math.max(lo / v, 1 - 3 * dt); b.vx *= q; b.vy *= q; } } }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      for (let s = 0; s < N && !b.dead; s++) {
        const p = r.P[s], alive = p.lives > 0;
        let [lx, ly] = toL(c, s, b.x, b.y), [lvx, lvy] = toL(c, s, b.vx, b.vy), ch = false;
        // Solid corner posts on every vertex
        if(ly>A-60){
          const post=Math.sign(lx)*c.L, dx=lx-post,dy=ly-A,dist=Math.hypot(dx,dy);
          if(dist<BR+14 && dist>0){
            const nx=dx/dist,ny=dy/dist,vn=lvx*nx+lvy*ny;
            lx+=nx*(BR+14-dist);ly+=ny*(BR+14-dist);
            if(vn<0){lvx-=2*vn*nx;lvy-=2*vn*ny;const q=kf(Math.hypot(lvx,lvy));lvx*=q;lvy*=q;b.surge=.7;r.ev.push(['wall',b.x,b.y,s,1])}
            ch=true;
          }
        }
        if (ly + BR > A) {
          if (alive && Math.abs(lx) < G) {
            if (ly >= A) {
              let dmg=b.hot>0?2+(b.xd||0):1;let blocked=Math.min(p.guard,dmg);p.guard-=blocked;dmg-=blocked;
              if (dmg) { p.lives = Math.max(0, p.lives - dmg);
                if (b.last >= 0 && b.last !== s) r.P[b.last].score += 50 * dmg;
                if (b.prev >= 0 && b.prev !== s && b.prev !== b.last && r.P[b.prev]) r.P[b.prev].score += 20; }
              const [wx, wy] = toW(c, s, lx, A);
              r.ev.push(['g', Math.round(wx), Math.round(wy), s, dmg, b.last]);
              if (p.lives <= 0) { if (p.m.phoenix) { p.m.phoenix = 0; p.lives = 2; r.ev.push(['phoenix', wx, wy, s]); } else r.ev.push(['out', s]); }
              b.dead = true; break;
            }
          } else { ly = A - BR; if (lvy > 0){ lvy = -lvy; const q=kf(Math.hypot(lvx,lvy)); lvx*=q; lvy*=q; b.surge=.7; r.ev.push(['wall',b.x,b.y,s,0]);} ch = true; }
        }
        if (alive && b.cap!==s && lvy > 0 && ly + BR > PY - PT && ly - BR < PY + PT && Math.abs(lx - p.u) < width(p) + BR * 0.6) {
          const sp0 = Math.hypot(lvx, lvy), ns = Math.min(sp0 * (1.06+p.m.rico) + 10, 1550);
          lvx += ((lx - p.u) / width(p)) * 160 + p.vu * 0.25; lvy = -Math.abs(lvy);
          let n = Math.hypot(lvx, lvy) || 1, dx = lvx / n, dy = lvy / n;
          if (dy > -0.35) { dy = -0.35; dx = (dx < 0 ? -1 : 1) * Math.sqrt(1 - 0.1225); }
          lvx = dx * ns; lvy = dy * ns; ly = PY - PT - BR; ch = true;
          touch(b,s); p.score += 1;
          const [wx, wy] = toW(c, s, lx, ly); r.ev.push(['h', Math.round(wx), Math.round(wy), s]);
        }
        if (ch) { [b.x, b.y] = toW(c, s, lx, ly); [b.vx, b.vy] = toW(c, s, lvx, lvy); }
      }
    }
    const bl = r.balls;
    for (let i = 0; i < bl.length; i++) for (let j = i + 1; j < bl.length; j++) {
      const a = bl[i], b = bl[j]; if (a.dead || b.dead || a.z > 0 || b.z > 0) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
      if (d2 < 4 * BR * BR && d2 > 0) {
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < -200)r.ev.push(["clack",a.x,a.y]);if (rel < 0) { a.vx += rel * nx; a.vy += rel * ny; b.vx -= rel * nx; b.vy -= rel * ny; }
        const sep = (2 * BR - d) / 2; a.x -= nx * sep; a.y -= ny * sep; b.x += nx * sep; b.y += ny * sep;
      }
    }
    r.balls = bl.filter(b => !b.dead);

    const alive = r.P.map((p, i) => p.lives > 0 ? i : -1).filter(i => i >= 0);
    const humanAlive = alive.some(i => r.seats[i]);
    if (alive.length <= 1 || (r.seats.some(Boolean) && !humanAlive)) {
      r.ph = 'over'; r.timer = 7; r.balls = [];
      r.win = alive.sort((a, b) => (r.P[b].lives * 1e4 + r.P[b].score) - (r.P[a].lives * 1e4 + r.P[a].score))[0] ?? -1;
    } else if(r.wi>=r.waves.length && !r.pour && !r.balls.length){
      // Round cleared: breather + global animation, then the upgrade draft (humans) / auto-pick (bots)
      r.ph='inter'; r.timer=2.4; r.gate=new Set(r.P.map((p,i)=>i).filter(i=>r.seats[i]&&r.P[i].lives>0)); r.ev.push(['rend',r.lv]);
      r.P.forEach((p,i)=>{if(!r.seats[i]&&p.lives>0){const o=offerFor(p,r.lv);if(o.length)grant(p,o[Math.floor(Math.random()*o.length)])}});
    }
  }
  return {DT,mkRoom,startGame,step,rayHit,toW,toL};
})();
