import * as THREE from '../../vendor/three.module.min.js';
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=27';
import { glowSprite } from './hero-common.js?v=27';
import { M as LM, makeFlame } from './landmarks.js?v=27';

// ---------------------------------------------------------------------------
// Lord of Hell — Batch 3 (?v=14): Furnished Dungeon Rooms + Build Scaffold
// Same chunky beveled-boxy + PS2/PSP style as the approved monsters, heroes and landmarks.
// Convention: +Y up, floor top at y = 0, front faces +Z. 1 tile = 1.6 units.
// Each room kit is 2x2 tiles (~3.2 units) and returns { group, update(t), lights }.
// ---------------------------------------------------------------------------

const R = {
  wood:      sculptMat(0x4a2e1a, SM.WOOD),
  woodLit:   sculptMat(0x6a4528, SM.WOOD),
  woodDark:  sculptMat(0x2e1b0e, SM.WOOD),
  plank:     sculptMat(0x5a3a22, SM.WOOD),
  plankLit:  sculptMat(0x74502f, SM.WOOD),
  bone:      sculptMat(0xd8ccae, SM.BONE),
  boneDark:  sculptMat(0xa89878, SM.BONE),
  crimson:   sculptMat(0x8e1e2a, { ...SM.CLOTH, roughness: 0.9 }),
  crimsonLit:sculptMat(0xb0303a, { ...SM.CLOTH, roughness: 0.88 }),
  crimsonDk: sculptMat(0x5e121c, { ...SM.CLOTH, roughness: 0.92 }),
  purple:    sculptMat(0x4a2a6a, { ...SM.CLOTH, roughness: 0.9 }),
  pillow:    sculptMat(0xe8dcc0, { ...SM.CLOTH, roughness: 0.95 }),
  rug:       sculptMat(0x5a1a24, { ...SM.CLOTH, roughness: 0.96 }),
  rugTrim:   sculptMat(0xb08a3a, { ...SM.CLOTH, roughness: 0.9 }),
  straw:     sculptMat(0xb8984a, { roughness: 0.95, metalness: 0.0 }),
  strawLit:  sculptMat(0xd4b45e, { roughness: 0.95, metalness: 0.0 }),
  grain:     sculptMat(0xc9a24a, { roughness: 0.9, metalness: 0.0 }),
  chick:     sculptMat(0xf0e8d4, { roughness: 0.8, metalness: 0.0 }),
  chickLit:  sculptMat(0xfff8ea, { roughness: 0.78, metalness: 0.0 }),
  chickTan:  sculptMat(0xd8b878, { roughness: 0.82, metalness: 0.0 }),
  comb:      sculptMat(0xd4242a, { roughness: 0.6, metalness: 0.0 }),
  beak:      sculptMat(0xf09a2a, { roughness: 0.55, metalness: 0.0 }),
  eye:       sculptMat(0x120c10, { roughness: 0.3, metalness: 0.0, grain: false }),
  sack:      sculptMat(0x9a7a4a, { ...SM.CLOTH, roughness: 0.95 }),
  dummy:     sculptMat(0xb89a62, { ...SM.CLOTH, roughness: 0.95 }),
  dummyLit:  sculptMat(0xcdb27a, { ...SM.CLOTH, roughness: 0.95 }),
  rope:      sculptMat(0xa88a52, { roughness: 0.95, metalness: 0.0 }),
  leather:   sculptMat(0x4a2e1c, SM.LEATHER),
  scorch:    sculptMat(0x1c1418, { roughness: 0.98, metalness: 0.0 }),
  ring:      sculptMat(0x7a6a58, { roughness: 0.9, metalness: 0.05 }),
  chestWood: sculptMat(0x5a3018, SM.WOOD),
  chestLit:  sculptMat(0x74401f, SM.WOOD),
  glowGold:  sculptMat(0xffd070, { roughness: 0.25, metalness: 0.0, emissive: 0xffb030, emissiveIntensity: 1.8, grain: false }),
  lantern:   sculptMat(0xffc860, { roughness: 0.3, metalness: 0.0, emissive: 0xffa030, emissiveIntensity: 2.0, grain: false }),
  site:      sculptMat(0x2a2024, { roughness: 0.97, metalness: 0.0 }),
  siteLit:   sculptMat(0x3a2c2c, { roughness: 0.97, metalness: 0.0 }),
};

const T = 1.6;

function hash(n) { const h = Math.abs(Math.sin(n * 12.9898 + 78.233) * 43758.5453); return h - Math.floor(h); }

