import * as THREE from '../../vendor/three.module.min.js?v=7';
import { bevelBox, bevelShape, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=7';

// Skeleton — PS2 / PSP / Torchlight-grade smooth low-poly hero geometry (Lv 1–5).
// Convention: faces +Z. Character's RIGHT hand (sword) is at -X (viewer's left),
// shield in the LEFT hand at +X (viewer's right), as in the concept art.

// ---------------------------------------------------------------- helpers
function mesh(geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
const V2 = (r, y) => new THREE.Vector2(r, y);
// Smooth lathe from [radius, y] pairs (bottom -> top).
function lathe(profile, mat, seg = 14) {
  return mesh(new THREE.LatheGeometry(profile.map(([r, y]) => V2(Math.max(0.0005, r), y)), seg), mat);
}
function sph(r, mat, sx = 1, sy = 1, sz = 1, w = 14, h = 10) {
  const m = mesh(new THREE.SphereGeometry(r, w, h), mat);
  m.scale.set(sx, sy, sz);
  return m;
}
function cyl(rTop, rBot, h, mat, seg = 10) {
  return mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat);
}
function capsule(r, len, mat, seg = 8) {
  return mesh(new THREE.CapsuleGeometry(r, len, 3, seg), mat);
}
function tube(points, r, mat, tubular = 12, radial = 6) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return mesh(new THREE.TubeGeometry(curve, tubular, r, radial, false), mat);
}
// Smooth bone shaft: knobby ends, slim middle, along Y centred, length L.
function boneShaft(L, rEnd, rMid, mat, seg = 9) {
  const p = [];
  const n = 10;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const y = -L / 2 + L * t;
    const end = Math.pow(Math.abs(t - 0.5) * 2, 2.2); // 1 at ends, 0 middle
    const knob = Math.pow(Math.max(0, end - 0.55) / 0.45, 0.8);
    const r = rMid + (rEnd - rMid) * end * 0.6 + rEnd * 0.35 * knob;
    p.push([i === 0 || i === n ? r * 0.55 : r, y]);
  }
  p.unshift([0.0005, -L / 2 - rEnd * 0.25]);
  p.push([0.0005, L / 2 + rEnd * 0.25]);
  return lathe(p, mat, seg);
}

let glowTexCache = null;
function glowTex() {
  if (glowTexCache) return glowTexCache;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.3, 'rgba(255,190,90,0.45)');
  grad.addColorStop(1, 'rgba(255,120,30,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  glowTexCache = new THREE.CanvasTexture(c);
  return glowTexCache;
}
function glowSprite(color, size, opacity = 0.7) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity }));
  s.scale.setScalar(size);
  return s;
}

// Diamond-section blade: fuller ridge in the middle, honed edges, tapers to a point.
function bladeGeometry(len, halfW, halfT) {
  const pos = [], idx = [];
  const rings = 8;
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const y = -len * t;
    const taper = t < 0.78 ? 1 - 0.08 * t : (1 - 0.08 * 0.78) * (1 - (t - 0.78) / 0.22);
    const w = halfW * Math.max(0.001, taper), th = halfT * Math.max(0.05, 1 - 0.6 * t * t);
    // 4 verts: +X edge, +Z ridge, -X edge, -Z ridge
    pos.push(w, y, 0, 0, y, th, -w, y, 0, 0, y, -th);
  }
  for (let i = 0; i < rings; i++) {
    for (let k = 0; k < 4; k++) {
      const a = i * 4 + k, b = i * 4 + ((k + 1) % 4), c = a + 4, d = b + 4;
      idx.push(a, c, b, b, c, d);
    }
  }
  // base cap
  const base = pos.length / 3;
  pos.push(0, 0, 0);
  for (let k = 0; k < 4; k++) idx.push(base, (k + 1) % 4, k);
  const tip = pos.length / 3;
  pos.push(0, -len - halfW * 0.9, 0);
  const last = rings * 4;
  for (let k = 0; k < 4; k++) idx.push(tip, last + k, last + ((k + 1) % 4));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

// Curved heater/kite shield shell from an outline, bowed toward +Z.
function curvedShield(outline, depth, mat, bow = 0.05) {
  const shape = new THREE.Shape();
  outline.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -depth / 2);
  const p = g.attributes.position;
  let maxR = 0.001;
  for (let i = 0; i < p.count; i++) maxR = Math.max(maxR, Math.hypot(p.getX(i), p.getY(i) * 0.7));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const k = Math.min(1, Math.hypot(x, y * 0.7) / maxR);
    p.setZ(i, p.getZ(i) + bow * (1 - k * k));
  }
  g.computeVertexNormals();
  return mesh(g, mat);
}

