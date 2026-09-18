import { test, expect } from '@playwright/test';
import type { Page, Request } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const stubModule: string = fs.readFileSync(path.join(__dirname, 'botpoison-stub.mjs'), 'utf8');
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

test('ajax unprotected: one JSON request, no navigation, inline success', async ({ page }) => {
  const counts: RouteCounts = await setupRoutes(page);
  await page.goto('/ajax-unprotected.html');
  await fillForm(page);
  const urlBefore: string = page.url();
  const responsePromise = page.waitForResponse('**/submit-form.com/**');
  await page.click('button[type="submit"]');
  const response = await responsePromise;
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
  expect(page.url()).toBe(urlBefore);
  expect(counts.submit.length).toBe(1);
  expect(counts.unpkg).toBe(0);
  const req: Request = counts.submit[0];
  expect(req.method()).toBe('POST');
  expect(await req.headerValue('content-type')).toContain('application/json');
  expect(await req.headerValue('accept')).toContain('application/json');
  const body = JSON.parse(req.postData() as string) as Record<string, string>;
  expect(body['name']).toBe('Jane Doe');
  expect(body['email']).toBe('jane@example.com');
  expect(await response.headerValue('formspark-status')).toBeNull();
});

test('ajax botpoison: one JSON request with _botpoison, SDK inert without attribute', async ({ page }) => {
  const counts: RouteCounts = await setupRoutes(page);
  await page.goto('/ajax-botpoison.html');
  await fillForm(page);
  const urlBefore: string = page.url();
  const responsePromise = page.waitForResponse('**/submit-form.com/**');
  await page.click('button[type="submit"]');
  const response = await responsePromise;
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
  expect(page.url()).toBe(urlBefore);
  expect(counts.submit.length).toBe(1);
  expect(counts.unpkg).toBeGreaterThan(0);
  const req: Request = counts.submit[0];
  expect(await req.headerValue('content-type')).toContain('application/json');
  expect(await req.headerValue('accept')).toContain('application/json');
  const body = JSON.parse(req.postData() as string) as Record<string, string>;
  expect(body['_botpoison']).toBe('stub-solution-123');
  expect(await response.headerValue('formspark-status')).toBeNull();
});

test('ajax botpoison challenge failure restores UI, sends no request', async ({ page }) => {
  const counts: RouteCounts = await setupRoutes(page);
  await page.goto('/ajax-botpoison.html');
  await page.evaluate(() => {
    (window as unknown as Record<string, boolean>).__BOTPOISON_FAIL__ = true;
  });
  await fillForm(page);
  await page.click('button[type="submit"]');
  await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
  await expect(page.locator('[data-testid="success-message"]')).toBeHidden();
  await expect(page.locator('button[type="submit"]')).toBeEnabled();
  expect(counts.submit.length).toBe(0);
  await page.waitForTimeout(300);
  expect(counts.submit.length).toBe(0);
});

test('ajax http failure restores UI, sends no second request', async ({ page }) => {
  const counts: RouteCounts = await setupRoutes(page, { submitStatus: 500 });
  await page.goto('/ajax-unprotected.html');
  await fillForm(page);
  await page.click('button[type="submit"]');
  await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
  await expect(page.locator('[data-testid="success-message"]')).toBeHidden();
  await expect(page.locator('button[type="submit"]')).toBeEnabled();
  expect(counts.submit.length).toBe(1);
  await page.waitForTimeout(300);
  expect(counts.submit.length).toBe(1);
});

test('ajax double click sends one request', async ({ page }) => {
  const counts: RouteCounts = await setupRoutes(page, { submitDelayMs: 400 });
  await page.goto('/ajax-unprotected.html');
  await fillForm(page);
  await page.locator('button[type="submit"]').dblclick();
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible({ timeout: 8000 });
  expect(counts.submit.length).toBe(1);
});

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

test('mixed: SDK plus AJAX handler double-submits and redirects', async ({ page }) => {
  const counts: RouteCounts = await setupRoutes(page);
  await page.goto('/ajax-mixed.html');
  await fillForm(page);
  const fetchPromise = page.waitForRequest('**/submit-form.com/**');
  const navPromise = page.waitForURL('**/submitted.formspark.io/**');
  await page.click('button[type="submit"]');
  await fetchPromise;
  await navPromise;
  expect(counts.submit.length).toBe(1);
  expect(counts.submitted.length).toBe(1);
  expect(counts.unpkg).toBeGreaterThan(0);
  expect(page.url().includes('submitted.formspark.io')).toBe(true);
  const ajaxBody = JSON.parse(counts.submit[0].postData() as string) as Record<string, string>;
  expect(ajaxBody['_botpoison']).toBe('stub-solution-123');
  const nativeData: string = counts.submitted[0].postData() as string;
  expect(nativeData.includes('_botpoison=')).toBe(true);
});
