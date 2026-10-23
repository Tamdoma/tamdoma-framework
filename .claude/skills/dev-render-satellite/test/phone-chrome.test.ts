/**
 * Phone chrome proofs (phone-chrome-fit leaf, plan U1, brief criteria 1-3, 7).
 * Pages render through renderPage with the generated stylesheet inlined via
 * page.setContent in headless Chromium, so the page's own sanctioned inline
 * script runs (no synthetic listeners). Menu close paths are driven with real
 * input taps: a hit-test to the summary is asserted before each tap so a
 * panel painting over its toggle fails on the hit-test, not a timeout.
 * JS-off coverage runs a context with javaScriptEnabled: false. Trace kept
 * under TAMDOMA_CAPTURE_DIR or os.tmpdir(), no video.
 *
 * assets carries both logo and favicon: the brand image is `.site-logo` on
 * the leaf base and `.site-mark` after the header-mark merge, so the fixture
 * renders either era.
 */

import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { launchTestBrowser } from '../../_shared/libraries/browser-owner/index.mjs';
import { serveStatic } from '../../_shared/libraries/static-http.mjs';
import { generateSatelliteTokens } from '../../design-create-design-system/scripts/generate-satellite-tokens';
import { renderPage, type PageSource } from '../scripts/render-page';
import { parseTokensYaml } from '../scripts/tokens-css';
import { fontFacesFor, loadProfilePool, type DesignProfile } from '../scripts/profiles';
import type { PageContext } from '../templates/context';
import { tokensToStylesheet } from '../templates/styles';

const TEST_TIMEOUT_MS = 120000;

const TOKENS = parseTokensYaml(
  generateSatelliteTokens({ persona_id: 'phone-chrome', business_name: 'Phone Chrome' } as never)
);

// Every pool profile is exercised: the stylesheet carries that profile's
// font faces, spacing, radius and measured pinned offsets, and @font-face
// srcs resolve against a loopback server over the frozen fonts dir.
let fontServer: { origin: string; close: () => Promise<void> } | null = null;
const stylesheetCache = new Map<string, string>();
const stylesheetFor = (profile: DesignProfile): string => {
  const cached = stylesheetCache.get(profile.id);
  if (cached !== undefined) return cached;
  const faces = fontFacesFor(profile).map((face) => ({ ...face, href: (fontServer as { origin: string }).origin + '/' + face.file }));
  const css = tokensToStylesheet(TOKENS, profile, faces);
  stylesheetCache.set(profile.id, css);
  return css;
};
const PROFILE_POOL = loadProfilePool();
const DEFAULT_PROFILE = PROFILE_POOL[0] as DesignProfile;

const MARK_96 =
  'data:image/svg+xml,' +
  encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='96' height='32'></svg>");

// The longest business name and menu label in the renderer fixtures: long
// enough to wrap twice at 320 and to have clipped under the removed ellipsis.
const LONG_NAME =
  'Comprehensive Residential Plumbing Heating and Emergency Leak Repair Services of the Greater Metropolitan Area';
const LONG_LABEL = 'Browse every section and service';

const HEADER_VARIANTS = ['brand-left', 'brand-center', 'nav-minimal', 'brand-right'] as const;
const MENU_KINDS = ['drawer', 'overlay', 'sheet'] as const;
const BEHAVIOURS = ['static', 'pinned', 'pinned-bar'] as const;
type HeaderVariant = (typeof HEADER_VARIANTS)[number];
type MenuKind = (typeof MENU_KINDS)[number];
type Behaviour = (typeof BEHAVIOURS)[number];

