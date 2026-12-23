import { R, W, H, panel, text, bar, hpColor, say, choose, press, flushInput, tween, ease, drawMenu } from "./engine.js";
import { SPECIES, DEX_ORDER } from "../core/species.js";
import { MOVES } from "../core/moves.js";
import { TYPES } from "../core/types.js";
import { ITEMS, SHOP_STOCK } from "../core/items.js";
import { nameOf, isAlive, expForLevel } from "../core/monster.js";
import { useItemOutside, swapParty, buy, dexCounts, PARTY_MAX, boxDeposit, boxWithdraw, boxSwap, depositReason } from "../core/game.js";
import { BADGES, BADGE_IDS, badgeCount } from "../core/badges.js";
import { creatureCanvas } from "./creatures.js";
import { sfx } from "./audio.js";

export const SCREEN = { fn: null };           // a full-screen draw function layered over the world
function typeChip(ctx, id, x, y) { ctx.fillStyle = TYPES[id].color; ctx.fillRect(x, y, 44, 16); text(ctx, TYPES[id].name, x + 22, y + 12, { size: 11, align: "center", color: "#fff", shadow: false }); }
const statusLabel = (s) => (s === "burn" ? "BỎNG" : s === "para" ? "TÊ" : "");

function backdrop(ctx) {
  const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#3a2a60"); gr.addColorStop(1, "#1c1430"); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffffff0d";
  for (let i = 0; i < 10; i++) ctx.fillRect(((i * 97 + R.time * 12) % (W + 40)) - 40, 20 + i * 30, 40, 2);
}

// ---------- party ----------
export async function pickParty(g, o = {}) {
  const party = g.party;
  let cursor = Math.max(0, o.start ?? 0);
  const rowY = (i) => 44 + i * 44;
  SCREEN.fn = (ctx) => {
    backdrop(ctx);
    text(ctx, o.title || "Linh thú", 20, 30, { size: 18, color: "#f3d98a", shadow: "#00000088" });
    party.forEach((m, i) => {
      const y = rowY(i), sel = i === cursor;
      panel(ctx, 12, y, 456, 40, { fill: sel ? "#fff0b8" : isAlive(m) ? "#fbf3da" : "#e0d4d4", edge: sel ? "#e0483c" : "#c9a24a" });
      ctx.imageSmoothingEnabled = false; ctx.drawImage(creatureCanvas(m.sp), 18, y - 2, 44, 44);
      text(ctx, nameOf(m), 70, y + 18, { size: 16, shadow: false });
      text(ctx, `Lv ${m.level}`, 70, y + 34, { size: 12, color: "#6a4a8a", shadow: false });
      const p = m.hp / m.maxhp;
      bar(ctx, 230, y + 14, 150, 8, p, hpColor(p));
      text(ctx, `${m.hp}/${m.maxhp}`, 388, y + 24, { size: 13, shadow: false, color: "#4a3a5a" });
      if (m.status) { ctx.fillStyle = m.status === "burn" ? "#e0603c" : "#e8c030"; ctx.fillRect(160, y + 8, 40, 16); text(ctx, statusLabel(m.status), 180, y + 20, { size: 11, align: "center", color: "#fff", shadow: false }); }
      if (!isAlive(m)) text(ctx, "Kiệt sức", 160, y + 20, { size: 12, color: "#c8402e", shadow: false });
      if (o.battle && o.battle.party[o.battle.a] === m) text(ctx, "Đang chiến", 420, y + 34, { size: 11, align: "center", color: "#3a8a3a", shadow: false });
    });
    if (R.menu === null) text(ctx, "A: chọn   B: quay lại", W - 14, H - 10, { size: 12, align: "right", color: "#ffffff99", shadow: false });
  };
  flushInput();
  for (;;) {
    const k = await press();
    if (k === "up") { cursor = (cursor - 1 + party.length) % party.length; sfx("blip"); }
    else if (k === "down") { cursor = (cursor + 1) % party.length; sfx("blip"); }
    else if ((k === "b" || k === "menu") && !o.forced) { sfx("back"); SCREEN.fn = null; return -1; }
    else if (k === "a") {
      const m = party[cursor];
      if (o.battle) {
        if (o.item) { sfx("ok"); SCREEN.fn = null; return cursor; }
        if (!isAlive(m)) { await say(`${nameOf(m)} đã kiệt sức!`); continue; }
        if (o.battle.party[o.battle.a] === m && !o.forced) { await say(`${nameOf(m)} đang ở trên sân rồi!`); continue; }
        sfx("ok"); SCREEN.fn = null; return cursor;
      }
      if (o.pickItem) { SCREEN.fn = null; return cursor; }
      sfx("ok");
      const act = await choose(["Xem chi tiết", "Đổi chỗ", "Quay lại"], { x: 330, y: 200, w: 140, rowH: 26 });
      if (act === 0) { await summary(g, cursor); }
      else if (act === 1 && party.length > 1) {
        const to = await swapTarget(cursor);
        if (to >= 0) { swapParty(g, cursor, to); cursor = to; sfx("ok"); }
      }
    }
  }
  async function swapTarget(from) {
    let c = from === 0 ? 1 : 0;
    const prev = SCREEN.fn;
    SCREEN.fn = (ctx) => { prev(ctx); const y = rowY(c); ctx.strokeStyle = "#3a8a3a"; ctx.lineWidth = 3; ctx.strokeRect(10, y - 2, 460, 44); text(ctx, "Đổi với ai?", 240, 30, { size: 16, align: "center", color: "#9ad89a", shadow: "#00000088" }); };
    for (;;) { const k = await press(); if (k === "up") c = (c - 1 + party.length) % party.length; else if (k === "down") c = (c + 1) % party.length; else if (k === "b") { SCREEN.fn = prev; return -1; } else if (k === "a") { SCREEN.fn = prev; return c; } }
  }
}

