/**
 * Geometry proof for every variant module in the new version's modules.json
 * (variant-pool D6/D8, brief AC2). Renders every header x hero combo plus one
 * render per columns, footer and hierarchy module through renderPage with a
 * fixed fixture ctx, inlines the generated stylesheet via page.setContent, and
 * asserts pairwise >=24px separation within each slot at 1440x900 plus no
 * horizontal overflow at 360x800. Headless Chromium, trace retained under a
 * printed TAMDOMA_CAPTURE_DIR or os.tmpdir() dir, no video.
 * Slot lists come from the skill-root modules.json (the new version's table);
 * ownModulesPath() would resolve the frozen copy while renderer_version still
 * names a shipped version.
 *
 * The browser matrix runs once behind a module-level promise (not beforeAll)
 * because bun:test hooks time out at 5s while the sweep needs longer.
 */

import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { launchTestBrowser } from '../../_shared/libraries/browser-owner/index.mjs';
import { generateSatelliteTokens } from '../../design-create-design-system/scripts/generate-satellite-tokens';
import { renderPage, type PageSource } from '../scripts/render-page';
import { loadVariantModuleFile } from '../scripts/variant-assignment';
import { parseTokensYaml } from '../scripts/tokens-css';
import type { PageContext } from '../templates/context';
import { tokensToStylesheet } from '../templates/styles';

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MODULE_TABLE = loadVariantModuleFile(join(SKILL_DIR, 'modules.json')).moduleTable;
const HEADERS = MODULE_TABLE.header_nav;
const HEROS = MODULE_TABLE.hero;
const COLUMNS = MODULE_TABLE.columns;
const FOOTERS = MODULE_TABLE.footer;
const HIERARCHIES = MODULE_TABLE.hierarchy;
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
  bodyMarkdown: 'Body copy for the geometry fixture page.\n\nA second paragraph keeps card and column wrappers measurable.\n',
  schemaGraph: [],
  noindex: false
};

const EMPTY_META: PageSource = { ...SOURCE, metaDescription: '' };

