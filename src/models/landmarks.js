import * as THREE from '../../vendor/three.module.min.js';
import { bevelBox, bevelShape, taperBox, cone, add, sculptMat, SM } from '../sculpt-kit.js?v=14';
import { createChamferedBoxGeometry } from '../voxel-kit.js?v=14';
import { glowSprite } from './hero-common.js?v=14';

// ---------------------------------------------------------------------------
// Lord of Hell — Batch 2 (?v=13): Dungeon Landmarks & Environment
// Same chunky beveled-boxy + PS2/PSP style as the approved monsters and heroes.
// Convention: +Y up, floor top at y = 0, front faces +Z. 1 tile = 1.6 units.
// Every factory returns { group, update(t), lights } — lights are shadowless
// point lights, glows are cheap additive sprites (mobile Safari friendly).
// ---------------------------------------------------------------------------

export const M = {
  obsidian:   sculptMat(0x1d1a24, { roughness: 0.45, metalness: 0.18, surface: 'grain' }),
  obsidianLit:sculptMat(0x2c2836, { roughness: 0.42, metalness: 0.18, surface: 'grain' }),
  slate:      sculptMat(0x34303f, { roughness: 0.84, metalness: 0.06 }),
  slateLit:   sculptMat(0x464055, { roughness: 0.8, metalness: 0.06 }),
  slateDark:  sculptMat(0x25222e, { roughness: 0.88, metalness: 0.05 }),
  mortar:     sculptMat(0x141119, { roughness: 0.96, metalness: 0.02 }),
  rock:       sculptMat(0x2a2326, { roughness: 0.92, metalness: 0.04 }),
  rockLit:    sculptMat(0x3a3032, { roughness: 0.9, metalness: 0.04 }),
  rockDark:   sculptMat(0x1b1619, { roughness: 0.95, metalness: 0.03 }),
  earth:      sculptMat(0x3a2b24, { roughness: 0.97, metalness: 0.0 }),
  earthLit:   sculptMat(0x4a372c, { roughness: 0.96, metalness: 0.0 }),
  earthDark:  sculptMat(0x271c18, { roughness: 0.98, metalness: 0.0 }),
  claimed:    sculptMat(0x35304a, { roughness: 0.42, metalness: 0.12, surface: 'grain' }),
  claimedLit: sculptMat(0x423c5c, { roughness: 0.38, metalness: 0.12, surface: 'grain' }),
  claimedDark:sculptMat(0x28243a, { roughness: 0.5, metalness: 0.1, surface: 'grain' }),
  gold:       sculptMat(0xe0b24c, SM.BRASS),
  goldLit:    sculptMat(0xf6d272, { ...SM.BRASS, roughness: 0.22 }),
  goldDark:   sculptMat(0x9c7426, SM.BRASS),
  iron:       sculptMat(0x2e2e36, { ...SM.DARK_METAL, roughness: 0.42, metalness: 0.5 }),
  ironLit:    sculptMat(0x4a4a56, { ...SM.DARK_METAL, roughness: 0.38, metalness: 0.5 }),
  brass:      sculptMat(0xc49a48, SM.BRASS),
  ivory:      sculptMat(0xe6dcc4, { roughness: 0.48, metalness: 0.04, surface: 'bone' }),
  ivoryLit:   sculptMat(0xf4ecd8, { roughness: 0.42, metalness: 0.04, surface: 'bone' }),
  ivoryDark:  sculptMat(0xbcae92, { roughness: 0.6, metalness: 0.04, surface: 'bone' }),
  crystal:    sculptMat(0xd4183a, { roughness: 0.12, metalness: 0.1, emissive: 0xa0082a, emissiveIntensity: 1.25, grain: false, flatShading: false }),
  crystalLit: sculptMat(0xff4a62, { roughness: 0.1, metalness: 0.1, emissive: 0xe0203e, emissiveIntensity: 1.6, grain: false }),
  crystalCore:sculptMat(0xffb0a0, { roughness: 0.1, metalness: 0.0, emissive: 0xff6a4a, emissiveIntensity: 3.0, grain: false }),
  magma:      sculptMat(0xff6a1e, { roughness: 0.35, metalness: 0.0, emissive: 0xff4a0a, emissiveIntensity: 2.2, grain: false }),
  magmaHot:   sculptMat(0xffc04a, { roughness: 0.3, metalness: 0.0, emissive: 0xffa020, emissiveIntensity: 2.8, grain: false }),
  runePurple: sculptMat(0xc070ff, { roughness: 0.3, metalness: 0.0, emissive: 0x9a30ff, emissiveIntensity: 2.4, grain: false }),
  flameOuter: sculptMat(0xff7a1c, { roughness: 0.3, metalness: 0.0, emissive: 0xff5a0a, emissiveIntensity: 2.2, grain: false }),
  flameMid:   sculptMat(0xffb02a, { roughness: 0.3, metalness: 0.0, emissive: 0xff9a10, emissiveIntensity: 2.8, grain: false }),
  flameCore:  sculptMat(0xfff2b0, { roughness: 0.2, metalness: 0.0, emissive: 0xffe680, emissiveIntensity: 3.4, grain: false }),
  coal:       sculptMat(0x3a1a10, { roughness: 0.8, metalness: 0.0, emissive: 0xff4a10, emissiveIntensity: 0.9, grain: false }),
  wood:       sculptMat(0x4a2e1a, SM.WOOD),
};

