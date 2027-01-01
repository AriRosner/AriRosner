// Motion only. Every page is complete without this file.
import { createStage } from "./stage.js";
import { createField } from "./field.js";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const { gsap, ScrollTrigger, SplitText, Lenis } = window;
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const html = document.documentElement, home = document.body.classList.contains("home");

// Smooth wheel scrolling, driven from the same clock as the animations.
let lenis;
if (Lenis && gsap && !still) {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  lenis = new Lenis({ lerp: .11, anchors: { offset: -24 } });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.lenis = lenis;
}

// The five layers, bottom first, as the page names them.
const names = $$(".layers li").reverse().map(li => [$(".mono", li).textContent, $("h3", li).textContent]);
// A small tag under the mark that names each plate as it lands.
const tag = document.createElement("p");
tag.className = "readout mono"; tag.setAttribute("aria-hidden", "true");
tag.append(document.createElement("span"), document.createElement("b"));
const say = i => {
  tag.classList.toggle("on", i >= 0 && !!names[i]);
  if (names[i]) [tag.firstChild.textContent, tag.lastChild.textContent] = names[i];
};

// The 3D mark. On a first visit to the home page it is put together on screen before the page appears.
const canvas = $("#stage");
let opening = html.classList.contains("opening"), shown = false, reveal = () => {};
const stage = canvas && $("[data-stage]") ? createStage(canvas, {
  still, opening,
  onPlate: i => shown || say(i),
  onReveal: () => { shown = true; say(-1); reveal(); },
}) : null;
const field = stage && createField({ still });
if (stage) {
  html.classList.add("gl");
  if (home) document.body.append(tag);
  if (opening) {
    clearTimeout(window.openingGuard);        // the page no longer needs to show itself: the opening will
    try { sessionStorage.arc = 1; } catch {}
    lenis?.stop();
    scrollTo(0, 0);
  }
  stage.start();
  field?.start();
} else {
  canvas?.remove();
  opening = false;
  html.classList.toggle("opening", false);
}

// The system: the layer whose text is at the middle of the window is the one that lights up.
const list = $(".layers ol"), items = $$(".layers li");
if (list) {
  const read = () => {
    const mid = innerHeight * (innerWidth < 768 ? .7 : .5);
    let on = -1, best = Infinity;
    items.forEach((li, i) => {
      const r = li.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid);
      if (d < best) { best = d; on = i; }
    });
    const box = list.getBoundingClientRect();
    const inside = box.top < mid + 40 && box.bottom > mid - 40;
    items.forEach((li, i) => li.classList.toggle("on", inside && i === on));
    // Plate 4 is the front of the mark (apps); plate 0 is the back (data).
    const open = Math.min(Math.max((innerHeight * .9 - box.top) / (innerHeight * .5), 0), 1) * Math.min(Math.max((box.bottom - innerHeight * .15) / (innerHeight * .4), 0), 1);
    stage?.layers(inside ? items.length - 1 - on : -1, open);
  };
  addEventListener("scroll", read, { passive: true });
  addEventListener("resize", read);
  read();
}

if (gsap && !still) {
  // The headline rises line by line, on arrival or once the opening has put the mark together.
  const h1 = $(".hero h1");
  reveal = () => document.fonts.ready.then(() => {
    const late = opening ? .75 : .15;
    html.classList.toggle("opening", false);
    lenis?.start();
    if (!h1) return;
    const split = SplitText.create(h1, { type: "lines", mask: "lines", linesClass: "line" });
    gsap.from(split.lines, { yPercent: 105, duration: 1.1, ease: "expo.out", stagger: .09, delay: late });
    gsap.from(".lead, .actions, .spec", { opacity: 0, y: 14, duration: .9, ease: "power3.out", stagger: .08, delay: late + .4 });
    if (opening) gsap.from(".bar, main", { opacity: 0, duration: .9, ease: "power2.out", delay: .2, clearProps: "opacity" });
  });
  if (!opening) reveal();

  // The example run: its steps complete one after another as it is scrolled through.
  const run = $(".run");
  if (run) {
    const rows = $$("li", run);
    run.classList.add("live");
    ScrollTrigger.create({ trigger: run, start: "top 72%", end: "bottom 62%", onUpdate: self => {
      const done = Math.ceil(self.progress * rows.length);
      rows.forEach((li, i) => li.classList.toggle("done", i < done));
    } });
  }

  // The statement brightens word by word as it is read.
  const said = $(".statement p");
  if (said) {
    const split = SplitText.create(said, { type: "words", wordsClass: "word" });
    gsap.to(split.words, { opacity: 1, ease: "none", stagger: .5, scrollTrigger: { trigger: said, start: "top 78%", end: "bottom 45%", scrub: .4 } });
  }

  // The four steps: the line fills as you move through them.
  const steps = $(".steps");
  if (steps) gsap.fromTo(steps, { "--done": 0 }, { "--done": 1, ease: "none", scrollTrigger: { trigger: steps, start: "top 80%", end: "bottom 55%", scrub: .4 } });
}

// A light that follows the pointer across the six parts.
const parts = $(".grid");
if (parts && matchMedia("(hover: hover)").matches) parts.addEventListener("pointermove", e => {
  for (const li of parts.children) {
    const r = li.getBoundingClientRect();
    li.style.setProperty("--mx", e.clientX - r.left + "px");
    li.style.setProperty("--my", e.clientY - r.top + "px");
  }
}, { passive: true });

// The six drawings are drawn as each part comes into view.
if (parts && !still && "IntersectionObserver" in window) {
  parts.classList.add("draws");
  const seen = new IntersectionObserver(all => all.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } }), { threshold: .35 });
  for (const li of parts.children) seen.observe(li);
}
