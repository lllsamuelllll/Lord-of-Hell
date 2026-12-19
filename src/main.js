import * as THREE from '../vendor/three.module.min.js';
import { buildDungeonRoom } from './dungeon-room.js';
import { createModel as createGnasher } from './models/gnasher.js?v=5';
import { createModel as createGoblin } from './models/goblin.js?v=5';
import { createChamferedBoxGeometry } from './voxel-kit.js';
import { createModel as createSkeleton } from './models/skeleton.js?v=5';
import { createModel as createCaveLizard } from './models/cave-lizard.js?v=5';
import { createModel as createNib } from './models/nib.js?v=5';
import { createModel as createWisp } from './models/wisp.js?v=5';
import { createModel as createWarlock } from './models/warlock.js?v=5';

const canvas = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x130e18);
scene.fog = new THREE.FogExp2(0x130e18, 0.028);

// Isometric-style OrthographicCamera (crisp dungeon look, zero perspective distortion)
const camState = {
  angleIndex: 0,
  targetYaw: Math.PI / 4,
  yaw: Math.PI / 4,
  zoom: 1.42,
  targetZoom: 1.42,
  frustum: 11.5,
};

const lookTarget = new THREE.Vector3(0, 0.55, 0);
const camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 80);
function updateCameraTransform() {
  const aspect = window.innerWidth / window.innerHeight;
  const halfH = (camState.frustum / camState.zoom) * 0.5;
  const halfW = halfH * aspect;
  camera.left = -halfW;
  camera.right = halfW;
  camera.top = halfH;
  camera.bottom = -halfH;
  camera.updateProjectionMatrix();

  const dist = 18;
  const elev = 0.64; // ~36.5° classic isometric angle
  camera.position.set(
    Math.cos(camState.yaw) * Math.cos(elev) * dist,
    Math.sin(elev) * dist,
    Math.sin(camState.yaw) * Math.cos(elev) * dist
  );
  camera.lookAt(lookTarget);
}

// Lighting: dark gothic ambient + warm key shadow light + cool dungeon rim
const hemi = new THREE.HemisphereLight(0x6b5b8c, 0x1a1420, 0.95);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight(0xffdfb8, 1.85);
keyLight.position.set(8, 14, 10);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 2;
keyLight.shadow.camera.far = 36;
keyLight.shadow.camera.left = -9;
keyLight.shadow.camera.right = 9;
keyLight.shadow.camera.top = 9;
keyLight.shadow.camera.bottom = -9;
keyLight.shadow.bias = -0.0008;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x7c8cff, 0.65);
rimLight.position.set(-10, 6, -8);
scene.add(rimLight);

// Build Level 1 Dungeon Room
const room = buildDungeonRoom();
scene.add(room.group);

// Spawn Gnasher + all 3 Level 1 Starter Candidates (rebuilt when the Lv tier changes)
const params = new URLSearchParams(location.search);
let tier = Math.max(1, Math.min(5, parseInt(params.get('tier'), 10) || 1));
const SPAWN = [
  [createSkeleton,   new THREE.Vector3(-2.6, 0, 0.9), 0.82],
  [createCaveLizard, new THREE.Vector3(-1.75, 0, 1.9), 0.65],
  [createGoblin,     new THREE.Vector3(-0.6, 0, 2.1), 0.78],
  [createGnasher,    new THREE.Vector3( 0.7, 0, 2.0), 0.72],
  [createNib,        new THREE.Vector3(-1.6, 0, 0.2), 0.70],
  [createWisp,       new THREE.Vector3(-0.1, 0, 0.4), 0.60],
  [createWarlock,    new THREE.Vector3( 1.5, 0, 0.3), 0.62],
];
let units = [];
function buildUnits() {
  for (const u of units) scene.remove(u.group);
  units = SPAWN.map(([make, home, angle]) => ({ ...make(tier), home: home.clone(), angle }));
  for (const u of units) {
    u.group.position.copy(u.home);
    u.group.rotation.y = u.angle;
    u.pos = u.home.clone();
    u.phase = Math.random() * Math.PI * 2;
    scene.add(u.group);
  }
}
buildUnits();

