// Lord of Hell — playable 3D renderer. Reuses the finalized sculpted models, landmarks and rooms.
import * as THREE from '../../vendor/three.module.min.js';
import { buildEnvironment } from '../environment.js?v=17';
import { bevelBox, sculptMat, SM } from '../sculpt-kit.js?v=17';
import { createChamferedBoxGeometry } from '../voxel-kit.js?v=17';
import { M as LM, createDungeonHeart, createCreaturePortal, createHeroPortal } from '../models/landmarks.js?v=17';
import { createBuildScaffold } from '../models/rooms.js?v=17';
import { glowSprite } from '../models/hero-common.js?v=17';
import { createModel as createNib } from '../models/nib.js?v=17';
import { createModel as createGoblin } from '../models/goblin.js?v=17';
import { createModel as createSkeleton } from '../models/skeleton.js?v=17';
import { createModel as createLizard } from '../models/cave-lizard.js?v=17';
import { createModel as createWisp } from '../models/wisp.js?v=17';
import { createModel as createWarlock } from '../models/warlock.js?v=17';
import { createModel as createGnasher } from '../models/gnasher.js?v=17';
import { createModel as createScout } from '../models/scout.js?v=17';
import { createModel as createKnight } from '../models/knight.js?v=17';
import { createModel as createMarshal } from '../models/marshal.js?v=17';
import { N, TILE, ROCK, GOLD, DUG, OWN, HEART, PORTAL, GATE, BEDROCK, KINDS, ROOM_NAME } from './sim.js?v=17';

const MAKERS = { nib: createNib, goblin: createGoblin, skeleton: createSkeleton, lizard: createLizard, wisp: createWisp, warlock: createWarlock, gnasher: createGnasher, scout: createScout, knight: createKnight, marshal: createMarshal };
const SCALE = { nib: 0.72, goblin: 0.78, skeleton: 0.8, lizard: 0.78, wisp: 0.7, warlock: 0.74, gnasher: 0.8, scout: 0.8, knight: 0.82, marshal: 0.8 };
const ROOM_FLOOR = { den: 0x4a2a3c, hatchery: 0x5a4a2e, train: 0x46404a, vault: 0x3a3650 };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const wx = (x) => (x - N / 2) * TILE;
const wz = (z) => (z - N / 2) * TILE;

