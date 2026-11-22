import { test, expect } from '@playwright/test';
import { getLeads, routeGtmStub, waitLeads } from './helpers';

// Runs only against the extracted-component build (run.js extracted phase):
// Analytics.astro written from gtm.md "### 1. Create Analytics Component"
// with the consent placeholder filled from consent-lifecycle.md
// "### 2. Map Consent Defaults". Cases run under a paused page.clock with
// window load held by a pending resource, so DOMContentLoaded, the moment
// before load, and load + 1500ms are separately observable boundaries.

const GTM_DELAY_MS = 1500;
const HOLD_URL = '**/lead-trigger-hold.png';
const HOLD_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5JErkJggg==',
  'base64'
);

type DlEntry = { event?: string; form_name?: string; 0?: unknown; 1?: unknown };

const dataLayer = (page: import('@playwright/test').Page): Promise<DlEntry[]> =>
  page.evaluate(() => (window as unknown as { dataLayer?: DlEntry[] }).dataLayer ?? []);

// Every navigation injects one pending image that blocks the window load
// event until release() resolves its route. Each navigation's request queues
// its own blocker, so release() is called once per navigation that must let
// load proceed.
async function holdWindowLoad(page: import('@playwright/test').Page): Promise<() => Promise<void>> {
  const pending: Array<() => void> = [];
  await page.route(HOLD_URL, async (route) => {
    await new Promise<void>((resolve) => pending.push(resolve));
    await route.fulfill({ contentType: 'image/png', body: HOLD_PNG });
  });
  await page.addInitScript((url) => {
    const img = new Image();
    img.src = url;
    document.documentElement.appendChild(img);
  }, HOLD_URL.replace('**/', '/'));
  return async () => {
    await expect.poll(() => pending.length, { timeout: 5000 }).toBeGreaterThanOrEqual(1);
    while (pending.length) pending.shift()!();
  };
}

// A dispatched-but-undelivered request lands in gtmHits on a later turn; a
// real wait after the clock step proves no second dispatch is in flight.
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 400));

// The loader dispatches the network request only after creating its script
// element, so an absent script[src] proves no dispatch inside this document
// even before the routed request reaches the callback. gtmHits alone cannot
//: the callback appends asynchronously after the request reaches the stack.
const hasLoaderScript = (page: import('@playwright/test').Page): Promise<boolean> =>
  page.evaluate(() => Boolean(document.querySelector('script[src]')));

// dataLayer order: consent default (arguments object, [0]==='consent'),
// lead ({form_name}), then the start() push ({event:'gtm.js'}).
async function expectDataLayerOrder(page: import('@playwright/test').Page): Promise<void> {
  const dl = await dataLayer(page);
  const consentIdx = dl.findIndex((e) => e && typeof e === 'object' && e[0] === 'consent' && e[1] === 'default');
  const leadIdx = dl.findIndex((e) => e && typeof e === 'object' && e.form_name === 'contact');
  const gtmIdx = dl.findIndex((e) => e && typeof e === 'object' && e.event === 'gtm.js');
  expect(consentIdx, 'consent default sits in dataLayer').toBeGreaterThanOrEqual(0);
  expect(leadIdx, 'lead entry sits in dataLayer').toBeGreaterThanOrEqual(0);
  expect(gtmIdx, 'gtm.js message sits in dataLayer').toBeGreaterThanOrEqual(0);
  expect(consentIdx).toBeLessThan(leadIdx);
  expect(leadIdx).toBeLessThan(gtmIdx);
}

