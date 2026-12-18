import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';
import { createArcade } from './arcade.js';
import { buildWorld } from './world.js?v=graphite-20261218';

const $ = (selector, root = document) => root.querySelector(selector);
const loading = $('#loading');
const loadingStatus = $('#loading-status');
const webglHost = $('#webgl');
const cssHost = $('#css3d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let compactLayout = innerWidth < 700 || innerHeight < 560;
const clock = new THREE.Clock();
const scene = new THREE.Scene();
scene.background = new THREE.Color('#171a1c');
scene.fog = new THREE.Fog('#171a1c', 24, 44);

let renderer;
let cssRenderer;
let camera;
let controls;
let rubik;
let rubikPieces = [];
let activeTurn = null;
let pointerStart = null;
let chair;
let steamUniform;
let windowLightRef;
let lampLightRef;
let neonLights = [];
let neonMaterials = [];
let neonGlowMaterials = [];
let mats;
let box;
let cylinder;
let disposed = false;
let soundEnabled = false;
let audioContext;
let ambienceNodes = [];
let focusAnimation = 0;
let originalCameraFov = null;
let introCameraFov = null;
let mobileTourActive = false;
let mobileTourFrame = 0;
let mobileTourStartedAt = 0;
const MOBILE_TOUR_DURATION = 5600;
const interactables = [];
const focusPoints = {};
let currentFocusKey = 'overview';

try {
  if (loadingStatus) loadingStatus.textContent = 'Building the room geometry…';
  setupRenderers();
  setupLighting();
  const world = buildWorld({ scene, interactables, focusPoints, addCSSScreen });
  ({ mats, box, cylinder, chair, steamUniform, rubik, rubikPieces } = world);
  focusPoints.seated = { position: new THREE.Vector3(0.15, 3.05, 4.35), target: new THREE.Vector3(0, 2.05, -2.1) };
  neonLights = [];
  neonMaterials = [];
  neonGlowMaterials = [];
  scene.traverse((object) => {
    if (object.isPointLight && object.name.startsWith('neon-fill')) neonLights.push({ light: object, base: object.intensity });
    if (object.material) {
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        if (material.name?.startsWith('neon-glow-') && !neonGlowMaterials.some((entry) => entry.material === material)) {
          neonGlowMaterials.push({ material, base: material.opacity || 0.2 });
        } else if (material.name?.startsWith('neon-') && !neonMaterials.some((entry) => entry.material === material)) {
          neonMaterials.push({ material, base: material.emissiveIntensity || 1 });
        }
      });
    }
  });
  createArcade({ scene, mats, box, cylinder, interactables, focusPoints, addCSSScreen });
  setupControls();
  setupEvents();
  if (loadingStatus) loadingStatus.textContent = 'Finishing the room…';
  resize();
  requestAnimationFrame(() => {
    animate();
  });
} catch (error) {
  console.error('Buildroom could not start:', error.stack || error);
  const fallback = $('#fallback');
  const note = fallback?.querySelector('p');
  if (note) note.textContent = `3D startup error: ${error?.message || String(error)}. Please refresh once; if it persists, this diagnostic identifies the exact failure.`;
  if (fallback) fallback.hidden = false;
  window.__studioFailed?.(error);
}

function setupRenderers() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (error) {
    throw new Error(`WebGL is unavailable. ${error.message}`);
  }
  const isMobile = compactLayout;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isMobile ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  webglHost.appendChild(renderer.domElement);

  cssRenderer = new CSS3DRenderer();
  cssRenderer.domElement.style.position = 'absolute';
  cssRenderer.domElement.style.inset = '0';
  cssRenderer.domElement.style.pointerEvents = 'none';
  cssHost.appendChild(cssRenderer.domElement);

  // Portrait screens use a closer composition; the mobile camera tour reveals the room after loading.
  camera = new THREE.PerspectiveCamera(isMobile ? 70 : 36, 1, 0.1, 100);
  originalCameraFov = camera.fov;
  introCameraFov = isMobile ? originalCameraFov : Math.max(28, originalCameraFov * (2 / 3));
  camera.fov = introCameraFov;
  camera.updateProjectionMatrix();
  camera.position.set(isMobile ? 0.15 : 2.8, isMobile ? 7.2 : 5.15, isMobile ? 20.5 : 13.5);
}

