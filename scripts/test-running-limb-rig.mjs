import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolveRunningLegTarget } from "./running-limb-rig.mjs";

function part(name, system, x, y, z = 0, width = 0.04, height = 0.06, depth = 0.05) {
  return {
    name,
    system,
    bounds: [
      [x - width / 2, y - height / 2, z - depth / 2],
      [x + width / 2, y + height / 2, z + depth / 2],
    ],
  };
}

assert.deepEqual(resolveRunningLegTarget(part("Left gluteus medius", "muscular", 0.105, 0.90, -0.04)), { side: "left", joint: "hip" });
assert.deepEqual(resolveRunningLegTarget(part("Right gastrocnemius", "muscular", -0.09, 0.35, -0.05)), { side: "right", joint: "knee" });
assert.deepEqual(resolveRunningLegTarget(part("Left flexor hallucis brevis", "muscular", 0.09, 0.03, 0.055)), { side: "left", joint: "ankle" });
assert.deepEqual(resolveRunningLegTarget(part("Left anterior tibial artery", "arterial", 0.087, 0.24, -0.016)), { side: "left", joint: "knee" });
assert.deepEqual(resolveRunningLegTarget(part("Unlabelled lower-limb structure", "skeletal", 0.09, 0.28, -0.01)), { side: "left", joint: "knee" }, "spatial fallback keeps unnamed atlas structures moving with the leg");
assert.deepEqual(resolveRunningLegTarget(part("Right deep femoral vein", "venous", -0.06, 0.72, 0.02)), { side: "right", joint: "hip" });
assert.equal(resolveRunningLegTarget(part("Left ulnar artery", "arterial", 0.19, 1.10, -0.02)), null);
assert.equal(resolveRunningLegTarget(part("Pectoralis major", "muscular", 0.15, 1.30, 0.03)), null);
assert.equal(resolveRunningLegTarget(part("Left renal artery", "arterial", 0.086, 1.08, -0.03)), null);
assert.equal(resolveRunningLegTarget(part("Left hip bone", "skeletal", 0.08, 0.85, -0.01)), null);
assert.equal(resolveRunningLegTarget({ name: "Left tibial nerve", system: "nervous", bounds: [] }), null);

const atlas = JSON.parse(readFileSync(new URL("../models/atlas.json", import.meta.url), "utf8"));
const assigned = atlas.parts.map((entry) => ({ entry, target: resolveRunningLegTarget(entry) })).filter((item) => item.target);
const bySystem = new Map();
for (const item of assigned) bySystem.set(item.entry.system, (bySystem.get(item.entry.system) || 0) + 1);
assert.ok(assigned.length >= 300, "at least 300 real atlas limb parts should be assigned to a leg pivot");
assert.ok((bySystem.get("arterial") || 0) + (bySystem.get("venous") || 0) >= 100, "leg arteries and veins should follow the moving limb");
assert.ok((bySystem.get("muscular") || 0) >= 65, "leg muscles should follow the moving limb");
assert.ok(assigned.every(({ target }) => ["left", "right"].includes(target.side) && ["hip", "knee", "ankle"].includes(target.joint)));

console.log("Running leg rig tests: 10 targeted checks plus atlas coverage passed.");
