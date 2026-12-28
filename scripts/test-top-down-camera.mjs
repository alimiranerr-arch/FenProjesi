import assert from "node:assert/strict";
import { getTopDownCameraFrustum } from "./top-down-camera.mjs";

const portrait = getTopDownCameraFrustum(166, 205);
assert.equal(portrait.top, 0.93);
assert.equal(portrait.bottom, -0.93);
assert.ok(Math.abs(portrait.left + 0.7526341463) < 1e-8);
assert.ok(Math.abs(portrait.right - 0.7526341463) < 1e-8);

const desktop = getTopDownCameraFrustum(218, 254);
assert.ok(Math.abs(desktop.left + 0.7988976378) < 1e-8);
assert.ok(Math.abs(desktop.right - 0.7988976378) < 1e-8);
assert.equal(desktop.top, 0.93);
assert.equal(desktop.bottom, -0.93);

assert.throws(() => getTopDownCameraFrustum(0, 200), RangeError);
assert.throws(() => getTopDownCameraFrustum(200, 0), RangeError);
assert.throws(() => getTopDownCameraFrustum(200, 200, 0), RangeError);
console.log("Top-down camera frustum tests: 11 passed.");
