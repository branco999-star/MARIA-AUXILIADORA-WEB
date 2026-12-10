// Tests for the restaurant demo (Mini web) inside the web pages service: invented restaurant, prices in soles
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;

const MOBILE = { width: 375, height: 800 };
const PATH = "/paginas-web/ejemplos/restaurante/";
const WA = "wa.me/51999759353";

test.describe("restaurant demo", () => {
  test("loads with title, description, one h1, lang and noindex", async ({ page }) => {
    await page.goto(PATH);
    await expect(page).toHaveTitle(/Kuyay/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{40,}/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("lang", /^es/);
  });

  test("no console errors and no failed local resources", async ({ page }) => {
    const errors = [];
    const failed = [];
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", e => errors.push(e.message));
    page.on("response", r => { if (r.status() >= 400 && r.url().startsWith("http://localhost")) failed.push(`${r.status()} ${r.url()}`); });
    await page.goto(PATH);
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
    });
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
    expect(failed).toEqual([]);
  });

  test("no horizontal scroll at 375px", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto(PATH);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  for (const vp of [MOBILE, { width: 1440, height: 900 }]) {
    test(`no serious accessibility violations at ${vp.width}px`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.goto(PATH);
      await page.waitForTimeout(900); // let entry animations finish before checking contrast
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const serious = results.violations.filter(x => ["serious", "critical"].includes(x.impact));
      expect(serious.map(x => `${x.id}: ${x.nodes.map(n => n.target).join(", ")}`)).toEqual([]);
    });
  }

  test("shows the menu price, no plan price in the ribbon and only the print shop WhatsApp", async ({ page }) => {
    await page.goto(PATH);
    await expect(page.locator("h1")).toContainText("S/ 24.90");
    await expect(page.locator(".demo-bar")).not.toContainText("S/");
    await expect(page.locator(".demo-bar a[href='/paginas-web/']")).toHaveCount(1);
    expect(await page.content()).not.toContain("€");
    const numbers = await page.locator("a[href*=\"wa.me\"], a[href^=\"tel:\"]").evaluateAll(as =>
      as.map(a => (a.href.match(/(?:wa\.me\/|tel:)\+?(\d+)/) || [])[1]));
    expect(numbers.length).toBeGreaterThan(0);
    expect(new Set(numbers)).toEqual(new Set(["51999759353"]));
  });

  test("menu has 3 drinks, 5 dishes plus the poster, and 3 sides", async ({ page }) => {
    await page.goto(PATH);
    await expect(page.locator(".r-drinks .r-item")).toHaveCount(3);
    await expect(page.locator(".r-dish:not(.r-poster)")).toHaveCount(5);
    await expect(page.locator(".r-poster")).toHaveCount(1);
    await expect(page.locator(".r-sides .r-item")).toHaveCount(3);
    for (const item of await page.locator(".r-item").all()) await expect(item.locator(".r-price")).toHaveText(/\d/);
  });

  test("every WhatsApp link goes to the imprenta's number with a neutral greeting", async ({ page }) => {
    await page.goto(PATH);
    const links = await page.locator('a[href*="wa.me"]').evaluateAll(as => as.map(a => a.href));
    expect(links.length).toBeGreaterThanOrEqual(4);
    for (const href of links) {
      expect(href).toContain(WA);
      expect(decodeURIComponent(href)).toContain("text=Hola,");
    }
  });

  test("images have alt and size, and the dish photos load lazily", async ({ page }) => {
    await page.goto(PATH);
    const imgs = await page.locator("main img").evaluateAll(els => els.map(i => ({ alt: i.getAttribute("alt"), w: i.getAttribute("width"), h: i.getAttribute("height"), lazy: i.loading === "lazy", first: !!i.closest(".r-poster, .r-drinks") })));
    for (const i of imgs) {
      expect(i.alt).not.toBeNull();
      expect(i.w && i.h).toBeTruthy();
      if (!i.first) expect(i.lazy).toBe(true);
    }
  });

  test("sides carousel: prev hidden at start, next scrolls on mobile, no arrows on desktop", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto(PATH);
    await expect(page.locator(".r-arrow.prev")).toBeDisabled();
    await page.locator(".r-arrow.next").click();
    await expect.poll(() => page.locator("#sidesTrack").evaluate(t => t.scrollLeft)).toBeGreaterThan(0);
    await expect(page.locator(".r-arrow.prev")).toBeEnabled();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(PATH);
    await expect(page.locator(".r-arrow.next")).toBeDisabled();
  });

  test("poster content fits inside its tile at every width", async ({ page }) => {
    for (const width of [320, 375, 700, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(PATH);
      const fits = await page.locator(".r-poster").evaluate(el => el.scrollHeight <= el.clientHeight + 1);
      expect(fits, `poster overflows at ${width}px`).toBe(true);
    }
  });

  test("page weighs under 1.5 MB", async ({ page }) => {
    let bytes = 0;
    page.on("response", async r => { try { bytes += (await r.body()).length; } catch (e) { /* redirects have no body */ } });
    await page.goto(PATH);
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
    });
    await page.waitForLoadState("networkidle");
    expect(bytes).toBeLessThan(1.5 * 1024 * 1024);
  });

  test("entry animation is off when the user asks for reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    expect(await page.locator("h1").evaluate(el => getComputedStyle(el).animationName)).toBe("none");
  });
});

test("the plans page shows the restaurant card with captures and a link to the demo", async ({ page }) => {
  await page.goto("/paginas-web/");
  const card = page.locator("#ejemplo-restaurante");
  await expect(card.locator(".laptop img")).toHaveCount(1);
  await expect(card.locator(".phone img")).toHaveCount(1);
  await expect(card.locator('a[href="/paginas-web/ejemplos/restaurante/"]')).toHaveCount(1);
  await expect(card.locator(".btn-wa")).toHaveAttribute("href", /wa\.me\/51999759353/);
});

test("the old address /paginas-web/restaurante/ redirects to the examples folder", async ({ page }) => {
  await page.goto("/paginas-web/restaurante/");
  await expect(page).toHaveURL(/\/paginas-web\/ejemplos\/restaurante\/$/);
  await expect(page).toHaveTitle(/Kuyay/);
});
