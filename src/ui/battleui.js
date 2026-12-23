import { R, W, H, panel, text, bar, hpColor, say, choose, press, flushInput, tween, ease, sleep, burst, drawMenu, FONT } from "./engine.js";
import { calm } from "./engine.js";
import { createBattle, act, activePlayer, activeFoe } from "../core/battle.js";
import { SPECIES } from "../core/species.js";
import { MOVES } from "../core/moves.js";
import { TYPES } from "../core/types.js";
import { ITEMS } from "../core/items.js";
import { expForLevel, isAlive, nameOf } from "../core/monster.js";
import { catchMon, finishBattle } from "../core/game.js";
import { creatureCanvas, creatureBack } from "./creatures.js";
import { personCanvas } from "./people.js";
import { makeCanvas, px } from "./pixel.js";
import { sfx, play as playMusic } from "./audio.js";

const SPR = 48;
export const V = { on: false };

function jarCanvas(kind) {
  const [cv, x] = makeCanvas(16, 16);
  const body = kind === "jar2" ? "#d8e0f0" : "#e8c060";
  x.fillStyle = "#1c1428"; x.beginPath(); x.arc(8, 8, 7, 0, 7); x.fill();
  x.fillStyle = body; x.beginPath(); x.arc(8, 8, 6, 0, 7); x.fill();
  x.fillStyle = "#c8402e"; x.fillRect(3, 6, 10, 3); x.fillStyle = "#1c1428"; x.fillRect(7, 5, 2, 5); x.fillStyle = "#fff"; x.fillRect(5, 3, 2, 2);
  return cv;
}

function bgKind(g) { const k = R.g && R.g.map ? ({ den: "temple", tram: "indoor", shop: "indoor", nha: "indoor", lab: "indoor" })[R.g.map] : null; return k || "day"; }

function drawBg(ctx, kind, t) {
  if (kind === "temple") {
    const gr = ctx.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, "#2a1850"); gr.addColorStop(1, "#7a4a8a"); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, 160);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = "#b83a30"; ctx.fillRect(30 + i * 130, 20, 22, 150); ctx.fillStyle = "#ffd84a"; ctx.fillRect(28 + i * 130, 20, 26, 6); ctx.fillRect(28 + i * 130, 160, 26, 8); }
    ctx.fillStyle = "#a8a0c0"; ctx.fillRect(0, 168, W, H - 168); ctx.fillStyle = "#8a84a4"; for (let x = 0; x < W; x += 48) ctx.fillRect(x, 168, 2, H - 168); for (let y = 168; y < H; y += 26) ctx.fillRect(0, y, W, 2);
  } else if (kind === "indoor") {
    ctx.fillStyle = "#f0e2c0"; ctx.fillRect(0, 0, W, 150); ctx.fillStyle = "#8a5a34"; ctx.fillRect(0, 146, W, 6);
    ctx.fillStyle = "#d8b080"; ctx.fillRect(0, 152, W, H - 152); ctx.fillStyle = "#b88c5c"; for (let y = 160; y < H; y += 22) ctx.fillRect(0, y, W, 2);
  } else {
    const gr = ctx.createLinearGradient(0, 0, 0, 140); gr.addColorStop(0, "#8fd0ff"); gr.addColorStop(1, "#e8f6d8"); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, 140);
    ctx.fillStyle = "#a8d890"; for (const [cx, r] of [[60, 70], [190, 90], [330, 80], [450, 100]]) { ctx.beginPath(); ctx.ellipse(cx, 140, r * 1.4, r * 0.6, 0, Math.PI, 0); ctx.fill(); }
    ctx.fillStyle = "#6cc058"; for (const [cx, r] of [[20, 60], [140, 70], [270, 60], [400, 75]]) { ctx.beginPath(); ctx.ellipse(cx, 150, r * 1.3, r * 0.5, 0, Math.PI, 0); ctx.fill(); }
    const g2 = ctx.createLinearGradient(0, 140, 0, H); g2.addColorStop(0, "#74c85e"); g2.addColorStop(1, "#4c9a40"); ctx.fillStyle = g2; ctx.fillRect(0, 140, W, H - 140);
    ctx.fillStyle = "#ffffff1f"; for (let i = 0; i < 6; i++) { const x = ((t * 8 + i * 110) % (W + 160)) - 80; ctx.beginPath(); ctx.ellipse(x, 110 + (i % 3) * 14, 70, 9, 0, 0, 7); ctx.fill(); }
  }
}

