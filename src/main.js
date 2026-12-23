import { R, W, H, bindKeyboard, pushKey, feedWaiters, flushInput, press, say, choose, sleep, tween, ease, panel, text, updateFx, drawFx, drawMenu, drawDialog, burst, FONT } from "./ui/engine.js";
import * as audio from "./ui/audio.js";
import { drawWorld, updateWorld, OW } from "./ui/overworld.js";
import { drawBattle, runBattle, V } from "./ui/battleui.js";
import { SCREEN, pickParty, bagMenu, dexMenu, shopMenu, boxMenu, badgeMenu, hallMenu, drawBadge, drawHallEntry } from "./ui/menus.js";
import { creatureCanvas } from "./ui/creatures.js";
import * as G from "./core/game.js";
import { makeRng } from "./core/rng.js";
import { createMonster, canEvolve, evolve, nameOf, isAlive } from "./core/monster.js";
import { SPECIES } from "./core/species.js";
import { ITEMS } from "./core/items.js";
import { MAPS } from "./core/world.js";
import { BADGES, BADGE_IDS, badgeCount } from "./core/badges.js";
import { calm } from "./ui/engine.js";
import { drawTitle } from "./ui/title.js";

const SAVE_KEY = "linhthuky.save.v1";
const rng = makeRng((Date.now() ^ 0x9e3779b9) >>> 0);
let canvas, ctx;

const store = {
  read() { try { return G.deserialize(localStorage.getItem(SAVE_KEY) || ""); } catch { return null; } },
  write(g) { try { localStorage.setItem(SAVE_KEY, G.serialize(g)); return true; } catch { return false; } },
  clear() { try { localStorage.removeItem(SAVE_KEY); } catch {} },
};

function boot() {
  canvas = document.getElementById("screen");
  ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  R.ctx = ctx;
  bindKeyboard();
  bindPad();
  addEventListener("pointerdown", () => audio.unlock(), { once: false });
  addEventListener("keydown", () => audio.unlock());
  R.scene = "title";
  R.fade = 1;
  requestAnimationFrame(loop);
  titleFlow();
  window.__game = { R, G, V, store, OW, wild: (sp, lv) => runFlow({ k: "debugWild", sp, lv }), trainer: (id) => runFlow({ k: "debugTrainer", id }), pause: () => runFlow({ k: "menu" }), evo: (i) => runFlow({ k: "debugEvo", i }) };
}

function bindPad() {
  document.querySelectorAll("[data-key]").forEach((el) => {
    const k = el.dataset.key;
    const down = (e) => { e.preventDefault(); el.classList.add("on"); if (k === "mute") { toggleSound(); return; } pushKey(k, true); };
    const up = (e) => { e.preventDefault(); el.classList.remove("on"); if (k !== "mute") pushKey(k, false); };
    el.addEventListener("pointerdown", down); el.addEventListener("pointerup", up); el.addEventListener("pointerleave", up); el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  });
}
function toggleSound() { audio.unlock(); audio.setEnabled(!audio.isEnabled()); const el = document.querySelector('[data-key="mute"] span'); if (el) el.textContent = audio.isEnabled() ? "ÂM" : "TẮT"; }

// ---------- main loop ----------
let last = performance.now(), busy = false;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  R.time += dt; R.dt = dt;
  feedWaiters();
  updateFx(dt);
  if (R.scene === "world" && !R.locked && !busy) {
    const ev = updateWorld(R.g, rng);
    if (ev) runFlow(ev);
  }
  draw();
  requestAnimationFrame(loop);
}
async function runFlow(ev) {
  busy = true; R.locked = true;
  try { await handle(ev); } catch (err) { console.error(err); }
  R.locked = false; busy = false; flushInput();
}

