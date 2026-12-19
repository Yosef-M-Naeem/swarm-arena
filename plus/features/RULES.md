# RULES — Swarm Arena PLUS (engine + online sync)
Files: `parts/p2.js` (engine, rules registry, rules overlay), `parts/p6.js` (online sync of the new state).
Research: Windjammers 2 (centre obstacles that deflect the disc, score zones, specials), Arkanoid / Breakout
(capsules: slow, disruption = split into 3, expand, catch, extra life), Lethal League Blaze (Strikers, Teams, Lethal Volley
modes), Peggle (golden bonus pegs), Galaga (boss waves), Geometry Wars (gravity wells), Vampire Survivors / Hades (endless
survival, comeback boosts), Towerfall / Nidhogg (KO bonuses, revenge), Rocket League (stats per player), Spelunky / Balatro
(daily seeded challenge), Mario Kart (rubber-band comeback, bot difficulty levels), Smash Bros (stamina / timed modes).

Status: DONE = works in the build (headless test, solo + `?net=local`).

API for other agents: see EVENTS.md (RULES section).

## Ball types (appear from round 2, ~10% rising to 40%)
1. DONE Heavy ball: dark iron, bigger, slower, 2 damage, weak magnet grip, shoves other balls — Windjammers heavy discs
2. DONE Splitter ball: splits into 3 on its first paddle return — Arkanoid "Disruption"
3. DONE Ghost ball: blinks out of sight on a rhythm and passes through other balls (faint outline when hidden) — Boo / Pac-Man ghosts
4. DONE Golden ball: harmless; returning it pays +100, sinking it steals +200 — Peggle gold pegs
5. DONE Slick ball: magnet-immune, has to be played with the paddle — Lethal League "can't catch"
6. DONE Zigzag ball: jinks ±35° every 0.65 s — Windjammers curve shots
7. DONE Mini ball: small and fast — Breakout mini balls
8. DONE Medic ball: returning it heals you 1 life — Arkanoid "P" capsule
9. DONE Giant ball (boss): huge, slow, 3 damage, nearly magnet-proof — Galaga boss / Katamari
## Special waves
10. DONE Boss wave: every 4th round ends with a Giant ball (banner "BOSS WAVE") — Galaga
11. DONE Swarm wave: 16 mini balls poured fast (rounds 2, 6, 10…) — Geometry Wars swarms
12. DONE Gold rush: a wave of 5 golden balls (rounds 3, 7, 11…) — Peggle Fever
## Floor pick-ups (spawn after the first 40 s; claim one by sending a ball you touched through it)
13. DONE Shield: blocks the next goal — Arkanoid / Breakout shield
14. DONE Wide: paddle +40% for 10 s — Arkanoid "E" expand
15. DONE Stasis: balls near your goal slow for 8 s — Arkanoid "S" slow
16. DONE Multiball: the ball that grabbed it splits into 3 — Arkanoid "D"
17. DONE Freeze: every rival paddle moves at 45% for 4 s — Mario Kart lightning
18. DONE Heal: +1 life (+100 points in King mode) — Arkanoid "P"
19. DONE Magnet+: magnet reach +60 for 10 s — Arkanoid "C" catch
20. DONE Bounty: +150 points — Pac-Man fruit
## Biome hazards (fade in after the calm first ~50 s)
21. DONE Jungle vines: overgrown patches drag balls down to half speed — Windjammers sand/grass courts
22. DONE Desert sand traps: sinking pits that slow and swallow-pull balls — golf bunkers
23. DONE Desert dust devil: a wandering whirlwind that swirls balls sideways — Windjammers wind
24. DONE Glacier ice slides: slick sheets that speed balls up to 130% — ice levels everywhere
25. DONE Glacier ice pillars: two solid pillars balls ricochet off with a clank — Windjammers centre obstacles
26. DONE Space gravity wells: two orbiting wells that bend ball paths — Geometry Wars gravity wells
## Game modes (menu, `GAME_MODES`)
27. DONE Classic: rounds, drafts, last paddle standing
28. DONE Survival: endless; bots respawn after 8 s with 3 lives; you play until you fall; timer + best time — Vampire Survivors
29. DONE Teams: every other side is a team mate (2v2 / 3v3 / 4v4); last team standing; no points for own goals — Lethal League Teams
30. DONE Hot Potato: only ticking balls; the last toucher when it blows loses a life — party classic
31. DONE King of the Bowl: 3-minute points battle; goals cost points, not lives; the leader wears the crown, scores ×2 and draws the waves — Smash timed / king of the hill
32. DONE Daily Challenge: date seed picks the biome, 2 twists and every random roll; best daily score saved — Spelunky / Balatro daily
33. DONE Practice: no bots (all other sides are walls), lives never drop, misses counted, frequent pick-ups — training modes
## Bots
34. DONE Four bot levels Easy / Normal / Hard / Nightmare (speed, error, fire rate, reaction delay) — Mario Kart CC classes
35. DONE Hard+ bots read wall bounces (ray-traced prediction, Nightmare reads 2 bounces) — Lethal League CPU
36. DONE Bot personalities: Vulture, Brawler, Keeper, Sniper, Trickster (targets, hold times, radial pulses, corner shots) — Pac-Man ghost personalities
## Scoring and fairness
37. DONE Combo multiplier: every 6 returns without conceding adds ×1 (max ×5) to hit and goal points — Lethal League / arcade
38. DONE Trick shots: BANK (off a wall), TRICK SHOT (2+ walls), REVENGE (score on whoever last scored on you), MULTI (2 goals in 2 s), KO (+250) — Towerfall / Rocket League bonuses
39. DONE Last Stand comeback: on your final life (while a rival has 3+) paddle +25% and magnet reach +25 — Mario Kart rubber band
40. DONE Bowl mercy: single-ball waves often skip a player who is on 1 life
41. DONE Assist option: humans start each round with a 1-goal shield — Celeste assist mode
42. DONE Per-player match stats (hits, goals, KOs, best combo, pick-ups, tricks) for the results screen — Rocket League
43. DONE Personal bests per mode (score, round, survival time) shown after the match — arcade high-score
44. DONE Floating score popups for combos, tricks, pick-ups, KOs; banners for special waves — arcade juice
45. DONE Mode / difficulty / ball-type / hazard / pick-up options selectable from the menu (fallback selects if UI has none), synced to online guests
