// Adds the shared «← Volver» button to every example website. Run it after each model arrives:
//   node tools/poner-volver.mjs
// Safe to repeat: models that already have it are left alone.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

const DIR = new URL('../paginas-web/ejemplos/', import.meta.url);
const TAG = '<script src="/paginas-web/js/volver.js" defer></script>';

for (const { name } of readdirSync(DIR, { withFileTypes: true }).filter(d => d.isDirectory())) {
  const file = new URL(`${name}/index.html`, DIR);
  if (!existsSync(file)) continue;
  const html = readFileSync(file, 'utf8');
  if (html.includes('/paginas-web/js/volver.js')) { console.log(`${name}: ya lo tenía`); continue; }
  const at = html.lastIndexOf('</body>');
  if (at < 0) { console.error(`${name}: sin </body>, no se pudo añadir`); process.exitCode = 1; continue; }
  writeFileSync(file, html.slice(0, at) + TAG + (html.includes('\r\n') ? '\r\n' : '\n') + html.slice(at));
  console.log(`${name}: añadido`);
}
