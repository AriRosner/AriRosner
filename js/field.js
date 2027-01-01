// Depth behind the page: a sparse lattice of faint registration marks that drifts slowly
// and moves a little as the page scrolls. It is drawn on its own fixed canvas under the text.
import * as THREE from "../vendor/three.min.js";

const DEPTH = 54, STEP = 1.8, COLS = 10, ROWS = 6, SHARE = .09;

const vertex = `
attribute float aSeed;
uniform float uTravel, uPx;
varying float vAlpha, vKind, vArm;
void main() {
  vec3 p = position;
  p.z = mod(p.z + uTravel, ${DEPTH}.) - ${DEPTH}.;
  vec4 mv = viewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float dist = -mv.z;
  float fade = smoothstep(2., 10., dist) * (1. - smoothstep(${DEPTH}. * .5, ${DEPTH}., dist));
  vKind = step(.95, aSeed);
  vAlpha = fade * mix(.17, .42, vKind);
  float size = clamp(uPx * 56. / dist, 1.5 * uPx, 7. * uPx);
  vArm = size < 4. * uPx ? 1. : .6 * uPx / size;      // far ones are dots, near ones are small crosses
  gl_PointSize = size;
}`;
const fragment = `
precision mediump float;
uniform vec3 uMoss, uSignal;
varying float vAlpha, vKind, vArm;
void main() {
  vec2 c = abs(gl_PointCoord - .5);
  gl_FragColor = vec4(mix(uMoss, uSignal, vKind), vAlpha * step(min(c.x, c.y), vArm));
}`;

export function createField({ still = false } = {}) {
  const canvas = document.createElement("canvas");
  canvas.id = "field"; canvas.setAttribute("aria-hidden", "true");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
  } catch { return null; }
  renderer.setClearColor(0, 0);
  document.body.prepend(canvas);

  // The same lattice every time.
  let seed = 20270101;
  const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const at = [], seeds = [];
  for (let z = 0; z < DEPTH / STEP; z++) for (let y = -ROWS; y <= ROWS; y++) for (let x = -COLS; x <= COLS; x++) {
    if (rnd() > SHARE || (Math.abs(x) < 2 && Math.abs(y) < 2)) continue;
    at.push(x * STEP, y * STEP, z * STEP); seeds.push(rnd());
  }
  const uniforms = {
    uTravel: { value: 7 }, uPx: { value: 1 },
    uMoss: { value: new THREE.Color("#9DB5A9") }, uSignal: { value: new THREE.Color("#35F2A0") },
  };
  const dots = new THREE.BufferGeometry();
  dots.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  dots.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
  const points = new THREE.Points(dots, new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthTest: false, depthWrite: false }));
  points.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(points);
  const camera = new THREE.PerspectiveCamera(55, 1, .1, DEPTH + 10);

  let W = 1, H = 1, drift = 0, eased = scrollY;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { pointer.tx = e.clientX / W * 2 - 1; pointer.ty = e.clientY / H * 2 - 1; } }, { passive: true });

  function resize() {
    W = document.documentElement.clientWidth; H = innerHeight;
    const px = Math.min(devicePixelRatio, 2);
    renderer.setPixelRatio(px); renderer.setSize(W, H, false);
    uniforms.uPx.value = px;
    camera.aspect = W / H; camera.updateProjectionMatrix();
    if (still) renderer.render(scene, camera);
  }
  function frame(dt) {
    drift += dt * .1;
    const k = 1 - Math.exp(-dt * 4);
    eased += (scrollY - eased) * k;
    pointer.x += (pointer.tx - pointer.x) * k * .5; pointer.y += (pointer.ty - pointer.y) * k * .5;
    camera.position.set(pointer.x * .3, -pointer.y * .2, 0);
    uniforms.uTravel.value = 7 + drift + eased * .0022;      // a full page of scrolling moves the field about two units
    renderer.render(scene, camera);
  }

  let before = 0, raf = 0;
  const loop = now => { raf = requestAnimationFrame(loop); frame(Math.min((now - before) / 1000, 1 / 20)); before = now; };
  let timer;
  addEventListener("resize", () => { clearTimeout(timer); timer = setTimeout(resize, 100); });
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    if (!document.hidden && !still) { before = performance.now(); raf = requestAnimationFrame(loop); }
  });
  resize();

  return { start() { if (!still) { before = performance.now(); raf = requestAnimationFrame(loop); } } };
}