const CHAMFER = createChamferedBoxGeometry(1.0, 0.09); // unit chamfered cube for instancing

function hash(n) { const h = Math.abs(Math.sin(n * 12.9898 + 78.233) * 43758.5453); return h - Math.floor(h); }

// Faceted crystal: hexagonal bipyramid stretched along Y (flat-shaded facets catch PMREM).
function crystalGeo(r, hTop, hBot) {
  const g = new THREE.CylinderGeometry(r, 0.0001, hBot, 6, 1); // apex down
  const top = new THREE.CylinderGeometry(0.0001, r, hTop, 6, 1); // apex up
  return { top, bot: g };
}

function makeCrystal(r, hTop, hBot, mat, matTop) {
  const grp = new THREE.Group();
  const { top, bot } = crystalGeo(r, hTop, hBot);
  const t = new THREE.Mesh(top, matTop || mat); t.position.y = hTop / 2; t.castShadow = true;
  const b = new THREE.Mesh(bot, mat); b.position.y = -hBot / 2; b.castShadow = true;
  grp.add(t, b);
  return grp;
}

// Layered animated voxel flame (outer / mid / core) + additive glow halo.
export function makeFlame(scale = 1) {
  const f = new THREE.Group();
  const outer = cone(0.17 * scale, 0.46 * scale, M.flameOuter, 5);
  const mid = cone(0.115 * scale, 0.34 * scale, M.flameMid, 5);
  const core = cone(0.065 * scale, 0.22 * scale, M.flameCore, 5);
  outer.position.y = 0.23 * scale; mid.position.y = 0.17 * scale; core.position.y = 0.11 * scale;
  outer.castShadow = mid.castShadow = core.castShadow = false;
  const tongue = cone(0.06 * scale, 0.2 * scale, M.flameMid, 4);
  tongue.position.set(0.07 * scale, 0.34 * scale, 0.02 * scale);
  tongue.castShadow = false;
  f.add(outer, mid, core, tongue);
  const halo = glowSprite(0xff9a3a, 1.25 * scale, 0.62);
  halo.position.y = 0.24 * scale;
  f.add(halo);
  const phase = Math.random() * 10;
  f.userData.update = (t) => {
    const a = Math.sin(t * 13 + phase), b = Math.sin(t * 21 + phase * 1.7);
    outer.scale.set(1 + a * 0.07, 1 + b * 0.12, 1 + a * 0.07);
    mid.scale.set(1 - a * 0.06, 1 + a * 0.14, 1 - a * 0.06);
    core.scale.y = 1 + b * 0.1;
    tongue.position.y = (0.34 + b * 0.04) * scale;
    tongue.rotation.z = a * 0.2;
    halo.material.opacity = 0.58 + a * 0.08 + b * 0.05;
    halo.scale.setScalar((1.22 + a * 0.08) * scale);
  };
  return f;
}

