import * as THREE from '../vendor/three.module.min.js';

export const TILE_SIZE = 1.6;
export const GRID_SIZE = 7; // 7x7 dungeon room

// Solid pillar grid coordinates (centered at 0,0)
export const PILLAR_COORDS = [
  { gx: -2, gz: -1 },
  { gx:  2, gz: -1 },
];

export function gridToWorld(gx, gz) {
  return { x: gx * TILE_SIZE, z: gz * TILE_SIZE };
}


// Hand-painted stone surface: mottled slabs, pits and cracks -> diffuse + normal + roughness.
function makeStoneSurface() {
  const S = 256;
  let seed = 4242;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const h = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) h[i] = 0.5 + (rnd() - 0.5) * 0.06;
  const blot = [];
  for (let n = 0; n < 60; n++) blot.push([rnd() * S, rnd() * S, 8 + rnd() * 30, (rnd() - 0.5) * 0.25]);
  for (const [cx, cy, rad, amp] of blot) {
    for (let y = Math.floor(cy - rad); y < cy + rad; y++) for (let x = Math.floor(cx - rad); x < cx + rad; x++) {
      const d = Math.hypot(x - cx, y - cy) / rad; if (d > 1) continue;
      h[((y + S) % S) * S + ((x + S) % S)] += amp * (1 - d) * (1 - d);
    }
  }
  for (let n = 0; n < 160; n++) {
    const cx = rnd() * S, cy = rnd() * S, rad = 1 + rnd() * 3;
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
      const d = Math.hypot(x - cx, y - cy) / rad; if (d > 1) continue;
      h[((y + S) % S) * S + ((x + S) % S)] -= 0.2 * (1 - d);
    }
  }
  for (let n = 0; n < 10; n++) {
    let x = rnd() * S, y = rnd() * S, a = rnd() * 6.28;
    for (let k = 0; k < 50; k++) {
      a += (rnd() - 0.5) * 0.6; x += Math.cos(a) * 1.5; y += Math.sin(a) * 1.5;
      h[((Math.round(y) + S) % S) * S + ((Math.round(x) + S) % S)] -= 0.25;
    }
  }
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const dc = mk(), rc = mk(), nc = mk();
  const di = dc.getContext('2d').createImageData(S, S), ri = rc.getContext('2d').createImageData(S, S), ni = nc.getContext('2d').createImageData(S, S);
  const H = (x, y) => h[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, o = i * 4;
    const v = Math.max(0, Math.min(1, 0.86 + (h[i] - 0.5) * 0.9));
    di.data[o] = di.data[o + 1] = di.data[o + 2] = Math.round(v * 255); di.data[o + 3] = 255;
    const rv = Math.round(Math.max(0, Math.min(1, 0.9 - (h[i] - 0.5) * 0.3)) * 255);
    ri.data[o] = ri.data[o + 1] = ri.data[o + 2] = rv; ri.data[o + 3] = 255;
    const dx = (H(x + 1, y) - H(x - 1, y)) * 2.2, dy = (H(x, y + 1) - H(x, y - 1)) * 2.2;
    const len = Math.hypot(dx, dy, 1);
    ni.data[o] = Math.round((-dx / len * 0.5 + 0.5) * 255);
    ni.data[o + 1] = Math.round((dy / len * 0.5 + 0.5) * 255);
    ni.data[o + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
    ni.data[o + 3] = 255;
  }
  dc.getContext('2d').putImageData(di, 0, 0); rc.getContext('2d').putImageData(ri, 0, 0); nc.getContext('2d').putImageData(ni, 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; };
  return { map: tex(dc, true), roughnessMap: tex(rc, false), normalMap: tex(nc, false) };
}

