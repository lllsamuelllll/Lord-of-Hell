import * as THREE from '../../vendor/three.module.min.js';
import { VoxelPart, MAT } from '../voxel-kit.js';

// High-detail dark voxel Gnasher (Level 3 heavy bruiser, matching Art's concept sheet)
export function createModel(tier = 1) {
  const s = 0.088;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const SKIN = 0xc94127;
  const SKIN_DARK = 0x8e271c;
  const ARMOR = 0x6f1e1a;
  const HORN = 0x3b2a26;
  const HORN_TIP = 0xd6bfa2;
  const CLAW = 0xe5d3b3;
  const BELT = 0x2b1d1a;
  const GOLD = 0xe6b438;

  // Torso (broad heavy voxel hulk)
  const torsoPart = new VoxelPart(s);
  torsoPart.box(-4, 4, -3, 4, 10, 3, ARMOR, MAT.LEATHER);
  torsoPart.box(-3, 5, 3, 3, 9, 3, SKIN_DARK, MAT.SKIN); // chest plate contour
  // Belt + gold buckle
  torsoPart.box(-4, 4, -3, 4, 5, 3, BELT, MAT.LEATHER);
  torsoPart.box(-1, 4, 3, 1, 5, 3, GOLD, MAT.GOLD);
  const torso = torsoPart.build(0, 0, 0);
  body.add(torso);

  // Head (big boxy demon skull with readable eyes, underbite jaw, and two tall horns)
  const headPart = new VoxelPart(s);
  headPart.box(-4, 10, -3, 4, 16, 3, SKIN, MAT.SKIN);
  // Brow ridge
  headPart.box(-4, 15, 3, 4, 16, 4, SKIN_DARK, MAT.SKIN);
  // Mouth recess + underbite tusks
  headPart.box(-3, 11, 3, 3, 12, 3, 0x240c0c, MAT.EYE_PUPIL);
  headPart.add(-2, 11, 4, CLAW, MAT.BONE);
  headPart.add(2, 11, 4, CLAW, MAT.BONE);
  headPart.add(0, 11, 4, CLAW, MAT.BONE);
  // Big readable white eyes + dark pupils
  headPart.box(-3, 13, 4, -1, 14, 4, 0xf6eedf, MAT.EYE_WHITE);
  headPart.box(1, 13, 4, 3, 14, 4, 0xf6eedf, MAT.EYE_WHITE);
  headPart.add(-2, 13, 4, 0x161014, MAT.EYE_PUPIL);
  headPart.add(2, 13, 4, 0x161014, MAT.EYE_PUPIL);
  // Two chunky horns
  headPart.box(-3, 17, -1, -2, 18, 1, HORN, MAT.BONE);
  headPart.box(-3, 19, 0, -2, 19, 1, HORN_TIP, MAT.BONE);
  headPart.box(2, 17, -1, 3, 18, 1, HORN, MAT.BONE);
  headPart.box(2, 19, 0, 3, 19, 1, HORN_TIP, MAT.BONE);
  const head = headPart.build(0, 10, 0);
  head.position.set(0, 10 * s, 0);
  body.add(head);

  // Arms with bulky pauldrons + clenched fists
  function makeArm(side) {
    const p = new VoxelPart(s);
    const x0 = side < 0 ? -7 : 5;
    const x1 = side < 0 ? -5 : 7;
    // Shoulder pauldron
    p.box(x0, 9, -2, x1, 11, 2, SKIN_DARK, MAT.LEATHER);
    // Upper + lower arm
    p.box(x0, 4, -1, x1, 8, 2, SKIN, MAT.SKIN);
    // Knuckles / claws
    p.add(side < 0 ? -6 : 6, 4, 2, CLAW, MAT.BONE);
    p.add(side < 0 ? -5 : 5, 4, 2, CLAW, MAT.BONE);
    const g = p.build(side < 0 ? -5 : 5, 10, 0);
    g.position.set((side < 0 ? -5 : 5) * s, 10 * s, 0);
    return g;
  }
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  // Stocky legs + clawed feet
  function makeLeg(side) {
    const p = new VoxelPart(s);
    const x0 = side < 0 ? -3 : 1;
    const x1 = side < 0 ? -1 : 3;
    p.box(x0, 0, -2, x1, 3, 2, SKIN_DARK, MAT.SKIN);
    p.add(x0, 0, 3, CLAW, MAT.BONE);
    p.add(x1, 0, 3, CLAW, MAT.BONE);
    const g = p.build(side < 0 ? -2 : 2, 4, 0);
    g.position.set((side < 0 ? -2 : 2) * s, 4 * s, 0);
    return g;
  }
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  return {
    name: 'Gnasher',
    role: 'Lv 3 Heavy Bruiser',
    group: root,
    parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
    animate(state, t) {
      if (state === 'walk') {
        const w = Math.sin(t * 7.5);
        body.position.y = Math.abs(w) * 0.06;
        body.rotation.z = w * 0.05;
        leftLeg.rotation.x = w * 0.55;
        rightLeg.rotation.x = -w * 0.55;
        leftArm.rotation.x = -w * 0.45;
        rightArm.rotation.x = w * 0.45;
        head.rotation.y = Math.sin(t * 3.7) * 0.08;
      } else if (state === 'attack') {
        const cyc = (t * 2.6) % 1;
        const smash = cyc < 0.45 ? -(cyc / 0.45) * 1.4 : -1.4 + ((cyc - 0.45) / 0.55) * 2.1;
        body.position.y = cyc < 0.45 ? cyc * 0.16 : 0;
        body.rotation.x = cyc > 0.55 ? 0.22 : -0.1;
        leftArm.rotation.x = smash;
        rightArm.rotation.x = smash;
        leftLeg.rotation.x = 0.15;
        rightLeg.rotation.x = -0.15;
        head.rotation.x = cyc > 0.55 ? 0.15 : -0.12;
      } else {
        body.position.y = Math.sin(t * 2.8) * 0.025;
        body.rotation.set(0, 0, 0);
        leftArm.rotation.x = Math.sin(t * 2.8) * 0.06;
        rightArm.rotation.x = -Math.sin(t * 2.8) * 0.06;
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        head.rotation.set(0, Math.sin(t * 1.6) * 0.1, 0);
      }
    },
  };
}
