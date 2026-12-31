// @ts-check
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;

const WA_NUMBER = "51999759353";
const MOBILE = { width: 375, height: 800 };

// Scroll through the page so lazy images load and reveal animations run
async function scrollAll(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise(r => setTimeout(r, 40));
    }
    window.scrollTo(0, 0);
  });
}

test("loads with title, description, lang, viewport, favicon and Open Graph", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/María Auxiliadora/);
  await expect(page.locator("html")).toHaveAttribute("lang", /^es/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Chosica/);
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute("content", /width=device-width/);
  await expect(page.locator('link[rel="icon"]')).toHaveCount(1);
  for (const p of ["og:title", "og:description", "og:image", "og:type", "og:locale"]) {
    await expect(page.locator(`meta[property="${p}"]`)).toHaveCount(1);
  }
});

test("no console errors and no failed resources", async ({ page }) => {
  const errors = [];
  const failed = [];
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", e => errors.push(e.message));
  page.on("response", r => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
  page.on("requestfailed", r => failed.push(`failed ${r.url()}`));
  await page.goto("/");
  await scrollAll(page);
  await page.waitForLoadState("networkidle");
  // Local files referenced from the head must exist too
  for (const href of ["assets/img/og.jpg", "assets/img/apple-touch-icon.png", "assets/img/logo.webp", "assets/img/favicon.png"]) {
    const r = await page.request.get("/" + href);
    if (!r.ok()) failed.push(`${r.status()} ${href}`);
  }
  expect(errors).toEqual([]);
  expect(failed).toEqual([]);
});

test("no horizontal scroll at 375px", async ({ page }) => {
  await page.setViewportSize(MOBILE);
  await page.goto("/");
  await scrollAll(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("mobile menu opens, closes and its links navigate", async ({ page }) => {
  await page.setViewportSize(MOBILE);
  await page.goto("/");
  const burger = page.locator("#burger");
  const menu = page.locator("#menu");
  await expect(burger).toBeVisible();
  await expect(menu).toBeHidden();
  await burger.click();
  await expect(menu).toBeVisible();
  await expect(burger).toHaveAttribute("aria-expanded", "true");
  await menu.getByRole("link", { name: "Contacto" }).click();
  await expect(menu).toBeHidden();
  await expect(burger).toHaveAttribute("aria-expanded", "false");
  await expect(page).toHaveURL(/#contacto$/);
});

test("every internal link points to an existing section", async ({ page }) => {
  await page.goto("/");
  const hrefs = await page.$$eval('a[href^="#"]:not([href="#"])', as => [...new Set(as.map(a => a.getAttribute("href")))]);
  expect(hrefs.length).toBeGreaterThan(5);
  for (const href of hrefs) {
    await expect(page.locator(href), href).toHaveCount(1);
  }
});

test("all main sections exist", async ({ page }) => {
  await page.goto("/");
  for (const id of ["inicio", "catalogo-de-webs", "productos", "servicios", "tienda", "pedir", "tu-negocio-en-internet", "contacto"]) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
});

test("WhatsApp calls to action point to the business number", async ({ page }) => {
  await page.goto("/");
  const heroCta = page.locator(".hero a.btn");
  await expect(heroCta).toBeVisible();
  await expect(heroCta).toHaveAttribute("href", new RegExp(`wa\\.me/${WA_NUMBER}`));
  const waLinks = await page.$$eval('a[href*="wa.me"]', as => as.map(a => a.href));
  for (const href of waLinks) expect(href).toContain(WA_NUMBER);
});

test("contact data is visible", async ({ page }) => {
  await page.goto("/");
  const contact = page.locator("#contacto");
  await contact.scrollIntoViewIfNeeded();
  for (const text of ["Av. 28 de Julio 422", "999 759 353", "992 262 028", "mayorgrafsac@gmail.com", "Lunes a sábado", "Yape", "Plin", "BCP", "BBVA", "Tunki", "efectivo"]) {
    await expect(contact.getByText(text, { exact: false }).first()).toBeVisible();
  }
  await expect(page.locator('a[href="tel:+51992262028"]').first()).toBeVisible();
  await expect(page.locator('a[href="mailto:mayorgrafsac@gmail.com"]').first()).toBeVisible();
  await expect(page.locator("footer")).toContainText("RUC 20554569847");
});

test("footer links to the Instagram profile in a new tab", async ({ page }) => {
  await page.goto("/");
  const ig = page.locator('footer a[href="https://www.instagram.com/imprentamariaauxiliadora/"]');
  await expect(ig).toHaveCount(1);
  await expect(ig).toHaveAttribute("target", "_blank");
  await expect(ig).toHaveAttribute("rel", /noopener/);
  await expect(ig).toContainText("Instagram");
  const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
  expect(ld.sameAs).toContain("https://www.instagram.com/imprentamariaauxiliadora/");
});

test("footer links to the Facebook page in a new tab", async ({ page }) => {
  await page.goto("/");
  const fb = page.locator('footer a[href="https://www.facebook.com/imprentamariaauxiliadora/"]');
  await expect(fb).toHaveCount(1);
  await expect(fb).toHaveAttribute("target", "_blank");
  await expect(fb).toHaveAttribute("rel", /noopener/);
  await expect(fb).toContainText("Facebook");
  const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
  expect(ld.sameAs).toContain("https://www.facebook.com/imprentamariaauxiliadora/");
});

test("footer links to the TikTok profile in a new tab", async ({ page }) => {
  await page.goto("/");
  const tt = page.locator('footer a[href="https://www.tiktok.com/@imprentamariaaux.peru"]');
  await expect(tt).toHaveCount(1);
  await expect(tt).toHaveAttribute("target", "_blank");
  await expect(tt).toHaveAttribute("rel", /noopener/);
  await expect(tt).toContainText("TikTok");
  const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
  expect(ld.sameAs).toContain("https://www.tiktok.com/@imprentamariaaux.peru");
});

test("footer states more than 50 years in business", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("footer")).toContainText("Más de 50 años imprimiendo");
  await expect(page.locator("body")).not.toContainText("década");
});

test("quote form opens WhatsApp with the filled-in message, with or without an amount", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("form")).toHaveCount(1);
  await expect(page.locator(".cotizador")).toContainText(/10\s% de descuento por pedir desde la web/);
  await page.evaluate(() => { window.__opened = []; window.open = u => { window.__opened.push(u); return null; }; });
  // Nothing is chosen beforehand, and without a product nothing is sent
  await expect(page.locator("#f-servicio")).toHaveValue("");
  await page.getByRole("button", { name: "Enviar por WhatsApp" }).click();
  expect(await page.evaluate(() => window.__opened.length)).toBe(0);
  await page.selectOption("#f-servicio", "Bolsas kraft");
  await page.getByRole("button", { name: "Enviar por WhatsApp" }).click();
  await page.fill("#f-cant", "1 millar");
  await page.getByRole("button", { name: "Enviar por WhatsApp" }).click();
  const opened = await page.evaluate(() => window.__opened);
  for (const u of opened) expect(u).toContain(`wa.me/${WA_NUMBER}`);
  expect(opened.map(u => decodeURIComponent(u.split("text=")[1]))).toEqual([
    "Hola, vi su página web y quiero cotizar: Bolsas kraft. Quisiera el 10 % de descuento por pedir desde la web.",
    "Hola, vi su página web y quiero cotizar: Bolsas kraft. Cantidad: 1 millar. Quisiera el 10 % de descuento por pedir desde la web.",
  ]);
});

test("one h1 and no skipped heading levels", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveCount(1);
  const levels = await page.$$eval("h1,h2,h3,h4,h5,h6", hs => hs.map(h => Number(h.tagName[1])));
  for (let i = 1; i < levels.length; i++) {
    expect(levels[i] - levels[i - 1], `heading #${i}`).toBeLessThanOrEqual(1);
  }
});

test("semantic landmarks exist", async ({ page }) => {
  await page.goto("/");
  for (const sel of ["header", "nav", "main", "footer"]) await expect(page.locator(sel).first()).toBeAttached();
  await expect(page.locator("main")).toHaveCount(1);
});

test("images have alt, size attributes, WebP and lazy loading below the fold", async ({ page }) => {
  await page.goto("/");
  const imgs = await page.$$eval("header img, main img, footer img", els => els.map(i => ({
    src: i.getAttribute("src"), alt: i.getAttribute("alt"), w: i.getAttribute("width"), h: i.getAttribute("height"), lazy: i.getAttribute("loading"),
  })));
  expect(imgs.length).toBe(49);
  for (const i of imgs) {
    expect(i.alt, i.src).not.toBeNull();
    expect(i.w && i.h, i.src).toBeTruthy();
    expect(i.src).toMatch(/\.webp$/);
  }
  const eager = imgs.filter(i => i.lazy !== "lazy").map(i => i.src);
  expect(eager).toEqual(["assets/img/logo.webp", "assets/img/portada-prensa.webp"]);
});

test("initial page weight is under 1.5 MB, not counting videos", async ({ page }) => {
  let bytes = 0;
  page.on("response", async r => {
    // The press video starts after the page has loaded and has its own limit below
    if (/\.mp4$/.test(r.url())) return;
    try { bytes += (await r.body()).length; } catch { /* redirects have no body */ }
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(bytes).toBeLessThan(1.5 * 1024 * 1024);
  for (const [file, mb] of [["portada-prensa.mp4", 1.1], ["portada-prensa-movil.mp4", 0.6]]) expect((await (await page.request.get("/assets/video/" + file)).body()).length, file).toBeLessThan(mb * 1024 * 1024);
});

test("touch targets are at least 44x44 px on mobile", async ({ page }) => {
  await page.setViewportSize(MOBILE);
  await page.goto("/");
  const small = await page.$$eval("#burger, #themeToggle, .btn, .enlace, .fab, .cotizador input, .cotizador select, .rejilla li, .lista button, summary, .datos a, .pie a", els =>
    els.filter(e => e.offsetParent !== null || e.classList.contains("fab"))
      .map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 30), w: r.width, h: r.height }; })
      .filter(r => r.w < 44 || r.h < 44));
  expect(small).toEqual([]);
});

