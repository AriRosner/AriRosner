// Motion only. Every page is complete without this file.
import { createStage } from "./stage.js";
import { createField } from "./field.js";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const { gsap, ScrollTrigger, SplitText, Lenis } = window;
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const html = document.documentElement, home = document.body.classList.contains("home");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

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
// A small tag that names the plate that has just landed, or the one the camera is about to pass.
const tag = document.createElement("p");
tag.className = "readout mono"; tag.setAttribute("aria-hidden", "true");
tag.append(document.createElement("span"), document.createElement("b"));
const say = (i, low) => {
  tag.classList.toggle("on", i >= 0 && !!names[i]);
  tag.classList.toggle("low", !!low);
  if (names[i]) [tag.firstChild.textContent, tag.lastChild.textContent] = names[i];
};

// The 3D mark. On a first visit to the home page it is put together on screen before the page appears.
const canvas = $("#stage");
let opening = html.classList.contains("opening"), reveal = () => {};
const stage = canvas && $("[data-stage]") ? createStage(canvas, {
  still, opening,
  onPlate: i => say(i, true),
  onReveal: () => { say(-1, true); reveal(); },
  onGate: i => say(i),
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
    const late = opening ? .5 : .15;
    html.classList.toggle("opening", false);
    lenis?.start();
    if (!h1) return;
    const split = SplitText.create(h1, { type: "lines", mask: "lines", linesClass: "line" });
    gsap.from(split.lines, { yPercent: 105, duration: 1.1, ease: "expo.out", stagger: .09, delay: late });
    gsap.from(".lead, .actions, .spec", { opacity: 0, y: 14, duration: .9, ease: "power3.out", stagger: .08, delay: late + .4 });
    if (opening) gsap.from(".bar", { opacity: 0, duration: .9, ease: "power2.out", delay: .2 });
  });
  if (!opening) reveal();

  // The dive: the top of the page holds still while the camera goes through the hole in the R,
  // past the five plates, and comes out at the statement.
  const head = $("header");
  if (home && stage && head) {
    html.classList.add("diving");
    const at = { p: 0 };
    gsap.timeline({ scrollTrigger: {
      trigger: head, pin: true, scrub: .35, invalidateOnRefresh: true,
      start: () => head.offsetHeight > innerHeight ? "bottom bottom" : "top top",
      end: () => "+=" + Math.round(innerHeight * 1.3),
    } })
      .to(at, { p: 1, duration: 1, ease: "none", onUpdate: () => { stage.dive(at.p); field?.gain(clamp(at.p * 4) * clamp((1 - at.p) * 6)); } }, 0)
      .to(".hero > div:first-child", { y: -36, duration: .15, ease: "power1.in" }, 0)
      .to("header > .wrap", { autoAlpha: 0, duration: .15, ease: "power1.in" }, 0);
  }

  // The field rushes past while the mark is being put together.
  if (opening && field) {
    const rush = () => {
      field.warp(Math.pow(1 - clamp(stage.boot * 1.25), 2));
      if (stage.boot >= 1) { field.warp(0); gsap.ticker.remove(rush); }
    };
    gsap.ticker.add(rush);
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
