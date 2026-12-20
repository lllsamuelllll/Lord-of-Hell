import * as THREE from '../vendor/three.module.min.js';
import { buildDungeonRoom } from './dungeon-room.js?v=27';
import { createModel as createGnasher } from './models/gnasher.js?v=27';
import { createModel as createGoblin } from './models/goblin.js?v=27';
import { createChamferedBoxGeometry } from './voxel-kit.js?v=27';
import { createModel as createSkeleton } from './models/skeleton.js?v=27';
import { createModel as createCaveLizard } from './models/cave-lizard.js?v=27';
import { createModel as createNib } from './models/nib.js?v=27';
import { createModel as createWisp } from './models/wisp.js?v=27';
import { createModel as createWarlock } from './models/warlock.js?v=27';
import { buildEnvironment } from './environment.js?v=27';
import { createModel as createScout } from './models/scout.js?v=27';
import { createModel as createKnight } from './models/knight.js?v=27';
import { createModel as createMarshal } from './models/marshal.js?v=27';
import { createDungeonHeart, createCreaturePortal, createHeroPortal, createTerrainShowcase } from './models/landmarks.js?v=27';
import { createDenRoom, createHatcheryRoom, createTrainingRoom, createVaultRoom } from './models/rooms.js?v=27';

const canvas = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

// PS2/PSP pass: procedural dungeon+studio reflections (PMREM) for metal, gold and bone
const IS_MOBILE = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 820);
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

// Environment reflections
try {
  scene.environment = buildEnvironment(renderer);
} catch (e) { console.warn('env map failed', e); }

