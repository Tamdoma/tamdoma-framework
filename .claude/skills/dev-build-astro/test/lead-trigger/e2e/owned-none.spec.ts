import { test, expect } from '@playwright/test';

test.describe('owned-none project', () => {
  test('authored thank-you page is served without any lead event', async ({ page }) => {
    const external: string[] = [];
    await page.route('**googletagmanager.com/**', (route) => {
      external.push(route.request().url());
      return route.fulfill({ contentType: 'application/javascript', body: '' });
    });

    await page.goto('/contact', { waitUntil: 'load' });
    await page.locator('input[name="name"]').fill('Fixture User');
    await Promise.all([
      page.waitForURL('**/thank-you/**'),
      page.locator('button[type="submit"]').click(),
    ]);
    await expect(page).toHaveURL(/\/thank-you\/\?form=contact/);
    await expect(page.locator('main#content h1')).toHaveText('Thanks from the project');
    await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    expect(await page.content()).not.toContain('initStatusLead');

    await page.reload({ waitUntil: 'load' });
    const dataLayer = await page.evaluate(
      () => (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? []
    );
    expect(dataLayer).toHaveLength(0);
    expect(external).toHaveLength(0);
  });

  test('generated info-thanks page pushes nothing without a sink', async ({ page }) => {
    const external: string[] = [];
    await page.route('**googletagmanager.com/**', (route) => {
      external.push(route.request().url());
      return route.fulfill({ contentType: 'application/javascript', body: '' });
    });

    await page.goto('/info', { waitUntil: 'load' });
    await page.locator('input[name="name"]').fill('Fixture User');
    await Promise.all([
      page.waitForURL('**/info-thanks/**'),
      page.locator('button[type="submit"]').click(),
    ]);
    await expect(page).toHaveURL(/\/info-thanks\/\?form=info/);
    const html = await page.content();
    expect(html).toContain('initStatusLead');
    expect(html).toContain('"transport":"none"');
    expect(await page.evaluate(() => (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [])).toHaveLength(0);
    await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex');

    // transport 'none' still marks and strips the session flag on reload.
    await page.reload({ waitUntil: 'load' });
    await expect(page).not.toHaveURL(/form=/);
    expect(await page.evaluate(() => (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [])).toHaveLength(0);
    expect(external).toHaveLength(0);
  });
});
