// Builds the web pages catalog from /paginas-web/ (prices and texts are read from that page).
// Usage, with a local server running:  PORT=3000 node tools/catalogo-web/build.mjs [file.pdf]
// Writes assets/catalogo-web/pagina-NN.webp (+ -mini) and datos.json, plus the PDF for WhatsApp if a path is given.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { scrape } from "./scrape.cjs";
import { html } from "./hojas.cjs";

const BASE = `http://localhost:${process.env.PORT || 3000}`;
const OUT = "assets/catalogo-web";
const SHOTS = "screenshots/catalogo-web";
mkdirSync(OUT, { recursive: true });
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
const HIDE = "[class*=demo-],.fab,.volver-web,#cookies{display:none!important}";

// 1. Fresh captures of every example and of our own site, four at a time
const EX = "/paginas-web/ejemplos/";
const jobs = [["restaurante", EX + "restaurante/"], ["bodas", EX + "bodas/"], ["peluqueria", EX + "peluqueria/"], ["regalos", EX + "regalos/"], ["grabados", EX + "grabados/"], ...["polleria", "hamburgueseria", "pasteleria", "veterinaria", "zapatillas", "gimnasio"].map(m => [m, EX + m + "/"]), ["nuestra", "/"]]
  .flatMap(([slug, path]) => [[slug, path, "pc", { width: 1280, height: 800 }, 1.5], [slug, path, "movil", { width: 390, height: 844 }, 2]]);
await Promise.all([1, 2, 3, 4].map(async () => {
  for (let j; (j = jobs.shift());) {
    const [slug, path, name, viewport, deviceScaleFactor] = j;
    const p = await browser.newPage({ viewport, deviceScaleFactor });
    await p.clock.setFixedTime(new Date("2027-01-05T18:30:00-05:00")); // a Tuesday evening in Lima: every shop is open
    await p.goto(BASE + path);
    await p.addStyleTag({ content: HIDE });
    await p.waitForTimeout(slug === "nuestra" ? 5000 : 2500); // entrance animations
    await p.screenshot({ path: `${SHOTS}/${slug}-${name}.jpg`, type: "jpeg", quality: 90 });
    await p.close();
  }
}));

// 2. Prices and texts
const src = await browser.newPage();
await src.goto(BASE + "/paginas-web/");
const data = await src.evaluate(scrape);
writeFileSync(`${OUT}/datos.json`, JSON.stringify(data, null, 1) + "\n");
await src.close();

// 3. Pages
const ctx = await browser.newContext({ viewport: { width: 700, height: 1050 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto(BASE + "/robots.txt");
await page.setContent(html(data), { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
// No text may be cut off or run into the page number
const bad = await page.$$eval(".h", ps => ps.flatMap((p, i) => {
  const r = p.getBoundingClientRect(), num = p.querySelector(".n").getBoundingClientRect(), out = [];
  for (const e of p.querySelectorAll("h1,h2,h3,p,li,.rot,.tn>b,.dat b")) {
    const q = document.createRange(); q.selectNodeContents(e);
    for (const t of q.getClientRects()) {
      const over = num.width && t.right > num.left && t.bottom > num.top && t.left < num.right && t.top < num.bottom;
      if (t.bottom > r.bottom + 1 || t.right > r.right + 1 || over) { out.push(`page ${i + 1}: "${e.textContent.slice(0, 40)}"`); break; }
    }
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
const n = await page.locator(".h").count();
for (let i = 0; i < n; i++) {
  const png = await page.locator(".h").nth(i).screenshot();
  const f = `${OUT}/pagina-${String(i + 1).padStart(2, "0")}`;
  writeFileSync(f + ".webp", Buffer.from(await webp(png, 1400, 0.84), "base64"));
  if (i === 0) writeFileSync(`${OUT}/portada.webp`, Buffer.from(await webp(png, 460, 0.84), "base64"));
  writeFileSync(f + "-mini.webp", Buffer.from(await webp(png, 220, 0.8), "base64"));
}
console.log(n + " pages");
await page.evaluate(() => document.body.classList.remove("img"));
if (process.argv[2]) await page.pdf({ path: process.argv[2], width: "700px", height: "1050px", printBackground: true });
await browser.close();