export class Renderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    this.mobile = mobile;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e0a12);
    scene.fog = new THREE.FogExp2(0x0e0a12, 0.012);
    try { scene.environment = buildEnvironment(r); } catch (e) { console.warn('env', e); }

    this.cam = { yawIndex: 0, targetYaw: Math.PI / 4, yaw: Math.PI / 4, zoom: 1, targetZoom: 1, tx: wx(11.5), tz: wz(14.5), frustum: 15 };
    this.camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 140);
    this.look = new THREE.Vector3();

    scene.add(new THREE.HemisphereLight(0x7a6aa0, 0x2a1c22, 0.85));
    const key = new THREE.DirectionalLight(0xffdfb8, 1.9);
    key.position.set(10, 22, 12);
    key.castShadow = true;
    key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    key.shadow.camera.near = 2; key.shadow.camera.far = 70;
    key.shadow.camera.left = -26; key.shadow.camera.right = 26; key.shadow.camera.top = 26; key.shadow.camera.bottom = -26;
    key.shadow.bias = -0.0006;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x6f9cff, 1.1);
    rim.position.set(-12, 8, -10);
    scene.add(rim);

    this.terrainGroup = new THREE.Group(); scene.add(this.terrainGroup);
    this.propGroup = new THREE.Group(); scene.add(this.propGroup);
    this.unitGroup = new THREE.Group(); scene.add(this.unitGroup);
    this.fxGroup = new THREE.Group(); scene.add(this.fxGroup);
    this.terrainVersion = -1;
    this.views = new Map();
    this.fx = [];
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.overlay = document.getElementById('overlay');
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h);
    const aspect = w / h;
    const halfH = (this.cam.frustum / this.cam.zoom) * 0.5;
    const c = this.camera;
    c.left = -halfH * aspect; c.right = halfH * aspect; c.top = halfH; c.bottom = -halfH;
    c.updateProjectionMatrix();
  }
  updateCamera(dt) {
    const cs = this.cam;
    let dy = cs.targetYaw - cs.yaw;
    cs.yaw += dy * Math.min(1, dt * 7);
    cs.zoom += (cs.targetZoom - cs.zoom) * Math.min(1, dt * 7);
    this.resize();
    const dist = 40, elev = 0.72;
    this.look.set(cs.tx, 0.3, cs.tz);
    this.camera.position.set(cs.tx + Math.cos(cs.yaw) * Math.cos(elev) * dist, Math.sin(elev) * dist, cs.tz + Math.sin(cs.yaw) * Math.cos(elev) * dist);
    this.camera.lookAt(this.look);
  }
  rotate(dir) { this.cam.yawIndex = (this.cam.yawIndex + dir + 4) % 4; this.cam.targetYaw = Math.PI / 4 + this.cam.yawIndex * Math.PI / 2; }
  zoomBy(f) { this.cam.targetZoom = Math.max(0.45, Math.min(3.2, this.cam.targetZoom * f)); }
  panPixels(dx, dy) {
    // screen drag -> world pan on ground plane
    const h = window.innerHeight;
    const wpp = (this.cam.frustum / this.cam.zoom) / h;
    const yaw = this.cam.yaw;
    const right = new THREE.Vector3(Math.sin(yaw), 0, -Math.cos(yaw));
    const fwd = new THREE.Vector3(-Math.cos(yaw), 0, -Math.sin(yaw));
    const elevScale = 1 / Math.sin(0.72);
    this.cam.tx += (-dx * right.x + dy * fwd.x * elevScale) * wpp;
    this.cam.tz += (-dx * right.z + dy * fwd.z * elevScale) * wpp;
    const lim = (N / 2 + 2) * TILE;
    this.cam.tx = Math.max(-lim, Math.min(lim, this.cam.tx));
    this.cam.tz = Math.max(-lim, Math.min(lim, this.cam.tz));
  }
  screenToGround(px, py) {
    const ndc = new THREE.Vector2((px / window.innerWidth) * 2 - 1, -(py / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const p = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(this.groundPlane, p);
    return p;
  }
  pickTile(px, py) {
    // try elevated rock top first: cast and step down
    const ndc = new THREE.Vector2((px / window.innerWidth) * 2 - 1, -(py / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.terrainGroup.children, false);
    for (const h of hits) {
      if (h.instanceId === undefined) continue;
      const map = h.object.userData.tileOf;
      if (!map) continue;
      const i = map[h.instanceId];
      if (i !== undefined) return { x: i % N, z: Math.floor(i / N) };
    }
    const p = this.screenToGround(px, py);
    if (!p) return null;
    return { x: Math.floor(p.x / TILE + N / 2), z: Math.floor(p.z / TILE + N / 2) };
  }
  project(x, y, z) {
    const v = new THREE.Vector3(wx(x), y, wz(z)).project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
  }

  // ------------------------------------------------------------------ terrain
  rebuildTerrain(sim) {
    const g = this.terrainGroup;
    while (g.children.length) { const c = g.children.pop(); c.geometry?.dispose?.(); }
    const geo = createChamferedBoxGeometry(1, 0.06);
    const dummy = new THREE.Object3D();
    const buckets = { rock: [], goldrock: [], dug: [], own: [], bed: [], wall: [] };
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const i = z * N + x, t = sim.tiles[i];
      if (t === ROCK || t === BEDROCK) buckets.rock.push(i);
      else if (t === GOLD) buckets.goldrock.push(i);
      else if (t === DUG) buckets.dug.push(i);
      else buckets.own.push(i);
      if (t === ROCK || t === GOLD || t === BEDROCK) {
        // wall faces: rock adjacent to open
      }
    }
    const mk = (list, mat, fn) => {
      if (!list.length) return null;
      const m = new THREE.InstancedMesh(geo, mat, list.length);
      m.castShadow = true; m.receiveShadow = true;
      m.userData.tileOf = list;
      list.forEach((i, k) => { fn(i, dummy); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); });
      g.add(m);
      return m;
    };
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.04, flatShading: true });
    const rockPal = [0x3a2a2c, 0x33252a, 0x412f2e, 0x2e2226];
    const rock = mk(buckets.rock, rockMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      const hgt = sim.tiles[i] === BEDROCK ? 2.3 : 1.75 + hash(i) * 0.25;
      d.position.set(wx(x + 0.5), hgt / 2 - 0.05, wz(z + 0.5));
      d.rotation.set(0, 0, 0);
      d.scale.set(TILE - 0.04, hgt, TILE - 0.04);
    });
    if (rock) buckets.rock.forEach((i, k) => rock.setColorAt(k, new THREE.Color(sim.tiles[i] === BEDROCK ? 0x1c161c : rockPal[Math.floor(hash(i * 3.1) * rockPal.length)])));
    // craggy top chunks on rock
    const cragList = buckets.rock.filter((i) => sim.tiles[i] !== BEDROCK);
    if (cragList.length) {
      const cm = new THREE.InstancedMesh(geo, rockMat, cragList.length * 2);
      cm.castShadow = true; cm.receiveShadow = true;
      cm.userData.tileOf = [];
      cragList.forEach((i, k) => {
        const x = i % N, z = Math.floor(i / N);
        for (let c = 0; c < 2; c++) {
          const ox = (hash(i * 5 + c) - 0.5) * 0.8, oz = (hash(i * 7 + c * 3) - 0.5) * 0.8;
          dummy.position.set(wx(x + 0.5) + ox, 1.85 + hash(i + c) * 0.2, wz(z + 0.5) + oz);
          dummy.rotation.set(0, hash(i * 2 + c) * 1.2, 0);
          dummy.scale.set(0.62 + hash(i + c * 9) * 0.2, 0.5 + hash(i * 4 + c) * 0.25, 0.62);
          dummy.updateMatrix();
          cm.setMatrixAt(k * 2 + c, dummy.matrix);
          cm.setColorAt(k * 2 + c, new THREE.Color(c ? 0x4a3634 : 0x3c2c2e));
          cm.userData.tileOf[k * 2 + c] = i;
        }
      });
      dummy.rotation.set(0, 0, 0);
      g.add(cm);
    }
    // lava cracks between rock slabs (only on rock next to open ground for readability) + a few inside
    const crackIdx = [];
    for (const i of buckets.rock) {
      const x = i % N, z = Math.floor(i / N);
      if (sim.tiles[i] === BEDROCK) continue;
      if (hash(i * 1.7) < 0.35) crackIdx.push(i);
    }
    if (crackIdx.length) {
      const lavaMat = new THREE.MeshStandardMaterial({ color: 0xff6a1e, emissive: 0xff4a10, emissiveIntensity: 1.6, roughness: 0.5 });
      const lm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lavaMat, crackIdx.length);
      lm.userData.tileOf = crackIdx;
      crackIdx.forEach((i, k) => {
        const x = i % N, z = Math.floor(i / N);
        dummy.position.set(wx(x + 0.5), 1.74, wz(z + 0.5));
        dummy.rotation.set(0, hash(i) * 3, 0);
        dummy.scale.set(TILE * 0.9, 0.05, 0.11);
        dummy.updateMatrix();
        lm.setMatrixAt(k, dummy.matrix);
      });
      dummy.rotation.set(0, 0, 0);
      g.add(lm);
    }
    const gold = mk(buckets.goldrock, rockMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      d.position.set(wx(x + 0.5), 0.85, wz(z + 0.5)); d.rotation.set(0, 0, 0);
      d.scale.set(TILE - 0.04, 1.8, TILE - 0.04);
    });
    if (gold) buckets.goldrock.forEach((i, k) => gold.setColorAt(k, new THREE.Color(0x3a2c2a)));
    if (buckets.goldrock.length) {
      const gm = new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 0.85, roughness: 0.3, emissive: 0x6a4408, emissiveIntensity: 0.35, flatShading: true });
      const nug = new THREE.InstancedMesh(geo, gm, buckets.goldrock.length * 5);
      nug.castShadow = true;
      nug.userData.tileOf = [];
      buckets.goldrock.forEach((i, k) => {
        const x = i % N, z = Math.floor(i / N);
        for (let c = 0; c < 5; c++) {
          const side = c % 4;
          const a = side * Math.PI / 2;
          let px = wx(x + 0.5), pz = wz(z + 0.5), py = 0.9 + hash(i + c) * 0.5;
          if (c < 4) { px += Math.sin(a) * (TILE / 2 - 0.02); pz += Math.cos(a) * (TILE / 2 - 0.02); }
          else py = 1.95;
          dummy.position.set(px + (c === 4 ? (hash(i) - 0.5) * 0.4 : 0), py, pz);
          dummy.rotation.set(hash(i + c) * 0.8, hash(i * 3 + c) * 2, 0.2);
          dummy.scale.set(0.26, 0.22, 0.24);
          dummy.updateMatrix();
          nug.setMatrixAt(k * 5 + c, dummy.matrix);
          nug.userData.tileOf[k * 5 + c] = i;
        }
      });
      dummy.rotation.set(0, 0, 0);
      g.add(nug);
    }
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.05, flatShading: true });
    const dug = mk(buckets.dug, floorMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      d.position.set(wx(x + 0.5), -0.06, wz(z + 0.5)); d.rotation.set(0, 0, 0);
      d.scale.set(TILE - 0.03, 0.14, TILE - 0.03);
    });
    if (dug) buckets.dug.forEach((i, k) => dug.setColorAt(k, new THREE.Color([0x4a3a2c, 0x52402f, 0x43342a][Math.floor(hash(i * 2.3) * 3)])));
    const own = mk(buckets.own, floorMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      d.position.set(wx(x + 0.5), -0.04, wz(z + 0.5)); d.rotation.set(0, 0, 0);
      d.scale.set(TILE - 0.08, 0.16, TILE - 0.08);
    });
    if (own) buckets.own.forEach((i, k) => {
      const rm = sim.room[i] && sim.built[i] ? ROOM_FLOOR[sim.room[i]] : null;
      own.setColorAt(k, new THREE.Color(rm ?? [0x3d3550, 0x443b58, 0x38304a][Math.floor(hash(i * 1.9) * 3)]));
    });
    // base slab under everything
    const base = new THREE.Mesh(new THREE.BoxGeometry(N * TILE + 0.4, 0.6, N * TILE + 0.4), new THREE.MeshStandardMaterial({ color: 0x120d14, roughness: 1 }));
    base.position.y = -0.42; base.receiveShadow = true;
    g.add(base);
    this.terrainVersion = sim.version;
    this.rebuildProps(sim);
    this.rebuildHighlights(sim);
  }

  rebuildProps(sim) {
    const g = this.propGroup;
    while (g.children.length) g.children.pop();
    this.animated = [];
    this.dummyViews = [];
    const place = (obj, x, z, s = 1, ry = 0) => { obj.group.position.set(wx(x), 0.04, wz(z)); obj.group.scale.setScalar(s); obj.group.rotation.y = ry; g.add(obj.group); if (obj.update) this.animated.push(obj); return obj; };
    this.heartObj = place(createDungeonHeart(), sim.heart.x + 0.5, sim.heart.z + 0.5, 0.62);
    this.portalObj = place(createCreaturePortal(), sim.portal.x + 0.5, sim.portal.z + 0.5, 0.42);
    this.gateObj = place(createHeroPortal(), sim.gate.x + 0.5, sim.gate.z + 0.5, 0.42, Math.PI);

    for (let i = 0; i < N * N; i++) {
      const x = i % N, z = Math.floor(i / N);
      if (sim.room[i] && !sim.built[i]) {
        const s = createBuildScaffold();
        s.group.scale.setScalar(0.92);
        place(s, x + 0.5, z + 0.5);
      }
      if (sim.room[i] === 'den' && sim.built[i]) {
        if (sim.bedOwner[i] >= 0) g.add(this.makeBed(x, z, sim.bedOwner[i]));
      }
      if (sim.room[i] === 'vault' && sim.built[i]) g.add(this.makeGoldStack(x, z, sim));
      if (sim.goldPile[i] > 0) g.add(this.makePile(x, z));
      if (sim.room[i] === 'hatchery' && sim.built[i]) this.makeHatcheryTile(g, x, z, i);
    }
    // den hearth in the centre of a 3x3 den
    for (const grp of sim.roomGroups('den')) {
      if (grp.length >= 9) {
        const cx = grp.reduce((s, i) => s + i % N, 0) / grp.length, cz = grp.reduce((s, i) => s + Math.floor(i / N), 0) / grp.length;
        const mid = grp.find((i) => Math.abs(i % N - cx) < 0.6 && Math.abs(Math.floor(i / N) - cz) < 0.6);
        if (mid !== undefined && sim.bedOwner[mid] < 0) g.add(this.makeHearth(mid % N, Math.floor(mid / N)));
      }
    }
    for (const d of sim.dummies()) {
      const dv = this.makeDummy();
      dv.position.set(wx(d.x), 0.04, wz(d.z));
      g.add(dv);
      this.dummyViews.push(dv);
    }
    // torches on walls bordering owned floor
    let torchCount = 0;
    for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
      const t = sim.tiles[z * N + x];
      if (t !== OWN) continue;
      if ((x + z) % 3 !== 0 || torchCount > 26) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nt = sim.tiles[(z + dz) * N + x + dx];
        if (nt === ROCK || nt === GOLD) {
          const torch = this.makeTorch();
          torch.position.set(wx(x + 0.5 + dx * 0.46), 1.05, wz(z + 0.5 + dz * 0.46));
          g.add(torch); torchCount++;
          break;
        }
      }
    }
  }
  makeBed(x, z, owner) {
    const b = new THREE.Group();
    const wood = sculptMat(0x5a3a22, SM.WOOD || { roughness: 0.8 });
    const woodD = sculptMat(0x3e2616, { roughness: 0.85 });
    const put = (w, h, d, m, px, py, pz) => { const o = bevelBox(w, h, d, m, 0.02); o.position.set(px, py, pz); o.castShadow = true; b.add(o); };
    put(0.82, 0.16, 1.36, woodD, 0, 0.12, 0);
    put(0.86, 0.06, 1.4, wood, 0, 0.22, 0);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(0.1, sz < 0 ? 0.62 : 0.42, 0.1, wood, sx * 0.38, (sz < 0 ? 0.31 : 0.21) + 0.08, sz * 0.64);
    put(0.78, 0.34, 0.07, wood, 0, 0.44, -0.64);
    put(0.7, 0.1, 1.2, sculptMat(0xd8ccb4, { roughness: 0.9 }), 0, 0.3, 0);
    const purple = owner % 2 === 0;
    put(0.76, 0.12, 0.86, sculptMat(purple ? 0x5a3480 : 0x8a2230, { roughness: 0.88 }), 0, 0.38, 0.17);
    put(0.5, 0.12, 0.3, sculptMat(0xe6dcc6, { roughness: 0.9 }), 0, 0.41, -0.42);
    b.position.set(wx(x + 0.5), 0.04, wz(z + 0.5));
    return b;
  }
  makeHearth(x, z) {
    const h = new THREE.Group();
    const stone = sculptMat(0x4a4452, { roughness: 0.9 });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const s = bevelBox(0.24, 0.2, 0.2, stone, 0.03); s.position.set(Math.sin(a) * 0.34, 0.14, Math.cos(a) * 0.34); s.rotation.y = a; h.add(s); }
    const fl = glowSprite(0xff8a3a, 1.4, 0.7); fl.position.y = 0.4; h.add(fl);
    const core = bevelBox(0.3, 0.3, 0.3, new THREE.MeshStandardMaterial({ color: 0xff9a3a, emissive: 0xff6a1a, emissiveIntensity: 1.5 }), 0.05); core.position.y = 0.25; h.add(core);
    h.position.set(wx(x + 0.5), 0.04, wz(z + 0.5));
    return h;
  }
  makeGoldStack(x, z, sim) {
    const s = new THREE.Group();
    const fill = Math.min(1, sim.gold / Math.max(1, sim.goldCap()));
    const gold = sculptMat(0xe8b53c, { metalness: 0.85, roughness: 0.32 });
    const goldL = sculptMat(0xffd86a, { metalness: 0.85, roughness: 0.28 });
    const layers = 1 + Math.round(fill * 4);
    for (let l = 0; l < layers; l++) {
      const n = Math.max(1, 3 - Math.floor(l / 2));
      for (let k = 0; k < n; k++) {
        const bar = bevelBox(0.42, 0.13, 0.2, l % 2 ? goldL : gold, 0.025);
        bar.position.set(-0.35 + k * 0.34 + (l % 2) * 0.06, 0.1 + l * 0.13, 0.25 + (l % 2) * 0.05);
        bar.rotation.y = l % 2 ? 0.1 : -0.05;
        bar.castShadow = true;
        s.add(bar);
      }
    }
    for (let k = 0; k < 3 + Math.round(fill * 5); k++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.035, 8), k % 2 ? goldL : gold);
      c.position.set(-0.3 + hash(x * 7 + k) * 0.5, 0.06 + k * 0.032, -0.35);
      s.add(c);
    }
    s.position.set(wx(x + 0.5), 0.04, wz(z + 0.5));
    return s;
  }
  makePile(x, z) {
    const s = new THREE.Group();
    const gold = sculptMat(0xf0be42, { metalness: 0.85, roughness: 0.3 });
    for (let k = 0; k < 5; k++) { const n = bevelBox(0.2, 0.15, 0.18, gold, 0.04); n.position.set((hash(k + x) - 0.5) * 0.5, 0.1 + (k > 2 ? 0.12 : 0), (hash(k * 3 + z) - 0.5) * 0.5); n.rotation.y = k; s.add(n); }
    s.position.set(wx(x + 0.5), 0.04, wz(z + 0.5));
    return s;
  }
  makeHatcheryTile(g, x, z, i) {
    const wood = sculptMat(0x6a4a2a, { roughness: 0.85 });
    const cx = wx(x + 0.5), cz = wz(z + 0.5);
    // low fence rails along edges that border non-hatchery
    // (simple corner posts)
    for (const [sx, sz] of [[-1, -1], [1, 1]]) { const p = bevelBox(0.1, 0.42, 0.1, wood, 0.015); p.position.set(cx + sx * 0.74, 0.24, cz + sz * 0.74); g.add(p); }
    const straw = bevelBox(1.1, 0.03, 1.1, sculptMat(0x9a7a38, { roughness: 0.95 }), 0.01); straw.position.set(cx, 0.06, cz); g.add(straw);
    const chicks = [];
    for (let k = 0; k < 2; k++) {
      const c = new THREE.Group();
      const body = sculptMat(k ? 0xd8b070 : 0xf0e4c8, { roughness: 0.85 });
      const b = bevelBox(0.26, 0.24, 0.32, body, 0.06); b.position.y = 0.2; c.add(b);
      const hd = bevelBox(0.16, 0.16, 0.16, body, 0.04); hd.position.set(0, 0.38, 0.13); c.add(hd);
      const beak = bevelBox(0.06, 0.04, 0.08, sculptMat(0xe89a30, { roughness: 0.6 }), 0.01); beak.position.set(0, 0.37, 0.24); c.add(beak);
      const comb = bevelBox(0.04, 0.07, 0.1, sculptMat(0xc8302a, { roughness: 0.7 }), 0.01); comb.position.set(0, 0.49, 0.12); c.add(comb);
      for (const s of [-1, 1]) { const e = bevelBox(0.025, 0.035, 0.025, sculptMat(0x141014, { roughness: 0.4 }), 0.004); e.position.set(s * 0.07, 0.41, 0.2); c.add(e); }
      c.position.set(cx + (k ? 0.3 : -0.3), 0.05, cz + (k ? -0.2 : 0.2));
      c.rotation.y = k * 2.2;
      g.add(c);
      chicks.push({ c, ph: hash(i + k) * 6 });
    }
    this.animated.push({ update: (t) => { for (const { c, ph } of chicks) { const p = Math.sin(t * 3 + ph); c.children[2] && (c.rotation.x = Math.max(0, p) * 0.25); c.position.y = 0.05 + Math.abs(Math.sin(t * 5 + ph)) * 0.03; } } });
  }
  makeDummy() {
    const d = new THREE.Group();
    const wood = sculptMat(0x6e4a2a, { roughness: 0.85 });
    const straw = sculptMat(0xb89a52, { roughness: 0.95 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.12, 10), sculptMat(0x3a3038, { roughness: 0.9 })); base.position.y = 0.06; d.add(base);
    const upper = new THREE.Group(); upper.position.y = 0.1; d.add(upper);
    const post = bevelBox(0.14, 1.2, 0.14, wood, 0.02); post.position.y = 0.6; upper.add(post);
    const torso = bevelBox(0.46, 0.5, 0.36, straw, 0.06); torso.position.y = 0.8; upper.add(torso);
    const arms = bevelBox(1.0, 0.12, 0.12, wood, 0.02); arms.position.y = 0.92; upper.add(arms);
    const head = bevelBox(0.3, 0.3, 0.3, sculptMat(0x8a8f9a, { metalness: 0.6, roughness: 0.4 }), 0.05); head.position.y = 1.24; upper.add(head);
    upper.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    d.userData.upper = upper;
    d.userData.hit = 0;
    return d;
  }
  makeTorch() {
    const t = new THREE.Group();
    const stick = bevelBox(0.08, 0.5, 0.08, sculptMat(0x3e2616, { roughness: 0.9 }), 0.01); t.add(stick);
    const fl = glowSprite(0xffa040, 0.9, 0.8); fl.position.y = 0.36; t.add(fl);
    const core = bevelBox(0.12, 0.2, 0.12, new THREE.MeshStandardMaterial({ color: 0xffb050, emissive: 0xff7a20, emissiveIntensity: 1.6 }), 0.03); core.position.y = 0.34; t.add(core);
    return t;
  }

  rebuildHighlights(sim) {
    if (this.hl) { this.scene.remove(this.hl); }
    const list = [];
    for (let i = 0; i < N * N; i++) if (sim.mark[i] || sim.claimMark[i]) list.push(i);
    this.hlList = list;
    const grp = new THREE.Group();
    this.hl = grp;
    this.scene.add(grp);
    if (!list.length) return;
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
    const geo = new THREE.RingGeometry(0.0, 1, 4);
    // square frame via 4 thin boxes per tile
    const box = new THREE.BoxGeometry(1, 1, 1);
    const im = new THREE.InstancedMesh(box, mat, list.length * 4);
    const d = new THREE.Object3D();
    list.forEach((i, k) => {
      const x = i % N, z = Math.floor(i / N);
      const t = sim.tiles[i];
      const y = (t === ROCK || t === GOLD) ? 2.25 : 0.08;
      const s = TILE * 0.92, w = 0.09;
      [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dz], e) => {
        d.position.set(wx(x + 0.5) + dx * s / 2, y, wz(z + 0.5) + dz * s / 2);
        d.rotation.set(0, 0, 0);
        if (dx) d.scale.set(w, 0.05, s); else d.scale.set(s, 0.05, w);
        d.updateMatrix();
        im.setMatrixAt(k * 4 + e, d.matrix);
        im.setColorAt(k * 4 + e, new THREE.Color(sim.mark[i] ? 0x6dff7a : 0x6ad0ff));
      });
    });
    grp.add(im);
    this.hlMesh = im;
  }

  // ------------------------------------------------------------------ units
  syncUnits(sim, dt, t, heldId) {
    const alive = new Set();
    for (const u of sim.units) {
      alive.add(u.id);
      let v = this.views.get(u.id);
      if (v && v.level !== u.level) { this.unitGroup.remove(v.root); this.views.delete(u.id); v = null; }
      if (!v) {
        const m = MAKERS[u.kind](u.team === 'hero' ? undefined : u.level);
        const root = new THREE.Group();
        const inner = new THREE.Group();
        root.add(inner);
        inner.add(m.group);
        const s = (SCALE[u.kind] || 0.8) * (1 + 0.05 * (u.level - 1));
        m.group.scale.setScalar(s);
        // team ring
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.44, 20), new THREE.MeshBasicMaterial({ color: u.team === 'hero' ? 0x5a8cff : (u.kind === 'nib' ? 0xc8a060 : 0xd0404a), transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07;
        root.add(ring);
        let carry = null;
        if (u.kind === 'nib') { carry = bevelBox(0.22, 0.18, 0.2, sculptMat(0xf0be42, { metalness: 0.85, roughness: 0.3 }), 0.04); carry.position.set(0, 0.75, 0.32); carry.visible = false; inner.add(carry); }
        this.unitGroup.add(root);
        v = { root, inner, m, level: u.level, ring, carry, eyeMats: null };
        this.views.set(u.id, v);
      }
      const sleeping = u.state === 'sleep';
      v.root.visible = !u.held || u.id === heldId;
      v.root.position.set(wx(u.x), u.held ? 1.1 + Math.sin(t * 6) * 0.08 : 0.04, wz(u.z));
      if (sleeping) {
        v.root.position.y = 0.42;
        v.inner.rotation.set(-Math.PI / 2 + 0.08, 0, 0);
        v.m.group.rotation.y = Math.PI; // head toward pillow (-Z)
      } else {
        v.inner.rotation.set(u.dead ? Math.PI / 2 * Math.min(1, (u.deadT || 0) / 0.5) : 0, 0, 0);
        let f = u.face || 0;
        let df = f - v.m.group.rotation.y;
        df = Math.atan2(Math.sin(df), Math.cos(df));
        v.m.group.rotation.y += df * Math.min(1, dt * 10);
      }
      v.ring.visible = !sleeping;
      if (v.carry) v.carry.visible = u.carry > 0;
      const st = u.dead ? 'idle' : sleeping ? 'idle' : u.attackAnim > 0 ? (u.kind === 'nib' ? 'work' : 'attack') : (u.state === 'work' && u.kind === 'nib') ? 'work' : u.moving ? 'walk' : 'idle';
      const speed = u.attackAnim > 0 ? 1.0 : 1;
      try { v.m.animate(st, u.attackAnim > 0 ? (0.6 - u.attackAnim) * 1.6 + u.id : t + u.id * 0.37, dt); } catch (e) { /* keep going */ }
      if (sleeping) v.inner.position.y = Math.sin(t * 1.6 + u.id) * 0.015; else v.inner.position.y = 0;
      // slapped flash
      v.root.scale.setScalar(u.slap > 7.6 ? 1.15 : 1);
    }
    for (const [id, v] of this.views) if (!alive.has(id)) { this.unitGroup.remove(v.root); this.views.delete(id); }
  }

  // ------------------------------------------------------------------ fx
  addFx(kind, data) {
    if (kind === 'bolt') {
      const col = data.kind === 'wisp' ? 0x6fe8ff : 0x7dff6a;
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: col }));
      const gl = glowSprite(col, 0.8, 0.8); s.add(gl);
      this.fxGroup.add(s);
      this.fx.push({ o: s, life: 0.45, max: 0.45, from: [wx(data.x), 0.8, wz(data.z)], to: [wx(data.tx), 0.7, wz(data.tz)], type: 'bolt' });
    } else if (kind === 'chips' || kind === 'feathers' || kind === 'death') {
      const col = kind === 'feathers' ? 0xf4ecd8 : kind === 'death' ? 0x802030 : data.gold ? 0xf0c040 : 0x6a5048;
      for (let k = 0; k < 5; k++) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshBasicMaterial({ color: col }));
        p.position.set(wx(data.x), kind === 'chips' ? 1.0 : 0.6, wz(data.z));
        this.fxGroup.add(p);
        this.fx.push({ o: p, life: 0.6, max: 0.6, vel: [(Math.random() - 0.5) * 2, 1.5 + Math.random(), (Math.random() - 0.5) * 2], type: 'part' });
      }
    } else if (kind === 'dummyhit') {
      for (const d of this.dummyViews) if (Math.hypot(d.position.x - wx(data.x), d.position.z - wz(data.z)) < 0.3) d.userData.hit = 1;
    }
  }
  updateFx(dt) {
    for (const f of this.fx) {
      f.life -= dt;
      const k = 1 - f.life / f.max;
      if (f.type === 'bolt') {
        f.o.position.set(f.from[0] + (f.to[0] - f.from[0]) * k, f.from[1] + (f.to[1] - f.from[1]) * k + Math.sin(k * Math.PI) * 0.3, f.from[2] + (f.to[2] - f.from[2]) * k);
      } else {
        f.vel[1] -= 6 * dt;
        f.o.position.x += f.vel[0] * dt; f.o.position.y += f.vel[1] * dt; f.o.position.z += f.vel[2] * dt;
        f.o.rotation.x += dt * 5;
      }
      if (f.life <= 0) this.fxGroup.remove(f.o);
    }
    this.fx = this.fx.filter((f) => f.life > 0);
  }

  // ------------------------------------------------------------------ overlay (HP bars, badges, pops)
  updateOverlay(sim, pops, selectedId) {
    const root = this.overlay;
    const want = new Map();
    for (const u of sim.units) {
      if (u.held) continue;
      const showHp = !u.dead && (u.hp < u.maxHp || u.hurt > 0 || u.id === selectedId || u.state === 'fight');
      const showLv = !u.dead && u.kind !== 'nib';
      if (!showHp && !showLv && u.state !== 'sleep') continue;
      let el = this.tags?.get(u.id);
      if (!this.tags) this.tags = new Map();
      if (!el) {
        el = document.createElement('div');
        el.className = 'tag';
        el.innerHTML = '<div class="lv"></div><div class="hp"><i></i></div><div class="zzz">Zzz</div>';
        root.appendChild(el);
        this.tags.set(u.id, el);
      }
      want.set(u.id, true);
      const hgt = u.state === 'sleep' ? 1.0 : 1.55 * (SCALE[u.kind] / 0.78) + 0.25;
      const p = this.project(u.x, hgt, u.z);
      el.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translate(-50%,-100%)';
      el.style.display = (p.x < -40 || p.x > window.innerWidth + 40) ? 'none' : '';
      const lv = el.querySelector('.lv');
      lv.style.display = showLv ? '' : 'none';
      lv.textContent = u.team === 'hero' ? 'Lv ' + u.level : 'Lv ' + u.level;
      lv.classList.toggle('hero', u.team === 'hero');
      const hp = el.querySelector('.hp');
      hp.style.display = showHp ? '' : 'none';
      hp.querySelector('i').style.width = Math.max(0, (u.hp / u.maxHp) * 100) + '%';
      hp.classList.toggle('hero', u.team === 'hero');
      el.querySelector('.zzz').style.display = u.state === 'sleep' ? '' : 'none';
      el.style.opacity = u.dead ? '0' : '1';
    }
    if (this.tags) for (const [id, el] of this.tags) if (!want.has(id)) { el.remove(); this.tags.delete(id); }
    // pops
    if (!this.popEls) this.popEls = new Map();
    const seen = new Set();
    for (const p of pops) {
      seen.add(p.id);
      let el = this.popEls.get(p.id);
      if (!el) { el = document.createElement('div'); el.className = 'pop'; el.textContent = p.text; el.style.color = p.color; root.appendChild(el); this.popEls.set(p.id, el); }
      const s = this.project(p.x, p.y + p.age * 0.9, p.z);
      el.style.transform = 'translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px) translate(-50%,-100%)';
      el.style.opacity = String(Math.max(0, 1 - p.age / p.life));
    }
    for (const [id, el] of this.popEls) if (!seen.has(id)) { el.remove(); this.popEls.delete(id); }
  }

  render(sim, dt, t) {
    if (sim.tiles && sim.version !== this.terrainVersion) this.rebuildTerrain(sim);
    this.updateCamera(dt);
    for (const a of this.animated || []) a.update(t);
    this.heartObj?.update(t); this.portalObj?.update(t); this.gateObj?.update(t);
    for (const d of this.dummyViews || []) {
      const up = d.userData.upper;
      d.userData.hit = Math.max(0, d.userData.hit - dt * 3);
      up.rotation.y = Math.sin(t * 1.1 + d.position.x) * 0.3;
      up.rotation.z = Math.sin(t * 3.3) * 0.04 + d.userData.hit * 0.25 * Math.sin(t * 30);
    }
    if (this.hlMesh) this.hlMesh.material.opacity = 0.6 + Math.sin(t * 4) * 0.25;
    this.updateFx(dt);
    this.renderer.render(this.scene, this.camera);
  }
}
