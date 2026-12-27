// Usage: FFMPEG=<path> node bocetos/prensa/movimiento.mjs <output.mp4>   (needs `npm run serve`)
// Phone-sized video of the first screen with the press running, to send by WhatsApp.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, statSync } from "node:fs";
const d = "screenshots/bocetos/movimiento", N = 144, T = 4; rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true });
const b = await chromium.launch({ channel: "chromium" });
await Promise.all(Array.from({ length: T }, async (_, t) => {
  const p = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
  await p.goto("http://localhost:3000/bocetos/prensa/", { waitUntil: "load" });
  await p.addStyleTag({ content: ".pausa,.vale{display:none!important}.escena video{opacity:1!important;transition:none!important}" });
  await p.waitForFunction(() => document.querySelector(".escena video").readyState >= 3);
  await p.evaluate(async () => { document.querySelector(".escena video").pause(); await document.fonts.ready; });
  for (let k = t; k < N; k += T) {
    await p.evaluate(s => new Promise(ok => { const v = document.querySelector(".escena video"); v.onseeked = () => requestAnimationFrame(() => requestAnimationFrame(ok)); v.currentTime = s; }), (k + .5) / 24);
    await p.screenshot({ path: `${d}/${String(k).padStart(4, "0")}.jpg`, type: "jpeg", quality: 94 });
  }
}));
await b.close();
execFileSync(process.env.FFMPEG || "ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-stream_loop", "1", "-framerate", "24", "-i", `${d}/%04d.jpg`, "-vf", "scale=720:1440:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv", "-c:v", "libx264", "-profile:v", "high", "-crf", "20", "-an", "-movflags", "+faststart", process.argv[2]]);
console.log("video", (statSync(process.argv[2]).size / 1048576).toFixed(1) + " MB");
