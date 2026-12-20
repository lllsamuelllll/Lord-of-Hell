import * as THREE from '../vendor/three.module.min.js';

// ---------------------------------------------------------------------------
// sculpt-kit: clean, chunky, stylized low-poly beveled forms (no micro-cube grid)
// plus procedural canvas textures: mottled skin, weathered stitched leather,
// brushed scratched steel, and a neutral grain fallback.
// ---------------------------------------------------------------------------

function canvasTex(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  draw(g, 128);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  t.userData = { _shared: true };
  return t;
}

function rng(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

const texCache = {};
export function getTexture(kind = 'grain') {
  if (texCache[kind]) return texCache[kind];
  let t;
  if (kind === 'skin') {
    t = canvasTex((g, S) => {
      const r = rng(91);
      g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, S, S);
      // mottled blotches
      for (let i = 0; i < 90; i++) {
        const x = r() * S, y = r() * S, rad = 3 + r() * 9;
        const dark = r() > 0.5;
        g.fillStyle = dark ? 'rgba(120,120,120,0.16)' : 'rgba(255,255,255,0.22)';
        g.beginPath(); g.ellipse(x, y, rad, rad * (0.6 + r() * 0.6), r() * 3, 0, Math.PI * 2); g.fill();
      }
      // fine pores
      for (let i = 0; i < 500; i++) {
        g.fillStyle = r() > 0.5 ? 'rgba(90,90,90,0.18)' : 'rgba(255,255,255,0.18)';
        g.fillRect(r() * S, r() * S, 1.2, 1.2);
      }
      // subtle crevice lines
      g.strokeStyle = 'rgba(70,70,70,0.16)'; g.lineWidth = 1;
      for (let i = 0; i < 14; i++) {
        const x = r() * S, y = r() * S;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y + 4 + r() * 6, x + 16 + r() * 8, y + r() * 6 - 3); g.stroke();
      }
    });
  } else if (kind === 'leather') {
    t = canvasTex((g, S) => {
      const r = rng(417);
      g.fillStyle = '#ececec'; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 700; i++) {
        g.fillStyle = r() > 0.5 ? 'rgba(80,70,60,0.16)' : 'rgba(255,255,255,0.14)';
        g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2);
      }
      // worn scratches
      g.lineWidth = 1;
      for (let i = 0; i < 26; i++) {
        const x = r() * S, y = r() * S;
        g.strokeStyle = r() > 0.4 ? 'rgba(255,255,255,0.20)' : 'rgba(40,30,25,0.25)';
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + r() * 14, y + (r() - 0.5) * 6); g.stroke();
      }
      // panel seam lines
      g.strokeStyle = 'rgba(30,22,18,0.28)';
      for (const y of [32, 96]) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); }
    });
  } else if (kind === 'steel') {
    t = canvasTex((g, S) => {
      const r = rng(733);
      g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, S, S);
      // brushed horizontal streaks
      for (let y = 0; y < S; y++) {
        const v = (r() - 0.5) * 0.12;
        g.fillStyle = v > 0 ? 'rgba(255,255,255,' + v + ')' : 'rgba(60,70,80,' + (-v) + ')';
        g.fillRect(0, y, S, 1);
      }
      // scratches
      g.lineWidth = 1;
      for (let i = 0; i < 22; i++) {
        const x = r() * S, y = r() * S;
        g.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(50,60,70,0.35)';
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + r() * 30, y + (r() - 0.5) * 3); g.stroke();
      }
    });
  } else {
    t = canvasTex((g, S) => {
      const r = rng(1337);
      const img = g.createImageData(S, S);
      for (let y = 0; y < S; y++) {
        const grad = 0.86 + 0.14 * (y / (S - 1));
        for (let x = 0; x < S; x++) {
          const v = Math.max(0, Math.min(1, grad + (r() - 0.5) * 0.08));
          const i = (y * S + x) * 4;
          const b = Math.round(v * 255);
          img.data[i] = b; img.data[i + 1] = b; img.data[i + 2] = b; img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    });
  }
  texCache[kind] = t;
  return t;
}

export function getGrainTexture() { return getTexture('grain'); }


// ---------------------------------------------------------------------------
// PS2/PSP surface maps: hand-painted diffuse + tangent normal + roughness,
// generated once per material family from a shared height field.
// ---------------------------------------------------------------------------
function dataTex(c, srgb) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  t.userData = { _shared: true };
  return t;
}
function makeCanvas(S) { const c = document.createElement('canvas'); c.width = c.height = S; return c; }

