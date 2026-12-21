// Lord of Hell — playable 3D renderer (?v=43 Infernal Citadel).
// Rich procedural gothic textures, cutaway lowered-walls top-down mode, bright gold veins,
// cozy 3x3 Den with hearth & tucked-under-the-sheet sleeping animation, tap ripples.
import * as THREE from '../../vendor/three.module.min.js';
import { buildEnvironment } from '../environment.js?v=43';
import { bevelBox, sculptMat, SM } from '../sculpt-kit.js?v=43';
import { createChamferedBoxGeometry } from '../voxel-kit.js?v=43';
import { M as LM, createDungeonHeart, createCreaturePortal, createHeroPortal } from '../models/landmarks.js?v=43';
import { createBuildScaffold } from '../models/rooms.js?v=43';
import { glowSprite } from '../models/hero-common.js?v=43';
import { createModel as createNib } from '../models/nib.js?v=43';
import { createModel as createGoblin } from '../models/goblin.js?v=43';
import { createModel as createSkeleton } from '../models/skeleton.js?v=43';
import { createModel as createLizard } from '../models/cave-lizard.js?v=43';
import { createModel as createWisp } from '../models/wisp.js?v=43';
import { createModel as createWarlock } from '../models/warlock.js?v=43';
import { createModel as createGnasher } from '../models/gnasher.js?v=43';
import { createModel as createScout } from '../models/scout.js?v=43';
import { createModel as createKnight } from '../models/knight.js?v=43';
import { createModel as createMarshal } from '../models/marshal.js?v=43';
import { N, TILE, ROCK, GOLD, DUG, OWN, HEART, PORTAL, GATE, BEDROCK, KINDS, ROOM_NAME } from './sim.js?v=43';

