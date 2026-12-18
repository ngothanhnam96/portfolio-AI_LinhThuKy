// Tiny helpers for drawing crisp pixel art onto small canvases.
export function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d");
  x.imageSmoothingEnabled = false;
  return [c, x];
}
export const px = (x, X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
export function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export function mix(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); }
export const shade = (c, t) => mix(c, "#000000", t);
export const tint = (c, t) => mix(c, "#ffffff", t);
export function hash(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export const INK = "#1c1428";

// Snap antialiased edges to hard pixels, add a rim light, then wrap the silhouette in dark ink.
export function finishSprite(cv, { rim = true, ink = INK, pad = 0 } = {}) {
  const w = cv.width, h = cv.height, x = cv.getContext("2d");
  const img = x.getImageData(0, 0, w, h), d = img.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0;
  const solid = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < h && d[(Y * w + X) * 4 + 3] === 255;
  const out = new Uint8ClampedArray(d);
  const [ir, ig, ib] = hexToRgb(ink);
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const o = (Y * w + X) * 4;
    if (solid(X, Y)) {
      if (!rim) continue;
      const lit = !solid(X - 1, Y) || !solid(X, Y - 1) || !solid(X - 1, Y - 1);
      const dark = !solid(X + 1, Y) || !solid(X, Y + 1) || !solid(X + 1, Y + 1);
      const k = lit && !dark ? 0.28 : dark && !lit ? -0.22 : 0;
      if (k > 0) for (let c = 0; c < 3; c++) out[o + c] = d[o + c] + (255 - d[o + c]) * k;
      else if (k < 0) for (let c = 0; c < 3; c++) out[o + c] = d[o + c] * (1 + k);
    } else if (solid(X - 1, Y) || solid(X + 1, Y) || solid(X, Y - 1) || solid(X, Y + 1)) {
      out[o] = ir; out[o + 1] = ig; out[o + 2] = ib; out[o + 3] = 255;
    }
  }
  img.data.set(out);
  x.putImageData(img, 0, 0);
  return cv;
}
