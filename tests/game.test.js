import test from "node:test";
import assert from "node:assert/strict";
import { makeRng } from "../src/core/rng.js";
import * as G from "../src/core/game.js";
import { MAPS } from "../src/core/world.js";
import { act } from "../src/core/battle.js";
import { createMonster, expForLevel } from "../src/core/monster.js";

const walk = (g, dirs, rng = makeRng(1)) => dirs.map((d) => G.tryMove(g, d, rng));

function startOutside() {
  const g = G.newGame();
  G.takeStarter(g, "hon");
  g.flags.gift = true;
  g.map = "lang"; g.x = 11; g.y = 16; g.dir = "down";
  return g;
}

test("a new game starts in the player's house with supplies", () => {
  const g = G.newGame();
  assert.equal(g.map, "nha");
  assert.ok(g.bag.jar >= 3 && g.money > 0);
  assert.equal(g.party.length, 0);
});

test("walls and npcs block, open tiles do not", () => {
  const g = G.newGame();
  assert.equal(G.tryMove(g, "right", makeRng(1)).moved, true);
  g.x = 6; g.y = 2; // beside the mother? mother at 5,3
  g.x = 4; g.y = 3;
  assert.equal(G.tryMove(g, "right", makeRng(1)).moved, false);
  g.x = 1; g.y = 2;
  assert.equal(G.tryMove(g, "up", makeRng(1)).moved, false);
});

test("the village exit is gated until a starter is chosen", () => {
  const g = G.newGame();
  g.map = "lang"; g.x = 11; g.y = 16;
  const r = G.tryMove(g, "down", makeRng(1));
  assert.equal(r.event.k, "gate");
  assert.equal(g.y, 16);
  G.takeStarter(g, "quynhi");
  const r2 = G.tryMove(g, "down", makeRng(1));
  assert.equal(r2.event.k, "warp");
  G.enterWarp(g, r2.event.warp);
  assert.equal(g.map, "duong1");
});

test("choosing a starter fills the party and the pokédex-style log", () => {
  const g = G.newGame();
  G.takeStarter(g, "choiloc");
  assert.equal(g.party[0].sp, "choiloc");
  assert.equal(g.party[0].level, 5);
  assert.deepEqual(G.dexCounts(g), { seen: 1, caught: 1, total: 24 });
});

test("the elder talks differently before and after the starter, and gifts jars once", () => {
  const g = G.newGame();
  g.map = "lab"; g.x = 5; g.y = 4; g.dir = "up";
  const a = G.interact(g);
  assert.equal(a.k, "say");
  G.takeStarter(g, "hon");
  const jars = g.bag.jar;
  const b = G.interact(g);
  assert.ok(b.gift);
  assert.equal(g.bag.jar, jars + 5);
  const c = G.interact(g);
  assert.ok(!c.gift);
  assert.equal(g.bag.jar, jars + 5);
});

test("starter balls disappear once one is taken, and can be talked to before", () => {
  const g = G.newGame();
  g.map = "lab"; g.x = 3; g.y = 3; g.dir = "up";
  assert.equal(G.interact(g).k, "starter");
  G.takeStarter(g, "hon");
  assert.equal(G.visibleNpcs(g).filter((n) => n.kind === "ball").length, 0);
});

test("the nurse heals across the counter and sets the return point", () => {
  const g = startOutside();
  g.party[0].hp = 1; g.party[0].status = "burn";
  g.map = "tram"; g.x = 4; g.y = 3; g.dir = "up";
  const r = G.interact(g);
  assert.equal(r.k, "heal");
  G.nurseHeal(g);
  assert.equal(g.party[0].hp, g.party[0].maxhp);
  assert.equal(g.party[0].status, null);
  assert.deepEqual(g.heal, { map: "tram", x: 4, y: 4 });
});

test("shop sells at list price and refuses when poor", () => {
  const g = G.newGame();
  g.money = 100;
  assert.ok(G.buy(g, "jar", 1));
  assert.equal(g.money, 40);
  assert.ok(!G.buy(g, "jar2", 1));
  assert.equal(g.money, 40);
});

