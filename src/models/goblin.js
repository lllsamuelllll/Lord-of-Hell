import * as THREE from '../../vendor/three.module.min.js';
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=32';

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

// Option 3 — Goblin, "Scrappy Dungeon Fighter". Detailed sculpted low-poly build.
// Convention: character faces +Z. The character's RIGHT hand (cleaver) is at -X,
// which appears on the viewer's left, as in the concept art.
export function createModel(tier = 1) {
  tier = Math.max(1, Math.min(5, Math.round(tier) || 1));
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const M = {
    skin: sculptMat(0x566a33, SM.SKIN),
    skinLit: sculptMat(0x6a8040, SM.SKIN),
    skinDark: sculptMat(0x3d4d24, SM.SKIN),
    skinDeep: sculptMat(0x2b3818, SM.SKIN),
    earIn: sculptMat(0x374420, SM.SKIN),
    socket: sculptMat(0x0d0a07, SM.SOCKET),
    mouth: sculptMat(0x160a09, SM.SOCKET),
    lip: sculptMat(0x4b3a2a, SM.SKIN),
    glow: sculptMat(0xff8a18, SM.GLOW),
    core: sculptMat(0xffeb7a, SM.GLOW_CORE),
    fang: sculptMat(0xeee4c8, SM.BONE),
    claw: sculptMat(0xd6caa6, SM.BONE),
    vest: sculptMat(0x3c322c, SM.LEATHER),
    vestLit: sculptMat(0x4a3f37, SM.LEATHER),
    vestDark: sculptMat(0x2b2420, SM.LEATHER),
    trousers: sculptMat(0x241b17, SM.CLOTH),
    strap: sculptMat(0x503c2b, SM.LEATHER),
    stitch: sculptMat(0x8a7050, SM.CLOTH),
    belt: sculptMat(0x201611, SM.LEATHER),
    brass: sculptMat(0xc9a04e, SM.BRASS),
    brassDark: sculptMat(0x7d6028, SM.BRASS),
    wrap: sculptMat(0x3b2c23, SM.LEATHER),
    wrapLit: sculptMat(0x503d2e, SM.LEATHER),
    cord: sculptMat(0x6b5436, SM.CLOTH),
    steel: sculptMat(0xa9b3bd, { ...SM.STEEL, surface: 'steel' }),
    steelMid: sculptMat(0xbcc5ce, { ...SM.STEEL, surface: 'steel' }),
    edge: sculptMat(0xf1f5f9, { ...SM.STEEL_EDGE, metalness: 0.5, roughness: 0.22 }),
    bladeSteel: sculptMat(0xc2cad2, { roughness: 0.34, metalness: 0.35, tex: 'steel', surface: 'steel' }),
    gripLeather: sculptMat(0x4a2f1e, SM.LEATHER),
    gripWrap: sculptMat(0x2e1d12, SM.LEATHER),
    spine: sculptMat(0x454b52, SM.DARK_METAL),
    iron: sculptMat(0x6e767e, SM.DARK_METAL),
    hole: sculptMat(0x0a0807, SM.SOCKET),
    wood: sculptMat(0x5c3c26, SM.WOOD),
    woodDark: sculptMat(0x3b2616, SM.WOOD),
  };

  // ------------------------------------------------------------------ LEGS
  function makeLeg(side) {
    const g = new THREE.Group();           // pivot at hip
    g.position.set(side * 0.16, 0.36, 0);   // wider combat stance
    g.rotation.z = side * 0.05;
    // dark trousers / upper leg
    add(g, taperBox(0.19, 0.19, 0.17, 0.17, 0.12, M.trousers), 0, -0.05, 0);
    // shin
    add(g, taperBox(0.18, 0.18, 0.16, 0.16, 0.22, M.skin), 0, -0.19, 0);
    // layered shin wraps with bindings
    add(g, bevelBox(0.20, 0.055, 0.20, M.wrap, 0.01), 0, -0.15, 0, 0.0, 0.1, 0.06);
    add(g, bevelBox(0.202, 0.055, 0.202, M.wrapLit, 0.01), 0, -0.205, 0, 0, -0.1, -0.05);
    add(g, bevelBox(0.205, 0.05, 0.205, M.wrap, 0.01), 0, -0.255, 0, 0, 0.05, 0.04);
    add(g, bevelBox(0.21, 0.016, 0.21, M.cord, 0.004), 0, -0.18, 0);
    add(g, bevelBox(0.212, 0.016, 0.212, M.cord, 0.004), 0, -0.23, 0);
    // ankle
    add(g, bevelBox(0.15, 0.05, 0.15, M.skinDark, 0.01), 0, -0.29, 0);
    // wide foot with knuckles
    add(g, bevelBox(0.225, 0.07, 0.26, M.skin, 0.016), 0, -0.322, 0.03);
    add(g, bevelBox(0.20, 0.03, 0.10, M.skinLit, 0.008), 0, -0.285, 0.12);
    // three toes with knuckles + curved ivory claws
    for (const tx of [-0.072, 0, 0.072]) {
      add(g, bevelBox(0.062, 0.055, 0.085, M.skinDark, 0.012), tx, -0.33, 0.185);
      add(g, bevelBox(0.05, 0.028, 0.03, M.skinLit, 0.006), tx, -0.305, 0.19);
      const claw = cone(0.021, 0.065, M.claw, 4);
      add(g, claw, tx, -0.338, 0.25, Math.PI / 2 + 0.35, 0, 0);
    }
    // outer side toe
    add(g, bevelBox(0.045, 0.045, 0.07, M.skinDark, 0.01), side * 0.125, -0.335, 0.08, 0, side * 0.5, 0);
    return g;
  }
  const leftLeg = makeLeg(1);    // character's left = +X
  const rightLeg = makeLeg(-1);
  body.add(leftLeg, rightLeg);

  // ----------------------------------------------------------------- TORSO
  const chest = new THREE.Group();
  chest.position.set(0, 0.36, 0);
  chest.rotation.x = 0.07;
  body.add(chest);

  // dark trousers / pelvis under the hem
  add(chest, taperBox(0.40, 0.30, 0.40, 0.30, 0.12, M.trousers), 0, -0.05, 0);

  // lower tunic skirt
  add(chest, taperBox(0.47, 0.35, 0.43, 0.32, 0.15, M.vestDark), 0, -0.005, 0);
  // multi-layered jagged tattered hem flaps, uneven lengths, front + sides + back
  const frontFlaps = [[-0.20, 0.12], [-0.12, 0.075], [-0.04, 0.13], [0.04, 0.09], [0.12, 0.115], [0.20, 0.07]];
  frontFlaps.forEach(([fx, len], i) => {
    add(chest, bevelShape([[-0.04, 0], [0.04, 0], [0.012, -len * 0.6], [-0.008, -len]], 0.022, i % 2 ? M.vestDark : M.vest, 0.004), fx, -0.07, 0.172);
  });
  // second layer peeking behind
  [[-0.16, 0.06], [0.0, 0.07], [0.16, 0.055]].forEach(([fx, len]) => {
    add(chest, bevelShape([[-0.035, 0], [0.035, 0], [0, -len]], 0.02, M.trousers, 0.004), fx, -0.07, 0.162);
  });
  [[-0.13, 0.1], [0.11, 0.085]].forEach(([fx, len]) => {
    add(chest, bevelShape([[-0.04, 0], [0.04, 0], [0, -len]], 0.022, M.vestDark, 0.004), fx, -0.07, -0.172, 0, Math.PI, 0);
  });
  [-1, 1].forEach((s) => {
    add(chest, bevelShape([[-0.04, 0], [0.04, 0], [0.005, -0.1]], 0.022, M.vestDark, 0.004), s * 0.235, -0.07, 0.02, 0, Math.PI / 2, 0);
  });

  // main vest body, wider shoulders
  add(chest, taperBox(0.43, 0.32, 0.52, 0.35, 0.36, M.vest), 0, 0.20, 0);
  // paneled chest leather with stitch marks
  [-1, 1].forEach((s) => {
    add(chest, bevelBox(0.15, 0.22, 0.018, M.vestLit, 0.005), s * 0.10, 0.22, 0.176);
    for (let i = 0; i < 5; i++) add(chest, bevelBox(0.01, 0.018, 0.006, M.stitch, 0.002), s * 0.168, 0.13 + i * 0.042, 0.187);
  });
  // layered shoulder / collar trim
  add(chest, bevelBox(0.60, 0.09, 0.36, M.vestLit, 0.024), 0, 0.365, 0);
  add(chest, bevelBox(0.56, 0.035, 0.37, M.vestDark, 0.01), 0, 0.318, 0);
  add(chest, bevelBox(0.24, 0.05, 0.06, M.vestLit, 0.012), 0, 0.40, 0.14);  // collar front
  add(chest, bevelBox(0.24, 0.05, 0.06, M.vestDark, 0.012), 0, 0.40, -0.14); // collar back
  [-1, 1].forEach((s) => {
    add(chest, bevelBox(0.13, 0.07, 0.30, M.vestDark, 0.016), s * 0.27, 0.40, 0, 0, 0, s * -0.12); // shoulder pads
  });

  // diagonal leather chest strap with rivets
  add(chest, bevelBox(0.42, 0.058, 0.022, M.strap, 0.006), 0.0, 0.22, 0.19, 0, 0, -0.72);
  for (let i = -2; i <= 2; i++) {
    const t = i / 2;
    add(chest, bevelBox(0.018, 0.018, 0.012, M.brass, 0.004), t * 0.14 - 0.012, 0.22 + t * 0.12 + 0.016, 0.204);
  }
  for (let i = -3; i <= 3; i++) {
    const t = i / 3;
    add(chest, bevelBox(0.008, 0.014, 0.006, M.stitch, 0.002), t * 0.15 + 0.018, 0.22 + t * 0.13 - 0.018, 0.203, 0, 0, -0.72);
  }
  add(chest, bevelBox(0.06, 0.03, 0.38, M.strap, 0.006), -0.15, 0.425, 0);
  add(chest, bevelBox(0.058, 0.36, 0.022, M.strap, 0.006), -0.02, 0.21, -0.182, 0, 0, -0.72);

  // chunky belt
  add(chest, bevelBox(0.49, 0.09, 0.37, M.belt, 0.014), 0, 0.05, 0);
  add(chest, bevelBox(0.495, 0.014, 0.375, M.vestDark, 0.003), 0, 0.088, 0);
  // belt holes
  for (const hx of [0.12, 0.16, 0.20]) add(chest, bevelBox(0.012, 0.012, 0.006, M.hole, 0.002), hx, 0.05, 0.187);
  // beveled brass buckle + prong + keeper loop
  add(chest, bevelBox(0.125, 0.09, 0.032, M.brass, 0.008), -0.005, 0.05, 0.196);
  add(chest, bevelBox(0.075, 0.046, 0.034, M.belt, 0.004), -0.005, 0.05, 0.198);
  add(chest, bevelBox(0.012, 0.06, 0.04, M.brass, 0.003), -0.005, 0.05, 0.20);   // prong
  add(chest, bevelBox(0.022, 0.075, 0.03, M.strap, 0.005), 0.085, 0.05, 0.19);   // keeper loop
  // PS2/PSP bling: hammered brass corner studs on the buckle + brass belt studs
  for (const [bx, by] of [[-0.052, 0.03], [0.042, 0.03], [-0.052, -0.03], [0.042, -0.03]]) add(chest, bevelBox(0.014, 0.014, 0.008, M.brass, 0.003), bx - 0.005, 0.05 + by, 0.214);
  for (const sx of [-0.13, -0.19, 0.13]) add(chest, bevelBox(0.016, 0.016, 0.008, M.brass, 0.003), sx, 0.05, 0.188);
  // belt pouch on character's left hip (+X)
  add(chest, bevelBox(0.09, 0.10, 0.07, M.vestLit, 0.012), 0.24, 0.02, 0.07);
  add(chest, bevelBox(0.095, 0.035, 0.075, M.strap, 0.008), 0.24, 0.065, 0.07);

  // neck
  add(chest, bevelBox(0.17, 0.08, 0.16, M.skinDark, 0.015), 0, 0.43, 0.01);

  // ------------------------------------------------------------------ HEAD
  const head = new THREE.Group();
  head.position.set(0, 0.80, 0.03);
  head.rotation.x = 0.08;
  body.add(head);

  // multi-plane cranium
  add(head, taperBox(0.40, 0.37, 0.47, 0.41, 0.38, M.skin), 0, 0.20, 0);
  // beveled crown ridge (layered plates)
  add(head, taperBox(0.47, 0.41, 0.43, 0.37, 0.05, M.skin), 0, 0.405, -0.005);
  add(head, taperBox(0.43, 0.37, 0.38, 0.32, 0.035, M.skinLit), 0, 0.445, -0.008);
  add(head, taperBox(0.37, 0.31, 0.30, 0.25, 0.025, M.skinLit), 0, 0.474, -0.01);
  // crown facet ridges running front-to-back
  [-1, 1].forEach((s) => add(head, bevelBox(0.03, 0.025, 0.30, M.skin, 0.006), s * 0.11, 0.44, -0.01, 0, 0, s * 0.25));
  // side temple plates
  [-1, 1].forEach((s) => add(head, bevelBox(0.035, 0.16, 0.26, M.skinDark, 0.01), s * 0.232, 0.27, -0.03));

  const F = 0.205;
  // heavy angled angry brow plates overhanging the sockets
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.22, 0.065, 0.10, M.skinDark, 0.014), s * 0.115, 0.352, F + 0.005, 0.1, 0, s * 0.22);
  });
  add(head, bevelBox(0.06, 0.07, 0.07, M.skinDeep, 0.01), 0, 0.335, F + 0.035); // furrowed centre
  add(head, bevelBox(0.018, 0.05, 0.02, M.skinLit, 0.004), -0.018, 0.34, F + 0.07, 0, 0, 0.2);
  add(head, bevelBox(0.018, 0.05, 0.02, M.skinLit, 0.004), 0.018, 0.34, F + 0.07, 0, 0, -0.2);

  // deep dark recessed sockets + glowing eyes with hot cores
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.165, 0.15, 0.03, M.socket, 0.006), s * 0.115, 0.236, F + 0.004);
    add(head, bevelBox(0.17, 0.016, 0.04, M.skinDeep, 0.004), s * 0.115, 0.152, F + 0.012); // lower socket rim
    add(head, bevelBox(0.13, 0.008, 0.03, M.glow, 0.002), s * 0.115, 0.162, F + 0.022); // warm amber bounce on lower rim
    add(head, bevelBox(0.100, 0.096, 0.03, M.glow, 0.006), s * 0.115, 0.232, F + 0.022);
    // crisp black slit pupil + small hot glint
    halo(head, tier >= 4 ? 0xffb030 : 0xffa028, 0.15, 0.38, s * 0.115, 0.232, F + 0.05);
    add(head, bevelBox(0.026, 0.074, 0.012, M.hole, 0.003), s * 0.112, 0.230, F + 0.039);
    add(head, bevelBox(0.014, 0.016, 0.008, M.core, 0.002), s * 0.100, 0.256, F + 0.041);
    // dark brow-shadow rim along the top of the eye
    add(head, bevelBox(0.104, 0.018, 0.034, M.skinDeep, 0.003), s * 0.115, 0.284, F + 0.026);
    // cheekbones
    add(head, bevelBox(0.10, 0.055, 0.05, M.skinLit, 0.012), s * 0.17, 0.155, F - 0.005, 0, 0, s * 0.15);
    add(head, bevelBox(0.02, 0.07, 0.02, M.skinDeep, 0.004), s * 0.13, 0.12, F + 0.012, 0, 0, s * 0.35); // cheek furrow
  });

  // hooked goblin nose: bridge, hook bulb, nostrils
  add(head, taperBox(0.06, 0.05, 0.085, 0.06, 0.12, M.skin), 0, 0.20, F + 0.03, -0.2, 0, 0);
  add(head, bevelBox(0.035, 0.10, 0.03, M.skinLit, 0.006), 0, 0.21, F + 0.065, -0.2, 0, 0);
  add(head, bevelBox(0.115, 0.065, 0.095, M.skin, 0.016), 0, 0.118, F + 0.078, 0.28, 0, 0);
  add(head, bevelBox(0.05, 0.03, 0.03, M.skinLit, 0.008), 0, 0.125, F + 0.125);
  [-1, 1].forEach((s) => add(head, bevelBox(0.028, 0.022, 0.018, M.skinDeep, 0.004), s * 0.04, 0.098, F + 0.118));

  // grimacing mouth: dark interior, lip ridges, angled fangs
  add(head, bevelShape([[-0.16, 0.022], [-0.12, -0.014], [0.12, -0.014], [0.16, 0.022], [0.12, 0.038], [-0.12, 0.038]], 0.02, M.mouth, 0.004), 0, 0.064, F + 0.004);
  add(head, bevelBox(0.26, 0.018, 0.025, M.skinDark, 0.004), 0, 0.098, F + 0.012); // upper lip ridge
  add(head, bevelBox(0.22, 0.016, 0.025, M.lip, 0.004), 0, 0.036, F + 0.012);     // lower lip ridge
  [-1, 1].forEach((s) => {
    add(head, cone(0.021, 0.072, M.fang, 4), s * 0.078, 0.078, F + 0.024, 0, Math.PI / 4, s * -0.12);
    add(head, bevelBox(0.02, 0.012, 0.02, M.mouth, 0.003), s * 0.15, 0.08, F + 0.012); // grimace corner
  });
  // jaw ridge + chin
  [-1, 1].forEach((s) => add(head, bevelBox(0.12, 0.04, 0.05, M.skinDark, 0.01), s * 0.13, 0.02, F - 0.05, 0, s * 0.3, 0));
  add(head, bevelBox(0.18, 0.05, 0.07, M.skin, 0.012), 0, 0.008, F - 0.015);
  // jaw block under
  add(head, taperBox(0.34, 0.33, 0.41, 0.37, 0.07, M.skinDark), 0, 0.02, 0.0);

  // notched, stepped bat-ears swept outward and back
  function ear(s) {
    const e = new THREE.Group();
    e.position.set(s * 0.21, 0.27, -0.03);
    // stepped / notched silhouette, longer and wider
    const outline = [
      [0.0, -0.09], [0.10, -0.075], [0.14, -0.095], [0.20, -0.06], [0.30, -0.035],
      [0.40, 0.03], [0.33, 0.045], [0.30, 0.03], [0.25, 0.075], [0.18, 0.07],
      [0.15, 0.095], [0.08, 0.09], [0.0, 0.095],
    ].map(([x, y]) => [s * x, y]);
    e.add(bevelShape(outline, 0.055, M.skin, 0.012));
    // dark inner ear hollow
    const innerPts = [[0.04, -0.05], [0.14, -0.04], [0.27, 0.0], [0.16, 0.045], [0.04, 0.05]].map(([x, y]) => [s * x, y]);
    const inner = bevelShape(innerPts, 0.012, M.earIn, 0.003);
    inner.position.z = 0.028;
    inner.castShadow = false;
    e.add(inner);
    // layered top and bottom ridges
    const topRidge = bevelShape([[0.02, 0.06], [0.12, 0.065], [0.15, 0.085], [0.24, 0.055], [0.12, 0.045], [0.02, 0.04]].map(([x, y]) => [s * x, y]), 0.062, M.skinLit, 0.006);
    e.add(topRidge);
    const botRidge = bevelShape([[0.02, -0.065], [0.12, -0.055], [0.22, -0.04], [0.30, -0.02], [0.20, -0.03], [0.10, -0.04], [0.02, -0.045]].map(([x, y]) => [s * x, y]), 0.062, M.skinDark, 0.006);
    e.add(botRidge);
    // inner ridge lines
    const vein = bevelShape([[0.05, -0.005], [0.22, 0.012], [0.22, 0.022], [0.05, 0.006]].map(([x, y]) => [s * x, y]), 0.07, M.skinDark, 0.003);
    e.add(vein);
    e.rotation.z = s * 0.2;
    e.rotation.y = -s * 0.40;
    head.add(e);
  }
  ear(-1);
  ear(1);

  // ------------------------------------------------------- ARMS & WEAPONS
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.30, 0.71, 0.0);
    pivot.rotation.z = side * 0.50;    // ~30° outward
    pivot.rotation.x = -0.22;
    body.add(pivot);

    // deltoid
    add(pivot, bevelBox(0.19, 0.13, 0.19, M.skin, 0.03), side * 0.01, -0.03, 0);
    add(pivot, bevelBox(0.15, 0.04, 0.16, M.skinLit, 0.012), side * 0.01, 0.035, 0);
    // bicep
    add(pivot, taperBox(0.14, 0.14, 0.17, 0.17, 0.17, M.skin), 0, -0.15, 0);
    add(pivot, bevelBox(0.08, 0.10, 0.06, M.skinLit, 0.015), 0, -0.15, 0.07);
    // elbow
    const fore = new THREE.Group();
    fore.position.set(0, -0.25, 0);
    fore.rotation.x = -0.45;           // bent elbow, hands forward
    fore.rotation.z = -side * 0.18;    // bring forearms slightly back inward
    pivot.add(fore);
    add(fore, bevelBox(0.13, 0.06, 0.13, M.skinDark, 0.015), 0, 0.0, 0);
    // forearm
    add(fore, taperBox(0.15, 0.15, 0.13, 0.13, 0.15, M.skin), 0, -0.08, 0);
    // ribbed layered bracer with cord wraps
    add(fore, bevelBox(0.165, 0.05, 0.165, M.wrap, 0.01), 0, -0.045, 0);
    add(fore, bevelBox(0.17, 0.05, 0.17, M.wrapLit, 0.01), 0, -0.095, 0);
    add(fore, bevelBox(0.165, 0.045, 0.165, M.wrap, 0.01), 0, -0.14, 0);
    for (const cy of [-0.07, -0.118]) add(fore, bevelBox(0.176, 0.014, 0.176, M.cord, 0.003), 0, cy, 0, 0, 0.2, 0);
    add(fore, bevelBox(0.03, 0.12, 0.012, M.cord, 0.003), 0.0, -0.095, 0.088);

    // chunky 4-fingered hand gripping hilt
    const hand = new THREE.Group();
    hand.position.set(0, -0.21, 0.0);
    fore.add(hand);
    add(hand, bevelBox(0.15, 0.11, 0.14, M.skin, 0.02), 0, 0, 0.0);
    // knuckles
    for (const kx of [-0.05, -0.017, 0.017, 0.05]) add(hand, bevelBox(0.028, 0.03, 0.035, M.skinLit, 0.007), kx, -0.005, 0.078);
    // fingers curling around the grip
    for (const kx of [-0.05, -0.017, 0.017, 0.05]) add(hand, bevelBox(0.028, 0.07, 0.035, M.skin, 0.007), kx, -0.045, 0.07, 0.5, 0, 0);
    // thumb
    add(hand, bevelBox(0.04, 0.075, 0.045, M.skinDark, 0.01), -side * 0.08, -0.01, 0.03, 0.3, 0, side * 0.3);
    return { pivot, fore, hand };
  }
  const R = makeArm(-1);
  const L = makeArm(1);
  const rightArm = R.pivot;
  const leftArm = L.pivot;

  // --- bright forged-steel butcher cleaver in the right hand
  let cleaverW = null;
  {
    const w = new THREE.Group();
    cleaverW = w;
    w.position.set(0, -0.02, 0.02);
    w.rotation.x = 0.67;     // cancel arm + elbow forward tilt
    w.rotation.z = 0.32;     // cancel outward tilt
    R.hand.add(w);
    const tilt = 0.32;
    const hg = new THREE.Group();
    hg.rotation.z = tilt;   // tip droops outward-down
    w.add(hg);
    // wrapped leather grip with wrap bands + brass pommel + riveted bolster
    add(hg, bevelBox(0.16, 0.05, 0.05, M.gripLeather, 0.008), -0.07, 0, 0);
    for (const gx of [-0.03, -0.07, -0.11]) add(hg, bevelBox(0.014, 0.056, 0.056, M.gripWrap, 0.003), gx, 0, 0);
    add(hg, bevelBox(0.03, 0.062, 0.062, M.brass, 0.006), -0.165, 0, 0);
    add(hg, bevelBox(0.035, 0.075, 0.07, M.spine, 0.006), 0.02, 0, 0);   // bolster
    for (const sz of [-1, 1]) add(hg, bevelBox(0.016, 0.016, 0.006, M.brass, 0.003), 0.02, 0, sz * 0.037);

    // blade outline in hg local XY, extending along -X
    const outline = [
      [0.03, -0.12], [-0.34, -0.20], [-0.40, -0.17], [-0.41, -0.05], [-0.40, 0.10], [-0.34, 0.15], [0.03, 0.125],
    ];
    const hole = [];
    const hx = -0.34, hy = -0.02, r = 0.024;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; hole.push([hx + Math.cos(a) * r, hy + Math.sin(a) * r]); }
    const blade = new THREE.Group();
    blade.position.set(-0.0, 0, 0);
    hg.add(blade);
    blade.add(bevelShape(outline, 0.03, M.bladeSteel, 0.006, [hole]));
    // notched cutting edge: bright honed strip with small notches
    blade.add(bevelShape([
      [0.03, -0.12], [-0.10, -0.148], [-0.12, -0.13], [-0.14, -0.156], [-0.34, -0.20], [-0.40, -0.17],
      [-0.40, -0.145], [-0.34, -0.172], [-0.14, -0.13], [-0.12, -0.105], [-0.10, -0.122], [0.03, -0.095],
    ], 0.036, M.edge, 0.004));
    // dark spine
    blade.add(bevelShape([[0.03, 0.095], [-0.34, 0.12], [-0.40, 0.07], [-0.40, 0.10], [-0.34, 0.15], [0.03, 0.125]], 0.036, M.spine, 0.004));
    // brushed highlight band
    blade.add(bevelShape([[-0.02, 0.02], [-0.30, -0.01], [-0.30, 0.02], [-0.02, 0.05]], 0.033, M.edge, 0.002));
    for (const sz of [-1, 1]) add(blade, bevelBox(0.036, 0.036, 0.004, M.hole, 0.001), hx, hy, sz * 0.0175);
    // fuller line
    blade.add(bevelShape([[-0.04, 0.07], [-0.30, 0.06], [-0.30, 0.075], [-0.04, 0.085]], 0.033, M.steelMid, 0.002));
  }

  // --- broad jagged steel dagger in the left hand
  let swordW = null;
  {
    const w = new THREE.Group();
    swordW = w;
    w.position.set(0, -0.02, 0.02);
    w.rotation.x = 0.67;
    w.rotation.z = 0.32;
    L.hand.add(w);
    const tilt = 0.35;
    const hg = new THREE.Group();
    hg.rotation.z = -tilt;
    hg.rotation.y = -0.35;   // angle forward
    w.add(hg);
    // wrapped leather grip + pommel
    add(hg, bevelBox(0.13, 0.045, 0.045, M.gripLeather, 0.007), -0.075, 0, 0);
    for (const gx of [-0.04, -0.075, -0.11]) add(hg, bevelBox(0.012, 0.05, 0.05, M.cord, 0.003), gx, 0, 0);
    add(hg, bevelBox(0.03, 0.06, 0.06, M.iron, 0.006), -0.155, 0, 0);
    // wide notched iron crossguard
    add(hg, bevelBox(0.035, 0.19, 0.05, M.iron, 0.006), 0.0, 0, 0);
    add(hg, bevelBox(0.04, 0.05, 0.055, M.spine, 0.006), 0.0, 0.095, 0);
    add(hg, bevelBox(0.04, 0.05, 0.055, M.spine, 0.006), 0.0, -0.095, 0);

    // broad blade along +X with serrated lower edge and clipped tip
    const outline = [
      [0.015, 0.065], [0.22, 0.06], [0.34, 0.038], [0.46, 0.0],
      [0.31, -0.03], [0.29, -0.055], [0.26, -0.04], [0.23, -0.065], [0.20, -0.045],
      [0.17, -0.07], [0.14, -0.05], [0.11, -0.07], [0.08, -0.055], [0.015, -0.065],
    ];
    hg.add(bevelShape(outline, 0.026, M.bladeSteel, 0.005));
    // central ridge / fuller
    hg.add(bevelShape([[0.03, -0.006], [0.34, -0.004], [0.36, 0.0], [0.33, 0.006], [0.03, 0.01]], 0.034, M.edge, 0.002));
    hg.add(bevelShape([[0.03, -0.03], [0.25, -0.028], [0.25, -0.018], [0.03, -0.02]], 0.03, M.steelMid, 0.002));
    // bright honed edge on the top edge
    hg.add(bevelShape([[0.015, 0.06], [0.20, 0.055], [0.30, 0.035], [0.40, 0.0], [0.30, 0.018], [0.20, 0.038], [0.015, 0.042]], 0.03, M.edge, 0.003));
  }


  // ------------------------------------------------------------------ TIERS (Lv 2–5). Lv 1 is untouched.
  if (tier >= 2) {
    const iron = sculptMat(0x454b52, SM.DARK_METAL);
    const ironLit = sculptMat(0x646c74, SM.DARK_METAL);
    const ironDark = sculptMat(0x34393f, SM.DARK_METAL);
    const spike = sculptMat(0xc9d1d8, SM.STEEL_EDGE);
    const brass = sculptMat(0xc9a04e, SM.BRASS);
    const ember = sculptMat(0xff6a1a, { roughness: 0.3, metalness: 0.1, emissive: 0xff5a10, emissiveIntensity: 2.4, grain: false });
    const cape = sculptMat(0x6a1a1e, SM.CLOTH);
    const sash = sculptMat(0x6e2a22, SM.CLOTH);
    const leather = sculptMat(0x3a2b22, SM.LEATHER);

    // Lv 2: studded iron shoulder guard on the cleaver shoulder (-X) + iron bracer bands
    add(R.pivot, bevelBox(0.24, 0.11, 0.25, iron, 0.02), -0.05, 0.04, 0, 0, 0, 0.35);
    add(R.pivot, bevelBox(0.25, 0.035, 0.26, ironLit, 0.008), -0.05, -0.02, 0, 0, 0, 0.35);
    add(R.pivot, bevelBox(0.20, 0.03, 0.21, ironLit, 0.008), -0.05, 0.10, 0, 0, 0, 0.35);
    add(R.pivot, cone(0.025, 0.07, spike, 4), -0.06, 0.11, 0, 0, 0, 0.3);
    for (const rx of [-0.13, 0.03]) for (const rz of [-0.09, 0.09]) add(R.pivot, bevelBox(0.018, 0.018, 0.01, brass, 0.003), -0.05 + rx, 0.04 + 0.056 - rx * 0.0, rz, 0, 0, 0.35);
    for (const arm of [R, L]) {
      add(arm.fore, bevelBox(0.18, 0.09, 0.18, iron, 0.012), 0, -0.095, 0);
      for (const sz of [-1, 1]) add(arm.fore, bevelBox(0.018, 0.018, 0.008, brass, 0.003), sz * 0.092, -0.095, 0);
      for (const a of [-0.03, 0.025]) for (const sx of [-0.05, 0.05]) add(arm.fore, cone(0.018, 0.05, spike, 4), sx, -0.095 + a, 0.10, Math.PI / 2, 0, 0);
    }

    if (tier >= 3) {
      // horned scrap-iron helm + reinforced leather breastplate
      add(head, taperBox(0.42, 0.37, 0.30, 0.26, 0.13, iron), 0, 0.52, -0.015);
      add(head, bevelBox(0.44, 0.03, 0.39, ironDark, 0.008), 0, 0.465, -0.015);
      
      add(head, bevelBox(0.30, 0.035, 0.04, ironLit, 0.008), 0, 0.47, 0.175);
      [-1, 1].forEach((s) => add(head, cone(0.04, 0.16, ironLit, 5), s * 0.22, 0.57, -0.03, 0, 0, s * -0.7));
      add(chest, bevelBox(0.40, 0.24, 0.03, leather, 0.008), 0, 0.30, 0.19);
      for (const [sx, sy] of [[-0.16, 0.38], [0.16, 0.38], [-0.16, 0.22], [0.16, 0.22]]) add(chest, bevelBox(0.025, 0.025, 0.012, brass, 0.004), sx, sy, 0.21);
      add(chest, bevelBox(0.04, 0.24, 0.035, iron, 0.006), 0, 0.30, 0.205);
      for (const sx of [-0.12, -0.04, 0.04, 0.12]) add(head, bevelBox(0.016, 0.016, 0.01, brass, 0.003), sx, 0.47, 0.198);
      for (const s of [-1, 1]) for (const sz of [-0.1, 0.1]) add(head, bevelBox(0.01, 0.016, 0.016, brass, 0.003), s * 0.2, 0.5, -0.015 + sz);
      add(chest, bevelBox(0.06, 0.045, 0.014, brass, 0.005), 0, 0.30, 0.226);
    }
    if (tier >= 4) {
      // twin-horned war helm spikes, spiked steel pauldrons on both shoulders, crimson-brown sash
      [-1, 1].forEach((s) => {
        add(head, cone(0.03, 0.12, ironDark, 4), s * 0.29, 0.63, -0.05, 0, 0, s * -1.1);
        add(s < 0 ? R.pivot : L.pivot, bevelBox(0.22, 0.10, 0.23, ironDark, 0.02), s * 0.01, 0.03, 0, 0, 0, s * -0.2);
        add(s < 0 ? R.pivot : L.pivot, cone(0.03, 0.12, spike, 4), s * 0.09, 0.11, 0, 0, 0, s * -0.6);
        for (const rz of [-0.08, 0.08]) add(s < 0 ? R.pivot : L.pivot, bevelBox(0.016, 0.016, 0.008, brass, 0.003), s * 0.01 + s * 0.1, 0.035, rz);
      });
      add(chest, bevelBox(0.46, 0.07, 0.03, sash, 0.006), 0, 0.13, 0.2, 0, 0, 0.55);
    }
    if (tier >= 5) {
      // Goblin Warlord: crowned iron warhelm, trophy pauldrons, ragged crimson cape
      add(head, bevelBox(0.43, 0.035, 0.38, brass, 0.008), 0, 0.555, -0.015);
      for (const sx of [-0.14, 0, 0.14]) add(head, cone(0.028, sx === 0 ? 0.10 : 0.07, brass, 4), sx, 0.60, 0.15);
      for (const sx of [-0.07, 0.07]) add(head, bevelBox(0.016, 0.016, 0.01, sculptMat(0xf0cc6a, SM.BRASS), 0.003), sx, 0.555, 0.178);
      // crimson waist sash with gold clasp over the belt
      add(chest, bevelBox(0.50, 0.05, 0.385, sash, 0.008), 0, 0.105, 0);
      add(chest, bevelBox(0.07, 0.06, 0.02, brass, 0.006), -0.06, 0.105, 0.2);
      add(chest, bevelBox(0.04, 0.03, 0.012, sculptMat(0x3a1214, SM.CLOTH), 0.003), -0.06, 0.105, 0.212);
      [-1, 1].forEach((s) => {
        const p = s < 0 ? R.pivot : L.pivot;
        add(p, bevelBox(0.10, 0.09, 0.10, sculptMat(0xd8cbaa, SM.BONE), 0.018), s * 0.06, 0.13, -0.02);
        [-1, 1].forEach((q) => add(p, bevelBox(0.022, 0.022, 0.01, ironDark, 0.002), s * 0.06 + q * 0.025, 0.14, 0.035));
        // gold-trimmed shoulder spike rising behind the trophy skull
        add(p, cone(0.024, 0.11, brass, 4), s * 0.06, 0.22, -0.06, -0.35, 0, s * -0.3);
      });
      const cp = new THREE.Group();
      cp.position.set(0, 0.40, -0.17);
      cp.rotation.x = 0.15;
      chest.add(cp);
      add(cp, bevelShape([[-0.24, 0], [0.24, 0], [0.30, -0.62], [0.18, -0.55], [0.08, -0.66], [-0.02, -0.57], [-0.12, -0.67], [-0.22, -0.56], [-0.30, -0.62]], 0.02, cape, 0.005), 0, 0, 0);
    }
  }

  if (tier > 1) root.scale.setScalar([1, 1, 1.03, 1.06, 1.09, 1.12][tier]);

  return {
    name: 'Goblin',
    role: 'Lv 1 Candidate #3',
    group: root,
    parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
    animate(state, t, dt) {
      const out = 0.50;
      if (state !== 'attack') {
        if (cleaverW) { cleaverW.rotation.y = 0; cleaverW.rotation.z = 0.32; }
        if (swordW) { swordW.rotation.y = 0; swordW.rotation.z = 0.32; }
      }
      if (state === 'walk') {
        const w = Math.sin(t * 9.5);
        body.position.y = Math.abs(w) * 0.035;
        body.rotation.set(0.08, 0, w * 0.04);
        leftLeg.rotation.x = w * 0.55;
        rightLeg.rotation.x = -w * 0.55;
        leftArm.rotation.x = -0.22 - w * 0.4;
        rightArm.rotation.x = -0.22 + w * 0.4;
        leftArm.rotation.z = out;
        rightArm.rotation.z = -out;
        head.rotation.set(0.08, 0, 0);
      } else if (state === 'attack') {
        // ?v=32: unmistakable snappy OVERHEAD-DOWN sword chop with leftArm (+X, pointy serrated sword).
        // rightArm (wide cleaver) stays completely calm & braced low at his side.
        const cyc = ((t * 1.7) % 1 + 1) % 1;
        const ease = (k) => k * k * (3 - 2 * k);
        let swing, lean, twist;
        if (cyc < 0.18) {
          // Fast snappy raise overhead
          const k = ease(cyc / 0.18);
          swing = -0.30 - k * 2.15; // -> -2.45 overhead
          lean = -k * 0.10;
          twist = -k * 0.14;
        } else if (cyc < 0.38) {
          // Powerful downward-forward overhead chop
          const k = (cyc - 0.18) / 0.20;
          const e = 1 - Math.pow(1 - k, 3);
          swing = -2.45 + e * 2.15; // -> -0.30 forward/down impact
          lean = -0.10 + e * 0.38;  // -> +0.28 forward lunge
          twist = -0.14 + e * 0.32; // -> +0.18 follow-through
        } else if (cyc < 0.52) {
          // Crisp impact hold
          swing = -0.30;
          lean = 0.28;
          twist = 0.18;
        } else {
          // Smooth recovery to ready stance
          const k = ease((cyc - 0.52) / 0.48);
          swing = -0.30 + k * 0.08;
          lean = 0.28 * (1 - k);
          twist = 0.18 * (1 - k);
        }
        let g;
        if (cyc < 0.10) g = ease(cyc / 0.10);
        else if (cyc < 0.85) g = 1;
        else g = 1 - ease((cyc - 0.85) / 0.15);
        if (swordW) {
          swordW.rotation.y = g * -1.35;    // turn serrated blade into vertical forward slash plane
          swordW.rotation.z = 0.32 - g * 0.67;
        }
        if (cleaverW) { cleaverW.rotation.y = 0; cleaverW.rotation.z = 0.32; }
        body.rotation.set(lean, twist, 0);
        body.position.y = 0;
        leftArm.rotation.x = swing;
        leftArm.rotation.z = out - g * 0.34;      // vertical chop plane
        rightArm.rotation.x = -0.12;              // wide cleaver held calm & low at his side
        rightArm.rotation.z = -out - 0.08;
        head.rotation.set(0.08 + lean * 0.25, -twist * 0.4, 0);
        leftLeg.rotation.x = -0.12 - lean * 0.25;
        rightLeg.rotation.x = 0.12 + lean * 0.25;
      } else {
        const b = Math.sin(t * 3.2);
        body.position.y = b * 0.01;
        body.rotation.set(0.02, 0, 0);
        rightArm.rotation.x = -0.22 + b * 0.05;
        leftArm.rotation.x = -0.22 - b * 0.05;
        rightArm.rotation.z = -out + b * 0.02;
        leftArm.rotation.z = out - b * 0.02;
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        head.rotation.set(0.08, Math.sin(t * 1.8) * 0.14, 0);
      }
    },
  };
}
