import * as THREE from '../../vendor/three.module.min.js';
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js';

// Option 2 — Cave Lizard, "Agile Dungeon Reptile".
// Sculpted low-poly build at the same hero detail level as the locked-in Goblin.
// Convention: creature faces +Z, tail toward -Z, feet on y = 0.
export function createModel(tier = 1) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const M = {
    scale: sculptMat(0x3f4a48, SM.SKIN),
    scaleLit: sculptMat(0x525e5a, SM.SKIN),
    scaleDark: sculptMat(0x2c3533, SM.SKIN),
    scaleDeep: sculptMat(0x1f2625, SM.SKIN),
    plate: sculptMat(0x47534f, SM.SKIN),
    belly: sculptMat(0x9a8a5e, SM.SKIN),
    bellyLit: sculptMat(0xb3a272, SM.SKIN),
    bellyDark: sculptMat(0x756844, SM.SKIN),
    spine: sculptMat(0xa9a27e, SM.BONE),
    spineLit: sculptMat(0xc4bc95, SM.BONE),
    claw: sculptMat(0xd9cba4, SM.BONE),
    fang: sculptMat(0xe8dfc4, SM.BONE),
    mouth: sculptMat(0x1a0d0c, SM.SOCKET),
    socket: sculptMat(0x0c0a07, SM.SOCKET),
    glow: sculptMat(0xff9a1a, SM.GLOW),
    core: sculptMat(0xffeb7a, SM.GLOW_CORE),
    nostril: sculptMat(0x12100d, SM.SOCKET),
  };

  // ------------------------------------------------------------------ BODY
  const torso = new THREE.Group();
  body.add(torso);
  // muscular low-slung torso
  add(torso, taperBox(0.50, 0.86, 0.56, 0.80, 0.30, M.scale), 0, 0.40, -0.05);
  // rounded back
  add(torso, taperBox(0.54, 0.78, 0.40, 0.66, 0.10, M.scaleLit), 0, 0.585, -0.06);
  // segmented armored dorsal plates
  for (let i = 0; i < 6; i++) {
    const z = 0.30 - i * 0.13;
    const w = 0.46 - Math.abs(i - 2) * 0.025;
    add(torso, bevelBox(w, 0.045, 0.115, i % 2 ? M.plate : M.scaleLit, 0.012), 0, 0.625, z);
    [-1, 1].forEach((s) => add(torso, bevelBox(0.06, 0.035, 0.10, M.scaleDark, 0.008), s * (w / 2 + 0.02), 0.60, z, 0, 0, s * -0.4));
  }
  // flank scutes
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 5; i++) {
      add(torso, bevelBox(0.035, 0.09, 0.10, i % 2 ? M.scaleDark : M.plate, 0.008), s * 0.275, 0.43, 0.26 - i * 0.14, 0, 0, s * 0.1);
    }
  });
  // ribbed plated underbelly
  add(torso, bevelBox(0.40, 0.08, 0.74, M.belly, 0.018), 0, 0.245, -0.05);
  for (let i = 0; i < 7; i++) {
    add(torso, bevelBox(0.36 - Math.abs(i - 3) * 0.015, 0.025, 0.07, i % 2 ? M.bellyLit : M.belly, 0.006), 0, 0.205, 0.27 - i * 0.105);
  }
  // shoulder / hip masses
  [-1, 1].forEach((s) => {
    add(torso, bevelBox(0.16, 0.20, 0.24, M.scale, 0.03), s * 0.27, 0.40, 0.24);
    add(torso, bevelBox(0.18, 0.24, 0.26, M.scale, 0.03), s * 0.27, 0.40, -0.32);
  });

  // dorsal spines: neck -> back
  const spineZs = [0.36, 0.24, 0.12, 0.0, -0.12, -0.24, -0.36];
  spineZs.forEach((z, i) => {
    const h = 0.09 + (i === 2 || i === 3 ? 0.03 : 0) - Math.abs(i - 3) * 0.004;
    add(torso, bevelBox(0.055, h, 0.07, i % 2 ? M.spine : M.spineLit, 0.01), 0, 0.65 + h / 2, z, -0.15, 0, 0);
  });

  // ------------------------------------------------------------------ NECK + HEAD
  const neck = new THREE.Group();
  neck.position.set(0, 0.46, 0.36);
  body.add(neck);
  add(neck, taperBox(0.36, 0.22, 0.40, 0.24, 0.24, M.scale), 0, 0.02, 0.06, Math.PI / 2, 0, 0);
  // neck scutes
  for (let i = 0; i < 3; i++) add(neck, bevelBox(0.30 - i * 0.02, 0.04, 0.07, M.plate, 0.01), 0, 0.15, 0.0 + i * 0.08);

  const head = new THREE.Group();
  head.position.set(0, 0.08, 0.16);
  neck.add(head);

  // cranium
  add(head, taperBox(0.40, 0.36, 0.44, 0.34, 0.26, M.scale), 0, 0.10, 0.02);
  add(head, bevelBox(0.38, 0.05, 0.28, M.scaleLit, 0.014), 0, 0.245, 0.0);
  // head top scutes
  [-1, 1].forEach((s) => add(head, bevelBox(0.12, 0.03, 0.12, M.plate, 0.008), s * 0.10, 0.275, -0.04));
  add(head, bevelBox(0.10, 0.03, 0.12, M.plate, 0.008), 0, 0.275, 0.08);

  // long tapered snout
  add(head, taperBox(0.40, 0.10, 0.34, 0.34, 0.20, M.scale), 0, 0.06, 0.34, Math.PI / 2, 0, 0);
  add(head, bevelBox(0.32, 0.15, 0.14, M.scale, 0.03), 0, 0.055, 0.55);
  add(head, bevelBox(0.30, 0.035, 0.30, M.scaleLit, 0.01), 0, 0.14, 0.36);
  // snout ridge bumps
  [-1, 1].forEach((s) => add(head, bevelBox(0.06, 0.035, 0.08, M.plate, 0.008), s * 0.09, 0.16, 0.47));
  // nostrils
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.06, 0.04, 0.05, M.scaleLit, 0.01), s * 0.085, 0.13, 0.60);
    add(head, bevelBox(0.028, 0.018, 0.02, M.nostril, 0.003), s * 0.085, 0.135, 0.628);
  });

  // heavy brow ridges overhanging the eyes (eyes on the sides/front of the head)
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.07, 0.07, 0.20, M.scaleDark, 0.014), s * 0.215, 0.20, 0.10, 0, 0, s * -0.15);
    add(head, bevelBox(0.05, 0.15, 0.17, M.socket, 0.006), s * 0.212, 0.115, 0.10);
    // bright glowing amber eye with hot core
    add(head, bevelBox(0.035, 0.115, 0.105, M.glow, 0.006), s * 0.232, 0.115, 0.105);
    add(head, bevelBox(0.02, 0.05, 0.045, M.core, 0.003), s * 0.25, 0.12, 0.11);
    // cheek plate
    add(head, bevelBox(0.05, 0.08, 0.16, M.scaleLit, 0.012), s * 0.20, 0.02, 0.12);
  });

  // mouth line + interlocking fangs
  add(head, bevelBox(0.36, 0.018, 0.46, M.mouth, 0.004), 0, -0.03, 0.36);
  const fangZ = [0.22, 0.32, 0.42, 0.52, 0.60];
  fangZ.forEach((z, i) => {
    [-1, 1].forEach((s) => {
      const x = s * (0.175 - (z - 0.22) * 0.05);
      if (i % 2 === 0) add(head, cone(0.018, 0.055, M.fang, 4), x, -0.055, z, Math.PI, 0, 0);
      else add(head, cone(0.016, 0.05, M.fang, 4), x, -0.005, z);
    });
  });

  // layered lower jaw
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.04, 0.12);
  head.add(jaw);
  add(jaw, taperBox(0.36, 0.50, 0.30, 0.52, 0.07, M.belly), 0, -0.035, 0.24);
  add(jaw, bevelBox(0.30, 0.05, 0.12, M.bellyLit, 0.012), 0, -0.04, 0.50);
  // tan jaw side band (as in the concept)
  [-1, 1].forEach((s) => add(jaw, bevelBox(0.025, 0.045, 0.44, M.bellyLit, 0.006), s * 0.175, -0.02, 0.26));
  // throat ridges
  for (let i = 0; i < 3; i++) add(jaw, bevelBox(0.26 - i * 0.03, 0.018, 0.05, M.bellyDark, 0.004), 0, -0.075, 0.14 + i * 0.12);

  // ------------------------------------------------------------------ TAIL
  const tail = new THREE.Group();
  tail.position.set(0, 0.40, -0.44);
  body.add(tail);
  const tailSegs = [];
  let parent = tail;
  const segDefs = [
    { len: 0.22, w0: 0.34, w1: 0.28, h: 0.24, ry: 0.10, rx: 0.05 },
    { len: 0.20, w0: 0.28, w1: 0.22, h: 0.20, ry: 0.22, rx: 0.10 },
    { len: 0.18, w0: 0.22, w1: 0.16, h: 0.16, ry: 0.30, rx: 0.16 },
    { len: 0.16, w0: 0.16, w1: 0.10, h: 0.12, ry: 0.30, rx: 0.10 },
    { len: 0.12, w0: 0.10, w1: 0.04, h: 0.08, ry: 0.20, rx: -0.05 },
  ];
  segDefs.forEach((d, i) => {
    const seg = new THREE.Group();
    if (i > 0) seg.position.set(0, 0, -segDefs[i - 1].len);
    seg.rotation.y = d.ry;     // sweep to the side
    seg.rotation.x = -d.rx;    // curl upward
    parent.add(seg);
    add(seg, taperBox(d.w1, d.len, d.w0, d.len, d.h, i % 2 ? M.scale : M.scaleDark), 0, 0, -d.len / 2, -Math.PI / 2, 0, 0);
    // pale underside
    add(seg, bevelBox(d.w0 * 0.7, 0.03, d.len * 0.9, M.bellyDark, 0.006), 0, -d.h / 2, -d.len / 2);
    // tail spines
    if (i < 4) add(seg, bevelBox(0.045, 0.07 - i * 0.008, 0.06, i % 2 ? M.spineLit : M.spine, 0.008), 0, d.h / 2 + 0.03, -d.len / 2, -0.2, 0, 0);
    // segment scute
    add(seg, bevelBox(d.w0 * 0.8, 0.025, d.len * 0.5, M.plate, 0.006), 0, d.h / 2 - 0.005, -d.len / 2);
    tailSegs.push(seg);
    parent = seg;
  });

  // ------------------------------------------------------------------ LEGS
  function makeLeg(sx, front) {
    const g = new THREE.Group();
    const z = front ? 0.24 : -0.32;
    g.position.set(sx * 0.27, 0.40, z);
    g.rotation.z = sx * 0.35;           // splayed outward
    // upper leg muscle
    add(g, taperBox(0.15, 0.17, 0.19, 0.21, 0.20, M.scale), sx * 0.03, -0.09, 0);
    add(g, bevelBox(0.12, 0.10, 0.14, M.scaleLit, 0.02), sx * 0.06, -0.06, front ? 0.05 : -0.05);
    // elbow / knee scute
    add(g, bevelBox(0.13, 0.07, 0.13, M.plate, 0.014), sx * 0.06, -0.19, front ? -0.03 : 0.03);
    // lower leg
    const lower = new THREE.Group();
    lower.position.set(sx * 0.07, -0.19, 0);
    lower.rotation.z = -sx * 0.35;      // straighten down to the ground
    g.add(lower);
    add(lower, taperBox(0.14, 0.14, 0.12, 0.12, 0.16, M.scaleDark), 0, -0.08, 0);
    add(lower, bevelBox(0.10, 0.025, 0.11, M.plate, 0.006), 0, -0.05, front ? 0.065 : -0.065);
    // foot
    const footY = -0.40 + 0.19;        // g at 0.40, lower at -0.19 -> ground at local y -0.21
    add(lower, bevelBox(0.17, 0.06, 0.16, M.scale, 0.014), 0, footY + 0.03, 0.03);
    for (const tx of [-0.055, 0, 0.055]) {
      add(lower, bevelBox(0.046, 0.045, 0.08, M.scaleDark, 0.01), tx, footY + 0.022, 0.13);
      add(lower, cone(0.018, 0.06, M.claw, 4), tx, footY + 0.018, 0.19, Math.PI / 2 + 0.3, 0, 0);
    }
    return g;
  }
  const fl = makeLeg(-1, true);
  const fr = makeLeg(1, true);
  const bl = makeLeg(-1, false);
  const br = makeLeg(1, false);
  body.add(fl, fr, bl, br);

  return {
    name: 'Cave Lizard',
    role: 'Lv 1 Candidate #2',
    group: root,
    parts: { body, head, jaw, tail, fl, fr, bl, br },
    animate(state, t, dt) {
      const sway = (amp, speed, tt) => tailSegs.forEach((s, i) => { s.rotation.y = segDefs[i].ry + Math.sin(tt * speed - i * 0.6) * amp; });
      if (state === 'walk') {
        const w = Math.sin(t * 10);
        fl.rotation.x = w * 0.5;
        br.rotation.x = w * 0.5;
        fr.rotation.x = -w * 0.5;
        bl.rotation.x = -w * 0.5;
        body.position.y = Math.abs(w) * 0.025;
        body.rotation.z = w * 0.04;
        neck.rotation.y = -w * 0.08;
        jaw.rotation.x = 0;
        sway(0.18, 10, t);
      } else if (state === 'attack') {
        const cyc = (t * 1.6) % 1;
        const lunge = cyc < 0.3 ? cyc / 0.3 : cyc < 0.5 ? 1 : Math.max(0, 1 - (cyc - 0.5) / 0.5);
        const open = cyc < 0.3 ? cyc / 0.3 : cyc < 0.45 ? 1 : Math.max(0, 1 - (cyc - 0.45) / 0.12);
        body.position.z = lunge * 0.22;
        body.position.y = 0;
        neck.rotation.x = -lunge * 0.15;
        jaw.rotation.x = open * 0.55;
        head.rotation.x = -open * 0.2;
        sway(0.2, 8, t);
      } else {
        const b = Math.sin(t * 2.6);
        body.position.set(0, b * 0.008, 0);
        body.rotation.z = 0;
        fl.rotation.x = fr.rotation.x = bl.rotation.x = br.rotation.x = 0;
        neck.rotation.set(b * 0.02, Math.sin(t * 1.7) * 0.12, 0);
        head.rotation.x = 0;
        jaw.rotation.x = Math.max(0, Math.sin(t * 1.3)) * 0.06;
        sway(0.12, 2.4, t);
      }
    },
  };
}