test("items on the ground can be picked up once", () => {
  const g = startOutside();
  g.map = "duong1"; g.x = 16; g.y = 3; g.dir = "up";
  const r = G.interact(g);
  assert.equal(r.k, "item");
  const before = g.bag.potion;
  G.pickUp(g, r.npc);
  assert.equal(g.bag.potion, before + 2);
  assert.equal(G.interact(g), null);
});

test("signs read out", () => {
  const g = startOutside();
  g.x = 9; g.y = 11; g.dir = "up";
  assert.match(G.interact(g).lines[0], /LÀNG SƯƠNG/);
});

test("tall grass sometimes triggers a wild battle from the local table", () => {
  const g = startOutside();
  g.map = "duong1"; g.x = 16; g.y = 3; g.dir = "down";
  const names = new Set();
  let wild = 0;
  for (let i = 0; i < 400; i++) {
    g.x = 16; g.y = 3;
    const r = G.tryMove(g, "down", makeRng(i + 5));
    if (r.event && r.event.k === "wild") { wild++; names.add(r.event.mon.sp); assert.ok(r.event.mon.level >= 2 && r.event.mon.level <= 5); }
  }
  assert.ok(wild > 30 && wild < 90, `wild=${wild}`);
  assert.ok(names.size >= 3);
});

test("no wild battle when every monster has fainted, and none off the grass", () => {
  const g = startOutside();
  g.map = "duong1"; g.x = 16; g.y = 3;
  g.party[0].hp = 0;
  for (let i = 0; i < 100; i++) { g.x = 16; g.y = 3; assert.ok(!(G.tryMove(g, "down", makeRng(i)).event)); }
  g.party[0].hp = 5;
  g.x = 10; g.y = 3;
  for (let i = 0; i < 100; i++) { g.x = 10; g.y = 3; const r = G.tryMove(g, "down", makeRng(i)); assert.ok(!r.event || r.event.k !== "wild"); }
});

test("a trainer spots you in line and only once", () => {
  const g = startOutside();
  g.map = "duong1"; g.x = 4; g.y = 8; g.dir = "down";
  const r = G.tryMove(g, "down", makeRng(1));
  assert.equal(r.event.k, "trainer");
  assert.equal(r.event.npc.id, "cu_ti");
  const b = G.startTrainerBattle(g, r.event.npc);
  b.foes.forEach((f) => (f.hp = 0));
  b.over = "win";
  const out = G.finishBattle(g, b, r.event.npc);
  assert.ok(out.money > 0);
  assert.ok(g.defeated.cu_ti);
  g.x = 4; g.y = 8;
  assert.ok(!(G.tryMove(g, "down", makeRng(1)).event));
});

test("a wall between you and a trainer breaks the line of sight", () => {
  const g = startOutside();
  g.map = "duong1"; g.x = 4; g.y = 20;
  const cu = MAPS.duong1.npcs.find((n) => n.id === "cu_ti");
  assert.ok(!G.sees(g, cu));
});

test("losing sends you home healed with less money", () => {
  const g = startOutside();
  g.map = "duong1"; g.x = 10; g.y = 3; g.money = 200;
  g.party[0].hp = 0;
  const b = G.startWildBattle(g, createMonster("chuotlua", 3));
  b.over = "lose";
  const out = G.finishBattle(g, b);
  assert.ok(out.whiteout);
  assert.equal(g.map, "lang");
  assert.equal(g.party[0].hp, g.party[0].maxhp);
  assert.equal(g.money, 180);
});

test("beating the temple master sets the champion flag and shows the legend", () => {
  const g = startOutside();
  g.map = "den";
  const boss = MAPS.den.npcs.find((n) => n.kind === "boss");
  assert.ok(!G.visibleNpcs(g).some((n) => n.kind === "legend"));
  const b = G.startTrainerBattle(g, boss);
  b.over = "win";
  G.finishBattle(g, b, boss);
  assert.ok(g.flags.champion);
  assert.ok(G.visibleNpcs(g).some((n) => n.kind === "legend"));
});

test("caught monsters join the party, then overflow to the box", () => {
  const g = startOutside();
  for (let i = 0; i < 5; i++) assert.equal(G.catchMon(g, createMonster("chuotlua", 3)), "party");
  assert.equal(g.party.length, 6);
  assert.equal(G.catchMon(g, createMonster("cotrang", 3)), "box");
  assert.equal(g.box.length, 1);
  assert.ok(g.caught.includes("cotrang"));
});