function fixtureCtx(overrides: {
  header_nav?: HeaderVariant;
  headerBehaviour?: Behaviour;
  mobileMenu?: MenuKind;
  businessName?: string;
  menuLabel?: string;
  strapline?: string | null;
  profile?: DesignProfile;
}): PageContext {
  return {
    siteId: 'phone-site',
    siteUrl: 'https://phone.example',
    businessName: overrides.businessName ?? 'Phone Chrome Fit Co',
    clientLink: null,
    contactUrlPath: '/contact',
    nav: [
      { urlPath: '/', title: 'Home', depth: 0 },
      { urlPath: '/services', title: 'Services', depth: 0 },
      { urlPath: '/contact', title: 'Contact', depth: 0 }
    ],
    chrome: {
      menuLabel: overrides.menuLabel ?? 'Menu',
      footerLine: 'Fixture footer line.',
      strapline: overrides.strapline ?? null,
      notFound: { heading: 'Not found', body: 'Missing page.', returnLink: 'Home' }
    },
    chromePlan: {
      headerBehaviour: overrides.headerBehaviour ?? 'static',
      mobileMenu: overrides.mobileMenu ?? 'drawer'
    },
    assignment: {
      header_nav: overrides.header_nav ?? 'brand-left',
      hero: 'hero-plain',
      hierarchy: 'standard',
      columns: 'single',
      footer: 'single-line'
    },
    assets: {
      stylesheet: '/assets/site.css',
      logo: MARK_96,
      favicon: MARK_96,
      background: '/assets/bg.svg',
      ogCard: '/assets/og.svg'
    } as PageContext['assets'],
    rendererVersion: '0.0.0'
  };
}

const SOURCE: PageSource = {
  urlPath: '/',
  title: 'Phone Chrome Fit Co',
  metaDescription: 'Fixture home page for phone chrome proofs.',
  pageKind: 'home',
  depth: 0,
  parentUrlPath: null,
  bodyMarkdown:
    'Fixture body copy.\n\n' +
    '[A real link](/services) gives focus somewhere outside the menu to land on.\n',
  schemaGraph: [],
  noindex: false
};

function htmlFor(overrides: Parameters<typeof fixtureCtx>[0]): string {
  const profile = overrides.profile ?? DEFAULT_PROFILE;
  const { page } = renderPage(fixtureCtx(overrides), SOURCE, new Map());
  return page.html.replace(
    '<link rel="stylesheet" href="/assets/site.css">',
    '<style>' + stylesheetFor(profile) + '</style>'
  );
}

async function withPage<T>(
  context: BrowserContext,
  html: string,
  run: (page: Page) => Promise<T>
): Promise<T> {
  const page = await context.newPage();
  try {
    await page.setContent(html);
    return await run(page);
  } finally {
    await page.close();
  }
}

/** ElementFromPoint at the visible centre of the summary: the tap a touch user makes. */
const toggleHitTest = (page: Page): Promise<{ rect: { x: number; y: number; width: number; height: number }; hitIsToggle: boolean }> =>
  page.evaluate(() => {
    const summary = document.querySelector('details.site-menu > summary') as HTMLElement;
    const rect = summary.getBoundingClientRect();
    const cx = Math.min(Math.max(rect.left + rect.width / 2, 0), window.innerWidth - 1);
    const cy = Math.min(Math.max(rect.top + rect.height / 2, 0), window.innerHeight - 1);
    const hit = document.elementFromPoint(cx, cy);
    return {
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      hitIsToggle: hit === summary || summary.contains(hit)
    };
  });

const menuState = (page: Page): Promise<{ open: boolean; focusOnToggle: boolean; focusInsideMenu: boolean }> =>
  page.evaluate(() => {
    const menu = document.querySelector('details.site-menu') as HTMLDetailsElement;
    const summary = menu.querySelector('summary');
    const active = document.activeElement;
    return {
      open: menu.open === true,
      focusOnToggle: active === summary,
      focusInsideMenu: active !== null && menu.contains(active)
    };
  });

const openMenu = (page: Page): Promise<void> =>
  page.evaluate(() => {
    (document.querySelector('details.site-menu') as HTMLDetailsElement).open = true;
  });

let browser: Browser | null = null;
let context: BrowserContext | null = null;
let noJsContext: BrowserContext | null = null;
let touchContext: BrowserContext | null = null;
const ready = (async () => {
  fontServer = await serveStatic(resolve(__dirname, '..', 'fonts'), null);
  browser = await launchTestBrowser(chromium);
  context = await browser.newContext({ viewport: { width: 360, height: 800 } });
  await context.tracing.start({ screenshots: true, snapshots: true });
  noJsContext = await browser.newContext({ viewport: { width: 360, height: 800 }, javaScriptEnabled: false });
  touchContext = await browser.newContext({ viewport: { width: 360, height: 800 }, hasTouch: true });
})();