// 2x2 room floor pad: tinted beveled slabs with seams. top ~ y = 0.05
function roomFloor(group, kind, seed = 1) {
  const pals = {
    den:   [0x3a2230, 0x42283a, 0x341e2c],
    hatch: [0x4a3c28, 0x544430, 0x403422],
    train: [0x3a3236, 0x423a3c, 0x322a30],
    vault: [0x2e2a3c, 0x36324a, 0x28243a],
    site:  [0x2a2024, 0x302428, 0x261c20],
  }[kind];
  const mats = pals.map((c) => sculptMat(c, { roughness: kind === 'hatch' ? 0.92 : 0.7, metalness: 0.06 }));
  const seam = LM.mortar;
  add(group, bevelBox(2 * T + 0.06, 0.06, 2 * T + 0.06, seam, 0.01), 0, 0.0, 0);
  let k = 0;
  for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 2; iz++) {
    const x = (ix - 0.5) * T, z = (iz - 0.5) * T;
    add(group, bevelBox(T - 0.08, 0.07, T - 0.08, mats[Math.floor(hash(seed + k * 3.7) * 3)], 0.025), x, 0.025, z);
    k++;
  }
}

// Low bone-capped corner post (den / room marker).
function cornerPost(group, x, z, h = 0.9) {
  add(group, bevelBox(0.22, h, 0.22, R.woodDark, 0.02), x, h / 2 + 0.04, z);
  add(group, bevelBox(0.28, 0.06, 0.28, LM.iron, 0.012), x, h * 0.45, z);
  add(group, bevelBox(0.2, 0.16, 0.2, R.bone, 0.03), x, h + 0.1, z);
}

// ---------------------------------------------------------------------------
// 1. DEN / LAIR
// ---------------------------------------------------------------------------
function makeBed(blanket, blanketLit) {
  const b = new THREE.Group();
  // stepped wooden frame: low base + raised head end
  add(b, bevelBox(0.78, 0.16, 1.34, R.woodDark, 0.02), 0, 0.12, 0);
  add(b, bevelBox(0.82, 0.06, 1.38, R.wood, 0.015), 0, 0.22, 0);
  // bone-capped posts at the four corners
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const h = sz < 0 ? 0.62 : 0.42;
    add(b, bevelBox(0.1, h, 0.1, R.wood, 0.012), sx * 0.37, h / 2 + 0.08, sz * 0.64);
    add(b, bevelBox(0.13, 0.1, 0.13, R.bone, 0.02), sx * 0.37, h + 0.12, sz * 0.64);
  }
  // headboard / footboard planks
  add(b, bevelBox(0.76, 0.34, 0.07, R.plank, 0.015), 0, 0.44, -0.64);
  add(b, bevelBox(0.76, 0.18, 0.07, R.plank, 0.015), 0, 0.36, 0.64);
  // mattress + chunky crimson blanket
  add(b, bevelBox(0.68, 0.1, 1.2, R.pillow, 0.03), 0, 0.3, 0);
  add(b, bevelBox(0.74, 0.12, 0.86, blanket, 0.035), 0, 0.38, 0.17);
  add(b, bevelBox(0.76, 0.04, 0.1, blanketLit, 0.012), 0, 0.445, -0.24); // folded-over blanket edge
  // stitched seam down the blanket
  add(b, bevelBox(0.03, 0.012, 0.8, blanketLit, 0.004), 0, 0.443, 0.18);
  // pale beveled pillow
  add(b, bevelBox(0.5, 0.12, 0.3, R.pillow, 0.045), 0, 0.41, -0.42);
  return b;
}

