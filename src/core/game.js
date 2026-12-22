import { MAPS, tileAt, isBlockedTile, warpAt } from "./world.js";
import { createMonster, healFully, isAlive, canEvolve } from "./monster.js";
import { createBattle } from "./battle.js";
import { ITEMS } from "./items.js";
import { SPECIES } from "./species.js";
import { TRIAL_BADGES, hasBadge, missingTrials } from "./badges.js";

export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const PARTY_MAX = 6;
export const SAVE_VERSION = 2;
export const ENCOUNTER_RATE = 0.14;

export const SIGNS = {
  "lang:9,10": "LÀNG SƯƠNG — nơi mây ngủ dậy muộn. Phía nam: Đường Lúa.",
  "duong1:8,8": "ĐƯỜNG LÚA — cỏ cao có linh thú hoang dã. Chợ Nổi cách 2 dặm về phía nam.",
  "cho:10,6": "CHỢ NỔI — Trạm Linh bên trái, Tạp hóa bên phải. Rừng Trúc ở phía đông.",
  "rung:22,8": "RỪNG TRÚC — Đền Mây phía bắc. Ba Thử Thách nằm trên đường: Ruộng, Gió và Suối. Qua cả ba, cửa Đền mới mở.",
};

export function newGame() {
  return {
    v: SAVE_VERSION, map: "nha", x: 3, y: 4, dir: "up", party: [], box: [],
    bag: { jar: 5, potion: 3 }, money: 300, flags: {}, defeated: {}, picked: {},
    seen: [], caught: [], badges: [], hall: [], steps: 0, heal: { map: "lang", x: 5, y: 5 },
  };
}

export const curMap = (g) => MAPS[g.map];
export const npcVisible = (g, n) => {
  if (n.kind === "ball") return !g.flags.starter;
  if (n.kind === "item") return !g.picked[n.id];
  if (n.kind === "legend") return !!g.flags.champion && !g.flags.vanlong_done;
  return true;
};
export const visibleNpcs = (g) => curMap(g).npcs.filter((n) => npcVisible(g, n));
export const npcAt = (g, x, y) => visibleNpcs(g).find((n) => n.x === x && n.y === y) || null;

function markSeen(g, sp) { if (!g.seen.includes(sp)) g.seen.push(sp); }
function markCaught(g, sp) { markSeen(g, sp); if (!g.caught.includes(sp)) g.caught.push(sp); }

export function sees(g, n) {
  if (!n.trainer || g.defeated[n.id]) return false;
  const [dx, dy] = DIRS[n.dir], m = curMap(g);
  for (let d = 1; d <= (n.sight || 3); d++) {
    const cx = n.x + dx * d, cy = n.y + dy * d;
    if (isBlockedTile(tileAt(m, cx, cy)) || npcAt(g, cx, cy)) return false;
    for (const l of d >= 2 ? [-1, 0, 1] : [0]) {
      const px = cx + (dx === 0 ? l : 0), py = cy + (dy === 0 ? l : 0);
      if (g.x === px && g.y === py) return true;
    }
  }
  return false;
}

export function rollWild(g, rng) {
  const m = curMap(g);
  if (!m.encounters.length) return null;
  const e = rng.weighted(m.encounters);
  const mon = createMonster(e.sp, rng.int(e.min, e.max));
  markSeen(g, e.sp);
  return mon;
}

// Why a warp will not let you through, or null. Flags gate the village; badges gate the temple.
export function gateReason(g, w) {
  if (w.req && !g.flags[w.req]) return w.msg;
  if (w.reqTrials) {
    const left = missingTrials(g);
    if (TRIAL_BADGES.length - left.length < w.reqTrials)
      return `${w.msg} Bạn còn thiếu: ${left.map((b) => b.name).join(", ")}.`;
  }
  return null;
}

// One step in a direction. Returns {moved, turned, event}. Events: warp | gate | trainer | wild.
export function tryMove(g, dir, rng) {
  const prevDir = g.dir;
  g.dir = dir;
  const m = curMap(g);
  const [dx, dy] = DIRS[dir];
  const nx = g.x + dx, ny = g.y + dy;
  const tile = tileAt(m, nx, ny);
  if (isBlockedTile(tile) || npcAt(g, nx, ny)) return { moved: false, turned: prevDir !== dir, event: null };
  const from = { x: g.x, y: g.y };
  g.x = nx; g.y = ny; g.steps += 1;
  const w = warpAt(m, nx, ny);
  if (w) {
    const blocked = gateReason(g, w);
    if (blocked) { g.x = from.x; g.y = from.y; return { moved: false, turned: false, event: { k: "gate", msg: blocked } }; }
    return { moved: true, event: { k: "warp", warp: w } };
  }
  for (const n of visibleNpcs(g)) if (n.trainer && sees(g, n)) return { moved: true, event: { k: "trainer", npc: n } };
  if (tile === "G" && g.party.some(isAlive) && rng.chance(ENCOUNTER_RATE)) {
    const mon = rollWild(g, rng);
    if (mon) return { moved: true, event: { k: "wild", mon } };
  }
  return { moved: true, event: null };
}