const surfCache = {};
export function getSurface(kind = 'grain') {
  if (surfCache[kind]) return surfCache[kind];
  const S = 256;
  const hgt = new Float32Array(S * S);
  const dif = new Float32Array(S * S * 3); // painted multiplier, rgb
  const rgh = new Float32Array(S * S);
  const r = rng(kind.length * 977 + 31);
  const put = (x, y, v) => { hgt[((y + S) % S) * S + ((x + S) % S)] += v; };
  const baseRough = { bone: 0.52, leather: 0.84, cloth: 0.94, steel: 0.30, iron: 0.48, brass: 0.30, wood: 0.78, skin: 0.72, grain: 0.8 }[kind] ?? 0.8;

  for (let i = 0; i < S * S; i++) {
    hgt[i] = 0.5 + (r() - 0.5) * 0.05;
    rgh[i] = baseRough + (r() - 0.5) * 0.06;
    dif[i * 3] = dif[i * 3 + 1] = dif[i * 3 + 2] = 1;
  }
  const paint = (i, rr, gg, bb) => { dif[i * 3] *= rr; dif[i * 3 + 1] *= gg; dif[i * 3 + 2] *= bb; };

  if (kind === 'bone') {
    // aged ivory: vertical striations, warm stains, fine cracks
    for (let x = 0; x < S; x++) {
      const st = Math.sin(x * 0.55 + Math.sin(x * 0.07) * 3) * 0.05 + Math.sin(x * 1.7) * 0.025;
      for (let y = 0; y < S; y++) hgt[y * S + x] += st * (0.7 + 0.3 * Math.sin(y * 0.05 + x));
    }
    for (let i = 0; i < 40; i++) {
      const cx = r() * S, cy = r() * S, rad = 8 + r() * 26;
      for (let y = Math.floor(cy - rad); y < cy + rad; y++) for (let x = Math.floor(cx - rad); x < cx + rad; x++) {
        const d = Math.hypot(x - cx, y - cy) / rad; if (d > 1) continue;
        const k = (1 - d) * (1 - d) * 0.16;
        paint(((y + S) % S) * S + ((x + S) % S), 1 - k * 0.5, 1 - k * 0.8, 1 - k * 1.4);
      }
    }
    for (let i = 0; i < 9; i++) {
      let x = r() * S, y = r() * S; const a0 = r() * 6.28;
      for (let k = 0; k < 40; k++) { x += Math.cos(a0 + Math.sin(k * 0.3)) * 1.6; y += Math.sin(a0 + Math.sin(k * 0.3)) * 1.6; put(Math.round(x), Math.round(y), -0.22); }
    }
  } else if (kind === 'steel' || kind === 'iron' || kind === 'brass') {
    // brushed streaks along Y
    for (let x = 0; x < S; x++) {
      const st = (r() - 0.5) * (kind === 'iron' ? 0.05 : 0.035);
      for (let y = 0; y < S; y++) { hgt[y * S + x] += st; rgh[y * S + x] += st * 0.6; }
    }
    // long scratches
    for (let i = 0; i < (kind === 'iron' ? 30 : 46); i++) {
      let x = r() * S, y = r() * S; const a = (r() - 0.5) * 0.5 + (r() > 0.5 ? 0 : Math.PI / 2);
      const len = 12 + r() * 60;
      for (let k = 0; k < len; k++) { x += Math.cos(a); y += Math.sin(a); put(Math.round(x), Math.round(y), -0.12); }
    }
    if (kind === 'iron') {
      // hammered pits
      for (let i = 0; i < 70; i++) {
        const cx = r() * S, cy = r() * S, rad = 3 + r() * 6;
        for (let y = Math.floor(cy - rad); y < cy + rad; y++) for (let x = Math.floor(cx - rad); x < cx + rad; x++) {
          const d = Math.hypot(x - cx, y - cy) / rad; if (d > 1) continue;
          const idx = ((y + S) % S) * S + ((x + S) % S);
          hgt[idx] -= Math.cos(d * Math.PI / 2) * 0.28;
          rgh[idx] += (1 - d) * 0.12;
        }
      }
    }
    // painted edge wear highlights / dark oxidation blotches
    for (let i = 0; i < 26; i++) {
      const cx = r() * S, cy = r() * S, rad = 6 + r() * 20;
      for (let y = Math.floor(cy - rad); y < cy + rad; y++) for (let x = Math.floor(cx - rad); x < cx + rad; x++) {
        const d = Math.hypot(x - cx, y - cy) / rad; if (d > 1) continue;
        const k = (1 - d) * 0.12;
        paint(((y + S) % S) * S + ((x + S) % S), 1 - k, 1 - k * 0.9, 1 - k * (kind === 'brass' ? 0.4 : 0.7));
      }
    }
  } else if (kind === 'leather' || kind === 'cloth') {
    // pebbled grain
    for (let i = 0; i < 900; i++) {
      const cx = r() * S, cy = r() * S, rad = 1.5 + r() * 2.5;
      for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
        const d = Math.hypot(x - cx, y - cy) / rad; if (d > 1) continue;
        hgt[((y + S) % S) * S + ((x + S) % S)] += Math.cos(d * Math.PI / 2) * 0.16;
      }
    }
    // creases
    for (let i = 0; i < 18; i++) {
      let x = r() * S, y = r() * S; const a = r() * 6.28;
      for (let k = 0; k < 30 + r() * 50; k++) { x += Math.cos(a + Math.sin(k * 0.15) * 0.6); y += Math.sin(a + Math.sin(k * 0.15) * 0.6); put(Math.round(x), Math.round(y), -0.18); put(Math.round(x) + 1, Math.round(y), 0.08); }
    }
    // stitched seams every 64 px
    for (const sy of [64, 192]) {
      for (let x = 0; x < S; x++) { hgt[sy * S + x] -= 0.12; if ((x % 12) < 6) { hgt[((sy - 4 + S) % S) * S + x] += 0.14; hgt[((sy + 4) % S) * S + x] += 0.14; } }
    }
    for (let i = 0; i < S * S; i++) { const v = 0.9 + (hgt[i] - 0.5) * 0.5; paint(i, v, v, v); }
  } else if (kind === 'wood') {
    // weathered planks with vertical grain
    for (let x = 0; x < S; x++) {
      const grain = Math.sin(x * 0.9 + Math.sin(x * 0.13) * 4) * 0.07 + Math.sin(x * 2.3 + Math.sin(x * 0.31) * 2) * 0.03;
      for (let y = 0; y < S; y++) {
        const i = y * S + x;
        hgt[i] += grain * (0.8 + 0.2 * Math.sin(y * 0.03));
        const v = 1 + grain * 1.6;
        paint(i, v, v * (1 - grain * 0.2), v * (1 - grain * 0.4));
      }
    }
    for (const sx of [0, 64, 128, 192]) for (let y = 0; y < S; y++) for (let k = 0; k < 3; k++) { hgt[y * S + ((sx + k) % S)] -= 0.3; paint(y * S + ((sx + k) % S), 0.7, 0.68, 0.66); }
    // knots
    for (let i = 0; i < 5; i++) {
      const cx = r() * S, cy = r() * S;
      for (let y = -12; y < 12; y++) for (let x = -7; x < 7; x++) {
        const d = Math.hypot(x / 7, y / 12); if (d > 1) continue;
        const idx = ((Math.round(cy) + y + S) % S) * S + ((Math.round(cx) + x + S) % S);
        hgt[idx] += Math.sin(d * 18) * 0.08; paint(idx, 0.8, 0.76, 0.72);
      }
    }
  } else {
    // skin / grain: soft mottling
    for (let i = 0; i < 300; i++) {
      const cx = r() * S, cy = r() * S, rad = 3 + r() * 10;
      for (let y = Math.floor(cy - rad); y < cy + rad; y++) for (let x = Math.floor(cx - rad); x < cx + rad; x++) {
        const d = Math.hypot(x - cx, y - cy) / rad; if (d > 1) continue;
        hgt[((y + S) % S) * S + ((x + S) % S)] += (r() > 0.5 ? 1 : -1) * Math.cos(d * Math.PI / 2) * 0.06;
      }
    }
  }

  // painted top-lit gradient (hand-painted feel) for organic materials
  if (kind !== 'steel' && kind !== 'brass') {
    for (let y = 0; y < S; y++) { const v = 0.93 + 0.1 * (1 - y / S); for (let x = 0; x < S; x++) paint(y * S + x, v, v, v); }
  }

  const dc = makeCanvas(S), dg = dc.getContext('2d');
  const di = dg.createImageData(S, S);
  const rc = makeCanvas(S), rg = rc.getContext('2d');
  const ri = rg.createImageData(S, S);
  const nc = makeCanvas(S), ng = nc.getContext('2d');
  const ni = ng.createImageData(S, S);
  const H = (x, y) => hgt[((y + S) % S) * S + ((x + S) % S)];
  const strength = { steel: 1.4, brass: 1.3, iron: 2.6, bone: 1.8, leather: 2.2, cloth: 2.0, wood: 2.6 }[kind] ?? 1.6;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, o = i * 4;
    di.data[o] = Math.round(Math.min(1, dif[i * 3]) * 255);
    di.data[o + 1] = Math.round(Math.min(1, dif[i * 3 + 1]) * 255);
    di.data[o + 2] = Math.round(Math.min(1, dif[i * 3 + 2]) * 255);
    di.data[o + 3] = 255;
    const rv = Math.round(Math.max(0.04, Math.min(1, rgh[i])) * 255);
    ri.data[o] = ri.data[o + 1] = ri.data[o + 2] = rv; ri.data[o + 3] = 255;
    let dx = (H(x + 1, y) - H(x - 1, y)) * strength;
    let dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const len = Math.hypot(dx, dy, 1);
    ni.data[o] = Math.round((-dx / len * 0.5 + 0.5) * 255);
    ni.data[o + 1] = Math.round((dy / len * 0.5 + 0.5) * 255); // canvas y down -> flip for GL
    ni.data[o + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
    ni.data[o + 3] = 255;
  }
  dg.putImageData(di, 0, 0); rg.putImageData(ri, 0, 0); ng.putImageData(ni, 0, 0);
  const out = { map: dataTex(dc, true), roughnessMap: dataTex(rc, false), normalMap: dataTex(nc, false) };
  surfCache[kind] = out;
  return out;
}