export function createDenRoom() {
  const group = new THREE.Group();
  const ups = [];
  roomFloor(group, 'den', 3);
  // shared crimson rug with gold trim
  add(group, bevelBox(2.7, 0.025, 2.5, R.rugTrim, 0.008), -0.1, 0.065, 0.05);
  add(group, bevelBox(2.5, 0.03, 2.3, R.rug, 0.008), -0.1, 0.07, 0.05);
  // two stepped beds along the back, heads to -Z
  const b1 = makeBed(R.crimson, R.crimsonLit); b1.position.set(-0.95, 0.08, -0.55); group.add(b1);
  const b2 = makeBed(R.purple, sculptMat(0x6a4290, { ...SM.CLOTH, roughness: 0.88 })); b2.position.set(0.05, 0.08, -0.55); group.add(b2);
  // corner posts
  cornerPost(group, -1.45, -1.45); cornerPost(group, 1.45, -1.45, 0.8);
  // stone hearth on the right side: stacked stone ring, logs, fire
  const hx = 1.02, hz = 0.72;
  add(group, bevelBox(0.86, 0.08, 0.86, LM.slateDark, 0.02), hx, 0.1, hz);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    add(group, bevelBox(0.24, 0.2, 0.2, i % 2 ? LM.slate : LM.slateLit, 0.03), hx + Math.sin(a) * 0.34, 0.22, hz + Math.cos(a) * 0.34, 0, a, 0);
  }
  add(group, bevelBox(0.4, 0.05, 0.4, R.scorch, 0.01), hx, 0.15, hz);
  add(group, bevelBox(0.44, 0.08, 0.09, R.woodDark, 0.015), hx, 0.2, hz, 0, 0.5, 0);
  add(group, bevelBox(0.44, 0.08, 0.09, R.wood, 0.015), hx, 0.2, hz, 0, -0.6, 0);
  const fire = makeFlame(0.95); fire.position.set(hx, 0.22, hz); group.add(fire);
  ups.push(fire.userData.update);
  const fireLight = new THREE.PointLight(0xff8a3a, 4, 4, 1.8); fireLight.position.set(hx, 0.7, hz); fireLight.castShadow = false; group.add(fireLight);
  const fireGlow = glowSprite(0xff8a3a, 1.3, 0.35); fireGlow.position.set(hx, 0.45, hz); group.add(fireGlow);
  // warm lantern post at the front-left
  const lx = -1.25, lz = 1.15;
  add(group, bevelBox(0.3, 0.1, 0.3, LM.slateDark, 0.02), lx, 0.12, lz);
  add(group, bevelBox(0.1, 1.3, 0.1, R.woodDark, 0.012), lx, 0.75, lz);
  add(group, bevelBox(0.34, 0.07, 0.1, R.woodDark, 0.012), lx + 0.14, 1.36, lz);
  add(group, bevelBox(0.03, 0.1, 0.03, LM.iron, 0.005), lx + 0.28, 1.3, lz);
  add(group, bevelBox(0.22, 0.06, 0.22, LM.iron, 0.012), lx + 0.28, 1.24, lz);
  const lamp = add(group, bevelBox(0.16, 0.2, 0.16, R.lantern, 0.02), lx + 0.28, 1.12, lz);
  add(group, bevelBox(0.24, 0.05, 0.24, LM.ironLit, 0.01), lx + 0.28, 1.0, lz);
  [-1, 1].forEach((s) => add(group, bevelBox(0.025, 0.22, 0.025, LM.iron, 0.004), lx + 0.28 + s * 0.09, 1.12, lz + 0.09));
  const lampGlow = glowSprite(0xffb850, 1.1, 0.55); lampGlow.position.set(lx + 0.28, 1.12, lz); group.add(lampGlow);
  const lampLight = new THREE.PointLight(0xffb050, 2.5, 3.5, 1.8); lampLight.position.set(lx + 0.28, 1.15, lz + 0.1); lampLight.castShadow = false; group.add(lampLight);
  // small bone pile detail
  add(group, bevelBox(0.26, 0.06, 0.07, R.bone, 0.02), -0.35, 0.1, 1.2, 0, 0.4, 0);
  add(group, bevelBox(0.2, 0.05, 0.06, R.boneDark, 0.018), -0.25, 0.1, 1.32, 0, -0.7, 0);
  return {
    group, lights: [fireLight, lampLight],
    update(t) {
      for (const u of ups) u(t);
      const f = Math.sin(t * 9.3) * 0.5 + Math.sin(t * 15.7) * 0.3;
      fireLight.intensity = 4 + f;
      fireGlow.material.opacity = 0.34 + f * 0.05;
      lampGlow.material.opacity = 0.52 + Math.sin(t * 6.1) * 0.05;
      lamp.material = lamp.material;
    },
  };
}

// ---------------------------------------------------------------------------
// 2. HATCHERY
// ---------------------------------------------------------------------------
function makeChicken(tint) {
  const c = new THREE.Group();
  const body = new THREE.Group();
  c.add(body);
  const bm = tint ? R.chickTan : R.chick;
  add(body, bevelBox(0.34, 0.3, 0.44, bm, 0.06), 0, 0.3, 0);                 // plump body
  add(body, bevelBox(0.28, 0.1, 0.34, tint ? R.chick : R.chickLit, 0.035), 0, 0.44, -0.02); // back highlight
  // tiny wings
  [-1, 1].forEach((s) => add(body, bevelBox(0.05, 0.18, 0.26, tint ? R.chick : R.chickLit, 0.02), s * 0.18, 0.31, -0.02, 0, 0, s * 0.08));
  // tail feathers
  add(body, bevelBox(0.16, 0.2, 0.08, bm, 0.025), 0, 0.42, -0.25, -0.6, 0, 0);
  // head group (pecks)
  const head = new THREE.Group();
  head.position.set(0, 0.42, 0.18);
  body.add(head);
  add(head, bevelBox(0.12, 0.16, 0.12, bm, 0.025), 0, 0.1, 0.04);
  add(head, bevelBox(0.2, 0.2, 0.2, tint ? R.chick : R.chickLit, 0.045), 0, 0.24, 0.05);  // head
  add(head, cone(0.05, 0.14, R.beak, 4), 0, 0.22, 0.2, Math.PI / 2, 0, 0);               // beak
  [-1, 0, 1].forEach((k) => add(head, bevelBox(0.045, 0.09 - Math.abs(k) * 0.02, 0.07, R.comb, 0.012), k * 0.05, 0.37, 0.04 - Math.abs(k) * 0.02)); // comb
  add(head, bevelBox(0.05, 0.07, 0.04, R.comb, 0.012), 0, 0.12, 0.12);                   // wattle
  [-1, 1].forEach((s) => add(head, bevelBox(0.025, 0.035, 0.025, R.eye, 0.004), s * 0.1, 0.27, 0.1));
  // legs
  [-1, 1].forEach((s) => {
    add(c, bevelBox(0.035, 0.16, 0.035, R.beak, 0.006), s * 0.08, 0.1, 0);
    add(c, bevelBox(0.07, 0.025, 0.1, R.beak, 0.006), s * 0.08, 0.025, 0.02);
  });
  c.userData.body = body; c.userData.head = head;
  return c;
}

