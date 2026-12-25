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
  const menu = page.locator("#mobileMenu");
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
  for (const id of ["inicio", "servicios", "promociones", "productos", "cuadros", "pedir", "contacto"]) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
});

test("WhatsApp calls to action point to the business number", async ({ page }) => {
  await page.goto("/");
  const heroCta = page.locator('.hero .scene[data-scene="0"] a.btn-wa');
  await expect(heroCta).toBeVisible();
  await expect(heroCta).toHaveAttribute("href", new RegExp(`wa\\.me/${WA_NUMBER}`));
  await expect(page.locator("a.fab")).toBeVisible();
  const waLinks = await page.$$eval('a[href*="wa.me"]', as => as.map(a => a.href));
  for (const href of waLinks) expect(href).toContain(WA_NUMBER);
});

test("contact data is visible", async ({ page }) => {
  await page.goto("/");
  const contact = page.locator("#contacto");
  await contact.scrollIntoViewIfNeeded();
  for (const text of ["Av. 28 de Julio 422", "999 759 353", "992 262 028", "mayorgrafsac@gmail.com", "Lunes a sábado", "Yape", "Plin", "BCP", "BBVA", "Tunki", "Efectivo"]) {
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

for (const vp of [MOBILE, { width: 1440, height: 900 }]) {
  test(`social links are visible in the top bar on the first screen at ${vp.width}px`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto("/");
    for (const href of ["https://www.facebook.com/imprentamariaauxiliadora/", "https://www.instagram.com/imprentamariaauxiliadora/", "https://www.tiktok.com/@imprentamariaaux.peru"]) {
      const link = page.locator(`.topbar a[href="${href}"]`);
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
      await expect(link).toHaveAttribute("aria-label", /.+/);
      const box = await link.boundingBox();
      expect(box.y + box.height).toBeLessThan(vp.height);
    }
  });
}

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

test("promotion filters show only the chosen category", async ({ page }) => {
  await page.goto("/");
  const promos = page.locator("#galeria .promo");
  await expect(promos).toHaveCount(21);
  await page.locator('.filtro[data-f="vidrio"]').click();
  await expect(page.locator("#galeria .promo:not(.hide)")).toHaveCount(5);
  const cats = await page.$$eval("#galeria .promo:not(.hide)", els => els.map(e => e.dataset.cat));
  expect(new Set(cats)).toEqual(new Set(["vidrio"]));
  await page.locator('.filtro[data-f="todos"]').click();
  await expect(page.locator("#galeria .promo:not(.hide)")).toHaveCount(21);
});

test("promotions start collapsed to 8 and the button reveals all 21", async ({ page }) => {
  await page.goto("/");
  const visible = page.locator("#galeria .promo:visible");
  const more = page.locator("#promosMore");
  await expect(visible).toHaveCount(8);
  await expect(more).toHaveText("Ver las 21 promociones");
  await expect(more).toHaveAttribute("aria-expanded", "false");
  // A category filter shows every card of that category, without the button
  await page.locator('.filtro[data-f="vidrio"]').click();
  await expect(visible).toHaveCount(5);
  await expect(more).toBeHidden();
  await page.locator('.filtro[data-f="todos"]').click();
  await expect(visible).toHaveCount(8);
  await more.click();
  await expect(visible).toHaveCount(21);
  await expect(more).toBeHidden();
  await expect(page.locator("#galeria .promo").nth(8)).toBeFocused();
  // Once expanded, "Todos" keeps showing all of them
  await page.locator('.filtro[data-f="bazar"]').click();
  await page.locator('.filtro[data-f="todos"]').click();
  await expect(visible).toHaveCount(21);
});

test("lightbox opens from a promotion, links to WhatsApp and closes with Escape", async ({ page }) => {
  await page.goto("/");
  const first = page.locator("#galeria .promo").first();
  await first.click();
  const lb = page.locator("#lb");
  await expect(lb).toBeVisible();
  await expect(page.locator("#lbTitle")).toHaveText("Todo Cajas");
  await expect(page.locator("#lbWa")).toHaveAttribute("href", /wa\.me\/51999759353\?text=.*Todo%20Cajas/);
  await expect(page.locator("#lbClose")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#lbTitle")).toHaveText("Bolsas de papel kraft");
  await page.keyboard.press("Escape");
  await expect(lb).toBeHidden();
  await expect(first).toBeFocused();
});

test("promotion cards open with the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.locator("#galeria .promo").first().focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#lb")).toBeVisible();
});

test("graduation frames gallery has 16 models and opens in the lightbox", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".cuadro")).toHaveCount(16);
  await page.locator(".cuadro").nth(2).click();
  await expect(page.locator("#lbTitle")).toHaveText("Mi Princesa KPOP");
  await expect(page.locator("#lbDesc")).toContainText("Brillante");
});

test("quote form opens WhatsApp with the filled-in message", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => { window.__opened = []; window.open = u => { window.__opened.push(u); return null; }; });
  await page.fill("#f-nombre", "Ana Prueba");
  await page.selectOption("#f-servicio", "Cajas personalizadas");
  await page.fill("#f-cant", "100 cajas");
  await page.fill("#f-msg", "Con logo a color");
  await page.getByRole("button", { name: /Enviar por WhatsApp/ }).click();
  const opened = await page.evaluate(() => window.__opened);
  expect(opened).toHaveLength(1);
  const msg = decodeURIComponent(opened[0]);
  expect(opened[0]).toContain(`wa.me/${WA_NUMBER}`);
  for (const t of ["Ana Prueba", "Cajas personalizadas", "100 cajas", "Con logo a color"]) expect(msg).toContain(t);
});

test("quote form requires a name", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => { window.__opened = []; window.open = u => { window.__opened.push(u); return null; }; });
  await page.getByRole("button", { name: /Enviar por WhatsApp/ }).click();
  expect(await page.evaluate(() => window.__opened.length)).toBe(0);
  expect(await page.locator("#f-nombre").evaluate(el => el.validity.valueMissing)).toBe(true);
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
  const imgs = await page.$$eval("main img, nav img, footer img", els => els.map(i => ({
    src: i.getAttribute("src"), alt: i.getAttribute("alt"), w: i.getAttribute("width"), h: i.getAttribute("height"), lazy: i.getAttribute("loading"),
  })));
  expect(imgs.length).toBe(79);
  for (const i of imgs) {
    expect(i.alt, i.src).not.toBeNull();
    expect(i.w && i.h, i.src).toBeTruthy();
    expect(i.src).toMatch(/\.webp$/);
  }
  const eager = imgs.filter(i => i.lazy !== "lazy").map(i => i.src);
  expect(eager).toEqual(["assets/img/logo.webp", "assets/img/fachada.webp"]);
});

test("initial page weight is under 1.5 MB", async ({ page }) => {
  let bytes = 0;
  page.on("response", async r => {
    try { bytes += (await r.body()).length; } catch { /* redirects have no body */ }
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(bytes).toBeLessThan(1.5 * 1024 * 1024);
});

test("touch targets are at least 44x44 px on mobile", async ({ page }) => {
  await page.setViewportSize(MOBILE);
  await page.goto("/");
  const small = await page.$$eval("#burger, #themeToggle, .filtro, .btn, .fab, .field input, .field select, .social-link", els =>
    els.filter(e => e.offsetParent !== null || e.classList.contains("fab"))
      .map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 30), w: r.width, h: r.height }; })
      .filter(r => r.w < 44 || r.h < 44));
  expect(small).toEqual([]);
});

test("reduced motion: content is visible without animations", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  const hidden = await page.$$eval(".rv", els => els.filter(e => getComputedStyle(e).opacity !== "1").length);
  expect(hidden).toBe(0);
  const anim = await page.$eval(".marquee-track", e => getComputedStyle(e).animationName);
  expect(anim).toBe("none");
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

test("Outfit font is self-hosted and no third-party font requests are made", async ({ page }) => {
  const external = [];
  page.on("request", r => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) external.push(r.url()); });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() => document.fonts.check('800 16px "Outfit"') && [...document.fonts].some(f => f.family.replace(/"/g, "") === "Outfit" && f.status === "loaded"));
  expect(loaded).toBe(true);
  expect(external).toEqual([]);
});

test("footer legal line uses the full width", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const lines = await page.$eval(".f-bottom p", p => Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight)));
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

