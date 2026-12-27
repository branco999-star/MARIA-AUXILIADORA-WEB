// Usage: node bocetos/prensa/render.mjs <shot|all> [samples] [scale]   (needs `npm run serve`)
// Path-traces the press scene (escena.glsl) on the GPU and writes WebP images to bocetos/prensa/.
// The sheet and the flyers are drawn here on a canvas with the shop's own logo and colours.
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
const DIR = path.dirname(process.argv[1]);
const TOMAS = JSON.parse(readFileSync(path.join(DIR, "tomas.json"), "utf8"));
const [which = "all", spp = "300", scale = "1"] = process.argv.slice(2);
const test = +scale < 1;
const b = await chromium.launch({ channel: "chromium", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu", "--enable-gpu"] });
const p = await b.newPage();
p.on("console", m => console.log(m.text())); p.on("pageerror", e => console.log("ERR", e.message));
await p.goto("http://localhost:3000/robots.txt");
await p.setContent(`<base href="http://localhost:3000/bocetos/prensa/"><style>@font-face{font-family:Archivo;src:url(../fonts/archivo.woff2);font-weight:100 900;font-stretch:62% 125%}</style><p style="font:900 20px Archivo">a</p>`);
await p.addScriptTag({ content: readFileSync(path.join(DIR, "motor.js"), "utf8") });
const src = readFileSync(path.join(DIR, "escena.glsl"), "utf8");
for (const n of which === "all" ? Object.keys(TOMAS) : [which]) {
  const t = TOMAS[n], t0 = Date.now();
  const url = await p.evaluate(a => window.renderPrensa(a), { src, ...t, w: Math.round(t.w * scale), h: Math.round(t.h * scale), spp: +spp, png: test });
  const out = test ? `screenshots/bocetos/prensa-${n}.png` : path.join(DIR, `${n}.webp`);
  mkdirSync(path.dirname(out), { recursive: true });
  const buf = Buffer.from(url.split(",")[1], "base64"); writeFileSync(out, buf);
  console.log(out, Math.round(buf.length / 1024) + " KB", ((Date.now() - t0) / 1000).toFixed(1) + " s");
}
await b.close();