test("reduced motion: the press stays still and its video is not downloaded", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  const videos = [];
  page.on("request", r => { if (/\.mp4/.test(r.url())) videos.push(r.url()); });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(videos).toEqual([]);
  await expect(page.locator("#heroPause")).toBeHidden();
  await expect(page.locator(".escena img")).toBeVisible();
  await context.close();
});

for (const colorScheme of ["light", "dark"]) for (const viewport of [MOBILE, { width: 1440, height: 900 }]) {
  test(`accessibility: no serious or critical axe violations at ${viewport.width}px (${colorScheme})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme });
    await page.goto("/");
    await scrollAll(page);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const bad = results.violations
      .filter(v => v.impact === "serious" || v.impact === "critical")
      .map(v => `${v.id} (${v.impact}): ${v.nodes.slice(0, 6).map(n => n.target.join(" ")).join(" | ")}`);
    expect(bad).toEqual([]);
  });
}

test("dark mode follows the system preference", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe("rgb(11, 16, 35)");
  await expect(page.locator("#themeToggle")).toHaveAttribute("aria-pressed", "true");
});

test("theme toggle switches theme and remembers the choice", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  const toggle = page.locator("#themeToggle");
  await expect(html).toHaveAttribute("data-theme", "light");
  await toggle.click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(toggle).toHaveAttribute("aria-label", "Activar modo claro");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#0B1023");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await toggle.click();
  await expect(html).toHaveAttribute("data-theme", "light");
});

test("theme toggle is reachable on mobile", async ({ page }) => {
  await page.setViewportSize(MOBILE);
  await page.goto("/");
  await expect(page.locator("#themeToggle")).toBeVisible();
  await expect(page.locator("#burger")).toBeVisible();
});

test("Archivo and Figtree fonts are self-hosted and no third-party font requests are made", async ({ page }) => {
  const external = [];
  page.on("request", r => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) external.push(r.url()); });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() => ["Archivo", "Figtree"].every(n => [...document.fonts].some(f => f.family.replace(/"/g, "") === n && f.status === "loaded")));
  expect(loaded).toBe(true);
  expect(external).toEqual([]);
});

test("footer legal line uses the full width", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const lines = await page.$eval(".f-bottom", p => Math.round((p.getBoundingClientRect().height - parseFloat(getComputedStyle(p).paddingTop)) / parseFloat(getComputedStyle(p).lineHeight)));
  expect(lines).toBe(1);
});

test("Google Maps links and embedded map point to the store", async ({ page }) => {
  await page.goto("/");
  const hrefs = await page.$$eval('a[href*="maps.app.goo.gl"]', as => as.map(a => a.href));
  expect(hrefs).toEqual(Array(3).fill("https://maps.app.goo.gl/oevsQRWjF39uYiZ79"));
  const map = page.locator(".mapa-embed iframe");
  await expect(map).toHaveAttribute("loading", "lazy");
  await expect(map).toHaveAttribute("title", /Imprenta María Auxiliadora/);
  expect(decodeURIComponent(await map.getAttribute("src"))).toContain("Imprenta+\"Maria+Auxiliadora\",+Prol.+28+de+Julio,+Lurigancho-Chosica+15468");
});

// Open the gallery of a service from the full list
async function openService(page, id) {
  const more = page.locator("#verTodos");
  if (await more.getAttribute("aria-expanded") === "false") await more.click();
  const card = page.locator(`#servicios [data-gal="${id}"]`);
  await card.click();
  return card;
}

test.describe("category galleries", () => {
  const CATS = ["tazas-personalizadas", "bolsas-kraft", "cajas-con-tu-logo", "cirios-velas-y-velones", "llaveros-y-souvenirs", "invitaciones", "cuadros-de-promocion", "diseno-grafico",
    "impresiones-y-copias", "diagramacion", "sellos", "serigrafia", "enmicados", "empastados", "corte-y-anillado", "tarjetas-y-volantes",
    "placas-de-reconocimiento", "copas-personalizadas", "imagenes-de-santos", "sobres-y-folders", "agendas", "libros-contables",
    "cintas-de-embalaje-y-film", "escaneos", "tipeos", "creacion-de-paginas-web", "videos-promocionales", "diplomas"];

  test("a single products section: the 11 most requested on sight and the 29 services behind one button", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".rejilla li")).toHaveCount(11);
    const list = page.locator("#servicios"), more = page.locator("#verTodos");
    await expect(list).toBeHidden();
    await expect(more).toHaveText("Ver los 29 servicios");
    await more.click();
    await expect(list).toBeVisible();
    await expect(more).toHaveAttribute("aria-expanded", "true");
    expect(await page.$$eval("#servicios button", bs => bs.map(b => b.dataset.gal))).toEqual(CATS);
    // Polo shirts have no photos yet: that card asks on WhatsApp instead
    await expect(list.locator("li")).toHaveCount(29);
    await expect(list.locator("a")).toHaveCount(1);
    await expect(list.locator("a")).toContainText("Polos estampados");
    await expect(list.locator("a")).toHaveAttribute("href", new RegExp(WA_NUMBER + ".*polos"));
    await expect(list).toContainText(/Desde S\/\s4\.80/);
    for (const o of ["Tazas personalizadas", "Polos estampados"]) await expect(page.locator("#f-servicio option", { hasText: o })).toHaveCount(1);
    // The big cards only use galleries that exist
    for (const ids of await page.$$eval(".rejilla button", bs => bs.map(b => b.dataset.gal))) for (const id of ids.split(" ")) expect(CATS).toContain(id);
    await more.click();
    await expect(list).toBeHidden();
    for (const gone of [".promo", ".cuadro", ".svc-card", ".cards"]) await expect(page.locator(gone)).toHaveCount(0);
  });

  test("tapping anywhere on a product opens its photos, not WhatsApp, with a quote button inside", async ({ page }) => {
    for (const viewport of [MOBILE, { width: 1440, height: 900 }]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      for (let i = 0; i < 11; i++) {
        const li = page.locator(".rejilla li").nth(i);
        const title = await li.locator("button").textContent();
        await li.scrollIntoViewIfNeeded();
        const box = await li.boundingBox();
        await li.click({ position: { x: box.width / 2, y: 30 } });
        await expect(page.locator("#galTitle")).toHaveText(title);
        await expect(page.locator("#galWa")).toHaveAttribute("href", new RegExp(WA_NUMBER + ".*" + encodeURIComponent(title)));
        await expect(page.locator("#galBody .gal-thumb").first()).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(li.locator("button")).toBeFocused();
      }
    }
  });

  test("a joint product shows both galleries: glasses and plaques", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Copas y placas" }).click();
    await expect(page.locator("#galBody .gal-thumb")).toHaveCount(12);
    await page.locator("#galBody .gal-thumb").first().click();
    await expect(page.locator("#galCaption")).toContainText("1 de 12");
  });

  test("the promotion posters and the 16 graduation frames live inside their product", async ({ page }) => {
    const data = await (await page.request.get("/assets/galeria/galeria.json")).json();
    const all = data.flatMap(c => c.items.map(i => ({ ...i, cat: c.id })));
    expect(all.filter(i => i.group === "Promociones").length + ["cirios-velas-y-velones.webp"].length).toBeGreaterThanOrEqual(19);
    // Posters with old calendars stay out
    expect(all.filter(i => /almanaques-publicitarios|gran-campana/.test(i.src))).toEqual([]);
    await page.goto("/");
    await openService(page, "cuadros-de-promocion");
    await expect(page.locator("#galBody")).toContainText("Graduación 2027");
    await expect(page.locator("#galBody .gal-group h3")).toHaveText(["Graduación 2027", "Línea Elegancia y Brillante, 50.5 x 65.5 cm (10)", "Súper Biomadera 3D, 58.5 x 45.5 cm (4)", "Biomadera, 33 x 45 cm (2)", /Catálogo de cuadros/]);
    await page.locator("#galBody .gal-thumb").first().click();
    await expect(page.locator("#galCaption")).toContainText("Piedra Sinterizada Rosada");
  });

  test("old links to #servicios, #promociones and #cuadros open the full list", async ({ page }) => {
    for (const h of ["servicios", "promociones", "cuadros"]) {
      await page.goto("/paginas-web/");
      await page.goto("/#" + h);
      await expect(page.locator("#servicios")).toBeVisible();
      await expect(page.locator("#servicios")).toBeInViewport();
    }
  });

  test("the new services open their own photo galleries", async ({ page }) => {
    await page.goto("/");
    for (const [id, n] of [["tazas-personalizadas", 2], ["sellos", 8], ["serigrafia", 3], ["corte-y-anillado", 2], ["empastados", 1], ["tarjetas-y-volantes", 2], ["placas-de-reconocimiento", 9], ["sobres-y-folders", 4], ["diplomas", 14], ["copas-personalizadas", 3]]) {
      await openService(page, id);
      await expect(page.locator("#gal")).toBeVisible();
      await expect(page.locator("#gal img")).toHaveCount(n);
      await page.keyboard.press("Escape");
      await expect(page.locator("#gal")).toBeHidden();
    }
  });

  test("the videos service groups its 7 best videos by kind, plays them and can be asked for in the form", async ({ page }) => {
    await page.goto("/");
    await openService(page, "videos-promocionales");
    await expect(page.locator("#gal")).toBeVisible();
    await expect(page.locator("#galBody .gal-thumb")).toHaveCount(7);
    // Only confirmed prices; the video made from a flyer has none until the shop approves it
    await expect(page.locator("#galBody .gal-group h3")).toHaveText(["Publicidad para tu negocio, desde S/ 60 (3)", "Vídeo a partir de tu volante (1)", "Volante animado, S/ 35 más con tus 1,000 volantes (2)", "Graduación y promoción, S/ 85 (1)"]);
    await expect(page.locator("#galBody .gal-thumb").last()).toHaveAttribute("aria-label", /de película/);
    await page.locator("#galBody .gal-thumb").first().click();
    const v = page.locator("#galMedia video");
    await expect(v).toBeVisible();
    await expect.poll(() => v.evaluate(e => e.readyState)).toBeGreaterThan(0);
    expect(decodeURIComponent(await page.locator("#gvWa").getAttribute("href"))).toContain("Publicidad de una hamburguesería de ejemplo (Vídeo Completo)");
    await page.keyboard.press("Escape");
    await expect(page.locator("#f-servicio option", { hasText: "Vídeo promocional" })).toHaveCount(1);
  });

  test("each service card counts the photos and videos its gallery really has", async ({ page }) => {
    await page.goto("/");
    const data = await (await page.request.get("/assets/galeria/galeria.json")).json();
    for (const c of data) {
      const p = c.items.filter(i => i.type === "image").length, v = c.items.filter(i => i.type === "video").length;
      const parts = [];
      if (p) parts.push(p + (p > 1 ? " fotos" : " foto"));
      if (v) parts.push(v + (v > 1 ? " vídeos" : " vídeo"));
      if (c.items.some(i => i.type === "page")) continue; // PDF catalogs (pages) describe themselves differently
      await expect(page.locator(`#servicios [data-gal="${c.id}"] small`), c.id).toHaveText(parts.join(" · "));
    }
  });

  test("every gallery file listed in galeria.json exists", async ({ page }) => {
    const res = await page.request.get("/assets/galeria/galeria.json");
    expect(res.ok()).toBe(true);
    const data = await res.json();
    expect(data.map(c => c.id)).toEqual(CATS);
    const missing = [];
    for (const c of data) {
      expect(c.items.length, c.id).toBeGreaterThan(0);
      for (const it of c.items) {
        for (const f of [it.src, it.thumb, it.poster].filter(Boolean)) {
          const r = await page.request.head("/" + f);
          if (!r.ok()) missing.push(f);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  test("opening a category shows its photos and videos, and the viewer works with the keyboard", async ({ page }) => {
    await page.goto("/");
    const opener = await openService(page, "bolsas-kraft");
    const gal = page.locator("#gal");
    await expect(gal).toBeVisible();
    await expect(page.locator("#galTitle")).toHaveText("Bolsas kraft");
    await expect(page.locator("#galClose")).toBeFocused();
    await expect(page.locator("#galWa")).toHaveAttribute("href", /wa\.me\/51999759353\?text=.*Bolsas%20kraft/);
    const thumbs = page.locator("#galBody .gal-thumb");
    await expect(thumbs).toHaveCount(7);
    await expect(page.locator("#galBody .gal-play")).toHaveCount(1);
    await thumbs.first().click();
    await expect(page.locator("#galView")).toBeVisible();
    await expect(page.locator("#galMedia img")).toHaveAttribute("alt", "Bolsas kraft con la carta de un restaurante impresa en serigrafía"); // a real job with a logo opens the gallery
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator("#galMedia img")).toHaveAttribute("alt", /^Bolsas de papel kraft/);
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator("#galMedia video")).toHaveCount(1);
    await expect(page.locator("#galMedia video")).toHaveAttribute("poster", /video-01\.webp$/);
    await page.keyboard.press("Escape");
    await expect(page.locator("#galView")).toBeHidden();
    await expect(gal).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(gal).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("catalog categories show one group per PDF", async ({ page }) => {
    await page.goto("/");
    await openService(page, "invitaciones");
    await expect(page.locator("#galBody .gal-group h3")).toHaveCount(4);
    await expect(page.locator("#galBody .gal-thumb")).toHaveCount(129);
    await page.locator("#galBody .gal-thumb").nth(41).click();
    await expect(page.locator("#galMedia img")).toHaveAttribute("alt", "Catálogo de matrimonio — página 1");
  });

  test("no gallery, video or service thumbnail is downloaded until it is asked for", async ({ page }) => {
    const requested = [];
    page.on("request", r => { if (/galeria\.json|assets\/galeria\/.*(-mini\.webp|\.mp4)/.test(r.url())) requested.push(r.url()); });
    await page.goto("/", { waitUntil: "networkidle" });
    await scrollAll(page);
    expect(requested).toEqual([]);
  });

  for (const viewport of [{ width: 375, height: 800 }, { width: 1440, height: 900 }]) {
    test(`open gallery has no serious axe violations at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await openService(page, "cajas-con-tu-logo");
      await expect(page.locator("#galBody .gal-thumb")).toHaveCount(6);
      let results = await new AxeBuilder({ page }).include("#gal").analyze();
      let bad = results.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id);
      expect(bad).toEqual([]);
      await page.locator("#galBody .gal-thumb").first().click();
      results = await new AxeBuilder({ page }).include("#gal").analyze();
      bad = results.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id);
      expect(bad).toEqual([]);
    });
  }
});

for (const width of [1024, 1099, 1100, 1239, 1240, 1440]) {
  test(`navigation bar fits inside the screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const outside = await page.$$eval(".cab .wrap > *, .menu > *", (els, w) => els
      .filter(e => getComputedStyle(e).display !== "none")
      .filter(e => e.getBoundingClientRect().right > w).map(e => e.className), width);
    expect(outside).toEqual([]);
  });
}

test.describe("catalog viewer", () => {
  const DESKTOP = { width: 1440, height: 900 };
  const count = page => page.locator("#catCount");
  const pageSrc = (n) => `assets/catalogo-web/pagina-${String(n).padStart(2, "0")}.webp`;

  test("the 2027 calendars campaign is over: nothing on the site offers them and old links land on the home page", async ({ page }) => {
    for (const path of ["/", "/paginas-web/", "/paginas-web/negocio/"]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.outerHTML.match(/almanaque|calendario/gi)), path).toBeNull();
    }
    expect(await (await page.request.get("/assets/galeria/galeria.json")).text()).not.toMatch(/almanaque|calendario/i);
    for (const h of ["#catalogo", "#catalogo-12", "#calendarios-2027"]) {
      await page.goto("/paginas-web/");
      await page.goto("/" + h);
      await expect(page.locator("#cat")).toBeHidden();
      await expect(page.locator("h1")).toBeInViewport();
    }
    // The files stay in the project for next year, but are not published
    const ignore = require("fs").readFileSync(".vercelignore", "utf8");
    for (const d of ["/assets/catalogo/", "/assets/galeria/almanaques/", "/assets/galeria/calendarios-imantados/"]) expect(ignore).toContain("\n" + d);
  });

  test("catalog pages are not downloaded until the viewer opens, and then only nearby pages", async ({ page }) => {
    const requested = [];
    page.on("request", r => { if (/\/assets\/catalogo-web\/pagina-\d+\.webp/.test(r.url())) requested.push(r.url()); });
    await page.goto("/", { waitUntil: "networkidle" });
    await scrollAll(page);
    expect(requested).toEqual([]);
    await page.locator(".catband .btn-cat").click();
    await expect(page.locator("#cat")).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(requested.length).toBeGreaterThan(0);
    expect(requested.length).toBeLessThanOrEqual(5);
  });

  test("book mode on desktop: cover alone, then two pages per spread, with arrows, keys, Home and End", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");
    await page.locator(".catband .btn-cat").click();
    await expect(count(page)).toHaveText("Página 1 de 18");
    await expect(page.locator("#catPrev")).toBeDisabled();
    await expect(page.locator(".cat-right img")).toHaveAttribute("src", pageSrc(1));
    await page.locator("#catNext").click();
    await expect(count(page)).toHaveText("Páginas 2 y 3 de 18");
    await expect(page.locator(".cat-left img")).toHaveAttribute("src", pageSrc(2));
    await expect(page.locator(".cat-right img")).toHaveAttribute("src", pageSrc(3));
    await page.keyboard.press("ArrowRight");
    await expect(count(page)).toHaveText("Páginas 4 y 5 de 18");
    await page.keyboard.press("ArrowLeft");
    await expect(count(page)).toHaveText("Páginas 2 y 3 de 18");
    await page.keyboard.press("End");
    await expect(count(page)).toHaveText("Página 18 de 18");
    await expect(page.locator("#catNext")).toBeDisabled();
    await page.keyboard.press("Home");
    await expect(count(page)).toHaveText("Página 1 de 18");
    await expect(page).toHaveURL(/#catalogo-web-1$/);
  });

  test("one page at a time on phones, turning by swipe and by tapping the page", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/");
    await page.locator(".catband .btn-cat").click();
    await expect(count(page)).toHaveText("Página 1 de 18");
    const book = page.locator("#catBook");
    const box = await book.boundingBox();
    await book.dispatchEvent("pointerdown", { pointerType: "touch", clientX: box.x + box.width - 20, bubbles: true });
    await book.dispatchEvent("pointerup", { pointerType: "touch", clientX: box.x + 20, bubbles: true });
    await book.dispatchEvent("click", { clientX: box.x + 20, bubbles: true });
    await expect(count(page)).toHaveText("Página 2 de 18");
    await page.mouse.click(box.x + box.width * .8, box.y + box.height / 2);
    await expect(count(page)).toHaveText("Página 3 de 18");
    await page.mouse.click(box.x + box.width * .2, box.y + box.height / 2);
    await expect(count(page)).toHaveText("Página 2 de 18");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("index jumps to a section; WhatsApp quotes the page being viewed", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");
    await page.locator(".catband .btn-cat").click();
    await page.locator("#catIndexBtn").click();
    await expect(page.locator("#catIndex")).toBeVisible();
    await expect(page.locator("#catThumbs .cat-thumb")).toHaveCount(18);
    await page.locator(".cat-sec", { hasText: "Cómo trabajamos" }).click();
    await expect(page.locator("#catIndex")).toBeHidden();
    await expect(count(page)).toHaveText("Páginas 16 y 17 de 18");
    expect(decodeURIComponent(await page.locator("#catWa").getAttribute("href"))).toContain("quiero la promoción web + impresos");
    await page.locator("#catNext").click();
    await expect(count(page)).toHaveText("Página 18 de 18");
    await page.keyboard.press("Home");
    await expect(count(page)).toHaveText("Página 1 de 18");
    await page.locator("#catNext").click();
    await expect(count(page)).toHaveText("Páginas 2 y 3 de 18");
    const wa = decodeURIComponent(await page.locator("#catWa").getAttribute("href"));
    expect(wa).toContain("wa.me/51999759353");
    expect(wa).toContain("me interesa lo de las páginas 2 y 3 (¿Por qué una web? y Los planes, de un vistazo)");
  });

  test("zoom shows the visible pages large and Escape steps back layer by layer", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/#catalogo-web-10");
    await expect(page.locator("#cat")).toBeVisible();
    await expect(count(page)).toHaveText("Páginas 10 y 11 de 18");
    await page.locator("#catZoomBtn").click();
    await expect(page.locator("#catZoomBody img")).toHaveCount(2);
    await expect(page.locator("#catZoomClose")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator("#catZoom")).toBeHidden();
    await expect(page.locator("#cat")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#cat")).toBeHidden();
    await expect(page).not.toHaveURL(/#catalogo/);
  });

  for (const viewport of [MOBILE, DESKTOP]) {
    test(`buttons jump straight to the cover and to the last page at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/#catalogo-web-12");
      const first = page.getByRole("button", { name: "Ir a la portada" });
      const last = page.getByRole("button", { name: "Ir a la última página" });
      await last.click();
      await expect(count(page)).toHaveText("Página 18 de 18");
      await expect(last).toBeDisabled();
      await expect(page.locator("#catNext")).toBeDisabled();
      await first.click();
      await expect(count(page)).toHaveText("Página 1 de 18");
      await expect(first).toBeDisabled();
      await expect(last).toBeEnabled();
      // All five controls fit on the screen without overlapping
      const boxes = await page.$$eval(".cat-ctrl > *", els => els.map(e => e.getBoundingClientRect()).map(r => [r.left, r.right]));
      expect(boxes[0][0]).toBeGreaterThanOrEqual(0);
      expect(boxes[boxes.length - 1][1]).toBeLessThanOrEqual(viewport.width);
      for (let i = 1; i < boxes.length; i++) expect(boxes[i][0]).toBeGreaterThanOrEqual(boxes[i - 1][1]);
    });
  }

  test("turns pages without the flip animation when reduced motion is on", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#catalogo-web-2");
    await page.locator("#catNext").click();
    await expect(count(page)).toHaveText("Páginas 4 y 5 de 18");
    await expect(page.locator(".cat-leaf")).toHaveClass("cat-leaf");
    expect(await page.evaluate(() => document.querySelector(".cat-leaf").getAnimations().length)).toBe(0);
  });

  test("shared links open the right page; the cover in the band opens the catalog", async ({ page }) => {
    await page.goto("/#catalogo-web-99");
    await expect(page.locator("#cat")).toBeVisible();
    await page.locator("#catClose").click();
    await page.goto("/");
    await page.getByRole("button", { name: "Ábreme: catálogo de páginas web" }).first().click();
    await expect(page.locator("#cat")).toBeVisible();
    await expect(page.locator("#catClose")).toBeFocused();
  });

  for (const viewport of [MOBILE, DESKTOP]) {
    test(`viewer and band have no serious axe violations at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await scrollAll(page);
      let results = await new AxeBuilder({ page }).include(".catband").analyze();
      expect(results.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
      await page.locator(".catband .btn-cat").click();
      await page.locator("#catIndexBtn").click();
      results = await new AxeBuilder({ page }).include("#cat").analyze();
      expect(results.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    });
  }
});

test.describe("catalog page-turn sound", () => {
  // Count the synthesised sounds by wrapping AudioBufferSourceNode.start before the page loads
  const countSounds = page => page.addInitScript(() => {
    window.__sounds = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function () { window.__sounds++; return start.apply(this, arguments); };
  });
  const sounds = page => page.evaluate(() => window.__sounds);

  test("turning a page plays a generated paper sound, with no audio file downloaded", async ({ page }) => {
    await countSounds(page);
    const audioFiles = [];
    page.on("request", r => { if ((r.resourceType() === "media" && !/portada-prensa/.test(r.url())) || /\.(mp3|ogg|wav|m4a)$/.test(r.url())) audioFiles.push(r.url()); });
    await page.goto("/#catalogo-web-1");
    await expect(page.locator("#cat")).toBeVisible();
    await expect(page.locator("#catSoundBtn")).toHaveAttribute("aria-pressed", "true");
    expect(await sounds(page)).toBe(0);
    await page.locator("#catNext").click();
    await expect.poll(() => sounds(page)).toBeGreaterThan(0);
    expect(audioFiles).toEqual([]);
  });

  test("the speaker button mutes the sound and the choice is remembered", async ({ page }) => {
    await countSounds(page);
    await page.goto("/#catalogo-web-1");
    const btn = page.getByRole("button", { name: "Sonido", exact: true });
    await btn.click();
    await expect(btn).toHaveAttribute("aria-pressed", "false");
    await page.locator("#catNext").click();
    await expect(page.locator("#catCount")).toContainText("2");
    await page.waitForTimeout(800);
    expect(await sounds(page)).toBe(0);
    await page.reload();
    await expect(page.getByRole("button", { name: "Sonido", exact: true })).toHaveAttribute("aria-pressed", "false");
    await page.getByRole("button", { name: "Sonido", exact: true }).click();
    await page.locator("#catNext").click();
    await expect.poll(() => sounds(page)).toBeGreaterThan(0);
  });

  test("on mobile every viewer tool keeps a 44px touch target and the bar fits", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/#catalogo-web-1");
    await expect(page.locator("#cat")).toBeVisible();
    const sizes = await page.locator(".cat-top > button, .cat-top > a").evaluateAll(els => els.map(e => e.getBoundingClientRect().width));
    for (const w of sizes) expect(w).toBeGreaterThanOrEqual(44);
    await expect(page.locator("#catTitle")).toHaveText("Catálogo de páginas web");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(MOBILE.width);
  });
});

test.describe("your business on the internet", () => {
  const S = "#tu-negocio-en-internet";
  const SITES = [["hamburgueseria", "TU RESTAURANTE"], ["bodas", "TUS EVENTOS"], ["peluqueria", "TU PELUQUERÍA"], ["pasteleria", "TU PASTELERÍA"], ["veterinaria", "TU VETERINARIA"], ["grabados", "TU TALLER"]];

  test("shows the price of /paginas-web/ and no address that could be someone else's", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(S + " h2")).toHaveText("Tu negocio en internet");
    await expect(page.locator(S)).toContainText("Creamos páginas web para restaurantes, bodegas, tiendas, academias y todo tipo de negocio");
    await expect(page.getByRole("link", { name: "Quiero mi página web" })).toHaveAttribute("href", /wa.me.51999759353/);
    // Every word in the address bar has a space: it cannot be typed as a real domain
    for (const w of await page.locator("#rubrosUrl b").allTextContents()) expect(w).toContain(" ");
    const price = (await page.locator(S + " p:not([class]) b").textContent()).replace(/[^0-9]/g, "");
    await page.goto("/paginas-web/");
    expect((await page.locator(".from-price").textContent()).match(/[0-9]+/)[0]).toBe(price);
  });

  test("touching a business shows its site and stays there, and the link opens that example", async ({ page }) => {
    await page.goto("/");
    await page.locator(S + " .browser").scrollIntoViewIfNeeded();
    const tabs = page.locator(S + " [data-ej]");
    await expect(tabs).toHaveCount(SITES.length);
    for (const [i, [slug, word]] of SITES.entries()) {
      await tabs.nth(i).click();
      await expect(tabs.nth(i)).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(S + ' [aria-pressed="true"][data-ej]')).toHaveCount(1);
      await expect(page.locator("#rubrosUrl .on b")).toHaveText(word);
      for (const [box, end] of [["view", "pc"], ["phone", "movil"]]) {
        await expect(page.locator(S + " .browser-" + box + " img.on")).toHaveAttribute("src", "/paginas-web/assets/img/portafolio/" + slug + "-" + end + ".webp");
        expect(await page.locator(S + " .browser-" + box + " img.on").evaluate(im => im.naturalWidth)).toBeGreaterThan(0);
      }
      await expect(page.locator("#ejVer")).toHaveAttribute("href", "/paginas-web/ejemplos/" + slug + "/");
      expect((await page.request.get("/paginas-web/ejemplos/" + slug + "/")).status()).toBe(200);
    }
    await page.waitForTimeout(4200);
    await expect(page.locator("#rubrosUrl .on b")).toHaveText("TU TALLER");
    await page.locator("#ejVer").click();
    await expect(page).toHaveURL(/ejemplos.grabados/);
  });

  test("it changes by itself, the button pauses it, and with reduced motion it only moves by hand", async ({ page }) => {
    await page.goto("/");
    const word = page.locator("#rubrosUrl .on b");
    await expect(word).toHaveText("TU RESTAURANTE");
    await page.locator(S + " .browser").scrollIntoViewIfNeeded();
    await expect(word).toHaveText("TUS EVENTOS", { timeout: 8000 });
    await page.locator("#rubrosPause").click();
    await expect(page.locator("#rubrosPause")).toHaveAttribute("aria-pressed", "true");
    const now = await word.textContent();
    await page.waitForTimeout(4200);
    await expect(word).toHaveText(now);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await page.locator(S + " .browser").scrollIntoViewIfNeeded();
    await page.waitForTimeout(4200);
    await expect(word).toHaveText("TU RESTAURANTE");
    await expect(page.locator("#rubrosPause")).toBeHidden();
    await page.locator(S + ' [data-ej="peluqueria"]').click();
    await expect(word).toHaveText("TU PELUQUERÍA");
  });

  for (const width of [320, 375, 768, 1024, 1440]) for (const colorScheme of ["light", "dark"]) {
    test("every address fits in the bar and axe passes at " + width + "px (" + colorScheme + ")", async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/");
      await page.locator(S).scrollIntoViewIfNeeded();
      await page.locator(S + " [data-ej]").nth(1).click();
      await page.waitForTimeout(700);
      const cut = await page.evaluate(() => { const bar = document.getElementById("rubrosUrl"), w = bar.clientWidth; return [...bar.children].filter(e => e.offsetWidth > w - 8).map(e => e.textContent); });
      expect(cut).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const small = await page.$$eval(S + " button, " + S + " #ejVer", els => els.filter(e => e.getBoundingClientRect().height < 44).length);
      expect(small).toBe(0);
      const res = await new AxeBuilder({ page }).include(S).analyze();
      expect(res.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    });
  }
});

