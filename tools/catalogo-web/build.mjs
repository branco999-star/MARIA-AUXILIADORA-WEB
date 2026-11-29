// Builds the web pages catalog from /paginas-web/ (prices and texts are read from that page).
// Usage, with a local server running:  PORT=3000 node tools/catalogo-web/build.mjs [file.pdf]
// Writes assets/catalogo-web/pagina-NN.webp (+ -mini) and datos.json, plus the PDF for WhatsApp if a path is given.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { scrape } from "./scrape.cjs";

const BASE = `http://localhost:${process.env.PORT || 3000}`;
const OUT = "assets/catalogo-web";
const SHOTS = "screenshots/catalogo-web";
mkdirSync(OUT, { recursive: true });
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
const HIDE = ".demo-bar,.fab,.cat-float{display:none!important}";

// 1. Fresh captures of every example
for (const [slug, path] of [["emprendedor", "/paginas-web/emprendedor/"], ["negocio", "/paginas-web/negocio/"], ["mini-web", "/paginas-web/mini-web-2/"], ["premium", "/"]]) {
  for (const [name, viewport, deviceScaleFactor] of [["pc", { width: 1280, height: 800 }, 1.5], ["movil", { width: 390, height: 844 }, 2]]) {
    const p = await browser.newPage({ viewport, deviceScaleFactor, reducedMotion: "reduce" });
    await p.goto(BASE + path, { waitUntil: "networkidle" });
    await p.addStyleTag({ content: HIDE });
    await p.waitForTimeout(1200);
    await p.screenshot({ path: `${SHOTS}/${slug}-${name}.jpg`, type: "jpeg", quality: 88 });
    await p.close();
  }
}

// 2. Prices and texts
const src = await browser.newPage();
await src.goto(BASE + "/paginas-web/");
const data = await src.evaluate(scrape);
writeFileSync(`${OUT}/datos.json`, JSON.stringify(data, null, 1) + "\n");
await src.close();

// 3. Pages
const ctx = await browser.newContext({ viewport: { width: 700, height: 817 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.addInitScript(d => { window.DATA = d; }, data);
await page.goto(BASE + "/tools/catalogo-web/catalogo.html", { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
// Nothing may be cut off or overlap the page number
const bad = await page.$$eval(".p", ps => ps.flatMap((p, i) => {
  const r = p.getBoundingClientRect(), out = [];
  if (p.scrollHeight > 818 && !p.classList.contains("cover")) out.push(`page ${i + 1}: overflow ${p.scrollHeight - 817}px`);
  const limit = r.bottom - (p.querySelector(".num") ? 48 : 0);
  for (const e of p.querySelectorAll("h1,h2,h3,p,li,b,a,td,.pr,.sv,.meta span")) {
    if (e.closest(".num")) continue;
    const q = e.getBoundingClientRect();
    if (q.bottom > limit + 1 || q.right > r.right + 1) out.push(`page ${i + 1}: "${e.textContent.slice(0, 40)}"`);
  }
  return out;
}));
if (bad.length) { console.error(bad.join("\n")); process.exitCode = 1; }

const enc = await ctx.newPage();
const webp = (png, w, q) => enc.evaluate(async ({ b64, w, q }) => {
  const i = new Image();
  i.src = "data:image/png;base64," + b64;
  await i.decode();
  const c = document.createElement("canvas");
  c.width = w;
  c.height = Math.round(i.height * w / i.width);
  const x = c.getContext("2d");
  x.imageSmoothingQuality = "high";
  x.drawImage(i, 0, 0, c.width, c.height);
  return c.toDataURL("image/webp", q).split(",")[1];
}, { b64: png.toString("base64"), w, q });
await page.evaluate(() => document.body.classList.add("img"));
const n = await page.locator(".p").count();
for (let i = 0; i < n; i++) {
  const png = await page.locator(".p").nth(i).screenshot();
  const f = `${OUT}/pagina-${String(i + 1).padStart(2, "0")}`;
  writeFileSync(f + ".webp", Buffer.from(await webp(png, 1400, 0.84), "base64"));
  if (i === 0) writeFileSync(`${OUT}/portada.webp`, Buffer.from(await webp(png, 460, 0.84), "base64"));
  writeFileSync(f + "-mini.webp", Buffer.from(await webp(png, 220, 0.8), "base64"));
}
console.log(n + " pages");
await page.evaluate(() => document.body.classList.remove("img"));
if (process.argv[2]) await page.pdf({ path: process.argv[2], width: "700px", height: "817px", printBackground: true });
await browser.close();