describe('criterion 1: the open menu closes from its own toggle in every menu kind', () => {
  for (const kind of MENU_KINDS) {
    for (const profile of PROFILE_POOL) {
    test('tap on the open ' + kind + " menu's toggle closes it with focus on the toggle at 360 (" + profile.id + ')', async () => {
      await ready;
      const html = htmlFor({ mobileMenu: kind, profile });
      await withPage(context as BrowserContext, html, async (page) => {
        await openMenu(page);
        const hit = await toggleHitTest(page);
        expect(hit.hitIsToggle, kind + ': the open panel must not cover its toggle (rect ' + JSON.stringify(hit.rect) + ')').toBe(true);
        await page.click('details.site-menu > summary');
        const state = await menuState(page);
        expect(state.open, kind + ': tap must close').toBe(false);
        expect(state.focusOnToggle, kind + ': focus must be on the toggle after tap close').toBe(true);
      });
    }, TEST_TIMEOUT_MS);

    test('Escape closes the open ' + kind + ' menu and refocuses the toggle at 360 (' + profile.id + ')', async () => {
      await ready;
      const html = htmlFor({ mobileMenu: kind, profile });
      await withPage(context as BrowserContext, html, async (page) => {
        await openMenu(page);
        await page.evaluate(() => (document.querySelector('details.site-menu > summary') as HTMLElement).focus());
        await page.keyboard.press('Escape');
        const state = await menuState(page);
        expect(state.open).toBe(false);
        expect(state.focusOnToggle).toBe(true);
      });
    }, TEST_TIMEOUT_MS);

    test('focus leaving the open ' + kind + ' menu closes it without moving focus at 360 (' + profile.id + ')', async () => {
      await ready;
      const html = htmlFor({ mobileMenu: kind, profile });
      await withPage(context as BrowserContext, html, async (page) => {
        await openMenu(page);
        await page.evaluate(() => (document.querySelector('details.site-menu nav a') as HTMLElement).focus());
        let state = await menuState(page);
        // Tab once per link: each Tab inside the menu keeps it open.
        for (let i = 0; i < 4 && state.open; i += 1) {
          await page.keyboard.press('Tab');
          const now = await menuState(page);
          if (now.open) {
            expect(now.focusInsideMenu, kind + ': menu still open but focus already outside').toBe(true);
          }
          state = now;
        }
        expect(state.open, kind + ': focus leaving must close the menu').toBe(false);
        expect(state.focusInsideMenu, kind + ': close must not move focus back inside the menu').toBe(false);
        expect(state.focusOnToggle, kind + ': focus-out close must not steal focus onto the toggle').toBe(false);
      });
    }, TEST_TIMEOUT_MS);

    test('with JS off the ' + kind + ' toggle opens and closes the menu at 360 (' + profile.id + ')', async () => {
      await ready;
      const html = htmlFor({ mobileMenu: kind, profile });
      await withPage(noJsContext as BrowserContext, html, async (page) => {
        const hit = await toggleHitTest(page);
        expect(hit.hitIsToggle, kind + ' JS-off: toggle must be the topmost element at its centre').toBe(true);
        await page.click('details.site-menu > summary', { timeout: 5000 });
        expect((await menuState(page)).open, kind + ' JS-off: tap must open').toBe(true);
        const openHit = await toggleHitTest(page);
        expect(openHit.hitIsToggle, kind + ' JS-off: the open panel must not cover its toggle').toBe(true);
        await page.click('details.site-menu > summary', { timeout: 5000 });
        expect((await menuState(page)).open, kind + ' JS-off: second tap must close').toBe(false);
      });
    }, TEST_TIMEOUT_MS);
    }
  }

  test('pinned-bar topbar: tap close works on the open overlay menu at 360', async () => {
    await ready;
    const html = htmlFor({ headerBehaviour: 'pinned-bar', mobileMenu: 'overlay' });
    await withPage(context as BrowserContext, html, async (page) => {
      await openMenu(page);
      const hit = await toggleHitTest(page);
      expect(hit.hitIsToggle, 'pinned-bar: the open overlay must not cover the topbar toggle').toBe(true);
      await page.click('details.site-menu > summary');
      const state = await menuState(page);
      expect(state.open).toBe(false);
      expect(state.focusOnToggle).toBe(true);
    });
  }, TEST_TIMEOUT_MS);
});

