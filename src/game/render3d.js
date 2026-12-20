// Lord of Hell — playable 3D renderer (?v=19).
// Rich procedural gothic textures, cutaway lowered-walls top-down mode, bright gold veins,
// cozy 3x3 Den with hearth & tucked-under-the-sheet sleeping animation, tap ripples.
import * as THREE from '../../vendor/three.module.min.js';
import { buildEnvironment } from '../environment.js?v=19';
import { bevelBox, sculptMat, SM } from '../sculpt-kit.js?v=19';
import { createChamferedBoxGeometry } from '../voxel-kit.js?v=19';
import { M as LM, createDungeonHeart, createCreaturePortal, createHeroPortal } from '../models/landmarks.js?v=19';
import { createBuildScaffold } from '../models/rooms.js?v=19';
import { glowSprite } from '../models/hero-common.js?v=19';
import { createModel as createNib } from '../models/nib.js?v=19';
import { createModel as createGoblin } from '../models/goblin.js?v=19';
import { createModel as createSkeleton } from '../models/skeleton.js?v=19';
import { createModel as createLizard } from '../models/cave-lizard.js?v=19';
import { createModel as createWisp } from '../models/wisp.js?v=19';
import { createModel as createWarlock } from '../models/warlock.js?v=19';
import { createModel as createGnasher } from '../models/gnasher.js?v=19';
import { createModel as createScout } from '../models/scout.js?v=19';
import { createModel as createKnight } from '../models/knight.js?v=19';
import { createModel as createMarshal } from '../models/marshal.js?v=19';
import { N, TILE, ROCK, GOLD, DUG, OWN, HEART, PORTAL, GATE, BEDROCK, KINDS, ROOM_NAME } from './sim.js?v=19';

const MAKERS = { nib: createNib, goblin: createGoblin, skeleton: createSkeleton, lizard: createLizard, wisp: createWisp, warlock: createWarlock, gnasher: createGnasher, scout: createScout, knight: createKnight, marshal: createMarshal };
const SCALE = { nib: 0.72, goblin: 0.78, skeleton: 0.8, lizard: 0.78, wisp: 0.7, warlock: 0.74, gnasher: 0.8, scout: 0.8, knight: 0.82, marshal: 0.8 };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const wx = (x) => (x - N / 2) * TILE;
const wz = (z) => (z - N / 2) * TILE;

// ------------------------------------------------------------------ procedural gothic texture library
function mkCanvas(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}
function toTex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}
function makeNoise(ctx, S, seed, alpha, dark = true) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 900; i++) {
    const x = rnd() * S, y = rnd() * S, r = 1 + rnd() * 3.5;
    const v = dark ? Math.floor(rnd() * 40) : Math.floor(180 + rnd() * 70);
    ctx.fillStyle = `rgba(${v},${v},${v},${(rnd() * alpha).toFixed(3)})`;
    ctx.fillRect(x, y, r, r);
  }
}

