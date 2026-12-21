// Lord of Hell — playable game glue: input, HUD, title/save, sim <-> renderer.
import { Sim, SAVE_KEY, N, KINDS, ROOM_COST, LEVELS } from './sim.js?v=39';
const IS_DEMO = !!window.LOH_DEMO;
const MAX_LEVEL = IS_DEMO ? 3 : LEVELS.length;
const ACTIVE_SAVE_KEY = IS_DEMO ? 'lord-of-hell-demo-v1' : SAVE_KEY;
import * as SFX from './sfx.js?v=39';
import { Renderer3D } from './render3d.js?v=39';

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
let muted = SFX.isMuted();
const pops = [];
let popId = 1;

// ---------------------------------------------------------------- audio (tiny synthesized blips)
function sfx(name) { if (!muted) SFX.play(name); }
document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button')) sfx('ui'); }, true);

let msgTimer = 0;
function msg(text) { const m = $('msg'); m.textContent = text; m.classList.add('show'); clearTimeout(msgTimer); msgTimer = setTimeout(() => m.classList.remove('show'), 2600); }
let bannerTimer = 0;
function banner(text) { const b = $('banner'); b.textContent = text; b.classList.add('show'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('show'), 3200); }

function bindSim(s) {
  sim = s;
  held = null; selectedId = -1;
  s.on((type, d) => {
    if (type === 'pop') pops.push({ id: popId++, ...d, age: 0, life: 1.4 });
    else if (type === 'msg') { msg(d.text); if (/Not enough|Only |can only|already has|unlocks on|Need |recharging|No free|Drop onto/.test(d.text)) sfx('error'); }
    else if (type === 'sfx') sfx(d.name);
    else if (type === 'wave') { banner('⚔ WAVE ' + d.wave + ' / ' + s.totalWaves + ' — ' + d.count + ' heroes!'); if (!d.early) sfx('wave'); }
    else if (type === 'bolt' || type === 'chips' || type === 'death' || type === 'recruit' || type === 'levelup') { const n = { bolt: 'bolt', death: 'kill', recruit: 'recruit', levelup: 'levelup', chips: d.gold ? 'digGold' : 'dig' }[type]; sfx(n); if (type !== 'recruit' && type !== 'levelup') view.addFx(type, d); }
    else if (type === 'chips' || type === 'feathers' || type === 'death' || type === 'dummyhit' || type === 'heal' || type === 'healspell') view.addFx(type, d);
    else if (type === 'gatefall') { sfx('gatefall'); if (d.left > 0) { banner('⛩ HERO PORTAL ' + (d.total - d.left) + ' / ' + d.total + ' DESTROYED!'); msg(d.left + ' Hero Portal' + (d.left > 1 ? 's' : '') + ' remain'); } view.addFx('death', { x: d.x + 0.5, z: d.z + 0.5, kind: 'knight' }); }
    else if (type === 'over') { sfx(d.win ? 'win' : 'lose'); showEnd(d.win); }
  });
}
function showEnd(win) {
  paused = true;
  save();
  $('menu').classList.add('hidden');
  const lv = sim ? sim.level : 1;
  const cfg = sim ? sim.levelCfg : LEVELS[0];
  const hasNext = win && lv < MAX_LEVEL;
  const nextBtn = $('nextLevelBtn');
  const againBtn = $('againBtn');
  const newCampBtn = $('newCampBtn');
  if (win) {
    if (hasNext) {
      const nextCfg = LEVELS[lv];
      $('endTitle').textContent = 'VICTORY';
      if ($('endSub')) $('endSub').textContent = 'Level ' + lv + ' · ' + cfg.name + ' conquered';
      $('endText').textContent = 'The Hero Gate crumbles! Next up: Level ' + (lv + 1) + ' — ' + nextCfg.name + '.';
      if (nextBtn) { nextBtn.hidden = false; nextBtn.textContent = 'NEXT LEVEL · LV ' + (lv + 1); }
      againBtn.className = 'court-secondary';
      againBtn.textContent = 'REPLAY LEVEL';
      if (newCampBtn) newCampBtn.hidden = true;
    } else {
      $('endTitle').textContent = IS_DEMO ? 'DEMO COMPLETE' : 'CAMPAIGN VICTORY';
      if ($('endSub')) $('endSub').textContent = IS_DEMO ? 'all 3 demo realms conquered' : ('all ' + MAX_LEVEL + ' realms conquered');
      $('endText').textContent = 'Every Hero Gate has fallen. You are the undisputed Lord of Hell!';
      if (nextBtn) nextBtn.hidden = true;
      againBtn.className = 'court-primary court-gold';
      againBtn.textContent = IS_DEMO ? 'PLAY AGAIN' : 'NEW CAMPAIGN';
      if (newCampBtn) newCampBtn.hidden = true;
    }
  } else {
    $('endTitle').textContent = 'DEFEAT';
    if ($('endSub')) $('endSub').textContent = 'Level ' + lv + ' · the heart falls silent';
    $('endText').textContent = 'Your Dungeon Heart fell on Level ' + lv + ' (' + cfg.name + ').';
    if (nextBtn) nextBtn.hidden = true;
    againBtn.className = 'court-primary';
    againBtn.textContent = 'RETRY LEVEL';
    if (newCampBtn) newCampBtn.hidden = lv <= 1;
  }
  $('endScreen').classList.remove('hidden');
}

