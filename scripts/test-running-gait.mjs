import assert from "node:assert/strict";
import {
  runningCadenceForPace,
  sampleGaitForPace,
  sampleRunningGait,
  sampleWalkingGait,
} from "./running-gait.mjs";

const walkStance = sampleWalkingGait(Math.PI * 0.5);
const walkSwing = sampleWalkingGait(Math.PI * 1.6);
const runStance = sampleRunningGait(Math.PI / 2);
const runSwing = sampleRunningGait(Math.PI * 1.5);

assert.equal(walkStance.footLift, 0, "walking stance keeps the foot grounded");
assert.ok(walkSwing.footLift > 0.03, "walking swing lifts the foot without an exaggerated knee drive");
assert.ok(walkSwing.knee > walkStance.knee + 0.25, "walking swing bends the knee forward on the local -Z axis");
assert.ok(Math.abs(sampleWalkingGait(0).hip - sampleWalkingGait(Math.PI * 2).hip) < 1e-9,
  "walking stride loops at 2π");
assert.ok(Math.abs(sampleWalkingGait(-Math.PI / 2).footLift - sampleWalkingGait(Math.PI * 1.5).footLift) < 1e-9,
  "walking phase wraps correctly");

assert.equal(runStance.footLift, 0, "running stance keeps the foot grounded");
assert.ok(runSwing.footLift >= 0.08, "running swing visibly lifts the foot");
assert.ok(runSwing.knee > runStance.knee + 0.6, "running swing flexes the knee forward on the local -Z axis");
assert.ok(Math.abs(sampleRunningGait(0).hip - sampleRunningGait(Math.PI * 2).hip) < 1e-9,
  "running stride loops smoothly at 2π");

assert.ok(runningCadenceForPace(1) < runningCadenceForPace(2), "jog cadence is faster than walking");
assert.ok(runningCadenceForPace(2) < runningCadenceForPace(3), "running cadence increases with pace");
assert.ok(runningCadenceForPace(1) > 5 && runningCadenceForPace(1) < 6,
  "walking pace uses a slower, recognisable cadence");

const leftWalk = sampleGaitForPace(0.7, 1);
const rightWalk = sampleGaitForPace(0.7 + Math.PI, 1);
assert.ok(Math.abs(leftWalk.hip - rightWalk.hip) > 0.2, "the legs alternate during walking");
assert.equal(sampleGaitForPace(0.4, 1).footLift, sampleWalkingGait(0.4).footLift,
  "pace one selects the walking profile");
assert.equal(sampleGaitForPace(0.4, 2).footLift, sampleRunningGait(0.4).footLift,
  "faster paces select the running profile");

console.log("Running gait tests: 14 passed, 0 failed.");
