import * as THREE from '../vendor/three.module.min.js';

// ---------------------------------------------------------------------------
// Chamfered ("beveled") cube: 6 main faces + 12 edge bevels + 8 corner faces.
// Every face is its own flat-shaded polygon, so each tiny voxel catches a
// bright rim highlight on its bevels exactly like a MagicaVoxel render.
// 12 + 24 + 8 = 44 triangles per voxel — lean enough for InstancedMesh on iPhone.
// ---------------------------------------------------------------------------
export function createChamferedBoxGeometry(size = 1.0, bevel = 0.085) {
  const h = size / 2;
  const b = Math.min(bevel * size, h * 0.45);
  const a = h - b; // inset of the flat face edges
  const pos = [];
  const nor = [];

  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];

  // Emit a convex polygon (fan), forcing outward winding using the centroid direction.
  function poly(pts) {
    const c = [0, 0, 0];
    for (const p of pts) { c[0] += p[0] / pts.length; c[1] += p[1] / pts.length; c[2] += p[2] / pts.length; }
    let n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
    let ordered = pts;
    if (dot(n, c) < 0) { ordered = pts.slice().reverse(); n = [-n[0], -n[1], -n[2]]; }
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / len, n[1] / len, n[2] / len];
    for (let i = 1; i < ordered.length - 1; i++) {
      for (const p of [ordered[0], ordered[i], ordered[i + 1]]) {
        pos.push(p[0], p[1], p[2]);
        nor.push(n[0], n[1], n[2]);
      }
    }
  }

  const axes = [0, 1, 2];
  // 6 main faces
  for (const ax of axes) {
    const [u, v] = axes.filter((k) => k !== ax);
    for (const s of [-1, 1]) {
      const mk = (su, sv) => { const p = [0, 0, 0]; p[ax] = s * h; p[u] = su * a; p[v] = sv * a; return p; };
      poly([mk(-1, -1), mk(1, -1), mk(1, 1), mk(-1, 1)]);
    }
  }
  // 12 edge bevels: edge runs along axis e, the two other axes are fixed to ±h / ±a
  for (const e of axes) {
    const [p, q] = axes.filter((k) => k !== e);
    for (const sp of [-1, 1]) {
      for (const sq of [-1, 1]) {
        const mk = (se, onP) => {
          const pt = [0, 0, 0];
          pt[e] = se * a;
          if (onP) { pt[p] = sp * h; pt[q] = sq * a; } else { pt[p] = sp * a; pt[q] = sq * h; }
          return pt;
        };
        poly([mk(-1, true), mk(1, true), mk(1, false), mk(-1, false)]);
      }
    }
  }
  // 8 corner triangles
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    poly([[sx * h, sy * a, sz * a], [sx * a, sy * h, sz * a], [sx * a, sy * a, sz * h]]);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.computeBoundingSphere();
  return g;
}

// Micro-seam: voxels are 0.985 wide so a hairline dark gap separates neighbours,
// which (together with AO) gives the crisp voxel grid of the concept art.
const UNIT_BOX = createChamferedBoxGeometry(0.985, 0.09); UNIT_BOX.userData._shared = true;
const SOLID_BOX = createChamferedBoxGeometry(1.0, 0.07); SOLID_BOX.userData._shared = true;

const matCache = new Map();

export function getMat(hex, opts = {}) {
  const {
    roughness = 0.78,
    metalness = 0.08,
    emissive = 0x000000,
    emissiveIntensity = 0.0,
  } = opts;
  const key = `${hex}_${roughness}_${metalness}_${emissive}_${emissiveIntensity}`;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color: hex,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
    flatShading: false,
  });
  m.userData._shared = true;
  matCache.set(key, m);
  return m;
}

function jitterColor(hex, seed, amount = 0.06) {
  const c = new THREE.Color(hex);
  const h = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const r = (h - Math.floor(h)) * 2 - 1;
  c.offsetHSL(0, r * amount * 0.3, r * amount);
  return c;
}

const key3 = (x, y, z) => `${x},${y},${z}`;

/**
 * Voxel-neighbourhood ambient occlusion.
 * For every voxel, look at the 26 surrounding cells. Neighbours above and beside
 * weigh more than neighbours below, and any voxel resting on the floor (y == floorY)
 * gets contact darkening. Returns a multiplier roughly in [0.72, 1.06].
 */
export function computeVoxelAO(voxels, occupied, floorY = 0) {
  const out = new Float32Array(voxels.length);
  for (let i = 0; i < voxels.length; i++) {
    const v = voxels[i];
    let weighted = 0;
    let total = 0;
    let exposed = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          if (dx === 0 && dy === 0 && dz === 0) continue;
          const manhattan = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
          // face neighbours count most, edge neighbours mid, corners least
          let w = manhattan === 1 ? 1.0 : manhattan === 2 ? 0.45 : 0.2;
          if (dy === 1) w *= 1.35;        // occlusion from above (under brows, chins, belts)
          else if (dy === 0) w *= 1.1;   // beside
          else w *= 0.6;                 // below
          total += w;
          if (occupied.has(key3(v.x + dx, v.y + dy, v.z + dz))) weighted += w;
          if (manhattan === 1 && !occupied.has(key3(v.x + dx, v.y + dy, v.z + dz))) exposed++;
        }
      }
    }
    const occ = weighted / total; // 0 = fully exposed, ~1 = buried
    let ao = 1.06 - occ * 2.6;
    // Crevices: a voxel with only 1-2 exposed faces sits in a groove
    if (exposed <= 1) ao -= 0.06;
    if (v.y === floorY) ao -= 0.08;       // contact shadow at the feet
    else if (v.y === floorY + 1) ao -= 0.03;
    out[i] = Math.max(0.72, Math.min(1.06, ao));
  }
  return out;
}