// Lighting: dark gothic ambient + warm key shadow light + cool dungeon rim
const hemi = new THREE.HemisphereLight(0x7a6aa0, 0x2a1c22, 0.8);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight(0xffdfb8, 1.85);
keyLight.position.set(8, 14, 10);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(IS_MOBILE ? 1024 : 2048, IS_MOBILE ? 1024 : 2048);
keyLight.shadow.radius = 3;
keyLight.shadow.camera.near = 2;
keyLight.shadow.camera.far = 36;
keyLight.shadow.camera.left = -9;
keyLight.shadow.camera.right = 9;
keyLight.shadow.camera.top = 9;
keyLight.shadow.camera.bottom = -9;
keyLight.shadow.bias = -0.0008;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x6f9cff, 1.25);
rimLight.position.set(-10, 6, -8);
scene.add(rimLight);
// subtle warm under-bounce so dark silhouettes lift off the stone
const bounceLight = new THREE.DirectionalLight(0xff8a4a, 0.28);
bounceLight.position.set(2, -3, 6);
scene.add(bounceLight);
// warm flickering torch fill near the squad (cheap, no shadow)
const torchFill = new THREE.PointLight(0xff8c3a, 6, 9, 1.8);
torchFill.position.set(-1.2, 2.2, 3.4);
scene.add(torchFill);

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
// Enemy heroes (Scout, Knight, Marshal): close-up views only, not in the monster squad.
const heroUnits = [createScout(), createKnight(), createMarshal()];
for (const h of heroUnits) { h.group.visible = false; h.pos = new THREE.Vector3(); scene.add(h.group); }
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
const VIEW_MODES = { skeleton: 'skeleton', goblin: 'closeup', lizard: 'lizard', gnasher: 'gnasher', nib: 'nib', wisp: 'wisp', warlock: 'warlock', room: 'lineup', patrol: 'patrol', attack: 'attack', scout: 'scout', knight: 'knight', marshal: 'marshal', heart: 'heart', portal: 'portal', herogate: 'herogate', terrain: 'terrain', den: 'den', hatchery: 'hatchery', train: 'train', vault: 'vault' };
let mode = VIEW_MODES[viewParam] || 'skeleton'; // default: Skeleton Close-Up (PS2/PSP prototype)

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
const HERO_MODES = ['scout', 'knight', 'marshal'];
const ROOM_KIT_MODES = ['den', 'hatchery', 'train', 'vault'];
const WORLD_MODES = ['heart', 'portal', 'herogate', 'terrain', ...ROOM_KIT_MODES];
const isWorld = () => WORLD_MODES.includes(mode);
const worldUnits = {};
{
  const mk = { heart: createDungeonHeart, portal: createCreaturePortal, herogate: createHeroPortal, terrain: createTerrainShowcase, den: createDenRoom, hatchery: createHatcheryRoom, train: createTrainingRoom, vault: createVaultRoom };
  for (const k of WORLD_MODES) { const w = mk[k](); w.group.visible = false; w.pos = new THREE.Vector3(); scene.add(w.group); worldUnits[k] = w; }
}
const CLOSE_MODES = ['closeup', 'lizard', 'gnasher', 'skeleton', 'nib', 'wisp', 'warlock', ...HERO_MODES, ...WORLD_MODES];
const isHero = () => HERO_MODES.includes(mode) || WORLD_MODES.includes(mode);
const isClose = () => CLOSE_MODES.includes(mode);
const CLOSE_NAME = { closeup: 'Goblin', lizard: 'Cave Lizard', gnasher: 'Gnasher', skeleton: 'Skeleton', nib: 'Nib', wisp: 'Wisp', warlock: 'Warlock', scout: 'Scout', knight: 'Knight', marshal: 'Marshal', heart: 'Dungeon Heart', portal: 'Creature Portal', herogate: 'Hero Gate', terrain: 'Dungeon Terrain', den: 'Den', hatchery: 'Hatchery', train: 'Training Room', vault: 'Vault' };
const CLOSE_YAW = { closeup: 0.2, lizard: -0.35, gnasher: 0.25, skeleton: 0.3, nib: 0.3, wisp: 0.2, warlock: 0.25, scout: 0.35, knight: 0.3, marshal: 0.3, heart: 0.3, portal: 0.25, herogate: 0.25, terrain: 0.2, den: 0.3, hatchery: 0.3, train: 0.3, vault: 0.3 };
const CLOSE_ZOOM = { closeup: 1.0, lizard: 0.80, gnasher: 0.92, skeleton: 0.95, nib: 1.12, wisp: 1.05, warlock: 0.86, scout: 0.92, knight: 0.84, marshal: 0.66, heart: 0.60, portal: 0.45, herogate: 0.45, terrain: 0.31, den: 0.5, hatchery: 0.5, train: 0.5, vault: 0.5 };
const CLOSE_LOOK = { closeup: [0.66, 0], lizard: [0.50, -0.05], gnasher: [0.78, 0], skeleton: [0.7, 0], nib: [0.55, 0], wisp: [0.62, 0], warlock: [0.82, 0], scout: [0.72, 0], knight: [0.76, 0], marshal: [0.95, 0], heart: [1.75, 0], portal: [2.05, 0], herogate: [2.05, 0], terrain: [0.55, 0], den: [0.7, 0], hatchery: [0.55, 0], train: [0.85, 0], vault: [0.6, 0] };
const CLOSE_SUB = { closeup: 'Goblin Close-Up — Option 3 · Sculpted Low-Poly 3D', lizard: 'Cave Lizard Close-Up — Option 2 · Sculpted Low-Poly 3D', gnasher: 'Gnasher Close-Up — Lv 3 · Sculpted Low-Poly 3D', skeleton: 'Skeleton Close-Up — Option 1 · Sculpted Low-Poly 3D', nib: 'Nib Close-Up — Imp Worker · Sculpted Low-Poly 3D', wisp: 'Wisp Close-Up — Floating Spirit · Sculpted Low-Poly 3D', warlock: 'Warlock Close-Up — Dark Caster · Sculpted Low-Poly 3D', scout: 'Hero Scout — Nimble Hooded Raider · Enemy Hero', heart: 'Dungeon Heart — Pulsing Crimson Crystal · Dungeon Landmark', portal: 'Creature Portal — Violet Rift Arch · Dungeon Landmark', herogate: 'Hero Gate — Holy Light Arch · Dungeon Landmark', terrain: 'Dungeon Terrain — Walls · Lava Rock · Gold Vein · Floors · Fire', den: 'Den — Monster Beds · Crimson Blankets · Hearth · Lantern · Dungeon Room', hatchery: 'Hatchery — Feeding Pen · Grain Trough · Pecking Chickens · Dungeon Room', train: 'Training Room — Sparring Dummy · Weapon Rack · Sparring Ring · Dungeon Room', vault: 'Vault — Gold Coin Mounds · Bullion Bars · Treasure Chest · Dungeon Room', knight: 'Hero Knight — Armored Crusader · Enemy Hero', marshal: 'Hero Marshal — Boss Commander · Enemy Hero' };
const closeUnit = () => (isWorld() ? worldUnits[mode] : null) || units.find((u) => u.name === (CLOSE_NAME[mode] || 'Goblin')) || heroUnits.find((u) => u.name === CLOSE_NAME[mode]) || goblin;
const ROOM_BG = new THREE.Color(0x130e18);
const SHOW_BG = new THREE.Color(0x0b0710);
const lookTargetGoal = new THREE.Vector3(0, 0.55, 0);

