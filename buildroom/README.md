# Buildroom

An interactive Three.js room for Shubham Meghani’s portfolio. The room is built from procedural geometry and a 32-shell GLSL carpet. The dual monitor displays use `CSS3DObject` so visitors can browse the profile and verified project links as real HTML. The arcade cabinet has playable Snake, Tetris, and Breakout modes; the Rubik’s cube turns one slice at a time.

## Controls

- Drag the room to orbit; use the shortcut bar to move to a monitor or the arcade.
- Scroll to zoom. Camera distance, polar angle, and horizontal orbit are bounded.
- Drag across a Rubik’s cube face to turn its selected slice by 90 degrees.
- Use the on-screen arcade buttons or arrow keys / WASD for the arcade games. Breakout also supports moving the pointer across the playfield.
- The room starts muted. **Sound** enables short interaction tones after a click.

The full project directory remains available below the 3D room and through the main portfolio. If WebGL or the Three.js CDN is unavailable, the page keeps the directory and legacy CSS project map available.

## Runtime and deployment

The page is static and works under the existing GitHub Pages `/Portfolio/buildroom/` path. It loads Three.js 0.161.0 and the official examples modules from jsDelivr using an import map. No API key, backend, token, or paid service is used. Textureless procedural materials keep the asset footprint small. Renderer pixel ratio is capped, shadows use one bounded directional light, and reduced-motion settings shorten camera and cube transitions.

## Sources and attribution

Carpet shell layering adapts the technique in Joan Ramos Refusta’s MIT-licensed [portfolio repository](https://github.com/jrefusta/joan-portfolio). Attribution and the full license text are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Monitor screens use the same Three.js CSS3D renderer approach described in [Joan’s Three.js discussion](https://discourse.threejs.org/t/my-personal-portfolio-website-3d-room/63822); the HTML UI and screen placement here are newly implemented for this portfolio. No original room model, baked texture, audio, or separately sourced asset is redistributed.

The earlier CSS project-map experience remains available at [map.html](map.html).
