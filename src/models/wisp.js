import * as THREE from '../../vendor/three.module.min.js';
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=27';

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


// Wisp — floating arcane spirit. Sculpted faceted hero build, Lv 1–5.
// Hovers above y = 0. Faces +Z.
export function createModel(tier = 1) {
  tier = Math.max(1, Math.min(5, Math.round(tier) || 1));
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const HOVER = 0.34;
  body.position.y = HOVER;

  const glow = (color, em, inten) => sculptMat(color, { roughness: 0.25, metalness: 0.0, emissive: em, emissiveIntensity: inten, grain: false });
  const M = {
    body: sculptMat(0x4fcbe6, { roughness: 0.35, metalness: 0.05, emissive: 0x1c7fa0, emissiveIntensity: 0.9 }),
    // PS2/PSP polish: higher-contrast dark smoky-violet/indigo bevels
    indigo: sculptMat(0x2c2456, { roughness: 0.42, metalness: 0.1, emissive: 0x181040, emissiveIntensity: 0.55 }),
    indigoLit: sculptMat(0x3e3478, { roughness: 0.38, metalness: 0.1, emissive: 0x241a58, emissiveIntensity: 0.7 }),
    goldRich: sculptMat(0xf2c64a, { roughness: 0.2, metalness: 0.6, surface: 'brass' }),
    crystal: glow(0xd8fbff, 0x8fefff, 2.6),
    bodyLit: sculptMat(0x7fe3f6, { roughness: 0.3, metalness: 0.05, emissive: 0x2aa0c4, emissiveIntensity: 1.1 }),
    bodyDark: sculptMat(0x2f9fbe, { roughness: 0.4, metalness: 0.05, emissive: 0x12607c, emissiveIntensity: 0.7 }),
    facet: sculptMat(0xa8f0ff, { roughness: 0.25, metalness: 0.05, emissive: 0x4cc8ea, emissiveIntensity: 1.3 }),
    core: glow(0xe8fdff, 0xbff6ff, 3.0),
    eye: sculptMat(0x0a1a24, SM.SOCKET),
    eyeGlow: glow(0xd8fbff, 0x9ff0ff, 2.2),
    purple: sculptMat(0x8a4fd8, { roughness: 0.3, metalness: 0.1, emissive: 0x5a22a8, emissiveIntensity: 1.4 }),
    purpleLit: glow(0xc79bff, 0x9a5cff, 2.2),
    violet: sculptMat(0x6a3ab8, { roughness: 0.3, metalness: 0.15, emissive: 0x4a1a90, emissiveIntensity: 1.2 }),
    gold: sculptMat(0xe8b83c, SM.BRASS),
    ruby: glow(0xe0263a, 0xa01020, 1.8),
    iron: sculptMat(0x3e444c, SM.DARK_METAL),
    ironLit: sculptMat(0x626a74, SM.DARK_METAL),
    tail: sculptMat(0x2a6f8c, { roughness: 0.5, metalness: 0.0, emissive: 0x14506a, emissiveIntensity: 0.6 }),
    tailDark: sculptMat(0x1d4a62, { roughness: 0.5, metalness: 0.0, emissive: 0x0e3548, emissiveIntensity: 0.5 }),
    flame: glow(0x7fe8ff, 0x40c8f0, 2.4),
    flameV: glow(0xb98cff, 0x8a4fe0, 2.4),
    halo: glow(0xc79bff, 0x9a5cff, 2.0),
  };

  // ------------------------------------------------------------------ CORE (chunky faceted orb)
  const core = new THREE.Group();
  body.add(core);
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 0), M.body);
  orb.castShadow = true;
  core.add(orb);
  // facet plates to catch light
  // Lv 2+ crown band sits at the same centre/height and is wider, so its top and bottom
  // faces were coplanar with this facet plate -> z-fighting flash. Only draw it on Lv 1.
  if (tier < 2) add(core, bevelBox(0.22, 0.05, 0.22, M.bodyLit, 0.012), 0, 0.33, 0);
  [-1, 1].forEach((s) => add(core, bevelBox(0.05, 0.18, 0.18, M.indigo, 0.012), s * 0.34, 0.02, -0.04));
  // inner glowing core halo
  halo(core, 0x9ff4ff, 0.46, 0.32, -0.06, 0.16, 0.28);
  add(core, bevelBox(0.16, 0.14, 0.03, M.facet, 0.01), -0.17, 0.20, 0.24, 0, -0.5, 0.3);
  // bright core highlight on top-front
  add(core, bevelBox(0.09, 0.07, 0.02, M.core, 0.006), -0.10, 0.22, 0.30, 0, -0.3, 0.3);

  const F = 0.33;
  // face: two dark slot eyes with inner glow
  [-1, 1].forEach((s) => {
    add(core, bevelBox(0.075, 0.17, 0.03, M.eye, 0.006), s * 0.085, -0.02, F + 0.0, 0, s * 0.25, 0);
    add(core, bevelBox(0.03, 0.10, 0.012, M.eyeGlow, 0.003), s * 0.085, -0.03, F + 0.02, 0, s * 0.25, 0);
    // crisp additive cyan eye glow halo
    halo(core, 0x8ff0ff, 0.16, 0.5, s * 0.085, -0.03, F + 0.05);
  });
  // small brow plates
  [-1, 1].forEach((s) => add(core, bevelBox(0.11, 0.035, 0.04, M.indigoLit, 0.008), s * 0.09, 0.10, F - 0.01, 0, s * 0.25, s * -0.12));

  // two small floating hand balls
  const hands = [];
  [-1, 1].forEach((s) => {
    const h = new THREE.Group();
    h.position.set(s * 0.50, -0.12, 0.10);
    body.add(h);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.10, 0), M.bodyLit);
    m.castShadow = true;
    h.add(m);
    add(h, bevelBox(0.06, 0.04, 0.02, M.core, 0.004), -0.02, 0.04, 0.085);
    hands.push(h);
  });

  // spectral tail / tattered mantle underneath
  const tail = new THREE.Group();
  tail.position.set(0, -0.30, -0.02);
  body.add(tail);
  add(tail, cone(0.16, 0.26, M.tail, 6), 0, -0.10, 0, Math.PI, 0, 0);
  [-1, 0, 1].forEach((i) => add(tail, bevelShape([[-0.04, 0], [0.04, 0], [0.02, -0.16], [-0.01, -0.22]], 0.02, i === 0 ? M.tail : M.indigo, 0.004), i * 0.09, -0.18, 0.0, 0, 0, i * 0.2));
  // soft cyan glow on the wispy trail tips
  [-1, 0, 1].forEach((i) => halo(tail, 0x7fe8ff, 0.13, 0.4, i * 0.11, -0.38, 0.02));

  // orbiting shards
  const orbit = new THREE.Group();
  body.add(orbit);
  const shardCount = [2, 3, 4, 5, 6][tier - 1];
  const shards = [];
  for (let i = 0; i < shardCount; i++) {
    const a = (i / shardCount) * Math.PI * 2;
    const s = new THREE.Group();
    const rad = tier >= 4 ? 0.62 : 0.56;
    s.position.set(Math.cos(a) * rad, Math.sin(i * 1.7) * 0.12 + 0.05, Math.sin(a) * rad);
    const mat = tier >= 3 ? (i % 2 ? M.purpleLit : M.purple) : M.purple;
    const sz = tier >= 5 ? 1.25 : tier >= 3 ? 1.1 : 1.0;
    const cry = new THREE.Mesh(new THREE.OctahedronGeometry(0.07 * sz, 0), mat);
    cry.scale.set(1, 1.6, 1);
    cry.castShadow = true;
    s.add(cry);
    if (tier >= 2) add(s, bevelBox(0.03, 0.03, 0.012, M.core, 0.002), 0, 0, 0.05 * sz, 0, 0, Math.PI / 4);
    orbit.add(s);
    shards.push(s);
  }

  // ------------------------------------------------------------------ TIERS
  if (tier >= 2) {
    // faceted runed crown band
    add(core, bevelBox(0.30, 0.05, 0.30, tier >= 4 ? M.goldRich : M.violet, 0.01), 0, 0.33, 0);
    // gleaming brass/gold filigree band proud of the crown's front & side faces (never coplanar)
    const fil = tier >= 4 ? M.goldRich : M.gold;
    add(core, bevelBox(0.20, 0.014, 0.012, fil, 0.003), 0, 0.33, 0.153);
    [-1, 1].forEach((s) => add(core, bevelBox(0.012, 0.014, 0.20, fil, 0.003), s * 0.153, 0.33, 0));
    // glowing crystal stud on the crown front
    add(core, bevelBox(0.03, 0.03, 0.014, M.crystal, 0.003), 0, 0.33, 0.158, 0, 0, Math.PI / 4);
    halo(core, 0x9ff4ff, 0.09, 0.45, 0, 0.33, 0.18);
    for (const a of [0, 1, 2, 3]) {
      const ang = a * Math.PI / 2 + Math.PI / 4;
      add(core, bevelBox(0.035, 0.035, 0.012, M.core, 0.002), Math.sin(ang) * 0.17, 0.33, Math.cos(ang) * 0.17, 0, ang, Math.PI / 4);
    }
  }
  if (tier >= 3) {
    // violet crystal crown (sheet 04) — and Lv3 dark-iron floating collar
    const cm = tier >= 4 ? M.gold : M.violet;
    const tip = tier >= 4 ? M.gold : M.purpleLit;
    add(core, cone(0.06, 0.18, tip, 4), 0, 0.46, 0, 0, Math.PI / 4, 0);
    [-1, 1].forEach((s) => add(core, cone(0.045, 0.13, cm, 4), s * 0.12, 0.43, 0, 0, Math.PI / 4, s * -0.35));
    if (tier === 3) add(core, bevelBox(0.05, 0.05, 0.02, M.core, 0.004), 0, 0.44, 0.06, 0, 0, Math.PI / 4);
    // armored dark-iron floating collar / mantle under the orb
    const collar = new THREE.Group();
    collar.position.set(0, -0.30, 0);
    body.add(collar);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 12), M.iron);
    ring.rotation.x = Math.PI / 2;
    collar.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      add(collar, bevelBox(0.09, 0.06, 0.05, i % 2 ? M.ironLit : M.iron, 0.01), Math.sin(a) * 0.26, -0.03, Math.cos(a) * 0.26, 0, a, 0);
    }
  }
  if (tier >= 4) {
    // horned arcane halo + energy tendrils
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.018, 6, 20), tier >= 5 ? M.halo : M.gold);
    halo.rotation.x = Math.PI / 2 - 0.15;
    halo.position.set(0, 0.56, -0.02);
    core.add(halo);
    [-1, 1].forEach((s) => add(core, cone(0.035, 0.14, M.gold, 4), s * 0.20, 0.50, 0, 0, 0, s * -0.8));
    // glowing energy tendrils curling from the tail
    [-1, 1].forEach((s) => {
      add(tail, bevelShape([[-0.025, 0], [0.025, 0], [0.06, -0.12], [0.03, -0.24], [0.07, -0.30], [0.02, -0.22], [-0.02, -0.12]], 0.018, M.flame, 0.003), s * 0.14, -0.10, 0.02, 0, 0, s * -0.3);
    });
  }
  if (tier >= 5) {
    // Arch-Wisp: ruby-set crown, flame wings, blazing multi-core
    add(core, bevelBox(0.055, 0.06, 0.02, M.ruby, 0.004), 0, 0.40, 0.15, 0, 0, Math.PI / 4);
    halo(core, 0xff4060, 0.12, 0.4, 0, 0.40, 0.18);
    [-1, 1].forEach((s) => {
      const wing = new THREE.Group();
      wing.position.set(s * 0.34, 0.02, -0.08);
      core.add(wing);
      [[0.10, 0.10, 0.3, M.flame], [0.16, 0.0, 0.0, M.flameV], [0.12, -0.10, -0.3, M.flame]].forEach(([x, y, rz, mat], k) => {
        add(wing, bevelShape([[0, -0.04], [0.20 + k * 0.02, -0.02], [0.30 + k * 0.03, 0.06], [0.16, 0.05], [0.0, 0.04]], 0.025, mat, 0.004), s * x * 0.4, y, 0, 0, 0, s < 0 ? Math.PI - rz : rz);
      });
    });
    // second energy ring around the body
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.014, 6, 24), M.flame);
    // glowing crystal studs set on the Lv 5 energy ring
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      add(ring2, new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), i % 2 ? M.crystal : M.purpleLit), Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0);
    }
    ring2.rotation.x = Math.PI / 2 + 0.35;
    ring2.rotation.z = 0.3;
    body.add(ring2);
    body.userData.ring2 = ring2;
    add(core, bevelBox(0.10, 0.08, 0.02, M.core, 0.005), 0.14, -0.20, 0.27, 0, 0.3, 0);
  }

  if (tier > 1) root.scale.setScalar([1, 1, 1.025, 1.05, 1.075, 1.10][tier]);

  return {
    name: 'Wisp',
    role: 'Floating Spirit',
    group: root,
    parts: { body, core, hands, orbit },
    animate(state, t, dt) {
      const speed = state === 'walk' ? 1.8 : 1.0;
      body.position.y = HOVER + Math.sin(t * 2.4 * speed) * 0.045;
      core.rotation.y = Math.sin(t * 0.8) * 0.15;
      orbit.rotation.y = t * (state === 'attack' ? 2.4 : 0.9);
      shards.forEach((s, i) => { s.rotation.y = t * 1.5 + i; s.position.y = Math.sin(t * 2 + i * 1.7) * 0.10 + 0.05; });
      hands.forEach((h, i) => {
        const s = i === 0 ? -1 : 1;
        h.position.y = -0.12 + Math.sin(t * 3 + i * 2) * 0.035;
        if (state === 'attack') {
          const cyc = (t * 1.6) % 1;
          h.position.z = 0.10 + Math.max(0, Math.sin(cyc * Math.PI * 2)) * 0.22;
          h.position.x = s * 0.42;
        } else {
          h.position.z = 0.10;
          h.position.x = s * 0.50;
        }
      });
      tail.rotation.z = Math.sin(t * 2.0) * 0.12;
      tail.rotation.x = Math.cos(t * 1.6) * 0.08;
      if (body.userData.ring2) body.userData.ring2.rotation.z = 0.3 + t * 0.6;
    },
  };
}
