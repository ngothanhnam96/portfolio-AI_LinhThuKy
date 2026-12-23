import { sfx } from "./audio.js";

export const W = 480, H = 320;
export const FONT = "'Segoe UI','Trebuchet MS',Verdana,sans-serif";

// Shared runtime: the canvas, the live save, and whatever the UI is currently showing.
export const R = {
  ctx: null, g: null, scene: null, fx: [], time: 0, dt: 0, fade: 0, fadeCol: "#000", flash: 0, flashCol: "#fff", shake: 0,
  dialog: null, menu: null, overlays: [], banner: null, locked: false, mapName: "",
};

// ---------- input ----------
const held = [];
const edges = [];
export const heldDir = () => (held.length ? held[held.length - 1] : null);
export const flushInput = () => { edges.length = 0; };
export const takeEdge = () => edges.shift() || null;
const KEYMAP = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right",
  z: "a", Z: "a", Enter: "a", " ": "a", x: "b", X: "b", Backspace: "b", Escape: "menu", m: "menu", M: "menu", Tab: "menu",
};
const DIRS = new Set(["up", "down", "left", "right"]);
export function pushKey(name, down, repeat = false) {
  if (DIRS.has(name)) {
    const i = held.indexOf(name);
    if (down) { if (i < 0) held.push(name); if (edges.length < 6) edges.push(name); }
    else if (i >= 0) held.splice(i, 1);
    return;
  }
  if (down && !repeat && edges.length < 6) edges.push(name);
}
export function bindKeyboard() {
  addEventListener("keydown", (e) => {
    const n = KEYMAP[e.key];
    if (!n || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    pushKey(n, true, e.repeat && !DIRS.has(n));
  });
  addEventListener("keyup", (e) => { const n = KEYMAP[e.key]; if (n) pushKey(n, false); });
  addEventListener("blur", () => { held.length = 0; });
}

let waiter = null;
export function press() {
  return new Promise((res) => {
    if (edges.length) return res(edges.shift());
    waiter = res;
  });
}
export function feedWaiters() { if (waiter && edges.length) { const w = waiter; waiter = null; w(edges.shift()); } }

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function tween(ms, fn) {
  return new Promise((res) => {
    const t0 = performance.now();
    const f = () => { const t = Math.min(1, (performance.now() - t0) / ms); fn(t); if (t < 1) requestAnimationFrame(f); else res(); };
    requestAnimationFrame(f);
  });
}
export const ease = (t) => t * t * (3 - 2 * t);

// ---------- drawing helpers ----------
export function panel(ctx, x, y, w, h, o = {}) {
  const fill = o.fill || "#fbf3da";
  ctx.fillStyle = "#1c1428"; ctx.fillRect(x + 2, y, w - 4, h); ctx.fillRect(x, y + 2, w, h - 4);
  ctx.fillStyle = o.edge || "#c9a24a"; ctx.fillRect(x + 3, y + 1, w - 6, h - 2); ctx.fillRect(x + 1, y + 3, w - 2, h - 6);
  ctx.fillStyle = "#1c1428"; ctx.fillRect(x + 4, y + 3, w - 8, h - 6); ctx.fillRect(x + 3, y + 4, w - 6, h - 8);
  ctx.fillStyle = fill; ctx.fillRect(x + 5, y + 4, w - 10, h - 8); ctx.fillRect(x + 4, y + 5, w - 8, h - 10);
}
export function text(ctx, str, x, y, o = {}) {
  ctx.font = `${o.weight || "bold"} ${o.size || 16}px ${FONT}`;
  ctx.textAlign = o.align || "left"; ctx.textBaseline = "alphabetic";
  if (o.shadow !== false && o.shadow !== undefined || o.shadow === true) { ctx.fillStyle = o.shadow === true ? "#00000055" : o.shadow; ctx.fillText(str, x + 1, y + 1); }
  ctx.fillStyle = o.color || "#2a1d3a";
  ctx.fillText(str, x, y);
}
export function wrap(ctx, str, maxW, size = 16) {
  ctx.font = `bold ${size}px ${FONT}`;
  const words = str.split(" "), lines = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
export function hpColor(p) { return p > 0.5 ? "#4cc45a" : p > 0.2 ? "#f0c030" : "#e0483c"; }
export function bar(ctx, x, y, w, h, p, col, back = "#3a3048") {
  ctx.fillStyle = "#1c1428"; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = back; ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, Math.round(w * Math.max(0, Math.min(1, p))));
  if (fw > 0) { ctx.fillStyle = col; ctx.fillRect(x, y, fw, h); ctx.fillStyle = "#ffffff55"; ctx.fillRect(x, y, fw, Math.max(1, Math.floor(h / 3))); }
}

// ---------- dialog ----------
const PAGE_W = 424;
export async function say(lines, o = {}) {
  lines = Array.isArray(lines) ? lines : [lines];
  const ctx = R.ctx;
  for (const line of lines) {
    const wrapped = wrap(ctx, line, PAGE_W);
    for (let i = 0; i < wrapped.length; i += 2) {
      const page = wrapped.slice(i, i + 2);
      const total = page.join("\n").length;
      R.dialog = { page, t0: performance.now(), total, speed: 55, auto: !!o.auto };
      if (o.auto) {
        await new Promise((res) => {
          const chk = () => { const d = R.dialog; if (!d) return res(); if ((performance.now() - d.t0) / 1000 * d.speed >= d.total) { setTimeout(res, o.auto === true ? 650 : o.auto); } else requestAnimationFrame(chk); };
          chk();
        });
        flushInput();
      } else {
        for (;;) {
          const k = await press();
          if (k !== "a" && k !== "b") continue;
          if ((performance.now() - R.dialog.t0) / 1000 * R.dialog.speed < total) { R.dialog.t0 = -1e9; sfx("blip"); continue; }
          sfx("blip");
          break;
        }
      }
    }
  }
  R.dialog = null;
}

// ---------- menus ----------
export async function choose(items, o = {}) {
  const m = { items, x: o.x ?? 24, y: o.y ?? 24, w: o.w ?? 180, cols: o.cols ?? 1, cursor: o.start ?? 0, rowH: o.rowH ?? 26, title: o.title || null, info: o.info || null, draw: o.draw || null, pad: o.pad ?? 12, noPanel: o.noPanel };
  m.h = o.h ?? Math.ceil(items.length / m.cols) * m.rowH + 16 + (m.title ? 24 : 0);
  R.menu = m;
  flushInput();
  for (;;) {
    const k = await press();
    const n = items.length;
    const move = (d) => { let c = m.cursor, guard = 0; do { c = (c + d + n) % n; guard++; } while (items[c] && items[c].disabled && guard < n); m.cursor = c; sfx("blip"); };
    if (k === "up") move(m.cols === 2 ? -2 : -1);
    else if (k === "down") move(m.cols === 2 ? 2 : 1);
    else if (k === "left" && m.cols === 2) move(-1);
    else if (k === "right" && m.cols === 2) move(1);
    else if (k === "a") { if (items[m.cursor] && items[m.cursor].disabled) { sfx("bump"); continue; } sfx("ok"); R.menu = null; return m.cursor; }
    else if (k === "b" && o.cancel !== false) { sfx("back"); R.menu = null; return -1; }
    else if (k === "menu" && o.cancel !== false) { R.menu = null; return -1; }
    if (o.onMove) o.onMove(m.cursor);
  }
}

export function drawMenu(ctx, m) {
  if (!m.noPanel) panel(ctx, m.x, m.y, m.w, m.h);
  let y = m.y + 10;
  if (m.title) { text(ctx, m.title, m.x + m.pad + 4, y + 14, { size: 14, color: "#8a5a9a", shadow: false }); y += 24; }
  const colW = (m.w - m.pad * 2) / m.cols;
  m.items.forEach((it, i) => {
    const cx = m.x + m.pad + (i % m.cols) * colW, cy = y + Math.floor(i / m.cols) * m.rowH;
    const label = typeof it === "string" ? it : it.label;
    const dis = typeof it === "object" && it.disabled;
    if (i === m.cursor) { ctx.fillStyle = "#f3d98a88"; ctx.fillRect(cx - 4, cy - 1, colW - 4, m.rowH - 3); ctx.fillStyle = "#c8402e"; ctx.beginPath(); ctx.moveTo(cx, cy + 5); ctx.lineTo(cx + 8, cy + 11); ctx.lineTo(cx, cy + 17); ctx.fill(); }
    text(ctx, label, cx + 14, cy + 17, { size: 16, color: dis ? "#a89cb8" : "#2a1d3a", shadow: false });
    if (typeof it === "object" && it.right) text(ctx, it.right, cx + colW - 10, cy + 17, { size: 14, align: "right", color: dis ? "#a89cb8" : "#6a4a8a", shadow: false });
  });
  if (m.draw) m.draw(ctx, m);
}

export function drawDialog(ctx, d) {
  panel(ctx, 8, 244, 464, 68);
  const shown = Math.floor(((d.t0 < -1e8 ? 1e9 : performance.now() - d.t0) / 1000) * d.speed);
  let left = shown;
  d.page.forEach((ln, i) => {
    const part = ln.slice(0, Math.max(0, Math.min(ln.length, left)));
    left -= ln.length + 1;
    text(ctx, part, 28, 272 + i * 24, { size: 17, shadow: false });
  });
  if (shown >= d.total && !d.auto && Math.floor(performance.now() / 350) % 2 === 0) { ctx.fillStyle = "#c8402e"; ctx.beginPath(); ctx.moveTo(444, 296); ctx.lineTo(456, 296); ctx.lineTo(450, 304); ctx.fill(); }
}

// ---------- particles ----------
// Honour the system's reduced-motion setting: no shakes, flashes, wipes or particles.
const still = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
export const calm = () => !!still?.matches;
export function burst(x, y, color, n = 14, speed = 120, life = 0.5, size = 4) {
  if (calm()) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = speed * (0.4 + Math.random() * 0.8);
    R.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, color, size: size * (0.6 + Math.random() * 0.8), g: 0 });
  }
}
export function updateFx(dt) {
  for (const p of R.fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; }
  R.fx = R.fx.filter((p) => p.life > 0);
}
export function drawFx(ctx) {
  for (const p of R.fx) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.color; const s = Math.round(p.size); ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s); }
  ctx.globalAlpha = 1;
}
