import * as THREE from '../../vendor/three.module.min.js';
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=33';
import { createChamferedBoxGeometry } from '../voxel-kit.js?v=33';
import { glowSprite } from './hero-common.js?v=33';

// ---------------------------------------------------------------------------
// Lord of Hell — HD Upgrade #2 (?v=33): Dungeon Heart & Both Portals
// Matches dungeon-heart-portals-hd.jpg concept art.
// Convention: +Y up, floor top at y = 0, front faces +Z. 1 tile = 1.6 units.
// Every factory returns { group, update(t), lights } — shadowless point lights,
// single-plane procedural vortexes (zero stacked portal textures).
// ---------------------------------------------------------------------------

export const M = {
  obsidian:   sculptMat(0x1d1a24, { roughness: 0.45, metalness: 0.18, surface: 'grain' }),
  obsidianLit:sculptMat(0x2c2836, { roughness: 0.42, metalness: 0.18, surface: 'grain' }),
  basalt:     sculptMat(0x18161f, { roughness: 0.66, metalness: 0.14, surface: 'grain' }),
  basaltLit:  sculptMat(0x292534, { roughness: 0.56, metalness: 0.16, surface: 'grain' }),
  basaltDark: sculptMat(0x100e16, { roughness: 0.78, metalness: 0.10, surface: 'grain' }),
  slate:      sculptMat(0x34303f, { roughness: 0.84, metalness: 0.06 }),
  slateLit:   sculptMat(0x464055, { roughness: 0.8, metalness: 0.06 }),
  slateDark:  sculptMat(0x25222e, { roughness: 0.88, metalness: 0.05 }),
  mortar:     sculptMat(0x141119, { roughness: 0.96, metalness: 0.02 }),
  rock:       sculptMat(0x2a2326, { roughness: 0.92, metalness: 0.04 }),
  rockLit:    sculptMat(0x3a3032, { roughness: 0.9, metalness: 0.04 }),
  rockDark:   sculptMat(0x1b1619, { roughness: 0.95, metalness: 0.03 }),
  earth:      sculptMat(0x3a2b24, { roughness: 0.97, metalness: 0.0 }),
  earthLit:   sculptMat(0x4a372c, { roughness: 0.96, metalness: 0.0 }),
  earthDark:  sculptMat(0x271c18, { roughness: 0.98, metalness: 0.0 }),
  claimed:    sculptMat(0x35304a, { roughness: 0.42, metalness: 0.12, surface: 'grain' }),
  claimedLit: sculptMat(0x423c5c, { roughness: 0.38, metalness: 0.12, surface: 'grain' }),
  claimedDark:sculptMat(0x28243a, { roughness: 0.5, metalness: 0.1, surface: 'grain' }),
  gold:       sculptMat(0xe0b24c, SM.BRASS),
  goldLit:    sculptMat(0xf6d272, { ...SM.BRASS, roughness: 0.22 }),
  goldDark:   sculptMat(0x9c7426, SM.BRASS),
  heroGold:   sculptMat(0xd8a842, { roughness: 0.26, metalness: 0.82, surface: 'steel' }),
  heroGoldLit:sculptMat(0xf4cf72, { roughness: 0.20, metalness: 0.85, surface: 'steel' }),
  heroGoldDk: sculptMat(0x8e6820, { roughness: 0.36, metalness: 0.78, surface: 'steel' }),
  iron:       sculptMat(0x2e2e36, { ...SM.DARK_METAL, roughness: 0.42, metalness: 0.5 }),
  ironLit:    sculptMat(0x4a4a56, { ...SM.DARK_METAL, roughness: 0.38, metalness: 0.5 }),
  chainIron:  sculptMat(0x2a2932, { roughness: 0.36, metalness: 0.74, surface: 'steel' }),
  brass:      sculptMat(0xc49a48, SM.BRASS),
  ivory:      sculptMat(0xe6dcc4, { roughness: 0.48, metalness: 0.04, surface: 'bone' }),
  ivoryLit:   sculptMat(0xf4ecd8, { roughness: 0.42, metalness: 0.04, surface: 'bone' }),
  ivoryDark:  sculptMat(0xbcae92, { roughness: 0.6, metalness: 0.04, surface: 'bone' }),
  marble:     sculptMat(0xd8d0c0, { roughness: 0.42, metalness: 0.05, surface: 'bone' }),
  marbleLit:  sculptMat(0xede6d6, { roughness: 0.34, metalness: 0.05, surface: 'bone' }),
  marbleDark: sculptMat(0xa89f8d, { roughness: 0.56, metalness: 0.05, surface: 'bone' }),
  crystal:    sculptMat(0xd81038, { roughness: 0.10, metalness: 0.16, emissive: 0xff1e42, emissiveIntensity: 0.92, grain: false, flatShading: true }),
  crystalLit: sculptMat(0xff4a68, { roughness: 0.08, metalness: 0.14, emissive: 0xff2c52, emissiveIntensity: 1.45, grain: false, flatShading: true }),
  crystalCore:sculptMat(0xffb8c0, { roughness: 0.08, metalness: 0.0, emissive: 0xff5a6a, emissiveIntensity: 2.8, grain: false, flatShading: true }),
  crimsonRune:sculptMat(0xff2a3c, { roughness: 0.25, metalness: 0.0, emissive: 0xff182e, emissiveIntensity: 2.6, grain: false }),
  magma:      sculptMat(0xff6a1e, { roughness: 0.35, metalness: 0.0, emissive: 0xff4a0a, emissiveIntensity: 2.2, grain: false }),
  magmaHot:   sculptMat(0xffc04a, { roughness: 0.3, metalness: 0.0, emissive: 0xffa020, emissiveIntensity: 2.8, grain: false }),
  runePurple: sculptMat(0xd078ff, { roughness: 0.22, metalness: 0.0, emissive: 0xaa38ff, emissiveIntensity: 2.8, grain: false }),
  flameOuter: sculptMat(0xff7a1c, { roughness: 0.3, metalness: 0.0, emissive: 0xff5a0a, emissiveIntensity: 2.2, grain: false }),
  flameMid:   sculptMat(0xffb02a, { roughness: 0.3, metalness: 0.0, emissive: 0xff9a10, emissiveIntensity: 2.8, grain: false }),
  flameCore:  sculptMat(0xfff2b0, { roughness: 0.2, metalness: 0.0, emissive: 0xffe680, emissiveIntensity: 3.4, grain: false }),
  vFlameOuter:sculptMat(0x8820ff, { roughness: 0.3, metalness: 0.0, emissive: 0x7614ff, emissiveIntensity: 2.3, grain: false }),
  vFlameMid:  sculptMat(0xd058ff, { roughness: 0.3, metalness: 0.0, emissive: 0xc23cff, emissiveIntensity: 2.9, grain: false }),
  vFlameCore: sculptMat(0xffe0ff, { roughness: 0.2, metalness: 0.0, emissive: 0xffb8ff, emissiveIntensity: 3.4, grain: false }),
  coal:       sculptMat(0x3a1a10, { roughness: 0.8, metalness: 0.0, emissive: 0xff4a10, emissiveIntensity: 0.9, grain: false }),
  vCoal:      sculptMat(0x281038, { roughness: 0.8, metalness: 0.0, emissive: 0x9028ff, emissiveIntensity: 1.2, grain: false }),
  wood:       sculptMat(0x4a2e1a, SM.WOOD),
};

const CHAMFER = createChamferedBoxGeometry(1.0, 0.09); // unit chamfered cube for instancing

function hash(n) { const h = Math.abs(Math.sin(n * 12.9898 + 78.233) * 43758.5453); return h - Math.floor(h); }

// Faceted crystal: hexagonal bipyramid stretched along Y (flat-shaded facets catch PMREM).
function crystalGeo(r, hTop, hBot) {
  const g = new THREE.CylinderGeometry(r, 0.0001, hBot, 6, 1);
  const top = new THREE.CylinderGeometry(0.0001, r, hTop, 6, 1);
  return { top, bot: g };
}

function makeCrystal(r, hTop, hBot, mat, matTop) {
  const grp = new THREE.Group();
  const { top, bot } = crystalGeo(r, hTop, hBot);
  const t = new THREE.Mesh(top, matTop || mat); t.position.y = hTop / 2; t.castShadow = true;
  const b = new THREE.Mesh(bot, mat); b.position.y = -hBot / 2; b.castShadow = true;
  grp.add(t, b);
  return grp;
}

