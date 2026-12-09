import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';
import { profile, projects } from './portfolio-data.js';
import { createArcade } from './arcade.js';
import { buildWorld } from './world.js';

const $ = (selector, root = document) => root.querySelector(selector);
const loading = $('#loading');
const loadingStatus = $('#loading-status');
const webglHost = $('#webgl');
const cssHost = $('#css3d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = new THREE.Clock();
const scene = new THREE.Scene();
scene.background = new THREE.Color('#7a827c');
scene.fog = new THREE.Fog('#747c77', 13, 28);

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
let mats;
let box;
let cylinder;
let disposed = false;
let soundEnabled = false;
let audioContext;
let focusAnimation = 0;
const interactables = [];
const focusPoints = {};

try {
  loadingStatus.textContent = 'Building the room geometry…';
  setupRenderers();
  setupLighting();
  const world = buildWorld({ scene, interactables, focusPoints, addCSSScreen });
  ({ mats, box, cylinder, chair, steamUniform, rubik, rubikPieces } = world);
  createArcade({ scene, mats, box, cylinder, interactables, focusPoints, addCSSScreen });
  buildDirectory();
  setupControls();
  setupEvents();
  loadingStatus.textContent = 'Finishing the room…';
  resize();
  requestAnimationFrame(() => {
    loading.classList.add('done');
    animate();
  });
} catch (error) {
  console.error('Buildroom could not start:', error.stack || error);
  $('#fallback').hidden = false;
  loading.classList.add('done');
}

function setupRenderers() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (error) {
    throw new Error(`WebGL is unavailable. ${error.message}`);
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.35 : 1.7));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  webglHost.appendChild(renderer.domElement);

  cssRenderer = new CSS3DRenderer();
  cssRenderer.domElement.style.position = 'absolute';
  cssRenderer.domElement.style.inset = '0';
  cssRenderer.domElement.style.pointerEvents = 'none';
  cssHost.appendChild(cssRenderer.domElement);

  camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
  camera.position.set(8.6, 6.2, 10.2);
}

function setupLighting() {
  scene.add(new THREE.HemisphereLight(0xe3e6df, 0x3a3732, 2.0));
  const key = new THREE.DirectionalLight(0xffe9cd, 3.1);
  key.position.set(-5, 9, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -10;
  key.shadow.camera.right = 10;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -8;
  key.shadow.bias = -0.00025;
  scene.add(key);
  const windowLight = new THREE.PointLight(0xaacde2, 26, 11, 2);
  windowLight.position.set(-4.4, 3.2, -3.3);
  scene.add(windowLight);
  const lamp = new THREE.PointLight(0xffcf85, 18, 5, 2);
  lamp.position.set(2.1, 2.55, -1.15);
  scene.add(lamp);
}

function addCSSScreen(element, position, scale, rotation = [0, 0, 0]) {
  const object = new CSS3DObject(element);
  object.position.set(...position);
  object.rotation.set(...rotation);
  object.scale.set(...scale);
  scene.add(object);
}

function buildDirectory() {
  $('#project-directory').innerHTML = projects.map((project, index) => `<a class="directory-link" href="${project.repo}" target="_blank" rel="noreferrer"><small>${String(index + 1).padStart(2, '0')} / ${escapeHTML(project.area)}</small><b>${escapeHTML(project.name)}</b><span>${escapeHTML(project.description)}</span><i>↗</i></a>`).join('');
}

function setupControls() {
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0.2, 1.25, -0.75);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.rotateSpeed = 0.42;
  controls.zoomSpeed = 0.8;
  controls.minDistance = 5.2;
  controls.maxDistance = 17;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minAzimuthAngle = -1.22;
  controls.maxAzimuthAngle = 1.22;
  controls.enablePan = false;
  controls.target.set(0.2, 1.25, -0.75);
  controls.update();
  focusPoints.overview = { position: camera.position.clone(), target: controls.target.clone() };
}

function setupEvents() {
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointercancel', () => { pointerStart = null; });
  renderer.domElement.addEventListener('click', onSceneClick);
  addEventListener('resize', resize);
  addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'r' && !event.target.closest('input,textarea,button,a')) resetCamera();
  });
  $('#reset-camera').addEventListener('click', resetCamera);
  document.querySelectorAll('[data-focus]').forEach((button) => button.addEventListener('click', () => focus(button.dataset.focus)));
  $('#sound-toggle').addEventListener('click', (event) => {
    const button = event.currentTarget;
    soundEnabled = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(soundEnabled));
    button.textContent = soundEnabled ? 'SOUND ON' : 'SOUND OFF';
    if (soundEnabled) playTone(640, 0.055);
  });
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
  const data = hit.object.userData.action ? hit.object.userData : hit.object.parent.userData;
  if (data.action === 'arcade') focus('arcade');
  if (data.action === 'leftScreen' || data.action === 'rightScreen') focus(data.action);
  $('#object-label').textContent = data.label;
  setTimeout(() => { $('#object-label').textContent = ''; }, 1900);
}

function focus(key) {
  const point = focusPoints[key];
  if (!point) return;
  if (focusAnimation) cancelAnimationFrame(focusAnimation);
  playTone(520, 0.035);
  controls.enabled = false;
  const startPosition = camera.position.clone();
  const startTarget = controls.target.clone();
  const began = performance.now();
  const duration = reducedMotion ? 1 : 850;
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
}

function resetCamera() { focus('overview'); }

function resize() {
  if (!renderer || !camera) return;
  const width = webglHost.clientWidth;
  const height = webglHost.clientHeight;
  if (!width || !height) return;
  camera.aspect = width / height;
  camera.position.x = innerWidth < 700 ? 7.3 : 8.6;
  camera.position.y = innerWidth < 700 ? 5.3 : 6.2;
  camera.position.z = innerWidth < 700 ? 11.3 : 10.2;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  cssRenderer.setSize(width, height);
  if (controls && focusPoints.overview) focusPoints.overview.position.copy(camera.position);
}

function animate() {
  if (disposed) return;
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.04);
  if (chair) chair.rotation.y += delta * 0.32;
  if (steamUniform) steamUniform.uTime.value += delta;
  if (activeTurn) updateRubikTurn(delta);
  controls?.update();
  renderer.render(scene, camera);
  cssRenderer.render(scene, camera);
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
