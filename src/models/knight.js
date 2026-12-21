import * as THREE from '../../vendor/three.module.min.js';
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=42';
import { glowSprite, uprightFrame, closedFist } from './hero-common.js?v=42';

// Enemy Hero — Knight: armored crusader, kite shield + upright broadsword.
// Convention: faces +Z, +Y up, feet at y = 0. Right hand (sword) at -X, shield (left hand) at +X.
export function createModel() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const M = {
    steel: sculptMat(0xc4ccd5, { ...SM.STEEL, metalness: 0.35, roughness: 0.32 }),
    steelLit: sculptMat(0xdde3ea, { ...SM.STEEL_EDGE, metalness: 0.45, roughness: 0.24 }),
    steelDark: sculptMat(0x7d8792, { ...SM.DARK_METAL, roughness: 0.4 }),
    iron: sculptMat(0x4c535b, SM.DARK_METAL),
    slit: sculptMat(0x060608, SM.SOCKET),
    glow: sculptMat(0x9fd0ff, { roughness: 0.3, emissive: 0x6fb8ff, emissiveIntensity: 2.2, grain: false }),
    blue: sculptMat(0x23408f, SM.CLOTH),
    blueLit: sculptMat(0x2f55b0, SM.CLOTH),
    blueDark: sculptMat(0x172a60, SM.CLOTH),
    gold: sculptMat(0xd9ad48, SM.BRASS),
    brass: sculptMat(0xb8903f, SM.BRASS),
    leather: sculptMat(0x4a3222, SM.LEATHER),
    leatherDark: sculptMat(0x332217, SM.LEATHER),
    mail: sculptMat(0x5c646d, { ...SM.DARK_METAL, roughness: 0.55 }),
  };

  // ------------------------------------------------------------------ LEGS
  function makeLeg(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.115, 0.48, 0);
    add(g, bevelBox(0.15, 0.20, 0.16, M.mail, 0.018), 0, -0.09, 0);             // mail thigh
    add(g, bevelBox(0.16, 0.22, 0.17, M.steel, 0.02), 0, -0.27, 0.005);         // greave
    add(g, bevelBox(0.17, 0.06, 0.18, M.steelLit, 0.012), 0, -0.17, 0.005);     // knee cop
    add(g, bevelBox(0.035, 0.035, 0.02, M.brass, 0.004), side * 0.06, -0.27, 0.09);
    add(g, bevelBox(0.035, 0.035, 0.02, M.brass, 0.004), -side * 0.06, -0.27, 0.09);
    add(g, bevelBox(0.17, 0.085, 0.26, M.steelDark, 0.016), 0, -0.437, 0.05);   // sabaton
    add(g, bevelBox(0.15, 0.05, 0.07, M.steel, 0.012), 0, -0.45, 0.16);
    return g;
  }
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftLeg, rightLeg);

  // ----------------------------------------------------------------- TORSO
  const chest = new THREE.Group();
  chest.position.set(0, 0.48, 0);
  body.add(chest);
  // faulds / skirt
  add(chest, taperBox(0.40, 0.27, 0.36, 0.25, 0.14, M.steelDark), 0, 0.0, 0);
  // cuirass
  add(chest, taperBox(0.36, 0.25, 0.44, 0.28, 0.34, M.steel), 0, 0.23, 0);
  add(chest, bevelBox(0.05, 0.32, 0.03, M.steelLit, 0.006), 0, 0.23, 0.145);   // central ridge
  // royal-blue tabard with gold trim and gold cross
  add(chest, bevelBox(0.20, 0.40, 0.02, M.blue, 0.005), 0, 0.16, 0.15);
  [-1, 1].forEach((s) => add(chest, bevelBox(0.022, 0.40, 0.024, M.gold, 0.004), s * 0.10, 0.16, 0.152));
  add(chest, bevelBox(0.222, 0.022, 0.024, M.gold, 0.004), 0, -0.035, 0.152);
  add(chest, bevelBox(0.04, 0.20, 0.012, M.gold, 0.003), 0, 0.19, 0.163);
  add(chest, bevelBox(0.13, 0.04, 0.012, M.gold, 0.003), 0, 0.24, 0.163);
  // belt
  add(chest, bevelBox(0.42, 0.06, 0.29, M.leather, 0.012), 0, 0.07, 0);
  add(chest, bevelBox(0.085, 0.065, 0.025, M.gold, 0.006), 0, 0.07, 0.15);
  // gorget
  add(chest, bevelBox(0.20, 0.06, 0.19, M.steelDark, 0.014), 0, 0.42, 0);
  // royal-blue cape
  const cape = new THREE.Group();
  cape.position.set(0, 0.41, -0.15);
  cape.rotation.x = 0.10;
  chest.add(cape);
  add(cape, bevelShape([[-0.23, 0], [0.23, 0], [0.28, -0.72], [0.14, -0.68], [0.02, -0.75], [-0.12, -0.68], [-0.28, -0.72]], 0.025, M.blue, 0.006), 0, 0, 0);
  add(cape, bevelBox(0.50, 0.04, 0.035, M.blueDark, 0.006), 0, -0.005, -0.004);
  add(cape, bevelBox(0.54, 0.025, 0.03, M.gold, 0.004), 0, -0.71, 0.002);

  // ------------------------------------------------------------------ HEAD
  const head = new THREE.Group();
  head.position.set(0, 0.92, 0.0);
  body.add(head);
  // beveled greathelm / barbute
  add(head, bevelBox(0.34, 0.34, 0.33, M.steel, 0.035), 0, 0.18, 0);
  add(head, taperBox(0.34, 0.33, 0.22, 0.20, 0.09, M.steelLit), 0, 0.39, -0.005);
  add(head, bevelBox(0.035, 0.40, 0.35, M.steelLit, 0.008), 0, 0.19, 0.0);       // central crest ridge
  // dark eye slit with faint determined glow
  add(head, bevelBox(0.29, 0.055, 0.02, M.slit, 0.004), 0, 0.22, 0.168);
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.08, 0.022, 0.012, M.glow, 0.003), s * 0.07, 0.22, 0.178);
    const halo = glowSprite(0x7fc0ff, 0.13, 0.4);
    halo.position.set(s * 0.07, 0.22, 0.20);
    head.add(halo);
  });
  // nasal bar + breath holes
  add(head, bevelBox(0.04, 0.16, 0.03, M.steelLit, 0.006), 0, 0.11, 0.172);
  [-1, 1].forEach((s) => { for (let i = 0; i < 3; i++) add(head, bevelBox(0.018, 0.018, 0.012, M.slit, 0.002), s * (0.06 + i * 0.035), 0.09 - i * 0.004, 0.168); });
  // brass brow band
  add(head, bevelBox(0.355, 0.035, 0.345, M.brass, 0.008), 0, 0.30, 0);

  // ------------------------------------------------------------------ ARMS
  const SH_RZ = 0.14;
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.255, 0.86, 0);
    pivot.rotation.z = side * SH_RZ;
    body.add(pivot);
    add(pivot, bevelBox(0.12, 0.18, 0.13, M.mail, 0.016), 0, -0.10, 0);
    // layered pauldron with brass rivets
    add(pivot, bevelBox(0.20, 0.09, 0.22, M.steelLit, 0.02), side * 0.02, 0.02, 0, 0, 0, side * -0.18);
    add(pivot, bevelBox(0.18, 0.06, 0.20, M.steel, 0.014), side * 0.03, -0.05, 0, 0, 0, side * -0.18);
    [[-0.05, 0.08], [0.06, 0.08], [0.0, -0.09]].forEach(([x, z]) => add(pivot, bevelBox(0.028, 0.028, 0.02, M.brass, 0.004), side * 0.02 + x, 0.045, z, 0, 0, side * -0.18));
    const fore = new THREE.Group();
    fore.position.set(0, -0.22, 0);
    pivot.add(fore);
    add(fore, bevelBox(0.115, 0.16, 0.12, M.steel, 0.014), 0, -0.08, 0);      // vambrace
    add(fore, bevelBox(0.125, 0.03, 0.13, M.steelLit, 0.006), 0, -0.02, 0);
    const hand = new THREE.Group();
    hand.position.set(0, -0.18, 0);
    fore.add(hand);
    return { pivot, fore, hand };
  }
  const R = makeArm(-1);
  const L = makeArm(1);
  const rightArm = R.pivot, leftArm = L.pivot;

  const RX = { l: -0.45, r: -0.30 };
  leftArm.rotation.x = RX.l;
  rightArm.rotation.x = RX.r;

  // --- right hand: broadsword held upright (~80 deg) in a closed armoured fist
  const sword = new THREE.Group();
  R.hand.add(sword);
  uprightFrame(sword, [[0, 0, -SH_RZ], [RX.r, 0, 0]]);
  sword.position.set(0, -0.02, 0);
  // ?v=42 world-space rule: uprightFrame() makes the grip's local axes = world axes, so a LOCAL
  // rotateX (multiplied onto the quaternion, never assignment which would wipe the frame) sets the
  // world blade direction directly: +0.14 rad leans the tip toward +Z -> ~82 deg up, ~8 deg forward.
  sword.rotateX(0.14);
  add(sword, bevelBox(0.038, 0.15, 0.038, M.leather, 0.006), 0, -0.03, 0);
  for (const gy of [-0.08, -0.03, 0.02]) add(sword, bevelBox(0.043, 0.012, 0.043, M.leatherDark, 0.002), 0, gy, 0);
  add(sword, bevelBox(0.055, 0.04, 0.055, M.gold, 0.008), 0, -0.12, 0);       // pommel
  add(sword, bevelBox(0.22, 0.035, 0.05, M.gold, 0.007), 0, 0.06, 0);         // gold crossguard
  [-1, 1].forEach((s) => add(sword, bevelBox(0.04, 0.045, 0.055, M.brass, 0.006), s * 0.11, 0.065, 0));
  const blade = new THREE.Group();
  sword.add(blade);
  const bL = 0.56, bW = 0.05;
  add(blade, bevelShape([[-bW, 0.08], [bW, 0.08], [bW * 0.95, 0.08 + bL * 0.82], [0, 0.08 + bL], [-bW * 0.95, 0.08 + bL * 0.82]], 0.022, M.steelLit, 0.004), 0, 0, 0);
  add(blade, bevelBox(0.014, bL * 0.72, 0.026, M.steelDark, 0.002), 0, 0.08 + bL * 0.38, 0);
  closedFist(sword, M.steelDark, M.steel, M.iron, 1.05);

  // --- left arm: kite shield
  {
    const s = new THREE.Group();
    s.position.set(0.0, -0.05, 0.12);
    s.rotation.y = -0.2;
    L.hand.add(s);
    const outline = [[-0.19, 0.22], [0.19, 0.22], [0.20, 0.02], [0.13, -0.18], [0, -0.33], [-0.13, -0.18], [-0.20, 0.02]];
    add(s, bevelShape(outline.map(([x, y]) => [x * 1.1, y * 1.08]), 0.035, M.steelLit, 0.006), 0, 0, 0);
    add(s, bevelShape(outline, 0.04, M.blue, 0.006), 0, 0, 0.004);
    // raised gold cross emblem
    add(s, bevelBox(0.05, 0.34, 0.018, M.gold, 0.004), 0, -0.02, 0.03);
    add(s, bevelBox(0.24, 0.05, 0.018, M.gold, 0.004), 0, 0.08, 0.03);
    [[-0.15, 0.17], [0.15, 0.17], [-0.16, 0.0], [0.16, 0.0], [0, -0.27]].forEach(([x, y]) => add(s, bevelBox(0.024, 0.024, 0.014, M.steelLit, 0.003), x, y, 0.026));
    // grip behind the shield, closed fist on the arm
    add(s, bevelBox(0.03, 0.14, 0.03, M.leather, 0.005), 0, 0.02, -0.04);
    const fist = new THREE.Group();
    fist.position.set(0, 0.02, -0.07);
    s.add(fist);
    add(fist, bevelBox(0.10, 0.11, 0.08, M.steelDark, 0.014), 0, 0, -0.02);
  }

  return {
    name: 'Knight',
    role: 'Enemy Hero · Armored Crusader',
    hero: true,
    group: root,
    parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
    animate(state, t, dt) {
      if (state === 'walk' || state === 'patrol') {
        const w = Math.sin(t * 6.5);
        body.position.y = Math.abs(w) * 0.025;
        body.rotation.set(0.03, 0, w * 0.035);
        leftLeg.rotation.x = w * 0.45;
        rightLeg.rotation.x = -w * 0.45;
        leftArm.rotation.set(RX.l, 0, 0);
        rightArm.rotation.set(RX.r + w * 0.18, 0, 0);
        head.rotation.set(0, 0, 0);
        cape.rotation.x = 0.10 + Math.abs(w) * 0.06;
      } else if (state === 'attack') {
        // shield brace + overhead sword cleave
        const cyc = (t * 1.3) % 1;
        const ease = (k) => k * k * (3 - 2 * k);
        let swing, lean;
        if (cyc < 0.38) { const k = ease(cyc / 0.38); swing = -0.1 - k * 2.5; lean = -k * 0.12; }
        else if (cyc < 0.52) { const k = (cyc - 0.38) / 0.14; swing = -2.6 + k * k * 3.9; lean = -0.12 + k * 0.40; }
        else if (cyc < 0.64) { swing = 1.3; lean = 0.28; }
        else { const k = ease((cyc - 0.64) / 0.36); swing = 1.3 - k * 1.4; lean = 0.28 - k * 0.28; }
        body.position.y = 0;
        body.rotation.set(lean, 0.1, 0);
        rightArm.rotation.set(RX.r + swing, 0, 0);
        leftArm.rotation.set(RX.l - 0.55 - lean * 0.4, 0, -0.15);
        leftLeg.rotation.x = 0.12;
        rightLeg.rotation.x = -0.12;
        head.rotation.set(lean * 0.4, 0, 0);
      } else {
        const b = Math.sin(t * 2.2);
        body.position.y = b * 0.006;
        body.rotation.set(0.01, 0, 0);
        rightArm.rotation.set(RX.r + b * 0.03, 0, 0);
        leftArm.rotation.set(RX.l - b * 0.03, 0, 0);
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        head.rotation.set(0, Math.sin(t * 1.1) * 0.10, 0);
        cape.rotation.x = 0.10 + b * 0.012;
      }
    },
  };
}
