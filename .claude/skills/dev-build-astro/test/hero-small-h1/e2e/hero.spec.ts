import { expect, test } from "@playwright/test";

// bun test also matches *.spec.ts; the Playwright API cannot register
// under Bun, so the suite below is skipped there.
const underBun = (globalThis as { Bun?: unknown }).Bun !== undefined;
test.skip(underBun, "Playwright spec; runs under Node only, skipped under bun test.");

const TITLE = "Plumbing Repair";
const HOOK = "A burst pipe never waits for morning in Fairbrook.";

test("small-H1 hero renders the canonical title as a small H1 with a paragraph display line", async ({ page }) => {
  await page.goto("/small-h1/", { waitUntil: "load" });

  const h1s = page.locator("h1");
  await expect(h1s).toHaveCount(1);
  await expect(h1s.first()).toHaveText(TITLE);

  const h1Size = await h1s.first().evaluate((el) => getComputedStyle(el).fontSize);
  const display = page.locator("hgroup p.hero-display");
  await expect(display).toHaveCount(1);
  await expect(display).toHaveText(HOOK);
  const displaySize = await display.evaluate((el) => getComputedStyle(el).fontSize);
  expect(parseFloat(h1Size)).toBeLessThan(parseFloat(displaySize));
  await expect(page.locator("hgroup h2")).toHaveCount(0);
  await expect(page.locator("h2")).toHaveCount(0);
});

test("approved design without the small-H1 hero builds and renders one plain H1", async ({ page }) => {
  await page.goto("/regular/", { waitUntil: "load" });
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1").first()).toHaveText(TITLE);
});