function platform(ctx, cx, cy, rx, ry, kind) {
  const top = kind === "temple" ? "#c8c0dc" : kind === "indoor" ? "#e8c890" : "#86d06a", side = kind === "temple" ? "#7a7298" : kind === "indoor" ? "#a07a4a" : "#3e8a3a";
  ctx.fillStyle = side; ctx.beginPath(); ctx.ellipse(cx, cy + 6, rx, ry, 0, 0, 7); ctx.fill();
  ctx.fillStyle = top; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffffff30"; ctx.beginPath(); ctx.ellipse(cx - rx * 0.2, cy - ry * 0.3, rx * 0.6, ry * 0.4, 0, 0, 7); ctx.fill();
}

function drawMon(ctx, cv, cx, bottom, scale, st) {
  if (!cv || st.hidden) return;
  const w = SPR * scale, h = SPR * scale;
  const bob = Math.sin(R.time * 2.2 + (st.phase || 0)) * 1.5;
  ctx.save();
  ctx.globalAlpha = st.alpha ?? 1;
  const x = cx - w / 2 + (st.dx || 0) + (R.shake && !calm() ? (Math.random() - 0.5) * 6 : 0), y = bottom - h + (st.dy || 0) + bob + (st.sink || 0) * h;
  if (st.sink) { ctx.beginPath(); ctx.rect(0, 0, W, bottom + 4); ctx.clip(); }
  if (st.blink && Math.floor(R.time * 24) % 2) ctx.globalAlpha = 0.15;
  ctx.imageSmoothingEnabled = false;
  const sc = st.scale ?? 1;
  ctx.translate(cx + (st.dx || 0), bottom - (st.sink ? -st.sink * h : 0));
  ctx.scale(sc, sc);
  ctx.drawImage(cv, -w / 2, -h + bob, w, h);
  if (st.tint) { ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = st.tint; ctx.globalAlpha = (st.tintA ?? 0.6); ctx.fillRect(-w / 2, -h, w, h); }
  ctx.restore();
}

function infoBox(ctx, x, y, w, m, hp, max, status, o = {}) {
  panel(ctx, x, y, w, o.exp !== undefined ? 66 : 54, { fill: "#fff6dc" });
  text(ctx, nameOf(m), x + 14, y + 24, { size: 17, shadow: false });
  text(ctx, `Lv ${o.level ?? m.level}`, x + w - 14, y + 24, { size: 14, align: "right", color: "#6a4a8a", shadow: false });
  if (status) { const lab = status === "burn" ? "BỎNG" : "TÊ"; ctx.fillStyle = status === "burn" ? "#e0603c" : "#e8c030"; ctx.fillRect(x + 14, y + 31, 34, 14); text(ctx, lab, x + 31, y + 42, { size: 12, align: "center", color: "#fff", shadow: false }); }
  const p = max ? hp / max : 0, bx = x + (status ? 54 : 14);
  text(ctx, "HP", bx, y + 42, { size: 12, color: "#c8402e", shadow: false });
  bar(ctx, bx + 20, y + 33, w - (bx - x) - 34, 8, p, hpColor(p));
  if (o.exp !== undefined) {
    text(ctx, `${Math.ceil(hp)}/${max}`, x + w - 14, y + 54, { size: 12, align: "right", color: "#4a3a5a", shadow: false });
    bar(ctx, x + 14, y + 58, w - 28, 4, o.exp, "#4a90e0");
  }
}

export function drawBattle(ctx) {
  const v = V, t = R.time, kind = v.kind;
  drawBg(ctx, kind, t);
  platform(ctx, 352, 128, 92, 17, kind);
  platform(ctx, 118, 232, 112, 22, kind);
  // foe
  if (v.foeTrainer && v.showTrainer) {
    const pc = personCanvas(v.foeTrainer, "down", 0);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(pc, 352 - 44 + (v.trainerDx || 0), 126 - 100, 88, 99);
  }
  if (v.foeCv) drawMon(ctx, v.foeCv, 352, 128, 3, v.foe);
  if (v.plyCv) drawMon(ctx, v.plyCv, 118, 238, 4, v.ply);
  // jar
  if (v.jar) { ctx.save(); ctx.translate(v.jar.x, v.jar.y); ctx.rotate(v.jar.rot || 0); ctx.scale(v.jar.s || 3, v.jar.s || 3); ctx.imageSmoothingEnabled = false; ctx.drawImage(v.jar.cv, -8, -8); ctx.restore(); }
  if (v.showInfo) {
    infoBox(ctx, 10, 12, 210, v.fm, v.fHp, v.fMax, v.fStatus, { level: v.fLevel });
    infoBox(ctx, 252, 164, 220, v.pm, v.pHp, v.pMax, v.pStatus, { exp: v.pExp, level: v.pLevel });
  }
}

