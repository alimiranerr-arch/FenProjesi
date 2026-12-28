import assert from "node:assert/strict";
import { resolveArmRigTarget } from "./arm-rig.mjs";

function part(name, system, x, y, width = 0.035, height = 0.045) {
  return {
    name,
    system,
    bounds: [
      [x - width / 2, y - height / 2, -0.04],
      [x + width / 2, y + height / 2, 0.04],
    ],
  };
}

assert.equal(resolveArmRigTarget(part("Left biceps brachii", "muscular", 0.19, 1.27), "left"), "shoulder");
assert.equal(resolveArmRigTarget(part("Left brachial vein", "venous", 0.19, 1.25), "left"), "shoulder");
assert.equal(resolveArmRigTarget(part("Left flexor carpi radialis", "muscular", 0.23, 0.99), "left"), "elbow");
assert.equal(resolveArmRigTarget(part("Right radial artery", "arterial", -0.23, 0.99), "right"), "elbow");
assert.equal(resolveArmRigTarget(part("Left palmar interosseous", "muscular", 0.29, 0.82), "left"), "wrist");
assert.equal(resolveArmRigTarget(part("Right biceps brachii", "muscular", 0.19, 1.27), "left"), null);
assert.equal(resolveArmRigTarget(part("Pectoralis major", "muscular", 0.16, 1.24), "left"), null);
assert.equal(resolveArmRigTarget(part("Left lung", "respiratory", 0.19, 1.27), "left"), null);
assert.equal(resolveArmRigTarget(part("Left ulnar nerve", "nervous", 0.23, 0.98), "left"), "elbow");
assert.equal(resolveArmRigTarget({ name: "Left radial artery", system: "arterial", bounds: [] }, "left"), null);

console.log("Arm rig tests: 10 passed.");