export function enterWarp(g, w) { g.map = w.to; g.x = w.tx; g.y = w.ty; if (w.dir) g.dir = w.dir; else g.dir = g.dir; }

export function frontCell(g) { const [dx, dy] = DIRS[g.dir]; return { x: g.x + dx, y: g.y + dy, dx, dy }; }

export function interact(g) {
  const m = curMap(g), f = frontCell(g);
  let n = npcAt(g, f.x, f.y);
  if (!n && tileAt(m, f.x, f.y) === "c") n = npcAt(g, f.x + f.dx, f.y + f.dy);
  if (!n) {
    if (tileAt(m, f.x, f.y) === "S") { const t = SIGNS[`${m.id}:${f.x},${f.y}`]; if (t) return { k: "say", lines: [t] }; }
    return null;
  }
  // NPCs turn to face the player
  if (n.kind !== "ball" && n.kind !== "item") n.dir = { up: "down", down: "up", left: "right", right: "left" }[g.dir];
  switch (n.kind) {
    case "elder":
      if (!g.flags.starter) return { k: "say", lines: ["Con đến rồi à. Ba bạn nhỏ trên bàn đã đợi con từ sáng.", "Hổn của lửa, Quy Nhi của nước, Chồi Lộc của cây. Con hãy chọn người bạn mà con thấy hợp nhất."] };
      if (!g.flags.gift) { g.flags.gift = true; g.bag.jar = (g.bag.jar || 0) + 5; return { k: "say", lines: ["Tốt lắm! Ta có chút quà tiễn con: năm Bình Linh.", "Bắt linh thú hoang trong bụi cỏ cao, rồi lập đội cho mình.", "Đền Mây ở cuối Rừng Trúc. Hãy đi, và trở về khi con đã là Người Dẫn Linh thực thụ."], gift: true }; }
      if (g.flags.champion) return { k: "say", lines: ["Ta đã nghe tin từ Đền Mây rồi! Làng Sương tự hào về con.", "Sương vẫn dày, rừng vẫn còn nhiều linh thú chưa ai gặp. Con cứ đi tiếp nhé."] };
      return { k: "say", lines: ["Đi đường cẩn thận. Linh thú mệt thì ghé Trạm Linh ở Chợ Nổi nhé."] };
    case "ball": return { k: "starter", sp: n.sp };
    case "item": return { k: "item", npc: n };
    case "trainer": case "boss":
      if (g.defeated[n.id]) return { k: "say", lines: [n.trainer.win] };
      return { k: "trainer", npc: n };
    case "nurse": return { k: "heal" };
    case "shop": return { k: "shop" };
    case "legend": return { k: "legend", npc: n };
    default: return { k: "say", lines: n.lines };
  }
}

export function pickUp(g, npc) {
  g.picked[npc.id] = true;
  g.bag[npc.item] = (g.bag[npc.item] || 0) + npc.count;
  return `Bạn nhặt được ${npc.count} ${ITEMS[npc.item].name}!`;
}

export function takeStarter(g, sp) {
  g.party = [createMonster(sp, 5)];
  g.flags.starter = sp;
  markCaught(g, sp);
}

export function healParty(g) { g.party.forEach(healFully); }
export function nurseHeal(g) { healParty(g); g.heal = { map: g.map, x: g.x, y: g.y + 1 }; }

export function buy(g, id, qty = 1) {
  const cost = ITEMS[id].price * qty;
  if (g.money < cost) return false;
  g.money -= cost;
  g.bag[id] = (g.bag[id] || 0) + qty;
  return true;
}

export function useItemOutside(g, id, idx) {
  const it = ITEMS[id], m = g.party[idx];
  if (!m || !(g.bag[id] > 0)) return null;
  if (it.kind === "heal") { if (m.hp <= 0 || m.hp >= m.maxhp) return null; m.hp = Math.min(m.maxhp, m.hp + it.amount); }
  else if (it.kind === "cure") { if (!m.status) return null; m.status = null; }
  else return null;
  g.bag[id] -= 1;
  return true;
}

export function startTrainerBattle(g, npc) {
  const foes = npc.trainer.party.map(([sp, lv]) => { markSeen(g, sp); return createMonster(sp, lv); });
  return createBattle({ party: g.party, foes, trainer: { name: npc.trainer.name, id: npc.id } });
}
export function startWildBattle(g, mon) { markSeen(g, mon.sp); return createBattle({ party: g.party, foes: [mon] }); }