// Pick a service in the "all services" panel (which also pauses autoplay)
async function pickService(page, title) {
  await page.locator(".svc-open").click();
  await page.locator(".svc-tabs").getByRole("button", { name: title, exact: true }).click();
  await expect(page.locator(".svc-panel")).toBeHidden();
}

// Bring a service card to the centre of the carousel and open its gallery
async function openService(page, id) {
  const card = page.locator(`.svc-card[data-gal="${id}"]`);
  const title = await card.getAttribute("data-title");
  await pickService(page, title);
  await expect(card).toHaveClass(/\bon\b/);
  await card.click();
  return card;
}

test.describe("category galleries", () => {
  const CATS = ["almanaques", "bolsas-kraft", "cajas-con-tu-logo", "cirios-velas-y-velones", "llaveros-y-souvenirs", "invitaciones", "cuadros-de-promocion", "diseno-grafico",
    "impresiones-y-copias", "diagramacion", "sellos", "serigrafia", "enmicados", "empastados", "corte-y-anillado", "tarjetas-y-volantes",
    "placas-de-reconocimiento", "copas-personalizadas", "imagenes-de-santos", "sobres-y-folders", "agendas", "libros-contables",
    "cintas-de-embalaje-y-film", "escaneos", "tipeos", "creacion-de-paginas-web", "videos-promocionales", "diplomas"];

  test("the service carousel has one gallery card per material folder, and no separate gallery section", async ({ page }) => {
    await page.goto("/");
    const ids = await page.$$eval(".servicios .svc-track .svc-card", bs => bs.map(b => b.tagName + ":" + b.dataset.gal));
    expect(ids).toEqual(CATS.map(c => "BUTTON:" + c));
    await expect(page.locator("#trabajos")).toHaveCount(0);
    await expect(page.locator('a[href="#trabajos"]')).toHaveCount(0);
    // Every service now has its own gallery card: the plain list of services is gone
    await expect(page.locator(".chips")).toHaveCount(0);
  });

  test("the new services open their own photo galleries", async ({ page }) => {
    await page.goto("/");
    await page.locator(".svc-stage").scrollIntoViewIfNeeded();
    for (const [id, n] of [["sellos", 7], ["serigrafia", 3], ["corte-y-anillado", 2], ["empastados", 1], ["tarjetas-y-volantes", 2], ["placas-de-reconocimiento", 6], ["sobres-y-folders", 4], ["diplomas", 11], ["copas-personalizadas", 3]]) {
      await openService(page, id);
      await expect(page.locator("#gal")).toBeVisible();
      await expect(page.locator("#gal img")).toHaveCount(n);
      await page.keyboard.press("Escape");
      await expect(page.locator("#gal")).toBeHidden();
    }
  });

  test("the promo videos service plays its 3 sample videos, with sound, and can be asked for in the form", async ({ page }) => {
    await page.goto("/");
    await page.locator(".svc-stage").scrollIntoViewIfNeeded();
    await expect(page.locator("#servicios li", { hasText: "Vídeos promocionales" })).toHaveCount(1);
    await openService(page, "videos-promocionales");
    await expect(page.locator("#gal")).toBeVisible();
    await expect(page.locator("#galBody .gal-thumb")).toHaveCount(3);
    await page.locator("#galBody .gal-thumb").first().click();
    const v = page.locator("#galMedia video");
    await expect(v).toBeVisible();
    await expect.poll(() => v.evaluate(e => e.readyState)).toBeGreaterThan(0);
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
      if (!parts.length) continue; // PDF catalogs (pages) describe themselves differently
      await expect(page.locator(`.svc-card[data-gal="${c.id}"] small`), c.id).toHaveText(parts.join(" · "));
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
    await expect(thumbs).toHaveCount(5);
    await expect(page.locator("#galBody .gal-play")).toHaveCount(1);
    await thumbs.first().click();
    await expect(page.locator("#galView")).toBeVisible();
    await expect(page.locator("#galMedia img")).toHaveAttribute("alt", "Bolsas kraft — foto 1");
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
    await expect(page.locator("#galBody .gal-group h3")).toHaveCount(3);
    await expect(page.locator("#galBody .gal-thumb")).toHaveCount(128);
    await page.locator("#galBody .gal-thumb").nth(41).click();
    await expect(page.locator("#galMedia img")).toHaveAttribute("alt", "Catálogo de matrimonio — página 1");
  });

  test("gallery does not load anything until opened, beyond the carousel cover thumbnails", async ({ page }) => {
    const requested = [];
    page.on("request", r => { if (r.url().includes("/assets/galeria/")) requested.push(new URL(r.url()).pathname.slice(1)); });
    await page.goto("/", { waitUntil: "networkidle" });
    const covers = await page.$$eval(".svc-card img", imgs => imgs.map(i => i.getAttribute("src")));
    expect(covers).toHaveLength(28);
    // Covers are light thumbnails, or catalog photos already shown elsewhere on the page
    expect(covers.every(c => /-mini\.webp$/.test(c) || /^assets\/img\/cuadro-/.test(c))).toBe(true);
    expect(requested.filter(u => !covers.includes(u))).toEqual([]);
  });

  for (const viewport of [{ width: 375, height: 800 }, { width: 1440, height: 900 }]) {
    test(`open gallery has no serious axe violations at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await openService(page, "cajas-con-tu-logo");
      await expect(page.locator("#galBody .gal-thumb")).toHaveCount(5);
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

for (const width of [1024, 1199, 1200, 1280, 1440]) {
  test(`navigation bar fits inside the screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const outside = await page.$$eval(".nav .wrap > *", (els, w) => els
      .filter(e => getComputedStyle(e).display !== "none")
      .filter(e => e.getBoundingClientRect().right > w).map(e => e.className), width);
    expect(outside).toEqual([]);
  });
}

test.describe("hero almanac campaign scenes", () => {
  const ALMANAC_WA = "wa.me/51999759353?text=Hola%2C%20quiero%20cotizar%20almanaques%202027%20para%20mi%20negocio.";

  test("seven scenes, only the first visible, still one h1", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#inicio .scene")).toHaveCount(7);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator('#inicio .scene[data-scene="0"]')).toBeVisible();
    for (const i of [1, 2, 3, 4, 5, 6]) {
      const s = page.locator(`#inicio .scene[data-scene="${i}"]`);
      await expect(s).toHaveAttribute("aria-hidden", "true");
      await expect(s).toHaveAttribute("inert", "");
    }
  });

  test("hero videos are muted, inline, not preloaded, and nothing is downloaded at load", async ({ page }) => {
    const videoRequests = [];
    page.on("request", r => { if (r.url().includes("/assets/video/") && r.url().endsWith(".mp4")) videoRequests.push(r.url()); });
    await page.goto("/", { waitUntil: "networkidle" });
    const vids = await page.$$eval("#inicio video", vs => vs.map(v => ({ muted: v.muted, inline: v.hasAttribute("playsinline"), preload: v.getAttribute("preload"), src: v.getAttribute("src"), poster: v.getAttribute("poster") })));
    expect(vids).toHaveLength(3);
    for (const v of vids) {
      expect(v.muted).toBe(true);
      expect(v.inline).toBe(true);
      expect(v.preload).toBe("none");
      expect(v.src).toBeNull();
      expect(v.poster).toMatch(/\.webp$/);
    }
    expect(videoRequests).toEqual([]);
  });

  test("progress bars jump to a scene; the last one shows the big almanac CTA", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Ver escena 4/ }).click();
    const last = page.locator('#inicio .scene[data-scene="3"]');
    await expect(last).toBeVisible();
    await expect(last).not.toHaveAttribute("aria-hidden", "true");
    const cta = last.getByRole("link", { name: /Cotizar almanaques por WhatsApp/ });
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute("href", "https://" + ALMANAC_WA);
    await expect(page.locator("#inicio")).toHaveAttribute("data-scene", "3");
    await expect(page.locator('#inicio .scene[data-scene="0"]')).toHaveAttribute("aria-hidden", "true");
  });

  test("teaser in the first scene opens the campaign", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Campaña Almanaques 2027/ }).click();
    await expect(page.locator("#inicio")).toHaveAttribute("data-scene", "1");
  });

  test("scenes advance automatically and the pause button stops them", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    const hero = page.locator("#inicio");
    await page.mouse.move(5, 5);
    await page.clock.runFor(15100);
    await expect(hero).toHaveAttribute("data-scene", "1");
    await page.locator("#scenePause").click();
    await expect(page.locator("#scenePause")).toHaveAttribute("aria-pressed", "true");
    await page.mouse.move(5, 5);
    await page.clock.runFor(20000);
    await expect(hero).toHaveAttribute("data-scene", "1");
    await page.locator("#scenePause").click();
    await page.mouse.move(5, 5);
    await page.locator("#scenePause").blur();
    await page.clock.runFor(15100);
    await expect(hero).toHaveAttribute("data-scene", "2");
  });

  test("advances on its own from the very first scene, even with the mouse over it or reduced motion", async ({ browser }) => {
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const context = await browser.newContext({ reducedMotion, viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();
      await page.clock.install();
      await page.goto("/");
      const hero = page.locator("#inicio");
      await page.mouse.move(700, 500); // pointer resting on the hero
      await page.clock.runFor(15100);
      await expect(hero, reducedMotion).toHaveAttribute("data-scene", "1");
      await expect(page.locator("#scenePause")).toHaveAttribute("aria-pressed", "false");
      // Clicking a progress bar must not leave it stuck afterwards
      await page.getByRole("button", { name: /Ver escena 3/ }).click();
      await page.clock.runFor(15100);
      await expect(hero, reducedMotion).toHaveAttribute("data-scene", "3");
      await context.close();
    }
  });

  test("subtle arrows move to the previous and next scene, wrapping around", async ({ page }) => {
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const hero = page.locator("#inicio");
      const next = page.getByRole("button", { name: "Escena siguiente" });
      const prev = page.getByRole("button", { name: "Escena anterior" });
      await expect(next).toBeVisible();
      await expect(prev).toBeVisible();
      await next.click();
      await expect(hero).toHaveAttribute("data-scene", "1");
      await prev.click();
      await prev.click();
      await expect(hero).toHaveAttribute("data-scene", "6");
      const box = await next.boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
  });

  test("'Mira el catálogo' in the campaign scenes opens the 2027 catalog", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Ver escena 2/ }).click();
    const btn = page.locator('#inicio .scene[data-scene="1"] [data-catalogo]');
    await expect(btn).toHaveText("Mira el catálogo");
    await btn.click();
    await expect(page.locator("#cat")).toBeVisible();
    await expect(page.locator("#catCount")).toHaveText(/^Página 1 de 66$/);
    await page.keyboard.press("Escape");
    await expect(page.locator("#cat")).toBeHidden();
    await expect(btn).toBeFocused();
    // The almanac gallery is still one tap away from the services carousel
    await expect(page.locator('.svc-card[data-gal="almanaques"] small')).toHaveText("1 foto · 3 vídeos");
  });

  test("after the campaign, scene 5 shows the web pages ad, scene 6 the opening hours ad and scene 7 the payment ad", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Ver escena 5: Páginas web" }).click();
    const web = page.locator('#inicio .scene[data-scene="4"]');
    await expect(web).toBeVisible();
    await expect(web.locator(".cartel-zoom img")).toHaveAttribute("src", "assets/img/anuncio-paginas-web.webp");
    await expect(web.locator(".cartel-zoom img")).toHaveAttribute("alt", /tu negocio ahora en internet/);
    await expect(web.getByRole("link", { name: /Quiero mi página web/ })).toHaveAttribute("href", /wa\.me\/51999759353\?text=/);
    // Tapping the ad opens it large in the viewer, without prev/next arrows; Escape returns to the ad
    const zoom = web.locator(".cartel-zoom");
    await zoom.click();
    const lb = page.locator("#lb");
    await expect(lb).toHaveClass(/open/);
    await expect(lb).toHaveClass(/lb-wide/);
    await expect(page.locator("#lbImg")).toHaveAttribute("src", /anuncio-paginas-web\.webp$/);
    await expect(page.locator("#lbPrev")).toBeHidden();
    await expect(page.locator("#lbWa")).toHaveAttribute("href", /wa\.me\/51999759353\?text=/);
    await page.keyboard.press("Escape");
    await expect(lb).not.toHaveClass(/open/);
    await expect(zoom).toBeFocused();
    await page.getByRole("button", { name: "Ver escena 6: Horario" }).click();
    const hours = page.locator('#inicio .scene[data-scene="5"]');
    await expect(hours).toBeVisible();
    await expect(hours).toContainText("Estamos atendiendo");
    await expect(hours).toContainText("8:00 a.m. a 8:00 p.m.");
    await expect(hours.locator("img")).toHaveAttribute("src", "assets/img/anuncio-horario.webp");
    await expect(hours.getByRole("link", { name: /Cómo llegar/ })).toHaveAttribute("href", "https://maps.app.goo.gl/oevsQRWjF39uYiZ79");
    await page.getByRole("button", { name: "Ver escena 7: Pagos" }).click();
    const pay = page.locator('#inicio .scene[data-scene="6"]');
    await expect(pay).toBeVisible();
    await expect(pay).toContainText("RUC 20554569847");
    await expect(pay.locator(".accounts dd")).toHaveText(["191-2163491-0-43", "00219100216349104350", "0011-0345-0200665607"]);
    await expect(pay.locator("img")).toHaveAttribute("src", "assets/img/anuncio-pagos.webp");
    for (const img of ["anuncio-paginas-web.webp", "anuncio-horario.webp", "anuncio-pagos.webp"]) {
      expect((await page.request.get("/assets/img/" + img)).status()).toBe(200);
    }
    // The last scene wraps around to the first one
    await page.getByRole("button", { name: "Escena siguiente" }).click();
    await expect(page.locator("#inicio")).toHaveAttribute("data-scene", "0");
  });

  test("on a phone, the enlarged web pages ad is double size, can be swiped sideways and passes axe", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.getByRole("button", { name: "Ver escena 5: Páginas web" }).click();
    await expect(page.locator(".cartel-hint")).toBeVisible();
    await page.locator(".cartel-zoom").click();
    const pic = page.locator("#lb .lb-pic");
    await expect(page.locator("#lb .lb-hint")).toBeVisible();
    const { scrollW, clientW, start } = await pic.evaluate(e => ({ scrollW: e.scrollWidth, clientW: e.clientWidth, start: e.scrollLeft }));
    expect(scrollW).toBeGreaterThan(clientW * 1.8);
    expect(start).toBe(0);
    await expect(pic).toHaveAttribute("tabindex", "0");
    const results = await new AxeBuilder({ page }).include("#lb").analyze();
    expect(results.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    // Promotions keep the normal viewer: no swipe strip, no hint
    await page.keyboard.press("Escape");
    await page.locator(".promo").first().click();
    await expect(page.locator("#lb .lb-hint")).toBeHidden();
    await expect(pic).not.toHaveAttribute("tabindex", "0");
  });

  for (const scene of [1, 2, 3, 4, 5, 6]) {
    test(`scene ${scene + 1} has no serious axe violations and no horizontal scroll on mobile`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 800 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await page.getByRole("button", { name: new RegExp(`Ver escena ${scene + 1}`) }).click();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      const results = await new AxeBuilder({ page }).include("#inicio").analyze();
      expect(results.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    });
  }
});