const DEPTH_ZERO: PageSource = {
  ...SOURCE,
  urlPath: '/',
  depth: 0,
  parentUrlPath: null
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

function htmlFor(overrides: Partial<PageContext['assignment']>, source: PageSource = SOURCE): string {
  const { page } = renderPage(fixtureCtx(overrides), source, TITLE_BY_PATH);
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
  aside: Rect | null;
  firstP: Rect | null;
  footer: Rect | null;
  footerFirstP: Rect | null;
  footerFirstLink: Rect | null;
  footerCols: boolean;
}

const comboKey = (header: string, hero: string, extra: string): string => header + '|' + hero + '|' + extra;

const desktopMetrics = new Map<string, Metrics>();
const desktopOverflow = new Map<string, { scrollWidth: number; clientWidth: number }>();
const mobileOverflow = new Map<string, { scrollWidth: number; clientWidth: number }>();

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
      aside: await box('main aside'),
      firstP: await box('main p'),
      footer: await box('footer.site-footer'),
      footerFirstP: await box('footer.site-footer .container p'),
      footerFirstLink: await box('footer.site-footer .container a'),
      footerCols: (await page.locator('footer.site-footer .footer-cols').count()) > 0
    };
  };

  const overflowOf = async (): Promise<{ scrollWidth: number; clientWidth: number }> =>
    page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));

  for (const header of HEADERS) {
    for (const hero of HEROS) {
      await page.setContent(htmlFor({ header_nav: header, hero }));
      desktopMetrics.set(comboKey(header, hero, 'base'), await measure());
      desktopOverflow.set(comboKey(header, hero, 'base'), await overflowOf());
    }
  }
  for (const columns of COLUMNS) {
    await page.setContent(htmlFor({ columns }));
    desktopMetrics.set(comboKey('columns', columns, 'base'), await measure());
    desktopOverflow.set(comboKey('columns', columns, 'base'), await overflowOf());
  }
  for (const footer of FOOTERS) {
    await page.setContent(htmlFor({ footer }));
    desktopMetrics.set(comboKey('footer', footer, 'base'), await measure());
    desktopOverflow.set(comboKey('footer', footer, 'base'), await overflowOf());
  }
  for (const hierarchy of HIERARCHIES) {
    await page.setContent(htmlFor({ hierarchy }));
    desktopMetrics.set(comboKey('hierarchy', hierarchy, 'base'), await measure());
    desktopOverflow.set(comboKey('hierarchy', hierarchy, 'base'), await overflowOf());
    await page.setContent(htmlFor({ hierarchy }, DEPTH_ZERO));
    desktopMetrics.set(comboKey('hierarchy', hierarchy, 'depth0'), await measure());
    desktopOverflow.set(comboKey('hierarchy', hierarchy, 'depth0'), await overflowOf());
  }
  for (const hero of HEROS) {
    await page.setContent(htmlFor({ hero }, EMPTY_META));
    desktopMetrics.set(comboKey('hero', hero, 'empty-meta'), await measure());
    desktopOverflow.set(comboKey('hero', hero, 'empty-meta'), await overflowOf());
  }

  await page.setViewportSize({ width: 360, height: 800 });
  for (const header of HEADERS) {
    for (const hero of HEROS) {
      await page.setContent(htmlFor({ header_nav: header, hero }));
      mobileOverflow.set(comboKey(header, hero, 'base'), await overflowOf());
    }
  }
  for (const columns of COLUMNS) {
    await page.setContent(htmlFor({ columns }));
    mobileOverflow.set(comboKey('columns', columns, 'base'), await overflowOf());
  }
  for (const footer of FOOTERS) {
    await page.setContent(htmlFor({ footer }));
    mobileOverflow.set(comboKey('footer', footer, 'base'), await overflowOf());
  }
  for (const hierarchy of HIERARCHIES) {
    await page.setContent(htmlFor({ hierarchy }, DEPTH_ZERO));
    mobileOverflow.set(comboKey('hierarchy', hierarchy, 'depth0'), await overflowOf());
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

describe('hero separation with an empty meta description', () => {
  for (let i = 0; i < HEROS.length; i++) {
    for (let j = i + 1; j < HEROS.length; j++) {
      const a = HEROS[i] as string;
      const b = HEROS[j] as string;
      test(a + ' vs ' + b + ' still differ by >=24px with no lede text', async () => {
        await ready;
        const ma = desktopMetrics.get(comboKey('hero', a, 'empty-meta'));
        const mb = desktopMetrics.get(comboKey('hero', b, 'empty-meta'));
        if (!ma || !mb) throw new Error('missing empty-meta metrics for ' + a + ' or ' + b);
        const ok =
          separated(ma.h1, mb.h1, (r) => r.x) ||
          separated(ma.hero, mb.hero, (r) => r.height) ||
          separated(ma.hero, mb.hero, (r) => r.y);
        expect(ok, a + ' vs ' + b + ' (h1 ' + JSON.stringify(ma.h1) + ' vs ' + JSON.stringify(mb.h1) + ', hero ' + JSON.stringify(ma.hero) + ' vs ' + JSON.stringify(mb.hero) + ')').toBe(true);
      }, TEST_TIMEOUT_MS);
    }
  }
});

describe('columns geometry at 1440x900', () => {
  for (let i = 0; i < COLUMNS.length; i++) {
    for (let j = i + 1; j < COLUMNS.length; j++) {
      const a = COLUMNS[i] as string;
      const b = COLUMNS[j] as string;
      test(a + ' vs ' + b + ' differ by >=24px on aside presence/x or first paragraph rect', async () => {
        await ready;
        const ma = desktopMetrics.get(comboKey('columns', a, 'base'));
        const mb = desktopMetrics.get(comboKey('columns', b, 'base'));
        if (!ma || !mb) throw new Error('missing columns metrics for ' + a + ' or ' + b);
        const ok =
          separated(ma.aside, mb.aside, (r) => r.x) ||
          separated(ma.firstP, mb.firstP, (r) => r.y) ||
          separated(ma.firstP, mb.firstP, (r) => r.x) ||
          separated(ma.firstP, mb.firstP, (r) => r.width);
        expect(ok, a + ' vs ' + b + ' (aside ' + JSON.stringify(ma.aside) + ' vs ' + JSON.stringify(mb.aside) + ', firstP ' + JSON.stringify(ma.firstP) + ' vs ' + JSON.stringify(mb.firstP) + ')').toBe(true);
      }, TEST_TIMEOUT_MS);
    }
  }
});

describe('footer geometry at 1440x900', () => {
  for (let i = 0; i < FOOTERS.length; i++) {
    for (let j = i + 1; j < FOOTERS.length; j++) {
      const a = FOOTERS[i] as string;
      const b = FOOTERS[j] as string;
      test(a + ' vs ' + b + ' differ by >=24px on first copy line or first link rect', async () => {
        await ready;
        const ma = desktopMetrics.get(comboKey('footer', a, 'base'));
        const mb = desktopMetrics.get(comboKey('footer', b, 'base'));
        if (!ma || !mb) throw new Error('missing footer metrics for ' + a + ' or ' + b);
        const ok =
          separated(ma.footerFirstP, mb.footerFirstP, (r) => r.y) ||
          separated(ma.footerFirstP, mb.footerFirstP, (r) => r.width) ||
          separated(ma.footerFirstLink, mb.footerFirstLink, (r) => r.x);
        expect(ok, a + ' vs ' + b + ' (firstP ' + JSON.stringify(ma.footerFirstP) + ' vs ' + JSON.stringify(mb.footerFirstP) + ', firstLink ' + JSON.stringify(ma.footerFirstLink) + ' vs ' + JSON.stringify(mb.footerFirstLink) + ')').toBe(true);
      }, TEST_TIMEOUT_MS);
    }
  }
});

describe('hierarchy structural difference', () => {
  for (let i = 0; i < HIERARCHIES.length; i++) {
    for (let j = i + 1; j < HIERARCHIES.length; j++) {
      const a = HIERARCHIES[i] as string;
      const b = HIERARCHIES[j] as string;
      test(a + ' vs ' + b + ' differ on breadcrumbs at depth 2', async () => {
        await ready;
        const ma = desktopMetrics.get(comboKey('hierarchy', a, 'base'));
        const mb = desktopMetrics.get(comboKey('hierarchy', b, 'base'));
        if (!ma || !mb) throw new Error('missing hierarchy metrics for ' + a + ' or ' + b);
        expect(ma.breadcrumbs !== mb.breadcrumbs, a + ' breadcrumbs=' + String(ma.breadcrumbs) + ' vs ' + b + ' breadcrumbs=' + String(mb.breadcrumbs)).toBe(true);
      }, TEST_TIMEOUT_MS);
    }
  }

  test('no hierarchy module renders breadcrumbs at depth 0', async () => {
    await ready;
    for (const hierarchy of HIERARCHIES) {
      const metrics = desktopMetrics.get(comboKey('hierarchy', hierarchy, 'depth0'));
      if (!metrics) throw new Error('missing depth-0 metrics for ' + hierarchy);
      expect(metrics.breadcrumbs, hierarchy + ' renders breadcrumbs at depth 0').toBe(false);
    }
  }, TEST_TIMEOUT_MS);
});

describe('no horizontal overflow at either viewport', () => {
  test('no module render overflows horizontally at 1440x900', async () => {
    await ready;
    for (const [key, box] of desktopOverflow) {
      expect(box.scrollWidth <= box.clientWidth + 1, '1440 ' + key + ' scrollWidth ' + box.scrollWidth + ' > clientWidth ' + box.clientWidth).toBe(true);
    }
  }, TEST_TIMEOUT_MS);

  test('no module render overflows horizontally at 360x800', async () => {
    await ready;
    for (const [key, box] of mobileOverflow) {
      expect(box.scrollWidth <= box.clientWidth + 1, '360 ' + key + ' scrollWidth ' + box.scrollWidth + ' > clientWidth ' + box.clientWidth).toBe(true);
    }
  }, TEST_TIMEOUT_MS);
});

describe('structural extras stay on their own modules', () => {
  test('aside appears only on two-column modules and footer cols only on grid', async () => {
    await ready;
    for (const columns of COLUMNS) {
      const metrics = desktopMetrics.get(comboKey('columns', columns, 'base'));
      if (!metrics) throw new Error('missing columns metrics for ' + columns);
      const hasAside = metrics.aside !== null;
      if (columns === 'single' || columns === 'cards') {
        expect(hasAside, columns + ' renders an aside').toBe(false);
      } else {
        expect(hasAside, columns + ' renders no aside').toBe(true);
      }
    }
    for (const footer of FOOTERS) {
      const metrics = desktopMetrics.get(comboKey('footer', footer, 'base'));
      if (!metrics) throw new Error('missing footer metrics for ' + footer);
      expect(metrics.footerCols, footer + ' .footer-cols presence').toBe(footer === 'grid');
    }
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
      JSON.stringify({ desktop: [...desktopMetrics], desktopOverflow: [...desktopOverflow], mobile: [...mobileOverflow] }, null, 1)
    );
  }
  if (browser) await browser.close();
}, TEST_TIMEOUT_MS);