const ENV_INTENSITY = { steel: 1.5, brass: 1.45, iron: 1.0, bone: 0.5, leather: 0.4, cloth: 0.3, wood: 0.4, skin: 0.4, grain: 0.45 };
const METAL_BOOST = { steel: 0.85, brass: 0.9, iron: 0.72 };
const NORMAL_SCALE = { steel: 0.35, brass: 0.3, iron: 0.7, bone: 0.45, leather: 0.6, cloth: 0.55, wood: 0.8, skin: 0.4, grain: 0.35 };

const mats = new Map();
export function sculptMat(color, opts = {}) {
  const { roughness = 0.78, metalness = 0.05, emissive = 0x000000, emissiveIntensity = 0, grain = true, tex = 'grain', smooth = false, surface = null } = opts;
  const key = [color, roughness, metalness, emissive, emissiveIntensity, grain, tex, smooth, surface].join('_');
  if (mats.has(key)) return mats.get(key);
  const kind = surface || (tex === 'steel' ? (metalness >= 0.4 && roughness >= 0.45 ? 'iron' : 'steel') : tex === 'leather' ? (roughness >= 0.9 ? 'cloth' : 'leather') : tex === 'skin' ? 'skin' : 'grain');
  const surf = grain ? getSurface(kind) : null;
  let rough = roughness, metal = metalness;
  if (surf && METAL_BOOST[kind] !== undefined) { metal = Math.max(metal, METAL_BOOST[kind]); rough = Math.min(rough, kind === 'iron' ? 0.55 : 0.36); }
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: rough,
    metalness: metal,
    emissive,
    emissiveIntensity,
    map: surf ? surf.map : null,
    roughnessMap: surf ? surf.roughnessMap : null,
    normalMap: surf ? surf.normalMap : null,
    flatShading: !smooth,
    envMapIntensity: surf ? (ENV_INTENSITY[kind] ?? 0.45) : 0.6,
  });
  if (surf) { const ns = NORMAL_SCALE[kind] ?? 0.4; m.normalScale = new THREE.Vector2(ns, ns); }
  m.userData._shared = true;
  mats.set(key, m);
  return m;
}

