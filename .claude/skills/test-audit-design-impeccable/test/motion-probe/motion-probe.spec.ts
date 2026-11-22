import { test, expect } from './fixture-server.mjs';
import type { Browser, Page } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  clickSnapExpr, effectExpr, itemVisibilityExpr, reachSnapExpr, reachSnapExprSync,
} from '../../kit/scripts/lib/motion-probe.mjs';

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
type PageName = 'reveal' | 'accordion' | 'drawer' | 'disconnected' | 'fade';

const PAGES: PageName[] = ['reveal', 'accordion', 'drawer', 'disconnected', 'fade'];
const ITEMS: Record<PageName, MapItem[]> = Object.fromEntries(
  PAGES.map((p) => [
    p,
    (JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, `probe-map-${p}.json`), 'utf8')).items as MapItem[])
      .filter((i) => i.unmapped !== true),
  ]),
) as Record<PageName, MapItem[]>;

type Observed = { before: boolean; after: boolean; reduced_motion: boolean; js_off: boolean };
const observed: Record<string, Record<string, Observed>> = {};

async function snap(page: Page, selector: string): Promise<{ visible: boolean; in_viewport: boolean }> {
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
      // mouse.wheel returns once the event is sent; the page scrolls on a
      // later frame. Wait until the target is in the viewport, so no caller
      // samples a page that has not scrolled yet.
      await expect.poll(async () => (await snap(page, item.target as string)).in_viewport).toBe(true);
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

test('fade: opacity-transition panel records visible after its toggle runs', async ({ page, browser }) => {
  await page.goto('/fade.html');
  const items = Object.fromEntries(ITEMS.fade.map((i) => [i.id, i]));
  const fade = items['fade-panel'];
  const never = items['never-panel'];
  const fadeBefore = (await snap(page, fade.target as string)).visible;
  const neverBefore = (await snap(page, never.target as string)).visible;
  await reach(page, fade);
  await reach(page, never);
  await expect
    .poll(async () => (await snap(page, fade.target as string)).visible, { timeout: 5000 })
    .toBe(true);
  const fadeAfter = (await snap(page, fade.target as string)).visible;
  const neverAfter = (await snap(page, never.target as string)).visible;
  const fadeReduced = await observe(browser, 'fade', fade, { reducedMotion: 'reduce' });
  const fadeJsOff = await observe(browser, 'fade', fade, { javaScriptEnabled: false });
  const neverReduced = await observe(browser, 'fade', never, { reducedMotion: 'reduce' });
  const neverJsOff = await observe(browser, 'fade', never, { javaScriptEnabled: false });
  expect(fadeBefore).toBe(false);
  expect(fadeAfter).toBe(true);
  expect(fadeReduced).toBe(true);
  expect(fadeJsOff).toBe(false);
  expect(neverBefore).toBe(false);
  expect(neverAfter).toBe(false);
  expect(neverReduced).toBe(false);
  expect(neverJsOff).toBe(false);
  observed.fade = {
    'fade-panel': { before: fadeBefore, after: fadeAfter, reduced_motion: fadeReduced, js_off: fadeJsOff },
    'never-panel': { before: neverBefore, after: neverAfter, reduced_motion: neverReduced, js_off: neverJsOff },
  };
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

// ---------------------------------------------------------------------------
// motion-probe-scroll (#272): the probe's own positioning expressions must
// place each control instantly — a page's scroll-behavior:smooth must never
// leave a mid-scroll snapshot to the effect judgment. The expressions under
// test are the probe's own exports, never copies. Cases marked [synthetic]
// are labelled synthetic per the leaf design; the recorded case is the
// mini-blueprint variant recording itself, served unmodified.
// ---------------------------------------------------------------------------

// run.js copies test/ into a scratch root and symlinks the real kit/ into
// it, so the recordings path resolves through the kit symlink in both a
// direct in-tree run and a copied fixture-root run.
const REAL_KIT = fs.realpathSync(path.resolve(HERE, '..', '..', 'kit'));
const RECORDED_PAGE = path.resolve(REAL_KIT, '..', '..', '..', 'workflow', 'scripts', 'recordings',
  'variant-count-proofs', 'cases', 'mini-blueprint', 'plan', 'variant-01-first-batch.html');

// Synthetic page: static smooth scrolling on the root (works with JS off,
// unlike the recorded page's script-added .page class), a nested smooth
// scroller, and offscreen FAQ panels hidden with visibility:hidden so only
// the `visible` effect field can flip — the #272 false-negative channel.
// FAQ buttons are position:fixed so a driver click never pre-scrolls.
const SYNTHETIC_PAGE = `<!doctype html>
<html><head><meta charset="utf-8"><title>synthetic smooth-scroll</title><style>
html { scroll-behavior: smooth; }
body { margin: 0; font-family: sans-serif; }
.spacer { height: 1400px; }
#nested { height: 300px; overflow: auto; scroll-behavior: smooth; border: 1px solid #ccc; }
.nested-spacer { height: 900px; }
.faq-panel { visibility: hidden; padding: 8px; background: #eee; }
.ctl { position: fixed; top: 8px; z-index: 10; padding: 8px; }
#root-btn { right: 8px; }
#nested-btn { right: 96px; }
#inert-btn { left: 8px; }
</style></head><body>
<button class="ctl" id="root-btn" onclick="document.getElementById('root-panel').style.visibility='visible'">FAQ</button>
<button class="ctl" id="nested-btn" onclick="document.getElementById('nested-panel').style.visibility='visible'">FAQ2</button>
<button class="ctl" id="inert-btn">Inert</button>
<div class="spacer"></div>
<div id="root-panel" class="faq-panel">Root FAQ answer.</div>
<div class="spacer"></div>
<div id="nested"><div class="nested-spacer"></div><div id="nested-panel" class="faq-panel">Nested FAQ answer.</div><div class="nested-spacer"></div></div>
<div class="spacer"></div>
<div id="sync-marker" class="spacer"></div>
<div class="spacer"></div>
</body></html>`;

type SnapState = { visible: boolean; scroll_y?: number };
type EffectState = {
  found: boolean; visible: boolean; class: string | null;
  hidden_attr: boolean | null; aria_expanded: string | null; focus: string | null;
};
type ClickSnapResult = { snap: SnapState; wait_ms: number; effect: EffectState };

// The recorded bytes and the synthetic page ride the fixture-server origin
// through route fulfillment, so the spec needs no serve.mjs change and the
// recording is never copied. External fetches are aborted for determinism.
async function installSmoothRoutes(page: Page): Promise<void> {
  await page.route('**/variant-01-first-batch.html', (route) => route.fulfill({
    body: fs.readFileSync(RECORDED_PAGE), contentType: 'text/html',
  }));
  await page.route('**/smooth-scroll.html', (route) => route.fulfill({
    body: SYNTHETIC_PAGE, contentType: 'text/html',
  }));
  await page.route('**/assets/**', (route) => route.fulfill({ body: '', contentType: 'image/svg+xml' }));
  await page.route(/fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.tailwindcss\.com/, (route) => route.abort());
}

// The probe's verbatim effect judgment: snapshot before, click, snapshot
// after, compare without focus (probeControls deletes focus identically).
async function probeClick(page: Page, target: string, control: string): Promise<{ effect: boolean; res: ClickSnapResult }> {
  const before = JSON.parse(await page.evaluate(effectExpr(target, control))) as EffectState;
  const effBefore = { ...before };
  delete effBefore.focus;
  await page.click(control);
  const res = JSON.parse(await page.evaluate(clickSnapExpr(target, control, JSON.stringify(effBefore)))) as ClickSnapResult;
  const effAfter = { ...res.effect };
  delete effAfter.focus;
  return { effect: JSON.stringify(effAfter) !== JSON.stringify(effBefore), res };
}

// The page's own smooth scrolling is part of the scenario: request the
// offset without a behavior so CSS smooth applies, then poll the settled
// offset so the control measurement really starts there (review F1).
async function settleScroll(page: Page, y: number, containerId?: string): Promise<void> {
  const el = containerId
    ? `document.getElementById(${JSON.stringify(containerId)})`
    : 'document.documentElement';
  await page.evaluate(`${el}.scrollTo({ top: ${y} })`);
  await expect.poll(async () => (await page.evaluate(`${el}.scrollTop`)) === y, { timeout: 10000 }).toBe(true);
}

test.describe('motion-probe smooth-scroll positioning', () => {
  // Default mode: the file-level serial config would skip every later case
  // after one failure, hiding each case's own verdict.
  test.describe.configure({ mode: 'default' });
  test.beforeEach(async ({ page }) => {
    await installSmoothRoutes(page);
  });

  test('recorded real case: details menu reports its effect under smooth scrolling', async ({ page }) => {
    await page.goto('/variant-01-first-batch.html');
    const { effect, res } = await probeClick(page, '.menu-panel', '.menu-toggle');
    expect(effect).toBe(true);
    expect(res.effect.visible).toBe(true);
    expect(res.snap.visible).toBe(true);
  });

  test('[synthetic] root-smooth FAQ reports its effect from either starting position', async ({ page }) => {
    for (const startY of [0, 800]) {
      await page.goto('/smooth-scroll.html');
      await settleScroll(page, startY);
      const { effect, res } = await probeClick(page, '#root-panel', '#root-btn');
      expect(effect, `startY ${startY}`).toBe(true);
      expect(res.snap.visible).toBe(true);
    }
  });

  test('[synthetic] nested smooth scroller FAQ reports its effect from either container offset', async ({ page }) => {
    for (const startY of [0, 800]) {
      await page.goto('/smooth-scroll.html');
      await settleScroll(page, startY, 'nested');
      const { effect, res } = await probeClick(page, '#nested-panel', '#nested-btn');
      expect(effect, `startY ${startY}`).toBe(true);
      expect(res.snap.visible).toBe(true);
    }
  });

  test('[synthetic] inert button still reports no effect', async ({ page }) => {
    await page.goto('/smooth-scroll.html');
    const { effect } = await probeClick(page, '#root-panel', '#inert-btn');
    expect(effect).toBe(false);
  });

  test('[synthetic] js-off sync path positions instantly', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await installSmoothRoutes(page);
      await page.goto('/smooth-scroll.html');
      const res = JSON.parse(await page.evaluate(reachSnapExprSync('#sync-marker', true))) as SnapState;
      expect(res.visible).toBe(true);
    } finally {
      await context.close();
    }
  });

  test('[synthetic] async reach path positions instantly', async ({ page }) => {
    await page.goto('/smooth-scroll.html');
    const res = JSON.parse(await page.evaluate(reachSnapExpr('#sync-marker', true))) as { snap: SnapState };
    expect(res.snap.visible).toBe(true);
  });

  test('positioning expressions use instant behavior', () => {
    for (const expr of [
      reachSnapExpr('#t', true),
      clickSnapExpr('#t', '#c', '{}'),
      reachSnapExprSync('#t', true),
    ]) {
      expect(expr).toContain('behavior: "instant"');
    }
  });
});

test.afterAll(() => {
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, `${JSON.stringify(observed, null, 2)}\n`);
});
}
