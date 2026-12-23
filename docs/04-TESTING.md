# 04 · Testing

`npm test` runs `node --test` over `tests/`:

| File | Covers |
|------|--------|
| `battle.test.js` | species/move wiring, type chart, stats, damage, levelling, evolution, battle flow, switching, catching, status, AI, stat stages |
| `world.test.js` | map shape, warp validity and return paths, reachability, NPC placement, wild tables |
| `game.test.js` | walking, gates, starters, healing, shop, pickups, signs, encounters, trainer line of sight, whiteout, finale flag, box overflow, saves, a scripted playthrough |
| `progress.test.js` | the box (withdraw, trade, the two refusals, stored state kept), badges (one per trial, granted once, the temple gate and what it names as missing), the hall of fame (written on the win, never on a loss, immutable afterwards), and save migration from v1 |
| `badgeart.test.js` | every badge has its own shape and a real element colour, and each one draws with no NaN coordinate, no undefined colour and balanced save/restore, at every size it is used at |

Visual checks are done in headless Chrome by driving real key events and taking screenshots (title, village, lab, battle menus, attack animation, party, Sổ Linh, shop, evolution, temple). The badge case, box and hall of fame screens are captured the same way, from a seeded save (`docs/screens/badges.png`, `box.png`, `hall.png`). `badgeart.test.js` also checks the badge drawing in Node with a stand-in canvas (`tests/support/ctx.js`).

Determinism: every test seeds `makeRng`, so failures reproduce exactly.

Layout is also checked sideways (844×390, 667×375) and on upright phones (390×844, 320×568): every control is on screen and not covered. Reduced motion turns off shakes, flashes, wipes and particles; this has not been checked on screen.
