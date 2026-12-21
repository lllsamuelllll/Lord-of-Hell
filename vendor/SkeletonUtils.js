// Minimal Three.js r170 SkeletonUtils (clone with independent Skeleton sharing Geometry & Material)
import { Matrix4 } from './three.module.min.js';

export function clone(source) {
  const sourceLookup = new Map();
  const cloneLookup = new Map();

  const cloneObj = source.clone(true);

  parallelTraverse(source, cloneObj, (sourceNode, clonedNode) => {
    sourceLookup.set(clonedNode, sourceNode);
    cloneLookup.set(sourceNode, clonedNode);
  });

  cloneObj.traverse((node) => {
    if (!node.isSkinnedMesh) return;

    const clonedMesh = node;
    const sourceMesh = sourceLookup.get(node);
    const sourceBones = sourceMesh.skeleton.bones;

    clonedMesh.skeleton = sourceMesh.skeleton.clone();
    clonedMesh.bindMatrix.copy(sourceMesh.bindMatrix);

    clonedMesh.skeleton.bones = sourceBones.map((bone) => cloneLookup.get(bone));
    clonedMesh.bind(clonedMesh.skeleton, clonedMesh.bindMatrix);
  });

  return cloneObj;
}

function parallelTraverse(a, b, callback) {
  callback(a, b);
  for (let i = 0; i < a.children.length; i++) {
    parallelTraverse(a.children[i], b.children[i], callback);
  }
}
