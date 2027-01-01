// Lighting and materials shared by the live hero and the brand renders.
import * as THREE from "../vendor/three.min.js";
import { markShape } from "./mark.js";

export const PALETTE = {
  evergreen: "#0B2A21", emerald: "#0E7C5A", signal: "#35F2A0",
  porcelain: "#F4F5F0", graphite: "#101413", fog: "#C9D2CB",
};

// A photo studio made of light cards, baked into an environment map.
export function studioEnvironment(renderer, { dark = false } = {}) {
  const scene = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.MeshBasicMaterial({ color: dark ? 0x06120e : 0xb9c0ba, side: THREE.BackSide }));
  scene.add(room);
  const card = (w, h, color, power, pos, look = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); scene.add(m);
  };
  card(22, 14, "#ffffff", dark ? 9 : 7, [-14, 18, 12]);          // key softbox, high left
  card(5, 26, "#ffffff", dark ? 12 : 8, [20, 4, 6]);             // tall strip, right
  card(4, 22, "#dfffee", dark ? 8 : 5, [-22, 0, -6]);            // strip, left rear
  card(26, 6, "#ffffff", dark ? 5 : 4, [0, 22, -14]);            // top rear
  card(18, 10, "#35F2A0", dark ? 2.4 : .9, [8, -16, 10]);        // green bounce from below
  card(30, 18, "#ffffff", dark ? 1.6 : 2.6, [-10, 12, 26]);       // broad fill behind the camera
  card(16, 30, "#f2fff8", dark ? 1.25 : 1.6, [-30, 0, 12]);       // wall of light that the faces turn towards
  card(3, 30, "#ffffff", dark ? 5 : 3.5, [-27, 0, 15]);           // and a bright seam in it, which sweeps across them
  card(10, 30, "#ffffff", dark ? .8 : 1.2, [-18, 0, 26]);
  card(3, 30, "#ffffff", dark ? 7 : 5, [12, 0, 24], [0, 0, 0]);   // strip that sweeps across the faces
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(scene, 0.03).texture;
  pmrem.dispose();
  scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  return env;
}

export function markGeometry({ depth = 0.28, bevel = 0.034, slices = 1, gap = 0 } = {}) {
  const shape = markShape(THREE);
  const each = (depth - gap * (slices - 1)) / slices;
  return Array.from({ length: slices }, (_, i) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: each - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 8, curveSegments: 64 });
    g.translate(0, 0, -depth / 2 + bevel + i * (each + gap));
    return g;
  });
}

export const glass = (opts = {}) => new THREE.MeshPhysicalMaterial({
  color: 0xffffff, transmission: 1, thickness: 0.5, ior: 1.52, roughness: 0.02, metalness: 0,
  attenuationColor: new THREE.Color("#19c78a"), attenuationDistance: 1.1, dispersion: 5,
  clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.25, specularIntensity: 1, ...opts,
});
export const metal = (opts = {}) => new THREE.MeshPhysicalMaterial({
  color: new THREE.Color("#c9d2cb"), metalness: 1, roughness: 0.24, envMapIntensity: 1.1, clearcoat: 0.3, clearcoatRoughness: 0.3, ...opts,
});
export const enamel = (opts = {}) => new THREE.MeshPhysicalMaterial({
  color: new THREE.Color("#0b5a41"), metalness: 0.1, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.1, ...opts,
});
