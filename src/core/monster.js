import { SPECIES } from "./species.js";
import { MOVES } from "./moves.js";

export const MAX_LEVEL = 50;
export const expForLevel = (L) => Math.floor(0.8 * L * L * L);

export function statsFor(speciesId, level) {
  const b = SPECIES[speciesId].base;
  const core = (v) => Math.floor((2 * v * level) / 100) + 5;
  return { maxhp: Math.floor((2 * b.hp * level) / 100) + level + 10, atk: core(b.atk), def: core(b.def), spd: core(b.spd) };
}

export function movesAt(speciesId, level) {
  const learned = SPECIES[speciesId].learn.filter(([l]) => l <= level).map(([, m]) => m);
  const uniq = [...new Set(learned)];
  return uniq.slice(-4);
}

export function createMonster(speciesId, level, extra = {}) {
  const st = statsFor(speciesId, level);
  return {
    sp: speciesId, level, exp: expForLevel(level), hp: st.maxhp, ...st, status: null,
    moves: movesAt(speciesId, level).map((id) => ({ id, pp: MOVES[id].pp })),
    ...extra,
  };
}

export const nameOf = (m) => SPECIES[m.sp].name;
export const typesOf = (m) => SPECIES[m.sp].types;
export const isAlive = (m) => m.hp > 0;
export const healFully = (m) => { m.hp = m.maxhp; m.status = null; m.moves.forEach((mv) => (mv.pp = MOVES[mv.id].pp)); };

function recalc(m) {
  const st = statsFor(m.sp, m.level);
  const gained = st.maxhp - m.maxhp;
  Object.assign(m, st);
  if (m.hp > 0) m.hp = Math.min(m.maxhp, m.hp + Math.max(0, gained));
}

// Adds exp and returns the list of things that happened: [{k:"level",level}, {k:"learn",move,forgot?}]
export function gainExp(m, amount) {
  const out = [];
  m.exp += amount;
  while (m.level < MAX_LEVEL && m.exp >= expForLevel(m.level + 1)) {
    m.level += 1;
    recalc(m);
    out.push({ k: "level", level: m.level });
    for (const [lv, mid] of SPECIES[m.sp].learn) {
      if (lv !== m.level || m.moves.some((x) => x.id === mid)) continue;
      let forgot = null;
      if (m.moves.length >= 4) {
        let worst = 0;
        m.moves.forEach((x, i) => { if (MOVES[x.id].power < MOVES[m.moves[worst].id].power) worst = i; });
        forgot = m.moves.splice(worst, 1)[0].id;
      }
      m.moves.push({ id: mid, pp: MOVES[mid].pp });
      out.push({ k: "learn", move: mid, forgot });
    }
  }
  return out;
}

export const canEvolve = (m) => { const e = SPECIES[m.sp].evolve; return !!e && m.level >= e.level; };
export function evolve(m) {
  const to = SPECIES[m.sp].evolve.to;
  const from = m.sp;
  m.sp = to;
  recalc(m);
  return { from, to };
}
