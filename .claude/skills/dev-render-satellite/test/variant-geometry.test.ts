/**
 * Geometry proof for header_nav x hero variants (plan D5, brief AC2). Renders
 * every header x hero combo through renderPage with a fixed fixture ctx, inlines
 * the generated stylesheet via page.setContent, and asserts pairwise >=24px
 * separation at 1440x900 plus no horizontal overflow at 360x800. Headless
 * Chromium, trace retained under a printed TAMDOMA_CAPTURE_DIR or os.tmpdir() dir, no video.
 * Hierarchy/columns/footer render in the same matrix with structural
 * assertions; those slots do not move header/title geometry.
 *
 * The browser matrix runs once behind a module-level promise (not beforeAll)
 * because bun:test hooks time out at 5s while the 22-page sweep needs longer.
 */

import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { launchTestBrowser } from '../../_shared/libraries/browser-owner/index.mjs';
import { generateSatelliteTokens } from '../../design-create-design-system/scripts/generate-satellite-tokens';
import { renderPage, type PageSource } from '../scripts/render-page';
import { parseTokensYaml } from '../scripts/tokens-css';
import type { PageContext } from '../templates/context';
import { tokensToStylesheet } from '../templates/styles';

const HEADERS = ['brand-left', 'brand-center', 'nav-minimal'] as const;
const HEROS = ['hero-lede', 'hero-split', 'hero-plain'] as const;
const MIN_SEPARATION_PX = 24;
const TEST_TIMEOUT_MS = 120000;

const STYLESHEET = tokensToStylesheet(
  parseTokensYaml(
    generateSatelliteTokens({ persona_id: 'variant-geometry', business_name: 'Geometry Fixtures' } as never)
  )
);

const SOURCE: PageSource = {
  urlPath: '/services/leak-repair',
  title: 'Leak Repair Services',
  metaDescription: 'Fast leak detection and repair for homes and small businesses across the metro area.',
  pageKind: 'service',
  depth: 2,
  parentUrlPath: '/services',
  bodyMarkdown: 'Body copy for the geometry fixture page.\n',
  schemaGraph: [],
  noindex: false,
  contactForm: null
};

const TITLE_BY_PATH = new Map<string, string>([
  ['/', 'Home'],
  ['/services', 'Services'],
  ['/services/leak-repair', 'Leak Repair Services']
]);

function fixtureCtx(overrides: Partial<PageContext['assignment']>): PageContext {
  return {
    siteId: 'geo-site',
    siteUrl: 'https://geo.example',
    businessName: 'Geometry Fixtures',
    clientLink: null,
    contactUrlPath: '/contact',
    nav: [
      { urlPath: '/', title: 'Home', depth: 0 },
      { urlPath: '/services', title: 'Services', depth: 0 },
      { urlPath: '/about', title: 'About', depth: 0 },
      { urlPath: '/contact', title: 'Contact', depth: 0 }
    ],
    chrome: {
      menuLabel: 'Menu',
      footerLine: 'Fixture footer line.',
      strapline: null,
      notFound: { heading: 'Not found', body: 'Missing page.', returnLink: 'Home' }
    },
    chromePlan: { headerBehaviour: 'static', mobileMenu: 'drawer' },
    assignment: {
      header_nav: 'brand-left',
      hero: 'hero-lede',
      hierarchy: 'standard',
      columns: 'single',
      footer: 'single-line',
      ...overrides
    },
    assets: { stylesheet: '/assets/site.css', logo: '/assets/logo.svg', background: '/assets/bg.svg', ogCard: '/assets/og.svg', favicon: '/favicon.png' },
    rendererVersion: '1.0.1'
  };
}

function htmlFor(overrides: Partial<PageContext['assignment']>): string {
  const { page } = renderPage(fixtureCtx(overrides), SOURCE, TITLE_BY_PATH);
  return page.html.replace(
    '<link rel="stylesheet" href="/assets/site.css">',
    '<style>' + STYLESHEET + '</style>'
  );
}