// ---------------------------------------------------------------------------
// 1. DUNGEON HEART
// ---------------------------------------------------------------------------
export function createDungeonHeart() {
  const group = new THREE.Group();
  const lights = [];
  // stepped obsidian pedestal with gold trim
  add(group, bevelBox(2.3, 0.18, 2.3, M.obsidian, 0.03), 0, 0.09, 0);
  add(group, bevelBox(2.34, 0.05, 2.34, M.goldDark, 0.012), 0, 0.195, 0);
  add(group, bevelBox(1.8, 0.22, 1.8, M.obsidianLit, 0.03), 0, 0.31, 0);
  add(group, bevelBox(1.84, 0.045, 1.84, M.gold, 0.012), 0, 0.43, 0);
  add(group, bevelBox(1.3, 0.26, 1.3, M.obsidian, 0.03), 0, 0.57, 0);
  add(group, bevelBox(1.44, 0.08, 1.44, M.goldLit, 0.018), 0, 0.72, 0);
  // corner gold studs on the base step
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    add(group, bevelBox(0.22, 0.22, 0.22, M.obsidianLit, 0.03), sx * 0.98, 0.28, sz * 0.98, 0, Math.PI / 4, 0);
    add(group, bevelBox(0.12, 0.12, 0.12, M.gold, 0.02), sx * 0.98, 0.43, sz * 0.98, 0, Math.PI / 4, 0);
  });
  // glowing magma rune cracks on the pedestal faces
  const cracks = [];
  for (let s = 0; s < 4; s++) {
    const a = s * Math.PI / 2;
    const nx = Math.sin(a), nz = Math.cos(a);
    const c1 = bevelBox(0.05, 0.2, 0.02, M.magma, 0.004);
    c1.position.set(nx * 0.655, 0.57, nz * 0.655); c1.rotation.y = a; c1.rotation.z = 0.35;
    const c2 = bevelBox(0.16, 0.045, 0.02, M.magmaHot, 0.004);
    c2.position.set(nx * 0.905, 0.31, nz * 0.905); c2.rotation.y = a; c2.rotation.z = -0.3;
    const c3 = bevelBox(0.045, 0.14, 0.02, M.magma, 0.004);
    c3.position.set(nx * 0.655 + Math.cos(a) * 0.12, 0.55, nz * 0.655 - Math.sin(a) * 0.12); c3.rotation.y = a; c3.rotation.z = -0.5;
    group.add(c1, c2, c3);
    cracks.push(c1, c2, c3);
  }
  // gold claws cradling the crystal
  for (let s = 0; s < 4; s++) {
    const a = s * Math.PI / 2 + Math.PI / 4;
    const claw = bevelBox(0.09, 0.34, 0.09, M.gold, 0.015);
    claw.position.set(Math.sin(a) * 0.46, 0.9, Math.cos(a) * 0.46);
    claw.rotation.y = a; claw.rotation.x = 0.28;
    group.add(claw);
  }

  // hovering faceted crimson crystal (+ small orbiting shards)
  const crystal = new THREE.Group();
  crystal.position.y = 1.95;
  group.add(crystal);
  const main = makeCrystal(0.46, 1.05, 0.72, M.crystal, M.crystalLit);
  main.rotation.y = Math.PI / 6;
  crystal.add(main);
  const coreGlow = glowSprite(0xff3a3a, 1.9, 0.55);
  crystal.add(coreGlow);
  const coreGlow2 = glowSprite(0xff8a3a, 1.1, 0.5);
  crystal.add(coreGlow2);
  const shards = [];
  for (let i = 0; i < 3; i++) {
    const sh = makeCrystal(0.11, 0.22, 0.16, M.crystalLit, M.crystalCore);
    crystal.add(sh);
    shards.push({ sh, a0: i * Math.PI * 2 / 3, r: 0.78 });
  }
  const light = new THREE.PointLight(0xff3a2a, 9, 7, 1.7);
  light.position.set(0, 1.95, 0);
  light.castShadow = false;
  group.add(light);
  lights.push(light);
  const floorGlow = glowSprite(0xff4a2a, 2.6, 0.28);
  floorGlow.position.y = 0.8;
  group.add(floorGlow);

  return {
    group, lights,
    update(t) {
      const p = Math.sin(t * 1.8);
      crystal.position.y = 1.95 + p * 0.07;
      crystal.rotation.y = t * 0.45;
      coreGlow.material.opacity = 0.5 + p * 0.12;
      coreGlow.scale.setScalar(1.85 + p * 0.15);
      coreGlow2.material.opacity = 0.45 - p * 0.1;
      light.intensity = 9 + p * 2.2;
      for (const s of shards) {
        const a = s.a0 + t * 0.9;
        s.sh.position.set(Math.cos(a) * s.r, Math.sin(t * 2.2 + s.a0) * 0.12, Math.sin(a) * s.r);
        s.sh.rotation.y = -t * 1.5;
      }
      const f = 1 + Math.sin(t * 3.1) * 0.18;
      for (const c of cracks) c.material = c.material; // shared materials; pulse via light only
      floorGlow.material.opacity = 0.24 + p * 0.06;
    },
  };
}

// ---------------------------------------------------------------------------
// Portals: shared arch builder
// ---------------------------------------------------------------------------
function buildArch(group, P) {
  // P: { stone, stoneLit, stoneDark, trim, band, rune }
  const px = 0.95; // pillar centre x
  // stepped base
  add(group, bevelBox(3.0, 0.16, 1.25, P.stoneDark, 0.03), 0, 0.08, 0);
  add(group, bevelBox(2.8, 0.12, 1.1, P.trim, 0.02), 0, 0.21, 0);
  for (const s of [-1, 1]) {
    const x = s * px;
    add(group, bevelBox(0.78, 0.22, 0.86, P.stone, 0.03), x, 0.38, 0);       // plinth
    add(group, bevelBox(0.82, 0.05, 0.90, P.band, 0.012), x, 0.51, 0);
    // stacked beveled brick courses
    const rows = 5, rh = 0.36;
    for (let r = 0; r < rows; r++) {
      const y = 0.54 + rh * r + rh / 2;
      const split = r % 2 === 0;
      if (split) {
        add(group, bevelBox(0.31, rh - 0.03, 0.66, r % 3 === 0 ? P.stoneLit : P.stone, 0.025), x - 0.17, y, 0);
        add(group, bevelBox(0.31, rh - 0.03, 0.66, r % 3 === 1 ? P.stoneLit : P.stone, 0.025), x + 0.17, y, 0);
      } else {
        add(group, bevelBox(0.64, rh - 0.03, 0.66, P.stone, 0.025), x, y, 0);
      }
    }
    // corner bands (front face trim strips)
    add(group, bevelBox(0.07, 1.78, 0.70, P.band, 0.012), x + s * 0.30, 1.43, 0);
    add(group, bevelBox(0.07, 1.78, 0.70, P.band, 0.012), x - s * 0.30, 1.43, 0);
    // capital
    add(group, bevelBox(0.86, 0.16, 0.86, P.stoneLit, 0.025), x, 2.42, 0);
    add(group, bevelBox(0.90, 0.05, 0.90, P.trim, 0.012), x, 2.52, 0);
  }
  // arch ring: voussoir blocks along a semicircle from left springing to right
  const R = px, cy = 2.55;
  const N = 7;
  for (let i = 0; i < N; i++) {
    const a = Math.PI - (i + 0.5) * Math.PI / N; // from left to right
    const key = i === Math.floor(N / 2);
    const w = (Math.PI * R / N) * 0.96;
    const blk = bevelBox(w, key ? 0.62 : 0.5, 0.68, key ? P.stoneLit : (i % 2 ? P.stone : P.stoneLit), 0.025);
    blk.position.set(Math.cos(a) * R, cy + Math.sin(a) * R, 0);
    blk.rotation.z = a - Math.PI / 2;
    group.add(blk);
    if (!key) {
      const trim = bevelBox(w * 0.9, 0.05, 0.71, P.trim, 0.01);
      const rr = R + 0.25;
      trim.position.set(Math.cos(a) * rr, cy + Math.sin(a) * rr, 0);
      trim.rotation.z = a - Math.PI / 2;
      group.add(trim);
    }
  }
  return { px, cy, R, topY: cy + R };
}

