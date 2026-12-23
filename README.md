<p align="center">
  <img src="docs/banner.svg" alt="Linh Thú Ký" width="100%">
</p>

<p align="center">
  <b>A handheld-style creature-collecting adventure in the misty Vietnamese highlands. 24 original creatures, every pixel and note generated in code.</b>
</p>

<p align="center">
  <img alt="dependencies" src="https://img.shields.io/badge/dependencies-0-3f9a2f?style=flat-square"> <img alt="tests" src="https://img.shields.io/badge/tests-64%20passing-3f9a2f?style=flat-square"> <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES%20modules-f6c445?style=flat-square">
</p>

<p align="center">
  <img src="docs/screens/title.png" alt="Title screen of Linh Thú Ký on its handheld shell" width="88%">
</p>

An original handheld-style creature-collecting adventure. You are a young *Người Dẫn Linh* (Spirit Guide) in the misty highlands of Làng Sương: pick a partner, walk through rice fields and bamboo forest, catch wild *linh thú*, pass the three Thử Thách of Rừng Trúc to earn the badges that open the temple door, and finally beat the master of Đền Mây.

Everything is drawn in code. There are **no image files and no audio files**: pixel-art tiles, characters and 24 creatures are painted procedurally on canvas, and the music and sound effects are synthesised with WebAudio.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screens/village.png" alt="Làng Sương"><br><b>Làng Sương</b><br><sub>A misty village of tiled roofs, flowers and a pond.</sub></td>
    <td width="50%"><img src="docs/screens/attack.png" alt="Turn-based battles"><br><b>Turn-based battles</b><br><sub>Animated moves, type effects, EXP and HP bars.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screens/boss.png" alt="Đền Mây"><br><b>Đền Mây</b><br><sub>The temple master waits at the end of Rừng Trúc.</sub></td>
    <td width="50%"><img src="docs/screens/party.png" alt="Your party"><br><b>Your party</b><br><sub>Status, HP and a summary page for every creature.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screens/dex.png" alt="Sổ Linh"><br><b>Sổ Linh</b><br><sub>24 creatures to discover, shown as silhouettes until met.</sub></td>
    <td width="50%"><img src="docs/screens/badges.png" alt="Huy hiệu badge case"><br><b>Huy hiệu</b><br><sub>Four badges, three from the trials and one from the temple master.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screens/box.png" alt="Kho Linh Thú storage box"><br><b>Kho Linh Thú</b><br><sub>Move creatures between your party and storage.</sub></td>
    <td width="50%"><img src="docs/screens/hall.png" alt="Sảnh Danh Vọng hall of fame"><br><b>Sảnh Danh Vọng</b><br><sub>The winning team, recorded as it was that day.</sub></td>
  </tr>
</table>

## Play

```
npm start        # http://127.0.0.1:5173
npm test         # node:test, no dependencies
```

Open it in any modern browser. On a phone or tablet the on-screen D-pad and A/B buttons work.

| Key | Action |
|-----|--------|
| Arrow keys / WASD | Move, navigate menus |
| Z / Enter / Space | Talk, confirm |
| X / Backspace | Back |
| Esc / M / Tab | Pause menu (party, kho linh thú, huy hiệu, Sổ Linh, bag, Sảnh Danh Vọng, save) |

## What is in the game

- **24 original creatures** from Vietnamese folklore and countryside life: a tiger cub of the hearth fire, a golden turtle, a deer whose antlers bloom, a carp that becomes a dragon, the cloud dragon Vân Long. Three starter lines, ten evolutions in all, and one legend.
- **Seven elements** (Thường, Hỏa, Thủy, Mộc, Lôi, Thổ, Phong) with a type chart, same-type bonus, critical hits, burn, paralysis and stat stages.
- **Turn-based battles** with animated moves, hit effects, HP and EXP bars, switching, items, fleeing, and catching with *Bình Linh* jars (success depends on HP, status, jar quality and species).
- **A small world**: Làng Sương, Đường Lúa, Chợ Nổi (Trạm Linh healer and general store), Rừng Trúc and the Đền Mây temple, plus interiors. Trainers watch for you along their line of sight.
- **Progression**: levels, learnable moves, evolution scenes, money, a shop, a Sổ Linh (dex) with silhouettes for unseen species, autosave to localStorage.
- **Four badges**: the three *Thử Thách* of Rừng Trúc — Ruộng, Gió and Suối — each hand over a badge with a short ceremony, and the Đền Mây door opens only when you hold all three. Thầy Cả Vân grants the fourth. The badge case draws every shape in its element's colour, with the ones you have not earned left as dark outlines.
- **Kho linh thú**: a creature caught with a full party of six is stored, and the box screen gets it back — deposit, withdraw, or trade one for one. It will not let you empty your party, or leave you walking with nothing but fainted creatures, and it says which of the two it is.
- **Sảnh Danh Vọng**: beating the temple master records your team as it was that day — species, levels, badges, dex count, steps — and the hall can be opened again from the menu. The entry is a snapshot, so a later evolution or box swap never rewrites the team that won.
- **A finale**: beat Thầy Cả Vân and the sleeping Vân Long can be challenged and caught.

## How it is built

- Zero dependencies, ES modules, no build step.
- `src/core` is pure logic and fully tested: battle engine, type chart, species, moves, monsters, world data, badges, game rules and saves.
- Saves are versioned and migrated, not discarded: a save written before badges existed still loads, and a champion from that save keeps their title.
- `src/ui` is the canvas layer: procedural tiles, people and creature painter, async dialog/menu engine, battle presentation, audio.
- Deterministic RNG (`makeRng(seed)`), so battles and encounters are reproducible in tests.
- See `docs/` for the specification, design, task list, test plan and deploy notes.

This is an original game with its own world, names, art and music. It follows the *genre* of handheld creature-collecting RPGs and copies no existing game's characters, maps or assets.
