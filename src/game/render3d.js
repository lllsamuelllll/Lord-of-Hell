// Lord of Hell — playable 3D renderer (?v=21).
// Rich procedural gothic textures, cutaway lowered-walls top-down mode, bright gold veins,
// cozy 3x3 Den with hearth & tucked-under-the-sheet sleeping animation, tap ripples.
import * as THREE from '../../vendor/three.module.min.js';
import { buildEnvironment } from '../environment.js?v=21';
import { bevelBox, sculptMat, SM } from '../sculpt-kit.js?v=21';
import { createChamferedBoxGeometry } from '../voxel-kit.js?v=21';
import { M as LM, createDungeonHeart, createCreaturePortal, createHeroPortal } from '../models/landmarks.js?v=21';
import { createBuildScaffold } from '../models/rooms.js?v=21';
import { glowSprite } from '../models/hero-common.js?v=21';
import { createModel as createNib } from '../models/nib.js?v=21';
import { createModel as createGoblin } from '../models/goblin.js?v=21';
import { createModel as createSkeleton } from '../models/skeleton.js?v=21';
import { createModel as createLizard } from '../models/cave-lizard.js?v=21';
import { createModel as createWisp } from '../models/wisp.js?v=21';
import { createModel as createWarlock } from '../models/warlock.js?v=21';
import { createModel as createGnasher } from '../models/gnasher.js?v=21';
import { createModel as createScout } from '../models/scout.js?v=21';
import { createModel as createKnight } from '../models/knight.js?v=21';
import { createModel as createMarshal } from '../models/marshal.js?v=21';
import { N, TILE, ROCK, GOLD, DUG, OWN, HEART, PORTAL, GATE, BEDROCK, KINDS, ROOM_NAME } from './sim.js?v=21';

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
  const S = 512;

  // shared helpers -------------------------------------------------
  const rngFor = (seed) => { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => '#' + a.map((v, k) => Math.round(v + (b[k] - v) * t).toString(16).padStart(2, '0')).join('');
  // fine grain on diffuse + bump
  const grain = (g, b, seed, n, amt) => {
    const rnd = rngFor(seed);
    for (let i = 0; i < n; i++) {
      const x = rnd() * S, y = rnd() * S, r = 0.8 + rnd() * 2.2, d = rnd() > 0.5;
      g.fillStyle = d ? 'rgba(0,0,0,' + (rnd() * amt).toFixed(3) + ')' : 'rgba(255,255,255,' + (rnd() * amt * 0.6).toFixed(3) + ')';
      g.fillRect(x, y, r, r);
      if (b) { const v = d ? 70 : 200; b.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (rnd() * 0.35).toFixed(3) + ')'; b.fillRect(x, y, r, r); }
    }
  };
  // chiseled bevelled slab: lighter top-left edge, darker bottom-right edge, inner carved line
  const bevel = (g, b, x, y, w, h, lw = 4) => {
    g.lineWidth = lw;
    g.strokeStyle = 'rgba(210,214,226,0.20)';
    g.beginPath(); g.moveTo(x + lw / 2, y + h - lw); g.lineTo(x + lw / 2, y + lw / 2); g.lineTo(x + w - lw, y + lw / 2); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    g.beginPath(); g.moveTo(x + w - lw / 2, y + lw); g.lineTo(x + w - lw / 2, y + h - lw / 2); g.lineTo(x + lw, y + h - lw / 2); g.stroke();
    if (b) {
      b.fillStyle = '#cfcfcf'; b.fillRect(x + 2, y + 2, w - 4, h - 4);
      b.strokeStyle = '#8a8a8a'; b.lineWidth = 3; b.strokeRect(x + 3, y + 3, w - 6, h - 6);
    }
  };
  const rivet = (g, b, x, y, r = 5, col = '#6c707a') => {
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(x + 1.5, y + 1.5, r + 1.5, 0, 7); g.fill();
    g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = 'rgba(230,234,244,0.55)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.38, 0, 7); g.fill();
    if (b) { b.fillStyle = '#ffffff'; b.beginPath(); b.arc(x, y, r, 0, 7); b.fill(); }
  };
  const cracks = (g, b, seed, n, len, col = 'rgba(8,8,12,0.55)') => {
    const rnd = rngFor(seed);
    g.strokeStyle = col; g.lineWidth = 1.6;
    for (let k = 0; k < n; k++) {
      let x = rnd() * S, y = rnd() * S;
      g.beginPath(); if (b) b.beginPath();
      g.moveTo(x, y); if (b) b.moveTo(x, y);
      const steps = 3 + Math.floor(rnd() * 3);
      for (let s = 0; s < steps; s++) { x += (rnd() - 0.5) * len; y += (rnd() - 0.5) * len; g.lineTo(x, y); if (b) b.lineTo(x, y); }
      g.stroke(); if (b) { b.strokeStyle = '#3a3a3a'; b.lineWidth = 2; b.stroke(); }
    }
  };
  const pair = () => [mkCanvas(S), mkCanvas(S)];

  // 1. CLAIMED FLOOR — dark weathered charcoal-slate flagstones, asymmetric chiseled slabs, corner rivets
  const [cf, cb] = pair();
  {
    const g = cf.getContext('2d'), b = cb.getContext('2d');
    g.fillStyle = '#16171c'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#181818'; b.fillRect(0, 0, S, S);
    const lo = hex('#3c3e47'), hi = hex('#5a5d69'), warm = hex('#5e5850');
    const rnd = rngFor(31);
    const cols = [[0, 176, 330, 512], [0, 150, 318, 512], [0, 196, 352, 512]];
    const rows = [0, 160, 344, 512];
    for (let r = 0; r < 3; r++) {
      const y0 = rows[r], y1 = rows[r + 1];
      const xs = cols[r];
      for (let c = 0; c < xs.length - 1; c++) {
        const x = xs[c] + 5, y = y0 + 5, w = xs[c + 1] - xs[c] - 10, h = y1 - y0 - 10;
        let col = mix(lo, hi, rnd());
        if (rnd() > 0.72) col = mix(hex(col), warm, 0.45);
        g.fillStyle = col; g.fillRect(x, y, w, h);
        // mottled weathering patches
        for (let k = 0; k < 5; k++) {
          g.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,250,235,0.05)';
          g.beginPath(); g.ellipse(x + rnd() * w, y + rnd() * h, 12 + rnd() * 30, 8 + rnd() * 20, rnd() * 3, 0, 7); g.fill();
        }
        bevel(g, b, x, y, w, h, 5);
        // subtle chiseled inner trim
        g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2; g.strokeRect(x + 14, y + 14, w - 28, h - 28);
        g.strokeStyle = 'rgba(220,222,232,0.07)'; g.lineWidth = 1.5; g.strokeRect(x + 16, y + 16, w - 30, h - 30);
      }
    }
    // corner iron rivets at slab intersections
    for (const [x, y] of [[8, 8], [176, 8], [330, 8], [504, 8], [8, 160], [150, 160], [318, 160], [504, 160], [8, 344], [196, 344], [352, 344], [504, 344], [8, 504], [504, 504]]) rivet(g, b, x, y, 5.5);
    cracks(g, b, 77, 7, 40);
    grain(g, b, 101, 5200, 0.16);
  }

  // 2. DUG EARTH — matte dark cavern soil, pebbled grit, micro-stones
  const [df, db] = pair();
  {
    const g = df.getContext('2d'), b = db.getContext('2d');
    g.fillStyle = '#211a14'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#808080'; b.fillRect(0, 0, S, S);
    const rnd = rngFor(777);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * S, y = rnd() * S, r = 14 + rnd() * 46;
      g.fillStyle = rnd() > 0.5 ? 'rgba(14,11,8,0.34)' : 'rgba(46,38,30,0.26)';
      g.beginPath(); g.ellipse(x, y, r, r * 0.7, rnd() * 3, 0, 7); g.fill();
    }
    // pickaxe scrape marks
    g.strokeStyle = 'rgba(18,13,9,0.35)'; g.lineWidth = 3;
    for (let i = 0; i < 22; i++) { const x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 50, y + Math.sin(a) * 50); g.stroke(); }
    // pebbles & micro-stones
    for (let i = 0; i < 260; i++) {
      const x = rnd() * S, y = rnd() * S, r = 2 + rnd() * 7, big = r > 5.5;
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(x + 1.5, y + 1.8, r, r * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = big ? (rnd() > 0.5 ? '#383028' : '#2b2620') : (rnd() > 0.5 ? '#3d352d' : '#1d1814');
      g.beginPath(); g.ellipse(x, y, r, r * 0.8, rnd() * 3, 0, 7); g.fill();
      g.fillStyle = 'rgba(190,176,156,0.22)'; g.beginPath(); g.ellipse(x - r * 0.25, y - r * 0.3, r * 0.45, r * 0.3, 0, 0, 7); g.fill();
      b.fillStyle = big ? '#d8d8d8' : '#b0b0b0'; b.beginPath(); b.ellipse(x, y, r, r * 0.8, 0, 0, 7); b.fill();
    }
    grain(g, b, 404, 9000, 0.22);
  }

  // 3. VOLCANIC BASALT ROCK — dark faceted obsidian-basalt, chiseled facets, faint magma seams
  const [rf, rb] = pair(); const re = mkCanvas(S);
  {
    const g = rf.getContext('2d'), b = rb.getContext('2d'), e = re.getContext('2d');
    g.fillStyle = '#1d1b22'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#707070'; b.fillRect(0, 0, S, S);
    e.fillStyle = '#000000'; e.fillRect(0, 0, S, S);
    const rnd = rngFor(909);
    // jagged polygonal facets
    for (let i = 0; i < 70; i++) {
      const cx = rnd() * S, cy = rnd() * S, r = 26 + rnd() * 60, n = 5 + Math.floor(rnd() * 3);
      const pts = [];
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + rnd() * 0.4; const rr = r * (0.65 + rnd() * 0.5); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8]); }
      const v = rnd();
      const col = v > 0.66 ? 'rgba(62,60,72,0.55)' : v > 0.33 ? 'rgba(40,38,48,0.5)' : 'rgba(10,9,13,0.55)';
      const bv = v > 0.66 ? '#b4b4b4' : v > 0.33 ? '#8a8a8a' : '#484848';
      for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
        g.fillStyle = col; g.beginPath(); b.beginPath();
        pts.forEach(([px, py], k) => { if (k === 0) { g.moveTo(px + ox, py + oy); b.moveTo(px + ox, py + oy); } else { g.lineTo(px + ox, py + oy); b.lineTo(px + ox, py + oy); } });
        g.closePath(); b.closePath(); g.fill(); b.fillStyle = bv; b.fill();
        g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 2.5; g.stroke();
      }
    }
    // faint warm magma seams
    for (const pts of [[[30, 70], [120, 110], [190, 90], [280, 150]], [[180, 340], [270, 390], [400, 360], [480, 420]]]) {
      e.strokeStyle = '#c8480c'; e.lineWidth = 5; e.lineCap = 'round';
      g.strokeStyle = 'rgba(255,110,40,0.55)'; g.lineWidth = 3.5;
      e.beginPath(); g.beginPath();
      pts.forEach(([px, py], k) => { if (k === 0) { e.moveTo(px, py); g.moveTo(px, py); } else { e.lineTo(px, py); g.lineTo(px, py); } });
      e.stroke(); g.stroke();
    }
    cracks(g, b, 55, 10, 60);
    grain(g, b, 505, 7000, 0.2);
  }

  // 4. REINFORCED GOTHIC STONE-BRICK WALL — staggered ashlar blocks, deep mortar
  const [bf, bb] = pair();
  {
    const g = bf.getContext('2d'), b = bb.getContext('2d');
    g.fillStyle = '#0d0d11'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#141414'; b.fillRect(0, 0, S, S);
    const rows = 6, rh = S / rows;
    const rnd = rngFor(606);
    const lo = hex('#2a2c33'), hi = hex('#43464f');
    for (let r = 0; r < rows; r++) {
      const widths = r % 2 ? [150, 190, 172] : [200, 140, 172];
      let x0 = r % 2 ? -70 : 0;
      for (let c = 0; c < 4; c++) {
        const wdt = widths[c % widths.length];
        const x = x0 + 5, y = r * rh + 5, w = wdt - 10, h = rh - 10;
        for (const ox of [0, S, -S]) {
          if (x + ox > S || x + ox + w < 0) continue;
          g.fillStyle = mix(lo, hi, rnd()); g.fillRect(x + ox, y, w, h);
          for (let k = 0; k < 4; k++) { g.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,250,240,0.05)'; g.beginPath(); g.ellipse(x + ox + rnd() * w, y + rnd() * h, 10 + rnd() * 24, 6 + rnd() * 12, 0, 0, 7); g.fill(); }
          bevel(g, b, x + ox, y, w, h, 6);
          // chisel marks
          g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1.5;
          for (let k = 0; k < 3; k++) { const cx = x + ox + 16 + rnd() * (w - 40), cy = y + 12 + rnd() * (h - 24); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 14 + rnd() * 10, cy + (rnd() - 0.5) * 6); g.stroke(); }
        }
        x0 += wdt;
      }
    }
    cracks(g, b, 66, 6, 36);
    grain(g, b, 607, 6000, 0.16);
  }

  // 5. GOLD VEIN ROCK — dark basalt with gold streaks (ore itself is 3D faceted nuggets)
  const [gf, gb] = pair(); const ge = mkCanvas(S);
  {
    const g = gf.getContext('2d'), b = gb.getContext('2d'), e = ge.getContext('2d');
    g.drawImage(rf, 0, 0); b.drawImage(rb, 0, 0);
    e.fillStyle = '#000000'; e.fillRect(0, 0, S, S);
    const veins = [
      [[10, 80], [140, 140], [260, 100], [410, 190], [500, 170]],
      [[30, 320], [180, 270], [320, 360], [480, 310]],
      [[100, 10], [140, 180], [90, 360], [160, 500]],
      [[340, 20], [390, 230], [320, 470]],
    ];
    for (const pts of veins) {
      g.strokeStyle = '#b8861e'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round';
      e.strokeStyle = '#6a4408'; e.lineWidth = 10; e.lineCap = 'round'; e.lineJoin = 'round';
      g.beginPath(); e.beginPath();
      pts.forEach(([px, py], k) => { if (k === 0) { g.moveTo(px, py); e.moveTo(px, py); } else { g.lineTo(px, py); e.lineTo(px, py); } });
      g.stroke(); e.stroke();
      g.strokeStyle = '#ffd45a'; g.lineWidth = 4; g.stroke();
    }
  }

  // 6. DEN / LAIR — crimson rug with gold-embroidered trim over charcoal-slate stone border
  const [dnf, dnb] = pair();
  {
    const g = dnf.getContext('2d'), b = dnb.getContext('2d');
    g.drawImage(cf, 0, 0); b.drawImage(cb, 0, 0);
    const B = 64; // stone border width
    // rug shadow on stone
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(B - 4, B - 2, S - 2 * B + 12, S - 2 * B + 12);
    g.fillStyle = '#6e1420'; g.fillRect(B, B, S - 2 * B, S - 2 * B);
    // woven texture
    const rnd = rngFor(701);
    for (let y = B; y < S - B; y += 4) { g.fillStyle = (y / 4) % 2 ? 'rgba(0,0,0,0.07)' : 'rgba(255,120,120,0.05)'; g.fillRect(B, y, S - 2 * B, 2); }
    for (let x = B; x < S - B; x += 4) { g.fillStyle = (x / 4) % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,140,120,0.035)'; g.fillRect(x, B, 2, S - 2 * B); }
    for (let k = 0; k < 400; k++) { g.fillStyle = rnd() > 0.5 ? 'rgba(40,4,8,0.18)' : 'rgba(170,50,60,0.12)'; g.fillRect(B + rnd() * (S - 2 * B), B + rnd() * (S - 2 * B), 3, 2); }
    // subtle central medallion
    g.strokeStyle = 'rgba(190,140,60,0.22)'; g.lineWidth = 4;
    g.beginPath(); g.arc(S / 2, S / 2, 90, 0, 7); g.stroke();
    g.beginPath(); g.arc(S / 2, S / 2, 60, 0, 7); g.stroke();
    // gold embroidered trim
    const gold = (lw, inset, col) => { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(inset, inset, S - 2 * inset, S - 2 * inset); };
    gold(9, B + 12, '#a87a26'); gold(4, B + 12, '#e2b24c');
    gold(3, B + 28, '#c99838');
    // embroidered corner flourishes
    for (const [cx, cy, sx, sy] of [[B + 12, B + 12, 1, 1], [S - B - 12, B + 12, -1, 1], [B + 12, S - B - 12, 1, -1], [S - B - 12, S - B - 12, -1, -1]]) {
      g.fillStyle = '#e2b24c'; g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4); g.fillRect(-9, -9, 18, 18); g.restore();
      g.fillStyle = '#6e1420'; g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4); g.fillRect(-4, -4, 8, 8); g.restore();
      g.strokeStyle = '#d8a840'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(cx + sx * 26, cy + sy * 8); g.quadraticCurveTo(cx + sx * 30, cy + sy * 30, cx + sx * 8, cy + sy * 26); g.stroke();
    }
    // corner stone posts on the slate border
    for (const [cx, cy] of [[32, 32], [S - 32, 32], [32, S - 32], [S - 32, S - 32]]) {
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(cx - 20, cy - 18, 44, 44);
      g.fillStyle = '#3a3d46'; g.fillRect(cx - 22, cy - 22, 44, 44);
      bevel(g, null, cx - 22, cy - 22, 44, 44, 5);
      g.fillStyle = '#4a4d57'; g.fillRect(cx - 14, cy - 14, 28, 28);
    }
    b.fillStyle = '#e0e0e0'; b.fillRect(B, B, S - 2 * B, S - 2 * B);
    b.fillStyle = '#f4f4f4'; for (const [cx, cy] of [[32, 32], [S - 32, 32], [32, S - 32], [S - 32, S - 32]]) b.fillRect(cx - 22, cy - 22, 44, 44);
  }

  // 7. HATCHERY — dark cavern soil with tufts of golden straw, weathered timber curb border
  const [hf, hb] = pair();
  {
    const g = hf.getContext('2d'), b = hb.getContext('2d');
    g.drawImage(df, 0, 0); b.drawImage(db, 0, 0);
    const rnd = rngFor(808);
    const tuft = (cx, cy, s) => {
      b.fillStyle = '#b8b8b8'; b.beginPath(); b.ellipse(cx, cy, 46 * s, 36 * s, 0, 0, 7); b.fill();
      for (let k = 0; k < 46; k++) {
        const a = rnd() * Math.PI * 2, len = (22 + rnd() * 30) * s;
        const x0 = cx + (rnd() - 0.5) * 16 * s, y0 = cy + (rnd() - 0.5) * 12 * s;
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(x0 + 2, y0 + 2); g.lineTo(x0 + Math.cos(a) * len + 2, y0 + Math.sin(a) * len * 0.8 + 2); g.stroke();
        const v = rnd();
        g.strokeStyle = v > 0.66 ? '#d8b25a' : v > 0.33 ? '#b8903e' : '#8e6c2a'; g.lineWidth = 2.6;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * len, y0 + Math.sin(a) * len * 0.8); g.stroke();
      }
    };
    for (const [cx, cy] of [[150, 150], [360, 140], [250, 260], [140, 370], [370, 360]]) tuft(cx, cy, 1);
    for (const [cx, cy] of [[256, 90], [90, 256], [420, 256], [256, 420]]) tuft(cx, cy, 0.7);
    // loose straw
    for (let i = 0; i < 70; i++) { const x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI, len = 14 + rnd() * 26; g.strokeStyle = rnd() > 0.5 ? 'rgba(200,160,80,0.7)' : 'rgba(150,115,50,0.7)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); }
    // timber curb border
    const T = 40;
    const wood = (x, y, w, h, horiz) => {
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x + 4, y + 5, w, h);
      const grd = horiz ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0);
      grd.addColorStop(0, '#6a4a2c'); grd.addColorStop(0.5, '#553a22'); grd.addColorStop(1, '#3a2616');
      g.fillStyle = grd; g.fillRect(x, y, w, h);
      g.strokeStyle = 'rgba(20,10,4,0.4)'; g.lineWidth = 1.6;
      for (let k = 0; k < 4; k++) { g.beginPath(); if (horiz) { const yy = y + 6 + k * 8; g.moveTo(x, yy); g.bezierCurveTo(x + w * 0.3, yy + 3, x + w * 0.6, yy - 3, x + w, yy); } else { const xx = x + 6 + k * 8; g.moveTo(xx, y); g.bezierCurveTo(xx + 3, y + h * 0.3, xx - 3, y + h * 0.6, xx, y + h); } g.stroke(); }
      b.fillStyle = '#e6e6e6'; b.fillRect(x, y, w, h);
    };
    wood(0, 0, S, T, true); wood(0, S - T, S, T, true); wood(0, 0, T, S, false); wood(S - T, 0, T, S, false);
    for (const [cx, cy] of [[20, 20], [S - 20, 20], [20, S - 20], [S - 20, S - 20]]) { g.fillStyle = '#74502f'; g.fillRect(cx - 22, cy - 22, 44, 44); bevel(g, b, cx - 22, cy - 22, 44, 44, 4); rivet(g, null, cx, cy, 5, '#3a3028'); }
  }

  // 8. TRAINING ROOM — dark charcoal battle stone, inlaid concentric bronze target rings, radial crossbars, riveted corner plates
  const [tf, tb] = pair();
  {
    const g = tf.getContext('2d'), b = tb.getContext('2d');
    g.drawImage(cf, 0, 0); b.drawImage(cb, 0, 0);
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, S, S);
    const C = S / 2;
    const bronze = (r, lw) => {
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = lw + 3; g.beginPath(); g.arc(C + 2, C + 2, r, 0, 7); g.stroke();
      g.strokeStyle = '#6e4e22'; g.lineWidth = lw; g.beginPath(); g.arc(C, C, r, 0, 7); g.stroke();
      g.strokeStyle = '#b98a42'; g.lineWidth = lw * 0.55; g.beginPath(); g.arc(C, C, r, 0, 7); g.stroke();
      g.strokeStyle = '#e0b366'; g.lineWidth = lw * 0.18; g.beginPath(); g.arc(C, C, r - lw * 0.2, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
      b.strokeStyle = '#f0f0f0'; b.lineWidth = lw; b.beginPath(); b.arc(C, C, r, 0, 7); b.stroke();
    };
    // radial crossbars (under rings)
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2;
      g.save(); g.translate(C, C); g.rotate(a);
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(40, -9, 206, 22);
      g.fillStyle = '#7a5828'; g.fillRect(36, -11, 206, 22);
      g.fillStyle = '#b98a42'; g.fillRect(36, -8, 206, 10);
      g.fillStyle = '#e0b366'; g.fillRect(36, -8, 206, 3);
      b.fillStyle = '#eeeeee'; b.fillRect(36, -11, 206, 22);
      g.restore();
    }
    bronze(196, 16); bronze(112, 14);
    // center hub
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(C + 2, C + 2, 40, 0, 7); g.fill();
    g.fillStyle = '#7a5828'; g.beginPath(); g.arc(C, C, 40, 0, 7); g.fill();
    g.fillStyle = '#2e3038'; g.beginPath(); g.arc(C, C, 28, 0, 7); g.fill();
    g.strokeStyle = '#c9984e'; g.lineWidth = 4; g.beginPath(); g.arc(C, C, 28, 0, 7); g.stroke();
    b.fillStyle = '#f0f0f0'; b.beginPath(); b.arc(C, C, 40, 0, 7); b.fill();
    // riveted corner plates
    for (const [cx, cy] of [[44, 44], [S - 44, 44], [44, S - 44], [S - 44, S - 44]]) {
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(cx - 28, cy - 26, 62, 62);
      g.fillStyle = '#33363e'; g.fillRect(cx - 31, cy - 31, 62, 62);
      g.strokeStyle = '#5a5e68'; g.lineWidth = 3; g.strokeRect(cx - 31, cy - 31, 62, 62);
      bevel(g, b, cx - 31, cy - 31, 62, 62, 4);
      for (const [ox, oy] of [[-19, -19], [19, -19], [-19, 19], [19, 19]]) rivet(g, b, cx + ox, cy + oy, 5);
      rivet(g, b, cx, cy, 6, '#7a5a2c');
    }
  }

  // 9. VAULT / TREASURY — gold-trimmed glossy dark obsidian panels, gleaming inlaid coin pockets
  const [vf, vb] = pair();
  {
    const g = vf.getContext('2d'), b = vb.getContext('2d');
    g.fillStyle = '#0a0a0e'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#303030'; b.fillRect(0, 0, S, S);
    const goldBar = (x, y, w, h) => {
      const horiz = w > h;
      const grd = horiz ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0);
      grd.addColorStop(0, '#8a6420'); grd.addColorStop(0.3, '#e8bc52'); grd.addColorStop(0.55, '#f6d878'); grd.addColorStop(0.8, '#b98a2c'); grd.addColorStop(1, '#6e4e16');
      g.fillStyle = grd; g.fillRect(x, y, w, h);
      b.fillStyle = '#ffffff'; b.fillRect(x, y, w, h);
    };
    const T = 34;
    goldBar(0, 0, S, T); goldBar(0, S - T, S, T); goldBar(0, 0, T, S); goldBar(S - T, 0, T, S);
    // obsidian panels (2x2) with gold seams
    const inner0 = T + 6, mid = S / 2, gap = 9;
    const panel = (x, y, w, h) => {
      const grd = g.createLinearGradient(x, y, x + w, y + h);
      grd.addColorStop(0, '#1c1d26'); grd.addColorStop(0.5, '#101117'); grd.addColorStop(1, '#1a1b23');
      g.fillStyle = grd; g.fillRect(x, y, w, h);
      // glossy diagonal sheen
      g.fillStyle = 'rgba(170,180,215,0.06)'; g.beginPath(); g.moveTo(x, y + h * 0.7); g.lineTo(x + w * 0.7, y); g.lineTo(x + w, y); g.lineTo(x, y + h); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(200,205,230,0.10)'; g.lineWidth = 3; g.strokeRect(x + 3, y + 3, w - 6, h - 6);
      b.fillStyle = '#c8c8c8'; b.fillRect(x, y, w, h);
    };
    const pw = mid - gap / 2 - inner0;
    goldBar(inner0 - 4, mid - gap / 2 - 2, S - 2 * inner0 + 8, gap + 4);
    goldBar(mid - gap / 2 - 2, inner0 - 4, gap + 4, S - 2 * inner0 + 8);
    panel(inner0, inner0, pw, pw); panel(mid + gap / 2, inner0, pw, pw);
    panel(inner0, mid + gap / 2, pw, pw); panel(mid + gap / 2, mid + gap / 2, pw, pw);
    // inlaid coin pockets
    const coin = (cx, cy, r) => {
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.ellipse(cx + 2, cy + 3, r, r * 0.8, 0, 0, 7); g.fill();
      const grd = g.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
      grd.addColorStop(0, '#ffe9a0'); grd.addColorStop(0.55, '#e0b040'); grd.addColorStop(1, '#8a6018');
      g.fillStyle = grd; g.beginPath(); g.ellipse(cx, cy, r, r * 0.82, 0, 0, 7); g.fill();
      g.strokeStyle = '#7a5414'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(cx, cy, r * 0.66, r * 0.52, 0, 0, 7); g.stroke();
      b.fillStyle = '#ffffff'; b.beginPath(); b.ellipse(cx, cy, r, r * 0.82, 0, 0, 7); b.fill();
    };
    const pocket = (cx, cy) => {
      g.fillStyle = '#07070a'; g.beginPath(); g.ellipse(cx, cy, 62, 46, 0, 0, 7); g.fill();
      g.strokeStyle = '#a87c28'; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, cy, 62, 46, 0, 0, 7); g.stroke();
      b.fillStyle = '#505050'; b.beginPath(); b.ellipse(cx, cy, 62, 46, 0, 0, 7); b.fill();
      for (const [ox, oy, r] of [[-26, 8, 19], [4, 14, 20], [28, 4, 18], [-12, -10, 19], [16, -12, 18], [0, 0, 21]]) coin(cx + ox, cy + oy, r);
    };
    pocket(inner0 + pw * 0.5, inner0 + pw * 0.5);
    pocket(mid + gap / 2 + pw * 0.5, mid + gap / 2 + pw * 0.5);
    // small coin stacks in the other panels
    for (const [cx, cy] of [[mid + gap / 2 + pw * 0.5, inner0 + pw * 0.5], [inner0 + pw * 0.5, mid + gap / 2 + pw * 0.5]]) {
      coin(cx - 22, cy + 10, 20); coin(cx + 20, cy + 14, 20); coin(cx, cy - 16, 20); coin(cx + 2, cy + 2, 18);
    }
    // corner studs on gold frame
    for (const [cx, cy] of [[T / 2, T / 2], [S - T / 2, T / 2], [T / 2, S - T / 2], [S - T / 2, S - T / 2]]) rivet(g, b, cx, cy, 7, '#caa04a');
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