// ---------------------------------------------------------------- save
function save() { if (!sim) return; try { localStorage.setItem(ACTIVE_SAVE_KEY, sim.serialize()); } catch (e) {} }
function loadSaved() { try { const s = localStorage.getItem(ACTIVE_SAVE_KEY); if (!s) return null; const d = JSON.parse(s); return d && d.v === 1 && !d.over ? s : null; } catch (e) { return null; } }
function startGame(saved, levelNum = 1) {
  try {
    try { bindSim(new Sim(saved || null, levelNum)); } catch (e) { console.warn('load failed', e); bindSim(new Sim(null, levelNum)); }
    sim.godMode = godMode; if (godMode) sim.gold = 9999;
    $('lvSelect').classList.add('hidden');
    view.reset();
    $('title').classList.add('hidden'); $('menu').classList.add('hidden'); $('endScreen').classList.add('hidden');
    paused = false;
    view.cam.tx = (sim.heart.x + 0.5 - N / 2) * 1.6; view.cam.tz = (sim.heart.z - 0.5 - N / 2) * 1.6;
    view.cam.vx = 0; view.cam.vz = 0;
    save();
    banner('LEVEL ' + sim.level + ' · ' + sim.levelCfg.name.toUpperCase());
  } catch (err) {
    if (bootStatus) { bootStatus.style.color = '#ff7a7a'; bootStatus.textContent = 'Start error: ' + (err && err.message || err); }
    console.error(err);
  }
}
let godMode = false; if (!IS_DEMO) { try { godMode = localStorage.getItem('loh-god') === '1'; } catch (e) {} }
function syncGod() {
  if (IS_DEMO) { if ($('lvGodBtn')) $('lvGodBtn').hidden = true; if ($('pauseGodBtn')) $('pauseGodBtn').hidden = true; if ($('godChip')) $('godChip').hidden = true; return; }
  const t = 'GOD MODE: ' + (godMode ? 'ON' : 'OFF');
  ['lvGodBtn', 'pauseGodBtn'].forEach((id) => { if ($(id)) $(id).textContent = t; });
  if ($('godChip')) $('godChip').hidden = !(godMode && sim);
}
function setGod(on) { if (IS_DEMO) return; godMode = on; try { localStorage.setItem('loh-god', on ? '1' : '0'); } catch (e) {} if (sim) sim.godMode = on; syncGod(); }
(function buildLvGrid() {
  const g = $('lvGrid');
  LEVELS.slice(0, MAX_LEVEL).forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.lv = i + 1; b.innerHTML = '<b>LV ' + (i + 1) + '</b>' + c.name; b.onclick = () => startGame(null, i + 1); g.appendChild(b); });
})();
function openLvSelect() { $('lvSelect').classList.remove('hidden'); syncGod(); }
$('lvSelBtn').onclick = openLvSelect;
$('pauseLvBtn').onclick = () => { $('menu').classList.add('hidden'); openLvSelect(); };
$('lvGodBtn').onclick = () => setGod(!godMode);
$('pauseGodBtn').onclick = () => setGod(!godMode);
$('lvBackBtn').onclick = () => { $('lvSelect').classList.add('hidden'); if (sim && !sim.over && $('title').classList.contains('hidden')) { $('menu').classList.remove('hidden'); } };
syncGod();
$('newBtn').addEventListener('click', () => startGame(null, 1));
$('continueBtn').addEventListener('click', () => startGame(loadSaved()));
if ($('nextLevelBtn')) $('nextLevelBtn').addEventListener('click', () => {
  const nextLv = sim ? Math.min(MAX_LEVEL, sim.level + 1) : 2;
  startGame(null, nextLv);
});
$('againBtn').addEventListener('click', () => {
  const targetLv = (sim && sim.over === 'win' && sim.level >= MAX_LEVEL) ? 1 : (sim ? sim.level : 1);
  try { localStorage.removeItem(ACTIVE_SAVE_KEY); } catch (e) {}
  startGame(null, targetLv);
});
if ($('newCampBtn')) $('newCampBtn').addEventListener('click', () => {
  try { localStorage.removeItem(ACTIVE_SAVE_KEY); } catch (e) {}
  startGame(null, 1);
});
function refreshContinue() {
  const c = $('continueBtn');
  const s = loadSaved();
  if (s) {
    let lv = 1;
    try { lv = Math.max(1, Math.min(MAX_LEVEL, Number(JSON.parse(s).level) || 1)); } catch (e) {}
    c.textContent = 'CONTINUE · LV ' + lv;
    c.hidden = false;
  } else c.hidden = true;
}
refreshContinue();
window.__lohReady = true;
if (bootStatus) bootStatus.textContent = '';
if (window.__lohAutoStart === 'new') startGame(null);
else if (window.__lohAutoStart === 'continue') startGame(loadSaved());