export function createHatcheryRoom() {
  const group = new THREE.Group();
  roomFloor(group, 'hatch', 5);
  // straw scatter
  for (let i = 0; i < 26; i++) {
    const h1 = hash(i * 3.1 + 1), h2 = hash(i * 7.7 + 2), h3 = hash(i * 5.3 + 3);
    add(group, bevelBox(0.2 + h3 * 0.12, 0.02, 0.035, i % 3 ? R.straw : R.strawLit, 0.005), (h1 - 0.5) * 2.7, 0.07, (h2 - 0.5) * 2.7, 0, h3 * 6.28, 0);
  }
  // low timber feeding pen: posts + two rails along back and left side
  const post = (x, z) => { add(group, bevelBox(0.14, 0.62, 0.14, R.woodDark, 0.018), x, 0.36, z); add(group, bevelBox(0.18, 0.06, 0.18, R.woodLit, 0.012), x, 0.69, z); };
  const backZ = -1.38, leftX = -1.38;
  [-1.38, -0.46, 0.46, 1.38].forEach((x) => post(x, backZ));
  [-0.46, 0.46, 1.38].forEach((z) => post(leftX, z));
  [0.3, 0.54].forEach((y) => {
    add(group, bevelBox(2.9, 0.08, 0.06, R.plank, 0.012), 0, y, backZ + 0.07);
    add(group, bevelBox(0.06, 0.08, 2.9, R.plank, 0.012), leftX + 0.07, y, 0);
  });
  // wooden grain trough along the back inside the pen
  const tx = 0.25, tz = -0.95;
  add(group, bevelBox(1.5, 0.1, 0.46, R.woodDark, 0.02), tx, 0.16, tz);
  [-1, 1].forEach((s) => add(group, bevelBox(0.08, 0.26, 0.46, R.plank, 0.015), tx + s * 0.72, 0.3, tz));
  [-1, 1].forEach((s) => add(group, bevelBox(1.5, 0.24, 0.07, R.plankLit, 0.015), tx, 0.3, tz + s * 0.2));
  add(group, bevelBox(1.36, 0.08, 0.32, R.grain, 0.025), tx, 0.36, tz);
  for (let i = 0; i < 5; i++) add(group, bevelBox(0.09, 0.05, 0.09, i % 2 ? R.strawLit : R.grain, 0.015), tx - 0.5 + i * 0.25, 0.41, tz + (i % 2 ? 0.06 : -0.06), 0, i, 0);
  [-1, 1].forEach((s) => add(group, bevelBox(0.06, 0.24, 0.1, LM.iron, 0.01), tx + s * 0.5, 0.3, tz + 0.24));
  // grain sack beside the pen
  add(group, taperBox(0.36, 0.32, 0.26, 0.24, 0.42, R.sack), 1.12, 0.27, -0.9);
  add(group, bevelBox(0.16, 0.1, 0.14, R.rope, 0.03), 1.12, 0.5, -0.9);
  // straw nest with eggs, front-left
  add(group, bevelBox(0.56, 0.1, 0.5, R.straw, 0.04), -0.95, 0.11, 0.95);
  add(group, bevelBox(0.36, 0.04, 0.32, R.woodDark, 0.015), -0.95, 0.16, 0.95);
  [[-0.05, -0.04], [0.08, 0.05], [0.0, 0.08]].forEach(([dx, dz]) => add(group, bevelBox(0.1, 0.12, 0.1, R.pillow, 0.04), -0.95 + dx, 0.22, 0.95 + dz));
  // chickens
  const chicks = [];
  const spots = [
    [-0.45, 0.1, 0.6, false],
    [0.55, 0.55, -0.9, true],
    [0.95, -0.05, 2.4, false],
    [-0.2, 0.95, 3.3, true],
  ];
  spots.forEach(([x, z, ry, tan], i) => {
    const c = makeChicken(tan);
    c.position.set(x, 0.06, z);
    c.rotation.y = ry;
    c.scale.setScalar(1.05);
    group.add(c);
    chicks.push({ c, x, z, ry, ph: i * 1.7 + 0.4 });
  });
  return {
    group, lights: [],
    update(t) {
      for (const k of chicks) {
        const { c, ph } = k;
        const body = c.userData.body, head = c.userData.head;
        // strut: slow small circle drift + stepping bob
        const s = t * 0.35 + ph;
        c.position.x = k.x + Math.sin(s) * 0.16;
        c.position.z = k.z + Math.cos(s * 0.8) * 0.12;
        const face = Math.atan2(Math.cos(s) * 0.16 * 0.35, -Math.sin(s * 0.8) * 0.12 * 0.28);
        c.rotation.y = k.ry + Math.sin(s * 0.5) * 0.5 + face * 0.2;
        const step = Math.sin(t * 7 + ph);
        body.position.y = Math.abs(step) * 0.035;          // bob
        body.rotation.z = step * 0.06;                      // waddle
        // peck: periodic head dip
        const pk = Math.max(0, Math.sin(t * 1.3 + ph * 2.1));
        const dip = Math.pow(pk, 6);
        head.rotation.x = dip * 1.15;
        head.position.y = 0.42 - dip * 0.05;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 3. TRAINING ROOM
// ---------------------------------------------------------------------------
export function createTrainingRoom() {
  const group = new THREE.Group();
  roomFloor(group, 'train', 9);
  // scorched / ringed sparring floor: worn ring + scorch marks
  const ringOuter = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.1, 32), new THREE.MeshStandardMaterial({ color: 0x8a7658, roughness: 0.9 }));
  ringOuter.rotation.x = -Math.PI / 2; ringOuter.position.set(-0.35, 0.066, 0.15); ringOuter.receiveShadow = true;
  group.add(ringOuter);
  const ringInner = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.72, 28), new THREE.MeshStandardMaterial({ color: 0x2a1e1c, roughness: 0.95 }));
  ringInner.rotation.x = -Math.PI / 2; ringInner.position.set(-0.35, 0.067, 0.15);
  group.add(ringInner);
  [[0.3, 0.9, 0.4], [-1.1, -0.3, 1.2], [0.1, -0.6, 2.2]].forEach(([x, z, r]) => add(group, bevelBox(0.3, 0.008, 0.18, R.scorch, 0.003), x, 0.064, z, 0, r, 0));
  // sparring dummy on a scarred timber post
  const dx = -0.35, dz = 0.15;
  add(group, bevelBox(0.62, 0.12, 0.62, R.woodDark, 0.02), dx, 0.12, dz);
  add(group, bevelBox(0.7, 0.04, 0.7, LM.iron, 0.01), dx, 0.19, dz);
  add(group, bevelBox(0.18, 1.35, 0.18, R.wood, 0.02), dx, 0.85, dz);
  for (let i = 0; i < 4; i++) add(group, bevelBox(0.2, 0.025, 0.2, R.woodDark, 0.005), dx, 0.35 + i * 0.12, dz, 0, i * 0.5, 0); // scars/cuts
  // rotating / wobbling upper body
  const upper = new THREE.Group();
  upper.position.set(dx, 1.05, dz);
  group.add(upper);
  add(upper, bevelBox(0.62, 0.56, 0.42, R.dummy, 0.06), 0, 0.1, 0);           // straw torso
  [-1, 1].forEach((s) => add(upper, bevelBox(0.66, 0.07, 0.46, R.rope, 0.015), 0, 0.1 + s * 0.16, 0)); // rope bands
  add(upper, bevelBox(0.1, 0.58, 0.46, R.leather, 0.015), 0, 0.1, 0);          // vertical strap
  // beveled shield / chest pad on the front
  add(upper, bevelBox(0.4, 0.44, 0.08, LM.ironLit, 0.03), 0, 0.1, 0.24);
  add(upper, bevelBox(0.32, 0.36, 0.05, R.leather, 0.02), 0, 0.1, 0.29);
  add(upper, bevelBox(0.1, 0.1, 0.04, LM.brass, 0.012), 0, 0.1, 0.32, 0, 0, Math.PI / 4);
  // arms: cross beam with wrapped ends
  add(upper, bevelBox(1.3, 0.14, 0.14, R.woodLit, 0.02), 0, 0.26, -0.02);
  [-1, 1].forEach((s) => { add(upper, bevelBox(0.2, 0.18, 0.18, R.rope, 0.03), s * 0.56, 0.26, -0.02); add(upper, bevelBox(0.06, 0.2, 0.2, LM.iron, 0.01), s * 0.42, 0.26, -0.02); });
  // sack head with stitched face
  add(upper, bevelBox(0.34, 0.34, 0.32, R.dummyLit, 0.06), 0, 0.58, 0);
  add(upper, bevelBox(0.36, 0.06, 0.34, R.rope, 0.012), 0, 0.44, 0);
  [-1, 1].forEach((s) => add(upper, bevelBox(0.05, 0.05, 0.02, R.scorch, 0.005), s * 0.08, 0.6, 0.165));
  add(upper, bevelBox(0.12, 0.025, 0.02, R.scorch, 0.004), 0, 0.52, 0.165);
  // weapon rack on the right: iron frame holding miniature axes / swords
  const rx = 1.15;
  add(group, bevelBox(0.9, 0.1, 0.36, R.woodDark, 0.02), rx, 0.11, -0.7);
  [-1, 1].forEach((s) => {
    add(group, bevelBox(0.08, 1.05, 0.08, LM.iron, 0.012), rx + s * 0.4, 0.62, -0.7);
    add(group, bevelBox(0.12, 0.05, 0.12, LM.brass, 0.01), rx + s * 0.4, 1.16, -0.7);
  });
  add(group, bevelBox(0.9, 0.07, 0.1, LM.ironLit, 0.012), rx, 0.66, -0.62);
  add(group, bevelBox(0.9, 0.07, 0.3, R.wood, 0.012), rx, 1.05, -0.72);
  // swords (blade up-down leaning), axes
  const steel = sculptMat(0xb8c0cc, { ...SM.STEEL, roughness: 0.3 });
  [-0.26, -0.08].forEach((ox, i) => {
    add(group, bevelBox(0.06, 0.62, 0.025, steel, 0.008), rx + ox, 0.62, -0.56, 0, 0, 0.06 * (i ? 1 : -1));
    add(group, bevelBox(0.18, 0.04, 0.05, LM.brass, 0.008), rx + ox, 0.92, -0.56);
    add(group, bevelBox(0.04, 0.14, 0.04, R.leather, 0.008), rx + ox, 1.0, -0.56);
  });
  [0.12, 0.3].forEach((ox, i) => {
    add(group, bevelBox(0.045, 0.8, 0.045, R.woodLit, 0.008), rx + ox, 0.6, -0.56, 0, 0, i ? -0.08 : 0.05);
    add(group, bevelShape([[-0.04, -0.1], [0.12, -0.13], [0.16, 0.0], [0.12, 0.13], [-0.04, 0.1]], 0.035, steel, 0.006), rx + ox + 0.06, 0.96, -0.56);
  });
  // training mat + small target shield leaning at back-left
  add(group, bevelBox(0.7, 0.05, 0.5, R.leather, 0.015), -0.9, 0.085, 1.05);
  cornerPost(group, -1.45, -1.45, 0.8); cornerPost(group, 1.45, 1.45, 0.7);
  return {
    group, lights: [],
    update(t) {
      upper.rotation.y = Math.sin(t * 1.1) * 0.35 + Math.sin(t * 2.7) * 0.08;
      upper.rotation.z = Math.sin(t * 3.3) * 0.05;
      upper.rotation.x = Math.sin(t * 2.1 + 1) * 0.035;
    },
  };
}

