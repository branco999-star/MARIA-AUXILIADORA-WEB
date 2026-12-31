// Takes the four captures of each example website for its card in /paginas-web/. With a local server running:
//   node tools/capturas-ejemplo.mjs <model> [<model>…]
// Writes paginas-web/assets/img/portafolio/<model>-pc.webp (1000x625), -pc-g.webp (1500x938), -movil.webp (360x779) and -ficha.webp (720x860).
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";

const BASE = `http://localhost:${process.env.PORT || 3000}`;
const OUT = "paginas-web/assets/img/portafolio/";
const HIDE = "[class*=demo-],.fab,.volver-web,#cookies{display:none!important}";
const models = process.argv.slice(2);
if (!models.length) { console.error("Say which models: node tools/capturas-ejemplo.mjs pasteleria gimnasio"); process.exit(1); }

const browser = await chromium.launch();
const enc = await browser.newPage();
const save = async (png, file, w, h) => {
  const b64 = await enc.evaluate(async ({ b64, w, h }) => {
    const i = new Image();
    i.src = "data:image/png;base64," + b64;
    await i.decode();
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), x = c.getContext("2d");
    x.imageSmoothingQuality = "high";
    x.drawImage(i, 0, 0, i.width, i.width * h / w, 0, 0, w, h); // from the top, keeping proportions
    return c.toDataURL("image/webp", 0.8).split(",")[1];
  }, { b64: png.toString("base64"), w, h });
  const data = Buffer.from(b64, "base64");
  writeFileSync(OUT + file, data);
  console.log(file, Math.round(data.length / 1024) + " KB");
};
const shot = async (model, width, height, deviceScaleFactor) => {
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
  await p.clock.setFixedTime(new Date("2027-01-05T18:30:00-05:00")); // a Tuesday evening in Lima: every shop is open
  const r = await p.goto(`${BASE}/paginas-web/ejemplos/${model}/`);
  if (!r.ok()) throw new Error(`${model}: ${r.status()}`);
  await p.addStyleTag({ content: HIDE });
  await p.waitForTimeout(2500); // entrance animations
  const png = await p.screenshot();
  await p.close();
  return png;
};
await Promise.all(models.map(async m => {
  const [pc, cel] = await Promise.all([shot(m, 1280, 800, 1.5), shot(m, 390, 844, 2)]);
  await save(pc, `${m}-pc.webp`, 1000, 625);
  await save(pc, `${m}-pc-g.webp`, 1500, 938);
  await save(cel, `${m}-movil.webp`, 360, 779);
  await save(cel, `${m}-ficha.webp`, 720, 860);
}));
await browser.close();
