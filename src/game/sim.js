// Lord of Hell — playable 3D game simulation (no rendering here).
// Balance: GAMEPLAY-ROADMAP.md #2 (tempo -25..30%, first raid 180s, gaps 150s, melee 1.4s,
// ranged 2.0s, combat HP x1.75) and #3 (300g Heart cap + 300g per finished Vault tile,
// physical Nib gold hauling). Traps & locked doors are cut.
export const N = 24;
export const TILE = 1.6;
export const SAVE_KEY = 'lord-of-hell-3d-v1';

export const ROCK = 0, GOLD = 1, DUG = 2, OWN = 3, HEART = 4, PORTAL = 5, GATE = 6, BEDROCK = 7;

export const TEMPO = 0.73;
export const HEART_CAP = 400;
export const VAULT_TILE_CAP = 300;
export const MELEE_INTERVAL = 1.4;
export const RANGED_INTERVAL = 2.0;
export const HP_MULT = 1.75;
export const FIRST_RAID = 180;
export const RAID_GAP = 150;
export const LEVELS = [
  {
    level: 1, name: 'First Hold', sub: 'A modest cavern to claim and defend.',
    gold: 220, gateHp: 500, firstRaid: 180, raidGap: 150,
    heart: { x: 11, z: 15 }, portal: { x: 11, z: 11 }, gate: { x: 12, z: 2 },
    dugRects: [], bedrockRects: [],
    veins: [[6, 15], [6, 16], [5, 16], [17, 15], [17, 16], [18, 15], [7, 11], [7, 10], [16, 10], [16, 11], [10, 7], [11, 7], [12, 7], [4, 5], [19, 6], [19, 19], [4, 19]],
    waves: [
      ['scout'],
      ['scout', 'scout'],
      ['scout', 'knight'],
      ['knight', 'scout', 'scout'],
      ['knight', 'knight', 'scout'],
    ],
    heroLevels: [1, 1, 1, 2, 2],
  },
  {
    level: 2, name: 'Wider Cavern', sub: 'Broad chambers and an eastern Hero Gate.',
    gold: 360, gateHp: 400, firstRaid: 210, raidGap: 160,
    heart: { x: 8, z: 17 }, portal: { x: 8, z: 13 }, gate: { x: 17, z: 3 }, gates: [{ x: 17, z: 3 }, { x: 4, z: 4 }],
    dugRects: [[11, 11, 15, 14], [14, 6, 17, 8]],
    bedrockRects: [[12, 8, 13, 9]],
    veins: [[5, 17], [5, 18], [11, 17], [11, 18], [3, 16], [3, 17], [4, 17], [13, 18], [14, 18], [15, 17], [4, 10], [5, 10], [6, 9], [16, 12], [17, 12], [18, 13], [10, 5], [11, 5], [12, 5], [19, 18], [20, 18]],
    waves: [
      ['scout', 'scout'],
      ['scout', 'knight'],
      ['knight', 'scout', 'scout'],
      ['knight', 'knight', 'scout'],
      ['knight', 'knight', 'scout', 'scout'],
    ],
    heroLevels: [1, 1, 2, 2, 2],
  },
  {
    level: 3, name: 'The Iron Chokepoints', sub: 'Bedrock ribs, Dark Shrine, and twin fortified Hero Portals.',
    gold: 380, gateHp: 420, firstRaid: 270, raidGap: 170,
    heart: { x: 11, z: 13 }, portal: { x: 11, z: 9 }, gate: { x: 3, z: 5 }, gates: [{ x: 3, z: 5 }, { x: 20, z: 19 }],
    dugRects: [[3, 8, 5, 10], [15, 18, 18, 19], [18, 15, 19, 18]],
    bedrockRects: [[6, 3, 7, 8], [6, 11, 7, 15], [15, 13, 17, 15], [14, 18, 14, 21], [15, 4, 16, 8], [17, 8, 20, 8]],
    veins: [[8, 12], [8, 13], [14, 12], [14, 13], [18, 5], [19, 5], [18, 6], [19, 6], [20, 6], [9, 6], [10, 6], [4, 16], [5, 16], [11, 18], [12, 18]],
    waves: [
      ['scout', 'scout'],
      ['scout', 'knight'],
      ['scout', 'scout', 'knight'],
      ['knight', 'knight', 'scout'],
      ['marshal', 'knight', 'scout'],
      ['marshal', 'knight', 'knight'],
    ],
    heroLevels: [1, 1, 2, 2, 3, 3],
  },
  {
    level: 4, name: 'Gilded Seam', sub: 'A rich gold vein seals the path to the gate.',
    gold: 360, gateHp: 850, firstRaid: 240, raidGap: 155,
    heart: { x: 12, z: 18 }, portal: { x: 12, z: 14 }, gate: { x: 12, z: 2 },
    dugRects: [[7, 10, 17, 11], [9, 5, 15, 6]],
    bedrockRects: [[1, 7, 8, 8], [16, 7, 22, 8]],
    veins: [[9, 7], [10, 7], [11, 7], [12, 7], [13, 7], [14, 7], [15, 7], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [5, 16], [5, 17], [18, 16], [18, 17], [6, 4], [17, 4]],
    waves: [
      ['scout', 'knight'],
      ['knight', 'scout', 'scout'],
      ['knight', 'knight', 'scout'],
      ['knight', 'knight', 'knight'],
      ['marshal', 'knight', 'scout'],
      ['marshal', 'knight', 'knight'],
    ],
    heroLevels: [1, 2, 2, 3, 3, 3],
  },
  {
    level: 5, name: 'Shattered Chasm', sub: 'An ancient bedrock wall splits the dungeon in two.',
    gold: 250, gateHp: 960, firstRaid: 155, raidGap: 130,
    heart: { x: 11, z: 18 }, portal: { x: 11, z: 14 }, gate: { x: 11, z: 2 }, gates: [{ x: 11, z: 2 }, { x: 3, z: 3 }, { x: 20, z: 3 }],
    dugRects: [[3, 6, 4, 16], [19, 6, 20, 16], [7, 5, 16, 6]],
    bedrockRects: [[6, 9, 17, 10]],
    veins: [[5, 18], [5, 19], [17, 18], [17, 19], [6, 12], [7, 12], [16, 12], [17, 12], [9, 7], [10, 7], [13, 7], [14, 7], [3, 3], [4, 3], [19, 3], [20, 3]],
    waves: [
      ['knight', 'scout', 'scout'],
      ['knight', 'knight', 'scout'],
      ['knight', 'knight', 'scout', 'scout'],
      ['marshal', 'scout', 'scout'],
      ['marshal', 'knight', 'scout'],
      ['marshal', 'knight', 'knight'],
      ['marshal', 'knight', 'knight', 'scout'],
    ],
    heroLevels: [2, 2, 2, 3, 3, 3, 4],
  },
  {
    level: 6, name: 'Twin Flanks', sub: 'Dual approaches converge on a fortified Hero Gate.',
    gold: 260, gateHp: 1080, firstRaid: 150, raidGap: 125,
    heart: { x: 12, z: 18 }, portal: { x: 8, z: 15 }, gate: { x: 12, z: 3 },
    dugRects: [[4, 5, 6, 14], [18, 5, 20, 14], [6, 5, 18, 6]],
    bedrockRects: [[9, 8, 15, 10], [10, 11, 14, 11]],
    veins: [[16, 16], [17, 16], [17, 17], [4, 18], [5, 18], [7, 10], [7, 11], [16, 10], [16, 11], [8, 3], [9, 3], [15, 3], [16, 3], [11, 13], [12, 13]],
    waves: [
      ['knight', 'knight'],
      ['knight', 'knight', 'scout', 'scout'],
      ['marshal', 'knight', 'scout'],
      ['knight', 'knight', 'knight', 'scout'],
      ['marshal', 'knight', 'knight'],
      ['marshal', 'knight', 'knight', 'scout'],
      ['marshal', 'marshal', 'knight'],
    ],
    heroLevels: [2, 2, 3, 3, 3, 4, 4],
  },
  {
    level: 7, name: 'Vault of Greed', sub: 'A glittering central chamber lures both greed and steel.',
    gold: 260, gateHp: 1200, firstRaid: 145, raidGap: 120,
    heart: { x: 18, z: 17 }, portal: { x: 18, z: 13 }, gate: { x: 4, z: 4 },
    dugRects: [[9, 9, 14, 14], [6, 5, 9, 9]],
    bedrockRects: [[14, 5, 16, 8], [7, 15, 10, 17]],
    veins: [[10, 10], [11, 10], [12, 10], [13, 10], [10, 13], [11, 13], [12, 13], [13, 13], [15, 18], [15, 19], [20, 10], [20, 11], [4, 12], [5, 12], [10, 4], [11, 4]],
    waves: [
      ['knight', 'knight', 'scout'],
      ['knight', 'knight', 'knight'],
      ['marshal', 'knight', 'scout'],
      ['marshal', 'knight', 'knight'],
      ['marshal', 'knight', 'knight', 'scout'],
      ['marshal', 'marshal', 'scout', 'scout'],
      ['marshal', 'marshal', 'knight', 'knight'],
    ],
    heroLevels: [2, 3, 3, 3, 4, 4, 4],
  },
  {
    level: 8, name: 'Obsidian Gauntlet', sub: 'Narrow bedrock bridges force every battle into choke points.',
    gold: 280, gateHp: 1350, firstRaid: 140, raidGap: 115,
    heart: { x: 12, z: 19 }, portal: { x: 12, z: 15 }, gate: { x: 12, z: 2 },
    dugRects: [[11, 4, 13, 13], [5, 9, 19, 10]],
    bedrockRects: [[1, 11, 9, 12], [15, 11, 22, 12], [1, 6, 9, 7], [15, 6, 22, 7]],
    veins: [[6, 17], [7, 17], [7, 18], [17, 17], [18, 17], [17, 18], [3, 9], [4, 9], [20, 9], [21, 9], [6, 3], [7, 3], [17, 3], [18, 3]],
    waves: [
      ['knight', 'knight', 'knight'],
      ['marshal', 'knight', 'scout'],
      ['marshal', 'knight', 'knight'],
      ['marshal', 'knight', 'knight', 'scout'],
      ['marshal', 'marshal', 'knight'],
      ['marshal', 'marshal', 'knight', 'scout'],
      ['marshal', 'marshal', 'knight', 'knight'],
      ['marshal', 'marshal', 'marshal', 'knight'],
    ],
    heroLevels: [3, 3, 3, 4, 4, 4, 4, 5],
  },
  {
    level: 9, name: 'Citadel Approach', sub: 'Bastion walls shield an elite hero garrison.',
    gold: 300, gateHp: 1500, firstRaid: 135, raidGap: 110,
    heart: { x: 4, z: 19 }, portal: { x: 4, z: 15 }, gate: { x: 19, z: 3 },
    dugRects: [[8, 14, 15, 16], [13, 7, 16, 14], [14, 5, 19, 7]],
    bedrockRects: [[10, 9, 12, 12], [17, 9, 20, 12], [6, 6, 9, 8]],
    veins: [[8, 19], [9, 19], [9, 20], [3, 10], [4, 10], [5, 10], [18, 15], [19, 15], [19, 16], [11, 5], [12, 5], [13, 5], [17, 19], [18, 19]],
    waves: [
      ['knight', 'knight', 'knight', 'scout'],
      ['marshal', 'knight', 'knight'],
      ['marshal', 'knight', 'knight', 'scout'],
      ['marshal', 'marshal', 'knight'],
      ['marshal', 'marshal', 'knight', 'knight'],
      ['marshal', 'marshal', 'knight', 'knight', 'scout'],
      ['marshal', 'marshal', 'marshal', 'knight'],
      ['marshal', 'marshal', 'marshal', 'knight', 'knight'],
    ],
    heroLevels: [3, 3, 4, 4, 4, 5, 5, 5],
  },
  {
    level: 10, name: "Lord's Reckoning", sub: 'The final Hero Citadel — smash the gate to rule all.',
    gold: 350, gateHp: 1700, firstRaid: 130, raidGap: 105,
    heart: { x: 12, z: 19 }, portal: { x: 12, z: 15 }, gate: { x: 12, z: 2 },
    dugRects: [[4, 11, 20, 12], [5, 5, 7, 11], [17, 5, 19, 11], [8, 5, 16, 6]],
    bedrockRects: [[9, 8, 15, 9], [1, 8, 3, 9], [21, 8, 22, 9]],
    veins: [[5, 17], [6, 17], [6, 18], [18, 17], [19, 17], [18, 18], [3, 13], [4, 13], [20, 13], [21, 13], [9, 6], [15, 6], [4, 3], [5, 3], [19, 3], [20, 3]],
    waves: [
      ['marshal', 'knight', 'knight'],
      ['marshal', 'knight', 'knight', 'scout'],
      ['marshal', 'marshal', 'knight'],
      ['marshal', 'marshal', 'knight', 'knight'],
      ['marshal', 'marshal', 'knight', 'knight', 'scout'],
      ['marshal', 'marshal', 'marshal', 'knight'],
      ['marshal', 'marshal', 'marshal', 'knight', 'knight'],
      ['marshal', 'marshal', 'marshal', 'knight', 'knight', 'scout'],
      ['marshal', 'marshal', 'marshal', 'marshal', 'knight', 'knight'],
    ],
    heroLevels: [3, 4, 4, 4, 5, 5, 5, 5, 5],
  },
];
export const TOTAL_WAVES = LEVELS[0].waves.length;

