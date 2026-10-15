import { test, expect } from '@playwright/test';

// The emitted _redirect/_error values carry the configured site origin
// (http://localhost in this fixture); the canonical fillSourceFields
// script rewrites them to the served origin at load, so expectations
// derive from the page's own origin.

const SOURCE_FIELDS = [
  'page_url',
  'landing_url',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
] as const;

const UTM_VALUES = {
  utm_source: 'google',
  utm_medium: 'cpc',
  utm_campaign: 'drains-spring',
  utm_term: 'drain-cleaning',
  utm_content: 'ad-a',
} as const;

const LANDING_QUERY = new URLSearchParams({ ...UTM_VALUES, gclid: 'click-123' }).toString();

async function fillFormsparkForm(page: import('@playwright/test').Page): Promise<void> {
  await page.locator('#formspark-name').fill('Fixture User');
  await page.locator('#formspark-email').fill('fixture@example.com');
  await page.locator('#formspark-message').fill('Hello Formspark');
}

function postFields(postData: string | null): URLSearchParams {
  return new URLSearchParams(postData ?? '');
}

async function submitFormspark(page: import('@playwright/test').Page): Promise<URLSearchParams> {
  const origin = new URL(page.url()).origin;
  const posts: string[] = [];
  await page.route('**/submit-form.com/**', async (route) => {
    posts.push(route.request().postData() ?? '');
    const redirect = new URLSearchParams(route.request().postData() ?? '').get('_redirect') ?? '';
    const target = new URL(redirect);
    let pathname = target.pathname;
    while (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.slice(0, -1);
    }
    await route.fulfill({ status: 302, headers: { location: origin + pathname + target.search } });
  });
  await fillFormsparkForm(page);
  await Promise.all([
    page.waitForURL((url) => url.pathname === '/thank-you'),
    page.locator('#formspark-form button[type="submit"]').click(),
  ]);
  expect(posts.length).toBe(1);
  return postFields(posts[0]);
}

function expectUtmFields(fields: URLSearchParams, expected: Record<string, string>): void {
  for (const [name, value] of Object.entries(expected)) {
    expect(fields.get(name), `submitted field ${name}`).toBe(value);
  }
}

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
    const origin = new URL(page.url()).origin;
    await expect(form.locator('input[name="_redirect"]')).toHaveAttribute('value', origin + '/thank-you/?form=fixture-contact');
    await expect(form.locator('input[name="_error"]')).toHaveAttribute('value', origin + '/form-error/');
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
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });

  test.describe('source fields', () => {
    test('landing params are stored once and submitted from a later page', async ({ page }) => {
      const landing = `/?${LANDING_QUERY}`;
      await page.goto(landing, { waitUntil: 'load' });
      await page.goto('/about', { waitUntil: 'load' });
      const contact = `${new URL(page.url()).origin}/contact`;
      await page.goto('/contact', { waitUntil: 'load' });
      const fields = await submitFormspark(page);
      expect(fields.get('page_url')).toBe(contact);
      expect(fields.get('landing_url')).toBe(`${new URL(page.url()).origin}${landing}`);
      expectUtmFields(fields, UTM_VALUES);
    });

    test('later page views keep first landing values; a new tab restarts', async ({ page, browser }) => {
      await page.goto(`/?${LANDING_QUERY}`, { waitUntil: 'load' });
      await page.goto('/about?utm_source=bing&utm_medium=organic&utm_campaign=other&utm_term=x&utm_content=y', {
        waitUntil: 'load',
      });
      await page.goto('/contact', { waitUntil: 'load' });
      const fields = await submitFormspark(page);
      expectUtmFields(fields, UTM_VALUES);
      expect(fields.get('landing_url')).toContain('gclid=click-123');

      const context = await browser.newContext();
      const fresh = await context.newPage();
      try {
        const relanding = '/?utm_source=newsletter&utm_medium=email&utm_campaign=april&utm_term=n&utm_content=n';
        await fresh.goto(relanding, { waitUntil: 'load' });
        await fresh.goto('/contact', { waitUntil: 'load' });
        const freshFields = await submitFormspark(fresh);
        expect(freshFields.get('landing_url')).toBe(`${new URL(fresh.url()).origin}${relanding}`);
        expect(freshFields.get('utm_source')).toBe('newsletter');
        expect(freshFields.get('utm_medium')).toBe('email');
      } finally {
        await context.close();
      }
    });

    test('a parameter-free landing records that URL and empty utm fields', async ({ page }) => {
      await page.goto('/about', { waitUntil: 'load' });
      const origin = new URL(page.url()).origin;
      await page.goto('/contact', { waitUntil: 'load' });
      const fields = await submitFormspark(page);
      expect(fields.get('landing_url')).toBe(`${origin}/about`);
      for (const name of SOURCE_FIELDS.filter((n) => n.startsWith('utm_'))) {
        expect(fields.get(name), `submitted field ${name}`).toBe('');
      }
      expect(fields.get('page_url')).toBe(`${origin}/contact`);
    });

    test('without JavaScript the form submits page_url from the build-time URL', async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      try {
        await page.goto('/contact', { waitUntil: 'load' });
        const fields = await submitFormspark(page);
        expect(fields.get('page_url')).toBe('http://localhost/contact');
        expect(fields.get('landing_url')).toBe('');
        expect(fields.get('utm_source')).toBe('');
      } finally {
        await context.close();
      }
    });

    test('storage-unavailable falls back to the current page URL', async ({ page }) => {
      await page.addInitScript(() => {
        const deny = (): never => {
          throw new DOMException('denied', 'SecurityError');
        };
        Object.defineProperty(Storage.prototype, 'getItem', { value: deny, configurable: true });
        Object.defineProperty(Storage.prototype, 'setItem', { value: deny, configurable: true });
      });
      await page.goto('/about?utm_source=google&utm_medium=cpc&utm_campaign=fall&utm_term=t&utm_content=c', {
        waitUntil: 'load',
      });
      const origin = new URL(page.url()).origin;
      await page.goto('/contact?utm_source=bing&utm_medium=cpc&utm_campaign=now&utm_term=t2&utm_content=c2', {
        waitUntil: 'load',
      });
      const fields = await submitFormspark(page);
      expect(fields.get('landing_url')).toBe(
        `${origin}/contact?utm_source=bing&utm_medium=cpc&utm_campaign=now&utm_term=t2&utm_content=c2`
      );
      expect(fields.get('utm_source')).toBe('bing');
      expect(fields.get('utm_campaign')).toBe('now');
      expect(fields.get('page_url')).toBe(
        `${origin}/contact?utm_source=bing&utm_medium=cpc&utm_campaign=now&utm_term=t2&utm_content=c2`
      );
    });
  });
});