const expPct = (m) => { const a = expForLevel(m.level), b = expForLevel(m.level + 1); return Math.max(0, Math.min(1, (m.exp - a) / (b - a))); };

function setPlayer(b, idx = b.a, hpFrom = null) {
  const m = b.party[idx];
  V.pm = m; V.plyCv = creatureBack(m.sp); V.pHp = hpFrom ?? m.hp; V.pMax = m.maxhp; V.pStatus = m.status; V.pLevel = m.level; V.pExp = expPct(m);
  V.ply = { phase: 1, alpha: 1 };
}
function setFoe(b, hp = null, status = undefined) {
  const m = b.foes[b.f];
  V.fm = m; V.foeCv = creatureCanvas(m.sp); V.fHp = hp ?? m.hp; V.fMax = m.maxhp; V.fStatus = status === undefined ? m.status : status; V.fLevel = m.level;
  V.foe = { phase: 0, alpha: 1 };
}

const TYPE_FX = { hoa: "#ff8a3c", thuy: "#58b0ff", moc: "#6cd060", loi: "#ffe040", tho: "#b08a55", phong: "#c8e8ff", thuong: "#ffffff" };
async function animateMove(ev) {
  const att = ev.side === "p" ? V.ply : V.foe, tgt = ev.side === "p" ? V.foe : V.ply;
  const dir = ev.side === "p" ? 1 : -1;
  const from = ev.side === "p" ? [150, 190] : [350, 90], to = ev.side === "p" ? [350, 90] : [150, 190];
  const col = TYPE_FX[ev.type] || "#fff";
  sfx(ev.power ? "blip" : "stat");
  if (!ev.power) { await tween(260, (t) => { att.tint = col; att.tintA = Math.sin(t * Math.PI) * 0.6; }); att.tint = null; return; }
  await tween(130, (t) => { att.dx = dir * 34 * ease(t); att.dy = -dir * 10 * ease(t); });
  if (ev.type !== "thuong") {
    const n = 9;
    await tween(240, (t) => { const x = from[0] + (to[0] - from[0]) * t, y = from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * 30; burst(x, y, col, 1, 30, 0.4, 5); if (Math.random() < 0.5) burst(x, y, "#fff", 1, 20, 0.3, 3); });
    burst(to[0], to[1], col, 26, 160, 0.55, 5);
  } else burst(to[0], to[1], "#ffffff", 14, 130, 0.35, 4);
  tgt.blink = true; R.shake = 1;
  await tween(150, (t) => { att.dx = dir * 34 * (1 - ease(t)); att.dy = -dir * 10 * (1 - ease(t)); });
  att.dx = 0; att.dy = 0;
  await sleep(220); tgt.blink = false; R.shake = 0;
}

async function tweenHp(side, to, max) {
  const key = side === "p" ? "pHp" : "fHp", from = V[key];
  if (side === "p") V.pMax = max; else V.fMax = max;
  await tween(Math.min(700, 250 + Math.abs(to - from) / Math.max(1, max) * 700), (t) => { V[key] = from + (to - from) * ease(t); });
  V[key] = to;
}

async function playEvents(b, events, hooks) {
  for (const ev of events) {
    switch (ev.k) {
      case "msg": await say(ev.t, { auto: 650 }); break;
      case "anim": await animateMove(ev); break;
      case "hp":
        if (ev.dmg) sfx(ev.eff > 1 ? "super" : ev.eff < 1 ? "weak" : "hit");
        await tweenHp(ev.side, ev.hp, ev.max); if (ev.heal) sfx("heal");
        break;
      case "status": if (ev.side === "p") V.pStatus = ev.status; else V.fStatus = ev.status; sfx("stat"); break;
      case "stage": sfx(ev.to > 0 ? "stat" : "statdown"); await tween(200, (t) => { const s = ev.side === "p" ? V.ply : V.foe; s.tint = ev.to > 0 ? "#ffe9a0" : "#9a7ac8"; s.tintA = Math.sin(t * Math.PI) * 0.6; }); (ev.side === "p" ? V.ply : V.foe).tint = null; break;
      case "faint": { sfx("faint"); const s = ev.side === "p" ? V.ply : V.foe; await tween(700, (t) => { s.sink = ease(t); s.alpha = 1 - t * 0.6; }); s.hidden = true; break; }
      case "send": {
        sfx("warp");
        if (ev.side === "f") { setFoe(b, ev.hp, ev.status); V.fHp = ev.hp; V.fMax = ev.max; V.foe.scale = 0.1; await tween(350, (t) => { V.foe.scale = ease(t); }); V.foe.scale = 1; }
        else { setPlayer(b, ev.idx, ev.hp); V.pMax = ev.max; V.ply.scale = 0.1; await tween(350, (t) => { V.ply.scale = ease(t); }); V.ply.scale = 1; }
        break;
      }
      case "exp": {
        if (ev.idx === b.a || b.party[ev.idx] === V.pm) {
          const m = b.party[ev.idx];
          const startPct = V.pExp, lvUp = ev.level > ev.from;
          if (lvUp) { await tween(350, (t) => { V.pExp = startPct + (1 - startPct) * t; }); V.pLevel = ev.level; V.pMax = ev.max; V.pHp = ev.hp; V.pExp = 0; }
          const end = (ev.exp - expForLevel(ev.level)) / (expForLevel(ev.level + 1) - expForLevel(ev.level));
          await tween(450, (t) => { V.pExp = (lvUp ? 0 : startPct) + ((Math.max(0, end)) - (lvUp ? 0 : startPct)) * t; });
          V.pm = m;
        }
        break;
      }
      case "level": sfx("level"); await say(ev.msg, { auto: 900 }); break;
      case "learn": sfx("ok"); await say(ev.msg, { auto: 900 }); break;
      case "jar": await jarThrow(ev); break;
      case "needSwitch": break;
      case "end": break;
    }
  }
}

