import * as THREE from '../../vendor/three.module.min.js';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
import * as SkeletonUtils from '../../vendor/SkeletonUtils.js';

// ============================================================================
// Nib — True PS4 Sculpted PBR .GLB Imp Worker (16-Bone SkinnedMesh Rig)
// Convention: faces +Z, feet grounded at y = 0.0, height ~1.0.
// Loads body-only assets/models/nib-ps4.glb ONCE and uses SkeletonUtils.clone
// so every Nib gets its own independent THREE.Skeleton while sharing GPU
// geometry, material, and textures (userData._shared = true -> 0 GPU leaks).
// Separate forged-iron Pickaxe swaps between forearmR hand socket (Idle/Walk/
// Dig/Slap) and chest back holster socket (Carry Gold, two-handed Bag of Gold).
// ============================================================================

const GLB_URL = new URL('../../assets/models/nib-ps4.glb?v=46', import.meta.url).href;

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
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7c5a36';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = (y % 8 === 0) ? 'rgba(42,26,12,0.22)' : 'rgba(190,150,95,0.14)';
    ctx.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = (x % 8 === 0) ? 'rgba(38,22,10,0.20)' : 'rgba(180,140,86,0.12)';
    ctx.fillRect(x, 0, 2, 128);
  }
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(20,12,6,0.22)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(18,10,5,0.38)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(45,25,10,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(64, 8); ctx.lineTo(64, 120); ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return markShared(tex);
}

function makeWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5e3c22';
  ctx.fillRect(0, 0, 64, 128);
  for (let x = 0; x < 64; x += 3) {
    ctx.fillStyle = (x % 6 === 0) ? 'rgba(28,15,6,0.30)' : 'rgba(145,98,55,0.16)';
    ctx.fillRect(x, 0, 2, 128);
  }
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(20,10,4,0.32)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(18,9,3,0.38)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return markShared(tex);
}

function makeForgedIronTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#484d57';
  ctx.fillRect(0, 0, 128, 128);
  // Hammered dimples & dark soot patina
  for (let i = 0; i < 180; i++) {
    const px = (i * 47) % 128;
    const py = (i * 73) % 128;
    const r = 3 + (i % 5);
    ctx.fillStyle = (i % 2 === 0) ? 'rgba(20,22,28,0.28)' : 'rgba(170,182,200,0.16)';
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
  // Subtle bright honed edge along top/bottom
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(220,232,248,0.28)');
  grad.addColorStop(0.3, 'rgba(0,0,0,0)');
  grad.addColorStop(0.7, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(220,232,248,0.32)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return markShared(tex);
}

function buildCurvedPickHeadGeo() {
  // Curved double-ended forged iron pickaxe head lying strictly in the Y-Z vertical swing plane:
  // +Z = sharp forward mining pick point (tapers cleanly to a point), -Z = rear chisel/spike.
  const segs = 16;
  const radial = 4; // diamond cross-section for crisp forged bevels!
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;          // 0 (rear -Z) .. 0.5 (center) .. 1 (front +Z tip)
    const s = u * 2 - 1;         // -1 .. +1
    const z = s * 0.215;         // rear -0.215 .. front +0.215 (+Z is sharp forward point!)
    const y = -0.052 * s * s;    // gentle downward curve toward both tips
    const taper = Math.max(0.04, 1.0 - Math.pow(Math.abs(s), 1.35));
    const rx = 0.025 * taper;
    const ry = 0.030 * taper;
    // Slight chisel flare on rear (-Z) vs sharp needle point on front (+Z)
    const tipX = s < -0.7 ? rx * 1.35 : rx;

    const ring = [
      [ 0,      y + ry, z],
      [ tipX,   y,      z],
      [ 0,      y - ry, z],
      [-tipX,   y,      z],
    ];
    for (let j = 0; j < radial; j++) {
      positions.push(ring[j][0], ring[j][1], ring[j][2]);
      uvs.push(u, j / radial);
    }
  }

  for (let i = 0; i < segs; i++) {
    const a0 = i * radial;
    const b0 = (i + 1) * radial;
    for (let j = 0; j < radial; j++) {
      const jn = (j + 1) % radial;
      indices.push(a0 + j, b0 + j, b0 + jn);
      indices.push(a0 + j, b0 + jn, a0 + jn);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return markShared(geo);
}

function getSharedProps() {
  if (_sharedProps) return _sharedProps;

  // Lightweight placeholder shown briefly while GLB streams in
  const phGeo = markShared(new THREE.CapsuleGeometry(0.18, 0.28, 6, 12));
  const phMat = markShared(new THREE.MeshStandardMaterial({
    color: 0xa61d28, roughness: 0.55, metalness: 0.08,
  }));

  // --- Forged-Iron & Weathered-Wood Pickaxe ---
  const woodMat = markShared(new THREE.MeshStandardMaterial({
    map: makeWoodTexture(), roughness: 0.82, metalness: 0.04,
  }));
  const ironMat = markShared(new THREE.MeshStandardMaterial({
    map: makeForgedIronTexture(), roughness: 0.34, metalness: 0.78,
  }));
  const wrapMat = markShared(new THREE.MeshStandardMaterial({
    color: 0x3b2414, roughness: 0.90, metalness: 0.02,
  }));
  const brassMat = markShared(new THREE.MeshStandardMaterial({
    color: 0xc8963e, roughness: 0.38, metalness: 0.75,
  }));

  const handleGeo = markShared(new THREE.CylinderGeometry(0.019, 0.015, 0.56, 12));
  const gripGeo   = markShared(new THREE.CylinderGeometry(0.021, 0.020, 0.13, 12));
  const pommelGeo = markShared(new THREE.CylinderGeometry(0.020, 0.016, 0.032, 10));
  const collarGeo = markShared(new THREE.BoxGeometry(0.056, 0.068, 0.072));
  const boltGeo   = markShared(new THREE.CylinderGeometry(0.013, 0.013, 0.064, 10));
  const pickHeadGeo = buildCurvedPickHeadGeo();

  // --- Sculpted tied Bag of Gold ---
  const sackPts = [
    new THREE.Vector2(0.001, 0.00),
    new THREE.Vector2(0.085, 0.015),
    new THREE.Vector2(0.145, 0.065),
    new THREE.Vector2(0.165, 0.135),
    new THREE.Vector2(0.150, 0.205),
    new THREE.Vector2(0.105, 0.255),
    new THREE.Vector2(0.072, 0.285),
    new THREE.Vector2(0.095, 0.320),
    new THREE.Vector2(0.112, 0.355),
    new THREE.Vector2(0.098, 0.360),
    new THREE.Vector2(0.075, 0.315),
  ];
  const sackGeo = new THREE.LatheGeometry(sackPts, 18);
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
    map: makeBurlapTexture(), roughness: 0.86, metalness: 0.04,
  }));
  const ropeGeo = markShared(new THREE.TorusGeometry(0.078, 0.016, 8, 18));
  const ropeMat = markShared(new THREE.MeshStandardMaterial({
    color: 0xb78b4b, roughness: 0.9, metalness: 0.02,
  }));
  const coinGeo = markShared(new THREE.CylinderGeometry(0.028, 0.028, 0.010, 12));
  const goldMat = markShared(new THREE.MeshStandardMaterial({
    color: 0xf6c034, emissive: 0x4d2a00, emissiveIntensity: 0.28, metalness: 0.90, roughness: 0.22,
  }));
  const nuggetGeo = markShared(new THREE.DodecahedronGeometry(0.036, 0));

  _sharedProps = {
    phGeo, phMat,
    woodMat, ironMat, wrapMat, brassMat,
    handleGeo, gripGeo, pommelGeo, collarGeo, boltGeo, pickHeadGeo,
    sackGeo, sackMat, ropeGeo, ropeMat, coinGeo, goldMat, nuggetGeo,
  };
  return _sharedProps;
}

