import test from "node:test";
import assert from "node:assert/strict";
import { MAPS, tileAt, isBlockedTile, warpAt } from "../src/core/world.js";
import { SPECIES } from "../src/core/species.js";

const open = (m, x, y) => !isBlockedTile(tileAt(m, x, y));
function reach(m, sx, sy) {
  const seen = new Set([`${sx},${sy}`]), q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (!seen.has(k) && open(m, nx, ny)) { seen.add(k); if (!warpAt(m, nx, ny)) q.push([nx, ny]); }
    }
  }
  return seen;
}

test("every map is a clean rectangle", () => {
  for (const m of Object.values(MAPS)) {
    assert.equal(m.rows.length, m.h, m.id);
    assert.ok(m.rows.every((r) => r.length === m.w), m.id);
  }
});

test("every warp is a walkable tile that leads to a walkable, non-warp landing", () => {
  for (const m of Object.values(MAPS)) {
    for (const w of m.warps) {
      assert.ok(open(m, w.x, w.y), `${m.id} warp tile ${w.x},${w.y}`);
      const t = MAPS[w.to];
      assert.ok(t, `${m.id} → ${w.to}`);
      assert.ok(open(t, w.tx, w.ty), `${m.id} → ${w.to} landing ${w.tx},${w.ty}`);
      assert.ok(!warpAt(t, w.tx, w.ty), `${m.id} → ${w.to} landing is itself a warp`);
    }
  }
});

test("every warp has a way back", () => {
  for (const m of Object.values(MAPS)) for (const w of m.warps) {
    assert.ok(MAPS[w.to].warps.some((b) => b.to === m.id), `${w.to} has no way back to ${m.id}`);
  }
});

test("everything is reachable from where you arrive", () => {
  const starts = { lang: [5, 5], nha: [3, 4], lab: [4, 6], duong1: [9, 1], cho: [12, 1], tram: [4, 6], shop: [3, 5], rung: [1, 8], den: [6, 12] };
  for (const [id, [sx, sy]] of Object.entries(starts)) {
    const m = MAPS[id];
    assert.ok(open(m, sx, sy), `${id} start`);
    const seen = reach(m, sx, sy);
    for (const w of m.warps) assert.ok(seen.has(`${w.x},${w.y}`), `${id} warp ${w.x},${w.y} unreachable`);
    for (const n of m.npcs) {
      const near = [[0, 1], [0, -1], [1, 0], [-1, 0], [0, 2], [0, -2]].some(([dx, dy]) => seen.has(`${n.x + dx},${n.y + dy}`)) || seen.has(`${n.x},${n.y}`);
      assert.ok(near, `${id} npc ${n.id} unreachable`);
    }
    let grass = 0, lost = 0;
    m.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === "G") { grass++; if (!seen.has(`${x},${y}`)) lost++; } }));
    assert.ok(lost <= grass * 0.1, `${id}: ${lost}/${grass} tall-grass tiles cannot be reached`);
  }
});

test("npcs stand on open tiles, never on warps, never overlapping", () => {
  for (const m of Object.values(MAPS)) {
    const seen = new Set();
    for (const n of m.npcs) {
      const k = `${n.x},${n.y}`;
      assert.ok(!seen.has(k), `${m.id} overlap ${n.id}`); seen.add(k);
      assert.ok(!warpAt(m, n.x, n.y), `${m.id} ${n.id} on a warp`);
      if (n.id !== "vanlong" && n.kind !== "nurse" && n.kind !== "shop") assert.ok(open(m, n.x, n.y) || n.kind === "ball", `${m.id} ${n.id} blocked tile`);
    }
  }
});

test("wild tables and trainer parties reference real species at sane levels", () => {
  for (const m of Object.values(MAPS)) {
    if (m.kind === "route") assert.ok(m.encounters.length >= 4);
    for (const e of m.encounters) { assert.ok(SPECIES[e.sp], e.sp); assert.ok(e.min <= e.max); }
    for (const n of m.npcs) if (n.trainer) for (const [sp, lv] of n.trainer.party) { assert.ok(SPECIES[sp]); assert.ok(lv >= 2 && lv <= 20); }
  }
});

test("only routes have tall grass with encounters", () => {
  for (const m of Object.values(MAPS)) {
    const hasG = m.rows.some((r) => r.includes("G"));
    assert.equal(hasG, m.encounters.length > 0, m.id);
  }
});