// Custom 3D faceted cut-ruby heart crystal geometry (flat-shaded, crisp gothic heart silhouette).
let _heartGeoCache = null;
function getFacetedHeartGeo() {
  if (_heartGeoCache) return _heartGeoCache;
  // 14-vertex perimeter loop (CCW in XY plane)
  const rim = [
    [ 0.00, -0.68], // 0: bottom point
    [ 0.30, -0.34], // 1
    [ 0.56, -0.02], // 2
    [ 0.64,  0.26], // 3: right widest
    [ 0.54,  0.50], // 4: right lobe outer
    [ 0.34,  0.58], // 5: right lobe peak
    [ 0.14,  0.46], // 6: right cleft shoulder
    [ 0.00,  0.28], // 7: center cleft
    [-0.14,  0.46], // 8: left cleft shoulder
    [-0.34,  0.58], // 9: left lobe peak
    [-0.54,  0.50], // 10: left lobe outer
    [-0.64,  0.26], // 11: left widest
    [-0.56, -0.02], // 12
    [-0.30, -0.34], // 13
  ];
  const n = rim.length;
  const positions = [];
  const pushTri = (a, b, c) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  // Inner bevel ring on front (+z) and back (-z), plus faceted central ridge peaks
  const cx = 0, cy = 0.06;
  const zRim = 0.055;
  const zMid = 0.25;
  const zPeak = 0.40;
  const midF = rim.map(([x, y]) => [cx + (x - cx) * 0.64, cy + (y - cy) * 0.64, zMid]);
  const midB = rim.map(([x, y]) => [cx + (x - cx) * 0.64, cy + (y - cy) * 0.64, -zMid]);
  const rimF = rim.map(([x, y]) => [x, y, zRim]);
  const rimB = rim.map(([x, y]) => [x, y, -zRim]);
  const peakF = [0, 0.08, zPeak];
  const peakB = [0, 0.08, -zPeak];

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    // Outer girdle (connecting front rim and back rim)
    pushTri(rimF[i], rimB[i], rimB[j]);
    pushTri(rimF[i], rimB[j], rimF[j]);
    // Front bevel (rimF -> midF)
    pushTri(rimF[i], rimF[j], midF[j]);
    pushTri(rimF[i], midF[j], midF[i]);
    // Front crown facets (midF -> peakF)
    pushTri(midF[i], midF[j], peakF);
    // Back bevel (rimB -> midB, reversed winding)
    pushTri(rimB[j], rimB[i], midB[i]);
    pushTri(rimB[j], midB[i], midB[j]);
    // Back crown facets (midB -> peakB, reversed winding)
    pushTri(midB[j], midB[i], peakB);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  _heartGeoCache = geo;
  return geo;
}

// Single arch-shaped doorway geometry with clean [0..1] UVs (ZERO duplicate/stacked planes).
function makeArchDoorGeo(halfW, straightH, archR, segs = 28) {
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, straightH);
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI;
    shape.lineTo(Math.cos(a) * halfW, straightH + Math.sin(a) * archR);
  }
  shape.lineTo(-halfW, 0);
  const geo = new THREE.ShapeGeometry(shape, 1);
  // Normalize UVs cleanly to [0..1] across the doorway bounding box
  const pos = geo.attributes.position;
  const totalH = straightH + archR;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = (x + halfW) / (halfW * 2);
    uvs[i * 2 + 1] = y / totalH;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

// 512x512 procedural swirling purple-magenta galaxy vortex texture for Creature Portal
let _creaturePortalTex = null;
function getCreaturePortalTex() {
  if (_creaturePortalTex) return _creaturePortalTex;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const cx = S / 2, cy = S / 2;

  // Deep void purple-black background filling full square (so rotation never clips corners)
  const bg = g.createRadialGradient(cx, cy, 8, cx, cy, S * 0.72);
  bg.addColorStop(0.00, '#120322');
  bg.addColorStop(0.22, '#2d0854');
  bg.addColorStop(0.55, '#190530');
  bg.addColorStop(0.85, '#0b0216');
  bg.addColorStop(1.00, '#070110');
  g.fillStyle = bg;
  g.fillRect(0, 0, S, S);

  // Luminous swirling galaxy arms (5 main arms + fine filament wisps)
  g.save();
  g.translate(cx, cy);
  const arms = 5;
  for (let arm = 0; arm < arms; arm++) {
    const baseA = (arm / arms) * Math.PI * 2;
    for (let layer = 0; layer < 3; layer++) {
      g.beginPath();
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const r = 10 + t * (S * 0.62);
        const a = baseA + t * 4.4 + layer * 0.14;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.lineCap = 'round';
      if (layer === 0) {
        g.strokeStyle = 'rgba(150, 40, 255, 0.34)';
        g.lineWidth = 34;
      } else if (layer === 1) {
        g.strokeStyle = 'rgba(225, 76, 255, 0.42)';
        g.lineWidth = 14;
      } else {
        g.strokeStyle = 'rgba(255, 200, 255, 0.58)';
        g.lineWidth = 4.5;
      }
      g.stroke();
    }
  }

  // Secondary dark vortex trenches & magenta clouds
  for (let i = 0; i < 42; i++) {
    const t = (i + 0.5) / 42;
    const r = 24 + t * (S * 0.56);
    const a = i * 1.15 + t * 3.8;
    const rad = 14 + (1 - t) * 28;
    const cg = g.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 1, Math.cos(a) * r, Math.sin(a) * r, rad);
    cg.addColorStop(0, i % 2 === 0 ? 'rgba(245, 110, 255, 0.42)' : 'rgba(130, 35, 255, 0.38)');
    cg.addColorStop(1, 'rgba(90, 10, 180, 0)');
    g.fillStyle = cg;
    g.beginPath();
    g.arc(Math.cos(a) * r, Math.sin(a) * r, rad, 0, Math.PI * 2);
    g.fill();
  }

  // Deep swirling abyss eye in the center with bright violet rim
  const eye = g.createRadialGradient(0, 0, 4, 0, 0, 74);
  eye.addColorStop(0.00, 'rgba(12, 2, 26, 0.96)');
  eye.addColorStop(0.32, 'rgba(60, 10, 120, 0.72)');
  eye.addColorStop(0.60, 'rgba(220, 88, 255, 0.65)');
  eye.addColorStop(0.82, 'rgba(140, 30, 240, 0.25)');
  eye.addColorStop(1.00, 'rgba(100, 10, 200, 0)');
  g.fillStyle = eye;
  g.beginPath(); g.arc(0, 0, 74, 0, Math.PI * 2); g.fill();

  // Sparkling arcane starlight motes
  for (let i = 0; i < 85; i++) {
    const r = 18 + hash(i * 3.7) * (S * 0.56);
    const a = hash(i * 9.1) * Math.PI * 2;
    const sz = 1.2 + hash(i * 5.3) * 2.6;
    g.fillStyle = i % 3 === 0 ? 'rgba(255,235,255,0.92)' : 'rgba(230,130,255,0.78)';
    g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, sz, 0, Math.PI * 2); g.fill();
  }
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.center.set(0.5, 0.5);
  tex.anisotropy = 4;
  tex.userData = { _shared: true };
  _creaturePortalTex = tex;
  return tex;
}