function closeupZoom() {
  const aspect = window.innerWidth / window.innerHeight;
  // fit ~3.3 world units across and ~2.5 tall (goblin + plinth), on portrait iPhones too
  return Math.max(1.2, Math.min(11.5 * aspect / 2.05, 11.5 / 1.72));
}

function updateTierBar() {
  const bar = document.getElementById('tier-bar');
  if (!bar) return;
  const hero = isHero();
  const badge = document.getElementById('hero-badge');
  if (badge) badge.textContent = ROOM_KIT_MODES.includes(mode) ? 'Dungeon Room' : isWorld() ? (mode === 'terrain' ? 'Dungeon Terrain' : 'Dungeon Landmark') : 'Enemy Hero';
  bar.querySelectorAll('[data-tier]').forEach((b) => { b.style.display = hero ? 'none' : ''; });
  if (badge) badge.style.display = hero ? '' : 'none';
}

function applyModeVisuals() {
  updateTierBar();
  const close = isClose();
  const focus = closeUnit();
  room.group.visible = !close;
  showcase.visible = close;
  contactShadow.visible = close;
  scene.fog = close ? null : new THREE.FogExp2(0x130e18, 0.028);
  scene.background = close ? SHOW_BG : ROOM_BG;
  for (const u of units) u.group.visible = !close || u === focus;
  for (const h of heroUnits) h.group.visible = close && h === focus;
  for (const k of WORLD_MODES) worldUnits[k].group.visible = close && worldUnits[k] === focus;
  showcase.visible = close && mode !== 'terrain' && !ROOM_KIT_MODES.includes(mode);
  if (close) {
    focus.pos.set(0, 0, 0);
    focus.group.position.set(0, 0, 0);
    focus.group.rotation.y = CLOSE_YAW[mode] ?? 0.2;
    camState.targetZoom = closeupZoom() * (CLOSE_ZOOM[mode] ?? 1.0);
    lookTargetGoal.set(0, (CLOSE_LOOK[mode] || [0.66, 0])[0], (CLOSE_LOOK[mode] || [0.66, 0])[1]);
    studioKey.intensity = 26;
    studioRim.intensity = 2.2;
    keyLight.intensity = 1.45;
    rimLight.intensity = 1.35;
    hemi.intensity = 0.55;
  } else {
    camState.targetZoom = 1.42;
    lookTargetGoal.set(0, 0.55, 0);
    studioKey.intensity = 0;
    studioRim.intensity = 0;
    keyLight.intensity = 1.85;
    rimLight.intensity = 1.1;
    hemi.intensity = 0.8;
  }
  const sub = document.getElementById('subtitle');
  if (sub) sub.textContent = close
    ? (CLOSE_SUB[mode] || CLOSE_SUB.closeup) + (isHero() ? '' : ' · Lv ' + tier)
    : 'Furnished Dungeon · Squad of 7 · Lv ' + tier + ' · Skeleton · Lizard · Goblin · Gnasher · Nib · Wisp · Warlock';
}

