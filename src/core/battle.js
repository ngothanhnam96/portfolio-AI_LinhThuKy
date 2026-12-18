import { MOVES } from "./moves.js";
import { SPECIES } from "./species.js";
import { effectivenessVs } from "./types.js";
import { ITEMS } from "./items.js";
import { gainExp, isAlive, nameOf, typesOf } from "./monster.js";

// A battle is plain data. act() mutates it and returns an ordered list of events for the UI to play.
// Events: msg, anim, hp, faint, status, stage, send, exp, level, learn, jar, end, needSwitch.

export const stageMul = (s) => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));

export function createBattle({ party, foes, trainer = null }) {
  const first = party.findIndex(isAlive);
  return {
    party, foes, wild: !trainer, trainer, a: first, f: 0, over: null, needSwitch: false, turn: 0,
    stages: { p: { atk: 0, def: 0, spd: 0 }, f: { atk: 0, def: 0, spd: 0 } },
    participants: new Set([first]), escapes: 0,
  };
}
const mon = (b, side) => (side === "p" ? b.party[b.a] : b.foes[b.f]);
const other = (s) => (s === "p" ? "f" : "p");
export const activePlayer = (b) => mon(b, "p");
export const activeFoe = (b) => mon(b, "f");
const label = (b, side) => (side === "p" ? nameOf(mon(b, "p")) : b.wild ? `${nameOf(mon(b, "f"))} hoang dã` : `${nameOf(mon(b, "f"))} của ${b.trainer.name}`);

export function calcDamage(att, def, move, aSt, dSt, rng) {
  if (!move.power) return { dmg: 0, eff: 1, crit: false };
  const A = att.atk * stageMul(aSt.atk) * (att.status === "burn" ? 0.75 : 1);
  const D = def.def * stageMul(dSt.def);
  const base = Math.floor(((((2 * att.level) / 5 + 2) * move.power * A) / D) / 50) + 2;
  const stab = typesOf(att).includes(move.type) ? 1.5 : 1;
  const eff = effectivenessVs(move.type, typesOf(def));
  const crit = rng.chance(1 / 16);
  const rnd = 0.85 + rng.next() * 0.15;
  const dmg = eff === 0 ? 0 : Math.max(1, Math.floor(base * stab * eff * (crit ? 1.5 : 1) * rnd));
  return { dmg, eff, crit };
}

function effSpeed(b, side) {
  const m = mon(b, side);
  return m.spd * stageMul(b.stages[side].spd) * (m.status === "para" ? 0.5 : 1);
}

// Choose a foe move: prefer the best expected damage, sometimes a status move, never an empty one.
export function chooseFoeMove(b, rng) {
  const f = mon(b, "f"), p = mon(b, "p");
  const usable = f.moves.map((m, i) => ({ ...m, i })).filter((m) => m.pp > 0);
  if (!usable.length) return -1;
  const scored = usable.map((m) => {
    const mv = MOVES[m.id];
    let s = mv.power ? mv.power * (mv.acc / 100) * effectivenessVs(mv.type, typesOf(p)) * (typesOf(f).includes(mv.type) ? 1.5 : 1) : 18;
    s *= 0.75 + rng.next() * 0.5;
    return { i: m.i, s };
  });
  return scored.sort((x, y) => y.s - x.s)[0].i;
}

function applyStage(b, ev, targetSide, stageObj) {
  for (const [k, d] of Object.entries(stageObj)) {
    const cur = b.stages[targetSide][k];
    const nv = Math.max(-6, Math.min(6, cur + d));
    const name = { atk: "Công", def: "Thủ", spd: "Tốc" }[k];
    if (nv === cur) ev.push({ k: "msg", t: `${name} của ${label(b, targetSide)} không thể ${d > 0 ? "tăng" : "giảm"} thêm!` });
    else { b.stages[targetSide][k] = nv; ev.push({ k: "stage", side: targetSide, stat: k, to: nv }); ev.push({ k: "msg", t: `${name} của ${label(b, targetSide)} ${d > 0 ? (d > 1 ? "tăng mạnh" : "tăng") : "giảm"}!` }); }
  }
}