test.describe("hero video sound", () => {
  test("videos start muted; the sound button and the hint turn sound on and off", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Ver escena 2/ }).click();
    const hint = page.locator('#inicio .scene[data-scene="1"] .sound-hint');
    await expect(hint).toBeVisible();
    const sound = page.locator("#sceneSound");
    await expect(sound).toHaveAttribute("aria-pressed", "false");
    await hint.click();
    await expect(sound).toHaveAttribute("aria-pressed", "true");
    await expect(sound).toHaveAttribute("aria-label", "Silenciar");
    await expect(hint).toBeHidden();
    const v1 = page.locator('#inicio .scene[data-scene="1"] video');
    expect(await v1.evaluate(v => v.muted)).toBe(false);
    await page.getByRole("button", { name: /Ver escena 3/ }).click();
    expect(await page.locator('#inicio .scene[data-scene="2"] video').evaluate(v => v.muted)).toBe(false);
    await sound.click();
    await expect(sound).toHaveAttribute("aria-pressed", "false");
    expect(await page.$$eval("#inicio video", vs => vs.every(v => v.muted))).toBe(true);
  });

  test("hero clips and gallery videos carry an audio track", async ({ page }) => {
    await page.goto("/");
    await openService(page, "almanaques");
    await page.locator("#galBody .gal-thumb").nth(1).click();
    const v = page.locator("#galMedia video");
    await expect(v).toHaveAttribute("controls", "");
    expect(await v.evaluate(el => el.muted)).toBe(false);
  });
});