// Mode: 'lineup' | 'patrol' | 'attack'
const viewParam = new URLSearchParams(location.search).get('view');
const VIEW_MODES = { skeleton: 'skeleton', goblin: 'closeup', lizard: 'lizard', gnasher: 'gnasher', nib: 'nib', wisp: 'wisp', warlock: 'warlock', room: 'lineup', patrol: 'patrol', attack: 'attack' };
let mode = VIEW_MODES[viewParam] || 'warlock'; // default: Warlock Close-Up

// Resize handling
function onResize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateCameraTransform();
}
window.addEventListener('resize', onResize);
onResize();

// Touch / Mouse orbit + zoom
let dragging = false;
let lastX = 0;
canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; });
window.addEventListener('pointerup', () => { dragging = false; });
window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX;
  lastX = e.clientX;
  camState.targetYaw += dx * 0.008;
});
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  camState.targetZoom = Math.max(0.7, Math.min(8, camState.targetZoom - e.deltaY * 0.001 * camState.targetZoom));
}, { passive: false });


// ---------------------------------------------------------------------------
// Goblin Close-Up showcase: beveled dark-stone plinth + studio lighting
// ---------------------------------------------------------------------------
const showcase = new THREE.Group();
showcase.visible = false;
scene.add(showcase);
{
  const bevel = createChamferedBoxGeometry(1, 0.06);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.06, flatShading: true });
  const N = 5;
  const T = 0.46;
  const tiles = new THREE.InstancedMesh(bevel, stoneMat, N * N);
  tiles.receiveShadow = true;
  const d = new THREE.Object3D();
  const pal = [0x3b3349, 0x352e42, 0x403850, 0x312a3d, 0x3d354c];
  let k = 0;
  for (let ix = 0; ix < N; ix++) {
    for (let iz = 0; iz < N; iz++) {
      d.position.set((ix - (N - 1) / 2) * T, -0.07, (iz - (N - 1) / 2) * T);
      d.scale.set(T - 0.025, 0.14, T - 0.025);
      d.rotation.set(0, 0, 0);
      d.updateMatrix();
      tiles.setMatrixAt(k, d.matrix);
      const h = Math.abs(Math.sin(ix * 12.9 + iz * 78.2) * 43758.5) % 1;
      tiles.setColorAt(k, new THREE.Color(pal[Math.floor(h * pal.length)]));
      k++;
    }
  }
  tiles.instanceMatrix.needsUpdate = true;
  showcase.add(tiles);
  const base = new THREE.Mesh(createChamferedBoxGeometry(1, 0.04), new THREE.MeshStandardMaterial({ color: 0x1c1624, roughness: 0.95 }));
  base.scale.set(N * T + 0.08, 0.16, N * T + 0.08);
  base.position.y = -0.2;
  base.receiveShadow = true;
  showcase.add(base);
}

// Soft contact-shadow disc under the goblin's feet
const contactTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.75)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.35)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1.25, 1.05),
  new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false })
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = 0.004;
contactShadow.visible = false;
scene.add(contactShadow);

// Warm studio key + cool blue-violet rim (boosted only in close-up)
const studioKey = new THREE.SpotLight(0xffc98a, 0, 20, 0.7, 0.6, 1.2);
studioKey.position.set(3.2, 5.5, 4.2);
studioKey.target.position.set(0, 0.6, 0);
scene.add(studioKey, studioKey.target);
const studioRim = new THREE.DirectionalLight(0x8a7cff, 0);
studioRim.position.set(-4, 3.5, -4.5);
scene.add(studioRim);

