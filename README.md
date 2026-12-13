# best-turn-based-tactics-game-20261213-1600

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/0xzunid/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/0xzunid/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Salt & Cinder — a turn-based tactics game of the toll wars.** Five heroes — Captain Sera Flint, lancer Tobin Reed, archer Wren Hallow, cindermage Ilya Sorrel and mender Ansel Marr — fight raider war-bands across three maps that end: the Salt Ford, the Emberwood Ruins, and the Warlord's Causeway, where felling Warlord Vex ends the war (and if Sera falls, the banner falls with her).

Every round, all units act once in **initiative order** (fastest first, shown in the strip up top). Move on a 12×9 grid where emberwood and high ground cost 2 and give cover, brine channels and ruined walls block, forts heal, and ranged units on high ground reach a tile farther. Attack with a full **damage forecast** (damage, hit %, crit, counterattack at half strength), or spend a **skill on cooldown**: Rally, Piercing Charge, Volley, Cinderburst (cross-shaped fire that sets enemies Burning) and Mend. The enemy AI scores every reachable tile and target — it focus-fires your mender and mage, keeps bow distance, uses cover, and its acolyte mends the wounded, so kill her first. Three difficulties, chapter ratings (S/A/B/C), fully synthesised WebAudio (wind, horns, swords, bows, cinder fire), and every sprite drawn in code. No images, no audio files, no network.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Click a blue tile to move, then Attack / Skill / Guard / Wait (keys 1–4). Arrows/WASD move the cursor, Enter confirms, Tab cycles targets, Esc undoes, R restarts the chapter, H help, M mute. The game is static files under `game/` and plays offline.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
