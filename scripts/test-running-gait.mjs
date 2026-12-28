import assert from "node:assert/strict";
import { runningCadenceForPace, sampleRunningGait } from "./running-gait.mjs";

const stance = sampleRunningGait(Math.PI / 2);
const swing = sampleRunningGait(Math.PI * 1.5);
const wrapped = sampleRunningGait(Math.PI * 2);
const negativeWrapped = sampleRunningGait(-Math.PI / 2);

assert.equal(stance.footLift, 0, "stance phase keeps the foot on the treadmill");
assert.ok(swing.footLift >= 0.08, "swing phase visibly lifts the foot");
assert.ok(swing.knee > stance.knee + 0.7, "swing phase drives the knee much higher in forward-facing coordinates");
assert.ok(Math.abs(wrapped.hip - sampleRunningGait(0).hip) < 1e-9, "stride loops smoothly at 2π");
assert.ok(Math.abs(negativeWrapped.footLift - swing.footLift) < 1e-9, "negative phases wrap correctly");
assert.ok(runningCadenceForPace(3) > runningCadenceForPace(0), "higher pace increases cadence");
assert.ok(runningCadenceForPace(2) > 7.5 && runningCadenceForPace(2) < 9.5,
  "default pace produces a recognisable alternating running cadence");

const leftPushOff = sampleRunningGait(0);
const rightPushOff = sampleRunningGait(Math.PI);
assert.ok(leftPushOff.hip < 0 && rightPushOff.hip > 0,
  "forward-facing +Z gait starts with opposite forward/back hip sweeps");
assert.ok(swing.knee > 0,
  "swing knee flexion uses the forward-facing anatomy coordinate convention");
assert.ok(Math.abs(swing.ankle + (swing.hip + swing.knee)) < 0.25,
  "ankle counter-rotation keeps the foot near level during swing");

console.log("Running gait tests: 7 passed, 0 failed.");