// Flowing cape: curved sheet with soft vertical folds and a tattered hem.
function capeGeometry(wTop, wBot, len, folds = 4, amp = 0.035, tier = 4) {
  const nx = 14, ny = 12;
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= ny; j++) {
    const v = j / ny;
    const w = wTop + (wBot - wTop) * v;
    for (let i = 0; i <= nx; i++) {
      const u = i / nx;
      const x = (u - 0.5) * w;
      const wave = Math.sin(u * Math.PI * folds) * amp * (0.25 + 0.75 * v);
      const curveBack = -0.10 * v * v - 0.05 * Math.pow(Math.abs(u - 0.5) * 2, 2) * (1 - v * 0.5);
      let y = -len * v;
      // tattered hem
      if (j === ny) y += (Math.abs(Math.sin(u * 17.3 + tier)) * 0.07 + (i % 2) * 0.025);
      pos.push(x, y, curveBack + wave);
      uv.push(u, 1 - v);
    }
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Smooth partial dome (for helms / pauldrons): open at the bottom.
function dome(r, mat, phiLen = Math.PI * 0.55, seg = 16) {
  return mesh(new THREE.SphereGeometry(r, seg, 10, 0, Math.PI * 2, 0, phiLen), mat);
}

// ---------------------------------------------------------------- model
export function createModel(tier = 1) {
  tier = Math.max(1, Math.min(5, Math.round(tier) || 1));
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const S = (o) => ({ ...o, smooth: true });
  const M = {
    bone: sculptMat(0xdccfae, S(SM.BONE)),
    boneLit: sculptMat(0xecdfbf, S(SM.BONE)),
    boneDark: sculptMat(0xac9c7c, S(SM.BONE)),
    boneDeep: sculptMat(0x6e624c, S(SM.BONE)),
    socket: sculptMat(0x070605, SM.SOCKET),
    glow: sculptMat(tier >= 4 ? 0xffa020 : 0xff8a18, { ...SM.GLOW, emissiveIntensity: tier >= 4 ? 3.2 : 2.4 }),
    core: sculptMat(0xffeb7a, SM.GLOW_CORE),
    tunic: sculptMat(0x262228, S(SM.CLOTH)),
    tunicDark: sculptMat(0x1a171c, S(SM.CLOTH)),
    rib: sculptMat(0xcfc2a2, S(SM.BONE)),
    belt: sculptMat(0x3a281c, S(SM.LEATHER)),
    brass: sculptMat(0xa8843f, S(SM.BRASS)),
    iron: sculptMat(0x555c64, S(SM.DARK_METAL)),
    ironLit: sculptMat(0x737b84, S(SM.DARK_METAL)),
    ironDark: sculptMat(0x34393f, S(SM.DARK_METAL)),
    steel: sculptMat(tier >= 4 ? 0x8e969f : 0xb4bcc5, { ...S(SM.STEEL), metalness: 0.55, roughness: 0.38 }),
    edge: sculptMat(0xeef3f8, { ...S(SM.STEEL_EDGE), metalness: 0.5, roughness: 0.28 }),
    ember: sculptMat(0xff6a1a, { roughness: 0.3, metalness: 0.1, emissive: 0xff5a10, emissiveIntensity: 2.6, grain: false }),
    rune: sculptMat(0xffb040, { roughness: 0.3, metalness: 0.1, emissive: 0xff8a1a, emissiveIntensity: 2.2, grain: false }),
    wood: sculptMat(0x6a4528, S(SM.WOOD)),
    leather: sculptMat(0x3b2a20, S(SM.LEATHER)),
    cape: new THREE.MeshStandardMaterial({ color: tier >= 5 ? 0x6e1620 : 0x5a141c, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.3 }),
    capeDark: sculptMat(0x3e0e14, S(SM.CLOTH)),
    gold: sculptMat(0xd9ad48, S(SM.BRASS)),
    obsidian: sculptMat(0x15121a, { roughness: 0.25, metalness: 0.4, smooth: true }),
  };

  // ------------------------------------------------------------------ LEGS
  function makeLeg(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.11, 0.46, 0);
    add(g, sph(0.06, M.boneDark, 1, 0.85, 1), 0, -0.02, 0);             // hip joint
    add(g, boneShaft(0.20, 0.046, 0.03, M.bone), 0, -0.14, 0);          // femur
    add(g, sph(0.047, M.boneLit, 1, 0.8, 1), 0, -0.25, 0.004);          // knee
    add(g, boneShaft(0.16, 0.036, 0.024, M.bone), -0.018, -0.345, 0.006); // tibia
    add(g, boneShaft(0.15, 0.024, 0.016, M.boneDark, 7), 0.03, -0.345, -0.012); // fibula
    if (tier >= 4) {
      // curved greaves
      const gr = cyl(0.062, 0.052, 0.12, tier >= 5 ? M.ironDark : M.ironDark, 12);
      add(g, gr, 0, -0.35, 0);
      add(g, mesh(new THREE.TorusGeometry(0.058, 0.009, 6, 14), tier >= 5 ? M.gold : M.ironLit), 0, -0.295, 0, Math.PI / 2, 0, 0);
      add(g, cone(0.022, 0.07, tier >= 5 ? M.gold : M.ironLit, 6), 0, -0.34, 0.075, Math.PI / 2, 0, 0);
    } else if (tier >= 2) {
      add(g, mesh(new THREE.TorusGeometry(0.04, 0.008, 5, 12), M.leather), 0, -0.30, 0, Math.PI / 2, 0, 0);
    }
    add(g, sph(0.04, M.boneDark, 1, 0.8, 1), 0, -0.41, -0.03);          // ankle / heel
    // sculpted skeletal foot: rounded sole + three toes
    add(g, sph(0.07, M.bone, 1.0, 0.42, 1.45, 12, 8), 0, -0.435, 0.035);
    for (const [tx, tz] of [[-0.046, 0.16], [0, 0.172], [0.046, 0.16]]) {
      const toe = capsule(0.018, 0.03, M.boneLit, 7);
      add(g, toe, tx, -0.44, tz, Math.PI / 2, 0, 0);
    }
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

  // sculpted pelvic hip bone (rounded bowl)
  const pelvis = lathe([[0.0, -0.075], [0.07, -0.065], [0.12, -0.035], [0.145, 0.01], [0.13, 0.04], [0.0, 0.045]], M.boneDark, 14);
  pelvis.scale.set(1, 1, 0.68);
  add(chest, pelvis, 0, -0.02, 0);

  // tattered skirt flaps
  [[-0.10, 0.10], [-0.035, 0.13], [0.035, 0.09], [0.10, 0.12]].forEach(([fx, len]) => {
    add(chest, bevelShape([[-0.032, 0], [0.032, 0], [0.01, -len * 0.6], [-0.006, -len]], 0.018, M.tunicDark, 0.004), fx, -0.05, 0.088);
  });
  [[-0.07, 0.09], [0.06, 0.1]].forEach(([fx, len]) => {
    add(chest, bevelShape([[-0.03, 0], [0.03, 0], [0, -len]], 0.018, M.tunicDark, 0.004), fx, -0.05, -0.088, 0, Math.PI, 0);
  });

  // stitched dark leather belt with forged buckle
  const belt = mesh(new THREE.CylinderGeometry(0.165, 0.17, 0.062, 18, 1, true), M.belt);
  belt.material = M.belt;
  add(chest, belt, 0, 0.03, 0).scale.set(1, 1, 0.68);
  add(chest, mesh(new THREE.TorusGeometry(0.166, 0.008, 5, 20), M.leather), 0, 0.06, 0, Math.PI / 2, 0, 0).scale.set(1, 0.68, 1);
  const buckle = mesh(new THREE.TorusGeometry(0.034, 0.011, 6, 12), tier >= 5 ? M.gold : M.brass);
  buckle.scale.set(1.15, 0.9, 1);
  add(chest, buckle, 0, 0.03, 0.118);
  add(chest, bevelBox(0.012, 0.05, 0.012, tier >= 5 ? M.gold : M.brass, 0.003), 0.0, 0.03, 0.124);

  // vertebral spine (stacked rounded vertebrae) behind
  for (let i = 0; i < 6; i++) add(chest, sph(0.026 - i * 0.0008, M.boneDark, 1, 0.7, 1, 8, 6), 0, 0.07 + i * 0.058, -0.075);

  // smooth tapered dark tunic torso (lathe, slightly squashed front-back)
  const torso = lathe([
    [0.0, 0.05], [0.13, 0.055], [0.15, 0.10], [0.158, 0.18], [0.172, 0.27], [0.185, 0.34], [0.17, 0.385], [0.10, 0.41], [0.0, 0.415],
  ], M.tunic, 18);
  torso.scale.set(1.0, 1, 0.66);
  add(chest, torso, 0, 0, 0);

  // curved individual bone ribs wrapping around the chest, in front of the tunic
  for (let i = 0; i < 4; i++) {
    const y = 0.345 - i * 0.058;
    const w = 0.15 - i * 0.009;
    [-1, 1].forEach((s) => {
      const rib = tube([
        [s * 0.022, y - 0.012, 0.112],
        [s * w * 0.55, y + 0.004, 0.118],
        [s * w, y - 0.004, 0.085],
        [s * (w + 0.035), y - 0.03, 0.02],
        [s * (w + 0.02), y - 0.045, -0.05],
      ], 0.0155 - i * 0.0008, i % 2 ? M.rib : M.bone, 14, 6);
      chest.add(rib);
      // rounded rib tip at sternum
      add(chest, sph(0.017, M.boneLit, 1, 1, 1, 7, 5), s * 0.024, y - 0.012, 0.114);
    });
  }
  // sternum
  const sternum = capsule(0.018, 0.17, M.boneLit, 8);
  add(chest, sternum, 0, 0.25, 0.118);
  // clavicles
  [-1, 1].forEach((s) => {
    chest.add(tube([[s * 0.015, 0.392, 0.09], [s * 0.09, 0.40, 0.10], [s * 0.17, 0.388, 0.05], [s * 0.20, 0.375, 0.0]], 0.014, M.bone, 10, 6));
  });
  // bone shoulder caps
  [-1, 1].forEach((s) => add(chest, sph(0.058, M.boneDark, 1, 0.85, 1), s * 0.20, 0.37, 0));
  // neck vertebrae
  for (let i = 0; i < 2; i++) add(chest, cyl(0.03, 0.032, 0.035, M.boneDark, 8), 0, 0.425 + i * 0.03, 0);

  if (tier >= 3) {
    // chestplate gorget: curved iron collar + side straps
    const gorget = mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.06, 18, 1, true), M.ironDark);
    add(chest, gorget, 0, 0.39, 0).scale.set(1.05, 1, 0.74);
    add(chest, mesh(new THREE.TorusGeometry(0.192, 0.011, 6, 20), tier >= 5 ? M.gold : M.ironLit), 0, 0.362, 0, Math.PI / 2, 0, 0).scale.set(1.05, 0.75, 1);
    [-1, 1].forEach((s) => add(chest, capsule(0.014, 0.24, M.leather, 6), s * 0.168, 0.22, 0.07, 0.0, 0, s * 0.05));
  }
  if (tier >= 4) {
    // sculpted flowing tattered cape with soft cloth folds
    const cape = new THREE.Group();
    cape.position.set(0, 0.40, -0.125);
    cape.rotation.x = 0.10;
    chest.add(cape);
    const cm = mesh(capeGeometry(0.40, 0.54, 0.66, 5, 0.04, tier), M.cape);
    cape.add(cm);
    if (tier >= 5) {
      // gold trim along the shoulders
      add(cape, mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 18, Math.PI), M.gold), 0, -0.005, -0.03, Math.PI / 2, 0, Math.PI);
    }
    [-1, 1].forEach((s) => add(chest, sph(0.03, tier >= 5 ? M.gold : M.ironLit, 1, 1, 1, 8, 6), s * 0.17, 0.39, 0.07));
  }

  // ------------------------------------------------------------------ HEAD
  const head = new THREE.Group();
  head.position.set(0, 0.93, 0.01);
  head.rotation.x = 0.05;
  body.add(head);

  // contoured sculpted cranium: lathe dome with brow / temple / cheek deformation
  {
    const skull = lathe([
      [0.0, 0.0], [0.105, 0.004], [0.14, 0.03], [0.16, 0.08], [0.182, 0.15], [0.198, 0.22],
      [0.20, 0.28], [0.19, 0.335], [0.165, 0.38], [0.12, 0.412], [0.06, 0.43], [0.0, 0.436],
    ], M.bone, 22);
    const p = skull.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const front = Math.max(0, z / 0.2);
      // brow ridge pushes the upper-front forward
      const brow = Math.exp(-Math.pow((y - 0.285) / 0.035, 2)) * front;
      z += 0.018 * brow;
      // eye-socket hollows
      for (const s of [-1, 1]) {
        const d = Math.hypot((x - s * 0.082) / 0.07, (y - 0.205) / 0.06);
        if (d < 1 && z > 0.05) z -= 0.05 * (1 - d * d) * front;
      }
      // temple pinch
      const temp = Math.exp(-Math.pow((y - 0.31) / 0.06, 2)) * Math.max(0, Math.abs(x) / 0.2 - 0.6);
      x *= 1 - 0.08 * temp;
      // cheekbones
      for (const s of [-1, 1]) {
        const d = Math.hypot((x - s * 0.13) / 0.06, (y - 0.14) / 0.045, (z - 0.12) / 0.08);
        if (d < 1) { x += s * 0.012 * (1 - d); z += 0.012 * (1 - d); }
      }
      p.setXYZ(i, x, y, z);
    }
    skull.geometry.computeVertexNormals();
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // rounded-square cross-section keeps the chunky DK silhouette instead of an egg
      const rr = Math.hypot(x, z);
      if (rr > 1e-4) {
        const c = Math.abs(x) / rr, sn = Math.abs(z) / rr;
        const sq = 1 / Math.pow(Math.pow(c, 3.2) + Math.pow(sn, 3.2), 1 / 3.2);
        const k = 1 + (sq - 1) * 0.55;
        x *= k; z *= k;
      }
      // flatter crown
      if (y > 0.33) y = 0.33 + (y - 0.33) * 0.62;
      p.setXYZ(i, x, y, z);
    }
    skull.geometry.computeVertexNormals();
    skull.scale.set(1.2, 0.84, 1.06);
    head.add(skull);
  }
  const F = 0.175;
  // cheekbone plates (rounded)
  [-1, 1].forEach((s) => add(head, sph(0.045, M.boneLit, 1.05, 0.75, 0.7, 10, 8), s * 0.135, 0.145, 0.135));

  // fierce angled brow ridge
  [-1, 1].forEach((s) => {
    const b = sph(0.085, M.boneDark, 1.3, 0.5, 0.6, 12, 8);
    add(head, b, s * 0.082, 0.282, F - 0.005, 0.05, 0, s * 0.24);
  });
  add(head, sph(0.03, M.boneDark, 0.9, 0.8, 0.8, 8, 6), 0, 0.27, F + 0.012);

  // recessed dark sockets + glowing amber eye orbs + soft additive halos
  [-1, 1].forEach((s) => {
    add(head, sph(0.066, M.socket, 1.05, 0.9, 0.45, 12, 8), s * 0.082, 0.205, F - 0.022);
    add(head, sph(0.044, M.glow, 1.0, 0.95, 0.7, 12, 8), s * 0.082, 0.203, F - 0.004);
    add(head, sph(0.02, M.core, 1, 1, 0.6, 8, 6), s * 0.08, 0.205, F + 0.02);
    const halo = glowSprite(tier >= 4 ? 0xffa030 : 0xff8c22, 0.19, 0.55);
    halo.position.set(s * 0.082, 0.204, F + 0.03);
    head.add(halo);
  });

  // sculpted nasal cavity (dark, recessed, inverted heart)
  add(head, bevelShape([[-0.032, 0.032], [0.032, 0.032], [0.018, -0.018], [0, -0.032], [-0.018, -0.018]], 0.016, M.socket, 0.003), 0, 0.122, F - 0.004);

  // tapered contoured upper maxilla + clenched lower jaw with carved teeth
  const maxilla = lathe([[0.0, 0.075], [0.13, 0.08], [0.15, 0.10], [0.15, 0.125], [0.12, 0.135]], M.bone, 16);
  maxilla.scale.set(1, 1, 0.9);
  add(head, maxilla, 0, 0, 0.012);
  const jaw = lathe([[0.0, -0.005], [0.09, 0.0], [0.135, 0.02], [0.15, 0.05], [0.145, 0.075]], M.boneDark, 16);
  jaw.scale.set(1, 1, 0.9);
  add(head, jaw, 0, 0, 0.012);
  add(head, bevelBox(0.25, 0.008, 0.014, M.socket, 0.002), 0, 0.08, F - 0.01);
  for (let i = -3; i <= 3; i++) {
    const zz = F - 0.004 - Math.abs(i) * 0.006;
    add(head, bevelBox(0.03, 0.036, 0.02, M.boneLit, 0.005), i * 0.036, 0.064, zz);
    add(head, bevelBox(0.03, 0.032, 0.02, M.bone, 0.005), i * 0.036, 0.096, zz);
  }
  [-1, 1].forEach((s) => add(head, sph(0.035, M.boneDark, 0.7, 1.3, 1.0, 8, 6), s * 0.15, 0.065, 0.05));

  // ---- head gear by tier (fitted outside the cranium: radius > 0.2, no coplanar overlap)
  if (tier === 3) {
    const helm = lathe([[0.222, 0.30], [0.224, 0.34], [0.21, 0.39], [0.175, 0.435], [0.11, 0.465], [0.0, 0.475]], M.ironLit, 20);
    helm.scale.set(1, 1, 0.97);
    head.add(helm);
    add(head, mesh(new THREE.TorusGeometry(0.222, 0.014, 6, 22), M.ironDark), 0, 0.315, 0, Math.PI / 2, 0, 0).scale.set(1, 0.97, 1);
    add(head, sph(0.16, M.ironLit, 1.0, 0.16, 0.22, 12, 6), 0, 0.318, F + 0.02); // brow band
    for (const sx of [-0.13, 0, 0.13]) add(head, cone(0.026, 0.07, M.ironLit, 7), sx, 0.47 - Math.abs(sx) * 0.25, -0.01);
    [-1, 1].forEach((s) => add(head, sph(0.012, M.brass, 1, 1, 0.6, 6, 4), s * 0.2, 0.315, 0.09));
  }
  if (tier === 4 || tier >= 5) {
    const helmMat = tier >= 5 ? M.ironDark : M.iron;
    const helm = lathe([[0.222, 0.29], [0.226, 0.34], [0.212, 0.395], [0.176, 0.44], [0.11, 0.472], [0.0, 0.482]], helmMat, 20);
    helm.scale.set(1, 1, 0.97);
    head.add(helm);
    add(head, mesh(new THREE.TorusGeometry(0.223, 0.015, 6, 22), tier >= 5 ? M.gold : M.iron), 0, 0.305, 0, Math.PI / 2, 0, 0).scale.set(1, 0.97, 1);
    if (tier === 4) add(head, bevelBox(0.04, 0.07, 0.34, M.ironLit, 0.01), 0, 0.49, -0.02); // crest
    [-1, 1].forEach((s) => {
      // cheek guards
      add(head, sph(0.05, helmMat, 0.45, 1.4, 0.8, 8, 6), s * 0.205, 0.25, 0.05);
    });
    if (tier === 4) {
      [-1, 1].forEach((s) => {
        head.add(tube([[s * 0.21, 0.40, -0.03], [s * 0.29, 0.44, -0.03], [s * 0.35, 0.53, -0.03], [s * 0.36, 0.62, -0.03]], 0.034, M.boneDark, 10, 7));
        add(head, cone(0.02, 0.05, M.boneLit, 6), s * 0.362, 0.64, -0.03, 0, 0, s * -0.1);
      });
    }
  }
  if (tier >= 5) {
    // gold-and-obsidian crown over the helm
    add(head, mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 22), M.gold), 0, 0.40, 0, Math.PI / 2, 0, 0).scale.set(1, 0.97, 1);
    for (const [sx, hh] of [[-0.14, 0.08], [-0.07, 0.1], [0, 0.13], [0.07, 0.1], [0.14, 0.08]]) {
      add(head, cone(0.024, hh, M.gold, 6), sx, 0.455 + hh / 2 - Math.abs(sx) * 0.3, F - 0.06);
    }
    add(head, sph(0.022, M.ember, 1, 1.3, 0.6, 8, 6), 0, 0.41, F + 0.035);
    [-1, 1].forEach((s) => {
      // grand curved horns
      head.add(tube([[s * 0.21, 0.40, -0.03], [s * 0.31, 0.45, -0.03], [s * 0.39, 0.55, -0.03], [s * 0.40, 0.66, -0.03]], 0.04, M.ironDark, 12, 8));
      head.add(tube([[s * 0.40, 0.64, -0.03], [s * 0.385, 0.72, -0.03]], 0.022, M.boneLit, 4, 7));
    });
  }

  // ------------------------------------------------------- ARMS
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.22, 0.84, 0);
    pivot.rotation.z = side * 0.20;
    body.add(pivot);
    add(pivot, sph(0.05, M.boneDark), 0, 0.0, 0);                           // shoulder ball
    add(pivot, boneShaft(0.18, 0.042, 0.03, M.bone), 0, -0.10, 0);          // humerus
    add(pivot, sph(0.044, M.boneLit, 1, 0.8, 1), 0, -0.205, 0);             // elbow
    if (tier >= 2) {
      // smooth curved pauldrons
      const pm = tier >= 4 ? M.ironDark : M.iron;
      const p1 = dome(0.105, pm, Math.PI * 0.55, 14);
      p1.scale.set(1.0, 0.8, 1.05);
      add(pivot, p1, side * 0.02, -0.005, 0, 0, 0, side * -0.25);
      const p2 = mesh(new THREE.SphereGeometry(0.1, 14, 6, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.16), tier >= 4 ? M.iron : M.ironLit);
      p2.scale.set(1.0, 0.85, 1.05);
      add(pivot, p2, side * 0.024, -0.035, 0, 0, 0, side * -0.25);
      [-0.05, 0.05].forEach((rz) => add(pivot, sph(0.011, tier >= 5 ? M.gold : M.ironLit, 1, 1, 0.6, 6, 4), side * 0.02 + rz, 0.035, 0.085));
      if (tier >= 4) add(pivot, cone(0.028, 0.11, tier >= 5 ? M.boneLit : M.ironLit, 7), side * 0.085, 0.075, 0, 0, 0, side * -0.6);
      if (tier >= 5) {
        add(pivot, mesh(new THREE.TorusGeometry(0.098, 0.012, 6, 18), M.gold), side * 0.026, -0.065, 0, Math.PI / 2, 0, 0, ).scale.set(1.0, 1.05, 1);
        add(pivot, cone(0.022, 0.09, M.boneLit, 6), side * 0.02, 0.10, -0.06, 0.3, 0, side * -0.2);
      }
    }
    const fore = new THREE.Group();
    fore.position.set(0, -0.22, 0);
    fore.rotation.x = -0.45;
    pivot.add(fore);
    add(fore, boneShaft(0.16, 0.032, 0.022, M.bone), -0.02, -0.09, 0.005);
    add(fore, boneShaft(0.15, 0.024, 0.017, M.boneDark, 7), 0.024, -0.09, -0.008);
    if (tier >= 2) {
      add(fore, cyl(0.058, 0.05, 0.10, tier >= 4 ? M.ironDark : M.iron, 12), 0, -0.10, 0);
      add(fore, mesh(new THREE.TorusGeometry(0.058, 0.008, 5, 14), tier >= 5 ? M.gold : M.ironLit), 0, -0.055, 0, Math.PI / 2, 0, 0);
    }
    const hand = new THREE.Group();
    hand.position.set(0, -0.20, 0);
    fore.add(hand);
    if (side > 0) {
      // left hand (shield): curled skeletal fingers gripping the shield strap
      add(hand, sph(0.045, M.bone, 1.1, 0.9, 0.8), 0, -0.03, 0);
      for (const kx of [-0.033, -0.011, 0.011, 0.033]) {
        const f = capsule(0.01, 0.04, M.boneLit, 6);
        add(hand, f, kx, -0.08, 0.02, 0.5, 0, 0);
      }
      add(hand, capsule(0.011, 0.035, M.boneDark, 6), -side * 0.05, -0.05, 0.02, 0.6, 0, 0.3);
    }
    return { pivot, fore, hand };
  }
  const R = makeArm(-1);
  const L = makeArm(1);
  const rightArm = R.pivot;
  const leftArm = L.pivot;

  // --- forged steel sword in the right hand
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
    // closed skeletal fist gripping the leather grip (built in the sword frame)
    {
      const fist = new THREE.Group();
      fist.position.set(0, 0.055, 0);
      w.add(fist);
      add(fist, boneShaft(0.09, 0.018, 0.013, M.bone, 7), -0.012, 0.03, -0.075, 0.9, 0, 0);
      add(fist, boneShaft(0.09, 0.016, 0.012, M.boneDark, 7), 0.018, 0.03, -0.075, 0.9, 0, 0);
      // palm behind the grip
      add(fist, sph(0.052, M.bone, 1.0, 1.0, 0.5, 10, 8), 0, 0.0, -0.046);
      // knuckle ridge along the outer side
      add(fist, capsule(0.02, 0.07, M.boneLit, 7), -0.054, 0.0, -0.012, 0, 0, 0);
      // four curled bone fingers wrapping around the front of the grip
      [-0.036, -0.012, 0.012, 0.036].forEach((y) => {
        const a = capsule(0.011, 0.036, M.bone, 6); add(fist, a, -0.044, y, 0.016, Math.PI / 2, 0, 0);
        add(fist, sph(0.013, M.boneLit, 1, 1, 1, 6, 5), -0.044, y, 0.04);
        const b = capsule(0.011, 0.04, M.boneLit, 6); add(fist, b, -0.012, y, 0.041, 0, 0, Math.PI / 2);
        const c = capsule(0.011, 0.018, M.bone, 6); add(fist, c, 0.03, y, 0.026, 0, 0, Math.PI / 2 - 0.5);
      });
      // curled thumb closing over the grip
      add(fist, capsule(0.015, 0.03, M.boneDark, 6), 0.052, 0.026, -0.024, 0.3, 0, 0);
      add(fist, capsule(0.014, 0.035, M.bone, 6), 0.04, 0.046, 0.01, Math.PI / 2 - 0.25, 0, 0.35);
      add(fist, sph(0.015, M.boneLit, 1, 1, 1, 6, 5), 0.008, 0.05, 0.038);
    }
    // leather-wrapped cylindrical grip + faceted pommel
    add(w, cyl(0.019, 0.021, 0.13, M.leather, 10), 0, 0.05, 0);
    for (const gy of [0.015, 0.04, 0.065, 0.09, 0.11]) add(w, mesh(new THREE.TorusGeometry(0.021, 0.004, 4, 10), M.leather), 0, gy, 0, Math.PI / 2 + 0.25, 0, 0);
    const pommel = mesh(new THREE.OctahedronGeometry(0.03, 0), tier >= 4 ? M.ironDark : M.iron);
    pommel.scale.set(1, 0.8, 1);
    add(w, pommel, 0, 0.132, 0);
    if (tier >= 5) add(w, sph(0.012, M.ember, 1, 1, 1, 6, 5), 0, 0.132, 0.024);
    // forged curved crossguard
    const guardMat = tier >= 5 ? M.gold : tier >= 4 ? M.ironDark : M.iron;
    const gw = tier >= 4 ? 0.11 : 0.085;
    w.add(tube([[-gw, -0.03, 0.0], [-gw * 0.5, -0.022, 0.012], [0, -0.02, 0.016], [gw * 0.5, -0.022, 0.012], [gw, -0.03, 0.0]], 0.016, guardMat, 12, 7));
    [-1, 1].forEach((s) => add(w, sph(0.02, guardMat, 1, 1, 1, 7, 5), s * gw, -0.03, 0));
    // blade
    const bg = new THREE.Group();
    swordBlade = bg;
    bg.rotation.x = -1.2;   // ready stance: blade points forward
    w.add(bg);
    const bladeMesh = mesh(bladeGeometry(bladeLen, bladeW * 1.25, 0.017), M.steel);
    add(bg, bladeMesh, 0, -0.035, 0, 0, Math.PI / 2, 0);   // flat of the blade faces the camera
    // bright honed edge strips along both edges
    [-1, 1].forEach((s) => {
      const e = mesh(bladeGeometry(bladeLen * 0.98, bladeW * 0.22, 0.007), M.edge);
      add(bg, e, 0, -0.036, s * bladeW * 1.0, 0, Math.PI / 2, 0);
    });
    if (tier >= 4) {
      for (let i = 0; i < 3; i++) [-1, 1].forEach((s) => add(bg, bevelBox(0.006, 0.026, 0.016, tier >= 5 ? M.ember : M.rune, 0.002), s * 0.016, -0.10 - i * 0.11, 0, 0, 0, Math.PI / 4));
    }
    if (tier >= 5) {
      // gold inlay at the blade base
      add(bg, bevelBox(0.036, 0.02, bladeW * 2.0, M.gold, 0.003), 0, -0.045, 0);
    }
  }

  // --- curved wooden heater/kite shield with riveted iron rim in the left hand
  {
    const s = new THREE.Group();
    s.position.set(0.02, -0.06, 0.10);
    s.rotation.y = -0.25;
    L.hand.add(s);
    const k = tier >= 5 ? 1.18 : tier >= 3 ? 1.08 : 1.0;
    const outline = [[-0.17, 0.20], [0.17, 0.20], [0.18, 0.02], [0.12, -0.16], [0, -0.30], [-0.12, -0.16], [-0.18, 0.02]].map(([x, y]) => [x * k, y * k]);
    const rimMat = tier >= 5 ? M.gold : tier >= 3 ? M.ironLit : M.ironDark;
    const rim = outline.map(([x, y]) => [x * 1.08, y * 1.08]);
    add(s, curvedShield(rim, 0.03, rimMat, 0.05 * k), 0, 0, -0.004);
    add(s, curvedShield(outline, 0.03, M.wood, 0.055 * k), 0, 0, 0.012);
    // plank seams (thin dark grooves following the bow)
    for (const px of [-0.085, 0, 0.085]) {
      const seam = bevelBox(0.006, 0.40 * k, 0.004, M.tunicDark, 0.001);
      const bow = 0.055 * k * (1 - Math.min(1, Math.abs(px * k) / (0.19 * k)) ** 2);
      add(s, seam, px * k, -0.02 * k, 0.03 + bow);
    }
    // domed metallic central boss
    const boss = sph(tier >= 4 ? 0.055 : 0.048, tier >= 5 ? M.gold : tier >= 4 ? M.ironDark : M.iron, 1, 1, 0.6, 12, 8);
    add(s, boss, 0, 0.03, 0.07);
    if (tier >= 4) {
      add(s, sph(0.036, M.boneLit, 1, 1.05, 0.7, 10, 8), 0, 0.035, 0.09);
      [-1, 1].forEach((q) => add(s, sph(0.01, M.socket, 1, 1, 0.5, 6, 4), q * 0.016, 0.042, 0.112));
      add(s, bevelShape([[-0.012, 0.006], [0.012, 0.006], [0, -0.008]], 0.006, M.socket, 0.001), 0, 0.024, 0.113);
      for (let i = -1; i <= 1; i++) add(s, bevelBox(0.009, 0.012, 0.005, M.boneDark, 0.001), i * 0.011, 0.012, 0.11);
    }
    if (tier >= 5) {
      add(s, bevelBox(0.045, 0.045, 0.012, M.ember, 0.002), 0, -0.10 * k, 0.075, 0, 0, Math.PI / 4);
    }
    [[-0.13, 0.16], [0.13, 0.16], [-0.14, 0.0], [0.14, 0.0], [0, -0.25]].forEach(([x, y]) => {
      const kk = Math.min(1, Math.hypot(x * 1.08, y * 0.75) / 0.2);
      add(s, sph(0.011, tier >= 2 ? M.ironLit : M.iron, 1, 1, 0.6, 6, 4), x * k, y * k, 0.03 + 0.05 * k * (1 - kk * kk));
    });
    if (tier >= 2) {
      [[-0.19, 0.10], [0.19, 0.10], [-0.15, -0.14], [0.15, -0.14], [0, -0.33]].forEach(([x, y]) => {
        const c = cone(0.02, 0.06, tier >= 5 ? M.gold : M.ironLit, 6);
        const a = Math.atan2(x, y);
        add(s, c, x * k, y * k, 0.0, 0, 0, -a + Math.PI);
      });
    }
  }

  const scale = [1, 1, 1.03, 1.06, 1.09, 1.12][tier];
  root.scale.setScalar(scale);

  return {
    name: 'Skeleton',
    role: 'Lv 1 Candidate #1',
    tier,
    group: root,
    parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
    animate(state, t, dt) {
      if (swordBlade) swordBlade.rotation.x = -1.2;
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
        const cyc = (t * 1.6) % 1;
        const ease = (k) => k * k * (3 - 2 * k);
        let swing, lean;
        if (cyc < 0.38) { const k = ease(cyc / 0.38); swing = -0.35 + k * 2.75; lean = -k * 0.12; }
        else if (cyc < 0.52) { const k = (cyc - 0.38) / 0.14; swing = 2.40 - k * k * 3.75; lean = -0.12 + k * 0.42; }
        else if (cyc < 0.64) { swing = -1.35; lean = 0.30; }
        else { const k = ease((cyc - 0.64) / 0.36); swing = -1.35 + k * 1.0; lean = 0.30 - k * 0.30; }
        body.rotation.set(lean, (swing + 0.35) * 0.08, 0);
        body.position.y = 0;
        rightArm.rotation.x = swing;
        if (swordBlade) {
          let k;
          if (cyc < 0.26) k = 0;
          else if (cyc < 0.50) k = ease((cyc - 0.26) / 0.24);
          else if (cyc < 0.66) k = 1;
          else k = 1 - ease((cyc - 0.66) / 0.34);
          swordBlade.rotation.x = -1.2 + k * (0.35 + 1.2);
        }
        leftArm.rotation.x = -0.3 - lean * 0.5;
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