async function summary(g, idx) {
  const prev = SCREEN.fn;
  let i = idx;
  const draw = (ctx) => {
    backdrop(ctx);
    const m = g.party[i], s = SPECIES[m.sp];
    panel(ctx, 12, 12, 200, 296, { fill: "#f6ecd0" });
    const gr = ctx.createLinearGradient(0, 24, 0, 220); gr.addColorStop(0, "#cfeaff"); gr.addColorStop(1, "#b8e0a0"); ctx.fillStyle = gr; ctx.fillRect(22, 22, 180, 180);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(creatureCanvas(m.sp), 22, 18, 180, 180);
    text(ctx, nameOf(m), 112, 226, { size: 20, align: "center", shadow: false });
    text(ctx, `Lv ${m.level}`, 112, 248, { size: 14, align: "center", color: "#6a4a8a", shadow: false });
    s.types.forEach((t, k) => typeChip(ctx, t, 112 - s.types.length * 24 + k * 48 + 2, 258));
    const nxt = expForLevel(m.level + 1) - m.exp;
    text(ctx, `Còn ${Math.max(0, nxt)} EXP để lên cấp`, 112, 292, { size: 11, align: "center", color: "#6a4a8a", shadow: false });
    panel(ctx, 220, 12, 248, 114);
    [["HP", `${m.hp}/${m.maxhp}`], ["Công", m.atk], ["Thủ", m.def], ["Tốc", m.spd]].forEach(([k, v], r) => { text(ctx, k, 238, 40 + r * 24, { size: 15, color: "#6a4a8a", shadow: false }); text(ctx, String(v), 450, 40 + r * 24, { size: 16, align: "right", shadow: false }); });
    panel(ctx, 220, 132, 248, 108);
    m.moves.forEach((mv, r) => { const d = MOVES[mv.id]; typeChip(ctx, d.type, 232, 144 + r * 24); text(ctx, d.name, 284, 157 + r * 24, { size: 15, shadow: false }); text(ctx, `${mv.pp}/${d.pp}`, 456, 157 + r * 24, { size: 12, align: "right", color: "#6a4a8a", shadow: false }); });
    panel(ctx, 220, 246, 248, 62);
    const lines = wrapText(ctx, s.dex, 224);
    lines.slice(0, 3).forEach((ln, r) => text(ctx, ln, 232, 266 + r * 16, { size: 12, color: "#4a3a5a", shadow: false }));
  };
  SCREEN.fn = draw;
  for (;;) {
    const k = await press();
    if (k === "b" || k === "a" || k === "menu") break;
    if (k === "up" || k === "left") { i = (i - 1 + g.party.length) % g.party.length; sfx("blip"); }
    if (k === "down" || k === "right") { i = (i + 1) % g.party.length; sfx("blip"); }
  }
  SCREEN.fn = prev;
}
function wrapText(ctx, str, maxW) {
  ctx.font = "bold 12px 'Segoe UI',sans-serif";
  const out = []; let cur = "";
  for (const w of str.split(" ")) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur);
  return out;
}

