// Lord of Hell — playable game glue: input, HUD, title/save, sim <-> renderer.
import { Sim, SAVE_KEY, N, KINDS, ROOM_COST, TOTAL_WAVES } from './sim.js?v=18';
import { Renderer3D } from './render3d.js?v=18';

const $ = (id) => document.getElementById(id);
const canvas = $('viewport');
const bootStatus = $('bootStatus');
let view;
try {
  view = new Renderer3D(canvas);
} catch (err) {
  if (bootStatus) { bootStatus.style.color = '#ff7a7a'; bootStatus.textContent = '3D init error: ' + (err && err.message || err); }
  throw err;
}
let sim = null;
let mode = 'dig';
let roomChoice = null;
let held = null;
let selectedId = -1;
let paused = true;
let muted = false;
const pops = [];
let popId = 1;

// ---------------------------------------------------------------- audio (tiny synthesized blips)
let actx = null;
function sfx(name) {
  if (muted) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    const f = { mark: 520, build: 300, slap: 160, wave: 110 }[name] || 400;
    o.frequency.value = f; o.type = name === 'slap' ? 'square' : 'triangle';
    g.gain.setValueAtTime(0.08, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.18);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.2);
  } catch (e) {}
}

let msgTimer = 0;
function msg(text) { const m = $('msg'); m.textContent = text; m.classList.add('show'); clearTimeout(msgTimer); msgTimer = setTimeout(() => m.classList.remove('show'), 2600); }
let bannerTimer = 0;
function banner(text) { const b = $('banner'); b.textContent = text; b.classList.add('show'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('show'), 3200); }

function bindSim(s) {
  sim = s;
  held = null; selectedId = -1;
  s.on((type, d) => {
    if (type === 'pop') pops.push({ id: popId++, ...d, age: 0, life: 1.4 });
    else if (type === 'msg') msg(d.text);
    else if (type === 'sfx') sfx(d.name);
    else if (type === 'wave') { banner('⚔ WAVE ' + d.wave + ' / ' + TOTAL_WAVES + ' — ' + d.count + ' heroes!'); sfx('wave'); }
    else if (type === 'bolt' || type === 'chips' || type === 'feathers' || type === 'death' || type === 'dummyhit') view.addFx(type, d);
    else if (type === 'over') showEnd(d.win);
  });
}
function showEnd(win) {
  paused = true;
  save();
  $('endTitle').textContent = win ? 'VICTORY! 🔥' : 'DEFEAT';
  $('endText').textContent = win ? 'The Hero Gate is destroyed. Your dungeon reigns!' : 'Your Dungeon Heart was destroyed.';
  $('endScreen').classList.remove('hidden');
}

// ---------------------------------------------------------------- save
function save() { if (!sim) return; try { localStorage.setItem(SAVE_KEY, sim.serialize()); } catch (e) {} }
function loadSaved() { try { const s = localStorage.getItem(SAVE_KEY); if (!s) return null; const d = JSON.parse(s); return d && d.v === 1 && !d.over ? s : null; } catch (e) { return null; } }
function startGame(saved) {
  try {
    try { bindSim(new Sim(saved || null)); } catch (e) { console.warn('load failed', e); bindSim(new Sim(null)); }
    view.terrainVersion = -1;
    $('title').classList.add('hidden'); $('menu').classList.add('hidden'); $('endScreen').classList.add('hidden');
    paused = false;
    view.cam.tx = (11.5 - N / 2) * 1.6; view.cam.tz = (14.5 - N / 2) * 1.6;
  } catch (err) {
    if (bootStatus) { bootStatus.style.color = '#ff7a7a'; bootStatus.textContent = 'Start error: ' + (err && err.message || err); }
    console.error(err);
  }
}
$('newBtn').addEventListener('click', () => startGame(null));
$('continueBtn').addEventListener('click', () => startGame(loadSaved()));
$('againBtn').addEventListener('click', () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} startGame(null); });
if (loadSaved()) $('continueBtn').style.display = '';
window.__lohReady = true;
if (bootStatus) bootStatus.textContent = '';
if (window.__lohAutoStart === 'new') startGame(null);
else if (window.__lohAutoStart === 'continue') startGame(loadSaved());

