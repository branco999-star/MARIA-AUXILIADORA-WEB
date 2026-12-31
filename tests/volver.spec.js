// Every example website needs a visible way back to our site
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "../paginas-web/ejemplos");
const MODELS = fs.readdirSync(DIR).filter(m => fs.existsSync(path.join(DIR, m, "index.html")));

for (const model of MODELS) {
  for (const width of [320, 375, 1440]) {
    test(`${model}: back button visible and free at ${width}px (run tools/poner-volver.mjs if missing)`, async ({ page }) => {
      test.slow(); // the pizzeria renders 3D
      await page.addInitScript(() => sessionStorage.setItem("volpizza-aviso", "1"));
      await page.setViewportSize({ width, height: 740 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/paginas-web/ejemplos/${model}/`);
      const back = page.locator(".volver-web");
      await expect(back).toHaveText("Volver");
      await expect(back).toHaveAttribute("href", `/paginas-web/#ejemplo-${model}`);
      for (const y of [0, 1500, 1e6]) {
        await page.evaluate(v => window.scrollTo({ top: v, behavior: "instant" }), y);
        await expect(back).toBeInViewport({ ratio: 1 });
        const hit = await back.evaluate(el => {
          const r = el.getBoundingClientRect();
          const others = [...document.querySelectorAll("body *")].filter(e => e !== el && !el.contains(e) && getComputedStyle(e).position === "fixed" && getComputedStyle(e).visibility === "visible")
            .filter(e => { const q = e.getBoundingClientRect(); return q.width && q.height && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; });
          return { height: r.height, top: el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)), others: others.map(e => e.className) };
        });
        expect(hit.height).toBeGreaterThanOrEqual(44);
        expect(hit.top).toBe(true);
        expect(hit.others).toEqual([]);
      }
    });
  }
}

test("back returns to the same spot of the plans page", async ({ page }) => {
  await page.goto("/paginas-web/");
  const link = page.locator('#ejemplo-regalos .acc a[href="/paginas-web/ejemplos/regalos/"]');
  await link.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  await link.click();
  await page.locator(".volver-web").click();
  await expect(page).toHaveURL(/\/paginas-web\/$/);
  await expect.poll(async () => Math.abs(await page.evaluate(() => scrollY) - y)).toBeLessThan(120);
});

test("back works after using the model's menu and goes home when it came from home", async ({ page }) => {
  await page.goto("/");
  await page.locator("#ejVer").click();
  await expect(page).toHaveURL(/\/ejemplos\//);
  await page.evaluate(() => { location.hash = "contacto"; });
  await page.locator(".volver-web").click();
  await expect(page).toHaveURL(/\/#tu-negocio-en-internet$/);
});

test("the pizzeria order bar does not cover the back button", async ({ page }) => {
  test.slow();
  await page.addInitScript(() => sessionStorage.setItem("volpizza-aviso", "1"));
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto("/paginas-web/ejemplos/pizzeria/");
  await page.evaluate(() => { document.getElementById("pedido").hidden = false; });
  const [bar, back] = await Promise.all(["#pedido", ".volver-web"].map(s => page.locator(s).boundingBox()));
  expect(back.y + back.height).toBeLessThanOrEqual(bar.y);
});
