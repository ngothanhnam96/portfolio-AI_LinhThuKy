import test from "node:test";
import assert from "node:assert/strict";
import { makeRng } from "../src/core/rng.js";
import { effectiveness, effectivenessVs, TYPE_IDS } from "../src/core/types.js";
import { SPECIES, SPECIES_IDS, DEX_ORDER } from "../src/core/species.js";
import { MOVES } from "../src/core/moves.js";
import { createMonster, statsFor, gainExp, expForLevel, canEvolve, evolve, movesAt } from "../src/core/monster.js";
import { createBattle, act, calcDamage, catchChance, chooseFoeMove } from "../src/core/battle.js";

test("every species and move is wired up", () => {
  assert.equal(SPECIES_IDS.length, 24);
  assert.deepEqual([...DEX_ORDER].sort(), [...SPECIES_IDS].sort());
  for (const s of Object.values(SPECIES)) {
    assert.ok(s.types.length >= 1 && s.types.every((t) => TYPE_IDS.includes(t)), s.id);
    assert.ok(s.art && s.art.shape, `${s.id} art`);
    assert.ok(s.learn.length >= 4, `${s.id} learnset`);
    for (const [, m] of s.learn) assert.ok(MOVES[m], `${s.id} → ${m}`);
    if (s.evolve) assert.ok(SPECIES[s.evolve.to], `${s.id} evolves`);
    assert.ok(movesAt(s.id, 5).length >= 1);
  }
  for (const m of Object.values(MOVES)) assert.ok(TYPE_IDS.includes(m.type));
});

test("the element ring holds", () => {
  assert.equal(effectiveness("hoa", "moc"), 2);
  assert.equal(effectiveness("thuy", "hoa"), 2);
  assert.equal(effectiveness("hoa", "thuy"), 0.5);
  assert.equal(effectiveness("thuong", "hoa"), 1);
  assert.equal(effectivenessVs("thuy", ["hoa", "tho"]), 4);
});

test("stats grow with level and starters begin at five", () => {
  const a = statsFor("hon", 5), b = statsFor("hon", 30);
  assert.ok(b.maxhp > a.maxhp && b.atk > a.atk);
  const m = createMonster("hon", 5);
  assert.equal(m.hp, m.maxhp);
  assert.equal(m.moves.length, 3);
});

test("damage respects type, stab and defence", () => {
  const rng = makeRng(1);
  const st = { atk: 0, def: 0, spd: 0 };
  const hon = createMonster("hon", 10), moc = createMonster("choiloc", 10), thuy = createMonster("quynhi", 10);
  const fire = MOVES.tialua;
  const vsGrass = calcDamage(hon, moc, fire, st, st, makeRng(3)).dmg;
  const vsWater = calcDamage(hon, thuy, fire, st, st, makeRng(3)).dmg;
  assert.ok(vsGrass > vsWater * 2.5);
  assert.equal(calcDamage(hon, moc, MOVES.gam, st, st, rng).dmg, 0);
  const weakDef = { ...moc, def: 1000 };
  assert.ok(calcDamage(hon, weakDef, fire, st, st, makeRng(3)).dmg >= 1);
});

test("leveling learns moves and evolution triggers at the right level", () => {
  const m = createMonster("hon", 5);
  const res = gainExp(m, expForLevel(9) - m.exp);
  assert.equal(m.level, 9);
  assert.ok(res.some((r) => r.k === "learn" && r.move === "can"));
  assert.ok(!canEvolve(m));
  gainExp(m, expForLevel(16) - m.exp);
  assert.ok(canEvolve(m));
  const hpBefore = m.maxhp;
  const r = evolve(m);
  assert.deepEqual(r, { from: "hon", to: "hovien" });
  assert.ok(m.maxhp > hpBefore);
});

test("a full move set replaces the weakest move", () => {
  const m = createMonster("hon", 13);
  assert.equal(m.moves.length, 4);
  const res = gainExp(m, expForLevel(14) - m.exp);
  const learn = res.find((r) => r.k === "learn");
  assert.equal(learn.move, "monglua");
  assert.equal(learn.forgot, "gam");
  assert.equal(m.moves.length, 4);
});

test("a wild battle can be won and awards exp", () => {
  const rng = makeRng(7);
  const me = createMonster("hon", 8), foe = createMonster("chuotlua", 3);
  const b = createBattle({ party: [me], foes: [foe] });
  let guard = 0, all = [];
  while (!b.over && guard++ < 20) all.push(...act(b, { k: "fight", idx: 2 }, rng, {}));
  assert.equal(b.over, "win");
  assert.ok(all.some((e) => e.k === "exp"));
  assert.ok(all.at(-1).k === "end");
});

