// ?v=41 Lord of Hell SFX engine — zero-asset Web Audio synthesis.
const MUTE_KEY = 'lord-of-hell-muted';
let ctx = null, master = null, comp = null, noiseBuf = null;
let muted = false;
try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}
let voices = 0;
const MAX_VOICES = 24;
const last = {};
const COOLDOWN = { dig: 0.18, digGold: 0.2, hit: 0.11, bolt: 0.13, gold: 0.15, mark: 0.04, build: 0.06, reinforce: 0.25, kill: 0.08, levelup: 0.3, recruit: 0.5, error: 0.25, ui: 0.04, built: 0.25 };

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.2;
  master = ctx.createGain(); master.gain.value = 0.55;
  comp.connect(master).connect(ctx.destination);
  const len = Math.floor(ctx.sampleRate * 1.0);
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}
function unlock() {
  const c = ensure(); if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  // iOS Safari: play a silent buffer inside the gesture
  try { const b = c.createBufferSource(); b.buffer = c.createBuffer(1, 1, 22050); b.connect(c.destination); b.onended = () => b.disconnect(); b.start(0); } catch (e) {}
}
['pointerdown', 'touchstart', 'touchend', 'keydown'].forEach((ev) => window.addEventListener(ev, unlock, { passive: true, capture: true }));

function track(node, extra) {
  voices++;
  node.onended = () => { voices--; try { node.disconnect(); } catch (e) {} if (extra) for (const n of extra) { try { n.disconnect(); } catch (e) {} } };
}
const rnd = (amt) => 1 + (Math.random() * 2 - 1) * amt;