test.describe("easier to choose and to trust", () => {
  test("on phones no text covers a product photo, and the whole card opens its gallery", async ({ page }) => {
    for (const width of [320, 375, 430]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const covered = await page.$$eval(".rejilla li:not(.graduacion)", els => els.filter(li => li.querySelector(".txt").getBoundingClientRect().top < li.querySelector("img").getBoundingClientRect().bottom - 1).length);
      expect(covered).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
    for (const i of [0, 1, 5]) {
      await page.locator(".rejilla li").nth(i).click({ position: { x: 40, y: 40 } });
      await expect(page.locator("#gal")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.locator("#gal")).toBeHidden();
    }
  });

  test("every WhatsApp button is green", async ({ page }) => {
    await page.goto("/");
    const colors = await page.$$eval('a.btn[href*="wa.me"], #cotiza [type="submit"], .cta-cab, #fab, #galWa, #gvWa', els => els.map(e => getComputedStyle(e).backgroundColor));
    expect(colors.length).toBeGreaterThanOrEqual(8);
    expect([...new Set(colors)]).toEqual(["rgb(37, 211, 102)"]);
  });

  test("the reviews are the real ones on Google, with the author's surname shortened", async ({ page }) => {
    await page.goto("/");
    const s = page.locator("#opiniones");
    await expect(s.getByRole("heading")).toHaveText("Lo que opinan de nosotros");
    await expect(s.locator("blockquote")).toHaveText(["Recomendado tienen de todo y a buen precio", "Servicio muy eficiente y productos de calidad", "Muy serviciales y rapidos"]);
    await expect(s.getByRole("img", { name: "5 de 5 estrellas" })).toHaveCount(3);
    await expect(s.getByRole("link", { name: "Ver todas en Google" })).toHaveAttribute("href", "https://maps.app.goo.gl/oevsQRWjF39uYiZ79");
    for (const colorScheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme });
      await page.waitForTimeout(400);
      const res = await new AxeBuilder({ page }).include("#opiniones").analyze();
      expect(res.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    }
  });

  test("the season now: the web pages catalog, and the stationery shop before the products", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#catbandTitle")).toHaveText("Catálogo de páginas web");
    expect(await page.evaluate(() => !!(document.querySelector(".tambien").compareDocumentPosition(document.querySelector(".rejilla")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe("what sells, in plain sight", () => {
  test("the front page shows the discount, what the shop is for and why to trust it, clear of the press", async ({ page }) => {
    for (const viewport of [{ width: 360, height: 740 }, MOBILE, { width: 1440, height: 900 }]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      const hero = page.locator(".hero");
      await expect(hero.locator(".dscto")).toHaveText(/^10\s% de descuento pidiendo por la web$/);
      await expect(hero.locator(".dscto")).toBeInViewport({ ratio: 1 });
      await expect(hero.locator(".lead")).toContainText("Imprenta, librería y bazar en Chosica");
      await expect(hero.locator(".confianza li")).toHaveText(["Delivery gratis en Chosica y Chaclacayo", "Yape y Plin", "Autorizada por SUNAT"]);
      await expect(hero.locator(".confianza")).toBeInViewport({ ratio: 1 });
      expect(decodeURIComponent(await hero.locator("a.btn").getAttribute("href"))).toContain("10 % de descuento por pedir desde la web");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
  });

  test("on phones and tablets the front page text ends above the press", async ({ page }) => {
    for (const [width, height] of [[320, 568], [360, 740], [375, 667], [393, 685], [402, 690], [430, 740], [430, 932], [480, 800], [600, 900], [720, 1000], [768, 1024], [1000, 1300]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      const gap = await page.evaluate(() => {
        // The phone picture is 1000x1900 and the press starts at y = 1190; it is scaled to cover, bottom aligned
        const s = document.querySelector(".escena").getBoundingClientRect();
        const press = s.bottom - (1900 - 1190) * Math.max(s.width / 1000, s.height / 1900);
        return press - document.querySelector(".confianza").getBoundingClientRect().bottom;
      });
      expect(gap, width + "x" + height).toBeGreaterThanOrEqual(12);
    }
  });

  test("mugs, flyers and promo videos show their price", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".rejilla .precio")).toHaveText([/^Desde S\/\s4\.80$/, /^1,000 volantes de 1\/4 de hoja: S\/\s100$/, /^Desde S\/\s60$/]);
  });

  test("graduation has its own card: frames and diplomas together, without repeated photos", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Cuadros y diplomas de graduación" }).click();
    await expect(page.locator("#galBody")).toContainText("Graduación 2027");
    const data = await (await page.request.get("/assets/galeria/galeria.json")).json();
    const unique = new Set(data.filter(c => ["cuadros-de-promocion", "diplomas"].includes(c.id)).flatMap(c => c.items.map(i => i.src)));
    await expect(page.locator("#galBody .gal-thumb")).toHaveCount(unique.size);
  });

  test("the web discount is asked for in printing only, never for web pages, videos, mugs or gifts", async ({ page }) => {
    await page.goto("/");
    // Galleries
    const wa = async title => {
      await page.locator(`.rejilla [data-title="${title}"]`).click();
      const text = decodeURIComponent(await page.locator("#galWa").getAttribute("href"));
      await page.keyboard.press("Escape");
      await expect(page.locator("#gal")).toBeHidden();
      return text;
    };
    for (const t of ["Cajas con tu logo", "Invitaciones", "Tarjetas y volantes", "Anillados y empastados"]) expect(await wa(t), t).toContain("10 %");
    for (const t of ["Tazas personalizadas", "Copas y placas", "Vídeos para tu negocio", "Cuadros y diplomas de graduación"]) expect(await wa(t), t).toMatch(/quisiera cotizar\.$/);
    // Form
    await page.evaluate(() => { window.asked = []; window.open = u => { window.asked.push(decodeURIComponent(u)); return null; }; });
    for (const o of ["Página web para mi negocio", "Vídeo promocional", "Útiles de librería o bazar", "Otra cosa", "Sellos"]) {
      await page.locator("#f-servicio").selectOption(o);
      await page.locator(".cotizador button[type=submit]").click();
    }
    const asked = await page.evaluate(() => window.asked);
    expect(asked.map(x => x.includes("10 %"))).toEqual([false, false, false, false, true]);
  });

  test("a big WhatsApp button is always in sight in the gallery, and asks for the photo being viewed", async ({ page }) => {
    for (const viewport of [{ width: 360, height: 640 }, MOBILE, { width: 1440, height: 900 }]) {
      await page.setViewportSize(viewport);
      for (const [title, photos] of [["Bolsas kraft", 6], ["Invitaciones", 0], ["Tazas personalizadas", 2]]) {
        await page.goto("/");
        await page.locator(`.rejilla [data-title="${title}"]`).click();
        const all = page.locator("#galWa");
        await expect(all).toHaveText("Pedir por WhatsApp");
        await expect(page.locator("#galBody .gal-thumb").first()).toBeVisible();
        await expect(all).toBeInViewport({ ratio: 1 });
        await page.locator("#galBody .gal-thumb").last().scrollIntoViewIfNeeded();
        await expect(all).toBeInViewport({ ratio: 1 });
        await page.locator("#galBody .gal-thumb").first().click();
        const one = page.locator("#gvWa");
        await expect(one).toHaveText("Pedir esto por WhatsApp");
        await page.waitForFunction(() => document.querySelector("#galMedia img")?.complete);
        // Every photo leaves room for the button, whatever its shape
        for (let i = 0; i < Math.min(photos || 3, 6); i++) {
          await expect(one).toBeInViewport({ ratio: 1 });
          const [href, caption] = [decodeURIComponent(await one.getAttribute("href")), await page.locator("#galCaption").textContent()];
          expect(href).toContain("wa.me/" + WA_NUMBER);
          expect(href).toContain('"' + caption.split(" · ")[0] + '"');
          expect(href).toContain(" " + caption.split(" · ").pop() + ")");
          await page.keyboard.press("ArrowRight");
        }
      }
    }
  });

  test("asking from a gallery mentions the web discount", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Sellos", exact: true }).first().click();
    expect(decodeURIComponent(await page.locator("#galWa").getAttribute("href"))).toContain('la galería de "Sellos" y quisiera cotizar con el 10 % de descuento por pedir desde la web.');
  });

  test("visits are counted on the published site only", async ({ page }) => {
    const asked = [];
    page.on("request", r => { if (/_vercel\/insights/.test(r.url())) asked.push(r.url()); });
    for (const path of ["/", "/paginas-web/"]) {
      await page.goto(path, { waitUntil: "load" });
      await expect(page.locator('script[src$="js/visitas.js"]')).toHaveCount(1);
    }
    expect(asked).toEqual([]);
    // Same page served under the real address, without leaving this computer
    await page.route("https://www.imprentamariaauxiliadora.com/**", async route => {
      const path = new URL(route.request().url()).pathname;
      if (path.startsWith("/_vercel/")) return route.fulfill({ contentType: "text/javascript", body: "" });
      // Only what this check needs: loading everything would leave downloads half done when it ends
      if (path !== "/" && path !== "/js/visitas.js") return route.abort();
      const r = await page.request.get("http://localhost:3000" + path);
      return route.fulfill({ contentType: r.headers()["content-type"], body: await r.body() });
    });
    await page.goto("https://www.imprentamariaauxiliadora.com/");
    await expect.poll(() => asked).toEqual(["https://www.imprentamariaauxiliadora.com/_vercel/insights/script.js"]);

    // The shop's own browsers can leave the count, on every page, and come back to it
    await page.goto("https://www.imprentamariaauxiliadora.com/?no-contar=1");
    await expect(page.locator("#avisoVisitas")).toHaveText("Listo: tus visitas ya no se cuentan en este navegador.");
    expect(page.url()).toBe("https://www.imprentamariaauxiliadora.com/");
    await page.goto("https://www.imprentamariaauxiliadora.com/", { waitUntil: "load" });
    await expect(page.locator("#avisoVisitas")).toHaveCount(0);
    expect(asked).toHaveLength(1);
    await page.goto("https://www.imprentamariaauxiliadora.com/?no-contar=0");
    await expect(page.locator("#avisoVisitas")).toHaveText("Listo: tus visitas vuelven a contarse en este navegador.");
    await expect.poll(() => asked.length).toBe(2);
  });
});

test.describe("the press on the front page", () => {
  test("the headline, the press and its video work, and the button pauses it", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveText("Todo para tu negocio, oficina y colegio");
    const pause = page.locator("#heroPause"), video = page.locator(".escena video");
    await expect(pause).toBeVisible({ timeout: 15000 });
    await expect(video).toHaveAttribute("src", "assets/video/portada-prensa.mp4");
    await pause.click();
    await expect(pause).toHaveAttribute("aria-label", "Reanudar la animación");
    expect(await video.evaluate(v => v.paused)).toBe(true);
    await pause.click();
    await expect.poll(() => video.evaluate(v => v.paused)).toBe(false);
  });

  test("phones get their own lighter picture and video", async ({ page }) => {
    const got = [];
    page.on("request", r => { if (/portada-prensa/.test(r.url())) got.push(r.url().split("/").pop()); });
    await page.setViewportSize(MOBILE);
    await page.goto("/");
    await expect(page.locator("#heroPause")).toBeVisible({ timeout: 15000 });
    expect([...new Set(got)].sort()).toEqual(["portada-prensa-movil.mp4", "portada-prensa-movil.webp"]);
  });

  for (const viewport of [MOBILE, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    test("the WhatsApp button is always at hand at " + viewport.width + "px", async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expect(page.locator(".hero a.btn")).toBeInViewport();
      await expect(page.locator("#fab")).toBeHidden();
      for (const id of ["productos", "tienda", "pedir", "contacto"]) {
        await page.evaluate(i => document.getElementById(i).scrollIntoView({ behavior: "instant" }), id);
        await expect(page.locator("#fab")).toBeVisible();
        await expect(page.locator("#fab")).toBeInViewport({ ratio: 1 });
      }
    });
  }

  test("the bank accounts and the full lists of the shop open on demand", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("191-2163491-0-43")).toBeHidden();
    await page.getByText("Cuentas para transferir").click();
    for (const t of ["191-2163491-0-43", "00219100216349104350", "0011-0345-0200665607"]) await expect(page.getByText(t)).toBeVisible();
    await page.getByText("Ver todo en bazar").click();
    await expect(page.getByText("Rosarios, denarios y pulseras")).toBeVisible();
  });

  test("the page is much shorter than before", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    expect(await page.evaluate(() => document.body.scrollHeight)).toBeLessThan(12000); // the old design: about 20,000
  });
});

