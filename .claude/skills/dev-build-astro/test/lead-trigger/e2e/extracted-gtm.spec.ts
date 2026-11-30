import { test, expect } from '@playwright/test';
import { getLeads, routeGtmStub, waitLeads } from './helpers';

// Runs only against the extracted-component build (run.js extracted phase):
// Analytics.astro written from gtm.md "### 1. Create Analytics Component"
// with the consent placeholder filled from consent-lifecycle.md
// "### 2. Map Consent Defaults". Cases hold window load with a pending
// resource, so a gtm.js request observed before load is the parse-time start.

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

// The init script's DOMContentLoaded listener registers before any page
// script, so it runs first and snapshots dataLayer as DOM Ready begins.
async function snapshotAtDomReady(page: import('@playwright/test').Page): Promise<void> {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const w = window as unknown as { dataLayer?: unknown[]; __dlAtDomReady?: unknown[] };
      w.__dlAtDomReady = (w.dataLayer ?? []).slice();
    });
  });
}

const dataLayerAtDomReady = (page: import('@playwright/test').Page): Promise<DlEntry[]> =>
  page.evaluate(() => (window as unknown as { __dlAtDomReady?: DlEntry[] }).__dlAtDomReady ?? []);

// A dispatched-but-undelivered request lands in gtmHits on a later turn; a
// real wait after load proves no second dispatch is in flight.
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 400));

const consentIndex = (dl: DlEntry[]): number =>
  dl.findIndex((e) => e && typeof e === 'object' && e[0] === 'consent' && e[1] === 'default');
const gtmIndex = (dl: DlEntry[]): number =>
  dl.findIndex((e) => e && typeof e === 'object' && e.event === 'gtm.js');
const leadIndex = (dl: DlEntry[]): number =>
  dl.findIndex((e) => e && typeof e === 'object' && e.form_name === 'contact');

test.describe('extracted gtm.md component', () => {
  test('gtm.js is requested once at parse time', async ({ page }) => {
    const gtmHits = await routeGtmStub(page);
    const release = await holdWindowLoad(page);
    await page.goto('/contact', { waitUntil: 'domcontentloaded' });
    // The snippet inserts its script element while the head parses.
    expect(await page.evaluate(() => document.querySelectorAll('script[src*="googletagmanager.com/gtm.js"]').length)).toBe(1);
    // Load is still held: the request does not wait for load or input.
    await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(1);
    await release();
    await page.waitForLoadState('load');
    await settle();
    expect(gtmHits).toHaveLength(1);
  });

  test('dataLayer order is consent default then gtm.js', async ({ page }) => {
    await routeGtmStub(page);
    await page.goto('/contact', { waitUntil: 'domcontentloaded' });
    const dl = await dataLayer(page);
    expect(consentIndex(dl), 'consent default sits in dataLayer').toBeGreaterThanOrEqual(0);
    expect(gtmIndex(dl), 'gtm.js message sits in dataLayer').toBeGreaterThanOrEqual(0);
    expect(consentIndex(dl)).toBeLessThan(gtmIndex(dl));
  });

  test('thank-you ?form= has the lead in dataLayer before DOM Ready', async ({ page }) => {
    const gtmHits = await routeGtmStub(page);
    await snapshotAtDomReady(page);
    const release = await holdWindowLoad(page);
    await page.goto('/thank-you/?form=contact', { waitUntil: 'domcontentloaded' });
    const dl = await dataLayerAtDomReady(page);
    expect(consentIndex(dl), 'consent default sits in dataLayer at DOM Ready').toBeGreaterThanOrEqual(0);
    expect(gtmIndex(dl), 'gtm.js message sits in dataLayer at DOM Ready').toBeGreaterThanOrEqual(0);
    expect(leadIndex(dl), 'lead sits in dataLayer at DOM Ready').toBeGreaterThanOrEqual(0);
    expect(consentIndex(dl)).toBeLessThan(gtmIndex(dl));
    expect(gtmIndex(dl)).toBeLessThan(leadIndex(dl));
    await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(1);
    await waitLeads(page);
    const leads = await getLeads(page);
    expect(leads).toHaveLength(1);
    expect(leads[0].form_name).toBe('contact');
    await release();
    await page.waitForLoadState('load');

    // Repeat visit: the session flag strips ?form at parse, so the new
    // document queues no lead and the stub lands none.
    await page.goto('/thank-you/?form=contact', { waitUntil: 'domcontentloaded' });
    const dlRepeat = await dataLayerAtDomReady(page);
    expect(dlRepeat.filter((e) => e.form_name === 'contact'), 'repeat visit pushed no lead').toHaveLength(0);
    await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(2);
    await waitLeads(page);
    expect(await getLeads(page), 'repeat visit landed no lead').toHaveLength(0);
    await release();
  });

  test('direct thank-you visit without form requests gtm.js and lands no lead', async ({ page }) => {
    const gtmHits = await routeGtmStub(page);
    await page.goto('/thank-you/', { waitUntil: 'domcontentloaded' });
    await expect.poll(() => gtmHits.length, { timeout: 5000 }).toBe(1);
    await waitLeads(page);
    expect(await getLeads(page)).toHaveLength(0);
  });
});
