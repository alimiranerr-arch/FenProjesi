import assert from "node:assert/strict";
import { resumeFoodAfterMode, suspendFoodForMode } from "./simulation-mode.mjs";

const active = suspendFoodForMode({
  running: true, paused: false, clock: 12.75, stageIndex: 4,
  particleVisible: true, markerVisible: true,
});
assert.equal(active.suspended.paused, true, "opening another simulation pauses active eating");
assert.equal(active.suspended.clock, 12.75, "pause keeps the exact digestion clock");
assert.equal(active.suspended.stageIndex, 4, "pause keeps the current digestion stage");
assert.equal(active.suspended.particleVisible, false, "food is hidden while the other simulation is active");

const resumed = resumeFoodAfterMode(active.snapshot, {
  running: true, paused: true, clock: 12.75, stageIndex: 4,
});
assert.equal(resumed.paused, false, "a previously running meal resumes after the other mode closes");
assert.equal(resumed.clock, 12.75, "resuming does not reset digestion progress");
assert.equal(resumed.stageIndex, 4, "resuming keeps the current organ stage");
assert.equal(resumed.particleVisible, true, "food is restored after the other mode closes");
assert.equal(resumed.markerVisible, true, "food tracking marker is restored with the food");

const userPaused = suspendFoodForMode({
  running: true, paused: true, clock: 9, stageIndex: 2,
  particleVisible: true, markerVisible: true,
});
const staysPaused = resumeFoodAfterMode(userPaused.snapshot, {
  running: true, paused: true, clock: 9, stageIndex: 2,
});
assert.equal(staysPaused.paused, true, "a user-paused meal stays paused after mode switching");

const completed = suspendFoodForMode({
  running: false, paused: false, clock: 30, stageIndex: 9,
  particleVisible: false, markerVisible: false,
});
const completedRestored = resumeFoodAfterMode(completed.snapshot, {
  running: false, paused: true, clock: 30, stageIndex: 9,
});
assert.equal(completedRestored.paused, false, "completed digestion does not become stuck paused");
assert.equal(completedRestored.clock, 30, "completed progress remains unchanged");

console.log("Simulation mode tests: 13 passed, 0 failed.");
