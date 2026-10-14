import { test, expect } from './fixture-server.mjs';
import type { Page, Request } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const stubModule: string = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'botpoison-stub.mjs'), 'utf8');
// Classic <script src> throws on static export syntax; strip it for non-module loads.
const stubClassic: string = stubModule.replace(/^export\s+default\s+.*$/m, '');

type RouteCounts = {
  unpkg: number;
  submit: Request[];
  submitted: Request[];
};

type RouteOptions = {
  submitStatus?: number;
  submitDelayMs?: number;
};

async function setupRoutes(page: Page, opts: RouteOptions = {}): Promise<RouteCounts> {
  const counts: RouteCounts = { unpkg: 0, submit: [], submitted: [] };
  await page.route('**/unpkg.com/@botpoison/browser**', async (route) => {
    counts.unpkg += 1;
    const url: string = route.request().url();
    const isModule: boolean = url.includes('module') || url.includes('+esm');
    const body: string = isModule ? stubModule : stubClassic;
    await route.fulfill({ status: 200, contentType: 'text/javascript', body });
  });
  await page.route('**/submit-form.com/**', async (route) => {
    counts.submit.push(route.request());
    if (opts.submitDelayMs) {
      await new Promise((resolve) => setTimeout(resolve, opts.submitDelayMs));
    }
    const status: number = opts.submitStatus ? opts.submitStatus : 200;
    const payload: string = status === 200 ? '{"ok":true}' : '{"error":true}';
    await route.fulfill({ status, contentType: 'application/json', body: payload });
  });
  await page.route('**/submitted.formspark.io/**', async (route) => {
    counts.submitted.push(route.request());
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<!doctype html><html><body><h1>Submission received (stub)</h1></body></html>'
    });
  });
  return counts;
}

async function fillForm(page: Page): Promise<void> {
  await page.fill('input[name="name"]', 'Jane Doe');
  await page.fill('input[name="email"]', 'jane@example.com');
  await page.fill('textarea[name="message"]', 'Hello Formspark');
}

test('static unprotected navigates exactly once', async ({ page }) => {
  const counts: RouteCounts = await setupRoutes(page);
  await page.goto('/static-unprotected.html');
  await fillForm(page);
  await Promise.all([
    page.waitForURL('**/submitted.formspark.io/**'),
    page.click('button[type="submit"]')
  ]);
  expect(counts.submitted.length).toBe(1);
  expect(counts.unpkg).toBe(0);
  expect(counts.submit.length).toBe(0);
});

test('static botpoison: SDK sole submitter, navigates once with _botpoison', async ({ page }) => {
  const counts: RouteCounts = await setupRoutes(page);
  await page.goto('/static-botpoison.html');
  await fillForm(page);
  await Promise.all([
    page.waitForURL('**/submitted.formspark.io/**'),
    page.click('button[type="submit"]')
  ]);
  expect(counts.submitted.length).toBe(1);
  expect(counts.unpkg).toBeGreaterThan(0);
  const postData: string = counts.submitted[0].postData() as string;
  expect(postData.includes('_botpoison=')).toBe(true);
  expect(postData.includes('stub-solution-123')).toBe(true);
});

test('static botpoison: SDK submits the seven source fields', async ({ page, baseURL }) => {
  const origin: string = new URL(baseURL as string).origin;
  const counts: RouteCounts = await setupRoutes(page);
  const landingQuery =
    'utm_source=google&utm_medium=cpc&utm_campaign=drains-spring&utm_term=drain-cleaning&utm_content=ad-a&gclid=click-123';
  await page.goto('/static-botpoison.html?' + landingQuery);
  await fillForm(page);
  await Promise.all([
    page.waitForURL('**/submitted.formspark.io/**'),
    page.click('button[type="submit"]')
  ]);
  expect(counts.submitted.length).toBe(1);
  const fields = new URLSearchParams(counts.submitted[0].postData() as string);
  expect(fields.get('page_url')).toBe(origin + '/static-botpoison.html?' + landingQuery);
  expect(fields.get('landing_url')).toBe(origin + '/static-botpoison.html?' + landingQuery);
  expect(fields.get('utm_source')).toBe('google');
  expect(fields.get('utm_medium')).toBe('cpc');
  expect(fields.get('utm_campaign')).toBe('drains-spring');
  expect(fields.get('utm_term')).toBe('drain-cleaning');
  expect(fields.get('utm_content')).toBe('ad-a');
});

