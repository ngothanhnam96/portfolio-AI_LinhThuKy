# 02 · Design

## Look
- Screen: 480×320 canvas (the classic 3:2 handheld ratio at 2×), drawn with `imageSmoothingEnabled = false` and scaled by CSS with `image-rendering: pixelated`.
- Palette: warm greens and sand for the countryside, terracotta roofs, lacquer red and gold for the temple, deep indigo for the shell and the title sky.
- Tiles are 16×16, painted in `src/ui/tiles.js` and drawn at 2×. Water and tall grass animate over three frames.
- Characters (`people.js`) are parametric: shirt, hair, nón lá or straw hat, four directions, two-step walk cycle.
- Creatures (`creatures.js`) are painted from a recipe per species (shape, colours, ears, tail, horns, pattern). A finishing pass snaps edges to hard pixels, adds a rim light and wraps the silhouette in ink, which makes all 24 read as one family.

## Sound
`audio.js` schedules square-wave leads, triangle bass and noise hats from note strings: village, route, battle, temple and a victory jingle, plus about 20 sound effects. Everything is synthesised, nothing is downloaded.

## UI engine
An async/await flow drives menus and dialogs: `await say(...)`, `await choose([...])`, `await press()`. The render loop draws the current scene and overlays; flows only mutate state. This keeps battle sequencing readable (`playEvents` walks the engine's event list one beat at a time).

## Battle presentation
The engine returns events (`msg`, `anim`, `hp`, `faint`, `status`, `stage`, `send`, `exp`, `level`, `learn`, `jar`, `end`). The UI tweens HP and EXP bars, lunges the attacker, fires type-coloured projectiles, blinks the target, sinks fainting creatures and plays the jar-throw/shake sequence.

## Badges, the box and the hall
- A badge is data (`core/badges.js`): element, giver, trial name, flavour. The shape is drawn by code in the element's colour, with unearned ones left as a dark outline — the same promise the Sổ Linh silhouettes make.
- Earning one plays a short ceremony: the badge rises, settles, and the case count ticks up. The temple boss runs through the same path as the three trials, so there is one award scene, not two.
- The box screen is two columns and one cursor: pick up on one side, put down on the other. Party↔party and box↔box moves reorder; party↔box moves deposit, withdraw or trade one for one.
- The hall of fame draws a stored entry rather than the live party, so a later evolution or box swap cannot rewrite the team that won. The finale and the menu use the same drawing function.

## World
Maps are assembled from rectangles in `world.js`, so there are no miscounted rows; tests verify every warp, landing tile and NPC is reachable. The temple door carries `reqTrials: 3`, checked by `gateReason` alongside the flag gates.