// ---------------------------------------------------------------------------
// 4. TREASURY / VAULT
// ---------------------------------------------------------------------------
function coinMound(group, x, z, s = 1, seed = 1) {
  const coinGeo = new THREE.CylinderGeometry(0.11 * s, 0.11 * s, 0.035 * s, 10);
  let n = 0;
  const layers = [[5, 0.3], [4, 0.2], [3, 0.1]];
  layers.forEach(([cnt, rad], li) => {
    for (let i = 0; i < cnt; i++) {
      const a = i * Math.PI * 2 / cnt + li * 0.6 + seed;
      const c = new THREE.Mesh(coinGeo, n % 3 === 0 ? LM.goldLit : LM.gold);
      c.position.set(x + Math.cos(a) * rad * s * (cnt > 1 ? 1 : 0), 0.08 + li * 0.036 * s + (li === 2 ? 0.0 : 0), z + Math.sin(a) * rad * s);
      c.rotation.y = a;
      c.castShadow = true; c.receiveShadow = true;
      group.add(c); n++;
    }
  });
  // top cap
  const top = new THREE.Mesh(coinGeo, LM.goldLit); top.position.set(x, 0.08 + 3 * 0.036 * s, z); top.castShadow = true; group.add(top);
  // a few loose coins around the base
  for (let i = 0; i < 4; i++) {
    const a = hash(seed + i) * 6.28;
    const c = new THREE.Mesh(coinGeo, i % 2 ? LM.gold : LM.goldDark);
    c.position.set(x + Math.cos(a) * 0.55 * s, 0.075, z + Math.sin(a) * 0.55 * s);
    c.rotation.set(0, a, 0);
    c.castShadow = true; group.add(c);
  }
}