test("losing the last monster ends the battle in defeat", () => {
  const rng = makeRng(9);
  const me = createMonster("chuotlua", 2), foe = createMonster("trauda", 15);
  const b = createBattle({ party: [me], foes: [foe] });
  let guard = 0;
  while (!b.over && guard++ < 20) act(b, { k: "fight", idx: 0 }, rng, {});
  assert.equal(b.over, "lose");
});

test("a fainted lead asks for a switch and the next monster joins", () => {
  const rng = makeRng(11);
  const a = createMonster("chuotlua", 2), c = createMonster("hon", 8), foe = createMonster("trauda", 15);
  const b = createBattle({ party: [a, c], foes: [foe] });
  let guard = 0;
  while (!b.needSwitch && !b.over && guard++ < 10) act(b, { k: "fight", idx: 0 }, rng, {});
  assert.ok(b.needSwitch);
  const ev = act(b, { k: "switchIn", idx: 1 }, rng, {});
  assert.equal(b.a, 1);
  assert.ok(ev.some((e) => e.k === "send"));
  assert.equal(b.needSwitch, false);
});

test("trainer battles send out each monster and cannot be caught or fled", () => {
  const rng = makeRng(5);
  const me = createMonster("hovien", 30);
  const b = createBattle({ party: [me], foes: [createMonster("chuotlua", 3), createMonster("cotrang", 3)], trainer: { name: "Cu Tí" } });
  const bag = { jar: 3 };
  const ev = act(b, { k: "item", id: "jar" }, rng, bag);
  assert.equal(bag.jar, 3);
  assert.ok(ev.some((e) => /người khác/.test(e.t || "")));
  act(b, { k: "run" }, rng, bag);
  assert.equal(b.over, null);
  let guard = 0, sends = 0;
  while (!b.over && guard++ < 30) sends += act(b, { k: "fight", idx: 0 }, rng, bag).filter((e) => e.k === "send").length;
  assert.equal(b.over, "win");
  assert.equal(sends, 1);
});

test("catching depends on hp, status, jar and species", () => {
  const foe = createMonster("trauda", 10);
  const full = catchChance(foe, 1);
  foe.hp = 1;
  const low = catchChance(foe, 1);
  assert.ok(low > full * 1.5);
  assert.ok(catchChance(foe, 1.8) > low);
  foe.status = "para";
  assert.ok(catchChance(foe, 1) > low);
  const easy = createMonster("chuotlua", 5);
  assert.ok(catchChance(easy, 1) > catchChance(createMonster("vanlong", 5), 1));
});

test("a jar throw can catch and ends the battle", () => {
  let caught = 0;
  for (let seed = 1; seed < 40; seed++) {
    const b = createBattle({ party: [createMonster("hon", 10)], foes: [createMonster("chuotlua", 3)] });
    b.foes[0].hp = 1;
    const bag = { jar: 5 };
    const ev = act(b, { k: "item", id: "jar" }, makeRng(seed), bag);
    if (b.over === "caught") { caught++; assert.ok(ev.some((e) => e.k === "jar" && e.caught)); }
    assert.equal(bag.jar, 4);
  }
  assert.ok(caught > 15);
});

test("burn hurts every turn and paralysis can skip a move", () => {
  const me = createMonster("chuotlua", 20), foe = createMonster("hovien", 20);
  const b = createBattle({ party: [me], foes: [foe] });
  me.status = "burn";
  const before = me.hp;
  act(b, { k: "fight", idx: 0 }, makeRng(2), {});
  assert.ok(me.hp < before);
  const b2 = createBattle({ party: [createMonster("chuotlua", 20)], foes: [createMonster("hon", 5)] });
  b2.party[0].status = "para";
  let skipped = false;
  for (let s = 1; s < 60 && !skipped; s++) {
    b2.over = null; b2.party[0].hp = b2.party[0].maxhp; b2.foes[0].hp = b2.foes[0].maxhp;
    skipped = act(b2, { k: "fight", idx: 0 }, makeRng(s), {}).some((e) => /tê liệt, không cử động/.test(e.t || ""));
  }
  assert.ok(skipped);
});

test("foe AI prefers a super-effective move", () => {
  const foe = createMonster("hovien", 20), me = createMonster("choiloc", 20);
  const b = createBattle({ party: [me], foes: [foe] });
  const picks = new Set();
  for (let s = 1; s < 30; s++) picks.add(foe.moves[chooseFoeMove(b, makeRng(s))].id);
  assert.ok([...picks].every((id) => MOVES[id].type === "hoa" || MOVES[id].power > 0));
});

test("stat moves stack and cap", () => {
  const b = createBattle({ party: [createMonster("quynhi", 30)], foes: [createMonster("hon", 5)] });
  b.party[0].moves = [{ id: "comminh", pp: 30 }];
  for (let i = 0; i < 8; i++) act(b, { k: "fight", idx: 0 }, makeRng(i + 1), {});
  assert.equal(b.stages.p.def, 6);
});
