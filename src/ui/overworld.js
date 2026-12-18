import { R, W, H, heldDir, takeEdge, flushInput, FONT, text, panel } from "./engine.js";
import { tryMove, npcAt, visibleNpcs, curMap, frontCell } from "../core/game.js";
import { tileCanvas } from "./tiles.js";
import { personCanvas, ballCanvas, itemCanvas } from "./people.js";
import { creatureCanvas } from "./creatures.js";
import { TYPES } from "../core/types.js";
import { SPECIES } from "../core/species.js";
import { sfx } from "./audio.js";

const T = 32, MOVE_MS = 150;
export const PLAYER_LOOK = { shirt: "#2f8f83", hair: "#2a1a1a", hat: "nonla" };
export const OW = { anim: null, pending: null, lastBump: 0, walk: 0, cam: { x: 0, y: 0 }, emote: null };

export function drawWorld(ctx) {
  const g = R.g, map = curMap(g), t = R.time;
  const a = OW.anim;
  let rx = g.x, ry = g.y;
  if (a) { const k = Math.min(1, (performance.now() - a.t0) / a.ms); rx = a.fx + (g.x - a.fx) * k; ry = a.fy + (g.y - a.fy) * k; }
  const mw = map.w * T, mh = map.h * T;
  let cx = rx * T + T / 2 - W / 2, cy = ry * T + T / 2 - H / 2 + 20;
  cx = mw <= W ? -(W - mw) / 2 : Math.max(0, Math.min(mw - W, cx));
  cy = mh <= H ? -(H - mh) / 2 : Math.max(0, Math.min(mh - H, cy));
  cx = Math.round(cx); cy = Math.round(cy);
  OW.cam.x = cx; OW.cam.y = cy;
  ctx.fillStyle = map.kind === "indoor" || map.kind === "temple" ? "#2a2040" : "#1c1428"; ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  const frame = Math.floor(t * 2.5) % 3;
  const x0 = Math.max(0, Math.floor(cx / T)), x1 = Math.min(map.w - 1, Math.floor((cx + W) / T));
  const y0 = Math.max(0, Math.floor(cy / T)), y1 = Math.min(map.h - 1, Math.floor((cy + H) / T));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { let ch = map.rows[y][x]; if (ch === "W" && map.kind === "indoor") ch = "V"; else if (ch === "W" && map.kind === "temple") ch = "U"; ctx.drawImage(tileCanvas(ch, x, y, frame), x * T - cx, y * T - cy, T, T); }
  // entities, back to front
  const ents = visibleNpcs(g).map((n) => ({ y: n.y, n }));
  ents.push({ y: ry, p: true });
  ents.sort((p, q) => p.y - q.y);
  for (const e of ents) {
    if (e.p) {
      const stepF = a ? (Math.floor(((performance.now() - a.t0) / a.ms) * 2) % 2 ? 1 : 2) : 0;
      const sx = rx * T - cx, sy = ry * T - cy;
      shadow(ctx, sx + 16, sy + 30);
      ctx.drawImage(personCanvas(PLAYER_LOOK, g.dir, stepF), sx, sy - 6, T, 36);
      if (map.rows[g.y][g.x] === "G" && !a || (a && map.rows[g.y][g.x] === "G")) ctx.drawImage(tileCanvas("G", g.x, g.y, frame), 0, 8, 16, 8, sx, sy + 20, T, 16);
    } else drawNpc(ctx, e.n, cx, cy, t);
  }
  // light mist over outdoor maps
  if (map.kind === "town" || map.kind === "route") {
    ctx.fillStyle = "#ffffff12";
    for (let i = 0; i < 5; i++) { const x = ((t * 14 + i * 150) % (W + 260)) - 130, y = 30 + i * 64 + Math.sin(t * 0.4 + i) * 10; ctx.beginPath(); ctx.ellipse(x, y, 130, 20, 0, 0, 7); ctx.fill(); }
  }
  if (map.kind === "temple") { const gr = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 300); gr.addColorStop(0, "#00000000"); gr.addColorStop(1, "#1a0c3a99"); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
  // exclamation
  if (OW.emote) { const n = OW.emote; ctx.fillStyle = "#fff"; ctx.fillRect(n.x * T - cx + 10, n.y * T - cy - 24, 12, 18); ctx.fillStyle = "#c8402e"; ctx.fillRect(n.x * T - cx + 13, n.y * T - cy - 21, 6, 9); ctx.fillRect(n.x * T - cx + 13, n.y * T - cy - 9, 6, 4); }
  // map banner
  if (R.banner) {
    const k = (performance.now() - R.banner.t0) / 2400;
    if (k > 1) R.banner = null;
    else { const slide = Math.min(1, k * 8, (1 - k) * 8); const y = -40 + 52 * slide; panel(ctx, 12, y, 190, 34); text(ctx, R.banner.text, 24, y + 23, { size: 16, shadow: false }); }
  }
}

function shadow(ctx, x, y) { ctx.fillStyle = "#00000033"; ctx.beginPath(); ctx.ellipse(x, y, 10, 4, 0, 0, 7); ctx.fill(); }

function drawNpc(ctx, n, cx, cy, t) {
  const sx = n.x * T - cx, sy = n.y * T - cy;
  if (sx < -T || sx > W || sy < -T * 2 || sy > H) return;
  if (n.kind === "ball") { const col = TYPES[SPECIES[n.sp].types[0]].color; shadow(ctx, sx + 16, sy + 28); ctx.drawImage(ballCanvas(col), sx, sy + Math.sin(t * 3 + n.x) * 1.5, T, T); return; }
  if (n.kind === "item") { shadow(ctx, sx + 16, sy + 28); ctx.drawImage(itemCanvas(), sx, sy + 2, T, T); return; }
  if (n.kind === "legend") {
    const p = 0.5 + 0.5 * Math.sin(t * 2);
    const gr = ctx.createRadialGradient(sx + 16, sy + 12, 4, sx + 16, sy + 12, 46); gr.addColorStop(0, `rgba(255,240,170,${0.6 + p * 0.3})`); gr.addColorStop(1, "rgba(255,240,170,0)");
    ctx.fillStyle = gr; ctx.fillRect(sx - 40, sy - 40, 112, 112);
    ctx.drawImage(creatureCanvas("vanlong"), sx - 8, sy - 20 + Math.sin(t * 2) * 3, 48, 48); return;
  }
  if (!n.look) return;
  shadow(ctx, sx + 16, sy + 30);
  ctx.drawImage(personCanvas(n.look, n.dir || "down", 0), sx, sy - 6, T, 36);
}

// Per-frame world update. Returns an event for main.js to run as an async flow.
export function updateWorld(g, rng) {
  if (R.locked) return null;
  const e = takeEdge();
  const now = performance.now();
  if (OW.anim) {
    if (now - OW.anim.t0 >= OW.anim.ms) { OW.anim = null; const p = OW.pending; OW.pending = null; if (p) return { k: "stepEvent", event: p }; }
    else return null;
  }
  if (e === "menu") return { k: "menu" };
  if (e === "a") return { k: "interact" };
  const dir = heldDir() || (e === "up" || e === "down" || e === "left" || e === "right" ? e : null);
  if (!dir) return null;
  const fx = g.x, fy = g.y;
  const r = tryMove(g, dir, rng);
  if (r.moved) { OW.anim = { fx, fy, t0: now, ms: MOVE_MS }; OW.pending = r.event || null; }
  else if (r.event) return { k: "stepEvent", event: r.event };
  else if (!r.turned && now - OW.lastBump > 260) { OW.lastBump = now; sfx("bump"); }
  return null;
}
