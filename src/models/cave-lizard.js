import * as THREE from '../../vendor/three.module.min.js';
import { VoxelPart, MAT } from '../voxel-kit.js';

// Option 2: Low crouched Cave Lizard melee starter (dark scales, dorsal ridge, glowing amber eyes, swishing tail)
export function createModel(tier = 1) {
  const s = 0.068;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const SCALE = 0x3b4844;
  const SCALE_DARK = 0x283230;
  const BELLY = 0x5c685e;
  const RIDGE = 0x7a856f;
  const CLAW = 0xd7ccb0;

  // Low horizontal body + dorsal ridge
  const torsoPart = new VoxelPart(s);
  torsoPart.box(-3, 3, -5, 3, 7, 3, SCALE, MAT.SCALES);
  torsoPart.box(-2, 2, -4, 2, 3, 2, BELLY, MAT.SCALES);
  // Dorsal spines
  for (let z = -5; z <= 2; z += 2) {
    torsoPart.add(0, 8, z, RIDGE, MAT.BONE);
  }
  const torso = torsoPart.build(0, 0, 0);
  body.add(torso);

  // Snouted reptilian head + glowing amber eyes
  const headPart = new VoxelPart(s);
  headPart.box(-3, 4, 3, 3, 8, 8, SCALE, MAT.SCALES);
  headPart.box(-2, 4, 8, 2, 7, 10, SCALE_DARK, MAT.SCALES);
  // Glowing eyes on sides of snout
  headPart.add(-3, 6, 6, 0xffb824, MAT.GLOW_AMBER);
  headPart.add(3, 6, 6, 0xffb824, MAT.GLOW_AMBER);
  // Fangs
  headPart.add(-2, 4, 9, CLAW, MAT.BONE);
  headPart.add(2, 4, 9, CLAW, MAT.BONE);
  const head = headPart.build(0, 6, 3);
  head.position.set(0, 6 * s, 3 * s);
  body.add(head);

  // Tail
  const tailPart = new VoxelPart(s);
  tailPart.box(-2, 3, -9, 2, 6, -5, SCALE_DARK, MAT.SCALES);
  tailPart.box(-1, 3, -13, 1, 5, -9, SCALE, MAT.SCALES);
  tailPart.add(0, 6, -7, RIDGE, MAT.BONE);
  tailPart.add(0, 5, -11, RIDGE, MAT.BONE);
  const tail = tailPart.build(0, 4, -5);
  tail.position.set(0, 4 * s, -5 * s);
  body.add(tail);

  // Four clawed legs
  function makeLeg(xSign, zPos) {
    const p = new VoxelPart(s);
    const x0 = xSign < 0 ? -5 : 3;
    const x1 = xSign < 0 ? -3 : 5;
    p.box(x0, 0, zPos - 1, x1, 4, zPos + 1, SCALE_DARK, MAT.SCALES);
    p.add(xSign < 0 ? -5 : 5, 0, zPos + 2, CLAW, MAT.BONE);
    p.add(xSign < 0 ? -4 : 4, 0, zPos + 2, CLAW, MAT.BONE);
    const g = p.build(xSign < 0 ? -3 : 3, 4, zPos);
    g.position.set((xSign < 0 ? -3 : 3) * s, 4 * s, zPos * s);
    return g;
  }
  const fl = makeLeg(-1, 2), fr = makeLeg(1, 2);
  const bl = makeLeg(-1, -4), br = makeLeg(1, -4);
  body.add(fl, fr, bl, br);

  return {
    name: 'Cave Lizard',
    role: 'Lv 1 Candidate #2',
    group: root,
    parts: { body, head, tail, fl, fr, bl, br },
    animate(state, t) {
      if (state === 'walk') {
        const w = Math.sin(t * 11);
        fl.rotation.x = w * 0.6;
        br.rotation.x = w * 0.6;
        fr.rotation.x = -w * 0.6;
        bl.rotation.x = -w * 0.6;
        tail.rotation.y = Math.sin(t * 11) * 0.35;
        body.position.y = Math.abs(w) * 0.035;
      } else if (state === 'attack') {
        const lunge = Math.max(0, Math.sin(t * 10));
        body.position.z = lunge * 0.25;
        head.rotation.x = -lunge * 0.3;
        tail.rotation.y = Math.sin(t * 14) * 0.4;
      } else {
        body.position.set(0, Math.sin(t * 3.4) * 0.015, 0);
        fl.rotation.x = fr.rotation.x = bl.rotation.x = br.rotation.x = 0;
        head.rotation.set(0, Math.sin(t * 2.1) * 0.14, 0);
        tail.rotation.y = Math.sin(t * 3.0) * 0.22;
      }
    },
  };
}