describe('criterion 2: the toggle is a 44px icon+label control painted above the panel', () => {
  for (const profile of PROFILE_POOL) {
  test('summary is at least 44x44 CSS px, shows icon and label, and is topmost while open (' + profile.id + ')', async () => {
    await ready;
    for (const kind of MENU_KINDS) {
      const html = htmlFor({ mobileMenu: kind, profile });
      await withPage(context as BrowserContext, html, async (page) => {
        const geometry = await page.evaluate(() => {
          const summary = document.querySelector('details.site-menu > summary') as HTMLElement;
          const rect = summary.getBoundingClientRect();
          const icon = summary.querySelector('svg, .menu-icon, [class*="icon"]');
          return {
            width: rect.width,
            height: rect.height,
            iconPresent: icon !== null && (icon as HTMLElement).getBoundingClientRect().width > 0,
            labelText: summary.textContent?.trim() ?? ''
          };
        });
        expect(geometry.width, kind + ': toggle width').toBeGreaterThanOrEqual(44);
        expect(geometry.height, kind + ': toggle height').toBeGreaterThanOrEqual(44);
        expect(geometry.iconPresent, kind + ': toggle shows an icon distinct from the label').toBe(true);
        expect(geometry.labelText.length, kind + ': toggle shows its label').toBeGreaterThan(0);
        await openMenu(page);
        const afterOpen = await toggleHitTest(page);
        expect(afterOpen.hitIsToggle, kind + ': toggle must paint above the open panel').toBe(true);
      });
    }
  }, TEST_TIMEOUT_MS);
  }
});

describe('criterion 3: the phone header never clips the brand and keeps the toggle on screen', () => {
  const brandFitEval = `(function () {
    const chrome = document.querySelector('.site-topbar') ?? document.querySelector('.site-header');
    const anchor = chrome.querySelector('a');
    const textNodes = [...anchor.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE || (n.nodeType === Node.ELEMENT_NODE && !n.matches('img')));
    const range = document.createRange();
    const textRects = [];
    for (const node of textNodes) {
      range.selectNodeContents(node);
      textRects.push(...[...range.getClientRects()].map((r) => ({ top: r.top, bottom: r.bottom, left: r.left, right: r.right })));
    }
    const chromeRect = chrome.getBoundingClientRect();
    const clippingAncestors = [];
    let clipped = false;
    const union = textRects.length === 0 ? null : {
      top: Math.min(...textRects.map((r) => r.top)),
      bottom: Math.max(...textRects.map((r) => r.bottom)),
      left: Math.min(...textRects.map((r) => r.left)),
      right: Math.max(...textRects.map((r) => r.right))
    };
    let node = anchor.parentElement;
    while (node && node !== chrome.parentElement && union) {
      const cs = getComputedStyle(node);
      const clips = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
      if (clips) {
        const r = node.getBoundingClientRect();
        if (union.bottom > r.bottom + 1 || union.right > r.right + 1 || union.left < r.left - 1) {
          clipped = true;
          clippingAncestors.push(node.tagName + '.' + String(node.className));
        }
      }
      node = node.parentElement;
    }
    const mark = anchor.querySelector('img');
    const summary = document.querySelector('details.site-menu > summary');
    const sr = summary ? summary.getBoundingClientRect() : null;
    return {
      clipped,
      clippingAncestors,
      markTop: mark ? mark.getBoundingClientRect().top : null,
      textTop: union ? union.top : null,
      chromeBottom: chromeRect.bottom,
      pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      toggleOnScreen: sr !== null && sr.top >= 0 && sr.bottom <= window.innerHeight && sr.left >= 0 && sr.right <= window.innerWidth,
      brandText: anchor.textContent.trim()
    };
  })()`;

  for (const profile of PROFILE_POOL) {
  for (const variant of HEADER_VARIANTS) {
    for (const behaviour of BEHAVIOURS) {
      for (const width of [320, 360, 390]) {
        test('longest brand fits ' + variant + ' ' + behaviour + ' at ' + width + ' (' + profile.id + ')', async () => {
          await ready;
          const html = htmlFor({
            header_nav: variant,
            headerBehaviour: behaviour,
            mobileMenu: 'overlay',
            businessName: LONG_NAME,
            menuLabel: LONG_LABEL,
            strapline: width === 320 ? 'Serving the whole metro with same-day dispatch since 1998' : null,
            profile
          });
          await withPage(context as BrowserContext, html, async (page) => {
            await page.setViewportSize({ width, height: 800 });
            const result = await page.evaluate(brandFitEval);
            expect(result.clipped, variant + '/' + behaviour + '@' + width + ': brand clipped by ' + JSON.stringify(result.clippingAncestors)).toBe(false);
            expect(result.pageOverflow <= 1, variant + '/' + behaviour + '@' + width + ': page overflow ' + result.pageOverflow).toBe(true);
            expect(result.toggleOnScreen, variant + '/' + behaviour + '@' + width + ': toggle off screen').toBe(true);
            expect(result.brandText).toBe(LONG_NAME);
            expect(Math.abs((result.markTop as number) - (result.textTop as number)), variant + '/' + behaviour + '@' + width + ': mark must align to the first brand line').toBeLessThanOrEqual(4);
          });
        }, TEST_TIMEOUT_MS);
      }
    }
  }
  }

  for (const profile of PROFILE_POOL) {
  test('pinned offsets clear measured sticky chrome + 16px at phone widths with the longest brand (' + profile.id + ')', async () => {
    await ready;
    for (const behaviour of ['pinned', 'pinned-bar'] as const) {
      for (const variant of HEADER_VARIANTS) {
        for (const width of [320, 360, 390, 1440]) {
          const html = htmlFor({
            header_nav: variant,
            headerBehaviour: behaviour,
            businessName: LONG_NAME,
            strapline: 'Serving the whole metro since 1998',
            profile
          });
          await withPage(context as BrowserContext, html, async (page) => {
            await page.setViewportSize({ width, height: 800 });
            const result = await page.evaluate((sel) => {
              const sticky = document.querySelector(sel) as HTMLElement;
              const raw = getComputedStyle(document.body).getPropertyValue('--pinned-offset').trim();
              const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
              const offsetPx = raw.endsWith('rem') ? parseFloat(raw) * rootPx : parseFloat(raw);
              return { stickyHeight: sticky.getBoundingClientRect().height, offsetPx };
            }, behaviour === 'pinned' ? 'header.site-header' : '.site-topbar');
            const label = behaviour + '/' + variant + '@' + width;
            expect(result.offsetPx, label + ' offset resolves to a number').not.toBeNaN();
            expect(
              result.offsetPx,
              label + ' offset ' + result.offsetPx + 'px must clear ' + result.stickyHeight + 'px + 16px'
            ).toBeGreaterThanOrEqual(result.stickyHeight + 16);
          });
        }
      }
    }
  }, TEST_TIMEOUT_MS);
  }
});

