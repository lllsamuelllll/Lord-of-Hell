import * as THREE from '../../vendor/three.module.min.js';

// Soft additive glow halo texture for the eye sockets (PS2/PSP polish).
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
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=44';

// Option 1 — Skeleton, "Scrappy Melee Fighter". Rebuilt from scratch in the
// locked sculpted hero style (sculpt-kit), with Lv 1–5 upgrades.
// Convention: faces +Z. Character's RIGHT hand (sword) is at -X (viewer's left),
// shield in the LEFT hand at +X (viewer's right), as in the concept art.
const BLADE_READY = -0.25; // idle/walk: nearly upright, ~80° above horizontal, ~10° forward (+Z) — matches Samuel's green line

export function createModel(tier = 1) {
  tier = Math.max(1, Math.min(5, Math.round(tier) || 1));
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const M = {
    bone: sculptMat(0xd8cbaa, SM.BONE),
    boneLit: sculptMat(0xe8dcbc, SM.BONE),
    boneDark: sculptMat(0xa89878, SM.BONE),
    boneDeep: sculptMat(0x6e624c, SM.BONE),
    socket: sculptMat(0x070605, SM.SOCKET),
    glow: sculptMat(tier >= 4 ? 0xffa020 : 0xff8a18, { ...SM.GLOW, emissiveIntensity: tier >= 4 ? 3.2 : 2.4 }),
    core: sculptMat(0xffeb7a, SM.GLOW_CORE),
    tunic: sculptMat(0x262228, SM.CLOTH),
    tunicLit: sculptMat(0x332e36, SM.CLOTH),
    tunicDark: sculptMat(0x1a171c, SM.CLOTH),
    rib: sculptMat(0xcfc2a2, SM.BONE),
    belt: sculptMat(0x3a281c, SM.LEATHER),
    brass: sculptMat(0xa8843f, SM.BRASS),
    brassDark: sculptMat(0x6e5526, SM.BRASS),
    iron: sculptMat(0x555c64, SM.DARK_METAL),
    ironLit: sculptMat(0x737b84, SM.DARK_METAL),
    ironDark: sculptMat(0x34393f, SM.DARK_METAL),
    steel: sculptMat(tier >= 4 ? 0x9aa2ab : 0xc2cad2, { ...SM.STEEL, metalness: 0.35, roughness: 0.34 }),
    edge: sculptMat(0xf1f5f9, { ...SM.STEEL_EDGE, metalness: 0.55, roughness: 0.22 }),
    bladeStd: new THREE.MeshStandardMaterial({ color: 0xdfe5ec, roughness: 0.42, metalness: 0.0, envMapIntensity: 0.0, emissive: 0x3a4048, emissiveIntensity: 0.6 }),
    blade: sculptMat(0xd6dde4, { roughness: 0.38, metalness: 0.25, tex: 'steel', surface: 'steel' }),
    ember: sculptMat(0xff6a1a, { roughness: 0.3, metalness: 0.1, emissive: 0xff5a10, emissiveIntensity: 2.6, grain: false }),
    rune: sculptMat(0xffb040, { roughness: 0.3, metalness: 0.1, emissive: 0xff8a1a, emissiveIntensity: 2.2, grain: false }),
    wood: sculptMat(0x6a4528, SM.WOOD),
    woodLit: sculptMat(0x7d5532, SM.WOOD),
    woodDark: sculptMat(0x4a2f1b, SM.WOOD),
    leather: sculptMat(0x3b2a20, SM.LEATHER),
    cape: sculptMat(tier >= 5 ? 0x6e1620 : 0x5a141c, SM.CLOTH),
    capeDark: sculptMat(0x3e0e14, SM.CLOTH),
    gold: sculptMat(0xd9ad48, SM.BRASS),
  };

  // ------------------------------------------------------------------ LEGS
  function makeLeg(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.11, 0.46, 0);
    // pelvis side
    add(g, bevelBox(0.13, 0.10, 0.13, M.boneDark, 0.015), 0, -0.02, 0);
    // femur
    add(g, bevelBox(0.075, 0.20, 0.075, M.bone, 0.012), 0, -0.14, 0);
    add(g, bevelBox(0.10, 0.05, 0.10, M.boneLit, 0.012), 0, -0.25, 0); // knee joint
    // shin: two bones
    add(g, bevelBox(0.06, 0.16, 0.06, M.bone, 0.01), -0.02, -0.345, 0.005);
    add(g, bevelBox(0.04, 0.15, 0.04, M.boneDark, 0.008), 0.028, -0.345, -0.01);
    if (tier >= 4) {
      // spiked greaves
      add(g, bevelBox(0.12, 0.12, 0.12, M.ironDark, 0.014), 0, -0.35, 0);
      add(g, cone(0.025, 0.07, M.ironLit, 4), 0, -0.34, 0.085, Math.PI / 2, 0, 0);
    }
    // chunky bone foot
    add(g, bevelBox(0.15, 0.065, 0.22, M.bone, 0.014), 0, -0.427, 0.04);
    for (const tx of [-0.048, 0, 0.048]) add(g, bevelBox(0.04, 0.045, 0.055, M.boneLit, 0.008), tx, -0.437, 0.165);
    return g;
  }
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftLeg, rightLeg);

  // ----------------------------------------------------------------- TORSO
  const chest = new THREE.Group();
  chest.position.set(0, 0.46, 0);
  chest.rotation.x = 0.05;
  body.add(chest);

  // pelvis
  add(chest, bevelBox(0.26, 0.10, 0.16, M.boneDark, 0.018), 0, -0.02, 0);
  // tattered skirt flaps
  [[-0.10, 0.10], [-0.035, 0.13], [0.035, 0.09], [0.10, 0.12]].forEach(([fx, len]) => {
    add(chest, bevelShape([[-0.032, 0], [0.032, 0], [0.01, -len * 0.6], [-0.006, -len]], 0.018, M.tunicDark, 0.004), fx, -0.05, 0.085);
  });
  [[-0.07, 0.09], [0.06, 0.1]].forEach(([fx, len]) => {
    add(chest, bevelShape([[-0.03, 0], [0.03, 0], [0, -len]], 0.018, M.tunicDark, 0.004), fx, -0.05, -0.085, 0, Math.PI, 0);
  });

  // belt + brass buckle
  add(chest, bevelBox(0.32, 0.065, 0.21, M.belt, 0.012), 0, 0.03, 0);
  add(chest, bevelBox(0.085, 0.065, 0.025, M.brass, 0.006), 0, 0.03, 0.112);
  add(chest, bevelBox(0.045, 0.032, 0.027, M.belt, 0.003), 0, 0.03, 0.114);

  // HOLLOW ribcage: no torso fill. Segmented spine down the back, open ribs wrapping around.
  for (let i = 0; i < 6; i++) {
    add(chest, bevelBox(0.05, 0.038, 0.05, i % 2 ? M.boneDark : M.bone, 0.008), 0, 0.075 + i * 0.058, -0.085);
    add(chest, bevelBox(0.022, 0.02, 0.03, M.boneDeep, 0.004), 0, 0.075 + i * 0.058, -0.118);
  }
  // bold layered ribs: front bars, angled side bars and back bars, open gaps between every rib
  for (let i = 0; i < 5; i++) {
    const y = 0.345 - i * 0.056;
    const w = 0.28 - i * 0.016;
    const mat = i % 2 ? M.rib : M.bone;
    [-1, 1].forEach((s) => {
      // front rib bar from sternum outward, sloping slightly down toward the side
      add(chest, bevelBox(w / 2 - 0.018, 0.032, 0.03, mat, 0.007), s * (w / 4 + 0.012), y, 0.10, 0, 0, s * -0.12);
      // side rib bar wrapping back
      add(chest, bevelBox(0.03, 0.03, 0.15, mat, 0.007), s * (w / 2 + 0.004), y - 0.018, 0.012, 0, 0, 0);
      // back rib bar running to the spine, sloping down
      add(chest, bevelBox(w / 2 - 0.012, 0.028, 0.028, M.boneDark, 0.006), s * (w / 4 + 0.004), y - 0.034, -0.072, 0, 0, s * 0.1);
    });
  }
  // sternum plate
  add(chest, bevelBox(0.04, 0.22, 0.03, M.boneLit, 0.006), 0, 0.25, 0.118);
  // collar bones
  [-1, 1].forEach((s) => add(chest, bevelBox(0.15, 0.03, 0.035, M.bone, 0.006), s * 0.085, 0.385, 0.10, 0, 0, s * 0.12));
  // shoulders: bone shoulder caps
  [-1, 1].forEach((s) => add(chest, bevelBox(0.11, 0.09, 0.12, M.boneDark, 0.018), s * 0.20, 0.37, 0));
  // neck vertebrae
  add(chest, bevelBox(0.07, 0.08, 0.07, M.boneDark, 0.012), 0, 0.43, 0);

  if (tier >= 3) {
    // heavier dark plate/chainmail chest trim
    add(chest, bevelBox(0.38, 0.05, 0.23, M.ironDark, 0.01), 0, 0.385, 0);
    [-1, 1].forEach((s) => add(chest, bevelBox(0.035, 0.30, 0.025, M.iron, 0.006), s * 0.165, 0.23, 0.10));
  }
  if (tier >= 4) {
    // tattered war cape
    const cape = new THREE.Group();
    cape.position.set(0, 0.40, -0.12);
    cape.rotation.x = 0.12;
    chest.add(cape);
    add(cape, bevelShape([[-0.20, 0], [0.20, 0], [0.25, -0.62], [0.16, -0.56], [0.08, -0.66], [0.0, -0.58], [-0.09, -0.67], [-0.17, -0.57], [-0.25, -0.63]], 0.02, M.cape, 0.005), 0, 0, 0);
    add(cape, bevelBox(0.42, 0.04, 0.03, M.capeDark, 0.006), 0, -0.01, -0.004);
  }

  // ------------------------------------------------------------------ HEAD
  const head = new THREE.Group();
  head.position.set(0, 0.93, 0.01);
  head.rotation.x = 0.05;
  body.add(head);

  // heavy contoured skull
  add(head, taperBox(0.34, 0.32, 0.40, 0.36, 0.30, M.bone), 0, 0.19, 0);
  add(head, taperBox(0.38, 0.34, 0.30, 0.27, 0.07, M.boneLit), 0, 0.37, -0.005);
  add(head, bevelBox(0.22, 0.04, 0.20, M.boneLit, 0.012), 0, 0.415, -0.005);
  // crack lines
  add(head, bevelShape([[0, 0], [0.012, 0.03], [0.004, 0.06], [0.018, 0.09], [0.012, 0.095], [-0.002, 0.062], [0.006, 0.032], [-0.006, 0.004]], 0.006, M.boneDeep, 0.001), 0.09, 0.30, 0.172, 0, 0, 0.2);
  // cheekbones
  [-1, 1].forEach((s) => add(head, bevelBox(0.095, 0.065, 0.075, M.boneLit, 0.012), s * 0.145, 0.145, 0.16, 0, 0, s * 0.18));

  const F = 0.18;
  // heavy angular brow ridge integrated into the skull, sloping fiercely down toward the nose (\ / scowl)
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.19, 0.062, 0.085, M.boneDark, 0.012), s * 0.09, 0.292, F + 0.016, 0.08, 0, s * 0.36);
    // outer brow corner jutting forward
    add(head, bevelBox(0.05, 0.05, 0.05, M.bone, 0.01), s * 0.175, 0.262, F + 0.02);
  });
  add(head, bevelBox(0.05, 0.06, 0.06, M.boneDark, 0.008), 0, 0.262, F + 0.026);

  // deep black sockets + big glowing amber eyes
  [-1, 1].forEach((s) => {
    add(head, bevelBox(0.15, 0.125, 0.03, M.socket, 0.006), s * 0.085, 0.20, F - 0.004);
    // fierce narrowed glowing eyes, angled inward-down like a glare
    add(head, bevelBox(0.085, 0.05, 0.026, M.glow, 0.005), s * 0.085, 0.198, F + 0.012, 0, 0, s * 0.28);
    add(head, bevelBox(0.036, 0.028, 0.012, M.core, 0.003), s * 0.078, 0.198, F + 0.026, 0, 0, s * 0.28);
    const halo = glowSprite(tier >= 4 ? 0xffa030 : 0xff8c22, 0.2, 0.6);
    halo.position.set(s * 0.085, 0.20, F + 0.04);
    head.add(halo);
  });

  // dark nasal cavity (inverted heart)
  add(head, bevelShape([[-0.035, 0.035], [0.035, 0.035], [0.02, -0.02], [0, -0.035], [-0.02, -0.02]], 0.02, M.socket, 0.003), 0, 0.125, F + 0.006);

  // menacing clenched jaw with carved teeth
  add(head, taperBox(0.30, 0.28, 0.33, 0.30, 0.07, M.boneDark), 0, 0.045, 0.015);
  add(head, bevelBox(0.27, 0.012, 0.02, M.socket, 0.002), 0, 0.082, F - 0.005);
  for (let i = -3; i <= 3; i++) {
    add(head, bevelBox(0.032, 0.04, 0.022, M.boneLit, 0.004), i * 0.038, 0.066, F + 0.0);
    add(head, bevelBox(0.032, 0.035, 0.022, M.bone, 0.004), i * 0.038, 0.098, F + 0.0);
  }
  // jaw side hinges
  [-1, 1].forEach((s) => add(head, bevelBox(0.05, 0.10, 0.08, M.boneDark, 0.01), s * 0.16, 0.07, 0.06));

  // ---- head gear by tier
  if (tier === 3) {
    // open-faced riveted iron war crown
    add(head, taperBox(0.40, 0.36, 0.30, 0.27, 0.10, M.iron), 0, 0.43, -0.01);
    add(head, bevelBox(0.41, 0.03, 0.37, M.ironDark, 0.008), 0, 0.385, -0.01);
    add(head, bevelBox(0.30, 0.04, 0.04, M.ironLit, 0.01), 0, 0.39, F + 0.005);
    for (const sx of [-0.14, 0, 0.14]) add(head, cone(0.03, 0.07, M.ironLit, 4), sx, 0.49, -0.01);
    [-1, 1].forEach((s) => add(head, bevelBox(0.02, 0.02, 0.02, M.brass, 0.004), s * 0.20, 0.385, 0.08));
  }
  if (tier === 4) {
    // horned crested dark iron warhelm
    add(head, taperBox(0.41, 0.37, 0.29, 0.26, 0.14, M.ironDark), 0, 0.44, -0.01);
    add(head, bevelBox(0.36, 0.04, 0.05, M.iron, 0.01), 0, 0.375, F + 0.0);
    add(head, bevelBox(0.04, 0.10, 0.36, M.ironLit, 0.01), 0, 0.52, -0.02); // crest
    [-1, 1].forEach((s) => {
      add(head, cone(0.045, 0.18, M.boneDark, 5), s * 0.24, 0.48, -0.03, 0, 0, s * -0.9);
      add(head, bevelBox(0.05, 0.14, 0.06, M.ironDark, 0.01), s * 0.21, 0.28, 0.02); // cheek guards
    });
  }
  if (tier >= 5) {
    // grand horned dark-iron crown
    add(head, taperBox(0.41, 0.37, 0.29, 0.26, 0.14, M.ironDark), 0, 0.44, -0.01);
    add(head, bevelBox(0.42, 0.03, 0.38, M.gold, 0.006), 0, 0.375, -0.01);
    for (const sx of [-0.15, 0, 0.15]) add(head, cone(0.028, sx === 0 ? 0.11 : 0.08, M.gold, 4), sx, 0.52, F - 0.05);
    add(head, bevelBox(0.05, 0.09, 0.38, M.ironLit, 0.01), 0, 0.53, -0.03);
    [-1, 1].forEach((s) => {
      // grand curved horns: two segments sweeping out and up
      const h1 = cone(0.055, 0.20, M.ironDark, 6);
      add(head, h1, s * 0.26, 0.47, -0.03, 0, 0, s * -1.15);
      const h2 = cone(0.035, 0.18, M.boneDark, 6);
      add(head, h2, s * 0.39, 0.58, -0.03, 0, 0, s * -0.45);
      add(head, bevelBox(0.05, 0.15, 0.06, M.ironDark, 0.01), s * 0.215, 0.27, 0.02);
    });
    // hellfire eye trail wisps
    [-1, 1].forEach((s) => {
      add(head, cone(0.025, 0.10, M.ember, 4), s * 0.10, 0.31, F - 0.01, -0.3, 0, s * 0.3);
    });
  }

  // ------------------------------------------------------- ARMS
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.22, 0.84, 0);
    pivot.rotation.z = side * 0.20;
    body.add(pivot);
    // humerus (chunky bone)
    add(pivot, bevelBox(0.075, 0.19, 0.075, M.bone, 0.012), 0, -0.10, 0);
    add(pivot, bevelBox(0.095, 0.05, 0.095, M.boneLit, 0.012), 0, -0.205, 0); // elbow
    if (tier >= 2) {
      // notched battle-worn pauldrons (Lv2) -> spiked (Lv4+)
      const pm = tier >= 4 ? M.ironDark : M.iron;
      add(pivot, bevelBox(0.17, 0.08, 0.18, pm, 0.018), side * 0.015, 0.01, 0, 0, 0, side * -0.15);
      add(pivot, bevelBox(0.15, 0.05, 0.16, tier >= 4 ? M.iron : M.ironLit, 0.012), side * 0.02, -0.05, 0, 0, 0, side * -0.15);
      add(pivot, bevelShape([[-0.02, 0], [0.02, 0], [0.0, -0.035]], 0.02, M.ironDark, 0.003), side * 0.07, -0.005, 0.06);
      if (tier >= 4) add(pivot, cone(0.03, 0.10, tier >= 5 ? M.bone : M.ironLit, 4), side * 0.08, 0.08, 0, 0, 0, side * -0.6);
      if (tier >= 5) {
        add(pivot, bevelBox(0.20, 0.05, 0.21, M.gold, 0.01), side * 0.02, -0.075, 0, 0, 0, side * -0.15);
        add(pivot, cone(0.025, 0.09, M.boneLit, 4), side * 0.02, 0.10, -0.06, 0.3, 0, side * -0.2);
      }
    }
    const fore = new THREE.Group();
    fore.position.set(0, -0.22, 0);
    fore.rotation.x = -0.45;
    pivot.add(fore);
    // forearm: two bones
    add(fore, bevelBox(0.05, 0.17, 0.05, M.bone, 0.009), -0.022, -0.09, 0.005);
    add(fore, bevelBox(0.04, 0.16, 0.04, M.boneDark, 0.008), 0.025, -0.09, -0.008);
    if (tier >= 2) {
      add(fore, bevelBox(0.115, 0.10, 0.115, tier >= 4 ? M.ironDark : M.iron, 0.012), 0, -0.09, 0);
      add(fore, bevelBox(0.12, 0.018, 0.12, M.ironLit, 0.004), 0, -0.05, 0);
    }
    // chunky skeletal hand
    const hand = new THREE.Group();
    hand.position.set(0, -0.20, 0);
    fore.add(hand);
    if (side > 0) {
      // left hand (shield): unchanged open skeletal hand
      add(hand, bevelBox(0.10, 0.08, 0.07, M.bone, 0.014), 0, -0.03, 0);
      for (const kx of [-0.033, -0.011, 0.011, 0.033]) add(hand, bevelBox(0.018, 0.06, 0.022, M.boneLit, 0.004), kx, -0.085, 0.02, 0.35, 0, 0);
      add(hand, bevelBox(0.022, 0.05, 0.022, M.boneDark, 0.004), -side * 0.055, -0.05, 0.02, 0.3, 0, 0);
    }
    // right (sword) hand is rebuilt as a closed bone fist around the grip, in the sword block below
    return { pivot, fore, hand };
  }
  const R = makeArm(-1);
  const L = makeArm(1);
  const rightArm = R.pivot;
  const leftArm = L.pivot;

  // --- weathered forged-steel shortsword in the right hand
  let swordBlade = null;
  {
    const w = new THREE.Group();
    w.position.set(0, -0.04, 0.02);
    w.rotation.x = 0.45;
    w.rotation.z = 0.20 + Math.PI;   // flip: pommel below the fist, blade up-and-forward
    R.hand.add(w);
    const big = tier >= 3;
    const bladeLen = tier >= 5 ? 0.62 : big ? 0.50 : 0.40;
    const bladeW = tier >= 5 ? 0.075 : big ? 0.065 : 0.052;
    // closed skeletal fist gripping the leather grip (built in the sword frame,
    // +Y along the hilt, so it stays locked around the grip in idle, walk and attack)
    {
      const fist = new THREE.Group();
      fist.position.set(0, 0.055, 0);
      w.add(fist);
      // wrist bones connecting the fist back to the forearm
      add(fist, bevelBox(0.03, 0.09, 0.03, M.bone, 0.006), -0.012, 0.03, -0.075, 0.9, 0, 0);
      add(fist, bevelBox(0.026, 0.09, 0.026, M.boneDark, 0.006), 0.018, 0.03, -0.075, 0.9, 0, 0);
      // palm / carpal block behind the grip
      add(fist, bevelBox(0.10, 0.10, 0.045, M.bone, 0.012), 0, 0.0, -0.046);
      // knuckle ridge along the outer side
      add(fist, bevelBox(0.034, 0.096, 0.062, M.boneLit, 0.01), -0.054, 0.0, -0.012);
      // four curled bone fingers wrapping around the front of the grip
      [-0.036, -0.012, 0.012, 0.036].forEach((y) => {
        add(fist, bevelBox(0.026, 0.02, 0.056, M.bone, 0.005), -0.044, y, 0.016);        // outer segment
        add(fist, bevelBox(0.062, 0.02, 0.026, M.boneLit, 0.005), -0.012, y, 0.04);      // front segment over the grip
        add(fist, bevelBox(0.024, 0.02, 0.032, M.bone, 0.005), 0.03, y, 0.026, 0, 0, 0.5); // curled fingertip
      });
      // curled bone thumb closing over the top/inside of the grip
      add(fist, bevelBox(0.032, 0.04, 0.05, M.boneDark, 0.008), 0.052, 0.026, -0.024);
      add(fist, bevelBox(0.03, 0.024, 0.06, M.bone, 0.007), 0.04, 0.046, 0.01, -0.25, 0, 0.35);
      add(fist, bevelBox(0.042, 0.022, 0.028, M.boneLit, 0.006), 0.008, 0.05, 0.038);
    }
    // grip + pommel
    add(w, bevelBox(0.035, 0.13, 0.035, M.leather, 0.006), 0, 0.05, 0);
    for (const gy of [0.02, 0.06, 0.10]) add(w, bevelBox(0.04, 0.012, 0.04, M.woodDark, 0.002), 0, gy, 0);
    add(w, bevelBox(0.05, 0.035, 0.05, tier >= 4 ? M.ironDark : M.iron, 0.008), 0, 0.13, 0);
    // crossguard
    add(w, bevelBox(tier >= 4 ? 0.22 : 0.17, 0.03, 0.045, tier >= 4 ? M.ironDark : M.iron, 0.006), 0, -0.025, 0);
    // blade pointing down/forward
    const bg = new THREE.Group();
    swordBlade = bg;
    bg.rotation.x = BLADE_READY;
    w.add(bg);
    const jag = big ? [[bladeW, -bladeLen * 0.55], [bladeW * 0.8, -bladeLen * 0.62], [bladeW, -bladeLen * 0.70]] : [];
    const outline = [
      [-bladeW, -0.04], [bladeW, -0.04], [bladeW, -bladeLen * 0.5], ...jag,
      [bladeW * 0.95, -bladeLen * 0.82], [0, -bladeLen - 0.04], [-bladeW * 0.95, -bladeLen * 0.82], [-bladeW, -bladeLen * 0.5],
    ];
    bg.add(bevelShape(outline, 0.022, M.bladeStd, 0.004));
    // bright honed edges
    bg.add(bevelShape([[bladeW, -0.04], [bladeW, -bladeLen * 0.8], [0, -bladeLen - 0.04], [bladeW * 0.65, -bladeLen * 0.78], [bladeW * 0.72, -0.04]], 0.025, M.edge, 0.002));
    // fuller
    add(bg, bevelBox(0.014, bladeLen * 0.7, 0.028, tier >= 4 ? M.ironLit : M.edge, 0.002), 0, -0.04 - bladeLen * 0.38, 0);
    // nicks
    bg.add(bevelShape([[-bladeW, -bladeLen * 0.3], [-bladeW + 0.014, -bladeLen * 0.33], [-bladeW, -bladeLen * 0.36]], 0.026, M.ironDark, 0.001));
    if (tier >= 4) {
      // runed / ember-etched blade
      for (let i = 0; i < 3; i++) add(bg, bevelBox(0.018, 0.03, 0.028, tier >= 5 ? M.ember : M.rune, 0.002), 0, -0.10 - i * 0.11, 0, 0, 0, Math.PI / 4);
    }
  }

  // --- wooden kite shield with iron rim in the left hand
  {
    const s = new THREE.Group();
    s.position.set(0.02, -0.06, 0.10);
    s.rotation.y = -0.25;
    L.hand.add(s);
    const k = tier >= 5 ? 1.18 : tier >= 3 ? 1.08 : 1.0;
    const outline = [[-0.17, 0.20], [0.17, 0.20], [0.18, 0.02], [0.12, -0.16], [0, -0.30], [-0.12, -0.16], [-0.18, 0.02]].map(([x, y]) => [x * k, y * k]);
    const rimMat = tier >= 5 ? M.gold : tier >= 3 ? M.ironLit : M.ironDark;
    const rim = outline.map(([x, y]) => [x * 1.08, y * 1.08]);
    add(s, bevelShape(rim, 0.035, rimMat, 0.006), 0, 0, 0);
    // planks
    const plankCols = [M.wood, M.woodLit, M.woodDark, M.wood];
    for (let i = 0; i < 4; i++) {
      const x = (-0.1275 + i * 0.085) * k;
      add(s, bevelBox(0.08 * k, 0.36 * k, 0.04, plankCols[i], 0.005), x, 0.0, 0.004);
    }
    add(s, bevelShape(outline, 0.03, M.woodDark, 0.004), 0, 0, -0.002);
    for (let i = 0; i < 4; i++) {
      const x = (-0.1275 + i * 0.085) * k;
      add(s, bevelBox(0.078 * k, (i === 0 || i === 3 ? 0.30 : 0.44) * k, 0.04, plankCols[i], 0.005), x, i === 0 || i === 3 ? 0.03 * k : -0.02 * k, 0.004);
    }
    // central iron boss
    const boss = cone(tier >= 4 ? 0.06 : 0.05, 0.05, tier >= 4 ? M.ironDark : M.iron, 6);
    add(s, boss, 0, 0.03, 0.045, Math.PI / 2, 0, 0);
    if (tier >= 4) {
      // skull boss
      add(s, bevelBox(0.07, 0.06, 0.03, M.bone, 0.01), 0, 0.035, 0.055);
      [-1, 1].forEach((q) => add(s, bevelBox(0.018, 0.018, 0.01, M.socket, 0.002), q * 0.018, 0.04, 0.072));
    }
    if (tier >= 5) {
      add(s, bevelBox(0.05, 0.05, 0.012, M.ember, 0.002), 0, -0.10 * k, 0.03, 0, 0, Math.PI / 4);
    }
    // rivets
    [[-0.13, 0.16], [0.13, 0.16], [-0.14, 0.0], [0.14, 0.0], [0, -0.25]].forEach(([x, y]) => add(s, bevelBox(0.02, 0.02, 0.012, tier >= 2 ? M.ironLit : M.iron, 0.003), x * k, y * k, 0.03));
    if (tier >= 2) {
      // spiked shield rim
      [[-0.19, 0.10], [0.19, 0.10], [-0.15, -0.14], [0.15, -0.14], [0, -0.33]].forEach(([x, y]) => {
        const c = cone(0.022, 0.06, M.ironLit, 4);
        const a = Math.atan2(x, y);
        add(s, c, x * k, y * k, 0.0, 0, 0, -a + Math.PI);
      });
    }
  }

  // progressive scale
  const scale = [1, 1, 1.03, 1.06, 1.09, 1.12][tier];
  root.scale.setScalar(scale);

  return {
    name: 'Skeleton',
    role: 'Lv 1 Candidate #1',
    tier,
    group: root,
    parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
    animate(state, t, dt) {
      // idle/walk: blade held forward (~25° up). During the overhead chop the wrist
      // rolls back to the approved chop angle so the strike still lands forward/down.
      if (swordBlade) swordBlade.rotation.x = BLADE_READY;
      if (state === 'walk') {
        const w = Math.sin(t * 8.5);
        body.position.y = Math.abs(w) * 0.035;
        body.rotation.set(0.04, 0, w * 0.03);
        leftLeg.rotation.x = w * 0.55;
        rightLeg.rotation.x = -w * 0.55;
        leftArm.rotation.x = -w * 0.25;
        rightArm.rotation.x = w * 0.35;
        head.rotation.set(0, 0, 0);
      } else if (state === 'attack') {
        // ?v=44: locked-wrist shoulder chop. The wrist keeps ONE fixed angle to the fist for
        // the whole swing (BLADE_CHOP), chosen in world space so the blade rises up-and-back
        // over the shoulder at the wind-up and slices forward-down at the strike.
        // (+arm.rotation.x = up & back on this rig.) The old code rolled the wrist to +0.35,
        // which pointed the blade backward/down through the swing.
        const BLADE_CHOP = 2.6;
        const cyc = (t * 1.6) % 1;
        const ease = (k) => k * k * (3 - 2 * k);
        let swing, lean;
        if (cyc < 0.35) { const k = ease(cyc / 0.35); swing = -0.35 + k * 2.65; lean = -k * 0.12; }          // wind-up overhead & slightly back
        else if (cyc < 0.55) { const k = (cyc - 0.35) / 0.20; const e = 1 - (1 - k) * (1 - k); swing = 2.30 - e * 3.05; lean = -0.12 + k * 0.40; } // crisp chop forward/down
        else if (cyc < 0.64) { swing = -0.75; lean = 0.28; }                                                   // impact hold
        else { const k = ease((cyc - 0.64) / 0.36); swing = -0.75 + k * 0.40; lean = 0.28 - k * 0.28; }       // recover to ready
        body.rotation.set(lean, (swing + 0.35) * 0.07, 0);
        body.position.y = 0;
        rightArm.rotation.x = swing;
        if (swordBlade) {
          let k;
          if (cyc < 0.18) k = ease(cyc / 0.18);
          else if (cyc < 0.86) k = 1;
          else k = 1 - ease((cyc - 0.86) / 0.14);
          swordBlade.rotation.x = BLADE_READY + k * (BLADE_CHOP - BLADE_READY);
        }
        leftArm.rotation.x = -0.3 - lean * 0.5;   // shield braced in guard, slight raise on the strike
        head.rotation.set(0.04 + lean * 0.4, 0, 0);
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
      } else {
        const b = Math.sin(t * 2.6);
        body.position.y = b * 0.008;
        body.rotation.set(0.02, 0, 0);
        rightArm.rotation.x = -0.1 + b * 0.04;
        leftArm.rotation.x = -0.1 - b * 0.04;
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        head.rotation.set(0.02, Math.sin(t * 1.4) * 0.12, 0);
      }
    },
  };
}