export function catchMon(g, mon) {
  markCaught(g, mon.sp);
  mon.status = null;
  if (g.party.length < PARTY_MAX) { g.party.push(mon); return "party"; }
  g.box.push(mon);
  return "box";
}

// ---------- kho linh thú (the box) ----------
// Why you cannot send this one away: "last" = it is your only linh thú,
// "faint" = everyone left behind is out cold, so you could not take a step.
export function depositReason(g, i) {
  if (!g.party[i]) return "none";
  if (g.party.length <= 1) return "last";
  if (!g.party.some((m, k) => k !== i && isAlive(m))) return "faint";
  return null;
}

export function boxDeposit(g, i) {
  if (depositReason(g, i)) return false;
  g.box.push(g.party.splice(i, 1)[0]);
  return true;
}

export function boxWithdraw(g, i) {
  if (!g.box[i] || g.party.length >= PARTY_MAX) return false;
  g.party.push(g.box.splice(i, 1)[0]);
  return true;
}

// Trade one for one. Allowed even with a full party, as long as someone is left standing.
export function boxSwap(g, pi, bi) {
  if (!g.party[pi] || !g.box[bi]) return false;
  if (!isAlive(g.box[bi]) && !g.party.some((m, k) => k !== pi && isAlive(m))) return false;
  const tmp = g.party[pi];
  g.party[pi] = g.box[bi];
  g.box[bi] = tmp;
  return true;
}

// ---------- sảnh danh vọng (the hall of fame) ----------
// A snapshot, deep-copied on purpose: the team that won is not the team you go on to raise.
export function recordHallEntry(g, now = Date.now()) {
  const entry = {
    no: g.hall.length + 1,
    date: new Date(now).toISOString().slice(0, 10),
    steps: g.steps,
    caught: g.caught.length,
    badges: [...(g.badges || [])],
    party: g.party.map((m) => ({ sp: m.sp, level: m.level })),
  };
  g.hall.push(entry);
  return entry;
}

// Applies the outcome of a battle to the save. Returns {whiteout, money, evolutions, badge, hall}.
export function finishBattle(g, b, npc = null, now = Date.now()) {
  const out = { whiteout: false, money: 0, evolutions: [], badge: null, hall: null };
  if (b.over === "win" && b.trainer && npc) {
    g.defeated[npc.id] = true;
    const avg = Math.round(npc.trainer.party.reduce((s, [, l]) => s + l, 0) / npc.trainer.party.length);
    out.money = npc.trainer.reward * Math.max(1, Math.round(avg / 4));
    g.money += out.money;
    if (npc.badge && !hasBadge(g, npc.badge)) { g.badges.push(npc.badge); out.badge = npc.badge; }
    if (npc.kind === "boss") {
      const first = !g.flags.champion;
      g.flags.champion = true;
      if (first) out.hall = recordHallEntry(g, now);
    }
  }
  if (b.over === "lose") {
    out.whiteout = true;
    healParty(g);
    const h = g.heal; g.map = h.map; g.x = h.x; g.y = h.y; g.dir = "down";
    g.money = Math.floor(g.money * 0.9);
  }
  g.party.forEach((m, i) => { if (canEvolve(m) && isAlive(m)) out.evolutions.push(i); });
  return out;
}

export function dexCounts(g) { return { seen: g.seen.length, caught: g.caught.length, total: Object.keys(SPECIES).length }; }
export const leadIndex = (g) => Math.max(0, g.party.findIndex(isAlive));
export function swapParty(g, i, j) { [g.party[i], g.party[j]] = [g.party[j], g.party[i]]; }

export function serialize(g) { return JSON.stringify(g); }
export function deserialize(text) {
  try {
    const g = JSON.parse(text);
    if (!g || !MAPS[g.map] || !Array.isArray(g.party)) return null;
    if (g.v !== SAVE_VERSION && !migrate(g)) return null;
    return g;
  } catch { return null; }
}

// Older saves predate the box screen, badges and the hall. Fill them in rather than
// refusing the file: a save from v1 is still a real playthrough.
function migrate(g) {
  if (g.v !== 1) return false;
  if (!Array.isArray(g.box)) g.box = [];
  if (!Array.isArray(g.badges)) g.badges = [];
  if (!Array.isArray(g.hall)) g.hall = [];
  // A v1 champion beat Thầy Cả Vân before the badge existed; give them both.
  if (g.flags && g.flags.champion) {
    if (!g.badges.includes("may")) g.badges.push(...TRIAL_BADGES.filter((b) => !g.badges.includes(b)), "may");
    if (!g.hall.length) recordHallEntry(g);
  }
  g.v = SAVE_VERSION;
  return true;
}