// ---------------------------------------------------------------------------
// 2. CREATURE PORTAL
// ---------------------------------------------------------------------------
export function createCreaturePortal() {
  const group = new THREE.Group();
  const P = { stone: M.slate, stoneLit: M.slateLit, stoneDark: M.slateDark, trim: M.ironLit, band: M.iron, rune: M.runePurple };
  const A = buildArch(group, P);
  // horned keystone
  const kx = 0, ky = A.cy + A.R;
  add(group, bevelBox(0.56, 0.30, 0.76, M.slateLit, 0.03), 0, ky + 0.36, 0);
  add(group, bevelBox(0.60, 0.06, 0.80, M.iron, 0.012), 0, ky + 0.53, 0);
  [-1, 1].forEach((s) => {
    add(group, cone(0.09, 0.34, M.obsidianLit, 5), s * 0.30, ky + 0.62, 0.05, 0, 0, s * -0.55);
    add(group, cone(0.06, 0.26, M.obsidianLit, 5), s * 0.47, ky + 0.80, 0.05, 0, 0, s * -1.25);
    add(group, bevelBox(0.12, 0.12, 0.12, M.brass, 0.02), s * 0.30, ky + 0.52, 0.36, 0, Math.PI / 4, 0);
  });
  add(group, bevelBox(0.16, 0.16, 0.04, M.runePurple, 0.01), 0, ky + 0.34, 0.39, 0, 0, Math.PI / 4);
  // glowing purple runes on the pillar fronts
  const runes = [];
  for (const s of [-1, 1]) {
    [[0.80, 0], [1.16, 1], [1.52, 0], [1.88, 1]].forEach(([y, k], i) => {
      const r = k ? bevelBox(0.12, 0.12, 0.03, M.runePurple, 0.006) : bevelBox(0.06, 0.20, 0.03, M.runePurple, 0.006);
      r.position.set(s * A.px, y, 0.345);
      if (k) r.rotation.z = Math.PI / 4;
      group.add(r); runes.push(r);
      if (!k) { const r2 = bevelBox(0.16, 0.04, 0.03, M.runePurple, 0.005); r2.position.set(s * A.px, y + 0.05, 0.346); group.add(r2); runes.push(r2); }
    });
  }
  // swirling violet rift vortex (shader disc, inside the arch opening)
  const uniforms = { uTime: { value: 0 } };
  const vortexMat = new THREE.ShaderMaterial({
    uniforms, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform float uTime; varying vec2 vUv;',
      'void main(){',
      '  vec2 p = (vUv - 0.5) * 2.0;',
      '  float r = length(p); float a = atan(p.y, p.x);',
      '  float sw = a + uTime * 1.6 + r * 7.0;',
      '  float bands = 0.5 + 0.5 * sin(sw * 3.0 + sin(r * 9.0 - uTime * 2.0));',
      '  float bands2 = 0.5 + 0.5 * sin(sw * 5.0 - r * 12.0 + uTime);',
      '  vec3 deep = vec3(0.10, 0.02, 0.22);',
      '  vec3 vio = vec3(0.48, 0.16, 0.92);',
      '  vec3 hot = vec3(0.92, 0.70, 1.0);',
      '  vec3 c = mix(deep, vio, bands);',
      '  c = mix(c, hot, bands2 * smoothstep(0.75, 0.05, r) * 0.8);',
      '  c = mix(hot, c, smoothstep(0.0, 0.22, r));',
      '  float edge = smoothstep(1.0, 0.86, r);',
      '  gl_FragColor = vec4(c, edge * 0.96);',
      '}'].join('\n'),
  });
  const openW = (A.px - 0.33) * 2; // between pillar inner faces
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(1, 40), vortexMat);
  vortex.scale.set(openW / 2 + 0.02, 1.0, 1);
  // opening: y from 0.27 to springing; make tall ellipse
  vortex.scale.y = (A.cy - 0.27) / 2 + 0.0;
  vortex.position.set(0, (A.cy + 0.27) / 2 - 0.0, -0.02);
  group.add(vortex);
  // arch top fill: half disc above springing
  const topFill = new THREE.Mesh(new THREE.CircleGeometry(1, 32, 0, Math.PI), vortexMat);
  topFill.scale.set(openW / 2 + 0.02, A.R - 0.26, 1);
  topFill.position.set(0, A.cy, -0.02);
  group.add(topFill);
  // dark recess behind the vortex so it reads as a doorway
  add(group, bevelBox(openW + 0.06, A.cy - 0.2, 0.08, M.obsidian, 0.01), 0, (A.cy + 0.2) / 2, -0.12);

  const halo = glowSprite(0xa050ff, 3.0, 0.38);
  halo.position.set(0, 1.5, 0.25);
  group.add(halo);
  const light = new THREE.PointLight(0x9a4cff, 6, 6, 1.7);
  light.position.set(0, 1.4, 0.8); light.castShadow = false;
  group.add(light);

  // orbiting violet motes
  const NM = 14;
  const mp = new Float32Array(NM * 3);
  const mgeo = new THREE.BufferGeometry();
  mgeo.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mgeo, new THREE.PointsMaterial({ map: halo.material.map, color: 0xd8a0ff, size: 0.16, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(motes);

  return {
    group, lights: [light],
    update(t) {
      uniforms.uTime.value = t;
      halo.material.opacity = 0.34 + Math.sin(t * 2.3) * 0.07;
      light.intensity = 6 + Math.sin(t * 2.3) * 1.2;
      for (let i = 0; i < NM; i++) {
        const a = t * (0.8 + (i % 3) * 0.2) + i * 2.4;
        const rr = 0.35 + (i % 5) * 0.1;
        mp[i * 3] = Math.cos(a) * rr * 1.2;
        mp[i * 3 + 1] = 0.4 + ((t * 0.35 + i * 0.19) % 1) * 2.6;
        mp[i * 3 + 2] = 0.12 + Math.sin(a) * 0.18;
      }
      mgeo.attributes.position.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------
// 3. HERO GATE
// ---------------------------------------------------------------------------
export function createHeroPortal() {
  const group = new THREE.Group();
  const P = { stone: M.ivory, stoneLit: M.ivoryLit, stoneDark: M.ivoryDark, trim: M.goldLit, band: M.gold, rune: M.goldLit };
  const A = buildArch(group, P);
  const ky = A.cy + A.R;
  // gold-trimmed keystone with sun emblem
  add(group, bevelBox(0.56, 0.34, 0.76, M.gold, 0.03), 0, ky + 0.36, 0);
  add(group, bevelBox(0.44, 0.24, 0.78, M.ivoryLit, 0.02), 0, ky + 0.36, 0);
  add(group, bevelBox(0.16, 0.16, 0.80, M.goldLit, 0.015), 0, ky + 0.36, 0, 0, 0, Math.PI / 4);
  add(group, bevelBox(0.62, 0.06, 0.82, M.goldLit, 0.012), 0, ky + 0.56, 0);
  // gold finial
  add(group, cone(0.10, 0.26, M.goldLit, 4), 0, ky + 0.72, 0, 0, Math.PI / 4, 0);
  // gold sun studs on pillar fronts
  for (const s of [-1, 1]) {
    [0.95, 1.65].forEach((y) => {
      add(group, bevelBox(0.18, 0.18, 0.03, M.gold, 0.008), s * A.px, y, 0.345, 0, 0, Math.PI / 4);
      add(group, bevelBox(0.09, 0.09, 0.035, M.ivoryLit, 0.006), s * A.px, y, 0.35, 0, 0, Math.PI / 4);
    });
    add(group, bevelBox(0.05, 0.36, 0.03, M.goldLit, 0.006), s * A.px, 1.30, 0.345);
  }
  // bright gold-white holy light interior
  const uniforms = { uTime: { value: 0 } };
  const holyMat = new THREE.ShaderMaterial({
    uniforms, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform float uTime; varying vec2 vUv;',
      'void main(){',
      '  vec2 p = (vUv - 0.5) * 2.0;',
      '  float r = length(p);',
      '  float rays = 0.5 + 0.5 * sin(atan(p.y, p.x) * 12.0 + uTime * 0.6);',
      '  float rise = 0.5 + 0.5 * sin(vUv.y * 18.0 - uTime * 2.2 + sin(vUv.x * 9.0) * 1.5);',
      '  vec3 white = vec3(1.0, 0.98, 0.90);',
      '  vec3 gold = vec3(1.0, 0.80, 0.38);',
      '  vec3 c = mix(gold, white, smoothstep(0.9, 0.0, r));',
      '  c = mix(c, white, rays * 0.25 * smoothstep(0.1, 0.8, r));',
      '  c += vec3(0.10, 0.08, 0.02) * rise * 0.6;',
      '  float edge = smoothstep(1.0, 0.88, r);',
      '  gl_FragColor = vec4(c, edge * 0.97);',
      '}'].join('\n'),
  });
  const openW = (A.px - 0.33) * 2;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), holyMat);
  disc.scale.set(openW / 2 + 0.02, (A.cy - 0.27) / 2, 1);
  disc.position.set(0, (A.cy + 0.27) / 2, -0.02);
  group.add(disc);
  const topFill = new THREE.Mesh(new THREE.CircleGeometry(1, 32, 0, Math.PI), holyMat);
  topFill.scale.set(openW / 2 + 0.02, A.R - 0.26, 1);
  topFill.position.set(0, A.cy, -0.02);
  group.add(topFill);
  add(group, bevelBox(openW + 0.06, A.cy - 0.2, 0.08, M.ivoryDark, 0.01), 0, (A.cy + 0.2) / 2, -0.12);

  const halo = glowSprite(0xffe2a0, 3.4, 0.45);
  halo.position.set(0, 1.5, 0.25);
  group.add(halo);
  const light = new THREE.PointLight(0xffe0a0, 7, 6.5, 1.7);
  light.position.set(0, 1.4, 0.8); light.castShadow = false;
  group.add(light);

  const NM = 16;
  const mp = new Float32Array(NM * 3);
  const mgeo = new THREE.BufferGeometry();
  mgeo.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mgeo, new THREE.PointsMaterial({ map: halo.material.map, color: 0xfff1c0, size: 0.15, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(motes);

  return {
    group, lights: [light],
    update(t) {
      uniforms.uTime.value = t;
      halo.material.opacity = 0.42 + Math.sin(t * 1.7) * 0.06;
      light.intensity = 7 + Math.sin(t * 1.7) * 0.8;
      for (let i = 0; i < NM; i++) {
        const k = (t * (0.18 + (i % 4) * 0.05) + i * 0.137) % 1;
        mp[i * 3] = (((i * 0.37) % 1) - 0.5) * openW * 0.9 + Math.sin(t * 1.3 + i) * 0.05;
        mp[i * 3 + 1] = 0.3 + k * 3.0;
        mp[i * 3 + 2] = 0.1 + ((i * 0.53) % 1) * 0.2;
      }
      mgeo.attributes.position.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------
// 4. TERRAIN
// ---------------------------------------------------------------------------
// Dark stone-brick dungeon wall segment (length along X, front faces +Z).
export function createStoneBrickWall(len = 1.6, rows = 4) {
  const g = new THREE.Group();
  add(g, bevelBox(len + 0.04, rows * 0.5 + 0.1, 0.86, M.mortar, 0.01), 0, (rows * 0.5) / 2, 0); // mortar backing (depth)
  const rh = 0.5;
  const pal = [M.slate, M.slateLit, M.slateDark, M.slate];
  for (let r = 0; r < rows; r++) {
    const y = r * rh + rh / 2;
    const stag = (r % 2) * 0.5;
    const n = Math.round(len / 0.8);
    for (let i = -1; i <= n; i++) {
      const x0 = -len / 2 + (i + stag) * 0.8;
      const xa = Math.max(x0, -len / 2), xb = Math.min(x0 + 0.8, len / 2);
      if (xb - xa < 0.12) continue;
      const m = pal[Math.floor(hash(r * 7.1 + i * 3.3 + len) * pal.length)];
      add(g, bevelBox(xb - xa - 0.05, rh - 0.06, 0.84, m, 0.03), (xa + xb) / 2, y, 0.03);
    }
  }
  // metallic trim cap
  add(g, bevelBox(len + 0.1, 0.12, 0.96, M.ironLit, 0.025), 0, rows * rh + 0.06, 0);
  add(g, bevelBox(len + 0.12, 0.035, 0.99, M.brass, 0.008), 0, rows * rh + 0.125, 0);
  return g;
}

// Undug volcanic rock: chunky craggy blocks with lava cracks glowing between slabs.
export function createLavaRock(s = 1.5) {
  const g = new THREE.Group();
  add(g, bevelBox(s, 0.5, s, M.rockDark, 0.02), 0, 0.25, 0);
  // lava seams on the base top, peeking between slabs
  add(g, bevelBox(s * 0.96, 0.03, 0.10, M.magma, 0.005), 0.0, 0.505, 0.02, 0, 0.25, 0);
  add(g, bevelBox(0.09, 0.03, s * 0.9, M.magmaHot, 0.005), -0.05, 0.506, 0, 0, -0.2, 0);
  const blocks = [
    [-0.36, 0.80, -0.34, 0.70, 0.62, 0.66, 0.10, M.rock],
    [ 0.36, 0.86, -0.30, 0.66, 0.74, 0.70, -0.18, M.rockLit],
    [-0.32, 0.76,  0.36, 0.72, 0.54, 0.62, 0.22, M.rockLit],
    [ 0.34, 0.72,  0.36, 0.62, 0.46, 0.60, -0.08, M.rock],
    [ 0.00, 1.18, -0.02, 0.62, 0.52, 0.60, 0.40, M.rock],
  ];
  for (const [x, y, z, w, h, d, ry, m] of blocks) {
    add(g, bevelBox(w * s / 1.5, h, d * s / 1.5, m, 0.05), x * s / 1.5, y, z * s / 1.5, 0, ry, 0);
  }
  // lava cracks on the front faces
  add(g, bevelBox(0.05, 0.30, 0.02, M.magma, 0.004), -0.30 * s / 1.5, 0.78, 0.36 * s / 1.5 + 0.31, 0, 0, 0.3);
  add(g, bevelBox(0.05, 0.34, 0.02, M.magmaHot, 0.004), 0.36 * s / 1.5, 0.86, -0.30 * s / 1.5 + 0.35, 0, 0, -0.25);
  const glow = glowSprite(0xff6a20, 1.5, 0.32);
  glow.position.set(0, 0.62, 0.1);
  g.add(glow);
  g.userData.update = (t) => { glow.material.opacity = 0.28 + Math.sin(t * 2.1) * 0.07; };
  return g;
}

// Gold-vein rock: dark volcanic rock studded with gleaming beveled gold ore chunks.
export function createGoldVeinRock(s = 1.5) {
  const g = new THREE.Group();
  add(g, bevelBox(s, 0.46, s, M.rockDark, 0.02), 0, 0.23, 0);
  const k = s / 1.5;
  const blocks = [
    [-0.34, 0.76, -0.32, 0.72, 0.62, 0.68, 0.12, M.rock],
    [ 0.36, 0.82, -0.30, 0.66, 0.74, 0.66, -0.2, M.rockLit],
    [-0.30, 0.72,  0.36, 0.70, 0.52, 0.62, 0.25, M.rockLit],
    [ 0.36, 0.70,  0.36, 0.60, 0.48, 0.58, -0.1, M.rock],
    [ 0.00, 1.12,  0.00, 0.64, 0.50, 0.62, 0.35, M.rock],
  ];
  for (const [x, y, z, w, h, d, ry, m] of blocks) add(g, bevelBox(w * k, h, d * k, m, 0.05), x * k, y, z * k, 0, ry, 0);
  const nuggets = [
    [-0.34 * k, 0.80, 0.02, 0.20, 0.18, 0.18, 0.5, 0.3],
    [0.10 * k, 1.40, 0.10, 0.22, 0.16, 0.20, 0.3, 0.6],
    [0.36 * k, 0.88, 0.04, 0.18, 0.20, 0.18, 0.7, 0.2],
    [-0.05 * k, 0.70, 0.66 * k, 0.22, 0.18, 0.16, 0.2, 0.4],
    [0.40 * k, 0.62, 0.64 * k, 0.16, 0.16, 0.16, 0.6, 0.5],
    [-0.62 * k, 0.62, 0.30 * k, 0.14, 0.16, 0.18, 0.4, 0.1],
    [0.05 * k, 1.05, 0.32 * k, 0.16, 0.14, 0.14, 0.8, 0.3],
  ];
  nuggets.forEach(([x, y, z, w, h, d, ry, rx], i) => {
    add(g, bevelBox(w, h, d, i % 2 ? M.goldLit : M.gold, 0.035), x, y, z, rx, ry, 0.3 * (i % 3 - 1));
  });
  return g;
}

// Floor tile: claimed (polished purple-slate, bevelled seams) or dug (rough earth + rubble).
export function createFloorTile(kind = 'claimed', size = 1.5, seed = 1) {
  const g = new THREE.Group();
  if (kind === 'claimed') {
    add(g, bevelBox(size + 0.04, 0.10, size + 0.04, M.mortar, 0.01), 0, -0.05, 0);
    const pal = [M.claimed, M.claimedLit, M.claimedDark];
    add(g, bevelBox(size - 0.06, 0.16, size - 0.06, pal[Math.floor(hash(seed) * 3)], 0.045), 0, 0.0, 0);
    // subtle inset bevel seam lines
    add(g, bevelBox(size - 0.34, 0.02, size - 0.34, hash(seed * 3) > 0.5 ? M.claimedLit : M.claimedDark, 0.006), 0, 0.078, 0);
  } else {
    add(g, bevelBox(size + 0.02, 0.12, size + 0.02, M.earthDark, 0.01), 0, -0.06, 0);
    add(g, bevelBox(size - 0.04, 0.10, size - 0.04, hash(seed) > 0.5 ? M.earth : M.earthLit, 0.03), 0, 0.0, 0);
    for (let i = 0; i < 5; i++) {
      const h1 = hash(seed * 5 + i), h2 = hash(seed * 9 + i * 2.3), h3 = hash(seed * 3 + i * 4.1);
      const sz = 0.12 + h3 * 0.14;
      add(g, bevelBox(sz, sz * 0.6, sz * (0.8 + h2 * 0.4), i % 2 ? M.rockLit : M.earthLit, 0.02), (h1 - 0.5) * (size - 0.4), 0.05 + sz * 0.25, (h2 - 0.5) * (size - 0.4), h3, h1 * 3, h2 * 0.3);
    }
  }
  return g;
}

// Flickering iron wall torch (mounted on a +Z facing wall).
export function createWallTorch(scale = 1) {
  const g = new THREE.Group();
  add(g, bevelBox(0.20, 0.30, 0.06, M.iron, 0.015), 0, 0, -0.10);            // wall plate
  add(g, bevelBox(0.05, 0.05, 0.05, M.brass, 0.008), 0, 0.10, -0.065);
  add(g, bevelBox(0.07, 0.07, 0.30, M.ironLit, 0.012), 0, -0.02, 0.04, 0.35, 0, 0); // arm
  add(g, bevelBox(0.07, 0.42, 0.07, M.wood, 0.012), 0, 0.10, 0.18, -0.15, 0, 0);  // haft
  add(g, taperBox(0.16, 0.16, 0.26, 0.26, 0.16, M.iron), 0, 0.36, 0.20);        // basket cup
  add(g, bevelBox(0.28, 0.035, 0.28, M.ironLit, 0.008), 0, 0.45, 0.20);
  [-1, 1].forEach((s) => add(g, bevelBox(0.025, 0.16, 0.025, M.iron, 0.005), s * 0.11, 0.40, 0.20, 0, 0, s * 0.25));
  const flame = makeFlame(0.95 * scale);
  flame.position.set(0, 0.44, 0.20);
  g.add(flame);
  g.scale.setScalar(scale);
  g.userData.update = (t) => flame.userData.update(t);
  g.userData.flamePos = new THREE.Vector3(0, 0.66 * scale, 0.20 * scale);
  return g;
}

// Floor brazier: iron bowl on tripod legs, coals, layered flame, warm glow.
export function createBrazier(scale = 1) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + Math.PI / 6;
    add(g, bevelBox(0.08, 0.62, 0.08, M.iron, 0.012), Math.sin(a) * 0.24, 0.30, Math.cos(a) * 0.24, Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18);
    add(g, bevelBox(0.14, 0.06, 0.14, M.ironLit, 0.012), Math.sin(a) * 0.30, 0.03, Math.cos(a) * 0.30);
  }
  add(g, bevelBox(0.46, 0.04, 0.06, M.ironLit, 0.008), 0, 0.34, 0);
  add(g, bevelBox(0.06, 0.04, 0.46, M.ironLit, 0.008), 0, 0.34, 0);
  add(g, taperBox(0.40, 0.40, 0.72, 0.72, 0.30, M.iron), 0, 0.74, 0);
  add(g, bevelBox(0.78, 0.06, 0.78, M.brass, 0.014), 0, 0.90, 0);
  add(g, bevelBox(0.60, 0.05, 0.60, M.coal, 0.01), 0, 0.90, 0);
  for (let i = 0; i < 4; i++) add(g, bevelBox(0.035, 0.035, 0.035, M.brass, 0.006), Math.sin(i * 1.57 + 0.78) * 0.37, 0.76, Math.cos(i * 1.57 + 0.78) * 0.37, 0, Math.PI / 4, 0);
  const flame = makeFlame(1.25 * scale);
  flame.position.set(0, 0.92, 0);
  g.add(flame);
  const light = new THREE.PointLight(0xff8c3a, 7, 6, 1.7);
  light.position.set(0, 1.25, 0); light.castShadow = false;
  g.add(light);
  g.scale.setScalar(scale);
  return {
    group: g, lights: [light],
    update(t) { flame.userData.update(t); light.intensity = 7 + Math.sin(t * 10.5) * 1.0 + Math.sin(t * 18.1) * 0.6; },
  };
}

// ---------------------------------------------------------------------------
// Terrain showcase swatch: 3x3 tiles of dungeon terrain for close inspection.
// ---------------------------------------------------------------------------
export function createTerrainShowcase() {
  const group = new THREE.Group();
  const ups = [];
  const T = 1.7;
  const cell = (ix, iz) => [(ix - 1) * T, (iz - 1) * T];
  // base slab
  add(group, bevelBox(3 * T + 0.3, 0.22, 3 * T + 0.3, M.mortar, 0.03), 0, -0.2, 0);
  const put = (obj, ix, iz, y = 0) => { const [x, z] = cell(ix, iz); obj.position.set(x, y, z); group.add(obj); if (obj.userData.update) ups.push(obj.userData.update); return obj; };
  // back row: stone-brick wall | lava rock | gold-vein rock (each on a floor tile)
  for (let ix = 0; ix < 3; ix++) put(createFloorTile('claimed', T - 0.08, ix + 1), ix, 0, -0.04);
  { const w = createStoneBrickWall(T - 0.2, 4); w.position.y = 0.04; put(w, 0, 0, 0.04); }
  put(createLavaRock(T - 0.2), 1, 0, 0.04);
  put(createGoldVeinRock(T - 0.2), 2, 0, 0.04);
  // middle row: claimed | dug | brazier
  put(createFloorTile('claimed', T - 0.08, 7), 0, 1, 0);
  put(createFloorTile('dug', T - 0.08, 8), 1, 1, 0);
  put(createFloorTile('claimed', T - 0.08, 9), 2, 1, 0);
  { const b = createBrazier(1.0); put(b.group, 2, 1, 0.08); ups.push(b.update); }
  // front row: dug | wall torch on a low wall | dug with rubble
  put(createFloorTile('dug', T - 0.08, 11), 0, 2, 0);
  put(createFloorTile('claimed', T - 0.08, 12), 1, 2, 0);
  put(createFloorTile('dug', T - 0.08, 13), 2, 2, 0);
  { const w = createStoneBrickWall(T - 0.3, 3); put(w, 1, 2, 0.04); const t = createWallTorch(1.1); t.position.set(0, 0.95, 0.5); w.add(t); ups.push(t.userData.update); }
  return { group, lights: [], update(t) { for (const u of ups) u(t); } };
}
