import { test, expect } from '@playwright/test';
import { getLeads, routeGtmStub, waitLeads } from './helpers';

// Runs only against the defer_gtm:true build (run.js phase).
test('deferred gtm still lands the lead after consent', async ({ page }) => {
  const gtmHits = await routeGtmStub(page);

  await page.goto('/contact', { waitUntil: 'load' });
  await page.locator('input[name="name"]').fill('Fixture User');
    await page.locator('input[name="email"]').fill('fixture@example.com');
  await Promise.all([
    page.waitForURL('**/thank-you/**'),
    page.locator('button[type="submit"]').click(),
  ]);
  await expect(page).toHaveURL(/\/thank-you\/\?form=contact/);

  // Stamped transport queued the lead onto dataLayer even though gtm.js was
  // never requested: consent gating does not drop attribution.
  expect(gtmHits).toHaveLength(0);
  const dataLayer = await page.evaluate(
    () => (window as unknown as { dataLayer?: { form_name?: string }[] }).dataLayer ?? []
  );
  expect(dataLayer.filter((e) => e && typeof e === 'object' && e.form_name === 'contact')).toHaveLength(1);
  expect(await getLeads(page)).toHaveLength(0);

  await page.locator('[data-consent-accept]').click();
  await waitLeads(page);
  const leads = await getLeads(page);
  expect(leads).toHaveLength(1);
  expect(leads[0].event).toBe('generate_lead');
  expect(leads[0].form_name).toBe('contact');
  expect(gtmHits.length).toBeGreaterThanOrEqual(1);
  expect(gtmHits[0]).toContain('GTM-FIXTURE');
});
