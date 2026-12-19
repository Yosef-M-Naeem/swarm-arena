# CARDS — Swarm Arena PLUS (CARDS agent)
Files: parts/p1.js (card data, helpers), new parts/meta_cards.js (draft bar, shop, run modifiers, engine/net wrappers).
Research: Balatro (jokers, interest, reroll, skip tags, editions, vouchers, stakes/challenges, seeded runs),
Slay the Spire (relics, boss relics with a downside, curses, rare pity, compendium), Hades (duo boons / set bonuses),
Vampire Survivors + BALL x PIT (evolutions = item + passive pair), Binding of Isaac (curses, devil deals),
Peglin / Backpack Hero (banish, shop between fights), Brotato (shop + interest + item tags).

Status: TODO / DONE (works in build)

1. DONE Coins: a run currency earned every round (base + lives bonus), shown in the draft — Balatro money
2. DONE Interest: +1 coin per 5 held at round end (cap 3) — Balatro interest
3. DONE Reroll the three offers for coins, price rises each reroll in a round — Balatro reroll
4. DONE Banish: remove a card from the run's pool for good (3 per run) — Slay the Spire / Backpack Hero
5. DONE Skip the draft for +3 coins — Balatro skip tags
6. DONE Mini shop between rounds: 2 relics + a heal service, bought with coins — Brotato / StS shop
7. DONE 12 relics (shop only) with run-long passives — Slay the Spire relics
8. DONE 7 cursed cards: big upside with a real downside, appear from round 3 — Isaac / StS boss relics
9. DONE 8 evolutions: own two specific cards and an EVOLVED card can appear — Vampire Survivors / BALL x PIT
10. DONE Set bonuses: 3 cards of one category unlock a bonus (shown 1/3, 2/3 on cards) — Hades duo boons / Brotato tags
11. DONE Foil editions: rare card copies that count twice — Balatro editions
12. DONE Rarity pity: three drafts without a rare guarantees one — Slay the Spire card rarity offset
13. DONE Tip Jar / Bounty Hunter / Midas / Jackpot / Piggy Bank coin cards — Balatro economy jokers
14. DONE Metronome + Crit Lens: some returns become hot 2-damage balls — Balatro retriggers / crits
15. DONE Mitosis: every 10th return splits the ball — BALL x PIT fission
16. DONE Snowball + Momentum: scaling cards that grow over the run — Balatro scaling jokers
17. DONE Cornered: big paddle and speed at 1 life — Isaac / Hades "last stand"
18. DONE Leech + Spite + Thorn Crown: life-steal and revenge shields — Vampire Survivors / StS
19. DONE Bank Shot: your balls gain speed off walls — Windjammers bank shots
20. DONE Gravity Well + Time Dilation: bend and slow balls in front of your goal — Hyper Light / Peggle
21. DONE Featherweight / Juggernaut: held balls slow you less or not at all — Lethal League
22. DONE Echo Chamber: big multi-ball shots refund half the cooldown — Towerfall arrows
23. DONE Run modifiers (8) picked on the menu: Glass Cannon, High Roller, Legend Rush, Cursed Run, Wide Draft, Iron Wall, Pauper, Daily — Balatro stakes/challenges, Hades Heat
24. DONE Seeded runs + Daily challenge: same offers and shop for the same seed, seed shown in the draft — Balatro seeds / Spelunky daily
25. DONE Draft hints: SET n/3 and "EVOLVES WITH …" tags, FOIL and CURSED styling — Balatro / Hades boon UI
26. DONE New pixel card art for COIN, CURSE, EVOLVED, RELIC, MOD categories — crisp pixel icons
27. DONE Round-end coin breakdown in the draft header (+round +interest +cards) — Balatro cash-out screen
28. DONE Smart bot drafting: bots favour their sets/evolutions, buy relics, reroll — bots that build
29. DONE Keyboard/controller shortcuts in the draft: R reroll, B banish, S skip, Q/W buy, 4 = fourth card
30. DONE Card codex data API `CODEX` (every card, discovered/picked counts in localStorage) for the UI codex
31. DONE Online: rerolls, banish, skip and shop work for guests (host-authoritative, synced via M / dr)
