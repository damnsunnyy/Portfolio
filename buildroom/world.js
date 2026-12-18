import * as THREE from 'three';
import { createMonitor } from './portfolio-screens.js?v=local-first-portals-20261214';

// The layered carpet follows Joan Ramos Refusta's MIT-licensed shell-texturing
// approach. See THIRD_PARTY_NOTICES.md for attribution and the full notice.
const carpetVertex = `
varying vec2 vUv;
varying vec3 vNormal;
uniform float uShellCount;
uniform float uShellIndex;
uniform float uShellLength;
void main() {
  float shellHeight = pow(uShellIndex / uShellCount, 0.1);
  vec3 p = position + normal * uShellLength * shellHeight;
  vUv = uv;
  vNormal = normalize(mat3(normalMatrix) * normal);
  p += pow(shellHeight, 0.1) * 0.003;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const carpetFragment = `
varying vec2 vUv;
varying vec3 vNormal;
uniform float uShellCount;
uniform float uShellIndex;
uniform float uDensity;
uniform float uThickness;
uniform vec3 uColor;
float hash(float n) { return fract(sin(n) * 43758.5453123); }
void main() {
  vec2 cell = vUv * uDensity;
  vec2 local = fract(cell) * 2.0 - 1.0;
  float r = hash(floor(cell.x) + floor(cell.y) * 100.0 + 1000.0);
  float h = uShellIndex / uShellCount;
  float d = length(local);
  if ((d > uThickness * (r - h) && uShellIndex > 0.0) || distance(vUv, vec2(0.5)) > 0.5 || r < h) discard;
  float lighting = 0.66 + 0.34 * max(dot(normalize(vNormal), normalize(vec3(-0.5, 0.8, 0.6))), 0.0);
  vec3 fiberColor = uColor * pow(max(h, 0.125), 0.5) * lighting;
  gl_FragColor = vec4(fiberColor, 1.0);
}`;

let scene;
let focusPoints;
let interactables;
let addCSSScreen;
let chair;
let steamUniform;
let rubik;
let rubikPieces = [];

const mats = {
  wall: new THREE.MeshStandardMaterial({ color: '#373b3d', roughness: 0.96 }),
  wallSide: new THREE.MeshStandardMaterial({ color: '#2b3032', roughness: 0.94 }),
  floor: new THREE.MeshStandardMaterial({ color: '#191d20', roughness: 0.82, metalness: 0.02 }),
  wood: new THREE.MeshStandardMaterial({ color: '#393a38', roughness: 0.74 }),
  woodTop: new THREE.MeshStandardMaterial({ color: '#555653', roughness: 0.66, metalness: 0.04 }),
  dark: new THREE.MeshStandardMaterial({ color: '#202629', roughness: 0.52, metalness: 0.16 }),
  black: new THREE.MeshStandardMaterial({ color: '#0c141c', roughness: 0.38, metalness: 0.12 }),
  metal: new THREE.MeshStandardMaterial({ color: '#858b8b', metalness: 0.48, roughness: 0.42 }),
  green: new THREE.MeshStandardMaterial({ color: '#46574f', roughness: 0.86 }),
  fabric: new THREE.MeshStandardMaterial({ color: '#555d60', roughness: 0.88 }),
  plant: new THREE.MeshStandardMaterial({ color: '#526457', roughness: 0.88 }),
};

function box(parent, name, size, position, material, options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = options.castShadow !== false;
  mesh.receiveShadow = options.receiveShadow !== false;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, name, radiusTop, radiusBottom, height, position, material, segments = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildRoom() {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(13, 10), mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  scene.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(13, 7), mats.wall);
  back.position.set(0, 3.5, -5);
  back.receiveShadow = true;
  scene.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), mats.wallSide);
  left.rotation.y = Math.PI / 2;
  left.position.set(-6.5, 3.5, 0);
  left.receiveShadow = true;
  scene.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), mats.wallSide);
  right.rotation.y = -Math.PI / 2;
  right.position.set(6.5, 3.5, 0);
  right.receiveShadow = true;
  scene.add(right);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(13, 10), new THREE.MeshStandardMaterial({ color: '#252a2c', roughness: 1, side: THREE.DoubleSide }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 7;
  scene.add(ceiling);


  // Recessed architectural LED channels: one precise luminous line per fixture.
  // Dark aluminium housings keep the emitters integrated into the room instead of
  // stacking broad glowing bars and oversized additive halos over the wall faces.
  const channelBody = new THREE.MeshStandardMaterial({
    color: '#111d1b', metalness: 0.72, roughness: 0.34,
  });
  const cyanEmitter = new THREE.MeshStandardMaterial({
    name: 'neon-cyan-emitter', color: '#c9fff8', emissive: '#00cdbb',
    emissiveIntensity: 2.65, metalness: 0.08, roughness: 0.22,
    toneMapped: false,
  });
  const amberEmitter = new THREE.MeshStandardMaterial({
    name: 'neon-amber-emitter', color: '#fff0d2', emissive: '#ff9a4a',
    emissiveIntensity: 1.75, metalness: 0.06, roughness: 0.24,
    toneMapped: false,
  });
  function channel(name, length, position, orientation = 'x', emitter = cyanEmitter) {
    const horizontal = orientation === 'x';
    const housingSize = horizontal ? [length, 0.075, 0.105] : [0.105, 0.075, length];
    const emitterSize = horizontal ? [length - 0.12, 0.014, 0.018] : [0.018, 0.014, length - 0.12];
    box(scene, name + '-housing', housingSize, position, channelBody, { castShadow: false, receiveShadow: false });
    const strip = box(scene, name + '-emitter', emitterSize, [position[0], position[1] + 0.039, position[2]], emitter, { castShadow: false, receiveShadow: false });
    strip.renderOrder = 3;
  }
  // Back wall perimeter: restrained upper and lower runs with clean corner returns.
  channel('neon-back-upper', 12.0, [0, 6.55, -4.91]);
  channel('neon-back-lower', 12.0, [0, 0.42, -4.91]);
  for (const x of [-6.08, 6.08]) {
    const housing = box(scene, 'neon-back-return-housing', [0.075, 5.92, 0.105], [x, 3.48, -4.91], channelBody, { castShadow: false, receiveShadow: false });
    box(scene, 'neon-back-return-emitter', [0.014, 5.78, 0.018], [x, 3.48, -4.872], cyanEmitter, { castShadow: false, receiveShadow: false }).renderOrder = 3;
  }
  // Side wall channels run front-to-back, so both walls read clearly from the room entrance.
  for (const x of [-6.42, 6.42]) {
    channel('neon-side-upper', 9.1, [x, 6.55, 0], 'z');
    channel('neon-side-lower', 9.1, [x, 0.42, 0], 'z');
  }
  // A single warm, recessed shelf fixture gives the back wall a contrasting practical light.
  channel('neon-shelf-amber', 2.72, [2.1, 3.27, -4.48], 'x', amberEmitter);

  // Low-intensity local fills tint nearby surfaces without washing out furniture.
  const leftNeonFill = new THREE.PointLight(0x00cdbb, 4.2, 6.2, 2);
  leftNeonFill.name = 'neon-fill-left';
  leftNeonFill.position.set(-5.85, 3.1, -1.5);
  scene.add(leftNeonFill);
  const rightNeonFill = new THREE.PointLight(0x00cdbb, 4.2, 6.2, 2);
  rightNeonFill.name = 'neon-fill-right';
  rightNeonFill.position.set(5.85, 3.1, -1.2);
  scene.add(rightNeonFill);

  // A framed window and soft daylight anchor the desk against the back wall.
  box(scene, 'window-frame', [2.6, 1.88, 0.13], [-4.35, 3.85, -4.88], mats.wood);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.62), new THREE.MeshBasicMaterial({ color: '#59696b' }));
  glass.position.set(-4.35, 3.85, -4.79);
  scene.add(glass);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 0.7), new THREE.MeshBasicMaterial({ color: '#788787' }));
  sky.position.set(-4.35, 4.32, -4.78);
  scene.add(sky);
  box(scene, 'window-sill', [2.8, 0.11, 0.22], [-4.35, 2.87, -4.72], mats.woodTop);
  box(scene, 'window-mullion-v', [0.07, 1.65, 0.08], [-4.35, 3.85, -4.68], mats.wood);
  box(scene, 'window-mullion-h', [2.4, 0.07, 0.08], [-4.35, 3.85, -4.68], mats.wood);
  box(scene, 'baseboard-back', [13, 0.2, 0.13], [0, 0.13, -4.88], mats.wood);
  box(scene, 'baseboard-left', [0.13, 0.2, 10], [-6.38, 0.13, 0], mats.wood);
  box(scene, 'baseboard-right', [0.13, 0.2, 10], [6.38, 0.13, 0], mats.wood);

  // Wall paneling, posters, and a pinboard add the small room details.
  for (let x = -2.9; x <= 2.9; x += 0.72) {
    const slat = box(scene, 'wall-slat', [0.025, 2.7, 0.025], [x, 5.48, -4.88], new THREE.MeshStandardMaterial({ color: '#626765', roughness: 0.86 }));
    slat.castShadow = false;
  }
  makeArtwork(-1.75, 4.45, 'orbital', 'ORBITAL STUDY');
  makeArtwork(0.1, 4.45, 'road', 'OPEN ROAD');
  makeArtwork(2.05, 4.45, 'signal', 'SIGNAL / NOISE');
  makePinboard(4.55, 4.05);
  makeCarpet();
}

function makeArtwork(x, y, style, title) {
  const group = new THREE.Group();
  group.position.set(x, y, -4.72);
  const frameMaterial = new THREE.MeshStandardMaterial({ color: '#777a78', metalness: 0.48, roughness: 0.42 });
  const matMaterial = new THREE.MeshStandardMaterial({ color: '#b0aea5', roughness: 0.82 });
  box(group, 'artwork-frame', [1.24, 1.54, 0.085], [0, 0, 0], frameMaterial);
  box(group, 'artwork-mat', [1.15, 1.45, 0.028], [0, 0, 0.052], matMaterial);
  const texture = new THREE.CanvasTexture(paintingCanvas(style, title));
  texture.colorSpace = THREE.SRGBColorSpace;
  const image = new THREE.Mesh(new THREE.PlaneGeometry(1.075, 1.375), new THREE.MeshBasicMaterial({ map: texture }));
  image.position.z = 0.071;
  image.userData = { action: 'poster', label: `Artwork: ${title}` };
  interactables.push(image);
  group.add(image);
  scene.add(group);
}

function paintingCanvas(style, title) {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 620;
  const ctx = canvas.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 480, 620);
  bg.addColorStop(0, '#343a3b'); bg.addColorStop(.55, '#242a2d'); bg.addColorStop(1, '#171d20');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 480, 620);
  ctx.strokeStyle = '#c7c0ad24'; ctx.lineWidth = 1;
  for (let x = 28; x < 480; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 620); ctx.stroke(); }
  for (let y = 28; y < 620; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(480, y); ctx.stroke(); }
  if (style === 'orbital') {
    ctx.save(); ctx.translate(245, 278);
    for (let i = 0; i < 5; i += 1) {
      ctx.save(); ctx.rotate(i * .42 - .8); ctx.beginPath();
      ctx.ellipse(0, 0, 168 - i * 16, 76 + i * 8, 0, 0, Math.PI * 2);
      ctx.strokeStyle = i % 2 ? '#a6b0ad88' : '#c5b99599'; ctx.lineWidth = i === 0 ? 3 : 1.5; ctx.stroke(); ctx.restore();
    }
    const orb = ctx.createRadialGradient(-35, -42, 8, 0, 0, 104);
    orb.addColorStop(0, '#d1c8ae'); orb.addColorStop(.28, '#828d8a'); orb.addColorStop(1, '#343f42');
    ctx.beginPath(); ctx.arc(0, 0, 94, 0, Math.PI * 2); ctx.fillStyle = orb; ctx.fill();
    ctx.beginPath(); ctx.arc(-34, -31, 9, 0, Math.PI * 2); ctx.fillStyle = '#e3d6b7'; ctx.fill(); ctx.restore();
    for (const [px, py] of [[78,150],[385,210],[110,430],[370,420],[300,110]]) { ctx.beginPath(); ctx.arc(px,py,5,0,Math.PI*2); ctx.fillStyle='#d2c4a2'; ctx.fill(); }
  } else if (style === 'road') {
    const moon = ctx.createRadialGradient(335, 170, 12, 335, 170, 92);
    moon.addColorStop(0, '#d4cfbd'); moon.addColorStop(1, '#9da29c00'); ctx.fillStyle = moon; ctx.fillRect(220,55,230,230);
    ctx.fillStyle='#626c6b'; ctx.beginPath(); ctx.moveTo(0,360); ctx.lineTo(105,225); ctx.lineTo(180,300); ctx.lineTo(280,190); ctx.lineTo(480,355); ctx.lineTo(480,620); ctx.lineTo(0,620); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#414b4e'; ctx.beginPath(); ctx.moveTo(0,430); ctx.lineTo(130,315); ctx.lineTo(220,385); ctx.lineTo(330,270); ctx.lineTo(480,405); ctx.lineTo(480,620); ctx.lineTo(0,620); ctx.closePath(); ctx.fill();
    const road = ctx.createLinearGradient(220,330,240,620); road.addColorStop(0,'#8e928a'); road.addColorStop(1,'#343b3d');
    ctx.fillStyle=road; ctx.beginPath(); ctx.moveTo(215,340); ctx.lineTo(265,340); ctx.lineTo(410,620); ctx.lineTo(65,620); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#d2c6a7'; ctx.lineWidth=5; ctx.setLineDash([24,22]); ctx.beginPath(); ctx.moveTo(240,370); ctx.lineTo(240,620); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle='#c2b99f88'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(0,365); ctx.lineTo(480,365); ctx.stroke();
  } else {
    const points = [];
    for (let i = 0; i < 13; i += 1) points.push([38 + i * 34, 300 + Math.sin(i * .82) * 72 + Math.cos(i * .31) * 38]);
    ctx.beginPath(); points.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));
    ctx.strokeStyle='#c7b995'; ctx.lineWidth=7; ctx.lineJoin='round'; ctx.stroke();
    ctx.beginPath(); points.forEach(([px,py],i)=>i?ctx.lineTo(px,py+72):ctx.moveTo(px,py+72));
    ctx.strokeStyle='#82918d66'; ctx.lineWidth=2; ctx.stroke();
    points.forEach(([px,py],i)=>{
      ctx.beginPath(); ctx.arc(px,py,i%3===0?10:6,0,Math.PI*2); ctx.fillStyle=i%3===0?'#d3c6a5':'#9daaa5'; ctx.fill();
      ctx.beginPath(); ctx.arc(px,py,i%3===0?19:13,0,Math.PI*2); ctx.strokeStyle='#c7c0ad55'; ctx.lineWidth=1.5; ctx.stroke();
    });
    ctx.strokeStyle='#7f8b89'; ctx.lineWidth=2;
    for(let i=0;i<points.length-1;i+=1){ctx.beginPath();ctx.moveTo(points[i][0],points[i][1]);ctx.lineTo(points[i+1][0],points[i+1][1]);ctx.stroke();}
    ctx.fillStyle='#d1c5a8'; ctx.font='600 19px monospace'; ctx.fillText('01  /  13',38,150);
  }
  ctx.fillStyle='#d5d0c2'; ctx.font='500 15px monospace'; ctx.letterSpacing='3px'; ctx.fillText(title,32,42);
  ctx.fillStyle='#bdb39a'; ctx.fillRect(32,565,44,3);
  ctx.fillStyle='#a7aeaa'; ctx.font='14px monospace'; ctx.fillText('SM  ·  STUDIO SERIES',32,594);
  return canvas;
}

function makePinboard(x, y) {
  box(scene, 'pinboard', [1.7, 1.25, 0.13], [x, y, -4.8], new THREE.MeshStandardMaterial({ color: '#7f765f', roughness: 1 }));
  const papers = ['#ece8d8', '#d8e4d1', '#d9dce5'];
  papers.forEach((color, i) => {
    const paper = box(scene, 'pinned-note', [0.38, 0.46, 0.025], [x - 0.48 + i * 0.47, y + (i % 2 ? 0.1 : -0.04), -4.7], new THREE.MeshStandardMaterial({ color, roughness: 1 }));
    paper.rotation.z = (i - 1) * 0.08;
    cylinder(scene, 'pin', 0.027, 0.027, 0.025, [paper.position.x, paper.position.y + 0.17, -4.66], new THREE.MeshStandardMaterial({ color: '#b05a4d', metalness: 0.2 }), 8);
  });
}

function makeCarpet() {
  const carpet = new THREE.Group();
  carpet.position.set(-0.2, 0.035, 0.15);
  carpet.rotation.x = -Math.PI / 2;
  const count = 32;
  const geometry = new THREE.PlaneGeometry(3.45, 2.35, 1, 1);
  for (let i = 0; i < count; i += 1) {
    const material = new THREE.ShaderMaterial({
      vertexShader: carpetVertex,
      fragmentShader: carpetFragment,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color('#976d58') },
        uShellCount: { value: count },
        uShellIndex: { value: i },
        uShellLength: { value: 0.045 },
        uDensity: { value: 92 },
        uThickness: { value: 1.65 },
      },
    });
    const shell = new THREE.Mesh(geometry, material);
    shell.position.z = i * 0.0007;
    shell.castShadow = i === count - 1;
    carpet.add(shell);
  }
  scene.add(carpet);
}

function buildFurniture() {
  const desk = new THREE.Group();
  desk.position.set(0.25, 0, -1.75);
  box(desk, 'desk-top', [6.5, 0.18, 1.55], [0, 1.15, 0], mats.woodTop);
  box(desk, 'desk-apron', [5.8, 0.17, 1.24], [0, 0.99, -0.03], mats.wood);
  for (const x of [-2.82, 2.82]) {
    for (const z of [-0.58, 0.58]) box(desk, 'desk-leg', [0.12, 1.02, 0.12], [x, 0.5, z], mats.dark);
  }
  box(desk, 'desk-front-drawer', [1.4, 0.3, 0.08], [0.25, 0.82, 0.8], mats.wood);

  const deskNeon = new THREE.MeshStandardMaterial({
    name: 'neon-desk-strip', color: '#b9fff0', emissive: '#0ee4cf',
    emissiveIntensity: 1.25, metalness: 0.1, roughness: 0.25,
  });
  box(desk, 'neon-desk-edge', [5.9, 0.035, 0.035], [0, 1.075, 0.79], deskNeon, { castShadow: false, receiveShadow: false });

  box(desk, 'drawer-pull', [0.36, 0.025, 0.025], [0.25, 0.82, 0.855], mats.metal);
  scene.add(desk);

  const screenContext = { scene, box, mats, interactables, focusPoints, addCSSScreen };
  createMonitor(screenContext, -1.35, 'leftScreen', 'ABOUT / SYSTEM');
  createMonitor(screenContext, 1.0, 'rightScreen', 'PROJECTS / INDEX');
  buildSpotifyMiniDisplay(desk);
  buildKeyboard(desk, 0.0, 1.275, 0.42);
  buildMouse(1.35, 1.285, -1.40);
  buildSpeaker(-2.55, 1.39, -2.03);
  buildComputerTower(desk, 2.65, 0.23, -0.33);
  buildMug(2.1, 1.245, -1.35);
  buildBooks(-2.7, 1.3, -1.35);
  buildPlant(-4.7, 0, -3.3);
  buildShelf();
  buildChair();
  buildRubiksCube();
}

function createSpotifyMiniScreen() {
  const albums = [
    { id: '0OAv7DCME2AV4q1KPO95HY', name: 'ICEMAN' },
    { id: '4gvyJRNQPBb1kOWqwZjUYI', name: 'HABIBTI / FOMO' },
    { id: '1lXY618HWkwYKJWBRYR4MK', name: 'MORE LIFE' },
  ];
  const root = document.createElement('section');
  root.className = 'spotify-mini-screen';
  root.setAttribute('aria-label', 'Spotify mini player');
  root.innerHTML = `
    <header class="spotify-mini-head"><span class="spotify-mini-brand"><i></i> SPOTIFY</span><span>DESK PLAYER</span></header>
    <nav class="spotify-mini-albums" aria-label="Choose album">
      ${albums.map((album, index) => `<button type="button" data-album="${album.id}" class="${index === 0 ? 'selected' : ''}" aria-pressed="${index === 0}">${album.name}</button>`).join('')}
    </nav>
    <iframe title="Spotify album player" src="https://open.spotify.com/embed/album/0OAv7DCME2AV4q1KPO95HY?utm_source=generator&theme=0" width="100%" height="152" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="eager"></iframe>
    <footer class="spotify-mini-foot"><span>LISTEN ON SPOTIFY</span><a href="https://open.spotify.com/album/0OAv7DCME2AV4q1KPO95HY" target="_blank" rel="noopener noreferrer">FULL PLAYER ↗</a></footer>`;
  root.addEventListener('pointerdown', event => event.stopPropagation());
  root.addEventListener('wheel', event => event.stopPropagation());
  root.addEventListener('click', event => {
    const button = event.target.closest('[data-album]');
    if (!button) return;
    const album = albums.find(item => item.id === button.dataset.album);
    if (!album) return;
    root.querySelectorAll('[data-album]').forEach(item => {
      const selected = item === button;
      item.classList.toggle('selected', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    root.querySelector('iframe').src = `https://open.spotify.com/embed/album/${album.id}?utm_source=generator&theme=0`;
    root.querySelector('.spotify-mini-foot a').href = `https://open.spotify.com/album/${album.id}`;
  });
  return root;
}

