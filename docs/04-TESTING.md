# 04 · Testing

`npm test` runs `node --test` over `tests/`:

| File | Covers |
|------|--------|
| `battle.test.js` | species/move wiring, type chart, stats, damage, levelling, evolution, battle flow, switching, catching, status, AI, stat stages |
| `world.test.js` | map shape, warp validity and return paths, reachability, NPC placement, wild tables |
| `game.test.js` | walking, gates, starters, healing, shop, pickups, signs, encounters, trainer line of sight, whiteout, finale flag, box overflow, saves, a scripted playthrough |

Visual checks are done in headless Chrome by driving real key events and taking screenshots (title, village, lab, battle menus, attack animation, party, Sổ Linh, shop, evolution, temple).

Determinism: every test seeds `makeRng`, so failures reproduce exactly.
