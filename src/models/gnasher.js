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
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=30';

// Gnasher — Lv 3 Heavy Bruiser (size reference on the Level 1 starter sheet).
// Sculpted low-poly hero build: chunky crimson-orange blocky brute, big square
// head with two stacked dark horn stubs, big white square eyes with dark pupils,
// heavy underbite jaw with ivory teeth, dark-red shoulder armor, chest plate,
// belt with gold buckle, clawed fists and feet.
// Convention: faces +Z, feet on y = 0.
export function createModel(tier = 1) {
  tier = Math.max(1, Math.min(5, Math.round(tier) || 1));
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const M = {
    skin: sculptMat(0xd8552a, SM.SKIN),
    skinLit: sculptMat(0xf0764a, SM.SKIN),
    skinDark: sculptMat(0x9c351a, SM.SKIN),
    armor: sculptMat(0x7e2420, SM.LEATHER),
    armorLit: sculptMat(0x94302a, SM.LEATHER),
    armorDark: sculptMat(0x5e1a18, SM.LEATHER),
    chest: sculptMat(0x8e2a24, SM.SKIN),
    belly: sculptMat(0xa8503e, SM.SKIN),
    horn: sculptMat(0x4a2a22, SM.BONE),
    hornLit: sculptMat(0x5e362a, SM.BONE),
    hornDark: sculptMat(0x35201a, SM.BONE),
    mouth: sculptMat(0x2a0d0c, SM.SOCKET),
    tooth: sculptMat(0xece0c4, SM.BONE),
    claw: sculptMat(0xe6d8b8, SM.BONE),
    eyeWhite: sculptMat(0xf4ecdc, { roughness: 0.45, metalness: 0.0, emissive: 0x3a2a1a, emissiveIntensity: 0.25, grain: false }),
    pupil: sculptMat(0x1a1014, SM.SOCKET),
    belt: sculptMat(0x2b1c18, SM.LEATHER),
    gold: sculptMat(0xe0ae3a, SM.BRASS),
    goldDark: sculptMat(0x9a7422, SM.BRASS),
  };

  // ------------------------------------------------------------------ LEGS
  function makeLeg(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.19, 0.40, 0);
    // thigh
    add(g, taperBox(0.27, 0.28, 0.25, 0.26, 0.18, M.armorDark), 0, -0.07, 0);
    // shin armor block
    add(g, bevelBox(0.26, 0.16, 0.27, M.armor, 0.02), 0, -0.22, 0.01);
    add(g, bevelBox(0.27, 0.03, 0.28, M.armorLit, 0.008), 0, -0.15, 0.01);
    // foot
    add(g, bevelBox(0.28, 0.10, 0.32, M.armor, 0.02), 0, -0.35, 0.04);
    add(g, bevelBox(0.26, 0.03, 0.12, M.armorLit, 0.008), 0, -0.295, 0.12);
    // three ivory toe claws
    for (const tx of [-0.085, 0, 0.085]) {
      add(g, bevelBox(0.06, 0.06, 0.07, M.armorDark, 0.012), tx, -0.37, 0.21);
      add(g, cone(0.026, 0.07, M.claw, 4), tx, -0.375, 0.265, Math.PI / 2 + 0.3, 0, 0);
    }
    return g;
  }
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftLeg, rightLeg);

  // ----------------------------------------------------------------- TORSO
  const chest = new THREE.Group();
  chest.position.set(0, 0.40, 0);
  chest.rotation.x = 0.04;
  body.add(chest);

  // hips
  add(chest, taperBox(0.56, 0.40, 0.54, 0.38, 0.14, M.armorDark), 0, -0.02, 0);
  // belt
  add(chest, bevelBox(0.60, 0.09, 0.43, M.belt, 0.014), 0, 0.07, 0);
  add(chest, bevelBox(0.605, 0.016, 0.435, M.armorDark, 0.004), 0, 0.11, 0);
  // gold buckle
  add(chest, bevelBox(0.13, 0.085, 0.035, M.gold, 0.008), 0, 0.07, 0.225);
  add(chest, bevelBox(0.07, 0.04, 0.037, M.belt, 0.004), 0, 0.07, 0.227);
  add(chest, bevelBox(0.014, 0.055, 0.04, M.goldDark, 0.003), 0, 0.07, 0.229);

  // broad heavy torso, slightly wider at the shoulders
  add(chest, taperBox(0.56, 0.40, 0.66, 0.44, 0.40, M.armor), 0, 0.31, 0);
  // chest plate with lighter belly panel
  add(chest, bevelBox(0.46, 0.26, 0.03, M.chest, 0.008), 0, 0.33, 0.225);
  add(chest, bevelBox(0.30, 0.16, 0.02, M.belly, 0.006), 0, 0.30, 0.243);
  // pectoral ridges
  [-1, 1].forEach((s) => add(chest, bevelBox(0.20, 0.05, 0.025, M.armorLit, 0.006), s * 0.13, 0.46, 0.235));
  // back plates
  add(chest, bevelBox(0.50, 0.30, 0.03, M.armorDark, 0.008), 0, 0.32, -0.225);
  for (let i = 0; i < 3; i++) add(chest, bevelBox(0.10, 0.07, 0.05, M.armorLit, 0.01), 0, 0.22 + i * 0.10, -0.25);

  // hunched shoulder mantle
  add(chest, bevelBox(0.74, 0.12, 0.46, M.armor, 0.03), 0, 0.52, 0);
  // neck
  add(chest, bevelBox(0.26, 0.08, 0.24, M.skinDark, 0.015), 0, 0.59, 0.01);

  // ------------------------------------------------------------------ HEAD
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0.02);
  head.rotation.x = 0.04;
  body.add(head);

  // big chunky square head
  add(head, taperBox(0.62, 0.54, 0.66, 0.56, 0.56, M.skin), 0, 0.30, 0);
  // top plate
  add(head, bevelBox(0.60, 0.05, 0.50, M.skinLit, 0.016), 0, 0.585, -0.005);
  // bevelled corner chamfers feel via side cheek plates
  [-1, 1].forEach((s) => add(head, bevelBox(0.05, 0.40, 0.44, M.skinDark, 0.012), s * 0.325, 0.28, -0.02));

  const F = 0.28; // front face z
  // brow ridge
  add(head, bevelBox(0.62, 0.07, 0.07, M.skinDark, 0.014), 0, 0.49, F + 0.005, 0.08, 0, 0);
  [-1, 1].forEach((s) => add(head, bevelBox(0.26, 0.06, 0.06, M.skinDark, 0.012), s * 0.16, 0.455, F + 0.02, 0, 0, s * 0.10));

  // big white square eyes with dark pupils
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.21, 0.20, 0.025, M.armorDark, 0.005), s * 0.155, 0.35, F + 0.004);  // dark rim
    add(head, bevelBox(0.18, 0.17, 0.03, M.eyeWhite, 0.005), s * 0.155, 0.35, F + 0.014);
    add(head, bevelBox(0.075, 0.11, 0.02, M.pupil, 0.003), s * 0.135, 0.345, F + 0.03);
    add(head, bevelBox(0.022, 0.026, 0.01, M.eyeWhite, 0.002), s * 0.12, 0.375, F + 0.041); // glint
    halo(head, 0xffb050, 0.2, 0.22, s * 0.155, 0.35, F + 0.05);
  });

  // heavy underbite jaw: protruding dark-red jaw block
  add(head, bevelBox(0.56, 0.13, 0.16, M.armor, 0.022), 0, 0.10, F + 0.05);
  add(head, bevelBox(0.58, 0.035, 0.17, M.armorLit, 0.008), 0, 0.165, F + 0.05);
  // mouth recess above jaw
  add(head, bevelBox(0.46, 0.07, 0.03, M.mouth, 0.005), 0, 0.205, F + 0.004);
  // ivory teeth: lower teeth rising from jaw, upper teeth hanging
  [-0.15, -0.05, 0.05, 0.15].forEach((x, i) => {
    add(head, bevelBox(0.045, 0.06, 0.03, M.tooth, 0.006), x, 0.205, F + 0.03);
  });
  // upper fangs: lengthened upward and raised so their bases root into the top of the
  // mouth / upper lip (they used to float in the mouth gap), set slightly deeper back
  [-0.10, 0.10].forEach((x) => add(head, cone(0.022, 0.085, M.tooth, 4), x, 0.238, F + 0.024, Math.PI, 0, 0));
  // chin
  add(head, bevelBox(0.40, 0.05, 0.12, M.armorDark, 0.012), 0, 0.025, F + 0.03);

  // two stacked dark horn stubs on top of the head
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.17, 0.11, 0.17, M.horn, 0.018), s * 0.17, 0.665, -0.02);
    add(head, bevelBox(0.175, 0.02, 0.175, M.hornLit, 0.005), s * 0.17, 0.625, -0.02);
    add(head, bevelBox(0.12, 0.10, 0.12, M.hornDark, 0.016), s * 0.17, 0.765, -0.02);
    add(head, bevelBox(0.125, 0.018, 0.125, M.horn, 0.004), s * 0.17, 0.725, -0.02);
  });

  // ------------------------------------------------------- ARMS
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.38, 0.92, 0.0);
    pivot.rotation.z = side * 0.22;
    body.add(pivot);

    // big blocky shoulder pauldron (two stacked plates)
    add(pivot, bevelBox(0.26, 0.16, 0.30, M.armor, 0.028), side * 0.02, 0.0, 0, 0, 0, side * -0.12);
    add(pivot, bevelBox(0.22, 0.06, 0.26, M.armorLit, 0.014), side * 0.02, 0.09, 0, 0, 0, side * -0.12);
    add(pivot, bevelBox(0.28, 0.04, 0.32, M.armorDark, 0.01), side * 0.02, -0.09, 0);
    // upper arm
    add(pivot, taperBox(0.19, 0.20, 0.21, 0.22, 0.18, M.skin), 0, -0.19, 0);
    // forearm
    const fore = new THREE.Group();
    fore.position.set(0, -0.28, 0);
    fore.rotation.x = -0.35;
    pivot.add(fore);
    add(fore, taperBox(0.21, 0.21, 0.19, 0.19, 0.16, M.skin), 0, -0.08, 0);
    add(fore, bevelBox(0.225, 0.05, 0.225, M.skinDark, 0.012), 0, -0.14, 0);
    // huge clenched fist
    add(fore, bevelBox(0.24, 0.19, 0.22, M.armor, 0.03), 0, -0.25, 0.01);
    // knuckles
    for (const kx of [-0.075, -0.025, 0.025, 0.075]) add(fore, bevelBox(0.042, 0.045, 0.04, M.armorLit, 0.009), kx, -0.19, 0.115);
    // ivory finger claws on the front of the fist
    for (const kx of [-0.07, 0, 0.07]) add(fore, cone(0.022, 0.06, M.claw, 4), kx, -0.33, 0.10, Math.PI - 0.5, 0, 0);
    // thumb
    add(fore, bevelBox(0.06, 0.10, 0.07, M.armorDark, 0.014), -side * 0.12, -0.24, 0.06, 0.3, 0, 0);
    return pivot;
  }
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);


  // ------------------------------------------------------------------ TIERS (Lv 2–5). Lv 1 is untouched.
  if (tier >= 2) {
    const iron = sculptMat(0x555c64, SM.DARK_METAL);
    const ironLit = sculptMat(0x7a828b, SM.DARK_METAL);
    const ironDark = sculptMat(0x2e3238, SM.DARK_METAL);
    const boneTip = sculptMat(0xdccfb0, SM.BONE);
    const gold = sculptMat(0xe0ae3a, SM.BRASS);
    const ember = sculptMat(0xff6a1a, { roughness: 0.3, metalness: 0.1, emissive: 0xff5208, emissiveIntensity: 2.8, grain: false });
    const spike = sculptMat(0xa9b1b9, SM.STEEL_EDGE);

    // Lv 2: thick studded iron-banded belt + forearm bracers.
    // (The old spiked collar sat at face height and put a spike in the middle of his
    // forehead, because the face is built straight onto the torso. Removed entirely.)
    add(chest, bevelBox(0.64, 0.12, 0.47, ironDark, 0.014), 0, 0.07, 0);
    add(chest, bevelBox(0.65, 0.025, 0.48, iron, 0.005), 0, 0.125, 0);
    for (const sx of [-0.24, -0.16, 0.16, 0.24]) {
      add(chest, bevelBox(0.035, 0.035, 0.02, ironLit, 0.005), sx, 0.07, 0.24);
      add(chest, bevelBox(0.035, 0.035, 0.02, ironLit, 0.005), sx, 0.07, -0.24);
    }
    [-0.2, -0.1, 0, 0.1, 0.2].forEach((sx) => add(chest, bevelBox(0.03, 0.03, 0.02, ironLit, 0.004), sx, 0.07, -0.24));
    const foreOf = (p) => p.children.find((c) => c.isGroup);
    for (const p of [leftArm, rightArm]) {
      const fore = foreOf(p);
      add(fore, bevelBox(0.245, 0.11, 0.245, ironDark, 0.016), 0, -0.075, 0);
      add(fore, bevelBox(0.255, 0.022, 0.255, iron, 0.005), 0, -0.03, 0);
      [-0.06, 0, 0.06].forEach((sx) => add(fore, bevelBox(0.028, 0.028, 0.018, ironLit, 0.004), sx, -0.08, 0.126));
      add(fore, bevelBox(0.25, 0.012, 0.25, ironLit, 0.003), 0, -0.125, 0);
    }

    if (tier >= 3) {
      // taller twin side horns seated on the existing horn stacks, bone-white tips (gold at Lv 5)
      [-1, 1].forEach((s) => {
        add(head, bevelBox(0.15, 0.13, 0.15, M.horn, 0.016), s * 0.17, 0.875, -0.02);
        add(head, cone(0.065, 0.15, tier >= 5 ? gold : boneTip, 4), s * 0.17, 1.005, -0.02, 0, Math.PI / 4, 0);
      });
      // spiked shin / ankle guards wrapped outside the shins
      for (const leg of [leftLeg, rightLeg]) {
        add(leg, bevelBox(0.30, 0.13, 0.31, ironDark, 0.016), 0, -0.225, 0.01);
        add(leg, bevelBox(0.31, 0.022, 0.32, iron, 0.005), 0, -0.168, 0.01);
        [-1, 1].forEach((s) => add(leg, cone(0.026, 0.08, spike, 4), s * 0.165, -0.225, 0.03, 0, 0, s * -Math.PI / 2));
        add(leg, cone(0.026, 0.08, spike, 4), 0, -0.225, 0.185, Math.PI / 2, 0, 0);
        for (const sx of [-0.09, 0.09]) add(leg, bevelBox(0.022, 0.022, 0.01, sculptMat(0xc9a04e, SM.BRASS), 0.003), sx, -0.25, 0.168);
      }
    }
    if (tier >= 4) {
      // iron shoulder pauldrons sitting on top of the shoulder plates, spikes angled outward
      [-1, 1].forEach((s) => {
        const p = s > 0 ? leftArm : rightArm;
        add(p, bevelBox(0.30, 0.10, 0.34, iron, 0.022), s * 0.03, 0.075, 0, 0, 0, s * -0.12);
        add(p, cone(0.035, 0.12, spike, 4), s * 0.11, 0.17, 0, 0, 0, s * -0.45);
      });
      // iron belly / waist plate below the jaw, clearly in front of the torso surface
      add(chest, bevelBox(0.44, 0.15, 0.035, iron, 0.01), 0, 0.215, 0.262);
      [-1, 1].forEach((s) => add(chest, bevelBox(0.03, 0.03, 0.015, ironLit, 0.004), s * 0.18, 0.215, 0.284));
      add(chest, bevelBox(0.06, 0.05, 0.014, sculptMat(0xc9a04e, SM.BRASS), 0.005), 0, 0.215, 0.284);
      [-1, 1].forEach((s) => { const p = s > 0 ? leftArm : rightArm; for (const sz of [-0.1, 0.1]) add(p, bevelBox(0.018, 0.012, 0.018, ironLit, 0.003), s * 0.03, 0.128, sz); });
    }
    if (tier >= 5) {
      // Overlord: gold horn bands, gold trim clearly above the pauldrons, iron gauntlets larger
      // than the fists, glowing ember belt buckle in front of the belt
      [-1, 1].forEach((s) => {
        add(head, bevelBox(0.165, 0.03, 0.165, gold, 0.006), s * 0.17, 0.815, -0.02);
        const p = s > 0 ? leftArm : rightArm;
        add(p, bevelBox(0.31, 0.025, 0.35, gold, 0.006), s * 0.03, 0.14, 0, 0, 0, s * -0.12);
        const fore = foreOf(p);
        add(fore, bevelBox(0.28, 0.22, 0.26, ironDark, 0.024), 0, -0.25, 0.01);
        add(fore, bevelBox(0.29, 0.03, 0.27, gold, 0.006), 0, -0.15, 0.01);
        for (const kx of [-0.075, -0.025, 0.025, 0.075]) add(fore, bevelBox(0.044, 0.04, 0.03, gold, 0.005), kx, -0.19, 0.148);
      });
      add(chest, bevelBox(0.45, 0.022, 0.04, gold, 0.005), 0, 0.298, 0.272);
      add(chest, bevelBox(0.45, 0.022, 0.04, gold, 0.005), 0, 0.132, 0.272);
      add(chest, bevelBox(0.15, 0.10, 0.03, gold, 0.006), 0, 0.07, 0.252);
      add(chest, bevelBox(0.07, 0.06, 0.025, ember, 0.004), 0, 0.07, 0.272, 0, 0, Math.PI / 4);
      halo(chest, 0xff6a1a, 0.22, 0.55, 0, 0.07, 0.30);
    }
  }

  if (tier > 1) root.scale.setScalar([1, 1, 1.03, 1.06, 1.09, 1.12][tier]);

  return {
    name: 'Gnasher',
    role: 'Lv 3 Heavy Bruiser',
    group: root,
    parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
    animate(state, t, dt) {
      if (state === 'walk') {
        const w = Math.sin(t * 7.0);
        body.position.y = Math.abs(w) * 0.05;
        body.rotation.z = w * 0.05;
        leftLeg.rotation.x = w * 0.5;
        rightLeg.rotation.x = -w * 0.5;
        leftArm.rotation.x = -w * 0.4;
        rightArm.rotation.x = w * 0.4;
        head.rotation.y = Math.sin(t * 3.5) * 0.08;
      } else if (state === 'attack') {
        const cyc = (t * 2.2) % 1;
        const smash = cyc < 0.45 ? -(cyc / 0.45) * 1.5 : -1.5 + ((cyc - 0.45) / 0.55) * 2.2;
        body.position.y = cyc < 0.45 ? cyc * 0.12 : 0;
        body.rotation.x = cyc > 0.55 ? 0.2 : -0.08;
        leftArm.rotation.x = smash;
        rightArm.rotation.x = smash;
        leftLeg.rotation.x = 0.12;
        rightLeg.rotation.x = -0.12;
        head.rotation.x = cyc > 0.55 ? 0.15 : -0.1;
      } else {
        const b = Math.sin(t * 2.6);
        body.position.y = b * 0.014;
        body.rotation.set(0, 0, 0);
        leftArm.rotation.x = b * 0.05;
        rightArm.rotation.x = -b * 0.05;
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        head.rotation.set(0, Math.sin(t * 1.5) * 0.1, 0);
      }
    },
  };
}