function setupLighting() {
  scene.add(new THREE.HemisphereLight(0xbec2bf, 0x222629, 1.35));
  const key = new THREE.DirectionalLight(0xd8d5cb, 2.05);
  key.position.set(-5, 9, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -7;
  key.shadow.camera.right = 7;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -6;
  key.shadow.bias = -0.00012;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 3;
  scene.add(key);
  windowLightRef = new THREE.PointLight(0x91aaa5, 17, 12, 2);
  windowLightRef.position.set(-4.4, 3.2, -3.3);
  scene.add(windowLightRef);
  lampLightRef = new THREE.PointLight(0xc5b38f, 14, 6, 2);
  lampLightRef.position.set(2.1, 2.55, -1.15);
  scene.add(lampLightRef);
}

function addCSSScreen(element, position, scale, rotation = [0, 0, 0]) {
  const object = new CSS3DObject(element);
  object.position.set(...position);
  object.rotation.set(...rotation);
  object.scale.set(...scale);
  scene.add(object);
}

function setupControls() {
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(compactLayout ? 0.15 : 0, compactLayout ? 2.45 : 2.75, compactLayout ? -1.1 : -0.9);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.rotateSpeed = compactLayout ? 0.48 : 0.56;
  controls.zoomSpeed = 0.78;
  controls.minDistance = 2.0;
  controls.maxDistance = compactLayout ? 19 : 17;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minAzimuthAngle = -1.22;
  controls.maxAzimuthAngle = 1.22;
  controls.enablePan = false;
  controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
  controls.mouseButtons.MIDDLE = THREE.MOUSE.DOLLY;
  controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
  controls.touches.ONE = THREE.TOUCH.ROTATE;
  controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
  controls.update();
  focusPoints.overview = { position: camera.position.clone(), target: controls.target.clone() };
}

function setupEvents() {
  renderer.domElement.addEventListener('pointerdown', (event) => { if (mobileTourActive) skipMobileTour(); onPointerDown(event); });
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointercancel', () => { pointerStart = null; });
  renderer.domElement.addEventListener('click', onSceneClick);
  addEventListener('resize', resize);
  addEventListener('keydown', (event) => {
    const target = event.target;
    if (target?.closest?.('input,textarea,select,button,a,[contenteditable="true"]')) return;
    const key = event.key.toLowerCase();
    if (key === 'r' || key === '0') { event.preventDefault(); resetCamera(); return; }
    const destinations = { '1': 'overview', '2': 'leftScreen', '3': 'rightScreen', '4': 'arcade', '5': 'spotify' };
    if (destinations[key]) { event.preventDefault(); focus(destinations[key]); }
  });
  $('#reset-camera').addEventListener('click', resetCamera);
  $('#skip-tour')?.addEventListener('click', skipMobileTour);
  document.querySelectorAll('[data-focus]').forEach((button) => button.addEventListener('click', () => focus(button.dataset.focus)));

}

function onPointerDown(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  const pointer = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(pointer, camera);
  const hit = ray.intersectObjects(rubikPieces, false)[0];
  pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY, hit: hit || null };
  if (hit) {
    controls.enabled = false;
    renderer.domElement.setPointerCapture(event.pointerId);
  }
}

function onPointerUp(event) {
  if (!pointerStart || pointerStart.id !== event.pointerId) return;
  const dx = event.clientX - pointerStart.x;
  const dy = event.clientY - pointerStart.y;
  if (pointerStart.hit && Math.hypot(dx, dy) > 12) turnRubik(pointerStart.hit, dx, dy);
  controls.enabled = true;
  pointerStart = null;
}