test("evolution candidates are reported after a battle", () => {
  const g = startOutside();
  g.party[0].level = 16; g.party[0].exp = expForLevel(16);
  const b = G.startWildBattle(g, createMonster("chuotlua", 2));
  b.over = "run";
  assert.deepEqual(G.finishBattle(g, b).evolutions, [0]);
});

test("items heal outside battle only when useful", () => {
  const g = startOutside();
  assert.equal(G.useItemOutside(g, "potion", 0), null);
  g.party[0].hp = 3;
  assert.ok(G.useItemOutside(g, "potion", 0));
  assert.ok(g.party[0].hp > 3);
});

test("save data round-trips and rejects junk", () => {
  const g = startOutside();
  g.money = 777;
  const back = G.deserialize(G.serialize(g));
  assert.equal(back.money, 777);
  assert.equal(back.party[0].sp, "hon");
  assert.equal(G.deserialize("{nope"), null);
  assert.equal(G.deserialize(JSON.stringify({ v: 99 })), null);
});

test("a scripted playthrough: starter, wild fights and a level-up", () => {
  const g = G.newGame();
  G.takeStarter(g, "hon");
  const rng = makeRng(42);
  let wins = 0;
  for (let i = 0; i < 12; i++) {
    const b = G.startWildBattle(g, createMonster("chuotlua", 3));
    let guard = 0;
    while (!b.over && guard++ < 30) act(b, { k: "fight", idx: b.party[0].moves.length - 1 }, rng, g.bag);
    if (b.over === "win") wins++;
    G.healParty(g);
  }
  assert.ok(wins >= 10);
  assert.ok(g.party[0].level > 5);
});

test("balance: every starter line evolves and the boss team is a fair step up from the route trainers", async () => {
  const { SPECIES } = await import("../src/core/species.js");
  for (const s of ["hon", "quynhi", "choiloc"]) {
    const a = SPECIES[s], b = SPECIES[a.evolve.to];
    const sum = (x) => x.base.hp + x.base.atk + x.base.def + x.base.spd;
    assert.ok(sum(b) > sum(a) * 1.4, s);
  }
  const lv = (id) => Math.max(...MAPS.rung.npcs.concat(MAPS.duong1.npcs, MAPS.den.npcs).find((n) => n.id === id).trainer.party.map(([, l]) => l));
  assert.ok(lv("thay_van") > lv("nong") && lv("nong") > lv("cu_ti"));
});

test("a reasonable team can beat every trainer with a type advantage in play", async () => {
  const { createBattle, act } = await import("../src/core/battle.js");
  const rng = makeRng(77);
  for (const m of ["duong1", "rung", "den"]) for (const n of MAPS[m].npcs.filter((x) => x.trainer)) {
    const avg = Math.round(n.trainer.party.reduce((s, [, l]) => s + l, 0) / n.trainer.party.length);
    const team = ["hovien", "kimquy", "locling"].map((sp) => createMonster(sp, avg + 4));
    const b = createBattle({ party: team, foes: n.trainer.party.map(([sp, l]) => createMonster(sp, l)), trainer: { name: n.id } });
    let g = 0;
    while (!b.over && g++ < 200) {
      if (b.needSwitch) { act(b, { k: "switchIn", idx: b.party.findIndex((x) => x.hp > 0) }, rng, {}); continue; }
      const mv = b.party[b.a].moves; let best = 0; mv.forEach((x, i) => { if (x.pp > 0 && (mv[best].pp <= 0 || (i > best && x.pp > 0))) best = i; });
      act(b, { k: "fight", idx: best }, rng, {});
    }
    assert.equal(b.over, "win", `${n.id} should be beatable`);
  }
});

test("the shop only sells things with a price and the bag starts affordable", async () => {
  const { SHOP_STOCK, ITEMS } = await import("../src/core/items.js");
  for (const id of SHOP_STOCK) assert.ok(ITEMS[id].price > 0 && ITEMS[id].name);
  assert.ok(G.newGame().money >= ITEMS.jar.price * 3);
});