// ---------- bag ----------
export async function bagMenu(g) {
  for (;;) {
    const ids = Object.keys(ITEMS).filter((id) => (g.bag[id] || 0) > 0);
    if (!ids.length) { await say("Túi của bạn đang trống."); return; }
    const i = await choose(ids.map((id) => ({ label: ITEMS[id].name, right: `x${g.bag[id]}` })), {
      x: 180, y: 16, w: 292, rowH: 26, title: `Túi  ·  ${g.money} đồng`, h: Math.min(280, ids.length * 26 + 44),
      draw(ctx) { const it = ITEMS[ids[R.menu.cursor]]; if (it) { panel(ctx, 12, 190, 456, 52); text(ctx, it.info, 28, 222, { size: 15, shadow: false }); } },
    });
    if (i < 0) return;
    const id = ids[i], def = ITEMS[id];
    if (def.kind === "jar") { await say("Bình Linh chỉ dùng được khi gặp linh thú hoang dã."); continue; }
    const t = await pickParty(g, { title: `Dùng ${def.name} cho ai?`, pickItem: true });
    if (t < 0) continue;
    const ok = useItemOutside(g, id, t);
    if (ok) { sfx("heal"); await say(`${nameOf(g.party[t])} đã hồi phục nhờ ${def.name}.`); } else await say("Không có tác dụng.");
  }
}

// ---------- dex ----------
export async function dexMenu(g) {
  let cur = 0;
  SCREEN.fn = (ctx) => {
    backdrop(ctx);
    const c = dexCounts(g);
    text(ctx, `Sổ Linh   Đã gặp ${c.seen}   Đã thu phục ${c.caught}/${c.total}`, 20, 28, { size: 16, color: "#f3d98a", shadow: "#00000088" });
    DEX_ORDER.forEach((id, i) => {
      const x = 14 + (i % 8) * 57, y = 40 + Math.floor(i / 8) * 58, seen = g.seen.includes(id), caught = g.caught.includes(id);
      panel(ctx, x, y, 54, 54, { fill: i === cur ? "#fff0b8" : "#fbf3da", edge: i === cur ? "#e0483c" : "#c9a24a" });
      ctx.imageSmoothingEnabled = false;
      if (seen) ctx.drawImage(creatureCanvas(id), x + 3, y + 3, 48, 48);
      else { ctx.globalAlpha = 0.5; ctx.filter = "brightness(0)"; ctx.drawImage(creatureCanvas(id), x + 3, y + 3, 48, 48); ctx.filter = "none"; ctx.globalAlpha = 1; }
      if (caught) { ctx.fillStyle = "#e0483c"; ctx.beginPath(); ctx.arc(x + 46, y + 8, 4, 0, 7); ctx.fill(); }
    });
    const id = DEX_ORDER[cur], s = SPECIES[id], seen = g.seen.includes(id);
    panel(ctx, 12, 212, 456, 98);
    text(ctx, `${String(cur + 1).padStart(2, "0")}  ${seen ? s.name : "???"}`, 28, 238, { size: 18, shadow: false });
    if (seen) { s.types.forEach((t, k) => typeChip(ctx, t, 380 + k * 0 - (s.types.length - 1) * 0 - k * 0 + (k ? 0 : 0) - (s.types.length - 1 - k) * 0 - 0, 222 + k * 20)); wrapText(ctx, s.dex, 340).slice(0, 3).forEach((ln, r) => text(ctx, ln, 28, 262 + r * 16, { size: 12, color: "#4a3a5a", shadow: false })); }
    else text(ctx, "Chưa gặp loài này.", 28, 262, { size: 13, color: "#8a7a9a", shadow: false });
  };
  for (;;) {
    const k = await press();
    if (k === "b" || k === "menu") break;
    if (k === "left") cur = (cur + DEX_ORDER.length - 1) % DEX_ORDER.length;
    if (k === "right") cur = (cur + 1) % DEX_ORDER.length;
    if (k === "up") cur = (cur + DEX_ORDER.length - 8) % DEX_ORDER.length;
    if (k === "down") cur = (cur + 8) % DEX_ORDER.length;
    sfx("blip");
  }
  SCREEN.fn = null;
}