function turnRubik(hit, dx, dy) {
  if (activeTurn) return;
  playTone(390, 0.045);
  const normalWorld = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
  const horizontal = Math.abs(dx) >= Math.abs(dy);
  const screenTangent = horizontal
    ? new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(Math.sign(dx))
    : new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(-Math.sign(dy));
  const axisWorld = normalWorld.clone().cross(screenTangent).normalize();
  const axisLocal = axisWorld.applyQuaternion(rubik.quaternion.clone().invert());
  const values = [Math.abs(axisLocal.x), Math.abs(axisLocal.y), Math.abs(axisLocal.z)];
  const index = values.indexOf(Math.max(...values));
  const axis = new THREE.Vector3(index === 0 ? Math.sign(axisLocal.x) : 0, index === 1 ? Math.sign(axisLocal.y) : 0, index === 2 ? Math.sign(axisLocal.z) : 0);
  const layer = Math.round(hit.object.position.dot(axis));
  const pieces = rubikPieces.filter((piece) => Math.round(piece.position.dot(axis)) === layer);
  const pivot = new THREE.Group();
  pivot.position.copy(axis).multiplyScalar(layer * 0.36);
  rubik.add(pivot);
  pieces.forEach((piece) => pivot.attach(piece));
  const sign = Math.sign(axis.dot(axisLocal));
  activeTurn = { pivot, pieces, axis, angle: sign * Math.PI / 2, elapsed: 0, duration: reducedMotion ? 0.01 : 0.22 };
}

function onSceneClick(event) {
  if (pointerStart?.hit) return;
  const rect = renderer.domElement.getBoundingClientRect();
  const pointer = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(pointer, camera);
  const hit = ray.intersectObjects(interactables, true).find((item) => item.object.userData.action || item.object.parent?.userData.action);
  if (!hit) return;
  let actionObject = hit.object;
  while (actionObject && !actionObject.userData.action) actionObject = actionObject.parent;
  const data = actionObject?.userData || {};
  if (data.action === 'stool') { focus('seated'); return; }
  if (data.action === 'arcade') { focus('arcade'); return; }
  if (data.action === 'leftScreen' || data.action === 'rightScreen') focus(data.action);
  if (data.action === 'poster') {
    const poster = hit.object;
    poster.scale.setScalar(1.035);
    setTimeout(() => poster.scale.setScalar(1), 220);
  }
  $('#object-label').textContent = data.label;
  setTimeout(() => { $('#object-label').textContent = ''; }, 1900);
}

function focus(key) {
  const point = focusPoints[key];
  if (!point) return;
  if (focusAnimation) cancelAnimationFrame(focusAnimation);
  playTone(520, 0.035);
  currentFocusKey = key;
  controls.enabled = false;
  const startPosition = camera.position.clone();
  const startTarget = controls.target.clone();
  const began = performance.now();
  const duration = reducedMotion ? 1 : 1250;
  const tick = (now) => {
    const t = Math.min(1, (now - began) / duration);
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    camera.position.lerpVectors(startPosition, point.position, eased);
    controls.target.lerpVectors(startTarget, point.target, eased);
    camera.lookAt(controls.target);
    if (t < 1) focusAnimation = requestAnimationFrame(tick);
    else { focusAnimation = 0; controls.enabled = true; }
  };
  focusAnimation = requestAnimationFrame(tick);
  document.querySelectorAll('[data-focus]').forEach((button) => button.classList.toggle('active', button.dataset.focus === key));
  // The floating intro belongs to the overview composition; hide it when a monitor or arcade is in focus.
  $('.scene-title')?.classList.toggle('is-dismissed', key !== 'overview');
}

function resetCamera() { focus('overview'); }