test.describe("easy to use on a phone", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize(MOBILE); });

  test("the products come right after the front page, each with a 'Ver fotos' cue", async ({ page }) => {
    await page.goto("/");
    expect(await page.$$eval("main > section", ss => ss.map(s => s.id || s.classList[0]))).toEqual(
      ["inicio", "productos", "vale", "catalogo-de-webs", "logo", "opiniones", "tienda", "pedir", "tu-negocio-en-internet", "contacto"]);
    await expect(page.locator(".rejilla .ver")).toHaveText([...Array(9).fill("Ver fotos"), "Ver vídeos", "Ver fotos"]);
    const link = page.locator(".hero").getByRole("link", { name: "Ver productos" });
    await expect(link).toBeInViewport();
    await link.click();
    await expect(page.locator("#productos h2")).toBeInViewport();
  });

  test("the stationery and gift shop are announced over the products, with a button to order", async ({ page }) => {
    await page.goto("/");
    const box = page.locator(".tambien");
    await expect(box).toContainText("También somos librería y bazar");
    await expect(box.getByRole("link", { name: "Pedir útiles" })).toHaveAttribute("href", new RegExp(WA_NUMBER + ".*" + encodeURIComponent("útiles")));
    await box.getByRole("link", { name: "Ver librería y bazar" }).click();
    await expect(page.locator("#tienda h2")).toBeInViewport();
  });

  test("the floating button is only an icon on phones but keeps its name", async ({ page }) => {
    await page.goto("/#productos");
    const fab = page.getByRole("link", { name: "Cotizar", exact: true }).and(page.locator("#fab"));
    await expect(fab).toBeVisible();
    expect((await fab.boundingBox()).width).toBeLessThanOrEqual(60);
  });

  test("the phone's back button closes the photo, then the gallery, and stays on the page", async ({ page }) => {
    await page.goto("/paginas-web/");
    await page.goto("/");
    await page.locator(".rejilla button").first().click();
    await page.locator("#galBody .gal-thumb").first().click();
    await expect(page.locator("#galView")).toBeVisible();
    await page.goBack();
    await expect(page.locator("#galView")).toBeHidden();
    await expect(page.locator("#gal")).toBeVisible();
    await page.goBack();
    await expect(page.locator("#gal")).toBeHidden();
    await expect(page.locator(".rejilla button").first()).toBeFocused();
    expect(new URL(page.url()).pathname).toBe("/");
    // Closing with the X leaves no spare steps behind: the next "back" really leaves
    await page.locator(".rejilla button").nth(1).click();
    await page.locator("#galClose").click();
    await expect(page.locator("#gal")).toBeHidden();
    await page.goBack();
    await expect(page).toHaveURL(/\/paginas-web\/?$/);
  });

  test("back also steps out of the catalog: zoom, index, book", async ({ page }) => {
    await page.goto("/");
    await page.locator(".catband .btn-cat").click();
    await page.locator("#catZoomBtn").click();
    await page.goBack();
    await expect(page.locator("#catZoom")).toBeHidden();
    await page.locator("#catIndexBtn").click();
    await page.goBack();
    await expect(page.locator("#catIndex")).toBeHidden();
    await expect(page.locator("#cat")).toBeVisible();
    await page.locator("#catIndexBtn").click();
    await page.locator("#catThumbs .cat-thumb").nth(9).click();
    await expect(page.locator("#catCount")).toHaveText("Página 10 de 18");
    await expect(page).toHaveURL(/#catalogo-web-10$/);
    await page.goBack();
    await expect(page.locator("#cat")).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
  });

  test("a shared catalog link: back shows the site, and from a gallery it returns to the products", async ({ page }) => {
    await page.goto("/#catalogo-web-12");
    await expect(page.locator("#catCount")).toHaveText("Página 12 de 18");
    await page.goBack();
    await expect(page.locator("#cat")).toBeHidden();
    await expect(page.locator("h1")).toBeVisible();
    await openService(page, "creacion-de-paginas-web");
    await page.locator('#gal [data-catalogo="web"]').first().click();
    await expect(page.locator("#cat")).toBeVisible();
    await page.goBack();
    await expect(page.locator("#cat")).toBeHidden();
    await expect(page.locator("#gal")).toBeHidden();
    expect(new URL(page.url()).pathname).toBe("/");
  });
});