function useMove(b, side, idx, rng, ev) {
  const att = mon(b, side), tside = other(side), def = mon(b, tside);
  if (att.status === "para" && rng.chance(0.25)) { ev.push({ k: "msg", t: `${label(b, side)} bị tê liệt, không cử động được!` }); return; }
  const slot = idx < 0 ? { id: "cao", pp: 99 } : att.moves[idx];
  const mv = MOVES[slot.id];
  slot.pp = Math.max(0, slot.pp - 1);
  ev.push({ k: "msg", t: `${label(b, side)} dùng ${mv.name}!` });
  if (!rng.chance(mv.acc / 100)) { ev.push({ k: "msg", t: "Nhưng đã trượt!" }); return; }
  ev.push({ k: "anim", side, type: mv.type, power: mv.power, move: slot.id });
  if (mv.power) {
    const r = calcDamage(att, def, mv, b.stages[side], b.stages[tside], rng);
    if (r.eff === 0) { ev.push({ k: "msg", t: `Không ảnh hưởng tới ${label(b, tside)}…` }); return; }
    def.hp = Math.max(0, def.hp - r.dmg);
    ev.push({ k: "hp", side: tside, hp: def.hp, max: def.maxhp, dmg: r.dmg, eff: r.eff });
    if (r.crit) ev.push({ k: "msg", t: "Đòn chí mạng!" });
    if (r.eff > 1) ev.push({ k: "msg", t: "Rất hiệu quả!" });
    if (r.eff < 1) ev.push({ k: "msg", t: "Không hiệu quả lắm…" });
    if (mv.drain && r.dmg) {
      att.hp = Math.min(att.maxhp, att.hp + Math.max(1, Math.floor(r.dmg * mv.drain)));
      ev.push({ k: "hp", side, hp: att.hp, max: att.maxhp });
      ev.push({ k: "msg", t: `${label(b, side)} hút lại sinh lực!` });
    }
    if (def.hp <= 0) return;
  }
  const e = mv.eff;
  if (e && rng.chance(e.chance ?? 1)) {
    const tgtSide = e.target === "self" ? side : tside;
    const tgt = mon(b, tgtSide);
    if (e.status) {
      if (!tgt.status) {
        tgt.status = e.status;
        ev.push({ k: "status", side: tgtSide, status: e.status });
        ev.push({ k: "msg", t: `${label(b, tgtSide)} ${e.status === "burn" ? "bị bỏng!" : "bị tê liệt!"}` });
      }
    } else if (e.stage) applyStage(b, ev, tgtSide, e.stage);
  }
}

// Handles a faint on `side`. Returns true when the battle ended.
function settleFaint(b, side, ev) {
  const m = mon(b, side);
  if (isAlive(m)) return false;
  ev.push({ k: "faint", side });
  ev.push({ k: "msg", t: `${label(b, side)} đã gục ngã!` });
  if (side === "f") {
    const gain = Math.floor(((SPECIES[m.sp].yield * m.level) / 3) * (b.wild ? 1 : 1.5));
    const share = [...b.participants].filter((i) => isAlive(b.party[i]));
    const each = Math.max(1, Math.floor(gain / Math.max(1, share.length)));
    for (const i of share) {
      const pm = b.party[i];
      ev.push({ k: "msg", t: `${nameOf(pm)} nhận ${each} điểm kinh nghiệm.` });
      const lvl0 = pm.level;
      const res = gainExp(pm, each);
      ev.push({ k: "exp", idx: i, gain: each, exp: pm.exp, level: pm.level, from: lvl0, hp: pm.hp, max: pm.maxhp });
      for (const r of res) {
        if (r.k === "level") ev.push({ k: "level", idx: i, level: r.level, msg: `${nameOf(pm)} lên cấp ${r.level}!` });
        else ev.push({ k: "learn", idx: i, move: r.move, forgot: r.forgot, msg: r.forgot ? `${nameOf(pm)} quên ${MOVES[r.forgot].name} và học ${MOVES[r.move].name}!` : `${nameOf(pm)} học được ${MOVES[r.move].name}!` });
      }
    }
    b.stages.f = { atk: 0, def: 0, spd: 0 };
    if (b.f + 1 < b.foes.length) {
      b.f += 1;
      ev.push({ k: "send", side: "f", idx: b.f, hp: mon(b, "f").hp, max: mon(b, "f").maxhp, status: mon(b, "f").status });
      ev.push({ k: "msg", t: `${b.trainer.name} cho ${nameOf(mon(b, "f"))} ra trận!` });
      b.participants = new Set([b.a]);
      return false;
    }
    b.over = "win";
    ev.push({ k: "end", result: "win" });
    return true;
  }
  b.stages.p = { atk: 0, def: 0, spd: 0 };
  if (b.party.some(isAlive)) { b.needSwitch = true; ev.push({ k: "needSwitch" }); return false; }
  b.over = "lose";
  ev.push({ k: "end", result: "lose" });
  return true;
}

function endOfTurn(b, ev) {
  for (const side of ["p", "f"]) {
    const m = mon(b, side);
    if (isAlive(m) && m.status === "burn") {
      const d = Math.max(1, Math.floor(m.maxhp / 8));
      m.hp = Math.max(0, m.hp - d);
      ev.push({ k: "msg", t: `${label(b, side)} bị bỏng đau!` });
      ev.push({ k: "hp", side, hp: m.hp, max: m.maxhp, dmg: d });
      if (settleFaint(b, side, ev) && b.over) return;
    }
  }
}

function foeTurn(b, rng, ev) {
  if (b.over || b.needSwitch) return;
  const i = chooseFoeMove(b, rng);
  if (i < 0) { ev.push({ k: "msg", t: `${label(b, "f")} không còn sức dùng chiêu!` }); return; }
  useMove(b, "f", i, rng, ev);
  settleFaint(b, "p", ev);
}

