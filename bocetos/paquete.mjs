// Usage: node bocetos/paquete.mjs <output.html>
// Packs the four sketches into one self-contained HTML (images, fonts and videos inside) to send by WhatsApp.
import { readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
const MIME = { ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".mp4": "video/mp4", ".svg": "image/svg+xml" };
const uri = f => `data:${MIME[path.extname(f)]};base64,${readFileSync(f).toString("base64")}`;
const OPC = [["prensa", "La máquina"], ["a", "Taller"], ["b", "Tinta"], ["c", "Formas"]];
const SITE = "https://www.imprentamariaauxiliadora.com";

function empaquetar(id) {
  const dir = `bocetos/${id}`;
  let h = readFileSync(`${dir}/index.html`, "utf8").replace(/\r\n/g, "\n");
  h = h.replace(/<aside class="tira"[\s\S]*?<\/aside>/, "").replace(/<link rel="icon"[^>]*>/, "").replace(/ loading="lazy"/g, "");
  let css = [...h.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => readFileSync(path.join(dir, m[1]), "utf8")).join("\n");
  // Keep only the fonts this sketch uses
  const usos = css.replace(/@font-face\{[^}]*\}/g, "");
  css = css.replace(/@font-face\{[^}]*\}/g, f => usos.includes(f.match(/font-family:'([^']+)'/)[1]) ? f : "");
  css = css.replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(${uri("bocetos/" + f)})`);
  h = h.replace(/<link rel="stylesheet"[^>]*>\n?/g, "").replace("</head>", () => `<style>${css}</style></head>`);
  h = h.replace(/<script src="\.\.\/comun\.js"[^>]*><\/script>/, () => `<script>${readFileSync("bocetos/comun.js", "utf8")}</script>`);
  h = h.replace(/\b(src|srcset|data-pc|data-movil)="((?!data:|https?:|#)[^"]+\.(?:webp|png|mp4|svg))"/g, (_, a, f) => `${a}="${uri(path.join(dir, f))}"`);
  // In-page links do not work inside an embedded document: scroll by hand
  h = h.replace("</body>", `<script>document.addEventListener("click",function(e){var a=e.target.closest('a[href^="#"]'),t=a&&document.getElementById(a.getAttribute("href").slice(1));if(t){e.preventDefault();t.scrollIntoView();}});</script></body>`);
  return h.replace(/href="\/(?!\/)/g, `href="${SITE}/`);
}
const esc = s => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const html = `<!doctype html>
<html lang="es-PE"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>4 opciones para la nueva web | Imprenta María Auxiliadora</title>
<style>
*{box-sizing:border-box;margin:0}
html,body{height:100%}
body{display:flex;flex-direction:column;height:100vh;height:100dvh;font:600 16px/1.2 system-ui,sans-serif;background:#0A1A55;color:#fff}
input{position:absolute;opacity:0;pointer-events:none}
nav{display:flex;align-items:stretch;justify-content:center;gap:6px;padding:8px}
nav p{align-self:center;margin-right:14px}
label{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:54px;padding:4px 18px;border-radius:8px;cursor:pointer;background:rgba(255,255,255,.12)}
label:hover{background:rgba(255,255,255,.24)}
label b{font-size:20px}label span{font-size:14px}
main{flex:1;position:relative;background:#fff}
iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:none}
${OPC.map((_, i) => `#o${i + 1}:checked~main iframe:nth-of-type(${i + 1})`).join(",")}{display:block}
${OPC.map((_, i) => `#o${i + 1}:checked~nav label[for=o${i + 1}]`).join(",")}{background:#FFC72C;color:#0A1A55}
${OPC.map((_, i) => `#o${i + 1}:focus-visible~nav label[for=o${i + 1}]`).join(",")}{outline:3px solid #fff;outline-offset:-5px}
@media (max-width:640px){nav p{display:none}label{flex:1;padding:4px 2px}}
</style></head><body>
${OPC.map(([, n], i) => `<input type="radio" name="o" id="o${i + 1}" aria-label="Opción ${i + 1}: ${n}"${i ? "" : " checked"}>`).join("\n")}
<nav aria-label="Opciones"><p>¿Cuál te gusta más?</p>${OPC.map(([, n], i) => `<label for="o${i + 1}"><b>${i + 1}</b><span>${n}</span></label>`).join("")}</nav>
<main>${OPC.map(([id, n], i) => `<iframe title="Opción ${i + 1}: ${n}" srcdoc="${esc(empaquetar(id))}"></iframe>`).join("\n")}</main>
</body></html>`;
writeFileSync(process.argv[2], html);
console.log(process.argv[2], (statSync(process.argv[2]).size / 1048576).toFixed(1) + " MB");