// oscillator tone with envelope
function tone(t, { f = 440, f2 = null, type = 'sine', dur = 0.2, vol = 0.2, a = 0.005, lp = null, detune = 0 }) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const nodes = [g]; let out = o;
  if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; out.connect(fl); out = fl; nodes.push(fl); }
  out.connect(g).connect(comp);
  track(o, nodes); o.start(t); o.stop(t + dur + 0.05);
}
// filtered noise burst
function noise(t, { dur = 0.15, vol = 0.2, type = 'bandpass', f = 1000, f2 = null, q = 1, a = 0.003 }) {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.playbackRate.value = rnd(0.1);
  fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(comp);
  track(s, [fl, g]); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
function chord(t, freqs, o) { for (const f of freqs) tone(t, { ...o, f }); }
function horn(t, f, dur, vol = 0.14) {
  for (const det of [-9, 0, 8]) tone(t, { f, type: 'sawtooth', dur, vol: vol / 2, a: 0.12, lp: 700, detune: det });
  tone(t, { f: f / 2, type: 'triangle', dur, vol: vol / 1.5, a: 0.1 });
}

export const SOUNDS = {
  ui(t, p) { tone(t, { f: 900 * p, f2: 500 * p, type: 'triangle', dur: 0.06, vol: 0.12 }); noise(t, { dur: 0.03, vol: 0.08, f: 3000 * p, q: 2 }); },
  mark(t, p) { noise(t, { dur: 0.05, vol: 0.12, type: 'highpass', f: 2500 * p }); tone(t, { f: 1400 * p, type: 'sine', dur: 0.04, vol: 0.05 }); },
  dig(t, p) { noise(t, { dur: 0.12, vol: 0.22, f: 900 * p, f2: 300, q: 0.8 }); tone(t, { f: 110 * p, f2: 55, type: 'sine', dur: 0.12, vol: 0.22 }); },
  digGold(t, p) { SOUNDS.dig(t, p); tone(t + 0.01, { f: 2093 * p, type: 'sine', dur: 0.35, vol: 0.08 }); tone(t + 0.01, { f: 3140 * p, type: 'sine', dur: 0.2, vol: 0.04 }); },
  gold(t, p) { for (let i = 0; i < 5; i++) { const f = [2349, 2637, 3136, 2794, 3520][i] * p * rnd(0.03); tone(t + i * 0.045 + Math.random() * 0.02, { f, type: 'sine', dur: 0.22, vol: 0.06 }); } },
  build(t, p) { tone(t, { f: 90 * p, f2: 45, type: 'sine', dur: 0.25, vol: 0.32 }); noise(t, { dur: 0.18, vol: 0.18, type: 'lowpass', f: 700 * p, f2: 150 }); },
  built(t, p) { chord(t, [130.8, 196, 261.6].map((f) => f * p), { type: 'sawtooth', dur: 0.9, vol: 0.06, a: 0.06, lp: 900 }); tone(t, { f: 65 * p, type: 'sine', dur: 0.5, vol: 0.2 }); noise(t, { dur: 0.1, vol: 0.12, type: 'lowpass', f: 500 }); },
  reinforce(t, p) { tone(t, { f: 620 * p, type: 'square', dur: 0.18, vol: 0.05, lp: 2500 }); tone(t, { f: 931 * p, type: 'sine', dur: 0.4, vol: 0.06 }); tone(t, { f: 80, f2: 50, dur: 0.15, vol: 0.25 }); noise(t, { dur: 0.05, vol: 0.15, f: 3000, q: 1 }); },
  pickup(t, p) { noise(t, { dur: 0.18, vol: 0.12, f: 600 * p, f2: 2400 * p, q: 1.5 }); tone(t + 0.1, { f: 520 * p, f2: 880 * p, type: 'sine', dur: 0.08, vol: 0.08 }); },
  drop(t, p) { tone(t, { f: 150 * p, f2: 60, type: 'sine', dur: 0.16, vol: 0.25 }); noise(t, { dur: 0.08, vol: 0.12, type: 'lowpass', f: 600 }); },
  dropTask(t, p) { SOUNDS.drop(t, p); tone(t + 0.05, { f: 1318 * p, dur: 0.18, vol: 0.06 }); tone(t + 0.11, { f: 1760 * p, dur: 0.22, vol: 0.05 }); },
  slap(t, p) { noise(t, { dur: 0.07, vol: 0.4, f: 1800 * p, q: 0.7, a: 0.001 }); tone(t, { f: 320 * p, f2: 90, type: 'triangle', dur: 0.14, vol: 0.22 }); },
  hit(t, p) { noise(t, { dur: 0.06, vol: 0.2, f: 2200 * p, q: 1.2, a: 0.001 }); tone(t, { f: 1700 * p, type: 'square', dur: 0.05, vol: 0.025, lp: 4000 }); tone(t, { f: 140 * p, f2: 70, dur: 0.08, vol: 0.14 }); },
  bolt(t, p) { tone(t, { f: 300 * p, f2: 1100 * p, type: 'sawtooth', dur: 0.18, vol: 0.05, lp: 2200 }); noise(t, { dur: 0.2, vol: 0.08, f: 1200 * p, f2: 4000, q: 3 }); },
  kill(t, p) { tone(t, { f: 70 * p, f2: 35, dur: 0.4, vol: 0.3 }); tone(t, { f: 220 * p, f2: 90, type: 'sawtooth', dur: 0.5, vol: 0.05, lp: 600 }); noise(t, { dur: 0.25, vol: 0.12, type: 'lowpass', f: 500, f2: 120 }); },
  levelup(t, p) { [523.3, 659.3, 784, 1046.5].forEach((f, i) => { tone(t + i * 0.09, { f: f * p, type: 'triangle', dur: 0.35, vol: 0.1 }); tone(t + i * 0.09, { f: f * 2 * p, dur: 0.25, vol: 0.03 }); }); },
  recruit(t, p) { tone(t, { f: 55 * p, f2: 82, type: 'sawtooth', dur: 1.1, vol: 0.08, a: 0.25, lp: 400 }); tone(t, { f: 110 * p, type: 'sine', dur: 1.0, vol: 0.1, a: 0.2 }); noise(t + 0.3, { dur: 0.7, vol: 0.05, f: 4000, f2: 8000, q: 4, a: 0.2 }); },
  heal(t, p) { chord(t, [392, 493.9, 587.3, 784].map((f) => f * p), { type: 'sine', dur: 1.1, vol: 0.06, a: 0.08 }); for (let i = 0; i < 6; i++) tone(t + 0.1 + i * 0.07, { f: (1568 + i * 220) * p, dur: 0.18, vol: 0.03 }); noise(t, { dur: 0.8, vol: 0.04, f: 3000, f2: 9000, q: 2, a: 0.2 }); },
  wave(t, p) { horn(t, 98 * p, 1.1); horn(t + 0.9, 73.4 * p, 1.4); tone(t, { f: 49, dur: 1.2, vol: 0.18, a: 0.2 }); },
  gateAlarm(t, p) { horn(t, 146.8 * p, 0.45, 0.16); horn(t + 0.5, 146.8 * p, 0.6, 0.16); },
  gatefall(t, p) { tone(t, { f: 50, f2: 25, dur: 1.6, vol: 0.4, a: 0.02 }); noise(t, { dur: 1.4, vol: 0.3, type: 'lowpass', f: 900, f2: 80, a: 0.01 }); for (let i = 0; i < 5; i++) noise(t + 0.1 + i * 0.12, { dur: 0.12, vol: 0.12, f: 1500 + Math.random() * 1500, q: 1.5 }); horn(t + 0.7, 130.8 * p, 1.4, 0.12); horn(t + 0.7, 196 * p, 1.4, 0.08); },
  win(t) { const prog = [[261.6, 329.6, 392], [349.2, 440, 523.3], [392, 493.9, 587.3], [523.3, 659.3, 784]]; prog.forEach((c, i) => chord(t + i * 0.42, c, { type: 'sawtooth', dur: i === 3 ? 1.8 : 0.5, vol: 0.05, a: 0.04, lp: 1600 })); tone(t + 1.26, { f: 65.4, dur: 1.8, vol: 0.2 }); },
  lose(t) { [0, 1.1, 2.2].forEach((d, i) => { const f = [196, 174.6, 146.8][i]; tone(t + d, { f, dur: 2.2, vol: 0.12 }); tone(t + d, { f: f * 2.76, dur: 1.4, vol: 0.04 }); tone(t + d, { f: f / 2, dur: 1.8, vol: 0.12 }); }); },
  error(t) { tone(t, { f: 120, f2: 90, type: 'triangle', dur: 0.09, vol: 0.18 }); tone(t + 0.11, { f: 100, f2: 75, type: 'triangle', dur: 0.11, vol: 0.18 }); },
};
const PITCH_VAR = { win: 0, lose: 0, error: 0, wave: 0.02, gateAlarm: 0.02, gatefall: 0.02, built: 0.03, levelup: 0.02, heal: 0.02 };

export function play(name) {
  if (muted) return;
  const fn = SOUNDS[name]; if (!fn) return;
  const c = ensure(); if (!c || c.state !== 'running') { if (c && c.state === 'suspended') c.resume().catch(() => {}); if (!c || c.state !== 'running') return; }
  const t = c.currentTime;
  const cd = COOLDOWN[name] || 0;
  if (cd && last[name] != null && t - last[name] < cd) return;
  if (voices > MAX_VOICES && !(name in PITCH_VAR)) return;
  last[name] = t;
  try { fn(t + 0.005, rnd(PITCH_VAR[name] ?? 0.08)); } catch (e) {}
}
export function isMuted() { return muted; }
export function setMuted(m) {
  muted = !!m;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) {}
  if (ctx) { if (muted) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); }
}
