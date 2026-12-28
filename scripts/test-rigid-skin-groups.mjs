import assert from "node:assert/strict";
import { partitionSkinTriangles } from "./rigid-skin-groups.mjs";

let passed = 0;
function run(name, fn) {
  fn();
  passed++;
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

run("a triangle crossing the arm boundary follows its nearest arm corner", () => {
  const boundaryRegions = [
    { id: "arm", a: [0, 0, 0], b: [0, 1, 0], radius: .1 }
  ];
  const positions = new Float32Array([
    .08, .2, 0, .22, .2, 0, .22, .3, 0
  ]);
  const groups = partitionSkinTriangles(positions, Uint16Array.from([0, 1, 2]), boundaryRegions);
  assert.equal(groups.arm.length, 3);
  assert.equal(groups.torso.length, 0);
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


run("anatomical right arm outer skin stays inside the right arm groups at shoulder and elbow", () => {
  const rightArmRegions = [
    { id: "right-upper-arm", a: [-.17, 1.39, -.02], b: [-.205, 1.10, -.015], radius: .18 },
    { id: "right-forearm", a: [-.205, 1.10, -.015], b: [-.25, .875, .035], radius: .15 },
    { id: "right-hand", a: [-.25, .875, .035], b: [-.32, .76, .17], radius: .14 }
  ];
  const positions = new Float32Array([
    -.285, 1.22, -.02, -.285, 1.23, -.015, -.285, 1.21, -.025,
    -.315, .99, .045, -.315, 1.00, .05, -.315, .98, .04
  ]);
  const groups = partitionSkinTriangles(
    positions,
    Uint16Array.from([0, 1, 2, 3, 4, 5]),
    rightArmRegions
  );
  assert.equal(groups["right-upper-arm"].length, 3);
  assert.equal(groups["right-forearm"].length, 3);
  assert.equal(groups.torso.length, 0);
});

run("nearby centerline torso skin is not captured by the wide right-arm radius", () => {
  const wideRightArm = [
    { id: "right-upper-arm", a: [-.17, 1.39, -.02], b: [-.205, 1.10, -.015], radius: .18, side: "right", sideBoundary: .12 }
  ];
  const positions = new Float32Array([
    -.12, 1.22, -.02, -.08, 1.23, -.015, -.06, 1.21, -.025
  ]);
  const groups = partitionSkinTriangles(positions, Uint16Array.from([0, 1, 2]), wideRightArm);
  assert.equal(groups["right-upper-arm"].length, 0);
  assert.equal(groups.torso.length, 3);
});

run("both arms leave the central chest skin attached to the torso", () => {
  const armRegions = [
    { id: "left-upper-arm", a: [.17, 1.39, -.02], b: [.205, 1.10, -.015], radius: .105, side: "left", sideBoundary: .12 },
    { id: "right-upper-arm", a: [-.17, 1.39, -.02], b: [-.205, 1.10, -.015], radius: .18, side: "right", sideBoundary: .12 }
  ];
  const positions = new Float32Array([
    .16, 1.22, -.02, .17, 1.23, -.015, .15, 1.21, -.025,
    -.16, 1.22, -.02, -.17, 1.23, -.015, -.15, 1.21, -.025
  ]);
  const groups = partitionSkinTriangles(positions, Uint16Array.from([0, 1, 2, 3, 4, 5]), armRegions);
  assert.equal(groups["left-upper-arm"].length, 0);
  assert.equal(groups["right-upper-arm"].length, 0);
  assert.equal(groups.torso.length, 6);
});


run("right-arm triangle crossing the torso side boundary stays with the torso", () => {
  const rightArm = [
    { id: "right-upper-arm", a: [-.17, 1.39, -.02], b: [-.205, 1.10, -.015], radius: .18, side: "right", sideBoundary: .12 }
  ];
  // One corner crosses the revised inner-arm boundary into the chest.
  const positions = new Float32Array([
    -.24, 1.24, -.02, -.11, 1.23, -.02, -.22, 1.22, -.02
  ]);
  const groups = partitionSkinTriangles(positions, Uint16Array.from([0, 1, 2]), rightArm);
  assert.equal(groups["right-upper-arm"].length, 0);
  assert.equal(groups.torso.length, 3);
});

run("one nearby arm corner cannot pull an otherwise distant torso triangle", () => {
  const rightArm = [
    { id: "right-upper-arm", a: [-.17, 1.39, -.02], b: [-.205, 1.10, -.015], radius: .18, side: "right", sideBoundary: .12 }
  ];
  const positions = new Float32Array([
    -.23, 1.25, -.02, -.42, 1.25, .20, -.40, 1.02, .18
  ]);
  const groups = partitionSkinTriangles(positions, Uint16Array.from([0, 1, 2]), rightArm);
  assert.equal(groups["right-upper-arm"].length, 0);
  assert.equal(groups.torso.length, 3);
});

run("outer arm shell remains eligible beyond the chest boundary", () => {
  const armRegions = [
    { id: "left-upper-arm", a: [.17, 1.39, -.02], b: [.205, 1.10, -.015], radius: .105, side: "left", sideBoundary: .12 },
    { id: "right-upper-arm", a: [-.17, 1.39, -.02], b: [-.205, 1.10, -.015], radius: .18, side: "right", sideBoundary: .12 }
  ];
  const positions = new Float32Array([
    .27, 1.22, -.02, .28, 1.23, -.015, .26, 1.21, -.025,
    -.27, 1.22, -.02, -.28, 1.23, -.015, -.26, 1.21, -.025
  ]);
  const groups = partitionSkinTriangles(positions, Uint16Array.from([0, 1, 2, 3, 4, 5]), armRegions);
  assert.equal(groups["left-upper-arm"].length, 3);
  assert.equal(groups["right-upper-arm"].length, 3);
});

console.log(`\nRigid skin grouping tests: ${passed} passed, 0 failed.`);

run("upper-arm skin near the shoulder is not excluded by the torso boundary", () => {
  const armRegions = [
    { id: "left-upper-arm", a: [.17, 1.39, -.02], b: [.205, 1.10, -.015], radius: .105, side: "left", sideBoundary: .12 },
    { id: "right-upper-arm", a: [-.17, 1.39, -.02], b: [-.205, 1.10, -.015], radius: .18, side: "right", sideBoundary: .12 }
  ];
  const positions = new Float32Array([
    .16, 1.30, -.02, .17, 1.29, -.015, .18, 1.31, -.025,
    -.16, 1.30, -.02, -.17, 1.29, -.015, -.18, 1.31, -.025
  ]);
  const groups = partitionSkinTriangles(positions, Uint16Array.from([0,1,2,3,4,5]), armRegions);
  assert.equal(groups["left-upper-arm"].length, 3);
  assert.equal(groups["right-upper-arm"].length, 3);
});
