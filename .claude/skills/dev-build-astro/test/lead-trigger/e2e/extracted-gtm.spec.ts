import { test, expect } from '@playwright/test';
import { getLeads, routeGtmStub, waitLeads } from './helpers';

// Runs only against the extracted-component build (run.js extracted phase):
// Analytics.astro written from gtm.md "### 1. Create Analytics Component"
// with the consent placeholder filled from consent-lifecycle.md
// "### 2. Map Consent Defaults". Cases run under page.clock so the
// start() timer position is deterministic.

const GTM_DELAY_MS = 1500;

type DlEntry = { event?: string; form_name?: string; 0?: unknown; 1?: unknown };

const dataLayer = (page: import('@playwright/test').Page): Promise<DlEntry[]> =>
  page.evaluate(() => (window as unknown as { dataLayer?: DlEntry[] }).dataLayer ?? []);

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
    await page.clock.install();
    await page.goto('/contact', { waitUntil: 'load' });
    await page.clock.fastForward(GTM_DELAY_MS - 1);
    expect(gtmHits).toHaveLength(0);
    await page.clock.fastForward(1);
    await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(1);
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
      await page.clock.install();
      await page.goto('/contact', { waitUntil: 'load' });
      expect(gtmHits).toHaveLength(0);
      await trigger(page);
      await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(1);
      await page.clock.fastForward(60000);
      expect(gtmHits).toHaveLength(1);
    });
  }

  test('thank-you ?form= requests gtm.js at DOMContentLoaded after the lead push', async ({ page }) => {
    const gtmHits = await routeGtmStub(page);
    await page.clock.install();
    await page.goto('/thank-you/?form=contact', { waitUntil: 'domcontentloaded' });
    // The routed hit lands a tick after goto resolves; the timer is frozen
    // under page.clock, so a hit before any fastForward is the DOMContentLoaded
    // path, never the 1500ms timer.
    await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(1);
    await expectDataLayerOrder(page);
    await waitLeads(page);
    const leads = await getLeads(page);
    expect(leads).toHaveLength(1);
    expect(leads[0].form_name).toBe('contact');
    // The DOMContentLoaded path, not the timer, delivered the request.
    await page.clock.fastForward(60000);
    expect(gtmHits).toHaveLength(1);

    // Repeat visit: the session flag strips ?form at parse, so the DCL
    // listener sees no form param and the visit takes the timer path. The new
    // document queues no lead and the stub adds none after the timer fires.
    await page.goto('/thank-you/?form=contact', { waitUntil: 'domcontentloaded' });
    const dlRepeat = await dataLayer(page);
    expect(dlRepeat.filter((e) => e.form_name === 'contact'), 'repeat visit pushed no lead').toHaveLength(0);
    await page.clock.fastForward(GTM_DELAY_MS - 1);
    expect(gtmHits).toHaveLength(1);
    await page.clock.fastForward(1);
    await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(2);
    await waitLeads(page);
    expect(await getLeads(page), 'repeat visit landed no lead').toHaveLength(0);
  });

  test('direct thank-you visit without form uses the timer', async ({ page }) => {
    const gtmHits = await routeGtmStub(page);
    await page.clock.install();
    await page.goto('/thank-you/', { waitUntil: 'domcontentloaded' });
    expect(gtmHits).toHaveLength(0);
    await page.clock.fastForward(GTM_DELAY_MS - 1);
    expect(gtmHits).toHaveLength(0);
    await page.clock.fastForward(1);
    await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(1);
    expect(await getLeads(page)).toHaveLength(0);
  });

  test('consent default precedes the gtm.js message in dataLayer', async ({ page }) => {
    await routeGtmStub(page);
    await page.clock.install();
    await page.goto('/thank-you/?form=contact', { waitUntil: 'domcontentloaded' });
    await expectDataLayerOrder(page);
  });
});
