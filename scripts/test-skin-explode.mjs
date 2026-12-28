import assert from "node:assert/strict";
import { getSkinExplodeOffset } from "./skin-explode.mjs";

const segments = [
  "head", "torso",
  "left-upper-arm", "left-forearm", "left-hand",
  "right-upper-arm", "right-forearm", "right-hand",
  "left-thigh", "left-lower-leg", "left-foot",
  "right-thigh", "right-lower-leg", "right-foot"
];

function run(name, fn) {
  fn();
  console.log("PASS  " + name);
}

run("all 14 rigid skin regions have explicit separation paths", () => {
  for (const id of segments) {
    const offset = getSkinExplodeOffset(id, 1);
    assert.equal(offset.length, 3);
    assert.ok(offset.some(value => value !== 0), id + " must separate");
    assert.ok(offset.every(Number.isFinite), id + " offset must be finite");
  }
});

run("skin separation starts at the exact rest pose", () => {
  for (const id of segments) assert.deepEqual(getSkinExplodeOffset(id, 0), [0, 0, 0]);
});

run("skin separation scales continuously and clamps to the slider range", () => {
  const full = getSkinExplodeOffset("left-forearm", 1);
  const half = getSkinExplodeOffset("left-forearm", .5);
  assert.deepEqual(half, full.map(value => value * .5));
  assert.deepEqual(getSkinExplodeOffset("left-forearm", 2), full);
  assert.deepEqual(getSkinExplodeOffset("left-forearm", -1), [0, 0, 0]);
});

run("left and right limb regions separate in opposite directions", () => {
  for (const pair of [["left-upper-arm", "right-upper-arm"], ["left-thigh", "right-thigh"]]) {
    assert.equal(getSkinExplodeOffset(pair[0], 1)[0], -getSkinExplodeOffset(pair[1], 1)[0]);
  }
});

run("unknown regions remain stationary instead of receiving a guessed offset", () => {
  assert.deepEqual(getSkinExplodeOffset("unknown", 1), [0, 0, 0]);
});

console.log("\nRigid skin explode tests: 5 passed, 0 failed.");
