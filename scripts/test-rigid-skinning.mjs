import assert from "node:assert/strict";
import { blendRigidPoint } from "./rigid-skinning.mjs";

function poses() {
  const data = new Float64Array(8 * 7);
  data[3] = 1; // identity base pose
  for (let i = 1; i < 8; i++) data[i * 7 + 3] = 1;
  return data;
}
function near(actual, expected, epsilon = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= epsilon, `expected ${expected}, got ${actual}`);
}
function run(name, fn) {
  fn();
  console.log("PASS  " + name);
}

run("identity pose leaves a vertex unchanged", () => {
  const out = blendRigidPoint(1, 2, 3, poses(), new Float64Array(6), 0, 0);
  near(out[0], 1); near(out[1], 2); near(out[2], 3);
});

run("rigid translation is applied without changing local shape", () => {
  const p = poses();
  p[1 * 7 + 4] = 2;
  p[1 * 7 + 5] = -1;
  const weights = new Float64Array([1, 0, 0, 0, 0, 0]);
  const out = blendRigidPoint(1, 2, 3, p, weights, 0, 0);
  near(out[0], 3); near(out[1], 1); near(out[2], 3);
});

run("a single quarter-turn rotates a vertex rigidly", () => {
  const p = poses(), half = Math.SQRT1_2;
  p[7] = 0; p[8] = 0; p[9] = half; p[10] = half;
  const weights = new Float64Array([1, 0, 0, 0, 0, 0]);
  const out = blendRigidPoint(1, 0, 0, p, weights, 0, 0);
  near(out[0], 0); near(out[1], 1); near(out[2], 0);
});

run("blending two joint rotations preserves vertex radius", () => {
  const p = poses(), half = Math.SQRT1_2;
  p[7] = 0; p[8] = 0; p[9] = half; p[10] = half;
  const weights = new Float64Array([.5, .5, 0, 0, 0, 0]);
  const out = blendRigidPoint(1, 0, 0, p, weights, 0, 0);
  near(Math.hypot(out[0], out[1], out[2]), 1);
  near(out[0], Math.SQRT1_2); near(out[1], Math.SQRT1_2);
});

run("opposite quaternion signs represent the same rotation", () => {
  const p = poses(), half = Math.SQRT1_2;
  p[7] = 0; p[8] = 0; p[9] = half; p[10] = half;
  p[14] = 0; p[15] = 0; p[16] = -half; p[17] = -half;
  const weights = new Float64Array([.5, .5, 0, 0, 0, 0]);
  const out = blendRigidPoint(1, 0, 0, p, weights, 0, 0);
  near(out[0], 0); near(out[1], 1); near(out[2], 0);
});

run("head and arm weights remain finite together", () => {
  const p = poses();
  const weights = new Float64Array([.25, .25, .1, 0, 0, 0]);
  const out = blendRigidPoint(.2, .3, .4, p, weights, 0, .2);
  assert.ok([...out].every(Number.isFinite));
  near(out[0], .2); near(out[1], .3); near(out[2], .4);
});

console.log("\nRigid skinning tests: 6 passed, 0 failed.");
