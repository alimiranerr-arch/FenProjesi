# Quality and compatibility audit

This repository is a static Three.js web project. The automated audit runs without a package manager or third-party test dependency:

```bash
node scripts/audit.mjs
```

## Automated checks

- Inline JavaScript and import-map syntax for the main viewer, learning lab, and anatomy atlas.
- Duplicate HTML IDs and missing static `getElementById` references.
- Local file references, seven same-origin GLB v2 files (magic header and declared length), and the anatomy manifest's structure/chunk/triangle consistency.
- Responsive viewport metadata and project-source links.
- Touch input rules for the 3D canvases, coarse-pointer target sizing, and a fallback when `ResizeObserver` is unavailable.
- Safe `rel` attributes for links opened in a new tab.

The GitHub Actions workflow runs these checks for pull requests to `main`. It does not publish the site.

## Touchscreen and smartboard interaction

On supported touchscreen devices, drag on the 3D canvas to rotate the model and use a two-finger pinch to zoom. The canvas reserves touch gestures for the 3D controls; buttons and form controls have larger touch targets. The side panels remain independently scrollable.

## Scope and remaining manual checks

The automated checks are static/source-level checks. They cannot prove that a 3D model renders correctly on every physical smartboard, touch display, browser, graphics driver, or network. A real-device pass is still required for visual rendering, pinch/drag feel, rotation responsiveness, and remote model downloads. The remaining external dependencies (Three.js modules, bread model, and anatomy data chunks) still depend on network availability. The seven key exercise, toilet, runner, and respiratory GLB assets are now stored under `models/assets/` and checked locally.

Anatomy is presented for education and is not a clinical assessment tool.
