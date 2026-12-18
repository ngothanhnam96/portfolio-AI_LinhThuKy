# 01 · Specification

**Linh Thú Ký — Hành trình Vùng Sương.** A single-player, handheld-style creature-collecting RPG for the browser.

## Goals
1. A complete, finishable game loop in about 30–45 minutes: choose a partner, explore, catch, battle, evolve, beat the temple master.
2. Graphic design first: a coherent pixel-art look painted entirely from code, a handheld shell around the screen, readable Vietnamese UI.
3. Zero dependencies, no image or audio files.

## Scope
- 24 creatures, 7 elements, 26 moves, 5 items.
- 9 maps: village, two routes, market town, temple, and four interiors.
- Wild encounters on tall grass, 8 trainers (including one boss), a legendary encounter after the finale.
- Screens: title, overworld, battle, party, summary, bag, Sổ Linh, shop, evolution, finale.

## Rules
- Stats: `HP = floor(2·base·L/100) + L + 10`, others `floor(2·base·L/100) + 5`. EXP to level L is `0.8·L³`.
- Damage: `((2L/5+2)·power·A/D)/50 + 2`, × same-type 1.5 × type chart × critical 1.5 (1 in 16) × random 0.85–1.
- Burn deals 1/8 max HP per turn and cuts Công by 25%. Paralysis halves Tốc and skips a move 1 time in 4.
- Catch chance: `((3·maxHP − 2·HP) / 3·maxHP) · rate/255 · jar · (1.5 if status)`, clamped to 2–95% after a 1.35 tuning factor.
- Losing a battle sends the player to the last Trạm Linh with full health and 10% less money.

## Out of scope
Multiplayer, trading, online services, a map editor.