export const ROOM_COST = { den: 40, hatchery: 55, train: 75, vault: 35, library: 60, shrine: 90 };
export const ROOM_NAME = { den: 'Den', hatchery: 'Hatchery', train: 'Training Room', vault: 'Vault', library: 'Library', shrine: 'Dark Shrine' };
export const ROOM_UNLOCK = { library: 2, shrine: 3 };
const SELL_RATIO = 0.5;

export const KINDS = {
  nib:      { name: 'Nib',         hp: 16,  atk: 1, speed: 1.7, radius: 0.26, ranged: false, worker: true },
  goblin:   { name: 'Goblin',      hp: 30,  atk: 4, speed: 1.5, radius: 0.30, ranged: false },
  skeleton: { name: 'Skeleton',    hp: 27,  atk: 5, speed: 1.4, radius: 0.28, ranged: false },
  lizard:   { name: 'Cave Lizard', hp: 40,  atk: 5, speed: 1.6, radius: 0.34, ranged: false },
  wisp:     { name: 'Wisp',        hp: 22,  atk: 4, speed: 1.5, radius: 0.30, ranged: true },
  warlock:  { name: 'Warlock',     hp: 34,  atk: 7, speed: 1.2, radius: 0.30, ranged: true },
  gnasher:  { name: 'Gnasher',     hp: 62,  atk: 8, speed: 1.1, radius: 0.42, ranged: false },
  scout:    { name: 'Scout',       hp: 27,  atk: 4, speed: 1.5, radius: 0.30, ranged: false, hero: true },
  knight:   { name: 'Knight',      hp: 51,  atk: 6, speed: 1.2, radius: 0.34, ranged: false, hero: true },
  marshal:  { name: 'Marshal',     hp: 105, atk: 8, speed: 1.0, radius: 0.42, ranged: false, hero: true },
};

