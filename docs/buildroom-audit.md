# Buildroom audit and implementation record

## Original portfolio architecture

- The portfolio remains a static GitHub Pages site. The root document is `index.html`; styling and interactions are in `styles.css`, `portfolio-refresh.css`, `project-captures.css`, and `script.js`.
- Deployment remains `.github/workflows/deploy.yml`, which builds Apply Desk and publishes the repository. The room entry keeps the `/Portfolio/buildroom/` relative asset paths.
- Before this update, `buildroom/` was a standalone CSS-transform project map. That experience is retained in `map.html`.

## Joan reference audit

- The [Joan portfolio repository](https://github.com/jrefusta/joan-portfolio) is MIT licensed (Copyright (c) 2024 Joan Ramos Refusta). Its package metadata uses Three.js 0.161.0, GSAP, Webpack, and GLSL loaders.
- The original [monitor implementation](https://github.com/jrefusta/joan-portfolio/blob/main/src/Experience/LeftMonitorScreen.js) mounts HTML with `CSS3DObject` and pairs it with a raycast plane. The new page uses CSS3D-rendered HTML screens and separate hit surfaces, with Shubham’s own content.
- The original [carpet module](https://github.com/jrefusta/joan-portfolio/blob/main/src/Experience/Carpet.js) uses 32 layered planes and shell shaders. The new carpet adapts this technique; notice and license are in `buildroom/THIRD_PARTY_NOTICES.md`.
- The original [constants](https://github.com/jrefusta/joan-portfolio/blob/main/src/Experience/constants.js) confirm the 32-shell approach and monitor/arcade CSS3D layout. Original model files and baked textures are not redistributed because their separate asset licenses could not be verified.
- The original room, source assets, and individual files in the separate Arcade Machine, Joan OS, and Art Gallery repositories were not copied. The new room geometry, monitor interfaces, cube, and arcade game are original implementations. No separate 3D models, baked textures, fonts, or audio files are shipped.

## Current implementation

- `buildroom/room.js` coordinates the renderer, camera, input, animation, sound, and cube interaction. `buildroom/world.js` builds procedural room geometry, furniture and props, 32 carpet shells, coffee steam, and the 3×3 slice-turning cube.
- `buildroom/portfolio-screens.js` creates the CSS3D monitor interfaces, and `buildroom/portfolio-data.js` is the single source for profile and project links. Ten project entries use repository/deployment links verified against the portfolio.
- `buildroom/arcade.js` builds the arcade cabinet and implements Snake, Tetris, and Breakout. `buildroom/fallback.js` retains usable project links when module, CDN, or WebGL initialization fails.
- The renderer caps device pixel ratio, uses one shadow-casting directional light, bounds orbit/zoom, respects reduced motion, and shows a fallback directory if WebGL initialization fails.
- Three.js 0.161.0 and its official addon modules are loaded from jsDelivr through an import map. Runtime CDN availability is required for the 3D scene; project links remain in static HTML below the scene.

## Résumé source

- The résumé is grounded in the current portfolio and the strongest relevant Desktop version. Older Desktop files had outdated dog-model results or projects not present in the current portfolio, so those claims were excluded.
- `assets/resume-source.html` is the styled, editable source. `scripts/render_resume.py` creates the matching one-page PDF using only Python’s standard library.
- Public contact details and the 82.26% top-1 / 81.22% macro-F1 result are consistent with the current portfolio; the evaluation is marked as a single-seed result.