function buildPickaxe(props) {
  // Local convention:
  //   Origin (0, 0, 0) = hand grip center!
  //   Handle runs along +Y from y = -0.14 (pommel) to y = +0.42 (top of head).
  //   Curved forged-iron pick head sits at y = +0.39 in the Y-Z plane, sharp pick point aimed +Z!
  const pick = new THREE.Group();
  pick.name = 'nibPickaxe';

  const handle = new THREE.Mesh(props.handleGeo, props.woodMat);
  handle.position.y = 0.14;
  handle.castShadow = true;
  pick.add(handle);

  const grip = new THREE.Mesh(props.gripGeo, props.wrapMat);
  grip.position.y = 0.0;
  pick.add(grip);

  const pommel = new THREE.Mesh(props.pommelGeo, props.ironMat);
  pommel.position.y = -0.145;
  pick.add(pommel);

  const collar = new THREE.Mesh(props.collarGeo, props.ironMat);
  collar.position.y = 0.385;
  collar.castShadow = true;
  pick.add(collar);

  const bolt = new THREE.Mesh(props.boltGeo, props.brassMat);
  bolt.position.y = 0.385;
  bolt.rotation.z = Math.PI * 0.5;
  pick.add(bolt);

  const head = new THREE.Mesh(props.pickHeadGeo, props.ironMat);
  head.position.y = 0.39;
  head.castShadow = true;
  pick.add(head);

  // Reference markers for world-space orientation verification
  const gripRef = new THREE.Object3D();
  gripRef.name = 'pickGripRef';
  gripRef.position.set(0, 0, 0);
  pick.add(gripRef);

  const tipRef = new THREE.Object3D();
  tipRef.name = 'pickTipRef';
  tipRef.position.set(0, 0.42, 0);
  pick.add(tipRef);

  const bladeFwdRef = new THREE.Object3D();
  bladeFwdRef.name = 'pickBladeFwdRef';
  bladeFwdRef.position.set(0, 0.39, 0.215);
  pick.add(bladeFwdRef);

  return pick;
}

