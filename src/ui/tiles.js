import { makeCanvas, px, shade, tint, hash, INK } from "./pixel.js";

// 16x16 tiles painted from code; the game scales them 2x. frame 0..2 animates water and tall grass.
const cache = new Map();
export const TILE = 16;

const GRASS = ["#6bbf59", "#5aad4a", "#84d06c", "#4b9a40"];
const PATH = ["#e3cb94", "#d2b77c", "#f0dcaa", "#bfa268"];

function grassBase(x, tx, ty) {
  px(x, 0, 0, 16, 16, GRASS[0]);
  for (let i = 0; i < 9; i++) {
    const a = hash(tx, ty, i), b = hash(tx, ty, i + 40);
    const gx = Math.floor(a * 15), gy = Math.floor(b * 14);
    px(x, gx, gy + 1, 1, 1, GRASS[1]);
    if (i % 3 === 0) { px(x, gx, gy, 1, 1, GRASS[2]); }
  }
}

function pathBase(x, tx, ty) {
  px(x, 0, 0, 16, 16, PATH[0]);
  for (let i = 0; i < 10; i++) {
    const gx = Math.floor(hash(tx, ty, i) * 15), gy = Math.floor(hash(tx, ty, i + 9) * 15);
    px(x, gx, gy, i % 2 ? 2 : 1, 1, i % 3 ? PATH[1] : PATH[2]);
  }
  if (hash(tx, ty, 77) > 0.7) px(x, 4 + Math.floor(hash(tx, ty, 78) * 7), 5 + Math.floor(hash(tx, ty, 79) * 6), 2, 2, PATH[3]);
}

function tree(x, tx, ty, bamboo) {
  grassBase(x, tx, ty);
  if (bamboo) {
    const cols = [3, 7, 11];
    cols.forEach((c, i) => {
      const o = Math.floor(hash(tx, ty, i) * 3);
      px(x, c, 0, 3, 16, "#3d9a4a"); px(x, c, 0, 1, 16, "#6bd070"); px(x, c + 2, 0, 1, 16, "#2a6e36");
      for (let y = 3 + o; y < 16; y += 5) px(x, c - 1, y, 5, 1, "#1f5a2a");
      px(x, c - 2, 2 + o, 3, 1, "#2f8a3c"); px(x, c + 2, 6 + o, 3, 1, "#2f8a3c");
    });
    return;
  }
  px(x, 6, 11, 4, 5, "#7a4a28"); px(x, 6, 11, 1, 5, "#9a6638"); px(x, 9, 11, 1, 5, "#5a3418");
  px(x, 1, 3, 14, 10, "#2a7a40"); px(x, 3, 1, 10, 14, "#2a7a40"); px(x, 2, 2, 12, 11, "#2a7a40");
  px(x, 3, 2, 10, 9, "#38a050"); px(x, 2, 3, 6, 6, "#4cbb62"); px(x, 4, 3, 3, 2, "#78dc88");
  px(x, 9, 8, 5, 4, "#206a34"); px(x, 11, 5, 2, 2, "#e45a5a"); px(x, 5, 8, 2, 2, "#e45a5a");
  px(x, 1, 9, 2, 2, "#206a34"); px(x, 3, 12, 10, 1, "#1b5a2c");
}

function water(x, tx, ty, f) {
  px(x, 0, 0, 16, 16, "#3d82d8");
  px(x, 0, 8, 16, 8, "#3578cc");
  for (let i = 0; i < 4; i++) {
    const bx = (Math.floor(hash(tx, ty, i) * 16) + f * 5 + i * 3) % 16, by = Math.floor(hash(tx, ty, i + 5) * 15);
    px(x, bx, by, 4, 1, "#8cc4ff"); px(x, (bx + 1) % 16, by + 1, 2, 1, "#5ea4f0");
  }
}