export function switchTo(b, idx, ev, forced = false) {
  const old = mon(b, "p");
  if (!forced && isAlive(old)) ev.push({ k: "msg", t: `Về đi, ${nameOf(old)}!` });
  b.a = idx; b.stages.p = { atk: 0, def: 0, spd: 0 }; b.participants.add(idx);
  ev.push({ k: "send", side: "p", idx, hp: mon(b, "p").hp, max: mon(b, "p").maxhp, status: mon(b, "p").status });
  ev.push({ k: "msg", t: `Lên đi, ${nameOf(mon(b, "p"))}!` });
}

export function catchChance(foe, jarPower) {
  const bonus = foe.status ? 1.5 : 1;
  const p = (((3 * foe.maxhp - 2 * foe.hp) / (3 * foe.maxhp)) * (SPECIES[foe.sp].rate / 255) * jarPower * bonus);
  return Math.max(0.02, Math.min(0.95, p * 1.35));
}

// action: {k:"fight", idx} | {k:"item", id, target?} | {k:"switch", idx} | {k:"switchIn", idx} | {k:"run"}
export function act(b, action, rng, bag) {
  const ev = [];
  if (b.over) return ev;
  if (action.k === "switchIn") {
    switchTo(b, action.idx, ev, true);
    b.needSwitch = false;
    return ev;
  }
  b.turn += 1;
  const p = mon(b, "p"), f = mon(b, "f");
  if (action.k === "run") {
    if (!b.wild) { ev.push({ k: "msg", t: "Không thể bỏ chạy khỏi trận đấu với người khác!" }); foeTurn(b, rng, ev); return ev; }
    b.escapes += 1;
    const odds = 0.4 + (p.spd - f.spd) / 100 + 0.25 * (b.escapes - 1);
    if (rng.chance(Math.max(0.15, odds))) { b.over = "run"; ev.push({ k: "msg", t: "Bạn đã chạy thoát!" }, { k: "end", result: "run" }); return ev; }
    ev.push({ k: "msg", t: "Không thể chạy thoát!" });
    foeTurn(b, rng, ev); endOfTurn(b, ev);
    return ev;
  }
  if (action.k === "item") {
    const it = ITEMS[action.id];
    if (bag) bag[action.id] = Math.max(0, (bag[action.id] || 0) - 1);
    if (it.kind === "jar") {
      if (!b.wild) { ev.push({ k: "msg", t: "Không thể thu phục linh thú của người khác!" }); if (bag) bag[action.id] += 1; return ev; }
      const chance = catchChance(f, it.power);
      const caught = rng.chance(chance);
      const shakes = caught ? 3 : Math.min(2, Math.floor(rng.next() * 3));
      ev.push({ k: "msg", t: `Bạn ném ${it.name}!` });
      ev.push({ k: "jar", shakes, caught, id: action.id });
      if (caught) { b.over = "caught"; ev.push({ k: "msg", t: `Đã thu phục ${nameOf(f)}!` }, { k: "end", result: "caught" }); return ev; }
      ev.push({ k: "msg", t: shakes >= 2 ? "Chỉ một chút nữa thôi!" : "Nó đã thoát ra!" });
    } else {
      const target = b.party[action.target ?? b.a];
      if (it.kind === "heal") { target.hp = Math.min(target.maxhp, target.hp + it.amount); ev.push({ k: "msg", t: `${nameOf(target)} hồi máu nhờ ${it.name}.` }); }
      else if (it.kind === "cure") { target.status = null; ev.push({ k: "msg", t: `${nameOf(target)} đã khỏe lại nhờ ${it.name}.` }); }
      if (target === p) ev.push({ k: "hp", side: "p", hp: p.hp, max: p.maxhp, heal: true });
    }
    foeTurn(b, rng, ev); endOfTurn(b, ev);
    return ev;
  }
  if (action.k === "switch") { switchTo(b, action.idx, ev); foeTurn(b, rng, ev); endOfTurn(b, ev); return ev; }

  // fight
  const pi = action.idx;
  const fi = chooseFoeMove(b, rng);
  const pFirst = effSpeed(b, "p") > effSpeed(b, "f") || (effSpeed(b, "p") === effSpeed(b, "f") && rng.chance(0.5));
  const order = pFirst ? ["p", "f"] : ["f", "p"];
  for (const side of order) {
    if (b.over || b.needSwitch) break;
    const m = mon(b, side);
    if (!isAlive(m)) continue;
    if (side === "p") useMove(b, "p", pi, rng, ev);
    else if (fi >= 0) useMove(b, "f", fi, rng, ev);
    else ev.push({ k: "msg", t: `${label(b, "f")} không còn sức dùng chiêu!` });
    const defSide = other(side);
    if (!isAlive(mon(b, defSide))) { settleFaint(b, defSide, ev); break; }
  }
  if (!b.over && !b.needSwitch) endOfTurn(b, ev);
  return ev;
}

export const playerMovesLeft = (b) => mon(b, "p").moves.some((m) => m.pp > 0);
// When every PP is gone the monster flails with a weak desperate hit.
export const STRUGGLE_IDX = -1;