// ---------------------------------------------------------------- HUD buttons
function setMode(m) {
  if (!m) return;
  mode = m;
  if (m !== 'rooms') { roomChoice = null; }
  if (held && m !== 'hand') { held.held = false; held = null; }
  document.querySelectorAll('#mainBar button[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === m));
  $('roomBar').style.display = m === 'rooms' ? '' : 'none';
  view.setRoomTilt(m === 'rooms');
  updateHint();
}
function updateHint() {
  const h = $('hint');
  if (mode === 'dig') h.textContent = 'Tap rock / gold to dig · tap dug earth to claim · drag to pan';
  else if (mode === 'rooms') h.textContent = roomChoice ? (roomChoice === 'sell' ? 'Tap a room tile to sell it' : 'Tap claimed floor to place ' + roomChoice.toUpperCase()) : 'Choose a room · tap 🧱 for top-down walls';
  else if (mode === 'hand') h.textContent = held ? 'Tap open floor to drop ' + KINDS[held.kind].name : 'Tap a friendly creature to pick it up';
  else if (mode === 'slap') h.textContent = 'Tap a creature to slap it — it works faster for a while';
  else if (mode === 'heal') h.textContent = 'Tap near your creatures to cast Heal (30 Mana · +45% HP & +20 Mood)';
}
document.querySelectorAll('#mainBar button[data-mode]').forEach((b) => b.onclick = () => setMode(b.dataset.mode));
document.querySelectorAll('#roomBar button').forEach((b) => b.onclick = () => {
  const r = b.dataset.room;
  if (r === 'back') { setMode('dig'); return; }
  if (r === 'nib') { sim && sim.callNib(); return; }
  roomChoice = r;
  document.querySelectorAll('#roomBar button').forEach((x) => x.classList.toggle('active', x.dataset.room === roomChoice));
  updateHint();
});
setMode('dig');

function syncWallsBtn() {
  const btn = $('wallsBtn');
  if (!btn) return;
  btn.classList.toggle('active', view.wallsLowered);
  btn.textContent = view.wallsLowered ? '⬇' : '🧱';
}
function toggleWalls() {
  const lowered = view.toggleWalls();
  syncWallsBtn(); syncPauseWallsBtn();
  msg(lowered ? 'Lowered walls · Top-down view' : 'Full walls · Isometric view');
  return lowered;
}
if ($('wallsBtn')) $('wallsBtn').onclick = toggleWalls;
$('rotL').onclick = () => view.rotate(-1);
$('rotR').onclick = () => view.rotate(1);
$('zoomIn').onclick = () => view.zoomBy(1.25);
$('zoomOut').onclick = () => view.zoomBy(0.8);
$('nextWave').onclick = () => sim && sim.launchWave();
// ---------------------------------------------------------------- ?v=39 gothic Court menus
function syncSoundBtns() {
  const label = muted ? 'SOUND: OFF' : 'SOUND: ON';
  if ($('muteBtn')) $('muteBtn').textContent = label;
  if ($('titleSoundBtn')) $('titleSoundBtn').textContent = label;
}
function syncPauseWallsBtn() {
  const b = $('pauseWallsBtn');
  if (b) b.textContent = view.wallsLowered ? 'FULL WALLS' : 'LOWERED WALLS';
}
function fillPauseSummary() {
  if (!sim) return;
  if ($('pauseSub')) $('pauseSub').textContent = 'Level ' + sim.level + ' · ' + sim.levelCfg.name;
  $('pauseGold').textContent = Math.floor(sim.gold);
  $('pauseMons').textContent = sim.monsters().length + '/' + sim.beds();
  $('pauseWave').textContent = sim.wave >= sim.totalWaves ? 'Gate ' + Math.max(0, Math.round(sim.gateHp / sim.gateMax * 100)) + '%' : Math.min(sim.totalWaves, sim.wave + 1) + '/' + sim.totalWaves;
  $('pauseHeart').textContent = Math.max(0, Math.round(sim.heartHp / sim.heartMax * 100)) + '%';
}
function openPause() {
  if (!sim || sim.over) return;
  paused = true; save();
  fillPauseSummary(); syncSoundBtns(); syncPauseWallsBtn(); resetNewConfirm();
  $('menu').classList.remove('hidden');
}
function goTitle() {
  save();
  paused = true;
  $('menu').classList.add('hidden'); $('endScreen').classList.add('hidden');
  refreshContinue();
  $('title').classList.remove('hidden');
}
let newConfirmTimer = 0, newConfirmArmed = false;
function resetNewConfirm() { newConfirmArmed = false; clearTimeout(newConfirmTimer); if ($('menuNewBtn')) $('menuNewBtn').textContent = 'NEW GAME'; }
function toggleMute() { muted = !muted; SFX.setMuted(muted); syncSoundBtns(); if (!muted) SFX.play('ui'); }

$('menuBtn').onclick = openPause;
$('resumeBtn').onclick = () => { $('menu').classList.add('hidden'); if (sim && !sim.over) paused = false; };
$('muteBtn').onclick = toggleMute;
if ($('titleSoundBtn')) $('titleSoundBtn').onclick = toggleMute;
if ($('pauseWallsBtn')) $('pauseWallsBtn').onclick = () => { toggleWalls(); syncPauseWallsBtn(); };
$('saveBtn').onclick = () => { save(); $('saveBtn').textContent = 'SAVED ✓'; msg('Game saved'); setTimeout(() => { $('saveBtn').textContent = 'SAVE NOW'; }, 1600); };
if ($('menuTitleBtn')) $('menuTitleBtn').onclick = goTitle;
if ($('endTitleBtn')) $('endTitleBtn').onclick = goTitle;
$('menuNewBtn').onclick = () => {
  if (!newConfirmArmed) {
    newConfirmArmed = true; $('menuNewBtn').textContent = 'TAP AGAIN TO START OVER';
    clearTimeout(newConfirmTimer); newConfirmTimer = setTimeout(resetNewConfirm, 3000);
    return;
  }
  resetNewConfirm();
  try { localStorage.removeItem(ACTIVE_SAVE_KEY); } catch (e) {}
  startGame(null);
};

// ---------------------------------------------------------------- snappy pointer / touch input
const pointers = new Map();
let gesture = null; // {type:'pending'|'pan'|'pinch', ...}
const TAP_SLOP = 12;

canvas.addEventListener('pointerdown', (e) => {
  if (e.button && e.button !== 0) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  view.cam.vx = 0; view.cam.vz = 0;
  if (pointers.size === 1) {
    gesture = { type: 'pending', sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, lt: performance.now(), vx: 0, vy: 0 };
  } else if (pointers.size === 2) {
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
    if (gesture.d > 4) view.zoomBy(d / gesture.d);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    view.panPixels(mx - gesture.mx, my - gesture.my);
    gesture.d = d; gesture.mx = mx; gesture.my = my;
    return;
  }
  if (pointers.size !== 1) return;
  const dist = Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy);
  if (gesture.type === 'pending' && dist > TAP_SLOP) {
    gesture.type = 'pan';
    // pan from start so there's zero jump
    view.panPixels(e.clientX - gesture.sx, e.clientY - gesture.sy);
    gesture.lx = e.clientX; gesture.ly = e.clientY; gesture.lt = performance.now();
    return;
  }
  if (gesture.type === 'pan') {
    const now = performance.now();
    const dt = Math.max(0.008, (now - gesture.lt) / 1000);
    const dx = e.clientX - gesture.lx, dy = e.clientY - gesture.ly;
    view.panPixels(dx, dy);
    gesture.vx = gesture.vx * 0.55 + (dx / dt) * 0.45;
    gesture.vy = gesture.vy * 0.55 + (dy / dt) * 0.45;
    gesture.lx = e.clientX; gesture.ly = e.clientY; gesture.lt = now;
  }
});

