// The box, the badges and the hall of fame: the three things a playthrough leaves behind.
import test from "node:test";
import assert from "node:assert/strict";
import * as G from "../src/core/game.js";
import { MAPS } from "../src/core/world.js";
import { BADGES, BADGE_IDS, TRIAL_BADGES, badgeCount, trialCount, missingTrials } from "../src/core/badges.js";
import { createMonster } from "../src/core/monster.js";
import { makeRng } from "../src/core/rng.js";

function started() {
  const g = G.newGame();
  G.takeStarter(g, "hon");
  g.flags.gift = true;
  return g;
}
const fill = (g, n) => { while (g.party.length < n) g.party.push(createMonster("chuotlua", 5)); return g; };
const beat = (g, npc, now = 0) => { const b = G.startTrainerBattle(g, npc); b.over = "win"; return G.finishBattle(g, b, npc, now); };
const trainerIn = (map, id) => MAPS[map].npcs.find((n) => n.id === id);

// ---------- kho linh thú ----------

test("a creature caught with a full party can be taken back out of the box", () => {
  const g = fill(started(), 6);
  assert.equal(G.catchMon(g, createMonster("cotrang", 7)), "box");
  assert.equal(g.box.length, 1);
  // The party is full, so it has to come out in a trade, not a withdrawal.
  assert.equal(G.boxWithdraw(g, 0), false);
  assert.ok(G.boxDeposit(g, 5));
  assert.equal(g.party.length, 5);
  assert.ok(G.boxWithdraw(g, 0));          // slot 0 is the one that overflowed
  assert.equal(g.party.at(-1).sp, "cotrang");
  assert.equal(g.box.length, 1);
});

test("a one-for-one trade keeps the party the same size", () => {
  const g = fill(started(), 6);
  g.box.push(createMonster("senreu", 9));
  assert.ok(G.boxSwap(g, 2, 0));
  assert.equal(g.party.length, 6);
  assert.equal(g.box.length, 1);
  assert.equal(g.party[2].sp, "senreu");
  assert.equal(g.box[0].sp, "chuotlua");
});

test("the box will not take your last linh thú, or leave you only fainted ones", () => {
  const g = started();
  assert.equal(G.depositReason(g, 0), "last");
  assert.equal(G.boxDeposit(g, 0), false);
  assert.equal(g.party.length, 1);

  const h = fill(started(), 2);
  h.party[1].hp = 0;                       // the other one is out cold
  assert.equal(G.depositReason(h, 0), "faint");
  assert.equal(G.boxDeposit(h, 0), false);
  assert.equal(G.depositReason(h, 1), null); // sending the fainted one away is fine
  assert.ok(G.boxDeposit(h, 1));
});

test("a fainted creature cannot be traded in for the last one standing", () => {
  const g = started();
  g.box.push(createMonster("senreu", 9));
  g.box[0].hp = 0;
  assert.equal(G.boxSwap(g, 0, 0), false);
  g.box[0].hp = 10;
  assert.ok(G.boxSwap(g, 0, 0));
});

test("stored creatures keep their hp, status and experience", () => {
  const g = fill(started(), 2);
  const m = g.party[1];
  m.hp = 3; m.status = "burn"; m.exp = 123;
  G.boxDeposit(g, 1);
  G.boxWithdraw(g, 0);
  const back = g.party.at(-1);
  assert.equal(back.hp, 3);
  assert.equal(back.status, "burn");
  assert.equal(back.exp, 123);
});

// ---------- huy hiệu ----------

test("each trial hands over its badge, once", () => {
  const g = started();
  g.map = "rung";
  for (const [id, badge] of [["nong", "dat"], ["co_may", "gio"], ["co_bo", "nuoc"]]) {
    const npc = trainerIn("rung", id);
    assert.equal(npc.badge, badge);
    assert.equal(beat(g, npc).badge, badge);
    assert.ok(g.badges.includes(badge));
    assert.equal(beat(g, npc).badge, null);   // a rematch grants nothing
  }
  assert.equal(trialCount(g), 3);
  assert.equal(badgeCount(g), 3);
});