let goblin = units.find((u) => u.name === 'Goblin');
let lizard = units.find((u) => u.name === 'Cave Lizard');
let gnasher = units.find((u) => u.name === 'Gnasher');
let skeleton = units.find((u) => u.name === 'Skeleton');
let nib, wisp, warlock;
const CLOSE_MODES = ['closeup', 'lizard', 'gnasher', 'skeleton', 'nib', 'wisp', 'warlock'];
const isClose = () => CLOSE_MODES.includes(mode);
const CLOSE_NAME = { closeup: 'Goblin', lizard: 'Cave Lizard', gnasher: 'Gnasher', skeleton: 'Skeleton', nib: 'Nib', wisp: 'Wisp', warlock: 'Warlock' };
const CLOSE_YAW = { closeup: 0.2, lizard: -0.35, gnasher: 0.25, skeleton: 0.3, nib: 0.3, wisp: 0.2, warlock: 0.25 };
const CLOSE_ZOOM = { closeup: 1.0, lizard: 0.80, gnasher: 0.92, skeleton: 0.95, nib: 1.12, wisp: 1.05, warlock: 0.86 };
const CLOSE_LOOK = { closeup: [0.66, 0], lizard: [0.50, -0.05], gnasher: [0.78, 0], skeleton: [0.7, 0], nib: [0.55, 0], wisp: [0.62, 0], warlock: [0.82, 0] };
const CLOSE_SUB = { closeup: 'Goblin Close-Up — Option 3 · Sculpted Low-Poly 3D', lizard: 'Cave Lizard Close-Up — Option 2 · Sculpted Low-Poly 3D', gnasher: 'Gnasher Close-Up — Lv 3 · Sculpted Low-Poly 3D', skeleton: 'Skeleton Close-Up — Option 1 · Sculpted Low-Poly 3D', nib: 'Nib Close-Up — Imp Worker · Sculpted Low-Poly 3D', wisp: 'Wisp Close-Up — Floating Spirit · Sculpted Low-Poly 3D', warlock: 'Warlock Close-Up — Dark Caster · Sculpted Low-Poly 3D' };
const closeUnit = () => units.find((u) => u.name === (CLOSE_NAME[mode] || 'Goblin')) || goblin;
const ROOM_BG = new THREE.Color(0x130e18);
const SHOW_BG = new THREE.Color(0x0b0710);
const lookTargetGoal = new THREE.Vector3(0, 0.55, 0);

function closeupZoom() {
  const aspect = window.innerWidth / window.innerHeight;
  // fit ~3.3 world units across and ~2.5 tall (goblin + plinth), on portrait iPhones too
  return Math.max(1.2, Math.min(11.5 * aspect / 2.05, 11.5 / 1.72));
}

function applyModeVisuals() {
  const close = isClose();
  const focus = closeUnit();
  room.group.visible = !close;
  showcase.visible = close;
  contactShadow.visible = close;
  scene.fog = close ? null : new THREE.FogExp2(0x130e18, 0.028);
  scene.background = close ? SHOW_BG : ROOM_BG;
  for (const u of units) u.group.visible = !close || u === focus;
  if (close) {
    focus.pos.set(0, 0, 0);
    focus.group.position.set(0, 0, 0);
    focus.group.rotation.y = CLOSE_YAW[mode] ?? 0.2;
    camState.targetZoom = closeupZoom() * (CLOSE_ZOOM[mode] ?? 1.0);
    lookTargetGoal.set(0, (CLOSE_LOOK[mode] || [0.66, 0])[0], (CLOSE_LOOK[mode] || [0.66, 0])[1]);
    studioKey.intensity = 30;
    studioRim.intensity = 1.9;
    keyLight.intensity = 1.35;
    rimLight.intensity = 0.9;
    hemi.intensity = 0.62;
  } else {
    camState.targetZoom = 1.42;
    lookTargetGoal.set(0, 0.55, 0);
    studioKey.intensity = 0;
    studioRim.intensity = 0;
    keyLight.intensity = 1.85;
    rimLight.intensity = 0.65;
    hemi.intensity = 0.95;
  }
  const sub = document.getElementById('subtitle');
  if (sub) sub.textContent = close
    ? (CLOSE_SUB[mode] || CLOSE_SUB.closeup) + ' · Lv ' + tier
    : 'Squad of 7 · Lv ' + tier + ' · Skeleton · Lizard · Goblin · Gnasher · Nib · Wisp · Warlock';
}