function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (gesture && gesture.type === 'pending' && pointers.size === 0 && e.type === 'pointerup') {
    tap(e.clientX, e.clientY);
  } else if (gesture && gesture.type === 'pan' && pointers.size === 0) {
    // apply gentle pan inertia if recently moving
    if (performance.now() - gesture.lt < 90) view.setPanVelocityPixels(gesture.vx, gesture.vy);
  }
  if (pointers.size === 0) { gesture = null; }
  else if (pointers.size === 1) {
    const [p] = [...pointers.values()];
    gesture = { type: 'pan', lx: p.x, ly: p.y, sx: p.x, sy: p.y, lt: performance.now(), vx: 0, vy: 0 };
  }
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.zoomBy(e.deltaY < 0 ? 1.1 : 0.9); }, { passive: false });

function tap(px, py) {
  if (!sim || paused) return;
  const tl = view.pickTile(px, py);
  if (!tl || tl.x < 0 || tl.z < 0 || tl.x >= N || tl.z >= N) return;
  const idx = tl.z * N + tl.x;
  const tileType = sim.tiles[idx];
  const isWall = tileType === 0 || tileType === 1 || tileType === 7;
  if (mode === 'dig') {
    sim.tapDig(tl.x, tl.z);
    view.showTapRipple(tl.x, tl.z, tileType === 2 ? 0x6ad0ff : 0x6dff7a, isWall);
    return;
  }
  if (mode === 'rooms') {
    if (!roomChoice) { msg('Choose a room first'); return; }
    if (roomChoice === 'sell') sim.sell(tl.x, tl.z); else sim.placeRoom(roomChoice, tl.x, tl.z);
    view.showTapRipple(tl.x, tl.z, roomChoice === 'sell' ? 0xff7a5a : 0xffd24a, false);
    return;
  }
  const g = view.screenToGround(px, py);
  const gx = g.x / 1.6 + N / 2, gz = g.z / 1.6 + N / 2;
  if (mode === 'hand') {
    if (held) {
      if (sim.drop(held, tl.x, tl.z)) {
        view.showTapRipple(tl.x, tl.z, 0xffe094, false);
        sfx(held.kind === 'nib' ? 'dropTask' : 'drop');
        held = null; updateHint();
      }
      return;
    }
    const u = sim.unitAt(gx, gz, 0.95);
    if (u && u.team === 'ally') {
      sfx('pickup'); held = u; u.held = true; if (u.state === 'sleep') u.state = 'idle'; u.path = null; u.job = null; u.slot = null; selectedId = u.id;
      view.showTapRipple(Math.floor(u.x), Math.floor(u.z), 0xffe094, false);
      updateHint();
    } else if (u) msg('You can only pick up your own creatures');
    return;
  }
  if (mode === 'slap') {
    const u = sim.unitAt(gx, gz, 0.95);
    if (u && u.team === 'ally') {
      sim.slap(u);
      view.showTapRipple(Math.floor(u.x), Math.floor(u.z), 0xff6a5a, false);
    }
    return;
  }
  if (mode === 'heal') {
    if (sim.castHeal(gx, gz)) {
      view.showTapRipple(tl.x, tl.z, 0x5effc8, false);
    }
  }
}

