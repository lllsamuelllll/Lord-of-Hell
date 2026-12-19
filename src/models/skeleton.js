import * as THREE from '../../vendor/three.module.min.js';

/**
 * Lord of Hell — Skeleton, the scrappy Level 1 melee starter.
 * Model space: metres/world units, Y up, +Z forward, soles at Y=0.
 * Anatomical right is -X (the viewer's left when looking at the face).
 *
 * const unit = createModel(1);
 * scene.add(unit.group);
 * unit.animate('walk', elapsedSeconds, deltaSeconds);
 *
 * Idle, walk and attack loop without moving the engine-owned root transform.
 * Attack restarts on entry and loops every 1.05 seconds while held in attack.
 * Optional cleanup: unit.group.userData.dispose() when removing the unit.
 * No image downloads, lights, animation mixer, loader, or engine changes.
 */

const PI = Math.PI;
const ATTACK_DURATION = 1.05;
const BODY_Y = 0.56;
const HIP_Y = 0.515;
const ANKLE_Y = 0.10;
const THIGH = 0.205;
const SHIN = 0.225;
let shared = null;

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

function texture(kind, seed) {
  const size = 128, pixels = new Uint8Array(size * size * 4);
  let rng = seed >>> 0;
  const noise = () => {
    rng ^= rng << 13; rng ^= rng >>> 17; rng ^= rng << 5;
    return (rng >>> 0) / 4294967296;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n = noise(), fine = (n - 0.5) * 12;
    const cloud = Math.sin(x * .093 + Math.sin(y * .08)) * Math.cos(y * .11);
    let r, g, b;
    if (kind === 'bone') {
      const stain = Math.max(0, cloud) * 16;
      r = 207 + fine - stain; g = 194 + fine - stain; b = 160 + fine - stain * 1.1;
      if (n > .993) { r -= 22; g -= 22; b -= 19; }
    } else if (kind === 'wood') {
      const grain = Math.sin(x * 1.7 + Math.sin(y * .075) * 1.6) * 4;
      const plank = Math.floor(x / 32), seam = x % 32 < 2 ? 19 : 0;
      const knot = Math.sin(Math.hypot((x - 83) * .7, (y - 52) * 1.5) * .43) * 3;
      r = 91 + fine + grain + knot + plank * 3 - seam;
      g = 57 + fine * .6 + grain + plank * 2 - seam;
      b = 33 + fine * .4 + grain * .6 - seam * .7;
    } else if (kind === 'rust') {
      const bare = cloud + (n - .5) * .75 < -.28;
      r = bare ? 111 + fine : 133 + fine + cloud * 20;
      g = bare ? 104 + fine : 75 + fine + cloud * 9;
      b = bare ? 86 + fine : 39 + fine * .6;
    } else {
      const pits = n > .963 ? -22 : 0;
      r = 79 + fine + pits; g = 77 + fine + pits; b = 72 + fine + pits;
      if (cloud > .65) { r += 14; g -= 4; b -= 12; }
    }
    const i = (y * size + x) * 4;
    pixels[i] = clamp(r, 0, 255); pixels[i + 1] = clamp(g, 0, 255);
    pixels[i + 2] = clamp(b, 0, 255); pixels[i + 3] = 255;
  }
  let tex;
  try {
    const canvas = typeof document !== 'undefined' && document.createElement
      ? document.createElement('canvas')
      : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : null;
    if (canvas) {
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const image = ctx.createImageData(size, size);
        image.data.set(pixels); ctx.putImageData(image, 0, 0);
        tex = new THREE.CanvasTexture(canvas);
      }
    }
  } catch (_) { /* DataTexture also permits headless/SSR construction. */ }
  if (!tex) tex = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  tex.name = `Skeleton.${kind}`;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  if ('colorSpace' in tex && THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
  else if ('encoding' in tex && THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
  tex.needsUpdate = true;
  return tex;
}

function acquireMaterials() {
  if (!shared) {
    const maps = {
      bone: texture('bone', 0x51e1e701), wood: texture('wood', 0x51e1e702),
      rust: texture('rust', 0x51e1e703), iron: texture('iron', 0x51e1e704)
    };
    const make = (name, options) => {
      const mat = new THREE.MeshStandardMaterial({ flatShading: true, ...options });
      mat.name = `Skeleton.${name}`; return mat;
    };
    const mats = {
      bone: make('Bone', { map: maps.bone, roughness: .91, metalness: 0, bumpMap: maps.bone, bumpScale: .004 }),
      wood: make('ShieldWood', { map: maps.wood, roughness: .94, metalness: 0, bumpMap: maps.wood, bumpScale: .006 }),
      rust: make('Rust', { map: maps.rust, roughness: .86, metalness: .45 }),
      iron: make('Iron', { map: maps.iron, color: 0xb7b1a5, roughness: .74, metalness: .68 }),
      brass: make('Brass', { color: 0x9b783b, roughness: .57, metalness: .66 }),
      leather: make('Leather', { color: 0x483025, roughness: .97, metalness: 0 }),
      tunic: make('OpaqueTunic', { color: 0x282329, roughness: 1, metalness: 0 }),
      socket: make('SocketShadow', { color: 0x100f12, roughness: 1, metalness: 0 }),
      cape: make('WornCape', { color: 0x48222c, roughness: 1, metalness: 0 })
    };
    shared = { maps, mats, users: 0 };
  }
  shared.users++;
  return shared;
}

function polygon(points) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
  shape.closePath(); return shape;
}

