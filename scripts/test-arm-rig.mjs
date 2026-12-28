import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolveArmRigTarget } from "./arm-rig.mjs";

function part(name, system, x, y, z = 0, width = 0.035, height = 0.045, depth = 0.04) {
  return {
    name,
    system,
    bounds: [
      [x - width / 2, y - height / 2, z - depth / 2],
      [x + width / 2, y + height / 2, z + depth / 2],
    ],
  };
}

assert.equal(resolveArmRigTarget(part("Left biceps brachii", "muscular", 0.19, 1.27, -0.02), "left"), "shoulder");
assert.equal(resolveArmRigTarget(part("Left brachial vein", "venous", 0.19, 1.25, -0.015), "left"), "shoulder");
assert.equal(resolveArmRigTarget(part("Left flexor carpi radialis", "muscular", 0.23, 0.99, 0.015), "left"), "elbow");
assert.equal(resolveArmRigTarget(part("Right radial artery", "arterial", -0.23, 0.99, 0.015), "right"), "elbow");
assert.equal(resolveArmRigTarget(part("Left palmar interosseous", "muscular", 0.29, 0.82, 0.055), "left"), "wrist");
assert.equal(resolveArmRigTarget(part("Left scaphoid", "skeletal", 0.26, 0.88, 0.02), "left"), "wrist");
assert.equal(resolveArmRigTarget(part("Left subscapularis", "muscular", 0.115, 1.338, -0.049), "left"), "shoulder");

// A geometry/label disagreement is resolved using the actual atlas position.
assert.equal(resolveArmRigTarget(part("Left flexor pollicis brevis", "muscular", -0.279, 0.858, 0.039), "right"), "wrist");
assert.equal(resolveArmRigTarget(part("Pectoralis major", "muscular", 0.16, 1.24, 0.02), "left"), null);
assert.equal(resolveArmRigTarget(part("Left lateral thoracic vein", "venous", 0.13, 1.284, 0.029), "left"), null);
assert.equal(resolveArmRigTarget(part("Right posterior segmental branch of renal artery", "arterial", -0.086, 1.084, -0.029), "right"), null);
assert.equal(resolveArmRigTarget(part("Left femoral artery", "arterial", 0.098, 0.86, -0.007), "left"), null);
assert.equal(resolveArmRigTarget(part("Left lung", "respiratory", 0.19, 1.27), "left"), null);
assert.equal(resolveArmRigTarget({ name: "Left radial artery", system: "arterial", bounds: [] }, "left"), null);

const atlas = JSON.parse(readFileSync(new URL("../models/atlas.json", import.meta.url), "utf8"));
const systems = new Set(["muscular", "arterial", "venous", "skeletal", "connective", "nervous", "lymphatic"]);
const armLike = /(arm|hand|finger|thumb|wrist|carpal|metacarp|phalanx|humerus|radius|ulna|brachial|antebrachial|deltoid|biceps|triceps|brachialis|pronator|supinator|flexor|extensor|palmar|interosse|lumbrical|thenar|hypothenar|scapul|clavicl|axillary|radial|ulnar|cephalic|basilic|artery|vein|vascular|nerve|tendon|ligament|elbow|forearm|shoulder|infraspinatus|supraspinatus|subscapularis|teres|capitate|hamate|lunate|pisiform|scaphoid|trapez|triquetr|acromial|coracoid)/i;
const candidates = atlas.parts.filter((entry) => {
  if (!systems.has(entry.system) || !armLike.test(entry.name)) return false;
  const x = (entry.bounds[0][0] + entry.bounds[1][0]) / 2;
  const y = (entry.bounds[0][1] + entry.bounds[1][1]) / 2;
  return y > 0.68 && y < 1.5 && Math.abs(x) > 0.07 && Math.abs(x) < 0.4;
});
let assigned = 0, vessels = 0;
for (const entry of candidates) {
  const x = (entry.bounds[0][0] + entry.bounds[1][0]) / 2;
  const side = x > 0 ? "left" : "right";
  if (resolveArmRigTarget(entry, side)) {
    assigned++;
    if (entry.system === "arterial" || entry.system === "venous") vessels++;
  }
}
assert.ok(assigned >= 340, "the real anatomy atlas should attach at least 340 arm-region parts");
assert.ok(vessels >= 140, "arm arteries and veins should be attached to a joint pivot");

console.log("Arm rig tests: 15 targeted checks plus atlas coverage passed.");