test.describe("service carousel", () => {
  const active = page => page.locator(".svc-card.on");
  const activeColor = page => page.$$eval(".svc-color", els => els.findIndex(e => e.classList.contains("on")));
  const pill = (page, name) => page.locator(".svc-tabs").getByRole("button", { name, exact: true });
  const PILLS = ["Almanaques", "Bolsas kraft", "Cajas con tu logo", "Cirios, velas y velones", "Llaveros y souvenirs", "Invitaciones", "Cuadros de promoción", "Diseño gráfico",
    "Impresiones y copias", "Diagramación", "Sellos", "Serigrafía", "Enmicados", "Empastados", "Corte y anillado", "Tarjetas y volantes",
    "Placas de reconocimiento", "Copas personalizadas", "Imágenes de santos", "Sobres y folders", "Agendas", "Libros contables",
    "Cintas de embalaje y film", "Escaneos", "Tipeos", "Creación de páginas web", "Vídeos promocionales", "Diplomas"];

  test("a single button opens every service as icons; picking one jumps to its card without opening the gallery", async ({ page }) => {
    await page.goto("/");
    await page.locator(".svc-stage").scrollIntoViewIfNeeded();
    const open = page.getByRole("button", { name: /todos los servicios/ });
    await expect(open).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator(".svc-panel")).toBeHidden();
    await open.click();
    await expect(open).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(".svc-tabs .svc-dot")).toHaveText(PILLS);
    await expect(page.locator(".svc-tabs .svc-dot .svc-app svg")).toHaveCount(PILLS.length);
    const order = await page.$$eval(".svc-card", els => els.map(e => e.dataset.title));
    expect(order).toEqual(PILLS);
    await pill(page, "Invitaciones").click();
    await expect(page.locator(".svc-panel")).toBeHidden();
    await expect(open).toHaveAttribute("aria-expanded", "false");
    await expect(active(page)).toHaveAttribute("data-gal", "invitaciones");
    await expect(active(page)).toBeFocused();
    await expect(page.locator(".svc-dot", { hasText: "Invitaciones" })).toHaveAttribute("aria-current", "true");
    await expect(page.locator(".svc-tabs [aria-current]")).toHaveCount(1);
    await expect(page.locator("#gal")).toBeHidden();
  });

  test("on desktop every service icon fits inside the open board", async ({ page }) => {
    await page.goto("/");
    await page.locator(".svc-stage").scrollIntoViewIfNeeded();
    await page.locator(".svc-open").click();
    await page.waitForFunction(() => document.querySelector(".svc-panel").getAnimations({ subtree: true }).length === 0);
    const panel = await page.locator(".svc-panel").boundingBox();
    const boxes = await page.locator(".svc-tabs > button").evaluateAll(els => els.map(e => e.getBoundingClientRect().toJSON()));
    expect(boxes).toHaveLength(PILLS.length + 1);
    for (const b of boxes) {
      expect(b.top).toBeGreaterThanOrEqual(panel.y);
      expect(b.bottom).toBeLessThanOrEqual(panel.y + panel.height);
    }
    await page.keyboard.press("Escape");
    await expect(page.locator(".svc-stage")).toHaveAttribute("style", /^(?!.*min-height)/);
  });

  test("the services panel closes with its centre button, Escape or tabbing out, and focus returns to the launcher", async ({ page }) => {
    await page.goto("/");
    await page.locator(".svc-stage").scrollIntoViewIfNeeded();
    const open = page.locator(".svc-open");
    await open.click();
    await expect(pill(page, "Almanaques")).toBeFocused();
    await page.getByRole("button", { name: "Cerrar la lista de servicios" }).click();
    await expect(page.locator(".svc-panel")).toBeHidden();
    await expect(open).toBeFocused();
    await open.press("Enter");
    await expect(page.locator(".svc-panel")).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(active(page)).toHaveAttribute("data-gal", "almanaques");
    await page.keyboard.press("Escape");
    await expect(page.locator(".svc-panel")).toBeHidden();
    await expect(open).toBeFocused();
    await open.press("Enter");
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator(".svc-panel")).toBeHidden();
  });

  test("on mobile the services panel shows four icons per row inside the stage, with the close button in the corner", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/");
    await page.locator(".svc-stage").scrollIntoViewIfNeeded();
    await page.locator(".svc-open").click();
    await page.waitForFunction(() => document.querySelector(".svc-panel").getAnimations({ subtree: true }).length === 0);
    const stage = await page.locator(".svc-stage").boundingBox();
    const boxes = await page.locator(".svc-tabs > button").evaluateAll(els => els.map(e => e.getBoundingClientRect().toJSON()));
    expect(boxes).toHaveLength(PILLS.length + 1);
    for (const b of boxes) {
      expect(b.left).toBeGreaterThanOrEqual(stage.x);
      expect(b.right).toBeLessThanOrEqual(stage.x + stage.width);
      expect(b.width).toBeGreaterThanOrEqual(44);
      expect(b.height).toBeGreaterThanOrEqual(44);
    }
    const panel = await page.locator(".svc-panel").boundingBox();
    for (const b of boxes) {
      expect(b.top).toBeGreaterThanOrEqual(panel.y);
      expect(b.bottom).toBeLessThanOrEqual(panel.y + panel.height);
    }
    expect(new Set(boxes.slice(0, PILLS.length).map(b => Math.round(b.top))).size).toBe(Math.ceil(PILLS.length / 4));
    const close = boxes[PILLS.length];
    expect(close.right).toBeGreaterThan(panel.x + panel.width - 60);
    expect(close.top).toBeLessThan(panel.y + 60);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(MOBILE.width);
  });

  test("autoplay stops for good once the visitor picks a service", async ({ page }) => {
    await page.goto("/");
    await page.locator(".svc-stage").scrollIntoViewIfNeeded();
    await pickService(page, "Cajas con tu logo");
    await page.mouse.move(1, 1);
    await page.locator("body").evaluate(() => document.activeElement.blur());
    await page.waitForTimeout(4500);
    await expect(active(page)).toHaveAttribute("data-gal", "cajas-con-tu-logo");
  });

  test("arrows, keys and dots move the deck, the stage colour and the current dot", async ({ page }) => {
    await page.goto("/");
    const stage = page.locator(".svc-stage");
    await stage.scrollIntoViewIfNeeded();
    await expect(active(page)).toHaveAttribute("data-gal", "almanaques");
    await expect(page.locator(".svc-card[inert]")).toHaveCount(PILLS.length - 3);
    await page.getByRole("button", { name: "Servicio siguiente" }).click();
    await expect(active(page)).toHaveAttribute("data-gal", "bolsas-kraft");
    expect(await activeColor(page)).toBe(1);
    await expect(page.locator(".svc-dot", { hasText: "Bolsas kraft" })).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("ArrowRight");
    await expect(active(page)).toHaveAttribute("data-gal", "cajas-con-tu-logo");
    await page.keyboard.press("ArrowLeft");
    await expect(active(page)).toHaveAttribute("data-gal", "bolsas-kraft");
    await pickService(page, "Cuadros de promoción");
    await expect(active(page)).toHaveAttribute("data-gal", "cuadros-de-promocion");
    expect(await activeColor(page)).toBe(6);
    await page.getByRole("button", { name: "Servicio siguiente" }).click();
    await expect(active(page)).toHaveAttribute("data-gal", "diseno-grafico");
    await pickService(page, "Diplomas");
    await expect(active(page)).toHaveAttribute("data-gal", "diplomas");
    await page.getByRole("button", { name: "Servicio siguiente" }).click();
    await expect(active(page)).toHaveAttribute("data-gal", "almanaques");
    await page.getByRole("button", { name: "Servicio anterior" }).click();
    await expect(active(page)).toHaveAttribute("data-gal", "diplomas");
  });

  test("plays on its own once visible", async ({ page }) => {
    await page.goto("/");
    await page.locator(".svc-stage").scrollIntoViewIfNeeded();
    await page.mouse.move(1, 1);
    await expect(active(page)).toHaveAttribute("data-gal", "almanaques");
    await expect(active(page)).toHaveAttribute("data-gal", "bolsas-kraft", { timeout: 6000 });
  });

  test("does not play on its own with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.locator(".svc-stage").scrollIntoViewIfNeeded();
    await page.mouse.move(1, 1);
    await page.waitForTimeout(4500);
    await expect(active(page)).toHaveAttribute("data-gal", "almanaques");
  });

  test("swipes on touch screens without opening a gallery", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/");
    const track = page.locator(".svc-track");
    await track.scrollIntoViewIfNeeded();
    const swipe = async (from, to) => {
      await page.locator(".svc-card.on").dispatchEvent("pointerdown", { pointerType: "touch", clientX: from, bubbles: true });
      await page.locator(".svc-card.on").dispatchEvent("pointerup", { pointerType: "touch", clientX: to, bubbles: true });
      await page.locator(".svc-card.on").dispatchEvent("click", { bubbles: true });
    };
    await swipe(300, 120);
    await expect(active(page)).toHaveAttribute("data-gal", "bolsas-kraft");
    await expect(page.locator("#gal")).toBeHidden();
    await swipe(80, 300);
    await expect(active(page)).toHaveAttribute("data-gal", "almanaques");
    await expect(page.locator("#gal")).toBeHidden();
  });

  for (const viewport of [MOBILE, { width: 1440, height: 900 }]) {
    test(`has no serious axe violations at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await scrollAll(page);
      await page.locator(".svc-stage").scrollIntoViewIfNeeded();
      const results = await new AxeBuilder({ page }).include(".svc-stage").analyze();
      expect(results.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
      await page.locator(".svc-open").click();
      const open = await new AxeBuilder({ page }).include(".svc-stage").analyze();
      expect(open.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    });
  }
});

test.describe("calendar catalog 2027", () => {
  const DESKTOP = { width: 1440, height: 900 };
  const count = page => page.locator("#catCount");
  const pageSrc = (n) => `assets/catalogo/pagina-${String(n).padStart(2, "0")}.webp`;

  test("all 66 pages and thumbnails exist, page 1 is our own cover and the supplier's last pages are gone", async ({ page }) => {
    for (let n = 1; n <= 66; n++) {
      for (const f of [pageSrc(n), pageSrc(n).replace(".webp", "-mini.webp")]) {
        const res = await page.request.get("/" + f);
        expect(res.status(), f).toBe(200);
      }
    }
    expect((await page.request.get("/assets/catalogo/pagina-67.webp")).status()).toBe(404);
    // Our cover is 1162x1354, the supplier's pages are 1400 wide
    await page.goto("/");
    const widths = await page.evaluate(async srcs => Promise.all(srcs.map(s => new Promise(r => {
      const i = new Image(); i.onload = () => r(i.naturalWidth); i.src = s;
    }))), [pageSrc(1), pageSrc(2)]);
    expect(widths).toEqual([1162, 1400]);
  });

  test("catalog pages are not downloaded until the viewer opens, and then only nearby pages", async ({ page }) => {
    const requested = [];
    page.on("request", r => { if (/\/assets\/catalogo\/pagina-\d+\.webp/.test(r.url())) requested.push(r.url()); });
    await page.goto("/", { waitUntil: "networkidle" });
    await scrollAll(page);
    expect(requested).toEqual([]);
    await page.locator("#calendarios-2027 .btn-cat").click();
    await expect(page.locator("#cat")).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(requested.length).toBeGreaterThan(0);
    expect(requested.length).toBeLessThanOrEqual(5);
  });

  test("book mode on desktop: cover alone, then two pages per spread, with arrows, keys, Home and End", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");
    await page.locator("#calendarios-2027 .btn-cat").click();
    await expect(count(page)).toHaveText("Página 1 de 66");
    await expect(page.locator("#catPrev")).toBeDisabled();
    await expect(page.locator(".cat-right img")).toHaveAttribute("src", pageSrc(1));
    await page.locator("#catNext").click();
    await expect(count(page)).toHaveText("Páginas 2 y 3 de 66");
    await expect(page.locator(".cat-left img")).toHaveAttribute("src", pageSrc(2));
    await expect(page.locator(".cat-right img")).toHaveAttribute("src", pageSrc(3));
    await page.keyboard.press("ArrowRight");
    await expect(count(page)).toHaveText("Páginas 4 y 5 de 66");
    await page.keyboard.press("ArrowLeft");
    await expect(count(page)).toHaveText("Páginas 2 y 3 de 66");
    await page.keyboard.press("End");
    await expect(count(page)).toHaveText("Página 66 de 66");
    await expect(page.locator("#catNext")).toBeDisabled();
    await page.keyboard.press("Home");
    await expect(count(page)).toHaveText("Página 1 de 66");
    await expect(page).toHaveURL(/#catalogo-1$/);
  });

  test("one page at a time on phones, turning by swipe and by tapping the page", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/");
    await page.locator("#calendarios-2027 .btn-cat").click();
    await expect(count(page)).toHaveText("Página 1 de 66");
    const book = page.locator("#catBook");
    const box = await book.boundingBox();
    await book.dispatchEvent("pointerdown", { pointerType: "touch", clientX: box.x + box.width - 20, bubbles: true });
    await book.dispatchEvent("pointerup", { pointerType: "touch", clientX: box.x + 20, bubbles: true });
    await book.dispatchEvent("click", { clientX: box.x + 20, bubbles: true });
    await expect(count(page)).toHaveText("Página 2 de 66");
    await page.mouse.click(box.x + box.width * .8, box.y + box.height / 2);
    await expect(count(page)).toHaveText("Página 3 de 66");
    await page.mouse.click(box.x + box.width * .2, box.y + box.height / 2);
    await expect(count(page)).toHaveText("Página 2 de 66");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("index jumps to a section; WhatsApp quotes the page being viewed", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");
    await page.locator("#calendarios-2027 .btn-cat").click();
    await page.locator("#catIndexBtn").click();
    await expect(page.locator("#catIndex")).toBeVisible();
    await expect(page.locator("#catThumbs .cat-thumb")).toHaveCount(66);
    await page.locator(".cat-sec", { hasText: "Imágenes 2027" }).click();
    await expect(page.locator("#catIndex")).toBeHidden();
    await expect(count(page)).toHaveText("Páginas 36 y 37 de 66");
    const wa = decodeURIComponent(await page.locator("#catWa").getAttribute("href"));
    expect(wa).toContain("wa.me/51999759353");
    expect(wa).toContain("me interesa lo de las páginas 36 y 37.");
  });

  test("zoom shows the visible pages large and Escape steps back layer by layer", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/#catalogo-10");
    await expect(page.locator("#cat")).toBeVisible();
    await expect(count(page)).toHaveText("Páginas 10 y 11 de 66");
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
      await page.goto("/#catalogo-20");
      const first = page.getByRole("button", { name: "Ir a la portada" });
      const last = page.getByRole("button", { name: "Ir a la última página" });
      await last.click();
      await expect(count(page)).toHaveText("Página 66 de 66");
      await expect(last).toBeDisabled();
      await expect(page.locator("#catNext")).toBeDisabled();
      await first.click();
      await expect(count(page)).toHaveText("Página 1 de 66");
      await expect(first).toBeDisabled();
      await expect(last).toBeEnabled();
      // All five controls fit on the screen without overlapping
      const boxes = await page.$$eval(".cat-foot > *", els => els.map(e => e.getBoundingClientRect()).map(r => [r.left, r.right]));
      expect(boxes[0][0]).toBeGreaterThanOrEqual(0);
      expect(boxes[boxes.length - 1][1]).toBeLessThanOrEqual(viewport.width);
      for (let i = 1; i < boxes.length; i++) expect(boxes[i][0]).toBeGreaterThanOrEqual(boxes[i - 1][1]);
    });
  }

  test("turns pages without the flip animation when reduced motion is on", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#catalogo-2");
    await page.locator("#catNext").click();
    await expect(count(page)).toHaveText("Páginas 4 y 5 de 66");
    await expect(page.locator(".cat-leaf")).toHaveClass("cat-leaf");
    expect(await page.evaluate(() => document.querySelector(".cat-leaf").getAnimations().length)).toBe(0);
  });

  test("shared links open the right page; the cover in the last hero scene opens the catalog", async ({ page }) => {
    await page.goto("/#catalogo-99");
    await expect(page.locator("#cat")).toBeVisible();
    await page.locator("#catClose").click();
    await page.goto("/");
    await page.getByRole("button", { name: /Ver escena 4/ }).click();
    await page.getByRole("button", { name: "Ábreme: catálogo de calendarios 2027" }).first().click();
    await expect(page.locator("#cat")).toBeVisible();
    await expect(page.locator("#catClose")).toBeFocused();
  });

  for (const viewport of [MOBILE, DESKTOP]) {
    test(`viewer and band have no serious axe violations at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await scrollAll(page);
      let results = await new AxeBuilder({ page }).include("#calendarios-2027").analyze();
      expect(results.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
      await page.locator("#calendarios-2027 .btn-cat").click();
      await page.locator("#catIndexBtn").click();
      results = await new AxeBuilder({ page }).include("#cat").analyze();
      expect(results.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    });
  }
});