async function jarThrow(ev) {
  const cv = jarCanvas(ev.id);
  sfx("throw");
  V.jar = { x: 110, y: 200, s: 3, rot: 0, cv };
  await tween(450, (t) => { V.jar.x = 110 + (352 - 110) * t; V.jar.y = 200 + (100 - 200) * t - Math.sin(t * Math.PI) * 80; V.jar.rot = t * 12; });
  V.foe.tint = "#ff4a3a"; V.foe.tintA = 0.8;
  await tween(300, (t) => { V.foe.scale = 1 - ease(t); V.foe.tintA = 0.8; });
  V.foe.hidden = true; V.foe.tint = null;
  await tween(300, (t) => { V.jar.y = 100 + (118 - 100) * ease(t); V.jar.rot = 0; });
  for (let i = 0; i < ev.shakes; i++) { sfx("shake"); await sleep(350); await tween(250, (t) => { V.jar.rot = Math.sin(t * Math.PI * 2) * 0.5; }); V.jar.rot = 0; }
  await sleep(350);
  if (ev.caught) { sfx("caught"); burst(352, 108, "#ffe27a", 30, 150, 0.9, 5); burst(352, 108, "#ffffff", 14, 90, 0.7, 3); await sleep(600); }
  else { sfx("hit"); V.jar = null; V.foe.hidden = false; V.foe.scale = 0.1; await tween(300, (t) => { V.foe.scale = ease(t); }); V.foe.scale = 1; burst(352, 100, "#ffffff", 20, 120, 0.5, 4); }
}

// ---------- menus inside battle ----------
function battlePanelMenu(items, o = {}) {
  return choose(items, { x: 250, y: 244, w: 222, h: 68, cols: 2, rowH: 26, pad: 14, ...o });
}

async function chooseMove(b) {
  const m = activePlayer(b);
  const items = m.moves.map((mv) => ({ label: MOVES[mv.id].name, disabled: mv.pp <= 0 }));
  R.menu = null;
  const idx = await choose(items, {
    x: 8, y: 244, w: 300, h: 68, cols: 2, rowH: 26, pad: 14,
    draw(ctx) {
      panel(ctx, 312, 244, 160, 68);
      const cur = R.menu ? R.menu.cursor : 0, mv = m.moves[cur], def = mv && MOVES[mv.id];
      if (!def) return;
      text(ctx, `PP ${mv.pp}/${def.pp}`, 328, 270, { size: 15, shadow: false });
      ctx.fillStyle = TYPES[def.type].color; ctx.fillRect(328, 280, 58, 18); text(ctx, TYPES[def.type].name, 357, 294, { size: 12, align: "center", color: "#fff", shadow: false });
      text(ctx, def.power ? `Lực ${def.power}` : "Hỗ trợ", 394, 294, { size: 12, color: "#6a4a8a", shadow: false });
    },
  });
  return idx;
}

function bagItems(g) { return Object.keys(ITEMS).filter((id) => (g.bag[id] || 0) > 0); }

