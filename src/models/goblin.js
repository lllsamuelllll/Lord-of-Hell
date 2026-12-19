import * as THREE from '../../vendor/three.module.min.js';
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js';

// Option 3 — Goblin, "Scrappy Dungeon Fighter".
// Clean, chunky, stylized low-poly sculpt with beveled forms (no micro-cube grid),
// matching the overall look of the concept sheet.
// Convention: character faces +Z. The character's RIGHT hand (cleaver) is at -X,
// which appears on the viewer's left, as in the concept art.
export function createModel(tier = 1) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const M = {
    skin: sculptMat(0x5d7136, SM.SKIN),
    skinLit: sculptMat(0x6c8242, SM.SKIN),
    skinDark: sculptMat(0x46572a, SM.SKIN),
    earIn: sculptMat(0x3a4722, SM.SKIN),
    socket: sculptMat(0x0f0b08, SM.SOCKET),
    mouth: sculptMat(0x170b0a, SM.SOCKET),
    glow: sculptMat(0xffb22a, SM.GLOW),
    fang: sculptMat(0xece2c6, SM.BONE),
    claw: sculptMat(0xd2c6a2, SM.BONE),
    vest: sculptMat(0x3a2b22, SM.LEATHER),
    vestLit: sculptMat(0x47352a, SM.LEATHER),
    vestDark: sculptMat(0x2a1e18, SM.LEATHER),
    strap: sculptMat(0x4e3a2a, SM.LEATHER),
    stitch: sculptMat(0x7a6244, SM.CLOTH),
    belt: sculptMat(0x211712, SM.LEATHER),
    brass: sculptMat(0xc39a4a, SM.BRASS),
    wrap: sculptMat(0x3a2b22, SM.LEATHER),
    wrapLit: sculptMat(0x4c392b, SM.LEATHER),
    steel: sculptMat(0x8a9199, SM.METAL),
    edge: sculptMat(0xd6dde3, SM.METAL),
    spine: sculptMat(0x3f444a, SM.DARK_METAL),
    iron: sculptMat(0x666d75, SM.METAL),
    hole: sculptMat(0x0c0a09, SM.SOCKET),
    wood: sculptMat(0x5a3b25, SM.WOOD),
    woodDark: sculptMat(0x3d2717, SM.WOOD),
  };

  // ------------------------------------------------------------------ LEGS
  function makeLeg(side) {
    const g = new THREE.Group();           // pivot at hip
    const cx = side * 0.13;
    g.position.set(cx, 0.36, 0);
    // shin
    add(g, taperBox(0.19, 0.19, 0.17, 0.17, 0.30, M.skin), 0, -0.17, 0);
    // leather shin wrap with a lighter strap
    add(g, bevelBox(0.205, 0.10, 0.205, M.wrap, 0.012), 0, -0.20, 0);
    add(g, bevelBox(0.212, 0.025, 0.212, M.wrapLit, 0.006), 0, -0.165, 0);
    // wide foot
    add(g, bevelBox(0.21, 0.075, 0.27, M.skin, 0.016), 0, -0.322, 0.035);
    // three toes + claws
    for (const tx of [-0.065, 0, 0.065]) {
      add(g, bevelBox(0.058, 0.055, 0.08, M.skinDark, 0.012), tx, -0.332, 0.19);
      add(g, cone(0.02, 0.05, M.claw, 4), tx, -0.335, 0.245, Math.PI / 2, 0, 0);
    }
    return g;
  }
  const leftLeg = makeLeg(1);    // character's left = +X
  const rightLeg = makeLeg(-1);
  body.add(leftLeg, rightLeg);

  // ----------------------------------------------------------------- TORSO
  const torso = new THREE.Group();
  body.add(torso);
  // hunched upper body
  const chest = new THREE.Group();
  chest.position.set(0, 0.36, 0);
  chest.rotation.x = 0.06;
  torso.add(chest);

  // skirt / lower tunic with jagged torn flaps
  add(chest, taperBox(0.46, 0.34, 0.42, 0.31, 0.16, M.vestDark), 0, -0.02, 0);
  const flapXs = [-0.19, -0.095, 0, 0.095, 0.19];
  flapXs.forEach((fx, i) => {
    const len = i % 2 === 0 ? 0.11 : 0.075;
    add(chest, bevelShape([[-0.042, 0], [0.042, 0], [0.0, -len]], 0.025, M.vestDark, 0.005), fx, -0.085, 0.165);
  });
  add(chest, bevelShape([[-0.04, 0], [0.04, 0], [0.01, -0.09]], 0.025, M.vestDark, 0.005), -0.12, -0.085, -0.165, 0, Math.PI, 0);
  add(chest, bevelShape([[-0.04, 0], [0.04, 0], [-0.01, -0.1]], 0.025, M.vestDark, 0.005), 0.1, -0.085, -0.165, 0, Math.PI, 0);

  // main vest body
  add(chest, taperBox(0.42, 0.31, 0.50, 0.34, 0.36, M.vest), 0, 0.20, 0);
  // shoulder mantle
  add(chest, bevelBox(0.56, 0.10, 0.34, M.vestLit, 0.025), 0, 0.36, 0);
  // chest panel
  add(chest, bevelBox(0.26, 0.20, 0.02, M.vestLit, 0.006), 0, 0.22, 0.172);

  // diagonal leather chest strap (front) + continuation over shoulder/back
  add(chest, bevelBox(0.40, 0.055, 0.022, M.strap, 0.006), 0.0, 0.22, 0.184, 0, 0, -0.72);
  for (let i = -3; i <= 3; i++) {
    const t = i / 3;
    add(chest, bevelBox(0.012, 0.05, 0.006, M.stitch, 0.002), t * 0.14, 0.22 + t * 0.12, 0.197, 0, 0, -0.72);
  }
  add(chest, bevelBox(0.06, 0.03, 0.36, M.strap, 0.006), -0.15, 0.415, 0);
  add(chest, bevelBox(0.055, 0.34, 0.022, M.strap, 0.006), -0.02, 0.21, -0.178, 0, 0, -0.72);

  // thick waist belt
  add(chest, bevelBox(0.47, 0.085, 0.36, M.belt, 0.014), 0, 0.045, 0);
  // brass rectangular buckle with dark centre
  add(chest, bevelBox(0.12, 0.085, 0.03, M.brass, 0.007), 0, 0.045, 0.19);
  add(chest, bevelBox(0.07, 0.042, 0.032, M.belt, 0.004), 0, 0.045, 0.192);
  add(chest, bevelBox(0.012, 0.05, 0.036, M.brass, 0.003), 0.0, 0.045, 0.194);
  // belt pouch on character's left hip (+X)
  add(chest, bevelBox(0.09, 0.10, 0.07, M.vestLit, 0.012), 0.235, 0.02, 0.06);

  // neck
  add(chest, bevelBox(0.17, 0.08, 0.16, M.skinDark, 0.015), 0, 0.43, 0.01);

  // ------------------------------------------------------------------ HEAD
  const head = new THREE.Group();
  head.position.set(0, 0.80, 0.03);
  head.rotation.x = 0.08; // slightly angled forward
  body.add(head);

  // chunky beveled skull, slightly wider at the top
  add(head, taperBox(0.42, 0.38, 0.48, 0.42, 0.40, M.skin), 0, 0.20, 0);
  // crown cap
  add(head, bevelBox(0.40, 0.06, 0.35, M.skinLit, 0.02), 0, 0.41, -0.005);
  // jaw block
  add(head, taperBox(0.36, 0.34, 0.42, 0.38, 0.10, M.skinDark), 0, 0.03, 0.005);

  const F = 0.205; // approx front face z at mid head
  // bold overhanging brow ridge
  add(head, bevelBox(0.46, 0.075, 0.10, M.skinDark, 0.016), 0, 0.315, F - 0.005, 0.12, 0, 0);
  add(head, bevelBox(0.05, 0.06, 0.06, M.skinDark, 0.01), 0, 0.30, F + 0.035); // furrowed centre

  // recessed dark eye sockets + large glowing amber eyes
  for (const s of [-1, 1]) {
    add(head, bevelBox(0.15, 0.115, 0.03, M.socket, 0.006), s * 0.115, 0.235, F + 0.004);
    add(head, bevelBox(0.09, 0.075, 0.03, M.glow, 0.006), s * 0.115, 0.232, F + 0.018);
    // heavy upper lid / brow shadow
    add(head, bevelBox(0.16, 0.03, 0.05, M.skinDark, 0.006), s * 0.12, 0.292, F + 0.02, 0, 0, s * 0.12);
    // cheek furrow
    add(head, bevelBox(0.07, 0.09, 0.025, M.skinDark, 0.006), s * 0.175, 0.13, F - 0.005, 0, 0, s * 0.2);
  }

  // sculpted hooked nose
  add(head, taperBox(0.07, 0.06, 0.10, 0.08, 0.13, M.skin), 0, 0.19, F + 0.035, -0.25, 0, 0);
  add(head, bevelBox(0.105, 0.065, 0.09, M.skin, 0.016), 0, 0.115, F + 0.075, 0.25, 0, 0); // hooked bulb
  add(head, bevelBox(0.03, 0.025, 0.02, M.earIn, 0.004), -0.035, 0.10, F + 0.12);
  add(head, bevelBox(0.03, 0.025, 0.02, M.earIn, 0.004), 0.035, 0.10, F + 0.12);

  // wide scowling mouth
  add(head, bevelShape([[-0.15, 0.02], [-0.11, -0.012], [0.11, -0.012], [0.15, 0.02], [0.12, 0.035], [-0.12, 0.035]], 0.02, M.mouth, 0.004), 0, 0.065, F + 0.004);
  // two crisp ivory lower fangs
  for (const s of [-1, 1]) {
    add(head, cone(0.02, 0.065, M.fang, 4), s * 0.075, 0.078, F + 0.022, 0, Math.PI / 4, 0);
  }
  // chin
  add(head, bevelBox(0.20, 0.045, 0.06, M.skin, 0.012), 0, 0.012, F - 0.02);

  // swept-back pointed ears: long tapered blades pointing OUTWARD and slightly back
  function ear(s) {
    const e = new THREE.Group();
    e.position.set(s * 0.21, 0.26, -0.02);
    // outline drawn pointing outward (+X for s=+1, -X for s=-1), no mirroring scale
    const outline = [[0, -0.08], [0.12, -0.06], [0.25, -0.025], [0.36, 0.03], [0.25, 0.06], [0.11, 0.08], [0, 0.085]]
      .map(([x, y]) => [s * x, y]);
    e.add(bevelShape(outline, 0.05, M.skin, 0.012));
    const innerPts = [[0.035, -0.045], [0.13, -0.032], [0.25, 0.004], [0.13, 0.042], [0.035, 0.048]].map(([x, y]) => [s * x, y]);
    const inner = bevelShape(innerPts, 0.012, M.earIn, 0.003);
    inner.position.z = 0.026;
    inner.castShadow = false;
    e.add(inner);
    e.rotation.z = s * 0.2;        // slight upward tilt toward the tip
    e.rotation.y = -s * 0.38;      // sweep backward
    head.add(e);
  }
  ear(-1);
  ear(1);

  // ------------------------------------------------------- ARMS & WEAPONS
  function makeArm(side) {
    // side = -1: character's right (cleaver), side = +1: character's left (dagger)
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.27, 0.70, 0.0);
    pivot.rotation.z = side * 0.28;   // angled outward
    pivot.rotation.x = -0.25;         // ready stance, hands forward
    body.add(pivot);

    // upper arm
    add(pivot, taperBox(0.15, 0.15, 0.18, 0.18, 0.22, M.skin), 0, -0.10, 0);
    // shoulder cap
    add(pivot, bevelBox(0.19, 0.09, 0.19, M.skinDark, 0.02), side * 0.005, 0.0, 0);
    // forearm
    add(pivot, taperBox(0.14, 0.14, 0.15, 0.15, 0.18, M.skin), 0, -0.28, 0.0);
    // wrapped bracer
    add(pivot, bevelBox(0.165, 0.14, 0.165, M.wrap, 0.014), 0, -0.28, 0);
    add(pivot, bevelBox(0.172, 0.025, 0.172, M.wrapLit, 0.006), 0, -0.225, 0);
    add(pivot, bevelBox(0.172, 0.025, 0.172, M.wrapLit, 0.006), 0, -0.335, 0);
    // chunky hand
    add(pivot, bevelBox(0.15, 0.12, 0.15, M.skin, 0.022), 0, -0.41, 0.01);
    for (const kx of [-0.045, 0, 0.045]) add(pivot, bevelBox(0.03, 0.03, 0.03, M.skinDark, 0.006), kx, -0.43, 0.085);
    return pivot;
  }
  const rightArm = makeArm(-1);
  const leftArm = makeArm(1);

  // --- butcher cleaver in the right hand (-X): broad blade in the XY plane, held out to the side
  {
    const w = new THREE.Group();
    w.position.set(0, -0.43, 0.02);
    w.rotation.x = 0.25;            // counter the arm's forward tilt
    w.rotation.z = 0.28;            // counter the arm's outward tilt
    rightArm.add(w);
    // grip + pommel, angled down-outward
    const tilt = 0.55;              // blade droops toward the outside
    add(w, bevelBox(0.15, 0.045, 0.045, M.wood, 0.008), -0.06, -0.035, 0, 0, 0, -tilt);
    add(w, bevelBox(0.025, 0.055, 0.055, M.woodDark, 0.006), 0.02, 0.012, 0, 0, 0, -tilt);
    // blade outline: extends along -X from the hand, rectangular cleaver, clipped outer-top corner
    const outline = [
      [0.0, -0.12], [-0.36, -0.19], [-0.40, -0.16], [-0.40, 0.09], [-0.34, 0.14], [0.0, 0.12],
    ];
    const hole = [];
    const hx = -0.335, hy = -0.02, r = 0.022;
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; hole.push([hx + Math.cos(a) * r, hy + Math.sin(a) * r]); }
    const bladeG = new THREE.Group();
    bladeG.position.set(-0.12, -0.07, 0);
    bladeG.rotation.z = -tilt;
    w.add(bladeG);
    bladeG.add(bevelShape(outline, 0.03, M.steel, 0.006, [hole]));
    bladeG.add(bevelShape([[0.0, -0.12], [-0.36, -0.19], [-0.40, -0.16], [-0.395, -0.14], [-0.36, -0.162], [0.0, -0.095]], 0.036, M.edge, 0.004));
    bladeG.add(bevelShape([[0.0, 0.095], [-0.34, 0.112], [-0.40, 0.065], [-0.40, 0.09], [-0.34, 0.14], [0.0, 0.12]], 0.036, M.spine, 0.004));
    for (const sz of [-1, 1]) add(bladeG, bevelBox(0.034, 0.034, 0.004, M.hole, 0.001), hx, hy, sz * 0.0175);
  }

  // --- jagged iron dagger in the left hand (+X), angled down and outward
  {
    const w = new THREE.Group();
    w.position.set(0, -0.43, 0.02);
    w.rotation.x = 0.25;
    w.rotation.z = -0.28;
    leftArm.add(w);
    const tilt = 0.45;
    add(w, bevelBox(0.04, 0.12, 0.04, M.woodDark, 0.007), -0.025, 0.05, 0, 0, 0, -tilt);   // grip
    add(w, bevelBox(0.05, 0.028, 0.05, M.spine, 0.006), -0.05, 0.105, 0);               // pommel
    add(w, bevelBox(0.035, 0.15, 0.045, M.spine, 0.006), 0.03, -0.015, 0, 0, 0, -tilt);  // crossguard
    const outline = [
      [0, 0.03], [0, -0.03], [0.08, -0.032], [0.10, -0.02], [0.13, -0.028],
      [0.16, -0.014], [0.19, -0.02], [0.31, 0.0], [0.2, 0.022], [0.1, 0.032],
    ];
    const bladeG = new THREE.Group();
    bladeG.position.set(0.04, -0.02, 0);
    bladeG.rotation.z = -tilt;
    w.add(bladeG);
    bladeG.add(bevelShape(outline, 0.02, M.iron, 0.004));
    bladeG.add(bevelShape([[0.19, -0.02], [0.31, 0.0], [0.2, 0.022], [0.19, 0.008]], 0.024, M.edge, 0.003));
  }

  return {
    name: 'Goblin',
    role: 'Lv 1 Candidate #3',
    group: root,
    parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
    animate(state, t, dt) {
      const armOut = 0.28;
      if (state === 'walk') {
        const w = Math.sin(t * 9.5);
        body.position.y = Math.abs(w) * 0.035;
        body.rotation.set(0.08, 0, w * 0.04);
        leftLeg.rotation.x = w * 0.55;
        rightLeg.rotation.x = -w * 0.55;
        leftArm.rotation.x = -0.25 - w * 0.4;
        rightArm.rotation.x = -0.25 + w * 0.4;
        leftArm.rotation.z = armOut;
        rightArm.rotation.z = -armOut;
        head.rotation.set(0.08, 0, 0);
      } else if (state === 'attack') {
        const cyc = (t * 2.0) % 1;
        const swing = cyc < 0.35 ? -(cyc / 0.35) * 1.7 : -1.7 + ((cyc - 0.35) / 0.65) * 2.3;
        body.rotation.set(cyc > 0.35 && cyc < 0.6 ? 0.16 : 0.03, swing * 0.16, 0);
        body.position.y = 0;
        rightArm.rotation.x = -0.25 + swing;
        leftArm.rotation.x = -0.45 - swing * 0.3;
        head.rotation.set(0.1, -swing * 0.1, 0);
        leftLeg.rotation.x = 0.1;
        rightLeg.rotation.x = -0.1;
      } else {
        const b = Math.sin(t * 3.2);
        body.position.y = b * 0.01;
        body.rotation.set(0.02, 0, 0);
        rightArm.rotation.x = -0.25 + b * 0.05;
        leftArm.rotation.x = -0.25 - b * 0.05;
        rightArm.rotation.z = -armOut + b * 0.02;
        leftArm.rotation.z = armOut - b * 0.02;
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        head.rotation.set(0.08, Math.sin(t * 1.8) * 0.14, 0);
      }
    },
  };
}
