import { makeCanvas, finishSprite, tint, shade } from "./pixel.js";
import { SPECIES } from "../core/species.js";

// Procedural creature painter: 48x48 canvases, facing left. Shapes are drawn with hard fills,
// then finishSprite() snaps edges, adds rim light and an ink outline.
const SIZE = 48;
const cache = new Map();

const ell = (x, cx, cy, rx, ry, col, rot = 0) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2); x.fill(); };
const poly = (x, pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
const line = (x, pts, col, w = 1.5) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = "round"; x.lineJoin = "round"; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
const dot = (x, X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
function eye(x, X, Y, big = 1) {
  dot(x, X, Y, 3 * big, 3 * big, "#ffffff"); dot(x, X + 1, Y + 1, 2 * big, 2 * big, "#1c1428"); dot(x, X + 1, Y + 1, 1, 1, "#ffffff");
}

function flameTail(x, X, Y, c, a) {
  ell(x, X, Y, 4, 4, c[0]); ell(x, X + 3, Y - 5, 4, 5, a); ell(x, X + 3, Y - 5, 2.2, 3, "#fff2b0");
  poly(x, [[X, Y - 2], [X + 3, Y - 12], [X + 6, Y - 4]], a); poly(x, [[X + 1, Y - 3], [X + 3, Y - 9], [X + 5, Y - 4]], "#fff2b0");
}

function quad(x, s) {
  const c = s.art.c, a = s.art.accent; const k = s.art.big ? 1.12 : s.art.small ? 0.78 : 1;
  const by = s.art.small ? 28 : 25;
  if (s.art.tail === "flame") flameTail(x, 35, by - 2, c, a);
  if (s.art.tail === "thin") line(x, [[31, by + 2], [38, by - 2], [40, by - 8]], c[2], 2.4);
  if (s.art.tail === "stub") ell(x, 33, by - 2, 3, 3, c[1]);
  // back legs, body, front legs
  const lh = s.art.small ? 5 : 7;
  [[17, 0], [31, 0], [14, 1], [28, 1]].forEach(([lx, f]) => { dot(x, lx, by + 4, 4, lh, f ? c[0] : c[2]); dot(x, lx - 1, by + 4 + lh - 1, 6, 2, shade(c[2], 0.2)); });
  ell(x, 23, by, 11 * k, 7.5 * k, c[0]);
  ell(x, 22, by + 3, 8 * k, 4 * k, c[1]);
  if (s.art.mane) { ell(x, 12, by - 5, 9.5, 9.5, "#c8401a"); ell(x, 12, by - 5, 7, 7, a); }
  // head
  ell(x, 12, by - 5, 7.5 * k, 6.8 * k, c[0]);
  ell(x, 7, by - 3, 4.4 * k, 3.4 * k, c[1]);
  dot(x, 3, by - 5, 2, 2, "#1c1428"); dot(x, 6, by - 1, 4, 1, "#1c1428");
  eye(x, 10, by - 9);
  if (s.art.ears === "round") { ell(x, 8, by - 12, 3, 3, c[0]); ell(x, 8, by - 12, 1.6, 1.6, "#f0a0a0"); ell(x, 16, by - 12, 3, 3, c[0]); }
  if (s.art.ears === "point") { poly(x, [[6, by - 9], [7, by - 17], [12, by - 11]], c[0]); poly(x, [[13, by - 11], [17, by - 17], [19, by - 8]], c[0]); poly(x, [[8, by - 10], [8, by - 15], [11, by - 11]], "#f0a0a0"); }
  if (s.art.horns === "sprout") { line(x, [[12, by - 11], [12, by - 16]], "#6e5030", 1.6); ell(x, 9, by - 17, 3.4, 1.8, a, -0.5); ell(x, 15, by - 17, 3.4, 1.8, a, 0.5); }
  if (s.art.horns === "antler") { line(x, [[10, by - 11], [8, by - 17], [4, by - 21]], "#e8d8b0", 1.8); line(x, [[8, by - 17], [11, by - 20]], "#e8d8b0", 1.4); line(x, [[15, by - 11], [18, by - 18], [22, by - 21]], "#e8d8b0", 1.8); line(x, [[18, by - 18], [15, by - 21]], "#e8d8b0", 1.4); ell(x, 4, by - 21, 2.4, 2.4, a); ell(x, 22, by - 21, 2.4, 2.4, a); ell(x, 11, by - 20, 2, 2, "#ffffff"); }
  if (s.art.horns === "bull") { line(x, [[7, by - 10], [2, by - 12], [1, by - 18]], c[1], 2.6); line(x, [[17, by - 10], [21, by - 12], [22, by - 18]], c[1], 2.6); }
  // patterns
  if (s.art.pattern === "stripes") { for (const sx of [17, 22, 27]) line(x, [[sx, by - 6], [sx - 1, by - 1], [sx, by + 3]], c[2], 2); line(x, [[11, by - 12], [11, by - 9]], c[2], 1.6); }
  if (s.art.pattern === "spots") { [[19, by - 3], [25, by], [29, by - 3], [22, by + 1]].forEach(([sx, sy]) => ell(x, sx, sy, 1.6, 1.6, c[1])); }
  if (s.art.pattern === "cracks") { line(x, [[19, by - 6], [21, by - 3], [20, by]], c[2], 1.2); line(x, [[27, by - 5], [26, by - 2], [28, by + 1]], c[2], 1.2); }
}

function turtle(x, s) {
  const c = s.art.c, a = s.art.accent; const k = s.art.big ? 1.1 : 1;
  ell(x, 12, 31, 5 * k, 4, c[1]); ell(x, 32, 33, 4, 3, c[1]);
  dot(x, 14, 34, 6, 5, c[1]); dot(x, 29, 34, 6, 5, c[1]);
  ell(x, 25, 27, 15 * k, 11 * k, shade(c[0], 0.25));
  ell(x, 25, 24, 14 * k, 11 * k, c[0]);
  ell(x, 24, 30, 11 * k, 3.5, c[1]);
  // hexagon plates
  const hx = [[25, 20], [18, 25], [32, 25], [25, 29], [14, 29], [36, 29]];
  hx.forEach(([px_, py]) => { ell(x, px_, py, 4.6, 3.6, c[2]); ell(x, px_, py - 0.6, 3.6, 2.8, s.art.pattern === "shell" ? tint(c[0], 0.12) : c[0]); });
  ell(x, 12, 28, 6.5 * k, 5.6 * k, c[1]);
  ell(x, 8, 29, 3.4, 2.6, tint(c[1], 0.15));
  eye(x, 9, 24); dot(x, 5, 30, 4, 1, "#1c1428");
  if (s.art.horns) { poly(x, [[9, 23], [8, 17], [13, 22]], a); poly(x, [[14, 23], [16, 17], [18, 23]], a); }
  if (s.art.big) { for (const hx2 of [[17, 15], [25, 13], [33, 17]]) ell(x, hx2[0], hx2[1], 2, 2, a); }
  ell(x, 25, 17, 2, 2, a);
}

function bird(x, s) {
  const c = s.art.c, a = s.art.accent; const k = s.art.big ? 1.12 : 1;
  line(x, [[20, 30], [19, 41]], a, 1.6); line(x, [[26, 30], [27, 41]], a, 1.6); line(x, [[16, 42], [22, 42]], a, 1.8); line(x, [[25, 42], [31, 42]], a, 1.8);
  poly(x, [[30, 22], [45, 20], [44, 27], [31, 28]], c[2]); poly(x, [[30, 23], [42, 22], [41, 25], [31, 26]], c[0]);
  ell(x, 23, 25, 11 * k, 7.5 * k, c[0]); ell(x, 21, 28, 8 * k, 4.5, c[1]);
  line(x, [[15, 17], [18, 23]], c[0], 5.6);
  ell(x, 13, 13, 6 * k, 5.4 * k, c[0]);
  poly(x, [[8, 12], [1, 14], [8, 16]], a); poly(x, [[8, 13], [3, 14], [8, 15]], shade(a, 0.2));
  eye(x, 11, 10);
  if (s.art.wings) { ell(x, 26, 22, 9, 5, c[2], 0.5); ell(x, 26, 21, 7.5, 3.8, c[1], 0.5); line(x, [[33, 14], [26, 21]], c[1], 3); line(x, [[19, 22], [30, 24]], c[2], 1.4); }
  if (s.art.crest) { line(x, [[14, 8], [17, 3]], a, 2); line(x, [[17, 9], [22, 5]], a, 2); line(x, [[12, 8], [12, 2]], a, 2); }
}

function bug(x, s) {
  const c = s.art.c, a = s.art.accent; const k = s.art.big ? 1.15 : 1;
  if (s.art.glow) { ell(x, 31, 27, 10 * k, 8 * k, a + "30"); ell(x, 31, 27, 6, 5, a + "50"); }
  // wings
  const wc = s.art.glow ? "#cfe8ff" : tint(c[1], 0.3);
  ell(x, 24, 14, 11 * k, 4.6 * k, wc + "cc", -0.45); ell(x, 28, 16, 10 * k, 3.8 * k, wc + "99", -0.15);
  line(x, [[16, 18], [30, 10]], c[2] + "99", 1);
  // legs
  [[15, 3], [19, 4], [23, 4]].forEach(([lx]) => line(x, [[lx, 27], [lx - 2, 33], [lx - 3, 37]], c[2], 1.4));
  // abdomen & thorax
  ell(x, 25, 26, 9 * k, 3.8 * k, c[0], 0.25); ell(x, 24, 28, 6.5 * k, 2, c[1], 0.25);
  [20, 25, 30].forEach((sx) => line(x, [[sx, 22], [sx + 1, 29]], c[2], 1.2));
  ell(x, 34, 30, 5 * k, 4.2 * k, s.art.glow ? a : c[0]); if (s.art.glow) ell(x, 35, 30, 2.4, 2, "#ffffff");
  ell(x, 13, 25, 5.6 * k, 5.2 * k, c[0]);
  eye(x, 9, 22, 1); eye(x, 13, 21, 1);
  line(x, [[10, 20], [7, 14]], c[2], 1.2); line(x, [[13, 19], [14, 13]], c[2], 1.2);
  dot(x, 4, 27, 3, 1, "#1c1428");
}

function frog(x, s) {
  const c = s.art.c, a = s.art.accent; const k = s.art.big ? 1.12 : 1;
  ell(x, 33, 36, 6, 4.4, c[2]); ell(x, 33, 34, 5, 3.4, c[0]); dot(x, 30, 38, 10, 2, c[2]);
  ell(x, 11, 38, 4, 2.6, c[2]); dot(x, 6, 38, 9, 2, c[2]);
  ell(x, 22, 28, 15 * k, 10.5 * k, c[0]); ell(x, 20, 32, 11 * k, 6, c[1]);
  if (s.art.pattern === "spots") [[26, 23], [31, 27], [20, 22], [34, 31]].forEach(([sx, sy]) => ell(x, sx, sy, 2, 1.8, c[2]));
  if (s.art.pattern === "bolt") { line(x, [[22, 18], [26, 24], [22, 25], [28, 33]], a, 2.2); }
  ell(x, 12, 19, 5.6, 5.6, c[0]); ell(x, 24, 18, 5.6, 5.6, c[0]);
  dot(x, 9, 15, 7, 7, "#ffffff"); dot(x, 11, 17, 4, 4, "#1c1428"); dot(x, 12, 17, 1, 1, "#ffffff");
  dot(x, 21, 14, 7, 7, "#ffffff"); dot(x, 22, 16, 4, 4, "#1c1428"); dot(x, 23, 16, 1, 1, "#ffffff");
  line(x, [[4, 31], [9, 33], [16, 33]], "#1c1428", 1.4);
  ell(x, 8, 26, 2, 1.4, "#f0a0b0");
  if (s.art.big) { ell(x, 6, 30, 1.2, 1.2, a); ell(x, 38, 28, 1.6, 1.6, a); }
}

function fish(x, s) {
  const c = s.art.c, a = s.art.accent;
  poly(x, [[30, 22], [45, 11], [42, 22], [45, 33]], c[2]); poly(x, [[31, 22], [41, 15], [39, 22], [41, 29]], c[0]);
  poly(x, [[16, 14], [24, 6], [31, 15]], c[2]); poly(x, [[18, 15], [24, 9], [29, 15]], a);
  poly(x, [[20, 31], [24, 38], [28, 30]], c[2]);
  ell(x, 22, 23, 15, 10, c[0]); ell(x, 21, 28, 12, 5, c[1]);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) line(x, [[20 + i * 4 - j, 19 + j * 3], [22 + i * 4 - j, 21 + j * 3]], tint(c[0], 0.25), 1);
  eye(x, 9, 18, 1.2);
  line(x, [[5, 26], [9, 27]], "#1c1428", 1.3);
  ell(x, 14, 25, 3.8, 2.5, c[2]);
}

function serpent(x, s) {
  const c = s.art.c, a = s.art.accent; const big = s.art.big ? 1.15 : 1;
  if (s.art.wings) { ell(x, 22, 12, 12, 5, "#dfe9ffcc", -0.5); ell(x, 34, 12, 10, 4, "#c8dcffcc", 0.4); }
  const N = 24, pts = [];
  for (let i = 0; i <= N; i++) pts.push([14 + i * 1.4, 30 + Math.sin(i * 0.5 + 0.4) * 8 - i * 0.18]);
  for (let i = N; i >= 0; i--) { const r = (6 - i * 0.18) * big; ell(x, pts[i][0], pts[i][1], r, r, i % 2 ? c[0] : tint(c[0], 0.05)); }
  for (let i = N; i >= 0; i -= 1) { const r = (3.2 - i * 0.08) * big; if (r > 0.6) ell(x, pts[i][0] - 0.4, pts[i][1] + 2.2, r, r * 0.7, c[1]); }
  if (s.art.pattern === "rings") for (let i = 4; i < N; i += 4) { const [px_, py] = pts[i]; line(x, [[px_, py - 4], [px_ - 0.5, py + 4]], c[2], 1.6); }
  if (s.art.crest) for (let i = 3; i < N - 3; i += 3) { const [px_, py] = pts[i]; poly(x, [[px_ - 1.5, py - 5 * big], [px_, py - 8.5 * big], [px_ + 1.5, py - 5 * big]], a); }
  const hx = 12, hy = 20;
  ell(x, hx, hy, 8 * big, 6.8 * big, c[0]); ell(x, hx - 5, hy + 2, 4.6, 3.4, c[1]);
  dot(x, hx - 11, hy, 2, 1, "#1c1428");
  eye(x, hx - 2, hy - 5);
  if (s.art.horns) { line(x, [[hx + 2, hy - 6], [hx + 4, hy - 13], [hx + 8, hy - 15]], a, 2); line(x, [[hx - 3, hy - 6], [hx - 5, hy - 12]], a, 1.8); line(x, [[hx - 10, hy + 3], [hx - 14, hy + 8], [hx - 11, hy + 12]], a, 1); line(x, [[hx - 9, hy + 4], [hx - 11, hy + 10]], a, 1); }
  if (!s.art.horns) line(x, [[hx - 11, hy + 3], [hx - 14, hy + 5]], "#e8506a", 1);
  poly(x, [[pts[N][0], pts[N][1]], [pts[N][0] + 6, pts[N][1] - 3], [pts[N][0] + 3, pts[N][1] + 4]], a);
}

function snail(x, s) {
  const c = s.art.c, a = s.art.accent;
  ell(x, 22, 36, 18, 5, shade(c[1], 0.12)); ell(x, 19, 34, 15, 4.4, c[1]);
  ell(x, 8, 31, 5, 6, c[1]);
  line(x, [[7, 26], [5, 19]], c[1], 1.8); line(x, [[11, 26], [13, 18]], c[1], 1.8); ell(x, 5, 18, 2, 2, "#1c1428"); ell(x, 13, 17, 2, 2, "#1c1428"); dot(x, 4, 17, 1, 1, "#fff"); dot(x, 12, 16, 1, 1, "#fff");
  line(x, [[5, 33], [9, 34]], "#1c1428", 1.2);
  ell(x, 27, 22, 13, 13, c[2]); ell(x, 27, 21, 11.6, 11.6, c[0]);
  for (const r of [9, 6, 3.2]) { line(x, Array.from({ length: 14 }, (_, i) => [27 + Math.cos(i * 0.5 + 1) * r, 21 + Math.sin(i * 0.5 + 1) * r]), c[2], 1.2); }
  ell(x, 24, 15, 3, 2, tint(c[0], 0.3));
  // mushrooms on the shell
  [[33, 12, 3], [20, 11, 2.4]].forEach(([mx, my, r]) => { dot(x, mx - 1, my, 2, 4, "#f0e8d0"); ell(x, mx, my, r + 1, r, a); dot(x, mx - 1, my - 1, 1, 1, "#fff"); });
}

function bat(x, s) {
  const c = s.art.c, a = s.art.accent;
  poly(x, [[24, 22], [3, 8], [9, 20], [4, 28], [13, 27], [11, 34], [22, 30]], c[2]); poly(x, [[24, 23], [8, 12], [11, 21], [8, 27], [15, 27], [14, 32], [22, 29]], c[0]);
  poly(x, [[24, 22], [45, 8], [39, 20], [44, 28], [35, 27], [37, 34], [26, 30]], c[2]); poly(x, [[24, 23], [40, 12], [37, 21], [40, 27], [33, 27], [34, 32], [26, 29]], c[0]);
  ell(x, 24, 27, 6.5, 8, c[0]); ell(x, 24, 30, 4.2, 5, c[1]);
  ell(x, 24, 15, 6.8, 6, c[0]); poly(x, [[18, 12], [16, 3], [22, 10]], c[0]); poly(x, [[30, 12], [32, 3], [26, 10]], c[0]); poly(x, [[18, 11], [17, 6], [21, 10]], a); poly(x, [[30, 11], [31, 6], [27, 10]], a);
  ell(x, 24, 18, 3.4, 2.4, c[1]);
  eye(x, 19, 13); eye(x, 26, 13);
  dot(x, 22, 19, 1, 2, "#fff"); dot(x, 25, 19, 1, 2, "#fff");
}

function lizard(x, s) {
  const c = s.art.c, a = s.art.accent; const k = s.art.big ? 1.12 : 1;
  line(x, [[30, 27], [38, 31], [44, 26], [45, 19]], c[2], 5.5 * k); line(x, [[30, 27], [38, 31], [44, 26], [45, 19]], c[0], 3.4 * k);
  [[15, 31], [28, 32], [11, 29], [32, 29]].forEach(([lx, ly], i) => { line(x, [[lx + 3, ly - 3], [lx + (i % 2 ? 4 : -2), ly + 6]], i < 2 ? c[0] : c[2], 4); dot(x, lx + (i % 2 ? 2 : -4), ly + 6, 6, 2, c[2]); });
  ell(x, 23, 26, 12 * k, 6.6 * k, c[0]); ell(x, 22, 29, 9 * k, 3.4, c[1]);
  ell(x, 11, 22, 7.8 * k, 5.6 * k, c[0]); ell(x, 6, 24, 4.4, 2.8, c[1]);
  eye(x, 10, 17);
  dot(x, 2, 23, 4, 1, "#1c1428");
  if (s.art.crest) for (let i = 0; i < 6; i++) poly(x, [[12 + i * 4, 20 - i * 0.5], [14 + i * 4, 13 - i * 0.6], [16 + i * 4, 20 - i * 0.2]], a);
  if (s.art.pattern === "cracks") { line(x, [[17, 22], [20, 26], [18, 29]], c[2], 1.2); line(x, [[26, 21], [28, 25]], c[2], 1.2); ell(x, 22, 24, 1.8, 1.8, a); }
}

const SHAPES = { quad, turtle, bird, bug, frog, fish, serpent, snail, bat, lizard };

export function creatureCanvas(speciesId) {
  if (cache.has(speciesId)) return cache.get(speciesId);
  const s = SPECIES[speciesId];
  const [cv, x] = makeCanvas(SIZE, SIZE);
  x.imageSmoothingEnabled = false;
  (SHAPES[s.art.shape] || quad)(x, s);
  finishSprite(cv);
  cache.set(speciesId, cv);
  return cv;
}

// Mirrored copy for the player's side of the battle (faces right).
const flipped = new Map();
export function creatureBack(speciesId) {
  if (flipped.has(speciesId)) return flipped.get(speciesId);
  const src = creatureCanvas(speciesId);
  const [cv, x] = makeCanvas(SIZE, SIZE);
  x.translate(SIZE, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
  flipped.set(speciesId, cv);
  return cv;
}
export const CREATURE_SIZE = SIZE;
