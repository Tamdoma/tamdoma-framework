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

    // Motion lifecycle trace: teardown/init mutate [data-animate] attributes.
    // Patch the attribute surfaces before the page scripts bind so pagehide's
    // teardown (`rm`) and persisted pageshow's re-init (`rm`+`set`) are
    // recorded against the ph/ps markers — observable only when the layout
    // binds these events on `window`; `document`-bound listeners never fire.
    await page.addInitScript(() => {
      const w = window as unknown as Record<string, unknown>;
      type TraceEntry = { t: string; op: string; name: string; persisted?: boolean };
      w.__motion_trace = [];
      const watched = (name: unknown): name is string =>
        name === 'data-motion-armed' || name === '--motion-delay';
      const record = (op: string, name: string): void => {
        (w.__motion_trace as TraceEntry[]).push({ t: 'dom', op, name });
      };
      const origSet = Element.prototype.setAttribute;
      Element.prototype.setAttribute = function (name: string, value: string) {
        if (watched(name)) record('set', name);
        return origSet.call(this, name, value);
      };
      const origRemove = Element.prototype.removeAttribute;
      Element.prototype.removeAttribute = function (name: string) {
        if (watched(name)) record('rm', name);
        return origRemove.call(this, name);
      };
      const origSetProp = CSSStyleDeclaration.prototype.setProperty;
      CSSStyleDeclaration.prototype.setProperty = function (name: string, value: string) {
        if (watched(name)) record('set', name);
        return origSetProp.call(this, name, value);
      };
      const origRemoveProp = CSSStyleDeclaration.prototype.removeProperty;
      CSSStyleDeclaration.prototype.removeProperty = function (name: string) {
        if (watched(name)) record('rm', name);
        return origRemoveProp.call(this, name);
      };
      window.addEventListener('pagehide', () => {
        (w.__motion_trace as TraceEntry[]).push({ t: 'ph', op: 'mark', name: 'pagehide' });
      });
      window.addEventListener('pageshow', (event) => {
        (w.__motion_trace as TraceEntry[]).push(
          { t: 'ps', op: 'mark', name: 'pageshow', persisted: (event as PageTransitionEvent).persisted },
        );
      });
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

    // Scroll / to the bottom before leaving it: on bfcache restore the hero
    // is out of viewport, so initMotion arms it and the trace's `set` entries
    // after the persisted `ps` mark are deterministic.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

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

      // Motion lifecycle, observed in the browser: leaving / ran teardown
      // (rm burst after the `ph` mark) and the persisted pageshow ran init
      // again (rm + set after the `ps` mark on this same document). A
      // `document`-bound fixture never fires these listeners and the marks
      // sit next to each other with no mutations between or after them.
      const { trace, scrollable } = await page.evaluate(() => ({
        trace: (window as unknown as Record<string, Array<{ t: string; op: string; name: string; persisted?: boolean }>>).__motion_trace,
        scrollable: document.body.scrollHeight > window.innerHeight,
      }));
      const phIdx = trace.findLastIndex((e) => e.t === 'ph');
      const psIdx = trace.findLastIndex((e) => e.t === 'ps');
      expect(phIdx).toBeGreaterThanOrEqual(0);
      expect(psIdx).toBeGreaterThan(phIdx);
      expect(trace[psIdx].persisted).toBe(true);
      expect(trace.slice(phIdx + 1, psIdx).some((e) => e.t === 'dom' && e.op === 'rm')).toBe(true);
      const afterRestore = trace.slice(psIdx + 1);
      expect(afterRestore.some((e) => e.t === 'dom' && e.op === 'rm')).toBe(true);
      if (scrollable) {
        expect(afterRestore.some((e) => e.t === 'dom' && e.op === 'set' && e.name === 'data-motion-armed')).toBe(true);
      }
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
