// Usage: FFMPEG=<path> node bocetos/prensa/limpiar.mjs <portada|movil>
// Removes render grain from the frames left by video.mjs and encodes the final loop:
// still areas use the average of every frame, moving ones (sheet, gear, wheel) get a light denoise.
import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
const n = process.argv[2] || "portada", d = `screenshots/bocetos/cuadros-${n}`, N = readdirSync(d).filter(f => /^\d{4}\.jpg$/.test(f)).length;
// The gear is always treated as moving: its teeth are too small for the difference test
const gear = { portada: "738:288:66:140", movil: "86:856:40:94" }[n];
const ff = (...a) => execFileSync(process.env.FFMPEG || "ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...a]);
const seq = ["-framerate", "24", "-i", `${d}/%04d.jpg`];
ff(...seq, "-vf", `format=gbrp,tmix=frames=${N},select=eq(n\\,${N - 1})`, "-frames:v", "1", `${d}/media.png`);
// Largest blurred difference from the average, over the whole loop -> mask of what moves
ff(...seq, "-loop", "1", "-framerate", "24", "-i", `${d}/media.png`, "-filter_complex",
  `[0]format=gbrp,gblur=5[a];[1]format=gbrp,gblur=5[b];[a][b]blend=all_mode=difference:shortest=1,format=gray,lagfun=decay=1,select=eq(n\\,${N - 1}),lut=y='if(gt(val,9),255,0)',drawbox=${gear}:white:fill,gblur=6,lut=y='clip((val-20)*3,0,255)',gblur=3`, "-frames:v", "1", `${d}/mascara.png`);
const out = `bocetos/prensa/${n}.mp4`;
ff(...seq, "-loop", "1", "-framerate", "24", "-i", `${d}/media.png`, "-loop", "1", "-framerate", "24", "-i", `${d}/mascara.png`, "-filter_complex",
  "[0]format=gbrp,removegrain=2:2:2,nlmeans=s=5:p=5:r=9[m];[1]format=gbrp[q];[2]format=gbrp[k];[q][m][k]maskedmerge,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv", "-frames:v", String(N), "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-an", "-movflags", "+faststart", out);
console.log(out, N, "frames", Math.round(statSync(out).size / 1024) + " KB");