function buildTextures() {
  const S = 256;

  // 1. Claimed gothic slate flagstones (diffuse + bump)
  const cf = mkCanvas(S), cb = mkCanvas(S);
  {
    const g = cf.getContext('2d'), b = cb.getContext('2d');
    g.fillStyle = '#171320'; g.fillRect(0, 0, S, S); // deep dark mortar
    b.fillStyle = '#202020'; b.fillRect(0, 0, S, S);
    const slabs = [
      [6, 6, 118, 126, '#483f62'], [130, 6, 120, 98, '#3f3757'],
      [6, 138, 96, 112, '#3c3452'], [108, 110, 142, 140, '#4d4368'],
    ];
    for (const [x, y, w, h, col] of slabs) {
      g.fillStyle = col; g.fillRect(x, y, w, h);
      // subtle beveled highlight on top-left & shadow on bottom-right
      g.strokeStyle = 'rgba(180,165,220,0.22)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x + 2, y + h - 2); g.lineTo(x + 2, y + 2); g.lineTo(x + w - 2, y + 2); g.stroke();
      g.strokeStyle = 'rgba(10,6,18,0.45)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x + w - 2, y + 2); g.lineTo(x + w - 2, y + h - 2); g.lineTo(x + 2, y + h - 2); g.stroke();
      // carved inner trim line
      g.strokeStyle = 'rgba(20,14,32,0.35)'; g.lineWidth = 2;
      g.strokeRect(x + 10, y + 10, w - 20, h - 20);
      // bump slab raised
      b.fillStyle = '#d4d4d4'; b.fillRect(x + 2, y + 2, w - 4, h - 4);
      b.strokeStyle = '#707070'; b.lineWidth = 2; b.strokeRect(x + 10, y + 10, w - 20, h - 20);
    }
    // micro cracks & stone grit
    g.strokeStyle = 'rgba(14,10,22,0.5)'; g.lineWidth = 1.5;
    b.strokeStyle = '#383838'; b.lineWidth = 1.5;
    for (const pts of [[[22, 40], [45, 58], [52, 85]], [[180, 140], [202, 165], [190, 198]], [[155, 25], [176, 48], [210, 52]]]) {
      g.beginPath(); b.beginPath();
      pts.forEach(([px, py], k) => { if (k === 0) { g.moveTo(px, py); b.moveTo(px, py); } else { g.lineTo(px, py); b.lineTo(px, py); } });
      g.stroke(); b.stroke();
    }
    makeNoise(g, S, 101, 0.14, true);
    makeNoise(g, S, 202, 0.08, false);
    makeNoise(b, S, 303, 0.22, true);
  }

  // 2. Dug earth floor (warm packed cave dirt + pebbles + scrape marks)
  const df = mkCanvas(S), db = mkCanvas(S);
  {
    const g = df.getContext('2d'), b = db.getContext('2d');
    g.fillStyle = '#5c4634'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#808080'; b.fillRect(0, 0, S, S);
    let s = 777;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 65; i++) {
      const x = rnd() * S, y = rnd() * S, r = 8 + rnd() * 24;
      g.fillStyle = rnd() > 0.5 ? 'rgba(42,28,18,0.22)' : 'rgba(130,98,68,0.2)';
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      b.fillStyle = rnd() > 0.5 ? 'rgba(50,50,50,0.25)' : 'rgba(200,200,200,0.22)';
      b.beginPath(); b.arc(x, y, r * 0.7, 0, Math.PI * 2); b.fill();
    }
    // pickaxe scrape marks
    g.strokeStyle = 'rgba(32,20,12,0.3)'; g.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      const x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.stroke();
    }
    // pebbles
    for (let i = 0; i < 70; i++) {
      const x = rnd() * S, y = rnd() * S, r = 2 + rnd() * 5;
      g.fillStyle = rnd() > 0.4 ? '#755e4a' : '#3d2e22';
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      b.fillStyle = '#dadada';
      b.beginPath(); b.arc(x, y, r, 0, Math.PI * 2); b.fill();
    }
    makeNoise(g, S, 404, 0.16, true);
  }

  // 3. Volcanic basalt rock wall (stratified dark rock + glowing magma cracks)
  const rf = mkCanvas(S), rb = mkCanvas(S), re = mkCanvas(S);
  {
    const g = rf.getContext('2d'), b = rb.getContext('2d'), e = re.getContext('2d');
    g.fillStyle = '#332428'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#7a7a7a'; b.fillRect(0, 0, S, S);
    e.fillStyle = '#000000'; e.fillRect(0, 0, S, S);
    let s = 909;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    // horizontal basalt strata bands
    for (let y = 0; y < S; y += 22) {
      const h = 16 + rnd() * 14;
      g.fillStyle = rnd() > 0.5 ? 'rgba(68,48,50,0.45)' : 'rgba(22,14,18,0.45)';
      g.fillRect(0, y, S, h);
      b.fillStyle = rnd() > 0.5 ? '#a8a8a8' : '#585858';
      b.fillRect(0, y, S, h - 3);
    }
    // dark rock facets
    for (let i = 0; i < 40; i++) {
      const x = rnd() * S, y = rnd() * S, w = 22 + rnd() * 44, h = 14 + rnd() * 28;
      g.fillStyle = rnd() > 0.5 ? 'rgba(85,62,60,0.28)' : 'rgba(18,12,16,0.38)';
      g.fillRect(x, y, w, h);
      b.fillStyle = rnd() > 0.5 ? '#c0c0c0' : '#404040';
      b.fillRect(x, y, w, h);
    }
    // glowing amber/lava fissures
    for (const pts of [[[18, 32], [70, 56], [110, 44], [164, 78]], [[90, 170], [142, 198], [210, 182], [244, 212]]]) {
      e.strokeStyle = '#ff6a18'; e.lineWidth = 4; e.lineCap = 'round';
      g.strokeStyle = '#ff7e28'; g.lineWidth = 3;
      b.strokeStyle = '#181818'; b.lineWidth = 5;
      e.beginPath(); g.beginPath(); b.beginPath();
      pts.forEach(([px, py], k) => {
        if (k === 0) { e.moveTo(px, py); g.moveTo(px, py); b.moveTo(px, py); }
        else { e.lineTo(px, py); g.lineTo(px, py); b.lineTo(px, py); }
      });
      e.stroke(); g.stroke(); b.stroke();
      e.strokeStyle = '#ffd068'; e.lineWidth = 1.5; e.stroke();
    }
    makeNoise(g, S, 505, 0.18, true);
  }

  // 4. Dungeon brick masonry (wall facings bordering claimed rooms)
  const bf = mkCanvas(S), bb = mkCanvas(S);
  {
    const g = bf.getContext('2d'), b = bb.getContext('2d');
    g.fillStyle = '#15101b'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#202020'; b.fillRect(0, 0, S, S);
    const rows = 6, cols = 4, rh = S / rows, cw = S / cols;
    const pals = ['#362f46', '#2e283c', '#3d3550', '#2a2436', '#423a56'];
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + off + 3, y = r * rh + 3, w = cw - 6, h = rh - 6;
        g.fillStyle = pals[(r * 5 + c + 10) % pals.length];
        g.fillRect(x, y, w, h);
        g.strokeStyle = 'rgba(170,155,210,0.18)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y); g.lineTo(x + w, y); g.stroke();
        b.fillStyle = '#d0d0d0'; b.fillRect(x, y, w, h);
      }
    }
    makeNoise(g, S, 606, 0.15, true);
    makeNoise(b, S, 607, 0.2, true);
  }

  // 5. Gold vein rock (dark rock laced with bright unmistakable metallic gold veins)
  const gf = mkCanvas(S), gb = mkCanvas(S), ge = mkCanvas(S);
  {
    const g = gf.getContext('2d'), b = gb.getContext('2d'), e = ge.getContext('2d');
    g.drawImage(rf, 0, 0); b.drawImage(rb, 0, 0);
    e.fillStyle = '#000000'; e.fillRect(0, 0, S, S);
    const veins = [
      [[10, 42], [75, 70], [135, 50], [210, 95], [248, 84]],
      [[16, 155], [90, 132], [160, 178], [236, 154]],
      [[48, 12], [68, 92], [44, 180], [82, 242]],
      [[168, 16], [192, 118], [154, 232]],
    ];
    for (const pts of veins) {
      g.strokeStyle = '#ffd448'; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round';
      e.strokeStyle = '#c88810'; e.lineWidth = 9; e.lineCap = 'round'; e.lineJoin = 'round';
      b.strokeStyle = '#ffffff'; b.lineWidth = 10;
      g.beginPath(); e.beginPath(); b.beginPath();
      pts.forEach(([px, py], k) => {
        if (k === 0) { g.moveTo(px, py); e.moveTo(px, py); b.moveTo(px, py); }
        else { g.lineTo(px, py); e.lineTo(px, py); b.lineTo(px, py); }
      });
      g.stroke(); e.stroke(); b.stroke();
      g.strokeStyle = '#fff0a0'; g.lineWidth = 3.5; g.stroke();
    }
    // glittering gold chunks
    for (const [cx, cy, r] of [[68, 66, 13], [165, 176, 15], [195, 92, 12], [58, 170, 11], [128, 118, 14]]) {
      g.fillStyle = '#ffdf66'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff6c2'; g.beginPath(); g.arc(cx - 3, cy - 3, r * 0.45, 0, Math.PI * 2); g.fill();
      e.fillStyle = '#d49618'; e.beginPath(); e.arc(cx, cy, r, 0, Math.PI * 2); e.fill();
    }
  }

  // 6. Den floor (warm dark timber floorboards + crimson/plum woven rug trim)
  const dnf = mkCanvas(S), dnb = mkCanvas(S);
  {
    const g = dnf.getContext('2d'), b = dnb.getContext('2d');
    g.fillStyle = '#4e3120'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#909090'; b.fillRect(0, 0, S, S);
    const planks = 6, pw = S / planks;
    const wcols = ['#5d3a26', '#4f3120', '#67412b', '#553523'];
    for (let p = 0; p < planks; p++) {
      g.fillStyle = wcols[p % wcols.length];
      g.fillRect(p * pw + 2, 0, pw - 4, S);
      g.fillStyle = '#24140c'; g.fillRect(p * pw, 0, 3, S);
      b.fillStyle = '#c8c8c8'; b.fillRect(p * pw + 2, 0, pw - 4, S);
      b.fillStyle = '#282828'; b.fillRect(p * pw, 0, 3, S);
      // wood grain lines
      g.strokeStyle = 'rgba(30,14,6,0.22)'; g.lineWidth = 1.5;
      for (let k = 0; k < 4; k++) {
        const gx = p * pw + 6 + k * 9;
        g.beginPath(); g.moveTo(gx, 0); g.lineTo(gx + 2, S); g.stroke();
      }
    }
    // warm woven crimson-plum rug border & center carpet accent
    g.fillStyle = 'rgba(116,38,62,0.58)';
    g.fillRect(18, 18, S - 36, S - 36);
    g.strokeStyle = '#d29b4a'; g.lineWidth = 5;
    g.strokeRect(24, 24, S - 48, S - 48);
    g.strokeStyle = '#8b243c'; g.lineWidth = 3;
    g.strokeRect(34, 34, S - 68, S - 68);
    makeNoise(g, S, 701, 0.1, true);
  }

  // 7. Hatchery floor (earthy straw-strewn cobble + timber border)
  const hf = mkCanvas(S), hb = mkCanvas(S);
  {
    const g = hf.getContext('2d'), b = hb.getContext('2d');
    g.fillStyle = '#4e4028'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#707070'; b.fillRect(0, 0, S, S);
    let s = 808;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 42; i++) {
      const x = rnd() * S, y = rnd() * S, r = 10 + rnd() * 14;
      g.fillStyle = rnd() > 0.5 ? '#665436' : '#58472c';
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      b.fillStyle = '#b8b8b8'; b.beginPath(); b.arc(x, y, r * 0.85, 0, Math.PI * 2); b.fill();
    }
    // scattered golden straw stalks
    for (let i = 0; i < 95; i++) {
      const x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI, len = 14 + rnd() * 20;
      g.strokeStyle = rnd() > 0.4 ? '#c4a24a' : '#a88432'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
    }
    g.strokeStyle = '#5c3c20'; g.lineWidth = 10; g.strokeRect(5, 5, S - 10, S - 10);
  }

  // 8. Training Room floor (scuffed dark arena flagstones + iron-studded ring)
  const tf = mkCanvas(S), tb = mkCanvas(S);
  {
    const g = tf.getContext('2d'), b = tb.getContext('2d');
    g.drawImage(cf, 0, 0); b.drawImage(cb, 0, 0);
    g.fillStyle = 'rgba(78,66,58,0.28)'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#7c7684'; g.lineWidth = 8;
    g.beginPath(); g.arc(S / 2, S / 2, S * 0.36, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#2c2832'; g.lineWidth = 2;
    g.beginPath(); g.arc(S / 2, S / 2, S * 0.36, 0, Math.PI * 2); g.stroke();
    // iron studs around ring
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      const sx = S / 2 + Math.cos(a) * S * 0.36, sy = S / 2 + Math.sin(a) * S * 0.36;
      g.fillStyle = '#c4beca'; g.beginPath(); g.arc(sx, sy, 4, 0, Math.PI * 2); g.fill();
      b.fillStyle = '#ffffff'; b.beginPath(); b.arc(sx, sy, 4, 0, Math.PI * 2); b.fill();
    }
  }

  // 9. Vault floor (ornate dark slate + inlaid brass/gold filigree border)
  const vf = mkCanvas(S), vb = mkCanvas(S);
  {
    const g = vf.getContext('2d'), b = vb.getContext('2d');
    g.fillStyle = '#252136'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#909090'; b.fillRect(0, 0, S, S);
    g.fillStyle = '#332d4a'; g.fillRect(14, 14, S - 28, S - 28);
    g.strokeStyle = '#e6b844'; g.lineWidth = 7; g.strokeRect(14, 14, S - 28, S - 28);
    g.strokeStyle = '#b48224'; g.lineWidth = 3; g.strokeRect(28, 28, S - 56, S - 56);
    // corner brass diamonds
    for (const [cx, cy] of [[28, 28], [S - 28, 28], [28, S - 28], [S - 28, S - 28]]) {
      g.fillStyle = '#ffd966'; g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
      b.fillStyle = '#ffffff'; b.beginPath(); b.arc(cx, cy, 8, 0, Math.PI * 2); b.fill();
    }
    // subtle center compass inlay
    g.strokeStyle = 'rgba(230,184,68,0.45)'; g.lineWidth = 3;
    g.beginPath(); g.arc(S / 2, S / 2, 46, 0, Math.PI * 2); g.stroke();
    makeNoise(g, S, 909, 0.08, true);
  }

  return {
    claimed: { map: toTex(cf, true), bump: toTex(cb, false) },
    dug: { map: toTex(df, true), bump: toTex(db, false) },
    rock: { map: toTex(rf, true), bump: toTex(rb, false), emissive: toTex(re, true) },
    brick: { map: toTex(bf, true), bump: toTex(bb, false) },
    goldrock: { map: toTex(gf, true), bump: toTex(gb, false), emissive: toTex(ge, true) },
    den: { map: toTex(dnf, true), bump: toTex(dnb, false) },
    hatchery: { map: toTex(hf, true), bump: toTex(hb, false) },
    train: { map: toTex(tf, true), bump: toTex(tb, false) },
    vault: { map: toTex(vf, true), bump: toTex(vb, false) },
  };
}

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
    r.toneMappingExposure = 1.18;

    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0810);
    scene.fog = new THREE.FogExp2(0x0c0810, 0.011);
    try { scene.environment = buildEnvironment(r); } catch (e) { console.warn('env', e); }

    this.tex = buildTextures();

    this.wallsLowered = false;
    this.roomTilt = false;
    this.wallScale = 1.0;
    this.targetWallScale = 1.0;

    this.cam = {
      yawIndex: 0, targetYaw: Math.PI / 4, yaw: Math.PI / 4,
      elev: 0.72, targetElev: 0.72,
      zoom: 1, targetZoom: 1,
      tx: wx(11.5), tz: wz(14.5), vx: 0, vz: 0,
      frustum: 15,
    };
    this.camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 160);
    this.look = new THREE.Vector3();

    // Rich dark gothic dungeon lighting
    scene.add(new THREE.HemisphereLight(0x8874b8, 0x261620, 0.9));
    const key = new THREE.DirectionalLight(0xffe0b5, 1.85);
    key.position.set(11, 24, 13);
    key.castShadow = true;
    key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    key.shadow.camera.near = 2; key.shadow.camera.far = 75;
    key.shadow.camera.left = -26; key.shadow.camera.right = 26; key.shadow.camera.top = 26; key.shadow.camera.bottom = -26;
    key.shadow.bias = -0.0006;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x6a96ff, 1.05);
    rim.position.set(-14, 9, -12);
    scene.add(rim);

    // Pooled warm flickering dungeon torch/hearth point lights (fast on mobile)
    this.pointLights = [];
    for (let k = 0; k < 6; k++) {
      const pl = new THREE.PointLight(0xff8c36, 0, 9.5, 1.8);
      pl.position.set(0, 1.6, 0);
      scene.add(pl);
      this.pointLights.push({ light: pl, base: 0, ph: k * 1.7 });
    }

    this.terrainGroup = new THREE.Group(); scene.add(this.terrainGroup);
    this.wallGroup = new THREE.Group(); this.terrainGroup.add(this.wallGroup);
    this.propGroup = new THREE.Group(); scene.add(this.propGroup);
    this.wallPropGroup = new THREE.Group(); this.propGroup.add(this.wallPropGroup);
    this.unitGroup = new THREE.Group(); scene.add(this.unitGroup);
    this.fxGroup = new THREE.Group(); scene.add(this.fxGroup);

    this.terrainVersion = -1;
    this.views = new Map();
    this.bedsByTile = new Map();
    this.torchFlames = [];
    this.fx = [];
    this.ripples = [];
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.overlay = document.getElementById('overlay');
    this.resize();
  }

  _updateTargetElev() {
    this.cam.targetElev = this.wallsLowered ? 1.18 : (this.roomTilt ? 0.90 : 0.72);
    this.targetWallScale = this.wallsLowered ? 0.30 : 1.0;
  }
  toggleWalls() {
    this.wallsLowered = !this.wallsLowered;
    this._updateTargetElev();
    return this.wallsLowered;
  }
  setWallsLowered(on) {
    this.wallsLowered = !!on;
    this._updateTargetElev();
    return this.wallsLowered;
  }
  setRoomTilt(on) {
    this.roomTilt = !!on;
    this._updateTargetElev();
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
    cs.yaw += (cs.targetYaw - cs.yaw) * Math.min(1, dt * 8);
    cs.elev += (cs.targetElev - cs.elev) * Math.min(1, dt * 8);
    cs.zoom += (cs.targetZoom - cs.zoom) * Math.min(1, dt * 9);
    this.wallScale += (this.targetWallScale - this.wallScale) * Math.min(1, dt * 10);

    // apply gentle pan inertia
    if (Math.abs(cs.vx) > 0.01 || Math.abs(cs.vz) > 0.01) {
      cs.tx += cs.vx * dt;
      cs.tz += cs.vz * dt;
      const damp = Math.exp(-dt * 8.5);
      cs.vx *= damp; cs.vz *= damp;
      const lim = (N / 2 + 2) * TILE;
      cs.tx = Math.max(-lim, Math.min(lim, cs.tx));
      cs.tz = Math.max(-lim, Math.min(lim, cs.tz));
    }

    // smoothly scale wall groups
    this.wallGroup.scale.y = this.wallScale;
    this.wallPropGroup.scale.y = this.wallScale;
    if (this.hlWallGroup) this.hlWallGroup.scale.y = this.wallScale;

    this.resize();
    const dist = 42;
    const elev = cs.elev;
    this.look.set(cs.tx, 0.25, cs.tz);
    this.camera.position.set(
      cs.tx + Math.cos(cs.yaw) * Math.cos(elev) * dist,
      Math.sin(elev) * dist,
      cs.tz + Math.sin(cs.yaw) * Math.cos(elev) * dist
    );
    this.camera.lookAt(this.look);
  }

  rotate(dir) { this.cam.yawIndex = (this.cam.yawIndex + dir + 4) % 4; this.cam.targetYaw = Math.PI / 4 + this.cam.yawIndex * Math.PI / 2; }
  zoomBy(f) { this.cam.targetZoom = Math.max(0.45, Math.min(3.2, this.cam.targetZoom * f)); }

  _pixelDeltaToWorld(dx, dy) {
    const h = window.innerHeight || 1;
    const wpp = (this.cam.frustum / this.cam.zoom) / h;
    const yaw = this.cam.yaw;
    const rightX = Math.sin(yaw), rightZ = -Math.cos(yaw);
    const fwdX = -Math.cos(yaw), fwdZ = -Math.sin(yaw);
    const elevScale = 1 / Math.max(0.35, Math.sin(this.cam.elev));
    return {
      wx: (-dx * rightX + dy * fwdX * elevScale) * wpp,
      wz: (-dx * rightZ + dy * fwdZ * elevScale) * wpp,
    };
  }
  panPixels(dx, dy) {
    const d = this._pixelDeltaToWorld(dx, dy);
    this.cam.tx += d.wx;
    this.cam.tz += d.wz;
    const lim = (N / 2 + 2) * TILE;
    this.cam.tx = Math.max(-lim, Math.min(lim, this.cam.tx));
    this.cam.tz = Math.max(-lim, Math.min(lim, this.cam.tz));
  }
  setPanVelocityPixels(vx, vy) {
    const d = this._pixelDeltaToWorld(vx, vy);
    this.cam.vx = Math.max(-35, Math.min(35, d.wx * 0.45));
    this.cam.vz = Math.max(-35, Math.min(35, d.wz * 0.45));
  }

  screenToGround(px, py) {
    const ndc = new THREE.Vector2((px / window.innerWidth) * 2 - 1, -(py / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const p = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(this.groundPlane, p);
    return p;
  }
  pickTile(px, py) {
    // Recursive raycast hits scaled wallGroup (full or lowered) first, then floor tiles!
    const ndc = new THREE.Vector2((px / window.innerWidth) * 2 - 1, -(py / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.terrainGroup.children, true);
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

  // Instant visual tap feedback ring on tapped tile
  showTapRipple(tx, tz, color = 0xffe094, isWall = false) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.42, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    const y = isWall ? 1.98 * this.wallScale + 0.08 : 0.12;
    ring.position.set(wx(tx + 0.5), y, wz(tz + 0.5));
    this.fxGroup.add(ring);
    this.ripples.push({ o: ring, age: 0, life: 0.34, isWall });
  }

  // ------------------------------------------------------------------ terrain
  rebuildTerrain(sim) {
    // Clear floor meshes & wallGroup children cleanly
    for (let k = this.terrainGroup.children.length - 1; k >= 0; k--) {
      const c = this.terrainGroup.children[k];
      if (c === this.wallGroup) continue;
      this.terrainGroup.remove(c);
      c.geometry?.dispose?.();
    }
    while (this.wallGroup.children.length) {
      const c = this.wallGroup.children.pop();
      c.geometry?.dispose?.();
    }

    const geo = createChamferedBoxGeometry(1, 0.06);
    const dummy = new THREE.Object3D();
    const buckets = { rock: [], goldrock: [], dug: [], own: [], den: [], hatchery: [], train: [], vault: [] };
    const brickFaces = []; // { x, z, dx, dz, tileIdx }

    const isOpenClaimed = (x, z) => {
      if (x < 0 || z < 0 || x >= N || z >= N) return false;
      const t = sim.tiles[z * N + x];
      return t === OWN || t === HEART || t === PORTAL || t === GATE;
    };

    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const i = z * N + x, t = sim.tiles[i];
      if (t === ROCK || t === BEDROCK) {
        buckets.rock.push(i);
        // Add carved gothic brick masonry facings on sides bordering claimed dungeon floor
        if (t === ROCK) {
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (isOpenClaimed(x + dx, z + dz)) brickFaces.push({ x, z, dx, dz, i });
          }
        }
      } else if (t === GOLD) {
        buckets.goldrock.push(i);
      } else if (t === DUG) {
        buckets.dug.push(i);
      } else {
        const rm = sim.room[i] && sim.built[i] ? sim.room[i] : null;
        if (rm && buckets[rm]) buckets[rm].push(i);
        else buckets.own.push(i);
      }
    }

    const mk = (parent, list, mat, fn, cast = true) => {
      if (!list.length) return null;
      const m = new THREE.InstancedMesh(geo, mat, list.length);
      m.castShadow = cast; m.receiveShadow = true;
      m.userData.tileOf = list;
      list.forEach((i, k) => { fn(i, dummy); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); });
      parent.add(m);
      return m;
    };

    // --- VOLCANIC ROCK WALLS (in wallGroup so they smoothly lower!)
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.tex.rock.map,
      bumpMap: this.tex.rock.bump,
      bumpScale: 0.08,
      emissive: 0xff5a18,
      emissiveMap: this.tex.rock.emissive,
      emissiveIntensity: 0.75,
      roughness: 0.88,
      metalness: 0.06,
    });
    const rockPal = [0x9c868a, 0x8d7882, 0xa48c88, 0x84727c];
    const rock = mk(this.wallGroup, buckets.rock, rockMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      const hgt = sim.tiles[i] === BEDROCK ? 2.15 : 1.78 + hash(i) * 0.22;
      d.position.set(wx(x + 0.5), hgt / 2, wz(z + 0.5));
      d.rotation.set(0, 0, 0);
      d.scale.set(TILE - 0.03, hgt, TILE - 0.03);
    });
    if (rock) buckets.rock.forEach((i, k) => rock.setColorAt(k, new THREE.Color(sim.tiles[i] === BEDROCK ? 0x4a4052 : rockPal[Math.floor(hash(i * 3.1) * rockPal.length)])));

    // Craggy top chunks on rock
    const cragList = buckets.rock.filter((i) => sim.tiles[i] !== BEDROCK);
    if (cragList.length) {
      const cm = new THREE.InstancedMesh(geo, rockMat, cragList.length * 2);
      cm.castShadow = true; cm.receiveShadow = true;
      cm.userData.tileOf = [];
      cragList.forEach((i, k) => {
        const x = i % N, z = Math.floor(i / N);
        for (let c = 0; c < 2; c++) {
          const ox = (hash(i * 5 + c) - 0.5) * 0.72, oz = (hash(i * 7 + c * 3) - 0.5) * 0.72;
          dummy.position.set(wx(x + 0.5) + ox, 1.88 + hash(i + c) * 0.16, wz(z + 0.5) + oz);
          dummy.rotation.set(0, hash(i * 2 + c) * 1.2, 0);
          dummy.scale.set(0.58 + hash(i + c * 9) * 0.2, 0.36 + hash(i * 4 + c) * 0.18, 0.58);
          dummy.updateMatrix();
          cm.setMatrixAt(k * 2 + c, dummy.matrix);
          cm.setColorAt(k * 2 + c, new THREE.Color(c ? 0xa08884 : 0x8a7478));
          cm.userData.tileOf[k * 2 + c] = i;
        }
      });
      dummy.rotation.set(0, 0, 0);
      this.wallGroup.add(cm);
    }

    // Carved gothic brick masonry facings on rock walls bordering claimed dungeon rooms
    if (brickFaces.length) {
      const brickMat = new THREE.MeshStandardMaterial({
        color: 0xd0c6e0,
        map: this.tex.brick.map,
        bumpMap: this.tex.brick.bump,
        bumpScale: 0.08,
        roughness: 0.84,
        metalness: 0.08,
      });
      const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), brickMat, brickFaces.length);
      bm.castShadow = true; bm.receiveShadow = true;
      bm.userData.tileOf = brickFaces.map((f) => f.i);
      brickFaces.forEach((f, k) => {
        const px = wx(f.x + 0.5) + f.dx * (TILE * 0.5 + 0.01);
        const pz = wz(f.z + 0.5) + f.dz * (TILE * 0.5 + 0.01);
        dummy.position.set(px, 0.88, pz);
        dummy.rotation.set(0, 0, 0);
        if (f.dx !== 0) dummy.scale.set(0.08, 1.76, TILE - 0.02);
        else dummy.scale.set(TILE - 0.02, 1.76, 0.08);
        dummy.updateMatrix();
        bm.setMatrixAt(k, dummy.matrix);
      });
      this.wallGroup.add(bm);
    }

    // --- GOLD VEIN ROCK WALLS (bright unmistakable metallic gold veins & large gleaming ore chunks on top & sides!)
    const goldRockMat = new THREE.MeshStandardMaterial({
      color: 0xd8c6a8,
      map: this.tex.goldrock.map,
      bumpMap: this.tex.goldrock.bump,
      bumpScale: 0.09,
      emissive: 0xffb820,
      emissiveMap: this.tex.goldrock.emissive,
      emissiveIntensity: 0.85,
      roughness: 0.65,
      metalness: 0.25,
    });
    mk(this.wallGroup, buckets.goldrock, goldRockMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      d.position.set(wx(x + 0.5), 0.92, wz(z + 0.5));
      d.rotation.set(0, 0, 0);
      d.scale.set(TILE - 0.03, 1.84, TILE - 0.03);
    });
    if (buckets.goldrock.length) {
      const gm = new THREE.MeshStandardMaterial({
        color: 0xffd24a,
        metalness: 0.92,
        roughness: 0.2,
        emissive: 0x8a5600,
        emissiveIntensity: 0.65,
      });
      // 7 prominent gleaming gold ore chunks per gold tile (4 sides + 3 chunky top crown nuggets!)
      const nug = new THREE.InstancedMesh(geo, gm, buckets.goldrock.length * 7);
      nug.castShadow = true;
      nug.userData.tileOf = [];
      buckets.goldrock.forEach((i, k) => {
        const x = i % N, z = Math.floor(i / N);
        const cx = wx(x + 0.5), cz = wz(z + 0.5);
        for (let c = 0; c < 7; c++) {
          let px = cx, pz = cz, py = 1.0, sx = 0.36, sy = 0.30, sz = 0.34;
          if (c < 4) {
            const a = c * Math.PI / 2;
            px += Math.sin(a) * (TILE * 0.48);
            pz += Math.cos(a) * (TILE * 0.48);
            py = 0.85 + hash(i * 3 + c) * 0.55;
            sx = 0.40; sy = 0.32; sz = 0.34;
          } else {
            // Bold top-surface gold ore chunks so gold pops instantly in both isometric AND top-down!
            const ang = (c - 4) * 2.1 + hash(i) * 3;
            const rad = c === 4 ? 0.06 : 0.38;
            px += Math.cos(ang) * rad;
            pz += Math.sin(ang) * rad;
            py = 1.92 + (c === 4 ? 0.10 : 0.02);
            sx = c === 4 ? 0.56 : 0.38;
            sy = c === 4 ? 0.34 : 0.26;
            sz = c === 4 ? 0.48 : 0.36;
          }
          dummy.position.set(px, py, pz);
          dummy.rotation.set(hash(i + c) * 0.5, hash(i * 3 + c) * 2.2, 0.18);
          dummy.scale.set(sx, sy, sz);
          dummy.updateMatrix();
          nug.setMatrixAt(k * 7 + c, dummy.matrix);
          nug.userData.tileOf[k * 7 + c] = i;
        }
      });
      dummy.rotation.set(0, 0, 0);
      this.wallGroup.add(nug);
    }

    // --- DUG EARTH FLOOR
    const dugMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, map: this.tex.dug.map, bumpMap: this.tex.dug.bump, bumpScale: 0.05, roughness: 0.94, metalness: 0.02,
    });
    const dug = mk(this.terrainGroup, buckets.dug, dugMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      d.position.set(wx(x + 0.5), -0.06, wz(z + 0.5)); d.rotation.set(0, 0, 0);
      d.scale.set(TILE - 0.03, 0.14, TILE - 0.03);
    }, false);
    if (dug) buckets.dug.forEach((i, k) => dug.setColorAt(k, new THREE.Color([0xe8d8c8, 0xdcc8b4, 0xf0e0d0][Math.floor(hash(i * 2.3) * 3)])));

    // --- CLAIMED DUNGEON FLAGSTONES
    const ownMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, map: this.tex.claimed.map, bumpMap: this.tex.claimed.bump, bumpScale: 0.055, roughness: 0.80, metalness: 0.08,
    });
    const own = mk(this.terrainGroup, buckets.own, ownMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      const yOff = (hash(i * 5.7) - 0.5) * 0.018;
      d.position.set(wx(x + 0.5), -0.04 + yOff, wz(z + 0.5)); d.rotation.set(0, 0, 0);
      d.scale.set(TILE - 0.05, 0.16, TILE - 0.05);
    }, false);
    if (own) buckets.own.forEach((i, k) => own.setColorAt(k, new THREE.Color([0xe4ddf4, 0xd8d0ea, 0xeee6fc, 0xd0c6e4][Math.floor(hash(i * 1.9) * 4)])));

    // --- THEMED ROOM FLOORS (Den, Hatchery, Training, Vault)
    const addRoomFloor = (list, texPair, rough, metal) => {
      if (!list.length) return;
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff, map: texPair.map, bumpMap: texPair.bump, bumpScale: 0.05, roughness: rough, metalness: metal,
      });
      mk(this.terrainGroup, list, mat, (i, d) => {
        const x = i % N, z = Math.floor(i / N);
        d.position.set(wx(x + 0.5), -0.035, wz(z + 0.5)); d.rotation.set(0, 0, 0);
        d.scale.set(TILE - 0.04, 0.17, TILE - 0.04);
      }, false);
    };
    addRoomFloor(buckets.den, this.tex.den, 0.86, 0.04);
    addRoomFloor(buckets.hatchery, this.tex.hatchery, 0.92, 0.02);
    addRoomFloor(buckets.train, this.tex.train, 0.78, 0.12);
    addRoomFloor(buckets.vault, this.tex.vault, 0.65, 0.28);

    // Base dark slab under everything
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(N * TILE + 0.6, 0.6, N * TILE + 0.6),
      new THREE.MeshStandardMaterial({ color: 0x0e0a12, roughness: 1 })
    );
    base.position.y = -0.42; base.receiveShadow = true;
    this.terrainGroup.add(base);

    this.wallGroup.scale.y = this.wallScale;
    this.terrainVersion = sim.version;
    this.rebuildProps(sim);
    this.rebuildHighlights(sim);
  }

  rebuildProps(sim) {
    // Clear propGroup (except wallPropGroup) & wallPropGroup
    for (let k = this.propGroup.children.length - 1; k >= 0; k--) {
      const c = this.propGroup.children[k];
      if (c === this.wallPropGroup) continue;
      this.propGroup.remove(c);
    }
    while (this.wallPropGroup.children.length) this.wallPropGroup.children.pop();

    this.animated = [];
    this.dummyViews = [];
    this.bedsByTile = new Map();
    this.torchFlames = [];
    const lightAnchors = [];

    const place = (obj, x, z, s = 1, ry = 0) => {
      obj.group.position.set(wx(x), 0.04, wz(z));
      obj.group.scale.setScalar(s);
      obj.group.rotation.y = ry;
      this.propGroup.add(obj.group);
      if (obj.update) this.animated.push(obj);
      return obj;
    };
    this.heartObj = place(createDungeonHeart(), sim.heart.x + 0.5, sim.heart.z + 0.5, 0.62);
    this.portalObj = place(createCreaturePortal(), sim.portal.x + 0.5, sim.portal.z + 0.5, 0.42);
    this.gateObj = place(createHeroPortal(), sim.gate.x + 0.5, sim.gate.z + 0.5, 0.42, Math.PI);
    lightAnchors.push({ x: wx(sim.heart.x + 0.5), y: 2.1, z: wz(sim.heart.z + 0.5), col: 0xff5a36, inten: 4.5 });
    lightAnchors.push({ x: wx(sim.portal.x + 0.5), y: 1.8, z: wz(sim.portal.z + 0.5), col: 0xc058ff, inten: 3.2 });

    // Identify center hearth tiles for 3x3+ Dens
    const hearthTiles = new Set();
    for (const grp of sim.roomGroups('den')) {
      if (grp.length >= 9) {
        const cx = grp.reduce((s, i) => s + i % N, 0) / grp.length;
        const cz = grp.reduce((s, i) => s + Math.floor(i / N), 0) / grp.length;
        const mid = grp.find((i) => Math.abs(i % N - cx) < 0.6 && Math.abs(Math.floor(i / N) - cz) < 0.6);
        if (mid !== undefined && sim.bedOwner[mid] < 0) {
          hearthTiles.add(mid);
          this.propGroup.add(this.makeHearth(mid % N, Math.floor(mid / N)));
          lightAnchors.push({ x: wx((mid % N) + 0.5), y: 1.4, z: wz(Math.floor(mid / N) + 0.5), col: 0xff8c30, inten: 3.8 });
        }
      }
    }

    for (let i = 0; i < N * N; i++) {
      const x = i % N, z = Math.floor(i / N);
      if (sim.room[i] && !sim.built[i]) {
        const s = createBuildScaffold();
        s.group.scale.setScalar(0.92);
        place(s, x + 0.5, z + 0.5);
      }
      if (sim.room[i] === 'den' && sim.built[i] && !hearthTiles.has(i)) {
        // Every non-hearth built Den tile gets a cozy wooden bed (owned or neatly-made ready bed) — ZERO bare purple tiles!
        const owner = sim.bedOwner[i];
        const bed = this.makeBed(x, z, owner >= 0 ? owner : i);
        this.propGroup.add(bed);
        this.bedsByTile.set(i, bed);
      }
      if (sim.room[i] === 'vault' && sim.built[i]) this.propGroup.add(this.makeGoldStack(x, z, sim));
      if (sim.goldPile[i] > 0) this.propGroup.add(this.makePile(x, z));
      if (sim.room[i] === 'hatchery' && sim.built[i]) this.makeHatcheryTile(this.propGroup, x, z, i);
    }

    for (const d of sim.dummies()) {
      const dv = this.makeDummy();
      dv.position.set(wx(d.x), 0.04, wz(d.z));
      this.propGroup.add(dv);
      this.dummyViews.push(dv);
    }

    // Wall torches on rock walls bordering claimed floor (placed in wallPropGroup so they lower smoothly with walls!)
    let torchCount = 0;
    for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
      const t = sim.tiles[z * N + x];
      if (t !== OWN) continue;
      if ((x + z) % 3 !== 0 || torchCount > 28) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nt = sim.tiles[(z + dz) * N + x + dx];
        if (nt === ROCK || nt === GOLD) {
          const torch = this.makeTorch(dx, dz);
          const tx = wx(x + 0.5 + dx * 0.44), tz = wz(z + 0.5 + dz * 0.44);
          torch.position.set(tx, 1.12, tz);
          this.wallPropGroup.add(torch);
          if (lightAnchors.length < this.pointLights.length && torchCount % 4 === 0) {
            lightAnchors.push({ x: tx - dx * 0.4, y: 1.5, z: tz - dz * 0.4, col: 0xff9238, inten: 2.6 });
          }
          torchCount++;
          break;
        }
      }
    }

    // Assign pooled warm point lights
    for (let k = 0; k < this.pointLights.length; k++) {
      const slot = this.pointLights[k];
      if (k < lightAnchors.length) {
        const a = lightAnchors[k];
        slot.light.position.set(a.x, a.y, a.z);
        slot.light.color.setHex(a.col);
        slot.base = a.inten;
        slot.light.intensity = a.inten;
      } else {
        slot.base = 0;
        slot.light.intensity = 0;
      }
    }
    this.wallPropGroup.scale.y = this.wallScale;
  }

  // Dedicated wooden monster bed with animated blanket/sheet mesh that tucks over sleeping monsters!
  makeBed(x, z, colorSeed) {
    const b = new THREE.Group();
    const wood = sculptMat(0x623f24, SM.WOOD || { roughness: 0.8 });
    const woodD = sculptMat(0x422816, { roughness: 0.85 });
    const put = (parent, w, h, d, m, px, py, pz) => {
      const o = bevelBox(w, h, d, m, 0.02);
      o.position.set(px, py, pz);
      o.castShadow = true; o.receiveShadow = true;
      parent.add(o);
      return o;
    };
    // Frame, slats & 4 corner posts
    put(b, 0.86, 0.14, 1.34, woodD, 0, 0.11, 0);
    put(b, 0.90, 0.06, 1.38, wood, 0, 0.21, 0);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      put(b, 0.10, sz < 0 ? 0.60 : 0.40, 0.10, wood, sx * 0.40, (sz < 0 ? 0.30 : 0.20) + 0.06, sz * 0.63);
    }
    // Headboard at -Z
    put(b, 0.82, 0.32, 0.07, wood, 0, 0.42, -0.63);
    // Mattress
    put(b, 0.74, 0.11, 1.18, sculptMat(0xdcd0b8, { roughness: 0.92 }), 0, 0.29, 0);
    // Plump cream pillow at -Z
    put(b, 0.56, 0.13, 0.30, sculptMat(0xefe6d2, { roughness: 0.9 }), 0, 0.39, -0.42);

    // Animated blanket + crisp folded white/cream sheet cuff (pivot at mattress top so scaling Y mounds smoothly!)
    const blanket = new THREE.Group();
    const purple = Math.abs(colorSeed) % 2 === 0;
    const blanketMat = sculptMat(purple ? 0x62368e : 0x922434, { roughness: 0.88 });
    const sheetMat = sculptMat(0xf0e8d6, { roughness: 0.9 });
    // Main wool blanket covering torso & legs (+Z side of bed)
    const quilt = bevelBox(0.78, 0.12, 0.84, blanketMat, 0.035);
    quilt.position.set(0, 0.06, 0.17);
    quilt.castShadow = true; quilt.receiveShadow = true;
    blanket.add(quilt);
    // Crisp folded top sheet cuff along upper edge of blanket (right under the monster's chin!)
    const cuff = bevelBox(0.80, 0.13, 0.14, sheetMat, 0.03);
    cuff.position.set(0, 0.065, -0.23);
    cuff.castShadow = true;
    blanket.add(cuff);
    blanket.position.set(0, 0.34, 0);
    b.add(blanket);

    b.userData.blanket = blanket;
    b.userData.tuck = 0; // 0 = empty flat, 1 = tucked snugly over sleeping monster
    b.position.set(wx(x + 0.5), 0.04, wz(z + 0.5));
    return b;
  }

  makeHearth(x, z) {
    const h = new THREE.Group();
    const stone = sculptMat(0x4c4656, { roughness: 0.88 });
    const dark = sculptMat(0x28222c, { roughness: 0.95 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.12, 10), dark);
    base.position.y = 0.06; h.add(base);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const s = bevelBox(0.28, 0.24, 0.22, stone, 0.035);
      s.position.set(Math.sin(a) * 0.42, 0.18, Math.cos(a) * 0.42);
      s.rotation.y = a; s.castShadow = true;
      h.add(s);
    }
    const fl = glowSprite(0xff8c30, 1.8, 0.85); fl.position.y = 0.52; h.add(fl);
    const core = bevelBox(0.36, 0.34, 0.36, new THREE.MeshStandardMaterial({ color: 0xffaa44, emissive: 0xff6a18, emissiveIntensity: 1.8 }), 0.06);
    core.position.y = 0.28; h.add(core);
    this.torchFlames.push({ fl, core, ph: x * 1.3 + z * 2.1, baseY: 0.52 });
    h.position.set(wx(x + 0.5), 0.04, wz(z + 0.5));
    return h;
  }

  makeGoldStack(x, z, sim) {
    const s = new THREE.Group();
    const fill = Math.min(1, sim.gold / Math.max(1, sim.goldCap()));
    const gold = sculptMat(0xe8b53c, { metalness: 0.88, roughness: 0.28 });
    const goldL = sculptMat(0xffdc6a, { metalness: 0.88, roughness: 0.24 });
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
    const gold = sculptMat(0xf4c444, { metalness: 0.88, roughness: 0.26, emissive: 0x4a2e00, emissiveIntensity: 0.35 });
    for (let k = 0; k < 5; k++) {
      const n = bevelBox(0.22, 0.16, 0.2, gold, 0.04);
      n.position.set((hash(k + x) - 0.5) * 0.5, 0.1 + (k > 2 ? 0.12 : 0), (hash(k * 3 + z) - 0.5) * 0.5);
      n.rotation.y = k; s.add(n);
    }
    s.position.set(wx(x + 0.5), 0.04, wz(z + 0.5));
    return s;
  }

  makeHatcheryTile(g, x, z, i) {
    const wood = sculptMat(0x6a4a2a, { roughness: 0.85 });
    const cx = wx(x + 0.5), cz = wz(z + 0.5);
    for (const [sx, sz] of [[-1, -1], [1, 1]]) {
      const p = bevelBox(0.1, 0.42, 0.1, wood, 0.015);
      p.position.set(cx + sx * 0.74, 0.24, cz + sz * 0.74);
      g.add(p);
    }
    const chicks = [];
    for (let k = 0; k < 2; k++) {
      const c = new THREE.Group();
      const body = sculptMat(k ? 0xd8b070 : 0xf0e4c8, { roughness: 0.85 });
      const b = bevelBox(0.26, 0.24, 0.32, body, 0.06); b.position.y = 0.2; c.add(b);
      const hd = bevelBox(0.16, 0.16, 0.16, body, 0.04); hd.position.set(0, 0.38, 0.13); c.add(hd);
      const beak = bevelBox(0.06, 0.04, 0.08, sculptMat(0xe89a30, { roughness: 0.6 }), 0.01); beak.position.set(0, 0.37, 0.24); c.add(beak);
      const comb = bevelBox(0.04, 0.07, 0.1, sculptMat(0xc8302a, { roughness: 0.7 }), 0.01); comb.position.set(0, 0.49, 0.12); c.add(comb);
      for (const s of [-1, 1]) {
        const e = bevelBox(0.025, 0.035, 0.025, sculptMat(0x141014, { roughness: 0.4 }), 0.004);
        e.position.set(s * 0.07, 0.41, 0.2); c.add(e);
      }
      c.position.set(cx + (k ? 0.3 : -0.3), 0.05, cz + (k ? -0.2 : 0.2));
      c.rotation.y = k * 2.2;
      g.add(c);
      chicks.push({ c, ph: hash(i + k) * 6 });
    }
    this.animated.push({
      update: (t) => {
        for (const { c, ph } of chicks) {
          const p = Math.sin(t * 3 + ph);
          c.children[2] && (c.rotation.x = Math.max(0, p) * 0.25);
          c.position.y = 0.05 + Math.abs(Math.sin(t * 5 + ph)) * 0.03;
        }
      },
    });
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

  makeTorch(dx = 0, dz = 0) {
    const t = new THREE.Group();
    const iron = sculptMat(0x2a2c34, { metalness: 0.75, roughness: 0.45 });
    const bracket = bevelBox(0.12, 0.14, 0.18, iron, 0.015);
    bracket.position.set(dx * 0.05, -0.06, dz * 0.05);
    t.add(bracket);
    const stick = bevelBox(0.08, 0.52, 0.08, sculptMat(0x4a2e18, { roughness: 0.9 }), 0.012);
    t.add(stick);
    const cup = bevelBox(0.16, 0.09, 0.16, iron, 0.015); cup.position.y = 0.24; t.add(cup);
    const fl = glowSprite(0xff9c38, 1.15, 0.85); fl.position.y = 0.42; t.add(fl);
    const core = bevelBox(0.13, 0.22, 0.13, new THREE.MeshStandardMaterial({ color: 0xffc058, emissive: 0xff7818, emissiveIntensity: 1.9 }), 0.03);
    core.position.y = 0.38; t.add(core);
    this.torchFlames.push({ fl, core, ph: Math.random() * 6.28, baseY: 0.42 });
    return t;
  }

  rebuildHighlights(sim) {
    if (this.hl) this.scene.remove(this.hl);
    const wallList = [], floorList = [];
    for (let i = 0; i < N * N; i++) {
      if (!sim.mark[i] && !sim.claimMark[i]) continue;
      const t = sim.tiles[i];
      if (t === ROCK || t === GOLD) wallList.push(i);
      else floorList.push(i);
    }
    const grp = new THREE.Group();
    this.hl = grp;
    this.hlWallGroup = new THREE.Group();
    this.hlWallGroup.scale.y = this.wallScale;
    grp.add(this.hlWallGroup);
    this.scene.add(grp);
    this.hlMeshes = [];

    const buildFrames = (parent, list, y, col) => {
      if (!list.length) return;
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
      const box = new THREE.BoxGeometry(1, 1, 1);
      const im = new THREE.InstancedMesh(box, mat, list.length * 4);
      const d = new THREE.Object3D();
      list.forEach((i, k) => {
        const x = i % N, z = Math.floor(i / N);
        const s = TILE * 0.92, w = 0.11;
        [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dz], e) => {
          d.position.set(wx(x + 0.5) + dx * s / 2, y, wz(z + 0.5) + dz * s / 2);
          d.rotation.set(0, 0, 0);
          if (dx) d.scale.set(w, 0.06, s); else d.scale.set(s, 0.06, w);
          d.updateMatrix();
          im.setMatrixAt(k * 4 + e, d.matrix);
          im.setColorAt(k * 4 + e, new THREE.Color(col));
        });
      });
      parent.add(im);
      this.hlMeshes.push(im);
    };
    // Yellow-gold dig highlights on rock/gold (including deep terrain!), cyan claim highlights on dug floor
    buildFrames(this.hlWallGroup, wallList, 2.08, 0xffe04a);
    buildFrames(grp, floorList, 0.10, 0x6ad0ff);
  }

  // ------------------------------------------------------------------ units & dedicated sleep animation
  _collectEyeMats(group) {
    const mats = [];
    group.traverse((o) => {
      if (o.isMesh && o.material && o.material.emissive && o.material.emissiveIntensity > 0.3) {
        if (!mats.some((e) => e.mat === o.material)) mats.push({ mat: o.material, base: o.material.emissiveIntensity });
      }
    });
    return mats;
  }

  _applySleepPose(v, t, uid) {
    const p = v.m.parts;
    if (!p) return;
    // Calm, relaxed tucked pose — ZERO bouncing!
    const breath = Math.sin(t * 1.8 + uid) * 0.012;
    if (p.body) {
      p.body.position.y = breath * 0.5;
      p.body.rotation.set(0, 0, 0);
    }
    if (p.head) p.head.rotation.set(0.06, Math.sin(t * 0.7 + uid) * 0.04, 0);
    if (p.leftArm) { p.leftArm.rotation.set(0.05, 0, 0.12); }
    if (p.rightArm) { p.rightArm.rotation.set(0.05, 0, -0.12); }
    if (p.leftLeg) { p.leftLeg.rotation.set(0, 0, 0); }
    if (p.rightLeg) { p.rightLeg.rotation.set(0, 0, 0); }
    // Cave lizard quadruped legs
    if (p.fl) p.fl.rotation.set(0.2, 0, 0);
    if (p.fr) p.fr.rotation.set(0.2, 0, 0);
    if (p.bl) p.bl.rotation.set(-0.2, 0, 0);
    if (p.br) p.br.rotation.set(-0.2, 0, 0);
  }

  syncUnits(sim, dt, t, heldId) {
    const alive = new Set();
    const sleepingBeds = new Map(); // tileIdx -> unit id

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
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.34, 0.44, 20),
          new THREE.MeshBasicMaterial({ color: u.team === 'hero' ? 0x5a8cff : (u.kind === 'nib' ? 0xc8a060 : 0xd0404a), transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07;
        root.add(ring);
        let carry = null;
        if (u.kind === 'nib') {
          carry = bevelBox(0.22, 0.18, 0.2, sculptMat(0xf0be42, { metalness: 0.88, roughness: 0.26 }), 0.04);
          carry.position.set(0, 0.75, 0.32); carry.visible = false; inner.add(carry);
        }
        this.unitGroup.add(root);
        v = { root, inner, m, level: u.level, ring, carry, eyeMats: this._collectEyeMats(m.group), wasSleeping: false };
        this.views.set(u.id, v);
      }

      const sleeping = u.state === 'sleep';
      v.root.visible = !u.held || u.id === heldId;

      if (sleeping) {
        // Lie flat horizontally ON the mattress with head centered on the pillow (-Z) and torso/legs tucked UNDER the blanket!
        const bedTile = u.bed >= 0 ? u.bed : (Math.floor(u.z) * N + Math.floor(u.x));
        const bx = (bedTile % N) + 0.5, bz = Math.floor(bedTile / N) + 0.5;
        sleepingBeds.set(bedTile, u.id);

        v.root.position.set(wx(bx), 0.36, wz(bz) + 0.16);
        v.inner.position.set(0, 0, 0);
        v.inner.rotation.set(-Math.PI / 2, 0, 0);
        v.m.group.rotation.y = Math.PI; // face up, head on pillow at -Z, feet at +Z under sheet!
        this._applySleepPose(v, t, u.id);

        // Dim emissive eyes while asleep
        if (!v.wasSleeping) {
          for (const em of v.eyeMats) em.mat.emissiveIntensity = Math.min(em.base, 0.15);
          v.wasSleeping = true;
        }
      } else {
        if (v.wasSleeping) {
          for (const em of v.eyeMats) em.mat.emissiveIntensity = em.base;
          v.wasSleeping = false;
        }
        v.root.position.set(wx(u.x), u.held ? 1.1 + Math.sin(t * 6) * 0.08 : 0.04, wz(u.z));
        v.inner.position.set(0, 0, 0);
        v.inner.rotation.set(u.dead ? Math.PI / 2 * Math.min(1, (u.deadT || 0) / 0.5) : 0, 0, 0);
        let f = u.face || 0;
        let df = f - v.m.group.rotation.y;
        df = Math.atan2(Math.sin(df), Math.cos(df));
        v.m.group.rotation.y += df * Math.min(1, dt * 10);

        const st = u.dead ? 'idle' : u.attackAnim > 0 ? (u.kind === 'nib' ? 'work' : 'attack') : (u.state === 'work' && u.kind === 'nib') ? 'work' : u.moving ? 'walk' : 'idle';
        // Clean attack phase 0 -> 1 per strike (NO + u.id random offset!)
        const animT = u.attackAnim > 0 ? Math.max(0, Math.min(0.999, 1 - u.attackAnim / 0.6)) / 1.7 : (t + u.id * 0.37);
        try { v.m.animate(st, animT, dt); } catch (e) { /* keep going */ }
      }

      v.ring.visible = !sleeping;
      if (v.carry) v.carry.visible = u.carry > 0;
      v.root.scale.setScalar(u.slap > 7.6 ? 1.15 : 1);
    }

    // Animate bed blankets: flat neatly-made when empty, lifted & draped snugly with gentle breathing when occupied!
    for (const [tileIdx, bed] of this.bedsByTile) {
      const occupantId = sleepingBeds.get(tileIdx);
      const targetTuck = occupantId !== undefined ? 1 : 0;
      bed.userData.tuck += (targetTuck - bed.userData.tuck) * Math.min(1, dt * 7);
      const k = bed.userData.tuck;
      const bl = bed.userData.blanket;
      if (bl) {
        const breath = k > 0.5 ? Math.sin(t * 1.8 + (occupantId || 0)) * 0.08 * k : 0;
        bl.position.y = 0.34 + k * 0.03;
        bl.scale.set(1 + k * 0.08, 1 + k * 1.55 + breath, 1 + k * 0.04);
      }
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
      const col = kind === 'feathers' ? 0xf4ecd8 : kind === 'death' ? 0x802030 : data.gold ? 0xffd24a : 0x6a5048;
      for (let k = 0; k < 5; k++) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), new THREE.MeshBasicMaterial({ color: col }));
        p.position.set(wx(data.x), kind === 'chips' ? 1.0 * this.wallScale : 0.6, wz(data.z));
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

    // Update instant tap ripples
    for (const rp of this.ripples) {
      rp.age += dt;
      const k = Math.min(1, rp.age / rp.life);
      rp.o.scale.setScalar(0.85 + k * 1.45);
      rp.o.material.opacity = 0.9 * (1 - k);
      if (rp.age >= rp.life) {
        this.fxGroup.remove(rp.o);
        rp.o.geometry.dispose();
        rp.o.material.dispose();
      }
    }
    this.ripples = this.ripples.filter((rp) => rp.age < rp.life);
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
      const hgt = u.state === 'sleep' ? 0.92 : 1.55 * (SCALE[u.kind] / 0.78) + 0.25;
      const p = this.project(u.x, hgt, u.z);
      el.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translate(-50%,-100%)';
      el.style.display = (p.x < -40 || p.x > window.innerWidth + 40) ? 'none' : '';
      const lv = el.querySelector('.lv');
      lv.style.display = showLv ? '' : 'none';
      lv.textContent = 'Lv ' + u.level;
      lv.classList.toggle('hero', u.team === 'hero');
      const hp = el.querySelector('.hp');
      hp.style.display = showHp ? '' : 'none';
      hp.querySelector('i').style.width = Math.max(0, (u.hp / u.maxHp) * 100) + '%';
      hp.classList.toggle('hero', u.team === 'hero');
      el.querySelector('.zzz').style.display = u.state === 'sleep' ? '' : 'none';
      el.style.opacity = u.dead ? '0' : '1';
    }
    if (this.tags) for (const [id, el] of this.tags) if (!want.has(id)) { el.remove(); this.tags.delete(id); }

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
    // Warm torch & hearth flame flicker
    for (const tf of this.torchFlames || []) {
      const f = 1 + Math.sin(t * 11 + tf.ph) * 0.1 + Math.sin(t * 19 + tf.ph * 2) * 0.06;
      tf.fl.scale.setScalar(f);
      tf.core.scale.set(1, f, 1);
    }
    for (const pl of this.pointLights) {
      if (pl.base > 0) pl.light.intensity = pl.base * (0.92 + Math.sin(t * 8 + pl.ph) * 0.08);
    }
    for (const d of this.dummyViews || []) {
      const up = d.userData.upper;
      d.userData.hit = Math.max(0, d.userData.hit - dt * 3);
      up.rotation.y = Math.sin(t * 1.1 + d.position.x) * 0.3;
      up.rotation.z = Math.sin(t * 3.3) * 0.04 + d.userData.hit * 0.25 * Math.sin(t * 30);
    }
    for (const hm of this.hlMeshes || []) hm.material.opacity = 0.65 + Math.sin(t * 4.5) * 0.22;
    this.updateFx(dt);
    this.renderer.render(this.scene, this.camera);
  }
}