test.describe("catalog visibility", () => {
  const strip = page => page.locator(".camp-strip-btn");
  const float = page => page.locator("#catFloat");

  for (const viewport of [MOBILE, { width: 1440, height: 900 }]) {
    test(`the red campaign strip is the very first thing on the page at ${viewport.width}px and opens the catalog`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      expect(await page.evaluate(() => document.body.firstElementChild.className)).toBe("camp-strip");
      const box = await strip(page).boundingBox();
      expect(box.y).toBe(0);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      await expect(strip(page)).toContainText("Catálogo de calendarios 2027");
      await strip(page).click();
      await expect(page.locator("#cat")).toBeVisible();
      await expect(page.locator("#catCount")).toHaveText("Página 1 de 66");
      await page.keyboard.press("Escape");
      await expect(strip(page)).toBeFocused();
    });

    test(`the floating mini cover shows up, opens the catalog and stays clear of WhatsApp at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expect(float(page)).toBeVisible();
      const [f, wa] = await Promise.all([float(page).boundingBox(), page.locator("a.fab").boundingBox()]);
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(f.x + f.width).toBeLessThan(wa.x);
      await page.getByRole("button", { name: "Catálogo 2027: ábrelo" }).click();
      await expect(page.locator("#cat")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "Catálogo 2027: ábrelo" })).toBeFocused();
    });
  }

  test("the mini cover is bigger on desktop than on phones and its label stays on screen", async ({ page }) => {
    const sizes = {};
    for (const viewport of [MOBILE, { width: 1440, height: 900 }]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expect(float(page)).toBeVisible();
      await page.waitForTimeout(2000);
      const img = await page.locator(".cat-float-open img").boundingBox();
      const tag = await page.locator(".cat-float-tag").boundingBox();
      sizes[viewport.width] = img.width;
      expect(tag.y + tag.height).toBeLessThanOrEqual(viewport.height);
    }
    expect(sizes[1440]).toBeGreaterThanOrEqual(100);
    expect(sizes[MOBILE.width]).toBeLessThan(75);
  });

  test("closing the mini cover hides it for the rest of the visit", async ({ page }) => {
    await page.goto("/");
    await expect(float(page)).toBeVisible();
    await page.getByRole("button", { name: "Ocultar catálogo" }).click();
    await expect(float(page)).toBeHidden();
    await page.reload();
    await expect(float(page)).toBeHidden();
    // The strip is still there to reach the catalog
    await expect(strip(page)).toBeVisible();
  });

  test("the mini cover steps aside while the mobile menu is open", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/");
    await expect(float(page)).toBeVisible();
    await page.locator("#burger").click();
    await expect(float(page)).toHaveCSS("pointer-events", "none");
    await page.locator("#burger").click();
    await expect(float(page)).not.toHaveCSS("pointer-events", "none");
  });

  for (const viewport of [MOBILE, { width: 1440, height: 900 }]) {
    test(`strip and mini cover have no serious axe violations at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await expect(float(page)).toBeVisible();
      const results = await new AxeBuilder({ page }).include(".camp-strip").include("#catFloat").analyze();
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
    page.on("request", r => { if (r.resourceType() === "media" || /\.(mp3|ogg|wav|m4a)$/.test(r.url())) audioFiles.push(r.url()); });
    await page.goto("/#catalogo-1");
    await expect(page.locator("#cat")).toBeVisible();
    await expect(page.locator("#catSoundBtn")).toHaveAttribute("aria-pressed", "true");
    expect(await sounds(page)).toBe(0);
    await page.locator("#catNext").click();
    await expect.poll(() => sounds(page)).toBeGreaterThan(0);
    expect(audioFiles).toEqual([]);
  });

  test("the speaker button mutes the sound and the choice is remembered", async ({ page }) => {
    await countSounds(page);
    await page.goto("/#catalogo-1");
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
    await page.goto("/#catalogo-1");
    await expect(page.locator("#cat")).toBeVisible();
    const sizes = await page.locator(".cat-top > button, .cat-top > a").evaluateAll(els => els.map(e => e.getBoundingClientRect().width));
    for (const w of sizes) expect(w).toBeGreaterThanOrEqual(44);
    await expect(page.locator("#catTitle")).toHaveText("Catálogo de calendarios 2027");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(MOBILE.width);
  });
});

