# External asset reachability checks

The quality workflow probes representative browser-loaded resources using real HTTP GET requests with a one-byte Range request. It records the HTTP status and `Access-Control-Allow-Origin` response header for:

- Three.js module URLs used by the main viewer and learning lab.
- Treadmill and toilet GLB models.
- Food Kit and runner GLB models.
- A compressed anatomy data chunk.
- Representative respiratory and alveoli models.

A probe warning is not automatically proof that a browser cannot load the asset: some hosts treat Range requests differently, and third-party services may temporarily rate-limit CI. Review the logged final URL, HTTP status, and CORS header. For actual rendering, the final check must still be done in a browser on a physical touchscreen or smartboard.
