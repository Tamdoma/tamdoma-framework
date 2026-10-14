import { test, expect } from './fixture-server.mjs';
import type { Browser, Page } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { itemVisibilityExpr } from '../../kit/scripts/lib/motion-probe.mjs';

// bun test also matches *.spec.ts; the Playwright API cannot register
// under Bun, so the suite below is skipped there (same boundary pattern
// as dev-build-astro/test/emdash-kit/e2e.spec.ts).
const underBun = (globalThis as { Bun?: unknown }).Bun !== undefined;

// Item definitions come from the committed probe maps — the same inputs the
// blepsis probe stage runs against, so the two never drift apart.
const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_DIR = path.resolve(HERE, '..', 'variant-review-fixtures', 'probe');
// States land in the runner's out-of-tree scratch dir (merge F5); a direct
// `playwright test --config ./playwright.config.ts` without the runner gets its own temp dir, printed below.
const SCRATCH = process.env.MOTION_PROBE_TEMP ?? fs.mkdtempSync(path.join(os.tmpdir(), 'motion-probe-direct-'));
const OUT_FILE = path.join(SCRATCH, 'motion-probe-playwright-states.json');

type MapItem = { id: string; target?: string; state?: string; unmapped?: boolean; controls?: Array<{ selector: string }> };
type PageName = 'reveal' | 'accordion' | 'drawer' | 'disconnected';

const PAGES: PageName[] = ['reveal', 'accordion', 'drawer', 'disconnected'];
const ITEMS: Record<PageName, MapItem[]> = Object.fromEntries(
  PAGES.map((p) => [
    p,
    (JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, `probe-map-${p}.json`), 'utf8')).items as MapItem[])
      .filter((i) => i.unmapped !== true),
  ]),
) as Record<PageName, MapItem[]>;

type Observed = { before: boolean; after: boolean; reduced_motion: boolean; js_off: boolean };
const observed: Record<string, Record<string, Observed>> = {};

async function snap(page: Page, selector: string): Promise<{ visible: boolean }> {
  return JSON.parse(await page.evaluate(itemVisibilityExpr(selector)));
}

async function observe(browser: Browser, pageName: PageName, item: MapItem, contextOptions: object): Promise<boolean> {
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, ...contextOptions });
  try {
    const page = await context.newPage();
    await page.goto(`/${pageName}.html`);
    await reach(page, item);
    // settle: IntersectionObserver callbacks and class-driven transitions
    // land a frame after the wheel; waitForTimeout is driver-side so it is
    // unaffected by javaScriptEnabled:false.
    await page.waitForTimeout(700);
    return (await snap(page, item.target as string)).visible;
  } finally {
    await context.close();
  }
}

// Same reach path as the probe: initial measures as loaded; scrolled scrolls
// the target into view (real wheel, not scrollIntoView — Playwright is the
// independent observer); controlled clicks each mapped control.
async function reach(page: Page, item: MapItem): Promise<void> {
  if (item.state === 'scrolled' && item.target) {
    const box = await page.locator(item.target).boundingBox();
    if (box) {
      await page.mouse.move(180, 400);
      await page.mouse.wheel(0, box.y + box.height / 2);
    }
  } else if (item.state === 'controlled' && item.controls) {
    for (const c of item.controls) await page.click(c.selector);
  }
}

if (!underBun) {
if (!process.env.MOTION_PROBE_TEMP) console.log('motion-probe: direct run, states at ' + OUT_FILE);
test.describe.configure({ mode: 'serial' });

test('reveal: data-animate below the fold becomes visible after scroll', async ({ page, browser }) => {
  await page.goto('/reveal.html');
  const item = ITEMS.reveal[0];
  const before = (await snap(page, item.target as string)).visible;
  await reach(page, item);
  await expect.poll(async () => (await snap(page, item.target as string)).visible, { timeout: 5000 }).toBe(true);
  const after = await snap(page, item.target as string);
  const reduced = await observe(browser, 'reveal', item, { reducedMotion: 'reduce' });
  const jsOff = await observe(browser, 'reveal', item, { javaScriptEnabled: false });
  expect(before).toBe(false);
  expect(after.visible).toBe(true);
  expect(reduced).toBe(true);
  expect(jsOff).toBe(false);
  observed.reveal = { [item.id]: { before, after: after.visible, reduced_motion: reduced, js_off: jsOff } };
});

test('accordion: panel hidden until its button toggles it open', async ({ page, browser }) => {
  await page.goto('/accordion.html');
  const item = ITEMS.accordion[0];
  const before = (await snap(page, item.target as string)).visible;
  await reach(page, item);
  const after = (await snap(page, item.target as string)).visible;
  await expect(page.locator('#acc-btn')).toHaveAttribute('aria-expanded', 'true');
  const reduced = await observe(browser, 'accordion', item, { reducedMotion: 'reduce' });
  const jsOff = await observe(browser, 'accordion', item, { javaScriptEnabled: false });
  expect(before).toBe(false);
  expect(after).toBe(true);
  expect(reduced).toBe(true);
  expect(jsOff).toBe(false);
  observed.accordion = { [item.id]: { before, after, reduced_motion: reduced, js_off: jsOff } };
});

test('drawer: panel hidden by display:none ancestor until control opens it', async ({ page, browser }) => {
  await page.goto('/drawer.html');
  const item = ITEMS.drawer[0];
  const before = await snap(page, item.target as string);
  await reach(page, item);
  const after = (await snap(page, item.target as string)).visible;
  const reduced = await observe(browser, 'drawer', item, { reducedMotion: 'reduce' });
  const jsOff = await observe(browser, 'drawer', item, { javaScriptEnabled: false });
  expect(before.visible).toBe(false);
  expect(after).toBe(true);
  expect(reduced).toBe(true);
  expect(jsOff).toBe(false);
  observed.drawer = { [item.id]: { before: before.visible, after, reduced_motion: reduced, js_off: jsOff } };
});

test('disconnected: button with no handler leaves the panel hidden', async ({ page, browser }) => {
  await page.goto('/disconnected.html');
  const item = ITEMS.disconnected[0];
  const before = (await snap(page, item.target as string)).visible;
  await reach(page, item);
  const after = (await snap(page, item.target as string)).visible;
  const reduced = await observe(browser, 'disconnected', item, { reducedMotion: 'reduce' });
  const jsOff = await observe(browser, 'disconnected', item, { javaScriptEnabled: false });
  expect(before).toBe(false);
  expect(after).toBe(false);
  expect(reduced).toBe(false);
  expect(jsOff).toBe(false);
  observed.disconnected = { [item.id]: { before, after, reduced_motion: reduced, js_off: jsOff } };
});

test.afterAll(() => {
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, `${JSON.stringify(observed, null, 2)}\n`);
});
}
