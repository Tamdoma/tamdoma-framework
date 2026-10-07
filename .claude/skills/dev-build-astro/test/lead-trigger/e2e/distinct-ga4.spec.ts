import { test, expect } from '@playwright/test';
import { getGenerateLeads } from './helpers';

test.describe('distinct-ga4 project', () => {
  test('french generated pages render localized copy through StatusPanel', async ({ page }) => {
    await page.route('**googletagmanager.com/gtag/**', (route) =>
      route.fulfill({ contentType: 'application/javascript', body: '' })
    );

    await page.goto('/merci/contact/?form=contact', { waitUntil: 'load' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('main#content .status-panel h1')).toHaveText('Merci pour votre message');
    await expect(page).toHaveTitle('Merci pour votre message | Fixture SARL');
    const robots = page.locator('head meta[name="robots"]');
    await expect(robots).toHaveCount(1);
    await expect(robots).toHaveAttribute('content', 'noindex');
    const html = await page.content();
    expect(html).toContain('initStatusLead');
    expect(html).toContain('"transport":"ga4-direct"');

    await page.goto('/form-error/', { waitUntil: 'load' });
    await expect(page.locator('main#content .status-panel h1')).toHaveText('Une erreur est survenue');
    await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    expect(await page.content()).not.toContain('initStatusLead');
  });

  test('each form attributes its own generate_lead event', async ({ page }) => {
    await page.route('**googletagmanager.com/gtag/**', (route) =>
      route.fulfill({ contentType: 'application/javascript', body: '' })
    );

    await page.goto('/contact', { waitUntil: 'load' });
    await page.locator('input[name="name"]').fill('Utilisateur Fixture');
    await page.locator('input[name="email"]').fill('utilisateur@example.fr');
    await Promise.all([
      page.waitForURL('**/merci/contact/**'),
      page.locator('button[type="submit"]').click(),
    ]);
    await expect(page).toHaveURL(/\/merci\/contact\/\?form=contact/);
    let leads = await getGenerateLeads(page);
    expect(leads).toHaveLength(1);
    expect(leads[0].form_name).toBe('contact');
    expect(leads[0].form_location).toBeUndefined();

    // Session flag: repeat visit to the same page adds nothing and strips params.
    await page.reload({ waitUntil: 'load' });
    await expect(page).not.toHaveURL(/form=/);
    leads = await getGenerateLeads(page);
    expect(leads).toHaveLength(0);

    await page.goto('/devis', { waitUntil: 'load' });
    await page.locator('input[name="name"]').fill('Utilisateur Fixture');
    await page.locator('input[name="email"]').fill('utilisateur@example.fr');
    await Promise.all([
      page.waitForURL('**/merci/devis/**'),
      page.locator('button[type="submit"]').click(),
    ]);
    await expect(page).toHaveURL(/\/merci\/devis\/\?form=devis/);
    leads = await getGenerateLeads(page);
    expect(leads).toHaveLength(1);
    expect(leads[0].form_name).toBe('devis');
    expect(leads[0].form_location).toBe('pied');
  });
});