// ---------- shop ----------
export async function shopMenu(g) {
  await say("Chào mừng! Cậu cần gì nào?");
  for (;;) {
    const items = SHOP_STOCK.map((id) => ({ label: ITEMS[id].name, right: `${ITEMS[id].price}đ` }));
    items.push("Thôi, cảm ơn");
    const i = await choose(items, {
      x: 160, y: 12, w: 312, rowH: 26, title: `Tiền: ${g.money} đồng`, h: items.length * 26 + 44,
      draw(ctx) { const id = SHOP_STOCK[R.menu.cursor]; if (id) { panel(ctx, 12, 190, 456, 48); text(ctx, `${ITEMS[id].info}  (đang có ${g.bag[id] || 0})`, 28, 220, { size: 14, shadow: false }); } },
    });
    if (i < 0 || i >= SHOP_STOCK.length) { await say("Hẹn gặp lại!"); return; }
    const id = SHOP_STOCK[i];
    if (g.money < ITEMS[id].price) { sfx("bump"); await say("Cậu chưa đủ tiền rồi."); continue; }
    buy(g, id, 1); sfx("buy");
    await say(`Cảm ơn! ${ITEMS[id].name} đã vào túi.`, { auto: 600 });
  }
}

// ---------- badges ----------
// Each badge is a shape drawn by code, in its element's colour. Unearned ones stay as
// a dark outline, the same promise the Sổ Linh silhouettes make.
export function drawBadge(ctx, id, cx, cy, r, earned) {
  const b = BADGES[id], col = earned ? TYPES[b.type].color : "#2a2040";
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = col;
  ctx.strokeStyle = earned ? "#ffe27a" : "#4a3a68";
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (b.shape === "hex") {
    for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i - Math.PI / 2; ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath();
  } else if (b.shape === "drop") {
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.25, -r * 0.6, r * 0.7, -r * 0.15, r * 0.7, r * 0.3);
    ctx.arc(0, r * 0.3, r * 0.7, 0, Math.PI);
    ctx.bezierCurveTo(-r * 0.7, -r * 0.15, -r * 0.25, -r * 0.6, 0, -r);
  } else if (b.shape === "swirl") {
    ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
  } else {
    ctx.arc(-r * 0.45, r * 0.12, r * 0.5, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(-r * 0.05, -r * 0.3, r * 0.58, Math.PI, Math.PI * 1.9);
    ctx.arc(r * 0.5, r * 0.05, r * 0.45, Math.PI * 1.4, Math.PI * 0.5);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();
  if (b.shape === "swirl") {
    // The wind is a spiral cut into a round medallion, legible down to hall-of-fame size.
    ctx.strokeStyle = earned ? "#ffffff" : "#4a3a68";
    ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) { const t = i / 48, a = t * Math.PI * 3.5, d = r * (0.08 + 0.6 * t); ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * d, Math.sin(a) * d); }
    ctx.stroke();
  }
  if (earned) { ctx.globalAlpha = 0.5; ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(-r * 0.28, -r * 0.4, r * 0.3, r * 0.17, -0.5, 0, 7); ctx.fill(); }
  ctx.restore();
}

export async function badgeMenu(g) {
  let cur = 0;
  SCREEN.fn = (ctx) => {
    backdrop(ctx);
    text(ctx, `Huy hiệu   ${badgeCount(g)}/${BADGE_IDS.length}`, 20, 30, { size: 18, color: "#f3d98a", shadow: "#00000088" });
    BADGE_IDS.forEach((id, i) => {
      const x = W / 2 + (i - (BADGE_IDS.length - 1) / 2) * 108, y = 120, earned = (g.badges || []).includes(id), sel = i === cur;
      if (sel) { ctx.fillStyle = "#ffffff14"; ctx.fillRect(x - 46, y - 62, 92, 128); }
      if (earned) { ctx.save(); ctx.shadowColor = TYPES[BADGES[id].type].color; ctx.shadowBlur = 14 + Math.sin(R.time * 3 + i) * 5; }
      drawBadge(ctx, id, x, y, 34, earned);
      if (earned) ctx.restore();
      text(ctx, earned ? BADGES[id].name.replace("Huy hiệu ", "") : "???", x, y + 56, { size: 13, align: "center", color: earned ? "#ffe27a" : "#8a7a9a", shadow: "#00000088" });
    });
    const b = BADGES[BADGE_IDS[cur]], earned = (g.badges || []).includes(b.id);
    panel(ctx, 12, 206, 456, 102);
    text(ctx, earned ? b.name : b.trial, 28, 234, { size: 18, shadow: false });
    text(ctx, earned ? `${b.giver} · ${b.where}` : `Chưa đạt · ${b.where}`, 456, 234, { size: 13, align: "right", color: "#6a4a8a", shadow: false });
    wrapText(ctx, earned ? b.info : `Vượt qua ${b.trial} của ${b.giver} để nhận huy hiệu này.`, 430)
      .slice(0, 3).forEach((ln, r) => text(ctx, ln, 28, 262 + r * 16, { size: 13, color: "#4a3a5a", shadow: false }));
  };
  flushInput();
  for (;;) {
    const k = await press();
    if (k === "b" || k === "menu" || k === "a") break;
    if (k === "left") { cur = (cur + BADGE_IDS.length - 1) % BADGE_IDS.length; sfx("blip"); }
    if (k === "right") { cur = (cur + 1) % BADGE_IDS.length; sfx("blip"); }
  }
  sfx("back");
  SCREEN.fn = null;
}

