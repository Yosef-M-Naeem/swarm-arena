# FIXES — ENGINE (p1/p2/p6)
- DONE 2 Paddle clamp: `padLim(p)` = G − width − 10 (clears corner posts incl. width cards); clamped on host, solo and guest prediction.
- DONE 3 Rounds: `cfg.rounds` (slider, default 5) for classic/team/potato/daily. Round ends when ≤1 side/team alive, all humans out, or waves cleared → 'inter' (draft for every human). Next round: everyone back to full lives (`rsp` event for eliminated), score kept. After last round `ph='over'`, `room.win` = top score (team: higher team total). `room.rounds` synced (`rn`).
- DONE 5 Pulse: own cooldown `p.pc` (magnet/shot keep `p.cd`); base radius 140 (was 210) × card/slider; impulse × max(.15, 1−d/r); `pulse` event.
- DONE 6 Ultimate `p.ult`: hit +.012, save +.03, goal +.08; kept across rounds; `ultimate()` fires (Q etc. — INPUT binds it); blast radius .58·A around paddle, all balls pushed away (never toward own goal), hot; bots use it with ≥3 balls near (or on last life). Synced.
- DONE 7 `cfg.bowlH` → `room.c.BOWLZ` each round start; synced (`bz`, and cf).
- DONE 9 Bomb pickup `bm` → `p.inv`; `useItem(seat,'bomb')` / `fire()` launches it (falls back to the Bomb card). Bots throw held bombs at a target.
- DONE 10 `p.inv` (max 3, kinds 'bomb'), `use` event; synced as letters.
- DONE 4 data: `p.st` gains gf, ga, hits, saves (ko, pu exist; pu also counts ult use). Colours: `pickColour(seat,i)`, `colPick`, `room.col`; first-come, bots fill the rest, online synced (`lob.co`, guest `cp`), own pick saved in localStorage.swarmCol.
