import * as THREE from '../vendor/three.module.min.js';
import { createChamferedBoxGeometry } from './voxel-kit.js?v=46';
import { createDenRoom, createHatcheryRoom, createTrainingRoom, createVaultRoom, createBuildScaffold } from './models/rooms.js?v=46';
import { M as LM, createDungeonHeart, createCreaturePortal, createLavaRock, createGoldVeinRock, createBrazier, createWallTorch, makeFlame } from './models/landmarks.js?v=46';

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
  const tileGeo = createChamferedBoxGeometry(1.0, 0.07); // beveled claimed tiles (scaled per instance)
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
  const palette = [0x3a3450, 0x342f49, 0x403a58, 0x312c44, 0x3c3653]; // claimed = polished dark purple-slate
  let idx = 0;
  for (let gx = -half; gx <= half; gx++) {
    for (let gz = -half; gz <= half; gz++) {
      const h = Math.abs(Math.sin(gx * 19.3 + gz * 41.7) * 43758.5453);
      const yOff = ((h % 1) - 0.5) * 0.025;
      dummy.position.set(gx * TILE_SIZE, -0.14 + yOff, gz * TILE_SIZE);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(TILE_SIZE - 0.07, 0.28, TILE_SIZE - 0.07);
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
  const wallBlockGeo = createChamferedBoxGeometry(1.0, 0.09);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.06, map: stoneSurf.map, normalMap: stoneSurf.normalMap, roughnessMap: stoneSurf.roughnessMap, envMapIntensity: 0.3 });
  wallMat.normalScale = new THREE.Vector2(0.7, 0.7);
  const wallPositions = [];
  const wallPalette = [0x2c2838, 0x353044, 0x26232f, 0x3b3550]; // dark slate-obsidian bricks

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
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.76, 0.52, 0.76);
    dummy.updateMatrix();
    wallInst.setMatrixAt(i, dummy.matrix);
    wallInst.setColorAt(i, new THREE.Color(wallPalette[Math.floor(h) % wallPalette.length]));
  });
  wallInst.instanceMatrix.needsUpdate = true;
  wallInst.instanceColor.needsUpdate = true;
  group.add(wallInst);

  // metallic trim caps along the top of both walls
  {
    const capGeo = createChamferedBoxGeometry(1.0, 0.12);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x4a4a58, roughness: 0.38, metalness: 0.7, envMapIntensity: 1.1 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc49a48, roughness: 0.3, metalness: 0.85, envMapIntensity: 1.4 });
    const topY = 0.26 + 3 * 0.54 + 0.26;
    const len = span * 0.8 + 0.1;
    const mk = (w, h, d, m, x, y, z) => { const c = new THREE.Mesh(capGeo, m); c.scale.set(w, h, d); c.position.set(x, y, z); c.castShadow = true; c.receiveShadow = true; group.add(c); };
    mk(len, 0.14, 0.92, capMat, 0, topY + 0.07, -edgeCoord);
    mk(len, 0.04, 0.95, brassMat, 0, topY + 0.16, -edgeCoord);
    mk(0.92, 0.14, len, capMat, -edgeCoord, topY + 0.07, 0);
    mk(0.95, 0.04, len, brassMat, -edgeCoord, topY + 0.16, 0);
  }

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

    const cup = new THREE.Mesh(createChamferedBoxGeometry(1.0, 0.1), ironMat);
    cup.scale.set(0.26, 0.14, 0.26);
    cup.position.y = 0.24;
    tGroup.add(cup);
    const flame = makeFlame(0.85);
    flame.position.y = 0.3;
    tGroup.add(flame);

    const light = new THREE.PointLight(0xff8c3a, 14, 13, 1.6);
    light.position.set(0, 0.42, 0);
    light.castShadow = false; // keep shadow maps fast on iPhone Safari; main key light casts shadows
    tGroup.add(light);

    group.add(tGroup);
    torches.push({ flame, light, baseIntensity: 14, phase: Math.random() * 10 });
  }

  // 5. (v14) old small gold pile replaced by the furnished Vault in the back-right corner

  // 6. Batch 2 (?v=46): upgraded dungeon landmarks & terrain in the room
  const animated = [];
  // Dungeon Heart — back-left corner
  const heart = createDungeonHeart();
  heart.group.position.set(-3.3, 0, -3.4);
  heart.group.scale.setScalar(0.82);
  group.add(heart.group);
  animated.push(heart.update);
  // Creature Portal — set into the north wall, right of centre
  const portal = createCreaturePortal();
  portal.group.position.set(3.4, 0, -edgeCoord + 0.62);
  portal.group.scale.setScalar(0.8);
  group.add(portal.group);
  animated.push(portal.update);
  // Undug volcanic lava-crack rock border along the open south & east edges
  const edgeOut = (half + 1.05) * TILE_SIZE;
  for (let i = -3; i <= 3; i++) {
    if (i === -1 || i === 2) continue;
    const a = createLavaRock(1.45); a.position.set(i * 1.6, -0.06, edgeOut); a.rotation.y = i * 0.7; group.add(a); animated.push(a.userData.update);
    const b = createLavaRock(1.45); b.position.set(edgeOut, -0.06, i * 1.6); b.rotation.y = i * 0.9 + 0.4; group.add(b); animated.push(b.userData.update);
  }
  // Gold-vein rock: front-left corner + east edge back
  const gv1 = createGoldVeinRock(1.5); gv1.position.set(-3 * 1.6, -0.06, edgeOut); gv1.rotation.y = 0.3; group.add(gv1);
  const gv2 = createGoldVeinRock(1.4); gv2.position.set(edgeOut, -0.06, -3 * 1.6 + 0.2); gv2.rotation.y = -0.5; group.add(gv2);
  // Floor braziers: front-left and right side
  for (const [bx, bz] of [[-0.2, 4.6], [-1.9, -4.45]]) {
    const b = createBrazier(0.9);
    b.group.position.set(bx, 0, bz);
    group.add(b.group);
    animated.push(b.update);
  }
  // Wall torch on the west wall (in addition to the existing torches)
  {
    const wt = createWallTorch(1.0);
    wt.position.set(-edgeCoord + 0.45, 1.35, -1.2);
    wt.rotation.y = Math.PI / 2;
    group.add(wt);
    animated.push(wt.userData.update);
  }

  // 7. Batch 3 (?v=46): furnished rooms in the corners + construction scaffold.
  // Kept along the edges so the centre floor stays clear for the 7 monsters.
  const obstacles = [];
  const placeRoom = (r, x, z, ry, sc, spots) => {
    r.group.position.set(x, 0, z);
    r.group.rotation.y = ry;
    r.group.scale.setScalar(sc);
    group.add(r.group);
    animated.push(r.update);
    for (const [ox, oz, rad] of spots) obstacles.push({ x: x + ox, z: z + oz, radius: rad });
  };
  placeRoom(createDenRoom(), -3.75, 2.55, Math.PI / 2, 0.8, [[0, -0.5, 1.35]]);          // west edge
  placeRoom(createHatcheryRoom(), 3.85, 1.3, -Math.PI / 2, 0.78, [[0, 0, 1.3]]);         // east edge
  placeRoom(createTrainingRoom(), 1.55, -3.95, 0, 0.78, [[-0.3, 0.1, 1.2]]);              // north edge
  placeRoom(createVaultRoom(), 4.0, -3.7, 0, 0.72, [[0, 0, 1.15]]);                      // back-right corner
  placeRoom(createBuildScaffold(), 3.95, 3.95, -Math.PI / 4, 0.85, [[0, 0, 0.75]]);       // front-right, under construction

  return {
    group,
    pillars: [...pillarMeshes, ...obstacles],
    torches,
    animated,
    update(t) {
      for (const u of animated) u(t);
      for (const tr of torches) {
        const flick = Math.sin(t * 9.5 + tr.phase) * 1.4 + Math.sin(t * 17.3 + tr.phase) * 0.8;
        tr.light.intensity = tr.baseIntensity + flick;
        tr.flame.userData.update(t + tr.phase);
      }
    },
  };
}