// ---------- hall of fame ----------
// Draws a stored entry, not the live party: the team that won, as it was on the day.
export function drawHallEntry(ctx, e, o = {}) {
  const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#2a1850"); gr.addColorStop(1, "#7a4a8a");
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(R.time * 2 + i)})`; ctx.fillRect((i * 97) % W, (i * 53 + R.time * 10) % H, 2, 2); }
  text(ctx, o.title || "Sảnh Danh Vọng", W / 2, 40, { size: 28, align: "center", color: "#ffe27a", shadow: "#00000099" });
  text(ctx, `Lần thứ ${e.no}  ·  ${e.date}`, W / 2, 64, { size: 14, align: "center", color: "#fff", shadow: "#00000099" });
  const n = Math.max(1, e.party.length), slotW = Math.min(74, 440 / n), left = W / 2 - (n * slotW) / 2;
  e.party.forEach((m, i) => {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(creatureCanvas(m.sp), left + i * slotW + (slotW - 72) / 2, 96 + Math.sin(R.time * 2 + i) * 3, 72, 72);
    text(ctx, SPECIES[m.sp].name, left + i * slotW + slotW / 2, 180, { size: 11, align: "center", color: "#fff", shadow: "#00000099" });
    text(ctx, `Lv ${m.level}`, left + i * slotW + slotW / 2, 194, { size: 12, align: "center", color: "#ffe27a", shadow: "#00000099" });
  });
  (e.badges || []).forEach((id, i) => drawBadge(ctx, id, W / 2 - ((e.badges.length - 1) * 34) / 2 + i * 34, 224, 13, true));
  text(ctx, `Sổ Linh: ${e.caught} thu phục  ·  ${e.steps} bước chân`, W / 2, 262, { size: 15, align: "center", color: "#d8c8ff", shadow: "#00000099" });
  if (o.hint) text(ctx, o.hint, W / 2, 294, { size: 13, align: "center", color: "#ffffffaa", shadow: false });
}

export async function hallMenu(g) {
  if (!g.hall || !g.hall.length) { await say("Sảnh Danh Vọng vẫn còn trống."); return; }
  let i = g.hall.length - 1;
  SCREEN.fn = (ctx) => drawHallEntry(ctx, g.hall[i], { hint: g.hall.length > 1 ? "← → xem lần khác   ·   B: quay lại" : "B: quay lại" });
  flushInput();
  for (;;) {
    const k = await press();
    if (k === "b" || k === "menu" || k === "a") break;
    if (k === "left") { i = (i + g.hall.length - 1) % g.hall.length; sfx("blip"); }
    if (k === "right") { i = (i + 1) % g.hall.length; sfx("blip"); }
  }
  sfx("back");
  SCREEN.fn = null;
}

// ---------- kho linh thú (the box) ----------
// Two columns, one cursor. Pick up on one side, put down on the other.
export async function boxMenu(g) {
  let side = 0, pi = 0, bi = 0, held = null;   // held: {from:"party"|"box", i}
  const rowY = (i) => 60 + i * 38;
  const clamp = () => { pi = Math.min(pi, Math.max(0, g.party.length - 1)); bi = Math.min(bi, Math.max(0, g.box.length - 1)); };
  const slot = (ctx, x, y, m, sel, lit) => {
    panel(ctx, x, y, 210, 34, { fill: sel ? "#fff0b8" : m && !isAlive(m) ? "#e0d4d4" : "#fbf3da", edge: lit ? "#3a8a3a" : sel ? "#e0483c" : "#c9a24a" });
    if (!m) { text(ctx, "— trống —", x + 105, y + 22, { size: 13, align: "center", color: "#a09ab0", shadow: false }); return; }
    ctx.imageSmoothingEnabled = false; ctx.drawImage(creatureCanvas(m.sp), x + 7, y + 1, 32, 32);
    text(ctx, nameOf(m), x + 44, y + 16, { size: 14, shadow: false });
    text(ctx, `Lv ${m.level}`, x + 44, y + 29, { size: 11, color: "#6a4a8a", shadow: false });
    const p = m.hp / m.maxhp;
    bar(ctx, x + 142, y + 9, 58, 7, p, hpColor(p));
    if (!isAlive(m)) text(ctx, "Kiệt sức", x + 171, y + 29, { size: 10, align: "center", color: "#c8402e", shadow: false });
  };
  SCREEN.fn = (ctx) => {
    backdrop(ctx);
    text(ctx, "Kho Linh Thú", 20, 30, { size: 18, color: "#f3d98a", shadow: "#00000088" });
    text(ctx, `Đội ${g.party.length}/${PARTY_MAX}   ·   Kho ${g.box.length}`, 460, 30, { size: 13, align: "right", color: "#d8c8ff", shadow: "#00000088" });
    text(ctx, "ĐỘI HÌNH", 18, 50, { size: 12, color: "#9ad89a", shadow: "#00000088" });
    text(ctx, "TRONG KHO", 252, 50, { size: 12, color: "#9ad89a", shadow: "#00000088" });
    for (let i = 0; i < PARTY_MAX; i++) slot(ctx, 12, rowY(i), g.party[i], side === 0 && i === pi, held && held.from === "party" && held.i === i);
    const top = Math.max(0, Math.min(bi - 2, g.box.length - PARTY_MAX));
    for (let r = 0; r < PARTY_MAX; r++) { const i = top + r; slot(ctx, 246, rowY(r), g.box[i], side === 1 && i === bi, held && held.from === "box" && held.i === i); }
    if (g.box.length > PARTY_MAX) text(ctx, `${bi + 1}/${g.box.length}`, 460, 52, { size: 11, align: "right", color: "#ffffff99", shadow: false });
    const hint = held ? "A: đặt vào đây   ·   B: thôi cầm" : "A: cầm lên   ·   ← →: đổi cột   ·   B: quay lại";
    text(ctx, hint, W / 2, H - 8, { size: 12, align: "center", color: "#ffffff99", shadow: false });
  };
  flushInput();
  for (;;) {
    clamp();
    const k = await press();
    if (k === "b" || k === "menu") { if (held) { held = null; sfx("back"); continue; } sfx("back"); break; }
    if (k === "left") { side = 0; sfx("blip"); }
    else if (k === "right") { side = 1; sfx("blip"); }
    else if (k === "up") { if (side === 0) pi = (pi + PARTY_MAX - 1) % PARTY_MAX; else if (g.box.length) bi = (bi + g.box.length - 1) % g.box.length; sfx("blip"); }
    else if (k === "down") { if (side === 0) pi = (pi + 1) % PARTY_MAX; else if (g.box.length) bi = (bi + 1) % g.box.length; sfx("blip"); }
    else if (k === "a") {
      const here = side === 0 ? { from: "party", i: pi, m: g.party[pi] } : { from: "box", i: bi, m: g.box[bi] };
      if (!held) {
        if (!here.m) { sfx("bump"); continue; }
        held = { from: here.from, i: here.i }; sfx("ok"); continue;
      }
      let ok = false;
      if (held.from === "party" && here.from === "box") ok = here.m ? boxSwap(g, held.i, here.i) : boxDeposit(g, held.i);
      else if (held.from === "box" && here.from === "party") ok = here.m ? boxSwap(g, here.i, held.i) : boxWithdraw(g, held.i);
      else if (held.from === "party" && here.from === "party") { if (held.i !== here.i) { swapParty(g, held.i, here.i); ok = true; } }
      else if (held.from === "box" && here.from === "box") { if (held.i !== here.i) { const t = g.box[held.i]; g.box[held.i] = g.box[here.i]; g.box[here.i] = t; ok = true; } }
      if (ok) { held = null; sfx("ok"); continue; }
      sfx("bump");
      const why = held.from === "party" ? depositReason(g, held.i) : null;
      await say(why === "last" ? "Đây là linh thú duy nhất của bạn. Không thể gửi đi."
        : why === "faint" ? "Những bạn còn lại đều đã kiệt sức. Giữ lại bạn này đã."
        : "Không đổi được chỗ này.");
      held = null;
    }
  }
  SCREEN.fn = null;
}