// ---------------------------------------------------------------------------
// PS2/PSP atmosphere: grounded contact shadows under every monster (room view),
// additive glow halos on torches, floating embers / dust motes.
// ---------------------------------------------------------------------------
const unitShadows = units.map(() => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.85 }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.006;
  m.renderOrder = 1;
  scene.add(m);
  return m;
});

const glowTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,200,120,0.55)');
  grad.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const torchGlows = [];
for (const torch of room.torches || []) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffa04a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 }));
  sp.position.copy(torch.flame.getWorldPosition(new THREE.Vector3()));
  sp.scale.setScalar(1.5);
  room.group.add(sp);
  torchGlows.push({ sp, phase: torch.phase });
}

const DUST_N = IS_MOBILE ? 70 : 120;
const dustPos = new Float32Array(DUST_N * 3);
const dustSeed = [];
for (let i = 0; i < DUST_N; i++) {
  dustPos[i * 3] = (Math.random() - 0.5) * 11;
  dustPos[i * 3 + 1] = Math.random() * 3.2;
  dustPos[i * 3 + 2] = (Math.random() - 0.5) * 11;
  dustSeed.push(Math.random() * 10);
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: glowTex, color: 0xffb070, size: 0.07, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
scene.add(dust);

function updateAtmosphere(t) {
  const close = isClose();
  units.forEach((u, i) => {
    const m = unitShadows[i];
    if (!m) return;
    m.visible = !close;
    m.position.x = u.group.position.x;
    m.position.z = u.group.position.z;
  });
  for (const tg of torchGlows) {
    const f = 0.65 + Math.sin(t * 11 + tg.phase) * 0.08 + Math.sin(t * 19 + tg.phase) * 0.05;
    tg.sp.material.opacity = f;
    tg.sp.scale.setScalar(1.45 + Math.sin(t * 13 + tg.phase) * 0.12);
  }
  torchFill.intensity = 6 + Math.sin(t * 9.5) * 0.9 + Math.sin(t * 17.3) * 0.5;
  const arr = dustGeo.attributes.position.array;
  for (let i = 0; i < DUST_N; i++) {
    arr[i * 3] += Math.sin(t * 0.4 + dustSeed[i]) * 0.0012;
    arr[i * 3 + 1] += 0.0018 + Math.sin(t * 0.7 + dustSeed[i]) * 0.0008;
    if (arr[i * 3 + 1] > 3.4) arr[i * 3 + 1] = 0.05;
  }
  dustGeo.attributes.position.needsUpdate = true;
  dust.position.set(close ? 0 : 0, 0, 0);
  dust.scale.setScalar(close ? 0.45 : 1);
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
    settleUnits();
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


// ---------------------------------------------------------------------------
// ?v=19: 2D monster collision & separation physics (Room / Patrol / Attack).
// Circles per monster, soft sideways avoidance steering, then an iterative
// solid position solver (monster-monster, obstacles, walls) every frame.
// ---------------------------------------------------------------------------
const COLLISION_RADIUS = {
  'Gnasher': 0.52,
  'Cave Lizard': 0.58,
  'Goblin': 0.44,
  'Skeleton': 0.46,
  'Warlock': 0.46,
  'Nib': 0.38,
  'Wisp': 0.42,
};
const PAIR_SKIN = 0.04;      // breathing gap between bodies while walking
const MELEE_GAP = 0.08;      // attack: striking distance
const AVOID_RANGE = 0.55;    // soft steering starts this far before contact
const SOLVER_ITERS = 4;
const WALL_IN = 5.6;         // inner face of the north/west walls; floor edge on south/east
const PHYS_MODES = ['lineup', 'patrol', 'attack'];

// Solid footprints: pillars + furnished rooms (from dungeon-room) + landmarks + braziers.
const SOLIDS = [
  ...room.pillars.map((p) => ({ x: p.x, z: p.z, radius: p.radius })),
  { x: -3.3, z: -3.4, radius: 0.96 },   // Dungeon Heart + pedestal
  { x: 3.4, z: -5.38, radius: 0.8 },    // Creature Portal
  { x: -0.2, z: 4.6, radius: 0.36 },    // brazier (front)
  { x: -1.9, z: -4.45, radius: 0.36 },  // brazier (back)
];

function unitRadius(u) {
  return (COLLISION_RADIUS[u.name] ?? 0.45) * (u.group.scale.x || 1);
}
const invMass = (u) => 1 / (unitRadius(u) * unitRadius(u));

function initPhysics(u, i) {
  u.ci = i;
  u.vx = 0; u.vz = 0;
  u.sx = 0; u.sz = 0;           // steering intent (direction * speed)
  u.prevX = u.pos.x; u.prevZ = u.pos.z;
  u.partner = -1;
}

// Attack: mutual sparring pairs by nearest neighbour (odd one out drills the nearest).
function assignPartners() {
  const n = units.length;
  const near = units.map((u, i) => {
    let best = -1, bd = Infinity;
    units.forEach((o, j) => {
      if (j === i) return;
      const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d < bd) { bd = d; best = j; }
    });
    return best;
  });
  const taken = new Array(n).fill(false);
  units.forEach((u) => { u.partner = -1; });
  for (let i = 0; i < n; i++) {
    if (taken[i]) continue;
    const j = near[i];
    if (j >= 0 && !taken[j] && near[j] === i) { units[i].partner = j; units[j].partner = i; taken[i] = taken[j] = true; }
  }
  for (let i = 0; i < n; i++) if (!taken[i]) units[i].partner = near[i];
}

// Soft avoidance: bend the intended step sideways around monsters/obstacles ahead.
function steerStep(u, i, dx, dz, dt) {
  const sp = Math.hypot(dx, dz);
  if (sp < 1e-6) return [dx, dz];
  const hx = dx / sp, hz = dz / sp;
  let lx = 0, lz = 0;
  const consider = (ox, oz, range, side) => {
    const rx = ox - u.pos.x, rz = oz - u.pos.z;
    const d = Math.hypot(rx, rz);
    if (d >= range || d < 1e-5) return;
    const ahead = (rx * hx + rz * hz) / d;
    if (ahead < 0.15) return;                    // only things in front
    // lateral offset of the obstacle relative to heading (left normal = (-hz, hx))
    const lat = (rx * -hz + rz * hx) / d;
    let s = side;
    if (Math.abs(lat) > 0.08) s = lat > 0 ? -1 : 1;  // dodge to the opposite side
    const w = (1 - d / range) * Math.min(1, ahead) * 0.9;
    lx += -hz * s * w; lz += hx * s * w;
  };
  units.forEach((o, j) => {
    if (j === i) return;
    if (mode === 'attack' && u.partner === j) return; // sparring partner: close in, don't dodge
    consider(o.pos.x, o.pos.z, unitRadius(u) + unitRadius(o) + AVOID_RANGE, (i + j) % 2 ? 1 : -1);
  });
  for (const ob of SOLIDS) consider(ob.x, ob.z, ob.radius + unitRadius(u) + AVOID_RANGE, i % 2 ? 1 : -1);
  let ndx = dx + lx * sp, ndz = dz + lz * sp;
  const nsp = Math.hypot(ndx, ndz);
  if (nsp > sp * 1.25) { ndx *= sp * 1.25 / nsp; ndz *= sp * 1.25 / nsp; }
  return [ndx, ndz];
}

function pushOutOfSolids(u) {
  const r = unitRadius(u);
  for (const ob of SOLIDS) {
    let dx = u.pos.x - ob.x, dz = u.pos.z - ob.z;
    let d = Math.hypot(dx, dz);
    const minD = ob.radius + r;
    if (d >= minD) continue;
    if (d < 1e-5) { dx = 1; dz = 0; d = 1; }
    u.pos.x = ob.x + (dx / d) * minD;
    u.pos.z = ob.z + (dz / d) * minD;
    // kill inward velocity
    const nx = dx / d, nz = dz / d;
    const vn = u.vx * nx + u.vz * nz;
    if (vn < 0) { u.vx -= vn * nx; u.vz -= vn * nz; }
  }
  const lim = WALL_IN - r;
  if (u.pos.x < -lim) { u.pos.x = -lim; if (u.vx < 0) u.vx = 0; }
  if (u.pos.x > lim) { u.pos.x = lim; if (u.vx > 0) u.vx = 0; }
  if (u.pos.z < -lim) { u.pos.z = -lim; if (u.vz < 0) u.vz = 0; }
  if (u.pos.z > lim) { u.pos.z = lim; if (u.vz > 0) u.vz = 0; }
}

function solvePair(a, b, i, j, gap) {
  let dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
  let d = Math.hypot(dx, dz);
  const minD = unitRadius(a) + unitRadius(b) + gap;
  if (d >= minD) return false;
  let nx, nz;
  if (d < 1e-4) { const ang = (i * 2.399 + j * 0.7); nx = Math.cos(ang); nz = Math.sin(ang); d = 0; }
  else { nx = dx / d; nz = dz / d; }
  const pen = minD - d;
  const wa = invMass(a), wb = invMass(b), ws = wa + wb;
  a.pos.x -= nx * pen * (wa / ws); a.pos.z -= nz * pen * (wa / ws);
  b.pos.x += nx * pen * (wb / ws); b.pos.z += nz * pen * (wb / ws);
  // cancel only the closing component of relative velocity -> slide past, no jitter
  const rvn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
  if (rvn < 0) {
    const imp = -rvn / ws;
    a.vx -= nx * imp * wa; a.vz -= nz * imp * wa;
    b.vx += nx * imp * wb; b.vz += nz * imp * wb;
  }
  return true;
}

function solveCollisions(gap = PAIR_SKIN, iters = SOLVER_ITERS) {
  const n = units.length;
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) solvePair(units[i], units[j], i, j, gap);
    for (const u of units) pushOutOfSolids(u);
  }
  // final safety pass: guarantee solids/walls, then pairs again, then solids again
  for (const u of units) pushOutOfSolids(u);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) solvePair(units[i], units[j], i, j, gap);
  for (const u of units) pushOutOfSolids(u);
}

