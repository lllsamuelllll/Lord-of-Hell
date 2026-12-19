import * as THREE from '../vendor/three.module.min.js';

// ---------------------------------------------------------------------------
// sculpt-kit: clean, chunky, stylized low-poly beveled forms (no micro-cube grid)
// plus a tiny procedural 64x64 grain texture for a painted-miniature feel.
// ---------------------------------------------------------------------------

let grainTex = null;
export function getGrainTexture() {
  if (grainTex) return grainTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const img = g.createImageData(64, 64);
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let y = 0; y < 64; y++) {
    // slight vertical AO gradient: darker toward the bottom of each surface
    const grad = 0.84 + 0.16 * (y / 63);
    for (let x = 0; x < 64; x++) {
      const n = (rnd() - 0.5) * 0.10;
      const streak = Math.sin(x * 0.9 + y * 0.15) * 0.015; // faint brushed grain
      const v = Math.max(0, Math.min(1, grad + n + streak));
      const i = (y * 64 + x) * 4;
      const b = Math.round(v * 255);
      img.data[i] = b; img.data[i + 1] = b; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  grainTex = new THREE.CanvasTexture(c);
  grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping;
  grainTex.colorSpace = THREE.SRGBColorSpace;
  return grainTex;
}

const mats = new Map();
export function sculptMat(color, opts = {}) {
  const { roughness = 0.78, metalness = 0.05, emissive = 0x000000, emissiveIntensity = 0, grain = true } = opts;
  const key = [color, roughness, metalness, emissive, emissiveIntensity, grain].join('_');
  if (mats.has(key)) return mats.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
    map: grain ? getGrainTexture() : null,
    flatShading: true,
  });
  mats.set(key, m);
  return m;
}

export const SM = {
  SKIN: { roughness: 0.74, metalness: 0.03 },
  LEATHER: { roughness: 0.86, metalness: 0.03 },
  CLOTH: { roughness: 0.92, metalness: 0.0 },
  WOOD: { roughness: 0.82, metalness: 0.02 },
  BONE: { roughness: 0.55, metalness: 0.02 },
  METAL: { roughness: 0.34, metalness: 0.78 },
  DARK_METAL: { roughness: 0.48, metalness: 0.65 },
  BRASS: { roughness: 0.3, metalness: 0.85 },
  SOCKET: { roughness: 0.9, metalness: 0.0, grain: false },
  GLOW: { roughness: 0.25, metalness: 0.0, emissive: 0xffa51f, emissiveIntensity: 2.6, grain: false },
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
// Result is centered on Z. Optional holes: array of arrays of [x,y].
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