/**
 * VoxelGroupBuilder accumulates voxels into a single InstancedMesh per material-type
 * inside a THREE.Group pivot so each limb animates smoothly at 60 FPS on iPhone Safari.
 */
export class VoxelPart {
  constructor(voxelSize = 0.085) {
    this.voxelSize = voxelSize;
    this.voxels = [];
  }

  add(x, y, z, color, opts = {}) {
    this.voxels.push({ x, y, z, color, opts });
    return this;
  }

  box(x0, y0, z0, x1, y1, z1, color, opts = {}) {
    const minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
    const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
    const minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          this.voxels.push({ x, y, z, color, opts });
        }
      }
    }
    return this;
  }

  // Remove every voxel inside the inclusive box (handy for carving sockets / holes)
  carve(x0, y0, z0, x1, y1, z1) {
    const minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
    const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
    const minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
    this.voxels = this.voxels.filter((v) =>
      !(v.x >= minX && v.x <= maxX && v.y >= minY && v.y <= maxY && v.z >= minZ && v.z <= maxZ));
    return this;
  }

  build(pivotX = 0, pivotY = 0, pivotZ = 0) {
    const group = new THREE.Group();
    const s = this.voxelSize;

    // Last write wins per cell (so details painted on top replace the base voxel)
    const cellMap = new Map();
    for (const v of this.voxels) cellMap.set(key3(v.x, v.y, v.z), v);
    const voxels = Array.from(cellMap.values());
    const occupied = new Set(cellMap.keys());
    const ao = computeVoxelAO(voxels, occupied, 0);

    // Bucket by material preset (normal matte, metal, glow)
    const buckets = new Map();
    for (let i = 0; i < voxels.length; i++) {
      const v = voxels[i];
      const o = v.opts || {};
      const key = `${o.roughness ?? 0.78}_${o.metalness ?? 0.08}_${o.emissive ?? 0}_${o.emissiveIntensity ?? 0}_${o.solid ? 1 : 0}`;
      if (!buckets.has(key)) buckets.set(key, { opts: o, items: [] });
      buckets.get(key).items.push({ v, ao: ao[i], i });
    }

    const dummy = new THREE.Object3D();
    for (const { opts, items } of buckets.values()) {
      const geom = opts.solid ? SOLID_BOX : UNIT_BOX;
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: opts.roughness ?? 0.78,
        metalness: opts.metalness ?? 0.08,
        emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
        emissiveIntensity: opts.emissiveIntensity ?? 0,
        flatShading: true,
      });
      const mesh = new THREE.InstancedMesh(geom, mat, items.length);
      mesh.castShadow = !opts.noShadow;
      mesh.receiveShadow = true;

      for (let k = 0; k < items.length; k++) {
        const { v, ao: a, i } = items[k];
        dummy.position.set(
          (v.x - pivotX) * s,
          (v.y - pivotY) * s,
          (v.z - pivotZ) * s
        );
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(k, dummy.matrix);
        const seed = v.x * 31 + v.y * 17 + v.z * 13 + i;
        const jitter = opts.noJitter ? 0 : (opts.jitter ?? 0.045);
        const c = jitterColor(v.color, seed, jitter);
        const shade = opts.emissive ? Math.max(0.92, a) : a;
        c.multiplyScalar(shade);
        mesh.setColorAt(k, c);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      group.add(mesh);
    }
    return group;
  }
}

export const MAT = {
  METAL: { roughness: 0.35, metalness: 0.72 },
  RUST: { roughness: 0.65, metalness: 0.45 },
  GOLD: { roughness: 0.28, metalness: 0.85 },
  WOOD: { roughness: 0.88, metalness: 0.02 },
  BONE: { roughness: 0.72, metalness: 0.05 },
  LEATHER: { roughness: 0.82, metalness: 0.06 },
  SKIN: { roughness: 0.76, metalness: 0.04 },
  SCALES: { roughness: 0.58, metalness: 0.16 },
  GLOW_AMBER: { roughness: 0.2, metalness: 0.0, emissive: 0xffa822, emissiveIntensity: 2.2, noJitter: true, noShadow: true },
  EYE_WHITE: { roughness: 0.4, metalness: 0.0, emissive: 0x332211, emissiveIntensity: 0.3, noJitter: true },
  EYE_PUPIL: { roughness: 0.3, metalness: 0.0, noJitter: true },
};
