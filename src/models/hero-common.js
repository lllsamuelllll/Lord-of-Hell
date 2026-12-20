import * as THREE from '../../vendor/three.module.min.js';

// Soft additive glow halo (PS2/PSP polish), same as the approved monsters.
let glowTexCache = null;
const glowMatCache = new Map();
export function glowSprite(color, size, opacity = 0.6) {
  if (!glowTexCache) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.3, 'rgba(255,220,170,0.45)');
    grad.addColorStop(1, 'rgba(255,180,100,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    glowTexCache = new THREE.CanvasTexture(c);
    glowTexCache.userData = { _shared: true };
  }
  const mk = `${color}_${Math.round(opacity * 100)}`;
  let sm = glowMatCache.get(mk);
  if (!sm) {
    sm = new THREE.SpriteMaterial({ map: glowTexCache, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity });
    sm.userData._shared = true;
    glowMatCache.set(mk, sm);
  }
  const sp = new THREE.Sprite(sm);
  sp.scale.setScalar(size);
  return sp;
}

// Weapon frames: W is parented under an arm pivot. Orient W so its +Y points
// straight up in body space for the given rest rotations of the chain above it,
// so a blade / bow built along W's +Y is held UPRIGHT with a straight wrist.
const _e = new THREE.Euler();
// Orient weapon frame w (child of a hand) so its +Y is straight up in world space
// at build time (body/root unrotated), cancelling the arm-chain rotations.
export function uprightFrame(w) {
  w.quaternion.identity();
  w.updateWorldMatrix(true, false);
  const q = w.getWorldQuaternion(new THREE.Quaternion());
  w.quaternion.copy(q.invert());
}

// Closed boxy fist wrapped around a vertical grip (grip runs along +Y at origin).
// Built in the weapon frame so it stays locked on the grip in every animation.
export function closedFist(parent, glove, gloveLit, gloveDark, s = 1) {
  const f = new THREE.Group();
  parent.add(f);
  f.userData.fist = true;
  // palm behind the grip (-Z)
  const B = (w, h, d, m, b, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = bevelBoxI(w * s, h * s, d * s, m, b);
    mesh.position.set(x * s, y * s, z * s);
    mesh.rotation.set(rx, ry, rz);
    f.add(mesh);
  };
  B(0.10, 0.10, 0.05, glove, 0.012, 0, 0, -0.048);
  B(0.035, 0.10, 0.07, gloveLit, 0.01, -0.055, 0, -0.01);
  [-0.036, -0.012, 0.012, 0.036].forEach((y) => {
    B(0.028, 0.02, 0.06, glove, 0.005, -0.045, y, 0.018);
    B(0.066, 0.02, 0.028, gloveLit, 0.005, -0.012, y, 0.042);
    B(0.026, 0.02, 0.034, glove, 0.005, 0.032, y, 0.026, 0, 0, 0.5);
  });
  B(0.032, 0.04, 0.05, gloveDark, 0.008, 0.052, 0.028, -0.024);
  B(0.03, 0.024, 0.06, glove, 0.007, 0.04, 0.048, 0.012, -0.25, 0, 0.35);
  return f;
}
import { bevelBox as bevelBoxI } from '../sculpt-kit.js?v=29';
