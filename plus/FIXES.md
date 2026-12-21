# PLUS fix round — shared contract (read PLUS_BRIEF.md too)

Work only in /home/user/swarm-arena/plus/src. Build: `python3 build.py && node --check check.js`. No commits.
Others edit at the same time; a broken build for a minute may be someone else — wait, retry.

## Owner's list
1. Controls: mouse sticking mid-goal; smoother paddle movement, less wobble; no right-click menu;
   pointer lock during matches, Esc releases.
2. Arena: paddle must not clip into the goal wall / ring edges / corner posts.
3. Matches: choose number of rounds; every player respawns each round; scores carry over; winner = top score after last round.
4. Screens: pre-game lobby (solo and online) where players pick colours first-come; end screen with per-player kills, goals scored, goals conceded, power-ups used.
5. Abilities: separate pulse and magnet charges/cooldowns; pulse smaller, faster, 3D, weakens with distance.
6. Ultimate: blast covering ~1/3 of the map, charged by hits, saves, goals over ~2 good rounds, kept after death/respawn.
7. Extras: icon per power-up; height slider for the centre bowl launcher. Between-round cards stay.
8. Pickup icons: each floor power-up shows a picture of what it does, not a letter.
9. Bomb: once collected, launched with its own button: mouse side button 4 (m:3) + F + controller Y (g:3). Boost stays middle-click.
10. Inventory: held abilities shown as small icons under the paddle.

## Contract (names everyone uses)
- `cfg.rounds` (slider "Rounds", 1–15, default 5; 0 not used). `cfg.bowlH` ("Bowl height", 60–320, default 150) — engine uses it as `room.c.BOWLZ` each round start.
- `cfg.pulseHold/pulsePow/pulseRad/pulseCool` already exist. Pulse cooldown `p.pc` is separate from magnet/shot cooldown `p.cd`.
- Pulse event: `['pulse', x, y, seat, radius, f]` (world coords; guests rotate like other x,y events). Pulse radius default ~140 (smaller than before), impulse scales `1 - d/radius` (min 0.15).
- Ultimate: `p.ult` 0..1. Gains: paddle hit +0.012, save (magnet catch or hit within 60 units of own goal) +0.03, goal scored on others +0.08. Kept across rounds and respawn. Action `ult` (key Q, mouse: none by default, pad RB… UI/INPUT pick free binds). Fires when `p.ult>=1`: event `['ult', x, y, seat, radius]`, radius = 0.58 × arena apothem (≈1/3 of map area), knocks every ball outward hard; bots use it too. Synced in snapshot.
- Inventory: `p.inv` array of item kind strings held (e.g. 'bomb','shield','freeze'), max 3; `['use', seat, kind]` event when used. Bomb launch action `bomb` → engine `useItem(seat,'bomb')`.
- Stats per player `p.st` (RULES already has one) must include: `ko` kills, `gf` goals scored on others, `ga` goals conceded, `pu` power-ups used, `hits`, `saves`.
- Rounds: `room.lv` round number, `room.rounds` total. At each round start every player returns with full lives (score kept). After the last round: `ph='over'`, `room.win` = highest score.
- Colours: `room.col[seat]` colour index chosen in the lobby; `C[]` is filled from it. Lobby picks first-come; bots get the remaining colours.

## Ownership
| Agent | Files |
|---|---|
| ENGINE | p2.js, p6.js (sync), p1.js (cfg defs) |
| INPUT | p3.js, controls.js, social.js |
| VISUAL+AUDIO | p4.js, audio.js |
| UI | build.py, hud.js, p5.js, ui_plus.js, meta_cards.js only if needed for screens |
Append new events/APIs to plus/features/EVENTS.md. Add your items to plus/features/FIXES_<AREA>.md marked DONE when working.
Test headless (Playwright, swiftshader args), solo and online (`?net=local`, your own http.server port). Report hooks + screenshots.
