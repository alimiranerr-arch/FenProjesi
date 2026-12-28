import { readFileSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pages = ["index.html", "lab.html", "atlas.html"];
const errors = [];
let passed = 0;

function check(condition, message) {
  if (condition) {
    passed += 1;
    console.log("PASS  " + message);
  } else {
    errors.push(message);
    console.error("FAIL  " + message);
  }
}

function parseScripts(page, html) {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  let scriptIndex = 0;
  for (const match of scripts) {
    const attrs = match[1] || "";
    const body = match[2] || "";
    if (/\bsrc\s*=/.test(attrs)) continue;
    if (/\btype\s*=\s*["']importmap["']/i.test(attrs)) {
      try {
        JSON.parse(body);
        check(true, page + ": import map JSON " + scriptIndex);
      } catch (error) {
        check(false, page + ": import map JSON " + scriptIndex + " (" + error.message + ")");
      }
      scriptIndex += 1;
      continue;
    }
    const result = spawnSync(process.execPath, ["--check", "--input-type=module", "-"], {
      input: body,
      encoding: "utf8",
    });
    const detail = result.status === 0 ? "" : " (" + (result.stderr || result.stdout).trim().split("\n").slice(0, 4).join(" | ") + ")";
    check(result.status === 0, page + ": inline script syntax " + scriptIndex + detail);
    scriptIndex += 1;
  }
  check(scripts.length > 0, page + ": contains inline application scripts");
}

for (const page of pages) {
  const path = join(root, page);
  check(existsSync(path), page + ": file exists");
  if (!existsSync(path)) continue;
  const html = readFileSync(path, "utf8");
  check(/<html[^>]*\blang=["']tr["']/i.test(html), page + ": Turkish document language");
  check(/<meta[^>]*name=["']viewport["']/i.test(html), page + ": responsive viewport");

  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
  const idCounts = new Map();
  for (const id of ids) idCounts.set(id, (idCounts.get(id) || 0) + 1);
  const duplicates = [...idCounts].filter(([, count]) => count > 1).map(([id]) => id);
  check(duplicates.length === 0, page + ": no duplicate HTML IDs" + (duplicates.length ? " (" + duplicates.join(", ") + ")" : ""));

  const declared = new Set(ids);
  const elementRefs = [...html.matchAll(/getElementById\(["']([^"']+)["']\)/g)].map((match) => match[1]);
  const missingRefs = [...new Set(elementRefs.filter((id) => !declared.has(id)))];
  check(missingRefs.length === 0, page + ": static getElementById references exist" + (missingRefs.length ? " (" + missingRefs.join(", ") + ")" : ""));

  const canvasTouch = /(?:#view|#stage\s+canvas|\.stage\s+canvas)[^{]*\{[^}]*touch-action\s*:\s*none/i.test(html);
  check(canvasTouch, page + ": 3D canvas reserves touch gestures for rotation and pinch zoom");
  check(/@media\s*\(pointer:\s*coarse\)[\s\S]*?min-height\s*:\s*44px/i.test(html), page + ": coarse-pointer controls have 44px touch targets");
  check(/typeof\s+ResizeObserver\s*!==?\s*["']undefined["']/.test(html), page + ": ResizeObserver fallback for older browsers");
  check(html.includes("https://github.com/alimiranerr-arch/FenProjesi"), page + ": project GitHub destination is configured");

  const localPaths = new Set();
  for (const match of html.matchAll(/(?:href|src)=["'](\.\/[^"'#?]+)|fetch\(["'](\.\/[^"'#?]+)/g)) {
    localPaths.add(match[1] || match[2]);
  }
  for (const localPath of localPaths) {
    const diskPath = resolve(root, localPath.replace(/^\.\//, ""));
    check(existsSync(diskPath), page + ": local resource exists (" + localPath + ")");
  }

  const newTabLinks = [...html.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)].map((match) => match[0]);
  const unsafeNewTab = newTabLinks.filter((tag) => !/rel=["'][^"']*(?:noopener|noreferrer)[^"']*["']/i.test(tag));
  check(unsafeNewTab.length === 0, page + ": external new-tab links use opener protection");

  parseScripts(page, html);
}



const gaitHelperPath = join(root, "scripts", "running-gait.mjs");
check(existsSync(gaitHelperPath), "phase-based running gait helper exists");
if (existsSync(gaitHelperPath)) {
  const syntax = spawnSync(process.execPath, ["--check", gaitHelperPath], { encoding: "utf8" });
  check(syntax.status === 0, "running gait helper has valid JavaScript module syntax");
  const gaitSource = readFileSync(gaitHelperPath, "utf8");
  check(gaitSource.includes("export function sampleRunningGait"), "running gait has a reusable stride sampler");
  check(gaitSource.includes("export function runningCadenceForPace"), "running cadence responds to selected pace");
}

const mainPage = readFileSync(join(root, "index.html"), "utf8");
const labPage = readFileSync(join(root, "lab.html"), "utf8");
check(mainPage.includes("sampleRunningGait(phase+leg.phase)"), "main anatomy viewer animates opposing leg phases");
check(mainPage.includes("sampleWalkingGait(phase+leg.phase)"), "main anatomy viewer uses a separate natural walking profile");
check(mainPage.includes("runningCadenceForPace(runningState.pace)"), "main anatomy viewer scales gait cadence with pace");
check(mainPage.includes("model.rotation.y=Math.PI"), "main treadmill console faces the runner");
check(mainPage.includes("texture.offset.y-=beltDelta"), "main treadmill belt scrolls opposite the runner after model reversal");
check(labPage.includes("treadmillGltf.scene.rotation.y=Math.PI"), "learning-lab treadmill console faces the runner");
check(labPage.includes("texture.offset.y-=distance/.55"), "learning-lab treadmill belt scrolls opposite the runner");
check(labPage.includes("clip.name?.trim().toLowerCase()===name"), "learning lab selects exact Idle, Walk, and Run clips");

const requiredLocalModels = [
  ["models/assets/treadmill-vinish.glb", "index.html"],
  ["models/assets/wall-hung-toilet.glb", "index.html"],
  ["models/assets/treadmill-tevy.glb", "lab.html"],
  ["models/assets/mannequin-man.glb", "lab.html"],
  ["models/assets/lungs-with-trachea.glb", "lab.html"],
  ["models/assets/lungs-inhale.glb", "lab.html"],
  ["models/assets/lungs-exhale.glb", "lab.html"],
];
for (const [relativePath, page] of requiredLocalModels) {
  const assetPath = join(root, relativePath);
  check(existsSync(assetPath), "same-origin model exists: " + relativePath);
  const html = readFileSync(join(root, page), "utf8");
  check(html.includes("./" + relativePath), page + " references local model " + relativePath);
  check(!html.includes("vinish-models.pages.dev") &&
        !html.includes("models.vinish.dev") &&
        !html.includes("innerscene.com/api/library") &&
        !html.includes("tevy.dev/models/treadmill"),
        page + " does not load mirrored models from third-party URLs");
}

const manifestPath = join(root, "models", "atlas.json");
check(existsSync(manifestPath), "anatomy manifest exists");
if (existsSync(manifestPath)) {
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const parts = Array.isArray(manifest.parts) ? manifest.parts : [];
  const chunks = Array.isArray(manifest.chunks) ? manifest.chunks : [];
  const ids = parts.map((part) => part.id);
  check(parts.length === 2234, "atlas contains 2,234 anatomy structures");
  check(new Set(ids).size === ids.length, "atlas structure IDs are unique");
  check(chunks.length === 15, "atlas contains 15 binary chunks");
  check(parts.every((part) => Number.isInteger(part.chunk) && part.chunk >= 0 && part.chunk < chunks.length), "every anatomy structure points to a valid chunk");
  check(parts.every((part) => Array.isArray(part.bounds) && part.bounds.length === 2 && part.bounds.flat().every(Number.isFinite)), "all anatomy bounds are finite");
  check(chunks.every((chunk) => /^https:\/\//.test(chunk.url || "") && /^https:\/\//.test(chunk.gzip || "")), "all anatomy chunk URLs use HTTPS");
  const triangleCount = parts.reduce((sum, part) => sum + (part.indexCount || 0) / 3, 0);
  check(triangleCount === manifest.triangles, "atlas triangle count matches manifest metadata");
  check(new Set(parts.map((part) => part.system)).size === 15, "atlas maps structures to 15 anatomical systems");
}

const rigidSkinGroupsPath = join(root, "scripts", "rigid-skin-groups.mjs");
check(existsSync(rigidSkinGroupsPath), "rigid anatomical skin grouping helper exists");
if (existsSync(rigidSkinGroupsPath)) {
  const syntax = spawnSync(process.execPath, ["--check", rigidSkinGroupsPath], { encoding: "utf8" });
  check(syntax.status === 0, "rigid skin grouping helper has valid JavaScript module syntax");
  const groupSource = readFileSync(rigidSkinGroupsPath, "utf8");
  check(groupSource.includes("export function partitionSkinTriangles"), "skin triangles are assigned to complete rigid anatomical regions");
}
check(mainPage.includes("await import('./scripts/rigid-skin-groups.mjs')"), "main anatomy viewer loads rigid skin grouping");
check(mainPage.includes("partitionSkinTriangles(worldSkinPositions"), "outer skin is partitioned once into anatomical mesh groups");
check(mainPage.includes("parent.attach(segment)"), "complete skin regions are attached to their anatomical pivots");
check(mainPage.includes("skinSegment:segmentId,motionRigged:true"), "all skin regions are protected from exploded-view offsets before attachment");
const skinExplodeHelperPath = join(root, "scripts", "skin-explode.mjs");
const skinExplodeTestPath = join(root, "scripts", "test-skin-explode.mjs");
check(existsSync(skinExplodeHelperPath), "rigid skin separation profile exists");
check(existsSync(skinExplodeTestPath), "rigid skin separation tests exist");
if (existsSync(skinExplodeHelperPath)) {
  const syntax = spawnSync(process.execPath, ["--check", skinExplodeHelperPath], { encoding: "utf8" });
  check(syntax.status === 0, "rigid skin separation helper has valid JavaScript syntax");
}
if (existsSync(skinExplodeTestPath)) {
  const test = spawnSync(process.execPath, [skinExplodeTestPath], { encoding: "utf8" });
  check(test.status === 0, "all rigid skin regions separate along deterministic paths" +
    (test.status === 0 ? "" : " (" + (test.stderr || test.stdout).trim().split("\\n").slice(0, 3).join(" | ") + ")"));
}
check(mainPage.includes("await import('./scripts/skin-explode.mjs')"), "main viewer loads rigid skin separation profiles");
check(mainPage.includes("getSkinExplodeOffset(segmentId,explode)"), "skin regions separate as complete rigid meshes");
check(mainPage.includes("startSkinInspection(selected)"), "selecting a fully separated skin region enters inspection mode");
check(mainPage.includes("updateSkinInspection(delta)"), "selected skin inspection camera transition is animated");
check(mainPage.includes("side.name+'-thigh'"), "both thigh skin groups follow the running hip pivots");
check(mainPage.includes("side.name+'-lower-leg'"), "both lower-leg skin groups follow the knee pivots");
check(mainPage.includes("side.name+'-foot'"), "both foot skin groups follow the ankle pivots");
check(!mainPage.includes("updateSkinArmPose") && !mainPage.includes("skinJointWeights") && !mainPage.includes("blendRigidPoint"), "per-vertex skin deformation is removed from the animation loop");
check(mainPage.includes("piece.scale.copy(rest.scale)"), "food fragments keep their original rigid scale during chewing");
check(!mainPage.includes("multiplyScalar(mashScale)") && !mainPage.includes("multiplyScalar(.48)"), "food fragments are not individually squeezed during eating");
check(mainPage.includes("coordinate(a.center,axes[0])-coordinate(b.center,axes[0])"), "food fragments are partitioned into contiguous spatial pieces");

/* Arm muscle and vessel pivots must follow the eating arm's joint chain. */
const armRigHelperPath = join(root, "scripts", "arm-rig.mjs");
const armRigTestPath = join(root, "scripts", "test-arm-rig.mjs");
check(existsSync(armRigHelperPath), "anatomical arm pivot resolver exists");
check(existsSync(armRigTestPath), "arm muscle and vessel pivot tests exist");
if (existsSync(armRigHelperPath)) {
  const syntax = spawnSync(process.execPath, ["--check", armRigHelperPath], { encoding: "utf8" });
  check(syntax.status === 0, "arm pivot resolver has valid JavaScript syntax");
}
if (existsSync(armRigTestPath)) {
  const test = spawnSync(process.execPath, [armRigTestPath], { encoding: "utf8" });
  check(test.status === 0, "arm muscle, vessel, nerve and side-selection tests pass" +
    (test.status === 0 ? "" : " (" + (test.stderr || test.stdout).trim().split("\n").slice(0, 3).join(" | ") + ")"));
}
check(mainPage.includes("await import('./scripts/arm-rig.mjs')"), "main anatomy viewer loads arm pivot resolver");
const runningLimbHelperPath = join(root, "scripts", "running-limb-rig.mjs");
const runningLimbTestPath = join(root, "scripts", "test-running-limb-rig.mjs");
check(existsSync(runningLimbHelperPath), "running leg pivot resolver exists");
check(existsSync(runningLimbTestPath), "running leg atlas coverage tests exist");
if (existsSync(runningLimbTestPath)) {
  const test = spawnSync(process.execPath, [runningLimbTestPath], { encoding: "utf8" });
  check(test.status === 0, "running leg muscles and vessels are assigned to pivots" +
    (test.status === 0 ? "" : " (" + (test.stderr || test.stdout).trim().split("\n").slice(0, 3).join(" | ") + ")"));
}
check(mainPage.includes("await import('./scripts/running-limb-rig.mjs')"), "main anatomy viewer loads running leg pivot resolver");
const simulationModeHelperPath = join(root, "scripts", "simulation-mode.mjs");
const simulationModeTestPath = join(root, "scripts", "test-simulation-mode.mjs");
check(existsSync(simulationModeHelperPath), "food pause/resume coordinator exists");
check(existsSync(simulationModeTestPath), "food progress-preservation tests exist");
if (existsSync(simulationModeTestPath)) {
  const test = spawnSync(process.execPath, [simulationModeTestPath], { encoding: "utf8" });
  check(test.status === 0, "food progress is preserved when another simulation opens");
}
check(mainPage.includes("await import('./scripts/simulation-mode.mjs')"), "main anatomy viewer loads simulation-mode coordinator");
check(mainPage.includes("suspendFoodForExternalSimulation()") && mainPage.includes("resumeFoodAfterExternalSimulation()"), "food pauses and resumes without resetting stage or clock");
check(mainPage.includes("resolveRunningLegTarget(mesh.userData.part)"), "running leg parts are selected from atlas bounds and anatomy");
check(mainPage.includes("resolveArmRigTarget(mesh.userData.part,side.name)"), "arm anatomy is assigned to the matching joint pivot");
check(mainPage.includes("foodTrackingCamera.layers.enable(1)"), "fixed tracking camera renders its separate food-marker layer");
check(mainPage.includes("getAverageFoodColor(sourceModel)"), "food marker color is calculated from the selected 3D food model");
check(mainPage.includes("foodTrackingMarker.material.color.copy(foodAverageColor)"), "tracking marker uses the measured food average color");
check(mainPage.includes("foodParticle.getWorldPosition(foodTrackingMarker.position)"), "tracking marker follows the food's world position");
check(mainPage.includes("renderSceneViews();"), "main anatomy and fixed tracking camera are rendered together");
check(mainPage.includes("setFoodTrackingCameraVisible(false)") && mainPage.includes("setFoodTrackingCameraVisible(true)"), "tracking camera can be hidden and reopened by buttons");
check(mainPage.includes("updateFoodCameraHud()"), "live digestion location and event are mirrored into the camera HUD");
check(mainPage.includes("#foodCameraViewport") && mainPage.includes("background:transparent"), "X-ray viewport background is transparent so the render is visible");
check(mainPage.includes("setFoodXrayVisibility();"), "food is X-ray visible from the hand-to-mouth phase");
check(!mainPage.includes("eyePivot.position.z+=.025"), "eyes remain at atlas facial depth instead of protruding");
check(mainPage.includes("shoulderPivot.position.z+=.17") && mainPage.includes("rightShoulder.position.z+=.17"), "eating arm chains sit in front of the torso");
check(mainPage.includes("shoulderBase:shoulder.clone().add(new THREE.Vector3(0,0,.17))") && mainPage.includes("elbowBase:elbow.clone().add(new THREE.Vector3(0,0,.17))") && mainPage.includes("handBase:palm.clone().add(new THREE.Vector3(0,0,.17))"), "eating IK base points match the arm pivot front offset");
check(mainPage.includes("if(toiletMode)closeToiletSimulation()"), "opening running simulation automatically closes toilet mode");
check(mainPage.includes("if(toiletMode)closeToiletSimulation();"), "starting food simulation automatically closes toilet mode");
check(mainPage.includes("primeToiletAudio()") && mainPage.includes("playToiletFlushSound()"), "toilet mode primes and plays the flush sound");
check(mainPage.includes("Kişi yavaşça öne eğilip oturuyor") && mainPage.includes("Sifon çekiliyor"), "toilet mode includes a slow sit pose and flush sequence");
check(mainPage.includes("Dışkıyı at"), "toilet action label describes the educational elimination activity");


const topDownCameraHelperPath = join(root, "scripts", "top-down-camera.mjs");
const topDownCameraTestPath = join(root, "scripts", "test-top-down-camera.mjs");
check(existsSync(topDownCameraHelperPath), "orthographic top-down camera helper exists");
check(existsSync(topDownCameraTestPath), "top-down camera framing tests exist");
if (existsSync(topDownCameraHelperPath)) {
  const syntax = spawnSync(process.execPath, ["--check", topDownCameraHelperPath], { encoding: "utf8" });
  check(syntax.status === 0, "top-down camera helper has valid JavaScript syntax");
}
if (existsSync(topDownCameraTestPath)) {
  const test = spawnSync(process.execPath, [topDownCameraTestPath], { encoding: "utf8" });
  check(test.status === 0, "portrait and desktop top-down camera framing tests pass" +
    (test.status === 0 ? "" : " (" + (test.stderr || test.stdout).trim().split("\n").slice(0, 3).join(" | ") + ")"));
}
check(mainPage.includes("await import('./scripts/top-down-camera.mjs')"), "main viewer loads top-down camera framing helper");
check(mainPage.includes("new THREE.OrthographicCamera"), "digestion tracker uses a non-perspective orthographic camera");
check(mainPage.includes("foodTrackingCamera.position.set(0,4.5,-.84)"), "tracking camera is directly above the anatomical preview");
check(mainPage.includes("foodTrackingCamera.up.set(0,0,-1)"), "top-down camera keeps the head-to-foot direction upright");
check(mainPage.includes("scene.rotation.set(-Math.PI/2,0,0)"), "preview rotates the body horizontally only for the overhead view");
check(mainPage.includes("mesh.userData.part?.system==='integumentary'"), "outer skin is hidden only for the X-ray preview");
check(mainPage.includes("skinVisibility.forEach(([mesh,wasVisible])=>{mesh.visible=wasVisible;})"), "main-view skin visibility is restored after the X-ray render");
check(mainPage.includes("scene.rotation.copy(originalRotation)"), "main anatomical scene orientation is restored after the X-ray render");

console.log("\nQuality audit: " + passed + " passed, " + errors.length + " failed.");
if (errors.length) process.exitCode = 1;