const MAKERS = { nib: createNib, goblin: createGoblin, skeleton: createSkeleton, lizard: createLizard, wisp: createWisp, warlock: createWarlock, gnasher: createGnasher, scout: createScout, knight: createKnight, marshal: createMarshal };
const SCALE = { nib: 0.82, goblin: 0.78, skeleton: 0.8, lizard: 0.78, wisp: 0.7, warlock: 0.74, gnasher: 0.8, scout: 0.8, knight: 0.82, marshal: 0.8 };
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
  t.userData = { _shared: true };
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

  // 1. CLAIMED FLOOR (?v=43 Option A — Infernal Citadel) — one beveled obsidian-slate flagstone per tile,
  //    hairline cracks, recessed border groove and subtle antique-bronze corner filigree (+ roughness map so bronze glints).
  const [cf, cb] = pair(); const cr = mkCanvas(S);
  {
    const g = cf.getContext('2d'), b = cb.getContext('2d'), q = cr.getContext('2d');
    g.fillStyle = '#0b0b0f'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#101010'; b.fillRect(0, 0, S, S);
    q.fillStyle = '#e0e0e0'; q.fillRect(0, 0, S, S);
    const M = 14, x0 = M, y0 = M, x1 = S - M, y1 = S - M;
    const grd = g.createLinearGradient(x0, y0, x1, y1);
    grd.addColorStop(0, '#2c2c35'); grd.addColorStop(0.5, '#22222a'); grd.addColorStop(1, '#1b1b22');
    g.fillStyle = grd; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    q.fillStyle = '#8c8c8c'; q.fillRect(x0, y0, x1 - x0, y1 - y0); // polished obsidian = lower roughness
    const rnd = rngFor(4127);
    // obsidian grain: dark clouds + faint glassy streaks
    for (let k = 0; k < 40; k++) {
      const px = x0 + rnd() * (x1 - x0), py = y0 + rnd() * (y1 - y0), rr = 16 + rnd() * 60;
      g.fillStyle = rnd() > 0.45 ? 'rgba(6,6,10,0.16)' : 'rgba(110,106,130,0.05)';
      g.beginPath(); g.ellipse(px, py, rr, rr * (0.35 + rnd() * 0.5), rnd() * 3, 0, 7); g.fill();
    }
    g.lineWidth = 1;
    for (let k = 0; k < 26; k++) {
      const px = x0 + rnd() * (x1 - x0), py = y0 + rnd() * (y1 - y0), a = -0.6 + rnd() * 0.4, l = 30 + rnd() * 90;
      g.strokeStyle = 'rgba(160,156,190,' + (0.04 + rnd() * 0.05).toFixed(3) + ')';
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke();
    }
    // beveled slab edge
    const bw = 16;
    const quad = (pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
    quad([[x0, y0], [x1, y0], [x1 - bw, y0 + bw], [x0 + bw, y0 + bw]], 'rgba(150,150,176,0.26)');
    quad([[x0, y0], [x0 + bw, y0 + bw], [x0 + bw, y1 - bw], [x0, y1]], 'rgba(120,120,150,0.17)');
    quad([[x1, y0], [x1, y1], [x1 - bw, y1 - bw], [x1 - bw, y0 + bw]], 'rgba(0,0,0,0.38)');
    quad([[x0, y1], [x0 + bw, y1 - bw], [x1 - bw, y1 - bw], [x1, y1]], 'rgba(0,0,0,0.5)');
    b.fillStyle = '#d8d8d8'; b.fillRect(x0, y0, x1 - x0, y1 - y0);
    b.fillStyle = '#909090'; b.fillRect(x0, y0, x1 - x0, 6); b.fillRect(x0, y0, 6, y1 - y0);
    b.fillStyle = '#7a7a7a'; b.fillRect(x0, y1 - 6, x1 - x0, 6); b.fillRect(x1 - 6, y0, 6, y1 - y0);
    // recessed inner border groove (fine double line)
    const gi = 46;
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 3; g.strokeRect(gi, gi, S - gi * 2, S - gi * 2);
    g.strokeStyle = 'rgba(150,146,170,0.14)'; g.lineWidth = 1; g.strokeRect(gi + 2.5, gi + 2.5, S - gi * 2 - 5, S - gi * 2 - 5);
    b.strokeStyle = '#6a6a6a'; b.lineWidth = 3; b.strokeRect(gi, gi, S - gi * 2, S - gi * 2);
    // antique-bronze corner filigree (scrolls + small fleur at each corner)
    const bronze = (fn) => {
      g.save(); g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 5; g.lineCap = 'round'; fn(g); g.restore();
      g.save(); g.strokeStyle = '#8a6430'; g.lineWidth = 2.6; g.lineCap = 'round'; fn(g); g.restore();
      g.save(); g.strokeStyle = 'rgba(232,190,110,0.55)'; g.lineWidth = 1; g.lineCap = 'round'; g.translate(-0.6, -0.6); fn(g); g.restore();
      b.save(); b.strokeStyle = '#f4f4f4'; b.lineWidth = 3; fn(b); b.restore();
      q.save(); q.strokeStyle = '#3a3a3a'; q.lineWidth = 4; fn(q); q.restore();
    };
    for (let c = 0; c < 4; c++) {
      const ox = c % 2 ? S : 0, oy = c > 1 ? S : 0, sx = c % 2 ? -1 : 1, sy = c > 1 ? -1 : 1;
      bronze((ctx) => {
        ctx.save(); ctx.translate(ox, oy); ctx.scale(sx, sy);
        ctx.beginPath(); ctx.moveTo(gi, gi + 70); ctx.lineTo(gi, gi); ctx.lineTo(gi + 70, gi); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(gi + 8, gi + 8); ctx.quadraticCurveTo(gi + 40, gi + 10, gi + 44, gi + 30); ctx.quadraticCurveTo(gi + 44, gi + 44, gi + 32, gi + 40); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(gi + 8, gi + 8); ctx.quadraticCurveTo(gi + 10, gi + 40, gi + 30, gi + 44); ctx.quadraticCurveTo(gi + 44, gi + 44, gi + 40, gi + 32); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(gi + 70, gi); ctx.quadraticCurveTo(gi + 86, gi + 6, gi + 96, gi - 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(gi, gi + 70); ctx.quadraticCurveTo(gi + 6, gi + 86, gi - 2, gi + 96); ctx.stroke();
        ctx.beginPath(); ctx.arc(gi + 22, gi + 22, 4, 0, 7); ctx.stroke();
        ctx.restore();
      });
    }
    // hairline cracks (inside the slab only)
    g.save(); g.beginPath(); g.rect(x0 + bw, y0 + bw, x1 - x0 - bw * 2, y1 - y0 - bw * 2); g.clip();
    cracks(g, b, 4441, 4, 50, 'rgba(4,4,8,0.6)');
    g.restore();
    for (let k = 0; k < 6000; k++) {
      const px = x0 + rnd() * (x1 - x0), py = y0 + rnd() * (y1 - y0), d = rnd() > 0.5;
      g.fillStyle = d ? 'rgba(0,0,0,0.08)' : 'rgba(190,188,215,0.045)'; g.fillRect(px, py, 1.3, 1.3);
      b.fillStyle = d ? 'rgba(90,90,90,0.16)' : 'rgba(255,255,255,0.12)'; b.fillRect(px, py, 1.3, 1.3);
    }
  }

  // 2. UNCLAIMED DUG FLOOR (?v=43) — compacted dark volcanic earth, shale gravel and scattered stone shards
  const [df, db] = pair();
  {
    const g = df.getContext('2d'), b = db.getContext('2d');
    g.fillStyle = '#1e1812'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#7a7a7a'; b.fillRect(0, 0, S, S);
    const rnd = rngFor(7781);
    for (let i = 0; i < 120; i++) {
      const x = rnd() * S, y = rnd() * S, r = 12 + rnd() * 50;
      g.fillStyle = rnd() > 0.5 ? 'rgba(10,8,6,0.32)' : 'rgba(52,42,32,0.22)';
      g.beginPath(); g.ellipse(x, y, r, r * 0.7, rnd() * 3, 0, 7); g.fill();
    }
    g.strokeStyle = 'rgba(12,9,6,0.4)'; g.lineWidth = 2.5;
    for (let i = 0; i < 18; i++) { const x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 44, y + Math.sin(a) * 44); g.stroke(); }
    // fine gravel
    for (let i = 0; i < 1400; i++) {
      const x = rnd() * S, y = rnd() * S, r = 1 + rnd() * 2.6;
      g.fillStyle = rnd() > 0.5 ? '#3a3129' : '#14100c'; g.fillRect(x, y, r, r);
      b.fillStyle = '#b8b8b8'; b.fillRect(x, y, r, r);
    }
    // angular shale shards & stone chips
    for (let i = 0; i < 150; i++) {
      const x = rnd() * S, y = rnd() * S, r = 3 + rnd() * 11, n = 3 + Math.floor(rnd() * 3), a0 = rnd() * 6.28;
      const pts = []; for (let k = 0; k < n; k++) { const a = a0 + k / n * 6.28 + rnd() * 0.5; const rr = r * (0.5 + rnd() * 0.6); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.75]); }
      const poly = (ctx, dx = 0, dy = 0) => { ctx.beginPath(); pts.forEach(([px, py], k) => k ? ctx.lineTo(px + dx, py + dy) : ctx.moveTo(px + dx, py + dy)); ctx.closePath(); };
      g.fillStyle = 'rgba(0,0,0,0.5)'; poly(g, 1.8, 2.2); g.fill();
      const v = rnd(); g.fillStyle = v > 0.7 ? '#4a4038' : v > 0.35 ? '#332b25' : '#24201e'; poly(g); g.fill();
      g.strokeStyle = 'rgba(200,184,160,0.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.stroke();
      b.fillStyle = r > 8 ? '#e0e0e0' : '#c0c0c0'; poly(b); b.fill();
    }
    grain(g, b, 4043, 9000, 0.2);
  }

  // 3. UNCLAIMED VOLCANIC SHALE ROCK (?v=43) — layered dark shale strata ledges, deep ember undertones
  const shaleLayers = (g, b, e, seed) => {
    g.fillStyle = '#16141a'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#5a5a5a'; b.fillRect(0, 0, S, S);
    if (e) { e.fillStyle = '#000000'; e.fillRect(0, 0, S, S); }
    const rnd = rngFor(seed);
    let y = 0;
    const lines = [];
    while (y < S) {
      const h = 22 + rnd() * 34, tilt = (rnd() - 0.5) * 10;
      lines.push([y, h, tilt]);
      // ledge slab with irregular edge
      const v = rnd();
      const top = v > 0.6 ? '#2e2b34' : v > 0.3 ? '#26232b' : '#1f1c24';
      g.fillStyle = top; b.fillStyle = v > 0.6 ? '#b8b8b8' : v > 0.3 ? '#9c9c9c' : '#828282';
      g.beginPath(); b.beginPath();
      const pts = [];
      for (let x = 0; x <= S; x += 32) pts.push([x, y + 3 + tilt * (x / S) + (rnd() - 0.5) * 5]);
      for (let x = S; x >= 0; x -= 32) pts.push([x, y + h + tilt * (x / S) + (rnd() - 0.5) * 6]);
      pts.forEach(([px, py], k) => { if (k) { g.lineTo(px, py); b.lineTo(px, py); } else { g.moveTo(px, py); b.moveTo(px, py); } });
      g.closePath(); b.closePath(); g.fill(); b.fill();
      // lit upper lip & shadowed underside
      g.strokeStyle = 'rgba(150,146,168,0.22)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, y + 4); g.lineTo(S, y + 4 + tilt); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, y + h - 5 + tilt * 0.5, S, 6);
      // vertical cleavage fractures
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2;
      for (let k = 0; k < 4; k++) { const cx = rnd() * S; g.beginPath(); g.moveTo(cx, y + 4); g.lineTo(cx + (rnd() - 0.5) * 10, y + h - 4); g.stroke(); b.strokeStyle = '#303030'; b.lineWidth = 2; b.beginPath(); b.moveTo(cx, y + 4); b.lineTo(cx, y + h - 4); b.stroke(); }
      // fine horizontal laminations
      g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1;
      for (let k = 1; k < 4; k++) { const ly = y + h * k / 4; g.beginPath(); g.moveTo(0, ly); g.lineTo(S, ly + tilt); g.stroke(); }
      y += h;
    }
    return lines;
  };
  const [rf, rb] = pair(); const re = mkCanvas(S);
  {
    const g = rf.getContext('2d'), b = rb.getContext('2d'), e = re.getContext('2d');
    const lines = shaleLayers(g, b, e, 9091);
    // faint deep ember glow in a few strata seams
    const rnd = rngFor(9121);
    for (let k = 0; k < 3; k++) {
      const [ly, h] = lines[Math.floor(rnd() * lines.length)];
      const sx = rnd() * S * 0.6, len = 80 + rnd() * 160, yy = ly + h - 3;
      e.strokeStyle = '#a8360a'; e.lineWidth = 4; e.lineCap = 'round';
      e.beginPath(); e.moveTo(sx, yy); e.lineTo(sx + len, yy + (rnd() - 0.5) * 6); e.stroke();
      g.strokeStyle = 'rgba(200,70,20,0.45)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(sx, yy); g.lineTo(sx + len, yy); g.stroke();
    }
    grain(g, b, 5051, 7000, 0.18);
  }

  // 4. CLAIMED GOTHIC WALL (?v=43) — dark ashlar masonry with a carved pointed-arch relief, plinth & cornice
  const [bf, bb] = pair();
  {
    const g = bf.getContext('2d'), b = bb.getContext('2d');
    g.fillStyle = '#0a0a0d'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#141414'; b.fillRect(0, 0, S, S);
    const rnd = rngFor(6061);
    const lo = hex('#24252c'), hi = hex('#3a3c45');
    // ashlar courses
    const rows = 8, rh = S / rows;
    for (let r = 0; r < rows; r++) {
      let x = r % 2 ? -64 : 0;
      while (x < S) {
        const wdt = 96 + Math.floor(rnd() * 3) * 16;
        const bx = x + 3, by = r * rh + 3, w = wdt - 6, h = rh - 6;
        g.fillStyle = mix(lo, hi, rnd()); g.fillRect(bx, by, w, h);
        for (let k = 0; k < 3; k++) { g.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.14)' : 'rgba(255,245,230,0.04)'; g.beginPath(); g.ellipse(bx + rnd() * w, by + rnd() * h, 8 + rnd() * 20, 5 + rnd() * 9, 0, 0, 7); g.fill(); }
        bevel(g, b, bx, by, w, h, 4);
        x += wdt;
      }
    }
    // carved pointed gothic arch relief (centered)
    const ax = S / 2, aw = 150, base = S - 70, spring = 210, apex = 64;
    const arch = (ctx, inset) => {
      const l = ax - aw / 2 + inset, rr = ax + aw / 2 - inset, top = apex + inset * 1.6, sp = spring;
      ctx.beginPath(); ctx.moveTo(l, base); ctx.lineTo(l, sp);
      ctx.quadraticCurveTo(l, top + 40, ax, top); ctx.quadraticCurveTo(rr, top + 40, rr, sp);
      ctx.lineTo(rr, base); ctx.closePath();
    };
    arch(g, 0); g.fillStyle = '#17171c'; g.fill();
    g.lineWidth = 8; g.strokeStyle = '#4a4c56'; arch(g, -6); g.stroke();
    g.lineWidth = 2; g.strokeStyle = 'rgba(200,200,220,0.22)'; arch(g, -10); g.stroke();
    arch(g, 14); g.fillStyle = '#0d0d11'; g.fill();
    g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.7)'; arch(g, 14); g.stroke();
    // inner tracery: mullion + small trefoil
    g.strokeStyle = '#3a3c45'; g.lineWidth = 5; g.beginPath(); g.moveTo(ax, base); g.lineTo(ax, spring - 10); g.stroke();
    g.beginPath(); g.arc(ax, spring - 40, 18, 0, 7); g.stroke();
    b.fillStyle = '#4a4a4a'; arch(b, 0); b.fill();
    b.lineWidth = 10; b.strokeStyle = '#e8e8e8'; arch(b, -6); b.stroke();
    b.fillStyle = '#202020'; arch(b, 14); b.fill();
    b.strokeStyle = '#bcbcbc'; b.lineWidth = 5; b.beginPath(); b.moveTo(ax, base); b.lineTo(ax, spring - 10); b.stroke(); b.beginPath(); b.arc(ax, spring - 40, 18, 0, 7); b.stroke();
    // molded top cornice band & dark plinth
    const band = (y, h, c1, c2) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, y, S, h); b.fillStyle = '#d0d0d0'; b.fillRect(0, y, S, h); b.fillStyle = '#505050'; b.fillRect(0, y + h - 3, S, 3); };
    band(0, 30, '#4c4e58', '#1c1c22'); band(30, 8, '#33343c', '#121216');
    band(S - 56, 10, '#3e4049', '#16161b'); band(S - 46, 46, '#1e1e24', '#0d0d10');
    // bronze dentils on the cornice
    for (let x = 8; x < S; x += 32) { g.fillStyle = '#6a5230'; g.fillRect(x, 18, 14, 8); g.fillStyle = 'rgba(230,190,120,0.35)'; g.fillRect(x, 18, 14, 2); }
    cracks(g, b, 6631, 5, 30);
    grain(g, b, 6071, 6000, 0.15);
  }

  // 5. GOLD VEIN WALL — dirty excavated basalt with jagged raw gold cracks, ochre dust, soot grime & tarnished ore pockets
  const [gf, gb] = pair(); const ge = mkCanvas(S);
  {
    const g = gf.getContext('2d'), b = gb.getContext('2d'), e = ge.getContext('2d');
    const lines = shaleLayers(g, b, e, 9091); // match regular dungeon rock shale strata family
    grain(g, b, 5053, 6500, 0.22);
    const rnd = rngFor(3311);

    // Broad dusty brown/ochre mineral staining baked into rock crevices
    for (let k = 0; k < 55; k++) {
      const x = rnd() * S, y = rnd() * S, rx = 18 + rnd() * 48, ry = 10 + rnd() * 28;
      g.fillStyle = rnd() > 0.5 ? 'rgba(92,62,28,0.18)' : 'rgba(58,40,22,0.22)';
      g.beginPath(); g.ellipse(x, y, rx, ry, rnd() * 2, 0, 7); g.fill();
    }
    // Dark damp soot / excavation grime streaks running down the face
    for (let k = 0; k < 18; k++) {
      const x = 20 + rnd() * (S - 40), y0 = rnd() * S * 0.55, len = 40 + rnd() * 110, w = 3 + rnd() * 7;
      const gr = g.createLinearGradient(x, y0, x + (rnd() - 0.5) * 18, y0 + len);
      gr.addColorStop(0, 'rgba(8,6,8,0.0)');
      gr.addColorStop(0.25, 'rgba(12,9,8,0.42)');
      gr.addColorStop(1, 'rgba(8,6,6,0.08)');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x - w * 0.5, y0);
      g.lineTo(x + w * 0.5, y0);
      g.lineTo(x + w * 0.2 + (rnd() - 0.5) * 10, y0 + len);
      g.lineTo(x - w * 0.35 + (rnd() - 0.5) * 8, y0 + len);
      g.closePath(); g.fill();
      b.fillStyle = '#3a3a3a'; b.fillRect(x - 1, y0, 2, len * 0.85);
    }
    // Gritty mineral speckles / chipped earthen dust
    for (let k = 0; k < 2200; k++) {
      const x = rnd() * S, y = rnd() * S, s = 1 + rnd() * 2.4;
      const v = rnd();
      g.fillStyle = v > 0.66 ? 'rgba(110,78,36,0.45)' : v > 0.33 ? 'rgba(28,20,14,0.55)' : 'rgba(70,52,30,0.35)';
      g.fillRect(x, y, s, s * (0.6 + rnd() * 0.8));
      if (rnd() > 0.7) { b.fillStyle = '#909090'; b.fillRect(x, y, s, s); }
    }

    // Helper: jagged broken raw mineral crack (not a neat polished seam)
    const vein = (pts, w) => {
      const trace = (ctx) => { ctx.beginPath(); pts.forEach(([px, py], k) => k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); };
      g.lineCap = 'butt'; g.lineJoin = 'miter';
      e.lineCap = 'butt'; e.lineJoin = 'miter';
      b.lineCap = 'butt'; b.lineJoin = 'miter';
      // Dusty ochre dirt halo around the fracture before the ore shows
      g.strokeStyle = 'rgba(86,58,26,0.55)'; g.lineWidth = w + 9; trace(g); g.stroke();
      g.strokeStyle = 'rgba(42,28,14,0.5)'; g.lineWidth = w + 6; trace(g); g.stroke();
      // Deep rock fracture rim
      g.strokeStyle = '#121014'; g.lineWidth = w + 4; trace(g); g.stroke();
      b.strokeStyle = '#1a1a1a'; b.lineWidth = w + 4; trace(b); b.stroke();
      // Tarnished bronze crevice (dirtier than polished gold)
      g.strokeStyle = '#5a3a0a'; g.lineWidth = w + 0.8; trace(g); g.stroke();
      // Raw amber-gold core (still readable, less neon)
      g.strokeStyle = '#c9921c'; g.lineWidth = Math.max(1.6, w * 0.55); trace(g); g.stroke();
      // Sparse dull specular glints (broken, not continuous neat highlights)
      g.strokeStyle = '#e8c878'; g.lineWidth = Math.max(1, w * 0.18);
      for (let k = 0; k < pts.length - 1; k++) {
        if (rnd() > 0.55) {
          const t0 = 0.15 + rnd() * 0.4, t1 = t0 + 0.15 + rnd() * 0.25;
          const x0 = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t0;
          const y0 = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t0;
          const x1 = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * Math.min(1, t1);
          const y1 = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * Math.min(1, t1);
          g.beginPath(); g.moveTo(x0, y0 - 0.4); g.lineTo(x1, y1 - 0.4); g.stroke();
        }
      }
      // Restrained warm emissive on the raw ore core
      e.strokeStyle = '#5a3c08'; e.lineWidth = Math.max(1.5, w * 0.5); trace(e); e.stroke();
      b.strokeStyle = '#c8c8c8'; b.lineWidth = Math.max(1.5, w * 0.55); trace(b); b.stroke();
      // Chip gaps / broken segments: blot out short stretches with rock dirt so veins look fractured
      for (let k = 0; k < pts.length - 1; k++) {
        if (rnd() > 0.72) {
          const mx = (pts[k][0] + pts[k + 1][0]) * 0.5, my = (pts[k][1] + pts[k + 1][1]) * 0.5;
          g.fillStyle = 'rgba(28,22,18,0.85)'; g.fillRect(mx - 4, my - 3, 8 + rnd() * 6, 5 + rnd() * 4);
          e.fillStyle = '#000000'; e.fillRect(mx - 3, my - 2, 6, 4);
        }
      }
    };

    // 3 irregular jagged raw ore cracks following strata (with extra jitter / breaks)
    const picked = [1, 4, 8].filter((idx) => idx < lines.length);
    for (const idx of picked) {
      const [ly, h, tilt] = lines[idx];
      const sx = 14 + rnd() * 80, ex = Math.min(S - 14, sx + 180 + rnd() * 200);
      const pts = [];
      for (let x = sx; x <= ex; x += 16 + rnd() * 14) {
        pts.push([x, ly + h - 4 + tilt * (x / S) + (rnd() - 0.5) * 14]);
      }
      vein(pts, 4.2 + rnd() * 2.4);
    }

    // 3 short broken diagonal raw fractures
    for (let k = 0; k < 3; k++) {
      let x = 60 + rnd() * (S - 120), y = 50 + rnd() * (S - 140);
      const dir = rnd() > 0.5 ? 1 : -1;
      const pts = [[x, y]];
      for (let s = 0; s < 3 + Math.floor(rnd() * 2); s++) {
        x += dir * (14 + rnd() * 28);
        y += 12 + rnd() * 26;
        pts.push([x + (rnd() - 0.5) * 10, y]);
      }
      vein(pts, 2.8 + rnd() * 1.8);
    }

    // 9 dirt-caked, flat-faceted raw gold ore pockets in filthy stone sockets
    for (let k = 0; k < 9; k++) {
      const x = 40 + rnd() * (S - 80);
      const y = 40 + rnd() * (S - 80);
      const r = 9 + rnd() * 12;
      const n = 5 + Math.floor(rnd() * 2);
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.45;
        const rr = r * (0.65 + rnd() * 0.42);
        pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8]);
      }
      const poly = (ctx, dx = 0, dy = 0) => {
        ctx.beginPath();
        pts.forEach(([px, py], i) => i ? ctx.lineTo(px + dx, py + dy) : ctx.moveTo(px + dx, py + dy));
        ctx.closePath();
      };
      // Filthy earthen dust collar around the socket
      g.fillStyle = 'rgba(78,52,24,0.55)'; poly(g, 3, 4); g.fill();
      g.fillStyle = 'rgba(36,26,16,0.7)'; poly(g, 2, 2.5); g.fill();
      // Dark stone socket rim
      g.fillStyle = '#141118'; g.strokeStyle = '#141118'; g.lineWidth = 5;
      poly(g, 1.2, 1.8); g.fill(); g.stroke();
      b.strokeStyle = '#181818'; b.lineWidth = 4; poly(b); b.stroke();

      // Flat-faceted tarnished raw gold (earthier, less neon)
      const cx = x - r * 0.1, cy = y - r * 0.12;
      for (let i = 0; i < n; i++) {
        const p1 = pts[i], p2 = pts[(i + 1) % n];
        const mx = (p1[0] + p2[0]) * 0.5 - cx, my = (p1[1] + p2[1]) * 0.5 - cy;
        const dot = (-mx * 0.7 - my * 0.7) / (Math.hypot(mx, my) || 1);
        g.fillStyle = dot > 0.42 ? '#e8c878' : dot > -0.1 ? '#c9921c' : '#5a3a0a';
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.closePath(); g.fill();
      }
      // Dirt smudges across some facets
      g.fillStyle = 'rgba(48,32,14,0.35)';
      for (let i = 0; i < 3; i++) {
        g.fillRect(x - r * 0.4 + rnd() * r * 0.8, y - r * 0.35 + rnd() * r * 0.7, 2 + rnd() * 5, 1.5 + rnd() * 3);
      }
      g.strokeStyle = 'rgba(28,16,4,0.7)'; g.lineWidth = 1.1; poly(g); g.stroke();
      e.fillStyle = '#5a3c08'; poly(e); e.fill();
      b.fillStyle = '#d8d8d8'; poly(b); b.fill();
    }

    // Extra loose rock chips / rubble grit on top of seams for excavated feel
    for (let k = 0; k < 80; k++) {
      const x = rnd() * S, y = rnd() * S, r = 2 + rnd() * 5;
      g.fillStyle = rnd() > 0.5 ? 'rgba(22,16,12,0.6)' : 'rgba(64,48,28,0.45)';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + r, y + r * 0.3); g.lineTo(x + r * 0.2, y + r); g.closePath(); g.fill();
    }
  }

  // 6. DEN / LAIR (?v=43) — continuous deep crimson velvet rug (trim is 3D geometry on the room perimeter only)
  const [dnf, dnb] = pair();
  {
    const g = dnf.getContext('2d'), b = dnb.getContext('2d');
    g.fillStyle = '#5a0f1a'; g.fillRect(0, 0, S, S);
    const rnd = rngFor(701);
    for (let y = 0; y < S; y += 6) { g.fillStyle = (y / 6) % 2 ? 'rgba(0,0,0,0.07)' : 'rgba(200,90,100,0.05)'; g.fillRect(0, y, S, 3); }
    for (let x = 0; x < S; x += 6) { g.fillStyle = (x / 6) % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(210,100,100,0.035)'; g.fillRect(x, 0, 3, S); }
    for (let k = 0; k < 900; k++) { g.fillStyle = rnd() > 0.5 ? 'rgba(30,2,6,0.20)' : 'rgba(190,60,70,0.10)'; g.fillRect(rnd() * S, rnd() * S, 3, 2); }
    b.fillStyle = '#c0c0c0'; b.fillRect(0, 0, S, S);
  }

  // 6b. LIBRARY (?v=43) — seamless dark indigo/plum arcane carpet with faint sigil weave
  const [lbf, lbb] = pair();
  {
    const g = lbf.getContext('2d'), b = lbb.getContext('2d');
    g.fillStyle = '#26143d'; g.fillRect(0, 0, S, S);
    const rnd = rngFor(907);
    for (let y = 0; y < S; y += 8) { g.fillStyle = (y / 8) % 2 ? 'rgba(0,0,0,0.08)' : 'rgba(120,70,170,0.06)'; g.fillRect(0, y, S, 4); }
    for (let x = 0; x < S; x += 8) { g.fillStyle = (x / 8) % 2 ? 'rgba(0,0,0,0.06)' : 'rgba(150,80,160,0.04)'; g.fillRect(x, 0, 4, S); }
    for (let k = 0; k < 900; k++) { g.fillStyle = rnd() > 0.5 ? 'rgba(10,2,20,0.22)' : 'rgba(150,90,200,0.09)'; g.fillRect(rnd() * S, rnd() * S, 3, 2); }
    g.strokeStyle = 'rgba(200,160,255,0.10)'; g.lineWidth = 2;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(S / 2, S / 2, S * (0.18 + k * 0.08), 0, Math.PI * 2); g.stroke(); }
    b.fillStyle = '#c0c0c0'; b.fillRect(0, 0, S, S);
  }

  // 7. HATCHERY (?v=43) — continuous dark cavern soil with loose straw (timber curb is 3D geometry on the room perimeter only)
  const [hf, hb] = pair();
  {
    const g = hf.getContext('2d'), b = hb.getContext('2d');
    g.fillStyle = '#2a2017'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#808080'; b.fillRect(0, 0, S, S);
    const rnd = rngFor(808);
    for (let i = 0; i < 110; i++) {
      const x = rnd() * S, y = rnd() * S, r = 14 + rnd() * 46;
      g.fillStyle = rnd() > 0.5 ? 'rgba(14,10,7,0.34)' : 'rgba(62,48,34,0.24)';
      g.beginPath(); g.ellipse(x, y, r, r * 0.7, rnd() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 220; i++) {
      const x = rnd() * S, y = rnd() * S, r = 2 + rnd() * 6;
      g.fillStyle = 'rgba(0,0,0,0.40)'; g.beginPath(); g.ellipse(x + 1.2, y + 1.5, r, r * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = rnd() > 0.5 ? '#3e342a' : '#241e18'; g.beginPath(); g.ellipse(x, y, r, r * 0.8, rnd() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 150; i++) {
      const x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI, len = 16 + rnd() * 30, v = rnd();
      g.strokeStyle = 'rgba(0,0,0,0.30)'; g.lineWidth = 3.4;
      g.beginPath(); g.moveTo(x + 1.5, y + 1.5); g.lineTo(x + Math.cos(a) * len + 1.5, y + Math.sin(a) * len + 1.5); g.stroke();
      g.strokeStyle = v > 0.66 ? 'rgba(216,178,90,0.85)' : v > 0.33 ? 'rgba(184,144,62,0.8)' : 'rgba(142,108,42,0.8)'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
    }
    grain(g, b, 909, 6000, 0.18);
  }

  // 8. TRAINING ROOM (?v=43) — seamless dark charcoal battle stone (the bronze ring is one 3D piece per room)
  const [tf, tb] = pair();
  {
    const g = tf.getContext('2d'), b = tb.getContext('2d');
    g.fillStyle = '#23252c'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#b0b0b0'; b.fillRect(0, 0, S, S);
    const rnd = rngFor(515);
    for (let k = 0; k < 40; k++) {
      const px = rnd() * S, py = rnd() * S, rr = 20 + rnd() * 50;
      g.fillStyle = rnd() > 0.5 ? 'rgba(8,8,12,0.12)' : 'rgba(130,134,150,0.05)';
      g.beginPath(); g.ellipse(px, py, rr, rr * 0.6, rnd() * 3, 0, 7); g.fill();
    }
    g.lineWidth = 2;
    for (let k = 0; k < 26; k++) {
      const px = rnd() * S, py = rnd() * S, a = rnd() * Math.PI, len = 20 + rnd() * 40;
      g.strokeStyle = 'rgba(170,172,186,0.07)'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len); g.stroke();
    }
    grain(g, b, 616, 6500, 0.14);
  }

  // 9. VAULT / TREASURY (?v=43) — seamless glossy dark obsidian slabs with subtle inlaid gold coin recesses
  const [vf, vb] = pair();
  {
    const g = vf.getContext('2d'), b = vb.getContext('2d');
    const grd = g.createLinearGradient(0, 0, S, S);
    grd.addColorStop(0, '#1a1b24'); grd.addColorStop(0.5, '#111219'); grd.addColorStop(1, '#181922');
    g.fillStyle = grd; g.fillRect(0, 0, S, S);
    b.fillStyle = '#b8b8b8'; b.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(170,180,215,0.06)'; g.beginPath(); g.moveTo(0, S * 0.7); g.lineTo(S * 0.7, 0); g.lineTo(S, 0); g.lineTo(0, S); g.closePath(); g.fill();
    const coin = (cx, cy, r) => {
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        const x = cx + ox, y = cy + oy;
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(x + 1.5, y + 2, r * 1.25, r * 1.05, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(168,124,40,0.55)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r * 1.2, r, 0, 0, 7); g.stroke();
        const cg = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
        cg.addColorStop(0, '#f2d27a'); cg.addColorStop(0.55, '#c79a38'); cg.addColorStop(1, '#7a5614');
        g.fillStyle = cg; g.beginPath(); g.ellipse(x, y, r, r * 0.82, 0, 0, 7); g.fill();
        b.fillStyle = '#6a6a6a'; b.beginPath(); b.ellipse(x, y, r * 1.2, r, 0, 0, 7); b.fill();
      }
    };
    const rnd = rngFor(909);
    for (let k = 0; k < 5; k++) coin(rnd() * S, rnd() * S, 7 + rnd() * 4);
    grain(g, b, 717, 4000, 0.08);
  }

  // 10. DARK SHRINE / INFIRMARY (?v=43 Option A) — dark obsidian ritual stone slabs with subtle crimson-ember seams
  const [shf, shb] = pair();
  {
    const g = shf.getContext('2d'), b = shb.getContext('2d');
    g.fillStyle = '#18141d'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#a0a0a0'; b.fillRect(0, 0, S, S);
    const rnd = rngFor(3001);
    const step = S / 4;
    for (let ry = 0; ry < 4; ry++) for (let rx = 0; rx < 4; rx++) {
      const shade = 22 + Math.floor(rnd() * 14);
      g.fillStyle = `rgb(${shade + 4},${shade},${shade + 8})`;
      g.fillRect(rx * step + 3, ry * step + 3, step - 6, step - 6);
      b.fillStyle = '#d4d4d4';
      b.fillRect(rx * step + 3, ry * step + 3, step - 6, step - 6);
    }
    g.strokeStyle = 'rgba(210,58,36,0.22)'; g.lineWidth = 2;
    for (let k = 0; k <= 4; k++) {
      g.beginPath(); g.moveTo(k * step, 0); g.lineTo(k * step, S); g.stroke();
      g.beginPath(); g.moveTo(0, k * step); g.lineTo(S, k * step); g.stroke();
    }
    grain(g, b, 3002, 5000, 0.14);
  }

  // 11. DARK SHRINE GLOWING CRIMSON RUNE RING (?v=43 Option A)
  const srC = mkCanvas();
  {
    const g = srC.getContext('2d');
    g.clearRect(0, 0, S, S);
    const cx = S / 2, cy = S / 2;
    const rad = g.createRadialGradient(cx, cy, S * 0.14, cx, cy, S * 0.49);
    rad.addColorStop(0, 'rgba(255,68,36,0.28)');
    rad.addColorStop(0.55, 'rgba(255,74,36,0.12)');
    rad.addColorStop(1, 'rgba(255,40,20,0)');
    g.fillStyle = rad; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(255,112,62,0.92)'; g.lineWidth = 4;
    g.beginPath(); g.arc(cx, cy, S * 0.44, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,82,42,0.82)'; g.lineWidth = 2.5;
    g.beginPath(); g.arc(cx, cy, S * 0.34, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2.2; g.strokeStyle = 'rgba(255,152,92,0.95)';
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const r1 = S * 0.365, r2 = S * 0.415;
      const x1 = cx + Math.cos(a) * r1, y1 = cy + Math.sin(a) * r1;
      const x2 = cx + Math.cos(a) * r2, y2 = cy + Math.sin(a) * r2;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      const tx = cx + Math.cos(a + 0.08) * ((r1 + r2) * 0.5);
      const ty = cy + Math.sin(a + 0.08) * ((r1 + r2) * 0.5);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(tx, ty); g.stroke();
    }
  }

  // 12. BEDROCK (?v=43 Option A) — dark metallic iron-obsidian basalt with sharp specular facets
  const [bdf, bdb] = pair();
  {
    const g = bdf.getContext('2d'), b = bdb.getContext('2d');
    g.fillStyle = '#181a22'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#606060'; b.fillRect(0, 0, S, S);
    const rnd = rngFor(3010);
    for (let k = 0; k < 42; k++) {
      const cx = rnd() * S, cy = rnd() * S, rr = 18 + rnd() * 44;
      const sides = 4 + Math.floor(rnd() * 3);
      const v = 22 + Math.floor(rnd() * 38);
      g.fillStyle = `rgb(${v},${v + 3},${v + 10})`;
      b.fillStyle = `rgb(${90 + v * 2},${90 + v * 2},${90 + v * 2})`;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        g.beginPath(); b.beginPath();
        for (let s = 0; s < sides; s++) {
          const a = (s / sides) * Math.PI * 2 + rnd() * 0.4;
          const px = cx + ox + Math.cos(a) * rr, py = cy + oy + Math.sin(a) * rr * 0.78;
          if (s === 0) { g.moveTo(px, py); b.moveTo(px, py); } else { g.lineTo(px, py); b.lineTo(px, py); }
        }
        g.closePath(); b.closePath(); g.fill(); b.fill();
      }
    }
    // Sharp metallic iron-grey facet highlights
    g.strokeStyle = 'rgba(175,186,210,0.34)'; g.lineWidth = 2;
    for (let k = 0; k < 28; k++) {
      const px = rnd() * S, py = rnd() * S, a = rnd() * Math.PI, len = 18 + rnd() * 36;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len); g.stroke();
    }
    grain(g, b, 3011, 5500, 0.16);
  }

  // 13. REINFORCED GOTHIC WALL (?v=43 Option A) — dark stone with carved gothic pointed arch, riveted iron braces & brass filigree
  const [rwf, rwb] = pair();
  {
    const g = rwf.getContext('2d'), b = rwb.getContext('2d');
    g.fillStyle = '#252730'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#909090'; b.fillRect(0, 0, S, S);
    // Heavy iron vertical corner pilaster bands with rivets
    g.fillStyle = '#181a20'; g.fillRect(0, 0, 30, S); g.fillRect(S - 30, 0, 30, S);
    g.fillRect(0, 0, S, 24); g.fillRect(0, S - 24, S, 24);
    b.fillStyle = '#e0e0e0'; b.fillRect(0, 0, 30, S); b.fillRect(S - 30, 0, 30, S);
    // Carved gothic pointed arch recess in center
    g.fillStyle = '#15171e';
    g.beginPath();
    g.moveTo(56, S - 32); g.lineTo(56, S * 0.44);
    g.quadraticCurveTo(56, S * 0.20, S / 2, S * 0.14);
    g.quadraticCurveTo(S - 56, S * 0.20, S - 56, S * 0.44);
    g.lineTo(S - 56, S - 32); g.closePath(); g.fill();
    g.strokeStyle = '#7c6b48'; g.lineWidth = 4; g.stroke();
    // Inner gothic tracery mullion
    g.strokeStyle = '#554c3b'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(S / 2, S * 0.18); g.lineTo(S / 2, S - 34); g.stroke();
    // Rivets along iron bands
    for (let y = 34; y < S - 20; y += 34) {
      for (const rx of [15, S - 15]) {
        g.fillStyle = '#687082'; g.beginPath(); g.arc(rx, y, 4.5, 0, Math.PI * 2); g.fill();
        b.fillStyle = '#ffffff'; b.beginPath(); b.arc(rx, y, 5, 0, Math.PI * 2); b.fill();
      }
    }
    grain(g, b, 3020, 4200, 0.14);
  }

  return {
    claimed: { map: toTex(cf, true), bump: toTex(cb, false), rough: toTex(cr, false) },
    dug: { map: toTex(df, true), bump: toTex(db, false) },
    rock: { map: toTex(rf, true), bump: toTex(rb, false), emissive: toTex(re, true) },
    bedrock: { map: toTex(bdf, true), bump: toTex(bdb, false) },
    reinforced: { map: toTex(rwf, true), bump: toTex(rwb, false) },
    brick: { map: toTex(bf, true), bump: toTex(bb, false) },
    goldrock: { map: toTex(gf, true), bump: toTex(gb, false), emissive: toTex(ge, true) },
    den: { map: toTex(dnf, true), bump: toTex(dnb, false) },
    library: { map: toTex(lbf, true), bump: toTex(lbb, false) },
    shrine: { map: toTex(shf, true), bump: toTex(shb, false) },
    shrineRune: { map: toTex(srC, true) },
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

// Safe recursive GPU resource disposal: frees non-shared geometries, materials, textures, and InstancedMesh buffers.
function disposeMat(m) {
  if (!m || m.userData?._shared) return;
  for (const k of ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap']) {
    const tex = m[k];
    if (tex && !tex.userData?._shared && typeof tex.dispose === 'function') tex.dispose();
  }
  if (typeof m.dispose === 'function') m.dispose();
}
function disposeObject3D(root) {
  if (!root) return;
  root.traverse((o) => {
    if (o.isInstancedMesh && typeof o.dispose === 'function') o.dispose();
    if (o.geometry && !o.geometry.userData?._shared && typeof o.geometry.dispose === 'function') {
      o.geometry.dispose();
    }
    if (o.material) {
      if (Array.isArray(o.material)) { for (const m of o.material) disposeMat(m); }
      else disposeMat(o.material);
    }
  });
}

export class Renderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 1 && Math.min(window.innerWidth || 0, window.innerHeight || 0) <= 1024);
    this.mobile = mobile;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    this.contextLost = false;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
    }, false);
    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.terrainVersion = -1;
    }, false);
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
    this.keyLight = key;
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
    this.landmarkGroup = new THREE.Group(); scene.add(this.landmarkGroup);
    this.propGroup = new THREE.Group(); scene.add(this.propGroup);
    this.wallPropGroup = new THREE.Group(); this.propGroup.add(this.wallPropGroup);
    this.unitGroup = new THREE.Group(); scene.add(this.unitGroup);
    this.fxGroup = new THREE.Group(); scene.add(this.fxGroup);

    // Shared reusable geometries & materials (never recreated or disposed during gameplay)
    this.tileGeo = addBoxUVs(createChamferedBoxGeometry(1, 0.06));
    this.tileGeo.userData._shared = true;
    this.unitRingGeo = new THREE.RingGeometry(0.34, 0.44, 20);
    this.unitRingGeo.userData._shared = true;
    this.rippleGeo = new THREE.RingGeometry(0.28, 0.42, 24);
    this.rippleGeo.userData._shared = true;
    this.fxBoltGeo = new THREE.SphereGeometry(0.13, 8, 6);
    this.fxBoltGeo.userData._shared = true;
    this.fxPartGeo = new THREE.BoxGeometry(0.09, 0.09, 0.09);
    this.fxPartGeo.userData._shared = true;
    this.goldNuggetGeo = new THREE.DodecahedronGeometry(0.5, 0);
    this.goldNuggetGeo.userData._shared = true;
    this.goldNuggetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.74,
      roughness: 0.46,
      emissive: 0x3a2400,
      emissiveIntensity: 0.30,
      flatShading: true,
    });
    this.goldNuggetMat.userData._shared = true;
    this.rockCragGeo = new THREE.DodecahedronGeometry(0.5, 0);
    this.rockCragGeo.userData._shared = true;
    this.fxMats = new Map();
    this.unitRingMats = new Map();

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

  _getFxMat(col) {
    let m = this.fxMats.get(col);
    if (!m) { m = new THREE.MeshBasicMaterial({ color: col }); m.userData._shared = true; this.fxMats.set(col, m); }
    return m;
  }

  _getUnitRingMat(col) {
    let m = this.unitRingMats.get(col);
    if (!m) { m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }); m.userData._shared = true; this.unitRingMats.set(col, m); }
    return m;
  }

  reset() {
    for (const [, v] of this.views) { this.unitGroup.remove(v.root); disposeObject3D(v.root); }
    this.views.clear();
    for (const f of this.fx) { this.fxGroup.remove(f.o); disposeObject3D(f.o); }
    this.fx = [];
    for (const rp of this.ripples) { this.fxGroup.remove(rp.o); disposeObject3D(rp.o); }
    this.ripples = [];
    if (this.tags) { for (const [, el] of this.tags) el.remove(); this.tags.clear(); }
    this.terrainVersion = -1;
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
      this.rippleGeo,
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
    // Clear floor meshes & wallGroup children cleanly (dispose non-shared geometries, materials, and instanced buffers)
    for (let k = this.terrainGroup.children.length - 1; k >= 0; k--) {
      const c = this.terrainGroup.children[k];
      if (c === this.wallGroup) continue;
      this.terrainGroup.remove(c);
      disposeObject3D(c);
    }
    while (this.wallGroup.children.length) {
      const c = this.wallGroup.children.pop();
      disposeObject3D(c);
    }

    const geo = this.tileGeo;
    const dummy = new THREE.Object3D();
    const buckets = { rock: [], bedrock: [], reinforced: [], goldrock: [], dug: [], own: [], den: [], hatchery: [], train: [], vault: [], library: [], shrine: [] };
    const brickFaces = []; // { x, z, dx, dz, tileIdx }

    const isOpenClaimed = (x, z) => {
      if (x < 0 || z < 0 || x >= N || z >= N) return false;
      const t = sim.tiles[z * N + x];
      return t === OWN || t === HEART || t === PORTAL || t === GATE;
    };

    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const i = z * N + x, t = sim.tiles[i];
      if (t === BEDROCK) {
        buckets.bedrock.push(i);
      } else if (t === ROCK && sim.reinforced && sim.reinforced[i]) {
        buckets.reinforced.push(i);
      } else if (t === ROCK) {
        buckets.rock.push(i);
        // Add carved gothic brick masonry facings on sides bordering claimed dungeon floor
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (isOpenClaimed(x + dx, z + dz)) brickFaces.push({ x, z, dx, dz, i });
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
      color: 0x9a98a6,
      map: this.tex.rock.map,
      bumpMap: this.tex.rock.bump,
      bumpScale: 0.08,
      emissive: 0xff5a18,
      emissiveMap: this.tex.rock.emissive,
      emissiveIntensity: 0.32,
      roughness: 0.9,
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

    // --- OPTION A IMPENETRABLE BEDROCK MONOLITHS (?v=43)
    if (buckets.bedrock.length) {
      const bedMat = new THREE.MeshStandardMaterial({
        color: 0xb6c0d4,
        map: this.tex.bedrock.map,
        bumpMap: this.tex.bedrock.bump,
        bumpScale: 0.11,
        roughness: 0.56,
        metalness: 0.42,
      });
      mk(this.wallGroup, buckets.bedrock, bedMat, (i, d) => {
        const x = i % N, z = Math.floor(i / N);
        const hgt = 2.18 + hash(i * 1.9) * 0.18;
        d.position.set(wx(x + 0.5), hgt / 2, wz(z + 0.5));
        d.rotation.set(0, 0, 0);
        d.scale.set(TILE - 0.02, hgt, TILE - 0.02);
      });
      // Jagged metallic basalt monolith spires on interior bedrock tiles (border tiles stay clean)
      const innerBed = buckets.bedrock.filter((i) => { const x = i % N, z = Math.floor(i / N); return x > 0 && x < N - 1 && z > 0 && z < N - 1; });
      if (innerBed.length) {
        const spireGeo = new THREE.ConeGeometry(0.62, 1.35, 5);
        const sm = new THREE.InstancedMesh(spireGeo, bedMat, innerBed.length * 2);
        sm.castShadow = true; sm.receiveShadow = true;
        sm.userData.tileOf = [];
        innerBed.forEach((i, k) => {
          const x = i % N, z = Math.floor(i / N);
          for (let s = 0; s < 2; s++) {
            const ox = s === 0 ? 0 : (hash(i * 4.3) - 0.5) * 0.55;
            const oz = s === 0 ? 0 : (hash(i * 6.1) - 0.5) * 0.55;
            const sc = s === 0 ? 1.05 : 0.68;
            dummy.position.set(wx(x + 0.5) + ox, 2.2 + (s === 0 ? 0.36 : 0.14), wz(z + 0.5) + oz);
            dummy.rotation.set((hash(i + s) - 0.5) * 0.16, hash(i * 3 + s) * Math.PI, (hash(i * 2 + s) - 0.5) * 0.16);
            dummy.scale.set(sc, sc * (0.95 + hash(i * 5 + s) * 0.35), sc);
            dummy.updateMatrix();
            sm.setMatrixAt(k * 2 + s, dummy.matrix);
            sm.userData.tileOf[k * 2 + s] = i;
          }
        });
        dummy.rotation.set(0, 0, 0);
        this.wallGroup.add(sm);
      }
    }

    // --- OPTION A REINFORCED GOTHIC IRON-CLAD WALLS (?v=43)
    if (buckets.reinforced.length) {
      const rwMat = new THREE.MeshStandardMaterial({
        color: 0xd8dce6,
        map: this.tex.reinforced.map,
        bumpMap: this.tex.reinforced.bump,
        bumpScale: 0.10,
        roughness: 0.62,
        metalness: 0.38,
      });
      mk(this.wallGroup, buckets.reinforced, rwMat, (i, d) => {
        const x = i % N, z = Math.floor(i / N);
        d.position.set(wx(x + 0.5), 1.02, wz(z + 0.5));
        d.rotation.set(0, 0, 0);
        d.scale.set(TILE - 0.01, 2.04, TILE - 0.01);
      });
      // Crenellated gothic parapet merlons along top corners (4 merlons per tile, instanced)
      const merlonMat = new THREE.MeshStandardMaterial({ color: 0x3b3f4c, roughness: 0.66, metalness: 0.34 });
      const merlonGeo = addBoxUVs(new THREE.BoxGeometry(1, 1, 1));
      const mm = new THREE.InstancedMesh(merlonGeo, merlonMat, buckets.reinforced.length * 4);
      mm.castShadow = true; mm.receiveShadow = true;
      mm.userData.tileOf = [];
      const offs = [[-0.52, -0.52], [0.52, -0.52], [-0.52, 0.52], [0.52, 0.52]];
      buckets.reinforced.forEach((i, k) => {
        const x = i % N, z = Math.floor(i / N);
        offs.forEach(([ox, oz], c) => {
          dummy.position.set(wx(x + 0.5) + ox, 2.16, wz(z + 0.5) + oz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.36, 0.24, 0.36);
          dummy.updateMatrix();
          mm.setMatrixAt(k * 4 + c, dummy.matrix);
          mm.userData.tileOf[k * 4 + c] = i;
        });
      });
      this.wallGroup.add(mm);
    }

    const cragList = buckets.rock;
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
          dummy.rotation.set((hash(i * 3 + c) - 0.5) * 0.25, hash(i * 2 + c) * 3.1, (hash(i * 11 + c) - 0.5) * 0.25);
          dummy.scale.set(sc * 1.1, sc * (0.32 + hash(i * 4 + c) * 0.12), sc);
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

    // --- GOLD VEIN ROCK WALLS (dark gothic basalt rock with crisp gold ore seams & chunky faceted 3D gold nuggets)
    const goldRockMat = new THREE.MeshStandardMaterial({
      color: 0x8e8778,
      map: this.tex.goldrock.map,
      bumpMap: this.tex.goldrock.bump,
      bumpScale: 0.10,
      emissive: 0xc48a18,
      emissiveMap: this.tex.goldrock.emissive,
      emissiveIntensity: 0.32,
      roughness: 0.88,
      metalness: 0.12,
    });
    const goldWall = mk(this.wallGroup, buckets.goldrock, goldRockMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      const hgt = 1.78 + hash(i) * 0.20;
      d.position.set(wx(x + 0.5), hgt / 2, wz(z + 0.5));
      d.rotation.set(0, 0, 0);
      d.scale.set(TILE - 0.03, hgt, TILE - 0.03);
    });
    if (goldWall) {
      buckets.goldrock.forEach((i, k) => goldWall.setColorAt(k, new THREE.Color(rockPal[Math.floor(hash(i * 3.1) * rockPal.length)])));
    }
    if (buckets.goldrock.length) {
      // Natural dark basalt crag caps on gold wall tops so silhouettes match neighboring dungeon rock
      const gcrag = new THREE.InstancedMesh(this.rockCragGeo, rockMat, buckets.goldrock.length * 2);
      gcrag.castShadow = true; gcrag.receiveShadow = true;
      gcrag.userData.tileOf = [];
      buckets.goldrock.forEach((i, k) => {
        const x = i % N, z = Math.floor(i / N);
        const top = 1.78 + hash(i) * 0.20;
        for (let c = 0; c < 2; c++) {
          const ox = (hash(i * 5 + c * 2.3) - 0.5) * 0.65, oz = (hash(i * 7 + c * 3.7) - 0.5) * 0.65;
          const sc = c === 0 ? 0.88 : 0.64;
          dummy.position.set(wx(x + 0.5) + ox, top - 0.13 + (c === 0 ? 0.04 : 0.01), wz(z + 0.5) + oz);
          dummy.rotation.set((hash(i * 3 + c) - 0.5) * 0.22, hash(i * 2 + c) * 3.1, (hash(i * 11 + c) - 0.5) * 0.22);
          dummy.scale.set(sc * 1.1, sc * 0.24, sc);
          dummy.updateMatrix();
          gcrag.setMatrixAt(k * 2 + c, dummy.matrix);
          gcrag.setColorAt(k * 2 + c, new THREE.Color(c === 0 ? 0xebe9f0 : 0xd4d2dc));
          gcrag.userData.tileOf[k * 2 + c] = i;
        }
      });
      this.wallGroup.add(gcrag);

      // 7 faceted chunky 3D metallic gold ore nuggets per tile (3 embedded on top crown/bevel + up to 4 on exposed side faces)
      // Uses shared flat-shaded geometry & material so rebuilds never leak GPU memory
      const goldCols = [0xd4a02a, 0xc08a18, 0xe0b040, 0xa87814]; // dirtier tarnished amber-gold
      const PER = 7;
      const nug = new THREE.InstancedMesh(this.goldNuggetGeo, this.goldNuggetMat, buckets.goldrock.length * PER);
      nug.castShadow = true; nug.receiveShadow = true;
      nug.userData.tileOf = [];
      const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      buckets.goldrock.forEach((i, k) => {
        const x = i % N, z = Math.floor(i / N);
        const cx = wx(x + 0.5), cz = wz(z + 0.5);
        const top = 1.78 + hash(i) * 0.20;
        let n = 0;
        const put = (px, py, pz, sx, sy, sz) => {
          dummy.position.set(px, py, pz);
          dummy.rotation.set(hash(i * 1.7 + n) * 3.1, hash(i * 2.9 + n) * 3.1, hash(i * 4.1 + n) * 3.1);
          dummy.scale.set(sx, sy, sz);
          dummy.updateMatrix();
          nug.setMatrixAt(k * PER + n, dummy.matrix);
          nug.setColorAt(k * PER + n, new THREE.Color(goldCols[Math.floor(hash(i * 5.3 + n) * goldCols.length)]));
          nug.userData.tileOf[k * PER + n] = i;
          n++;
        };
        // 3 chunky faceted ore outcrops embedded along the top crown & bevel
        for (let c = 0; c < 3; c++) {
          const ang = c * 2.094 + hash(i * 3.7) * Math.PI;
          const rad = c === 0 ? 0.14 + hash(i * 6.1) * 0.16 : 0.36 + hash(i * 6.1 + c) * 0.18;
          const sc = c === 0 ? 0.44 : c === 1 ? 0.34 : 0.28;
          put(cx + Math.cos(ang) * rad, top - 0.02, cz + Math.sin(ang) * rad, sc * 1.12, sc * 0.78, sc * 0.92);
        }
        // Up to 4 chunky protruding ore nuggets embedded into exposed side faces (hidden if buried against solid rock)
        for (let s = 0; s < 4; s++) {
          const [dx, dz] = sides[s];
          const nx = x + dx, nz = z + dz;
          const buried = nx >= 0 && nz >= 0 && nx < N && nz < N && sim.isSolidTile(nx, nz);
          if (buried) continue;
          const off = (hash(i * 3.1 + s * 1.9) - 0.5) * 0.56;
          const py = 0.65 + hash(i * 4.7 + s * 2.3) * 0.78;
          const sc = 0.36 + hash(i * 8.3 + s) * 0.12;
          const fx = cx + dx * (TILE * 0.44) + dz * off;
          const fz = cz + dz * (TILE * 0.44) - dx * off;
          put(fx, py, fz, sc * (dx ? 0.72 : 1.08), sc * 0.88, sc * (dz ? 0.72 : 1.08));
        }
        while (n < PER) {
          dummy.position.set(cx, -10, cz);
          dummy.scale.set(0.0001, 0.0001, 0.0001);
          dummy.updateMatrix();
          nug.setMatrixAt(k * PER + n, dummy.matrix);
          nug.setColorAt(k * PER + n, new THREE.Color(goldCols[0]));
          nug.userData.tileOf[k * PER + n] = i;
          n++;
        }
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
      color: 0xffffff, map: this.tex.claimed.map, bumpMap: this.tex.claimed.bump, roughnessMap: this.tex.claimed.rough, bumpScale: 0.09, roughness: 0.75, metalness: 0.22,
    });
    const own = mk(this.terrainGroup, buckets.own, ownMat, (i, d) => {
      const x = i % N, z = Math.floor(i / N);
      const yOff = (hash(i * 5.7) - 0.5) * 0.018;
      d.position.set(wx(x + 0.5), -0.04 + yOff, wz(z + 0.5)); d.rotation.set(0, ((x * 7 + z * 13) & 3) * Math.PI / 2, 0);
      d.scale.set(TILE - 0.05, 0.16, TILE - 0.05);
    }, false);
    if (own) buckets.own.forEach((i, k) => { const t = 0.9 + hash(i * 3.7 + 1.3) * 0.12; own.setColorAt(k, new THREE.Color(t, t, t * (0.985 + hash(i * 1.1) * 0.03))); });

    // --- THEMED ROOM FLOORS (Den, Hatchery, Training, Vault)
    const addRoomFloor = (list, texPair, rough, metal) => {
      if (!list.length) return;
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff, map: texPair.map, bumpMap: texPair.bump, bumpScale: 0.05, roughness: rough, metalness: metal,
      });
      mk(this.terrainGroup, list, mat, (i, d) => {
        const x = i % N, z = Math.floor(i / N);
        d.position.set(wx(x + 0.5), -0.035, wz(z + 0.5)); d.rotation.set(0, 0, 0);
        d.scale.set(TILE + 0.01, 0.17, TILE + 0.01);
      }, false);
    };
    addRoomFloor(buckets.den, this.tex.den, 0.86, 0.04);
    addRoomFloor(buckets.hatchery, this.tex.hatchery, 0.92, 0.02);
    addRoomFloor(buckets.train, this.tex.train, 0.78, 0.12);
    addRoomFloor(buckets.vault, this.tex.vault, 0.32, 0.45);
    addRoomFloor(buckets.library, this.tex.library, 0.88, 0.04);
    addRoomFloor(buckets.shrine, this.tex.shrine, 0.72, 0.16);


    // --- ?v=43 SEAMLESS ROOM DECOR: borders only on outer perimeter edges of connected room tiles
    {
      const isSame = (x, z, type) => {
        if (x < 0 || z < 0 || x >= N || z >= N) return false;
        const j = z * N + x;
        return sim.room[j] === type && !!sim.built[j];
      };
      const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const boxG = new THREE.BoxGeometry(1, 1, 1);
      const place = (parent, geo, mat, list, fn) => {
        if (!list.length) return;
        const m = new THREE.InstancedMesh(geo, mat, list.length);
        m.receiveShadow = true; m.castShadow = false;
        list.forEach((e, k) => { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); fn(e, dummy); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); });
        parent.add(m);
      };
      // outer perimeter edges: {i, x, z, dx, dz}
      const edgesOf = (list, type) => {
        const out = [];
        for (const i of list) {
          const x = i % N, z = Math.floor(i / N);
          for (const [dx, dz] of DIRS) if (!isSame(x + dx, z + dz, type)) out.push({ i, x, z, dx, dz });
        }
        return out;
      };
      // outer corners (convex: two adjacent outer edges) and concave corners
      const cornersOf = (list, type) => {
        const conv = [], conc = [];
        for (const i of list) {
          const x = i % N, z = Math.floor(i / N);
          for (const dx of [1, -1]) for (const dz of [1, -1]) {
            const a = !isSame(x + dx, z, type), b = !isSame(x, z + dz, type);
            if (a && b) conv.push({ x, z, dx, dz });
            else if (!a && !b && !isSame(x + dx, z + dz, type)) conc.push({ x, z, dx, dz });
          }
        }
        return { conv, conc };
      };
      const addStrip = (list, inset, w, h, yBase, mat, lenAdd = 0) => {
        place(this.terrainGroup, boxG, mat, list, (e, d) => {
          const along = e.dz !== 0; // edge runs along X
          const cx = wx(e.x + 0.5) + (along ? 0 : e.dx * (TILE / 2 - inset));
          const cz = wz(e.z + 0.5) + (along ? e.dz * (TILE / 2 - inset) : 0);
          d.position.set(cx, yBase + h / 2, cz);
          if (along) d.scale.set(TILE + lenAdd, h, w); else d.scale.set(w, h, TILE + lenAdd);
        });
      };
      const addCorners = (corners, inset, size, h, yBase, mat, lenAdd = 0) => {
        place(this.terrainGroup, boxG, mat, corners, (c, d) => {
          d.position.set(wx(c.x + 0.5) + c.dx * (TILE / 2 - inset), yBase + h / 2, wz(c.z + 0.5) + c.dz * (TILE / 2 - inset));
          d.scale.set(size + lenAdd, h, size + lenAdd);
        });
      };
      const FY = 0.05; // room floor top surface

      // HATCHERY — weathered timber curb rails only on outer perimeter
      if (buckets.hatchery.length) {
        const wood = new THREE.MeshStandardMaterial({ color: 0x5a3d24, roughness: 0.85 });
        const woodTop = new THREE.MeshStandardMaterial({ color: 0x74502f, roughness: 0.8 });
        const edges = edgesOf(buckets.hatchery, 'hatchery');
        const { conv, conc } = cornersOf(buckets.hatchery, 'hatchery');
        addStrip(edges, 0.09, 0.17, 0.12, FY, wood, 0.02);
        addStrip(edges, 0.09, 0.11, 0.025, FY + 0.12, woodTop, 0.02);
        addCorners([...conv, ...conc], 0.09, 0.24, 0.16, FY, wood);
      }
      // VAULT — hammered-gold beveled trim only on outer perimeter
      if (buckets.vault.length) {
        const gold = new THREE.MeshStandardMaterial({ color: 0xd4a53a, roughness: 0.32, metalness: 0.85 });
        const goldTop = new THREE.MeshStandardMaterial({ color: 0xf0c860, roughness: 0.25, metalness: 0.9 });
        const edges = edgesOf(buckets.vault, 'vault');
        const { conv, conc } = cornersOf(buckets.vault, 'vault');
        addStrip(edges, 0.075, 0.14, 0.06, FY, gold, 0.02);
        addStrip(edges, 0.075, 0.07, 0.018, FY + 0.06, goldTop, 0.02);
        addCorners([...conv, ...conc], 0.075, 0.2, 0.085, FY, gold);
      }
      // DEN — stone border + gold-embroidered trim only on outer perimeter of the rug
      if (buckets.den.length) {
        const stone = new THREE.MeshStandardMaterial({ color: 0x3b3e48, roughness: 0.8 });
        const gold = new THREE.MeshStandardMaterial({ color: 0xd9ab45, roughness: 0.38, metalness: 0.75 });
        const edges = edgesOf(buckets.den, 'den');
        const { conv, conc } = cornersOf(buckets.den, 'den');
        addStrip(edges, 0.06, 0.12, 0.07, FY, stone, 0.02);
        addStrip(edges, 0.17, 0.06, 0.012, FY + 0.004, gold, 0.0);
        addCorners([...conv, ...conc], 0.06, 0.2, 0.1, FY, stone);
      }
      // DARK SHRINE / INFIRMARY (?v=43 Option A) — obsidian stone border + glowing crimson-gold trim on outer perimeter
      if (buckets.shrine.length) {
        const stone = new THREE.MeshStandardMaterial({ color: 0x2a2432, roughness: 0.76, metalness: 0.18 });
        const crimsonGold = new THREE.MeshStandardMaterial({ color: 0xc84b36, emissive: 0x6a1408, emissiveIntensity: 0.5, roughness: 0.38, metalness: 0.65 });
        const edges = edgesOf(buckets.shrine, 'shrine');
        const { conv, conc } = cornersOf(buckets.shrine, 'shrine');
        addStrip(edges, 0.07, 0.14, 0.09, FY, stone, 0.02);
        addStrip(edges, 0.18, 0.06, 0.014, FY + 0.005, crimsonGold, 0.0);
        addCorners([...conv, ...conc], 0.07, 0.24, 0.12, FY, stone);
      }
      // LIBRARY (?v=43) — Option A stone border + gold trim on outer perimeter
      if (buckets.library.length) {
        const stone = new THREE.MeshStandardMaterial({ color: 0x34303e, roughness: 0.82 });
        const gold = new THREE.MeshStandardMaterial({ color: 0xd9ab45, roughness: 0.36, metalness: 0.78 });
        const edges = edgesOf(buckets.library, 'library');
        const { conv, conc } = cornersOf(buckets.library, 'library');
        addStrip(edges, 0.07, 0.13, 0.08, FY, stone, 0.02);
        addStrip(edges, 0.17, 0.06, 0.012, FY + 0.004, gold, 0.0);
        addCorners([...conv, ...conc], 0.07, 0.22, 0.11, FY, stone);
      }
      // TRAINING — one grand inlaid bronze concentric ring per connected room + perimeter corner accents
      if (buckets.train.length) {
        const bronze = new THREE.MeshStandardMaterial({ color: 0xc08a3e, roughness: 0.34, metalness: 0.8 });
        const bronzeDark = new THREE.MeshStandardMaterial({ color: 0x8a6128, roughness: 0.45, metalness: 0.7 });
        const stone = new THREE.MeshStandardMaterial({ color: 0x3a3d46, roughness: 0.8 });
        const edges = edgesOf(buckets.train, 'train');
        const { conv, conc } = cornersOf(buckets.train, 'train');
        addStrip(edges, 0.05, 0.07, 0.025, FY, bronzeDark, 0.02);
        addCorners([...conv, ...conc], 0.1, 0.22, 0.06, FY, stone);
        addCorners([...conv, ...conc], 0.1, 0.12, 0.02, FY + 0.06, bronze);
        // connected clusters (4-connected)
        const set = new Set(buckets.train), seen = new Set();
        const ringGeo = new THREE.RingGeometry(0.9, 1.0, 64);
        ringGeo.rotateX(-Math.PI / 2);
        const discGeo = new THREE.RingGeometry(0.0, 0.16, 32);
        discGeo.rotateX(-Math.PI / 2);
        for (const start of buckets.train) {
          if (seen.has(start)) continue;
          const grp = [], st = [start]; seen.add(start);
          while (st.length) {
            const c = st.pop(); grp.push(c);
            const cx = c % N, cz = Math.floor(c / N);
            for (const [dx, dz] of DIRS) {
              const j = (cz + dz) * N + (cx + dx);
              if (isSame(cx + dx, cz + dz, 'train') && !seen.has(j)) { seen.add(j); st.push(j); }
            }
          }
          const xs = grp.map((i) => i % N), zs = grp.map((i) => Math.floor(i / N));
          const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
          const ccx = wx((minX + maxX) / 2 + 0.5), ccz = wz((minZ + maxZ) / 2 + 0.5);
          const span = Math.min(maxX - minX + 1, maxZ - minZ + 1) * TILE;
          const R = Math.max(0.55, span * 0.5 - 0.22);
          const ring = (inner, outer, mat, y, sx = 1) => {
            const g = new THREE.RingGeometry(inner, outer, 64); g.rotateX(-Math.PI / 2);
            const m = new THREE.Mesh(g, mat);
            m.position.set(ccx, y, ccz); m.scale.set(R * sx, 1, R * sx);
            m.receiveShadow = true;
            this.terrainGroup.add(m);
          };
          ring(0.93, 1.0, bronze, FY + 0.006);
          ring(0.56, 0.61, bronzeDark, FY + 0.006);
          const hub = new THREE.Mesh(new THREE.CircleGeometry(R * 0.14, 32), bronze);
          hub.rotation.x = -Math.PI / 2; hub.position.set(ccx, FY + 0.006, ccz);
          this.terrainGroup.add(hub);
          // radial crossbars
          for (let k = 0; k < 4; k++) {
            const a = k * Math.PI / 2;
            const bar = new THREE.Mesh(boxG, bronzeDark);
            const len = R * 0.95;
            bar.scale.set(len, 0.01, 0.05);
            bar.position.set(ccx + Math.cos(a) * len / 2, FY + 0.005, ccz - Math.sin(a) * len / 2);
            bar.rotation.y = a;
            this.terrainGroup.add(bar);
          }
        }
      }
    }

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
    // Clear propGroup (except wallPropGroup) & wallPropGroup and dispose GPU resources
    for (let k = this.propGroup.children.length - 1; k >= 0; k--) {
      const c = this.propGroup.children[k];
      if (c === this.wallPropGroup) continue;
      this.propGroup.remove(c);
      disposeObject3D(c);
    }
    while (this.wallPropGroup.children.length) {
      const c = this.wallPropGroup.children.pop();
      disposeObject3D(c);
    }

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
    const placeLandmark = (obj, x, z, s = 1, ry = 0) => {
      obj.group.position.set(wx(x), 0.04, wz(z));
      obj.group.scale.setScalar(s);
      obj.group.rotation.y = ry;
      if (obj.group.parent !== this.landmarkGroup) this.landmarkGroup.add(obj.group);
      if (obj.update) this.animated.push(obj);
      return obj;
    };
    if (!this.heartObj) this.heartObj = createDungeonHeart();
    if (!this.portalObj) this.portalObj = createCreaturePortal();
    // ?v=43 multi Hero Portal pool: one persistent mesh per gate slot, hidden when destroyed
    if (!this.gateObjs) this.gateObjs = [];
    for (let gi = 0; gi < sim.gates.length; gi++) if (!this.gateObjs[gi]) this.gateObjs[gi] = createHeroPortal();
    placeLandmark(this.heartObj, sim.heart.x + 0.5, sim.heart.z + 0.5, 0.64);
    placeLandmark(this.portalObj, sim.portal.x + 0.5, sim.portal.z + 0.5, 0.50);
    this.gateObjs.forEach((go, gi) => {
      const g = sim.gates[gi];
      if (!g || g.dead) { go.group.visible = false; return; }
      go.group.visible = true;
      placeLandmark(go, g.x + 0.5, g.z + 0.5, 0.50, 0);
    });
    lightAnchors.push({ x: wx(sim.heart.x + 0.5), y: 2.1, z: wz(sim.heart.z + 0.5), col: 0xff3648, inten: 4.8 });
    lightAnchors.push({ x: wx(sim.portal.x + 0.5), y: 1.8, z: wz(sim.portal.z + 0.5), col: 0xb848ff, inten: 3.4 });
    for (const g of sim.gates) if (!g.dead) lightAnchors.push({ x: wx(g.x + 0.5), y: 1.8, z: wz(g.z + 0.5), col: 0xffe298, inten: 3.6 });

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
      if (sim.room[i] === 'library' && sim.built[i]) this.makeLibraryTile(this.propGroup, x, z, sim);
    }

    // Option A Dark Shrine / Infirmary centerpiece per connected Shrine group (?v=43)
    for (const grp of sim.roomGroups('shrine')) {
      this.makeShrineGroup(this.propGroup, grp, lightAnchors);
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
    // ?v=43 soft rounded quilt mound (hidden when the bed is empty, swells gently over a sleeper)
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 8), blanketMat);
    mound.scale.set(0.70, 0.001, 0.78);
    mound.position.set(0, 0.10, 0.19);
    mound.castShadow = true;
    mound.visible = false;
    blanket.add(mound);
    blanket.position.set(0, 0.34, 0);
    b.add(blanket);
    b.userData.mound = mound;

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

  // ?v=43 LIBRARY props: gothic oak bookshelves on perimeter edges + candlelit arcane lectern at cluster centre.
  // Geometries/materials cached once (_shared) so rebuilds never leak GPU memory.
  libKit() {
    if (this._libKit) return this._libKit;
    const sh = (o) => { o.userData._shared = true; return o; };
    const k = {
      shelfG: sh(new THREE.BoxGeometry(0.86, 0.95, 0.2)), boardG: sh(new THREE.BoxGeometry(0.82, 0.04, 0.22)),
      bookG: sh(new THREE.BoxGeometry(0.07, 0.2, 0.14)), postG: sh(new THREE.CylinderGeometry(0.06, 0.09, 0.55, 8)),
      topG: sh(new THREE.BoxGeometry(0.34, 0.05, 0.26)), tomeG: sh(new THREE.BoxGeometry(0.26, 0.04, 0.18)),
      candleG: sh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 6)), flameG: sh(new THREE.SphereGeometry(0.03, 6, 5)),
      oak: sh(new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.8 })), oakD: sh(new THREE.MeshStandardMaterial({ color: 0x24150b, roughness: 0.85 })),
      gold: sh(new THREE.MeshStandardMaterial({ color: 0xd9ab45, roughness: 0.35, metalness: 0.8 })),
      wax: sh(new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.6 })),
      flame: sh(new THREE.MeshBasicMaterial({ color: 0xffc35a })),
      page: sh(new THREE.MeshStandardMaterial({ color: 0xcdb98e, roughness: 0.9, emissive: 0x3a2a60, emissiveIntensity: 0.4 })),
      books: [0x6e1a1a, 0x1f3f2a, 0x2a2350, 0x6a4a18, 0x4a1640].map((c) => sh(new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }))),
    };
    return (this._libKit = k);
  }
  makeLibraryTile(group, x, z, sim) {
    const k = this.libKit();
    const isLib = (a, b) => a >= 0 && b >= 0 && a < N && b < N && sim.room[b * N + a] === 'library' && sim.built[b * N + a];
    const dirs = [[0, -1, 0], [1, 0, -Math.PI / 2], [0, 1, Math.PI], [-1, 0, Math.PI / 2]];
    let shelves = 0;
    for (const [dx, dz, ry] of dirs) {
      if (isLib(x + dx, z + dz) || shelves >= 1) continue;
      shelves++;
      const s = new THREE.Group();
      const back = new THREE.Mesh(k.shelfG, k.oakD); back.position.y = 0.5; back.castShadow = true; s.add(back);
      for (let r = 0; r < 3; r++) {
        const bd = new THREE.Mesh(k.boardG, k.oak); bd.position.set(0, 0.16 + r * 0.3, 0.03); s.add(bd);
        for (let b = 0; b < 9; b++) {
          const bk = new THREE.Mesh(k.bookG, k.books[(x * 7 + z * 3 + r * 5 + b) % k.books.length]);
          bk.position.set(-0.34 + b * 0.085, 0.28 + r * 0.3, 0.06); bk.scale.y = 0.8 + ((b * 13 + r) % 4) * 0.08; s.add(bk);
        }
      }
      s.position.set(wx(x + 0.5 + dx * 0.36), 0.04, wz(z + 0.5 + dz * 0.36)); s.rotation.y = ry;
      group.add(s);
    }
    // lectern at centre of each connected cluster
    const grp = sim.roomGroups('library').find((g) => g.includes(z * N + x));
    if (grp && grp.length >= 4) {
      let cx = 0, cz = 0; for (const i of grp) { cx += i % N; cz += Math.floor(i / N); } cx /= grp.length; cz /= grp.length;
      const ci = grp.reduce((best, i) => (Math.hypot(i % N - cx, Math.floor(i / N) - cz) < Math.hypot(best % N - cx, Math.floor(best / N) - cz) ? i : best), grp[0]);
      if (ci === z * N + x) {
        const L = new THREE.Group();
        const post = new THREE.Mesh(k.postG, k.oak); post.position.y = 0.3; L.add(post);
        const top = new THREE.Mesh(k.topG, k.oakD); top.position.y = 0.6; top.rotation.x = -0.35; L.add(top);
        const tome = new THREE.Mesh(k.tomeG, k.page); tome.position.set(0, 0.64, 0.01); tome.rotation.x = -0.35; L.add(tome);
        for (const sx of [-0.22, 0.22]) {
          const c = new THREE.Mesh(k.candleG, k.wax); c.position.set(sx, 0.1, 0.15); L.add(c);
          const f = new THREE.Mesh(k.flameG, k.flame); f.position.set(sx, 0.19, 0.15); L.add(f);
        }
        const ring = new THREE.Mesh(k.topG, k.gold); ring.scale.set(1.2, 0.4, 1.2); ring.position.y = 0.05; L.add(ring);
        L.position.set(wx(x + 0.5), 0.04, wz(z + 0.5));
        group.add(L);
      }
    }
  }
  makeShrineGroup(parent, grp, lightAnchors) {
    if (!grp.length) return;
    const xs = grp.map((i) => i % N), zs = grp.map((i) => Math.floor(i / N));
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    const cx = wx((minX + maxX) / 2 + 0.5), cz = wz((minZ + maxZ) / 2 + 0.5);
    const span = Math.min(maxX - minX + 1, maxZ - minZ + 1) * TILE;
    const root = new THREE.Group();
    root.position.set(cx, 0.04, cz);

    // 1. Glowing crimson arcane rune ring on the obsidian floor
    const ringSize = Math.max(1.5, Math.min(span * 0.92, 4.4));
    const runeMat = new THREE.MeshBasicMaterial({
      map: this.tex.shrineRune.map,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.92,
    });
    const runePlane = new THREE.Mesh(new THREE.PlaneGeometry(ringSize, ringSize), runeMat);
    runePlane.rotation.x = -Math.PI / 2;
    runePlane.position.y = 0.025;
    root.add(runePlane);

    // 2. Carved dark obsidian circular healing basin / altar in the center
    const darkStone = sculptMat(0x282530, { roughness: 0.78, metalness: 0.22 });
    const trimStone = sculptMat(0x3a3442, { roughness: 0.70, metalness: 0.28 });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.16, 8), darkStone);
    plinth.position.y = 0.08; plinth.castShadow = true; plinth.receiveShadow = true;
    root.add(plinth);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.44, 10), darkStone);
    drum.position.y = 0.36; drum.castShadow = true; drum.receiveShadow = true;
    root.add(drum);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.09, 8, 16), trimStone);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.58; rim.castShadow = true;
    root.add(rim);
    // Glowing ruby-crimson healing pool inside the basin
    const poolMat = new THREE.MeshStandardMaterial({
      color: 0xff3b1f,
      emissive: 0xff2e14,
      emissiveIntensity: 1.45,
      roughness: 0.18,
      metalness: 0.1,
    });
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.49, 16), poolMat);
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.56;
    root.add(pool);
    const basinGlow = glowSprite(0xff4224, 1.45, 0.65);
    basinGlow.position.set(0, 0.74, 0);
    root.add(basinGlow);

    // 3. Corner stone braziers with flickering flames (up to 4 corners of the Shrine bounding box)
    const tileSet = new Set(grp);
    const corners = [
      [minX, minZ, -0.45, -0.45],
      [maxX, minZ, 0.45, -0.45],
      [minX, maxZ, -0.45, 0.45],
      [maxX, maxZ, 0.45, 0.45],
    ];
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7b28 });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe48c });
    for (const [bx, bz, ox, oz] of corners) {
      if (!tileSet.has(bz * N + bx)) continue;
      if (grp.length === 1) break;
      const bpx = wx(bx + 0.5) - cx + ox;
      const bpz = wz(bz + 0.5) - cz + oz;
      const br = new THREE.Group();
      br.position.set(bpx, 0, bpz);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.28, 6), darkStone);
      ped.position.y = 0.14; ped.castShadow = true; br.add(ped);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.14, 8), trimStone);
      bowl.position.y = 0.34; bowl.castShadow = true; br.add(bowl);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 6), flameMat);
      fl.position.y = 0.50; br.add(fl);
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 5), coreMat);
      core.position.y = 0.47; br.add(core);
      this.torchFlames.push({ fl, core, ph: (bx * 3.1 + bz * 5.7) });
      root.add(br);
    }

    parent.add(root);
    if (lightAnchors) lightAnchors.push({ x: cx, y: 1.45, z: cz, col: 0xff4628, inten: 3.6 });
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
    // ?v=43 Option A wrought-iron gothic sconce: pointed back plate, bronze boss, angled arm
    const bronze = sculptMat(0x8a6430, { metalness: 0.8, roughness: 0.4 });
    const plate = bevelBox(dx !== 0 ? 0.04 : 0.22, 0.36, dx !== 0 ? 0.22 : 0.04, iron, 0.012);
    plate.position.set(dx * 0.1, -0.02, dz * 0.1); t.add(plate);
    const tip = bevelBox(dx !== 0 ? 0.04 : 0.12, 0.12, dx !== 0 ? 0.12 : 0.04, iron, 0.01);
    tip.position.set(dx * 0.1, 0.2, dz * 0.1); tip.rotation.set(dz !== 0 ? 0 : 0.785, 0, dx !== 0 ? 0 : 0.785); t.add(tip);
    const boss = bevelBox(0.07, 0.07, 0.07, bronze, 0.012); boss.position.set(dx * 0.07, -0.02, dz * 0.07); t.add(boss);
    const bracket = bevelBox(0.07, 0.07, 0.2, iron, 0.012);
    bracket.position.set(dx * 0.02, -0.12, dz * 0.02); bracket.rotation.y = dx !== 0 ? Math.PI / 2 : 0;
    t.add(bracket);
    const stick = bevelBox(0.08, 0.52, 0.08, sculptMat(0x4a2e18, { roughness: 0.9 }), 0.012);
    t.add(stick);
    const cup = bevelBox(0.18, 0.09, 0.18, iron, 0.015); cup.position.y = 0.24; t.add(cup);
    const rim = bevelBox(0.21, 0.03, 0.21, bronze, 0.008); rim.position.y = 0.29; t.add(rim);
    const fl = glowSprite(0xff9c38, 1.15, 0.85); fl.position.y = 0.42; t.add(fl);
    const core = bevelBox(0.13, 0.22, 0.13, sculptMat(0xffc058, { emissive: 0xff7818, emissiveIntensity: 1.9, grain: false }), 0.03);
    core.position.y = 0.38; t.add(core);
    this.torchFlames.push({ fl, core, ph: Math.random() * 6.28, baseY: 0.42 });
    return t;
  }

  rebuildHighlights(sim) {
    if (this.hl) { this.scene.remove(this.hl); disposeObject3D(this.hl); this.hl = null; }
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
    // arms relaxed close along the sides / over the chest
    if (p.leftArm) { p.leftArm.rotation.set(-0.12, 0, -0.10); }
    if (p.rightArm) { p.rightArm.rotation.set(-0.12, 0, 0.10); }
    if (p.leftLeg) { p.leftLeg.rotation.set(0, 0, 0); }
    if (p.rightLeg) { p.rightLeg.rotation.set(0, 0, 0); }
    // Cave lizard quadruped legs
    if (p.fl) p.fl.rotation.set(0.55, 0, 0.25);
    if (p.fr) p.fr.rotation.set(0.55, 0, -0.25);
    if (p.bl) p.bl.rotation.set(-0.55, 0, 0.25);
    if (p.br) p.br.rotation.set(-0.55, 0, -0.25);
  }


  // ?v=43 Den sleep helpers -------------------------------------------------
  _heldItems(v) {
    // Handheld weapons / shields / staffs / books are the Group nodes 3 levels below each arm pivot
    // (arm pivot -> forearm -> hand -> held item). Hidden while sleeping, restored on waking.
    if (v.heldItems) return v.heldItems;
    const items = [];
    const p = v.m.parts || {};
    for (const a of [p.leftArm, p.rightArm]) {
      if (!a) continue;
      const walk = (o, d) => {
        if (d === 3 && o.isGroup) { items.push(o); return; }
        for (const c of o.children) if (c.isGroup) walk(c, d + 1);
      };
      walk(a, 0);
    }
    v.heldItems = items;
    return items;
  }

  _visBox(obj, rel) {
    // Bounding box of VISIBLE meshes under obj, expressed in rel's local frame.
    rel.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(rel.matrixWorld).invert();
    const box = new THREE.Box3();
    const tmp = new THREE.Box3();
    const m4 = new THREE.Matrix4();
    const visit = (o) => {
      if (!o.visible) return;
      if (o.isMesh && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        tmp.copy(o.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld));
        box.union(tmp);
      }
      for (const c of o.children) visit(c);
    };
    visit(obj);
    return box;
  }

  _baseScale(u) { return (SCALE[u.kind] || 0.8) * (1 + 0.05 * (u.level - 1)); }

  _poseSleep(v, u, t, bx, bz) {
    const kind = u.kind;
    const bedX = wx(bx), bedZ = wz(bz);
    const base = this._baseScale(u);
    for (const it of this._heldItems(v)) it.visible = false;
    v.m.group.scale.setScalar(base);
    this._applySleepPose(v, t, u.id);
    v.inner.position.set(0, 0, 0);

    if (kind === 'wisp') {
      // Wisp: no flip — hovers softly just above the pillow, dimmed glow, slow bob.
      v.inner.rotation.set(0, 0, 0);
      v.m.group.rotation.set(0, 0, 0);
      const bb = this._visBox(v.m.group, v.root);
      const k = Math.min(1, 0.62 / Math.max(0.01, bb.max.x - bb.min.x), 0.5 / Math.max(0.01, bb.max.z - bb.min.z));
      v.m.group.scale.setScalar(base * k);
      const b2 = this._visBox(v.m.group, v.root);
      const bob = Math.sin(t * 1.4 + u.id) * 0.025;
      v.root.position.set(bedX - (b2.min.x + b2.max.x) / 2, 0.60 + bob - b2.min.y, bedZ - 0.40 - (b2.min.z + b2.max.z) / 2);
      if (!v.glowDimmed) {
        v.glowSaved = [];
        v.m.group.traverse((o) => { if (o.isSprite && o.material) { v.glowSaved.push([o.material, o.material.opacity]); o.material.opacity *= 0.55; } });
        v.glowDimmed = true;
      }
      return;
    }

    if (kind === 'lizard') {
      // Cave Lizard: horizontal quadruped — stays flat, turned so its head rests on the pillow (-Z), curled up.
      v.inner.rotation.set(0, 0, 0);
      v.m.group.rotation.set(0, Math.PI, 0);
      const p = v.m.parts || {};
      if (p.tail) p.tail.rotation.y = 1.1;          // tail curled around the body
      if (p.head) p.head.rotation.set(0.18, -0.35, 0);
      let bb = this._visBox(v.m.group, v.root);
      const k = Math.min(1, 1.08 / Math.max(0.01, bb.max.z - bb.min.z), 0.72 / Math.max(0.01, bb.max.x - bb.min.x));
      v.m.group.scale.setScalar(base * k);
      bb = this._visBox(v.m.group, v.root);
      const breath = 1 + Math.sin(t * 1.8 + u.id) * 0.018;
      v.m.group.scale.y = base * k * breath;
      // head end (min z after the 180° turn) on the pillow, belly resting on the mattress/pillow top
      const cz = Math.max(-0.52 - bb.min.z, Math.min(-0.44 - bb.min.z, 0.55 - bb.max.z));
      v.root.position.set(bedX - (bb.min.x + bb.max.x) / 2, 0.40 - bb.min.y, bedZ + cz);
      return;
    }

    // Humanoids: lie FACE UP (face toward +Y ceiling), head on the pillow (-Z), feet under the blanket (+Z).
    v.inner.rotation.set(-Math.PI / 2, 0, 0);
    v.m.group.rotation.set(0, 0, 0);
    let bb = this._visBox(v.m.group, v.root);
    // clamp big Lv 4–5 units so nothing crosses headboard (-0.63) / footboard (+0.63) / side posts
    const k = Math.min(1, 1.08 / Math.max(0.01, bb.max.z - bb.min.z), 0.74 / Math.max(0.01, bb.max.x - bb.min.x));
    v.m.group.scale.setScalar(base * k);
    bb = this._visBox(v.m.group, v.root);
    // anchor by the head: top of the head/horns/crown rests on the pillow at z ≈ -0.46 (never past -0.55)
    let cz = -0.46 - bb.min.z;
    if (cz + bb.max.z > 0.56) cz = 0.56 - bb.max.z;
    if (cz + bb.min.z < -0.55) cz = -0.55 - bb.min.z;
    // back of the head rests on the pillow top (y ≈ 0.46)
    let backY = bb.min.y;
    const head = v.m.parts && v.m.parts.head;
    if (head) { const hb = this._visBox(head, v.root); if (isFinite(hb.min.y)) backY = hb.min.y; }
    let ry = 0.455 - backY;
    if (ry + bb.min.y < 0.37) ry = 0.37 - bb.min.y; // never sink into the mattress
    v.root.position.set(bedX - (bb.min.x + bb.max.x) / 2, ry, bedZ + cz);
  }

  _endSleep(v, u) {
    for (const it of this._heldItems(v)) it.visible = true;
    v.m.group.scale.setScalar(this._baseScale(u));
    v.m.group.rotation.set(0, v.m.group.rotation.y, 0);
    const p = v.m.parts || {};
    if (p.tail && u.kind === 'lizard') p.tail.rotation.y = 0;
    if (v.glowDimmed) { for (const [m, o] of v.glowSaved) m.opacity = o; v.glowDimmed = false; }
    v.sleeping = false;
  }

  syncUnits(sim, dt, t, heldId) {
    const alive = new Set();
    const sleepingBeds = new Map(); // tileIdx -> unit id

    for (const u of sim.units) {
      alive.add(u.id);
      let v = this.views.get(u.id);
      if (v && v.level !== u.level) { this.unitGroup.remove(v.root); disposeObject3D(v.root); this.views.delete(u.id); v = null; }
      if (!v) {
        const m = MAKERS[u.kind](u.team === 'hero' ? undefined : u.level);
        const root = new THREE.Group();
        const inner = new THREE.Group();
        root.add(inner);
        inner.add(m.group);
        const s = (SCALE[u.kind] || 0.8) * (1 + 0.05 * (u.level - 1));
        m.group.scale.setScalar(s);
        const ringCol = u.team === 'hero' ? 0x5a8cff : (u.kind === 'nib' ? 0xc8a060 : 0xd0404a);
        const ring = new THREE.Mesh(this.unitRingGeo, this._getUnitRingMat(ringCol));
        ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07;
        root.add(ring);
        let carry = null;
        if (u.kind === 'nib') {
          carry = bevelBox(0.22, 0.18, 0.2, sculptMat(0xf0be42, { metalness: 0.88, roughness: 0.26 }), 0.04);
          carry.position.set(0, 0.75, 0.32); carry.visible = false; inner.add(carry);
        }
        this.unitGroup.add(root);
        v = { root, inner, m, level: u.level, ring, carry, eyeMats: this._collectEyeMats(m.group), wasSleeping: false, sleeping: false };
        this.views.set(u.id, v);
      }

      const sleeping = u.state === 'sleep';
      v.root.visible = !u.held || u.id === heldId;

      if (sleeping) {
        // ?v=43 Den rest: face-up humanoids anchored by the head on the pillow, flat curled lizard, hovering wisp.
        const bedTile = u.bed >= 0 ? u.bed : (Math.floor(u.z) * N + Math.floor(u.x));
        const bx = (bedTile % N) + 0.5, bz = Math.floor(bedTile / N) + 0.5;
        sleepingBeds.set(bedTile, u.id);
        v.sleeping = true;
        this._poseSleep(v, u, t, bx, bz);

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
        if (v.sleeping) this._endSleep(v, u);
        v.root.position.set(wx(u.x), u.held ? 1.1 + Math.sin(t * 6) * 0.08 : 0.04, wz(u.z));
        v.inner.position.set(0, 0, 0);
        v.inner.rotation.set(u.dead ? Math.PI / 2 * Math.min(1, (u.deadT || 0) / 0.5) : 0, 0, 0);
        let f = u.face || 0;
        let df = f - v.m.group.rotation.y;
        df = Math.atan2(Math.sin(df), Math.cos(df));
        v.m.group.rotation.y += df * Math.min(1, dt * 10);

        const st = u.dead ? 'idle' : (u.kind === 'nib' && u.slap > 7.6) ? 'slap' : u.attackAnim > 0 ? (u.kind === 'nib' ? 'work' : 'attack') : (u.state === 'work' && u.kind === 'nib') ? 'work' : (u.kind === 'nib' && u.carry > 0) ? 'carry' : u.moving ? 'walk' : 'idle';
        // Clean attack phase 0 -> 1 per strike (NO + u.id random offset!)
        const animT = u.attackAnim > 0 ? Math.max(0, Math.min(0.999, 1 - u.attackAnim / 0.6)) / 1.7 : (t + u.id * 0.37);
        try { v.m.animate(st, animT, dt); } catch (e) { /* keep going */ }
      }

      v.ring.visible = !sleeping;
      if (v.m.setCarrying) { v.m.setCarrying(u.carry > 0); if (v.carry) v.carry.visible = false; } else if (v.carry) v.carry.visible = u.carry > 0;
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
        // ?v=43: low, rounded quilt mound instead of the 2.55x flat-topped brick
        bl.position.y = 0.34 + k * 0.01;
        bl.scale.set(1 + k * 0.03, 1 + k * 0.18, 1 + k * 0.02);
        const md = bed.userData.mound;
        if (md) {
          md.visible = k > 0.05;
          const mh = Math.max(0.001, k * 0.30 + breath * 0.5);
          md.scale.set(0.70 + k * 0.02, mh, 0.78);
        }
      }
    }

    for (const [id, v] of this.views) if (!alive.has(id)) { this.unitGroup.remove(v.root); disposeObject3D(v.root); this.views.delete(id); }
  }

  // ------------------------------------------------------------------ fx
  addFx(kind, data) {
    if (kind === 'bolt') {
      const col = data.kind === 'wisp' ? 0x6fe8ff : 0x7dff6a;
      const s = new THREE.Mesh(this.fxBoltGeo, this._getFxMat(col));
      const gl = glowSprite(col, 0.8, 0.8); s.add(gl);
      this.fxGroup.add(s);
      this.fx.push({ o: s, life: 0.45, max: 0.45, from: [wx(data.x), 0.8, wz(data.z)], to: [wx(data.tx), 0.7, wz(data.tz)], type: 'bolt' });
    } else if (kind === 'heal') {
      const col = data.spell ? 0x5effc8 : 0xff4a5e;
      for (let k = 0; k < 5; k++) {
        const p = new THREE.Mesh(this.fxPartGeo, this._getFxMat(col));
        p.position.set(wx(data.x) + (Math.random() - 0.5) * 0.5, 0.4 + Math.random() * 0.3, wz(data.z) + (Math.random() - 0.5) * 0.5);
        this.fxGroup.add(p);
        this.fx.push({ o: p, life: 0.75, max: 0.75, vel: [(Math.random() - 0.5) * 0.6, 1.8 + Math.random() * 0.9, (Math.random() - 0.5) * 0.6], type: 'rise' });
      }
    } else if (kind === 'healspell') {
      const ring = new THREE.Mesh(
        this.rippleGeo,
        new THREE.MeshBasicMaterial({ color: 0x4ef7c8, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(wx(data.x), 0.16, wz(data.z));
      ring.scale.setScalar(1.1);
      this.fxGroup.add(ring);
      this.ripples.push({ o: ring, age: 0, life: 0.7, isWall: false });
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const p = new THREE.Mesh(this.fxPartGeo, this._getFxMat(k % 2 ? 0x5effc8 : 0x8ae4ff));
        p.position.set(wx(data.x) + Math.cos(a) * 0.6, 0.3, wz(data.z) + Math.sin(a) * 0.6);
        this.fxGroup.add(p);
        this.fx.push({ o: p, life: 0.85, max: 0.85, vel: [Math.cos(a) * 1.1, 2.2 + Math.random() * 0.8, Math.sin(a) * 1.1], type: 'rise' });
      }
    } else if (kind === 'chips' || kind === 'feathers' || kind === 'death') {
      const col = kind === 'feathers' ? 0xf4ecd8 : kind === 'death' ? 0x802030 : data.gold ? 0xffd24a : 0x6a5048;
      for (let k = 0; k < 5; k++) {
        const p = new THREE.Mesh(this.fxPartGeo, this._getFxMat(col));
        p.position.set(wx(data.x), kind === 'chips' ? 1.0 * this.wallScale : 0.6, wz(data.z));
        this.fxGroup.add(p);
        this.fx.push({ o: p, life: 0.6, max: 0.6, vel: [(Math.random() - 0.5) * 2, 1.5 + Math.random(), (Math.random() - 0.5) * 2], type: 'part' });
      }
    }
    while (this.fx.length > 60) { const old = this.fx.shift(); this.fxGroup.remove(old.o); disposeObject3D(old.o); }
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
      } else if (f.type === 'rise') {
        f.o.position.x += f.vel[0] * dt; f.o.position.y += f.vel[1] * dt; f.o.position.z += f.vel[2] * dt;
        f.o.scale.setScalar(Math.max(0.1, 1 - k));
      } else {
        f.vel[1] -= 6 * dt;
        f.o.position.x += f.vel[0] * dt; f.o.position.y += f.vel[1] * dt; f.o.position.z += f.vel[2] * dt;
        f.o.rotation.x += dt * 5;
      }
      if (f.life <= 0) { this.fxGroup.remove(f.o); disposeObject3D(f.o); }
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
        disposeObject3D(rp.o);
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
        el.innerHTML = '<div class="mood"></div><div class="lv"></div><div class="hp"><i></i></div><div class="xp"><i></i></div><div class="zzz">Zzz</div>';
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
      const xp = el.querySelector('.xp');
      const showXp = showLv && u.team === 'ally';
      if (xp.style.display !== (showXp ? '' : 'none')) xp.style.display = showXp ? '' : 'none';
      if (showXp) {
        const pct = u.level >= 5 ? 100 : Math.round(Math.max(0, Math.min(100, ((u.xp || 0) / (60 * u.level)) * 100)));
        if (xp._pct !== pct) { xp._pct = pct; xp.firstChild.style.width = pct + '%'; }
        const mx = u.level >= 5;
        if (xp._mx !== mx) { xp._mx = mx; xp.classList.toggle('max', mx); }
      }
      el.querySelector('.zzz').style.display = u.state === 'sleep' ? '' : 'none';
      const md = el.querySelector('.mood');
      if (md) {
        const showMood = !u.dead && sim.level >= 3 && u.team === 'ally' && u.kind !== 'nib' && (u.mood ?? 80) < 55;
        md.style.display = showMood ? '' : 'none';
        if (showMood) {
          const angry = (u.mood ?? 80) < 30;
          md.textContent = angry ? '😡' : '😠';
          md.classList.toggle('angry', angry);
        }
      }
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
    if (this.contextLost) return;
    if (sim.tiles && sim.version !== this.terrainVersion) this.rebuildTerrain(sim);
    this.updateCamera(dt);
    for (const a of this.animated || []) a.update(t);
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