describe('criterion 8: the open menu never covers its toggle or its links (#373)', () => {
  // Links must land below the toggle, hit-test to themselves, and take a real
  // tap to their href; the toggle must stay visible and take a real tap that
  // closes the menu. Served over http so taps navigate for real.
  const linkRectsEval = `(() => {
    const summary = document.querySelector('details.site-menu > summary');
    const nav = document.querySelector('details.site-menu nav');
    const links = [...nav.querySelectorAll('a')];
    const rectOf = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, bottom: r.bottom, right: r.right };
    };
    const overlap = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    const hit = (el) => {
      const r = el.getBoundingClientRect();
      const cx = Math.min(Math.max(r.left + r.width / 2, 0), window.innerWidth - 1);
      const cy = Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1);
      const el2 = document.elementFromPoint(cx, cy);
      return el2 === el || el.contains(el2);
    };
    const sRect = rectOf(summary);
    const linkRows = links.map((a) => ({ href: a.getAttribute('href'), rect: rectOf(a), hit: hit(a), inView: (() => { const r = a.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth; })() }));
    return {
      summaryVisible: sRect.y >= 0 && sRect.bottom <= window.innerHeight && sRect.x >= 0 && sRect.right <= window.innerWidth,
      toggleHit: hit(summary),
      linksBelowToggle: linkRows.every((l) => l.rect.y >= sRect.bottom - 1),
      linksOverlapToggle: linkRows.filter((l) => overlap(l.rect, sRect)).length,
      linksOverlapEachOther: linkRows.filter((l, i) => linkRows.some((o, j) => i !== j && overlap(l.rect, o.rect))).length,
      linksNotHit: linkRows.filter((l) => !l.hit).map((l) => l.href),
      linksOutOfView: linkRows.filter((l) => !l.inView).map((l) => l.href)
    };
  })()`;

  for (const kind of MENU_KINDS) {
    for (const variant of HEADER_VARIANTS) {
      test(kind + ' ' + variant + ': toggle and links stay visible, hit-testable and tappable at 360 and 390', async () => {
        await ready;
        const dir = mkdtempSync(join(tmpdir(), 'menu-tap-'));
        writeFileSync(join(dir, 'index.html'), htmlFor({ mobileMenu: kind, header_nav: variant }));
        const site = await serveStatic(dir, null);
        try {
          for (const width of [360, 390]) {
            const page = await (touchContext as BrowserContext).newPage();
            try {
              await page.setViewportSize({ width, height: 800 });
              await page.goto(site.origin + '/');
              const label = kind + '/' + variant + '@' + width;
              await page.evaluate(() => { (document.querySelector('details.site-menu') as HTMLDetailsElement).open = true; });
              const report = await page.evaluate(linkRectsEval);
              expect(report.summaryVisible, label + ': toggle off screen').toBe(true);
              expect(report.toggleHit, label + ': toggle not topmost').toBe(true);
              expect(report.linksBelowToggle, label + ': a link starts above the toggle bottom').toBe(true);
              expect(report.linksOverlapToggle, label + ': a link rect overlaps the toggle').toBe(0);
              expect(report.linksOverlapEachOther, label + ': link rects overlap each other').toBe(0);
              expect(report.linksNotHit, label + ': links not hit-testable: ' + report.linksNotHit.join(',')).toEqual([]);
              expect(report.linksOutOfView, label + ': links out of view: ' + report.linksOutOfView.join(',')).toEqual([]);
              for (const href of ['/', '/services', '/contact']) {
                await page.evaluate(() => { (document.querySelector('details.site-menu') as HTMLDetailsElement).open = true; });
                const link = page.locator('details.site-menu nav a[href="' + href + '"]');
                await Promise.all([
                  page.waitForNavigation({ timeout: 10000 }).catch(() => null),
                  link.tap()
                ]);
                expect(new URL(page.url()).pathname, label + ': tap on ' + href + ' navigates').toBe(href);
                if (new URL(page.url()).pathname !== '/') await page.goto(site.origin + '/');
              }
              await page.evaluate(() => { (document.querySelector('details.site-menu') as HTMLDetailsElement).open = true; });
              await page.tap('details.site-menu > summary');
              const state = await menuState(page);
              expect(state.open, label + ': tap on the toggle must close the open menu').toBe(false);
            } finally {
              await page.close();
            }
          }
        } finally {
          await site.close();
        }
      }, TEST_TIMEOUT_MS);
    }
  }
});