// 512x512 procedural radiant sky-blue & golden vertical light-beam + lightning-vein texture for Hero Portal
let _heroPortalTex = null;
function getHeroPortalTex() {
  if (_heroPortalTex) return _heroPortalTex;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const cx = S / 2, cy = S * 0.52;

  // Celestial sky-blue & soft lavender-azure base
  const bg = g.createRadialGradient(cx, cy, 18, cx, cy, S * 0.62);
  bg.addColorStop(0.00, '#fff7dc');
  bg.addColorStop(0.26, '#e6c88a');
  bg.addColorStop(0.55, '#6a84c4');
  bg.addColorStop(0.84, '#3d5898');
  bg.addColorStop(1.00, '#283d76');
  g.fillStyle = bg;
  g.fillRect(0, 0, S, S);

  // Soft golden aura wash around center
  const aura = g.createRadialGradient(cx, cy, 8, cx, cy, S * 0.44);
  aura.addColorStop(0.00, 'rgba(255, 250, 224, 0.96)');
  aura.addColorStop(0.35, 'rgba(255, 214, 118, 0.65)');
  aura.addColorStop(0.75, 'rgba(255, 196, 92, 0.18)');
  aura.addColorStop(1.00, 'rgba(255, 190, 80, 0)');
  g.fillStyle = aura;
  g.fillRect(0, 0, S, S);

  // Crackling golden lightning veins radiating from the center beam
  g.save();
  for (let b = 0; b < 22; b++) {
    const startY = S * (0.14 + hash(b * 4.3) * 0.72);
    const dir = b % 2 === 0 ? 1 : -1;
    let x = cx + (hash(b * 2.1) - 0.5) * 18;
    let y = startY;
    g.beginPath();
    g.moveTo(x, y);
    const segs = 7;
    for (let s = 1; s <= segs; s++) {
      x += dir * (18 + hash(b * 13 + s * 7) * 32);
      y += (hash(b * 19 + s * 11) - 0.48) * 44;
      g.lineTo(x, y);
    }
    g.strokeStyle = 'rgba(255, 215, 110, 0.36)';
    g.lineWidth = 5.5;
    g.stroke();
    g.strokeStyle = 'rgba(255, 248, 215, 0.85)';
    g.lineWidth = 1.8;
    g.stroke();
  }
  g.restore();

  // Blazing vertical celestial golden-white light pillar down the center
  const beamW = g.createLinearGradient(cx - 110, 0, cx + 110, 0);
  beamW.addColorStop(0.00, 'rgba(255, 210, 100, 0)');
  beamW.addColorStop(0.28, 'rgba(255, 224, 130, 0.45)');
  beamW.addColorStop(0.45, 'rgba(255, 250, 220, 0.92)');
  beamW.addColorStop(0.50, 'rgba(255, 255, 245, 1.00)');
  beamW.addColorStop(0.55, 'rgba(255, 250, 220, 0.92)');
  beamW.addColorStop(0.72, 'rgba(255, 224, 130, 0.45)');
  beamW.addColorStop(1.00, 'rgba(255, 210, 100, 0)');
  g.fillStyle = beamW;
  g.fillRect(cx - 110, 0, 220, S);

  // Subtle horizontal golden flare near the center
  const flare = g.createRadialGradient(cx, cy, 2, cx, cy, 90);
  flare.addColorStop(0.0, 'rgba(255, 255, 245, 0.95)');
  flare.addColorStop(0.4, 'rgba(255, 228, 145, 0.45)');
  flare.addColorStop(1.0, 'rgba(255, 210, 110, 0)');
  g.fillStyle = flare;
  g.beginPath(); g.arc(cx, cy, 90, 0, Math.PI * 2); g.fill();

  // Golden border shimmer
  g.strokeStyle = 'rgba(255, 222, 138, 0.45)';
  g.lineWidth = 14;
  g.strokeRect(7, 7, S - 14, S - 14);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.userData = { _shared: true };
  _heroPortalTex = tex;
  return tex;
}

// Layered animated voxel flame (outer / mid / core) + additive glow halo.
export function makeFlame(scale = 1, violet = false) {
  const f = new THREE.Group();
  const mO = violet ? M.vFlameOuter : M.flameOuter;
  const mM = violet ? M.vFlameMid : M.flameMid;
  const mC = violet ? M.vFlameCore : M.flameCore;
  const outer = cone(0.17 * scale, 0.46 * scale, mO, 5);
  const mid = cone(0.115 * scale, 0.34 * scale, mM, 5);
  const core = cone(0.065 * scale, 0.22 * scale, mC, 5);
  outer.position.y = 0.23 * scale; mid.position.y = 0.17 * scale; core.position.y = 0.11 * scale;
  outer.castShadow = mid.castShadow = core.castShadow = false;
  const tongue = cone(0.06 * scale, 0.2 * scale, mM, 4);
  tongue.position.set(0.07 * scale, 0.34 * scale, 0.02 * scale);
  tongue.castShadow = false;
  f.add(outer, mid, core, tongue);
  const halo = glowSprite(violet ? 0xc058ff : 0xff9a3a, 1.25 * scale, 0.62);
  halo.position.y = 0.24 * scale;
  f.add(halo);
  const phase = Math.random() * 10;
  f.userData.update = (t) => {
    const a = Math.sin(t * 13 + phase), b = Math.sin(t * 21 + phase * 1.7);
    outer.scale.set(1 + a * 0.07, 1 + b * 0.12, 1 + a * 0.07);
    mid.scale.set(1 - a * 0.06, 1 + a * 0.14, 1 - a * 0.06);
    core.scale.y = 1 + b * 0.1;
    tongue.position.y = (0.34 + b * 0.04) * scale;
    tongue.rotation.z = a * 0.2;
    halo.material.opacity = 0.58 + a * 0.08 + b * 0.05;
    halo.scale.setScalar((1.22 + a * 0.08) * scale);
  };
  return f;
}

// Reusable forged iron chain link geometry
const _chainLinkGeo = new THREE.TorusGeometry(0.065, 0.022, 6, 10);
_chainLinkGeo.scale(1.32, 0.86, 1.0);

function makeChainRing(radius, count, mat) {
  const grp = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const link = new THREE.Mesh(_chainLinkGeo, mat);
    link.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    link.rotation.y = -a + Math.PI / 2;
    if (i % 2 === 1) link.rotation.x = Math.PI / 2;
    link.castShadow = true;
    grp.add(link);
  }
  return grp;
}

function makeDrapedChain(p0, p1, sag, count, mat) {
  const grp = new THREE.Group();
  const v0 = new THREE.Vector3(...p0);
  const v1 = new THREE.Vector3(...p1);
  const dir = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const pt = new THREE.Vector3().lerpVectors(v0, v1, t);
    pt.y -= Math.sin(t * Math.PI) * sag;
    const tNext = Math.min(1, t + 0.05);
    const pNext = new THREE.Vector3().lerpVectors(v0, v1, tNext);
    pNext.y -= Math.sin(tNext * Math.PI) * sag;
    dir.subVectors(pNext, pt).normalize();
    const link = new THREE.Mesh(_chainLinkGeo, mat);
    link.scale.setScalar(0.88);
    link.position.copy(pt);
    link.lookAt(pt.clone().add(dir));
    link.rotateY(Math.PI / 2);
    if (i % 2 === 1) link.rotateX(Math.PI / 2);
    link.castShadow = true;
    grp.add(link);
  }
  return grp;
}

// Low ornate brazier helper (dark basalt/crimson, dark basalt/violet, or ivory marble/gold)
function makeStandBrazier(style = 'heart', scale = 1.0) {
  const g = new THREE.Group();
  const isHero = style === 'hero';
  const isViolet = style === 'portal';
  const mStone = isHero ? M.marble : M.basalt;
  const mStoneLit = isHero ? M.marbleLit : M.basaltLit;
  const mTrim = isHero ? M.heroGold : (isViolet ? M.ironLit : M.ironLit);
  const mBowl = isHero ? M.heroGold : M.chainIron;
  const mCoal = isViolet ? M.vCoal : M.coal;

  add(g, bevelBox(0.50 * scale, 0.12 * scale, 0.50 * scale, mStone, 0.02 * scale), 0, 0.06 * scale, 0);
  add(g, bevelBox(0.38 * scale, 0.42 * scale, 0.38 * scale, mStoneLit, 0.02 * scale), 0, 0.33 * scale, 0);
  add(g, bevelBox(0.44 * scale, 0.06 * scale, 0.44 * scale, mTrim, 0.012 * scale), 0, 0.56 * scale, 0);
  // Bowl
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.19 * scale, 0.20 * scale, 8), mBowl);
  bowl.position.y = 0.68 * scale; bowl.castShadow = true;
  g.add(bowl);
  // Rim prongs
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    add(g, bevelBox(0.05 * scale, 0.10 * scale, 0.05 * scale, mTrim, 0.008 * scale), Math.cos(a) * 0.24 * scale, 0.80 * scale, Math.sin(a) * 0.24 * scale);
  }
  const coal = new THREE.Mesh(new THREE.CylinderGeometry(0.21 * scale, 0.18 * scale, 0.06 * scale, 8), mCoal);
  coal.position.y = 0.78 * scale;
  g.add(coal);
  // Subtle rune on pedestal front/back
  if (!isHero) {
    const mRune = isViolet ? M.runePurple : M.crimsonRune;
    add(g, bevelBox(0.045 * scale, 0.18 * scale, 0.02 * scale, mRune, 0.004 * scale), 0, 0.33 * scale, 0.195 * scale);
    add(g, bevelBox(0.045 * scale, 0.18 * scale, 0.02 * scale, mRune, 0.004 * scale), 0, 0.33 * scale, -0.195 * scale);
  } else {
    add(g, bevelBox(0.12 * scale, 0.12 * scale, 0.02 * scale, M.heroGoldLit, 0.005 * scale), 0, 0.33 * scale, 0.195 * scale, 0, 0, Math.PI / 4);
  }
  const flame = makeFlame(0.88 * scale, isViolet);
  flame.position.y = 0.80 * scale;
  g.add(flame);
  return { group: g, update: flame.userData.update };
}