const idx = (x, z) => z * N + x;
const inb = (x, z) => x >= 0 && z >= 0 && x < N && z < N;
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function mulberry(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Sim {
  constructor(saved, levelNum = 1) {
    this.listeners = [];
    if (saved) this.load(saved); else this.newGame(levelNum);
  }
  get gate() { return this.gates.find((g) => !g.dead) || this.gates[0]; }
  get gateHp() { return this.gates.reduce((a, g) => a + Math.max(0, g.hp), 0); }
  set gateHp(v) { if (this.gates && this.gates[0]) { this.gates[0].hp = v; if (v <= 0) this.gates[0].dead = true; } }
  get gateMax() { return this.gates.reduce((a, g) => a + g.maxHp, 0); }
  set gateMax(v) {}
  get gatesAlive() { return this.gates.filter((g) => !g.dead).length; }
  hasConnectedRoom(type, minTiles) { return this.roomGroups(type).some((g) => g.length >= minTiles); }
  roomUnlocked(type) { return (this.level || 1) >= (ROOM_UNLOCK[type] || 1); }
  get totalWaves() { return this.levelCfg ? this.levelCfg.waves.length : TOTAL_WAVES; }
  on(fn) { this.listeners.push(fn); }
  emit(type, data = {}) { for (const f of this.listeners) f(type, data); }
  pop(x, z, text, color = '#ffe08a', y = 1.2) { this.emit('pop', { x, z, text, color, y }); }

  newGame(levelNum = 1) {
    const lv = Math.max(1, Math.min(LEVELS.length, Math.floor(Number(levelNum) || 1)));
    const cfg = LEVELS[lv - 1];
    this.level = lv;
    this.levelCfg = cfg;
    this.time = 0;
    this.gold = cfg.gold;
    this.heartMax = this.heartHp = Math.round(1200 * HP_MULT);
    this.wave = 0;
    this.nextWaveAt = cfg.firstRaid;
    this.warned = false;
    this.over = null;
    this.tiles = new Uint8Array(N * N).fill(ROCK);
    this.reinforced = new Uint8Array(N * N);
    this.mark = new Uint8Array(N * N);
    this.claimMark = new Uint8Array(N * N);
    this.room = new Array(N * N).fill(null);
    this.mana = lv >= 3 ? 35 : 0;
    this.maxMana = 100;
    this.healCooldown = 0;
    this.built = new Uint8Array(N * N);
    this.work = new Float32Array(N * N);
    this.goldPile = new Float32Array(N * N);
    this.bedOwner = new Int32Array(N * N).fill(-1);
    this.units = [];
    this.nextId = 1;
    this.nibCost = 150;
    this.portalTimer = 12;
    this.recruitCount = 0;
    this.rng = mulberry(20261220 + (lv - 1) * 7919);

    const set = (x, z, t) => { if (inb(x, z)) this.tiles[idx(x, z)] = t; };
    for (let i = 0; i < N; i++) { set(i, 0, BEDROCK); set(i, N - 1, BEDROCK); set(0, i, BEDROCK); set(N - 1, i, BEDROCK); }
    for (const [x1, z1, x2, z2] of (cfg.bedrockRects || [])) {
      for (let z = z1; z <= z2; z++) for (let x = x1; x <= x2; x++) if (x > 0 && x < N - 1 && z > 0 && z < N - 1) set(x, z, BEDROCK);
    }
    for (const [x1, z1, x2, z2] of (cfg.dugRects || [])) {
      for (let z = z1; z <= z2; z++) for (let x = x1; x <= x2; x++) if (x > 0 && x < N - 1 && z > 0 && z < N - 1) set(x, z, DUG);
    }
    this.heart = { x: cfg.heart.x, z: cfg.heart.z };
    for (let z = this.heart.z - 2; z <= this.heart.z + 2; z++) for (let x = this.heart.x - 2; x <= this.heart.x + 2; x++) if (x > 0 && x < N - 1 && z > 0 && z < N - 1) set(x, z, OWN);
    set(this.heart.x, this.heart.z, HEART);

    this.portal = { x: cfg.portal.x, z: cfg.portal.z };
    for (let z = this.portal.z - 1; z <= this.portal.z + 1; z++) for (let x = this.portal.x - 1; x <= this.portal.x + 1; x++) if (x > 0 && x < N - 1 && z > 0 && z < N - 1) set(x, z, OWN);
    set(this.portal.x, this.portal.z, PORTAL);

    // Connect portal chamber to heart chamber with claimed floor if not touching
    const cx0 = Math.min(this.heart.x, this.portal.x), cx1 = Math.max(this.heart.x, this.portal.x);
    const cz0 = Math.min(this.heart.z, this.portal.z), cz1 = Math.max(this.heart.z, this.portal.z);
    for (let x = cx0; x <= cx1; x++) if (this.tiles[idx(x, this.portal.z)] === ROCK || this.tiles[idx(x, this.portal.z)] === DUG) set(x, this.portal.z, OWN);
    for (let z = cz0; z <= cz1; z++) if (this.tiles[idx(this.heart.x, z)] === ROCK || this.tiles[idx(this.heart.x, z)] === DUG) set(this.heart.x, z, OWN);

    const ghp = Math.round(cfg.gateHp * HP_MULT);
    this.gates = (cfg.gates || [cfg.gate]).map((g, i) => ({ id: i, x: g.x, z: g.z, hp: ghp, maxHp: ghp, dead: false, triggers: [0.75, 0.5, 0.25], lastTriggerAt: -999 }));
    for (const g of this.gates) {
      for (let z = g.z - 1; z <= g.z + 1; z++) for (let x = g.x - 1; x <= g.x + 1; x++) if (x > 0 && x < N - 1 && z > 0 && z < N - 1) set(x, z, DUG);
      set(g.x, g.z, GATE);
    }

    for (const [x, z] of cfg.veins) if (inb(x, z) && this.tiles[idx(x, z)] === ROCK) set(x, z, GOLD);
    this.goldValue = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) if (this.tiles[i] === GOLD) this.goldValue[i] = 140 + Math.floor(this.rng() * 61);

    const hx = this.heart.x, hz = this.heart.z;
    for (let k = 0; k < 4; k++) this.spawn('nib', hx - 1 + (k % 2) * 2, hz - 1 + Math.floor(k / 2) * 2, 'ally');
    this.spawn('goblin', hx - 1, hz + 1, 'ally');
    this.spawn('goblin', hx + 1, hz + 1, 'ally');
    this.version = 1;
    this.assignBeds();
  }

  spawn(kind, x, z, team) {
    const K = KINDS[kind];
    const u = {
      id: this.nextId++, kind, team, x: x + 0.5, z: z + 0.5,
      level: 1, xp: 0, hp: Math.round(K.hp * HP_MULT), maxHp: Math.round(K.hp * HP_MULT),
      state: 'idle', job: null, path: null, pathI: 0, timer: Math.random() * 2,
      cd: 0, hunger: 0.1, tired: 0.05, mood: 80, lastSlapAt: -999, moodWarned: false,
      carry: 0, held: false, slap: 0, face: 0,
      bed: -1, hurt: 0, dead: false, slot: null, attackAnim: 0, purpose: null,
    };
    if (team === 'hero') { u.level = this.heroLevel || 1; const m = 1 + 0.3 * (u.level - 1); u.maxHp = u.hp = Math.round(K.hp * HP_MULT * m); }
    this.units.push(u);
    return u;
  }

  t(x, z) { return inb(x, z) ? this.tiles[idx(x, z)] : BEDROCK; }
  walkable(x, z) { const t = this.t(x, z); return t === DUG || t === OWN ; } // Heart & Portal tiles are solid landmarks
  owned(x, z) { const t = this.t(x, z); return t === OWN || t === HEART || t === PORTAL; }
  isSolidTile(x, z) { const t = this.t(x, z); return t === ROCK || t === GOLD || t === BEDROCK; }
  touch() { this.version++; }
  goldCap() { let c = HEART_CAP; if (this.godMode) return 9999; for (let i = 0; i < N * N; i++) if (this.room[i] === 'vault' && this.built[i]) c += VAULT_TILE_CAP; return c; }
  beds() { let c = 0; for (let i = 0; i < N * N; i++) if (this.room[i] === 'den' && this.built[i]) c++; return c; }
  monsters() { return this.units.filter((u) => u.team === 'ally' && u.kind !== 'nib' && !u.dead); }
  heroes() { return this.units.filter((u) => u.team === 'hero' && !u.dead); }
  roomTiles(type, builtOnly = true) { const out = []; for (let i = 0; i < N * N; i++) if (this.room[i] === type && (!builtOnly || this.built[i])) out.push(i); return out; }
  finishedCount(type) { return this.roomTiles(type).length; }

  roomGroups(type) {
    const seen = new Set(), groups = [];
    for (const i of this.roomTiles(type)) {
      if (seen.has(i)) continue;
      const g = [], st = [i]; seen.add(i);
      while (st.length) {
        const c = st.pop(); g.push(c);
        const cx = c % N, cz = Math.floor(c / N);
        for (const [dx, dz] of D4) { const nx = cx + dx, nz = cz + dz; if (!inb(nx, nz)) continue; const j = idx(nx, nz); if (!seen.has(j) && this.room[j] === type && this.built[j]) { seen.add(j); st.push(j); } }
      }
      groups.push(g);
    }
    return groups;
  }

  // Training dummies: every 2x2 block of a training room gets one dummy (4 sparring spots).
  dummies() {
    const out = [];
    for (const g of this.roomGroups('train')) {
      const set = new Set(g);
      const used = new Set();
      const sorted = g.slice().sort((a, b) => a - b);
      for (const i of sorted) {
        const x = i % N, z = Math.floor(i / N);
        if (x + 1 >= N || z + 1 >= N) continue;
        const sq = [i, idx(x + 1, z), idx(x, z + 1), idx(x + 1, z + 1)];
        if (sq.every((j) => set.has(j) && !used.has(j))) { sq.forEach((j) => used.add(j)); out.push({ tile: i, x: x + 1, z: z + 1 }); }
      }
      let lone = 0;
      for (const i of sorted) if (!used.has(i)) { used.add(i); if (lone++ % 2 === 0) out.push({ tile: i, x: (i % N) + 0.5, z: Math.floor(i / N) + 0.5 }); }
    }
    return out;
  }

  findPath(sx, sz, tx, tz, allowDig) {
    sx = Math.floor(sx); sz = Math.floor(sz); tx = Math.floor(tx); tz = Math.floor(tz);
    if (!inb(tx, tz) || !inb(sx, sz)) return null;
    if (!this.walkable(tx, tz)) {
      let best = null, bd = 1e9;
      for (const [dx, dz] of D4) { const nx = tx + dx, nz = tz + dz; if (inb(nx, nz) && this.walkable(nx, nz)) { const d = Math.hypot(nx - sx, nz - sz); if (d < bd) { bd = d; best = [nx, nz]; } } }
      if (!best) return null;
      [tx, tz] = best;
    }
    const start = idx(sx, sz), goal = idx(tx, tz);
    if (start === goal) return [];
    const prev = new Int32Array(N * N).fill(-2);
    prev[start] = -1;
    const q = [start];
    for (let qi = 0; qi < q.length; qi++) {
      const c = q[qi];
      const cx = c % N, cz = Math.floor(c / N);
      for (const [dx, dz] of D4) {
        const nx = cx + dx, nz = cz + dz;
        if (!inb(nx, nz)) continue;
        const j = idx(nx, nz);
        if (prev[j] !== -2) continue;
        if (!this.walkable(nx, nz) && !(allowDig && (this.t(nx, nz) === ROCK || this.t(nx, nz) === GOLD))) continue;
        prev[j] = c;
        if (j === goal) { const path = []; let k = j; while (k !== start) { path.push([k % N + 0.5, Math.floor(k / N) + 0.5]); k = prev[k]; } return path.reverse(); }
        q.push(j);
      }
    }
    return null;
  }
  goTo(u, tx, tz) {
    const p = this.findPath(u.x, u.z, tx, tz, false);
    if (!p) { u.path = null; return false; }
    u.path = p; u.pathI = 0;
    return true;
  }
  follow(u, dt) {
    if (!u.path) return true;
    if (u.pathI >= u.path.length) { u.path = null; return true; }
    const [tx, tz] = u.path[u.pathI];
    const dx = tx - u.x, dz = tz - u.z;
    const d = Math.hypot(dx, dz);
    // a blocked unit pushed off the waypoint centre by neighbours still counts as reached
    const reach = (u.pathI < u.path.length - 1) ? 0.34 : 0.22;
    if (d < reach) { u.pathI++; u.stuckT = 0; if (u.pathI >= u.path.length) { u.path = null; return true; } return false; }
    const sp = KINDS[u.kind].speed * TEMPO * (u.slap > 0 ? 1.6 : 1) * (u.tired > 0.85 ? 0.75 : 1) * (u.state === 'flee' ? 1.25 : 1);
    const dirX = dx / d, dirZ = dz / d;
    // Measure net displacement since previous tick (after separation & wall push)
    const moved = Math.hypot(u.x - (u.lx ?? u.x), u.z - (u.lz ?? u.z));
    if (u.lx !== undefined && moved < sp * dt * 0.25) u.stuckT = (u.stuckT || 0) + dt;
    else u.stuckT = Math.max(0, (u.stuckT || 0) - dt * 2);
    u.lx = u.x; u.lz = u.z;

    const step = Math.min(d, sp * dt);
    let mx = dirX * step, mz = dirZ * step;

    // Right-hand lateral sidestep when a friendly/non-fighting unit is close ahead
    // Right-hand perpendicular (-dirZ, dirX) ensures opposing units step to opposite sides
    let steerX = 0, steerZ = 0;
    const rx = -dirZ, rz = dirX;
    for (const o of this.units) {
      if (o === u || o.dead || o.held || o.state === 'sleep') continue;
      if (o.team !== u.team && u.kind !== 'nib') continue;
      const ox = o.x - u.x, oz = o.z - u.z;
      const od = Math.hypot(ox, oz);
      if (od > 0.85 || od < 1e-4) continue;
      const ahead = ox * dirX + oz * dirZ;
      if (ahead < -0.1) continue;
      const lat = ox * rx + oz * rz;
      let side = 1;
      const opposing = (o.vx || 0) * dirX + (o.vz || 0) * dirZ < -0.2;
      if (!opposing && lat > 0.08) side = -1;
      const probeX = Math.floor(u.x + rx * side * 0.42), probeZ = Math.floor(u.z + rz * side * 0.42);
      if (!this.walkable(probeX, probeZ)) {
        const altX = Math.floor(u.x - rx * side * 0.42), altZ = Math.floor(u.z - rz * side * 0.42);
        if (this.walkable(altX, altZ)) side = -side;
      }
      const w = (0.85 - od) / 0.85;
      steerX += rx * side * w;
      steerZ += rz * side * w;
    }
    if (steerX || steerZ) {
      const sm = Math.hypot(steerX, steerZ);
      const latStep = Math.min(0.85, sm) * sp * dt * 0.85;
      mx += (steerX / sm) * latStep;
      mz += (steerZ / sm) * latStep;
    }
    // Crowd watchdog: after 0.6s of near-zero progress, sidestep; after 3.5s skip waypoint
    if (u.stuckT > 0.6) {
      let side = 1;
      const probeX = Math.floor(u.x + rx * 0.4), probeZ = Math.floor(u.z + rz * 0.4);
      if (!this.walkable(probeX, probeZ)) side = -1;
      mx += rx * side * sp * dt * 0.7;
      mz += rz * side * sp * dt * 0.7;
    }
    u.x += mx; u.z += mz;
    u.vx = dirX; u.vz = dirZ;
    u.face = Math.atan2(dx, dz);
    u.moving = true;
    if (u.stuckT > 3.5 && u.pathI < u.path.length - 1) { u.pathI++; u.stuckT = 0; }
    return false;
  }

  // ------------------------------------------------------------- commands
  tapDig(x, z) {
    if (!inb(x, z) || this.over) return;
    const i = idx(x, z), t = this.tiles[i];
    if (t === ROCK || t === GOLD) {
      // Allow marking any rock/gold tile deep inside solid terrain; Nibs tunnel through step by step.
      this.mark[i] = this.mark[i] ? 0 : 1; this.touch();
      this.emit('sfx', { name: 'mark' });
    } else if (t === DUG) {
      let touch = false;
      for (const [dx, dz] of D4) if (this.owned(x + dx, z + dz)) touch = true;
      if (!touch) { this.emit('msg', { text: 'Only earth next to your claimed floor can be claimed' }); return; }
      this.claimMark[i] = this.claimMark[i] ? 0 : 1; this.touch();
    }
  }
  placeRoom(type, x, z) {
    if (!inb(x, z) || this.over) return false;
    const i = idx(x, z);
    if (this.tiles[i] !== OWN) { this.emit('msg', { text: 'Rooms can only be built on claimed floor' }); return false; }
    if (this.room[i]) { this.emit('msg', { text: 'That tile already has a room' }); return false; }
    if (!this.roomUnlocked(type)) { this.emit('msg', { text: ROOM_NAME[type] + ' unlocks on Level ' + ROOM_UNLOCK[type] }); return false; }
    const cost = ROOM_COST[type];
    if (this.gold < cost) { this.emit('msg', { text: 'Not enough gold (' + cost + 'g)' }); return false; }
    this.gold -= cost;
    this.room[i] = type; this.built[i] = 0; this.work[i] = 0;
    this.touch();
    this.emit('sfx', { name: 'build' });
    return true;
  }
  sell(x, z) {
    if (!inb(x, z)) return;
    const i = idx(x, z);
    if (!this.room[i]) { this.emit('msg', { text: 'Tap a room tile to sell it' }); return; }
    const refund = Math.round(ROOM_COST[this.room[i]] * SELL_RATIO);
    this.gold = Math.min(this.goldCap(), this.gold + refund);
    if (this.bedOwner[i] >= 0) { const o = this.units.find((u) => u.id === this.bedOwner[i]); if (o) o.bed = -1; }
    this.room[i] = null; this.built[i] = 0; this.bedOwner[i] = -1;
    this.pop(x + 0.5, z + 0.5, '+' + refund + 'g', '#ffd24a');
    this.touch();
    this.assignBeds();
  }
  callNib() {
    if (this.gold < this.nibCost) { this.emit('msg', { text: 'Not enough gold (' + this.nibCost + 'g)' }); return; }
    this.gold -= this.nibCost;
    this.nibCost = Math.round(this.nibCost * 1.5);
    this.spawn('nib', this.portal.x, this.portal.z + 1, 'ally');
    this.emit('msg', { text: 'A new Nib scurries out of the portal!' });
  }
  unitAt(x, z, radius = 0.75) {
    let best = null, bd = radius;
    for (const u of this.units) { if (u.dead || u.held) continue; const d = Math.hypot(u.x - x, u.z - z); if (d < bd) { bd = d; best = u; } }
    return best;
  }
  slap(u) {
    if (!u || u.team !== 'ally') return;
    u.slap = 8;
    u.hp = Math.max(1, u.hp - Math.round(u.maxHp * 0.03));
    if (this.level >= 3 && u.kind !== 'nib') {
      if (this.time - (u.lastSlapAt ?? -999) < 30) {
        u.mood = Math.max(0, (u.mood ?? 80) - 12);
        this.checkMoodWarn(u);
      }
      u.lastSlapAt = this.time;
    }
    this.pop(u.x, u.z, 'SLAP!', '#ff9a5a', 1.6);
    this.emit('sfx', { name: 'slap' });
  }
  checkMoodWarn(u) {
    if (this.level < 3 || u.team !== 'ally' || u.kind === 'nib') return;
    if ((u.mood ?? 80) < 30 && !u.moodWarned) {
      u.moodWarned = true;
      this.emit('msg', { text: KINDS[u.kind].name + ' is angry! Feed, heal, or send to Dark Shrine.' });
    } else if ((u.mood ?? 80) >= 45) {
      u.moodWarned = false;
    }
  }
  castHeal(gx, gz) {
    if (this.level < 3) return false;
    if (this.healCooldown > 0) { this.emit('msg', { text: 'Heal recharging…' }); return false; }
    if (this.mana < 30) { this.emit('msg', { text: 'Need 30 Mana for Heal (' + Math.floor(this.mana) + '/30)' }); return false; }
    const allies = this.units
      .filter((u) => !u.dead && !u.held && u.team === 'ally' && Math.hypot(u.x - gx, u.z - gz) <= 2.3)
      .sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))
      .slice(0, 4);
    if (!allies.length) { this.emit('msg', { text: 'Tap near your creatures to cast Heal' }); return false; }
    this.mana = Math.max(0, this.mana - 30);
    this.healCooldown = 3.0;
    for (const u of allies) {
      const amt = Math.max(6, Math.round(u.maxHp * 0.45));
      const before = u.hp;
      u.hp = Math.min(u.maxHp, u.hp + amt);
      u.mood = Math.min(100, (u.mood ?? 80) + 20);
      this.checkMoodWarn(u);
      const gained = Math.max(1, Math.round(u.hp - before));
      this.pop(u.x, u.z, '+' + gained + ' HP', '#5effc8', 1.75);
      this.emit('heal', { x: u.x, z: u.z, spell: true });
    }
    this.emit('healspell', { x: gx, z: gz });
    this.emit('sfx', { name: 'heal' });
    return true;
  }
  drop(u, x, z) {
    if (!u) return false;
    x = Math.floor(x); z = Math.floor(z);
    if (!this.owned(x, z) && this.t(x, z) !== DUG) { this.emit('msg', { text: 'Drop onto open floor' }); return false; }
    u.x = x + 0.5; u.z = z + 0.5; u.held = false; u.path = null; u.job = null; u.state = 'idle'; u.slot = null; u.purpose = null;
    const di = idx(x, z);
    if (u.kind === 'nib') {
      u.timer = 0;
      const near = (rad, fn) => {
        for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
          const nx = x + dx, nz = z + dz;
          if (inb(nx, nz) && fn(nx, nz, idx(nx, nz))) return true;
        }
        return false;
      };
      let ftype = 'any', label = null;
      if (this.room[di] && !this.built[di]) { ftype = 'build'; label = 'Building!'; }
      else if (this.tiles[di] === DUG) { ftype = 'claim'; label = 'Claiming!'; }
      else if (D4.some(([dx, dz]) => inb(x + dx, z + dz) && this.mark[idx(x + dx, z + dz)] && this.isSolidTile(x + dx, z + dz))) { ftype = 'dig'; label = 'Digging!'; }
      else if (this.goldPile[di] > 0 && this.gold < this.goldCap()) { ftype = 'pickup'; label = 'Hauling!'; }
      else if (near(1, (nx, nz, ni) => this.room[ni] && !this.built[ni])) { ftype = 'build'; label = 'Building!'; }
      else if (near(1, (nx, nz, ni) => this.tiles[ni] === DUG)) { ftype = 'claim'; label = 'Claiming!'; }
      else if (near(2, (nx, nz, ni) => this.mark[ni] && this.isSolidTile(nx, nz))) { ftype = 'dig'; label = 'Digging!'; }
      u.focus = { type: ftype, x, z, r: 5, until: this.time + 25 };
      if (label) this.pop(u.x, u.z, label, '#9de6ff', 1.2);
    }
    if (u.team === 'ally' && u.kind !== 'nib' && this.room[di] === 'shrine' && this.built[di] && (u.hp < u.maxHp || (u.mood ?? 80) < 95)) {
      u.state = 'shrine'; u.timer = 14; u.slot = di; u.purpose = 'shrine';
    }
    return true;
  }
  launchWave() {
    if (this.over || this.wave >= this.totalWaves) return;
    this.nextWaveAt = this.time;
  }

  assignBeds() {
    for (const m of this.monsters()) {
      if (m.bed >= 0 && this.room[m.bed] === 'den' && this.built[m.bed] && this.bedOwner[m.bed] === m.id) continue;
      m.bed = -1;
      for (let i = 0; i < N * N; i++) if (this.room[i] === 'den' && this.built[i] && this.bedOwner[i] < 0) { this.bedOwner[i] = m.id; m.bed = i; break; }
    }
    // clear stale owners
    for (let i = 0; i < N * N; i++) if (this.bedOwner[i] >= 0 && !this.units.some((u) => u.id === this.bedOwner[i] && !u.dead && u.bed === i)) this.bedOwner[i] = -1;
  }

  // ------------------------------------------------------------- update
  update(dt) {
    if (this.over) return;
    dt = Math.min(dt, 0.1);
    this.time += dt;
    if (this.godMode) { this.gold = 9999; this.mana = this.maxMana || 100; this.healCooldown = 0; }
    if (this.healCooldown > 0) this.healCooldown = Math.max(0, this.healCooldown - dt);
    this.updateMana(dt);
    this.updateWaves();
    this.updatePortal(dt);
    for (const u of this.units) {
      if (u.dead || u.held) continue;
      u.moving = false; u.vx = 0; u.vz = 0;
      u.slap = Math.max(0, u.slap - dt);
      u.hurt = Math.max(0, u.hurt - dt);
      u.attackAnim = Math.max(0, u.attackAnim - dt);
      u.cd -= dt;
      if (u.team === 'hero') this.updateHero(u, dt);
      else if (u.kind === 'nib') this.updateNib(u, dt);
      else this.updateMonster(u, dt);
    }
    this.separate();
    this.units = this.units.filter((u) => !u.dead || (u.deadT = (u.deadT || 0) + dt) < 1.2);
    if (this.heartHp <= 0 && !this.over) { this.over = 'lose'; this.emit('over', { win: false }); }
    if (this.gates.every((g) => g.dead) && !this.over) { this.over = 'win'; this.emit('over', { win: true }); }
  }

  spawnNextWave(gateOverride = null, reason = null) {
    const cfg = this.levelCfg;
    if (this.over || this.wave >= cfg.waves.length) return false;
    this.wave++;
    const comp = cfg.waves[this.wave - 1];
    this.heroLevel = cfg.heroLevels[this.wave - 1] || 1;
    const live = this.gates.filter((g) => !g.dead);
    const G = (gateOverride && !gateOverride.dead) ? gateOverride : (live.length ? live[this.wave % live.length] : this.gates[0]);
    comp.forEach((k, i) => {
      const sx = Math.max(1, Math.min(N - 2, G.x + (i % 3) - 1));
      const sz = Math.max(1, Math.min(N - 2, G.z + 1 + Math.floor(i / 3)));
      this.spawn(k, sx, this.walkable(sx, sz) ? sz : G.z + 1, 'hero');
    });
    this.nextWaveAt = this.time + cfg.raidGap;
    this.warned = false;
    if (reason === 'gate') {
      this.pop(G.x + 0.5, G.z + 0.5, 'DEFENDERS!', '#ff9a5a', 2.9);
      this.emit('sfx', { name: 'gateAlarm' }); this.emit('msg', { text: 'Hero Gate under attack! Wave ' + this.wave + ' deploys early to defend!' });
    }
    this.emit('wave', { wave: this.wave, count: comp.length, early: reason === 'gate' });
    return true;
  }

  updateWaves() {
    const cfg = this.levelCfg;
    if (this.wave >= cfg.waves.length) return;
    if (this.time >= this.nextWaveAt) {
      this.spawnNextWave();
    } else if (!this.warned && this.nextWaveAt - this.time < 20) {
      this.warned = true; this.emit('msg', { text: 'Heroes gather at the gate — wave ' + (this.wave + 1) + ' in 20s!' });
    }
    if (this.nextWaveAt - this.time >= 20) this.warned = false;
  }

  updateMana(dt) {
    if (this.level < 3) return;
    const libTiles = this.roomTiles('library').length;
    const studying = this.monsters().filter((m) => m.kind === 'warlock' && m.state === 'study').length;
    const rate = libTiles > 0 ? Math.min(5.0, 2.0 + studying * 1.0) : 0.25;
    this.mana = Math.min(this.maxMana, (this.mana || 0) + rate * dt);
  }
  attractPool() {
    // ?v=43 DK2 room attraction: level unlock + connected room cluster size (4-neighbour), free Den bed checked by caller
    const L = this.level || 1, pool = [];
    if (this.hasConnectedRoom('den', 4)) pool.push('goblin');
    if (this.hasConnectedRoom('train', 4)) pool.push('wisp');
    if (L >= 2 && this.hasConnectedRoom('library', 9)) pool.push('warlock');
    if (L >= 3 && this.hasConnectedRoom('hatchery', 9)) pool.push('lizard');
    // L4+: Skeleton comes only from Prison conversion (?v=43) — never from the Portal
    if (L >= 5 && this.hasConnectedRoom('train', 9) && this.hasConnectedRoom('hatchery', 9) && this.hasConnectedRoom('shrine', 4)) pool.push('gnasher');
    return pool;
  }
  updatePortal(dt) {
    this.portalTimer -= dt;
    if (this.portalTimer > 0) return;
    this.portalTimer = 36;
    this.assignBeds();
    const free = this.beds() - this.monsters().filter((m) => m.bed >= 0).length;
    if (free <= 0) { this.emit('msg', { text: 'No free bed — build more Den to attract monsters' }); this.portalTimer = 15; return; }
    const pool = this.attractPool();
    if (!pool.length) { this.emit('msg', { text: 'Build a 2×2 Den or 2×2 Training Room to attract monsters' }); this.portalTimer = 20; return; }
    const kind = pool[Math.floor(this.rng() * pool.length)];
    const m = this.spawn(kind, this.portal.x, this.portal.z + 1, 'ally');
    this.recruitCount++;
    this.assignBeds();
    this.pop(m.x, m.z, KINDS[kind].name + ' joins!', '#c8a0ff', 1.8);
    this.emit('recruit', { kind });
  }

  nearestEnemy(u, range, requireLOS = false) {
    let best = null, bd = range;
    for (const o of this.units) {
      if (o.dead || o.held || o.team === u.team) continue;
      const d = Math.hypot(o.x - u.x, o.z - u.z);
      if (d < bd && (!requireLOS || this.hasLOS(u.x, u.z, o.x, o.z))) { bd = d; best = o; }
    }
    return best;
  }
  hasLOS(x0, z0, x1, z1) {
    const dx = x1 - x0, dz = z1 - z0;
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-4) return true;
    const steps = Math.max(2, Math.ceil(dist * 5));
    const txEnd = Math.floor(x1), tzEnd = Math.floor(z1);
    let prevX = Math.floor(x0), prevZ = Math.floor(z0);
    for (let s = 1; s <= steps; s++) {
      const x = x0 + dx * s / steps;
      const z = z0 + dz * s / steps;
      const cx = Math.floor(x), cz = Math.floor(z);
      if (cx !== prevX && cz !== prevZ) {
        if (this.isSolidTile(prevX, cz) && this.isSolidTile(cx, prevZ)) return false;
      }
      if (s < steps && !(cx === txEnd && cz === tzEnd)) {
        if (this.isSolidTile(cx, cz)) return false;
      }
      prevX = cx; prevZ = cz;
    }
    return true;
  }
  losClear(ax, az, bx, bz) { return this.hasLOS(ax, az, bx, bz); }
  attackRange(u) { return KINDS[u.kind].ranged ? 3.2 : 0.62; }
  doAttack(u, target) {
    const K = KINDS[u.kind];
    if (K.ranged && !this.hasLOS(u.x, u.z, target.x, target.z)) return;
    u.face = Math.atan2(target.x - u.x, target.z - u.z);
    u.state = 'fight';
    if (u.cd > 0) return;
    u.cd = K.ranged ? RANGED_INTERVAL : MELEE_INTERVAL;
    u.attackAnim = 0.6;
    const lm = 1 + 0.4 * (u.level - 1);
    let dmg = K.atk * lm * (0.85 + Math.random() * 0.3);
    if (u.team === 'ally' && (u.hunger > 0.85 || u.tired > 0.85)) dmg *= 0.75;
    if (this.level >= 3 && u.team === 'ally' && u.kind !== 'nib' && (u.mood ?? 80) < 30) dmg *= 0.8;
    if (u.slap > 0) dmg *= 1.2;
    if (u.team === 'ally' && K.ranged && u.study) dmg += u.study;
    dmg = Math.max(1, Math.round(dmg));
    if (K.ranged) this.emit('bolt', { x: u.x, z: u.z, tx: target.x, tz: target.z, kind: u.kind });
    if (target.isHeart) { if (!K.ranged) this.emit('sfx', { name: 'hit' }); this.heartHp -= dmg; this.pop(target.x, target.z, '-' + dmg, '#ff6a6a', 2.6); return; }
    if (target.isGate) {
      const g = target.gate || this.gate;
      if (g.dead) return;
      g.hp -= dmg; this.pop(target.x, target.z, '-' + dmg, '#ffd27a', 2.6); if (!K.ranged) this.emit('sfx', { name: 'hit' });
      if (g.hp <= 0) {
        g.hp = 0; g.dead = true;
        if (u.team === 'ally') this.gainXp(u, 50);
        this.tiles[idx(g.x, g.z)] = DUG; this.touch();
        const left = this.gatesAlive;
        this.emit('gatefall', { id: g.id, x: g.x, z: g.z, left, total: this.gates.length });
      } else if (g.triggers && g.triggers.length && this.wave < this.levelCfg.waves.length) {
        const pct = g.hp / g.maxHp;
        if (pct <= g.triggers[0] && this.time - (g.lastTriggerAt ?? -999) >= 8) {
          g.triggers.shift();
          g.lastTriggerAt = this.time;
          this.spawnNextWave(g, 'gate');
        }
      }
      return;
    }
    target.hp -= dmg; target.hurt = 2.5; if (!K.ranged) this.emit('sfx', { name: 'hit' });
    this.pop(target.x, target.z, '-' + dmg, target.team === 'ally' ? '#ff7a7a' : '#ffe9a0', 1.3);
    if (target.hp <= 0) this.kill(target, u);
  }
  kill(v, killer) {
    if (v.dead) return;
    v.dead = true; v.hp = 0;
    if (v.bed >= 0) { this.bedOwner[v.bed] = -1; v.bed = -1; }
    if (v.carry) { this.goldPile[idx(Math.floor(v.x), Math.floor(v.z))] += v.carry; v.carry = 0; }
    if (killer && killer.team === 'ally' && killer.kind !== 'nib' && v.team === 'hero') {
      this.gainXp(killer, 30 + 10 * v.level);
      if (this.level >= 3) { killer.mood = Math.min(100, (killer.mood ?? 80) + 8); this.checkMoodWarn(killer); }
    }
    if (v.team === 'hero') for (const m of this.monsters()) if (m !== killer && Math.hypot(m.x - v.x, m.z - v.z) < 4) this.gainXp(m, 10);
    this.emit('death', { x: v.x, z: v.z, kind: v.kind });
  }
  gainXp(u, xp) {
    if (u.level >= 5 || u.team !== 'ally' || u.kind === 'nib') return;
    u.xp += xp;
    this.pop(u.x, u.z, '+' + xp + ' XP', '#9fe0ff', 1.7);
    const need = 60 * u.level;
    if (u.xp >= need) {
      u.xp -= need; u.level++;
      const ratio = u.hp / u.maxHp;
      u.maxHp = Math.round(KINDS[u.kind].hp * HP_MULT * (1 + 0.45 * (u.level - 1)));
      u.hp = Math.round(u.maxHp * Math.max(ratio, 0.9));
      this.pop(u.x, u.z, 'LEVEL ' + u.level + '!', '#ffd24a', 2.1);
      this.emit('levelup', { id: u.id, level: u.level });
    }
  }

  // ---------------- monsters
  updateMonster(u, dt) {
    u.hunger = Math.min(1, u.hunger + dt * 0.0045);
    u.tired = Math.min(1, u.tired + dt * 0.0038);
    if (this.level >= 3) {
      if (u.mood === undefined) u.mood = 80;
      if (u.hunger > 0.7) u.mood = Math.max(0, u.mood - dt * 0.45);
      if (u.tired > 0.75) u.mood = Math.max(0, u.mood - dt * 0.45);
      if (u.hp < u.maxHp * 0.4) u.mood = Math.max(0, u.mood - dt * 0.35);
      this.checkMoodWarn(u);
    }
    const detectRange = KINDS[u.kind].ranged ? 4.5 : 3.5;
    const foe = this.nearestEnemy(u, detectRange, true) || this.nearestEnemy(u, detectRange, false);
    if (foe) {
      const los = this.hasLOS(u.x, u.z, foe.x, foe.z);
      const d = Math.hypot(foe.x - u.x, foe.z - u.z);
      if (los) {
        if (u.state === 'sleep') this.wake(u);
        u.slot = null; u.purpose = null;
        if (d <= this.attackRange(u) + KINDS[foe.kind].radius + 0.1) this.doAttack(u, foe);
        else this.stepToward(u, foe.x, foe.z, dt);
        return;
      }
      const p = this.findPath(u.x, u.z, foe.x, foe.z, false);
      if (p && p.length <= 10) {
        if (u.state === 'sleep') this.wake(u);
        u.slot = null; u.purpose = null;
        this.stepToward(u, foe.x, foe.z, dt);
        return;
      }
    }
    // attack the hero gate when in range with clear line of sight
    const gateRange = Math.max(1.9, this.attackRange(u));
    for (const g of this.gates) {
      if (g.dead) continue;
      const gd = Math.hypot(g.x + 0.5 - u.x, g.z + 0.5 - u.z);
      if (gd < gateRange && this.hasLOS(u.x, u.z, g.x + 0.5, g.z + 0.5)) { this.doAttack(u, { isGate: true, gate: g, x: g.x + 0.5, z: g.z + 0.5 }); return; }
    }
    if (u.state === 'sleep') {
      u.tired = Math.max(0, u.tired - dt * 0.05);
      if (this.level >= 3) { u.mood = Math.min(100, (u.mood ?? 80) + dt * 1.2); this.checkMoodWarn(u); }
      if (u.tired <= 0.02 || u.hunger > 0.9) this.wake(u);
      return;
    }
    if (u.state === 'goto') {
      if (this.follow(u, dt)) this.arrive(u);
      return;
    }
    if (u.state === 'eat') {
      u.timer -= dt;
      if (Math.floor(u.timer * 2) !== Math.floor((u.timer + dt) * 2)) this.emit('feathers', { x: u.x, z: u.z });
      u.hunger = Math.max(0, u.hunger - dt * 0.25);
      if (this.level >= 3) { u.mood = Math.min(100, (u.mood ?? 80) + dt * 2.5); this.checkMoodWarn(u); }
      u.attackAnim = 0.3;
      if (u.hunger <= 0.02 || u.timer <= 0) { u.state = 'idle'; u.timer = 1; u.slot = null; u.purpose = null; }
      return;
    }
    if (u.state === 'train') {
      const d = this.dummies().find((q) => q.tile === u.slot?.dummy);
      const tx = Math.floor(u.x), tz = Math.floor(u.z);
      if (!d || !this.isTrainTile(tx, tz) || !this.hasLOS(u.x, u.z, d.x, d.z)) {
        u.state = 'idle'; u.slot = null; u.purpose = null; return;
      }
      u.face = Math.atan2(d.x - u.x, d.z - u.z);
      if (u.cd <= 0) {
        u.cd = KINDS[u.kind].ranged ? RANGED_INTERVAL : MELEE_INTERVAL;
        u.attackAnim = 0.6;
        if (KINDS[u.kind].ranged) this.emit('bolt', { x: u.x, z: u.z, tx: d.x, tz: d.z, kind: u.kind });
        this.emit('dummyhit', { x: d.x, z: d.z });
        const happyBoost = (this.level >= 3 && (u.mood ?? 80) >= 70) ? 1.15 : 1;
        u.trainXp = (u.trainXp || 0) + 4 * happyBoost;
        if (u.trainXp >= 12) { u.trainXp = 0; this.gainXp(u, 6); }
      }
      u.timer -= dt;
      u.tired = Math.min(1, u.tired + dt * 0.004);
      if (u.timer <= 0 || u.tired > 0.8 || u.hunger > 0.8) { u.state = 'idle'; u.slot = null; u.timer = 2; }
      return;
    }
    if (u.state === 'study') {
      u.timer -= dt; u.tired = Math.min(1, u.tired + dt * 0.003);
      if (u.timer <= 0) {
        u.state = 'idle'; u.purpose = null; u.timer = 2;
        if (!u.study) { u.study = 1; this.pop(u.x, u.z, 'Studied · +1 bolt', '#b9a0ff', 1.9); this.emit('study', { id: u.id }); }
      }
      return;
    }
    if (u.state === 'shrine') {
      u.timer -= dt;
      const healRate = Math.max(5.5, u.maxHp * 0.09);
      u.hp = Math.min(u.maxHp, u.hp + healRate * dt);
      if (this.level >= 3) { u.mood = Math.min(100, (u.mood ?? 80) + dt * 4.5); this.checkMoodWarn(u); }
      if (Math.floor(u.timer * 1.4) !== Math.floor((u.timer + dt) * 1.4)) this.emit('heal', { x: u.x, z: u.z });
      if ((u.hp >= u.maxHp && (u.mood ?? 80) >= 88) || u.timer <= 0) {
        u.state = 'idle'; u.purpose = null; u.slot = null; u.timer = 1.5;
      }
      return;
    }
    if (u.state === 'fight') u.state = 'idle';
    u.timer -= dt;
    if (u.timer > 0) return;
    u.timer = 1.0 + Math.random();
    if (u.tired > 0.7 && u.bed >= 0) {
      const bx = u.bed % N, bz = Math.floor(u.bed / N);
      if (this.goTo(u, bx, bz)) { u.state = 'goto'; u.purpose = 'sleep'; return; }
    }
    if (u.hunger > 0.65) {
      const hs = this.roomTiles('hatchery');
      if (hs.length) {
        const free = hs.filter((i) => !this.units.some((o) => o !== u && o.purpose === 'eat' && o.slot === i && !o.dead));
        const list = free.length ? free : hs;
        const pick = list[Math.floor(Math.random() * list.length)];
        if (this.goTo(u, pick % N, Math.floor(pick / N))) { u.state = 'goto'; u.purpose = 'eat'; u.slot = pick; return; }
      }
    }
    if (u.hp < u.maxHp * 0.85 || (this.level >= 3 && (u.mood ?? 80) < 65)) {
      const shs = this.roomTiles('shrine');
      if (shs.length) {
        const free = shs.filter((i) => !this.units.some((o) => o !== u && (o.purpose === 'shrine' || o.state === 'shrine') && o.slot === i && !o.dead));
        const list = free.length ? free : shs;
        const pick = list[Math.floor(Math.random() * list.length)];
        if (this.goTo(u, pick % N, Math.floor(pick / N))) { u.state = 'goto'; u.purpose = 'shrine'; u.slot = pick; return; }
      }
    }
    if (u.kind === 'warlock' && Math.random() < (u.study ? 0.35 : 0.8)) {
      const ls = this.roomTiles('library');
      if (ls.length) { const pick = ls[Math.floor(Math.random() * ls.length)]; if (this.goTo(u, pick % N, Math.floor(pick / N))) { u.state = 'goto'; u.purpose = 'study'; return; } }
    }
    if (u.level < 5 && !(this.level >= 3 && (u.mood ?? 80) < 30) && Math.random() < 0.6) {
      const spot = this.findTrainSpot(u);
      if (spot && this.goTo(u, Math.floor(spot.x), Math.floor(spot.z))) { u.state = 'goto'; u.purpose = 'train'; u.slot = spot; return; }
    }
    const spots = [];
    for (let k = 0; k < 12; k++) { const x = Math.floor(u.x + (Math.random() - 0.5) * 8), z = Math.floor(u.z + (Math.random() - 0.5) * 8); if (inb(x, z) && this.walkable(x, z) && this.t(x, z) !== GATE) spots.push([x, z]); }
    if (spots.length) { const [x, z] = spots[Math.floor(Math.random() * spots.length)]; if (this.goTo(u, x, z)) { u.state = 'goto'; u.purpose = 'wander'; } }
  }
  wake(u) { u.state = 'idle'; u.timer = 1; }
  arrive(u) {
    const p = u.purpose;
    if (p === 'sleep' && u.bed >= 0) {
      const bx = u.bed % N, bz = Math.floor(u.bed / N);
      u.x = bx + 0.5; u.z = bz + 0.5; u.state = 'sleep'; u.face = 0;
    } else if (p === 'eat') { u.state = 'eat'; u.timer = 6; }
    else if (p === 'study') { u.state = 'study'; u.timer = 14 + Math.random() * 6; u.attackAnim = 0; }
    else if (p === 'shrine') { u.state = 'shrine'; u.timer = 14 + Math.random() * 6; u.attackAnim = 0; }
    else if (p === 'train' && u.slot) {
      const d = this.dummies().find((q) => q.tile === u.slot.dummy);
      const tx = Math.floor(u.slot.x), tz = Math.floor(u.slot.z);
      if (d && this.isTrainTile(tx, tz) && this.hasLOS(u.slot.x, u.slot.z, d.x, d.z)) {
        u.x = u.slot.x; u.z = u.slot.z;
        u.state = 'train'; u.timer = 25 + Math.random() * 15;
      } else {
        u.state = 'idle'; u.slot = null; u.purpose = null;
      }
    } else { u.state = 'idle'; u.purpose = null; }
  }
  isTrainTile(tx, tz) {
    return inb(tx, tz) && this.walkable(tx, tz) && this.room[idx(tx, tz)] === 'train' && !!this.built[idx(tx, tz)];
  }
  findTrainSpot(u) {
    const ds = this.dummies();
    const ranged = KINDS[u.kind].ranged;
    const dirs = [
      [0, -1], [1, 0], [0, 1], [-1, 0],
      [-0.7071, -0.7071], [0.7071, -0.7071], [0.7071, 0.7071], [-0.7071, 0.7071],
    ];
    const dists = ranged ? [2.1, 1.65, 1.25, 0.85] : [1.15, 0.85];
    const spotTaken = (dummyTile, sx, sz) => this.units.some((o) =>
      o !== u && !o.dead && o.slot && o.slot.dummy === dummyTile &&
      (o.state === 'train' || o.purpose === 'train') &&
      Math.hypot(o.slot.x - sx, o.slot.z - sz) < 0.55
    );
    for (const d of ds) {
      for (const dist of dists) {
        for (let k = 0; k < dirs.length; k++) {
          const [dx, dz] = dirs[k];
          const sx = d.x + dx * dist, sz = d.z + dz * dist;
          const tx = Math.floor(sx), tz = Math.floor(sz);
          if (!this.isTrainTile(tx, tz)) continue;
          if (!this.hasLOS(sx, sz, d.x, d.z)) continue;
          if (spotTaken(d.tile, sx, sz)) continue;
          if (!this.findPath(u.x, u.z, tx, tz, false)) continue;
          return { x: sx, z: sz, dummy: d.tile, dir: k, ranged };
        }
      }
    }
    for (const d of ds) {
      const tiles = this.roomTiles('train');
      let best = null, bestScore = -1e9;
      for (const ti of tiles) {
        const tx = ti % N, tz = Math.floor(ti / N);
        const sx = tx + 0.5, sz = tz + 0.5;
        const dist = Math.hypot(sx - d.x, sz - d.z);
        if (dist < 0.35 || dist > (ranged ? 2.8 : 1.5)) continue;
        if (!this.hasLOS(sx, sz, d.x, d.z)) continue;
        if (spotTaken(d.tile, sx, sz)) continue;
        if (!this.findPath(u.x, u.z, tx, tz, false)) continue;
        const score = ranged ? dist : -dist;
        if (score > bestScore) { bestScore = score; best = { x: sx, z: sz, dummy: d.tile, dir: -1, ranged }; }
      }
      if (best) return best;
    }
    return null;
  }
  stepToward(u, tx, tz, dt) {
    u.repath = (u.repath ?? 0) - dt;
    if (!u.path || u.repath <= 0) { this.goTo(u, Math.floor(tx), Math.floor(tz)); u.repath = 0.8; }
    if (u.path) this.follow(u, dt);
  }

  // ---------------- nibs
  findFleePath(u, threat) {
    const sx = Math.floor(u.x), sz = Math.floor(u.z);
    if (!inb(sx, sz)) return null;
    const start = idx(sx, sz);
    const prev = new Int32Array(N * N).fill(-2);
    const dist = new Int16Array(N * N).fill(-1);
    prev[start] = -1; dist[start] = 0;
    const q = [start];
    const startThreatD = Math.hypot(sx + 0.5 - threat.x, sz + 0.5 - threat.z);
    const heartTx = this.heart.x + 0.5, heartTz = this.heart.z + 1.5;
    let best = start;
    let bestScore = startThreatD * 2.0 - Math.hypot(sx + 0.5 - heartTx, sz + 0.5 - heartTz) * 0.45;
    for (let qi = 0; qi < q.length; qi++) {
      const c = q[qi];
      const cd = dist[c];
      if (cd >= 9) continue;
      const cx = c % N, cz = Math.floor(c / N);
      for (const [dx, dz] of D4) {
        const nx = cx + dx, nz = cz + dz;
        if (!inb(nx, nz) || !this.walkable(nx, nz)) continue;
        const j = idx(nx, nz);
        if (prev[j] !== -2) continue;
        const td = Math.hypot(nx + 0.5 - threat.x, nz + 0.5 - threat.z);
        if (td < Math.min(startThreatD - 0.3, 1.8)) continue;
        prev[j] = c; dist[j] = cd + 1;
        q.push(j);
        const hd = Math.hypot(nx + 0.5 - heartTx, nz + 0.5 - heartTz);
        const score = td * 2.0 - hd * 0.45;
        if (score > bestScore) { bestScore = score; best = j; }
      }
    }
    if (best === start) return null;
    const path = [];
    let k = best;
    while (k !== start) { path.push([k % N + 0.5, Math.floor(k / N) + 0.5]); k = prev[k]; }
    return path.reverse();
  }
  updateNib(u, dt) {
    // Immediate danger check: interrupt any job/movement and flee from nearby enemies
    const dangerRange = u.state === 'flee' ? 5.5 : 4.5;
    const threat = this.nearestEnemy(u, dangerRange);
    const seesThreat = threat && (Math.hypot(threat.x - u.x, threat.z - u.z) < 2.5 || this.losClear(u.x, u.z, threat.x, threat.z));
    if (seesThreat) {
      if (u.state !== 'flee') {
        if (u.carry > 0) { this.goldPile[idx(Math.floor(u.x), Math.floor(u.z))] += u.carry; u.carry = 0; }
        u.job = null; u.purpose = 'flee'; u.state = 'flee'; u.path = null; u.fleeRepath = 0;
      }
      u.fleeT = 1.5;
    }
    if (u.state === 'flee') {
      u.fleeT = (u.fleeT || 0) - dt;
      u.fleeRepath = (u.fleeRepath || 0) - dt;
      if (seesThreat && (!u.path || u.fleeRepath <= 0)) {
        const fp = this.findFleePath(u, threat);
        if (fp) { u.path = fp; u.pathI = 0; }
        u.fleeRepath = 0.6;
      }
      const done = u.path ? this.follow(u, dt) : true;
      if (!seesThreat && (u.fleeT <= 0 || done)) {
        u.state = 'idle'; u.purpose = null; u.path = null; u.timer = 0.3;
      }
      return;
    }
    if (u.state === 'goto') { if (this.follow(u, dt)) this.nibArrive(u); return; }
    if (u.state === 'haul') {
      if (this.follow(u, dt)) {
        const before = this.gold;
        this.gold = Math.min(this.goldCap(), this.gold + u.carry);
        const added = this.gold - before;
        if (added > 0) this.pop(u.x, u.z, '+' + added + 'g', '#ffd24a', 1.5);
        if (added < u.carry) { this.pop(u.x, u.z, 'Vault full!', '#ff9a5a', 2.0); this.goldPile[idx(Math.floor(u.x), Math.floor(u.z))] += u.carry - added; }
        this.emit('sfx', { name: 'gold' }); u.carry = 0; u.state = 'idle'; u.job = null; u.timer = 0.3;
      }
      return;
    }
    if (u.state === 'work') {
      const j = u.job;
      if (!j) { u.state = 'idle'; return; }
      const i = idx(j.x, j.z);
      u.face = Math.atan2(j.x + 0.5 - u.x, j.z + 0.5 - u.z);
      if (j.type === 'dig') {
        if (!this.mark[i] || !this.isSolidTile(j.x, j.z)) { u.state = 'idle'; u.job = null; return; }
        const durMult = this.reinforced[i] ? 3.5 : 1;
        this.work[i] += (this.godMode ? 8 : 1) * dt / ((5.5 * durMult) / TEMPO) * (u.slap > 0 ? 1.6 : 1);
        if (Math.random() < dt * 3) this.emit('chips', { x: j.x + 0.5, z: j.z + 0.5, gold: this.tiles[i] === GOLD });
        if (this.work[i] >= 1) {
          const wasGold = this.tiles[i] === GOLD;
          this.tiles[i] = DUG; this.mark[i] = 0; this.reinforced[i] = 0; this.work[i] = 0;
          if (wasGold) { this.goldPile[i] += this.goldValue[i]; this.pop(j.x + 0.5, j.z + 0.5, 'Gold mined!', '#ffd24a'); }
          this.touch();
          u.state = 'idle'; u.job = null;
        }
      } else if (j.type === 'claim') {
        if (this.tiles[i] !== DUG) { u.state = 'idle'; u.job = null; return; }
        this.work[i] += (this.godMode ? 8 : 1) * dt / (2.2 / TEMPO);
        if (this.work[i] >= 1) { this.tiles[i] = OWN; this.work[i] = 0; this.claimMark[i] = 0; this.touch(); u.state = 'idle'; u.job = null; }
      } else if (j.type === 'build') {
        if (!this.room[i] || this.built[i]) { u.state = 'idle'; u.job = null; return; }
        this.work[i] += (this.godMode ? 8 : 1) * dt / (6 / TEMPO) * (u.slap > 0 ? 1.6 : 1);
        if (this.work[i] >= 1) {
          this.built[i] = 1; this.work[i] = 0; this.touch();
          this.pop(j.x + 0.5, j.z + 0.5, ROOM_NAME[this.room[i]] + ' built', '#bff5c8'); this.emit('sfx', { name: 'built' });
          this.assignBeds();
          u.state = 'idle'; u.job = null;
        }
      } else if (j.type === 'reinforce') {
        if (this.tiles[i] !== ROCK || this.reinforced[i] || this.mark[i]) { u.state = 'idle'; u.job = null; return; }
        this.work[i] += (this.godMode ? 8 : 1) * dt / (2.4 / TEMPO) * (u.slap > 0 ? 1.6 : 1);
        if (Math.random() < dt * 2.5) this.emit('chips', { x: j.x + 0.5, z: j.z + 0.5, gold: false });
        if (this.work[i] >= 1) {
          this.reinforced[i] = 1; this.work[i] = 0; this.touch(); this.emit('sfx', { name: 'reinforce' });
          this.pop(j.x + 0.5, j.z + 0.5, 'Reinforced!', '#c8d4e8', 1.6);
          u.state = 'idle'; u.job = null;
        }
      } else if (j.type === 'pickup') {
        if (this.goldPile[i] <= 0) { u.state = 'idle'; u.job = null; return; }
        u.carry = this.goldPile[i]; this.goldPile[i] = 0;
        const dep = this.depositTile(u);
        if (dep && this.goTo(u, dep[0], dep[1])) u.state = 'haul'; else { this.goldPile[i] += u.carry; u.carry = 0; u.state = 'idle'; }
        u.job = null;
      }
      return;
    }
    u.timer -= dt;
    if (u.timer > 0) return;
    u.timer = 0.6;
    const jobs = [];
    const busy = (type, x, z) => this.units.filter((o) => o !== u && o.kind === 'nib' && o.job && o.job.type === type && o.job.x === x && o.job.z === z).length;
    const hasVaultSpace = this.gold < this.goldCap();
    for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
      const i = idx(x, z);
      if (this.mark[i] && this.isSolidTile(x, z) && busy('dig', x, z) < 2 && D4.some(([dx, dz]) => this.walkable(x + dx, z + dz))) jobs.push({ type: 'dig', x, z, pri: 1 });
    }
    if (u.carry <= 0 && hasVaultSpace) for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) { const i = idx(x, z); if (this.goldPile[i] > 0 && busy('pickup', x, z) < 1) jobs.push({ type: 'pickup', x, z, pri: 1.5 }); }
    for (let i = 0; i < N * N; i++) {
      const x = i % N, z = Math.floor(i / N);
      if (this.room[i] && !this.built[i] && busy('build', x, z) < 2) jobs.push({ type: 'build', x, z, pri: this.room[i] === 'vault' ? 0 : 0.5 });
      if (this.tiles[i] === DUG && this.claimable(x, z) && busy('claim', x, z) < 1) jobs.push({ type: 'claim', x, z, pri: this.claimMark[i] ? 2 : 3 });
      if (this.level >= 3 && x > 0 && x < N - 1 && z > 0 && z < N - 1 && this.tiles[i] === ROCK && !this.reinforced[i] && !this.mark[i] && busy('reinforce', x, z) < 1 && D4.some(([dx, dz]) => this.owned(x + dx, z + dz)) && D4.some(([dx, dz]) => this.walkable(x + dx, z + dz))) {
        jobs.push({ type: 'reinforce', x, z, pri: 4 });
      }
    }
    const heroes = this.heroes();
    const nearHero = (x, z) => heroes.some((h) => Math.hypot(h.x - (x + 0.5), h.z - (z + 0.5)) < 4.5);
    if (u.focus && this.time >= u.focus.until) u.focus = null;
    if (u.focus) {
      const f = u.focus;
      const local = jobs
        .filter((j) => (f.type === 'any' || j.type === f.type) && Math.hypot(j.x - f.x, j.z - f.z) <= f.r && !nearHero(j.x, j.z))
        .sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z));
      if (local.length) {
        for (const j of local.slice(0, 8)) {
          const ok = (j.type === 'dig' || j.type === 'reinforce') ? this.goToAdjacent(u, j.x, j.z) : this.goTo(u, j.x, j.z);
          if (ok) { u.job = j; u.state = 'goto'; return; }
        }
      } else {
        u.focus = null;
      }
    }
    jobs.sort((a, b) => a.pri - b.pri || (Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z)));
    for (const j of jobs.slice(0, 12)) {
      if (nearHero(j.x, j.z)) continue;
      const ok = (j.type === 'dig' || j.type === 'reinforce') ? this.goToAdjacent(u, j.x, j.z) : this.goTo(u, j.x, j.z);
      if (ok) { u.job = j; u.state = 'goto'; return; }
    }
    if (Math.random() < 0.3) { const x = this.heart.x + Math.floor((Math.random() - 0.5) * 6), z = this.heart.z + Math.floor((Math.random() - 0.5) * 6); if (this.walkable(x, z) && this.goTo(u, x, z)) { u.state = 'goto'; u.job = null; u.purpose = 'wander'; } }
  }
  goToAdjacent(u, x, z) {
    let best = null, bd = 1e9;
    for (const [dx, dz] of D4) {
      const nx = x + dx, nz = z + dz;
      if (!inb(nx, nz) || !this.walkable(nx, nz)) continue;
      if (Math.floor(u.x) === nx && Math.floor(u.z) === nz) { best = [nx, nz]; bd = -1; break; }
      const p = this.findPath(u.x, u.z, nx, nz, false);
      if (p && p.length < bd) { bd = p.length; best = [nx, nz]; }
    }
    if (!best) return false;
    return this.goTo(u, best[0], best[1]);
  }
  nibArrive(u) {
    if (!u.job) { u.state = 'idle'; return; }
    u.state = 'work';
  }
  claimable(x, z) { for (const [dx, dz] of D4) if (this.owned(x + dx, z + dz)) return true; return false; }
  depositTile(u) {
    let best = null, bd = 1e9;
    for (const i of this.roomTiles('vault')) { const x = i % N, z = Math.floor(i / N); const d = Math.hypot(x - u.x, z - u.z); if (d < bd) { bd = d; best = [x, z]; } }
    if (best) return best;
    return [this.heart.x, this.heart.z + 1];
  }

  // ---------------- heroes
  updateHero(u, dt) {
    const foe = this.nearestEnemy(u, 4.0, true) || this.nearestEnemy(u, 4.0, false);
    if (foe) {
      const los = this.hasLOS(u.x, u.z, foe.x, foe.z);
      const d = Math.hypot(foe.x - u.x, foe.z - u.z);
      if (los && d <= this.attackRange(u) + KINDS[foe.kind].radius + 0.1) { this.doAttack(u, foe); return; }
      if (los) { this.stepToward(u, foe.x, foe.z, dt); return; }
      const p = this.findPath(u.x, u.z, foe.x, foe.z, false);
      if (p && p.length <= 10) { this.stepToward(u, foe.x, foe.z, dt); return; }
    }
    const hd = Math.hypot(this.heart.x + 0.5 - u.x, this.heart.z + 0.5 - u.z);
    if (hd < 2.4 && this.hasLOS(u.x, u.z, this.heart.x + 0.5, this.heart.z + 0.5)) { this.doAttack(u, { isHeart: true, x: this.heart.x + 0.5, z: this.heart.z + 0.5 }); return; }
    if (u.state === 'fight') u.state = 'idle';
    if (!u.path || (u.repath = (u.repath ?? 0) - dt) <= 0) {
      u.repath = 2.0;
      let p = this.findPath(u.x, u.z, this.heart.x, this.heart.z + 1, false);
      u.digPath = false;
      if (!p) { p = this.findPath(u.x, u.z, this.heart.x, this.heart.z + 1, true); u.digPath = true; }
      u.path = p; u.pathI = 0;
    }
    if (!u.path) return;
    if (u.pathI >= u.path.length) { u.path = null; return; }
    const [tx, tz] = u.path[u.pathI];
    const cx = Math.floor(tx), cz = Math.floor(tz);
    if (this.t(cx, cz) === ROCK || this.t(cx, cz) === GOLD) {
      u.face = Math.atan2(tx - u.x, tz - u.z);
      const i = idx(cx, cz);
      this.work[i] += dt / 16;
      u.attackAnim = 0.5;
      if (this.work[i] >= 1) { const g = this.tiles[i] === GOLD; this.tiles[i] = DUG; this.work[i] = 0; this.mark[i] = 0; if (g) this.goldPile[i] += this.goldValue[i]; this.touch(); }
      return;
    }
    this.follow(u, dt);
  }

  // ---------------- collision (2D circles, inverse mass)
  separate() {
    const us = this.units.filter((u) => !u.dead && !u.held && u.state !== 'sleep');
    for (let it = 0; it < 3; it++) {
      for (let a = 0; a < us.length; a++) for (let b = a + 1; b < us.length; b++) {
        const A = us[a], B = us[b];
        const ra = KINDS[A.kind].radius * (1 + 0.06 * (A.level - 1)), rb = KINDS[B.kind].radius * (1 + 0.06 * (B.level - 1));
        let dx = B.x - A.x, dz = B.z - A.z;
        let d = Math.hypot(dx, dz);
        let min = ra + rb;
        const friendly = A.team === B.team;
        const movingPair = A.moving || B.moving;
        const opposing = A.moving && B.moving && ((A.vx || 0) * (B.vx || 0) + (A.vz || 0) * (B.vz || 0) < -0.2);
        const stuck = (A.stuckT || 0) > 0.55 || (B.stuckT || 0) > 0.55;
        if (friendly && movingPair) {
          if (stuck) min *= 0.25;
          else if (opposing) min *= 0.5;
          else min *= 0.72;
        }
        if (d >= min) continue;
        if (d < 1e-4) {
          const ang = ((A.id * 7 + B.id * 13) % 16) * (Math.PI / 8);
          dx = Math.cos(ang) * 0.01; dz = Math.sin(ang) * 0.01; d = 0.01;
        }
        const nx = dx / d, nz = dz / d;
        const push = min - d;
        const heavy = (k) => (k === 'gnasher' || k === 'marshal' ? 3 : 1);
        const ma = heavy(A.kind), mb = heavy(B.kind);
        const wa = mb / (ma + mb), wb = ma / (ma + mb);
        if (friendly && movingPair) {
          const stiff = stuck ? 0.25 : opposing ? 0.45 : 0.65;
          const tx = -nz, tz = nx;
          const slipDir = opposing
            ? (((tx * (A.vz || 0) - tz * (A.vx || 0)) >= 0) ? 1 : -1)
            : (A.id < B.id ? 1 : -1);
          const slip = push * (opposing || stuck ? 0.55 : 0.25) * slipDir;
          A.x -= (nx * push * stiff + tx * slip) * wa;
          A.z -= (nz * push * stiff + tz * slip) * wa;
          B.x += (nx * push * stiff + tx * slip) * wb;
          B.z += (nz * push * stiff + tz * slip) * wb;
        } else {
          A.x -= nx * push * wa; A.z -= nz * push * wa;
          B.x += nx * push * wb; B.z += nz * push * wb;
        }
      }
      for (const u of us) this.pushOutOfWalls(u);
    }
  }
  pushOutOfWalls(u) {
    const r = KINDS[u.kind].radius;
    const cx = Math.floor(u.x), cz = Math.floor(u.z);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const tx = cx + dx, tz = cz + dz;
      const t = this.t(tx, tz);
      if (!(t === ROCK || t === GOLD || t === BEDROCK || t === HEART || t === PORTAL || t === GATE)) continue;
      const px = Math.max(tx, Math.min(u.x, tx + 1)), pz = Math.max(tz, Math.min(u.z, tz + 1));
      const ddx = u.x - px, ddz = u.z - pz;
      const d = Math.hypot(ddx, ddz);
      if (d >= r) continue;
      if (d < 1e-5) {
        const left = u.x - tx, right = tx + 1 - u.x, top = u.z - tz, bot = tz + 1 - u.z;
        const m = Math.min(left, right, top, bot);
        if (m === left) u.x = tx - r; else if (m === right) u.x = tx + 1 + r; else if (m === top) u.z = tz - r; else u.z = tz + 1 + r;
      } else { u.x += (ddx / d) * (r - d); u.z += (ddz / d) * (r - d); }
    }
  }

  serialize() {
    const r3 = (a) => Array.from(a).map((v) => +(+v).toFixed(3));
    return JSON.stringify({
      v: 1, level: this.level, time: this.time, gold: this.gold, heartHp: this.heartHp, gateHp: this.gateHp, gates: this.gates.map((g) => ({ id: g.id, hp: g.hp, dead: g.dead, triggers: g.triggers || [] })), wave: this.wave, nextWaveAt: this.nextWaveAt,
      tiles: Array.from(this.tiles), reinforced: Array.from(this.reinforced), mark: Array.from(this.mark), claimMark: Array.from(this.claimMark), room: this.room, built: Array.from(this.built),
      work: r3(this.work), goldPile: Array.from(this.goldPile), goldValue: Array.from(this.goldValue), bedOwner: Array.from(this.bedOwner),
      mana: +((this.mana || 0).toFixed(2)),
      nibCost: this.nibCost, portalTimer: this.portalTimer, nextId: this.nextId, over: this.over, recruitCount: this.recruitCount,
      units: this.units.filter((u) => !u.dead).map((u) => ({ id: u.id, kind: u.kind, team: u.team, x: +u.x.toFixed(3), z: +u.z.toFixed(3), level: u.level, xp: u.xp, hp: u.hp, maxHp: u.maxHp, hunger: +u.hunger.toFixed(3), tired: +u.tired.toFixed(3), mood: Math.round(u.mood ?? 80), carry: u.carry, bed: u.bed, study: u.study || 0 })),
    });
  }
  load(s) {
    const d = typeof s === 'string' ? JSON.parse(s) : s;
    this.newGame(d.level || 1);
    for (const k of ['time', 'gold', 'heartHp', 'wave', 'nextWaveAt', 'nibCost', 'portalTimer', 'nextId', 'over', 'mana']) if (d[k] !== undefined) this[k] = d[k];
    this.recruitCount = d.recruitCount || 0;
    if (Array.isArray(d.gates)) d.gates.forEach((sg, i) => { const g = this.gates[i]; if (g) { g.hp = sg.hp; g.dead = !!sg.dead; g.triggers = Array.isArray(sg.triggers) ? sg.triggers.slice() : [0.75, 0.5, 0.25].filter((t) => t < (g.hp / g.maxHp)); } });
    else if (d.gateHp !== undefined) this.gateHp = d.gateHp; // pre-v29 save: single gate
    this.tiles = Uint8Array.from(d.tiles);
    this.reinforced = Uint8Array.from(d.reinforced || new Array(N * N).fill(0));
    this.mark = Uint8Array.from(d.mark); this.claimMark = Uint8Array.from(d.claimMark || new Array(N * N).fill(0));
    this.room = d.room; this.built = Uint8Array.from(d.built); this.work = Float32Array.from(d.work); this.goldPile = Float32Array.from(d.goldPile);
    this.goldValue = Float32Array.from(d.goldValue); this.bedOwner = Int32Array.from(d.bedOwner);
    this.units = d.units.map((u) => ({ ...u, mood: u.mood ?? 80, lastSlapAt: -999, moodWarned: false, state: 'idle', job: null, path: null, pathI: 0, cd: 0, timer: Math.random() * 2, slap: 0, face: 0, held: false, hurt: 0, dead: false, slot: null, attackAnim: 0, purpose: null }));
    this.version++;
    this.assignBeds();
  }
}
