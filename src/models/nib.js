import * as THREE from '../../vendor/three.module.min.js';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';

// ============================================================================
// Nib — True PS4 Sculpted PBR .GLB Imp Worker
// Convention: faces +Z, feet grounded at y = 0.0, height ~1.0.
// Loads assets/models/nib-ps4.glb ONCE and shares GPU geometry/material/texture
// across all Nib instances (userData._shared = true -> 0 GPU leaks on restart).
// ============================================================================

const GLB_URL = new URL('../../assets/models/nib-ps4.glb?v=42', import.meta.url).href;

let _glbPromise = null;
let _glbTemplate = null;
let _sharedProps = null;

function markShared(obj) {
  if (!obj) return obj;
  if (obj.userData) obj.userData._shared = true;
  else obj.userData = { _shared: true };
  return obj;
}

function getSharedProps() {
  if (_sharedProps) return _sharedProps;

  // Lightweight placeholder shown for ~150ms while GLB streams in
  const phGeo = markShared(new THREE.CapsuleGeometry(0.18, 0.28, 6, 12));
  const phMat = markShared(new THREE.MeshStandardMaterial({
    color: 0xa61d28, roughness: 0.55, metalness: 0.08,
  }));

  // Sculpted lumpy 3D gold nugget for Carry Gold action (matches concept art!)
  const nugGeo = new THREE.IcosahedronGeometry(0.132, 2);
  const pos = nugGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n1 = Math.sin(x * 19.3 + y * 13.7) * Math.cos(z * 17.1 - x * 9.2);
    const n2 = Math.sin(y * 29.1 - z * 23.4) * 0.5;
    const bump = 1.0 + n1 * 0.14 + n2 * 0.08;
    pos.setXYZ(i, x * bump * 0.88, y * bump * 1.18, z * bump * 0.84);
  }
  nugGeo.computeVertexNormals();
  markShared(nugGeo);

  const nugMat = markShared(new THREE.MeshStandardMaterial({
    color: 0xf2b52c,
    emissive: 0x4a2900,
    emissiveIntensity: 0.25,
    metalness: 0.88,
    roughness: 0.24,
  }));

  // Subtle golden sparkle ring / glint accent on nugget
  const glintGeo = markShared(new THREE.OctahedronGeometry(0.032, 0));
  const glintMat = markShared(new THREE.MeshStandardMaterial({
    color: 0xfff3b0, emissive: 0xffd24a, emissiveIntensity: 1.2, roughness: 0.15, metalness: 0.6,
  }));

  _sharedProps = { phGeo, phMat, nugGeo, nugMat, glintGeo, glintMat };
  return _sharedProps;
}

export function preloadNibGlb() {
  if (_glbTemplate) return Promise.resolve(_glbTemplate);
  if (_glbPromise) return _glbPromise;
  const loader = new GLTFLoader();
  _glbPromise = new Promise((resolve, reject) => {
    loader.load(
      GLB_URL,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
            markShared(o.geometry);
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of mats) {
              if (!m) continue;
              m.roughness = 0.56;
              m.metalness = 0.09;
              m.flatShading = false;
              if (m.map) {
                m.map.anisotropy = 4;
                markShared(m.map);
              }
              markShared(m);
            }
          }
        });
        // Normalize exact ground contact & facing (+Z)
        const box = new THREE.Box3().setFromObject(root);
        const cx = (box.min.x + box.max.x) * 0.5;
        const cz = (box.min.z + box.max.z) * 0.5;
        root.position.set(-cx, -box.min.y, -cz);
        const wrapper = new THREE.Group();
        wrapper.add(root);
        _glbTemplate = wrapper;
        resolve(wrapper);
      },
      undefined,
      (err) => {
        console.warn('[Nib GLB] load failed, keeping fallback:', err);
        reject(err);
      }
    );
  });
  return _glbPromise;
}

function cloneSharedScene(template) {
  // Shallow-clone hierarchy while reusing shared BufferGeometry & Material GPU buffers
  const clone = template.clone(true);
  clone.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return clone;
}

