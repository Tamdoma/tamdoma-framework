import { test, expect } from '@playwright/test';

const MEASUREMENT_ID = 'G-MPA1234567';
const NO_STORE_PATH = '/about';

test.describe('MPA navigation', () => {
  test('native loads, back/forward reload and bfcache, menus/forms, single measurement', async ({ page }) => {
    const loaderHits: string[] = [];
    await page.route('**googletagmanager.com/gtag/js**', async (route) => {
      loaderHits.push(route.request().url());
      await route.fulfill({
        contentType: 'application/javascript',
        body: 'window.dataLayer = window.dataLayer || [];\nwindow.gtag = window.gtag || function(){window.dataLayer.push(arguments);};\n',
      });
    });

    await page.addInitScript(() => {
      const w = window as unknown as Record<string, unknown>;
      if (!Array.isArray(w.__persisted_flags)) {
        w.__persisted_flags = [];
      }
      window.addEventListener('pageshow', (event) => {
        (w.__persisted_flags as boolean[]).push(event.persisted);
        w.__last_persisted = event.persisted;
      });
      if (typeof w.__doc_id !== 'string') {
        w.__doc_id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      }
    });

    const configCount = (): Promise<number> =>
      page.evaluate((expectedId: string) => {
        const dl = (window as unknown as Record<string, unknown>).dataLayer as ArrayLike<unknown> | undefined;
        if (!dl || typeof dl.length !== 'number') return 0;
        let count = 0;
        for (let i = 0; i < dl.length; i += 1) {
          const entry = dl[i] as { 0?: unknown; 1?: unknown } | null;
          if (entry && entry[0] === 'config' && entry[1] === expectedId) count += 1;
        }
        return count;
      }, MEASUREMENT_ID);

    const lastPersisted = (): Promise<boolean | undefined> =>
      page.evaluate(() => (window as unknown as Record<string, boolean>).__last_persisted);

    const docId = (): Promise<string> =>
      page.evaluate(() => (window as unknown as Record<string, string>).__doc_id);

    const expectMenuSingleFlight = async (): Promise<void> => {
      await expect(page.locator('#nav-toggle')).toHaveAttribute('data-nav-ready', 'true');
      await page.evaluate(() => {
        (window as unknown as Record<string, number>).__nav_clicks = 0;
      });
      await page.locator('#nav-toggle').click();
      expect(await page.evaluate(() => (window as unknown as Record<string, number>).__nav_clicks)).toBe(1);
      await expect(page.locator('#nav-menu')).toHaveClass(/open/);
      await page.locator('#nav-toggle').click();
      expect(await page.evaluate(() => (window as unknown as Record<string, number>).__nav_clicks)).toBe(2);
      await expect(page.locator('#nav-menu')).not.toHaveClass(/open/);
    };

    const expectFormSingleFlight = async (): Promise<void> => {
      await expect(page.locator('#contact-form')).toHaveAttribute('data-form-ready', 'true');
      await page.evaluate(() => {
        (window as unknown as Record<string, number>).__submit_count = 0;
      });
      await page.locator('#contact-name').fill('Fixture User');
      await page.locator('#contact-submit').click();
      expect(await page.evaluate(() => (window as unknown as Record<string, number>).__submit_count)).toBe(1);
      await expect(page.locator('#form-status')).toBeVisible();
      await expect(page.locator('#form-status')).toContainText('Received 1');
      await page.locator('#contact-submit').click();
      expect(await page.evaluate(() => (window as unknown as Record<string, number>).__submit_count)).toBe(2);
      await expect(page.locator('#form-status')).toContainText('Received 2');
    };

    const expectReload = async (urlPattern: RegExp, knownDocs: Set<string>): Promise<string> => {
      await expect(page).toHaveURL(urlPattern);
      await expect(page.locator('h1')).toBeVisible();
      await expect.poll(lastPersisted, { timeout: 5000 }).toBe(false);
      const reloadedDoc = await docId();
      expect(reloadedDoc).toBeTruthy();
      expect(knownDocs.has(reloadedDoc)).toBe(false);
      knownDocs.add(reloadedDoc);
      await expect.poll(configCount, { timeout: 5000 }).toBe(1);
      return reloadedDoc;
    };

    const expectRestore = async (urlPattern: RegExp, expectedDoc: string, expectedCount: number): Promise<void> => {
      await expect(page).toHaveURL(urlPattern);
      await expect(page.locator('h1')).toBeVisible();
      await expect.poll(lastPersisted, { timeout: 5000 }).toBe(true);
      expect(await docId()).toBe(expectedDoc);
      await expect.poll(configCount, { timeout: 5000 }).toBe(expectedCount);
    };

    // Three fresh navigations are full document loads with one measurement each.
    const seenDocIds = new Set<string>();
    const freshPaths = ['/', '/about', '/contact'];
    for (const freshPath of freshPaths) {
      const hitsBefore = loaderHits.length;
      const response = await page.goto(freshPath, { waitUntil: 'load' });
      expect(response?.ok()).toBeTruthy();
      await expect(page.locator('h1')).toBeVisible();
      const cacheControl = response?.headers()['cache-control'] || '';
      if (freshPath === NO_STORE_PATH) {
        expect(cacheControl).toContain('no-store');
      } else {
        expect(cacheControl).not.toContain('no-store');
      }
      const id = await docId();
      expect(id).toBeTruthy();
      expect(seenDocIds.has(id)).toBe(false);
      seenDocIds.add(id);
      expect(await lastPersisted()).toBe(false);
      await expect.poll(configCount, { timeout: 5000 }).toBe(1);
      expect(loaderHits.length).toBe(hitsBefore + 1);
      expect(loaderHits[loaderHits.length - 1]).toContain(MEASUREMENT_ID);
    }
    expect(loaderHits.length).toBe(3);
    const homeFirstDoc = [...seenDocIds][0];
    let homeCount = 1;

    // Back to /about: no-store reload, new document, one measurement, loader refetch.
    {
      const hitsBefore = loaderHits.length;
      await page.goBack({ waitUntil: 'commit' });
      await expectReload(/\/about$/, seenDocIds);
      await expect.poll(() => Promise.resolve(loaderHits.length), { timeout: 5000 }).toBe(hitsBefore + 1);
      await expectMenuSingleFlight();
      await expectFormSingleFlight();
    }

    // Back to /: bfcache restore, same document, one new measurement, no loader refetch.
    {
      const hitsBefore = loaderHits.length;
      await page.goBack({ waitUntil: 'commit' });
      homeCount += 1;
      await expectRestore(/\/$/, homeFirstDoc, homeCount);
      expect(loaderHits.length).toBe(hitsBefore);
      await expectMenuSingleFlight();
      await expectFormSingleFlight();
    }

    // Forward to /about: no-store reload again.
    {
      const hitsBefore = loaderHits.length;
      await page.goForward({ waitUntil: 'commit' });
      await expectReload(/\/about$/, seenDocIds);
      await expect.poll(() => Promise.resolve(loaderHits.length), { timeout: 5000 }).toBe(hitsBefore + 1);
      await expectMenuSingleFlight();
      await expectFormSingleFlight();
    }

    // Back to / again: restore (short hop, / was just stored).
    {
      const hitsBefore = loaderHits.length;
      await page.goBack({ waitUntil: 'commit' });
      homeCount += 1;
      await expectRestore(/\/$/, homeFirstDoc, homeCount);
      expect(loaderHits.length).toBe(hitsBefore);
      await expectMenuSingleFlight();
      await expectFormSingleFlight();
    }

    // Fresh goto /contact from /: clears forward history, new adjacent pair.
    let contactNewDoc = '';
    let contactNewCount = 1;
    {
      const hitsBefore = loaderHits.length;
      const response = await page.goto('/contact', { waitUntil: 'load' });
      expect(response?.ok()).toBeTruthy();
      await expect(page.locator('h1')).toBeVisible();
      expect(await lastPersisted()).toBe(false);
      contactNewDoc = await docId();
      expect(seenDocIds.has(contactNewDoc)).toBe(false);
      seenDocIds.add(contactNewDoc);
      await expect.poll(configCount, { timeout: 5000 }).toBe(1);
      expect(loaderHits.length).toBe(hitsBefore + 1);
      contactNewCount = 1;
    }

    // Back to /: restore.
    {
      const hitsBefore = loaderHits.length;
      await page.goBack({ waitUntil: 'commit' });
      homeCount += 1;
      await expectRestore(/\/$/, homeFirstDoc, homeCount);
      expect(loaderHits.length).toBe(hitsBefore);
    }

    // Forward to /contact: restore (short chain, proves forward bfcache).
    {
      const hitsBefore = loaderHits.length;
      await page.goForward({ waitUntil: 'commit' });
      contactNewCount += 1;
      await expectRestore(/\/contact$/, contactNewDoc, contactNewCount);
      expect(loaderHits.length).toBe(hitsBefore);
      await expectMenuSingleFlight();
      await expectFormSingleFlight();
    }
  });
});