export const SM = {
  SKIN: { roughness: 0.74, metalness: 0.03, tex: 'skin' },
  LEATHER: { roughness: 0.86, metalness: 0.03, tex: 'leather' },
  CLOTH: { roughness: 0.92, metalness: 0.0, tex: 'leather' },
  WOOD: { roughness: 0.82, metalness: 0.02, surface: 'wood' },
  BONE: { roughness: 0.5, metalness: 0.02, surface: 'bone' },
  // Lower metalness: with no environment map, high metalness renders dark bronze.
  STEEL: { roughness: 0.32, metalness: 0.38, tex: 'steel' },
  STEEL_EDGE: { roughness: 0.2, metalness: 0.3, tex: 'steel' },
  DARK_METAL: { roughness: 0.5, metalness: 0.4, tex: 'steel' },
  METAL: { roughness: 0.32, metalness: 0.38, tex: 'steel' },
  BRASS: { roughness: 0.3, metalness: 0.55, surface: 'brass' },
  SOCKET: { roughness: 0.9, metalness: 0.0, grain: false },
  GLOW: { roughness: 0.25, metalness: 0.0, emissive: 0xffa51f, emissiveIntensity: 2.4, grain: false },
  GLOW_CORE: { roughness: 0.2, metalness: 0.0, emissive: 0xfff1a8, emissiveIntensity: 3.2, grain: false },
};

