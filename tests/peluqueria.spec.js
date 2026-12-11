// Tests for the hair salon demo (plan Negocio) inside the web pages service: invented salon, prices in soles.
// Sent from the portfolio with tools/enviar-ejemplo.mjs; keep in step with NEGOCIOS/PÁGINAS WEB/tests/peluqueria.spec.js
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;

const MOBILE = { width: 375, height: 800 };
const DESKTOP = { width: 1440, height: 900 };
const VERSIONS = [
  { path: "/paginas-web/ejemplos/peluqueria/", base: "/paginas-web/", num: "51999759353", cut: "S/ 35", city: "Surco", intro: "Hola, estoy probando", other: ["€", "S/ 897", "Bancomat"] },
];

for (const v of VERSIONS) {
  test.describe(`hair salon demo: ${v.path}`, () => {
    test("loads with title, description, one h1, lang and noindex", async ({ page }) => {
      await page.goto(v.path);
      await expect(page).toHaveTitle(/Nébula/);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{40,}/);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
      await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("html")).toHaveAttribute("lang", /^es/);
    });

    test("no console errors and no failed local resources", async ({ page }) => {
      const errors = [];
      const failed = [];
      page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
      page.on("pageerror", e => errors.push(e.message));
      page.on("response", r => { if (r.status() >= 400 && r.url().startsWith("http://localhost")) failed.push(`${r.status()} ${r.url()}`); });
      await page.goto(v.path);
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
      });
      await page.waitForLoadState("networkidle");
      expect(errors).toEqual([]);
      expect(failed).toEqual([]);
    });

    test("page weight stays under 1.5 MB", async ({ page }) => {
      let bytes = 0;
      page.on("response", async r => {
        if (!r.url().startsWith("http://localhost")) return;
        try { bytes += (await r.body()).length; } catch { /* redirects have no body */ }
      });
      await page.goto(v.path);
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
      });
      await page.waitForLoadState("networkidle");
      expect(bytes).toBeLessThan(1.5 * 1024 * 1024);
    });

    test("no horizontal scroll at 375px", async ({ page }) => {
      await page.setViewportSize(MOBILE);
      await page.goto(v.path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });

    for (const vp of [MOBILE, DESKTOP]) {
      test(`no serious accessibility violations at ${vp.width}px`, async ({ page }) => {
        await page.setViewportSize(vp);
        await page.goto(v.path);
        await page.waitForTimeout(900); // let entry animations finish before checking contrast
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        const serious = results.violations.filter(x => ["serious", "critical"].includes(x.impact));
        expect(serious.map(x => `${x.id}: ${x.nodes.map(n => n.target).join(", ")}`)).toEqual([]);
      });
    }

    test("shows this country's prices, address and nothing from the other country", async ({ page }) => {
      await page.goto(v.path);
      await expect(page.locator(".demo-bar")).toContainText("plan Negocio");
      await expect(page.locator(".svc-price").first()).toContainText(v.cut);
      await expect(page.locator("footer")).toContainText(v.city);
      const html = await page.content();
      for (const s of v.other) expect(html).not.toContain(s);
    });

    test("invented content is marked as an example", async ({ page }) => {
      await page.goto(v.path);
      await expect(page.locator(".demo-bar")).toContainText("de ejemplo");
      await expect(page.locator("#resenas")).toContainText("Reseñas de ejemplo");
      await expect(page.locator("footer")).toContainText("Dirección de ejemplo");
      await expect(page.locator("footer")).toContainText("Fotos de Pexels");
    });

    test("every WhatsApp link and the form go to the right number", async ({ page }) => {
      await page.goto(v.path);
      const links = await page.locator('a[href*="wa.me"]').evaluateAll(as => as.map(a => a.href));
      expect(links.length).toBeGreaterThan(0);
      for (const l of links) expect(l).toContain(`wa.me/${v.num}`);
      await expect(page.locator("body")).toHaveAttribute("data-wa", v.num);
    });

    test("demo bar links back to the plans page and has «Quiero una así»", async ({ page }) => {
      await page.goto(v.path);
      await expect(page.locator(`.demo-bar a[href="${v.base}"]`)).toHaveCount(1);
      const wa = decodeURIComponent(await page.locator(".demo-bar .demo-wa").getAttribute("href"));
      expect(wa).toContain("vi el ejemplo de peluquería");
    });

    test("every in-page link points to an existing section", async ({ page }) => {
      await page.goto(v.path);
      const ids = await page.locator('a[href^="#"]').evaluateAll(as => as.map(a => a.getAttribute("href").slice(1)));
      for (const id of new Set(ids)) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    });

    test("mobile menu opens, closes with Escape and closes when a link is used", async ({ page }) => {
      await page.setViewportSize(MOBILE);
      await page.goto(v.path);
      const burger = page.locator("#burger");
      const menu = page.locator("#mMenu");
      await expect(burger).toBeVisible();
      await expect(menu).toBeHidden();
      await burger.click();
      await expect(menu).toBeVisible();
      await expect(burger).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(burger).toHaveAttribute("aria-expanded", "false");
      await burger.click();
      await menu.locator('a[href="#galeria"]').click();
      await expect(menu).toBeHidden();
    });

    test("desktop shows the full navigation and hides the burger", async ({ page }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto(v.path);
      await expect(page.locator("#burger")).toBeHidden();
      await expect(page.locator('header nav a[href="#reserva"]').first()).toBeVisible();
    });

    test("services slider moves with its buttons and updates the counter", async ({ page }) => {
      await page.goto(v.path);
      const svc = page.locator("#servicios");
      const count = svc.locator("[data-count]");
      await expect(count).toHaveText("1 de 4");
      await expect(svc.locator("[data-prev]")).toBeDisabled();
      await svc.locator("[data-next]").click();
      await expect(count).toHaveText("2 de 4");
      await svc.locator("[data-next]").click();
      await svc.locator("[data-next]").click();
      await expect(count).toHaveText("4 de 4");
      await expect(svc.locator("[data-next]")).toBeDisabled();
      await svc.locator("[data-prev]").click();
      await expect(count).toHaveText("3 de 4");
    });

    test("reviews slider has 3 reviews and moves", async ({ page }) => {
      await page.goto(v.path);
      const rev = page.locator("#resenas");
      await expect(rev.locator(".rev-slide")).toHaveCount(3);
      await expect(rev.locator("[data-count]")).toHaveText("1 de 3");
      await rev.locator("[data-next]").click();
      await expect(rev.locator("[data-count]")).toHaveText("2 de 3");
    });

    test("team shows 3 people with name and role", async ({ page }) => {
      await page.goto(v.path);
      const members = page.locator("#equipo .member");
      await expect(members).toHaveCount(3);
      for (const m of await members.all()) {
        await expect(m.locator("img")).toHaveAttribute("alt", /.{5,}/);
        await expect(m.locator("h3")).not.toBeEmpty();
      }
    });

    test("gallery filters show only the chosen category", async ({ page }) => {
      await page.goto(v.path);
      const items = page.locator("#gal > li");
      await expect(items).toHaveCount(8);
      await page.locator('[data-filter="color"]').click();
      await expect(page.locator('[data-filter="color"]')).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("#gal > li:visible")).toHaveCount(3);
      for (const li of await page.locator("#gal > li:visible").all()) await expect(li).toHaveAttribute("data-cat", "color");
      await page.locator('[data-filter="todo"]').click();
      await expect(page.locator("#gal > li:visible")).toHaveCount(8);
    });

    test("gallery viewer opens, moves, links to WhatsApp and closes", async ({ page }) => {
      await page.goto(v.path);
      const lb = page.locator("#lb");
      await page.locator("#gal > li button").first().click();
      await expect(lb).toBeVisible();
      await expect(page.locator("#lbTitle")).toHaveText("Azul fantasía");
      const wa = decodeURIComponent(await page.locator("#lbWa").getAttribute("href"));
      expect(wa).toContain(`wa.me/${v.num}`);
      expect(wa).toContain(v.intro);
      expect(wa).toContain("«Azul fantasía»");
      await page.locator("#lbNext").click();
      await expect(page.locator("#lbTitle")).toHaveText("Rosa pastel");
      await page.keyboard.press("ArrowLeft");
      await expect(page.locator("#lbTitle")).toHaveText("Azul fantasía");
      await page.locator("#lbClose").click();
      await expect(lb).toBeHidden();
      await page.locator("#gal > li button").nth(2).click();
      await page.keyboard.press("Escape");
      await expect(lb).toBeHidden();
    });

    test("booking form shows errors and does not open WhatsApp when incomplete", async ({ page }) => {
      await page.goto(v.path);
      await page.evaluate(() => { window.__opened = []; window.open = u => { window.__opened.push(u); }; });
      await page.locator("#bookForm button[type=submit]").click();
      await expect(page.locator("#nombreErr")).toHaveText("Escribe tu nombre.");
      await expect(page.locator("#servicioErr")).toHaveText("Elige un servicio.");
      await expect(page.locator("#nombre")).toHaveAttribute("aria-invalid", "true");
      await expect(page.locator("#nombre")).toBeFocused();
      expect(await page.evaluate(() => window.__opened.length)).toBe(0);
    });

    test("booking form opens WhatsApp with the request written", async ({ page }) => {
      await page.goto(v.path);
      await page.evaluate(() => { window.__opened = []; window.open = u => { window.__opened.push(u); }; });
      const day = await page.locator("#dia").getAttribute("min");
      await page.fill("#nombre", "Ana");
      await page.selectOption("#servicio", "Color");
      await page.fill("#dia", day);
      await page.selectOption("#hora", { index: 1 });
      await page.fill("#nota", "Tengo el pelo largo");
      await page.locator("#bookForm button[type=submit]").click();
      const opened = await page.evaluate(() => window.__opened);
      expect(opened).toHaveLength(1);
      expect(opened[0]).toContain(`wa.me/${v.num}`);
      const text = decodeURIComponent(opened[0].split("text=")[1]);
      expect(text).toContain(`${v.intro} la web de ejemplo de peluquería. Quiero reservar una cita.`);
      expect(text).toContain("Nombre: Ana");
      expect(text).toContain("Servicio: Color");
      expect(text).toContain(`Día: ${day.split("-").reverse().join("/")}`);
      expect(text).toContain("Hora: Mañana");
      expect(text).toContain("Comentario: Tengo el pelo largo");
    });

    test("images have alt text, size and lazy loading except the hero", async ({ page }) => {
      await page.goto(v.path);
      const imgs = await page.locator("main img, footer img, .cta img").evaluateAll(is => is.filter(i => i.id !== "lbImg").map(i => ({
        src: i.getAttribute("src"), alt: i.getAttribute("alt"), w: i.getAttribute("width"), h: i.getAttribute("height"), lazy: i.getAttribute("loading"),
      })));
      expect(imgs.length).toBeGreaterThan(15);
      for (const i of imgs) {
        expect(i.src).toMatch(/\.webp$/);
        expect(i.w && i.h).toBeTruthy();
        expect(i.alt, i.src).toBeTruthy();
        if (!i.src.includes("hero")) expect(i.lazy, i.src).toBe("lazy");
      }
    });

    test("respects reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(v.path);
      const anims = await page.evaluate(() => document.getAnimations().filter(a => a.playState === "running" && a.effect.getTiming().duration > 50).length);
      expect(anims).toBe(0);
    });
  });
}

test("the plans page shows the hair salon card with captures and a link to the demo", async ({ page }) => {
  await page.goto("/paginas-web/");
  const card = page.locator("#ejemplo-peluqueria");
  await expect(card).toHaveClass(/plan-ejemplo/);
  await expect(card.locator(".laptop img")).toHaveCount(1);
  await expect(card.locator(".phone img")).toHaveCount(1);
  await expect(card.locator('a[href="/paginas-web/ejemplos/peluqueria/"]')).toHaveCount(1);
  await expect(card.locator(".btn-wa")).toHaveAttribute("href", /wa\.me\/51999759353/);
  await expect(card).not.toContainText("S/");
});
