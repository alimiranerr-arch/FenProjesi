# Test plan

The dependency-free automated source audit is:

```bash
node scripts/audit.mjs
```

It is also run by the **Quality and compatibility checks** GitHub Actions workflow on pull requests to `main`. That workflow only checks the source; it does not publish the Pages site.

## Automated coverage

- JavaScript module and inline script syntax, plus import-map JSON.\n- Running gait unit tests: stance vs swing, foot lift, knee drive, cycle continuity, and pace-dependent cadence.
- Rigid skin grouping tests: each skin triangle is assigned once to a complete anatomical region without vertex stretching.
- Food animation checks: rigid bite fragments retain their shape and are grouped along a contiguous spatial axis.
- HTML language and viewport metadata, duplicate IDs, and static DOM element references.
- Relative links and local files used by the pages, including all seven mirrored GLB assets.
- Anatomy catalogue: 2,234 structures, 15 systems, 15 binary chunks, unique IDs, valid bounds, and triangle-count consistency.
- Touchscreen/smartboard canvas gestures, 44px coarse-pointer controls, and the `ResizeObserver` fallback.
- GitHub source link presence and safe attributes on external links opened in a new tab.\n- GLB v2 magic header and declared file-length checks for locally hosted models.

## Manual device matrix

These checks require a real browser/device and must not be marked passed from static source inspection alone:

1. Desktop: drag-to-rotate, wheel zoom, resize, and all three pages load.
2. Touch display or smartboard: one-finger drag rotates the 3D view; two-finger pinch zooms; tapping buttons and inputs does not start a canvas gesture.
3. Portrait/landscape change: the 3D canvas and sidebar recalculate their sizes without clipping.
4. Scrolling: the sidebar can scroll independently; page scrolling does not get trapped by the 3D canvas.
5. Network: anatomy chunks and Three.js modules load; mirrored GLB models are fetched from the same GitHub Pages origin.
6. Low-end graphics hardware: the 3D renderer starts gracefully or shows a readable WebGL error instead of leaving an empty canvas.\n7. Running simulation: confirm the treadmill console faces the runner, each leg alternates stance/swing, feet lift during swing, and the belt texture moves in the same apparent direction as the running cycle.

No physical smartboard or touchscreen browser was available for this automated run. Rendering quality and touch feel remain pending real-device verification.
