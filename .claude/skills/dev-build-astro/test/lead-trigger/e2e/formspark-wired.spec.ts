import { test, expect } from '@playwright/test';

const SOURCE_FIELDS = [
  'page_url',
  'landing_url',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
];

// The Botpoison loader is declared on every page; fulfill it locally so the
// spec never depends on unpkg.com being reachable.
test.beforeEach(async ({ page }) => {
  await page.route('**unpkg.com/@botpoison/browser**', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: '' })
  );
});

test.describe('formspark-wired project', () => {
  test('lead form renders every Step 3 field from the formspark prop', async ({ page }) => {
    await page.goto('/contact', { waitUntil: 'load' });
    const form = page.locator('form');

    await expect(form).toHaveAttribute('method', 'post');
    await expect(form).toHaveAttribute('action', 'https://submit-form.com/fixture-contact');
    await expect(form).toHaveAttribute('data-botpoison-public-key', 'fixture-public-key');
    await expect(form).toHaveAttribute('data-source-fields', '');

    // Build-time values live in the served markup; the fill script rewrites
    // live input values at load, so read the raw HTML for static ones.
    const html = await (await page.request.get('/contact')).text();
    expect(html).toContain('value="http://localhost/contact-thanks/?form=contact"');
    expect(html).toContain('value="http://localhost/form-error/"');
    expect(html).toContain('name="_append" value="false"');
    expect(html).toContain('name="page_url" value="http://localhost/contact"');
    for (const name of SOURCE_FIELDS.slice(1)) {
      expect(html).toContain(`name="${name}" value=""`);
    }

    // Every Step 3 control and source input is hidden inside the form.
    for (const name of ['_redirect', '_error', '_append', ...SOURCE_FIELDS]) {
      await expect(form.locator(`input[name="${name}"]`)).toHaveAttribute('type', 'hidden');
    }

    // Named visitor fields + a submit control; no file picker on this row.
    await expect(form.locator('input[name="name"]')).toHaveCount(1);
    await expect(form.locator('input[name="email"]')).toHaveCount(1);
    await expect(form.locator('textarea[name="message"]')).toHaveCount(1);
    await expect(form.locator('button[type="submit"]')).toHaveCount(1);
    await expect(form.locator('input[type="file"]')).toHaveCount(0);
    await expect(page.locator('input[name="crtezi"]')).toHaveCount(0);

    // Fill script ran: live values resolve to the served origin.
    const origin = new URL(page.url()).origin;
    expect(await form.locator('input[name="page_url"]').inputValue()).toBe(origin + '/contact');
    expect(await form.locator('input[name="landing_url"]').inputValue()).toBe(origin + '/contact');
    expect(await form.locator('input[name="_redirect"]').inputValue()).toBe(
      origin + '/contact-thanks/?form=contact'
    );
    expect(await form.locator('input[name="_error"]').inputValue()).toBe(origin + '/form-error/');
  });

  test('page-level scripts render once per page, including pages with no form', async ({ page }) => {
    await page.goto('/contact', { waitUntil: 'load' });
    await expect(page.locator('script[src="https://unpkg.com/@botpoison/browser"]')).toHaveCount(1);
    const fillScripts = await page
      .locator('script:not([src])')
      .evaluateAll((els) => els.filter((el) => (el.textContent ?? '').includes('fillSourceFields')).length);
    expect(fillScripts).toBe(1);

    await page.goto('/contact-thanks/', { waitUntil: 'load' });
    await expect(page.locator('form')).toHaveCount(0);
    await expect(page.locator('script[src="https://unpkg.com/@botpoison/browser"]')).toHaveCount(1);
    const fillOnThanks = await page
      .locator('script:not([src])')
      .evaluateAll((els) => els.filter((el) => (el.textContent ?? '').includes('fillSourceFields')).length);
    expect(fillOnThanks).toBe(1);
  });

  test('wrapper section forwards the prop and renders the upload carrier', async ({ page }) => {
    await page.goto('/quote?utm_source=fixture&utm_medium=e2e', { waitUntil: 'load' });
    const form = page.locator('form');

    // The prop reached the component through the section forward.
    await expect(page.locator('section#quote form')).toHaveCount(1);
    await expect(form).toHaveAttribute('method', 'post');
    await expect(form).toHaveAttribute('action', 'https://submit-form.com/fixture-quote');
    await expect(form).toHaveAttribute('data-botpoison-public-key', 'fixture-public-key');
    await expect(form).toHaveAttribute('data-source-fields', '');

    const html = await (await page.request.get('/quote')).text();
    expect(html).toContain('value="http://localhost/quote-thanks/?form=quote"');
    expect(html).toContain('name="page_url" value="http://localhost/quote"');

    // Upload carrier: unnamed picker, named hidden input, retention notice.
    const picker = form.locator('input[type="file"]');
    await expect(picker).toHaveCount(1);
    await expect(picker).toHaveAttribute('accept', '.pdf,.jpg,.jpeg,.png,.webp,.dwg,.dxf');
    expect(await picker.getAttribute('name')).toBeNull();
    const carrier = form.locator('input[name="crtezi"]');
    await expect(carrier).toHaveAttribute('type', 'hidden');
    await expect(carrier).toHaveAttribute('value', '');
    await expect(form.locator('input[name="_email.template.title"]')).toHaveAttribute('type', 'hidden');
    await expect(form.locator('input[name="_email.template.title"]')).toHaveAttribute(
      'value',
      'New submission. Attached files are deleted after 30 days.'
    );

    // Every Step 3 control and source input is hidden on the wrapper path too.
    for (const name of ['_redirect', '_error', '_append', ...SOURCE_FIELDS]) {
      await expect(form.locator(`input[name="${name}"]`)).toHaveAttribute('type', 'hidden');
    }

    // Upload script rendered after its data-file-upload block inside the form.
    const uploadScripts = await page
      .locator('script:not([src])')
      .evaluateAll((els) => els.filter((el) => (el.textContent ?? '').includes('x-file-name')).length);
    expect(uploadScripts).toBe(1);

    // Fill script captured utm_* from the first-URL landing.
    const origin = new URL(page.url()).origin;
    expect(await form.locator('input[name="utm_source"]').inputValue()).toBe('fixture');
    expect(await form.locator('input[name="utm_medium"]').inputValue()).toBe('e2e');
    expect(await form.locator('input[name="utm_campaign"]').inputValue()).toBe('');
    expect(await form.locator('input[name="landing_url"]').inputValue()).toBe(
      origin + '/quote?utm_source=fixture&utm_medium=e2e'
    );

    const uploadedUrl = origin + '/_uploads/drawing.pdf';
    await page.route('**/_uploads', (route) => route.fulfill({ json: { url: uploadedUrl } }));
    await picker.setInputFiles({
      name: 'drawing.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n'),
    });
    await expect(carrier).toHaveValue(uploadedUrl);
  });
});
