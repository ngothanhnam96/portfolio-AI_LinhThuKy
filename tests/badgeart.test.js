// The badges are drawn by code, so the drawing itself is worth a test: in Node there is no
// canvas to look at, but a stand-in context still catches NaN coordinates, undefined
// colours and an unbalanced save/restore — the three ways this kind of code breaks quietly.
import test from "node:test";
import assert from "node:assert/strict";
import { fakeCtx, assertClean } from "./support/ctx.js";
import { drawBadge } from "../src/ui/menus.js";
import { BADGE_IDS, BADGES } from "../src/core/badges.js";
import { TYPES } from "../src/core/types.js";

test("every badge has a shape and an element colour to draw it in", () => {
  const shapes = new Set();
  for (const id of BADGE_IDS) {
    const b = BADGES[id];
    assert.ok(b.shape, `${id} has no shape`);
    assert.ok(TYPES[b.type], `${id} has no such element: ${b.type}`);
    assert.ok(b.name && b.trial && b.giver && b.info && b.line, `${id} is missing its text`);
    shapes.add(b.shape);
  }
  assert.equal(shapes.size, BADGE_IDS.length, "each badge looks different from the others");
});

test("each badge draws cleanly, earned and unearned", () => {
  for (const id of BADGE_IDS) {
    for (const earned of [true, false]) {
      const ctx = fakeCtx();
      drawBadge(ctx, id, 240, 160, 34, earned);
      assertClean(ctx, assert, `${id} (${earned ? "earned" : "locked"})`);
      assert.ok(ctx.calls.includes("fill") && ctx.calls.includes("stroke"), `${id} drew nothing`);
    }
  }
});

test("a badge drawn at any size stays finite", () => {
  for (const r of [8, 13, 34, 56]) {
    const ctx = fakeCtx();
    for (const id of BADGE_IDS) drawBadge(ctx, id, 100, 100, r, true);
    assertClean(ctx, assert, `radius ${r}`);
  }
});
