const assets = [
  { name: "Three.js main viewer 0.159", url: "https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.module.js" },
  { name: "Three.js learning lab 0.186", url: "https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js" },
  { name: "Main viewer treadmill GLB", url: "https://vinish-models.pages.dev/gym-equipment/treadmill.glb" },
  { name: "Learning lab treadmill GLB", url: "https://tevy.dev/models/treadmill/v1/lod0.glb" },
  { name: "Toilet GLB", url: "https://vinish-models.pages.dev/bathroom-fixtures/wall-hung-toilet.glb" },
  { name: "Food Kit bread GLB", url: "https://hidencod.github.io/tge-assets/packs/food-kit/bread.glb" },
  { name: "Runner mannequin GLB", url: "https://models.vinish.dev/animations/mannequin-man.glb" },
  { name: "Human anatomy gzip chunk", url: "https://raw.githubusercontent.com/ashemag/human-atlas/main/public/models/body-0.bin.gz" },
  { name: "Respiratory lungs GLB", url: "https://www.innerscene.com/api/library/lungs-with-trachea-respiratory-system-1d019b26/download" },
  { name: "Alveoli model", url: "https://cdn.mint.gg/owned-artifacts/0214f85b4ed77f98d2e0402961350d946816caaf8a4f3f67fba4a490c882a5e5" },
];

const expectedOrigin = "https://alimiranerr-arch.github.io";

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
    const corsOk = corsHeader === "*" || corsHeader === expectedOrigin;
    const statusOk = response.ok;
    try { await response.body?.cancel(); } catch {}
    const ok = statusOk && corsOk;
    const note = ok ? "PASS" : "WARN";
    console.log(note + "  " + asset.name + " | HTTP " + response.status +
      " | CORS " + (corsHeader || "missing") + " | " + asset.url);
    return { ok, name: asset.name, status: response.status, corsHeader, error: null };
  } catch (error) {
    console.log("WARN  " + asset.name + " | network error: " + error.message + " | " + asset.url);
    return { ok: false, name: asset.name, status: null, corsHeader: null, error: error.message };
  } finally {
    clearTimeout(timeout);
  }
}

const results = await Promise.all(assets.map(probe));
const passed = results.filter((item) => item.ok).length;
console.log("\nRemote asset probe: " + passed + " passed, " + (results.length - passed) +
  " need review. Network results are informational; the source audit remains authoritative for local structure.");