// The 70rem breakpoint must be exclusive: max-width/min-width at the same
// value both match at exactly 1120px, which hid every nav surface on
// pinned-bar pages and force-showed the fixed menu panel on pinned/static.
test('menu media queries are exclusive at 70rem', () => {
  expect(STYLESHEET).toContain('@media (width < 70rem)');
  expect(STYLESHEET).toContain('@media (width >= 70rem)');
  expect(STYLESHEET).not.toContain('max-width: 70rem');
  expect(STYLESHEET).not.toContain('min-width: 70rem');
});

interface Rect { x: number; y: number; width: number; height: number }

interface Metrics {
  brand: Rect | null;
  nav: Rect | null;
  header: Rect | null;
  h1: Rect | null;
  hero: Rect | null;
  lede: Rect | null;
  heroText: Rect | null;
  heroSide: Rect | null;
  breadcrumbs: boolean;
  aside: boolean;
  footerCols: boolean;
}

const comboKey = (header: string, hero: string, extra: string): string => header + '|' + hero + '|' + extra;

const desktopMetrics = new Map<string, Metrics>();
const mobileOverflow = new Map<string, { scrollWidth: number; clientWidth: number }>();

const STRUCTURAL_VARIANTS: { key: string; overrides: Partial<PageContext['assignment']> }[] = [
  { key: 'deep-nav|two-col|grid', overrides: { hierarchy: 'deep-nav', columns: 'two-col', footer: 'grid' } },
  { key: 'standard|single|single-line', overrides: { hierarchy: 'standard', columns: 'single', footer: 'single-line' } }
];

let browser: Browser | null = null;
let context: BrowserContext | null = null;

async function runMatrix(): Promise<void> {
  browser = await launchTestBrowser(chromium);
  context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.tracing.start({ screenshots: true, snapshots: true });
  const page: Page = await context.newPage();

  const measure = async (): Promise<Metrics> => {
    const box = async (selector: string): Promise<Rect | null> => {
      const target = page.locator(selector).first();
      return (await target.count()) > 0 ? target.boundingBox() : null;
    };
    return {
      brand: await box('header.site-header > .container > a'),
      nav: await box('header.site-header nav'),
      header: await box('header.site-header'),
      h1: await box('section.hero h1'),
      hero: await box('section.hero'),
      lede: await box('section.hero p.lede'),
      heroText: await box('section.hero .hero-text'),
      heroSide: await box('section.hero .hero-side'),
      breadcrumbs: (await page.locator('nav.breadcrumbs').count()) > 0,
      aside: (await page.locator('main aside').count()) > 0,
      footerCols: (await page.locator('footer.site-footer .footer-cols').count()) > 0
    };
  };

  for (const header of HEADERS) {
    for (const hero of HEROS) {
      await page.setContent(htmlFor({ header_nav: header, hero }));
      desktopMetrics.set(comboKey(header, hero, 'base'), await measure());
    }
  }
  for (const variant of STRUCTURAL_VARIANTS) {
    await page.setContent(htmlFor(variant.overrides));
    desktopMetrics.set(comboKey('structural', 'structural', variant.key), await measure());
  }

  await page.setViewportSize({ width: 360, height: 800 });
  const overflowOf = async (): Promise<{ scrollWidth: number; clientWidth: number }> =>
    page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
  for (const header of HEADERS) {
    for (const hero of HEROS) {
      await page.setContent(htmlFor({ header_nav: header, hero }));
      mobileOverflow.set(comboKey(header, hero, 'base'), await overflowOf());
    }
  }
  for (const variant of STRUCTURAL_VARIANTS) {
    await page.setContent(htmlFor(variant.overrides));
    mobileOverflow.set(comboKey('structural', 'structural', variant.key), await overflowOf());
  }
}

const ready = runMatrix();

const metricAt = (header: string, hero: string): Metrics => {
  const metrics = desktopMetrics.get(comboKey(header, hero, 'base'));
  if (!metrics) throw new Error('missing desktop metrics for ' + header + ' x ' + hero);
  return metrics;
};

