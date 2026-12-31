// Tests for the invented example sites added in the web pages service: gifts, print shop, engraving and pizzeria
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;

const MOBILE = { width: 375, height: 800 };
const DEMOS = [
  { slug: "regalos", title: /Confeti/ },
  { slug: "imprenta", title: /Trama/ },
  { slug: "grabados", title: /Buril/ },
  { slug: "pizzeria", title: /Volpizza/ },
  { slug: "polleria", title: /Rescoldo/ },
  { slug: "hamburgueseria", title: /Mordisco/ },
  { slug: "pasteleria", title: /Migaluna/ },
  { slug: "veterinaria", title: /Chusco/ },
  { slug: "zapatillas", title: /Trote/ },
  { slug: "gimnasio", title: /Fierro/ },
];

for (const { slug, title } of DEMOS) {
  const path = `/paginas-web/ejemplos/${slug}/`;

  test.describe(`${slug} demo`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => sessionStorage.setItem("volpizza-aviso", "1")); // skip the pizzeria cookie notice
    });

    test("loads in Spanish with title, one h1 and noindex", async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveTitle(title);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("html")).toHaveAttribute("lang", /^es/);
    });

    test("no console errors and no failed local resources", async ({ page }) => {
      test.slow(); // the pizzeria renders 3D while scrolling, slow without a GPU
      const errors = [];
      const failed = [];
      page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
      page.on("pageerror", e => errors.push(e.message));
      page.on("response", r => { if (r.status() >= 400 && r.url().startsWith("http://localhost")) failed.push(`${r.status()} ${r.url()}`); });
      await page.goto(path);
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
      });
      await page.waitForLoadState("networkidle");
      expect(errors).toEqual([]);
      expect(failed).toEqual([]);
    });

    test("no horizontal scroll at 375px and no serious accessibility violations", async ({ page }) => {
      await page.setViewportSize(MOBILE);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      await page.waitForTimeout(900);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const serious = results.violations.filter(x => ["serious", "critical"].includes(x.impact));
      expect(serious.map(x => `${x.id}: ${x.nodes.map(n => n.target).join(", ")}`)).toEqual([]);
    });

    test("print shop ribbon: no plan price, no euros and only its WhatsApp", async ({ page }) => {
      test.slow(); // same reason: the 3D scene
      await page.goto(path);
      await expect(page.locator(".demo-bar")).not.toContainText("S/");
      await expect(page.locator(".demo-bar a.demo-wa")).toHaveAttribute("href", /wa\.me\/51999759353/);
      await expect(page.locator(".demo-bar a[href='/paginas-web/']")).toHaveCount(1);
      expect(await page.content()).not.toContain("€");
      const numbers = await page.locator('a[href*="wa.me"]').evaluateAll(as => as.map(a => (a.href.match(/wa\.me\/(\d+)/) || [])[1]));
      expect(new Set(numbers)).toEqual(new Set(["51999759353"]));
    });
  });

  // The pizzeria has no card until its site is finished
  if (slug !== "pizzeria") test(`the plans page shows the ${slug} card with captures and a link to the demo`, async ({ page }) => {
    await page.goto("/paginas-web/");
    const card = page.locator(`#ejemplo-${slug}`);
    await card.locator("img").scrollIntoViewIfNeeded();
    await expect.poll(() => card.locator("img").evaluate(i => i.naturalWidth)).toBeGreaterThan(0);
    await expect(card.locator(`.acc a[href="${path}"]`)).toHaveCount(1);
    await expect(card.locator(".wa")).toHaveAttribute("href", /wa\.me\/51999759353/);
  });
}

// The wedding line is the shop's own site, not an invented one: it has no demo ribbon
test.describe("wedding line site", () => {
  const path = "/paginas-web/ejemplos/bodas/";
  test("loads without errors, uses only the shop's WhatsApp and fits on a phone", async ({ page }) => {
    const bad = [];
    page.on("console", m => { if (m.type() === "error") bad.push(m.text()); });
    page.on("pageerror", x => bad.push(x.message));
    page.on("response", r => { if (r.status() >= 400) bad.push(r.status() + " " + r.url()); });
    await page.setViewportSize(MOBILE);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await expect(page).toHaveTitle(/Bodas/);
    await expect(page.locator("h1")).toHaveCount(1);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    const numbers = await page.locator('a[href*="wa.me"]').evaluateAll(as => as.map(a => (a.href.match(/wa\.me\/(\d+)/) || [])[1]));
    expect(new Set(numbers)).toEqual(new Set(["51999759353"]));
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.filter(x => ["serious", "critical"].includes(x.impact)).map(x => `${x.id}: ${x.nodes.map(n => n.target).join(", ")}`)).toEqual([]);
    expect(bad).toEqual([]);
  });

  test("the plans page shows its card", async ({ page }) => {
    await page.goto("/paginas-web/");
    const card = page.locator("#ejemplo-bodas");
    await card.locator("img").scrollIntoViewIfNeeded();
    await expect.poll(() => card.locator("img").evaluate(i => i.naturalWidth)).toBeGreaterThan(0);
    await expect(card.locator(`.acc a[href="${path}"]`)).toHaveCount(1);
    await expect(card.locator(".wa")).toHaveAttribute("href", /wa\.me\/51999759353/);
  });
});
