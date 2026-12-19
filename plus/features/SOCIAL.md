# INPUT + SOCIAL plan (agent: INPUT+SOCIAL)
Files: `parts/p3.js` (input), `parts/social.js` (new, online social + settings UI). Hooks listed at the bottom.
Research: Rocket League quick chat (preset-only chat, post-game "Rematch!"/"gg" presets, D-pad on controllers),
Windjammers 2 2023 update (private lobbies, spectator mode), Overwatch/Apex ping wheels, Fortnite/Apex aim assist
(slowdown + pull inside a cone), Nintendo Switch party games (couch 2P on one device, rumble), Among Us / Jackbox
(room codes, join link + QR code), fighting games (input buffer, double-tap dash, rematch vote), Valorant ready check.

| # | Feature | Inspiration | Status |
|---|---|---|---|
| 1 | Aim assist: Off / Low / Medium / High (soft pull toward the nearest living goal inside a cone) | Apex / Fortnite aim assist | DONE |
| 2 | Magnet mode: Hold or Toggle (toggle releases after a shot) | accessibility toggles (Xbox/Celeste assist) | DONE |
| 3 | Gamepad rumble with per-event patterns (hit, shot, goal against, blast), Off / Low / Full | Switch HD rumble, Rocket League | DONE |
| 4 | Phone haptics (navigator.vibrate) on goals / hits | mobile games | DONE |
| 5 | Touch joystick: drag thumb stick on the left half moves the paddle and aims while the magnet is held | Brawl Stars, mobile ports | DONE |
| 6 | Touch buttons overhaul: big 64 px Magnet / Fire / Boost / Bomb with pixel icons and press feedback | Brawl Stars | DONE |
| 7 | Left-handed touch layout (buttons left, stick right) | mobile accessibility | DONE |
| 8 | Touch style option: Stick or Follow finger | mobile ports | DONE |
| 9 | Fire input buffer (a Fire pressed 150 ms early still fires as the magnet engages) | fighting-game input buffers | DONE |
| 10 | Double-tap a direction to dash (short boost) | Nidhogg / Towerfall dodge | DONE |
| 11 | Stick dead-zone setting | console games | DONE |
| 12 | Couch 2P on one keyboard: P2 on arrows (↑ magnet, ↓ fire, R-Shift boost), opposite side | Pong, Windjammers local | DONE |
| 13 | Couch P2 can use a second controller | party games | DONE |
| 14 | (dropped: bot difficulty is RULES #34, `#ruleDiff`) | | n/a |
| 15 | Emotes: 8 pixel icons (keys 1–8, on-screen bar), float above that player's paddle | Clash Royale, Rocket League | DONE |
| 16 | Emote sound + 1/s rate limit + "mute others" option | Clash Royale mute | DONE |
| 17 | Lobby quick chat: 8 preset phrases, no free text | Rocket League quick chat | DONE |
| 18 | Quick-chat toasts during the match | Rocket League | DONE |
| 19 | Ready check: guests press READY, host sees n/m, host sees n/m READY on START; one press starts (countdown), press again cancels | Valorant / Dota ready check | DONE |
| 20 | Rematch vote after a match ("REMATCH" button, host sees votes) | Rocket League post-game | DONE |
| 21 | 3-2-1 start countdown for everyone in the lobby | party games | DONE |
| 22 | Host option: lock lobby (no new joins) | Windjammers 2 private lobbies | DONE |
| 23 | Host option: kick a player | lobby hosts everywhere | DONE |
| 24 | Host option: allow spectators | Windjammers 2 spectator mode | DONE |
| 25 | Spectator join while a match runs (watch live, seated next match) | Windjammers 2 / Twitch-style | DONE |
| 26 | Spectator banner + watcher count | streaming | DONE |
| 27 | Reconnect to the same seat after a drop (bot fills in meanwhile) | Rocket League reconnect | DONE |
| 28 | Host migration: when the host leaves, the lobby moves to the next player automatically | Halo / CoD host migration | DONE |
| 29 | Graceful host-leave message (instant, not a time-out) | DONE |
| 30 | Ping display (lobby per player, in-match for guests) + signal bars | every online game | DONE |
| 31 | Invite link `?join=CODE` pre-fills the code and switches to ONLINE + COPY LINK button | Jackbox / Among Us | DONE |
| 32 | QR code of the invite link drawn on a canvas (inline encoder, no network) | Jackbox | DONE |