export function createVaultRoom() {
  const group = new THREE.Group();
  roomFloor(group, 'vault', 13);
  // coin mounds
  coinMound(group, -0.95, 0.55, 1.05, 1);
  coinMound(group, 0.95, 0.85, 0.85, 3);
  coinMound(group, -1.05, -0.55, 0.8, 5);
  // gold bullion bar pyramid (3 + 2 + 1) right-back
  const bar = (x, y, z, ry = 0) => {
    add(group, taperBox(0.42, 0.2, 0.36, 0.15, 0.12, LM.gold), x, y, z, 0, ry, 0);
    add(group, bevelBox(0.2, 0.012, 0.08, LM.goldLit, 0.003), x, y + 0.062, z, 0, ry, 0);
  };
  const bx = 0.85, bz = -0.75;
  [-0.46, 0, 0.46].forEach((o) => bar(bx + o, 0.12, bz));
  [-0.23, 0.23].forEach((o) => bar(bx + o, 0.245, bz));
  bar(bx, 0.37, bz);
  // small side stack
  bar(-0.2, 0.12, -1.2, 0.2); bar(-0.2, 0.245, -1.2, 0.2);
  // treasure chest, cracked open, back centre
  const chest = new THREE.Group();
  chest.position.set(-0.05, 0.06, -0.35);
  group.add(chest);
  add(chest, bevelBox(1.0, 0.46, 0.66, R.chestWood, 0.03), 0, 0.23, 0);
  add(chest, bevelBox(1.02, 0.06, 0.68, R.chestLit, 0.015), 0, 0.06, 0);
  // iron bands + brass rivets
  [-0.34, 0.34].forEach((o) => {
    add(chest, bevelBox(0.1, 0.48, 0.69, LM.iron, 0.012), o, 0.23, 0);
    add(chest, bevelBox(0.05, 0.05, 0.02, LM.brass, 0.008), o, 0.3, 0.35);
    add(chest, bevelBox(0.05, 0.05, 0.02, LM.brass, 0.008), o, 0.14, 0.35);
  });
  add(chest, bevelBox(1.03, 0.06, 0.69, LM.brass, 0.01), 0, 0.44, 0);
  add(chest, bevelBox(0.14, 0.16, 0.04, LM.brass, 0.012), 0, 0.36, 0.345);
  // gold inside
  add(chest, bevelBox(0.86, 0.1, 0.52, LM.goldLit, 0.03), 0, 0.45, 0);
  for (let i = 0; i < 6; i++) add(chest, bevelBox(0.12, 0.06, 0.12, i % 2 ? LM.gold : LM.goldLit, 0.02), -0.32 + i * 0.13, 0.51, (i % 2 ? 0.1 : -0.08), 0, i, 0);
  // lid hinged at the back, open
  const lid = new THREE.Group();
  lid.position.set(0, 0.47, -0.33);
  lid.rotation.x = -1.15;
  chest.add(lid);
  add(lid, bevelBox(1.0, 0.16, 0.66, R.chestLit, 0.04), 0, 0.08, 0.33);
  [-0.34, 0.34].forEach((o) => add(lid, bevelBox(0.1, 0.18, 0.68, LM.iron, 0.012), o, 0.08, 0.33));
  add(lid, bevelBox(1.02, 0.05, 0.68, LM.brass, 0.01), 0, 0.15, 0.33);
  // glow + shimmer
  const glow = glowSprite(0xffc850, 1.5, 0.45); glow.position.set(0, 0.75, 0.05); chest.add(glow);
  const light = new THREE.PointLight(0xffc050, 3, 3.5, 1.8); light.position.set(-0.05, 0.9, -0.2); light.castShadow = false; group.add(light);
  const sparks = [];
  for (let i = 0; i < 6; i++) {
    const sp = glowSprite(0xfff0a0, 0.22, 0.8);
    group.add(sp); sparks.push({ sp, ph: i * 1.3, x: [-0.95, 0.85, 0.95, -0.05, -1.05, -0.2][i], z: [0.55, -0.75, 0.85, -0.3, -0.55, -1.2][i] });
  }
  return {
    group, lights: [light],
    update(t) {
      glow.material.opacity = 0.4 + Math.sin(t * 2.2) * 0.1;
      light.intensity = 3 + Math.sin(t * 2.2) * 0.6;
      for (const s of sparks) {
        const k = (t * 0.6 + s.ph) % 1;
        s.sp.position.set(s.x + Math.sin(t + s.ph) * 0.08, 0.45 + k * 0.6, s.z);
        s.sp.material.opacity = Math.sin(k * Math.PI) * 0.85;
        s.sp.scale.setScalar(0.16 + Math.sin(k * Math.PI) * 0.1);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 5. BUILD SCAFFOLD (construction site while Nibs build a room tile)
// ---------------------------------------------------------------------------
export function createBuildScaffold() {
  const group = new THREE.Group();
  // darker construction ground with plank floor
  add(group, bevelBox(T + 0.06, 0.06, T + 0.06, R.site, 0.01), 0, 0.0, 0);
  add(group, bevelBox(T - 0.06, 0.05, T - 0.06, R.siteLit, 0.015), 0, 0.03, 0);
  for (let i = 0; i < 4; i++) add(group, bevelBox(1.2, 0.04, 0.24, i % 2 ? R.plank : R.wood, 0.01), -0.05, 0.075, -0.5 + i * 0.3, 0, 0.04 * (i - 1.5), 0);
  const H = 1.25, P = 0.62;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    add(group, bevelBox(0.1, H, 0.1, R.woodDark, 0.012), sx * P, H / 2 + 0.08, sz * P);
  }
  // horizontal ledgers + top platform planks
  for (const y of [0.6, 1.2]) {
    [-1, 1].forEach((s) => {
      add(group, bevelBox(2 * P + 0.14, 0.07, 0.07, R.plankLit, 0.012), 0, y, s * P);
      add(group, bevelBox(0.07, 0.07, 2 * P + 0.14, R.plank, 0.012), s * P, y, 0);
    });
  }
  for (let i = 0; i < 3; i++) add(group, bevelBox(1.4, 0.05, 0.36, i % 2 ? R.plank : R.plankLit, 0.01), 0, 1.26, -0.42 + i * 0.42);
  // cross braces on front and sides
  const L = Math.hypot(2 * P, 0.6);
  const tilt = Math.atan2(2 * P, 0.6);
  [-1, 1].forEach((s) => {
    add(group, bevelBox(0.05, L, 0.04, R.woodLit, 0.008), 0, 0.9, s * (P + 0.05), 0, 0, s * tilt);
    add(group, bevelBox(0.04, L, 0.05, R.wood, 0.008), s * (P + 0.05), 0.9, 0, -s * tilt, 0, 0);
  });
  // iron nails / bolts at joints
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (const y of [0.6, 1.2]) {
    add(group, bevelBox(0.045, 0.045, 0.03, LM.ironLit, 0.006), sx * P, y, sz * (P + 0.045));
  }
  // ladder on the right
  [-1, 1].forEach((s) => add(group, bevelBox(0.05, 1.3, 0.05, R.plankLit, 0.008), P + 0.14, 0.7, s * 0.16 + 0.1, 0, 0, -0.12));
  for (let i = 0; i < 4; i++) add(group, bevelBox(0.04, 0.035, 0.36, R.woodLit, 0.006), P + 0.19 - i * 0.035, 0.3 + i * 0.28, 0.1);
  // crate + loose planks + tools
  add(group, bevelBox(0.36, 0.34, 0.36, R.wood, 0.02), -0.25, 0.26, 0.1);
  add(group, bevelBox(0.38, 0.04, 0.06, R.plankLit, 0.008), -0.25, 0.26, 0.285);
  add(group, bevelBox(0.06, 0.04, 0.38, R.plankLit, 0.008), -0.25, 0.26, 0.1);
  add(group, bevelBox(0.6, 0.04, 0.12, R.plankLit, 0.008), 0.3, 1.31, 0.1, 0, 0.5, 0);
  // warm construction glow lantern hanging from the top
  add(group, bevelBox(0.14, 0.16, 0.14, R.lantern, 0.02), 0.3, 1.0, -0.3);
  add(group, bevelBox(0.17, 0.03, 0.17, LM.iron, 0.006), 0.3, 1.09, -0.3);
  const glow = glowSprite(0xffb050, 1.0, 0.5); glow.position.set(0.3, 1.0, -0.3); group.add(glow);
  const light = new THREE.PointLight(0xffa848, 2.2, 3, 1.8); light.position.set(0.3, 1.0, -0.2); light.castShadow = false; group.add(light);
  return {
    group, lights: [light],
    update(t) { glow.material.opacity = 0.46 + Math.sin(t * 5.3) * 0.06; light.intensity = 2.2 + Math.sin(t * 5.3) * 0.3; },
  };
}

// Rooms showcase: 2x2 of Den / Hatchery / Training / Vault, scaffold on the right.
export function createRoomsShowcase() {
  const group = new THREE.Group();
  const ups = [];
  const S = 3.55;
  add(group, bevelBox(2 * S + 0.3 + 1.9, 0.2, 2 * S + 0.3, LM.mortar, 0.03), 0.95, -0.12, 0);
  const put = (r, x, z) => { r.group.position.set(x, 0.0, z); group.add(r.group); ups.push(r.update); };
  put(createDenRoom(), -S / 2, -S / 2);
  put(createHatcheryRoom(), S / 2, -S / 2);
  put(createTrainingRoom(), -S / 2, S / 2);
  put(createVaultRoom(), S / 2, S / 2);
  put(createBuildScaffold(), S + 1.0, 0);
  return { group, lights: [], update(t) { for (const u of ups) u(t); } };
}