// ---------------------------------------------------------------------------
// 1. DUNGEON HEART — Stepped dark basalt dais, glowing crimson magma runes &
// summoning ring, faceted blazing ruby heart crystal, forged iron chain ring,
// flanking horned gargoyle pillars & two low fire braziers.
// ---------------------------------------------------------------------------
export function createDungeonHeart() {
  const group = new THREE.Group();
  const lights = [];
  const ups = [];

  // 1) Stepped dark basalt dais (3 tiers: octagonal/square gothic steps)
  add(group, bevelBox(2.42, 0.16, 2.42, M.basaltDark, 0.03), 0, 0.08, 0);
  add(group, bevelBox(2.00, 0.18, 2.00, M.basalt, 0.03), 0, 0.25, 0);
  add(group, bevelBox(1.56, 0.18, 1.56, M.basaltLit, 0.03), 0, 0.43, 0);
  // Circular raised central altar plinth
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.16, 12), M.basalt);
  altar.position.y = 0.59; altar.castShadow = true; altar.receiveShadow = true;
  group.add(altar);

  // 2) Glowing circular crimson summoning ring underneath the crystal
  const sumRingOuter = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.026, 8, 32), M.crimsonRune);
  sumRingOuter.rotation.x = Math.PI / 2;
  sumRingOuter.position.y = 0.68;
  group.add(sumRingOuter);
  const sumRingInner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.020, 8, 24), M.magmaHot);
  sumRingInner.rotation.x = Math.PI / 2;
  sumRingInner.position.y = 0.682;
  group.add(sumRingInner);
  const sumCore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 16), M.crimsonRune);
  sumCore.position.y = 0.675;
  group.add(sumCore);

  // 3) Glowing crimson magma cracks & runes radiating down the steps on all 4 sides
  for (let s = 0; s < 4; s++) {
    const a = s * Math.PI / 2;
    const cg = new THREE.Group();
    cg.rotation.y = a;
    // Main central crack cascading down each tier
    add(cg, bevelBox(0.055, 0.025, 0.34, M.crimsonRune, 0.004), 0, 0.525, 0.66);
    add(cg, bevelBox(0.055, 0.18, 0.028, M.crimsonRune, 0.004), 0, 0.43, 0.785);
    add(cg, bevelBox(0.052, 0.025, 0.24, M.crimsonRune, 0.004), 0, 0.345, 0.89);
    add(cg, bevelBox(0.052, 0.18, 0.028, M.crimsonRune, 0.004), 0, 0.25, 1.005);
    add(cg, bevelBox(0.048, 0.025, 0.24, M.magma, 0.004), 0, 0.165, 1.11);
    // Flanking diagonal magma veins & rune tick marks
    for (const side of [-1, 1]) {
      add(cg, bevelBox(0.036, 0.022, 0.28, M.crimsonRune, 0.004), side * 0.34, 0.525, 0.62, 0, side * 0.42, 0);
      add(cg, bevelBox(0.036, 0.022, 0.30, M.magma, 0.004), side * 0.48, 0.345, 0.86, 0, side * 0.38, 0);
      add(cg, bevelBox(0.11, 0.022, 0.03, M.crimsonRune, 0.004), 0, 0.168, 1.08 + side * 0.05);
    }
    group.add(cg);
  }

  // 4) Flanking horned demon/gargoyle stone pillars (left & right, slightly rear-set)
  for (const s of [-1, 1]) {
    const pg = new THREE.Group();
    pg.position.set(s * 0.96, 0.16, -0.26);
    pg.rotation.y = s * -0.25; // subtly angled inward toward the heart
    add(pg, bevelBox(0.46, 0.18, 0.46, M.basaltDark, 0.025), 0, 0.09, 0);
    add(pg, bevelBox(0.36, 1.18, 0.36, M.basalt, 0.025), 0, 0.77, 0);
    add(pg, bevelBox(0.44, 0.12, 0.44, M.basaltLit, 0.02), 0, 1.40, 0);
    // Glowing crimson vertical rune on pillar front & back
    for (const fz of [0.185, -0.185]) {
      add(pg, bevelBox(0.045, 0.62, 0.02, M.crimsonRune, 0.004), 0, 0.78, fz);
      add(pg, bevelBox(0.14, 0.04, 0.02, M.crimsonRune, 0.004), 0, 0.96, fz, 0, 0, 0.35);
      add(pg, bevelBox(0.14, 0.04, 0.02, M.crimsonRune, 0.004), 0, 0.66, fz, 0, 0, -0.35);
    }
    // Sculpted horned demon/gargoyle stone bust crowning the pillar
    const head = new THREE.Group();
    head.position.set(0, 1.62, 0.02);
    add(head, bevelBox(0.30, 0.30, 0.30, M.basaltLit, 0.04), 0, 0.04, 0); // cranium
    add(head, bevelBox(0.20, 0.14, 0.18, M.basalt, 0.03), 0, -0.05, 0.16); // snout/jaw
    add(head, bevelBox(0.34, 0.08, 0.12, M.basaltDark, 0.02), 0, 0.14, 0.12); // brow ridge
    // Sweeping obsidian demon horns
    for (const hs of [-1, 1]) {
      add(head, cone(0.06, 0.30, M.obsidianLit, 5), hs * 0.15, 0.28, -0.02, -0.25, 0, hs * -0.45);
      add(head, cone(0.04, 0.22, M.obsidian, 5), hs * 0.26, 0.44, -0.10, -0.55, 0, hs * -0.85);
      // Glowing crimson eyes
      add(head, bevelBox(0.05, 0.028, 0.02, M.crimsonRune, 0.004), hs * 0.08, 0.08, 0.155);
      // Compact stone gargoyle wing stubs on back of shoulders
      add(head, bevelBox(0.14, 0.26, 0.06, M.basaltDark, 0.015), hs * 0.20, -0.06, -0.14, 0.2, hs * -0.3, hs * -0.25);
    }
    pg.add(head);
    group.add(pg);
  }

  // 5) Two low fire braziers flanking the front steps
  for (const s of [-1, 1]) {
    const br = makeStandBrazier('heart', 0.78);
    br.group.position.set(s * 1.06, 0.04, 0.62);
    group.add(br.group);
    ups.push(br.update);
  }

  // 6) Faceted blazing crimson heart-shaped ruby crystal + inner glow
  const crystal = new THREE.Group();
  crystal.position.y = 1.68;
  group.add(crystal);

  const heartMesh = new THREE.Mesh(getFacetedHeartGeo(), M.crystal);
  heartMesh.scale.setScalar(1.02);
  heartMesh.castShadow = true;
  crystal.add(heartMesh);

  // Inner bright ruby core heart (slightly smaller, hot glowing center)
  const coreMesh = new THREE.Mesh(getFacetedHeartGeo(), M.crystalCore);
  coreMesh.scale.setScalar(0.56);
  crystal.add(coreMesh);

  // Soft crimson ambient glow halo behind/around the heart
  const coreGlow = glowSprite(0xff2042, 2.2, 0.52);
  crystal.add(coreGlow);

  // 7) Heavy forged iron chain ring encircling the floating heart (tilted dramatically)
  const chainRing = makeChainRing(0.84, 24, M.chainIron);
  chainRing.position.set(0, 1.56, 0);
  chainRing.rotation.set(0.28, 0, -0.14);
  group.add(chainRing);

  // Warm crimson point light
  const light = new THREE.PointLight(0xff2640, 10, 7.5, 1.6);
  light.position.set(0, 1.75, 0.25);
  light.castShadow = false;
  group.add(light);
  lights.push(light);

  const floorGlow = glowSprite(0xff2a38, 2.5, 0.30);
  floorGlow.position.y = 0.72;
  group.add(floorGlow);

  return {
    group, lights,
    update(t) {
      // Rhythmic double heartbeat pulse ("lub-dub")
      const beat1 = Math.pow(Math.max(0, Math.sin(t * 2.5)), 4);
      const beat2 = Math.pow(Math.max(0, Math.sin(t * 2.5 - 0.55)), 4) * 0.55;
      const hb = beat1 + beat2;
      const sc = 1.0 + hb * 0.065;
      crystal.position.y = 1.68 + Math.sin(t * 1.6) * 0.075;
      crystal.rotation.y = t * 0.36;
      heartMesh.scale.setScalar(1.02 * sc);
      coreMesh.scale.setScalar(0.56 * (1 + hb * 0.1));
      chainRing.rotation.y = -t * 0.18;
      coreGlow.material.opacity = 0.44 + hb * 0.20;
      coreGlow.scale.setScalar(2.1 + hb * 0.32);
      light.intensity = 9.5 + hb * 3.8;
      floorGlow.material.opacity = 0.24 + hb * 0.12;
      for (const u of ups) u(t);
    },
  };
}

