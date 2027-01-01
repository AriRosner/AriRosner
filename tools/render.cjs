// Takes the brand renders with a headless browser and writes them to media/.
// Serve the site folder first (python3 -m http.server 8766), then:
//   node tools/render.cjs [http://127.0.0.1:8766]
// To draw the panels of the profile README (main branch) instead, name its assets folder:
//   node tools/render.cjs http://127.0.0.1:8766 --readme ../assets
// Needs Playwright with Chromium, and ffmpeg for the WebP files.
const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const { mkdtempSync, copyFileSync, mkdirSync } = require("node:fs");
const path = require("node:path"), os = require("node:os");

const base = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "http://127.0.0.1:8766";
const readme = process.argv.includes("--readme") ? path.resolve(process.argv[process.argv.indexOf("--readme") + 1]) : null;
const site = path.resolve(__dirname, "..");
const shots = [
  // [query, width, height, scale, output, transparent]
  ["scene=mark&transparent&size=2.5", 1000, 1000, 1.2, "media/mark-evergreen.webp", true],
  ["scene=mark&size=2.2", 1600, 1000, 2, "media/render-mark.webp"],
  ["scene=emerald&size=2.2", 1600, 1000, 2, "media/render-emerald.webp"],
  ["scene=layers&on=2", 1600, 1000, 2, "media/render-layers.webp"],
  ["scene=icon", 1600, 1000, 2, "media/render-icon.webp"],
  ["scene=cards", 1600, 1000, 2, "media/render-cards.webp"],
  ["scene=share", 1200, 630, 1, "share.png"],
];
const icons = [[512, "brand/icon-512.png"], [192, "brand/icon-192.png"], [180, "apple-touch-icon.png"]];

// README panels: [panel, width, height, small width, small height, frames, frames a second]
const panels = [
  ["hero", 1200, 600, 600, 650, 72, 18],
  ["intro", 1200, 500, 600, 600],
  ["link-site", 400, 150, 200, 100],
  ["link-email", 400, 150, 200, 100],
  ["link-linkedin", 400, 150, 200, 100],
  ["system", 1200, 700, 600, 800, 60, 12],
  ["stack", 1200, 300, 600, 400],
];
const webp = (png, out) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-c:v", "libwebp", "-quality", "92", "-compression_level", "6", out]);

async function drawReadme(browser, tmp) {
  mkdirSync(readme, { recursive: true });
  for (const [panel, w, h, sw, sh, frames, fps] of panels) {
    for (const small of [false, true]) {
      const width = small ? sw : w, height = small ? sh : h, name = panel + (small ? "-small" : "");
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: frames ? 1.5 : 2 });
      await page.goto(`${base}/tools/readme.html?panel=${panel}${small ? "&small" : ""}`);
      await page.waitForFunction(() => document.title === "ready", null, { timeout: 120000 });
      await page.waitForTimeout(300);
      if (!frames) {
        await page.screenshot({ path: path.join(tmp, "p.png") });
        webp(path.join(tmp, "p.png"), path.join(readme, name + ".webp"));
      } else {
        const dir = mkdtempSync(path.join(tmp, "f-"));
        for (let i = 0; i < frames; i++) {
          await page.evaluate(t => window.draw(t), i / frames);
          await page.screenshot({ path: path.join(dir, String(i).padStart(3, "0") + ".png") });
        }
        execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", path.join(dir, "%03d.png"), "-c:v", "libwebp_anim", "-loop", "0", "-quality", "82", "-compression_level", "5", path.join(readme, name + ".webp")]);
        await page.evaluate(p => window.draw(p === "hero" ? 0 : .5), panel);      // the picture for people who have motion turned off
        await page.screenshot({ path: path.join(tmp, "p.png") });
        webp(path.join(tmp, "p.png"), path.join(readme, name + "-still.webp"));
      }
      console.log("wrote", name);
      await page.close();
    }
  }
}

(async () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "ar-"));
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  if (readme) { await drawReadme(browser, tmp); await browser.close(); return; }
  for (const [query, width, height, scale, out, transparent] of shots) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    await page.goto(`${base}/render.html?${query}`);
    await page.waitForFunction(() => document.title === "ready", null, { timeout: 120000 });
    await page.waitForTimeout(400);
    const png = path.join(tmp, "shot.png");
    await page.screenshot({ path: png, omitBackground: !!transparent });
    if (out.endsWith(".png")) copyFileSync(png, path.join(site, out));
    else execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-c:v", "libwebp", "-quality", "90", "-compression_level", "6", path.join(site, out)]);
    console.log("wrote", out);
    await page.close();
  }
  for (const [size, out] of icons) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<body style="margin:0"><img src="${base}/brand/ar-coding-icon.svg" width="${size}" height="${size}" style="display:block">`);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: path.join(site, out), omitBackground: true });
    console.log("wrote", out);
    await page.close();
  }
  await browser.close();
})();
