import * as THREE from '../../vendor/three.module.min.js';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
import * as SkeletonUtils from '../../vendor/SkeletonUtils.js';

// ============================================================================
// Nib — True PS4 Sculpted PBR .GLB Imp Worker (16-Bone SkinnedMesh Rig)
// Convention: faces +Z, feet grounded at y = 0.0, height ~1.0.
// Loads assets/models/nib-ps4.glb ONCE and uses SkeletonUtils.clone so every
// Nib gets its own independent THREE.Skeleton while sharing GPU geometry,
// material, and textures (userData._shared = true -> 0 GPU leaks on restart).
// ============================================================================

const GLB_URL = new URL('../../assets/models/nib-ps4.glb?v=43', import.meta.url).href;

let _glbPromise = null;
let _glbTemplate = null;
let _sharedProps = null;

function markShared(obj) {
  if (!obj) return obj;
  if (obj.userData) obj.userData._shared = true;
  else obj.userData = { _shared: true };
  return obj;
}

function makeBurlapTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7c5a36';
  ctx.fillRect(0, 0, 128, 128);

  // Warm woven burlap / weathered leather grain
  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = (y % 8 === 0) ? 'rgba(42,26,12,0.22)' : 'rgba(190,150,95,0.14)';
    ctx.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = (x % 8 === 0) ? 'rgba(38,22,10,0.20)' : 'rgba(180,140,86,0.12)';
    ctx.fillRect(x, 0, 2, 128);
  }
  // Darker bottom grime & subtle stitched vertical seam
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(20,12,6,0.22)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(18,10,5,0.38)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(45,25,10,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(64, 8);
  ctx.lineTo(64, 120);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return markShared(tex);
}

function getSharedProps() {
  if (_sharedProps) return _sharedProps;

  // Lightweight placeholder shown briefly while GLB streams in
  const phGeo = markShared(new THREE.CapsuleGeometry(0.18, 0.28, 6, 12));
  const phMat = markShared(new THREE.MeshStandardMaterial({
    color: 0xa61d28, roughness: 0.55, metalness: 0.08,
  }));

  // Sculpted tied Bag of Gold: bulging LatheGeometry sack + rope cinch + gold coins
  const sackPts = [
    new THREE.Vector2(0.001, 0.00),
    new THREE.Vector2(0.085, 0.015),
    new THREE.Vector2(0.145, 0.065),
    new THREE.Vector2(0.165, 0.135),
    new THREE.Vector2(0.150, 0.205),
    new THREE.Vector2(0.105, 0.255),
    new THREE.Vector2(0.072, 0.285), // pinched neck
    new THREE.Vector2(0.095, 0.320), // flared open cuff
    new THREE.Vector2(0.112, 0.355),
    new THREE.Vector2(0.098, 0.360),
    new THREE.Vector2(0.075, 0.315),
  ];
  const sackGeo = new THREE.LatheGeometry(sackPts, 18);
  // Add organic lumpy bulge so it looks stuffed full of heavy coins
  const sp = sackGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    const ang = Math.atan2(z, x);
    const belly = Math.sin(Math.min(1, y / 0.27) * Math.PI);
    const lump = 1.0 + belly * (Math.sin(ang * 3 + y * 14) * 0.06 + Math.cos(ang * 5 - y * 10) * 0.04);
    const cuffWave = y > 0.30 ? 1.0 + Math.sin(ang * 6) * 0.08 : 1.0;
    sp.setXYZ(i, x * lump * cuffWave, y, z * lump * cuffWave * 0.90);
  }
  sackGeo.computeVertexNormals();
  markShared(sackGeo);

  const sackMat = markShared(new THREE.MeshStandardMaterial({
    map: makeBurlapTexture(),
    roughness: 0.86,
    metalness: 0.04,
  }));

  const ropeGeo = markShared(new THREE.TorusGeometry(0.078, 0.016, 8, 18));
  const ropeMat = markShared(new THREE.MeshStandardMaterial({
    color: 0xb78b4b, roughness: 0.9, metalness: 0.02,
  }));

  const coinGeo = markShared(new THREE.CylinderGeometry(0.028, 0.028, 0.010, 12));
  const goldMat = markShared(new THREE.MeshStandardMaterial({
    color: 0xf6c034,
    emissive: 0x4d2a00,
    emissiveIntensity: 0.28,
    metalness: 0.90,
    roughness: 0.22,
  }));

  const nuggetGeo = markShared(new THREE.DodecahedronGeometry(0.036, 0));

  _sharedProps = { phGeo, phMat, sackGeo, sackMat, ropeGeo, ropeMat, coinGeo, goldMat, nuggetGeo };
  return _sharedProps;
}