function buildGoldBag(props) {
  const bag = new THREE.Group();
  const sack = new THREE.Mesh(props.sackGeo, props.sackMat);
  sack.castShadow = true;
  sack.receiveShadow = true;
  bag.add(sack);

  const rope = new THREE.Mesh(props.ropeGeo, props.ropeMat);
  rope.position.y = 0.286;
  rope.rotation.x = Math.PI * 0.5;
  rope.scale.set(1.02, 0.92, 1.15);
  bag.add(rope);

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
            o.frustumCulled = false;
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

  const placeholder = new THREE.Mesh(props.phGeo, props.phMat);
  placeholder.position.y = 0.38;
  placeholder.castShadow = true;
  rig.add(placeholder);

  // Separate forged-iron Pickaxe + two sockets (right hand & back holster)
  const pickaxe = buildPickaxe(props);
  let handSocket = null;
  let backSocket = null;
  let pickHolstered = false;

  // Sculpted tied Bag of Gold held with BOTH hands during Carry Gold
  // (re-parented to bones.chest inside mountGlb so it stays locked between both hands!)
  const goldBag = buildGoldBag(props);
  goldBag.position.set(0.0, 0.31, 0.25);
  goldBag.visible = false;
  rig.add(goldBag);

  let carrying = false;
  let glbMounted = false;
  let bones = null;
  let restPos = null;

  const curRot = {};
  for (const name of BONE_NAMES) curRot[name] = { x: 0, y: 0, z: 0 };
  let curHipsY = 0;
  let curHipsZ = 0;
  let curBreath = 1;

  const setPickaxeHolstered = (holster) => {
    if (!handSocket || !backSocket) return;
    if (holster && !pickHolstered) {
      backSocket.add(pickaxe);
      pickHolstered = true;
    } else if (!holster && pickHolstered) {
      handSocket.add(pickaxe);
      pickHolstered = false;
    }
  };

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

    // 1) Hand socket on forearmR: grip centered right inside Nib's right fist!
    //    Local rotation (+0.16 rad pitch forward, +0.08 rad outward roll) => handle ~81 deg
    //    above horizontal, leaning ~9 deg forward (+Z), slightly canted outward away from ear!
    handSocket = new THREE.Group();
    handSocket.name = 'pickaxeHandSocket';
    handSocket.position.set(0.022, 0.032, 0.048);
    handSocket.rotation.set(0.16, 0.0, 0.08);
    if (bones.forearmR) bones.forearmR.add(handSocket);
    else rig.add(handSocket);

    // 2) Back holster socket on chest: slung tightly & diagonally across his lower/mid leather vest!
    //    Pulled close in +Z (-0.118) with lower Y (-0.14) and steeper diagonal Z (+0.96) so the
    //    iron blade hugs his back cleanly with zero floating gap and clears well below his right ear.
    backSocket = new THREE.Group();
    backSocket.name = 'pickaxeBackSocket';
    backSocket.position.set(0.112, -0.184, -0.136);
    backSocket.rotation.order = 'ZXY';
    backSocket.rotation.set(0.05, Math.PI * 0.5, 1.12);
    if (bones.chest) bones.chest.add(backSocket);
    else rig.add(backSocket);

    // 3) Parent goldBag to chest so it moves naturally with torso lean & bounce between both hands
    if (bones.chest) {
      bones.chest.add(goldBag);
      goldBag.position.set(0.0, -0.185, 0.225);
      goldBag.scale.set(1.04, 1.0, 1.02);
    }

    handSocket.add(pickaxe);
    pickHolstered = false;
    if (carrying) setPickaxeHolstered(true);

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
    setPickaxeHolstered(carrying);
  }

  function animate(state = 'idle', t = 0, dt = 0.016) {
    const mode = state === 'dig' ? 'work' : state === 'attack' ? 'slap' : state;
    const showBag = carrying || mode === 'carry';
    goldBag.visible = showBag;
    setPickaxeHolstered(showBag);

    const tgt = {};
    for (const name of BONE_NAMES) tgt[name] = { x: 0, y: 0, z: 0 };
    let hipsY = 0;
    let hipsZ = 0;
    let breath = 1;

    if (mode === 'walk') {
      const p = t * 7.4;
      const s = Math.sin(p);
      const c = Math.cos(p);

      tgt.thighL.x = -s * 0.56;
      tgt.thighR.x =  s * 0.56;
      tgt.shinL.x = Math.max(0,  c) * 0.62 + Math.max(0,  s) * 0.14;
      tgt.shinR.x = Math.max(0, -c) * 0.62 + Math.max(0, -s) * 0.14;

      hipsY = Math.abs(s) * 0.024 - 0.008;
      tgt.hips.y =  s * 0.10;
      tgt.hips.z =  s * 0.055;

      tgt.spine.x =  0.07;
      tgt.spine.y = -s * 0.07;
      tgt.chest.y = -s * 0.10;
      tgt.chest.z = -s * 0.04;

      tgt.head.y =  s * 0.06;
      tgt.head.x = -0.04;

      tgt.upperArmL.x =  s * 0.52;
      tgt.forearmL.x  = -0.18 - Math.max(0, -s) * 0.25;
      tgt.shoulderR.z =  0.15; // outward clearance from right ear
      tgt.shoulderR.y = -0.14;
      tgt.upperArmR.x = -s * 0.24;
      tgt.upperArmR.z =  0.22;
      tgt.forearmR.x  =  s * 0.08;

      tgt.tail1.y = -s * 0.26;
      tgt.tail1.x =  0.08 + Math.abs(s) * 0.08;
      tgt.tail2.y = -Math.sin(p - 0.65) * 0.36;
    } else if (mode === 'work') {
      // Rhythmic pickaxe mining chop: outward-cleared overhead wind-up -> crisp forward-down strike!
      const cyc = (t * 1.9) % 1;

      tgt.thighL.z =  0.09;
      tgt.thighR.z = -0.09;
      tgt.thighL.x = -0.12;
      tgt.thighR.x =  0.14;
      tgt.shinL.x  =  0.16;
      tgt.shinR.x  =  0.14;

      if (cyc < 0.44) {
        const u = Math.sin((cyc / 0.44) * Math.PI * 0.5);
        hipsY = 0.014 * u;
        hipsZ = -0.02 * u;
        tgt.spine.x = -0.16 * u;
        tgt.spine.y = -0.18 * u;
        tgt.chest.x = -0.10 * u;
        tgt.chest.y = -0.22 * u;
        tgt.head.x  = -0.08 * u;
        tgt.head.y  =  0.18 * u;

        // Positive Z on right arm tilts +Y pickaxe OUTWARD (-X), clearing right ear cleanly!
        tgt.shoulderR.y = -0.28 * u;
        tgt.shoulderR.z =  0.10 + 0.26 * u;
        tgt.upperArmR.x = -0.78 * u; // swings pickaxe up overhead outside ear plane
        tgt.upperArmR.z =  0.14 + 0.34 * u;
        tgt.forearmR.x  = -0.16 * u;

        tgt.upperArmL.x =  0.24 * u;
        tgt.upperArmL.z =  0.22 * u;
        tgt.forearmL.x  = -0.25 * u;

        tgt.tail1.x = -0.14 * u;
        tgt.tail1.y =  0.22 * u;
      } else if (cyc < 0.64) {
        const u = (cyc - 0.44) / 0.20;
        const snap = u * u * (3 - 2 * u);
        hipsY = 0.014 * (1 - snap) - Math.sin(snap * Math.PI) * 0.028;
        hipsZ = -0.02 + snap * 0.06;

        tgt.spine.x = -0.16 + snap * 0.42;
        tgt.spine.y = -0.18 + snap * 0.32;
        tgt.chest.x = -0.10 + snap * 0.28;
        tgt.chest.y = -0.22 + snap * 0.38;
        tgt.head.x  = -0.08 + snap * 0.16;
        tgt.head.y  =  0.18 - snap * 0.24;

        tgt.shoulderR.y = -0.28 + snap * 0.38;
        tgt.shoulderR.z =  0.36 - snap * 0.24;
        tgt.upperArmR.x = -0.78 + snap * 1.58; // sharp forward-down chop to +0.80!
        tgt.upperArmR.z =  0.48 - snap * 0.34;
        tgt.forearmR.x  = -0.16 + snap * 0.44; // wrist snaps pick tip cleanly forward-down

        tgt.upperArmL.x =  0.24 - snap * 0.46;
        tgt.upperArmL.z =  0.22 - snap * 0.10;
        tgt.forearmL.x  = -0.25;

        tgt.tail1.x = -0.14 + snap * 0.34;
        tgt.tail1.y =  0.22 - snap * 0.42;
      } else {
        const u = (cyc - 0.64) / 0.36;
        const rem = 1 - (1 - Math.pow(1 - u, 2));
        hipsY = -0.014 * rem;
        hipsZ =  0.04 * rem;

        tgt.spine.x =  0.26 * rem;
        tgt.spine.y =  0.14 * rem;
        tgt.chest.x =  0.18 * rem;
        tgt.chest.y =  0.16 * rem;
        tgt.head.x  =  0.08 * rem;
        tgt.head.y  = -0.06 * rem;

        tgt.shoulderR.y =  0.10 * rem;
        tgt.shoulderR.z =  0.10 + 0.02 * rem;
        tgt.upperArmR.x =  0.80 * rem;
        tgt.upperArmR.z =  0.14;
        tgt.forearmR.x  =  0.28 * rem;

        tgt.upperArmL.x = -0.22 * rem;
        tgt.upperArmL.z =  0.12 * rem;
        tgt.forearmL.x  = -0.25 * rem;

        tgt.tail1.x =  0.20 * rem;
        tgt.tail1.y = -0.20 * rem;
      }
      tgt.tail2.y = tgt.tail1.y * 1.25;
    } else if (mode === 'carry') {
      // Pickaxe holstered on back; BOTH hands hug the bulging Bag of Gold tightly (0 air gap)!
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

      // Slight back-lean to counterbalance the heavy gold sack
      tgt.spine.x = -0.10;
      tgt.chest.x = -0.05;
      tgt.chest.y = -s * 0.05;
      tgt.head.x  =  0.08;
      tgt.head.y  =  s * 0.05;

      // Left arm (viewer's right): swing forward (-X) & pull firmly INWARD (-Z, -Y) onto sack!
      tgt.shoulderL.y = -0.26;
      tgt.upperArmL.x = -0.68 + s * 0.04;
      tgt.upperArmL.z = -0.46;
      tgt.forearmL.x  = -0.32;
      tgt.forearmL.y  = -0.38;

      // Right arm (viewer's left): rotate INWARD (+Y) & lower (+X) so fist cups right belly of sack!
      tgt.shoulderR.y =  0.34;
      tgt.upperArmR.x =  0.72 - s * 0.04;
      tgt.upperArmR.z = -0.14;
      tgt.forearmR.x  =  0.14;
      tgt.forearmR.y  =  0.26;

      tgt.tail1.y = -s * 0.24;
      tgt.tail2.y = -Math.sin(p - 0.6) * 0.34;

      if (bones && bones.chest) {
        goldBag.position.set(0.0, -0.185 + Math.abs(s) * 0.008, 0.225);
        goldBag.rotation.set(0.06 + Math.cos(p * 2) * 0.03, s * 0.04, -s * 0.05);
      } else {
        goldBag.position.set(0.0 + s * 0.016, 0.31 + Math.abs(s) * 0.020, 0.245);
        goldBag.rotation.set(-0.08 + Math.cos(p * 2) * 0.04, s * 0.07, -s * 0.08);
      }
    } else if (mode === 'slap') {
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
        // Abduct right arm OUTWARD (+Z) & slightly down (+X) so pickaxe clears ear & cheek!
        tgt.shoulderR.z =  0.10 + 0.26 * u;
        tgt.shoulderR.y = -0.22 * u;
        tgt.upperArmR.z =  0.14 + 0.44 * u;
        tgt.upperArmR.x =  0.24 * u;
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
        tgt.shoulderR.z = 0.10 + 0.14 * decay;
        tgt.upperArmR.z = 0.14 + 0.28 * decay;
        tgt.thighL.x =  wob * 0.32;
        tgt.thighR.x = -wob * 0.32;
        tgt.shinL.x  = Math.abs(wob) * 0.28;
        tgt.shinR.x  = Math.abs(wob) * 0.28;
        tgt.tail1.y  = wob * 0.45;
        tgt.tail2.y  = -wob * 0.55;
      }
    } else {
      // Idle: feet firmly planted, subtle breathing & gentle look-around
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

      tgt.upperArmL.z = 0.04 + b * 0.025;
      tgt.upperArmL.x = sway * 0.03;
      tgt.forearmL.x  = -0.06;
      tgt.shoulderR.z = 0.10; // comfortable ear breathing room at rest
      tgt.shoulderR.y = -0.06;
      tgt.upperArmR.z = 0.12;
      tgt.upperArmR.x = -b * 0.03;

      tgt.tail1.y = Math.sin(t * 2.0) * 0.16;
      tgt.tail2.y = Math.sin(t * 2.0 - 0.7) * 0.26;
      tgt.tail1.x = b * 0.04;
    }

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
      rig.position.y = Math.max(0, curHipsY);
    }
  }

  return { group, animate, setCarrying, isGlb: true, getBones: () => bones, getPickaxe: () => pickaxe, getGoldBag: () => goldBag, getBackSocket: () => backSocket };
}