test.describe('extracted gtm.md component', () => {
  test('ordinary page requests gtm.js once, 1500ms after window load', async ({ page }) => {
    const gtmHits = await routeGtmStub(page);
    const release = await holdWindowLoad(page);
    await page.clock.pauseAt(new Date());
    await page.goto('/contact', { waitUntil: 'domcontentloaded' });
    // While load is held no timer exists: 60s of paused time adds nothing.
    await page.clock.fastForward(60000);
    expect(await hasLoaderScript(page)).toBe(false);
    expect(gtmHits).toHaveLength(0);
    await release();
    await page.waitForLoadState('load');
    await page.clock.fastForward(GTM_DELAY_MS - 1);
    expect(await hasLoaderScript(page)).toBe(false);
    expect(gtmHits).toHaveLength(0);
    await page.clock.fastForward(1);
    await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(1);
    await settle();
    expect(gtmHits).toHaveLength(1);
  });

  for (const [input, trigger] of [
    ['pointerdown', async (page: import('@playwright/test').Page) => { await page.mouse.down(); await page.mouse.up(); }],
    ['keydown', async (page: import('@playwright/test').Page) => { await page.keyboard.press('a'); }],
    ['scroll', async (page: import('@playwright/test').Page) => {
      await page.setViewportSize({ width: 320, height: 200 });
      await page.evaluate(() => window.scrollBy(0, 400));
      expect(await page.evaluate(() => window.scrollY), 'scroll input reached the page').toBeGreaterThan(0);
    }],
    ['touchstart', async (page: import('@playwright/test').Page) => {
      await page.evaluate(() => document.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true })));
    }],
  ] as const) {
    test(`${input} before the timer requests gtm.js once; timer adds none`, async ({ page }) => {
      const gtmHits = await routeGtmStub(page);
      const release = await holdWindowLoad(page);
      await page.clock.pauseAt(new Date());
      await page.goto('/contact', { waitUntil: 'domcontentloaded' });
      await trigger(page);
      await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(1);
      await release();
      await page.waitForLoadState('load');
      // The timer now runs under the paused clock: a second start would
      // dispatch promptly; none arrives through the whole delay.
      await page.clock.fastForward(60000);
      await settle();
      expect(gtmHits).toHaveLength(1);
    });
  }

  test('thank-you ?form= requests gtm.js at DOMContentLoaded after the lead push', async ({ page }) => {
    const gtmHits = await routeGtmStub(page);
    const release = await holdWindowLoad(page);
    await page.clock.pauseAt(new Date());
    await page.goto('/thank-you/?form=contact', { waitUntil: 'domcontentloaded' });
    // Load is still held: a hit observed now is the DOMContentLoaded start,
    // not the timer and not a request waiting on load.
    await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(1);
    await expectDataLayerOrder(page);
    await waitLeads(page);
    const leads = await getLeads(page);
    expect(leads).toHaveLength(1);
    expect(leads[0].form_name).toBe('contact');
    await release();
    await page.waitForLoadState('load');
    await page.clock.fastForward(60000);
    await settle();
    expect(gtmHits).toHaveLength(1);

    // Repeat visit: the session flag strips ?form at parse, so the DCL
    // listener sees no form param and the visit takes the timer path. The new
    // document queues no lead and the stub adds none after the timer fires.
    await page.goto('/thank-you/?form=contact', { waitUntil: 'domcontentloaded' });
    const dlRepeat = await dataLayer(page);
    expect(dlRepeat.filter((e) => e.form_name === 'contact'), 'repeat visit pushed no lead').toHaveLength(0);
    expect(gtmHits).toHaveLength(1);
    await release();
    await page.waitForLoadState('load');
    await page.clock.fastForward(GTM_DELAY_MS - 1);
    expect(await hasLoaderScript(page)).toBe(false);
    expect(gtmHits).toHaveLength(1);
    await page.clock.fastForward(1);
    await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(2);
    await waitLeads(page);
    expect(await getLeads(page), 'repeat visit landed no lead').toHaveLength(0);
  });

  test('direct thank-you visit without form uses the timer', async ({ page }) => {
    const gtmHits = await routeGtmStub(page);
    const release = await holdWindowLoad(page);
    await page.clock.pauseAt(new Date());
    await page.goto('/thank-you/', { waitUntil: 'domcontentloaded' });
    await page.clock.fastForward(60000);
    expect(await hasLoaderScript(page)).toBe(false);
    expect(gtmHits).toHaveLength(0);
    await release();
    await page.waitForLoadState('load');
    await page.clock.fastForward(GTM_DELAY_MS - 1);
    expect(await hasLoaderScript(page)).toBe(false);
    expect(gtmHits).toHaveLength(0);
    await page.clock.fastForward(1);
    await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(1);
    await waitLeads(page);
    expect(await getLeads(page)).toHaveLength(0);
  });

  test('consent default precedes the gtm.js message in dataLayer', async ({ page }) => {
    await routeGtmStub(page);
    await page.goto('/thank-you/?form=contact', { waitUntil: 'domcontentloaded' });
    await expectDataLayerOrder(page);
  });
});
