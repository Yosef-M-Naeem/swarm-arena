# Swarm Arena PLUS — brief for all agents

Separate, bigger version of the game. Lives only in `/home/user/swarm-arena/plus/`.
Never edit `/home/user/swarm-arena/src/` or `/home/user/swarm-arena/index.html` (that is the stable version).
Public link once pushed: https://yosef-m-naeem.github.io/swarm-arena/plus/

## Goal
Owner: "improve and add 150 features. Find ideas from similar games on the internet, surprise me."
Six agents, about 25–30 real, working, visible features each (total ≥150). A "feature" is something a
player can notice: a mechanic, mode, card, setting, effect, sound, screen, stat. Not a refactor.

## Game recap
One HTML file built by `cd /home/user/swarm-arena/plus/src && python3 build.py && node --check check.js`
(output `plus/src/Swarm_Arena.html`). three.js r128 retro voxel arena, 2–8 sides, one paddle per side,
you vs bots or online friends (PeerJS, host-authoritative, guests get snapshots `netSnap`/`applySnap` and
events). A floating bowl at the centre (lip `room.c.BOWLZ`=150) pours balls in waves 1,3,6,12,… aimed at
rotating target players (`room.aim`). Magnet (hold) pulls balls in front of you (each held ball slows you,
5 = stop), Fire shoots them aimed; Fire without magnet = radial pulse. Upgrade draft of 3 cards between
rounds (`CARDS`, tiers 0–3). Sudden death with last ball. Four biomes: Space, Jungle, Desert, Glacier.
Settings panel with tuning sliders (`defs` in p1) and a Controls tab (controls.js, rebindable).
Events in `room.ev`: h, wall, ld, wave, g, out, boom, phoenix, bl, mp, lv, rend, clack.

## Owner's taste (keep it)
Calm, clean, sharp retro 8-bit-in-3D. No neon glow, no flashing overload. "Fun first minute at a slower
pace, then ramps up." Great sound and graphics are key. The owner tunes numbers; keep current defaults
(p1 `defs`) unless your feature adds a new slider.
UI rules (ui-ux-pro-max, Pixel Art style): contrast ≥4.5:1, keyboard reachable, visible focus, honour
`prefers-reduced-motion`, touch targets ≥44 px, no emoji as icons (pixel/SVG icons), no external fonts.
Ignore that tool's neon-red palette: keep the current calm palette.

## Ownership (edit only your files; tiny hooks elsewhere allowed — list them in your report)
| Agent | Area | Files |
|---|---|---|
| CARDS | upgrade cards, synergies, relics, between-round shop/reroll, run modifiers | `parts/p1.js` (+ new `parts/meta_cards.js`) |
| RULES | engine: ball types, power-ups, hazards, boss waves, game modes, bots AI, online sync of new state | `parts/p2.js`, `parts/p6.js` |
| VISUALS | renderer: juice, particles, weather, new biomes, skins, slow-mo, camera modes, photo mode | `parts/p4.js` |
| AUDIO | music, SFX for every new feature, per-biome tracks, audio settings | `parts/audio.js` |
| UI | menus, HUD, profile/XP/achievements/stats/unlocks, tutorial, accessibility, pause, results screen | `build.py` (head/CSS/HTML), `parts/hud.js`, `parts/p5.js`, `parts/controls.js` |
| INPUT+SOCIAL | input feel (p3: aim assist options, haptics/gamepad rumble, touch controls), online social (emotes, ready-check, rematch, host options, spectate) | `parts/p3.js` + coordinate with RULES for p6 |

Cross-area needs (e.g. a new power-up needs a sound and an icon): the owner of the mechanic emits a
documented event (`room.ev.push(['pu', ...])`) and writes it in `plus/features/EVENTS.md`
(append-only, one line per event: name, fields, meaning, who emits). Others read that file and react.
Shared registries: put new global state on `room` (synced) or a new global with a unique prefix.

## Process
1. Research first (WebSearch): similar games — Windjammers, Lethal League, Rocket League, Pong/Breakout/
   Arkanoid variants, Peggle, Galaga, Balatro / Slay the Spire / Vampire Survivors (roguelike drafts),
   Nidhogg, Towerfall, Hyper Light, Geometry Wars, party games. Pick ideas that fit THIS game.
2. Write your plan as `plus/features/<AREA>.md`: numbered features, each one line, with source of
   inspiration. Keep this file updated; mark each DONE only when it works in the build.
3. Implement. Other agents work at the same time in the same folder: the build can break for a minute
   because of someone else; wait and retry, don't "fix" their files.
4. Test in headless Chromium (Playwright preinstalled; launch args
   `['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']`;
   `file:///home/user/swarm-arena/plus/src/Swarm_Arena.html`; click `#go`). No page errors.
   Online: serve `plus/src` with `python3 -m http.server <your own port>` and use `?net=local` with two
   pages. Scratch files: `/tmp/claude-0/s/308788559448/scratchpad/plus/<area>/`.
5. Do not commit, push or copy to `plus/index.html`. The lead does that.
6. Final report: count of DONE features, list file, hooks in others' files, screenshots, known risks.
