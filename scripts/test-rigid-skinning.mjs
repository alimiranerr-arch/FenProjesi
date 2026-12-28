import assert from "node:assert/strict";
import { blendRigidPoint } from "./rigid-skinning.mjs";

function poses(count = 15) {
  const data = new Float64Array(count * 7);
  for (let i = 0; i < count; i++) data[i * 7 + 3] = 1;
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
  const out = blendRigidPoint(1, 2, 3, poses(8), new Float64Array(6), 0, 6, 0);
  near(out[0], 1); near(out[1], 2); near(out[2], 3);
});

run("rigid translation is applied without changing local shape", () => {
  const p = poses(8);
  p[1 * 7 + 4] = 2;
  p[1 * 7 + 5] = -1;
  const weights = new Float64Array([1, 0, 0, 0, 0, 0]);
  const out = blendRigidPoint(1, 2, 3, p, weights, 0, 6, 0);
  near(out[0], 3); near(out[1], 1); near(out[2], 3);
});

run("a single quarter-turn rotates a vertex rigidly", () => {
  const p = poses(8), half = Math.SQRT1_2;
  p[7] = 0; p[8] = 0; p[9] = half; p[10] = half;
  const weights = new Float64Array([1, 0, 0, 0, 0, 0]);
  const out = blendRigidPoint(1, 0, 0, p, weights, 0, 6, 0);
  near(out[0], 0); near(out[1], 1); near(out[2], 0);
});

run("dual-quaternion blend keeps a shared joint pivot fixed", () => {
  const p = poses(5);
  const pivot = { x: .8, y: -.2, z: .3 };
  const setRotationAroundPivot = (index, angle) => {
    const offset = index * 7;
    const halfAngle = angle / 2;
    const qz = Math.sin(halfAngle), qw = Math.cos(halfAngle);
    const cosine = Math.cos(angle), sine = Math.sin(angle);
    p[offset + 2] = qz;
    p[offset + 3] = qw;
    p[offset + 4] = pivot.x - (cosine * pivot.x - sine * pivot.y);
    p[offset + 5] = pivot.y - (sine * pivot.x + cosine * pivot.y);
  };
  setRotationAroundPivot(1, Math.PI / 3);
  setRotationAroundPivot(2, -Math.PI / 3);
  const weights = new Float64Array([.5, .5]);
  const out = blendRigidPoint(pivot.x, pivot.y, pivot.z, p, weights, 0, 2, 0);
  near(out[0], pivot.x, 1e-5);
  near(out[1], pivot.y, 1e-5);
  near(out[2], pivot.z, 1e-5);
});

run("opposite quaternion signs represent the same rigid transform", () => {
  const p = poses(8), half = Math.SQRT1_2;
  p[7] = 0; p[8] = 0; p[9] = half; p[10] = half;
  p[14] = 0; p[15] = 0; p[16] = -half; p[17] = -half;
  p[11] = 2; p[18] = 2;
  const weights = new Float64Array([.5, .5, 0, 0, 0, 0]);
  const out = blendRigidPoint(1, 0, 0, p, weights, 0, 6, 0);
  near(out[0], 2 / Math.SQRT2, 1e-5);
  near(out[1], 1 / Math.SQRT2, 1e-5);
  near(out[2], 0);
});

run("head and arm weights remain finite together", () => {
  const p = poses(8);
  const weights = new Float64Array([.25, .25, .1, 0, 0, 0]);
  const out = blendRigidPoint(.2, .3, .4, p, weights, 0, 6, .2);
  assert.ok([...out].every(Number.isFinite));
  near(out[0], .2); near(out[1], .3); near(out[2], .4);
});

run("leg joint rotation deforms the outer skin in the running stride", () => {
  const p = poses(15), half = Math.SQRT1_2;
  const legJointIndex = 7; // first lower-body joint after six arm joints
  const offset = legJointIndex * 7;
  p[offset] = 0; p[offset + 1] = 0; p[offset + 2] = half; p[offset + 3] = half;
  const weights = new Float64Array(13);
  weights[6] = 1;
  const out = blendRigidPoint(1, 0, 0, p, weights, 0, 13, 0);
  near(out[0], 0); near(out[1], 1); near(out[2], 0);
});

run("torso driver can move the outer skin with a run bounce", () => {
  const p = poses(15);
  const torsoPoseIndex = 13; // six arms, six legs, then torso
  p[torsoPoseIndex * 7 + 5] = .01;
  const weights = new Float64Array(13);
  weights[12] = 1;
  const out = blendRigidPoint(.1, .4, .2, p, weights, 0, 13, 0);
  near(out[0], .1); near(out[1], .41); near(out[2], .2);
});

console.log("\nRigid skinning tests: 8 passed, 0 failed.");
