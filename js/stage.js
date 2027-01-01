// The live mark: five machined plates that sit together as one AR and open up
// to show the five layers of a system. It is drawn on a fixed canvas above the
// page and follows whichever [data-stage] element is on screen.
//
// On the home page it also does three things:
//   the opening: the plates fly in from far away and land one by one;
//   the dive:    scrolling takes the camera through the hole in the R, past all five plates;
//   play:        it leans towards the pointer, fans open under it, and can be dragged round.
import * as THREE from "../vendor/three.min.js";
import { studioEnvironment, markGeometry, metal } from "./studio.js";

const FOV = 28, DEPTH = 0.32, PLATES = 5, DIST = 6, TURN = Math.PI * 2;
const OPENING = 2.9, REVEAL = 1.75;       // seconds: the whole opening, and when the page behind it appears
const HOLE = { x: .185, y: .22 };         // the middle of the hole in the R, measured from the middle of the mark
const ALU = new THREE.Color("#d3dad5"), DIM = new THREE.Color("#25463b"), GLOW = new THREE.Color("#35F2A0");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - Math.pow(1 - t, 4);
const smooth = t => t * t * (3 - 2 * t);
const expo = t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);

export function createStage(canvas, { still = false, opening = false, onPlate, onReveal, onGate } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch { return null; }
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer, { dark: true });
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 80);
  camera.position.z = DIST;

  const group = new THREE.Group();
  const plates = markGeometry({ depth: DEPTH, slices: PLATES, bevel: 0.011 }).map(g => {
    const mesh = new THREE.Mesh(g, metal({ color: ALU.clone(), roughness: 0.2, emissive: GLOW.clone(), emissiveIntensity: 0 }));
    mesh.userData = { glow: 0, out: 0, flash: 0, landed: !opening };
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
  let W = 1, H = 1, unit = 1, clock = 0, current = null, first = true;
  let layer = -1, open = 0;                           // the system section: which plate is lit, how far the stack is open
  let intro = still || opening ? 1 : 0;               // the short arrival, used when there is no opening
  let boot = opening ? 0 : 1, revealed = !opening;    // the opening, 0 to 1
  let dive = 0, gate = -1;                            // the dive, 0 to 1, and the plate the camera is about to pass
  let enter = 1;                                      // 0 to 1 after the mark appears at a new place
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, px: -1, py: -1 };
  const shown = { x: 0, y: 0, size: 0, rx: 0, ry: 0, open: 0 };
  const slip = { x: 0, y: 0, size: 0 };               // decays to nothing after a change of stage
  const grab = { on: false, x: 0, spin: 0, speed: 0, hover: 0 };

  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    pointer.px = e.clientX; pointer.py = e.clientY;
    pointer.tx = e.clientX / W * 2 - 1; pointer.ty = e.clientY / H * 2 - 1;
  }, { passive: true });

  // Drag the mark to turn it. Let go and it swings back to face the front.
  if (!still) for (const el of stages) {
    if (el.dataset.stage === "layers") continue;
    el.addEventListener("pointerdown", e => {
      if (dive > .02 || boot < 1 || e.button) return;
      grab.on = true; grab.x = e.clientX; grab.speed = 0;
      el.setPointerCapture(e.pointerId); el.classList.add("grabbing");
    });
    el.addEventListener("pointermove", e => {
      if (!grab.on) return;
      const turn = (e.clientX - grab.x) * .0085;
      grab.spin += turn; grab.speed = turn * 60; grab.x = e.clientX;
    });
    const drop = () => { grab.on = false; el.classList.remove("grabbing"); };
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", drop);
  }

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
    const el = boot < 1 ? stages[0] : pick();
    if (!el) { if (current) { current = null; renderer.clear(); } return; }
    const r = el.getBoundingClientRect();
    const to = { x: r.left + r.width / 2, y: r.top + r.height / 2, size: Math.min(r.height, r.width * 1.08) * (+el.dataset.fill || .78) };
    const pose = el.dataset.stage, wide = pose === "layers";
    if (el !== current) {
      // Glide between stages that meet on screen. Otherwise the mark arrives from far away.
      if (!first && current && dive < .5) { slip.x = shown.x - to.x; slip.y = shown.y - to.y; slip.size = shown.size - to.size; }
      else if (!first) { slip.x = slip.y = slip.size = 0; enter = 0; }
      current = el; first = false;
    }
    const k = still ? 1 : 1 - Math.exp(-dt * 5.5);
    slip.x -= slip.x * k; slip.y -= slip.y * k; slip.size -= slip.size * k;
    pointer.x += (pointer.tx - pointer.x) * k; pointer.y += (pointer.ty - pointer.y) * k;
    intro = Math.min(intro + dt / 2.2, 1);
    enter = Math.min(enter + dt / .9, 1);

    // The opening: the mark is put together in the middle of the window, then moves to its place.
    const t = boot * OPENING;
    let settle = 1;
    if (boot < 1) {
      boot = Math.min(1, boot + dt / OPENING);
      settle = smooth(clamp((t - REVEAL) / (OPENING - REVEAL)));
      to.x = mix(W / 2, to.x, settle); to.y = mix(H * .47, to.y, settle); to.size = mix(Math.min(W * .62, H * .56), to.size, settle);
      if (!revealed && t > REVEAL) { revealed = true; onReveal?.(); }
    }

    // The dive: line the hole up with the camera, face it, then travel through.
    const d = pose === "hero" ? dive : 0;
    const line = smooth(clamp((d - .03) / .34)), travel = Math.pow(clamp((d - .1) / .9), 1.7);
    to.x = mix(to.x, W / 2, line); to.y = mix(to.y, H / 2, line); to.size = mix(to.size, Math.min(W, H) * 1.5, line);
    shown.x = to.x + slip.x; shown.y = to.y + slip.y; shown.size = to.size + slip.size;

    // Under the pointer the plates fan open a little.
    const over = !wide && !d && boot === 1 && pointer.px >= r.left && pointer.px <= r.right && pointer.py >= r.top && pointer.py <= r.bottom;
    grab.hover += ((over || grab.on ? 1 : 0) - grab.hover) * k;
    if (!grab.on) {                                    // swing back to the nearest full turn
      grab.speed += (Math.round(grab.spin / TURN) * TURN - grab.spin) * 16 * dt;
      grab.speed *= Math.exp(-dt * 4.2);
      grab.spin += grab.speed * dt;
    }

    const sway = still ? 0 : Math.sin(clock * .45) * .14;
    const ryTo = (wide ? -.98 : pose === "contact" ? -.3 : -.5) + sway + pointer.x * .34;
    const rxTo = (wide ? .3 : pose === "contact" ? .03 : .08) + pointer.y * .18 + (still ? 0 : Math.cos(clock * .37) * .03);
    shown.rx += (rxTo - shown.rx) * k; shown.ry += (ryTo - shown.ry) * k;
    const openTo = wide ? open : grab.hover * .3 + line * 1.8;
    shown.open += (openTo - shown.open) * (d ? 1 : k);

    const s = shown.size * unit, gap = .16 * shown.open;
    const inn = ease(intro), come = 1 - ease(enter);
    group.position.set(
      (shown.x - W / 2) * unit - HOLE.x * s * line,
      -(shown.y - H / 2) * unit - HOLE.y * s * line + (still ? 0 : Math.sin(clock * .8) * .012 * s * (1 - line)),
      travel * (DIST + 2 * gap * s + .8) - come * 10 * (1 - line));
    group.scale.setScalar(s);
    const bootTurn = mix(-1.25, -.34, ease(clamp(t / 1.9)));
    group.rotation.set(
      mix(shown.rx, 0, line),
      mix(mix(bootTurn, shown.ry, settle) + grab.spin - (1 - inn) * 1.5 - come * 1.1, 0, line), 0);

    // Light that moves: the studio turns a little with the pointer, and once round at the end of the opening.
    scene.environmentRotation.set(pointer.y * .22, pointer.x * .5 + (boot < 1 ? smooth(clamp((t - 1.5) / .85)) * TURN : 0), 0);

    let passed = 0;
    plates.forEach((p, i) => {
      const u = p.userData, on = wide && i === layer ? 1 : 0;
      u.glow += (on - u.glow) * k; u.out += (on - u.out) * k;
      u.flash *= Math.exp(-dt * 4);
      if (!u.landed) {
        // The opening: each plate comes in past the camera and lands on the one before it, data first.
        const fly = clamp((t - .05 - i * .18) / .8), left = (1 - fly) * (1 - fly * .75);
        p.visible = fly > 0;
        p.position.set(left * (1.1 + i * .25), left * (i - 2) * -.3, (i - 2) * gap + left * 4.6);
        p.rotation.set(left * .5, left * -1.1, left * (i - 2) * .4);
        if (fly >= 1) { u.landed = true; u.flash = 1; p.rotation.set(0, 0, 0); onPlate?.(i); }
      } else {
        // The short arrival: the plates start apart and close up, back plate first.
        const lag = ease(clamp(intro * 1.5 - (PLATES - 1 - i) * .09));
        p.position.set(u.out * .16 * shown.open, 0, (i - 2) * (gap + (1 - lag) * .9));
      }
      const dim = wide ? shown.open * (1 - u.glow) : 0;
      p.material.color.copy(ALU).lerp(DIM, dim * .9);
      p.material.emissiveIntensity = Math.max(u.glow * .55 * shown.open, u.flash * .4);
      p.material.roughness = .2 + dim * .16;
      if (group.position.z + p.position.z * s > DIST - .15) passed++;
    });
    const next = line < .7 || passed >= PLATES ? -1 : PLATES - 1 - passed;
    if (next !== gate) { gate = next; onGate?.(gate); }

    shadow.position.set(group.position.x + s * .1, group.position.y - s * .16, -s * .7);
    shadow.scale.setScalar(s * 2.1);
    shadow.material.opacity = inn * (1 - line) * (1 - come) * (boot < 1 ? smooth(clamp((t - 1.3) / .6)) : 1);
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
    // How far through the dive the page has been scrolled, 0 to 1.
    dive(amount) { dive = amount; },
    // How far through the opening, 0 to 1.
    get boot() { return boot; },
  };
}
