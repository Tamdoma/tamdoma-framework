import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const stubPath = path.join(here, '..', 'site', 'gtm-stub.js');

type Lead = { event: string; form_name: string; form_location: string };

test.describe('lead trigger', () => {
  test('one generate_lead per form key per session', async ({ page }) => {
    const stubBody = fs.readFileSync(stubPath, 'utf-8');
    const gtmHits: string[] = [];
    await page.route('**googletagmanager.com/gtm.js**', async (route) => {
      gtmHits.push(route.request().url());
      await route.fulfill({ contentType: 'application/javascript', body: stubBody });
    });

    const getLeads = (): Promise<Lead[]> =>
      page.evaluate(() => (window as unknown as { __leads?: Lead[] }).__leads ?? []);
    const waitLeads = (): Promise<unknown> =>
      page.waitForFunction(() => Array.isArray((window as unknown as Record<string, unknown>).__leads));

    // (a) POST contact through the stub -> lands on thank-you with one lead.
    await page.goto('/contact', { waitUntil: 'load' });
    await page.locator('input[name="name"]').fill('Fixture User');
    await Promise.all([
      page.waitForURL('**/thank-you/**'),
      page.locator('button[type="submit"]').click(),
    ]);
    await waitLeads();
    await expect(page).toHaveURL(/\/thank-you\/\?form=contact/);
    await expect(page.locator('main')).toHaveAttribute('data-form-key', 'contact');
    let leads = await getLeads();
    expect(leads).toHaveLength(1);
    expect(leads[0].event).toBe('generate_lead');
    expect(leads[0].form_name).toBe('contact');
    expect(leads[0].form_location).toBe('');
    let total = leads.length;
    expect(gtmHits.length).toBeGreaterThanOrEqual(1);
    expect(gtmHits[0]).toContain('GTM-FIXTURE');

    // (b) Reload strips form= and records nothing new.
    await page.reload({ waitUntil: 'load' });
    await waitLeads();
    await expect(page).not.toHaveURL(/form=/);
    leads = await getLeads();
    expect(leads).toHaveLength(0);
    expect(total).toBe(1);

    // (c) Fresh goto without form= records nothing new.
    await page.goto('/thank-you/', { waitUntil: 'load' });
    await waitLeads();
    await expect(page.locator('main')).not.toHaveAttribute('data-form-key', /.*/);
    leads = await getLeads();
    expect(leads).toHaveLength(0);
    expect(total).toBe(1);

    // (d) Second submission with form=quote adds one more lead.
    await page.goto('/quote', { waitUntil: 'load' });
    await page.locator('input[name="name"]').fill('Fixture User');
    await Promise.all([
      page.waitForURL('**/thank-you/**'),
      page.locator('button[type="submit"]').click(),
    ]);
    await waitLeads();
    await expect(page).toHaveURL(/\/thank-you\/\?form=quote/);
    await expect(page.locator('main')).toHaveAttribute('data-form-key', 'quote');
    leads = await getLeads();
    expect(leads).toHaveLength(1);
    expect(leads[0].form_name).toBe('quote');
    expect(leads[0].form_location).toBe('hero');
    total += leads.length;
    expect(total).toBe(2);
  });
});