test.describe("service photo viewer on phones", () => {
  test("swiping with a finger moves between photos without closing the viewer", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/");
    await page.locator(".svc-stage").scrollIntoViewIfNeeded();
    await openService(page, "sellos");
    await page.locator("#gal .gal-thumb").first().click();
    const caption = page.locator("#galCaption");
    await expect(caption).toContainText("1 de 7");
    const swipe = async (from, to) => {
      const view = page.locator("#galView");
      await view.dispatchEvent("pointerdown", { pointerType: "touch", isPrimary: true, clientX: from, clientY: 400, bubbles: true });
      await view.dispatchEvent("pointerup", { pointerType: "touch", isPrimary: true, clientX: to, clientY: 410, bubbles: true });
      await view.dispatchEvent("click", { bubbles: true });
    };
    await swipe(300, 80);
    await expect(caption).toContainText("2 de 7");
    await expect(page.locator("#galView")).toBeVisible();
    await swipe(80, 300);
    await expect(caption).toContainText("1 de 7");
    await swipe(80, 300);
    await expect(caption).toContainText("7 de 7");
    // A small or mostly vertical move is not a swipe
    await page.locator("#galView").dispatchEvent("pointerdown", { pointerType: "touch", isPrimary: true, clientX: 200, clientY: 200, bubbles: true });
    await page.locator("#galView").dispatchEvent("pointerup", { pointerType: "touch", isPrimary: true, clientX: 250, clientY: 500, bubbles: true });
    await expect(caption).toContainText("7 de 7");
  });

  test("the Servicios label is bigger than the other section labels", async ({ page }) => {
    await page.goto("/");
    const sizes = await page.$$eval(".eyebrow", els => els.map(e => [e.textContent.trim(), parseFloat(getComputedStyle(e).fontSize)]));
    const svc = sizes.find(([t]) => t === "Servicios")[1];
    const others = sizes.filter(([t]) => t !== "Servicios").map(([, s]) => s);
    expect(svc).toBeGreaterThan(Math.max(...others));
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
          if (el.closest(".pagos-list, svg, img, video, iframe")) continue; // Yape/Tunki keep their own brand colours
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
  test("the site links to /paginas-web/ from the hero ad, services, products, footer and mobile menu", async ({ page }) => {
    await page.goto("/");
    for (const s of [".scene-cartel", ".sec-sub", ".card.c8", "footer", "#mobileMenu"]) await expect(page.locator(s + ' a[href="/paginas-web/"]'), s).toHaveCount(1);
    await page.locator('footer a[href="/paginas-web/"]').click();
    await expect(page).toHaveURL(/\/paginas-web\/?$/);
    await expect(page.locator(".plan:not(.plan-ejemplo)")).toHaveCount(4);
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
    await expect(page.locator("#galBody .gal-thumb")).toHaveCount(7);
    await expect(page.locator(".gp-card")).toHaveCount(0);
  });

  test("the yellow strip of the hero ad leads to the plans, and on desktop the ad is shown big", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 850 });
    await page.goto("/");
    await page.getByRole("button", { name: "Ver escena 5: Páginas web" }).evaluate(b => b.click());
    await page.waitForTimeout(1000);
    expect((await page.locator(".cartel-zoom").boundingBox()).width).toBeGreaterThanOrEqual(1030);
    await expect(page.locator(".cartel-plans")).toBeHidden();
    await page.locator(".cartel-spot").click();
    await expect(page).toHaveURL(/\/paginas-web\/?#planes$/);
  });

  test("both hero ad buttons fit on a phone and on a desktop", async ({ page }) => {
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await page.getByRole("button", { name: "Ver escena 5: Páginas web" }).click();
      const link = page.locator('.scene-cartel a[href="/paginas-web/"]');
      await expect(link).toBeVisible();
      await page.waitForTimeout(900);
      // Nothing from the hero may sit on top of the button
      expect(await link.evaluate(a => { a.scrollIntoView({ block: "center", behavior: "instant" }); const r = a.getBoundingClientRect(); return a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), String(width)).toBe(true);
    }
  });

  test("the service pages load without errors or missing files", async ({ page }) => {
    const bad = [];
    page.on("response", r => { if (r.url().includes("localhost") && r.status() >= 400) bad.push(r.status() + " " + r.url()); });
    page.on("pageerror", e => bad.push(e.message));
    for (const p of ["", "emprendedor/", "negocio/", "mini-web/", "mini-web-2/", "ejemplos/restaurante/", "ejemplos/peluqueria/"]) {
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

test.describe("web pages catalog and campaign switch", () => {
  const { scrape } = require("../tools/catalogo-web/scrape.cjs");
  const count = page => page.locator("#catCount");

  test("the catalog has the same prices and texts as /paginas-web/ (if this fails, rebuild it: node tools/catalogo-web/build.mjs)", async ({ page }) => {
    await page.goto("/paginas-web/");
    const now = await page.evaluate(scrape);
    const built = await (await page.request.get("/assets/catalogo-web/datos.json")).json();
    expect(built).toEqual(now);
    for (const p of now.plans) expect(p.ideal, p.id).toMatch(/^Ideal si .{20,}/);
    await page.goto("/?campana=web");
    await expect(page.locator(".cb-from")).toHaveText(new RegExp(now.from + "$"));
    for (let i = 1; i <= 16; i++) for (const s of ["", "-mini"]) expect((await page.request.head("/assets/catalogo-web/pagina-" + String(i).padStart(2, "0") + s + ".webp")).ok()).toBe(true);
  });

  test("today's campaign is still the almanacs, and the web catalog stays out of their way", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".camp-strip")).toContainText("calendarios 2027");
    await expect(page.locator("#inicio .scene")).toHaveCount(7);
    await expect(page.locator('[data-catalogo="web"]')).toHaveCount(0);
    const files = [];
    page.on("request", q => { if (q.url().includes("/assets/catalogo-web/")) files.push(q.url()); });
    await page.reload({ waitUntil: "networkidle" });
    expect(files).toEqual([]);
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
    await expect(count(page)).toHaveText("Página 1 de 16");
    await page.locator("#catNext").click();
    await expect(count(page)).toHaveText("Páginas 2 y 3 de 16");
    await expect(page.locator(".cat-right img")).toHaveAttribute("src", "assets/catalogo-web/pagina-03.webp");
    await expect(page.locator(".cat-right img")).toHaveAttribute("alt", /Los planes, de un vistazo/);
    await page.locator("#catIndexBtn").click();
    await expect(page.locator("#catThumbs .cat-thumb")).toHaveCount(16);
    await page.getByRole("button", { name: /Paquetes web/ }).click();
    await expect(count(page)).toHaveText("Páginas 10 y 11 de 16");
    expect(decodeURIComponent(await page.locator("#catWa").getAttribute("href"))).toContain("catálogo de páginas web en la página web y me interesa lo de las páginas 10 y 11 (Paquetes web + impresos)");
    const r = await new AxeBuilder({ page }).include("#cat").analyze();
    expect(r.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    await page.keyboard.press("End");
    await expect(count(page)).toHaveText("Página 16 de 16");
    await page.keyboard.press("Escape");
    await expect(page.locator("#cat")).toBeHidden();
    await expect(card).toBeFocused();
    // The almanac catalog is untouched afterwards
    await page.locator(".camp-strip-btn").click();
    await expect(page.locator("#catTitle")).toHaveText("Catálogo de calendarios 2027");
    await expect(count(page)).toHaveText("Página 1 de 66");
    await page.locator("#catIndexBtn").click();
    await expect(page.locator("#catThumbs .cat-thumb")).toHaveCount(66);
  });

  test("#catalogo-web is a shareable link; opened from /paginas-web/, closing goes back there", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/#catalogo-web-4");
    await expect(count(page)).toHaveText("Página 4 de 16");
    await page.locator("#catClose").click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/paginas-web/");
    await page.locator(".hero-cat").click();
    await expect(count(page)).toHaveText("Página 1 de 16");
    await page.locator("#catNext").click();
    await expect(count(page)).toHaveText("Página 2 de 16");
    await page.locator("#catClose").click();
    await expect(page).toHaveURL(/\/paginas-web\/?$/);
  });

  for (const viewport of [MOBILE, { width: 1440, height: 900 }]) {
    test("with the web campaign, every main spot promotes the web catalog at " + viewport.width + "px", async ({ page }) => {
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/?campana=web");
      await expect(page.locator("#inicio .scene")).toHaveCount(5);
      await expect(page.locator("#inicio .scene-dot")).toHaveCount(5);
      await expect(page.locator("#catbandTitle")).toHaveText("Catálogo de páginas web");
      await page.getByRole("button", { name: "Ver escena 2: Páginas web" }).click();
      await expect(page.locator(".scene-cartel")).toBeVisible();
      await expect(page.locator(".scene-cartel")).toHaveAttribute("aria-label", /^2 de 5/);
      await page.getByRole("button", { name: /Ver escena 3/ }).click();
      await expect(page.locator('#inicio .scene[data-scene="3"]')).toBeVisible();
      for (const s of [".camp-strip-btn", ".cat-float-open", ".catband-book"]) {
        await page.locator(s).click();
        await expect(count(page)).toHaveText("Página 1 de 16");
        await page.keyboard.press("Escape");
        await expect(page.locator(s)).toBeFocused();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      for (const s of [".camp-strip", "#catFloat", ".catband"]) {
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
      await expect(page.locator(".hero-packs")).toContainText("Promoción");
      await expect(page.locator(".pack-price")).toHaveText(["S/337", "S/1,037", "S/1,647"]);
      await expect(page.locator(".pack-all")).toHaveText(["Llévate todo por", "Llévate todo por", "Llévate todo por"]);
      await expect(page.locator("#pack-arranca")).toContainText("1 carnet enmicado");
      await expect(page.locator("#pack-total")).toContainText("2 carnets enmicados");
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

test.describe("ad: your business on the internet", () => {
  const S = "#tu-negocio-en-internet";

  test("sits between promotions and star products, with the price of /paginas-web/ and no address that could be someone else's", async ({ page }) => {
    await page.goto("/");
    expect(await page.$eval(S, e => [e.previousElementSibling.id, e.nextElementSibling.id])).toEqual(["promociones", "productos"]);
    await expect(page.locator(S + " h2")).toHaveText("Tu negocio en internet");
    await expect(page.locator(S + " .rubros-lead")).toContainText("pequeños negocios, MYPES y empresas");
    await expect(page.locator(S + " .rubros-list li")).toHaveCount(9);
    await expect(page.locator(S + ' a[href="/paginas-web/"]')).toHaveCount(1);
    await expect(page.locator(S + " a.btn-wa")).toHaveAttribute("href", /wa.me.51999759353/);
    // Every word in the address bar has a space: it cannot be typed as a real domain
    for (const w of await page.locator("#rubrosUrl b").allTextContents()) expect(w).toContain(" ");
    const price = (await page.locator(S + " .rubros-price b").textContent()).replace(/[^0-9]/g, "");
    await page.goto("/paginas-web/");
    expect((await page.locator(".from-price").textContent()).match(/[0-9]+/)[0]).toBe(price);
    await expect(page.locator(".who-for li")).toHaveCount(9);
  });

  test("the address bar changes, the button pauses it, and it stays still with reduced motion", async ({ page }) => {
    await page.goto("/");
    const word = page.locator("#rubrosUrl b.on");
    await expect(word).toHaveText("TU NEGOCIO AQUÍ");
    await page.locator(S + " .browser").scrollIntoViewIfNeeded();
    await expect(word).toHaveText("TU RESTAURANTE", { timeout: 6000 });
    await expect(page.locator(S + " li.on")).toHaveText("Restaurantes");
    await page.locator("#rubrosPause").click();
    await expect(page.locator("#rubrosPause")).toHaveAttribute("aria-pressed", "true");
    const now = await word.textContent();
    await page.waitForTimeout(4200);
    await expect(word).toHaveText(now);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await page.locator(S + " .browser").scrollIntoViewIfNeeded();
    await page.waitForTimeout(4200);
    await expect(word).toHaveText("TU NEGOCIO AQUÍ");
    await expect(page.locator("#rubrosPause")).toBeHidden();
  });

  for (const width of [320, 375, 768, 1440]) for (const colorScheme of ["light", "dark"]) {
    test("every word fits in the bar and axe passes at " + width + "px (" + colorScheme + ")", async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/");
      await page.locator(S).scrollIntoViewIfNeeded();
      await page.waitForTimeout(800);
      const cut = await page.evaluate(() => { const bar = document.getElementById("rubrosUrl").getBoundingClientRect(); const f = document.querySelector("#rubrosUrl span:first-child").getBoundingClientRect(), l = document.querySelector("#rubrosUrl span:last-child").getBoundingClientRect(); return f.left < bar.left + 4 || l.right > bar.right - 4; });
      expect(cut).toBe(false);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      await page.locator("#rubrosPause").click();
      await page.waitForTimeout(500);
      const res = await new AxeBuilder({ page }).include(S).analyze();
      expect(res.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    });
  }
});

test.describe("hero ad has no empty hole", () => {
  for (const [width, height] of [[320, 700], [375, 800], [430, 930], [600, 900], [768, 1024], [936, 790], [980, 800], [1024, 768], [1366, 650], [1440, 850], [1920, 950]]) {
    test("at " + width + "px nothing is left empty under the buttons, and the hero is only as tall as it needs to be", async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await page.evaluate(() => document.querySelector('.scene-dot[data-goto="4"]').click());
      await page.waitForTimeout(500);
      const m = await page.evaluate(() => {
        const bottom = e => e.getBoundingClientRect().bottom, kids = s => Math.max(...[...s.children].map(bottom)) - Math.min(...[...s.children].map(e => e.getBoundingClientRect().top));
        const all = [...document.querySelectorAll(".scene")];
        return { gap: document.querySelector(".scene-ctl").getBoundingClientRect().top - bottom(document.querySelector(innerWidth > 980 ? ".cartel-actions" : ".cartel-plans")), hero: document.querySelector(".scenes").offsetHeight, first: kids(all[0]), ad: kids(all[4]), over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll(".cartel-plan")].filter(a => a.getClientRects().length && (a.offsetHeight < 44 || a.scrollWidth > a.clientWidth + 1)).length };
      });
      expect(m.gap).toBeLessThanOrEqual(110);
      expect(m.gap).toBeGreaterThanOrEqual(10);
      // Phones and tablets: not taller than the first scene. Desktop: the big ad may be the tallest one
      expect(m.hero).toBeLessThanOrEqual(width > 980 ? Math.max(m.first, m.ad) + 12 : m.first + 12);
      expect(m.over).toBeLessThanOrEqual(0);
      expect(m.small).toBe(0);
      const r = await new AxeBuilder({ page }).include(".scene-cartel").analyze();
      expect(r.violations.filter(v => ["serious", "critical"].includes(v.impact)).map(v => v.id)).toEqual([]);
    });
  }

  test("the ad shows no prices; on phones its four examples open pages that exist", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto("/");
    expect(await page.locator(".scene-cartel").textContent()).not.toMatch(/S\/|[0-9],[0-9]{3}/);
    const links = await page.$$eval(".cartel-plan", as => as.map(a => a.getAttribute("href")));
    expect(links).toEqual(["/paginas-web/emprendedor/", "/paginas-web/negocio/", "/paginas-web/#plan-premium", "/paginas-web/mini-web-2/"]);
    for (const l of links) expect((await page.request.get(l)).ok(), l).toBe(true);
  });
});

test.describe("ad blockers must not hide our own content", () => {
  for (const path of ["/", "/?campana=web", "/paginas-web/", "/paginas-web/emprendedor/", "/paginas-web/negocio/", "/paginas-web/mini-web/", "/paginas-web/mini-web-2/"]) {
    test("no class, id or file name on " + path + " looks like advertising", async ({ page }) => {
      await page.goto(path);
      const bad = await page.evaluate(() => [...document.querySelectorAll("*")].flatMap(e => [...e.classList, e.id, (e.getAttribute("src") || "").split("/").pop()].filter(n => /^(ad|ads|adv|advert|advertising|banner|sponsor|sponsored)([-_]|$)/i.test(n))));
      expect([...new Set(bad)]).toEqual([]);
    });
  }

  test("with the blockers' rules on, the three posters of the hero are still visible", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    // Generic rules taken from EasyList and AdGuard that used to hide them
    await page.addStyleTag({ content: ".ad-card,.ad-wrap,.ad-hint,.ad-spot,.ad-banner,.ad-box,.ads{display:none!important}" });
    for (const [i, img] of [[4, "anuncio-paginas-web"], [5, "anuncio-horario"], [6, "anuncio-pagos"]]) {
      await page.evaluate(n => document.querySelector('.scene-dot[data-goto="' + n + '"]').click(), i);
      const el = page.locator('#inicio img[src*="' + img + '"]');
      await expect(el).toBeVisible();
      expect((await el.boundingBox()).height).toBeGreaterThan(150);
    }
  });
});

test.describe("prices on request", () => {
  for (const path of ["/", "/?campana=web", "/paginas-web/", "/paginas-web/emprendedor/", "/paginas-web/negocio/", "/paginas-web/mini-web/", "/paginas-web/mini-web-2/", "/assets/catalogo-web/datos.json"]) {
    test("only 'Desde S/ 247' and the promotion totals are public on " + path, async ({ page }) => {
      await page.goto(path);
      const found = await page.evaluate(() => (document.documentElement.outerHTML.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").match(/S\/ ?[0-9]+(?:,[0-9]{3})*/g) || []).map(x => x.replace(/[^0-9,]/g, "")));
      expect([...new Set(found)].filter(x => !["247", "337", "1,037", "1,647"].includes(x))).toEqual([]);
    });
  }

  for (const [when, visible] of [["2026-12-26T00:30:00-05:00", true], ["2027-12-31T23:30:00-05:00", true], ["2028-01-01T00:30:00-05:00", false]]) {
    test("the promotion is " + (visible ? "shown" : "hidden") + " at " + when, async ({ page }) => {
      await page.clock.setFixedTime(new Date(when));
      await page.goto("/paginas-web/");
      await page.setViewportSize({ width: 1440, height: 900 });
      for (const s of ["#paquetes", ".hero-packs", ".nav-hot"]) await expect(page.locator(s)).toBeVisible({ visible });
    });
  }

  test("every plan asks for the price on WhatsApp", async ({ page }) => {
    await page.goto("/paginas-web/");
    await expect(page.locator(".plan .ask")).toHaveText(Array(4).fill("Pide tu precio por WhatsApp"));
    // One button per plan, each closed inside its own card
    expect(await page.$$eval(".plan:not(.plan-ejemplo)", ps => ps.map(p => p.querySelectorAll(".btn-wa").length))).toEqual([1, 1, 1, 1]);
    expect(await page.$$eval("#paquetes a", as => as.length)).toBe(3);
    expect(await page.$$eval(".plan .btn-wa", as => as.every(a => a.href.startsWith("https://wa.me/51999759353?text=")))).toBe(true);
  });
});

test.describe("way back home from the web plans", () => {
  for (const viewport of [MOBILE, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    test("at " + viewport.width + "px there is a button on the first screen and another at the end, and both go home", async ({ page }) => {
      await page.setViewportSize(viewport);
      for (const i of [0, 1]) {
        await page.goto("/paginas-web/");
        const back = page.locator(".back").nth(i);
        await expect(back).toHaveText("Volver al inicio");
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