function startLensReveal() {
  if (!camera || !controls || originalCameraFov == null) return;
  if (compactLayout) {
    if (reducedMotion) {
      const finalFrame = mobileTourFrames().at(-1);
      camera.position.copy(finalFrame.position);
      controls.target.copy(finalFrame.target);
      camera.lookAt(controls.target);
      focusPoints.overview = { position: camera.position.clone(), target: controls.target.clone() };
    } else startMobileTour();
    return;
  }
  const controlsWereEnabled = controls.enabled;
  const startFov = camera.fov;
  const startedAt = performance.now();
  const experience = $('#experience');
  controls.enabled = false;
  experience?.classList.add('lens-shake');
  const tick = (now) => {
    const progress = Math.min((now - startedAt) / 600, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    camera.fov = startFov + (originalCameraFov - startFov) * eased;
    camera.updateProjectionMatrix();
    if (progress < 1) {
      requestAnimationFrame(tick);
      return;
    }
    camera.fov = originalCameraFov;
    camera.updateProjectionMatrix();
    controls.enabled = controlsWereEnabled;
    experience?.classList.remove('lens-shake');
  };
  requestAnimationFrame(tick);
}
window.addEventListener('studio:reveal', startLensReveal, { once: true });

function mobileTourFrames() {
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  return [
    { position: v(0.15, 7.2, 20.5), target: v(0.15, 2.55, -1.1), at: 0 },
    { position: v(-2.7, 5.9, 16.1), target: v(-0.45, 2.5, -1.3), at: 0.34 },
    { position: v(2.15, 5.05, 13.2), target: v(0.25, 2.35, -1.2), at: 0.72 },
    { position: v(0.15, 5.25, 14.0), target: v(0.15, 2.45, -1.1), at: 1 }
  ];
}

function startMobileTour() {
  if (!compactLayout || reducedMotion || mobileTourActive) return;
  if (focusAnimation) cancelAnimationFrame(focusAnimation);
  const frames = mobileTourFrames();
  const finalFrame = frames[frames.length - 1];
  mobileTourActive = true;
  mobileTourStartedAt = performance.now();
  controls.enabled = false;
  currentFocusKey = 'overview';
  $('#skip-tour')?.classList.add('is-visible');
  $('#skip-tour')?.setAttribute('aria-hidden', 'false');
  $('.scene-title')?.classList.remove('is-dismissed');

  const tick = (now) => {
    if (!mobileTourActive) return;
    const progress = Math.min((now - mobileTourStartedAt) / MOBILE_TOUR_DURATION, 1);
    let segment = frames.findIndex((frame, index) => index < frames.length - 1 && progress >= frame.at && progress <= frames[index + 1].at);
    if (segment < 0) segment = frames.length - 2;
    const local = (progress - frames[segment].at) / (frames[segment + 1].at - frames[segment].at);
    const eased = local * local * (3 - 2 * local);
    camera.position.lerpVectors(frames[segment].position, frames[segment + 1].position, eased);
    controls.target.lerpVectors(frames[segment].target, frames[segment + 1].target, eased);
    camera.lookAt(controls.target);
    if (progress < 1) mobileTourFrame = requestAnimationFrame(tick);
    else {
      camera.position.copy(finalFrame.position);
      controls.target.copy(finalFrame.target);
      camera.lookAt(controls.target);
      finishMobileTour();
    }
  };
  mobileTourFrame = requestAnimationFrame(tick);
}

function finishMobileTour() {
  mobileTourActive = false;
  if (mobileTourFrame) cancelAnimationFrame(mobileTourFrame);
  mobileTourFrame = 0;
  controls.enabled = true;
  focusPoints.overview = { position: camera.position.clone(), target: controls.target.clone() };
  $('#skip-tour')?.classList.remove('is-visible');
  $('#skip-tour')?.setAttribute('aria-hidden', 'true');
  document.querySelectorAll('[data-focus]').forEach((button) => button.classList.toggle('active', button.dataset.focus === 'overview'));
}

function skipMobileTour() {
  if (!mobileTourActive) return;
  finishMobileTour();
  playTone(520, 0.025);
}

function resize() {
  if (!renderer || !camera) return;
  const width = webglHost.clientWidth;
  const height = webglHost.clientHeight;
  if (!width || !height) return;
  const nextCompactLayout = innerWidth < 700 || innerHeight < 560;
  if (nextCompactLayout !== compactLayout) {
    compactLayout = nextCompactLayout;
    camera.fov = compactLayout ? 70 : 36;
    originalCameraFov = camera.fov;
    introCameraFov = camera.fov;
    camera.position.set(compactLayout ? 0.15 : 2.8, compactLayout ? 7.2 : 5.15, compactLayout ? 20.5 : 13.5);
    controls.target.set(compactLayout ? 0.15 : 0, compactLayout ? 2.45 : 2.75, compactLayout ? -1.1 : -0.9);
    controls.maxDistance = compactLayout ? 19 : 17;
    controls.update();
    focusPoints.overview = { position: camera.position.clone(), target: controls.target.clone() };
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, compactLayout ? 1.75 : 2));
  }
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  cssRenderer.setSize(width, height);
  
}

