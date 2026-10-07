import { test, expect } from '@playwright/test';
import { getLeads, routeGtmStub, waitLeads } from './helpers';

test.describe('shared-gtm project', () => {
  test('generated status pages render through the project layout', async ({ page }) => {
    const gtmHits = await routeGtmStub(page);

    await page.goto('/thank-you/?form=contact', { waitUntil: 'load' });
    await expect(page.locator('main#content')).toBeVisible();
    await expect(page.locator('main#content h1')).toHaveText('Thank you');
    await expect(page.locator('header .org-name').first()).toHaveText('Fixture Org');
    await expect(page).toHaveTitle('Thank you | Fixture Org');
    const robots = page.locator('head meta[name="robots"]');
    await expect(robots).toHaveCount(1);
    await expect(robots).toHaveAttribute('content', 'noindex');
    const html = await page.content();
    expect(html).toContain('initStatusLead');
    expect(html).toContain('"transport":"gtm"');

    await page.goto('/form-error/', { waitUntil: 'load' });
    await expect(page.locator('main#content h1')).toHaveText('Something went wrong');
    const errorRobots = page.locator('head meta[name="robots"]');
    await expect(errorRobots).toHaveCount(1);
    await expect(errorRobots).toHaveAttribute('content', 'noindex');
    expect(await page.content()).not.toContain('initStatusLead');

    expect(gtmHits.length).toBeGreaterThanOrEqual(1);
    expect(gtmHits[0]).toContain('GTM-FIXTURE');
  });

  test('one generate_lead per form per session', async ({ page }) => {
    await routeGtmStub(page);

    // (a) POST contact through the stub -> one lead attributed to contact.
    await page.goto('/contact', { waitUntil: 'load' });
    await page.locator('input[name="name"]').fill('Fixture User');
    await page.locator('input[name="email"]').fill('fixture@example.com');
    await Promise.all([
      page.waitForURL('**/thank-you/**'),
      page.locator('button[type="submit"]').click(),
    ]);
    await waitLeads(page);
    await expect(page).toHaveURL(/\/thank-you\/\?form=contact/);
    let leads = await getLeads(page);
    expect(leads).toHaveLength(1);
    expect(leads[0].event).toBe('generate_lead');
    expect(leads[0].form_name).toBe('contact');
    expect(leads[0].form_location).toBe('');

    // (b) Reload strips the form params and adds no lead.
    await page.reload({ waitUntil: 'load' });
    await waitLeads(page);
    await expect(page).not.toHaveURL(/form=/);
    leads = await getLeads(page);
    expect(leads).toHaveLength(0);

    // (c) Direct visit adds nothing either.
    await page.goto('/thank-you/', { waitUntil: 'load' });
    await waitLeads(page);
    leads = await getLeads(page);
    expect(leads).toHaveLength(0);

    // (d) Second submission adds one lead attributed to quote + hero.
    await page.goto('/quote', { waitUntil: 'load' });
    await page.locator('input[name="name"]').fill('Fixture User');
    await page.locator('input[name="email"]').fill('fixture@example.com');
    await Promise.all([
      page.waitForURL('**/thank-you/**'),
      page.locator('button[type="submit"]').click(),
    ]);
    await waitLeads(page);
    await expect(page).toHaveURL(/\/thank-you\/\?form=quote/);
    leads = await getLeads(page);
    expect(leads).toHaveLength(1);
    expect(leads[0].form_name).toBe('quote');
    expect(leads[0].form_location).toBe('hero');
  });
});
