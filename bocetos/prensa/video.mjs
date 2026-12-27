// Usage: FFMPEG=<path> node bocetos/prensa/video.mjs <portada|movil> [frames] [samples] [scale]
// Renders one seamless loop (the sheet advances exactly one poster) and encodes bocetos/prensa/<shot>.mp4
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
const DIR = path.dirname(process.argv[1]);
const [n = "portada", cuadros = "192", spp = "110", scale = "0.6"] = process.argv.slice(2);
const t = JSON.parse(readFileSync(path.join(DIR, "tomas.json"), "utf8"))[n];
const tmp = `screenshots/bocetos/cuadros-${n}`; rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
const b = await chromium.launch({ channel: "chromium", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu"] });
const p = await b.newPage(); p.on("pageerror", e => console.log("ERR", e.message));
await p.exposeFunction("guardarCuadro", (k, u) => writeFileSync(`${tmp}/${String(k).padStart(4, "0")}.jpg`, Buffer.from(u.split(",")[1], "base64")));
await p.goto("http://localhost:3000/robots.txt");
await p.setContent(`<base href="http://localhost:3000/bocetos/prensa/"><style>@font-face{font-family:Archivo;src:url(../fonts/archivo.woff2);font-weight:100 900;font-stretch:62% 125%}</style><p style="font:900 20px Archivo">a</p>`);
await p.addScriptTag({ content: readFileSync(path.join(DIR, "motor.js"), "utf8") });
const even = v => Math.round(v * scale / 2) * 2, t0 = Date.now();
p.setDefaultTimeout(0);
await p.evaluate(a => window.renderPrensa(a).then(() => 0), { src: readFileSync(path.join(DIR, "escena.glsl"), "utf8"), ...t, w: even(t.w), h: even(t.h), spp: +spp, cuadros: +cuadros });
await b.close();
const out = path.join(DIR, `${n}.mp4`);
execFileSync(process.env.FFMPEG || "ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-framerate", "24", "-i", `${tmp}/%04d.jpg`, "-vf", "hqdn3d=3:2:4:3", "-c:v", "libx264", "-preset", "slower", "-crf", "25", "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart", out]);
console.log(out, Math.round(statSync(out).size / 1024) + " KB", Math.round((Date.now() - t0) / 1000) + " s");
