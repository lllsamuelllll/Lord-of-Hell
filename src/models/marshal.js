import * as THREE from '../../vendor/three.module.min.js';
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=12';
import { glowSprite, uprightFrame, closedFist } from './hero-common.js?v=12';

// Enemy Hero — Marshal: towering boss commander, dark steel + gold, two-handed warhammer.
// Convention: faces +Z, +Y up, feet at y = 0. Right hand at -X, left hand at +X.
export function createModel() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const M = {
    dark: sculptMat(0x4a4f5a, { ...SM.DARK_METAL, roughness: 0.38, metalness: 0.45 }),
    darkLit: sculptMat(0x666c79, { ...SM.DARK_METAL, roughness: 0.34, metalness: 0.45 }),
    darkDeep: sculptMat(0x2e3138, { ...SM.DARK_METAL, roughness: 0.45 }),
    steel: sculptMat(0xb8c0c9, { ...SM.STEEL, metalness: 0.35, roughness: 0.32 }),
    gold: sculptMat(0xdcb04a, SM.BRASS),
    goldLit: sculptMat(0xf0cc6a, { ...SM.BRASS, roughness: 0.24 }),
    goldDark: sculptMat(0x9a7428, SM.BRASS),
    slit: sculptMat(0x060608, SM.SOCKET),
    eyeGlow: sculptMat(0xffd36a, { roughness: 0.3, emissive: 0xffc040, emissiveIntensity: 2.6, grain: false }),
    emblem: sculptMat(0xffd870, { roughness: 0.3, metalness: 0.2, emissive: 0xffb830, emissiveIntensity: 1.8, grain: false }),
    crimson: sculptMat(0x8e1622, { ...SM.CLOTH, roughness: 0.8 }),
    crimsonLit: sculptMat(0xa8202e, { ...SM.CLOTH, roughness: 0.8 }),
    crimsonDark: sculptMat(0x5c0d16, SM.CLOTH),
    leather: sculptMat(0x3a2418, SM.LEATHER),
  };

  // ------------------------------------------------------------------ LEGS
  function makeLeg(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.14, 0.56, 0);
    add(g, bevelBox(0.18, 0.22, 0.19, M.darkDeep, 0.02), 0, -0.10, 0);
    add(g, bevelBox(0.19, 0.26, 0.20, M.dark, 0.022), 0, -0.31, 0.005);
    add(g, bevelBox(0.20, 0.07, 0.21, M.gold, 0.014), 0, -0.20, 0.005);       // gold knee band
    add(g, bevelBox(0.20, 0.03, 0.21, M.goldDark, 0.006), 0, -0.40, 0.005);
    add(g, bevelBox(0.20, 0.10, 0.30, M.darkDeep, 0.018), 0, -0.51, 0.055);
    add(g, bevelBox(0.18, 0.06, 0.08, M.gold, 0.012), 0, -0.525, 0.185);
    return g;
  }
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftLeg, rightLeg);

  // ----------------------------------------------------------------- TORSO
  const chest = new THREE.Group();
  chest.position.set(0, 0.56, 0);
  body.add(chest);
  add(chest, taperBox(0.48, 0.32, 0.44, 0.30, 0.16, M.darkDeep), 0, 0.0, 0);   // faulds
  add(chest, bevelBox(0.30, 0.20, 0.02, M.crimson, 0.005), 0, -0.02, 0.165);   // crimson fauld tab
  add(chest, bevelBox(0.31, 0.022, 0.024, M.gold, 0.004), 0, -0.115, 0.166);
  add(chest, taperBox(0.44, 0.30, 0.52, 0.34, 0.40, M.dark), 0, 0.27, 0);      // breastplate
  add(chest, bevelBox(0.53, 0.035, 0.35, M.gold, 0.008), 0, 0.455, 0);         // gold collar trim
  // glowing holy-gold chest emblem (sun cross)
  add(chest, bevelBox(0.06, 0.20, 0.02, M.emblem, 0.004), 0, 0.29, 0.178);
  add(chest, bevelBox(0.18, 0.06, 0.02, M.emblem, 0.004), 0, 0.32, 0.178);
  add(chest, bevelBox(0.08, 0.08, 0.022, M.goldLit, 0.004), 0, 0.32, 0.18, 0, 0, Math.PI / 4);
  {
    const halo = glowSprite(0xffc850, 0.42, 0.45);
    halo.position.set(0, 0.31, 0.22);
    chest.add(halo);
  }
  // gold belt
  add(chest, bevelBox(0.50, 0.065, 0.34, M.goldDark, 0.012), 0, 0.08, 0);
  add(chest, bevelBox(0.10, 0.075, 0.03, M.goldLit, 0.006), 0, 0.08, 0.172);
  // gorget
  add(chest, bevelBox(0.24, 0.07, 0.22, M.darkDeep, 0.014), 0, 0.50, 0);
  // flowing crimson cloak with gold hem
  const cape = new THREE.Group();
  cape.position.set(0, 0.49, -0.18);
  cape.rotation.x = 0.10;
  chest.add(cape);
  add(cape, bevelShape([[-0.28, 0], [0.28, 0], [0.36, -0.92], [0.18, -0.87], [0.03, -0.95], [-0.15, -0.87], [-0.36, -0.92]], 0.03, M.crimson, 0.006), 0, 0, 0);
  add(cape, bevelBox(0.62, 0.045, 0.04, M.crimsonDark, 0.006), 0, -0.005, -0.004);
  add(cape, bevelShape([[-0.36, -0.86], [0.36, -0.86], [0.365, -0.93], [-0.365, -0.93]], 0.034, M.gold, 0.004), 0, 0, 0);
  [-1, 1].forEach((s) => add(cape, bevelBox(0.05, 0.80, 0.012, M.crimsonLit, 0.003), s * 0.14, -0.42, -0.017));

  // ------------------------------------------------------------------ HEAD
  const head = new THREE.Group();
  head.position.set(0, 1.08, 0.0);
  body.add(head);
  add(head, bevelBox(0.37, 0.36, 0.36, M.dark, 0.035), 0, 0.19, 0);
  add(head, taperBox(0.37, 0.36, 0.24, 0.22, 0.09, M.darkLit), 0, 0.41, -0.005);
  add(head, bevelBox(0.38, 0.04, 0.37, M.gold, 0.008), 0, 0.33, 0);            // gold brow band
  add(head, bevelBox(0.31, 0.055, 0.02, M.slit, 0.004), 0, 0.23, 0.183);
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.085, 0.024, 0.012, M.eyeGlow, 0.003), s * 0.075, 0.23, 0.193);
    const halo = glowSprite(0xffc850, 0.15, 0.45);
    halo.position.set(s * 0.075, 0.23, 0.215);
    head.add(halo);
  });
  add(head, bevelBox(0.045, 0.17, 0.03, M.gold, 0.006), 0, 0.12, 0.187);      // gold nasal
  [-1, 1].forEach((s) => { for (let i = 0; i < 3; i++) add(head, bevelBox(0.018, 0.018, 0.012, M.slit, 0.002), s * (0.065 + i * 0.038), 0.10, 0.182); });
  // gold crown band with points
  add(head, bevelBox(0.385, 0.05, 0.375, M.goldLit, 0.008), 0, 0.40, 0);
  [-0.13, 0, 0.13].forEach((x) => add(head, cone(0.028, 0.07, M.goldLit, 4), x, 0.455, 0.17));
  // crimson crest plume sweeping back
  const plume = new THREE.Group();
  plume.position.set(0, 0.45, -0.02);
  head.add(plume);
  add(plume, bevelBox(0.05, 0.10, 0.30, M.crimsonDark, 0.012), 0, 0.03, -0.08);
  add(plume, bevelBox(0.06, 0.09, 0.26, M.crimson, 0.012), 0, 0.09, -0.12, -0.25, 0, 0);
  add(plume, bevelBox(0.05, 0.07, 0.20, M.crimsonLit, 0.012), 0, 0.08, -0.26, -0.7, 0, 0);
  // gold wings on the helm sides
  [-1, 1].forEach((s) => {
    add(head, bevelShape([[0, -0.05], [0.16, 0.02], [0.20, 0.14], [0.12, 0.10], [0.13, 0.20], [0.05, 0.13], [0.03, 0.22], [0, 0.08]], 0.025, M.gold, 0.004), s * 0.18, 0.20, -0.02, 0, s * Math.PI / 2, 0);
  });

  // ------------------------------------------------------------------ ARMS
  const SH_RZ = 0.12;
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.31, 1.02, 0);
    pivot.rotation.z = side * SH_RZ;
    body.add(pivot);
    add(pivot, bevelBox(0.14, 0.20, 0.15, M.darkDeep, 0.018), 0, -0.11, 0);
    // massive gold-trimmed pauldrons with spikes
    add(pivot, bevelBox(0.25, 0.11, 0.27, M.dark, 0.022), side * 0.03, 0.03, 0, 0, 0, side * -0.2);
    add(pivot, bevelBox(0.26, 0.035, 0.28, M.gold, 0.008), side * 0.03, -0.03, 0, 0, 0, side * -0.2);
    add(pivot, bevelBox(0.22, 0.06, 0.24, M.darkLit, 0.014), side * 0.04, -0.08, 0, 0, 0, side * -0.2);
    add(pivot, cone(0.035, 0.13, M.goldLit, 4), side * 0.12, 0.10, 0, 0, 0, side * -0.7);
    add(pivot, cone(0.028, 0.10, M.goldLit, 4), side * 0.05, 0.12, -0.07, -0.3, 0, side * -0.2);
    const fore = new THREE.Group();
    fore.position.set(0, -0.25, 0);
    pivot.add(fore);
    add(fore, bevelBox(0.135, 0.18, 0.14, M.dark, 0.016), 0, -0.09, 0);
    add(fore, bevelBox(0.145, 0.035, 0.15, M.gold, 0.006), 0, -0.03, 0);
    const hand = new THREE.Group();
    hand.position.set(0, -0.20, 0);
    fore.add(hand);
    return { pivot, fore, hand };
  }
  const R = makeArm(-1);
  const L = makeArm(1);
  const rightArm = R.pivot, leftArm = L.pivot;

  // Two-handed ready pose: both arms angled inward/forward so the fists meet on a
  // vertical haft in front of the body.
  const RX = -0.75;
  const RZ_IN = 0.42;
  rightArm.rotation.set(RX, 0, RZ_IN - SH_RZ);
  leftArm.rotation.set(RX, 0, -RZ_IN + SH_RZ);

  // haft parented to the right hand, upright
  const hammer = new THREE.Group();
  R.hand.add(hammer);
  uprightFrame(hammer, [[RX, 0, RZ_IN - SH_RZ]]);
  // measure where the left hand is, and centre the haft between the two hands
  root.updateMatrixWorld(true);
  const rp = R.hand.getWorldPosition(new THREE.Vector3());
  const lp = L.hand.getWorldPosition(new THREE.Vector3());
  const mid = rp.clone().add(lp).multiplyScalar(0.5);
  hammer.position.copy(R.hand.worldToLocal(mid.clone()));
  // haft
  add(hammer, bevelBox(0.05, 1.05, 0.05, M.leather, 0.008), 0, 0.22, 0);
  for (let y = -0.22; y <= 0.62; y += 0.07) add(hammer, bevelBox(0.056, 0.014, 0.056, M.goldDark, 0.003), 0, y, 0);
  add(hammer, bevelBox(0.075, 0.06, 0.075, M.gold, 0.01), 0, -0.32, 0);       // pommel
  // head
  add(hammer, bevelBox(0.34, 0.20, 0.20, M.steel, 0.025), 0, 0.80, 0);
  [-1, 1].forEach((s) => {
    add(hammer, bevelBox(0.05, 0.23, 0.23, M.gold, 0.012), s * 0.17, 0.80, 0);
    add(hammer, bevelBox(0.03, 0.15, 0.15, M.darkLit, 0.008), s * 0.205, 0.80, 0);
  });
  add(hammer, bevelBox(0.10, 0.10, 0.215, M.goldLit, 0.008), 0, 0.80, 0, 0, 0, Math.PI / 4);
  add(hammer, cone(0.04, 0.12, M.goldLit, 4), 0, 0.95, 0);
  {
    const halo = glowSprite(0xffcc55, 0.62, 0.42);
    halo.position.set(0, 0.80, 0.0);
    hammer.add(halo);
  }
  // closed armoured fists on the haft: right hand lower, left hand higher
  const mkFist = (worldPos) => {
    const f = new THREE.Group();
    hammer.add(f);
    f.position.copy(hammer.worldToLocal(worldPos.clone()));
    f.position.x = 0; f.position.z = 0;
    closedFist(f, M.darkDeep, M.dark, M.darkDeep, 1.15);
    return f;
  };
  mkFist(rp);
  const lf = mkFist(lp);
  lf.rotation.y = Math.PI; // mirror the left fist so its palm sits behind the haft from the other side

 
  root.scale.setScalar(1.12);

  return {
    name: 'Marshal',
    role: 'Enemy Hero · Boss Commander',
    hero: true,
    group: root,
    parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
    animate(state, t, dt) {
      if (state === 'walk' || state === 'patrol') {
        const w = Math.sin(t * 5.2);
        body.position.y = Math.abs(w) * 0.03;
        body.rotation.set(0.03, 0, w * 0.03);
        leftLeg.rotation.x = w * 0.42;
        rightLeg.rotation.x = -w * 0.42;
        rightArm.rotation.set(RX + w * 0.06, 0, RZ_IN - SH_RZ);
        leftArm.rotation.set(RX - w * 0.06, 0, -RZ_IN + SH_RZ);
        head.rotation.set(0, 0, 0);
        cape.rotation.x = 0.10 + Math.abs(w) * 0.06;
      } else if (state === 'attack') {
        // mighty overhead smash: raise hammer over the head, slam down forward, recover
        const cyc = (t * 1.0) % 1;
        const ease = (k) => k * k * (3 - 2 * k);
        let swing, lean;
        if (cyc < 0.42) { const k = ease(cyc / 0.42); swing = -k * 2.6; lean = -k * 0.14; }
        else if (cyc < 0.56) { const k = (cyc - 0.42) / 0.14; swing = -2.6 + k * k * 3.9; lean = -0.14 + k * 0.46; }
        else if (cyc < 0.70) { swing = 1.3; lean = 0.32; }
        else { const k = ease((cyc - 0.70) / 0.30); swing = 1.3 - k * 1.3; lean = 0.32 - k * 0.32; }
        body.position.y = 0;
        body.rotation.set(lean, 0, 0);
        rightArm.rotation.set(RX + swing, 0, RZ_IN - SH_RZ);
        leftArm.rotation.set(RX + swing, 0, -RZ_IN + SH_RZ);
        leftLeg.rotation.x = 0.1;
        rightLeg.rotation.x = -0.1;
        head.rotation.set(lean * 0.3, 0, 0);
      } else {
        const b = Math.sin(t * 1.8);
        body.position.y = b * 0.006;
        body.rotation.set(0.0, 0, 0);
        rightArm.rotation.set(RX + b * 0.025, 0, RZ_IN - SH_RZ);
        leftArm.rotation.set(RX + b * 0.025, 0, -RZ_IN + SH_RZ);
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        head.rotation.set(0, Math.sin(t * 0.7) * 0.08, 0);
        cape.rotation.x = 0.10 + b * 0.012;
      }
    },
  };
}
