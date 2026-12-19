# Lord of Hell — ChatGPT Character Module Spec (Three.js Voxel Engine)

Use this contract when offloading a character model to ChatGPT so it plugs straight into `src/models/<name>.js` without touching the rest of the engine.

## Module Contract
- File path: `src/models/<unit>.js`
- Imports:
  ```js
  import * as THREE from '../../vendor/three.module.min.js';
  import { VoxelPart, MAT } from '../voxel-kit.js';
  ```
- Export:
  ```js
  export function createModel(tier = 1) {
    // tier: 1..5 for allies, 1..4 for heroes
    return {
      name: 'UnitName',
      role: 'Short role',
      group, // THREE.Group standing at y = 0, facing +Z
      parts: { body, head, leftArm, rightArm, leftLeg, rightLeg },
      animate(state, t, dt) {
        // state: 'idle' | 'walk' | 'attack' | 'hit'
      }
    };
  }
  ```

## Visual Rules
- Solid bodies (never see-through ribcages or floating limbs).
- Readable faces with bright white or glowing amber (`MAT.GLOW_AMBER`) eyes.
- Dark detailed voxel palette matching Art's concept sheets.
- Feet rest cleanly at `y = 0`; character faces `+Z`.
- Use `VoxelPart(voxelSize)` (`0.068` for small Lv 1 units, `0.088` for bulky Lv 3+ units) so every limb is batched into an `InstancedMesh` for 60 FPS on iPhone Safari.

## Ready-to-Paste Prompt for ChatGPT
> Write a single ES module `src/models/<unit>.js` for our Three.js dark voxel engine using `import * as THREE from '../../vendor/three.module.min.js';` and `import { VoxelPart, MAT } from '../voxel-kit.js';`. Export `createModel(tier = 1)` supporting tiers 1–5 (progressively adding armor/weapon upgrades per our approved concept sheet). Build each limb with `VoxelPart(0.068)` pivoted cleanly at its joint, solid dark voxel body, bright readable eyes, feet at `y = 0`, facing `+Z`, and return `{ name, role, group, parts, animate(state, t, dt) }` supporting `'idle'`, `'walk'`, and `'attack'`. Return only the `.js` file.