// ---------------------------------------------------------------- loop
let last = performance.now(), frames = 0, fpsT = last, saveT = 0;
function fmt(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function updateHud() {
  if (!sim) return;
  if ($('lvChip')) $('lvChip').textContent = 'LV ' + sim.level;
  if ($('godChip')) $('godChip').hidden = !sim.godMode;
  { const lb = document.querySelector('#roomBar [data-room="library"]'); if (lb) lb.hidden = !sim.roomUnlocked('library'); }
  { const sb = document.querySelector('#roomBar [data-room="shrine"]'); if (sb) sb.hidden = !sim.roomUnlocked('shrine'); }
  if ($('gateChip')) { const multi = sim.gates.length > 1; $('gateChip').hidden = !multi; if (multi) $('gateChip').textContent = '⛩ ' + sim.gatesAlive + '/' + sim.gates.length; }
  if ($('manaChip')) {
    const hasMana = sim.level >= 3;
    $('manaChip').hidden = !hasMana;
    if (hasMana) $('manaChip').textContent = '✦ ' + Math.floor(sim.mana || 0);
  }
  if ($('healBtn')) {
    const hasHeal = sim.level >= 3;
    $('healBtn').hidden = !hasHeal;
    if (hasHeal) {
      $('healBtn').disabled = (sim.mana || 0) < 30 || (sim.healCooldown || 0) > 0;
    } else if (mode === 'heal') {
      setMode('dig');
    }
  }
  $('goldChip').textContent = '🪙 ' + Math.floor(sim.gold) + ' / ' + sim.goldCap();
  $('monChip').textContent = '👹 ' + sim.monsters().length + ' / ' + sim.beds();
  $('heartChip').textContent = '♥ ' + Math.max(0, Math.round(sim.heartHp / sim.heartMax * 100)) + '%';
  $('waveChip').textContent = sim.wave >= sim.totalWaves ? '⚔ Gate ' + Math.max(0, Math.round(sim.gateHp / sim.gateMax * 100)) + '%' : '⚔ ' + (sim.wave + 1) + '/' + sim.totalWaves + ' · ' + fmt(sim.nextWaveAt - sim.time);
  $('nextWave').disabled = sim.wave >= sim.totalWaves;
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
window.__loh = { get sim() { return sim; }, view, start: startGame, startLevel: (lv) => startGame(null, lv), tap, setMode, toggleWalls, pick: (x, y) => view.pickTile(x, y), project: (x, z) => view.project(x + 0.5, 0.5, z + 0.5) };
