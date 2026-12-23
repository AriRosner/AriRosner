// Motion only. The page is complete without this file.
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Hero: play the braces behind the headline, with a way to stop them.
const scene = document.querySelector(".scene");
if (scene && !still && !navigator.connection?.saveData) {
  const phone = matchMedia("(max-width: 40rem)");
  const video = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true });
  const pick = () => {
    video.src = `media/hero-${phone.matches ? "tall" : "wide"}.mp4`;
    if (!video.dataset.stopped) video.play().catch(() => {});
  };
  phone.addEventListener("change", pick);
  scene.append(video);
  pick();

  const button = Object.assign(document.createElement("button"), { type: "button", className: "motion", textContent: "Pause motion" });
  button.onclick = () => {
    const stop = !video.paused;
    stop ? video.pause() : video.play();
    if (stop) video.dataset.stopped = "1"; else delete video.dataset.stopped;
    button.textContent = stop ? "Play motion" : "Pause motion";
  };
  scene.after(button);
}

// Services: each object moves with the scroll position (or the pointer). The
// pictures are very close together and neighbours are blended, so the motion is
// continuous. Only those around the current one stay decoded.
const NEAR = 8; // decoded pictures kept on each side
const GLIDE = 0.12; // seconds to close about two thirds of the gap to the target

async function turntable(box, place) {
  // File layout: uint32 count, that many uint32 sizes, then WebP pictures.
  const response = await fetch(box.dataset.turn);
  if (!response.ok) return; // keep the still picture
  const data = await response.arrayBuffer();
  const view = new DataView(data);
  const count = view.getUint32(0, true);
  const files = [];
  for (let i = 0, at = 4 + count * 4; i < count; i++) {
    const size = view.getUint32(4 + i * 4, true);
    files.push(new Blob([new Uint8Array(data, at, size)], { type: "image/webp" }));
    at += size;
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const ready = new Map(); // picture number -> ImageBitmap
  let busy = 0, pointer = null, visible = false, frame = 0, last = 0, drawn = -1;

  const goal = () => {
    if (place) return Math.min(place(), count - 1);
    const r = box.getBoundingClientRect();
    const p = pointer ?? 1 - (r.top + r.height / 2) / innerHeight;
    return Math.min(Math.max(p, 0), 1) * (count - 1);
  };
  let at = goal();

  // Decode the missing picture closest to the current angle, a few at a time.
  const load = () => {
    for (const [i, bitmap] of ready) {
      if (bitmap && Math.abs(i - at) > NEAR + 2) { bitmap.close(); ready.delete(i); }
    }
    while (busy < 4) {
      let next = -1;
      for (let d = 0; d <= NEAR && next < 0; d++) {
        for (const i of [Math.floor(at) - d, Math.floor(at) + 1 + d]) {
          if (i >= 0 && i < count && !ready.has(i)) { next = i; break; }
        }
      }
      if (next < 0) return;
      busy++;
      ready.set(next, null);
      createImageBitmap(files[next]).then(bitmap => { ready.set(next, bitmap); drawn = -1; }, () => {})
        .finally(() => { busy--; wake(); });
    }
  };

  const draw = () => {
    const low = Math.floor(at), mix = at - low;
    let a = ready.get(low), b = mix > 0.01 ? ready.get(low + 1) : null;
    if (!a || (mix > 0.01 && !b)) {
      // Not decoded yet: show the closest one that is.
      let best = Infinity;
      for (const [i, bitmap] of ready) {
        if (bitmap && Math.abs(i - at) < best) { best = Math.abs(i - at); a = bitmap; }
      }
      b = null;
    }
    if (!a) return;
    if (!canvas.isConnected) {
      canvas.width = a.width;
      canvas.height = a.height;
      box.replaceChildren(canvas);
    }
    ctx.globalCompositeOperation = "copy";
    ctx.globalAlpha = b ? 1 - mix : 1;
    ctx.drawImage(a, 0, 0);
    if (b) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = mix;
      ctx.drawImage(b, 0, 0);
    }
  };

  const tick = now => {
    frame = 0;
    const to = goal(), step = Math.min((now - last) / 1000, 0.05);
    last = now;
    at += (to - at) * (1 - Math.exp(-step / GLIDE));
    if (Math.abs(to - at) < 0.02) at = to;
    load();
    if (at !== drawn) { drawn = at; draw(); }
    if (at !== to) wake();
  };
  const wake = () => {
    if (frame || !visible) return;
    if (performance.now() - last > 100) last = performance.now() - 16;
    frame = requestAnimationFrame(tick);
  };

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }, { rootMargin: "30%" }).observe(box);
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", wake);
  if (place) return;
  box.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const r = box.getBoundingClientRect();
    pointer = (e.clientX - r.left) / r.width;
    wake();
  });
  box.addEventListener("pointerleave", () => { pointer = null; wake(); });
}

// The system: closed at first, then one layer for each item of the list. The
// two numbers match OPEN and STEP in the renderer.
const OPEN = 24, STEP = 52;
const layers = document.querySelector(".layers");
const items = [...layers?.querySelectorAll("li") ?? []];
const layerAt = () => {
  const phone = layers.querySelector(".stack").offsetHeight < innerHeight * 0.8;
  const line = innerHeight * (phone ? 0.72 : 0.5);
  const mid = items.map(li => { const r = li.getBoundingClientRect(); return r.top + r.height / 2; });
  const gap = mid[1] - mid[0];
  const x = (line - mid[0]) / gap; // 0 at the first item, 4 at the last
  items.forEach((li, i) => li.classList.toggle("on", Math.abs(Math.min(Math.max(x, 0), items.length - 1) - i) <= 0.5));
  if (x < 0) return Math.max(0, OPEN * (1 + x / 0.7));
  // Rest on each layer while its text is being read, and move in between.
  const n = Math.floor(x), rest = Math.min(Math.max((x - n - 0.08) / 0.84, 0), 1);
  return OPEN + STEP * Math.min(n + rest, items.length - 1);
};

if (!still && !navigator.connection?.saveData) {
  const soon = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      soon.unobserve(target);
      if (target.matches(".open")) {
        turntable(target, layerAt).then(() => layers.classList.add("live"), () => {});
      } else turntable(target).catch(() => {}); // the still picture stays
    }
  }, { rootMargin: "100%" });
  document.querySelectorAll("[data-turn]").forEach(box => soon.observe(box));
}
