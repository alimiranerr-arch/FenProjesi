import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const localGlbAssets = [
  "models/assets/treadmill-vinish.glb",
  "models/assets/wall-hung-toilet.glb",
  "models/assets/mannequin-man.glb",
  "models/assets/lungs-with-trachea.glb",
  "models/assets/treadmill-tevy.glb",
  "models/assets/lungs-inhale.glb",
  "models/assets/lungs-exhale.glb",
];

let localPassed = 0;
const localErrors = [];

for (const relativePath of localGlbAssets) {
  const path = join(root, relativePath);
  try {
    if (!existsSync(path)) throw new Error("file is missing");
    const buffer = readFileSync(path);
    if (buffer.length < 12 || buffer.toString("ascii", 0, 4) !== "glTF") {
      throw new Error("GLB magic header is missing");
    }
    const version = buffer.readUInt32LE(4);
    const declaredLength = buffer.readUInt32LE(8);
    if (version !== 2 || declaredLength !== buffer.length) {
      throw new Error("invalid GLB v2 version or declared file length");
    }
    localPassed += 1;
    console.log("PASS  Local same-origin asset " + relativePath + " | " +
      statSync(path).size + " bytes | GLB v" + version);
  } catch (error) {
    localErrors.push(relativePath + ": " + error.message);
    console.error("FAIL  Local same-origin asset " + relativePath + " | " + error.message);
  }
}

console.log("\\nLocal GLB asset audit: " + localPassed + " passed, " +
  localErrors.length + " failed.");
if (localErrors.length) process.exitCode = 1;

const remoteAssets = [
  { name: "Three.js main viewer 0.159", url: "https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.module.js" },
  { name: "Three.js learning lab 0.186", url: "https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js" },
  { name: "Food Kit bread GLB", url: "https://hidencod.github.io/tge-assets/packs/food-kit/bread.glb" },
  { name: "Human anatomy gzip chunk", url: "https://raw.githubusercontent.com/ashemag/human-atlas/main/public/models/body-0.bin.gz" },
  { name: "Alveoli model", url: "https://cdn.mint.gg/owned-artifacts/0214f85b4ed77f98d2e0402961350d946816caaf8a4f3f67fba4a490c882a5e5" },
];

async function probe(asset) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(asset.url, {
      method: "GET",
      headers: { Range: "bytes=0-0" },
      redirect: "follow",
      signal: controller.signal,
    });
    const corsHeader = response.headers.get("access-control-allow-origin");
    const statusOk = response.ok;
    const corsOk = corsHeader === "*" || corsHeader === "https://alimiranerr-arch.github.io";
    try { await response.body?.cancel(); } catch {}
    const ok = statusOk && corsOk;
    console.log((ok ? "PASS" : "WARN") + "  " + asset.name + " | HTTP " +
      response.status + " | CORS " + (corsHeader || "missing") + " | " + asset.url);
    return { ok, name: asset.name, status: response.status, corsHeader };
  } catch (error) {
    console.log("WARN  " + asset.name + " | network error: " + error.message + " | " + asset.url);
    return { ok: false, name: asset.name, error: error.message };
  } finally {
    clearTimeout(timeout);
  }
}

const results = await Promise.all(remoteAssets.map(probe));
const remotePassed = results.filter(item => item.ok).length;
console.log("\\nRemote CDN audit: " + remotePassed + " passed, " +
  (results.length - remotePassed) + " need review. Same-origin GLB files are checked above.");
