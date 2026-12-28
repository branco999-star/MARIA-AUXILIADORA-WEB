// Soft blur for clients' phone numbers in product photos and videos: it follows the slant of the text and
// keeps the colours around it. Raw frames go through ffmpeg; no extra packages are needed.
import { spawnSync } from "child_process";
const run = (args, input) => { const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...args], { input, maxBuffer: 1 << 30 }); if (r.status) throw new Error(String(r.stderr)); return r.stdout; };

// Three box passes that only read pixels inside the mask, so no colour leaks in from outside
function soften(px, w, h, mask, R) {
  const at = []; for (let i = 0; i < w * h; i++) if (mask[i]) at.push(i);
  let src = Float32Array.from(px);
  for (let pass = 0; pass < 3; pass++) {
    const out = src.slice();
    for (const i of at) {
      const x = i % w, y = (i - x) / w; let n = 0, r = 0, g = 0, b = 0;
      for (let v = Math.max(0, y - R); v <= Math.min(h - 1, y + R); v++) for (let u = Math.max(0, x - R); u <= Math.min(w - 1, x + R); u++) { const j = v * w + u; if (!mask[j]) continue; n++; r += src[j * 3]; g += src[j * 3 + 1]; b += src[j * 3 + 2]; }
      out[i * 3] = r / n; out[i * 3 + 1] = g / n; out[i * 3 + 2] = b / n;
    }
    src = out;
  }
  for (const i of at) for (let k = 0; k < 3; k++) px[i * 3 + k] = src[i * 3 + k];
}

// The numbers on the mugs sit on a red band that moves with them, so the band is found in every frame
function bandMask(px, w, h) {
  const closed = new Uint8Array(w * h), GAP = 17;
  for (let y = 0; y < h; y++) for (let x = 0, last = -99; x < w; x++) {
    const i = y * w + x, r = px[i * 3];
    if (!(r > 105 && r > px[i * 3 + 1] * 2.3 && r > px[i * 3 + 2] * 2)) continue;
    // Gaps left by the digits, which are light; a dark or blue gap is the background between the mugs
    if (x - last <= GAP) { let light = true; for (let k = last + 1; k < x; k++) { const j = (y * w + k) * 3; if (Math.max(px[j], px[j + 1]) < 80) light = false; } if (light) for (let k = last + 1; k < x; k++) closed[y * w + k] = 1; }
    closed[i] = 1; last = x;
  }
  const seen = new Uint8Array(w * h), comps = [];
  for (let s = 0; s < w * h; s++) {
    if (!closed[s] || seen[s]) continue;
    const stack = [s], c = { n: 0, x0: w, x1: 0, low: 0, top: new Int16Array(w).fill(999), bot: new Int16Array(w).fill(-1) }; seen[s] = 1;
    while (stack.length) {
      const p = stack.pop(), x = p % w, y = (p - x) / w;
      c.n++; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.low = Math.max(c.low, y); c.top[x] = Math.min(c.top[x], y); c.bot[x] = Math.max(c.bot[x], y);
      for (const q of [x > 0 && p - 1, x < w - 1 && p + 1, y > 0 && p - w, y < h - 1 && p + w]) if (q !== false && closed[q] && !seen[q]) { seen[q] = 1; stack.push(q); }
    }
    if (c.n > 40 && c.x1 - c.x0 > 14) comps.push(c);
  }
  const mask = new Uint8Array(w * h), mid = c => { const m = (c.x0 + c.x1) >> 1; return (c.top[m] + c.bot[m]) / 2; };
  for (const c of comps) {
    const cut = c.low >= h - 4; // the band runs out of the picture: cover down to the edge
    // The band is the lowest red area of each mug; the red letters of the logo are above it
    if (comps.some(o => o !== c && mid(o) > mid(c) + 8 && Math.min(o.x1, c.x1) - Math.max(o.x0, c.x0) > .25 * (c.x1 - c.x0))) continue;
    if (!cut && (c.n < 260 || c.x1 - c.x0 < 22 || c.low - Math.min(...c.top) > .32 * h || (c.x1 - c.x0) < 2 * (c.low - Math.min(...c.top)) && c.x1 < w - 4)) continue;
    for (let x = c.x0; x <= c.x1; x++) for (let y = c.top[x]; y <= (cut ? h - 1 : c.bot[x]); y++) mask[y * w + x] = 1;
  }
  return mask;
}

export function softenBandVideo(src, dest, w, h, fps = 24) {
  const raw = run(["-i", src, "-vf", `scale=${w}:${h},fps=${fps}`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]), size = w * h * 3;
  for (let o = 0; o + size <= raw.length; o += size) { const f = raw.subarray(o, o + size); soften(f, w, h, bandMask(f, w, h), 6); }
  run(["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${w}x${h}`, "-r", String(fps), "-i", "-", "-i", src, "-map", "0:v", "-map", "1:a?",
    "-c:v", "libx264", "-crf", "12", "-pix_fmt", "yuv420p", "-c:a", "copy", "-shortest", dest], raw);
}

// quads: four corners [x, y] around each number, in pixels of the original photo
export function softenPhoto(src, dest, w, h, quads, R) {
  const px = run(["-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]), mask = new Uint8Array(w * h);
  for (const q of quads) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    if (q.every(([ax, ay], i) => { const [bx, by] = q[(i + 1) % 4]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0; })) mask[y * w + x] = 1;
  soften(px, w, h, mask, R);
  run(["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${w}x${h}`, "-i", "-", "-frames:v", "1", dest], px);
}