// ---------------------------------------------------------------------------
// 2. CREATURE PORTAL — Horned spiked obsidian archway, glowing violet runes,
// draped iron chains to two violet-flame braziers, floating runestone shards,
// and EXACTLY ONE clean swirling galaxy vortex plane (zero double texture!).
// ---------------------------------------------------------------------------
export function createCreaturePortal() {
  const group = new THREE.Group();
  const ups = [];

  const px = 1.02; // pillar center X
  const cy = 2.08; // arch springing Y
  const R = 1.02;  // arch radius

  // 1) Stepped dark basalt flagstone base
  add(group, bevelBox(3.45, 0.16, 1.55, M.basaltDark, 0.03), 0, 0.08, 0.06);
  add(group, bevelBox(3.15, 0.10, 1.32, M.basalt, 0.025), 0, 0.21, 0.04);

  // 2) Heavy chiseled obsidian pillars with carved glowing violet runes
  for (const s of [-1, 1]) {
    const x = s * px;
    add(group, bevelBox(0.76, 0.22, 0.84, M.basaltLit, 0.03), x, 0.36, 0);
    // Stacked dark basalt ashlar courses
    const rows = 4, rh = 0.38;
    for (let r = 0; r < rows; r++) {
      const y = 0.48 + r * rh + rh / 2;
      add(group, bevelBox(0.66, rh - 0.025, 0.70, r % 2 === 0 ? M.basalt : M.basaltLit, 0.025), x, y, 0);
    }
    // Outer jagged obsidian buttress spikes along pillar edge
    add(group, cone(0.11, 0.46, M.obsidianLit, 5), x + s * 0.38, 1.25, 0, 0, 0, s * -0.42);
    add(group, cone(0.09, 0.38, M.obsidian, 5), x + s * 0.36, 1.85, 0, 0, 0, s * -0.35);
    // Pillar capital
    add(group, bevelBox(0.84, 0.18, 0.82, M.basaltLit, 0.025), x, cy, 0);

    // Glowing violet Norse-style runes on front AND back of pillars
    for (const fz of [0.36, -0.36]) {
      [0.82, 1.28, 1.72].forEach((y, idx) => {
        add(group, bevelBox(0.045, 0.24, 0.02, M.runePurple, 0.005), x, y, fz);
        if (idx === 0) {
          add(group, bevelBox(0.14, 0.04, 0.02, M.runePurple, 0.004), x, y + 0.04, fz, 0, 0, 0.45);
          add(group, bevelBox(0.14, 0.04, 0.02, M.runePurple, 0.004), x, y - 0.04, fz, 0, 0, -0.45);
        } else if (idx === 1) {
          add(group, bevelBox(0.13, 0.13, 0.02, M.runePurple, 0.005), x, y, fz, 0, 0, Math.PI / 4);
        } else {
          add(group, bevelBox(0.16, 0.04, 0.02, M.runePurple, 0.004), x, y + 0.05, fz, 0, 0, -0.4);
        }
      });
    }
  }

  // 3) Horned spiked obsidian arch voussoirs + dramatic upward-curving obsidian horns
  const N = 9;
  for (let i = 0; i < N; i++) {
    const a = Math.PI - (i + 0.5) * Math.PI / N;
    const isKey = i === Math.floor(N / 2);
    const w = (Math.PI * R / N) * 1.04;
    const h = isKey ? 0.64 : 0.50;
    const blk = bevelBox(w, h, 0.72, isKey ? M.basaltLit : (i % 2 ? M.basalt : M.basaltLit), 0.025);
    blk.position.set(Math.cos(a) * R, cy + Math.sin(a) * R, 0);
    blk.rotation.z = a - Math.PI / 2;
    group.add(blk);

    // Upward-curving obsidian crest horns/spikes along the arch ridge
    if (!isKey && (i === 1 || i === 2 || i === 3 || i === 5 || i === 6 || i === 7)) {
      const side = i < 4 ? -1 : 1;
      const distFromTop = Math.abs(i - 4);
      const hornH = distFromTop === 1 ? 0.68 : distFromTop === 2 ? 0.58 : 0.44;
      const hr = R + 0.34;
      const hx = Math.cos(a) * hr;
      const hy = cy + Math.sin(a) * hr;
      const tilt = side * (0.22 + distFromTop * 0.14);
      add(group, cone(0.11, hornH, M.obsidianLit, 5), hx, hy + hornH * 0.25, 0, 0, 0, -tilt);
    }

    // Glowing violet runes on select arch voussoirs
    if (!isKey && (i === 2 || i === 6)) {
      const rx = Math.cos(a) * R, ry = cy + Math.sin(a) * R;
      for (const fz of [0.37, -0.37]) {
        const rMesh = bevelBox(0.045, 0.20, 0.02, M.runePurple, 0.004);
        rMesh.position.set(rx, ry, fz);
        rMesh.rotation.z = a - Math.PI / 2;
        group.add(rMesh);
      }
    }
  }

  // Prominent horned keystone crest with glowing violet bindrune
  const ky = cy + R;
  add(group, bevelBox(0.62, 0.52, 0.78, M.basaltLit, 0.03), 0, ky + 0.12, 0);
  for (const fz of [0.40, -0.40]) {
    add(group, bevelBox(0.055, 0.34, 0.025, M.runePurple, 0.005), 0, ky + 0.12, fz);
    add(group, bevelBox(0.18, 0.18, 0.025, M.runePurple, 0.005), 0, ky + 0.18, fz, 0, 0, Math.PI / 4);
    add(group, bevelBox(0.18, 0.18, 0.025, M.runePurple, 0.005), 0, ky + 0.05, fz, 0, 0, Math.PI / 4);
  }

  // 4) EXACTLY ONE clean swirling galaxy vortex mesh inside the arch (ZERO stacked/duplicate planes!)
  const openHalfW = px - 0.31; // 0.71
  const archR = R - 0.24;      // 0.78
  const vortexTex = getCreaturePortalTex().clone();
  vortexTex.needsUpdate = true;
  vortexTex.center.set(0.5, 0.5);
  const vortexMat = new THREE.MeshBasicMaterial({
    map: vortexTex,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const vortexMesh = new THREE.Mesh(makeArchDoorGeo(openHalfW, cy - 0.24, archR, 28), vortexMat);
  vortexMesh.position.set(0, 0.25, 0);
  group.add(vortexMesh);

  // 5) Two flanking violet-flame braziers + draped iron chains from arch pillars
  for (const s of [-1, 1]) {
    const br = makeStandBrazier('portal', 0.82);
    br.group.position.set(s * 1.50, 0.04, 0.36);
    group.add(br.group);
    ups.push(br.update);

    // Draped iron chain from mid-pillar to brazier collar
    const chain = makeDrapedChain(
      [s * (px + 0.26), 1.48, 0.24],
      [s * 1.42, 0.62, 0.36],
      0.34,
      11,
      M.chainIron
    );
    group.add(chain);
  }

  // 6) Two floating obsidian runestone shards hovering beside the upper arch
  const shards = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(s * 1.52, 1.92, -0.06);
    sh.rotation.z = s * -0.14;
    add(sh, taperBox(0.26, 0.14, 0.16, 0.10, 0.56, M.basaltLit), 0, 0.04, 0);
    add(sh, cone(0.12, 0.22, M.basaltDark, 4), 0, -0.34, 0, Math.PI, Math.PI / 4, 0);
    for (const fz of [0.075, -0.075]) {
      add(sh, bevelBox(0.036, 0.22, 0.015, M.runePurple, 0.004), 0, 0.04, fz);
      add(sh, bevelBox(0.10, 0.032, 0.015, M.runePurple, 0.004), 0, 0.09, fz, 0, 0, 0.45);
    }
    group.add(sh);
    shards.push({ sh, baseY: 1.92, phase: s > 0 ? 0 : Math.PI });
  }

  // Point light & gentle rising violet motes
  const light = new THREE.PointLight(0xa848ff, 7.5, 6.8, 1.65);
  light.position.set(0, 1.55, 0.75); light.castShadow = false;
  group.add(light);

  const haloRef = glowSprite(0xc068ff, 0.5, 0.5);
  const NM = 12;
  const mp = new Float32Array(NM * 3);
  const mgeo = new THREE.BufferGeometry();
  mgeo.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mgeo, new THREE.PointsMaterial({
    map: haloRef.material.map, color: 0xdfa8ff, size: 0.14,
    transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  group.add(motes);

  return {
    group, lights: [light],
    update(t) {
      // Smooth continuous rotation of the single galaxy vortex texture
      vortexTex.rotation = -t * 0.58;
      light.intensity = 7.2 + Math.sin(t * 2.4) * 1.3;
      for (const s of shards) {
        s.sh.position.y = s.baseY + Math.sin(t * 1.8 + s.phase) * 0.10;
        s.sh.rotation.y = Math.sin(t * 0.9 + s.phase) * 0.22;
      }
      for (let i = 0; i < NM; i++) {
        const a = t * (0.75 + (i % 3) * 0.18) + i * 2.4;
        const rr = 0.22 + (i % 4) * 0.12;
        mp[i * 3] = Math.cos(a) * rr * 1.1;
        mp[i * 3 + 1] = 0.35 + ((t * 0.30 + i * 0.19) % 1) * 2.3;
        mp[i * 3 + 2] = 0.16 + Math.sin(a) * 0.16;
      }
      motes.geometry.attributes.position.needsUpdate = true;
      for (const u of ups) u(t);
    },
  };
}

// ---------------------------------------------------------------------------
// 3. HERO GATE (?v=33 design, restored in ?v=33 after the file was truncated) —
// winged ivory-and-gold arch, gold diamond inlays, gold keystone, spread ivory
// wings with gold tips, two ivory/gold braziers, ONE radiant gold-blue light plane.
// ---------------------------------------------------------------------------
export function createHeroPortal() {
  const group = new THREE.Group();
  const ups = [];
  const px = 1.02;
  const cy = 2.08;
  const R = 1.02;

  // 1) Stepped ivory marble base
  add(group, bevelBox(3.45, 0.16, 1.55, M.marbleDark, 0.03), 0, 0.08, 0.06);
  add(group, bevelBox(3.15, 0.10, 1.32, M.marble, 0.025), 0, 0.21, 0.04);
  add(group, bevelBox(3.20, 0.035, 1.36, M.heroGold, 0.008), 0, 0.265, 0.04);

  // 2) Ivory pillars with gold capitals, bases and gold diamond inlays
  for (const s of [-1, 1]) {
    const x = s * px;
    add(group, bevelBox(0.80, 0.22, 0.86, M.marbleLit, 0.03), x, 0.37, 0);
    add(group, bevelBox(0.84, 0.05, 0.90, M.heroGold, 0.012), x, 0.49, 0);
    const rows = 4, rh = 0.37;
    for (let r = 0; r < rows; r++) {
      const y = 0.515 + r * rh + rh / 2;
      add(group, bevelBox(0.66, rh - 0.02, 0.70, r % 2 === 0 ? M.ivory : M.ivoryLit, 0.025), x, y, 0);
    }
    for (const fz of [0.355, -0.355]) {
      add(group, bevelBox(0.07, 1.30, 0.015, M.heroGold, 0.004), x, 1.25, fz);
      add(group, bevelBox(0.22, 0.22, 0.02, M.heroGoldLit, 0.006), x, 1.25, fz + Math.sign(fz) * 0.006, 0, 0, Math.PI / 4);
    }
    // capital
    add(group, bevelBox(0.78, 0.06, 0.80, M.heroGold, 0.012), x, cy - 0.10, 0);
    add(group, bevelBox(0.90, 0.18, 0.88, M.marbleLit, 0.025), x, cy + 0.02, 0);
    add(group, bevelBox(0.94, 0.05, 0.92, M.heroGoldLit, 0.012), x, cy + 0.13, 0);
  }

  // 3) Ivory arch voussoirs with gold trim
  const NV = 11;
  for (let i = 0; i < NV; i++) {
    const a = Math.PI - (i + 0.5) * Math.PI / NV;
    const isKey = i === Math.floor(NV / 2);
    const w = (Math.PI * R / NV) * 1.04;
    const blk = bevelBox(w, isKey ? 0.50 : 0.44, 0.72, isKey ? M.ivoryLit : (i % 2 ? M.ivory : M.ivoryLit), 0.022);
    blk.position.set(Math.cos(a) * R, cy + Math.sin(a) * R, 0);
    blk.rotation.z = a - Math.PI / 2;
    group.add(blk);
    if (!isKey && i % 2 === 1) {
      const trim = bevelBox(w * 0.9, 0.05, 0.76, M.heroGold, 0.01);
      trim.position.set(Math.cos(a) * (R + 0.22), cy + Math.sin(a) * (R + 0.22), 0);
      trim.rotation.z = a - Math.PI / 2;
      group.add(trim);
    }
  }
  // gold keystone frame with diamond
  const ky = cy + R;
  add(group, bevelBox(0.66, 0.62, 0.80, M.heroGold, 0.025), 0, ky + 0.10, 0);
  add(group, bevelBox(0.50, 0.46, 0.84, M.ivoryLit, 0.02), 0, ky + 0.10, 0);
  for (const fz of [0.425, -0.425]) add(group, bevelBox(0.20, 0.20, 0.02, M.heroGoldLit, 0.006), 0, ky + 0.10, fz, 0, 0, Math.PI / 4);

  // 4) Spread ivory wings rising from behind the arch crown, gold-tipped feathers
  for (const s of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(s * 0.30, ky + 0.30, -0.22);
    group.add(wing);
    const feathers = 6;
    for (let f = 0; f < feathers; f++) {
      const k = f / (feathers - 1);
      const len = 1.55 - k * 0.55;
      const ang = 0.18 + k * 0.95; // from near-horizontal up to steep
      const fw = 0.30 - k * 0.06;
      const fe = bevelBox(len, fw, 0.10, f % 2 ? M.ivory : M.ivoryLit, 0.03);
      const cxr = Math.cos(ang) * len / 2, cyr = Math.sin(ang) * len / 2;
      fe.position.set(s * (cxr + k * 0.10), cyr - k * 0.12, -f * 0.012);
      fe.rotation.z = s * ang;
      fe.castShadow = true;
      wing.add(fe);
      const tip = bevelBox(0.26, fw * 0.92, 0.11, M.heroGoldLit, 0.025);
      tip.position.set(s * (Math.cos(ang) * (len - 0.10) + k * 0.10), Math.sin(ang) * (len - 0.10) - k * 0.12, -f * 0.012);
      tip.rotation.z = s * ang;
      wing.add(tip);
    }
    // lower covert row
    for (let f = 0; f < 4; f++) {
      const k = f / 3;
      const len = 0.85 - k * 0.2;
      const ang = 0.05 + k * 0.7;
      const fe = bevelBox(len, 0.24, 0.09, M.marbleLit, 0.03);
      fe.position.set(s * (Math.cos(ang) * len / 2 + 0.05), Math.sin(ang) * len / 2 - 0.16, 0.08);
      fe.rotation.z = s * ang;
      wing.add(fe);
    }
    add(wing, bevelBox(0.34, 0.30, 0.22, M.heroGold, 0.04), s * 0.05, 0.0, 0.0, 0, 0, s * 0.5);
  }

  // 5) EXACTLY ONE radiant gold-blue light plane inside the arch
  const openHalfW = px - 0.31;
  const archR = R - 0.24;
  const vortexTex = getHeroPortalTex().clone();
  vortexTex.needsUpdate = true;
  const vortexMat = new THREE.MeshBasicMaterial({ map: vortexTex, transparent: true, opacity: 0.97, side: THREE.DoubleSide, depthWrite: false });
  const vortexMesh = new THREE.Mesh(makeArchDoorGeo(openHalfW, cy - 0.24, archR, 28), vortexMat);
  vortexMesh.position.set(0, 0.25, 0);
  group.add(vortexMesh);
  add(group, bevelBox(openHalfW * 2 + 0.06, cy - 0.2, 0.06, M.ivoryDark, 0.01), 0, (cy + 0.2) / 2, -0.12);

  // 6) Two flanking ivory/gold braziers
  for (const s of [-1, 1]) {
    const br = makeStandBrazier('hero', 0.82);
    br.group.position.set(s * 1.50, 0.04, 0.36);
    group.add(br.group);
    ups.push(br.update);
  }

  const halo = glowSprite(0xffe2a0, 3.2, 0.42);
  halo.position.set(0, 1.5, 0.25);
  group.add(halo);
  const light = new THREE.PointLight(0xffe0a0, 7, 6.5, 1.7);
  light.position.set(0, 1.4, 0.8); light.castShadow = false;
  group.add(light);

  const NM = 14;
  const mp = new Float32Array(NM * 3);
  const mgeo = new THREE.BufferGeometry();
  mgeo.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mgeo, new THREE.PointsMaterial({ map: halo.material.map, color: 0xfff1c0, size: 0.14, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(motes);

  return {
    group, lights: [light],
    update(t) {
      halo.material.opacity = 0.40 + Math.sin(t * 1.7) * 0.06;
      light.intensity = 7 + Math.sin(t * 1.7) * 0.8;
      for (const u of ups) u(t);
      for (let i = 0; i < NM; i++) {
        const k = (t * (0.18 + (i % 4) * 0.05) + i * 0.137) % 1;
        mp[i * 3] = (((i * 0.37) % 1) - 0.5) * openHalfW * 1.8 + Math.sin(t * 1.3 + i) * 0.05;
        mp[i * 3 + 1] = 0.3 + k * 3.0;
        mp[i * 3 + 2] = 0.1 + ((i * 0.53) % 1) * 0.2;
      }
      mgeo.attributes.position.needsUpdate = true;
    },
  };
}

// 4. TERRAIN
// ---------------------------------------------------------------------------
// Dark stone-brick dungeon wall segment (length along X, front faces +Z).
export function createStoneBrickWall(len = 1.6, rows = 4) {
  const g = new THREE.Group();
  add(g, bevelBox(len + 0.04, rows * 0.5 + 0.1, 0.86, M.mortar, 0.01), 0, (rows * 0.5) / 2, 0); // mortar backing (depth)
  const rh = 0.5;
  const pal = [M.slate, M.slateLit, M.slateDark, M.slate];
  for (let r = 0; r < rows; r++) {
    const y = r * rh + rh / 2;
    const stag = (r % 2) * 0.5;
    const n = Math.round(len / 0.8);
    for (let i = -1; i <= n; i++) {
      const x0 = -len / 2 + (i + stag) * 0.8;
      const xa = Math.max(x0, -len / 2), xb = Math.min(x0 + 0.8, len / 2);
      if (xb - xa < 0.12) continue;
      const m = pal[Math.floor(hash(r * 7.1 + i * 3.3 + len) * pal.length)];
      add(g, bevelBox(xb - xa - 0.05, rh - 0.06, 0.84, m, 0.03), (xa + xb) / 2, y, 0.03);
    }
  }
  // metallic trim cap
  add(g, bevelBox(len + 0.1, 0.12, 0.96, M.ironLit, 0.025), 0, rows * rh + 0.06, 0);
  add(g, bevelBox(len + 0.12, 0.035, 0.99, M.brass, 0.008), 0, rows * rh + 0.125, 0);
  return g;
}

// Undug volcanic rock: chunky craggy blocks with lava cracks glowing between slabs.
export function createLavaRock(s = 1.5) {
  const g = new THREE.Group();
  add(g, bevelBox(s, 0.5, s, M.rockDark, 0.02), 0, 0.25, 0);
  // lava seams on the base top, peeking between slabs
  add(g, bevelBox(s * 0.96, 0.03, 0.10, M.magma, 0.005), 0.0, 0.505, 0.02, 0, 0.25, 0);
  add(g, bevelBox(0.09, 0.03, s * 0.9, M.magmaHot, 0.005), -0.05, 0.506, 0, 0, -0.2, 0);
  const blocks = [
    [-0.36, 0.80, -0.34, 0.70, 0.62, 0.66, 0.10, M.rock],
    [ 0.36, 0.86, -0.30, 0.66, 0.74, 0.70, -0.18, M.rockLit],
    [-0.32, 0.76,  0.36, 0.72, 0.54, 0.62, 0.22, M.rockLit],
    [ 0.34, 0.72,  0.36, 0.62, 0.46, 0.60, -0.08, M.rock],
    [ 0.00, 1.18, -0.02, 0.62, 0.52, 0.60, 0.40, M.rock],
  ];
  for (const [x, y, z, w, h, d, ry, m] of blocks) {
    add(g, bevelBox(w * s / 1.5, h, d * s / 1.5, m, 0.05), x * s / 1.5, y, z * s / 1.5, 0, ry, 0);
  }
  // lava cracks on the front faces
  add(g, bevelBox(0.05, 0.30, 0.02, M.magma, 0.004), -0.30 * s / 1.5, 0.78, 0.36 * s / 1.5 + 0.31, 0, 0, 0.3);
  add(g, bevelBox(0.05, 0.34, 0.02, M.magmaHot, 0.004), 0.36 * s / 1.5, 0.86, -0.30 * s / 1.5 + 0.35, 0, 0, -0.25);
  const glow = glowSprite(0xff6a20, 1.5, 0.32);
  glow.position.set(0, 0.62, 0.1);
  g.add(glow);
  g.userData.update = (t) => { glow.material.opacity = 0.28 + Math.sin(t * 2.1) * 0.07; };
  return g;
}

// Gold-vein rock: dark volcanic rock studded with gleaming beveled gold ore chunks.
export function createGoldVeinRock(s = 1.5) {
  const g = new THREE.Group();
  add(g, bevelBox(s, 0.46, s, M.rockDark, 0.02), 0, 0.23, 0);
  const k = s / 1.5;
  const blocks = [
    [-0.34, 0.76, -0.32, 0.72, 0.62, 0.68, 0.12, M.rock],
    [ 0.36, 0.82, -0.30, 0.66, 0.74, 0.66, -0.2, M.rockLit],
    [-0.30, 0.72,  0.36, 0.70, 0.52, 0.62, 0.25, M.rockLit],
    [ 0.36, 0.70,  0.36, 0.60, 0.48, 0.58, -0.1, M.rock],
    [ 0.00, 1.12,  0.00, 0.64, 0.50, 0.62, 0.35, M.rock],
  ];
  for (const [x, y, z, w, h, d, ry, m] of blocks) add(g, bevelBox(w * k, h, d * k, m, 0.05), x * k, y, z * k, 0, ry, 0);
  const nuggets = [
    [-0.34 * k, 0.80, 0.02, 0.20, 0.18, 0.18, 0.5, 0.3],
    [0.10 * k, 1.40, 0.10, 0.22, 0.16, 0.20, 0.3, 0.6],
    [0.36 * k, 0.88, 0.04, 0.18, 0.20, 0.18, 0.7, 0.2],
    [-0.05 * k, 0.70, 0.66 * k, 0.22, 0.18, 0.16, 0.2, 0.4],
    [0.40 * k, 0.62, 0.64 * k, 0.16, 0.16, 0.16, 0.6, 0.5],
    [-0.62 * k, 0.62, 0.30 * k, 0.14, 0.16, 0.18, 0.4, 0.1],
    [0.05 * k, 1.05, 0.32 * k, 0.16, 0.14, 0.14, 0.8, 0.3],
  ];
  nuggets.forEach(([x, y, z, w, h, d, ry, rx], i) => {
    add(g, bevelBox(w, h, d, i % 2 ? M.goldLit : M.gold, 0.035), x, y, z, rx, ry, 0.3 * (i % 3 - 1));
  });
  return g;
}

// Floor tile: claimed (polished purple-slate, bevelled seams) or dug (rough earth + rubble).
export function createFloorTile(kind = 'claimed', size = 1.5, seed = 1) {
  const g = new THREE.Group();
  if (kind === 'claimed') {
    add(g, bevelBox(size + 0.04, 0.10, size + 0.04, M.mortar, 0.01), 0, -0.05, 0);
    const pal = [M.claimed, M.claimedLit, M.claimedDark];
    add(g, bevelBox(size - 0.06, 0.16, size - 0.06, pal[Math.floor(hash(seed) * 3)], 0.045), 0, 0.0, 0);
    // subtle inset bevel seam lines
    add(g, bevelBox(size - 0.34, 0.02, size - 0.34, hash(seed * 3) > 0.5 ? M.claimedLit : M.claimedDark, 0.006), 0, 0.078, 0);
  } else {
    add(g, bevelBox(size + 0.02, 0.12, size + 0.02, M.earthDark, 0.01), 0, -0.06, 0);
    add(g, bevelBox(size - 0.04, 0.10, size - 0.04, hash(seed) > 0.5 ? M.earth : M.earthLit, 0.03), 0, 0.0, 0);
    for (let i = 0; i < 5; i++) {
      const h1 = hash(seed * 5 + i), h2 = hash(seed * 9 + i * 2.3), h3 = hash(seed * 3 + i * 4.1);
      const sz = 0.12 + h3 * 0.14;
      add(g, bevelBox(sz, sz * 0.6, sz * (0.8 + h2 * 0.4), i % 2 ? M.rockLit : M.earthLit, 0.02), (h1 - 0.5) * (size - 0.4), 0.05 + sz * 0.25, (h2 - 0.5) * (size - 0.4), h3, h1 * 3, h2 * 0.3);
    }
  }
  return g;
}

// Flickering iron wall torch (mounted on a +Z facing wall).
export function createWallTorch(scale = 1) {
  const g = new THREE.Group();
  add(g, bevelBox(0.20, 0.30, 0.06, M.iron, 0.015), 0, 0, -0.10);            // wall plate
  add(g, bevelBox(0.05, 0.05, 0.05, M.brass, 0.008), 0, 0.10, -0.065);
  add(g, bevelBox(0.07, 0.07, 0.30, M.ironLit, 0.012), 0, -0.02, 0.04, 0.35, 0, 0); // arm
  add(g, bevelBox(0.07, 0.42, 0.07, M.wood, 0.012), 0, 0.10, 0.18, -0.15, 0, 0);  // haft
  add(g, taperBox(0.16, 0.16, 0.26, 0.26, 0.16, M.iron), 0, 0.36, 0.20);        // basket cup
  add(g, bevelBox(0.28, 0.035, 0.28, M.ironLit, 0.008), 0, 0.45, 0.20);
  [-1, 1].forEach((s) => add(g, bevelBox(0.025, 0.16, 0.025, M.iron, 0.005), s * 0.11, 0.40, 0.20, 0, 0, s * 0.25));
  const flame = makeFlame(0.95 * scale);
  flame.position.set(0, 0.44, 0.20);
  g.add(flame);
  g.scale.setScalar(scale);
  g.userData.update = (t) => flame.userData.update(t);
  g.userData.flamePos = new THREE.Vector3(0, 0.66 * scale, 0.20 * scale);
  return g;
}

// Floor brazier: iron bowl on tripod legs, coals, layered flame, warm glow.
export function createBrazier(scale = 1) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + Math.PI / 6;
    add(g, bevelBox(0.08, 0.62, 0.08, M.iron, 0.012), Math.sin(a) * 0.24, 0.30, Math.cos(a) * 0.24, Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18);
    add(g, bevelBox(0.14, 0.06, 0.14, M.ironLit, 0.012), Math.sin(a) * 0.30, 0.03, Math.cos(a) * 0.30);
  }
  add(g, bevelBox(0.46, 0.04, 0.06, M.ironLit, 0.008), 0, 0.34, 0);
  add(g, bevelBox(0.06, 0.04, 0.46, M.ironLit, 0.008), 0, 0.34, 0);
  add(g, taperBox(0.40, 0.40, 0.72, 0.72, 0.30, M.iron), 0, 0.74, 0);
  add(g, bevelBox(0.78, 0.06, 0.78, M.brass, 0.014), 0, 0.90, 0);
  add(g, bevelBox(0.60, 0.05, 0.60, M.coal, 0.01), 0, 0.90, 0);
  for (let i = 0; i < 4; i++) add(g, bevelBox(0.035, 0.035, 0.035, M.brass, 0.006), Math.sin(i * 1.57 + 0.78) * 0.37, 0.76, Math.cos(i * 1.57 + 0.78) * 0.37, 0, Math.PI / 4, 0);
  const flame = makeFlame(1.25 * scale);
  flame.position.set(0, 0.92, 0);
  g.add(flame);
  const light = new THREE.PointLight(0xff8c3a, 7, 6, 1.7);
  light.position.set(0, 1.25, 0); light.castShadow = false;
  g.add(light);
  g.scale.setScalar(scale);
  return {
    group: g, lights: [light],
    update(t) { flame.userData.update(t); light.intensity = 7 + Math.sin(t * 10.5) * 1.0 + Math.sin(t * 18.1) * 0.6; },
  };
}

// ---------------------------------------------------------------------------
// Terrain showcase swatch: 3x3 tiles of dungeon terrain for close inspection.
// ---------------------------------------------------------------------------
export function createTerrainShowcase() {
  const group = new THREE.Group();
  const ups = [];
  const T = 1.7;
  const cell = (ix, iz) => [(ix - 1) * T, (iz - 1) * T];
  // base slab
  add(group, bevelBox(3 * T + 0.3, 0.22, 3 * T + 0.3, M.mortar, 0.03), 0, -0.2, 0);
  const put = (obj, ix, iz, y = 0) => { const [x, z] = cell(ix, iz); obj.position.set(x, y, z); group.add(obj); if (obj.userData.update) ups.push(obj.userData.update); return obj; };
  // back row: stone-brick wall | lava rock | gold-vein rock (each on a floor tile)
  for (let ix = 0; ix < 3; ix++) put(createFloorTile('claimed', T - 0.08, ix + 1), ix, 0, -0.04);
  { const w = createStoneBrickWall(T - 0.2, 4); w.position.y = 0.04; put(w, 0, 0, 0.04); }
  put(createLavaRock(T - 0.2), 1, 0, 0.04);
  put(createGoldVeinRock(T - 0.2), 2, 0, 0.04);
  // middle row: claimed | dug | brazier
  put(createFloorTile('claimed', T - 0.08, 7), 0, 1, 0);
  put(createFloorTile('dug', T - 0.08, 8), 1, 1, 0);
  put(createFloorTile('claimed', T - 0.08, 9), 2, 1, 0);
  { const b = createBrazier(1.0); put(b.group, 2, 1, 0.08); ups.push(b.update); }
  // front row: dug | wall torch on a low wall | dug with rubble
  put(createFloorTile('dug', T - 0.08, 11), 0, 2, 0);
  put(createFloorTile('claimed', T - 0.08, 12), 1, 2, 0);
  put(createFloorTile('dug', T - 0.08, 13), 2, 2, 0);
  { const w = createStoneBrickWall(T - 0.3, 3); put(w, 1, 2, 0.04); const t = createWallTorch(1.1); t.position.set(0, 0.95, 0.5); w.add(t); ups.push(t.userData.update); }
  return { group, lights: [], update(t) { for (const u of ups) u(t); } };
}

for (const m of Object.values(M)) { if (m && m.userData) m.userData._shared = true; }
