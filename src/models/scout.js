import * as THREE from '../../vendor/three.module.min.js';
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=33';
import { glowSprite, uprightFrame, closedFist } from './hero-common.js?v=33';

// Enemy Hero — Scout: nimble hooded raider with recurve bow + upright dagger.
// Convention: faces +Z, +Y up, feet at y = 0. Right hand at -X, left hand at +X.
export function createModel() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const M = {
    hood: sculptMat(0x3f6a34, SM.CLOTH),
    hoodLit: sculptMat(0x527f40, SM.CLOTH),
    hoodDark: sculptMat(0x2a4a24, SM.CLOTH),
    tunic: sculptMat(0x4a5a2e, SM.CLOTH),
    tunicDark: sculptMat(0x33401f, SM.CLOTH),
    pants: sculptMat(0x4b4034, SM.CLOTH),
    leather: sculptMat(0x7a5230, SM.LEATHER),
    leatherDark: sculptMat(0x4e331d, SM.LEATHER),
    leatherLit: sculptMat(0x94683e, SM.LEATHER),
    boot: sculptMat(0x5a3a22, SM.LEATHER),
    brass: sculptMat(0xc49a48, SM.BRASS),
    skin: sculptMat(0xd9a67a, SM.SKIN),
    skinDark: sculptMat(0xb07f58, SM.SKIN),
    socket: sculptMat(0x0a0806, SM.SOCKET),
    eye: sculptMat(0xf4f0dc, { roughness: 0.3, emissive: 0xfff0c0, emissiveIntensity: 0.9, grain: false }),
    pupil: sculptMat(0x1d2a3a, SM.SOCKET),
    brow: sculptMat(0x3a2616, SM.SKIN),
    wood: sculptMat(0x8a5a30, SM.WOOD),
    woodLit: sculptMat(0xa8703c, SM.WOOD),
    woodDark: sculptMat(0x5a3a1e, SM.WOOD),
    string: sculptMat(0xe8e0cc, { roughness: 0.8, grain: false }),
    steel: sculptMat(0xc8d0d8, { ...SM.STEEL, metalness: 0.35, roughness: 0.32 }),
    iron: sculptMat(0x5a626b, SM.DARK_METAL),
    feather: sculptMat(0xc8402e, SM.CLOTH),
    featherLit: sculptMat(0xe8e2d0, SM.CLOTH),
  };

  // ------------------------------------------------------------------ LEGS
  function makeLeg(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.10, 0.47, 0);
    add(g, bevelBox(0.13, 0.20, 0.14, M.pants, 0.018), 0, -0.10, 0);
    add(g, bevelBox(0.15, 0.30, 0.16, M.boot, 0.02), 0, -0.29, 0.005);
    add(g, bevelBox(0.165, 0.045, 0.175, M.leatherLit, 0.01), 0, -0.155, 0.005);
    add(g, bevelBox(0.05, 0.05, 0.02, M.brass, 0.005), 0, -0.20, 0.088);
    add(g, bevelBox(0.155, 0.075, 0.24, M.leatherDark, 0.016), 0, -0.432, 0.045);
    add(g, bevelBox(0.15, 0.05, 0.07, M.boot, 0.012), 0, -0.44, 0.15);
    return g;
  }
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftLeg, rightLeg);

  // ----------------------------------------------------------------- TORSO
  const chest = new THREE.Group();
  chest.position.set(0, 0.47, 0);
  body.add(chest);
  add(chest, taperBox(0.34, 0.22, 0.30, 0.20, 0.14, M.tunicDark), 0, 0.02, 0);
  add(chest, taperBox(0.30, 0.20, 0.36, 0.23, 0.30, M.tunic), 0, 0.22, 0);
  add(chest, bevelBox(0.24, 0.24, 0.03, M.leather, 0.008), 0, 0.22, 0.112);
  add(chest, bevelBox(0.045, 0.34, 0.02, M.leatherDark, 0.005), 0, 0.23, 0.132, 0, 0, 0.62);
  add(chest, bevelBox(0.045, 0.34, 0.02, M.leatherLit, 0.005), 0, 0.23, 0.134, 0, 0, -0.62);
  add(chest, bevelBox(0.04, 0.04, 0.018, M.brass, 0.004), 0, 0.23, 0.15, 0, 0, Math.PI / 4);
  add(chest, bevelBox(0.36, 0.065, 0.25, M.leatherDark, 0.012), 0, 0.075, 0);
  add(chest, bevelBox(0.08, 0.065, 0.025, M.brass, 0.006), 0, 0.075, 0.128);
  add(chest, bevelBox(0.04, 0.03, 0.028, M.leatherDark, 0.003), 0, 0.075, 0.13);
  add(chest, bevelBox(0.07, 0.08, 0.05, M.leather, 0.01), -0.13, 0.05, 0.10);
  add(chest, bevelBox(0.20, 0.07, 0.18, M.hoodDark, 0.015), 0, 0.39, 0);
  // short mantle hanging behind
  const mantle = new THREE.Group();
  mantle.position.set(0, 0.38, -0.10);
  mantle.rotation.x = 0.10;
  chest.add(mantle);
  add(mantle, bevelShape([[-0.21, 0], [0.21, 0], [0.24, -0.40], [0.12, -0.36], [0.02, -0.42], [-0.10, -0.36], [-0.24, -0.40]], 0.025, M.hoodDark, 0.006), 0, 0, 0);
  add(mantle, bevelBox(0.44, 0.035, 0.035, M.hood, 0.006), 0, -0.005, -0.004);
  // quiver slung on the back
  const quiver = new THREE.Group();
  quiver.position.set(-0.10, 0.22, -0.17);
  quiver.rotation.z = -0.35;
  chest.add(quiver);
  add(quiver, bevelBox(0.085, 0.34, 0.085, M.leather, 0.012), 0, 0, 0);
  add(quiver, bevelBox(0.095, 0.04, 0.095, M.leatherDark, 0.008), 0, 0.12, 0);
  add(quiver, bevelBox(0.095, 0.03, 0.095, M.brass, 0.006), 0, -0.15, 0);
  [[-0.022, 0], [0.022, 0.01], [0, -0.02]].forEach(([x, z], i) => {
    add(quiver, bevelBox(0.014, 0.16, 0.014, M.woodLit, 0.003), x, 0.24, z);
    add(quiver, bevelBox(0.03, 0.06, 0.012, i === 1 ? M.featherLit : M.feather, 0.003), x, 0.30, z);
  });

  // ------------------------------------------------------------------ HEAD
  const head = new THREE.Group();
  head.position.set(0, 0.88, 0.0);
  body.add(head);
  // hood: boxy shell around the head, open at the front
  add(head, bevelBox(0.37, 0.36, 0.34, M.hood, 0.035), 0, 0.17, -0.035);
  add(head, taperBox(0.36, 0.33, 0.22, 0.20, 0.10, M.hoodLit), 0, 0.39, -0.05);
  add(head, bevelBox(0.12, 0.10, 0.12, M.hood, 0.02), 0, 0.42, -0.15, -0.5, 0, 0);
  // face recessed inside the hood opening
  add(head, bevelBox(0.28, 0.27, 0.02, M.socket, 0.005), 0, 0.14, 0.128);
  add(head, bevelBox(0.25, 0.23, 0.03, M.skin, 0.01), 0, 0.13, 0.14);
  add(head, bevelBox(0.05, 0.045, 0.04, M.skinDark, 0.01), 0, 0.115, 0.165);
  add(head, bevelBox(0.08, 0.016, 0.012, M.skinDark, 0.004), 0, 0.06, 0.158);
  // hood rim framing the face, angled brow peak
  add(head, bevelBox(0.40, 0.06, 0.07, M.hoodLit, 0.012), 0, 0.315, 0.135, 0.25, 0, 0);
  [-1, 1].forEach((s) => add(head, bevelBox(0.055, 0.30, 0.07, M.hoodLit, 0.012), s * 0.165, 0.14, 0.13));
  add(head, bevelBox(0.36, 0.05, 0.06, M.hoodDark, 0.012), 0, -0.005, 0.10);
  // focused eyes + scowling brow
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.075, 0.045, 0.014, M.eye, 0.004), s * 0.062, 0.15, 0.16);
    add(head, bevelBox(0.03, 0.038, 0.012, M.pupil, 0.003), s * 0.055, 0.15, 0.168);
    add(head, bevelBox(0.095, 0.028, 0.025, M.brow, 0.005), s * 0.064, 0.192, 0.164, 0, 0, s * 0.30);
    const halo = glowSprite(0xffe2b0, 0.11, 0.35);
    halo.position.set(s * 0.062, 0.15, 0.185);
    head.add(halo);
  });

  // ------------------------------------------------------------------ ARMS
  const SH_RZ = 0.16;
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.215, 0.82, 0);
    pivot.rotation.z = side * SH_RZ;
    body.add(pivot);
    add(pivot, bevelBox(0.105, 0.18, 0.11, M.hood, 0.016), 0, -0.09, 0);
    add(pivot, bevelBox(0.115, 0.07, 0.12, M.leather, 0.012), 0, -0.20, 0);
    add(pivot, bevelBox(0.14, 0.07, 0.15, M.hoodDark, 0.016), side * 0.01, 0.0, 0, 0, 0, side * -0.15);
    const fore = new THREE.Group();
    fore.position.set(0, -0.21, 0);
    pivot.add(fore);
    add(fore, bevelBox(0.095, 0.15, 0.10, M.leather, 0.014), 0, -0.075, 0);
    add(fore, bevelBox(0.105, 0.025, 0.11, M.leatherDark, 0.005), 0, -0.03, 0);
    add(fore, bevelBox(0.03, 0.03, 0.012, M.brass, 0.003), 0, -0.075, 0.053);
    const hand = new THREE.Group();
    hand.position.set(0, -0.17, 0);
    fore.add(hand);
    return { pivot, fore, hand };
  }
  const R = makeArm(-1);
  const L = makeArm(1);
  const rightArm = R.pivot, leftArm = L.pivot;

  const RX = { l: -0.55, r: -0.25 };
  leftArm.rotation.x = RX.l;
  rightArm.rotation.x = RX.r;

  // --- left hand: recurve bow held upright in a closed fist
  const bow = new THREE.Group();
  L.hand.add(bow);
  uprightFrame(bow, [[0, 0, SH_RZ], [RX.l, 0, 0]]);
  bow.position.set(0, -0.02, 0.0);
  add(bow, bevelBox(0.05, 0.12, 0.05, M.woodDark, 0.008), 0, 0, 0);
  add(bow, bevelBox(0.056, 0.09, 0.045, M.leatherDark, 0.006), 0, 0, 0);
  // Continuous recurve bow: one solid bevelled silhouette (riser -> limbs -> recurved tips),
  // extruded across the bow width, with the bowstring tied directly to both limb tips.
  const bowProfile = [
    [-0.030, -0.470], [ 0.012, -0.440], [ 0.052, -0.385], [ 0.082, -0.315], [ 0.086, -0.240],
    [ 0.060, -0.165], [ 0.034, -0.095], [ 0.028, -0.060],
    [ 0.028,  0.060], [ 0.034,  0.095], [ 0.060,  0.165], [ 0.086,  0.240], [ 0.082,  0.315],
    [ 0.052,  0.385], [ 0.012,  0.440], [-0.030,  0.470],
    [-0.058,  0.452], [-0.020,  0.420], [ 0.020,  0.370], [ 0.048,  0.305], [ 0.050,  0.240],
    [ 0.026,  0.170], [ 0.000,  0.100], [-0.008,  0.060],
    [-0.008, -0.060], [ 0.000, -0.100], [ 0.026, -0.170], [ 0.050, -0.240], [ 0.048, -0.305],
    [ 0.020, -0.370], [-0.020, -0.420], [-0.058, -0.452],
  ];
  {
    const bowMesh = bevelShape(bowProfile, 0.036, M.wood, 0.005);
    bowMesh.rotation.y = -Math.PI / 2; // profile x -> bow depth z, extrusion -> bow width x
    bow.add(bowMesh);
  }
  // brass nock caps on the limb tips
  [1, -1].forEach((dir) => add(bow, bevelBox(0.042, 0.03, 0.034, M.brass, 0.004), 0, dir * 0.458, -0.044));
  const tipY = 0.458, strZ = -0.044;
  add(bow, bevelBox(0.008, tipY * 2, 0.008, M.string, 0.002), 0, 0, strZ);
  const arrow = new THREE.Group();
  bow.add(arrow);
  add(arrow, bevelBox(0.014, 0.014, 0.44, M.woodLit, 0.003), 0.032, 0.02, 0.17);
  add(arrow, cone(0.022, 0.06, M.steel, 4), 0.032, 0.02, 0.41, Math.PI / 2, 0, 0);
  [-1, 1].forEach((s) => add(arrow, bevelBox(0.006, 0.03, 0.05, s > 0 ? M.feather : M.featherLit, 0.002), 0.032, 0.02 + s * 0.012, -0.02));
  closedFist(bow, M.leatherDark, M.leather, M.leatherDark, 1.0);

  // --- right hand: short steel hunting dagger held upright in a closed fist
  const dagger = new THREE.Group();
  R.hand.add(dagger);
  uprightFrame(dagger);
  dagger.rotateX(Math.PI); // dagger blade was rendering downward; flip so it stands upright
  dagger.position.set(0, -0.02, 0);
  add(dagger, bevelBox(0.035, 0.11, 0.035, M.leatherDark, 0.006), 0, -0.01, 0);
  add(dagger, bevelBox(0.045, 0.03, 0.045, M.brass, 0.006), 0, -0.075, 0);
  add(dagger, bevelBox(0.13, 0.025, 0.04, M.brass, 0.005), 0, 0.06, 0);
  add(dagger, bevelShape([[-0.028, 0.07], [0.028, 0.07], [0.024, 0.27], [0, 0.33], [-0.024, 0.27]], 0.018, M.steel, 0.003), 0, 0, 0);
  add(dagger, bevelBox(0.008, 0.18, 0.022, M.iron, 0.002), 0, 0.17, 0);
  closedFist(dagger, M.leatherDark, M.leather, M.leatherDark, 1.0);

  return {
    name: 'Scout',
    role: 'Enemy Hero · Nimble Raider',
    hero: true,
    group: root,
    parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
    animate(state, t, dt) {
      if (state === 'walk' || state === 'patrol') {
        const w = Math.sin(t * 9.5);
        body.position.y = Math.abs(w) * 0.03;
        body.rotation.set(0.08, 0, w * 0.03);
        leftLeg.rotation.x = w * 0.6;
        rightLeg.rotation.x = -w * 0.6;
        leftArm.rotation.set(RX.l - w * 0.15, 0, 0);
        rightArm.rotation.set(RX.r + w * 0.35, 0, 0);
        head.rotation.set(-0.04, 0, 0);
        mantle.rotation.x = 0.10 + Math.abs(w) * 0.08;
      } else if (state === 'attack') {
        const cyc = (t * 1.2) % 1;
        const ease = (k) => k * k * (3 - 2 * k);
        let draw;
        if (cyc < 0.25) draw = 0;
        else if (cyc < 0.6) draw = ease((cyc - 0.25) / 0.35);
        else if (cyc < 0.68) draw = 1 - (cyc - 0.6) / 0.08;
        else draw = 0;
        const aim = cyc < 0.2 ? ease(cyc / 0.2) : cyc < 0.8 ? 1 : 1 - ease((cyc - 0.8) / 0.2);
        body.position.y = 0;
        body.rotation.set(0.04, -aim * 0.35, 0);
        leftArm.rotation.set(RX.l - aim * 0.95, 0, aim * 0.2);
        rightArm.rotation.set(RX.r - aim * 0.9 - draw * 0.35, -draw * 0.3, 0);
        leftLeg.rotation.x = aim * 0.15;
        rightLeg.rotation.x = -aim * 0.15;
        head.rotation.set(0, aim * 0.3, 0);
        arrow.position.z = -draw * 0.12;
      } else {
        const b = Math.sin(t * 2.4);
        body.position.y = b * 0.006 - 0.015;
        body.rotation.set(0.06, 0, 0);
        leftLeg.rotation.x = 0.08;
        rightLeg.rotation.x = -0.08;
        leftArm.rotation.set(RX.l + b * 0.03, 0, 0);
        rightArm.rotation.set(RX.r - b * 0.03, 0, 0);
        head.rotation.set(-0.02, Math.sin(t * 0.8) * 0.18, 0);
        mantle.rotation.x = 0.10 + b * 0.01;
        arrow.position.z = 0;
      }
    },
  };
}