/** Presence flip counts as separation; otherwise absolute delta in px. */
const separated = (a: Rect | null, b: Rect | null, pick: (r: Rect) => number): boolean => {
  if ((a === null) !== (b === null)) return true;
  if (a === null || b === null) return false;
  return Math.abs(pick(a) - pick(b)) >= MIN_SEPARATION_PX;
};

describe('header_nav geometry at 1440x900', () => {
  for (let i = 0; i < HEADERS.length; i++) {
    for (let j = i + 1; j < HEADERS.length; j++) {
      const a = HEADERS[i] as string;
      const b = HEADERS[j] as string;
      test(a + ' vs ' + b + ' differ by >=24px on brand x, nav top, or header height', async () => {
        await ready;
        for (const hero of HEROS) {
          const ma = metricAt(a, hero);
          const mb = metricAt(b, hero);
          const ok =
            separated(ma.brand, mb.brand, (r) => r.x) ||
            separated(ma.nav, mb.nav, (r) => r.y) ||
            separated(ma.header, mb.header, (r) => r.height);
          expect(ok, a + ' vs ' + b + ' under hero ' + hero + ' (brand ' + JSON.stringify(ma.brand) + ' vs ' + JSON.stringify(mb.brand) + ', nav ' + JSON.stringify(ma.nav) + ' vs ' + JSON.stringify(mb.nav) + ', header ' + JSON.stringify(ma.header) + ' vs ' + JSON.stringify(mb.header) + ')').toBe(true);
        }
      }, TEST_TIMEOUT_MS);
    }
  }
});

describe('hero geometry at 1440x900', () => {
  for (let i = 0; i < HEROS.length; i++) {
    for (let j = i + 1; j < HEROS.length; j++) {
      const a = HEROS[i] as string;
      const b = HEROS[j] as string;
      test(a + ' vs ' + b + ' differ by >=24px on h1 x, hero height, or lede presence/width', async () => {
        await ready;
        for (const header of HEADERS) {
          const ma = metricAt(header, a);
          const mb = metricAt(header, b);
          const ok =
            separated(ma.h1, mb.h1, (r) => r.x) ||
            separated(ma.hero, mb.hero, (r) => r.height) ||
            separated(ma.lede, mb.lede, (r) => r.width);
          expect(ok, a + ' vs ' + b + ' under header ' + header + ' (h1 ' + JSON.stringify(ma.h1) + ' vs ' + JSON.stringify(mb.h1) + ', hero ' + JSON.stringify(ma.hero) + ' vs ' + JSON.stringify(mb.hero) + ', lede ' + JSON.stringify(ma.lede) + ' vs ' + JSON.stringify(mb.lede) + ')').toBe(true);
        }
      }, TEST_TIMEOUT_MS);
    }
  }

  test('hero-split text and side columns have disjoint x-ranges', async () => {
    await ready;
    for (const header of HEADERS) {
      const metrics = metricAt(header, 'hero-split');
      expect(metrics.heroText, 'hero-split text column under ' + header).not.toBeNull();
      expect(metrics.heroSide, 'hero-split side column under ' + header).not.toBeNull();
      const text = metrics.heroText as Rect;
      const side = metrics.heroSide as Rect;
      const disjoint = text.x + text.width <= side.x || side.x + side.width <= text.x;
      expect(disjoint, 'text ' + JSON.stringify(text) + ' vs side ' + JSON.stringify(side)).toBe(true);
    }
  }, TEST_TIMEOUT_MS);
});

describe('mobile 360x800 smoke', () => {
  test('no combo overflows horizontally', async () => {
    await ready;
    for (const [key, box] of mobileOverflow) {
      expect(box.scrollWidth <= box.clientWidth + 1, key + ' scrollWidth ' + box.scrollWidth + ' > clientWidth ' + box.clientWidth).toBe(true);
    }
  }, TEST_TIMEOUT_MS);
});