// Box-projected UVs (top/bottom from XZ, sides from horizontal axis + Y) so procedural textures map onto tiles & walls.
function addBoxUVs(g) {
  const pos = g.getAttribute('position'), nor = g.getAttribute('normal');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    if (ny >= nx && ny >= nz) { uv[i * 2] = x + 0.5; uv[i * 2 + 1] = z + 0.5; }
    else if (nx >= nz) { uv[i * 2] = z + 0.5; uv[i * 2 + 1] = y + 0.5; }
    else { uv[i * 2] = x + 0.5; uv[i * 2 + 1] = y + 0.5; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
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
    r.toneMappingExposure = 1.25;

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
    scene.add(new THREE.HemisphereLight(0xb8b4ae, 0x2a2420, 1.0));
    const key = new THREE.DirectionalLight(0xffe0b5, 1.85);
    key.position.set(11, 24, 13);
    key.intensity = 2.1;
    key.castShadow = true;
    key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    key.shadow.camera.near = 2; key.shadow.camera.far = 75;
    key.shadow.camera.left = -26; key.shadow.camera.right = 26; key.shadow.camera.top = 26; key.shadow.camera.bottom = -26;
    key.shadow.bias = -0.0006;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9fb0d8, 0.55);
    rim.position.set(-14, 9, -12);
    scene.add(rim);

    // Pooled warm flickering dungeon torch/hearth point lights (fast on mobile)
    this.pointLights = [];
    for (let k = 0; k < 10; k++) {
      const pl = new THREE.PointLight(0xff9a3c, 0, 8.5, 1.7);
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

    const geo = addBoxUVs(createChamferedBoxGeometry(1, 0.06));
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
      color: 0x7c7a86,
      map: this.tex.rock.map,
      bumpMap: this.tex.rock.bump,
      bumpScale: 0.08,
      emissive: 0xff5a18,
      emissiveMap: this.tex.rock.emissive,
      emissiveIntensity: 0.45,
      roughness: 0.88,
      metalness: 0.06,
    });
    const rockPal = [0xffffff, 0xe4e2ea, 0xd2d0da, 0xeeecf2];
    const rock = mk(this.wallGroup, buckets.rock, rockMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      const hgt = sim.tiles[i] === BEDROCK ? 2.15 : 1.78 + hash(i) * 0.22;
      d.position.set(wx(x + 0.5), hgt / 2, wz(z + 0.5));
      d.rotation.set(0, 0, 0);
      d.scale.set(TILE - 0.03, hgt, TILE - 0.03);
    });
    if (rock) buckets.rock.forEach((i, k) => rock.setColorAt(k, new THREE.Color(sim.tiles[i] === BEDROCK ? 0x4a4052 : rockPal[Math.floor(hash(i * 3.1) * rockPal.length)])));

    const cragList = buckets.rock.filter((i) => sim.tiles[i] !== BEDROCK);
    // Faceted jagged rock clusters layered on rock tops (dodecahedra, instanced)
    if (cragList.length) {
      const dodeca = new THREE.DodecahedronGeometry(0.5, 0);
      const cm = new THREE.InstancedMesh(dodeca, rockMat, cragList.length * 3);
      cm.castShadow = true; cm.receiveShadow = true;
      cm.userData.tileOf = [];
      cragList.forEach((i, k) => {
        const x = i % N, z = Math.floor(i / N);
        const top = 1.78 + hash(i) * 0.22;
        for (let c = 0; c < 3; c++) {
          const ox = (hash(i * 5 + c * 1.7) - 0.5) * 0.8, oz = (hash(i * 7 + c * 3.1) - 0.5) * 0.8;
          const sc = c === 0 ? 0.95 : 0.62 + hash(i + c * 9) * 0.25;
          dummy.position.set(wx(x + 0.5) + ox, top - 0.12 + (c === 0 ? 0.08 : 0.02) + hash(i + c) * 0.08, wz(z + 0.5) + oz);
          dummy.rotation.set(hash(i * 3 + c) * 1.5, hash(i * 2 + c) * 3.1, hash(i * 11 + c) * 1.2);
          dummy.scale.set(sc, sc * (0.55 + hash(i * 4 + c) * 0.2), sc * 0.95);
          dummy.updateMatrix();
          cm.setMatrixAt(k * 3 + c, dummy.matrix);
          cm.setColorAt(k * 3 + c, new THREE.Color(c === 0 ? 0xf2f0f6 : c === 1 ? 0xd8d6e0 : 0xe6e4ec));
          cm.userData.tileOf[k * 3 + c] = i;
        }
      });
      dummy.rotation.set(0, 0, 0);
      this.wallGroup.add(cm);
    }

    // Carved gothic brick masonry facings on rock walls bordering claimed dungeon rooms
    if (brickFaces.length) {
      const brickMat = new THREE.MeshStandardMaterial({
        color: 0xd6d4dc,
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
      // Chiseled stone top cornice cap + stepped base plinth along claimed-floor borders
      const trimMat = new THREE.MeshStandardMaterial({ color: 0x4a4d57, map: this.tex.brick.map, bumpMap: this.tex.brick.bump, bumpScale: 0.04, roughness: 0.78, metalness: 0.06 });
      const trimBox = addBoxUVs(new THREE.BoxGeometry(1, 1, 1));
      const addTrim = (count, fn) => {
        const m = new THREE.InstancedMesh(trimBox, trimMat, count);
        m.castShadow = true; m.receiveShadow = true;
        m.userData.tileOf = [];
        let k = 0;
        brickFaces.forEach((f) => { fn(f, (px, py, pz, sx, sy, sz) => { dummy.position.set(px, py, pz); dummy.rotation.set(0, 0, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); m.userData.tileOf[k] = f.i; k++; }); });
        this.wallGroup.add(m);
      };
      const facePos = (f, out) => [wx(f.x + 0.5) + f.dx * (TILE * 0.5 + out), wz(f.z + 0.5) + f.dz * (TILE * 0.5 + out)];
      const dims = (f, depth, len) => f.dx !== 0 ? [depth, len] : [len, depth];
      addTrim(brickFaces.length, (f, put) => { const [px, pz] = facePos(f, 0.07); const [sx, sz] = dims(f, 0.2, TILE + 0.02); put(px, 1.80, pz, sx, 0.17, sz); });
      addTrim(brickFaces.length * 2, (f, put) => {
        const [ax, az] = facePos(f, 0.06); const [sx1, sz1] = dims(f, 0.18, TILE + 0.02); put(ax, 0.17, az, sx1, 0.34, sz1);
        const [bx, bz] = facePos(f, 0.13); const [sx2, sz2] = dims(f, 0.32, TILE + 0.02); put(bx, 0.06, bz, sx2, 0.12, sz2);
      });
    }

    // --- GOLD VEIN ROCK WALLS (bright unmistakable metallic gold veins & large gleaming ore chunks on top & sides!)
    const goldRockMat = new THREE.MeshStandardMaterial({
      color: 0xb0aeb8,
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
      // Faceted gleaming metallic gold ore clusters nestled into basalt crevices on top AND sides
      const gm = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.14, emissive: 0x8a6410, emissiveIntensity: 0.8 });
      const goldCols = [0xffd84a, 0xffe26a, 0xffdc55, 0xffe880];
      const PER = 17; // 3 top clusters x 3 nuggets + 4 sides x 2 nuggets
      const nug = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), gm, buckets.goldrock.length * PER);
      nug.castShadow = true;
      nug.userData.tileOf = [];
      buckets.goldrock.forEach((i, k) => {
        const x = i % N, z = Math.floor(i / N);
        const cx = wx(x + 0.5), cz = wz(z + 0.5);
        let n = 0;
        const put = (px, py, pz, sc, syk = 1) => {
          dummy.position.set(px, py, pz);
          dummy.rotation.set(hash(i * 1.3 + n) * 3.1, hash(i * 2.7 + n) * 3.1, hash(i * 3.9 + n) * 3.1);
          dummy.scale.set(sc, sc * syk, sc * (0.85 + hash(i + n) * 0.3));
          dummy.updateMatrix();
          nug.setMatrixAt(k * PER + n, dummy.matrix);
          nug.setColorAt(k * PER + n, new THREE.Color(goldCols[Math.floor(hash(i * 5 + n) * goldCols.length)]));
          nug.userData.tileOf[k * PER + n] = i;
          n++;
        };
        // top clusters
        for (let c = 0; c < 3; c++) {
          const ang = c * 2.1 + hash(i) * 3;
          const rad = c === 0 ? 0.05 : 0.42;
          const gx = cx + Math.cos(ang) * rad, gz = cz + Math.sin(ang) * rad;
          const base = c === 0 ? 0.46 : 0.34;
          put(gx, 1.90, gz, base, 0.8);
          for (let q = 0; q < 2; q++) {
            const a2 = hash(i * 7 + c * 3 + q) * 6.28;
            put(gx + Math.cos(a2) * base * 0.75, 1.86, gz + Math.sin(a2) * base * 0.75, base * 0.62, 0.75);
          }
        }
        // side clusters on all 4 faces
        for (let c = 0; c < 4; c++) {
          const a = c * Math.PI / 2;
          const nx = Math.sin(a), nz = Math.cos(a);
          const off = (hash(i * 3 + c) - 0.5) * 0.5;
          const py = 0.7 + hash(i * 3.3 + c) * 0.6;
          const fx = cx + nx * (TILE * 0.49) + nz * off, fz = cz + nz * (TILE * 0.49) - nx * off;
          put(fx, py, fz, 0.40, 0.9);
          if (c % 2 === 0) put(fx + nz * 0.26, py - 0.28, fz - nx * 0.26, 0.26, 0.9);
          else put(fx - nz * 0.24, py + 0.3, fz + nx * 0.24, 0.24, 0.9);
        }
        while (n < PER) put(cx, -5, cz, 0.001); // hide unused slots
      });
      dummy.rotation.set(0, 0, 0);
      this.wallGroup.add(nug);
    }

    // --- DUG EARTH FLOOR
    const dugMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, map: this.tex.dug.map, bumpMap: this.tex.dug.bump, bumpScale: 0.06, roughness: 0.95, metalness: 0.0,
    });
    const dug = mk(this.terrainGroup, buckets.dug, dugMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      d.position.set(wx(x + 0.5), -0.06, wz(z + 0.5)); d.rotation.set(0, 0, 0);
      d.scale.set(TILE - 0.03, 0.14, TILE - 0.03);
    }, false);
    if (dug) buckets.dug.forEach((i, k) => dug.setColorAt(k, new THREE.Color([0xffffff, 0xece6de, 0xf6f0e8][Math.floor(hash(i * 2.3) * 3)])));

    // --- CLAIMED DUNGEON FLAGSTONES
    const ownMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, map: this.tex.claimed.map, bumpMap: this.tex.claimed.bump, bumpScale: 0.07, roughness: 0.72, metalness: 0.06,
    });
    const own = mk(this.terrainGroup, buckets.own, ownMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      const yOff = (hash(i * 5.7) - 0.5) * 0.018;
      d.position.set(wx(x + 0.5), -0.04 + yOff, wz(z + 0.5)); d.rotation.set(0, 0, 0);
      d.scale.set(TILE - 0.05, 0.16, TILE - 0.05);
    }, false);
    if (own) buckets.own.forEach((i, k) => own.setColorAt(k, new THREE.Color([0xffffff, 0xf0ece6, 0xe6e6ea, 0xf6f0e4][Math.floor(hash(i * 1.9) * 4)])));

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
    addRoomFloor(buckets.vault, this.tex.vault, 0.32, 0.45);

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
          if (lightAnchors.length < this.pointLights.length && torchCount % 2 === 0) {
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
    }
    while (this.fx.length > 60) { const old = this.fx.shift(); this.fxGroup.remove(old.o); }
    if (kind === 'dummyhit') {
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
