import { expect, test } from "@playwright/test";

// bun test also matches *.spec.ts; the Playwright API cannot register
// under Bun, so the suite below is skipped there.
const underBun = (globalThis as { Bun?: unknown }).Bun !== undefined;
test.skip(underBun, "Playwright spec; runs under Node only, skipped under bun test.");

// Brief criterion 1: the GA4-direct handler emitted by ga4-direct.md binds each
// tracking.custom_events click entry to its own selector and event name, reads
// params from attributes on the matched element, counts one gtag call per
// activation (child clicks, keyboard activation and label-forwarded clicks
// included), and never fires for a neighbour or a non-click event.
// gtag is stubbed on the page; calls land in window.__gtagCalls and no request
// reaches Google.

type GtagCall = [string, string?, Record<string, unknown>?];

async function calls(page: import("@playwright/test").Page): Promise<GtagCall[]> {
  return page.evaluate(() => (window as unknown as { __gtagCalls?: GtagCall[] }).__gtagCalls ?? []);
}

async function events(page: import("@playwright/test").Page, name: string): Promise<GtagCall[]> {
  return (await calls(page)).filter((c) => c[0] === "event" && c[1] === name);
}

async function reset(page: import("@playwright/test").Page): Promise<void> {
  await page.evaluate(() => { (window as unknown as { __gtagCalls: GtagCall[] }).__gtagCalls = []; });
}

test.beforeEach(async ({ page }) => {
  await page.goto("/", { waitUntil: "load" });
  await reset(page);
});

test("click on a child icon records one call on the child-icon event with attr params", async ({ page }) => {
  await page.locator("#interest .icon").click();
  expect(await events(page, "interest_click")).toEqual([
    ["event", "interest_click", { topic: "card" }],
  ]);
});

test("click on the target itself records one cta_click with element params", async ({ page }) => {
  await page.locator("#cta").click({ position: { x: 8, y: 8 } });
  const got = await events(page, "cta_click");
  expect(got).toHaveLength(1);
  expect(got[0][2]).toMatchObject({ cta_location: "hero", cta_text: "Book →" });
});

test("keyboard activation of a link target records one cta_click", async ({ page }) => {
  await page.locator("#cta-link").press("Enter");
  const got = await events(page, "cta_click");
  expect(got).toHaveLength(1);
  expect(got[0][2]).toMatchObject({ cta_location: "nav", cta_text: "Call now" });
});

test("a label inside the target forwarding to a control inside counts once", async ({ page }) => {
  await page.locator("#form-target label").click();
  // the label click itself is skipped; the forwarded click on the control counts
  expect(await events(page, "interest_click")).toEqual([
    ["event", "interest_click", { topic: "formzone" }],
  ]);
});

test("a label outside the target forwarding to a control inside counts once", async ({ page }) => {
  await page.locator("#outside-label").click();
  expect(await events(page, "interest_click")).toEqual([
    ["event", "interest_click", { topic: "formzone" }],
  ]);
});

test("a repeated click records two calls", async ({ page }) => {
  const target = page.locator("#cta");
  await target.click();
  await target.click();
  expect(await events(page, "cta_click")).toHaveLength(2);
});

test("a neighbouring element records no calls", async ({ page }) => {
  await page.locator("#neighbour").click();
  expect(await calls(page)).toEqual([]);
});

test("a click inside two overlapping targets records one call per goal", async ({ page }) => {
  await page.locator("#overlap").click();
  const got = await calls(page);
  expect(got.filter((c) => c[1] === "cta_click")).toHaveLength(1);
  expect(got.filter((c) => c[1] === "interest_click")).toHaveLength(1);
  expect(got.find((c) => c[1] === "cta_click")?.[2]).toMatchObject({ cta_location: "footer" });
  expect(got.find((c) => c[1] === "interest_click")?.[2]).toMatchObject({ topic: "shared" });
});

test("a configured event with on other than click records no calls from a click", async ({ page }) => {
  await page.locator("#inside-control").click();
  expect(await events(page, "lead_submit")).toEqual([]);
});
