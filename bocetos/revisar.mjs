// Usage: node bocetos/revisar.mjs <iteration> [sketch ids, default prensa]   (needs `npm run serve`)
// Captures the sketches at 375, 768 and 1440 px, reports overflow / console errors / axe, and
// refreshes the thumbnails of the comparison page (bocetos/capturas/).
import { chromium } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const it = process.argv[2] || "1";
const out = `screenshots/bocetos/iteracion-${it}`;
mkdirSync(out, { recursive: true });
mkdirSync("bocetos/capturas", { recursive: true });
const b = await chromium.launch();
const casos = (process.argv[3] || "prensa").split(",").flatMap(id => [[1440, 900], [768, 1024], [375, 812]].map(v => [id, ...v]));
await Promise.all(casos.map(async ([id, w, h]) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  const err = [];
  p.on("console", m => { if (m.type() === "error") err.push(m.text()); });
  p.on("response", r => { if (r.status() >= 400) err.push(`${r.status()} ${r.url()}`); });
  await p.goto(`http://localhost:3000/bocetos/${id}/`, { waitUntil: "networkidle" });
  await p.evaluate(async () => { for (const i of document.images) { i.loading = "eager"; await i.decode().catch(() => {}); } await document.fonts.ready; });
  const size = await p.evaluate(() => {
    const fuera = [...document.querySelectorAll("main :is(h1,h2,h3,p,a,li,dd,img,button,select,input)")].filter(e => { const r = e.getBoundingClientRect(); return r.width && !e.closest(".hero-foto,.mosaico,.escena") && (r.right > innerWidth + 1 || r.left < -1); }).map(e => e.tagName + "." + e.className).slice(0, 4);
    return { alto: document.documentElement.scrollHeight, ancho: document.documentElement.scrollWidth, fuera };
  });
  await p.screenshot({ path: `${out}/${id}-${w}.png`, fullPage: true });
  await p.screenshot({ path: `${out}/${id}-${w}-top.png` });
  const axe = w === 768 ? [] : (await new AxeBuilder({ page: p }).analyze()).violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => `${v.id}: ${v.nodes.slice(0, 4).map(n => n.target.join(" ")).join(" | ")}`);
  console.log(id, w, "alto", size.alto, "ancho", size.ancho, size.fuera.length ? "FUERA " + size.fuera : "", err.length ? "ERR " + err : "", axe.length ? "AXE " + axe.join(" ;; ") : "");
  if (w !== 768 && id !== "prensa") { // thumbnail without the black sketch strip
    await p.addStyleTag({ content: ".tira{display:none!important}.cab{position:relative!important}" });
    const shot = (await p.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: w, height: w > 500 ? 1500 : 1700 } })).toString("base64");
    const webp = await p.evaluate(async s => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0); return c.toDataURL("image/webp", 0.82); }, shot);
    writeFileSync(`bocetos/capturas/${id}-${w > 500 ? "pc" : "movil"}.webp`, Buffer.from(webp.split(",")[1], "base64"));
  }
  await ctx.close();
}));
await b.close();
