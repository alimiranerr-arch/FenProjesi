import assert from "node:assert/strict";
import { partitionSkinTriangles } from "./rigid-skin-groups.mjs";

function run(name, fn) {
  fn();
  console.log("PASS  " + name);
}
const regions = [
  { id: "left-arm", a: [1, 0, 0], b: [1, 2, 0], radius: .3 },
  { id: "right-leg", a: [-1, 0, 0], b: [-1, 1, 0], radius: .3 }
];

run("each complete triangle is assigned to exactly one rigid group", () => {
  const positions = new Float32Array([
    1, .2, 0, 1.1, .2, 0, .9, .2, 0,
    -1, .4, 0, -1.1, .4, 0, -.9, .4, 0,
    0, 1.6, 0, .1, 1.6, 0, -.1, 1.6, 0,
    0, .7, .3, .1, .7, .3, -.1, .7, .3
  ]);
  const indices = Uint16Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const groups = partitionSkinTriangles(positions, indices, regions);
  assert.equal(groups["left-arm"].length, 3);
  assert.equal(groups["right-leg"].length, 3);
  assert.equal(groups.head.length, 3);
  assert.equal(groups.torso.length, 3);
  const totalIndices = Object.values(groups).reduce((sum, group) => sum + group.length, 0);
  assert.equal(totalIndices, indices.length);
});

run("rigid grouping does not split a triangle across a joint boundary", () => {
  const positions = new Float32Array([
    .99, .95, 0, 1.01, 1.05, 0, 1.02, .98, .01
  ]);
  const groups = partitionSkinTriangles(positions, Uint16Array.from([0, 1, 2]), regions);
  const assigned = Object.entries(groups).filter(([, group]) => group.length > 0);
  assert.equal(assigned.length, 1);
  assert.equal(assigned[0][1].length, 3);
});

run("malformed geometry and missing vertex indices are rejected", () => {
  assert.throws(() => partitionSkinTriangles([0, 0], [0, 1, 2], regions), /xyz/);
  assert.throws(() => partitionSkinTriangles([0, 0, 0], [0, 1, 2], regions), /missing vertex/);
});

console.log("\nRigid skin grouping tests: 3 passed, 0 failed.");