test("the temple door stays shut until all three trials are done", () => {
  const g = started();
  g.map = "rung";
  const door = MAPS.rung.warps.find((w) => w.to === "den");
  assert.equal(door.reqTrials, 3);
  assert.ok(G.gateReason(g, door).includes("Thử Thách"));
  assert.equal(missingTrials(g).length, 3);

  g.badges = ["dat", "gio"];
  const left = G.gateReason(g, door);
  assert.ok(left && left.includes(BADGES.nuoc.name));  // it names what is still missing

  g.badges = [...TRIAL_BADGES];
  assert.equal(G.gateReason(g, door), null);
});

test("walking into the temple door is refused and does not move you", () => {
  const g = started();
  g.map = "rung"; g.x = 24; g.y = 3; g.dir = "up";
  const r = G.tryMove(g, "up", makeRng(1));
  assert.equal(r.moved, false);
  assert.equal(r.event.k, "gate");
  assert.equal(g.y, 3);

  g.badges = [...TRIAL_BADGES];
  const ok = G.tryMove(g, "up", makeRng(1));
  assert.equal(ok.event.k, "warp");
});

test("the temple master's badge comes with the champion flag", () => {
  const g = started();
  g.badges = [...TRIAL_BADGES];
  g.map = "den";
  const out = beat(g, trainerIn("den", "thay_van"));
  assert.equal(out.badge, "may");
  assert.equal(badgeCount(g), BADGE_IDS.length);
  assert.ok(g.flags.champion);
});

// ---------- sảnh danh vọng ----------

test("beating the temple master writes the team into the hall of fame", () => {
  const g = fill(started(), 3);
  g.badges = [...TRIAL_BADGES];
  g.steps = 1234;
  g.map = "den";
  const out = beat(g, trainerIn("den", "thay_van"), Date.UTC(2026, 11, 22));
  assert.equal(g.hall.length, 1);
  assert.equal(out.hall, g.hall[0]);
  const e = g.hall[0];
  assert.equal(e.no, 1);
  assert.equal(e.date, "2026-12-22");
  assert.equal(e.steps, 1234);
  assert.equal(e.party.length, 3);
  assert.deepEqual(e.party[0], { sp: "hon", level: 5 });
  assert.equal(e.badges.length, 4);
});

test("the hall entry is a snapshot: later changes do not rewrite history", () => {
  const g = fill(started(), 2);
  g.badges = [...TRIAL_BADGES];
  g.map = "den";
  beat(g, trainerIn("den", "thay_van"));
  const before = JSON.parse(JSON.stringify(g.hall[0]));
  g.party[0].level = 50;
  g.party[0].sp = "vanlong";
  G.boxDeposit(g, 1);
  g.steps += 500;
  assert.deepEqual(g.hall[0], before);
});

test("losing to the temple master records nothing", () => {
  const g = started();
  g.badges = [...TRIAL_BADGES];
  g.map = "den";
  const npc = trainerIn("den", "thay_van");
  const b = G.startTrainerBattle(g, npc);
  b.over = "lose";
  const out = G.finishBattle(g, b, npc);
  assert.equal(out.hall, null);
  assert.equal(g.hall.length, 0);
  assert.ok(!g.flags.champion);
});

// ---------- saves ----------

test("the box, badges and hall survive a save and load", () => {
  const g = fill(started(), 2);
  g.badges = [...TRIAL_BADGES];
  g.map = "den";
  beat(g, trainerIn("den", "thay_van"));
  G.boxDeposit(g, 1);
  const back = G.deserialize(G.serialize(g));
  assert.deepEqual(back.badges, g.badges);
  assert.deepEqual(back.hall, g.hall);
  assert.equal(back.box.length, 1);
  assert.equal(back.box[0].sp, "chuotlua");
});

test("a save from before badges existed still loads, and a champion keeps their title", () => {
  const old = started();
  old.v = 1;
  old.flags.champion = true;
  delete old.badges; delete old.hall;
  const g = G.deserialize(JSON.stringify(old));
  assert.ok(g, "a v1 save is migrated, not thrown away");
  assert.equal(g.v, G.SAVE_VERSION);
  assert.equal(badgeCount(g), BADGE_IDS.length, "a champion from v1 is given the badges they earned");
  assert.equal(g.hall.length, 1, "and an entry in the hall for the run they finished");
  assert.ok(Array.isArray(g.box));
});

test("a plain v1 save loads without inventing badges", () => {
  const old = started();
  old.v = 1;
  delete old.badges; delete old.hall;
  const g = G.deserialize(JSON.stringify(old));
  assert.equal(badgeCount(g), 0);
  assert.equal(g.hall.length, 0);
});
