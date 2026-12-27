// Usage: node bocetos/pdf.mjs <output.pdf>   (needs `npm run serve`)
// One phone-sized PDF with the four sketches: WhatsApp opens it on any phone.
import { chromium } from "@playwright/test";
import { statSync } from "node:fs";
const OPC = [["prensa", "La máquina"], ["a", "Taller"], ["b", "Tinta"], ["c", "Formas"]], W = 390, MAX = 860;
const b = await chromium.launch();
const res = await Promise.all(OPC.map(async ([id]) => {
  const p = await b.newPage({ viewport: { width: W, height: 812 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await p.goto(`http://localhost:3000/bocetos/${id}/`, { waitUntil: "networkidle" });
  await p.addStyleTag({ content: ".tira,.pausa{display:none!important}" });
  const { alto, cortes } = await p.evaluate(async MAX => {
    for (const i of document.images) { i.loading = "eager"; await i.decode().catch(() => {}); } await document.fonts.ready;
    // Never cut through a text, picture, card or form
    const no = [...document.querySelectorAll("header,footer,h1,h2,h3,p,li,dl>div,img,svg,label,form,.btn")].filter(e => !e.closest(".escena")).map(e => [e.getBoundingClientRect(), e.tagName === "H2" ? 170 : 0]).filter(([r]) => r.height && r.height < 640).map(([r, extra]) => [r.top + scrollY - (extra ? 28 : 0), r.bottom + scrollY + extra]);
    const alto = document.documentElement.scrollHeight, cortes = [0];
    while (alto - cortes.at(-1) > MAX) { const y0 = cortes.at(-1); let y = y0 + MAX; while (y > y0 + 260 && no.some(([a, z]) => a < y - 1 && z > y + 1)) y--; cortes.push(y > y0 + 260 ? Math.floor(y) : y0 + MAX); }
    return { alto, cortes: [...cortes, alto] };
  }, MAX);
  const pag = [];
  for (let i = 0; i < cortes.length - 1; i++) { const h = cortes[i + 1] - cortes[i]; pag.push({ h, src: (await p.screenshot({ fullPage: true, type: "jpeg", quality: 88, clip: { x: 0, y: cortes[i], width: W, height: h } })).toString("base64") }); }
  await p.close(); return pag;
}));
const F = 40; let css = "", cuerpo = "";
res.forEach((pag, o) => pag.forEach((g, i) => { const n = `o${o}p${i}`; css += `@page ${n}{size:${W}px ${g.h + F}px;margin:0}.${n}{page:${n};height:${g.h + F}px}`;
  cuerpo += `<section class="${n}"${i ? "" : ` id="op${o + 1}"`}><p class="faja"><b>Opción ${o + 1}: ${OPC[o][1]}</b><span>${i + 1} de ${pag.length}</span></p><img src="data:image/jpeg;base64,${g.src}" style="height:${g.h}px"></section>`; }));
const p = await b.newPage();
await p.setContent(`<!doctype html><html lang="es-PE"><title>4 opciones para la nueva web</title><style>*{box-sizing:border-box;margin:0}body{font-family:system-ui,sans-serif;-webkit-print-color-adjust:exact}
@page ini{size:${W}px 844px;margin:0}.ini{page:ini;height:844px;background:#0A1A55;color:#fff;padding:34px 22px}.ini h1{font-size:29px;line-height:1.1}.ini>p{margin:10px 0 20px;font-size:17px;line-height:1.4}
.ini div{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ini a{color:#0A1A55;background:#FFC72C;text-decoration:none;border-radius:10px;overflow:hidden;font-weight:700;font-size:17px;text-align:center}.ini a img{display:block;width:100%;height:268px;object-fit:cover;object-position:left top}.ini a span{display:block;padding:9px 4px}
section{break-after:page;overflow:hidden}section:last-child{break-after:auto}.faja{height:${F}px;padding:0 16px;display:flex;align-items:center;justify-content:space-between;background:#FFC72C;color:#0A1A55;font-size:16px}section>img{display:block;width:${W}px}${css}</style>
<section class="ini"><h1>4 opciones para la nueva página web</h1><p>Baja para verlas una por una, o toca la que quieras ver.</p><div>${res.map((g, o) => `<a href="#op${o + 1}"><img src="data:image/jpeg;base64,${g[0].src}"><span>${o + 1}. ${OPC[o][1]}</span></a>`).join("")}</div></section>${cuerpo}</html>`, { waitUntil: "load" });
await p.pdf({ path: process.argv[2], preferCSSPageSize: true, printBackground: true });
console.log("pages", 1 + res.flat().length, res.map(g => g.map(x => x.h).join("/")).join(" | "), (statSync(process.argv[2]).size / 1048576).toFixed(1) + " MB");
await b.close();
