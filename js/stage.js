// The live mark: five machined plates that sit together as one AR and open up
// to show the five layers of a system. It is drawn on a fixed canvas behind the
// text and follows whichever [data-stage] element is on screen.
import * as THREE from "../vendor/three.min.js";
import { studioEnvironment, markGeometry, metal } from "./studio.js";

const FOV = 28, DEPTH = 0.32, PLATES = 5;
const ALU = new THREE.Color("#d3dad5"), DIM = new THREE.Color("#25463b"), GLOW = new THREE.Color("#35F2A0");
const ease = t => 1 - Math.pow(1 - t, 4);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function createStage(canvas, { still = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch { return null; }
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer, { dark: true });
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  const DIST = 6;
  camera.position.z = DIST;

  const group = new THREE.Group();
  const plates = markGeometry({ depth: DEPTH, slices: PLATES, bevel: 0.011 }).map((g, i) => {
    const mesh = new THREE.Mesh(g, metal({ color: ALU.clone(), roughness: 0.2, emissive: GLOW.clone(), emissiveIntensity: 0 }));
    mesh.userData = { glow: 0, out: 0 };
    group.add(mesh);
    return mesh;
  });
  scene.add(group);

  // A soft shadow on the wall behind the mark.
  const blob = document.createElement("canvas");
  blob.width = blob.height = 256;
  const ctx = blob.getContext("2d"), grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(2,12,9,.62)"); grad.addColorStop(.55, "rgba(2,12,9,.26)"); grad.addColorStop(1, "rgba(2,12,9,0)");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false, toneMapped: false }));
  scene.add(shadow);

  const stages = [...document.querySelectorAll("[data-stage]")];
  let W = 1, H = 1, unit = 1, clock = 0, current = null, layer = -1, open = 0, intro = still ? 1 : 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const shown = { x: 0, y: 0, size: 0, rx: 0, ry: 0, open: 0 };
  const slip = { x: 0, y: 0, size: 0 };               // decays to nothing after a change of stage
  let first = true;

  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    pointer.tx = e.clientX / W * 2 - 1; pointer.ty = e.clientY / H * 2 - 1;
  }, { passive: true });

  function resize() {
    W = document.documentElement.clientWidth; H = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    unit = 2 * DIST * Math.tan(FOV * Math.PI / 360) / H;   // world units per CSS pixel at the mark
  }

  function pick() {
    let best = null, most = 0;
    for (const el of stages) {
      const r = el.getBoundingClientRect();
      const seen = Math.min(r.bottom, H) - Math.max(r.top, 0);
      if (r.width && seen > most) { most = seen; best = el; }
    }
    return best;
  }

  function frame(dt) {
    clock += dt;
    const el = pick();
    if (!el) { if (current) { current = null; renderer.clear(); } return; }
    const r = el.getBoundingClientRect();
    const to = { x: r.left + r.width / 2, y: r.top + r.height / 2, size: Math.min(r.height, r.width * 1.08) * (+el.dataset.fill || .78) };
    if (el !== current) {
      if (!first && current) { slip.x = shown.x - to.x; slip.y = shown.y - to.y; slip.size = shown.size - to.size; }   // glide only between stages that meet on screen
      current = el; first = false;
    }
    const k = still ? 1 : 1 - Math.exp(-dt * 5.5);
    slip.x -= slip.x * k; slip.y -= slip.y * k; slip.size -= slip.size * k;
    shown.x = to.x + slip.x; shown.y = to.y + slip.y; shown.size = to.size + slip.size;

    pointer.x += (pointer.tx - pointer.x) * k; pointer.y += (pointer.ty - pointer.y) * k;
    intro = Math.min(intro + dt / 2.2, 1);
    const pose = el.dataset.stage, wide = pose === "layers";
    const sway = still ? 0 : Math.sin(clock * .45) * .14;
    const ryTo = (wide ? -.98 : pose === "contact" ? -.3 : -.5) + sway + pointer.x * .3;
    const rxTo = (wide ? .3 : pose === "contact" ? .03 : .08) + pointer.y * .16 + (still ? 0 : Math.cos(clock * .37) * .03);
    shown.rx += (rxTo - shown.rx) * k; shown.ry += (ryTo - shown.ry) * k;
    shown.open += ((wide ? open : 0) - shown.open) * k;

    const s = shown.size * unit;
    group.position.set((shown.x - W / 2) * unit, -(shown.y - H / 2) * unit + (still ? 0 : Math.sin(clock * .8) * .012 * s), 0);
    group.scale.setScalar(s);
    const inn = ease(intro);
    group.rotation.set(shown.rx, shown.ry - (1 - inn) * 1.5, 0);
    plates.forEach((p, i) => {
      const u = p.userData, on = wide && i === layer ? 1 : 0;
      u.glow += (on - u.glow) * k; u.out += (on - u.out) * k;
      const lag = ease(clamp(intro * 1.5 - (PLATES - 1 - i) * .09));      // the plates arrive one after another
      p.position.z = (i - 2) * (.16 * shown.open + (1 - lag) * .9);
      p.position.x = u.out * .16 * shown.open;
      p.position.y = (1 - lag) * (i - 2) * .05;
      const dim = wide ? shown.open * (1 - u.glow) : 0;
      p.material.color.copy(ALU).lerp(DIM, dim * .9);
      p.material.emissiveIntensity = u.glow * .55 * shown.open;
      p.material.roughness = .2 + dim * .16;
    });
    shadow.position.set(group.position.x + s * .1, group.position.y - s * .16, -s * .7);
    shadow.scale.setScalar(s * 2.1);
    shadow.material.opacity = inn;
    renderer.render(scene, camera);
  }

  let before = 0, raf = 0;
  const loop = now => {
    raf = requestAnimationFrame(loop);
    frame(Math.min((now - before) / 1000, 1 / 20));
    before = now;
  };
  let timer;
  addEventListener("resize", () => { clearTimeout(timer); timer = setTimeout(resize, 100); });
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) { before = performance.now(); raf = requestAnimationFrame(loop); }
  });
  resize();

  return {
    start() { before = performance.now(); raf = requestAnimationFrame(loop); },
    frame,
    // Which of the five layers is being read (0 is the bottom plate), and how far the stack is open.
    layers(index, amount) { layer = index; open = amount; },
  };
}
