# VISUALS — Swarm Arena PLUS (VISUALS agent)
File: `parts/p4.js` (renderer). Status: TODO / DONE (works in the build, tested in headless Chromium solo + ?net=local guest; no page errors).
Research: game-juice talks (Jonasson & Purho "Juice it or lose it": hit-stop 40–120 ms, decaying trauma shake, debris),
Rocket League (goal replays, ball cam, cosmetic skins, Replay FX / photo mode), Lethal League / Windjammers (freeze-frame on big hits),
Nidhogg / Towerfall (arena-specific living backdrops), Breakout / Arkanoid (bricks that crack), Hyper Light Drifter / Celeste
(calm palettes, reduced-motion options, IGDA accessibility), Sea of Thieves / Zelda BotW (day/night + weather fronts).

## API for other agents (global `VFX`, `SKINS`)
- `SKINS.paddle` / `SKINS.ball`: arrays of `{id,name,desc}`. Current choice: `VFX.opt.paddle`, `VFX.opt.ball`.
- `VFX.opt` keys: quality (auto|low|med|high), cam (fixed|follow|orbit), palette (normal|cb), motion (auto|on|off — "on" = reduced),
  shake (0|1), hitstop (0|1), cycle (0|1 day/night), weather (0|1), replay (0|1), paddle, ball. Saved in `localStorage.swarmVfx`.
- `VFX.set(key,value)` applies + saves (rebuilds the 3D scene when needed). `VFX.reduced()` -> bool.
- `VFX.photo()` toggles photo mode, `VFX.replay()` plays the last recorded goal, `VFX.mount(el)` renders the Visuals settings into `el`
  (auto-mounted at the top of the Settings "Game & Audio" pane as a "Visuals" group if nobody else mounts it).
- Keys (not rebindable, free keys): **V** camera mode, **O** photo mode, **R** replay last goal (when not in active play).

## Features
1. DONE Volcano biome: crusted lava sea with glowing seams, basalt spires, smoking cone, rising embers — Nidhogg/Towerfall arenas
2. DONE Ocean Reef biome: turquoise sea with caustics, sandbars, coral, sail boats, gulls — Windjammers beach courts
3. DONE Dusk City biome: city blocks far below whose windows light up, moving traffic, a slow blimp — Rocket League urban arenas
4. DONE Moon Base biome: cratered regolith, Earth in the sky, domes with lit windows, a rover — classic Moon Patrol
5. DONE New biome floors: lava basalt, wet reef sandstone, painted concrete, regolith — per-biome courts
6. DONE New biomes listed in the arena picker (realm select) with their swatch colour
7. DONE Day/night cycle (4 min loop) for atmospheric biomes: sun, sky, ground and city windows follow it — BotW
8. DONE Weather fronts every ~90 s: rain (Jungle/Reef/City), blizzard (Glacier), sand gusts (Desert), ash fall (Volcano), meteor shower (Space/Moon) — Sea of Thieves
9. DONE Soft lightning in jungle rain (one gentle sky brighten, never a strobe; off with reduced motion)
10. DONE Hit-stop: 60 ms freeze on goals, 150 ms on knockouts (render only) — Lethal League
11. DONE Voxel debris system: cubes with gravity that bounce on the floor and fade — Juice it or lose it
12. DONE Goal debris burst in the scored player's colour
13. DONE Paddle-hit sparks in the paddle's colour
14. DONE Biome-specific wall chips (stone, metal sparks, sand, ice, embers, spray, concrete, dust)
15. DONE Bomb blast: debris + scorch decal that fades from the floor
16. DONE Ship explosion when a player is knocked out: hull breaks into tumbling voxels + smoke
17. DONE Goal strip cracks by lives: 12 segments break off as lives drop — Breakout bricks
18. DONE Goal strip repair animation (segments pop back with a white glint) when lives are restored
19. DONE Ball squash & stretch along its velocity, squash on bounces — Disney principles / juice
20. DONE Round-clear confetti from surviving ships in their colours
21. DONE Victory podium: winner's ship rises on a voxel pillar in the centre with confetti — Rocket League podium
22. DONE Paddle skins registry `SKINS.paddle` (Classic, Shuttle, Hover, Retro bar, Hauler) for your ship
23. DONE Ball skins registry `SKINS.ball` (Classic, Voxel cube, Gem, Ringed planet, Rough orb)
24. DONE Camera modes: Fixed, Follow (leans toward the action), Orbit (gentle cinematic sway; full orbit when spectating) — RL ball cam
25. DONE Cinematic slow orbit of the arena behind the main menu
26. DONE Goal replay: last 4 s recorded client-side; decisive goal auto-replays in slow motion between rounds with letterbox + REPLAY tag — RL
27. DONE Manual replay key R (menu / pause / between rounds)
28. DONE Photo mode (O): freezes the frame, hides HUD, drag to orbit, wheel to zoom — RL Replay FX / photo modes
29. DONE Photo filters (F in photo mode): none, warm print, cool, mono, 4-tone handheld
30. DONE Save screenshot PNG from photo mode (S)
31. DONE Colour-blind-safe player palette (Okabe–Ito) — IGDA guidelines
32. DONE Reduced-motion mode honouring prefers-reduced-motion (no shake, no hit-stop, no orbit, lighter weather)
33. DONE Screen shake toggle
34. DONE Quality presets Low / Medium / High (+ Auto picks Medium on phones): shadows, outlines, particle counts, resolution cap
35. DONE Visuals settings group in Settings (keyboard reachable selects, visible focus)
36. DONE Boost exhaust: voxel puffs behind ships moving fast
37. DONE Reacts to RULES special waves (`sw`): accent ripple from the bowl + debris spray + gentle shake
38. DONE Pick-up spawn sparkle (`pu`) and claim burst in the claimer's colour (`pg`)
39. DONE Trick-shot gold ripple + confetti (`tr`), combo sparks above the ship (`cb`), splitter burst (`sp`)
40. DONE Knockout ripple + extra shake (`ko`), Last Stand red ripple at the goal (`ls`)
41. DONE Respawn rising sparkle (`rsp`), King-of-the-Bowl crown shower (`crown`), podium on match end (`mend`)
42. DONE Replays include the effects of the moment (events are recorded with the frames and re-fired on playback)

Notes: Earth (Moon Base) and the volcano cone sit above the horizon line; they show in photo mode / steep orbits.
Lightning (9) only fires during Jungle / City rain with reduced motion off.
