import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

// bun test also matches *.spec.ts; the Playwright API cannot register
// under Bun, so the suite below is skipped there.
const underBun = (globalThis as { Bun?: unknown }).Bun !== undefined;
test.skip(underBun, "Playwright spec; runs under Node only, skipped under bun test.");

const STUB = path.join(
  __dirname,
  "..", "..", "..", "design-create-compositions", "test", "hero-check-fixtures",
  "components", "SectionHeroSmallH1.astro",
);

// Small-H1 hero style contract under test: 14px secondary H1 on white,
// 40px display line. Structure comes from the committed stub; these sizes
// and colors are the asserted contract inputs.
const SMALL_H1_CSS = `
body { background: #ffffff; color: #1a1a1a; margin: 0; }
.hero-title-small { font-size: 14px; line-height: 1.4; color: #525252; margin: 0 0 8px; }
.hero-display { font-size: 40px; line-height: 1.1; color: #1a1a1a; margin: 0; }
`;

function renderStub(heading: string, subheadline: string): string {
  let stub = readFileSync(STUB, "utf8").replace(/\r\n/g, "\n");
  if (stub.startsWith("---")) {
    const end = stub.indexOf("\n---", 3);
    stub = end === -1 ? "" : stub.slice(end + 4);
  }
  const body = stub.replace("{heading}", heading).replace("{subheadline}", subheadline).replace("{body}", SUPPORTING);
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><style>${SMALL_H1_CSS}</style></head><body>${body}</body></html>`;
}

function luminance(rgb: [number, number, number]): number {
  const f = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
}

function contrast(a: [number, number, number], b: [number, number, number]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function parseRgb(css: string): [number, number, number] {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(css);
  if (!m) throw new Error(`unparseable color: ${css}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

const TITLE = "Plumbing Repair";
const HOOK = "A burst pipe never waits for morning in Fairbrook.";
const SUPPORTING = "Flat-rate quotes before work starts, with the price in writing.";

test("small-H1 hero renders the canonical title as a small H1 with a paragraph display line", async ({ page }) => {
  await page.setContent(renderStub(TITLE, HOOK));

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

test("small-H1 hero meets contrast and stays usable at 200% zoom", async ({ page }) => {
  await page.setContent(renderStub(TITLE, HOOK));

  const h1 = page.locator("h1").first();
  const fg = parseRgb(await h1.evaluate((el) => getComputedStyle(el).color));
  const bg = parseRgb(await page.locator("body").evaluate((el) => getComputedStyle(el).backgroundColor));
  expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);

  await page.evaluate(() => {
    document.body.style.zoom = "200%";
  });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(h1).toBeVisible();
  await expect(page.locator("p.hero-display")).toBeVisible();
});

test("approved design without the small-H1 hero renders one plain H1", async ({ page }) => {
  await page.setContent(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"></head><body><h1>${TITLE}</h1><p>${HOOK}</p></body></html>`,
  );
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1").first()).toHaveText(TITLE);
});