// UI buttons
const modeButtons = document.querySelectorAll('[data-mode]');
function setMode(next) {
  mode = next;
  applyModeVisuals();
  modeButtons.forEach((b) => b.classList.toggle('active', b.dataset.mode === next));
}
modeButtons.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
modeButtons.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
function applyTier(next) {
  next = Math.max(1, Math.min(5, next));
  if (next !== tier) {
    tier = next;
    buildUnits();
    goblin = units.find((u) => u.name === 'Goblin');
    lizard = units.find((u) => u.name === 'Cave Lizard');
    gnasher = units.find((u) => u.name === 'Gnasher');
    skeleton = units.find((u) => u.name === 'Skeleton');
    applyModeVisuals();
  }
  document.querySelectorAll('[data-tier]').forEach((b) => b.classList.toggle('active', Number(b.dataset.tier) === tier));
}
document.querySelectorAll('[data-tier]').forEach((b) => b.addEventListener('click', () => applyTier(Number(b.dataset.tier))));
applyTier(tier);

applyModeVisuals();
camState.zoom = camState.targetZoom;

document.getElementById('btn-rot-l').addEventListener('click', () => {
  camState.targetYaw -= Math.PI / 2;
});
document.getElementById('btn-rot-r').addEventListener('click', () => {
  camState.targetYaw += Math.PI / 2;
});
document.getElementById('btn-zoom-in').addEventListener('click', () => {
  camState.targetZoom = Math.min(8, camState.targetZoom * 1.2);
});
document.getElementById('btn-zoom-out').addEventListener('click', () => {
  camState.targetZoom = Math.max(0.7, camState.targetZoom / 1.2);
});

// FPS meter
const fpsEl = document.getElementById('fps');
let frames = 0;
let lastFpsTime = performance.now();

// Pillar-safe circular patrol helper
function resolvePillars(pos, radius = 0.55) {
  for (const p of room.pillars) {
    const dx = pos.x - p.x;
    const dz = pos.z - p.z;
    const d = Math.hypot(dx, dz);
    const minDist = p.radius + radius;
    if (d < minDist && d > 0.0001) {
      pos.x = p.x + (dx / d) * minDist;
      pos.z = p.z + (dz / d) * minDist;
    }
  }
}

const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  camState.yaw += (camState.targetYaw - camState.yaw) * Math.min(1, dt * 8);
  camState.zoom += (camState.targetZoom - camState.zoom) * Math.min(1, dt * 8);
  lookTarget.lerp(lookTargetGoal, Math.min(1, dt * 8));
  updateCameraTransform();

  room.update(t);

  units.forEach((u, i) => {
    if (isClose() && u !== closeUnit()) return;
    if (isClose()) {
      u.group.position.set(0, 0, 0);
      u.group.rotation.y = CLOSE_YAW[mode] ?? 0.2;
      u.animate(new URLSearchParams(location.search).get('anim') === 'attack' ? 'attack' : 'idle', t, dt);
    } else if (mode === 'patrol') {
      const ang = t * (0.65 + i * 0.1) + u.phase;
      const rx = 2.6 - (i % 2) * 0.9;
      const rz = 2.1 + (i % 2) * 0.7;
      const tx = Math.cos(ang) * rx;
      const tz = Math.sin(ang) * rz + 0.6;
      const prevX = u.pos.x, prevZ = u.pos.z;
      u.pos.x += (tx - u.pos.x) * dt * 2.2;
      u.pos.z += (tz - u.pos.z) * dt * 2.2;
      resolvePillars(u.pos, i === 3 ? 0.68 : 0.45);
      u.group.position.copy(u.pos);
      const vx = u.pos.x - prevX, vz = u.pos.z - prevZ;
      if (Math.hypot(vx, vz) > 0.001) {
        u.group.rotation.y = Math.atan2(vx, vz);
      }
      u.animate('walk', t + i, dt);
    } else {
      u.pos.lerp(u.home, Math.min(1, dt * 6));
      u.group.position.copy(u.pos);
      u.group.rotation.y = u.angle;
      u.animate((mode === 'attack' || new URLSearchParams(location.search).get('anim') === 'attack') ? 'attack' : 'idle', t + i * 0.7, dt);
    }
  });

  renderer.render(scene, camera);

  frames++;
  const now = performance.now();
  if (now - lastFpsTime >= 500) {
    fpsEl.textContent = `${Math.round((frames * 1000) / (now - lastFpsTime))} FPS`;
    frames = 0;
    lastFpsTime = now;
  }
}
tick();
