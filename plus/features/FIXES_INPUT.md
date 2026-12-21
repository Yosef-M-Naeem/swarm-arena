# FIXES — INPUT (p3.js, controls.js)

- DONE 1a Mouse "sticking": after a magnet catch the paddle target was frozen at the catch spot (`target=p.u/lim`) and only re-followed on the *next* mouse move. Now the last absolute pointer position `ptrT` is remembered (also while aiming) and the paddle returns to it as soon as the magnet lets go. Mouse moves are also read on `window` (not only the canvas) so HUD overlays can never swallow them.
- DONE 1b Smoother paddle: critically damped spring on the pointer target (`smoothTarget`, ω 60…15/s from `INP.smooth`, default .6 ≈ ω33, substepped, no overshoot). Keys / stick / pad still drive the target directly.
- DONE 1c No right-click menu anywhere while `playing` (window capture listener; inputs/dialogs exempt).
- DONE 1d Pointer Lock during matches (mouse schemes, not touch; `INP.lock`, default on). First click on the canvas locks (tries `unadjustedMovement`, falls back). Relative `movementX` drives the target (`INP.sens`); while magnet is held it drives the aim. Spikes >250px (warp/re-centre) dropped. Esc/lock loss: solo pauses; online shows "CLICK TO RECAPTURE MOUSE". Lock auto-released on pause, match end, and while any dialog (draft, settings, results) is open. If lock is unavailable everything falls back to the absolute pointer.
- DONE 9 Bomb action: kbm F / Mouse 4 (m:3), mouse-only m:3/m:4, keyboard F/L, controller Y (g:3). Boost stays MMB. Calls `useItem(0,'bomb')` if engine has it and the player holds a bomb, else legacy `fire()`.
- DONE Ultimate action `ult`: kbm Q, keyboard Q / I, controller RB (g:5) + R-stick click (g:11) — RB was removed from Fire (fire = B only) to avoid a clash; mouse-only has none by default (bindable). Calls `Engine.ult(room,0)` if present, else `window.useUlt0()`, else sets `room.P[0].ultReq=true` (+ `Net.ultN++` on guests) for ENGINE to consume.
- DONE CTL actions `camMode` (V), `photo` (O), `replay` (R) — rebindable; p4's fixed listener already skips bound keys.
- DONE Controls storage version `v:3`: old saves keep their scheme but custom binds reset to the new defaults.

Tested (Playwright, swiftshader): bindings, context menu blocked, monotonic mouse sweep with no jitter at rest, pointer lock acquire/relative move/Esc→pause/re-lock, V camera, Q ult flag, online (`?net=local`) settings pane, no page errors.