function buildGoldBag(props) {
  const bag = new THREE.Group();

  const sack = new THREE.Mesh(props.sackGeo, props.sackMat);
  sack.castShadow = true;
  sack.receiveShadow = true;
  bag.add(sack);

  // Twisted rope tied tightly around the pinched neck
  const rope = new THREE.Mesh(props.ropeGeo, props.ropeMat);
  rope.position.y = 0.286;
  rope.rotation.x = Math.PI * 0.5;
  rope.scale.set(1.02, 0.92, 1.15);
  bag.add(rope);

  // Gleaming gold coins & nuggets brimming out of the open top cuff
  const coinLayout = [
    [ 0.00, 0.328,  0.00, 0.15,  0.2,  0.10],
    [-0.04, 0.334,  0.02, 0.42,  0.5, -0.30],
    [ 0.04, 0.332,  0.02, -0.35, 0.1,  0.38],
    [ 0.01, 0.338, -0.03, 0.25, -0.4, -0.22],
    [-0.02, 0.344,  0.03, -0.50, 0.3,  0.18],
    [ 0.05, 0.326, -0.02, 0.55, -0.2,  0.45],
    [-0.05, 0.324, -0.02, -0.40, 0.6, -0.40],
  ];
  for (const [cx, cy, cz, rx, ry, rz] of coinLayout) {
    const coin = new THREE.Mesh(props.coinGeo, props.goldMat);
    coin.position.set(cx, cy, cz);
    coin.rotation.set(rx, ry, rz);
    bag.add(coin);
  }
  const nug1 = new THREE.Mesh(props.nuggetGeo, props.goldMat);
  nug1.position.set(0.015, 0.345, 0.005);
  nug1.scale.set(1.1, 0.85, 0.95);
  bag.add(nug1);

  const nug2 = new THREE.Mesh(props.nuggetGeo, props.goldMat);
  nug2.position.set(-0.03, 0.336, -0.015);
  nug2.scale.set(0.8, 0.7, 0.85);
  bag.add(nug2);

  // Shift pivot to center of sack belly for natural carrying
  bag.children.forEach((ch) => { ch.position.y -= 0.16; });
  return bag;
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
            o.frustumCulled = false; // prevent skinned mesh frustum pop when bones move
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
        // Mesh is already centered & grounded (y=0..0.993), wrap cleanly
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

const BONE_NAMES = [
  'hips', 'spine', 'chest', 'head',
  'shoulderR', 'upperArmR', 'forearmR',
  'shoulderL', 'upperArmL', 'forearmL',
  'thighL', 'shinL', 'thighR', 'shinR',
  'tail1', 'tail2',
];

export function createModel() {
  const props = getSharedProps();
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);

  // Temporary lightweight placeholder while GLB downloads
  const placeholder = new THREE.Mesh(props.phGeo, props.phMat);
  placeholder.position.y = 0.38;
  placeholder.castShadow = true;
  rig.add(placeholder);

  // Sculpted tied Bag of Gold held at chest/belly during Carry Gold
  const goldBag = buildGoldBag(props);
  goldBag.position.set(0.01, 0.31, 0.25);
  goldBag.visible = false;
  rig.add(goldBag);

  let carrying = false;
  let glbMounted = false;
  let bones = null;
  let restPos = null;

  // Smooth per-bone target state (Euler xyz + hips Y offset + spine breath scale)
  const curRot = {};
  for (const name of BONE_NAMES) curRot[name] = { x: 0, y: 0, z: 0 };
  let curHipsY = 0;
  let curHipsZ = 0;
  let curBreath = 1;

  const mountGlb = (tpl) => {
    if (glbMounted) return;
    glbMounted = true;
    rig.remove(placeholder);
    const cloned = SkeletonUtils.clone(tpl);
    bones = {};
    restPos = {};
    cloned.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false;
      }
      if (o.isBone && o.name) {
        bones[o.name] = o;
        restPos[o.name] = o.position.clone();
      }
    });
    rig.add(cloned);
  };

  if (_glbTemplate) {
    mountGlb(_glbTemplate);
  } else {
    preloadNibGlb().then(mountGlb).catch(() => {});
  }

  function setCarrying(v) {
    carrying = !!v;
    goldBag.visible = carrying;
  }

  function animate(state = 'idle', t = 0, dt = 0.016) {
    const mode = state === 'dig' ? 'work' : state === 'attack' ? 'slap' : state;
    const showBag = carrying || mode === 'carry';
    goldBag.visible = showBag;

    // Target bone rotations (relative to bind pose 0,0,0)
    const tgt = {};
    for (const name of BONE_NAMES) tgt[name] = { x: 0, y: 0, z: 0 };
    let hipsY = 0;
    let hipsZ = 0;
    let breath = 1;

    if (mode === 'walk') {
      // Proper alternating leg stride + natural body balance (no cartoon hopping!)
      const p = t * 7.4;
      const s = Math.sin(p);
      const c = Math.cos(p);

      // Alternating thighs: negative rx swings leg FORWARD (+Z), positive swings BACK (-Z)
      tgt.thighL.x = -s * 0.56;
      tgt.thighR.x =  s * 0.56;

      // Natural knee bend (positive rx bends shin backward as leg lifts/swings forward)
      tgt.shinL.x = Math.max(0,  c) * 0.62 + Math.max(0,  s) * 0.14;
      tgt.shinR.x = Math.max(0, -c) * 0.62 + Math.max(0, -s) * 0.14;

      // Subtle grounded vertical bob at 2x stride frequency + hip counterbalance
      hipsY = Math.abs(s) * 0.024 - 0.008;
      tgt.hips.y =  s * 0.10;
      tgt.hips.z =  s * 0.055;

      // Torso leans slightly forward and counter-twists against hips
      tgt.spine.x =  0.07;
      tgt.spine.y = -s * 0.07;
      tgt.chest.y = -s * 0.10;
      tgt.chest.z = -s * 0.04;

      // Head stays steady looking ahead
      tgt.head.y =  s * 0.06;
      tgt.head.x = -0.04;

      // Opposite arm counter-swing (left arm swings freely, right arm holds pickaxe steady)
      tgt.upperArmL.x =  s * 0.52;
      tgt.forearmL.x  = -0.18 - Math.max(0, -s) * 0.25;
      tgt.upperArmR.x = -s * 0.24;
      tgt.forearmR.x  = -0.08 + s * 0.10;

      // Lively tail counterbalance
      tgt.tail1.y = -s * 0.26;
      tgt.tail1.x =  0.08 + Math.abs(s) * 0.08;
      tgt.tail2.y = -Math.sin(p - 0.65) * 0.36;
    } else if (mode === 'work') {
      // Real rhythmic pickaxe mining swing: wind-up overhead -> snappy chop down -> recover
      const cyc = (t * 1.9) % 1;

      // Feet braced slightly wider & grounded
      tgt.thighL.z =  0.09;
      tgt.thighR.z = -0.09;
      tgt.thighL.x = -0.12;
      tgt.thighR.x =  0.14;
      tgt.shinL.x  =  0.16;
      tgt.shinR.x  =  0.14;

      if (cyc < 0.44) {
        // Wind-up: raise right arm & pickaxe high overhead, twist right shoulder back
        const u = Math.sin((cyc / 0.44) * Math.PI * 0.5);
        hipsY = 0.014 * u;
        hipsZ = -0.02 * u;
        tgt.spine.x = -0.18 * u;
        tgt.spine.y = -0.20 * u;
        tgt.chest.x = -0.12 * u;
        tgt.chest.y = -0.26 * u;
        tgt.head.x  = -0.10 * u;
        tgt.head.y  =  0.22 * u;

        tgt.shoulderR.y = -0.16 * u;
        tgt.upperArmR.x = -0.78 * u; // negative rx raises arm+pickaxe UP cleanly!
        tgt.upperArmR.z = -0.12 * u;
        tgt.forearmR.x  = -0.06 * u;

        tgt.upperArmL.x =  0.24 * u;
        tgt.upperArmL.z =  0.22 * u;
        tgt.forearmL.x  = -0.25 * u;

        tgt.tail1.x = -0.14 * u;
        tgt.tail1.y =  0.22 * u;
      } else if (cyc < 0.64) {
        // Strike: fast, heavy forward-down pickaxe chop!
        const u = (cyc - 0.44) / 0.20;
        const snap = u * u * (3 - 2 * u);
        hipsY = 0.014 * (1 - snap) - Math.sin(snap * Math.PI) * 0.028;
        hipsZ = -0.02 + snap * 0.06;

        tgt.spine.x = -0.18 + snap * 0.48;
        tgt.spine.y = -0.20 + snap * 0.36;
        tgt.chest.x = -0.12 + snap * 0.34;
        tgt.chest.y = -0.26 + snap * 0.46;
        tgt.head.x  = -0.10 + snap * 0.20;
        tgt.head.y  =  0.22 - snap * 0.30;

        tgt.shoulderR.y = -0.16 + snap * 0.32;
        tgt.upperArmR.x = -0.78 + snap * 1.48; // swings sharply forward-down to +0.70!
        tgt.upperArmR.z = -0.12 + snap * 0.22;
        tgt.forearmR.x  = -0.06 + snap * 0.14;

        tgt.upperArmL.x =  0.24 - snap * 0.46;
        tgt.upperArmL.z =  0.22 - snap * 0.10;
        tgt.forearmL.x  = -0.25;

        tgt.tail1.x = -0.14 + snap * 0.34;
        tgt.tail1.y =  0.22 - snap * 0.42;
      } else {
        // Smooth recoil recovery back to ready stance
        const u = (cyc - 0.64) / 0.36;
        const ease = 1 - Math.pow(1 - u, 2);
        const rem = 1 - ease;
        hipsY = -0.014 * rem;
        hipsZ =  0.04 * rem;

        tgt.spine.x =  0.30 * rem;
        tgt.spine.y =  0.16 * rem;
        tgt.chest.x =  0.22 * rem;
        tgt.chest.y =  0.20 * rem;
        tgt.head.x  =  0.10 * rem;
        tgt.head.y  = -0.08 * rem;

        tgt.shoulderR.y =  0.16 * rem;
        tgt.upperArmR.x =  0.70 * rem;
        tgt.upperArmR.z =  0.10 * rem;
        tgt.forearmR.x  =  0.08 * rem;

        tgt.upperArmL.x = -0.22 * rem;
        tgt.upperArmL.z =  0.12 * rem;
        tgt.forearmL.x  = -0.25 * rem;

        tgt.tail1.x =  0.20 * rem;
        tgt.tail1.y = -0.20 * rem;
      }
      tgt.tail2.y = tgt.tail1.y * 1.25;
    } else if (mode === 'carry') {
      // Weighted walking stride hugging the sculpted Bag of Gold!
      const p = t * 6.4;
      const s = Math.sin(p);
      const c = Math.cos(p);

      tgt.thighL.x = -s * 0.46;
      tgt.thighR.x =  s * 0.46;
      tgt.shinL.x  = Math.max(0,  c) * 0.54 + 0.08;
      tgt.shinR.x  = Math.max(0, -c) * 0.54 + 0.08;

      hipsY = Math.abs(s) * 0.018 - 0.012;
      tgt.hips.z = s * 0.07;
      tgt.hips.y = s * 0.08;

      // Lean slightly back to counterbalance the heavy bag of gold
      tgt.spine.x = -0.10;
      tgt.chest.x = -0.05;
      tgt.chest.y = -s * 0.06;
      tgt.head.x  =  0.08;
      tgt.head.y  =  s * 0.06;

      // Left arm reaches forward to hug/steady the bulging Bag of Gold; right arm cradles pickaxe cleanly
      tgt.shoulderL.y =  0.14;
      tgt.upperArmL.x = -0.52 + s * 0.05;
      tgt.upperArmL.z = -0.16;
      tgt.forearmL.x  = -0.22;
      tgt.forearmL.y  = -0.16;

      tgt.shoulderR.y = -0.08;
      tgt.upperArmR.x = -0.14 - s * 0.05;
      tgt.upperArmR.z =  0.10;
      tgt.forearmR.x  = -0.04;
      tgt.forearmR.y  =  0.06;

      tgt.tail1.y = -s * 0.24;
      tgt.tail2.y = -Math.sin(p - 0.6) * 0.34;

      // Bag of Gold sits cradled in front of his belly/chest, bobbing with his steps
      goldBag.position.set(0.01 + s * 0.018, 0.31 + Math.abs(s) * 0.022, 0.255);
      goldBag.rotation.set(-0.08 + Math.cos(p * 2) * 0.04, s * 0.08, -s * 0.09);
    } else if (mode === 'slap') {
      // Sharp startled flinch + arm throw + staggered recovery step
      const cyc = (t * 1.55) % 1;
      if (cyc < 0.22) {
        const u = Math.sin((cyc / 0.22) * Math.PI);
        hipsY = -0.035 * u;
        tgt.spine.x = -0.30 * u;
        tgt.spine.z =  0.22 * u;
        tgt.head.x  = -0.38 * u;
        tgt.head.y  =  0.42 * u;
        tgt.upperArmL.z =  0.72 * u;
        tgt.upperArmL.x = -0.35 * u;
        tgt.upperArmR.z = -0.58 * u;
        tgt.upperArmR.x = -0.45 * u;
        tgt.thighL.x = -0.24 * u;
        tgt.shinL.x  =  0.32 * u;
        tgt.tail1.x  =  0.38 * u;
      } else {
        const u = (cyc - 0.22) / 0.78;
        const decay = Math.exp(-u * 3.2);
        const wob = Math.sin(u * Math.PI * 5) * decay;
        hipsY = Math.max(0, Math.sin(u * Math.PI * 2)) * 0.02 * decay;
        tgt.spine.z = wob * 0.20;
        tgt.head.y  = wob * 0.36;
        tgt.head.z  = -wob * 0.16;
        tgt.upperArmL.z = 0.45 * decay;
        tgt.upperArmR.z = -0.35 * decay;
        tgt.thighL.x =  wob * 0.32;
        tgt.thighR.x = -wob * 0.32;
        tgt.shinL.x  = Math.abs(wob) * 0.28;
        tgt.shinR.x  = Math.abs(wob) * 0.28;
        tgt.tail1.y  = wob * 0.45;
        tgt.tail2.y  = -wob * 0.55;
      }
    } else {
      // Idle: feet firmly planted! Subtle breathing, gentle weight sway, occasional look-around & tail wag
      const b = Math.sin(t * 2.2);
      const sway = Math.sin(t * 1.15);
      const look = Math.sin(t * 0.75) * 0.14 + Math.sin(t * 1.45) * 0.04;

      hipsY = b * 0.004;
      breath = 1 + b * 0.022;
      tgt.hips.z  = sway * 0.022;
      tgt.spine.x = b * 0.024;
      tgt.chest.x = b * 0.028;
      tgt.chest.z = -sway * 0.02;

      tgt.head.y = look;
      tgt.head.x = Math.sin(t * 1.1) * 0.035;
      tgt.head.z = sway * 0.03;

      // Very slight natural arm relaxation
      tgt.upperArmL.z = 0.04 + b * 0.025;
      tgt.upperArmL.x = sway * 0.03;
      tgt.forearmL.x  = -0.06;
      tgt.upperArmR.x = -b * 0.03;

      // Gentle tail wag
      tgt.tail1.y = Math.sin(t * 2.0) * 0.16;
      tgt.tail2.y = Math.sin(t * 2.0 - 0.7) * 0.26;
      tgt.tail1.x = b * 0.04;
    }

    // Smooth exponential damping (instant when dt > 0.1 for screenshot seeking, silky at 60fps)
    const k = dt > 0.1 ? 1 : Math.min(1, dt * 16);
    curHipsY += (hipsY - curHipsY) * k;
    curHipsZ += (hipsZ - curHipsZ) * k;
    curBreath += (breath - curBreath) * k;

    for (const name of BONE_NAMES) {
      const c = curRot[name];
      const g = tgt[name];
      c.x += (g.x - c.x) * k;
      c.y += (g.y - c.y) * k;
      c.z += (g.z - c.z) * k;
    }

    if (bones) {
      for (const name of BONE_NAMES) {
        const b = bones[name];
        if (!b) continue;
        const c = curRot[name];
        b.rotation.set(c.x, c.y, c.z);
      }
      if (bones.hips && restPos.hips) {
        bones.hips.position.set(restPos.hips.x, restPos.hips.y + curHipsY, restPos.hips.z + curHipsZ);
      }
      if (bones.spine) {
        bones.spine.scale.set(1, curBreath, 1 + (curBreath - 1) * 0.5);
      }
    } else {
      // Fallback placeholder subtle motion while GLB loads
      rig.position.y = Math.max(0, curHipsY);
    }
  }

  return { group, animate, setCarrying, isGlb: true, getBones: () => bones };
}