function tallGrass(x, tx, ty, f) {
  px(x, 0, 0, 16, 16, "#4b9a40");
  for (let i = 0; i < 7; i++) {
    const bx = 1 + (i * 2 + Math.floor(hash(tx, ty, i) * 2)), sway = f === 1 ? 1 : f === 2 ? -1 : 0;
    const top = 2 + Math.floor(hash(tx, ty, i + 9) * 4);
    px(x, bx + sway, top, 1, 12 - top + 2, "#2e7a30");
    px(x, bx + sway + 1, top + 1, 1, 12 - top, "#69c250");
    px(x, bx + sway, top - 1, 1, 1, "#9be07a");
  }
  px(x, 0, 14, 16, 2, "#357a30");
}

function flower(x, tx, ty) {
  grassBase(x, tx, ty);
  const cols = ["#ffffff", "#ff8ab0", "#ffd84a", "#b08aff"];
  for (let i = 0; i < 3; i++) {
    const fx = 2 + Math.floor(hash(tx, ty, i + 3) * 11), fy = 2 + Math.floor(hash(tx, ty, i + 8) * 11), c = cols[(tx + ty + i) % 4];
    px(x, fx, fy + 1, 1, 2, "#3f8a35"); px(x, fx - 1, fy, 3, 1, c); px(x, fx, fy - 1, 1, 3, c); px(x, fx, fy, 1, 1, "#ffe9a0");
  }
}

function roof(x, tx, ty, row) {
  px(x, 0, 0, 16, 16, "#c8553d");
  for (let r = 0; r < 4; r++) {
    const y = r * 4, off = (r % 2) * 4;
    px(x, 0, y + 3, 16, 1, "#7a2e22");
    for (let c = -1; c < 4; c++) { px(x, c * 8 + off, y, 1, 3, "#a8402e"); px(x, c * 8 + off + 1, y, 6, 1, "#e07a5a"); }
  }
  if (row === 0) px(x, 0, 0, 16, 2, "#8a3626");
}

function wall(x, tx, ty) {
  px(x, 0, 0, 16, 16, "#f4e6c4"); px(x, 0, 0, 16, 2, "#6a3c20");
  px(x, 0, 14, 16, 2, "#d8c498");
  px(x, 0, 2, 2, 12, "#8a5a34"); px(x, 14, 2, 2, 12, "#8a5a34");
  px(x, 5, 5, 6, 6, "#7ac8e8"); px(x, 5, 5, 6, 1, "#5a3418"); px(x, 5, 10, 6, 1, "#5a3418"); px(x, 7, 5, 1, 6, "#5a3418"); px(x, 6, 6, 1, 2, "#d8f4ff");
}

function door(x) {
  px(x, 0, 0, 16, 16, "#f4e6c4"); px(x, 0, 0, 16, 2, "#6a3c20");
  px(x, 2, 2, 12, 14, "#5a3418"); px(x, 3, 3, 10, 13, "#9a6638"); px(x, 3, 3, 10, 2, "#b87a46");
  px(x, 7, 3, 2, 13, "#7a4a28"); px(x, 11, 9, 2, 2, "#ffd84a"); px(x, 2, 14, 12, 2, "#3a2210");
}

function fence(x, tx, ty) {
  grassBase(x, tx, ty);
  px(x, 0, 6, 16, 2, "#a8743c"); px(x, 0, 11, 16, 2, "#a8743c"); px(x, 0, 6, 16, 1, "#d09a5c");
  px(x, 1, 3, 3, 12, "#8a5a2c"); px(x, 12, 3, 3, 12, "#8a5a2c"); px(x, 1, 3, 1, 12, "#b88246");
}

function sign(x, tx, ty) {
  grassBase(x, tx, ty);
  px(x, 7, 9, 2, 6, "#7a4a28"); px(x, 2, 2, 12, 8, "#a8743c"); px(x, 2, 2, 12, 1, "#d09a5c"); px(x, 2, 9, 12, 1, "#6a4020");
  px(x, 4, 4, 8, 1, "#4a2a10"); px(x, 4, 6, 6, 1, "#4a2a10");
}