test('criterion 7: the change ships as a new frozen renderer version over 1.9.2', async () => {
  const { RENDERER_VERSION } = await import('../scripts/render-sites');
  const [major, minor, patch] = RENDERER_VERSION.split('.').map(Number);
  const newer =
    major > 1 || (major === 1 && minor > 9) || (major === 1 && minor === 9 && patch > 2);
  expect(
    newer,
    'RENDERER_VERSION ' + RENDERER_VERSION + ' must be a new version over 1.9.2'
  ).toBe(true);
  const skillDir = resolve(__dirname, '..');
  const { existsSync } = await import('node:fs');
  expect(existsSync(join(skillDir, 'renderers', RENDERER_VERSION, 'closure.json')),
    'renderers/' + RENDERER_VERSION + ' frozen bundle missing').toBe(true);
  expect(existsSync(join(skillDir, 'test', 'fixtures', 'renderer-expectations', RENDERER_VERSION + '.json')),
    'renderer expectations for ' + RENDERER_VERSION + ' missing').toBe(true);
});

test('retains trace and closes browser', async () => {
  await ready.catch(() => {});
  if (fontServer) await fontServer.close();
  const captureRoute = process.env.TAMDOMA_CAPTURE_DIR;
  if (captureRoute !== undefined) mkdirSync(captureRoute, { recursive: true });
  if (context) {
    const traceDir = mkdtempSync(join(captureRoute ?? tmpdir(), 'phone-chrome-'));
    console.log('phone-chrome evidence retained at ' + traceDir);
    await context.tracing.stop({ path: join(traceDir, 'trace.zip') });
    await context.close();
  }
  if (noJsContext) await noJsContext.close();
  if (touchContext) await touchContext.close();
  if (browser) await browser.close();
}, TEST_TIMEOUT_MS);
