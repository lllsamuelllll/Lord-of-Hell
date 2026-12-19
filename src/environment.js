import * as THREE from '../vendor/three.module.min.js';

// ---------------------------------------------------------------------------
// Procedural dungeon + studio environment, prefiltered once with PMREMGenerator.
// Gives steel, iron, gold and polished bone real PS2/PSP specular reflections
// without any downloaded HDR assets (cheap on iPhone: 128px cube, built once).
// ---------------------------------------------------------------------------
export function buildEnvironment(renderer) {
  const env = new THREE.Scene();

  // gradient backdrop: cool slate above, warm dungeon floor bounce below
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(40, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(0x2a3350) },
        mid: { value: new THREE.Color(0x1a1622) },
        bot: { value: new THREE.Color(0x3a2218) },
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP;
        void main(){ float h = normalize(vP).y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.7)) : mix(mid, bot, pow(-h, 0.8)); gl_FragColor = vec4(c, 1.0); }`,
    })
  );
  env.add(sky);

  const panel = (color, intensity, w, h, pos, look) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    m.lookAt(...look);
    env.add(m);
    return m;
  };

  // bright soft overhead studio strip (crisp top highlights on blades and helms)
  panel(0xe8eeff, 5.0, 14, 5, [0, 18, 2], [0, 0, 0]);
  // warm key softbox, front-right
  panel(0xffd2a0, 3.2, 8, 8, [14, 10, 12], [0, 0, 0]);
  // cool blue rim strip, back-left
  panel(0x6f9cff, 3.6, 3, 14, [-16, 6, -12], [0, 0, 0]);
  // warm orange torch glow strips on the sides
  panel(0xff7a2a, 4.5, 2.2, 9, [17, 2, -6], [0, 0, 0]);
  panel(0xff8c3a, 3.8, 2.2, 9, [-8, 2, 17], [0, 0, 0]);
  panel(0xff6a22, 3.0, 3, 6, [6, 1, -18], [0, 0, 0]);
  // cool slate bounce from the front-low
  panel(0x4a5878, 1.2, 16, 4, [0, -6, 16], [0, 0, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(env, 0.035, 0.1, 100);
  pmrem.dispose();
  env.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return rt.texture;
}
