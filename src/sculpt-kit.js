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

const mats = new Map();
export function sculptMat(color, opts = {}) {
  const { roughness = 0.78, metalness = 0.05, emissive = 0x000000, emissiveIntensity = 0, grain = true, tex = 'grain' } = opts;
  const key = [color, roughness, metalness, emissive, emissiveIntensity, grain, tex].join('_');
  if (mats.has(key)) return mats.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
    map: grain ? getTexture(tex) : null,
    flatShading: true,
  });
  mats.set(key, m);
  return m;
}

export const SM = {
  SKIN: { roughness: 0.74, metalness: 0.03, tex: 'skin' },
  LEATHER: { roughness: 0.86, metalness: 0.03, tex: 'leather' },
  CLOTH: { roughness: 0.92, metalness: 0.0, tex: 'leather' },
  WOOD: { roughness: 0.82, metalness: 0.02 },
  BONE: { roughness: 0.5, metalness: 0.02 },
  // Lower metalness: with no environment map, high metalness renders dark bronze.
  STEEL: { roughness: 0.32, metalness: 0.38, tex: 'steel' },
  STEEL_EDGE: { roughness: 0.2, metalness: 0.3, tex: 'steel' },
  DARK_METAL: { roughness: 0.5, metalness: 0.4, tex: 'steel' },
  METAL: { roughness: 0.32, metalness: 0.38, tex: 'steel' },
  BRASS: { roughness: 0.3, metalness: 0.55 },
  SOCKET: { roughness: 0.9, metalness: 0.0, grain: false },
  GLOW: { roughness: 0.25, metalness: 0.0, emissive: 0xffa51f, emissiveIntensity: 2.4, grain: false },
  GLOW_CORE: { roughness: 0.2, metalness: 0.0, emissive: 0xfff1a8, emissiveIntensity: 3.2, grain: false },
};

function finish(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Beveled box centered at origin. Bevels catch rim highlights like the concept art.
export function bevelBox(w, h, d, mat, bevel = 0.018) {
  const b = Math.max(0.002, Math.min(bevel, w * 0.3, h * 0.3, d * 0.3));
  const sw = w - 2 * b, sh = h - 2 * b, sd = Math.max(0.001, d - 2 * b);
  const shape = new THREE.Shape();
  shape.moveTo(-sw / 2, -sh / 2);
  shape.lineTo(sw / 2, -sh / 2);
  shape.lineTo(sw / 2, sh / 2);
  shape.lineTo(-sw / 2, sh / 2);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: sd,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: 0,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.translate(0, 0, -sd / 2);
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

// Tapered box: bottom face w0 x d0, top face w1 x d1, height h, centered.
export function taperBox(w0, d0, w1, d1, h, mat) {
  const geo = new THREE.BoxGeometry(1, h, 1, 1, 1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const top = y > 0;
    pos.setX(i, pos.getX(i) * (top ? w1 : w0));
    pos.setZ(i, pos.getZ(i) * (top ? d1 : d0));
  }
  geo.computeVertexNormals();
  return finish(new THREE.Mesh(geo, mat));
}

export function cone(r, h, mat, segments = 4) {
  return finish(new THREE.Mesh(new THREE.ConeGeometry(r, h, segments), mat));
}

export function add(parent, mesh, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}