function normalizedUVs(geometry) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox, p = geometry.attributes.position, n = geometry.attributes.normal;
  const sx = Math.max(1e-6, box.max.x - box.min.x);
  const sy = Math.max(1e-6, box.max.y - box.min.y);
  const sz = Math.max(1e-6, box.max.z - box.min.z), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (az >= ax && az >= ay) {
      uv[i * 2] = (p.getX(i) - box.min.x) / sx; uv[i * 2 + 1] = (p.getY(i) - box.min.y) / sy;
    } else if (ax >= ay) {
      uv[i * 2] = (p.getZ(i) - box.min.z) / sz; uv[i * 2 + 1] = (p.getY(i) - box.min.y) / sy;
    } else {
      uv[i * 2] = (p.getX(i) - box.min.x) / sx; uv[i * 2 + 1] = (p.getZ(i) - box.min.z) / sz;
    }
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

export function createModel(tier = 1) {
  tier = typeof tier === 'number' && Number.isFinite(tier) ? clamp(Math.floor(tier), 1, 5) : 1;
  const assets = acquireMaterials(), m = assets.mats;
  const geometries = new Set(), geometryCache = new Map();
  const own = g => { geometries.add(g); return g; };
  const group = new THREE.Group();
  group.name = `Skeleton.Tier${tier}`; group.castShadow = group.receiveShadow = true;
  const parts = { root: group };
  function pivot(parent, name, x = 0, y = 0, z = 0) {
    const p = new THREE.Group(); p.name = `Skeleton.${name}`; p.position.set(x, y, z); parent.add(p); return p;
  }
  function extrude(shape, depth, bevel = .006) {
    const g = own(new THREE.ExtrudeGeometry(shape, {
      depth, steps: 1, bevelEnabled: bevel > 0, bevelThickness: bevel,
      bevelSize: bevel, bevelSegments: 1, curveSegments: 1
    }));
    g.translate(0, 0, -depth / 2); return normalizedUVs(g);
  }
  function box(w, h, d, bevel = .006) {
    const key = ['box', w, h, d, bevel].join('/');
    if (!geometryCache.has(key)) {
      const b = Math.min(bevel, w * .22, h * .22, d * .22);
      const shape = polygon([[-w / 2 + b, -h / 2 + b], [w / 2 - b, -h / 2 + b], [w / 2 - b, h / 2 - b], [-w / 2 + b, h / 2 - b]]);
      geometryCache.set(key, b ? extrude(shape, d - b * 2, b) : own(new THREE.BoxGeometry(w, h, d)));
    }
    return geometryCache.get(key);
  }
  function cylinder(top, bottom, height, sides = 6) {
    const key = ['cylinder', top, bottom, height, sides].join('/');
    if (!geometryCache.has(key)) geometryCache.set(key, own(new THREE.CylinderGeometry(top, bottom, height, sides, 1)));
    return geometryCache.get(key);
  }
  function joint(radius) {
    const key = `joint/${radius}`;
    if (!geometryCache.has(key)) geometryCache.set(key, own(new THREE.SphereGeometry(radius, 6, 4)));
    return geometryCache.get(key);
  }
  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const obj = new THREE.Mesh(geometry, material); obj.position.set(x, y, z);
    obj.castShadow = obj.receiveShadow = true; parent.add(obj); return obj;
  }
  function bone(parent, a, b, radius = .026) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
    const obj = mesh(parent, cylinder(radius * .84, radius, delta.length()), m.bone);
    obj.position.copy(start.add(end).multiplyScalar(.5));
    obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()); return obj;
  }

  // Merge only fixed meshes that share one immediate rig parent and material.
  // Head, jaw, hands, shoulders, elbows, knees and equipment remain articulated.
  function batch(parent) {
    const buckets = new Map();
    for (const child of parent.children) if (child.isMesh && !Array.isArray(child.material)) {
      if (!buckets.has(child.material)) buckets.set(child.material, []);
      buckets.get(child.material).push(child);
    }
    for (const [material, children] of buckets) if (children.length > 1) {
      const arrays = { position: [], normal: [], uv: [] };
      for (const child of children) {
        child.updateMatrix();
        const temp = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
        temp.applyMatrix4(child.matrix);
        for (const key of Object.keys(arrays)) arrays[key].push(temp.attributes[key].array);
        temp.dispose();
      }
      const geometry = own(new THREE.BufferGeometry());
      for (const key of Object.keys(arrays)) {
        const chunks = arrays[key], count = chunks.reduce((sum, a) => sum + a.length, 0), data = new Float32Array(count);
        let at = 0; for (const chunk of chunks) { data.set(chunk, at); at += chunk.length; }
        geometry.setAttribute(key, new THREE.BufferAttribute(data, key === 'uv' ? 2 : 3));
      }
      geometry.computeBoundingBox(); geometry.computeBoundingSphere();
      const combined = mesh(parent, geometry, material); combined.name = `${parent.name}.${material.name.split('.').pop()}`;
      for (const child of children) parent.remove(child);
    }
    for (const child of parent.children) if (child.isGroup) batch(child);
  }

  const body = parts.body = parts.torso = pivot(group, 'Body', 0, BODY_Y, 0);
  const core = polygon([[-.112, .005], [.112, .005], [.153, .315], [.115, .379], [-.115, .379], [-.153, .315]]);
  mesh(body, extrude(core, .188, .009), m.tunic);
  // This solid skirt overlaps the chest and belt; rib gaps never show through.
  const skirt = polygon([[-.105, .016], [.105, .016], [.144, -.127], [.087, -.139], [.057, -.112], [.010, -.151], [-.035, -.12], [-.09, -.143], [-.144, -.123]]);
  mesh(body, extrude(skirt, .188, .006), m.tunic, 0, 0, -.002);
  bone(body, [0, .366, .013], [0, .444, .013], .029);
  bone(body, [0, .366, .055], [-.139, .335, .052], .021);
  bone(body, [0, .366, .055], [.139, .335, .052], .021);
  const rib = polygon([[-.126, .022], [-.074, .009], [-.026, -.003], [.026, -.003], [.074, .009], [.126, .022], [.122, -.003], [.071, -.020], [.025, -.029], [-.025, -.029], [-.071, -.020], [-.122, -.003]]);
  const ribGeometry = extrude(rib, .020, .0035);
  for (let row = 0; row < 3; row++) {
    const ribMesh = mesh(body, ribGeometry, m.bone, 0, .287 - row * .061, .119);
    ribMesh.scale.x = 1 - row * .075;
  }
  mesh(body, box(.031, .185, .028, .004), m.bone, 0, .227, .137);
  mesh(body, box(.263, .053, .215, .006), m.leather, 0, -.014, .002);
  mesh(body, box(.077, .063, .023, .005), m.brass, 0, -.014, .123);
  mesh(body, box(.047, .034, .009, .002), m.socket, 0, -.014, .138);
  mesh(body, box(.009, .040, .012, .0015), m.brass, .003, -.014, .145);

  // Substantial cranium, genuinely recessed socket openings, separate jaw.
  const head = parts.head = pivot(body, 'Head', 0, .440, .005);
  const skull = parts.skull = pivot(head, 'Skull');
  mesh(skull, box(.335, .275, .228, .022), m.bone, 0, .198, -.034);
  const mask = polygon([[-.125, .086], [.125, .086], [.160, .139], [.169, .287], [.129, .340], [-.129, .340], [-.169, .287], [-.160, .139]]);
  for (const x of [-.085, .085]) {
    const hole = new THREE.Path();
    hole.moveTo(x - .051, .152); hole.lineTo(x - .051, .257); hole.lineTo(x + .051, .257); hole.lineTo(x + .051, .152); hole.closePath();
    mask.holes.push(hole);
    mesh(skull, box(.108, .112, .008, 0), m.socket, x, .2045, .081);
  }
  const nose = new THREE.Path(); nose.moveTo(-.018, .121); nose.lineTo(0, .157); nose.lineTo(.018, .121); nose.closePath(); mask.holes.push(nose);
  mesh(skull, box(.043, .046, .008, 0), m.socket, 0, .139, .082);
  mesh(skull, extrude(mask, .038, .010), m.bone, 0, 0, .112);
  for (const side of [-1, 1]) {
    const brow = mesh(skull, box(.113, .019, .025, .004), m.bone, side * .085, .269, .144);
    brow.rotation.z = side * -.075;
  }
  mesh(skull, box(.196, .058, .018, .003), m.socket, 0, .062, .090);
  const teeth = polygon([[-.106,.113],[.106,.113],[.106,.071],[.074,.071],[.074,.086],[.056,.086],[.056,.060],[.024,.060],[.024,.083],[.009,.083],[.009,.058],[-.020,.058],[-.020,.083],[-.038,.083],[-.038,.064],[-.069,.064],[-.069,.085],[-.083,.085],[-.083,.071],[-.106,.071]]);
  mesh(skull, extrude(teeth, .023, .002), m.bone, 0, 0, .125);
  const jaw = parts.jaw = pivot(head, 'Jaw', 0, .070, -.018);
  mesh(jaw, box(.211, .046, .105, .007), m.bone, 0, -.045, .102);
  const eyes = parts.eyes = pivot(skull, 'AmberEyes');
  const eyeMaterial = new THREE.MeshStandardMaterial({
    name: 'Skeleton.AmberGlow', color: 0xffbc3d, emissive: 0xff980c, emissiveIntensity: 1.5,
    roughness: .45, metalness: 0, toneMapped: false, flatShading: true
  });
  const eyeCore = new THREE.MeshBasicMaterial({ name: 'Skeleton.AmberCore', color: 0xffedb3, toneMapped: false });
  for (const x of [-.085, .085]) {
    mesh(eyes, box(.040, .050, .011, .003), eyeMaterial, x, .205, .100);
    mesh(eyes, box(.011, .032, .004, .001), eyeCore, x - .003, .209, .108);
  }

  // Arms are deliberately held away from the tunic. The shield's inner rim
  // rests beyond the chest silhouette instead of intersecting the ribcage.
  function arm(side, name) {
    const shoulder = pivot(body, `${name}Shoulder`, side * .215, .351, 0);
    mesh(shoulder, joint(.041), m.bone);
    bone(shoulder, [0,-.015,0], [0,-.198,0], .026);
    mesh(shoulder, box(.086,.046,.088,.009), m.leather, side * .012, -.003, -.008);
    const elbow = pivot(shoulder, `${name}Elbow`, 0, -.205, 0);
    mesh(elbow, joint(.031), m.bone);
    bone(elbow, [-.014,-.020,0], [-.013,-.177,.003], .013);
    bone(elbow, [.014,-.020,0], [.013,-.177,.003], .013);
    const hand = pivot(elbow, `${name}Hand`, 0, -.187, .003);
    mesh(hand, box(.061,.054,.059,.008), m.bone, 0, -.014, .003);
    if (tier >= 2) mesh(elbow, box(.070,.044,.071,.006), m.leather, 0, -.147, .001);
    if (tier >= 3) mesh(shoulder, cylinder(.047,.059,.037), m.iron, side * .012, .010, -.006);
    if (tier >= 4) mesh(shoulder, cylinder(.051,.057,.010), m.brass, side * .012, .029, -.006);
    return { shoulder, elbow, hand };
  }
  const right = arm(-1, 'Right'), left = arm(1, 'Left');
  Object.assign(parts, { rightArm:right.shoulder, leftArm:left.shoulder, rightForearm:right.elbow,
    leftForearm:left.elbow, rightHand:right.hand, leftHand:left.hand });
  const sword = parts.sword = parts.weapon = pivot(right.hand, 'Shortblade', 0, -.006, .014);
  mesh(sword, cylinder(.017,.019,.102), m.leather, 0, -.004, 0);
  mesh(sword, box(tier >= 4 ? .155 : .133, .029, .044, .006), m.brass, 0, .052, 0);
  mesh(sword, joint(.025), m.iron, 0, -.066, 0);
  const blade = polygon([[-.038,.072],[.039,.072],[.031,.300],[.006,.391],[-.006,.398],[-.034,.307]]);
  mesh(sword, extrude(blade, .014, .004), [m.rust,m.iron]);

  const shield = parts.shield = pivot(left.elbow, 'KiteShield', .091, -.061, .079);
  const shieldShape = polygon([[-.145,.213],[.145,.213],[.160,.135],[.138,-.104],[0,-.258],[-.138,-.104],[-.160,.135]]);
  mesh(shield, extrude(shieldShape,.040,.008), m.iron);
  const wood = mesh(shield, extrude(shieldShape,.017,.003), m.wood, 0, 0, .037);
  wood.scale.set(.86,.90,1);
  for (const y of [-.072,.090]) mesh(shield, box(.205,.025,.019,.003), m.leather, 0, y, -.034);
  mesh(shield, cylinder(.015,.015,.095), m.leather, 0, .010, -.048);
  if (tier >= 2) for (const x of [-.129,.129]) mesh(shield, joint(.010), m.brass, x, .171, .039);
  if (tier >= 4) { const boss = mesh(shield, box(.052,.052,.016,.005),m.brass,0,-.010,.058);boss.rotation.z=PI/4; }
  if (tier >= 5) {
    mesh(skull, box(.295,.020,.020,.003),m.brass,0,.305,.139);
    const cape = polygon([[-.128,.325],[.128,.325],[.148,.043],[.090,.023],[.052,.047],[0,.009],[-.045,.041],[-.112,.020],[-.148,.044]]);
    mesh(body, extrude(cape,.018,.003),m.cape,0,0,-.126);
  }

  const footShape = polygon([[-.055,-.055],[.055,-.055],[.064,.086],[.043,.116],[.024,.116],[.024,.096],[.014,.096],[.014,.123],[-.014,.123],[-.014,.096],[-.024,.096],[-.024,.116],[-.043,.116],[-.064,.086]]);
  const footGeometry = extrude(footShape,.050,.004);
  // Rotation turns the XY sole outline into XZ; centering the extrusion makes
  // its underside exactly -0.029 relative to the foot mesh's origin.
  function leg(side, name) {
    const hip = pivot(group, `${name}Hip`, side * .101, HIP_Y, 0);
    bone(hip, [0,-.012,0], [0,-THIGH+.010,0], .030);
    const knee = pivot(hip, `${name}Knee`, 0, -THIGH, 0);
    mesh(knee, joint(.035),m.bone,0,0,.006);
    bone(knee, [0,-.014,0], [0,-SHIN+.013,0], .027);
    bone(knee, [side*.026,-.025,-.004], [side*.020,-SHIN+.027,-.003], .011);
    const ankle = pivot(knee, `${name}Ankle`, 0, -SHIN, 0);
    mesh(ankle,cylinder(.026,.028,.044),m.bone,0,-.023,0);
    const sole = mesh(ankle,footGeometry,m.bone,0,-ANKLE_Y+.029,.012);sole.rotation.x=PI/2;
    return {hip,knee,ankle};
  }
  const legR=leg(-1,'Right'),legL=leg(1,'Left');
  Object.assign(parts,{rightLeg:legR.hip,leftLeg:legL.hip,rightKnee:legR.knee,leftKnee:legL.knee,
    rightFoot:legR.ankle,leftFoot:legL.ankle});

  batch(group);
  const used = new Set(); group.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;used.add(o.geometry);}});
  for(const g of geometries)if(!used.has(g)){g.dispose();geometries.delete(g);}
  geometryCache.clear();

  function placeLeg(rig, lift, stride, bob, step) {
    const ankleY=ANKLE_Y+lift,dz=stride-step,reach=THIGH+SHIN-1e-7;
    const dy=Math.min(HIP_Y+bob-ankleY,Math.sqrt(Math.max(.001,reach*reach-dz*dz)));
    rig.hip.position.set(rig.hip.position.x,ankleY+dy,step);
    const d=clamp(Math.hypot(dy,dz),Math.abs(THIGH-SHIN)+1e-7,reach);
    const a=Math.atan2(-dz,dy)-Math.acos(clamp((THIGH*THIGH+d*d-SHIN*SHIN)/(2*THIGH*d),-1,1));
    const k=PI-Math.acos(clamp((THIGH*THIGH+SHIN*SHIN-d*d)/(2*THIGH*SHIN),-1,1));
    rig.hip.rotation.x=a;rig.knee.rotation.x=k;rig.ankle.rotation.x=-a-k;
  }
  const rest={bob:0,step:0,twist:0,lean:0,roll:0,head:0,headTilt:0,jaw:0,
    rPitch:-.10,rYaw:0,rSpread:-.19,rElbow:-.09,lPitch:-.16,lSpread:.24,lElbow:-.10,
    blade:2.02,shield:-.17,liftL:0,liftR:0,strideL:0,strideR:0};
  const pose={...rest},target={...rest},keys=Object.keys(rest);
  let stateName='idle',epoch=0,lastTime=0,fallbackTime=0,first=true,disposed=false;
  function animate(state='idle',t,dt) {
    if(disposed)return;
    const validDt=typeof dt==='number'&&Number.isFinite(dt)&&dt>=0;
    const time=typeof t==='number'&&Number.isFinite(t)?t:(fallbackTime+(validDt?dt:1/60));fallbackTime=time;
    const next=state==='attack'||state==='walk'?state:'idle';
    if(first||next!==stateName||time<lastTime){epoch=time;stateName=next;}
    const delta=validDt?dt:Math.max(0,time-lastTime);
    const blend=first||delta<=0?1:1-Math.exp(-14*Math.min(delta,.1));
    for(const k of keys)target[k]=rest[k];
    if(next==='idle'){
      target.bob=Math.sin(time*1.6)*.0025;target.roll=Math.sin(time*.83)*.009;
      target.head=Math.sin(time*.55)*.045;target.rPitch+=Math.sin(time*1.4)*.025;
      target.jaw=.012+.010*Math.sin(time*1.1);
    }else if(next==='walk'){
      const phase=time*7.3,wave=Math.sin(phase);
      target.bob=-.008*(1-Math.cos(phase*2));target.roll=wave*.025;
      target.twist=wave*.035;target.head=-wave*.025;
      target.liftL=Math.max(0,wave)*.066;target.liftR=Math.max(0,-wave)*.066;
      target.strideL=wave*.080;target.strideR=-wave*.080;
      target.rPitch=-.10-wave*.30;target.rElbow=-.12-Math.max(0,wave)*.14;
      target.lPitch=-.16+wave*.17;target.blade=2.02+wave*.12;
    }else{
      const u=((time-epoch)%ATTACK_DURATION+ATTACK_DURATION)%ATTACK_DURATION/ATTACK_DURATION;
      const recover=1-smooth((u-.59)/.41),wind=smooth(u/.28)*recover,hit=smooth((u-.28)/.14)*recover;
      target.bob=-.020*wind+.012*hit;target.step=-.009*wind+.034*hit;
      target.twist=-.24*wind+.46*hit;target.lean=.085*hit;
      target.head=-target.twist*.35;target.headTilt=-.045*wind;
      target.rPitch=-.10+1.92*wind-2.56*hit;target.rElbow=-.09-.53*wind+.76*hit;
      target.rYaw=-.20*wind+.37*hit;target.rSpread=-.19-.19*wind+.08*hit;
      target.blade=2.02-2.67*wind+2.84*hit;
      target.lPitch=-.16-.36*wind+.17*hit;target.lElbow=-.10-.15*wind;
      target.lSpread=.24+.035*wind;target.shield=-.17+.13*wind;
      target.jaw=.012+.11*hit;
    }
    for(const k of keys)pose[k]+=(target[k]-pose[k])*blend;
    body.position.set(0,BODY_Y+pose.bob,pose.step);body.rotation.set(pose.lean,pose.twist,pose.roll,'YXZ');
    head.rotation.set(pose.headTilt,pose.head,0,'YXZ');jaw.rotation.x=pose.jaw;
    right.shoulder.rotation.set(pose.rPitch,pose.rYaw,pose.rSpread,'YXZ');right.elbow.rotation.x=pose.rElbow;
    left.shoulder.rotation.set(pose.lPitch,0,pose.lSpread,'YXZ');left.elbow.rotation.x=pose.lElbow;
    sword.rotation.x=pose.blade-pose.rPitch-pose.rElbow;shield.rotation.y=pose.shield;
    // Remove any overlap between smoothed swing phases: at least one sole is
    // always on the floor, including walk -> attack / idle transitions.
    const support=Math.min(pose.liftL,pose.liftR);
    placeLeg(legL,Math.max(0,pose.liftL-support),pose.strideL,pose.bob,pose.step);
    placeLeg(legR,Math.max(0,pose.liftR-support),pose.strideR,pose.bob,pose.step);
    eyeMaterial.emissiveIntensity=1.55+.14*Math.sin(time*3.1);
    first=false;lastTime=time;
  }
  animate('idle',0,0);
  group.userData.tier=tier;group.userData.forward='+Z';group.userData.height=1.35;
  group.userData.attackDuration=ATTACK_DURATION;
  group.userData.dispose=()=>{
    if(disposed)return;disposed=true;
    for(const g of geometries)g.dispose();geometries.clear();eyeMaterial.dispose();eyeCore.dispose();
    assets.users--;
    if(assets.users===0){for(const mat of Object.values(assets.mats))mat.dispose();for(const map of Object.values(assets.maps))map.dispose();if(shared===assets)shared=null;}
  };
  return {name:'Skeleton',role:'Lv 1 Melee Starter',group,parts,animate};
}