test.describe("service photo viewer on phones", () => {
  test("swiping with a finger moves between photos without closing the viewer", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/");
    await openService(page, "sellos");
    await page.locator("#gal .gal-thumb").first().click();
    const caption = page.locator("#galCaption");
    await expect(caption).toContainText("1 de 8");
    const swipe = async (from, to) => {
      const view = page.locator("#galView");
      await view.dispatchEvent("pointerdown", { pointerType: "touch", isPrimary: true, clientX: from, clientY: 400, bubbles: true });
      await view.dispatchEvent("pointerup", { pointerType: "touch", isPrimary: true, clientX: to, clientY: 410, bubbles: true });
      await view.dispatchEvent("click", { bubbles: true });
    };
    await swipe(300, 80);
    await expect(caption).toContainText("2 de 8");
    await expect(page.locator("#galView")).toBeVisible();
    await swipe(80, 300);
    await expect(caption).toContainText("1 de 8");
    await swipe(80, 300);
    await expect(caption).toContainText("8 de 8");
    // A small or mostly vertical move is not a swipe
    await page.locator("#galView").dispatchEvent("pointerdown", { pointerType: "touch", isPrimary: true, clientX: 200, clientY: 200, bubbles: true });
    await page.locator("#galView").dispatchEvent("pointerup", { pointerType: "touch", isPrimary: true, clientX: 250, clientY: 500, bubbles: true });
    await expect(caption).toContainText("8 de 8");
  });

});