describe('hierarchy/columns/footer structural matrix', () => {
  test('deep-nav + two-col + grid render breadcrumbs, aside, and footer cols', async () => {
    await ready;
    const metrics = desktopMetrics.get(comboKey('structural', 'structural', 'deep-nav|two-col|grid')) as Metrics;
    expect(metrics.breadcrumbs).toBe(true);
    expect(metrics.aside).toBe(true);
    expect(metrics.footerCols).toBe(true);
    expect(metrics.header).not.toBeNull();
    expect(metrics.h1).not.toBeNull();
  }, TEST_TIMEOUT_MS);

  test('standard + single + single-line render none of the structural extras', async () => {
    await ready;
    const metrics = desktopMetrics.get(comboKey('structural', 'structural', 'standard|single|single-line')) as Metrics;
    expect(metrics.breadcrumbs).toBe(false);
    expect(metrics.aside).toBe(false);
    expect(metrics.footerCols).toBe(false);
    expect(metrics.header).not.toBeNull();
    expect(metrics.h1).not.toBeNull();
  }, TEST_TIMEOUT_MS);
});

describe('pinned offsets clear sticky headers plus margin', () => {
  test('every pinned behaviour x header variant x strapline offset covers measured height + 16px', async () => {
    const ownBrowser = await launchTestBrowser(chromium);
    try {
      const ownContext = await ownBrowser.newContext({ viewport: { width: 1440, height: 900 } });
      const ownPage = await ownContext.newPage();
      const cases: { behaviour: 'pinned' | 'pinned-bar'; variant: string; strapline: string | null; sticky: string }[] = [];
      for (const variant of HEADERS) {
        for (const strapline of [null, 'Serving Tucson homes since 1998'] as const) {
          cases.push({ behaviour: 'pinned', variant, strapline, sticky: 'header.site-header' });
          cases.push({ behaviour: 'pinned-bar', variant, strapline, sticky: '.site-topbar' });
        }
      }
      for (const c of cases) {
        const ctx = fixtureCtx({ header_nav: c.variant });
        ctx.chromePlan = { headerBehaviour: c.behaviour, mobileMenu: 'drawer' };
        ctx.chrome = { ...ctx.chrome, strapline: c.strapline };
        const { page } = renderPage(ctx, SOURCE, TITLE_BY_PATH);
        const html = page.html.replace(
          '<link rel="stylesheet" href="/assets/site.css">',
          '<style>' + STYLESHEET + '</style>'
        );
        await ownPage.setContent(html);
        const box = await ownPage.locator(c.sticky).first().boundingBox();
        expect(box, c.behaviour + '/' + c.variant + ' sticky element missing').not.toBeNull();
        const offsetPx = await ownPage.evaluate(() => {
          const raw = getComputedStyle(document.body).getPropertyValue('--pinned-offset').trim();
          const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
          return raw.endsWith('rem') ? parseFloat(raw) * rootPx : parseFloat(raw);
        });
        const label = `${c.behaviour}/${c.variant}/strapline=${c.strapline !== null}`;
        expect(offsetPx, label + ' offset resolves to a number').not.toBeNaN();
        expect(offsetPx, label + ` offset ${offsetPx}px must clear ${(box as Rect).height}px + 16px margin`).toBeGreaterThanOrEqual((box as Rect).height + 16);
      }
      await ownContext.close();
    } finally {
      await ownBrowser.close();
    }
  }, TEST_TIMEOUT_MS);
});

test('retains trace and closes browser', async () => {
  await ready.catch(() => {});
  if (context) {
    const captureRoute = process.env.TAMDOMA_CAPTURE_DIR;
    if (captureRoute !== undefined) mkdirSync(captureRoute, { recursive: true });
    const traceDir = mkdtempSync(join(captureRoute ?? tmpdir(), 'variant-geometry-'));
    console.log('variant-geometry evidence retained at ' + traceDir);
    await context.tracing.stop({ path: resolve(traceDir, 'trace.zip') });
    await context.close();
    writeFileSync(
      resolve(traceDir, 'boxes.json'),
      JSON.stringify({ desktop: [...desktopMetrics], mobile: [...mobileOverflow] }, null, 1)
    );
  }
  if (browser) await browser.close();
}, TEST_TIMEOUT_MS);