function buildSpotifyMiniDisplay(parent) {
  // A compact third display replaces the right speaker and sits clear of the mug and lamp.
  const display = new THREE.Group();
  display.name = 'Spotify desk display';
  display.position.set(2.30, 0, -0.28);
  box(display, 'spotify-mini-display-shell', [1.08, 0.86, 0.11], [0, 1.78, 0], mats.dark);
  box(display, 'spotify-mini-display-bezel', [1.025, 0.805, 0.028], [0, 1.78, 0.065], mats.black);
  box(display, 'spotify-mini-display-inner-trim', [0.99, 0.77, 0.012], [0, 1.78, 0.084], new THREE.MeshStandardMaterial({ color: '#b8a77d', metalness: 0.58, roughness: 0.34 }));
  box(display, 'spotify-mini-display-stand', [0.15, 0.25, 0.15], [0, 1.315, -0.015], mats.metal);
  box(display, 'spotify-mini-display-base', [0.48, 0.05, 0.28], [0, 1.25, 0.015], mats.metal);
  parent.add(display);
  const screen = createSpotifyMiniScreen();
  addCSSScreen(screen, [2.55, 1.78, -2.03], [0.96 / 320, 0.75 / 245, 1]);
  focusPoints.spotify = {
    position: new THREE.Vector3(2.55, 2.12, 1.55),
    target: new THREE.Vector3(2.55, 1.78, -2.03),
  };
}

