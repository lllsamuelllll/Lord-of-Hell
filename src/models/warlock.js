import * as THREE from '../../vendor/three.module.min.js';
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=40';

// Soft additive glow halo (same PS2/PSP polish as the approved Batch A + Skeleton).
let glowTexCache = null;
function glowSprite(color, size, opacity = 0.6) {
  if (!glowTexCache) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.40)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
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


// Warlock — dark caster. Sculpted low-poly hero build, Lv 1–5.
// Tall, thin, floor-length robe, pointed hood. Staff in right hand (-X, viewer's left). Faces +Z.
export function createModel(tier = 1) {
  tier = Math.max(1, Math.min(5, Math.round(tier) || 1));
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const glow = (color, em, inten) => sculptMat(color, { roughness: 0.25, metalness: 0.0, emissive: em, emissiveIntensity: inten, grain: false });
  const M = {
    // PS2/PSP polish: richer velvet contrast
    robe: sculptMat(0x2e2240, SM.CLOTH),
    robeLit: sculptMat(0x4a3866, SM.CLOTH),
    robeDark: sculptMat(0x17111f, SM.CLOTH),
    robeDeep: sculptMat(0x120e1a, SM.CLOTH),
    hoodIn: sculptMat(0x050406, SM.SOCKET),
    eye: glow(0xa8ff3a, 0x7cff1a, 3.0),
    eyeCore: glow(0xe6ffb0, 0xc8ff70, 3.4),
    trim: sculptMat(0x6f8a2a, SM.CLOTH),
    trimLit: sculptMat(0x8fb03a, SM.CLOTH),
    gold: sculptMat(0xd9ad48, SM.BRASS),
    goldRich: sculptMat(0xf0c450, { roughness: 0.2, metalness: 0.6, surface: 'brass' }),
    orbMetal: sculptMat(0x7dff3a, { roughness: 0.18, metalness: 0.55, emissive: 0x5cff10, emissiveIntensity: 1.9, tex: 'steel', surface: 'steel' }),
    goldDark: sculptMat(0x8a6a26, SM.BRASS),
    iron: sculptMat(0x4a4f58, SM.DARK_METAL),
    ironLit: sculptMat(0x6c7480, SM.DARK_METAL),
    ironDark: sculptMat(0x2c3036, SM.DARK_METAL),
    wood: sculptMat(0x5a3c26, SM.WOOD),
    woodDark: sculptMat(0x3a2616, SM.WOOD),
    orb: glow(0x9cff3a, 0x6cff10, 2.8),
    orbCore: glow(0xe4ffb8, 0xb8ff60, 3.4),
    leather: sculptMat(0x3a2a20, SM.LEATHER),
    page: sculptMat(0xd8cba4, SM.CLOTH),
    book: sculptMat(0x4a2230, SM.LEATHER),
    arcane: glow(0xb070ff, 0x8a3cff, 2.6),
    ember: glow(0xff7a1a, 0xff5208, 2.8),
    obsidian: sculptMat(0x1a1820, SM.DARK_METAL),
    cape: sculptMat(0x3a1a4a, SM.CLOTH),
  };

  // ------------------------------------------------------------------ ROBE (floor length, no legs)
  const robe = new THREE.Group();
  body.add(robe);
  add(robe, taperBox(0.52, 0.40, 0.38, 0.30, 0.62, M.robe), 0, 0.31, 0);
  // hem
  add(robe, taperBox(0.54, 0.42, 0.52, 0.40, 0.05, M.robeDark), 0, 0.025, 0);
  // front fold panels
  [-0.12, 0, 0.12].forEach((x, i) => add(robe, bevelBox(0.07, 0.52, 0.02, i === 1 ? M.robeLit : M.robeDark, 0.005), x, 0.30, 0.19 - Math.abs(x) * 0.15, 0.10, 0, 0));
  // side panels
  [-1, 1].forEach((s) => add(robe, bevelBox(0.03, 0.50, 0.22, M.robeDark, 0.008), s * 0.23, 0.30, -0.02));
  // belt + buckle
  add(robe, bevelBox(0.42, 0.06, 0.33, M.leather, 0.01), 0, 0.60, 0);
  add(robe, bevelBox(0.07, 0.06, 0.02, tier >= 3 ? M.trimLit : M.goldRich, 0.005), 0, 0.60, 0.17);
  // brass belt clasp studs + brass trim studs along the hem
  for (const sx of [-0.055, 0.055]) add(robe, bevelBox(0.014, 0.014, 0.008, M.goldRich, 0.003), sx, 0.60, 0.172);
  for (const sx of [-0.18, -0.09, 0, 0.09, 0.18]) add(robe, bevelBox(0.018, 0.018, 0.01, M.gold, 0.003), sx, 0.028, 0.212 - Math.abs(sx) * 0.06);

  // chest / shoulders
  const chest = new THREE.Group();
  chest.position.set(0, 0.64, 0);
  chest.rotation.x = 0.06;
  body.add(chest);
  add(chest, taperBox(0.40, 0.31, 0.46, 0.34, 0.26, M.robe), 0, 0.13, 0);
  add(chest, bevelBox(0.16, 0.22, 0.02, M.robeLit, 0.005), 0, 0.13, 0.17);
  // collar
  add(chest, bevelBox(0.30, 0.05, 0.28, M.robeDark, 0.01), 0, 0.26, 0.01);
  // gold clasp at the collar
  add(chest, bevelBox(0.045, 0.04, 0.014, M.goldRich, 0.004), 0, 0.255, 0.152, 0, 0, Math.PI / 4);

  // ------------------------------------------------------------------ HEAD / HOOD
  const head = new THREE.Group();
  head.position.set(0, 0.92, 0.02);
  body.add(head);
  // hood: tall pointed cowl
  add(head, taperBox(0.42, 0.38, 0.36, 0.32, 0.34, M.robe), 0, 0.17, -0.01);
  add(head, taperBox(0.36, 0.32, 0.20, 0.18, 0.16, M.robeLit), 0, 0.42, -0.05);
  add(head, cone(0.11, 0.22, M.robe, 4), 0, 0.60, -0.10, -0.35, Math.PI / 4, 0);
  // hood rim framing the face
  add(head, bevelBox(0.44, 0.05, 0.06, M.robeLit, 0.01), 0, 0.33, 0.17);
  // brass/gold rune studs on the hood brow rim
  for (const sx of [-0.13, 0, 0.13]) add(head, bevelBox(0.018, 0.018, 0.01, M.goldRich, 0.003), sx, 0.33, 0.203, 0, 0, Math.PI / 4);
  [-1, 1].forEach((s) => add(head, bevelBox(0.05, 0.30, 0.08, M.robeLit, 0.01), s * 0.19, 0.17, 0.16));
  add(head, bevelBox(0.36, 0.04, 0.06, M.robeDark, 0.008), 0, 0.01, 0.17);
  // deep shadowed face
  add(head, bevelBox(0.34, 0.28, 0.04, M.hoodIn, 0.006), 0, 0.17, 0.15);
  // fierce glowing toxic-green eyes
  [-1, 1].forEach((s) => {
    // inner corners low, outer corners angled up (\  /) = fierce scowl, not a sad droop
    add(head, bevelBox(0.085, 0.05, 0.02, M.eye, 0.004), s * 0.075, 0.18, 0.175, 0, 0, s * 0.25);
    add(head, bevelBox(0.035, 0.025, 0.012, M.eyeCore, 0.002), s * 0.07, 0.18, 0.186, 0, 0, s * 0.25);
    // crisp arcane-green eye glow halo under the scowling hood
    halo(head, 0x8cff2a, 0.13, 0.5, s * 0.075, 0.18, 0.2);
  });

  // ------------------------------------------------------------------ ARMS (sleeves)
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.25, 0.86, 0);
    pivot.rotation.z = side * 0.18;
    body.add(pivot);
    add(pivot, bevelBox(0.16, 0.12, 0.17, M.robeLit, 0.024), 0, -0.02, 0);
    add(pivot, taperBox(0.14, 0.14, 0.17, 0.17, 0.18, M.robe), 0, -0.14, 0);
    const fore = new THREE.Group();
    fore.position.set(0, -0.23, 0);
    fore.rotation.x = -0.55;
    pivot.add(fore);
    add(fore, taperBox(0.17, 0.17, 0.15, 0.15, 0.14, M.robe), 0, -0.06, 0);
    add(fore, bevelBox(0.18, 0.035, 0.18, M.robeDark, 0.006), 0, -0.12, 0);
    const hand = new THREE.Group();
    hand.position.set(0, -0.16, 0.01);
    fore.add(hand);
    add(hand, bevelBox(0.09, 0.08, 0.09, sculptMat(0x8a7a62, SM.SKIN), 0.014), 0, 0, 0);
    return { pivot, fore, hand };
  }
  const R = makeArm(-1);
  const L = makeArm(1);
  const rightArm = R.pivot;
  const leftArm = L.pivot;

  // ------------------------------------------------------------------ STAFF (right hand)
  const staff = new THREE.Group();
  {
    staff.position.set(-0.02, -0.02, 0.03);
    staff.rotation.x = 0.55;
    staff.rotation.z = 0.18;
    R.hand.add(staff);
    const tall = tier >= 5 ? 1.75 : tier >= 3 ? 1.55 : 1.45;
    add(staff, bevelBox(0.045, tall, 0.045, M.wood, 0.008), 0, tall / 2 - 0.55, 0);
    // gnarled knots
    add(staff, bevelBox(0.06, 0.05, 0.06, M.woodDark, 0.01), 0.005, 0.25, 0, 0, 0.4, 0);
    add(staff, bevelBox(0.058, 0.04, 0.058, M.woodDark, 0.01), -0.005, -0.25, 0, 0, 0.8, 0);
    // iron bands
    [0.05, tall - 0.75].forEach((y) => add(staff, bevelBox(0.058, 0.035, 0.058, M.iron, 0.006), 0, y, 0));
    const top = tall - 0.55;
    // claw setting holding the orb
    add(staff, bevelBox(0.09, 0.05, 0.09, tier >= 4 ? M.ironDark : M.woodDark, 0.01), 0, top + 0.02, 0);
    const prongs = tier >= 4 ? 2 : 3;
    for (let i = 0; i < prongs; i++) {
      const a = (i / prongs) * Math.PI * 2 + (prongs === 2 ? Math.PI / 2 : 0);
      add(staff, bevelBox(0.025, 0.14, 0.025, tier >= 5 ? M.ironLit : M.wood, 0.005), Math.sin(a) * 0.07, top + 0.10, Math.cos(a) * 0.07, Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25);
    }
    if (tier >= 5) {
      [-1, 1].forEach((s) => add(staff, cone(0.03, 0.20, M.ironLit, 4), s * 0.06, top + 0.26, 0, 0, 0, s * -0.5));
      add(staff, bevelBox(0.06, 0.06, 0.06, M.gold, 0.008), 0, top - 0.06, 0);
    }
    const r = tier >= 5 ? 0.10 : tier >= 3 ? 0.085 : 0.075;
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), M.orbMetal);
    orb.position.set(0, top + 0.12, 0);
    staff.add(orb);
    const oc = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.55, 0), M.orbCore);
    oc.position.set(0, top + 0.12, 0.03);
    staff.add(oc);
    staff.userData.orb = orb;
    // glowing arcane-green halo around the staff tip orb
    halo(staff, 0x7dff2a, r * 4.2, 0.55, 0, top + 0.12, 0);
    if (tier >= 3) {
      // runed band
      add(staff, bevelBox(0.062, 0.05, 0.062, M.ironDark, 0.006), 0, top - 0.16, 0);
      add(staff, bevelBox(0.03, 0.03, 0.012, M.orb, 0.002), 0, top - 0.16, 0.034, 0, 0, Math.PI / 4);
    }
  }

  // ------------------------------------------------------------------ TIERS
  if (tier >= 2) {
    // green hem trim + layered shoulder cowl + brass-clasped grimoire on belt
    add(robe, taperBox(0.535, 0.415, 0.525, 0.405, 0.035, M.trim), 0, 0.075, 0);
    add(chest, bevelBox(0.50, 0.07, 0.36, M.robeLit, 0.014), 0, 0.24, 0);
    add(chest, bevelBox(0.51, 0.02, 0.37, M.robeDark, 0.005), 0, 0.20, 0);
    add(robe, bevelBox(0.11, 0.14, 0.04, M.book, 0.008), 0.17, 0.52, 0.15, 0, -0.3, 0);
    add(robe, bevelBox(0.09, 0.12, 0.02, M.page, 0.004), 0.17, 0.52, 0.165, 0, -0.3, 0);
    add(robe, bevelBox(0.025, 0.04, 0.012, M.gold, 0.003), 0.21, 0.52, 0.175, 0, -0.3, 0);
  }
  if (tier >= 3) {
    // iron-trimmed spiked shoulder pauldrons + horned hood circlet + green cuffs + belt pouch
    [-1, 1].forEach((s) => {
      const p = s < 0 ? R.pivot : L.pivot;
      add(p, bevelBox(0.19, 0.08, 0.20, M.ironDark, 0.016), s * 0.01, 0.03, 0, 0, 0, s * -0.15);
      add(p, bevelBox(0.195, 0.018, 0.205, M.ironLit, 0.004), s * 0.01, -0.015, 0, 0, 0, s * -0.15);
      add(p, cone(0.025, 0.09, M.ironLit, 4), s * 0.05, 0.10, 0, 0, 0, s * -0.4);
      add(s < 0 ? R.fore : L.fore, bevelBox(0.185, 0.03, 0.185, M.trim, 0.005), 0, -0.10, 0);
    });
    add(head, bevelBox(0.40, 0.035, 0.36, M.ironDark, 0.006), 0, 0.30, 0.0);
    [-1, 1].forEach((s) => add(head, cone(0.028, 0.12, M.ironLit, 4), s * 0.19, 0.36, 0.02, 0, 0, s * -0.6));
    add(head, bevelBox(0.04, 0.04, 0.015, M.orb, 0.003), 0, 0.30, 0.185, 0, 0, Math.PI / 4);
    add(robe, bevelBox(0.08, 0.08, 0.05, M.leather, 0.01), -0.16, 0.54, 0.15);
    add(robe, bevelBox(0.03, 0.03, 0.012, M.trimLit, 0.003), -0.16, 0.54, 0.18);
  }
  if (tier >= 4) {
    // ornate dark-iron & gold collar, gold/olive trim lines, rune-stitched cloak, floating spell spark
    add(chest, bevelBox(0.40, 0.08, 0.34, M.ironDark, 0.014), 0, 0.27, 0.0);
    add(chest, bevelBox(0.41, 0.02, 0.35, M.gold, 0.004), 0, 0.225, 0.0);
    add(chest, bevelBox(0.05, 0.05, 0.02, M.orb, 0.004), 0, 0.27, 0.175, 0, 0, Math.PI / 4);
    [-0.07, 0.07].forEach((x) => add(robe, bevelBox(0.018, 0.50, 0.012, M.gold, 0.003), x, 0.30, 0.20 - Math.abs(x) * 0.1, 0.10, 0, 0));
    const cp = new THREE.Group();
    cp.position.set(0, 0.26, -0.17);
    cp.rotation.x = 0.10;
    chest.add(cp);
    add(cp, bevelShape([[-0.22, 0], [0.22, 0], [0.28, -0.78], [0.16, -0.72], [0.06, -0.82], [-0.04, -0.73], [-0.16, -0.81], [-0.28, -0.76]], 0.02, M.cape, 0.005), 0, 0, 0);
    // Lv 5: pink/violet cape rune stripe swapped to gleaming gold (no stray pink on Lv 5)
    for (let i = 0; i < 4; i++) add(cp, bevelBox(0.03, 0.03, 0.01, tier >= 5 ? M.goldRich : M.arcane, 0.002), (i % 2 ? 1 : -1) * 0.15, -0.18 - i * 0.15, -0.012, 0, 0, Math.PI / 4);
  }
  const offhand = new THREE.Group();
  offhand.position.set(0.0, 0.10, 0.10);
  L.hand.add(offhand);
  if (tier === 4) {
    // Lv 4 only: at Lv 5 the floating grimoire replaces the offhand spark, and the pink
    // spark sitting above the book on the shoulder read as a stray blob
    const spark = new THREE.Mesh(new THREE.IcosahedronGeometry(tier >= 5 ? 0.07 : 0.05, 0), tier >= 5 ? M.arcane : M.orb);
    offhand.add(spark);
    offhand.userData.spark = spark;
  }
  const book = new THREE.Group();
  if (tier >= 5) {
    // Grand Arch-Warlock: horned gold-and-obsidian crown over hood, blazing mantle, floating runed grimoire
    add(head, bevelBox(0.40, 0.05, 0.36, M.gold, 0.008), 0, 0.40, -0.02);
    for (const x of [-0.12, 0, 0.12]) add(head, cone(0.03, x === 0 ? 0.12 : 0.09, M.gold, 4), x, 0.47, 0.12);
    [-1, 1].forEach((s) => add(head, cone(0.04, 0.20, M.obsidian, 5), s * 0.21, 0.50, -0.04, 0, 0, s * -0.7));
    add(head, bevelBox(0.045, 0.045, 0.02, M.orb, 0.003), 0, 0.40, 0.165, 0, 0, Math.PI / 4);
    [-1, 1].forEach((s) => add(chest, bevelBox(0.10, 0.22, 0.03, M.orb, 0.005), s * 0.25, 0.08, -0.17));
    book.position.set(0.02, 0.16, 0.16);
    book.rotation.x = -0.5;
    L.hand.add(book);
    add(book, bevelBox(0.20, 0.15, 0.035, M.book, 0.006), 0, 0, 0);
    add(book, bevelBox(0.18, 0.13, 0.02, M.page, 0.004), 0, 0, 0.02);
    add(book, bevelBox(0.012, 0.13, 0.024, M.book, 0.002), 0, 0, 0.022);
    [-0.05, 0.05].forEach((x) => add(book, bevelBox(0.03, 0.03, 0.01, M.orb, 0.002), x, 0.01, 0.034, 0, 0, Math.PI / 4));
    offhand.position.set(0.0, 0.30, 0.18);
  }

  if (tier > 1) root.scale.setScalar([1, 1, 1.025, 1.05, 1.075, 1.10][tier]);

  return {
    name: 'Warlock',
    role: 'Dark Caster',
    group: root,
    parts: { body, head, leftArm, rightArm, robe },
    animate(state, t, dt) {
      if (staff.userData.orb) staff.userData.orb.rotation.y = t * 0.8;
      if (offhand.userData.spark) {
        offhand.position.y = (tier >= 5 ? 0.30 : 0.10) + Math.sin(t * 3) * 0.02;
        offhand.userData.spark.rotation.y = t * 2;
      }
      if (tier >= 5) { book.position.y = 0.16 + Math.sin(t * 2.2) * 0.015; book.rotation.y = Math.sin(t * 1.1) * 0.15; }
      if (state === 'walk') {
        const w = Math.sin(t * 6);
        body.position.y = Math.abs(w) * 0.02;
        body.rotation.set(0.04, 0, w * 0.05);
        robe.rotation.z = w * 0.03;
        leftArm.rotation.x = -w * 0.25;
        rightArm.rotation.x = w * 0.1;
        head.rotation.set(0, 0, 0);
      } else if (state === 'attack') {
        const cyc = (t * 1.4) % 1;
        const cast = cyc < 0.3 ? cyc / 0.3 : cyc < 0.5 ? 1 - (cyc - 0.3) / 0.2 : 0;
        body.rotation.set(-cast * 0.08, 0, 0);
        body.position.y = 0;
        rightArm.rotation.x = -cast * 0.9;
        leftArm.rotation.x = -0.3 - cast * 0.6;
        leftArm.rotation.z = 0.18 + cast * 0.3;
        head.rotation.set(-cast * 0.1, 0, 0);
      } else {
        const b = Math.sin(t * 2.4);
        body.position.y = b * 0.006;
        body.rotation.set(0.02, 0, 0);
        robe.rotation.z = 0;
        rightArm.rotation.x = b * 0.03;
        leftArm.rotation.x = -b * 0.05;
        leftArm.rotation.z = 0.18;
        head.rotation.set(0, Math.sin(t * 0.9) * 0.08, 0);
      }
    },
  };
}