// ---------------------------------------------------------------- HUD buttons
function setMode(m) {
  mode = m;
  if (m !== 'rooms') { roomChoice = null; }
  if (held && m !== 'hand') { held.held = false; held = null; }
  document.querySelectorAll('#mainBar button').forEach((b) => b.classList.toggle('active', b.dataset.mode === m));
  $('roomBar').style.display = m === 'rooms' ? '' : 'none';
  updateHint();
}
function updateHint() {
  const h = $('hint');
  if (mode === 'dig') h.textContent = 'Tap or drag rock / gold to mark it for Nibs · tap dug earth to claim';
  else if (mode === 'rooms') h.textContent = roomChoice ? (roomChoice === 'sell' ? 'Tap a room tile to sell it' : 'Tap claimed floor to place ' + roomChoice.toUpperCase()) : 'Choose a room';
  else if (mode === 'hand') h.textContent = held ? 'Tap open floor to drop ' + KINDS[held.kind].name : 'Tap a friendly creature to pick it up';
  else if (mode === 'slap') h.textContent = 'Tap a creature to slap it — it works faster for a while';
}
document.querySelectorAll('#mainBar button').forEach((b) => b.onclick = () => setMode(b.dataset.mode));
document.querySelectorAll('#roomBar button').forEach((b) => b.onclick = () => {
  const r = b.dataset.room;
  if (r === 'back') { setMode('dig'); return; }
  if (r === 'nib') { sim.callNib(); return; }
  roomChoice = r;
  document.querySelectorAll('#roomBar button').forEach((x) => x.classList.toggle('active', x.dataset.room === roomChoice));
  updateHint();
});
setMode('dig');
$('rotL').onclick = () => view.rotate(-1);
$('rotR').onclick = () => view.rotate(1);
$('zoomIn').onclick = () => view.zoomBy(1.25);
$('zoomOut').onclick = () => view.zoomBy(0.8);
$('nextWave').onclick = () => sim && sim.launchWave();
$('menuBtn').onclick = () => { if (!sim) return; paused = true; save(); $('menu').classList.remove('hidden'); };
$('resumeBtn').onclick = () => { $('menu').classList.add('hidden'); if (!sim.over) paused = false; };
$('muteBtn').onclick = () => { muted = !muted; $('muteBtn').textContent = muted ? '🔇 Muted' : '🔊 Sound on'; };
$('saveBtn').onclick = () => { save(); msg('Game saved'); };
$('menuNewBtn').onclick = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} startGame(null); };

// ---------------------------------------------------------------- pointer input
const pointers = new Map();
let gesture = null; // {type:'tap'|'pan'|'pinch', ...}
let dragPaint = null;
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture?.(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) gesture = { type: 'pending', sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
  else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    gesture = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId) || !gesture) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (gesture.type === 'pinch' && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (gesture.d > 0) view.zoomBy(d / gesture.d);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    view.panPixels(mx - gesture.mx, my - gesture.my);
    gesture.d = d; gesture.mx = mx; gesture.my = my;
    return;
  }
  if (pointers.size !== 1) return;
  const dist = Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy);
  if (gesture.type === 'pending' && dist > 16) {
    // DIG drag paints marks; otherwise pan
    gesture.type = mode === 'dig' ? 'paint' : 'pan';
    if (gesture.type === 'paint') { const t0 = view.pickTile(gesture.sx, gesture.sy); dragPaint = t0 ? paintValue(t0) : null; if (t0) applyDig(t0, dragPaint); }
  }
  if (gesture.type === 'pan') view.panPixels(e.clientX - gesture.lx, e.clientY - gesture.ly);
  if (gesture.type === 'paint') { const t = view.pickTile(e.clientX, e.clientY); if (t) applyDig(t, dragPaint); }
  gesture.lx = e.clientX; gesture.ly = e.clientY;
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (gesture && gesture.type === 'pending' && pointers.size === 0) tap(e.clientX, e.clientY);
  if (pointers.size === 0) { gesture = null; dragPaint = null; }
  else if (pointers.size === 1) { const [p] = [...pointers.values()]; gesture = { type: 'pan', lx: p.x, ly: p.y, sx: p.x, sy: p.y }; }
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.zoomBy(e.deltaY < 0 ? 1.1 : 0.9); }, { passive: false });