function animate() {
  if (disposed) return;
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.04);
  const elapsed = clock.elapsedTime;
  if (chair) chair.rotation.y += delta * 0.085;
  if (rubik && !activeTurn) rubik.rotation.y += delta * 0.055;
  if (steamUniform) steamUniform.uTime.value += delta;
  if (windowLightRef) windowLightRef.intensity = 16 + Math.sin(elapsed * 0.42) * 0.8;
  if (lampLightRef) lampLightRef.intensity = 13 + Math.sin(elapsed * 0.8 + 1.4) * 0.6;
  neonLights.forEach(({ light, base }, index) => {
    light.intensity = base * (0.88 + 0.12 * Math.sin(elapsed * 1.15 + index * 1.7));
  });
  neonMaterials.forEach(({ material, base }, index) => {
    material.emissiveIntensity = base * (0.9 + 0.1 * Math.sin(elapsed * 1.35 + index * 0.6));
  });
  neonGlowMaterials.forEach(({ material, base }, index) => {
    material.opacity = base * (0.72 + 0.28 * (0.5 + 0.5 * Math.sin(elapsed * 1.2 + index * 0.55)));
  });
  if (activeTurn) updateRubikTurn(delta);
  controls?.update();
  updateHotspotDots();
  renderer.render(scene, camera);
  cssRenderer.render(scene, camera);
  if (!window.__studioHasRendered) {
    window.__studioHasRendered = true;
    window.__studioReady?.();
  }
}


function updateHotspotDots() {
  const hostRect = webglHost.getBoundingClientRect();
  const projectAnchor = (dot, object, localOffset, visible) => {
    if (!dot || !object || !camera) return;
    dot.classList.toggle('is-visible', Boolean(visible));
    if (!visible) return;
    const anchor = object.localToWorld(localOffset.clone());
    anchor.project(camera);
    const inFront = anchor.z > -1 && anchor.z < 1;
    const inside = Math.abs(anchor.x) <= 1.12 && Math.abs(anchor.y) <= 1.12;
    if (!inFront || !inside) { dot.classList.remove('is-visible'); return; }
    const x = (anchor.x * 0.5 + 0.5) * hostRect.width;
    const y = (-anchor.y * 0.5 + 0.5) * hostRect.height;
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
  };
  projectAnchor($('#stool-hint'), chair, new THREE.Vector3(0, 1.55, 0), currentFocusKey === 'overview');
  const arcade = scene.getObjectByName('Arcade Machine');
  const pillow = scene.getObjectByName('Arcade floor pillow');
  projectAnchor($('#arcade-hint'), arcade, new THREE.Vector3(0, 2.12, 0.48), currentFocusKey === 'overview');
  projectAnchor($('#pillow-hint'), pillow, new THREE.Vector3(0, 0.48, 0), currentFocusKey === 'overview');
  const leftMonitor = scene.getObjectByName('leftScreen');
  const rightMonitor = scene.getObjectByName('rightScreen');
  projectAnchor($('#left-monitor-hint'), leftMonitor, new THREE.Vector3(0, 0.9, 0.2), currentFocusKey === 'seated');
  projectAnchor($('#right-monitor-hint'), rightMonitor, new THREE.Vector3(0, 0.9, 0.2), currentFocusKey === 'seated');
}