function buildKeyboard(parent, x, y, z) {
  const base = box(parent, 'keyboard', [1.48, 0.065, 0.48], [x, y, z], mats.dark);
  for (let row = 0; row < 4; row += 1) {
    const count = row === 3 ? 8 : 13;
    for (let col = 0; col < count; col += 1) {
      const key = box(parent, 'key', [0.078, 0.026, 0.072], [x - 0.65 + col * 0.101, y + 0.045, z - 0.16 + row * 0.093], mats.fabric, { castShadow: false });
      key.material = mats.fabric;
    }
  }
  return base;
}

function buildMouse(x, y, z) {
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 12), new THREE.MeshStandardMaterial({ color: '#343a38', roughness: 0.48 }));
  mouse.scale.set(0.72, 0.34, 1.05);
  mouse.position.set(x, y, z);
  mouse.castShadow = true;
  scene.add(mouse);
  box(scene, 'mouse-wheel', [0.025, 0.04, 0.06], [x, y + 0.05, z - 0.02], mats.metal);
}

function buildSpeaker(x, y, z) {
  box(scene, 'speaker', [0.44, 0.72, 0.42], [x, y, z], mats.dark);
  cylinder(scene, 'speaker-cone', 0.13, 0.14, 0.04, [x, y + 0.11, z + 0.22], mats.black, 24).rotation.x = Math.PI / 2;
  cylinder(scene, 'speaker-tweeter', 0.07, 0.08, 0.04, [x, y - 0.18, z + 0.22], mats.metal, 20).rotation.x = Math.PI / 2;
}

