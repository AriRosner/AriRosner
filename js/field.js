// Depth behind the page: small registration marks on a lattice that the page travels through as it scrolls.
// Scrolling fast, and the dive through the mark, stretch them into streaks.
// It is drawn on its own fixed canvas under the text.
import * as THREE from "../vendor/three.min.js";

const DEPTH = 54, STEP = 1.8, COLS = 10, ROWS = 6, SHARE = .17;

const vertex = `
attribute float aSeed; attribute float aEnd;
uniform float uTravel, uStreak, uPx, uTime;
varying float vAlpha, vKind, vArm;
void main() {
  vec3 p = position;
  p.z = mod(p.z + uTravel, ${DEPTH}.) - ${DEPTH}. - uStreak * aEnd * (.4 + aSeed);
  vec4 mv = viewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float dist = -mv.z;
  float fade = smoothstep(1.5, 8., dist) * (1. - smoothstep(${DEPTH}. * .5, ${DEPTH}., dist));
  vKind = step(.94, aSeed);
  float twinkle = .65 + .35 * sin(uTime * (.6 + aSeed * 1.6) + aSeed * 40.);
  vAlpha = fade * mix(.34, .9, vKind) * twinkle * (1. - aEnd);
  float size = clamp(uPx * 64. / dist, 1.5 * uPx, 9. * uPx);
  vArm = size < 4. * uPx ? 1. : .6 * uPx / size;      // far ones are dots, near ones are small crosses
  gl_PointSize = size;
}`;
const fragment = `
precision mediump float;
uniform vec3 uMoss, uSignal; uniform float uLine, uShow;
varying float vAlpha, vKind, vArm;
void main() {
  vec2 c = abs(gl_PointCoord - .5);
  float mark = uLine > .5 ? 1. : step(min(c.x, c.y), vArm);
  gl_FragColor = vec4(mix(uMoss, uSignal, vKind), vAlpha * mark * uShow);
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
    at.push([x * STEP, y * STEP, z * STEP]); seeds.push(rnd());
  }
  const uniforms = {
    uTravel: { value: 0 }, uStreak: { value: 0 }, uPx: { value: 1 }, uTime: { value: 0 }, uShow: { value: 1 },
    uMoss: { value: new THREE.Color("#9DB5A9") }, uSignal: { value: new THREE.Color("#35F2A0") },
  };
  const material = line => new THREE.ShaderMaterial({ uniforms: { ...uniforms, uLine: { value: line } }, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthTest: false, depthWrite: false });
  const dots = new THREE.BufferGeometry();
  dots.setAttribute("position", new THREE.Float32BufferAttribute(at.flat(), 3));
  dots.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
  const tails = new THREE.BufferGeometry();
  tails.setAttribute("position", new THREE.Float32BufferAttribute(at.flatMap(p => [...p, ...p]), 3));
  tails.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds.flatMap(s => [s, s]), 1));
  tails.setAttribute("aEnd", new THREE.Float32BufferAttribute(seeds.flatMap(() => [0, 1]), 1));
  const scene = new THREE.Scene(), points = new THREE.Points(dots, material(0)), lines = new THREE.LineSegments(tails, material(1));
  points.frustumCulled = lines.frustumCulled = false;
  scene.add(lines, points);
  const camera = new THREE.PerspectiveCamera(55, 1, .1, DEPTH + 10);

  let W = 1, H = 1, travel = 7, streak = 0, warp = 0, gain = 0, lastY = scrollY, time = 0;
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
    time += dt;
    const y = scrollY, speed = (y - lastY) / Math.max(dt, .001);
    lastY = y;
    const more = 1 + gain * 4;
    travel += dt * .3 + speed * dt * .011 * more + warp * dt * 46;
    const k = 1 - Math.exp(-dt * 7);
    streak += (Math.min(Math.abs(speed) * .0005 * more, 2.4 + gain * 3) + warp * 6 - streak) * k;
    pointer.x += (pointer.tx - pointer.x) * k * .5; pointer.y += (pointer.ty - pointer.y) * k * .5;
    camera.position.set(pointer.x * .7, -pointer.y * .45, 0);
    uniforms.uTravel.value = travel; uniforms.uStreak.value = streak; uniforms.uTime.value = time;
    lines.visible = streak > .02;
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
  uniforms.uTravel.value = travel;
  resize();

  return {
    start() { if (!still) { before = performance.now(); raf = requestAnimationFrame(loop); } },
    // Speed that does not come from scrolling, as in the opening: 0 is calm, 1 is full speed.
    warp(amount) { warp = amount; },
    // How much more each scrolled pixel moves the field, as in the dive: 0 is normal, 1 is five times.
    gain(amount) { gain = amount; },
  };
}