function draw() {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#1c1428"; ctx.fillRect(0, 0, W, H);
  if (R.scene === "title") drawTitle(ctx, calm() ? { ...R, time: 0 } : R);
  else if (R.scene === "battle") drawBattle(ctx);
  else if (R.g) drawWorld(ctx);
  drawFx(ctx);
  if (R.scene === "battle" && R.hint && !R.dialog && !SCREEN.fn) { panel(ctx, 8, 244, 238, 68); text(ctx, R.hint, 24, 284, { size: 16, shadow: false }); }
  if (SCREEN.fn) SCREEN.fn(ctx);
  if (R.menu) drawMenu(ctx, R.menu);
  if (R.dialog) drawDialog(ctx, R.dialog);
  if (R.trans && calm()) { ctx.fillStyle = `rgba(28,20,40,${R.trans})`; ctx.fillRect(0, 0, W, H); }
  else if (R.trans) {
    ctx.fillStyle = "#1c1428";
    const n = 8, hh = H / n;
    for (let i = 0; i < n; i++) { const k = Math.max(0, Math.min(1, R.trans * 1.6 - i * 0.08)); const w = W * k; if (i % 2) ctx.fillRect(W - w, i * hh, w, hh + 1); else ctx.fillRect(0, i * hh, w, hh + 1); }
  }
  if (R.flash > 0 && !calm()) { ctx.fillStyle = `rgba(255,255,255,${R.flash})`; ctx.fillRect(0, 0, W, H); }
  if (R.fade > 0) { ctx.fillStyle = `rgba(28,20,40,${R.fade})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}

const fadeTo = (v, ms = 250) => { const a = R.fade; return tween(ms, (t) => { R.fade = a + (v - a) * t; }); };

// ---------- title ----------
async function titleFlow() {
  R.scene = "title"; R.g = null; R.locked = false;
  audio.play("village");
  await fadeTo(0, 500);
  const saved = store.read();
  for (;;) {
    const items = saved ? ["Tiếp tục", "Chơi mới"] : ["Chơi mới"];
    R.titleMenu = true;
    const i = await choose(items, { x: 160, y: 150, w: 160, rowH: 28, cancel: false, pad: 18 });
    R.titleMenu = false;
    if (saved && i === 0) { R.g = saved; break; }
    if (saved && i === 1) { const ok = await choose(["Không", "Xóa và chơi mới"], { x: 130, y: 200, w: 220, rowH: 28, title: "Bản lưu cũ sẽ bị xóa.", cancel: false }); if (ok !== 1) continue; store.clear(); }
    R.g = G.newGame(); break;
  }
  const fresh = R.g.party.length === 0 && R.g.map === "nha" && !R.g.flags.intro;
  await fadeTo(1, 400);
  R.scene = "world";
  enterMusic();
  R.mapName = MAPS[R.g.map].name;
  await fadeTo(0, 500);
  if (fresh) {
    R.g.flags.intro = true;
    R.locked = true;
    await say(["Làng Sương, sáng đầu mùa.", "Mẹ nhắn con ghé nhà Bà Rêu ở đầu làng — nơi có mái ngói đỏ lớn nhất.", "Hôm nay, hành trình của một Người Dẫn Linh bắt đầu."]);
    R.locked = false;
  }
  R.banner = { text: MAPS[R.g.map].name, t0: performance.now() };
}

function enterMusic() { audio.play(MAPS[R.g.map].music || "village"); }

// ---------- flows ----------
async function handle(ev) {
  const g = R.g;
  if (ev.k === "menu") return pauseMenu();
  if (ev.k === "debugWild") return wildFlow(createMonster(ev.sp, ev.lv));
  if (ev.k === "debugTrainer") return trainerFlow(MAPS[g.map].npcs.find((n) => n.id === ev.id));
  if (ev.k === "debugEvo") return evolveScene(g.party[ev.i]);
  if (ev.k === "interact") { const r = G.interact(g); if (r) await interactFlow(r); return; }
  if (ev.k === "stepEvent") {
    const e = ev.event;
    if (e.k === "gate") { sfx("bump"); await say(e.msg); return; }
    if (e.k === "warp") return warpFlow(e.warp);
    if (e.k === "trainer") return trainerFlow(e.npc);
    if (e.k === "wild") return wildFlow(e.mon);
  }
}
const sfx = audio.sfx;

async function warpFlow(w) {
  const g = R.g, toIndoor = MAPS[w.to].kind === "indoor" || MAPS[w.to].kind === "temple";
  audio.sfx(toIndoor || MAPS[g.map].kind === "indoor" ? "door" : "warp");
  await fadeTo(1, 200);
  G.enterWarp(g, w);
  OW.anim = null; OW.pending = null;
  enterMusic();
  await sleep(60);
  await fadeTo(0, 220);
  R.banner = { text: MAPS[g.map].name, t0: performance.now() };
  store.write(g);
}

async function transitionIn() {
  sfx("encounter");
  R.flash = 0.0;
  for (let i = 0; i < 3; i++) { R.flash = 0.7; await sleep(70); R.flash = 0; await sleep(70); }
  await tween(520, (t) => { R.trans = t; });
}
async function transitionOut() { await sleep(120); R.trans = 0; R.scene = "world"; await fadeTo(0, 0); }

async function wildFlow(mon) {
  await transitionIn();
  const b = G.startWildBattle(R.g, mon);
  const result = await runBattle(R.g, b, battleHooks());
  await afterBattle(b, result, null);
}

function battleHooks(extra = {}) {
  return { rng, pickParty: (o) => pickParty(R.g, o), music: "battle", ...extra };
}

async function afterBattle(b, result, npc) {
  const g = R.g;
  const out = G.finishBattle(g, b, npc);
  if (result === "lose") {
    await say(["Bạn đã gục ngã…", "Linh thú của bạn được đưa về trạm gần nhất để chữa trị."]);
    await fadeTo(1, 300);
    R.scene = "world"; R.trans = 0; SCREEN.fn = null; OW.anim = null; OW.pending = null;
    enterMusic();
    await fadeTo(0, 400);
    store.write(g);
    return;
  }
  R.scene = "world";
  R.trans = 0; R.hint = null;
  enterMusic();
  if (result === "win" && npc) {
    await say(`${npc.trainer.name}: "${npc.trainer.win}"`);
    sfx("pickup");
    await say(`Bạn nhận được ${out.money} đồng.`);
    if (out.badge) await badgeScene(out.badge, npc.trainer.name);
  }
  for (const i of out.evolutions) await evolveScene(g.party[i]);
  if (npc && npc.kind === "boss" && result === "win") await championFlow(out.hall);
  store.write(g);
}

async function evolveScene(m) {
  if (!canEvolve(m)) return;
  const from = m.sp, to = SPECIES[from].evolve.to;
  await say(`Ồ? ${SPECIES[from].name} đang có biến đổi!`);
  audio.stopMusic();
  let tint = 0, which = from;
  SCREEN.fn = (c) => {
    const gr = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 260); gr.addColorStop(0, "#3a2a6a"); gr.addColorStop(1, "#0c0818"); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) { const a = R.time * 0.6 + i; c.fillStyle = "#ffffff30"; c.fillRect(W / 2 + Math.cos(a) * (60 + (i * 13) % 120), H / 2 + Math.sin(a * 1.3) * (40 + (i * 7) % 90), 3, 3); }
    c.imageSmoothingEnabled = false; c.save(); c.translate(W / 2, 140);
    c.drawImage(creatureCanvas(which), -96, -120, 192, 192);
    if (tint > 0) { c.globalCompositeOperation = "source-atop"; c.fillStyle = `rgba(255,255,255,${tint})`; c.fillRect(-96, -120, 192, 192); }
    c.restore();
  };
  sfx("evolve");
  for (let i = 0; i < 10; i++) { await tween(180, (t) => { tint = 0.3 + 0.7 * Math.sin(t * Math.PI); }); which = i % 2 ? from : to; burst(W / 2, 130, "#ffffff", 8, 120, 0.6, 4); }
  which = to; tint = 0;
  const hp0 = m.maxhp; evolve(m);
  burst(W / 2, 130, "#ffe27a", 40, 200, 1, 5);
  await sleep(500);
  audio.play("win");
  await say(`Chúc mừng! ${SPECIES[from].name} đã tiến hóa thành ${SPECIES[to].name}!`);
  SCREEN.fn = null;
  g_markSeen(to);
  enterMusic();
}
function g_markSeen(sp) { const g = R.g; if (!g.seen.includes(sp)) g.seen.push(sp); if (!g.caught.includes(sp)) g.caught.push(sp); }

async function trainerFlow(npc) {
  const g = R.g;
  OW.emote = npc; sfx("encounter");
  await sleep(550);
  OW.emote = null;
  const [dx, dy] = G.DIRS[npc.dir];
  let guard = 0;
  while (Math.abs(g.x - npc.x) + Math.abs(g.y - npc.y) > 1 && guard++ < 8) {
    const nx = npc.x + dx, ny = npc.y + dy;
    if ((nx === g.x && ny === g.y) || MAPS[g.map].rows[ny][nx] === "T") break;
    npc.x = nx; npc.y = ny; await sleep(140);
  }
  await say(npc.trainer.intro);
  await transitionIn();
  if (npc.kind === "boss") audio.play("battle");
  const b = G.startTrainerBattle(g, npc);
  const result = await runBattle(g, b, battleHooks({ trainerLook: npc.look }));
  await afterBattle(b, result, npc);
}

// A badge earned is a moment, not a line of text: the shape rises and settles into the case.
async function badgeScene(id, giver) {
  const g = R.g, b = BADGES[id];
  await say(`${giver}: "${b.line}"`);
  let rise = 0, spin = 0;
  SCREEN.fn = (cx) => {
    const gr = cx.createRadialGradient(W / 2, 150, 10, W / 2, 150, 280); gr.addColorStop(0, "#3a2a6a"); gr.addColorStop(1, "#0c0818");
    cx.fillStyle = gr; cx.fillRect(0, 0, W, H);
    for (let i = 0; i < 24; i++) { const a = R.time * 0.8 + i; cx.fillStyle = "#ffffff30"; cx.fillRect(W / 2 + Math.cos(a) * (50 + (i * 17) % 140), 150 + Math.sin(a * 1.3) * (36 + (i * 11) % 90), 3, 3); }
    cx.save(); cx.translate(0, (1 - rise) * 40); cx.globalAlpha = rise;
    cx.save(); cx.translate(W / 2, 150); cx.rotate(Math.sin(spin * Math.PI * 2) * 0.12); cx.scale(1 + 0.06 * Math.sin(R.time * 3), 1 + 0.06 * Math.sin(R.time * 3));
    cx.shadowColor = "#ffe27a"; cx.shadowBlur = 24; drawBadge(cx, id, 0, 0, 56, true); cx.restore();
    text(cx, b.name, W / 2, 246, { size: 26, align: "center", color: "#ffe27a", shadow: "#00000099" });
    text(cx, `${badgeCount(g)}/${BADGE_IDS.length} huy hiệu`, W / 2, 272, { size: 14, align: "center", color: "#d8c8ff", shadow: "#00000099" });
    cx.restore();
  };
  sfx("level");
  await tween(600, (t) => { rise = ease(t); spin = t; });
  burst(W / 2, 150, "#ffe27a", 20, 150, 0.7, 4);
  flushInput();
  for (;;) { const k = await press(); if (k === "a" || k === "b") break; }
  SCREEN.fn = null;
  sfx("ok");
}

async function championFlow(entry) {
  const g = R.g;
  audio.play("temple");
  // The Mây badge ceremony already ran in afterBattle, through the same path as the trials.
  await say(["\"Con đã chứng minh Người Dẫn Linh không chỉ là người mạnh nhất, mà là người bạn tốt nhất của linh thú.\""]);
  const e = entry || (g.hall && g.hall[g.hall.length - 1]);
  if (e) {
    SCREEN.fn = (cx) => drawHallEntry(cx, e, { title: "Sảnh Danh Vọng", hint: "Nhấn A để tiếp tục khám phá" });
    sfx("level"); flushInput();
    for (;;) { const k = await press(); if (k === "a") break; }
    SCREEN.fn = null;
  }
  enterMusic();
  await say(["Đội hình của bạn đã được ghi vào Sảnh Danh Vọng. Mở menu để xem lại bất cứ lúc nào.", "\"Phía sau bàn thờ, Vân Long đang ngủ. Nếu con muốn, hãy tới gặp nó.\"", "Hãy thử thu phục đủ 24 loài trong Sổ Linh. Bạn có thể đi lại tự do khắp vùng đất."]);
}

async function interactFlow(r) {
  const g = R.g;
  switch (r.k) {
    case "say": if (r.gift) sfx("pickup"); await say(r.lines); break;
    case "starter": return starterFlow(r.sp);
    case "item": { const msg = G.pickUp(g, r.npc); sfx("pickup"); await say(msg); store.write(g); break; }
    case "trainer": return trainerFlow(r.npc);
    case "heal": {
      await say("Chào mừng đến Trạm Linh! Chúng tôi sẽ chữa trị cho linh thú của bạn.");
      const i = await choose(["Có, cảm ơn", "Không cần"], { x: 300, y: 150, w: 170, rowH: 28 });
      if (i !== 0) { await say("Hẹn gặp lại bạn!"); break; }
      sfx("heal"); await fadeTo(0.7, 300); await sleep(600); G.nurseHeal(g); await fadeTo(0, 300);
      await say("Linh thú của bạn đã khỏe mạnh trở lại!");
      store.write(g);
      break;
    }
    case "shop": await shopMenu(g); store.write(g); break;
    case "legend": return legendFlow();
  }
}

async function starterFlow(sp) {
  const g = R.g, s = SPECIES[sp];
  const draw = (c) => {
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#cfeaff"); gr.addColorStop(1, "#b8e0a0"); c.fillStyle = gr; c.fillRect(0, 0, W, 240);
    c.fillStyle = "#74c85e"; c.fillRect(0, 190, W, 50);
    c.fillStyle = "#00000025"; c.beginPath(); c.ellipse(W / 2, 214, 90, 14, 0, 0, 7); c.fill();
    c.imageSmoothingEnabled = false; c.drawImage(creatureCanvas(sp), W / 2 - 96, 20 + Math.sin(R.time * 2) * 3, 192, 192);
    text(c, s.name, W / 2, 232, { size: 22, align: "center", color: "#2a1d3a", shadow: "#ffffff99" });
  };
  SCREEN.fn = draw;
  await say(s.dex);
  const i = await choose(["Chọn bạn này", "Xem lại"], { x: 300, y: 130, w: 170, rowH: 28, noPanel: false });
  SCREEN.fn = null;
  if (i !== 0) return;
  G.takeStarter(g, sp);
  audio.play("win");
  sfx("caught");
  await say(`Bạn đã chọn ${s.name}! Từ nay, hai bạn cùng nhau lên đường.`);
  enterMusic();
  store.write(g);
}

async function legendFlow() {
  const g = R.g;
  await say("Một luồng sáng dịu phát ra từ phía sau bàn thờ. Vân Long đang mở mắt nhìn bạn…");
  const i = await choose(["Đối mặt với Vân Long", "Để nó ngủ"], { x: 250, y: 140, w: 220, rowH: 28 });
  if (i !== 0) return;
  await transitionIn();
  const mon = createMonster("vanlong", 20);
  const b = G.startWildBattle(g, mon);
  const result = await runBattle(g, b, battleHooks());
  if (result === "caught" || result === "win") g.flags.vanlong_done = true;
  await afterBattle(b, result, null);
  if (result === "caught") await say("Vân Long đã chọn đồng hành cùng bạn. Huyền thoại của Đền Mây giờ nằm trong tay bạn!");
}

async function pauseMenu() {
  const g = R.g;
  sfx("ok");
  for (;;) {
    const c = G.dexCounts(g);
    const hall = g.hall && g.hall.length;
    const items = [
      { label: "Linh thú", disabled: !g.party.length },
      { label: "Kho linh thú", right: `${g.box.length}` },
      { label: "Huy hiệu", right: `${badgeCount(g)}/${BADGE_IDS.length}` },
      { label: "Sổ Linh", right: `${c.caught}/${c.total}` },
      { label: "Túi" },
      ...(hall ? [{ label: "Sảnh Danh Vọng", right: `${g.hall.length}` }] : []),
      { label: "Lưu game" },
      { label: audio.isEnabled() ? "Âm thanh: Bật" : "Âm thanh: Tắt" },
      { label: "Về màn hình chính" },
      { label: "Đóng" },
    ];
    const keys = ["party", "box", "badges", "dex", "bag", ...(hall ? ["hall"] : []), "save", "sound", "title", "close"];
    const i = await choose(items, { x: 300, y: 10, w: 172, rowH: 25, title: `${g.money} đồng`, pad: 10 });
    const act = i < 0 ? "close" : keys[i];
    if (act === "close") return;
    if (act === "party") await pickParty(g, { title: "Linh thú" });
    else if (act === "box") { await boxMenu(g); store.write(g); }
    else if (act === "badges") await badgeMenu(g);
    else if (act === "dex") await dexMenu(g);
    else if (act === "bag") await bagMenu(g);
    else if (act === "hall") await hallMenu(g);
    else if (act === "save") { const ok = store.write(g); sfx(ok ? "ok" : "bump"); await say(ok ? "Đã lưu game." : "Không lưu được (trình duyệt chặn lưu trữ)."); }
    else if (act === "sound") toggleSound();
    else if (act === "title") { store.write(g); await fadeTo(1, 300); audio.stopMusic(); R.g = null; titleFlow(); return; }
  }
}

boot();
