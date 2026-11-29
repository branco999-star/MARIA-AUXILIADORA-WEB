// Renders the square ad (1080x1080 JPG). The price is read from /paginas-web/.
// Usage, with a local server running:  PORT=3000 node tools/anuncio-cuadrado/build.mjs file.jpg
import { chromium } from "@playwright/test";

const BASE = "http://localhost:" + (process.env.PORT || 3000);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1080 } });
await p.goto(BASE + "/paginas-web/");
const price = (await p.locator("#plan-mini .price").textContent()).match(/[0-9]+/)[0];
await p.goto(BASE + "/tools/anuncio-cuadrado/anuncio.html", { waitUntil: "networkidle" });
await p.evaluate(v => { document.getElementById("price").textContent = v; return document.fonts.ready; }, price);
if (await p.evaluate(() => document.querySelector(".foot").getBoundingClientRect().bottom > 1081)) { console.error("The ad does not fit"); process.exitCode = 1; }
await p.screenshot({ path: process.argv[2], type: "jpeg", quality: 92 });
await b.close();
