# Swarm Arena

A retro voxel 3D arena game for 2–8 players. Hold the magnet to catch balls, aim, and fire them into
the other players' goals. A bowl in the centre pushes the balls out in waves. You pick an upgrade card
between rounds.

**Play:** https://yosef-m-naeem.github.io/swarm-arena/ (once GitHub Pages is on for this repo)

## Online with friends
Choose **ONLINE**, type a name, press **HOST LOBBY** and send the 5-letter code. Friends open the same
page, choose ONLINE, type the code and press **JOIN**. Nobody needs an account. Browsers connect directly
to each other (WebRTC via PeerJS). PeerJS's free public server only introduces the players.

## Controls
A/D or mouse move · Shift boost · Space/LMB hold magnet (mouse aims while holding; each ball held slows
you, 5 stops you) · E/RMB fire or pulse · C camera · M sound · N music · P pause

## Building
`index.html` is the whole game in one file. It is built from `src/`:

    cd src && python3 build.py && cp Swarm_Arena.html ../index.html

- `orig.html` holds the page shell, the embedded fonts and three.js.
- `parts/` holds the game code: `p1` tuning/cards, `p2` engine, `p3` input, `p4` 3D renderer,
  `audio`, `hud`, `p5` frame/HUD, `p6` online.
