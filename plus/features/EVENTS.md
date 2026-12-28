# EVENTS (append-only). Format: name · fields · meaning · emitter
## RULES (p2.js engine, synced to guests by p6.js; seats are already rotated for guests)
- `sw` · [k,0,0,-1,typeIdx] · special wave starts; BT_KEYS[typeIdx]: 'mi' = SWARM (16 minis), 'au' = GOLD RUSH, 'gi' = BOSS (giant ball) · RULES
- `pu` · [k,x,y,-1,puIdx] · a floor pick-up appeared at world x,y; PU_KEYS[puIdx] (sh shield, wd wide, sl stasis, mb multiball, fz freeze, hp heal, mg magnet+, bn bounty) · RULES
- `pg` · [k,x,y,seat,puIdx] · seat claimed a pick-up (also sent when a Medic ball heals: puIdx = heal) · RULES
- `tr` · [k,x,y,seat,code,pts] · trick-shot bonus; TRICKS[code] = BANK, TRICK SHOT, REVENGE, MULTI, KO, GOLD STEAL, GOLD · RULES
- `cb` · [k,x,y,seat,mult] · seat's combo multiplier went up (x2..x5; every 6 returns without conceding) · RULES
- `sp` · [k,x,y,seat] · a Splitter ball (or Multiball pick-up) split into 3 · RULES
- `ko` · [k,x,y,killer,victim] · killer's goal knocked victim out (+250) · RULES
- `ls` · [k,x,y,seat] · seat is on Last Stand (1 life: paddle +25%, reach +25) · RULES
- `rsp` · [k,x,y,seat] · Survival: a bot respawned with 3 lives · RULES
- `crown` · [k,x,y,seat] · King of the Bowl: new crown holder · RULES
- `mend` · [k,0,0,winSeat] · match over (any mode), right before ph='over' · RULES
- `wall` with seat -1 and e[4]=2 · ball hit a Glacier ice pillar (play a metal/ice clank) · RULES
### RULES state other agents can read (all on `room`, also on guests)
- `room.mode` 'classic'|'survival'|'team'|'potato'|'king'|'daily'|'practice'; `room.diff` 'easy'|'normal'|'hard'|'nightmare'
- `room.gt` seconds played this match, `room.kt` King timer (match ends at 180), `room.crown` seat, `room.wt` winning team, `room.miss` Practice misses
- `room.hz` hazards [{k:'vn'|'sd'|'dd'|'ic'|'ip'|'gw',x,y,r,o?,a?,w?}] (world pos: `Engine.hzPos(room,h)`), `room.pu` pick-ups [{id,k,x,y,t}], `room.biome`, `room.tw` daily twists
- per ball: `b.t` type key of BALL_TYPES ('hv','sp','gh','au','sl','zz','mi','md','gi'), radius = BALL_TYPES[b.t].r||10; ghost hidden when `!Engine.ghostVis(room,b)`
- per player: `p.cb` combo count, `p.fx.fz/wd/sl/mg` seconds left of Freeze/Wide/Stasis/Magnet+, `p.ls` last stand, `p.rs` respawn timer, `p.team` 0/1 (-1 = none), `p.pers` index into PERSONAS
- per player stats for results: `p.st = {h hits, g goals scored, ko, cb best combo, pu pick-ups, tr trick shots}`
### RULES API
- Lists: `GAME_MODES`, `BOT_LEVELS` (= `DIFFICULTIES`), `PERSONAS`, `BALL_TYPES`, `PICKUPS`, `HAZARDS`, `TRICKS`, `DAILY_TWISTS` ({id,name,desc} objects)
- `getGameMode()/setGameMode(id)`, `getDifficulty()/setDifficulty(id)` (keeps SOCIAL's `INP.bots` in sync), `RULES.set(k,v)` for 'types'|'pickups'|'hazards'|'assist' (0/1)
- `RULES.daily()` → {seed,biome,twists,text,best}; `RULES.best(modeId)` → {score,round,time}; `rulesResult` after a match (mode, score, round, time, nb new-best flags, st)
- Menu: RULES adds an "Extras" toggle row (and a mode select only if `#hub` is missing, a difficulty select only if `#botLv` is missing).
- HOOK IN p4.js (VISUALS please keep): in the ball loop right after the `if(b.bomb){...}` line:
  `const lk=b.t&&typeof RULES_LOOK==='function'&&RULES_LOOK(b);if(lk){cc=lk[0];em=lk[1];v.grp.visible=lk[2];v.grp.scale.multiplyScalar(lk[3]);v.grp.position.y+=BR*(lk[3]-1)}`
  (RULES_LOOK(b) → [THREE.Color, emissive, visible, scale]). Hazards, pick-ups, popups and the mode line are drawn by RULES by wrapping `worldOverlay()`; RULES also wraps `events()`.
## CARDS (meta_cards.js on host/solo; guests get them through the normal event sync, seats rotated)
- `coin` · [k,x,y,seat,n] · seat gained n coins (round cash-out, Tip Jar, Jackpot, Bounty Hunter, Thorn Crown); x,y = that paddle · CARDS
- `cfx` · [k,x,y,seat,kind] · a card effect fired; kind: 'crit' (ball turned hot, x,y = ball), 'split' (Mitosis, x,y = ball), 'heal' (Leech / Iron Heart), 'shield' (Spite), 'echo' (cooldown refund), 'phoenix' (Firebird recharge), 'set' (set bonus unlocked), 'evo' (evolution taken), 'buy' (shop purchase), 'skip' (draft skipped) · CARDS
### CARDS state/API other agents can read
- `CARDS[i]` = [name, text, tier, cat, apply, meta]; tiers 0-3 normal, 4 EVOLVED, 5 CURSED, 6 RELIC, 7 RUN modifier, 8 SET bonus; `TIERS`, `CAT` (16 categories), `kindOf(i)` 'card'|'curse'|'evo'|'relic'|'set'|'mod'
- `CODEX.all()` → [{i,name,text,tier,tierName,tierColor,cat,catName,color,kind,need,cost,seen,picked}], `CODEX.card(i)` → card HTML (same look as the draft), `CODEX.progress()` → {seen,total}
- `cardHud(p=room.P[0])` → {coin, ban, reroll (cost), relics[], seed, mod}; coins also at `p.m.coin` (synced in M)
- `RUN` {mod, pick, seed}; `RUN_MODS` [[id,name,text]] (menu select `#runMod`, field `#runField`)
## AUDIO (audio.js) — consumes every event above; no new events
- API: audioVolume(bus,v) bus master|music|sfx|ui|voice|amb; audioOption(key,v) voice|amb|stems|uiSfx|thump|mono; auBuildSettings(el) (auto-mounted in #audioOpts after #musicRow if absent); AUDIO_JUKEBOX/auJukebox(id|null); AUDIO_SFX_TEST/auSoundTest(i); auSay(text); EV_SFX[k]=fn(x,s,e) to add sounds. PALETTES[k].audio='Desert' etc. picks a biome sound set.
- INPUT+SOCIAL: p4 fixed keys V/O/R now skip when the key is bound in CTL (hook line in p4 keydown). Request to UI (controls.js): add CTL actions 'camMode','photo','replay' calling VFX.set('cam',next)/VFX.photo()/VFX.replay(); then p4's listener can be gated on typeof CTL==='undefined'.
- INPUT+SOCIAL: globals INP (input-feel options), SOC (emote(i), say(i), qr(text)), couchSeat (seat of couch P2 or null). Host shared state key `soc` (see parts/social.js header). p6 hook: netOpen(asHost, forcedCode).
## ENGINE fix round
- `pulse` · [k,x,y,seat,radius,f] · radial pulse fired (world coords; radius in world units). `bl` is still emitted for the same pulse with e[5]='r' — skip bl when e[5]==='r' if you draw/play `pulse` · ENGINE
- `ult` · [k,x,y,seat,radius] · ultimate blast at paddle, radius ≈ .58·A · ENGINE
- `use` · [k,seat,kind] · held item used (kind 'bomb') · ENGINE
- `rsp` now also fires at round start for every player brought back by the Rounds rule · ENGINE
- `bm` new PICKUPS key (Bomb, goes to inventory); PU_KEYS index 8.
### ENGINE API/state
- `padLim(p)` max |p.u|; `p.pc` pulse cooldown s; `p.ult` 0..1; `p.inv` ['bomb',…] (max 3); `p.st.{gf,ga,hits,saves,ko,pu}`
- `room.rounds` (0 = mode without rounds), `room.lv` current round, `room.col[seat]` → C0 index; `room.c.BOWLZ` from cfg.bowlH
- `ultimate()` local player ult (guests send `i.U` counter); `useItem(seat,kind)` (local/host; guests route bomb through fire()); `Engine.useItem(r,s,k)`, `Engine.ultimate(r,s)`
- Colours: `pickColour(seat,idx)` (solo/host direct, guest sends `cp`), `colourTaken(idx,seat)`, `colPick.want` {seat:idx}, `colPick.col`, `fillColours()`; C[] refreshed via applyIdentity.
- INPUT (fix round): Ultimate action → `Engine.ult(room,seat)` if defined, else `window.useUlt0()`, else `room.P[0].ultReq=true` (guest also bumps `Net.ultN` — ENGINE/p6 please send it like `bombN`). Bomb → `useItem(0,'bomb')` when defined and `p.inv` has 'bomb', else `fire()`. Globals: `LOCK` {on(),want(),release()} pointer lock, `INP.lock/smooth/sens`.
## VISUAL+AUDIO (fix round, p4.js / audio.js)
- `ICONS[kind]` global (p4.js, top): kinds sh wd sl mb fz hp mg bn bomb(=bm) pulse ult mag (+aliases shield freeze heal wide stasis multi magnet bounty). Each `{col, px:[8 strings of 8], draw(ctx,cx,cy,pixelSize,alpha=1), url(size=32)→PNG data URL}`. `iconDraw(kind,ctx,x,y,s,a)` → false if unknown. Use for HUD/legend/end screen.
- `view.ship(seat)` → screen [x,y] of that paddle.
- Consumed: `pulse` (3D voxel shell + sound), `ult` (wide calm shell, ripple, low boom, "ULTIMATE"), `use` ([k,seat,kind]; small burst + sound), `bl` with e[5]==='r' is silent (pulse sound plays). Ult-ready: orbiting cubes on any ship with p.ult>=1; chime + "ULTIMATE READY" for you (`EV_SFX.ultReady`).
- Bowl hover height read every frame from `room.c.BOWLZ` (in menus: `cfg.bowlH` for a live preview).
- UI: `UIP.puLegend()` → HTML legend of PICKUPS with VISUAL icons; `LOBBY.open()` solo lobby, `LOBBY.rounds(n)` sets cfg.rounds. Solo PLAY is intercepted (capture listener on #go) to show the lobby first.
## MAP EVENTS (mapev.js)
- `MEV` engine API (tick, ball, goal, gun, isGun, move, hold, type, live, is, hidden, blind, force, info, pack, unpack); state in `room.me` {st:'idle'|'warn'|'spin'|'on', bar, t, dur, boss, hp, hpm, webs…}, synced as snapshot field `E`.
- cfg: `evRate` (0 = off), `evDur`, `ultDur`. `MEV.force(room)` starts the map's event (host/solo).
- `shb` · shield rebound; `mevw` warning, `mevs` start, `meve` end, `mevf` paddle frozen · handled by `mevUiEvent` and audio.js
- `mevx` [x,y,seat] · ball slung out by the black hole · debris + ripple in p4, sling sound in audio.js
- `mevk` [x,y,-1] · hurricane wave breaks over the rim; `mevu` [x,y,last] · ball slung by a tornado · sounds in ev_storm.js (`STORM.sfx`)
- `g` · e[4] whole lives lost (can be 0), e[6] fraction of a life (1/3 or .5); `p.chip` holds the fractions, synced as snapshot X[16]
- Items: `p.inv` of 'bomb'|'freeze'|'wide' (3 at most), used through `Engine.useItem(room,seat,kind)`; guests send `I:[n,kind]` in their input
- Net: slow lane {p:patch}, fast lane {n,e,q} (snapshots `s`,`E`, input `i`); see Links.peer in p6.js. Own TURN server goes in `ICE_EXTRA`.
- Waves: `MEV.waveBalls(r)` = balls the next wave waits for (event balls carry `ev:1`), `MEV.full(r)` = event cap `cfg.evMax` reached, `r.stale` = seconds since the last pour (speeds leftovers up)
- `cfg.waveMax`: latest start of the next wave, counted from the last wave start (`r.wT`); bombs carry `bd` (damage) and `by` (thrower), `blast()` applies them
- Ships: `SHIP.of(i)` = skin id or '#…' design of view seat i; guests send `shp`, the host shares them as `lob.sh`
- p4: `wl` is the black hole's gravity well; `fl(x,z)` and the floor shader both include it. `world` tilts on Ocean, `project()` follows.
## LOADOUT (loadout.js)
- A fit = {k, ult, tac, at}: k = 'razor' | 'bastion' | 'phantom' | 'custom', at = six values 0..10 (speed, width, magnet, power, pulse, recharge; 5 = normal, at most `LOADOUT.PTS` = 30 together). `LOADOUT.fit` = yours, `.set(k,{ult,tac,at})` changes it, `.clean(fit)` checks one (host does this for guests), `.wear(p,fit)` puts it on. Saved in `localStorage.swarmShipFit`
- On every player: `p.cls` (class), `p.at`, `p.ultk` ('shield' | 'twin' | 'over'), `p.tack` ('smoke' 'freeze' 'wall' 'hook' 'dash' 'mine' 'curve', null = none), `p.tc` tactical cooldown left (s), `p.twn`/`p.twu` twin seconds left / place, `p.ovr` overdrive seconds left, `p.dsh`/`p.dtx` dash, `p.pw` hot return window. The attributes sit in `p.m` like cards do
- `useTac()` fires your tactical (solo, host, guest). `LOADOUT.use(room,seat,{at:[x,y],u})` = engine side, `LOADOUT.why(room,seat)` null = ready, '' = recharging, else the reason
- `LOADOUT.openPicker()` = the ship window, `LOADOUT.mount(el)` = the same panel inside another dialog (the colour lobby does this), `.get()` → {ult,tac,ship}, `.CLASSES`, `.ULTS`, `.TACS`, `.ATTR`
- `HULL` (hulls.js): bodies of the three classes. `HULL.make(id,colour,mat,glowMat)` group for the arena, `HULL.show(canvas,id,colour,angle,wide)` menu picture of any ship, `HULL.has(id)`. Class ids are also valid ship ids (`SHIP.of`, `shp`)
- `room.tb` things in the arena: {k 'shell'|'smoke'|'wall'|'mine'|'hook'|'curve', id, s owner, x, y, t left}; snapshot field `L`. `LOADOUT.hid(ball)` = in a rival's smoke for you: do not draw it, no hints
- `tac` · [x,y,seat,index in TACS] · tactical used
- `tbx` · [x,y,seat,index] · smoke, freeze or mine opened; index 7 = the mine slings its balls
- `tfz` · [x,y,victim] · ship frozen
- `twl` · [x,y,owner,bricks left] · wall hit
- `ulx` · [x,y,seat,index in ULTS] · Twin or Overdrive started (Shield still sends `ult`)
- Net: guests share `ld` = {k} or the whole custom fit (checked by the host, counts from the next match), input `T:[n,dashTarget]`; snapshot `L[0][seat][0]` = class*32 + ult*8 + tactical + 1

## SHIP BREAKING (breaker.js)
- A fully charged magnet shot is a breaker: ball field `b.brk` = shooter seat + 1, dangerous while `BREAKER.live(b)` (still the shooter's ball, hot, not caught). `BREAKER.foe(room,seat,b)` = dangerous for this seat
- `BREAKER.arm(room,b,seat,heat)` makes a ball one (also for lessons); put the ball in `room.balls` with a speed first. Blocking it without a pulse costs one block at each end; pulse or catch is safe
- `p.brk` blocks lost per end 0..3 (`width(p)` counts them, 10 % each), `p.brt` seconds until one comes back (20 s), `p.brg` short safe time after a break. Snapshot X[18] = brk*100 + ceil(brt); ball array index 14 = `b.brk`
- Rule `RULES.brk` / `room.opt.brk` (Match options, Ship breaking), synced from the host
- `bks` · [x,y,seat] · breaker shot; `bkp` · [x,y,victim,blocks lost now,shooter] · piece broke off; `bkd` · [x,y,seat,points,shooter] · pulsed in time; `bkr` · [x,y,seat,still lost] · piece is back

## CONTROLS + NAVIGATION (controls.js, nav.js)
- `CTL.binds()[action]` = live buttons of the device in use, `CTL.all(action)` = PC scheme + controller together, `CTL.label(code)` = text, `CTL.dev` = 'mouse' | 'kb' | 'pad' | 'touch' (used last), `CTL.scheme` = 'kbm' | 'mouse' | 'kb' | 'pad'.
- Codes: `k:KeyE`, `m:0`, `w:u` / `w:d` (wheel), `c:0+2` (two mouse buttons together), `g:7`. New actions: `tac` (calls `useTac()`), `lookU`, `lookD`.
- `CTL.glyph(what)` = HTML picture that follows the device by itself. what = an action id, `move`, `look`, `ok`, `back`, `dirs`, `tabs`, `scroll`, or a fixed pair `'k:KeyR|g:2'`. `CTL.glyph(action,true)` shows every bound button.
- `NAV` moves the focus in the top-most `<dialog open>` or `[aria-modal=true]`, else the menu. Plain buttons, inputs and selects need nothing extra. Optional markup: `data-start`, `data-back`, `data-tabs` (row for LB / RB, active child `.on`), `data-pad="2"` (controller shortcut), `data-confirm` (button shown during a match: A / Enter presses it), `role="application"` (own cursor, gets arrows, `Paint`, `Wipe`, PageUp, PageDown).
- `NAV.modal()` = a dialog has the controls. `netMenu` = the menu is open over a running online match.

## TUTORIAL (tutor.js)
- `TUTOR.open()` start card · `TUTOR.on` a lesson is running · `TUTOR.level` 0-4, `TUTOR.step` step id · `TUTOR.skip()`, `TUTOR.stop()`. Home button: `#tutBtn` (made here only when the menu has none).
- A lesson is a solo room without waves, map events or a match record (`UIP.M` stays null). Settings, seats, mutator, view and couch seat are borrowed and given back when the match ends, however it ends.
- Seat `{tut:1}` is the practice rival: scripted, not a bot. Level 5 uses normal easy bots.
- Reads events `h g bl pulse tr boom pg use` and `p.tc`, `p.ult`, `p.inv` to see what the player did. The tactical step exists when `useTac` and `LOADOUT` do.
- Saved: `localStorage.swarmTutor` {done:[],seen,fp}. All five done calls `UIP.graduate()` (achievement).
- Wrapped while a lesson runs: `mode change hopper mevHud youMeter events FPV.tip`.

## PHYSICS + FIRST-PERSON VIEW HEIGHT
- Ships are solid: hull = 2·width(p) wide, 35 deep around PY (`Engine.HD` = 17.5), front corners radius 14, flanks run straight to the goal line. Contact is swept (ball surface against hull, relative to the moving ship).
- Per ball: `spn` side spin = turn rate in rad/s (max .5, wears off; synced as last value of a snapshot ball), `slot` place in the held formation (0 = middle), `hs`/`ht` seat and time of the last hull hit. Per player: `v0` ship speed with inertia (use it, or set to 0 when you move a ship yourself).
- `Engine.clear(r,b,bounce)` pushes a ball out of every ship · `Engine.arrive(c,b)` → [x, seconds] where a ball reaches the front of seat 0's ship · `Engine.glide(p,to,max,dt,k)` way a ship makes in dt · `Engine.curve(b,dt)` spin. Ball weight = `BALL_TYPES[k].mass`, else (radius/10)².
- `cfg.fpHigh` 0..100 (view height). `FPV.REST` resting pitch, `FPV.high` eye height now, `FPV.back` eye distance behind PY, `FPV.cab` how far the cabin tips along. `FPV.turn(dx,dy)`: dy > 0 looks down.

## Picture (gfx.js, p4.js)
- `VFX.opt`: bright, light, contrast, sat, shadow, ao, refl, bloom, haze, blur, parts, partSize, world, shake, sharp, res (1 = 100 %), aa (0/1/2). Read them live, every frame. The "World detail" slider shows only when a global `WORLD` exists.
- Scene colours are display values (light = value squared) and may be above 1. Hand-written shaders write display colour; alpha .6 = glowing lamp, 0 = ball, 1 = everything else.
- `mesh.userData.noMir=1` keeps a mesh out of the floor mirror. Shared boxes from `GFX.rbox` are kept over rebuilds: do not dispose them.

## Effects API (parts/fx.js)
Every event above is drawn by `EVF` in fx.js (`FX.event(e)`). Other files can add their own; calls do nothing when there is no 3D view. x, y = floor place, z = height above the floor.
- `FX.burst(kind,x,y,z,{n,col,col2,dir,spread,speed,up,size,life,alpha,glow,r,ring,h,drag,grav,vx,vy})` kinds: spark fine glow glint ember fire smoke dust shard ice snow drop leaf paper heal bubble. `dir`/`spread` in radians, `r` start radius, `ring:1` starts on the circle.
- `FX.ring(x,y,radius,{col,life,alpha,width})` wave on the floor. `FX.shell(x,y,radius,{col,life,alpha,flat})` glass shell that opens.
- `FX.smoke(x,y,z,{...})` soft cloud. `FX.scorch(x,y,r,life)`, `FX.frost(x,y,r,life)` floor marks.
- Every frame: `FX.trail(key,x,y,z,{col,width,life,alpha,style:'smooth'|'plasma'|'energy'})`, `FX.dome(x,y,z,r,{kind:'shield'|'wave'|'glass',col,alpha,flat})`, `FX.decal(kind,x,y,r,{col,alpha,p})`, `FX.beam(x0,y0,z0,x1,y1,z1,{col,width,alpha,style})`.
Amount follows VFX.opt.parts and quality (reduced motion halves it), size follows VFX.opt.partSize.