export function createModel() {
  const props = getSharedProps();
  const group = new THREE.Group();
  const rig = new THREE.Group(); // animated whole-body pivot at feet (y = 0)
  group.add(rig);

  // Temporary lightweight placeholder while GLB downloads
  const placeholder = new THREE.Mesh(props.phGeo, props.phMat);
  placeholder.position.y = 0.38;
  placeholder.castShadow = true;
  rig.add(placeholder);

  // Sculpted 3D gold nugget held in front of belly during Carry Gold
  const nuggetGroup = new THREE.Group();
  nuggetGroup.position.set(0.02, 0.33, 0.31);
  nuggetGroup.visible = false;
  const nuggetMesh = new THREE.Mesh(props.nugGeo, props.nugMat);
  nuggetMesh.castShadow = true;
  nuggetGroup.add(nuggetMesh);
  const glint = new THREE.Mesh(props.glintGeo, props.glintMat);
  glint.position.set(0.09, 0.11, 0.11);
  nuggetGroup.add(glint);
  rig.add(nuggetGroup);

  let carrying = false;
  let glbMounted = false;

  const mountGlb = (tpl) => {
    if (glbMounted) return;
    glbMounted = true;
    rig.remove(placeholder);
    rig.add(cloneSharedScene(tpl));
  };

  if (_glbTemplate) {
    mountGlb(_glbTemplate);
  } else {
    preloadNibGlb().then(mountGlb).catch(() => {});
  }

  function setCarrying(v) {
    carrying = !!v;
    nuggetGroup.visible = carrying;
  }

  // Smooth spring-like damping between poses so transitions feel crisp & organic
  let curY = 0, curZ = 0, curRx = 0, curRy = 0, curRz = 0;
  let curSx = 1, curSy = 1, curSz = 1;

  function animate(state = 'idle', t = 0, dt = 0.016) {
    const mode = state === 'dig' ? 'work' : state === 'attack' ? 'slap' : state;
    const showNugget = carrying || mode === 'carry';
    nuggetGroup.visible = showNugget;

    let ty = 0, tz = 0, rx = 0, ry = 0, rz = 0;
    let sx = 1, sy = 1, sz = 1;

    if (mode === 'walk') {
      // Energetic bouncy imp waddle: brisk double-time hop-steps + jaunty roll + foot-plant squash
      const p = t * 9.5;
      const step = Math.abs(Math.sin(p));
      const stride = Math.sin(p);
      ty = Math.pow(step, 0.85) * 0.145;
      tz = Math.cos(p * 2) * 0.025;
      rx = 0.15 + Math.cos(p * 2) * 0.05;
      ry = stride * 0.16;
      rz = stride * 0.17;
      // Squash on impact (step ~ 0), stretch at apex (step ~ 1)
      const stretch = (step - 0.35) * 0.14;
      sy = 1 + stretch;
      sx = sz = 1 - stretch * 0.5;
    } else if (mode === 'work') {
      // Punchy rhythmic mining chops: wind-up back -> explosive forward whack + impact squash
      const cyc = (t * 2.2) % 1; // 0..1 per pickaxe strike
      if (cyc < 0.42) {
        // Wind-up: lean back, twist right shoulder (pickaxe side) back, stretch tall
        const u = Math.sin((cyc / 0.42) * Math.PI * 0.5);
        ty = u * 0.07;
        tz = -u * 0.05;
        rx = -0.32 * u;
        ry = -0.30 * u;
        rz = 0.14 * u;
        sy = 1 + 0.08 * u;
        sx = sz = 1 - 0.04 * u;
      } else if (cyc < 0.60) {
        // Strike down: fast snap forward & down with heavy squash on rock impact
        const u = (cyc - 0.42) / 0.18;
        const snap = u * u * (3 - 2 * u);
        ty = (1 - snap) * 0.07 - Math.sin(snap * Math.PI) * 0.02;
        tz = -0.05 + snap * 0.16;
        rx = -0.32 + snap * 0.74;
        ry = -0.30 + snap * 0.52;
        rz = 0.14 - snap * 0.28;
        const squash = Math.sin(snap * Math.PI) * 0.15;
        sy = 1 - squash;
        sx = sz = 1 + squash * 0.65;
      } else {
        // Recoil bounce back to ready stance
        const u = (cyc - 0.60) / 0.40;
        const ease = 1 - Math.pow(1 - u, 2);
        ty = Math.sin(u * Math.PI) * 0.03;
        tz = 0.11 * (1 - ease);
        rx = 0.42 * (1 - ease);
        ry = 0.22 * (1 - ease);
        rz = -0.14 * (1 - ease);
        const bounce = Math.sin(u * Math.PI) * 0.06;
        sy = 1 + bounce;
        sx = sz = 1 - bounce * 0.5;
      }
    } else if (mode === 'carry') {
      // Proud gold-hauler waddle: leaning slightly back to counterbalance the heavy gleaming nugget
      const p = t * 7.8;
      const step = Math.abs(Math.sin(p));
      const stride = Math.sin(p);
      ty = step * 0.095;
      rx = -0.11 + Math.cos(p * 2) * 0.04;
      ry = stride * 0.14;
      rz = stride * 0.21;
      const squash = (0.45 - step) * 0.11;
      sy = 1 - squash;
      sx = sz = 1 + squash * 0.55;
      // Nugget bobs happily in front of Nib's belly
      nuggetGroup.position.set(0.02 + stride * 0.025, 0.33 + step * 0.035, 0.31);
      nuggetGroup.rotation.set(0.15 + Math.sin(p * 2) * 0.1, t * 1.4, -stride * 0.18);
      glint.rotation.y = t * 5.0;
      const gs = 0.75 + 0.45 * Math.abs(Math.sin(t * 6.5));
      glint.scale.setScalar(gs);
    } else if (mode === 'slap') {
      // Hilarious startled slap recoil: pancake squash + frantic dizzy hop & spin-wobble!
      const cyc = (t * 1.6) % 1;
      if (cyc < 0.16) {
        // Slap impact! Flat pancake squash + sharp jolt
        const u = Math.sin((cyc / 0.16) * Math.PI);
        ty = 0;
        rx = -0.35 * u;
        rz = 0.38 * u;
        sy = 1 - 0.34 * u;
        sx = sz = 1 + 0.26 * u;
      } else {
        // Airborne startled hop + 360 spin + dizzy wobble on landing
        const u = (cyc - 0.16) / 0.84;
        const hop = u < 0.55 ? Math.sin((u / 0.55) * Math.PI) : 0;
        ty = hop * 0.34;
        ry = u < 0.65 ? (u / 0.65) * Math.PI * 2 : Math.sin((u - 0.65) * 35) * 0.28 * (1 - u);
        rx = hop * 0.22 + Math.sin(t * 28) * 0.12 * (1 - u * 0.5);
        rz = Math.cos(t * 24) * 0.24 * (1 - u * 0.4);
        const stretch = hop * 0.18 - (u > 0.52 && u < 0.70 ? Math.sin(((u - 0.52) / 0.18) * Math.PI) * 0.18 : 0);
        sy = 1 + stretch;
        sx = sz = 1 - stretch * 0.5;
      }
    } else {
      // Idle: warm breathing squash-and-stretch + cheeky subtle sway & look-around
      const b = Math.sin(t * 2.6);
      const look = Math.sin(t * 0.95) * 0.16 + Math.sin(t * 1.7) * 0.05;
      ty = Math.max(0, b) * 0.012;
      rx = Math.sin(t * 1.3) * 0.03;
      ry = look;
      rz = Math.sin(t * 1.4) * 0.045;
      sy = 1 + b * 0.035;
      sx = sz = 1 - b * 0.018;
    }

    // Crisp exponential smoothing (instant when dt is large/seeked, silky at 60fps)
    const k = dt > 0.1 ? 1 : Math.min(1, dt * 18);
    curY += (ty - curY) * k;
    curZ += (tz - curZ) * k;
    curRx += (rx - curRx) * k;
    // Handle wrap-around cleanly during slap spin
    if (mode === 'slap') curRy = ry;
    else curRy += (ry - curRy) * k;
    curRz += (rz - curRz) * k;
    curSx += (sx - curSx) * k;
    curSy += (sy - curSy) * k;
    curSz += (sz - curSz) * k;

    rig.position.set(0, curY, curZ);
    rig.rotation.set(curRx, curRy, curRz);
    rig.scale.set(curSx, curSy, curSz);
  }

  return { group, animate, setCarrying, isGlb: true };
}