export async function runBattle(g, b, hooks) {
  const { pickParty } = hooks;
  V.on = true; V.b = b; V.kind = bgKind(g);
  V.showInfo = false; V.jar = null; V.showTrainer = false; V.trainerDx = 0;
  V.foeTrainer = b.trainer ? hooks.trainerLook : null;
  setPlayer(b); setFoe(b);
  V.ply.hidden = true; V.foe.hidden = !!b.trainer;
  R.scene = "battle";
  playMusic(hooks.music || "battle");
  await tween(350, (t) => { R.trans = 1 - t; });
  R.trans = 0;
  // intro
  if (b.trainer) {
    V.showTrainer = true;
    await tween(500, (t) => { V.trainerDx = (1 - ease(t)) * 220; });
    await say(`${b.trainer.name} muốn thách đấu!`, { auto: 900 });
    await tween(300, (t) => { V.trainerDx = ease(t) * 220; });
    V.showTrainer = false; V.foe.hidden = false; V.showInfo = true; V.foe.scale = 0.1;
    sfx("warp"); await tween(350, (t) => { V.foe.scale = ease(t); }); V.foe.scale = 1;
    await say(`${b.trainer.name} cho ${nameOf(activeFoe(b))} ra trận!`, { auto: 800 });
  } else {
    V.foe.hidden = false; V.foe.dx = 260;
    await tween(550, (t) => { V.foe.dx = (1 - ease(t)) * 260; });
    V.foe.dx = 0; V.showInfo = true;
    await say(`${nameOf(activeFoe(b))} hoang dã xuất hiện!`, { auto: 800 });
  }
  V.ply.hidden = false; V.ply.scale = 0.1; V.showInfo = true;
  sfx("warp"); await tween(350, (t) => { V.ply.scale = ease(t); }); V.ply.scale = 1;
  await say(`Lên đi, ${nameOf(activePlayer(b))}!`, { auto: 600 });

  const rng = hooks.rng;
  while (!b.over) {
    if (b.needSwitch) {
      let idx = -1;
      while (idx < 0) idx = await pickParty({ title: "Chọn linh thú tiếp theo", forced: true, battle: b });
      await playEvents(b, act(b, { k: "switchIn", idx }, rng, g.bag), hooks);
      continue;
    }
    const m = activePlayer(b);
    let action = null;
    while (!action) {
      R.menu = null;
      const label = `${nameOf(m)} sẽ làm gì?`;
      R.hint = label;
      const pick = await battlePanelMenu(["Chiến", "Túi", "Linh thú", "Chạy"], { cancel: false });
      R.hint = null;
      if (pick === 0) {
        if (!m.moves.some((x) => x.pp > 0)) { await say(`${nameOf(m)} đã hết sức dùng chiêu!`, { auto: 700 }); action = { k: "fight", idx: -1 }; break; }
        const mi = await chooseMove(b);
        if (mi >= 0) action = { k: "fight", idx: mi };
      } else if (pick === 1) {
        const ids = bagItems(g);
        if (!ids.length) { await say("Túi trống rỗng.", { auto: 600 }); continue; }
        const it = await choose(ids.map((id) => ({ label: ITEMS[id].name, right: `x${g.bag[id]}` })), { x: 232, y: 90, w: 240, rowH: 26, title: "Túi", h: ids.length * 26 + 44 });
        if (it < 0) continue;
        const id = ids[it], def = ITEMS[id];
        if (def.kind === "jar") { if (!b.wild) { await say("Không thể thu phục linh thú của người khác!", { auto: 800 }); continue; } action = { k: "item", id }; }
        else {
          const t = await pickParty({ title: `Dùng ${def.name} cho ai?`, battle: b, item: id });
          if (t < 0) continue;
          const mm = g.party[t];
          if (def.kind === "heal" && (mm.hp <= 0 || mm.hp >= mm.maxhp)) { await say("Không có tác dụng.", { auto: 600 }); continue; }
          if (def.kind === "cure" && !mm.status) { await say("Không có tác dụng.", { auto: 600 }); continue; }
          action = { k: "item", id, target: t };
        }
      } else if (pick === 2) {
        const t = await pickParty({ title: "Đổi linh thú", battle: b, forced: false });
        if (t >= 0 && t !== b.a) action = { k: "switch", idx: t };
      } else {
        action = { k: "run" };
      }
    }
    await playEvents(b, act(b, action, rng, g.bag), hooks);
  }
  // wrap-up
  const result = b.over;
  if (result === "win") { playMusic("win"); await sleep(200); }
  if (result === "caught") {
    const where = catchMon(g, V.fm);
    if (where === "box") await say(`${nameOf(V.fm)} được gửi về kho linh thú.`, { auto: 900 });
  }
  V.on = false; V.jar = null;
  return result;
}