function rock(x, tx, ty) {
  grassBase(x, tx, ty);
  px(x, 2, 6, 12, 8, "#8a8a96"); px(x, 4, 4, 8, 3, "#a8a8b4"); px(x, 3, 6, 4, 3, "#c4c4d0"); px(x, 2, 12, 12, 2, "#585864");
}

function bridge(x, tx, ty) {
  water(x, tx, ty, 0);
  px(x, 0, 0, 16, 16, "#a8743c");
  for (let i = 0; i < 4; i++) { px(x, 0, i * 4 + 3, 16, 1, "#7a4a28"); px(x, 0, i * 4, 16, 1, "#c8925a"); }
  px(x, 0, 0, 1, 16, "#5a3418"); px(x, 15, 0, 1, 16, "#5a3418");
}

function floor(x, tx, ty) {
  px(x, 0, 0, 16, 16, "#d8b080");
  for (let i = 0; i < 4; i++) px(x, 0, i * 4 + 3, 16, 1, "#b88c5c");
  px(x, (tx % 2) * 8 + 3, 0, 1, 4, "#b88c5c"); px(x, ((tx + 1) % 2) * 8 + 5, 4, 1, 4, "#b88c5c");
  px(x, 2, 1, 5, 1, "#e8c898"); px(x, 9, 9, 5, 1, "#e8c898");
}

function counter(x) {
  px(x, 0, 0, 16, 16, "#d8b080"); px(x, 0, 3, 16, 11, "#8a5a34"); px(x, 0, 3, 16, 2, "#c8925a"); px(x, 0, 12, 16, 2, "#5a3418"); px(x, 0, 14, 16, 2, "#b88c5c");
  px(x, 3, 7, 4, 3, "#ffd84a"); px(x, 9, 7, 4, 3, "#e45a5a");
}

function shelf(x) {
  px(x, 0, 0, 16, 16, "#d8b080"); px(x, 0, 0, 16, 15, "#6a4020"); px(x, 1, 1, 14, 13, "#8a5a34");
  px(x, 1, 7, 14, 1, "#5a3418");
  const c = ["#e45a5a", "#58b0e8", "#ffd84a", "#78d070"];
  for (let i = 0; i < 4; i++) { px(x, 2 + i * 3, 2, 2, 5, c[i]); px(x, 2 + ((i + 1) % 4) * 3, 9, 2, 4, c[i]); }
}

function mat(x) {
  px(x, 0, 0, 16, 16, "#d8b080"); px(x, 1, 3, 14, 10, "#b8402e"); px(x, 1, 3, 14, 1, "#e4745a"); px(x, 3, 5, 10, 6, "#8a2a1e"); px(x, 4, 6, 8, 1, "#ffd84a"); px(x, 4, 9, 8, 1, "#ffd84a");
}

function pillar(x, tx, ty) {
  px(x, 0, 0, 16, 16, "#8a8a96"); px(x, 0, 0, 16, 16, "#a8a8b4");
  px(x, 3, 0, 10, 16, "#b83a30"); px(x, 3, 0, 2, 16, "#e4604a"); px(x, 11, 0, 2, 16, "#7a241e");
  px(x, 2, 0, 12, 2, "#ffd84a"); px(x, 2, 13, 12, 3, "#ffd84a"); px(x, 6, 4, 4, 1, "#ffd84a"); px(x, 6, 8, 4, 1, "#ffd84a");
}

