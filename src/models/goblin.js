import * as THREE from '../../vendor/three.module.min.js';
import { VoxelPart, MAT } from '../voxel-kit.js';

// Option 3 — Goblin, "Scrappy Dungeon Fighter".
// High-detail micro-voxel sculpt (~30 voxels tall) matching the concept sheet:
// moss-green skin, heavy brow, hooked nose, sunken glowing amber eyes,
// scowling mouth with two ivory lower fangs, big swept-back pointed ears,
// tattered dark leather vest with shoulder strap, belt + brass buckle,
// wrapped bracers, butcher cleaver (right) and reverse-grip dagger (left).
export function createModel(tier = 1) {
  const s = 0.044;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const SKIN = 0x5a6e36;
  const SKIN_LIT = 0x6a8042;
  const SKIN_DARK = 0x43542a;
  const SKIN_DEEP = 0x323f1e;
  const EAR_IN = 0x3b4922;
  const SOCKET = 0x120e0a;
  const MOUTH = 0x180d0b;
  const FANG = 0xe9dfc2;
  const CLAW = 0xcfc3a0;
  const VEST = 0x3b2c24;
  const VEST_LIT = 0x4a382c;
  const VEST_DARK = 0x2a1f19;
  const STRAP = 0x4d3a2a;
  const BELT = 0x221812;
  const BUCKLE = 0xb08a45;
  const BUCKLE_IN = 0x3a2a16;
  const WRAP = 0x3a2b22;
  const WRAP_LIT = 0x4a382b;
  const STEEL = 0x7d848c;
  const STEEL_EDGE = 0xc9d1d8;
  const STEEL_DARK = 0x4b5158;
  const IRON = 0x5b6168;
  const WOOD = 0x5a3b25;
  const WOOD_DARK = 0x3f2818;

  const inHull = (x, z, rx, rz) => (x * x) / (rx * rx) + (z * z) / (rz * rz) <= 1.0;

  // ------------------------------------------------------------------ LEGS
  function makeLeg(side) {
    const p = new VoxelPart(s);
    const cx = side < 0 ? -3 : 3;
    p.box(cx - 2, 2, -2, cx + 2, 7, 2, SKIN, MAT.SKIN);
    // leather shin wraps with a lighter strap line
    p.box(cx - 2, 3, -2, cx + 2, 4, 2, WRAP, MAT.LEATHER);
    p.box(cx - 2, 4, 2, cx + 2, 4, 2, WRAP_LIT, MAT.LEATHER);
    p.box(cx - 2, 2, -2, cx + 2, 2, 2, SKIN_DARK, MAT.SKIN);
    // wide 3-toed foot resting on y = 0
    p.box(cx - 2, 0, -2, cx + 2, 1, 3, SKIN, MAT.SKIN);
    p.box(cx - 2, 0, 4, cx + 2, 0, 4, SKIN_DARK, MAT.SKIN);
    for (const tx of [cx - 2, cx, cx + 2]) p.add(tx, 0, 5, CLAW, MAT.BONE);
    p.add(cx + side * 3, 0, 2, SKIN_DARK, MAT.SKIN);
    const g = p.build(cx, 8, 0);
    g.position.set(cx * s, 8 * s, 0);
    return g;
  }
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  // ----------------------------------------------------------------- TORSO
  const tp = new VoxelPart(s);
  tp.box(-5, 7, -3, 5, 8, 3, VEST_DARK, MAT.LEATHER);
  // jagged torn bottom hem
  for (const [hx, hz] of [[-5, 3], [-3, 3], [-1, 3], [2, 3], [4, 3], [-4, -3], [0, -3], [3, -3], [-5, 0], [5, 1]]) {
    tp.add(hx, 6, hz, VEST_DARK, MAT.LEATHER);
  }
  tp.add(-2, 5, 3, VEST_DARK, MAT.LEATHER);
  tp.add(3, 5, 3, VEST_DARK, MAT.LEATHER);
  tp.add(-5, 5, -1, VEST_DARK, MAT.LEATHER);
  tp.box(-5, 9, -3, 5, 16, 3, VEST, MAT.LEATHER);
  tp.box(-6, 15, -3, 6, 17, 3, VEST, MAT.LEATHER);
  tp.box(-5, 17, -2, 5, 17, 2, VEST_LIT, MAT.LEATHER);
  tp.box(-3, 12, 3, 3, 15, 3, VEST_LIT, MAT.LEATHER);
  // stitched diagonal shoulder strap
  for (let i = 0; i <= 6; i++) {
    const sx = -4 + i;
    const sy = 16 - i;
    tp.add(sx, sy, 4, STRAP, MAT.LEATHER);
    tp.add(sx + 1, sy, 4, STRAP, MAT.LEATHER);
  }
  tp.add(-4, 17, 2, STRAP, MAT.LEATHER);
  tp.add(-4, 17, 0, STRAP, MAT.LEATHER);
  tp.add(-4, 17, -2, STRAP, MAT.LEATHER);
  for (let i = 0; i <= 5; i++) tp.add(-4 + i, 16 - i, -4, STRAP, MAT.LEATHER);
  // thick waist belt
  tp.box(-6, 9, -4, 6, 10, 4, BELT, MAT.LEATHER);
  // brass rectangular buckle with dark centre
  tp.box(-2, 9, 5, 1, 10, 5, BUCKLE, MAT.GOLD);
  tp.add(-1, 9, 5, BUCKLE_IN, MAT.LEATHER);
  tp.add(0, 10, 5, BUCKLE_IN, MAT.LEATHER);
  tp.box(-6, 8, 1, -6, 10, 3, VEST_LIT, MAT.LEATHER);
  // neck
  tp.box(-2, 18, -2, 2, 18, 2, SKIN_DARK, MAT.SKIN);
  const torso = tp.build(0, 0, 0);
  body.add(torso);

  // ------------------------------------------------------------------ HEAD
  const hp = new VoxelPart(s);
  for (let y = 19; y <= 29; y++) {
    let rx = 6.2, rz = 5.2;
    if (y === 19) { rx = 5.0; rz = 4.4; }
    if (y === 20) { rx = 5.8; rz = 5.0; }
    if (y === 28) { rx = 5.6; rz = 4.8; }
    if (y === 29) { rx = 4.6; rz = 4.0; }
    for (let x = -7; x <= 7; x++) {
      for (let z = -6; z <= 6; z++) {
        if (!inHull(x, z, rx, rz)) continue;
        let col = SKIN;
        if (y >= 28) col = SKIN_LIT;
        if (z <= -4) col = SKIN_DARK;
        hp.add(x, y, z, col, MAT.SKIN);
      }
    }
  }

  // Find the front-most z of the head at (x, y) so facial features always sit on the surface.
  const frontZ = (x, y) => {
    let best = -99;
    for (const v of hp.voxels) if (v.x === x && v.y === y && v.z > best) best = v.z;
    return best;
  };
  const paintFront = (x, y, col, opts, dz = 0) => {
    const z = frontZ(x, y);
    if (z > -99) hp.add(x, y, z + dz, col, opts);
  };

  // heavy overhanging brow ridge (protrudes one voxel)
  for (let x = -5; x <= 5; x++) {
    const z = frontZ(x, 26);
    if (z > -99) { hp.add(x, 26, z + 1, SKIN_DARK, MAT.SKIN); }
    const z2 = frontZ(x, 25);
    if (z2 > -99 && Math.abs(x) >= 1) hp.add(x, 25, z2, SKIN_DARK, MAT.SKIN);
  }
  hp.add(-6, 26, frontZ(-6, 26) + 1, SKIN_DARK, MAT.SKIN);
  hp.add(6, 26, frontZ(6, 26) + 1, SKIN_DARK, MAT.SKIN);
  // furrowed brow notch
  paintFront(0, 26, SKIN_DEEP, MAT.SKIN);
  paintFront(0, 25, SKIN_DEEP, MAT.SKIN);

  // sunken eye sockets: dark ring on the face, glowing amber 2x2 eyes inside
  for (const side of [-1, 1]) {
    const xa = side < 0 ? -5 : 2;
    const xb = side < 0 ? -2 : 5;
    for (let x = xa; x <= xb; x++) {
      for (const y of [24, 25]) paintFront(x, y, SOCKET, MAT.EYE_PUPIL);
    }
    // shadow line under the brow
    for (let x = xa; x <= xb; x++) paintFront(x, 25, SOCKET, MAT.EYE_PUPIL);
  }
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -4 : 3;
    for (const x of [x0, x0 + 1]) {
      for (const y of [24, 25]) {
        // eye sits flush with the socket surface (same cell, last write wins)
        const z = frontZ(x, y);
        hp.add(x, y, z, 0xffb629, MAT.GLOW_AMBER);
      }
    }
  }
  // keep the eye row readable: dark socket only at outer/inner edges
  // (eyes already overwrite the centre cells)

  // big hooked goblin nose between the eyes, projecting forward
  for (const x of [-1, 0, 1]) {
    const z = frontZ(x, 23);
    hp.add(x, 24, z + 1, SKIN, MAT.SKIN);
    hp.add(x, 23, z + 1, SKIN, MAT.SKIN);
    hp.add(x, 23, z + 2, SKIN, MAT.SKIN);
    hp.add(x, 22, z + 2, SKIN, MAT.SKIN);     // hook droops
    hp.add(x, 22, z + 3, x === 0 ? SKIN_LIT : SKIN_DARK, MAT.SKIN);
  }
  paintFront(-2, 22, SKIN_DEEP, MAT.SKIN);    // nostrils
  paintFront(2, 22, SKIN_DEEP, MAT.SKIN);

  // furrowed cheeks
  for (const x of [-5, -4, 4, 5]) { paintFront(x, 22, SKIN_DARK, MAT.SKIN); paintFront(x, 23, SKIN_DARK, MAT.SKIN); }

  // wide scowling mouth
  for (let x = -4; x <= 4; x++) paintFront(x, 21, MOUTH, MAT.EYE_PUPIL);
  for (let x = -3; x <= 3; x++) paintFront(x, 20, MOUTH, MAT.EYE_PUPIL);
  paintFront(-4, 22, MOUTH, MAT.EYE_PUPIL);
  paintFront(4, 22, MOUTH, MAT.EYE_PUPIL);
  // two sharp ivory lower fangs rising from the lower jaw
  for (const x of [-2, 2]) {
    const z = frontZ(x, 20);
    hp.add(x, 20, z + 1, FANG, MAT.BONE);
    hp.add(x, 21, z + 1, FANG, MAT.BONE);
  }
  // chin
  for (let x = -3; x <= 3; x++) paintFront(x, 19, Math.abs(x) <= 1 ? SKIN : SKIN_DARK, MAT.SKIN);

  // large swept-back pointed ears (~7 voxels long), rising slightly toward the tip
  function ear(side) {
    const segs = [
      // [xOut, y, zFront, zBack]
      [6, 24, 1, -2], [6, 25, 1, -2],
      [7, 25, 1, -2], [7, 26, 0, -2],
      [8, 25, 0, -3], [8, 26, 0, -3],
      [9, 26, -1, -3], [9, 27, -1, -3],
      [10, 26, -1, -4], [10, 27, -2, -4],
      [11, 27, -2, -4],
      [12, 28, -3, -4],
    ];
    for (const [ox, y, zf, zb] of segs) {
      for (let z = zb; z <= zf; z++) hp.add(side * ox, y, z, z === zf ? SKIN : SKIN_DARK, MAT.SKIN);
    }
    // darker olive inner-ear recess on the front face
    for (const [ox, y, z] of [[7, 25, 1], [8, 25, 0], [8, 26, 0], [9, 26, -1], [10, 26, -1]]) {
      hp.add(side * ox, y, z, EAR_IN, MAT.SKIN);
    }
    hp.add(side * 9, 27, -2, SKIN_LIT, MAT.SKIN);
    hp.add(side * 11, 27, -3, SKIN_LIT, MAT.SKIN);
  }
  ear(-1);
  ear(1);

  const head = hp.build(0, 18, 0);
  head.position.set(0, 18 * s, 0);
  body.add(head);

  // ------------------------------------------------------- ARMS & WEAPONS
  // Arms hang forward and outward; weapons sit beside the body, in front of the hands.
  function armBase(p, side) {
    const X = (a, b) => side * a <= side * b ? [side * a, side * b] : [side * b, side * a];
    let [x0, x1] = X(6, 8);
    p.box(x0, 13, -2, x1, 17, 2, SKIN, MAT.SKIN);            // upper arm
    [x0, x1] = X(8, 9);
    p.box(x0, 15, -2, x1, 17, 2, SKIN_DARK, MAT.SKIN);       // shoulder
    [x0, x1] = X(6, 8);
    p.box(x0, 10, -1, x1, 12, 3, SKIN, MAT.SKIN);            // forearm
    p.box(x0, 10, -2, x1, 12, 4, WRAP, MAT.LEATHER);         // wrapped bracer
    p.box(x0, 12, 4, x1, 12, 4, WRAP_LIT, MAT.LEATHER);
    p.box(x0, 8, 1, x1, 9, 4, SKIN, MAT.SKIN);               // clawed hand
  }

  // Right arm (+x): heavy butcher cleaver, broad face toward the viewer, angled down
  const rp = new VoxelPart(s);
  armBase(rp, 1);
  rp.add(6, 7, 4, CLAW, MAT.BONE);
  rp.add(8, 7, 4, CLAW, MAT.BONE);
  // wooden grip
  rp.box(7, 7, 5, 7, 9, 6, WOOD, MAT.WOOD);
  rp.add(7, 8, 6, WOOD_DARK, MAT.WOOD);
  // blade: 2 voxels thick in x, broad in y/z, tip angled downward
  for (let zi = 0; zi <= 8; zi++) {
    const z = 7 + zi;
    const drop = Math.floor(zi / 3);
    const top = 10 - drop;
    const bot = 4 - drop;
    for (let y = bot; y <= top; y++) {
      for (let x = 6; x <= 7; x++) {
        let col = STEEL;
        if (y === bot) col = STEEL_EDGE;
        else if (y === bot + 1) col = 0xa3abb3;
        if (y === top) col = STEEL_DARK;
        if (zi === 8 && y === top) continue;  // clipped front-top corner of a cleaver
        rp.add(x, y, z, col, MAT.METAL);
      }
    }
  }
  // hole near the tip
  rp.add(6, 6, 13, 0x15110f, { ...MAT.METAL, noJitter: true });
  rp.add(7, 6, 13, 0x15110f, { ...MAT.METAL, noJitter: true });
  const rightArm = rp.build(7, 17, 0);
  rightArm.position.set(7 * s, 17 * s, 0);
  body.add(rightArm);

  // Left arm (-x): jagged reverse-grip iron dagger pointing down/forward
  const lp = new VoxelPart(s);
  armBase(lp, -1);
  lp.add(-6, 7, 4, CLAW, MAT.BONE);
  lp.add(-8, 7, 4, CLAW, MAT.BONE);
  lp.box(-7, 9, 4, -7, 11, 5, WOOD, MAT.WOOD);       // grip rising out of the fist
  lp.add(-7, 12, 4, WOOD_DARK, MAT.WOOD);            // pommel
  lp.box(-7, 7, 3, -7, 7, 7, STEEL_DARK, MAT.METAL); // crossguard
  lp.add(-8, 7, 5, BUCKLE, MAT.GOLD);
  const blade = [
    [-7, 6, 5, IRON], [-7, 6, 6, IRON],
    [-7, 5, 6, IRON], [-7, 5, 7, STEEL],
    [-7, 4, 7, IRON], [-7, 4, 8, STEEL_EDGE],
    [-7, 3, 8, STEEL], [-7, 3, 9, STEEL_EDGE],
    [-7, 2, 9, STEEL_EDGE], [-7, 1, 10, STEEL_EDGE],
    [-7, 5, 5, STEEL_DARK], [-7, 4, 6, STEEL_DARK], [-7, 3, 7, STEEL_DARK], [-7, 2, 8, STEEL_DARK],
  ];
  for (const [x, y, z, col] of blade) lp.add(x, y, z, col, MAT.METAL);
  const leftArm = lp.build(-7, 17, 0);
  leftArm.position.set(-7 * s, 17 * s, 0);
  body.add(leftArm);

  return {
    name: 'Goblin',
    role: 'Lv 1 Candidate #3',
    group: root,
    parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
    animate(state, t, dt) {
      if (state === 'walk') {
        const w = Math.sin(t * 10.5);
        body.position.y = Math.abs(w) * 0.04;
        body.rotation.set(0.1, 0, w * 0.04);
        leftLeg.rotation.x = w * 0.6;
        rightLeg.rotation.x = -w * 0.6;
        leftArm.rotation.x = -0.2 - w * 0.45;
        rightArm.rotation.x = -0.2 + w * 0.45;
        head.rotation.set(0, 0, 0);
      } else if (state === 'attack') {
        const cyc = (t * 2.2) % 1;
        const swing = cyc < 0.35 ? -(cyc / 0.35) * 1.6 : -1.6 + ((cyc - 0.35) / 0.65) * 2.4;
        body.rotation.set(cyc > 0.35 && cyc < 0.6 ? 0.18 : 0.04, swing * 0.18, 0);
        body.position.y = 0;
        rightArm.rotation.x = swing;
        leftArm.rotation.x = -0.4 - swing * 0.35;
        head.rotation.set(0.05, -swing * 0.1, 0);
        leftLeg.rotation.x = 0.1;
        rightLeg.rotation.x = -0.1;
      } else {
        const b = Math.sin(t * 3.4);
        body.position.y = b * 0.012;
        body.rotation.set(0.03, 0, 0);
        rightArm.rotation.x = -0.12 + b * 0.06;
        leftArm.rotation.x = -0.12 - b * 0.06;
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        head.rotation.set(0, Math.sin(t * 1.9) * 0.14, 0);
      }
    },
  };
}