function updateRubikTurn(delta) {
  const turn = activeTurn;
  turn.elapsed += delta;
  const progress = Math.min(turn.elapsed / turn.duration, 1);
  const eased = 1 - Math.pow(1 - progress, 3);
  turn.pivot.rotation.set(0, 0, 0);
  turn.pivot.rotateOnAxis(turn.axis, turn.angle * eased);
  if (progress < 1) return;
  for (const piece of turn.pieces) {
    rubik.attach(piece);
    piece.position.set(Math.round(piece.position.x / 0.36) * 0.36, Math.round(piece.position.y / 0.36) * 0.36, Math.round(piece.position.z / 0.36) * 0.36);
    piece.userData.grid.set(Math.round(piece.position.x / 0.36), Math.round(piece.position.y / 0.36), Math.round(piece.position.z / 0.36));
  }
  rubik.remove(turn.pivot);
  activeTurn = null;
}

function escapeHTML(value) { return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])); }

function startAmbience(mood = 'afterhours', volume = 0.28) {
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
    if (ambienceNodes.length) return;
    const now = audioContext.currentTime;
    const master = audioContext.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.12), now + 2.8);
    master.connect(audioContext.destination);

    const profiles = {
      afterhours: { notes: [55, 82.41, 110, 164.81], bass: 55, filter: 760, pulse: 0.07 },
      fomo: { notes: [65.41, 98, 130.81, 196], bass: 65.41, filter: 1180, pulse: 0.16 },
      bluehour: { notes: [73.42, 110, 146.83, 220], bass: 73.42, filter: 520, pulse: 0.045 }
    };
    const profile = profiles[mood] || profiles.afterhours;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = profile.filter;
    filter.Q.value = 0.7;
    filter.connect(master);

    const padGain = audioContext.createGain();
    padGain.gain.value = 0.26;
    padGain.connect(filter);
    profile.notes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const voiceGain = audioContext.createGain();
      oscillator.type = index === 0 ? 'triangle' : 'sine';
      oscillator.frequency.value = frequency;
      oscillator.detune.value = index % 2 ? -5 : 4;
      voiceGain.gain.value = index === 0 ? 0.55 : 0.16 / (index * 0.55);
      oscillator.connect(voiceGain).connect(padGain);
      oscillator.start(now);
      ambienceNodes.push(oscillator, voiceGain);
    });

    const sub = audioContext.createOscillator();
    const subGain = audioContext.createGain();
    sub.type = 'sine';
    sub.frequency.value = profile.bass / 2;
    subGain.gain.value = 0.22;
    sub.connect(subGain).connect(master);
    sub.start(now);

    const lfo = audioContext.createOscillator();
    const lfoDepth = audioContext.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = mood === 'fomo' ? 0.19 : 0.075;
    lfoDepth.gain.value = profile.filter * profile.pulse;
    lfo.connect(lfoDepth).connect(filter.frequency);
    lfo.start(now);

    ambienceNodes.push(sub, subGain, lfo, lfoDepth, filter, padGain, master);
  } catch (error) {
    console.warn('Room audio is unavailable:', error);
  }
}

function stopAmbience() {
  if (!ambienceNodes.length) return;
  const nodes = ambienceNodes;
  const master = nodes[nodes.length - 1];
  if (master?.gain && audioContext) {
    master.gain.cancelScheduledValues(audioContext.currentTime);
    master.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.22);
  }
  ambienceNodes = [];
  window.setTimeout(() => nodes.forEach((node) => {
    try { if (node.stop) node.stop(); node.disconnect(); } catch {}
  }), 1200);
}

function playTone(frequency, duration) {
  if (!soundEnabled) return;
  try {
    audioContext ||= new AudioContext();
    if (audioContext.state === 'suspended') audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.045, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {
    console.warn('Audio feedback is unavailable:', error);
  }
}
