# External asset reachability checks

The quality workflow probes representative browser-loaded resources using real HTTP GET requests with a one-byte Range request. It records the HTTP status and `Access-Control-Allow-Origin` response header for:

- Three.js module URLs used by the main viewer and learning lab.
- Three.js module URLs, the Food Kit bread model, anatomy data chunks, and the alveoli model.\n- Seven GLB models are mirrored into `models/assets/` and verified locally as GLB v2 files.
- Food Kit and runner GLB models.
- A compressed anatomy data chunk.
- Representative respiratory and alveoli models.

A probe warning is not automatically proof that a browser cannot load the asset: some hosts treat Range requests differently, and third-party services may temporarily rate-limit CI. Review the logged final URL, HTTP status, and CORS header. For actual rendering, the final check must still be done in a browser on a physical touchscreen or smartboard.

## Resolution on 2026-12-27\n\nThe treadmill, toilet, mannequin, lungs-with-trachea, inhale, and exhale GLB files were downloaded into `models/assets/` and validated as GLB v2 files. Both viewer pages now load those models from relative same-origin URLs, avoiding the third-party CORS mismatch. Remote probes remain for CDN resources that are still intentionally fetched from external hosts. A physical-browser pass is still required to confirm rendering and interaction on actual smartboards and touch displays.\n

The published site origin is `https://alimiranerr-arch.github.io`. The latest CI probe returned `Access-Control-Allow-Origin: https://vinish.dev` for the treadmill, toilet, and mannequin GLB hosts. This does not match the GitHub Pages origin, so browsers can reject those cross-origin model downloads even though the HTTP status is 200. The respiratory download endpoint returned no `Access-Control-Allow-Origin` header. These four assets are not confirmed browser-compatible; they must be mirrored under the repository's own origin or the providers must explicitly allow the GitHub Pages origin before those 3D features can be considered verified.
