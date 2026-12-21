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


// Nib — Imp Worker. Sculpted low-poly hero build, Lv 1–5.
// Convention: faces +Z. Character's right hand (pickaxe) is at -X (viewer's left).
export function createModel(tier = 1) {
  tier = Math.max(1, Math.min(5, Math.round(tier) || 1));
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const M = {
    skin: sculptMat(0xd0703a, SM.SKIN),
    skinLit: sculptMat(0xe2864c, SM.SKIN),
    skinDark: sculptMat(0xa4522a, SM.SKIN),
    skinDeep: sculptMat(0x7a3a1e, SM.SKIN),
    earIn: sculptMat(0x8e4526, SM.SKIN),
    socket: sculptMat(0x0d0a07, SM.SOCKET),
    glow: sculptMat(0xffc23a, SM.GLOW),
    core: sculptMat(0xfff3b0, SM.GLOW_CORE),
    pupil: sculptMat(0x1a0e08, SM.SOCKET),
    mouth: sculptMat(0x2a0e0a, SM.SOCKET),
    tooth: sculptMat(0xf0e6cc, SM.BONE),
    claw: sculptMat(0xeadcbd, SM.BONE),
    horn: sculptMat(0x5a3a28, SM.BONE),
    band: sculptMat(0xb8262a, SM.CLOTH),
    bandDark: sculptMat(0x8a1a1e, SM.CLOTH),
    vest: sculptMat(0x5a3a24, SM.LEATHER),
    vestLit: sculptMat(0x6e4a2e, SM.LEATHER),
    vestDark: sculptMat(0x3e2718, SM.LEATHER),
    shorts: sculptMat(0x3a261a, SM.CLOTH),
    belt: sculptMat(0x2a1a12, SM.LEATHER),
    brass: sculptMat(0xd9ad48, SM.BRASS),
    brassDark: sculptMat(0x8a6a26, SM.BRASS),
    steel: sculptMat(0xa9b3bd, { ...SM.STEEL, surface: 'steel' }),
    steelLit: sculptMat(0xc9d2db, { ...SM.STEEL_EDGE, metalness: 0.5, roughness: 0.22, surface: 'steel' }),
    // PS2/PSP bling: brushed gleaming pick steel, leather-wrapped handle, polished gold
    pickSteel: sculptMat(0xc2cad2, { roughness: 0.3, metalness: 0.4, tex: 'steel', surface: 'steel' }),
    pickEdge: sculptMat(0xeef3f8, { roughness: 0.18, metalness: 0.45, tex: 'steel', surface: 'steel' }),
    gripLeather: sculptMat(0x4a2f1e, SM.LEATHER),
    gripWrap: sculptMat(0x2e1d12, SM.LEATHER),
    goldRich: sculptMat(0xf2c64a, { roughness: 0.2, metalness: 0.6, surface: 'brass' }),
    brassLit: sculptMat(0xf0cc6a, { roughness: 0.22, metalness: 0.6, surface: 'brass' }),
    iron: sculptMat(0x5a6169, SM.DARK_METAL),
    ironLit: sculptMat(0x7a828b, SM.DARK_METAL),
    ironDark: sculptMat(0x34393f, SM.DARK_METAL),
    wood: sculptMat(0x6a4528, SM.WOOD),
    woodDark: sculptMat(0x452c19, SM.WOOD),
    lamp: sculptMat(0xffd070, { roughness: 0.25, metalness: 0.0, emissive: 0xffb040, emissiveIntensity: 2.8, grain: false }),
    ember: sculptMat(0xff6a1a, { roughness: 0.3, metalness: 0.1, emissive: 0xff5208, emissiveIntensity: 2.8, grain: false }),
    cape: sculptMat(0xa8202a, SM.CLOTH),
    capeDark: sculptMat(0x7a161e, SM.CLOTH),
    ruby: sculptMat(0xe0263a, { roughness: 0.2, metalness: 0.1, emissive: 0x8a0a18, emissiveIntensity: 1.2, grain: false }),
    gold: sculptMat(0xe8b83c, SM.BRASS),
  };

  // ------------------------------------------------------------------ LEGS
  function makeLeg(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.11, 0.24, 0);
    add(g, taperBox(0.14, 0.14, 0.15, 0.15, 0.10, M.shorts), 0, -0.02, 0);
    add(g, taperBox(0.12, 0.12, 0.11, 0.11, 0.12, M.skin), 0, -0.11, 0);
    add(g, bevelBox(0.15, 0.06, 0.19, M.skin, 0.014), 0, -0.20, 0.03);
    for (const tx of [-0.045, 0, 0.045]) {
      add(g, bevelBox(0.04, 0.04, 0.06, M.skinDark, 0.008), tx, -0.205, 0.14);
      add(g, cone(0.015, 0.045, M.claw, 4), tx, -0.21, 0.185, Math.PI / 2 + 0.3, 0, 0);
    }
    return g;
  }
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftLeg, rightLeg);

  // ------------------------------------------------------------------ TORSO
  const chest = new THREE.Group();
  chest.position.set(0, 0.26, 0);
  body.add(chest);
  add(chest, taperBox(0.34, 0.26, 0.30, 0.24, 0.12, M.shorts), 0, 0.02, 0);
  // brown work vest / apron
  add(chest, taperBox(0.34, 0.27, 0.38, 0.28, 0.24, M.vest), 0, 0.18, 0);
  add(chest, bevelBox(0.22, 0.16, 0.02, M.vestLit, 0.006), 0, 0.16, 0.145);
  // apron pocket + stitching
  add(chest, bevelBox(0.12, 0.07, 0.012, M.vestDark, 0.004), 0, 0.12, 0.158);
  [-0.09, 0.09].forEach((x) => add(chest, bevelBox(0.012, 0.16, 0.012, M.vestDark, 0.003), x, 0.16, 0.157));
  // shoulder straps
  [-1, 1].forEach((s) => {
    add(chest, bevelBox(0.06, 0.05, 0.26, M.vestDark, 0.008), s * 0.11, 0.30, 0.0);
    // brass rivet on each miner shoulder strap (front)
    add(chest, bevelBox(0.022, 0.022, 0.01, M.brassLit, 0.004), s * 0.11, 0.318, 0.105);
  });
  // belt + buckle
  add(chest, bevelBox(0.37, 0.055, 0.29, tier >= 5 ? M.goldRich : M.belt, 0.01), 0, 0.07, 0);
  add(chest, bevelBox(0.07, 0.05, 0.02, M.brassLit, 0.005), 0, 0.07, 0.15);
  // brass belt studs
  for (const sx of [-0.13, 0.13]) add(chest, bevelBox(0.016, 0.016, 0.008, M.brassLit, 0.003), sx, 0.07, 0.148);
  // neck
  add(chest, bevelBox(0.12, 0.05, 0.11, M.skinDark, 0.012), 0, 0.32, 0);

  // ------------------------------------------------------------------ HEAD
  const head = new THREE.Group();
  head.position.set(0, 0.60, 0.01);
  body.add(head);
  // big flat-topped imp head
  add(head, taperBox(0.46, 0.38, 0.50, 0.40, 0.34, M.skin), 0, 0.18, 0);
  add(head, bevelBox(0.48, 0.04, 0.38, M.skinLit, 0.012), 0, 0.355, -0.005);
  [-1, 1].forEach((s) => add(head, bevelBox(0.035, 0.22, 0.30, M.skinDark, 0.01), s * 0.245, 0.17, -0.02));
  const F = 0.20;
  // brow ridge
  add(head, bevelBox(0.42, 0.045, 0.05, M.skinDark, 0.01), 0, 0.265, F + 0.005, 0.05, 0, 0);
  // big glowing amber/gold eyes
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.15, 0.15, 0.025, M.socket, 0.005), s * 0.105, 0.175, F + 0.002);
    add(head, bevelBox(0.115, 0.12, 0.026, M.glow, 0.005), s * 0.105, 0.175, F + 0.012);
    add(head, bevelBox(0.045, 0.075, 0.012, M.pupil, 0.003), s * 0.10, 0.172, F + 0.028);
    add(head, bevelBox(0.025, 0.025, 0.008, M.core, 0.002), s * 0.085, 0.205, F + 0.034);
    // subtle amber/yellow eye glow halo
    halo(head, 0xffb830, 0.17, 0.34, s * 0.105, 0.175, F + 0.05);
    add(head, bevelBox(0.08, 0.04, 0.04, M.skinLit, 0.01), s * 0.16, 0.08, F - 0.005);
  });
  // small snub nose
  add(head, bevelBox(0.07, 0.05, 0.05, M.skinLit, 0.012), 0, 0.10, F + 0.02);
  // mischievous grin with small fangs
  add(head, bevelShape([[-0.15, 0.02], [-0.10, -0.012], [0.10, -0.012], [0.16, 0.035], [0.10, 0.03], [-0.10, 0.03]], 0.018, M.mouth, 0.003), 0, 0.045, F + 0.004);
  [-0.07, 0.0, 0.07].forEach((x) => add(head, bevelBox(0.03, 0.028, 0.014, M.tooth, 0.003), x, 0.056, F + 0.016));
  add(head, cone(0.014, 0.04, M.tooth, 4), 0.12, 0.04, F + 0.016, Math.PI, 0, 0);
  // chin
  add(head, bevelBox(0.22, 0.04, 0.06, M.skinDark, 0.01), 0, 0.005, F - 0.03);

  // red headband with trailing tails
  add(head, bevelBox(0.52, 0.07, 0.42, M.band, 0.012), 0, 0.30, -0.005);
  add(head, bevelBox(0.525, 0.018, 0.425, M.bandDark, 0.004), 0, 0.27, -0.005);
  add(head, bevelBox(0.07, 0.06, 0.05, M.bandDark, 0.01), 0.0, 0.30, -0.225);
  add(head, bevelShape([[-0.03, 0], [0.03, 0], [0.045, -0.16], [0.0, -0.20], [-0.03, -0.15]], 0.015, M.band, 0.004), -0.02, 0.30, -0.25, 0.2, 0, 0.25);
  add(head, bevelShape([[-0.025, 0], [0.025, 0], [0.05, -0.12], [0.01, -0.17], [-0.03, -0.11]], 0.015, M.bandDark, 0.004), 0.03, 0.29, -0.25, 0.3, 0, -0.35);

  // pointed imp ears swept outward
  [-1, 1].forEach((s) => {
    add(head, bevelShape([[0, -0.06], [0.0, 0.06], [0.24, 0.10], [0.20, 0.0]], 0.05, M.skin, 0.01), s * 0.24, 0.20, -0.02, 0, s * -0.25, s * 0.25);
    add(head, bevelShape([[0.02, -0.03], [0.02, 0.03], [0.17, 0.06], [0.14, 0.0]], 0.052, M.earIn, 0.006), s * 0.25, 0.20, -0.02, 0, s * -0.25, s * 0.25);
  });
  // stubby horns (Lv 1-2 only; from Lv 3 the miner/foreman helmet covers the crown,
  // and the horns used to poke through the helmet shell)
  if (tier < 3) [-1, 1].forEach((s) => {
    add(head, bevelBox(0.07, 0.06, 0.07, M.horn, 0.012), s * 0.13, 0.39, -0.04);
    add(head, cone(0.035, 0.08, M.horn, 4), s * 0.14, 0.455, -0.05, -0.2, Math.PI / 4, s * -0.25);
  });

  // ------------------------------------------------------------------ ARMS
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.22, 0.52, 0);
    pivot.rotation.z = side * 0.28;
    body.add(pivot);
    add(pivot, bevelBox(0.13, 0.10, 0.13, M.skin, 0.022), 0, -0.02, 0);
    add(pivot, taperBox(0.11, 0.11, 0.10, 0.10, 0.13, M.skin), 0, -0.11, 0);
    const fore = new THREE.Group();
    fore.position.set(0, -0.18, 0);
    fore.rotation.x = -0.5;
    pivot.add(fore);
    add(fore, taperBox(0.105, 0.105, 0.10, 0.10, 0.11, M.skinDark), 0, -0.055, 0);
    const hand = new THREE.Group();
    hand.position.set(0, -0.14, 0);
    fore.add(hand);
    // right hand is rebuilt below as a closed fist gripping the pickaxe
    if (side > 0) add(hand, bevelBox(0.13, 0.10, 0.12, M.skin, 0.02), 0, 0, 0);
    if (side > 0) {
      for (const kx of [-0.04, 0, 0.04]) add(hand, bevelBox(0.03, 0.055, 0.035, M.skinLit, 0.007), kx, -0.035, 0.055, 0.4, 0, 0);
      for (const kx of [-0.04, 0, 0.04]) add(hand, cone(0.011, 0.03, M.claw, 4), kx, -0.07, 0.075, Math.PI - 0.4, 0, 0);
      add(hand, bevelBox(0.035, 0.06, 0.04, M.skinDark, 0.008), -side * 0.07, 0.0, 0.02);
    }
    return { pivot, fore, hand };
  }
  const R = makeArm(-1);
  const L = makeArm(1);
  const rightArm = R.pivot;
  const leftArm = L.pivot;

  // pickaxe in right hand, gripped upright in a closed fist
  const pick = new THREE.Group();
  {
    // Carried upright in the right fist, leaning outward and slightly forward,
    // so the shaft + head stay clear of the vest, belt and torso (Lv 1-5).
    // Grip frame: +Y runs up the shaft; the handle passes through the fist.
    pick.position.set(0, -0.01, 0.02);
    pick.rotation.x = 0.5;
    pick.rotation.z = 0.28 + 0.22;
    R.hand.add(pick);
    const grip = new THREE.Group();
    pick.add(grip);
    // palm / back of the fist on the inner-back side of the handle
    add(grip, bevelBox(0.125, 0.105, 0.06, M.skin, 0.02), 0, 0.0, -0.056);
    // wrist stub connecting the fist back to the forearm
    add(grip, bevelBox(0.10, 0.06, 0.07, M.skinDark, 0.018), 0.0, 0.055, -0.06, 0.3, 0, 0);
    // knuckle ridge along the outer side
    add(grip, bevelBox(0.045, 0.10, 0.085, M.skinLit, 0.016), -0.066, -0.002, -0.012);
    // four curled fingers wrapping from the knuckles around the front of the handle
    const fy = [0.036, 0.012, -0.012, -0.036];
    fy.forEach((y, i) => {
      add(grip, bevelBox(0.034, 0.022, 0.07, M.skin, 0.008), -0.052, y, 0.022);          // outer segment
      add(grip, bevelBox(0.075, 0.022, 0.034, M.skin, 0.008), -0.012, y, 0.05);          // front segment over the handle
      add(grip, bevelBox(0.03, 0.022, 0.04, M.skinLit, 0.007), 0.036, y, 0.034, 0, 0, 0.5); // curled fingertip
      add(grip, cone(0.009, 0.022, M.claw, 4), 0.046, y, 0.012, Math.PI / 2 + 0.6, 0, 0);
    });
    // thumb wrapping over the top/inside of the handle, opposing the fingers
    add(grip, bevelBox(0.04, 0.05, 0.06, M.skinDark, 0.012), 0.064, 0.03, -0.03);
    add(grip, bevelBox(0.036, 0.03, 0.075, M.skin, 0.01), 0.05, 0.052, 0.012, -0.25, 0, 0.35);
    add(grip, bevelBox(0.05, 0.028, 0.034, M.skinLit, 0.009), 0.012, 0.056, 0.046);
    add(grip, cone(0.009, 0.022, M.claw, 4), -0.018, 0.056, 0.05, Math.PI / 2, 0, -Math.PI / 2);
    const reinforced = tier >= 3;
    // leather-wrapped handle: leather shaft with darker spiral wrap bands
    add(pick, bevelBox(0.04, 0.62, 0.04, M.gripLeather, 0.007), 0, 0.16, 0);
    for (const y of [-0.08, -0.04, 0.0]) add(pick, bevelBox(0.046, 0.02, 0.046, M.gripWrap, 0.004), 0, y, 0);
    for (const y of [0.10, 0.18, 0.26, 0.34]) add(pick, bevelBox(0.044, 0.016, 0.044, M.gripWrap, 0.003), 0, y, 0);
    add(pick, bevelBox(0.05, 0.025, 0.05, M.brassLit, 0.005), 0, -0.155, 0);   // brass butt cap
    add(pick, bevelBox(0.07, 0.07, 0.07, reinforced ? M.iron : M.woodDark, 0.01), 0, 0.45, 0);
    // curved pick head: front spike + rear chisel
    const headMat = tier >= 4 ? M.pickEdge : M.pickSteel;
    add(pick, bevelShape([[-0.02, -0.03], [0.16, -0.045], [0.30, -0.10], [0.31, -0.06], [0.18, 0.0], [0.18, 0.035], [-0.02, 0.035]], 0.05, headMat, 0.006), 0, 0.45, 0, 0, Math.PI / 2, 0);
    add(pick, bevelShape([[0.0, -0.03], [-0.12, -0.035], [-0.22, -0.06], [-0.22, 0.03], [-0.12, 0.035], [0.0, 0.035]], 0.05, headMat, 0.006), 0, 0.45, 0, 0, Math.PI / 2, 0);
    add(pick, bevelBox(0.052, 0.012, 0.30, M.pickEdge, 0.002), 0, 0.425, 0.04);
    if (tier >= 3) {
      add(pick, bevelBox(0.075, 0.03, 0.075, M.ironDark, 0.006), 0, 0.40, 0);
      [-1, 1].forEach((s) => add(pick, bevelBox(0.014, 0.014, 0.012, M.brass, 0.003), 0, 0.45, s * 0.03));
    }
    if (tier >= 4) {
      // glowing amber veins on the steel head
      [0.08, 0.16, 0.23].forEach((z, i) => add(pick, bevelBox(0.056, 0.012, 0.018, tier >= 5 ? M.ember : M.lamp, 0.002), 0, 0.45 - i * 0.012, z, 0, 0, 0.4));
    }
    if (tier >= 5) {
      add(pick, bevelBox(0.06, 0.06, 0.06, M.gold, 0.008), 0, 0.50, 0);
      add(pick, cone(0.03, 0.08, M.ember, 4), 0, 0.57, 0);
    }
  }

  // ------------------------------------------------------------------ TIERS
  if (tier >= 2) {
    // tool belt with pouch + small gold plate on bandana front
    add(chest, bevelBox(0.10, 0.10, 0.06, M.vestDark, 0.012), 0.14, 0.02, 0.13);
    add(chest, bevelBox(0.105, 0.03, 0.065, M.vestLit, 0.006), 0.14, 0.06, 0.13);
    // brass strap rivets on the satchel flap
    for (const sx of [0.105, 0.175]) add(chest, bevelBox(0.012, 0.012, 0.008, M.brassLit, 0.002), sx, 0.06, 0.166);
    add(chest, bevelBox(0.025, 0.025, 0.012, M.brass, 0.004), 0.14, 0.035, 0.165);
    add(head, bevelBox(0.10, 0.05, 0.02, M.gold, 0.005), 0, 0.30, F + 0.015);
    add(head, bevelBox(0.04, 0.025, 0.022, M.ruby, 0.004), 0, 0.30, F + 0.022);
    // brass shoulder strap (baldric)
    add(chest, bevelBox(0.05, 0.30, 0.02, M.vestDark, 0.005), 0, 0.19, 0.15, 0, 0, 0.6);
  }
  if (tier >= 3) {
    // grey miner's helmet with glowing front lamp (Lv 3-4 only: at Lv 5 the gold
    // foreman helmet replaces it, so the iron shell never z-fights with the gold)
    if (tier < 5) {
      add(head, taperBox(0.50, 0.42, 0.40, 0.34, 0.10, M.ironLit), 0, 0.41, -0.01);
      add(head, bevelBox(0.54, 0.025, 0.46, M.iron, 0.006), 0, 0.365, -0.01);
      add(head, bevelBox(0.04, 0.06, 0.44, M.iron, 0.006), 0, 0.46, -0.01);
    }
    add(head, bevelBox(0.08, 0.07, 0.04, M.ironDark, 0.008), 0, 0.385, F + 0.03);
    add(head, bevelBox(0.055, 0.05, 0.02, M.lamp, 0.004), 0, 0.385, F + 0.055);
    // leather bracers
    for (const arm of [R, L]) {
      add(arm.fore, bevelBox(0.12, 0.07, 0.12, M.vestDark, 0.01), 0, -0.07, 0);
      // brass buckle stud on the outer face of each leather bracer
      add(arm.fore, bevelBox(0.02, 0.02, 0.01, M.brassLit, 0.004), arm === R ? -0.063 : 0.063, -0.07, 0.0);
    }
  }
  if (tier >= 4) {
    // dark iron shoulder pads with rivets + diagonal baldric with gold diamond buckle
    [-1, 1].forEach((s) => {
      const p = s < 0 ? R.pivot : L.pivot;
      add(p, bevelBox(0.17, 0.07, 0.17, M.ironDark, 0.014), s * 0.01, 0.03, 0, 0, 0, s * -0.2);
      add(p, cone(0.02, 0.06, M.ironLit, 4), s * 0.04, 0.09, 0, 0, 0, s * -0.3);
      [-0.05, 0.05].forEach((x) => add(p, bevelBox(0.018, 0.018, 0.012, M.brass, 0.003), x, 0.03, 0.088));
    });
    add(chest, bevelBox(0.06, 0.06, 0.025, M.gold, 0.005), -0.0, 0.19, 0.165, 0, 0, Math.PI / 4);
    // gold-trimmed tool pack on the back
    add(chest, bevelBox(0.24, 0.20, 0.10, M.vestDark, 0.016), 0, 0.18, -0.18);
    add(chest, bevelBox(0.25, 0.025, 0.105, M.gold, 0.005), 0, 0.27, -0.18);
  }
  if (tier >= 5) {
    // Master Foreman: gold horned helmet with ruby, red cape with gold trim, gold baldric, red-gold shoulders
    add(head, taperBox(0.51, 0.43, 0.40, 0.34, 0.10, M.goldRich), 0, 0.415, -0.01);
    add(head, bevelBox(0.55, 0.025, 0.47, M.goldRich, 0.006), 0, 0.365, -0.01);
    // polished gold brow band + brass rivets around the helmet rim
    add(head, bevelBox(0.555, 0.008, 0.475, M.brassLit, 0.002), 0, 0.365, -0.01);
    for (const sx of [-0.2, -0.1, 0.1, 0.2]) add(head, bevelBox(0.016, 0.016, 0.01, M.brassLit, 0.003), sx, 0.365, 0.228);
    // extra gem stud on the helmet crown front
    add(head, bevelBox(0.03, 0.03, 0.014, M.ruby, 0.003), 0, 0.44, 0.172, 0, 0, Math.PI / 4);
    [-1, 1].forEach((s) => add(head, cone(0.03, 0.12, M.claw, 5), s * 0.26, 0.44, -0.02, 0, 0, s * -1.1));
    add(head, bevelBox(0.05, 0.045, 0.02, M.ruby, 0.004), 0, 0.385, F + 0.058);
    [-1, 1].forEach((s) => {
      const p = s < 0 ? R.pivot : L.pivot;
      add(p, bevelBox(0.18, 0.075, 0.18, M.cape, 0.014), s * 0.01, 0.035, 0, 0, 0, s * -0.2);
      add(p, bevelBox(0.185, 0.02, 0.185, M.goldRich, 0.004), s * 0.01, -0.005, 0, 0, 0, s * -0.2);
    });
    add(chest, bevelBox(0.05, 0.05, 0.028, M.ruby, 0.004), 0, 0.19, 0.17, 0, 0, Math.PI / 4);
    // heavy brass-studded vest trim
    [-0.08, 0.08].forEach((x) => [0.22, 0.12].forEach((y) => add(chest, bevelBox(0.022, 0.022, 0.012, M.brass, 0.004), x, y, 0.16)));
    const cp = new THREE.Group();
    cp.position.set(0, 0.30, -0.15);
    cp.rotation.x = 0.12;
    chest.add(cp);
    add(cp, bevelShape([[-0.20, 0], [0.20, 0], [0.25, -0.46], [0.14, -0.41], [0.05, -0.49], [-0.05, -0.42], [-0.15, -0.48], [-0.25, -0.45]], 0.018, M.cape, 0.005), 0, 0, 0);
    [-1, 1].forEach((s) => add(cp, bevelBox(0.02, 0.46, 0.02, M.gold, 0.004), s * 0.21, -0.23, 0, 0, 0, s * 0.1));
    // glowing gold satchel
    add(chest, bevelBox(0.11, 0.10, 0.06, M.goldRich, 0.012), -0.15, 0.02, 0.13);
    add(chest, bevelBox(0.05, 0.03, 0.012, M.lamp, 0.003), -0.15, 0.02, 0.165);
  }

  if (tier > 1) root.scale.setScalar([1, 1, 1.03, 1.06, 1.09, 1.12][tier]);

  return {
    name: 'Nib',
    role: 'Imp Worker',
    group: root,
    parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
    animate(state, t, dt) {
      const out = 0.28;
      if (state === 'walk') {
        const w = Math.sin(t * 11);
        body.position.y = Math.abs(w) * 0.03;
        body.rotation.set(0.06, 0, w * 0.05);
        leftLeg.rotation.x = w * 0.6;
        rightLeg.rotation.x = -w * 0.6;
        leftArm.rotation.x = -w * 0.35;
        rightArm.rotation.x = w * 0.15;
        head.rotation.set(0, 0, 0);
      } else if (state === 'attack' || state === 'work') {
        const cyc = (t * 1.8) % 1;
        const swing = cyc < 0.4 ? -(cyc / 0.4) * 1.9 : -1.9 + ((cyc - 0.4) / 0.6) * 2.4;
        body.rotation.set(cyc > 0.4 && cyc < 0.65 ? 0.2 : 0.03, 0, 0);
        body.position.y = 0;
        rightArm.rotation.x = swing;
        leftArm.rotation.x = -swing * 0.25;
        head.rotation.set(0.08, 0, 0);
        leftLeg.rotation.x = 0.08;
        rightLeg.rotation.x = -0.08;
      } else {
        const b = Math.sin(t * 3.4);
        body.position.y = b * 0.008;
        body.rotation.set(0.0, 0, 0);
        leftArm.rotation.x = b * 0.05;
        rightArm.rotation.x = -b * 0.04;
        leftArm.rotation.z = out + b * 0.02;
        rightArm.rotation.z = -out - b * 0.02;
        head.rotation.set(0, Math.sin(t * 1.3) * 0.12, 0);
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
      }
    },
  };
}