test.describe("brand palette", () => {
  for (const scheme of ["light", "dark"]) {
    test(`no purple or fuchsia in the interface (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/");
      const offenders = await page.evaluate(() => {
        // Hue 255-345 with real saturation reads as purple, magenta or fuchsia
        const isPurple = (r, g, b, a = 1) => {
          if (a < 0.15) return false;
          const R = r / 255, G = g / 255, B = b / 255;
          const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
          if (d < 0.2) return false;
          let h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
          h = (h * 60 + 360) % 360;
          return h >= 255 && h <= 345;
        };
        const colors = s => [...s.matchAll(/rgba?\(([^)]+)\)/g)].map(m => m[1].split(/[ ,\/]+/).filter(Boolean).map(Number));
        const out = [];
        for (const el of document.querySelectorAll("body *")) {
          if (el.closest("svg, img, video, iframe")) continue;
          for (const pseudo of [null, "::before", "::after"]) {
            const cs = getComputedStyle(el, pseudo);
            const props = [cs.color, cs.backgroundColor, cs.backgroundImage, cs.borderTopColor, cs.boxShadow];
            for (const p of props) {
              if (colors(p).some(c => isPurple(...c))) { out.push(`${el.tagName}.${el.className}${pseudo || ""}: ${p.slice(0, 80)}`); break; }
            }
          }
        }
        return [...new Set(out)].slice(0, 15);
      });
      expect(offenders).toEqual([]);
    });
  }
});

test.describe("web pages service and Google files", () => {
  test("the site links to /paginas-web/ from the menu, its own band and the footer", async ({ page }) => {
    await page.goto("/");
    for (const s of ["#menu", "#tu-negocio-en-internet", "footer"]) await expect(page.locator(s + ' a[href="/paginas-web/"]'), s).toHaveCount(1);
    await page.locator('footer a[href="/paginas-web/"]').click();
    await expect(page).toHaveURL(/\/paginas-web\/?$/);
    await expect(page.locator(".plan")).toHaveCount(4);
    await expect(page.locator(".pack")).toHaveCount(3);
  });

  test("the 'Creación de páginas web' gallery shows the 4 plans first, with a single price: the lowest one", async ({ page }) => {
    await page.goto("/paginas-web/");
    const from = (await page.locator(".from-price").textContent()).replace(/[^0-9]/g, "");
    for (const width of [375, 1440]) for (const colorScheme of ["light", "dark"]) {
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/");
      await openService(page, "creacion-de-paginas-web");
      await expect(page.locator(".gp-card")).toHaveCount(4);
      expect((await page.locator(".gal-planes").textContent()).match(/S\/.?[0-9,]+/g).map(x => x.replace(/[^0-9]/g, ""))).toEqual([from]);
      await expect(page.locator("#galBody .gal-thumb")).toHaveCount(2);
      const r = await new AxeBuilder({ page }).include("#gal").analyze();
      expect(r.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    }
    await page.locator(".gal-planes .btn-amarillo").click();
    await expect(page).toHaveURL(/\/paginas-web\/?$/);
    // Other services keep their gallery without plans
    await page.goto("/");
    await openService(page, "sellos");
    await expect(page.locator("#galBody .gal-thumb")).toHaveCount(8);
    await expect(page.locator(".gp-card")).toHaveCount(0);
  });

  test("the service pages load without errors or missing files", async ({ page }) => {
    const bad = [];
    page.on("response", r => { if (r.url().includes("localhost") && r.status() >= 400) bad.push(r.status() + " " + r.url()); });
    page.on("pageerror", e => bad.push(e.message));
    for (const p of ["", "emprendedor/", "negocio/", "mini-web/", "mini-web-2/", "ejemplos/restaurante/", "ejemplos/peluqueria/", "ejemplos/bodas/"]) {
      await page.goto("/paginas-web/" + p);
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } });
    }
    expect(bad).toEqual([]);
  });

  test("robots.txt, sitemap and structured data are valid and published", async ({ page }) => {
    const fs = require("fs");
    expect(await (await page.request.get("/robots.txt")).text()).toContain("Sitemap: https://www.imprentamariaauxiliadora.com/sitemap.xml");
    const map = await (await page.request.get("/sitemap.xml")).text();
    for (const p of ["", "paginas-web/"]) expect(map).toContain("<loc>https://www.imprentamariaauxiliadora.com/" + p + "</loc>");
    await page.goto("/");
    const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(ld["@type"]).toBe("LocalBusiness");
    expect(ld.telephone).toBe("+51999759353");
    const allow = fs.readFileSync(".vercelignore", "utf8");
    for (const f of ["!paginas-web/", "!robots.txt", "!sitemap.xml"]) expect(allow).toContain(f);
  });
});

test.describe("web pages catalog", () => {
  const { scrape } = require("../tools/catalogo-web/scrape.cjs");
  const count = page => page.locator("#catCount");

  test("the catalog has the same prices and texts as /paginas-web/ (if this fails, rebuild it: node tools/catalogo-web/build.mjs)", async ({ page }) => {
    await page.goto("/paginas-web/");
    const now = await page.evaluate(scrape);
    const built = await (await page.request.get("/assets/catalogo-web/datos.json")).json();
    expect(built).toEqual(now);
    for (const p of now.plans) expect(p.ideal, p.id).toMatch(/^Es para ti si .{20,}/);
    await page.goto("/");
    await expect(page.locator(".cb-from")).toHaveText(new RegExp(now.from + "$"));
    for (let i = 1; i <= 18; i++) for (const s of ["", "-mini"]) expect((await page.request.head("/assets/catalogo-web/pagina-" + String(i).padStart(2, "0") + s + ".webp")).ok()).toBe(true);
  });

  test("from the service gallery the web catalog opens, turns pages, has its own index and gives the focus back", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const card = await openService(page, "creacion-de-paginas-web");
    await page.locator('#galBody [data-catalogo="web"]').click();
    await expect(page.locator("#cat")).toBeVisible();
    await expect(page.locator("#gal")).toBeHidden();
    await expect(page.locator("#catTitle")).toHaveText("Catálogo de páginas web");
    await expect(count(page)).toHaveText("Página 1 de 18");
    await page.locator("#catNext").click();
    await expect(count(page)).toHaveText("Páginas 2 y 3 de 18");
    await expect(page.locator(".cat-right img")).toHaveAttribute("src", "assets/catalogo-web/pagina-03.webp");
    await expect(page.locator(".cat-right img")).toHaveAttribute("alt", /Los planes, de un vistazo/);
    await page.locator("#catIndexBtn").click();
    await expect(page.locator("#catThumbs .cat-thumb")).toHaveCount(18);
    await page.locator(".cat-sec", { hasText: "Promoción" }).click();
    await expect(count(page)).toHaveText("Páginas 16 y 17 de 18");
    expect(decodeURIComponent(await page.locator("#catWa").getAttribute("href"))).toContain("catálogo de páginas web en la página web y quiero la promoción web + impresos");
    const r = await new AxeBuilder({ page }).include("#cat").analyze();
    expect(r.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    await page.keyboard.press("End");
    await expect(count(page)).toHaveText("Página 18 de 18");
    await page.keyboard.press("Escape");
    await expect(page.locator("#cat")).toBeHidden();
    await expect(card).toBeFocused();
  });

  test("#catalogo-web is a shareable link; opened from /paginas-web/, closing goes back there", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/#catalogo-web-4");
    await expect(count(page)).toHaveText("Página 4 de 18");
    await page.locator("#catClose").click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/paginas-web/");
    await page.locator(".libro").first().click();
    await expect(count(page)).toHaveText("Página 1 de 18");
    await page.locator("#catNext").click();
    await expect(count(page)).toHaveText("Página 2 de 18");
    await page.locator("#catClose").click();
    await expect(page).toHaveURL(/\/paginas-web\/?$/);
  });

  for (const viewport of [MOBILE, { width: 1440, height: 900 }]) {
    test("the seasonal band promotes the web catalog at " + viewport.width + "px", async ({ page }) => {
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await expect(page.locator("#catbandTitle")).toHaveText("Catálogo de páginas web");
      await expect(page.locator("footer")).toContainText("Catálogo de páginas web");
      for (const s of [".catband .btn-cat", ".catband-book"]) {
        await page.locator(s).click();
        await expect(count(page)).toHaveText("Página 1 de 18");
        await page.keyboard.press("Escape");
        await expect(page.locator(s)).toBeFocused();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      for (const s of [".catband"]) {
        await page.locator(s).scrollIntoViewIfNeeded();
        await page.waitForTimeout(700);
        const r = await new AxeBuilder({ page }).include(s).analyze();
        expect(r.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
      }
      expect(errors).toEqual([]);
    });
  }

  test("/paginas-web/ passes axe and shows the promotion with totals and no expired date", async ({ page }) => {
    for (const viewport of [MOBILE, { width: 1440, height: 900 }]) {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/paginas-web/");
      await expect(page.locator(".pack-price")).toHaveText(["S/ 337", "S/ 1,037", "S/ 1,647"]);
      await expect(page.locator(".pack .sub")).toHaveText(Array(3).fill("Promoción web + impresos"));
      await expect(page.locator("#pack-arranca")).toContainText(/1\s+carnet enmicado/);
      await expect(page.locator("#pack-total")).toContainText(/2\s+carnets enmicados/);
      await expect(page.locator(".packs-legal")).toHaveText("Precios con IGV.");
      await expect(page.locator("#paquetes")).not.toContainText(/diciembre|tiempo limitado/i);
      // The customer pays for the bundle, so nothing in it may be called free
      expect((await page.locator("#paquetes").textContent()).toLowerCase()).not.toMatch(/gratis|regal/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const r = await new AxeBuilder({ page }).analyze();
      expect(r.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    }
  });
});

test.describe("ad blockers must not hide our own content", () => {
  for (const path of ["/", "/paginas-web/", "/paginas-web/emprendedor/", "/paginas-web/negocio/", "/paginas-web/mini-web/", "/paginas-web/mini-web-2/"]) {
    test("no class, id or file name on " + path + " looks like advertising", async ({ page }) => {
      await page.goto(path);
      const bad = await page.evaluate(() => [...document.querySelectorAll("*")].flatMap(e => [...e.classList, e.id, (e.getAttribute("src") || "").split("/").pop()].filter(n => /^(ad|ads|adv|advert|advertising|banner|sponsor|sponsored)([-_]|$)/i.test(n))));
      expect([...new Set(bad)]).toEqual([]);
    });
  }

});

test.describe("prices on request", () => {
  for (const path of ["/", "/paginas-web/", "/paginas-web/emprendedor/", "/paginas-web/negocio/", "/paginas-web/mini-web/", "/paginas-web/mini-web-2/", "/assets/catalogo-web/datos.json"]) {
    test("only the approved prices are public on " + path, async ({ page }) => {
      await page.goto(path);
      const found = await page.evaluate(() => (document.documentElement.outerHTML.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").match(/S\/ ?[0-9]+(?:,[0-9]{3})*(?:\.[0-9]{2})?/g) || []).map(x => x.replace(/[^0-9,.]/g, "")));
      // Web plans from 247, promotion totals, mugs from 4.80, 1,000 flyers for 100 and promo videos from 60
      expect([...new Set(found)].filter(x => !["247", "337", "1,037", "1,647", "4.80", "100", "60"].includes(x))).toEqual([]);
    });
  }

  for (const [when, visible] of [["2026-12-26T00:30:00-05:00", true], ["2027-12-31T23:30:00-05:00", true], ["2028-01-01T00:30:00-05:00", false]]) {
    test("the promotion is " + (visible ? "shown" : "hidden") + " at " + when, async ({ page }) => {
      await page.clock.setFixedTime(new Date(when));
      await page.goto("/paginas-web/");
      await page.setViewportSize({ width: 1440, height: 900 });
      for (const s of ["#paquetes", ".nav-hot"]) await expect(page.locator(s)).toBeVisible({ visible });
    });
  }

  test("every plan asks for the price on WhatsApp", async ({ page }) => {
    await page.goto("/paginas-web/");
    // Phones: one green button inside each plan. Wide screens: one per column of the table
    for (const s of [".plan .btn-verde", ".tabla .btn-verde"]) {
      const links = await page.$$eval(s, as => as.map(a => decodeURIComponent(a.href)));
      expect(links).toEqual(["Mini web", "Emprendedor", "Negocio", "Premium"].map(n => "https://wa.me/51999759353?text=Hola, me interesa el plan " + n + " de página web para mi negocio."));
    }
    expect(await page.$$eval("#paquetes a", as => as.length)).toBe(3);
  });
});

test.describe("web plans page and catalog, new design", () => {
  const PLANS = [["mini", "restaurante"], ["emprendedor", "grabados"], ["negocio", "peluqueria"], ["premium", null]];
  const site = d => d ? "/paginas-web/ejemplos/" + d + "/" : "/";

  test("the street shows five shops that open their example, plus one that asks for yours", async ({ page }) => {
    await page.goto("/paginas-web/");
    await expect(page.locator("h1")).toHaveText("Tu negocio, en internet.");
    const hrefs = await page.$$eval(".calle .tiendita", as => as.map(a => a.getAttribute("href")));
    expect(hrefs.length).toBe(6);
    for (const h of hrefs.slice(0, 5)) expect((await page.request.get(h)).ok(), h).toBe(true);
    expect(hrefs[5]).toMatch(/wa\.me\/51999759353/);
    await expect(page.locator(".ej")).toHaveCount(13);
    // The pizzeria site is not finished: neither the plans page, the home page nor the catalog may show it yet
    expect(await page.content()).not.toMatch(/pizz/i);
    await page.goto("/");
    expect(await page.content()).not.toMatch(/volpizza|pizzer/i);
    expect(await (await page.request.get("/assets/catalogo-web/datos.json")).text()).not.toMatch(/pizz/i);
  });

  test("on phones the menu button stays on screen at the right, opens the sections and closes", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/paginas-web/");
    const btn = page.locator("#burger"), menu = page.locator("#menu");
    await page.evaluate(() => window.scrollTo(0, 3000));
    await expect(btn).toBeInViewport();
    const b = await btn.boundingBox();
    expect(b.x + b.width).toBeGreaterThan(MOBILE.width - 30);
    expect(b.x + b.width).toBeLessThanOrEqual(MOBILE.width);
    expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44);
    await expect(menu).toBeHidden();
    await btn.click();
    await expect(menu).toBeInViewport();
    await expect(menu.getByRole("link")).toHaveText(["Ejemplos", "Planes", "Promoción", "Preguntas", "Catálogo", "Volver al inicio"]);
    const r = await new AxeBuilder({ page }).include(".cab-p").analyze();
    expect(r.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    await menu.getByRole("link", { name: "Planes" }).click();
    await expect(menu).toBeHidden();
    await expect(page.locator("#planes-title")).toBeInViewport();
    await btn.click();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(btn).toBeFocused();
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(btn).toBeHidden();
    await expect(menu.getByRole("link")).toHaveCount(4);
  });

  test("on phones each plan is a tab, with its own example, by tap, by keyboard and by link", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/paginas-web/");
    await expect(page.locator(".tabla")).toBeHidden();
    await expect(page.locator("#plan-negocio")).toBeVisible();
    for (const [id, demo] of PLANS) {
      await page.locator("#tab-" + id).click();
      await expect(page.locator(".plan:visible")).toHaveCount(1);
      await expect(page.locator("#plan-" + id)).toBeVisible();
      await expect(page.locator("#plan-" + id + " > .enlace")).toHaveAttribute("href", site(demo));
    }
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#tab-mini")).toBeFocused();
    await expect(page.locator("#plan-mini")).toBeVisible();
    await page.goto("/");
    await page.goto("/paginas-web/#plan-premium");
    await expect(page.locator("#plan-premium")).toBeVisible();
    await expect(page.locator("#planes-title")).toBeInViewport();
  });

  test("on wide screens the four plans are compared side by side", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/paginas-web/#plan-negocio");
    await expect(page.locator(".tabla")).toBeVisible();
    await expect(page.locator("#planes-title")).toBeInViewport();
    await expect(page.locator(".tabla thead th .letrero")).toHaveText(["Mini web", "Emprendedor", "Negocio", "Premium"]);
    expect(await page.$$eval(".tabla .pedir .enlace", as => as.map(a => a.getAttribute("href")))).toEqual(PLANS.map(p => site(p[1])));
  });

  for (const viewport of [MOBILE, { width: 320, height: 568 }, { width: 360, height: 640 }, { width: 768, height: 1024 }, { width: 1024, height: 700 }, { width: 1440, height: 900 }]) {
    test("the catalog at " + viewport.width + "px: everything fits, jumps to a plan and offers its example", async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/#catalogo-web");
      await page.locator("#catJumps button", { hasText: "Premium" }).click();
      await expect(page.locator("#catJumps [aria-current]")).toHaveText("Premium");
      await expect(page.locator("#catWaTxt")).toHaveText("Quiero el plan Premium");
      await page.goto("about:blank");
      await page.goto("/#catalogo-web-11");
      await expect(page.locator("#catDemos a")).toHaveText("Abrir nuestra web");
      const box = await page.evaluate(() => ["#catBook", ".cat-top", ".cat-foot", "#catClose", "#catWa", "#catDemos a"].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right }; }));
      // The longest pair of buttons also fits
      await page.goto("about:blank");
      await page.goto("/#catalogo-web-7");
      await expect(page.locator("#catWaTxt")).toHaveText("Quiero el plan Emprendedor");
      expect(await page.evaluate(() => { const w = document.querySelector("#catWa"), d = document.querySelector("#catDemos a"); return w.getBoundingClientRect().right <= innerWidth && w.scrollWidth <= w.clientWidth && d.scrollWidth <= d.clientWidth; })).toBe(true);
      await page.goto("about:blank");
      await page.goto("/#catalogo-web-11");
      const [book, top, foot, ...btns] = box;
      expect(book.t).toBeGreaterThanOrEqual(top.b - 1);
      expect(book.b).toBeLessThanOrEqual(foot.t + 1);
      expect(foot.b).toBeLessThanOrEqual(viewport.height + 1);
      for (const x of [book, ...btns]) { expect(x.l).toBeGreaterThanOrEqual(0); expect(x.r).toBeLessThanOrEqual(viewport.width); }
      await page.locator("#catDemos a").click();
      await expect(page).toHaveURL(/3000\/$/);
      await expect(page.locator("#cat")).toBeHidden();
    });
  }

  for (const width of [375, 1440]) test("the page has no serious axe violations in the dark theme at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.goto("/paginas-web/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const r = await new AxeBuilder({ page }).analyze();
    expect(r.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id + ": " + v.nodes.map(n => n.target).join(", "))).toEqual([]);
  });
});

test.describe("way back home from the web plans", () => {
  for (const viewport of [MOBILE, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    test("at " + viewport.width + "px there is a button on the first screen and another at the end, and both go home", async ({ page }) => {
      await page.setViewportSize(viewport);
      for (const i of [0, 1]) {
        await page.goto("/paginas-web/");
        const back = page.locator(".back").nth(i);
        await expect(back).toContainText("Volver al inicio");
        if (i === 0) await expect(back).toBeInViewport();
        expect((await back.boundingBox()).height).toBeGreaterThanOrEqual(44);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        await back.click();
        expect(new URL(page.url()).pathname).toBe("/");
        await expect(page.locator("h1")).toBeVisible();
      }
    });
  }
});