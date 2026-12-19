import * as THREE from '../../vendor/three.module.min.js';
import { VoxelPart, MAT } from '../voxel-kit.js';

// Option 1: Scrappy Skeleton melee starter (solid dark tunic under ribs, rusty blade + wood/iron shield, glowing eyes)
export function createModel(tier = 1) {
  const s = 0.068;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const BONE = 0xd9cfb8;
  const BONE_SHADE = 0xb5a88d;
  const TUNIC = 0x2a2024;
  const BELT = 0x452d22;
  const RUST = 0x8a5136;
  const WOOD = 0x6b4328;
  const IRON = 0x5c6068;

  // Torso: solid dark tunic core + bone rib strips (never see-through)
  const torsoPart = new VoxelPart(s);
  torsoPart.box(-3, 5, -2, 3, 11, 2, TUNIC, MAT.LEATHER);
  torsoPart.box(-2, 10, 2, 2, 10, 2, BONE, MAT.BONE);
  torsoPart.box(-2, 8, 2, 2, 8, 2, BONE, MAT.BONE);
  torsoPart.box(-3, 6, -2, 3, 6, 2, BELT, MAT.LEATHER);
  torsoPart.add(0, 6, 3, 0xc79e4b, MAT.GOLD);
  const torso = torsoPart.build(0, 0, 0);
  body.add(torso);

  // Skull with glowing amber eye sockets
  const headPart = new VoxelPart(s);
  headPart.box(-3, 12, -3, 3, 18, 3, BONE, MAT.BONE);
  headPart.box(-2, 11, -1, 2, 12, 3, BONE_SHADE, MAT.BONE); // jaw
  // Dark sockets + glowing amber pupils
  headPart.box(-2, 14, 3, -1, 15, 3, 0x161014, MAT.EYE_PUPIL);
  headPart.box(1, 14, 3, 2, 15, 3, 0x161014, MAT.EYE_PUPIL);
  headPart.add(-2, 14, 3, 0xffb830, MAT.GLOW_AMBER);
  headPart.add(2, 14, 3, 0xffb830, MAT.GLOW_AMBER);
  // Teeth
  headPart.add(-1, 12, 3, 0x261d1c, MAT.EYE_PUPIL);
  headPart.add(1, 12, 3, 0x261d1c, MAT.EYE_PUPIL);
  const head = headPart.build(0, 12, 0);
  head.position.set(0, 12 * s, 0);
  body.add(head);

  // Right arm + rusty shortblade
  const rArmPart = new VoxelPart(s);
  rArmPart.box(4, 6, -1, 5, 11, 1, BONE, MAT.BONE);
  rArmPart.box(4, 5, 2, 5, 6, 3, WOOD, MAT.WOOD);
  rArmPart.box(3, 5, 3, 6, 6, 3, IRON, MAT.METAL); // crossguard
  rArmPart.box(4, 5, 4, 5, 6, 10, RUST, MAT.RUST); // rusty blade
  const rightArm = rArmPart.build(4, 11, 0);
  rightArm.position.set(4 * s, 11 * s, 0);
  body.add(rightArm);

  // Left arm + wood & iron kite shield
  const lArmPart = new VoxelPart(s);
  lArmPart.box(-5, 6, -1, -4, 11, 1, BONE, MAT.BONE);
  lArmPart.box(-6, 4, 1, -6, 10, 5, WOOD, MAT.WOOD);
  lArmPart.box(-6, 10, 1, -6, 10, 5, IRON, MAT.METAL);
  lArmPart.box(-6, 4, 1, -6, 4, 5, IRON, MAT.METAL);
  lArmPart.box(-6, 6, 3, -6, 8, 3, IRON, MAT.METAL);
  const leftArm = lArmPart.build(-4, 11, 0);
  leftArm.position.set(-4 * s, 11 * s, 0);
  body.add(leftArm);

  // Bony legs
  function makeLeg(side) {
    const p = new VoxelPart(s);
    const x = side < 0 ? -2 : 2;
    p.box(x, 0, -1, x + (side < 0 ? 0 : 0), 4, 0, BONE, MAT.BONE);
    p.box(x - 1, 0, 0, x + 1, 1, 2, BONE_SHADE, MAT.BONE);
    const g = p.build(x, 5, 0);
    g.position.set(x * s, 5 * s, 0);
    return g;
  }
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  return {
    name: 'Skeleton',
    role: 'Lv 1 Candidate #1',
    group: root,
    parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
    animate(state, t) {
      if (state === 'walk') {
        const w = Math.sin(t * 9.0);
        body.position.y = Math.abs(w) * 0.04;
        leftLeg.rotation.x = w * 0.6;
        rightLeg.rotation.x = -w * 0.6;
        rightArm.rotation.x = -w * 0.4;
        leftArm.rotation.x = -0.25 + w * 0.2;
      } else if (state === 'attack') {
        const sw = Math.sin(t * 11.5);
        rightArm.rotation.x = -0.7 + sw * 1.15;
        leftArm.rotation.x = -0.45;
        body.rotation.y = sw * 0.18;
      } else {
        body.position.y = Math.sin(t * 3.1) * 0.018;
        body.rotation.set(0, 0, 0);
        rightArm.rotation.x = -0.1 + Math.sin(t * 3.1) * 0.06;
        leftArm.rotation.x = -0.25;
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        head.rotation.y = Math.sin(t * 1.9 + 1) * 0.14;
      }
    },
  };
}
