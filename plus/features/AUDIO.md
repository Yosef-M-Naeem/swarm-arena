# AUDIO plan (agent: AUDIO, file: parts/audio.js)

Research: Peggle (rising peg-hit notes in the music's key, harmonised by script), Killer Instinct (combo-driven
adaptive music: long combos unlock the chorus; announcer), Lethal League (speed-scaled hit sounds, "jet" whoosh on
very fast balls), Windjammers / Rocket League (arena announcer, near-miss "save" feedback), Celeste / Hollow Knight
(biome ambience beds, pause low-pass), Tetris Effect / Rez (music stems that react to play), NES/SNES sound tests.

Status: [ ] planned, [x] DONE (works in the build, checked offline: peaks < 0.6)

1. [x] Biome songs: a new chiptune song for Jungle, Desert and Glacier (Space keeps "Orbit" A/B) — Killer Instinct per-stage themes
2. [x] Biome instrument kits: Space pulse/chip, Jungle marimba + log drum + shaker, Desert oud pluck + doumbek dum/tek + zills, Glacier glass bells + brushes
3. [x] Biome reverb rooms: Space long dark hall, Jungle short dense, Desert dry, Glacier long bright — Celeste-style room colour
4. [x] Biome ambience beds: cosmic hum + radio blips, jungle insects + birds + frogs, desert wind + gusts, glacier whistle wind + ice creaks + tinkles
5. [x] New biomes from VISUALS reuse the nearest kit via PALETTES[k].kind (or PALETTES[k].audio override)
6. [x] Biome preview: changing the arena in the menu plays the biome's motif and crossfades music + ambience
7. [x] Biome wall material layer on top of the metal clunk (wood tok, sandstone thud, ice ring)
8. [x] Biome landing sounds (sand puff, ice tink, leafy thud, metal plink)
9. [x] Peggle combo ladder: your consecutive paddle hits climb the pentatonic scale, in key with the music
10. [x] Streak stems (Killer Instinct): 4+ hits without conceding adds a shaker layer, 8+ adds a harmony line, 12+ opens the filter
11. [x] Danger stem: last life adds a soft heartbeat (lub-dub) under the score
12. [x] Crowd-density stem: 10+ balls on the field doubles the arpeggio
13. [x] Near-miss "phew": a ball skims a corner post of your goal -> airy sting + short music filter dip
14. [x] Speed whoosh (Lethal League): very fast balls rushing at your goal make a doppler whoosh
15. [x] Chiptune announcer: formant-synth voice (no samples) says ROUND n, GO, SUDDEN DEATH, VICTORY, GAME OVER, NICE/GREAT/SUPERB/COMBO
16. [x] Announcer ducking: music dips under the voice
17. [x] Victory theme (fanfare in the biome kit, ~4 s) and defeat theme (gentle minor cadence)
18. [x] Separate volume buses: master, music, effects, interface, voice, ambience (persisted) — audioVolume(bus,v)
19. [x] Mono mode (accessibility)
20. [x] Low "thump" option (haptic-like sub hits on goals, explosions, full shots, big waves)
21. [x] Spatial depth: far-side events are quieter and darker, near ones brighter (plus existing stereo pan)
22. [x] Bowl pour direction in depth: waves aimed at you sound closer than waves aimed away
23. [x] Pause / settings low-pass "underwater" music instead of a plain dip
24. [x] Interface sounds: soft focus/hover ticks and slider ticks (rate limited, toggle)
25. [x] Sound test / jukebox: every song and every sound effect playable from Settings (AUDIO_JUKEBOX, AUDIO_SFX_TEST)
26. [x] Audio settings section rendered into Settings (auBuildSettings(el)); UI can place a <div id="audioOpts">
27. [x] Sounds for new mechanics of other agents (EVENTS.md), plus a soft in-key fallback blip for any unknown event
28. [x] Sudden-death track uses the biome drum kit

API for UI: audioVolume(bus,v?), audioOption(key,v?), AUDIO_SETTINGS (schema), auBuildSettings(el), AUDIO_JUKEBOX,
auJukebox(id|null), AUDIO_SFX_TEST, auSoundTest(name), auSay(text), musicVolume(v) (unchanged).
29. [x] Volcano / Reef / City / Moon (VISUALS biomes): own reverb, ambience (lava rumble+blups+eruptions, surf+gulls, traffic+far horns, thin hum+radio), kit pairing; new song "Magma" (Volcano); steel-pan kit (Reef)
30. [x] RULES/CARDS event sounds: sw (swarm/gold rush/boss + voice), pu, pg per pick-up (+voice), tr, cb (+voice), sp, ko (+voice), ls (+voice), rsp, crown, mend, coin, cfx (crit/split/heal/shield/echo/phoenix/set/evo/buy/skip), ice-pillar clank
31. [x] Hazard loops: dust devils swirl, gravity wells throb (panned/depth to position)
32. [x] Jukebox plays unmuffled inside Settings