function buildComputerTower(parent, x, y, z) {
  box(parent, 'computer-tower', [0.48, 0.86, 0.62], [x, y + 0.43, z], mats.dark);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.68), new THREE.MeshStandardMaterial({ color: '#252e2e', emissive: '#22392d', emissiveIntensity: 0.45 }));
  face.position.set(x, y + 0.43, z + 0.316);
  parent.add(face);
  for (let i = 0; i < 5; i += 1) box(parent, 'tower-vent', [0.22, 0.018, 0.015], [x, y + 0.24 + i * 0.075, z + 0.329], mats.metal, { castShadow: false });
}

function buildMug(x, y, z) {
  cylinder(scene, 'coffee-mug', 0.14, 0.15, 0.21, [x, y + 0.1, z], new THREE.MeshStandardMaterial({ color: '#e5e2d7', roughness: 0.28 }), 24);
  cylinder(scene, 'coffee', 0.112, 0.112, 0.012, [x, y + 0.205, z], new THREE.MeshStandardMaterial({ color: '#3b2418', roughness: 0.25 }), 24);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 18, Math.PI), new THREE.MeshStandardMaterial({ color: '#e5e2d7', roughness: 0.28 }));
  handle.position.set(x + 0.15, y + 0.11, z);
  handle.rotation.z = -Math.PI / 2;
  scene.add(handle);
  const smokeMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime; void main(){ float y=vUv.y; float x=vUv.x-0.5; float wave=sin(y*10.0-uTime*1.5)*0.08+sin(y*17.0-uTime*0.8)*0.035; float width=(0.12+0.16*y)*(1.0-y); float d=abs(x-wave); float alpha=(1.0-smoothstep(width-0.045,width,d))*(1.0-y)*0.46; gl_FragColor=vec4(vec3(0.84,0.88,0.84),alpha); }`,
  });
  steamUniform = smokeMaterial.uniforms;
  const smoke = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.75, 1, 8), smokeMaterial);
  smoke.position.set(x, y + 0.65, z);
  scene.add(smoke);
}

function buildBooks(x, y, z) {
  const colors = ['#7c4e3c', '#c4ae7a', '#435b52'];
  colors.forEach((color, i) => {
    const book = box(scene, 'book', [0.6, 0.12, 0.36], [x + i * 0.02, y + i * 0.13, z], new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
    book.rotation.y = (i - 1) * 0.08;
  });
}

function buildPlant(x, y, z) {
  cylinder(scene, 'plant-pot', 0.38, 0.27, 0.55, [x, y + 0.28, z], new THREE.MeshStandardMaterial({ color: '#76503d', roughness: 0.68 }), 20);
  cylinder(scene, 'plant-soil', 0.31, 0.31, 0.035, [x, y + 0.56, z], new THREE.MeshStandardMaterial({ color: '#343127' }), 20);
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), mats.plant);
    leaf.scale.set(0.65, 1.8, 0.42);
    leaf.position.set(x + Math.cos(angle) * 0.22, y + 0.72 + (i % 3) * 0.10, z + Math.sin(angle) * 0.22);
    leaf.rotation.z = Math.cos(angle) * 0.5;
    leaf.rotation.x = Math.sin(angle) * 0.38;
    leaf.castShadow = true;
    scene.add(leaf);
  }
}

function buildShelf() {
  box(scene, 'wall-shelf', [3.0, 0.13, 0.55], [2.1, 3.32, -4.56], mats.woodTop);
  for (let i = 0; i < 5; i += 1) {
    const height = 0.55 + (i % 2) * 0.14;
    const book = box(scene, 'shelf-book', [0.19, height, 0.35], [1.0 + i * 0.25, 3.32 + height / 2 + 0.06, -4.55], new THREE.MeshStandardMaterial({ color: ['#6b5143', '#53655b', '#b3916c', '#434d5c', '#8a6655'][i] }));
    book.rotation.z = i === 4 ? -0.13 : 0;
  }
  buildPlant(3.05, 3.39, -4.55);
}

function buildChair() {
  // Height-adjustable studio stool: no backrest, headrest, or arm supports.
  // Keep the original room position and group animation.
  chair = new THREE.Group();
  chair.name = 'Studio stool';
  chair.position.set(-0.2, 0, 0.15);

  const seat = new THREE.MeshStandardMaterial({ color: '#202a29', roughness: 0.78 });
  const seatInset = new THREE.MeshStandardMaterial({ color: '#35413e', roughness: 0.92 });
  const trim = new THREE.MeshStandardMaterial({ color: '#00bfae', emissive: '#006d64', emissiveIntensity: 0.22, roughness: 0.48 });

  // Five-wheel weighted base and central height-adjustable column.
  cylinder(chair, 'stool-base-hub', 0.16, 0.18, 0.14, [0, 0.12, 0], mats.dark);
  for (let i = 0; i < 5; i += 1) {
    const a = i * Math.PI * 2 / 5;
    const x = Math.cos(a);
    const z = Math.sin(a);
    const spoke = box(chair, 'stool-base-spoke', [0.68, 0.075, 0.105], [x * 0.30, 0.085, z * 0.30], mats.dark);
    spoke.rotation.y = -a;
    cylinder(chair, 'stool-caster', 0.075, 0.075, 0.14, [x * 0.61, 0.045, z * 0.61], mats.black, 14).rotation.z = Math.PI / 2;
  }
  cylinder(chair, 'stool-gas-lift', 0.075, 0.105, 0.72, [0, 0.53, 0], mats.metal);

  // Circular footrest ring, supported by four slim metal brackets.
  const footrest = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.035, 10, 48), mats.metal);
  footrest.name = 'stool-footrest-ring';
  footrest.rotation.x = Math.PI / 2;
  footrest.position.set(0, 0.48, 0);
  footrest.castShadow = true;
  chair.add(footrest);
  for (let i = 0; i < 4; i += 1) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    cylinder(chair, 'stool-footrest-support', 0.018, 0.018, 0.36,
      [Math.cos(a) * 0.43, 0.30, Math.sin(a) * 0.43], mats.metal, 10);
  }

  // Broad, softly rounded circular upholstered seat with a restrained edge seam.
  cylinder(chair, 'stool-seat-shell', 0.56, 0.54, 0.16, [0, 0.98, 0], mats.dark, 48);
  cylinder(chair, 'stool-seat-cushion', 0.535, 0.535, 0.105, [0, 1.105, 0], seat, 48);
  cylinder(chair, 'stool-seat-inset', 0.46, 0.46, 0.018, [0, 1.163, 0], seatInset, 48);
  const seatSeam = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.012, 8, 48), trim);
  seatSeam.name = 'stool-seat-piping';
  seatSeam.position.y = 1.155;
  seatSeam.rotation.x = Math.PI / 2;
  chair.add(seatSeam);

  chair.userData.action = 'stool';
  chair.userData.label = 'Studio stool';
  interactables.push(chair);
  scene.add(chair);
}
function buildLamp() {
  cylinder(scene, 'desk-lamp-base', 0.21, 0.24, 0.08, [2.18, 1.29, -0.6], mats.metal);
  const arm = cylinder(scene, 'desk-lamp-arm', 0.035, 0.035, 0.68, [2.18, 1.62, -0.6], mats.metal);
  arm.rotation.z = -0.35;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.34, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#d6b77b', roughness: 0.42, metalness: 0.18, emissive: '#7b4f20', emissiveIntensity: 0.12, side: THREE.DoubleSide }));
  shade.position.set(2.36, 1.98, -0.6);
  shade.rotation.z = -Math.PI / 2;
  scene.add(shade);
}

function buildRubiksCube() {
  rubik = new THREE.Group();
  rubik.name = 'Rubiks cube';
  rubik.position.set(-2.28, 1.36, -1.55);
  rubik.scale.setScalar(0.24);
  rubik.rotation.set(-0.22, 0.35, 0.05);
  const spacing = 0.36;
  const edge = 0.333;
  const palette = { x: '#d34732', nx: '#ed7a25', y: '#f0f0e5', ny: '#e4cb39', z: '#3674c8', nz: '#489e63', core: '#202322' };
  for (let x = -1; x <= 1; x += 1) for (let y = -1; y <= 1; y += 1) for (let z = -1; z <= 1; z += 1) {
    const faces = [x === 1 ? palette.x : palette.core, x === -1 ? palette.nx : palette.core, y === 1 ? palette.y : palette.core, y === -1 ? palette.ny : palette.core, z === 1 ? palette.z : palette.core, z === -1 ? palette.nz : palette.core];
    const piece = new THREE.Mesh(new THREE.BoxGeometry(edge, edge, edge), faces.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.02 })));
    piece.position.set(x * spacing, y * spacing, z * spacing);
    piece.userData.grid = new THREE.Vector3(x, y, z);
    piece.userData.cubelet = true;
    piece.castShadow = true;
    piece.receiveShadow = true;
    rubik.add(piece);
    rubikPieces.push(piece);
  }
  scene.add(rubik);
  interactables.push(...rubikPieces);
}


export function buildWorld(context) {
  scene = context.scene;
  focusPoints = context.focusPoints;
  interactables = context.interactables;
  addCSSScreen = context.addCSSScreen;
  chair = undefined;
  steamUniform = undefined;
  rubikPieces = [];
  buildRoom();
  buildFurniture();
  return { mats, box, cylinder, chair, steamUniform, rubik, rubikPieces };
}