function paintValue(tl) {
  if (tl.x < 0 || tl.z < 0 || tl.x >= N || tl.z >= N) return null;
  const i = tl.z * N + tl.x, t = sim.tiles[i];
  if (t === 0 || t === 1) return sim.mark[i] ? 0 : 1;
  if (t === 2) return sim.claimMark[i] ? 0 : 1;
  return null;
}
function applyDig(tl, want) {
  if (!sim || want === null || tl.x < 0 || tl.z < 0 || tl.x >= N || tl.z >= N) return;
  const i = tl.z * N + tl.x, t = sim.tiles[i];
  const cur = (t === 0 || t === 1) ? sim.mark[i] : t === 2 ? sim.claimMark[i] : null;
  if (cur === null || cur === want) return;
  sim.tapDig(tl.x, tl.z);
}
function tap(px, py) {
  if (!sim || paused) return;
  const tl = view.pickTile(px, py);
  if (!tl) return;
  if (mode === 'dig') { const w = paintValue(tl); applyDig(tl, w); return; }
  if (mode === 'rooms') {
    if (!roomChoice) { msg('Choose a room first'); return; }
    if (roomChoice === 'sell') sim.sell(tl.x, tl.z); else sim.placeRoom(roomChoice, tl.x, tl.z);
    return;
  }
  const g = view.screenToGround(px, py);
  const gx = g.x / 1.6 + N / 2, gz = g.z / 1.6 + N / 2;
  if (mode === 'hand') {
    if (held) { if (sim.drop(held, tl.x, tl.z)) { held = null; updateHint(); } return; }
    const u = sim.unitAt(gx, gz, 0.9);
    if (u && u.team === 'ally') { held = u; u.held = true; if (u.state === 'sleep') u.state = 'idle'; u.path = null; u.job = null; u.slot = null; selectedId = u.id; updateHint(); }
    else if (u) msg('You can only pick up your own creatures');
    return;
  }
  if (mode === 'slap') {
    const u = sim.unitAt(gx, gz, 0.9);
    if (u && u.team === 'ally') sim.slap(u);
  }
}

// ---------------------------------------------------------------- loop
let last = performance.now(), frames = 0, fpsT = last, saveT = 0;
function fmt(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function updateHud() {
  if (!sim) return;
  $('goldChip').textContent = '🪙 ' + Math.floor(sim.gold) + ' / ' + sim.goldCap();
  $('monChip').textContent = '👹 ' + sim.monsters().length + ' / ' + sim.beds();
  $('heartChip').textContent = '♥ ' + Math.max(0, Math.round(sim.heartHp / sim.heartMax * 100)) + '%';
  $('waveChip').textContent = sim.wave >= TOTAL_WAVES ? '⚔ Gate ' + Math.max(0, Math.round(sim.gateHp / sim.gateMax * 100)) + '%' : '⚔ ' + (sim.wave + 1) + '/' + TOTAL_WAVES + ' · ' + fmt(sim.nextWaveAt - sim.time);
  $('nextWave').disabled = sim.wave >= TOTAL_WAVES;
  $('nibCost').textContent = sim.nibCost + 'g';
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (sim) {
    if (!paused) sim.update(dt);
    saveT += dt; if (saveT > 10) { saveT = 0; save(); }
    view.syncUnits(sim, dt, t, held ? held.id : -1);
    for (const p of pops) p.age += dt;
    while (pops.length && pops[0].age > pops[0].life) pops.shift();
    view.render(sim, dt, t);
    view.updateOverlay(sim, pops, selectedId);
    updateHud();
  } else view.render({ version: -2 }, dt, t);
  frames++;
  if (now - fpsT > 500) { $('fps').textContent = Math.round(frames * 1000 / (now - fpsT)) + ' FPS'; frames = 0; fpsT = now; }
}
window.addEventListener('resize', () => view.resize());
window.addEventListener('pagehide', save);
requestAnimationFrame(frame);

// debug/testing hook
window.__loh = { get sim() { return sim; }, view, start: startGame, tap, setMode, pick: (x, y) => view.pickTile(x, y), project: (x, z) => view.project(x + 0.5, 0.5, z + 0.5) };
