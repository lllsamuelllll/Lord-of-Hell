import * as THREE from '../../vendor/three.module.min.js';

// Soft additive glow halo (same PS2/PSP polish as the approved Skeleton).
let glowTexCache = null;
function glowSprite(color, size, opacity = 0.6) {
  if (!glowTexCache) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.3, 'rgba(255,190,90,0.45)');
    grad.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    glowTexCache = new THREE.CanvasTexture(c); glowTexCache.userData = { _shared: true };
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexCache, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity }));
  sp.scale.setScalar(size);
  return sp;
}
function halo(parent, color, size, opacity, x, y, z) {
  const h = glowSprite(color, size, opacity);
  h.position.set(x, y, z);
  parent.add(h);
  return h;
}
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=39';

// Option 2 — Cave Lizard, "Agile Dungeon Reptile". Hero sculpt pass.
// Compact, stocky, hunched quadruped with a chunky armored head, big slit-pupil
// amber eyes, layered slate armor, ridged tan belly, dorsal spine crest,
// thick clawed legs and a tail that curls up into a hook.
// Convention: creature faces +Z, tail toward -Z, feet on y = 0.
export function createModel(tier = 1) {
  tier = Math.max(1, Math.min(5, Math.round(tier) || 1));
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const M = {
    scale: sculptMat(0x3d4846, SM.SKIN),
    scaleLit: sculptMat(0x515d59, SM.SKIN),
    scaleDark: sculptMat(0x232b29, SM.SKIN),
    scaleDeep: sculptMat(0x1c2322, SM.SKIN),
    plate: sculptMat(0x3f4a46, { ...SM.SKIN, surface: 'leather', roughness: 0.8 }),
    plateLit: sculptMat(0x647069, { ...SM.SKIN, surface: 'leather', roughness: 0.74 }),
    belly: sculptMat(0x9c8b5c, SM.SKIN),
    bellyLit: sculptMat(0xc9b783, SM.SKIN),
    bellyDark: sculptMat(0x74663f, SM.SKIN),
    spine: sculptMat(0xa89f78, SM.BONE),
    spineLit: sculptMat(0xc6bd94, SM.BONE),
    claw: sculptMat(0xdccfa8, SM.BONE),
    fang: sculptMat(0xece3c8, SM.BONE),
    mouth: sculptMat(0x170b0a, SM.SOCKET),
    socket: sculptMat(0x0b0906, SM.SOCKET),
    pupil: sculptMat(0x120a04, SM.SOCKET),
    glow: sculptMat(0xff9618, SM.GLOW),
    core: sculptMat(0xffe870, SM.GLOW_CORE),
    nostril: sculptMat(0x100e0b, SM.SOCKET),
  };

  // ------------------------------------------------------------------ BODY
  const torso = new THREE.Group();
  body.add(torso);
  torso.rotation.x = -0.06; // shoulders slightly higher than hips

  // compact muscular core
  add(torso, taperBox(0.54, 0.70, 0.60, 0.66, 0.34, M.scale), 0, 0.42, -0.04);
  // arched upper back / shoulders
  add(torso, taperBox(0.58, 0.60, 0.46, 0.52, 0.12, M.scaleLit), 0, 0.63, 0.02);

  // overlapping layered armor plates along the back (front plates overlap rear ones)
  for (let i = 0; i < 6; i++) {
    const z = 0.26 - i * 0.105;
    const w = 0.50 - i * 0.02;
    const y = 0.665 - i * 0.008 + (i < 2 ? 0.015 : 0);
    add(torso, bevelBox(w, 0.05, 0.13, i % 2 ? M.plate : M.plateLit, 0.012), 0, y, z, 0.08, 0, 0);
  }
  // shoulder armor plates
  [-1, 1].forEach((s) => {
    add(torso, bevelBox(0.18, 0.16, 0.26, M.plate, 0.025), s * 0.27, 0.56, 0.18, 0, 0, s * -0.35);
    add(torso, bevelBox(0.14, 0.12, 0.20, M.plateLit, 0.02), s * 0.30, 0.50, 0.20, 0, 0, s * -0.45);
  });
  // flank scale rows (overlapping)
  [-1, 1].forEach((s) => {
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 5; i++) {
        const z = 0.24 - i * 0.115 + row * 0.05;
        add(torso, bevelBox(0.04, 0.085, 0.10, (i + row) % 2 ? M.scaleDark : M.plate, 0.008), s * 0.295, 0.47 - row * 0.09, z, 0.15, 0, s * 0.12);
      }
    }
    // hip armor
    add(torso, bevelBox(0.17, 0.18, 0.24, M.plate, 0.025), s * 0.28, 0.47, -0.27, 0, 0, s * -0.25);
    add(torso, bevelBox(0.12, 0.12, 0.18, M.plateLit, 0.02), s * 0.31, 0.42, -0.27, 0, 0, s * -0.3);
  });

  // tan segmented chest under the neck, visible between the front legs
  add(torso, bevelBox(0.36, 0.16, 0.20, M.belly, 0.025), 0, 0.33, 0.27, -0.25, 0, 0);
  for (let i = 0; i < 3; i++) add(torso, bevelBox(0.32 - i * 0.02, 0.03, 0.05, i % 2 ? M.bellyLit : M.belly, 0.006), 0, 0.38 - i * 0.055, 0.35 - i * 0.02, -0.25, 0, 0);
  // ridged underbelly
  add(torso, bevelBox(0.42, 0.09, 0.58, M.belly, 0.018), 0, 0.25, -0.06);
  for (let i = 0; i < 6; i++) {
    add(torso, bevelBox(0.38 - Math.abs(i - 2.5) * 0.02, 0.028, 0.065, i % 2 ? M.bellyLit : M.belly, 0.006), 0, 0.205, 0.20 - i * 0.095);
  }

  // dorsal spine crest: tallest over the shoulders
  const crest = [
    [0.30, 0.11], [0.20, 0.15], [0.10, 0.16], [0.0, 0.14], [-0.10, 0.12], [-0.20, 0.10], [-0.30, 0.085],
  ];
  crest.forEach(([z, h], i) => {
    add(torso, bevelShape([[-0.035, 0], [0.035, 0], [0.03, h * 0.6], [-0.005, h], [-0.035, h * 0.55]], 0.06, i % 2 ? M.spine : M.spineLit, 0.008), 0, 0.69 - Math.max(0, -z) * 0.05, z, 0, Math.PI / 2, 0);
  });

  // ------------------------------------------------------------------ NECK + HEAD
  const neck = new THREE.Group();
  neck.position.set(0, 0.52, 0.30);
  neck.rotation.x = -0.25; // raised neck
  body.add(neck);
  add(neck, taperBox(0.40, 0.26, 0.44, 0.28, 0.26, M.scale), 0, 0.04, 0.06, Math.PI / 2, 0, 0);
  // neck armor scutes
  for (let i = 0; i < 3; i++) add(neck, bevelBox(0.34 - i * 0.02, 0.045, 0.08, i % 2 ? M.plate : M.plateLit, 0.01), 0, 0.19, -0.02 + i * 0.085, -0.1, 0, 0);
  [-1, 1].forEach((s) => add(neck, bevelBox(0.05, 0.12, 0.18, M.plate, 0.012), s * 0.21, 0.06, 0.06));

  const head = new THREE.Group();
  head.position.set(0, 0.10, 0.14);
  head.rotation.x = 0.18;
  neck.add(head);

  // chunky tall cranium with stepped armor plates
  add(head, taperBox(0.46, 0.42, 0.50, 0.40, 0.34, M.scale), 0, 0.14, 0.0);
  add(head, taperBox(0.48, 0.38, 0.40, 0.32, 0.06, M.scaleLit), 0, 0.335, -0.01);
  add(head, bevelBox(0.30, 0.04, 0.24, M.plateLit, 0.012), 0, 0.38, -0.02);
  // sloped forehead plate
  add(head, bevelBox(0.42, 0.06, 0.20, M.plate, 0.014), 0, 0.30, 0.16, 0.35, 0, 0);
  // cranial side plates
  [-1, 1].forEach((s) => add(head, bevelBox(0.05, 0.20, 0.30, M.scaleDark, 0.012), s * 0.245, 0.16, -0.04));
  // crown scutes
  [-1, 1].forEach((s) => add(head, bevelBox(0.13, 0.035, 0.13, M.plate, 0.008), s * 0.11, 0.405, -0.06));

  // thick tapered snout
  add(head, taperBox(0.44, 0.30, 0.36, 0.24, 0.24, M.scale), 0, 0.07, 0.36);
  add(head, bevelBox(0.36, 0.05, 0.26, M.scaleLit, 0.012), 0, 0.205, 0.34, 0.12, 0, 0);
  // snout armor bumps
  [-1, 1].forEach((s) => add(head, bevelBox(0.08, 0.04, 0.09, M.plate, 0.01), s * 0.10, 0.225, 0.40));
  add(head, bevelBox(0.10, 0.04, 0.09, M.plateLit, 0.01), 0, 0.225, 0.30);
  // blunt nose tip
  add(head, bevelBox(0.34, 0.18, 0.08, M.scale, 0.025), 0, 0.06, 0.50);
  // nostrils
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.065, 0.045, 0.04, M.scaleLit, 0.01), s * 0.09, 0.15, 0.525);
    add(head, bevelBox(0.03, 0.02, 0.02, M.nostril, 0.003), s * 0.09, 0.155, 0.545);
  });

  // heavy brow ridges + deep angled sockets + big slit-pupil eyes
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.10, 0.09, 0.26, M.scaleDark, 0.016), s * 0.235, 0.275, 0.12, 0, 0, s * -0.25);
    add(head, bevelBox(0.06, 0.21, 0.20, M.socket, 0.008), s * 0.232, 0.16, 0.13, 0, s * -0.12, 0);
    // big tall glowing eye
    const eye = bevelBox(0.04, 0.17, 0.13, M.glow, 0.006);
    add(head, eye, s * 0.256, 0.16, 0.135, 0, s * -0.12, 0);
    // hot core
    add(head, bevelBox(0.02, 0.11, 0.075, M.core, 0.003), s * 0.272, 0.165, 0.138, 0, s * -0.12, 0);
    halo(head, tier >= 4 ? 0xffa028 : 0xffb43a, 0.2, 0.42, s * 0.30, 0.16, 0.14);
    // dark vertical slit pupil
    add(head, bevelBox(0.012, 0.13, 0.022, M.pupil, 0.002), s * 0.283, 0.162, 0.14, 0, s * -0.12, 0);
    // cheek armor
    add(head, bevelBox(0.06, 0.10, 0.22, M.scaleLit, 0.014), s * 0.225, 0.03, 0.12);
    add(head, bevelBox(0.04, 0.06, 0.10, M.plate, 0.01), s * 0.235, 0.0, 0.02);
  });

  // mouth line
  add(head, bevelBox(0.40, 0.02, 0.40, M.mouth, 0.004), 0, -0.055, 0.32);
  // crisp ivory fangs projecting down from the upper jaw
  [0.20, 0.28, 0.36, 0.44, 0.50].forEach((z, i) => {
    [-1, 1].forEach((s) => {
      const x = s * (0.19 - (z - 0.20) * 0.08);
      const h = i === 1 || i === 3 ? 0.075 : 0.055;
      add(head, cone(0.019, h, M.fang, 4), x, -0.06 - h / 2 + 0.01, z, Math.PI, 0, 0);
    });
  });

  // tan lower jaw sitting flush under the snout
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.065, 0.10);
  head.add(jaw);
  add(jaw, taperBox(0.40, 0.42, 0.34, 0.40, 0.075, M.belly), 0, -0.035, 0.19);
  add(jaw, bevelBox(0.32, 0.06, 0.07, M.bellyLit, 0.012), 0, -0.035, 0.41);
  [-1, 1].forEach((s) => add(jaw, bevelBox(0.028, 0.05, 0.40, M.bellyLit, 0.006), s * 0.19, -0.025, 0.23));
  // lower fangs pointing up
  [0.24, 0.32, 0.40].forEach((z) => [-1, 1].forEach((s) => add(jaw, cone(0.015, 0.045, M.fang, 4), s * (0.18 - (z - 0.24) * 0.08), 0.02, z)));
  // throat ridges
  for (let i = 0; i < 3; i++) add(jaw, bevelBox(0.28 - i * 0.03, 0.018, 0.05, M.bellyDark, 0.004), 0, -0.078, 0.12 + i * 0.11);

  // ------------------------------------------------------------------ TAIL (curls up into a hook)
  const tail = new THREE.Group();
  tail.position.set(0, 0.42, -0.36);
  body.add(tail);
  const tailSegs = [];
  const segDefs = [
    { len: 0.18, w0: 0.36, w1: 0.30, h: 0.26, ry: 0.06, rx: -0.10, spine: 0.08 },
    { len: 0.17, w0: 0.30, w1: 0.25, h: 0.22, ry: 0.10, rx: -0.30, spine: 0.075 },
    { len: 0.15, w0: 0.25, w1: 0.20, h: 0.18, ry: 0.12, rx: -0.55, spine: 0.07 },
    { len: 0.14, w0: 0.20, w1: 0.15, h: 0.15, ry: 0.10, rx: -0.75, spine: 0.06 },
    { len: 0.12, w0: 0.15, w1: 0.10, h: 0.11, ry: 0.06, rx: -0.80, spine: 0.05 },
    { len: 0.10, w0: 0.10, w1: 0.04, h: 0.07, ry: 0.02, rx: -0.70, spine: 0.0 },
  ];
  let parent = tail;
  segDefs.forEach((d, i) => {
    const seg = new THREE.Group();
    if (i > 0) seg.position.set(0, 0, -segDefs[i - 1].len);
    seg.rotation.y = d.ry;
    seg.rotation.x = d.rx;    // negative rx raises the segment: tail curls upward
    parent.add(seg);
    add(seg, taperBox(d.w1, d.len, d.w0, d.len, d.h, i % 2 ? M.scale : M.scaleDark), 0, 0, -d.len / 2, -Math.PI / 2, 0, 0);
    // top armor plate
    add(seg, bevelBox(d.w0 * 0.82, 0.03, d.len * 0.7, M.plate, 0.007), 0, d.h / 2 - 0.005, -d.len / 2);
    // tan-ochre underside
    add(seg, bevelBox(d.w0 * 0.7, 0.035, d.len * 0.9, i % 2 ? M.bellyDark : M.belly, 0.006), 0, -d.h / 2, -d.len / 2);
    // dorsal spine
    if (d.spine > 0) add(seg, bevelBox(0.045, d.spine, 0.06, i % 2 ? M.spineLit : M.spine, 0.008), 0, d.h / 2 + d.spine / 2, -d.len / 2, -0.25, 0, 0);
    tailSegs.push(seg);
    parent = seg;
  });

  // ------------------------------------------------------------------ LEGS
  function makeLeg(sx, front) {
    const g = new THREE.Group();
    const z = front ? 0.20 : -0.27;
    g.position.set(sx * 0.28, 0.42, z);
    g.rotation.z = sx * 0.30;
    // armored shoulder / hip plate
    add(g, bevelBox(0.22, 0.18, 0.24, M.plate, 0.03), sx * 0.02, -0.02, 0, 0, 0, sx * -0.2);
    // thick upper leg muscle
    add(g, taperBox(0.22, 0.24, 0.26, 0.28, 0.22, M.scale), sx * 0.03, -0.10, 0);
    add(g, bevelBox(0.14, 0.12, 0.16, M.scaleLit, 0.025), sx * 0.08, -0.07, front ? 0.06 : -0.06);
    // elbow / knee scute
    add(g, bevelBox(0.18, 0.08, 0.17, M.plate, 0.016), sx * 0.07, -0.21, front ? -0.03 : 0.03);
    const lower = new THREE.Group();
    lower.position.set(sx * 0.08, -0.21, 0);
    lower.rotation.z = -sx * 0.30;
    lower.rotation.x = front ? 0.12 : -0.12;
    g.add(lower);
    // thick forearm / shin
    add(lower, taperBox(0.20, 0.20, 0.17, 0.17, 0.17, M.scaleDark), 0, -0.085, 0);
    add(lower, bevelBox(0.13, 0.03, 0.12, M.plate, 0.007), 0, -0.06, front ? 0.09 : -0.09);
    add(lower, bevelBox(0.15, 0.025, 0.14, M.scaleLit, 0.006), 0, -0.13, 0);
    // broad foot planted at y = 0 -> lower origin: g.y 0.42 + (-0.21) = 0.21 above ground
    const footY = -0.21;
    add(lower, bevelBox(0.23, 0.07, 0.20, M.scale, 0.016), 0, footY + 0.035, 0.03);
    add(lower, bevelBox(0.20, 0.025, 0.10, M.scaleLit, 0.006), 0, footY + 0.075, 0.08);
    for (const tx of [-0.075, 0, 0.075]) {
      add(lower, bevelBox(0.062, 0.055, 0.10, M.scaleDark, 0.012), tx, footY + 0.028, 0.15);
      add(lower, bevelBox(0.05, 0.025, 0.03, M.scaleLit, 0.006), tx, footY + 0.06, 0.15);
      add(lower, cone(0.026, 0.085, M.claw, 4), tx, footY + 0.022, 0.225, Math.PI / 2 + 0.35, 0, 0);
    }
    // small rear toe claw on back feet
    if (!front) add(lower, cone(0.02, 0.06, M.claw, 4), sx * 0.11, footY + 0.025, -0.08, -Math.PI / 2, 0, 0);
    return g;
  }
  const fl = makeLeg(-1, true);
  const fr = makeLeg(1, true);
  const bl = makeLeg(-1, false);
  const br = makeLeg(1, false);
  body.add(fl, fr, bl, br);


  // ------------------------------------------------------------------ TIERS (Lv 2–5). Lv 1 is untouched.
  if (tier >= 2) {
    const bone = sculptMat(0xd8cfaa, SM.BONE);
    const boneLit = sculptMat(0xece4c4, SM.BONE);
    const iron = sculptMat(0x4c535a, SM.DARK_METAL);
    const ironLit = sculptMat(0x6b737b, SM.DARK_METAL);
    const obsidian = sculptMat(0x1d1c22, SM.DARK_METAL);
    const magma = sculptMat(0xff7a1a, { roughness: 0.3, metalness: 0.1, emissive: 0xff5a08, emissiveIntensity: 2.6, grain: false });
    const horn = sculptMat(0x2a2622, SM.BONE);

    // Lv 2: thicker bone-ivory dorsal crest + heavier dark brow ridges
    for (let i = 0; i < 7; i++) {
      const z = 0.36 - i * 0.12;
      add(torso, cone(0.06, 0.20, i % 2 ? bone : boneLit, 4), 0, 0.80 - Math.max(0, -z) * 0.05, z, -0.35, 0, 0);
    }
    [-1, 1].forEach((s) => add(head, bevelBox(0.11, 0.06, 0.27, sculptMat(0x232b29, SM.SKIN), 0.014), s * 0.235, 0.31, 0.12, 0, 0, s * -0.25));

    if (tier >= 3) {
      // slate-iron osteoderm plates along back/shoulders + longer fangs
      for (let i = 0; i < 5; i++) {
        const z = 0.24 - i * 0.11;
        [-1, 1].forEach((s) => add(torso, bevelBox(0.13, 0.05, 0.10, i % 2 ? iron : ironLit, 0.012), s * 0.15, 0.69 - i * 0.006, z, 0, 0, s * -0.25));
      }
      [-1, 1].forEach((s) => add(torso, bevelBox(0.16, 0.10, 0.22, iron, 0.02), s * 0.33, 0.55, 0.18, 0, 0, s * -0.35));
      for (let i = 0; i < 5; i += 2) { const z = 0.24 - i * 0.11; [-1, 1].forEach((s) => add(torso, bevelBox(0.018, 0.014, 0.018, sculptMat(0xc9a04e, SM.BRASS), 0.003), s * 0.15, 0.722 - i * 0.006, z)); }
      [0.24, 0.40].forEach((z) => [-1, 1].forEach((s) => add(head, cone(0.02, 0.08, boneLit, 4), s * 0.17, -0.10, z, Math.PI, 0, 0)));
    }
    if (tier >= 4) {
      // obsidian plates with molten magma seams, twin brow horns, tail barb
      for (let i = 0; i < 5; i++) {
        const z = 0.24 - i * 0.11;
        add(torso, bevelBox(0.16, 0.045, 0.10, obsidian, 0.01), 0, 0.715 - i * 0.006, z);
        [-1, 1].forEach((s) => add(torso, bevelBox(0.018, 0.02, 0.10, magma, 0.003), s * 0.085, 0.70 - i * 0.006, z));
      }
      [-1, 1].forEach((s) => add(head, cone(0.035, 0.16, horn, 5), s * 0.17, 0.42, -0.08, -0.5, 0, s * -0.35));
      // riveted iron-and-brass collar harness around the neck base
      add(neck, bevelBox(0.42, 0.05, 0.05, iron, 0.01), 0, 0.21, -0.07);
      [-1, 1].forEach((s) => add(neck, bevelBox(0.04, 0.15, 0.05, iron, 0.008), s * 0.215, 0.08, -0.05));
      const brass = sculptMat(0xc9a04e, SM.BRASS);
      [-1, 1].forEach((s) => add(neck, bevelBox(0.022, 0.022, 0.012, brass, 0.003), s * 0.12, 0.238, -0.07));
      add(neck, bevelBox(0.05, 0.04, 0.014, brass, 0.004), 0, 0.235, -0.066);
      const tip = tailSegs[tailSegs.length - 1];
      add(tip, bevelBox(0.16, 0.16, 0.16, obsidian, 0.03), 0, 0.02, -0.13);
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + Math.PI / 4;
        add(tip, cone(0.03, 0.11, boneLit, 4), Math.sin(a) * 0.09, 0.02 + Math.cos(a) * 0.09, -0.13, 0, 0, -a);
      }
      add(tip, cone(0.035, 0.16, boneLit, 4), 0, 0.02, -0.28, -Math.PI / 2, 0, 0);
    }
    if (tier >= 4) {
      [-1, 1].forEach((s) => { for (let i = 0; i < 4; i++) add(torso, bevelBox(0.02, 0.07, 0.025, magma, 0.003), s * 0.325, 0.46, 0.22 - i * 0.12, 0.3, 0, s * 0.2); });
      tailSegs.forEach((seg, i) => { if (i < 4) add(seg, bevelBox(0.03, 0.02, 0.10, magma, 0.003), 0.0, 0.13 - i * 0.012, -0.08); });
    }
    if (tier >= 5) {
      // Elder Dread-Basilisk: obsidian-and-ember dorsal crown/crest
      for (let i = 0; i < 5; i++) {
        const z = 0.30 - i * 0.12;
        const h = 0.22 - i * 0.025;
        add(torso, bevelShape([[-0.05, 0], [0.05, 0], [0.035, h * 0.6], [-0.01, h], [-0.05, h * 0.5]], 0.05, obsidian, 0.006), 0, 0.80 - Math.max(0, -z) * 0.05, z, 0, Math.PI / 2, 0);
        add(torso, bevelBox(0.02, h * 0.6, 0.055, magma, 0.003), 0, 0.80 + h * 0.35 - Math.max(0, -z) * 0.05, z, -0.1, 0, 0);
        add(torso, cone(0.022, 0.05, magma, 4), -0.008, 0.80 + h * 0.78 - Math.max(0, -z) * 0.05, z - 0.012, -0.35, 0, 0);
      }
      const brass5 = sculptMat(0xd9ad48, SM.BRASS);
      [-1, 1].forEach((s) => add(torso, bevelBox(0.17, 0.018, 0.23, brass5, 0.004), s * 0.335, 0.606, 0.18, 0, 0, s * -0.35));
      [-1, 1].forEach((s) => add(head, cone(0.03, 0.12, boneLit, 5), s * 0.10, 0.40, 0.12, -0.3, 0, s * -0.2));
    }
  }

  if (tier > 1) root.scale.setScalar([1, 1, 1.03, 1.06, 1.09, 1.12][tier]);

  return {
    name: 'Cave Lizard',
    role: 'Lv 1 Candidate #2',
    group: root,
    parts: { body, head, jaw, tail, fl, fr, bl, br },
    animate(state, t, dt) {
      const sway = (amp, speed, tt) => tailSegs.forEach((s, i) => { s.rotation.y = segDefs[i].ry + Math.sin(tt * speed - i * 0.6) * amp * (0.4 + i * 0.15); });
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
        sway(0.16, 10, t);
      } else if (state === 'attack') {
        const cyc = (t * 1.6) % 1;
        const lunge = cyc < 0.3 ? cyc / 0.3 : cyc < 0.5 ? 1 : Math.max(0, 1 - (cyc - 0.5) / 0.5);
        const open = cyc < 0.3 ? cyc / 0.3 : cyc < 0.45 ? 1 : Math.max(0, 1 - (cyc - 0.45) / 0.12);
        body.position.z = lunge * 0.22;
        body.position.y = 0;
        neck.rotation.x = -0.25 - lunge * 0.15;
        jaw.rotation.x = open * 0.55;
        head.rotation.x = 0.18 - open * 0.2;
        sway(0.18, 8, t);
      } else {
        const b = Math.sin(t * 2.6);
        body.position.set(0, b * 0.008, 0);
        body.rotation.z = 0;
        fl.rotation.x = fr.rotation.x = bl.rotation.x = br.rotation.x = 0;
        neck.rotation.set(-0.25 + b * 0.02, Math.sin(t * 1.7) * 0.12, 0);
        head.rotation.x = 0.18;
        jaw.rotation.x = Math.max(0, Math.sin(t * 1.3)) * 0.06;
        sway(0.10, 2.4, t);
      }
    },
  };
}
