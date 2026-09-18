import { test, expect } from '@playwright/test';

const REDIRECT_VALUE = 'http://localhost/thank-you/?form=fixture-contact';
const ERROR_VALUE = 'http://localhost/form-error/';

test.describe('form archetype pages', () => {
  test('thank-you and form-error serve noindex', async ({ page }) => {
    for (const route of ['/thank-you', '/form-error']) {
      const response = await page.goto(route, { waitUntil: 'load' });
      expect(response?.ok()).toBeTruthy();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    }
  });

  test('sitemap omits archetype routes', async ({ page }) => {
    const response = await page.request.get('/sitemap.xml');
    expect(response.ok()).toBeTruthy();
    const sitemap = await response.text();
    expect(sitemap).not.toContain('thank-you');
    expect(sitemap).not.toContain('form-error');
    expect(sitemap).toContain('/contact');
  });

  test('contact page carries static Formspark wiring', async ({ page }) => {
    await page.goto('/contact', { waitUntil: 'load' });
    const form = page.locator('#formspark-form');
    await expect(form).toHaveAttribute('action', 'https://submit-form.com/fixture-form');
    await expect(form).toHaveAttribute('method', 'post');
    await expect(form.locator('input[name="_redirect"]')).toHaveAttribute('value', REDIRECT_VALUE);
    await expect(form.locator('input[name="_error"]')).toHaveAttribute('value', ERROR_VALUE);
    await expect(form.locator('input[name="_append"]')).toHaveAttribute('value', 'false');
    await expect(page.locator('#contact-form')).toBeVisible();
  });

  test('stubbed submit 302s to _redirect with form key on main', async ({ page }) => {
    await page.goto('/contact', { waitUntil: 'load' });
    const origin = new URL(page.url()).origin;
    let postCount = 0;
    await page.route('**/submit-form.com/**', async (route) => {
      postCount += 1;
      const redirect = new URLSearchParams(route.request().postData() ?? '').get('_redirect') ?? '';
      const target = new URL(redirect);
      let pathname = target.pathname;
      while (pathname.length > 1 && pathname.endsWith('/')) {
        pathname = pathname.slice(0, -1);
      }
      await route.fulfill({ status: 302, headers: { location: origin + pathname + target.search } });
    });
    await page.locator('#formspark-name').fill('Fixture User');
    await page.locator('#formspark-email').fill('fixture@example.com');
    await page.locator('#formspark-message').fill('Hello Formspark');
    await Promise.all([
      page.waitForURL((url) => url.pathname === '/thank-you' && url.searchParams.get('form') === 'fixture-contact'),
      page.locator('#formspark-form button[type="submit"]').click(),
    ]);
    expect(postCount).toBe(1);
    await expect(page.locator('#main-content')).toHaveAttribute('data-form-key', 'fixture-contact');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });
});