function finish(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const bevelBoxGeoCache = new Map();
// Beveled box centered at origin. Bevels catch rim highlights like the concept art.
export function bevelBox(w, h, d, mat, bevel = 0.018) {
  const b = Math.max(0.002, Math.min(bevel, w * 0.3, h * 0.3, d * 0.3));
  const key = `${Math.round(w * 1000)}_${Math.round(h * 1000)}_${Math.round(d * 1000)}_${Math.round(b * 1000)}`;
  let geo = bevelBoxGeoCache.get(key);
  if (!geo) {
    const sw = w - 2 * b, sh = h - 2 * b, sd = Math.max(0.001, d - 2 * b);
    const shape = new THREE.Shape();
    shape.moveTo(-sw / 2, -sh / 2);
    shape.lineTo(sw / 2, -sh / 2);
    shape.lineTo(sw / 2, sh / 2);
    shape.lineTo(-sw / 2, sh / 2);
    shape.closePath();
    geo = new THREE.ExtrudeGeometry(shape, {
      depth: sd,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelOffset: 0,
      bevelSegments: 2,
      curveSegments: 1,
    });
    geo.translate(0, 0, -sd / 2);
    geo.userData._shared = true;
    bevelBoxGeoCache.set(key, geo);
  }
  return finish(new THREE.Mesh(geo, mat));
}

// Extrude an arbitrary 2D outline (array of [x,y]) along Z with a small bevel.
export function bevelShape(points, depth, mat, bevel = 0.01, holes = []) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  for (const hp of holes) {
    const p = new THREE.Path();
    hp.forEach(([x, y], i) => (i === 0 ? p.moveTo(x, y) : p.lineTo(x, y)));
    p.closePath();
    shape.holes.push(p);
  }
  const b = Math.min(bevel, depth * 0.3);
  const sd = Math.max(0.001, depth - 2 * b);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: sd,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: 0,
    bevelSegments: 1,
    curveSegments: 2,
  });
  geo.translate(0, 0, -sd / 2);
  return finish(new THREE.Mesh(geo, mat));
}

const taperBoxGeoCache = new Map();
// Tapered box: bottom face w0 x d0, top face w1 x d1, height h, centered.
export function taperBox(w0, d0, w1, d1, h, mat) {
  const key = `${Math.round(w0 * 1000)}_${Math.round(d0 * 1000)}_${Math.round(w1 * 1000)}_${Math.round(d1 * 1000)}_${Math.round(h * 1000)}`;
  let geo = taperBoxGeoCache.get(key);
  if (!geo) {
    geo = new THREE.BoxGeometry(1, h, 1, 1, 1, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const top = y > 0;
      pos.setX(i, pos.getX(i) * (top ? w1 : w0));
      pos.setZ(i, pos.getZ(i) * (top ? d1 : d0));
    }
    geo.computeVertexNormals();
    geo.userData._shared = true;
    taperBoxGeoCache.set(key, geo);
  }
  return finish(new THREE.Mesh(geo, mat));
}

const coneGeoCache = new Map();
export function cone(r, h, mat, segments = 4) {
  const key = `${Math.round(r * 1000)}_${Math.round(h * 1000)}_${segments}`;
  let geo = coneGeoCache.get(key);
  if (!geo) {
    geo = new THREE.ConeGeometry(r, h, segments);
    geo.userData._shared = true;
    coneGeoCache.set(key, geo);
  }
  return finish(new THREE.Mesh(geo, mat));
}

export function add(parent, mesh, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}