// Frame-0 settle: lineup/home spots must already satisfy every constraint (no pop on load).
function settleUnits() {
  units.forEach((u, i) => initPhysics(u, i));
  for (let k = 0; k < 12; k++) solveCollisions(PAIR_SKIN, SOLVER_ITERS);
  for (const u of units) { u.home.set(u.pos.x, 0, u.pos.z); u.group.position.copy(u.pos); u.vx = u.vz = 0; }
}
settleUnits();

window.__lohStep = (dt, t) => stepUnits(dt, t);
window.__lohSetMode = (m) => { mode = m; };
window.__lohPhysics = () => ({
  mode,
  units: units.map((u) => ({ name: u.name, x: u.pos.x, z: u.pos.z, r: unitRadius(u), partner: u.partner })),
  solids: SOLIDS, wall: WALL_IN, skin: PAIR_SKIN, melee: MELEE_GAP,
});

function stepUnits(dt, t) {
  const physActive = PHYS_MODES.includes(mode);
  if (physActive && mode === 'attack' && prevPhysMode !== 'attack') assignPartners();
  units.forEach((u, i) => {
    if (isClose() && (isWorld() || u !== closeUnit())) return;
    if (isClose()) {
      u.group.position.set(0, 0, 0);
      u.group.rotation.y = CLOSE_YAW[mode] ?? 0.2;
      u.animate(new URLSearchParams(location.search).get('anim') === 'attack' ? 'attack' : 'idle', t, dt);
      return;
    }
    u.prevX = u.pos.x; u.prevZ = u.pos.z;
    let dx = 0, dz = 0;
    if (mode === 'patrol') {
      const ang = t * (0.65 + i * 0.1) + u.phase;
      const rx = 2.6 - (i % 2) * 0.9;
      const rz = 2.1 + (i % 2) * 0.7;
      const tx = Math.cos(ang) * rx;
      const tz = Math.sin(ang) * rz + 0.6;
      dx = (tx - u.pos.x) * dt * 2.2;
      dz = (tz - u.pos.z) * dt * 2.2;
    } else if (mode === 'attack') {
      const p = units[u.partner];
      if (p) {
        const px = p.pos.x - u.pos.x, pz = p.pos.z - u.pos.z;
        const d = Math.hypot(px, pz);
        const want = unitRadius(u) + unitRadius(p) + MELEE_GAP + 0.02;
        if (d > want) {
          const step = Math.min(d - want, 1.5 * dt) * 0.5; // each of the pair covers half
          dx = (px / d) * step; dz = (pz / d) * step;
        }
      }
    } else {
      const k = Math.min(1, dt * 6);
      dx = (u.home.x - u.pos.x) * k;
      dz = (u.home.z - u.pos.z) * k;
    }
    u.sx = dx; u.sz = dz;
    if (physActive && dt > 0) [dx, dz] = steerStep(u, i, dx, dz, dt);
    u.pos.x += dx; u.pos.z += dz;
    if (dt > 0) { u.vx = dx / dt; u.vz = dz / dt; }
  });

  if (physActive) solveCollisions(PAIR_SKIN, SOLVER_ITERS);

  units.forEach((u, i) => {
    if (isClose()) return;
    u.group.position.copy(u.pos);
    const vx = u.pos.x - u.prevX, vz = u.pos.z - u.prevZ;
    if (mode === 'patrol') {
      if (Math.hypot(vx, vz) > 0.001) u.group.rotation.y = Math.atan2(vx, vz);
      u.animate('walk', t + i, dt);
    } else if (mode === 'attack') {
      const p = units[u.partner];
      if (p) u.group.rotation.y = Math.atan2(p.pos.x - u.pos.x, p.pos.z - u.pos.z);
      u.animate('attack', t + i * 0.7, dt);
    } else {
      u.group.rotation.y = u.angle;
      u.animate(new URLSearchParams(location.search).get('anim') === 'attack' ? 'attack' : 'idle', t + i * 0.7, dt);
    }
  });
  prevPhysMode = physActive ? mode : prevPhysMode;
}

let prevPhysMode = '';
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
  updateAtmosphere(t);

  for (const k of WORLD_MODES) if (worldUnits[k].group.visible) worldUnits[k].update(t);
  if (isClose() && isWorld()) {
    const w = worldUnits[mode];
    w.group.position.set(0, 0, 0);
    w.group.rotation.y = CLOSE_YAW[mode] ?? 0.2;
  } else if (isClose() && isHero()) {
    const h = closeUnit();
    h.group.position.set(0, 0, 0);
    h.group.rotation.y = CLOSE_YAW[mode] ?? 0.2;
    const a = new URLSearchParams(location.search).get('anim');
    h.animate(a === 'attack' ? 'attack' : (a === 'walk' || a === 'patrol') ? 'walk' : 'idle', t, dt);
  }
  stepUnits(dt, t);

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