function templeFloor(x, tx, ty) {
  px(x, 0, 0, 16, 16, "#bdb8c8"); px(x, 0, 0, 16, 1, "#d8d4e4"); px(x, 0, 0, 1, 16, "#d8d4e4"); px(x, 0, 15, 16, 1, "#8a869a"); px(x, 15, 0, 1, 16, "#8a869a");
  if ((tx + ty) % 2 === 0) px(x, 3, 3, 10, 10, "#c8c4d4");
  if (tx === 6 || tx === 7) { px(x, 0, 0, 16, 16, "#d85a4a"); px(x, 1, 0, 14, 16, "#c8402e"); px(x, 0, 0, 1, 16, "#ffd84a"); px(x, 15, 0, 1, 16, "#ffd84a"); px(x, 6, 6, 4, 4, "#ffd84a"); }
}

function altar(x) {
  templeFloor(x, 6, 1);
  px(x, 0, 0, 16, 16, "#c8c4d4"); px(x, 0, 4, 16, 12, "#8a2a1e"); px(x, 0, 4, 16, 2, "#e4745a"); px(x, 0, 6, 16, 1, "#ffd84a"); px(x, 3, 9, 3, 4, "#ffd84a"); px(x, 10, 9, 3, 4, "#ffd84a");
  px(x, 4, 8, 1, 1, "#fff0a0"); px(x, 11, 8, 1, 1, "#fff0a0"); px(x, 0, 0, 16, 4, "#6a2a8a");
}

function innerWall(x, tx, ty) {
  px(x, 0, 0, 16, 16, "#f0e2c0"); px(x, 0, 0, 16, 1, "#fff6dc");
  px(x, 0, 9, 16, 7, "#8a5a34"); px(x, 0, 9, 16, 1, "#c8925a"); px(x, 0, 15, 16, 1, "#5a3418");
  if (tx % 2 === 0) px(x, 7, 9, 1, 7, "#6a4020");
  if (hash(tx, ty, 5) > 0.5) { px(x, 5, 2, 6, 5, "#7a4a28"); px(x, 6, 3, 4, 3, "#e8d08a"); px(x, 7, 4, 2, 1, "#c8503a"); }
}
function templeWall(x, tx, ty) {
  px(x, 0, 0, 16, 16, "#4a3a6a"); px(x, 0, 0, 16, 1, "#6a5a8a"); px(x, 0, 8, 16, 1, "#2e2248");
  px(x, (tx % 2) * 8, 0, 1, 8, "#2e2248"); px(x, ((tx + 1) % 2) * 8, 8, 1, 8, "#2e2248");
  if (hash(tx, ty, 9) > 0.55) { px(x, 6, 3, 4, 6, "#ffd84a"); px(x, 7, 4, 2, 4, "#e8502e"); px(x, 7, 2, 2, 1, "#fff0a0"); }
}

const PAINT = {
  V: innerWall, U: templeWall,
  g: (x, tx, ty) => grassBase(x, tx, ty), ".": pathBase, T: (x, tx, ty) => tree(x, tx, ty, false), Y: (x, tx, ty) => tree(x, tx, ty, true),
  w: water, G: tallGrass, f: flower, R: (x, tx, ty) => roof(x, tx, ty, ty), W: wall, D: door, F: fence, S: sign, r: rock, B: bridge,
  p: floor, c: counter, h: shelf, m: mat, t: pillar, z: templeFloor, a: altar, x: (x) => px(x, 0, 0, 16, 16, "#1c1428"),
};

export function tileCanvas(ch, tx, ty, frame = 0) {
  const animated = ch === "w" || ch === "G";
  const key = `${ch}|${tx % 4}|${ty % 4}|${animated ? frame : 0}${"WDRzpVU".includes(ch) ? `|${tx}|${ty}` : ""}`;
  let c = cache.get(key);
  if (!c) {
    const [cv, x] = makeCanvas(16, 16);
    (PAINT[ch] || PAINT.g)(x, tx % 4, ty % 4, frame);
    if ("zpWDRVU".includes(ch)) { x.clearRect(0, 0, 16, 16); (PAINT[ch])(x, tx, ty, frame); }
    c = cv; cache.set(key, c);
  }
  return c;
}
