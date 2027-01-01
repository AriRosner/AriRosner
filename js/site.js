// Motion only. Every page is complete without this file.
import { createStage } from "./stage.js";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const { gsap, ScrollTrigger, SplitText, Lenis } = window;
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];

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

// The 3D mark.
const canvas = $("#stage");
const stage = canvas && $("[data-stage]") ? createStage(canvas, { still }) : null;
if (stage) {
  document.documentElement.classList.add("gl");
  stage.start();
} else canvas?.remove();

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
  // Opening: the headline rises line by line while the plates of the mark come together.
  const h1 = $(".hero h1");
  if (h1) document.fonts.ready.then(() => {
    const split = SplitText.create(h1, { type: "lines", mask: "lines", linesClass: "line" });
    gsap.from(split.lines, { yPercent: 105, duration: 1.1, ease: "expo.out", stagger: .09, delay: .15 });
    gsap.from(".lead, .actions, .spec", { opacity: 0, y: 14, duration: .9, ease: "power3.out", stagger: .08, delay: .55 });
  });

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