export function buildDungeonRoom() {
  const group = new THREE.Group();
  const half = Math.floor(GRID_SIZE / 2);

  // 1. Floor tiles — beveled dark slate slabs with subtle color variation & mortar seam
  const tileGeo = new THREE.BoxGeometry(TILE_SIZE - 0.07, 0.28, TILE_SIZE - 0.07);
  const subFloorGeo = new THREE.BoxGeometry(GRID_SIZE * TILE_SIZE + 0.8, 0.4, GRID_SIZE * TILE_SIZE + 0.8);
  const subFloorMat = new THREE.MeshStandardMaterial({ color: 0x16121b, roughness: 0.95, metalness: 0.05 });
  const subFloor = new THREE.Mesh(subFloorGeo, subFloorMat);
  subFloor.position.y = -0.26;
  subFloor.receiveShadow = true;
  group.add(subFloor);

  const stoneSurf = makeStoneSurface();
  const tileMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.08, map: stoneSurf.map, normalMap: stoneSurf.normalMap, roughnessMap: stoneSurf.roughnessMap, envMapIntensity: 0.35 });
  tileMat.normalScale = new THREE.Vector2(0.6, 0.6);
  const tileCount = GRID_SIZE * GRID_SIZE;
  const tileInst = new THREE.InstancedMesh(tileGeo, tileMat, tileCount);
  tileInst.receiveShadow = true;
  tileInst.castShadow = false;

  const dummy = new THREE.Object3D();
  const palette = [0x3b3544, 0x35303e, 0x413a4b, 0x322d3a, 0x3d3747];
  let idx = 0;
  for (let gx = -half; gx <= half; gx++) {
    for (let gz = -half; gz <= half; gz++) {
      const h = Math.abs(Math.sin(gx * 19.3 + gz * 41.7) * 43758.5453);
      const yOff = ((h % 1) - 0.5) * 0.025;
      dummy.position.set(gx * TILE_SIZE, -0.14 + yOff, gz * TILE_SIZE);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tileInst.setMatrixAt(idx, dummy.matrix);
      const c = new THREE.Color(palette[Math.floor((h * 10) % palette.length)]);
      // Subtle crimson carpet/rune accent on center tile
      if (gx === 0 && gz === 0) c.setHex(0x4b2b36);
      tileInst.setColorAt(idx, c);
      idx++;
    }
  }
  tileInst.instanceMatrix.needsUpdate = true;
  tileInst.instanceColor.needsUpdate = true;
  group.add(tileInst);

  // 2. Cutaway dungeon walls (North -Z and West -X so isometric camera always has clear sightlines)
  const wallBlockGeo = new THREE.BoxGeometry(0.76, 0.52, 0.76);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.06, map: stoneSurf.map, normalMap: stoneSurf.normalMap, roughnessMap: stoneSurf.roughnessMap, envMapIntensity: 0.3 });
  wallMat.normalScale = new THREE.Vector2(0.7, 0.7);
  const wallPositions = [];
  const wallPalette = [0x2a2433, 0x322b3d, 0x26202e, 0x383145];

  const edgeCoord = (half + 0.75) * TILE_SIZE;
  const span = GRID_SIZE * 2 + 2;
  for (let i = 0; i < span; i++) {
    const posAlong = -edgeCoord + i * 0.8 + 0.4;
    for (let row = 0; row < 4; row++) {
      const stagger = (row % 2) * 0.25;
      // North wall (-Z)
      wallPositions.push({ x: posAlong + stagger * 0.3, y: 0.26 + row * 0.54, z: -edgeCoord });
      // West wall (-X)
      if (i > 0) {
        wallPositions.push({ x: -edgeCoord, y: 0.26 + row * 0.54, z: posAlong + stagger * 0.3 });
      }
    }
  }

  const wallInst = new THREE.InstancedMesh(wallBlockGeo, wallMat, wallPositions.length);
  wallInst.castShadow = true;
  wallInst.receiveShadow = true;
  wallPositions.forEach((p, i) => {
    const h = Math.abs(Math.sin(i * 12.7 + p.y * 7.3) * 1000);
    dummy.position.set(p.x, p.y, p.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    wallInst.setMatrixAt(i, dummy.matrix);
    wallInst.setColorAt(i, new THREE.Color(wallPalette[Math.floor(h) % wallPalette.length]));
  });
  wallInst.instanceMatrix.needsUpdate = true;
  wallInst.instanceColor.needsUpdate = true;
  group.add(wallInst);

  // 3. Two solid Den Pillars (with carved stone plinth + capital + glowing rune band)
  const pillarBaseMat = new THREE.MeshStandardMaterial({ color: 0x3a3346, roughness: 0.85, metalness: 0.1 });
  const pillarShaftMat = new THREE.MeshStandardMaterial({ color: 0x2f2939, roughness: 0.88, metalness: 0.08 });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xff7a2f,
    emissive: 0xff5a1f,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });

  const pillarMeshes = [];
  for (const pc of PILLAR_COORDS) {
    const pGroup = new THREE.Group();
    const { x, z } = gridToWorld(pc.gx, pc.gz);
    pGroup.position.set(x, 0, z);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.34, 1.12), pillarBaseMat);
    plinth.position.y = 0.17;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    pGroup.add(plinth);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.2, 0.84), pillarShaftMat);
    shaft.position.y = 1.44;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pGroup.add(shaft);

    const band = new THREE.Mesh(new THREE.BoxGeometry(0.89, 0.14, 0.89), runeMat);
    band.position.y = 1.65;
    pGroup.add(band);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.3, 1.16), pillarBaseMat);
    cap.position.y = 2.65;
    cap.castShadow = true;
    cap.receiveShadow = true;
    pGroup.add(cap);

    group.add(pGroup);
    pillarMeshes.push({ x, z, radius: 0.68 });
  }

  // 4. Wall Torches with flickering warm point lights + ember flames
  const torches = [];
  const torchCoords = [
    { x: -2.4, y: 1.65, z: -edgeCoord + 0.5 },
    { x:  2.4, y: 1.65, z: -edgeCoord + 0.5 },
    { x: -edgeCoord + 0.5, y: 1.65, z: 1.8 },
  ];
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x26262d, roughness: 0.45, metalness: 0.85, envMapIntensity: 1.0 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffc64b,
    emissive: 0xff7b1c,
    emissiveIntensity: 2.8,
    roughness: 0.2,
  });

  for (const tc of torchCoords) {
    const tGroup = new THREE.Group();
    tGroup.position.set(tc.x, tc.y, tc.z);

    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), ironMat);
    tGroup.add(bracket);

    const flame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), flameMat);
    flame.position.y = 0.3;
    tGroup.add(flame);

    const light = new THREE.PointLight(0xff8c3a, 14, 13, 1.6);
    light.position.set(0, 0.42, 0);
    light.castShadow = false; // keep shadow maps fast on iPhone Safari; main key light casts shadows
    tGroup.add(light);

    group.add(tGroup);
    torches.push({ flame, light, baseIntensity: 14, phase: Math.random() * 10 });
  }

  // 5. Small gold pile prop in back-right corner
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c542, roughness: 0.26, metalness: 0.95, envMapIntensity: 1.5 });
  const coinGeo = new THREE.BoxGeometry(0.22, 0.08, 0.22);
  const goldGroup = new THREE.Group();
  goldGroup.position.set(3.2, 0.04, -3.2);
  const coinOffsets = [
    [0, 0, 0], [0.22, 0, 0.08], [-0.2, 0, 0.16], [0.06, 0, -0.22],
    [0.04, 0.08, 0.02], [-0.14, 0.08, 0.06], [0.14, 0.08, -0.1], [0, 0.16, 0],
  ];
  for (const [cx, cy, cz] of coinOffsets) {
    const c = new THREE.Mesh(coinGeo, goldMat);
    c.position.set(cx, cy, cz);
    c.rotation.y = (cx + cz) * 3;
    c.castShadow = true;
    c.receiveShadow = true;
    goldGroup.add(c);
  }
  group.add(goldGroup);

  return {
    group,
    pillars: pillarMeshes,
    torches,
    update(t) {
      for (const tr of torches) {
        const flick = Math.sin(t * 9.5 + tr.phase) * 1.4 + Math.sin(t * 17.3 + tr.phase) * 0.8;
        tr.light.intensity = tr.baseIntensity + flick;
        const sc = 0.92 + Math.sin(t * 14 + tr.phase) * 0.12;
        tr.flame.scale.set(sc, 0.9 + Math.cos(t * 11 + tr.phase) * 0.18, sc);
      }
    },
  };
}
