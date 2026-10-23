/**
 * Viewport-fit geometry proofs (plan D7, brief criteria 1-4). Pages render
 * through renderPage with the generated stylesheet inlined via page.setContent,
 * in headless Chromium at 360x800 and 1440x900. Photos and the logo are real
 * decoding SVG data-URIs with intrinsic size, so every rect is measured only
 * after naturalWidth/decode proves the image loaded; a broken load would fail
 * the naturalWidth assertion instead of passing vacuously. Trace retained under
 * TAMDOMA_CAPTURE_DIR or os.tmpdir(), no video.
 */

import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { launchTestBrowser } from '../../_shared/libraries/browser-owner/index.mjs';
import { generateSatelliteTokens } from '../../design-create-design-system/scripts/generate-satellite-tokens';
import { parseBodyBlocks, renderPage, type PageSource } from '../scripts/render-page';
import { parseTokensYaml } from '../scripts/tokens-css';
import type { PageContext, PlacedPhoto } from '../templates/context';
import { tokensToStylesheet } from '../templates/styles';

const TEST_TIMEOUT_MS = 120000;

const STYLESHEET = tokensToStylesheet(
  parseTokensYaml(
    generateSatelliteTokens({ persona_id: 'viewport-fit', business_name: 'Viewport Fit' } as never)
  )
);

const PHOTO_1600 =
  'data:image/svg+xml,' +
  encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='1600' height='900'></svg>");
const MARK_96 =
  'data:image/svg+xml,' +
  encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'></svg>");

const LONG_TITLE =
  'Comprehensive Residential Plumbing, Heating and Emergency Leak Repair Services Across the Greater Metro Area';

const FILLER_PARAGRAPH =
  'Licensed technicians inspect, repair, and maintain residential plumbing systems across the metro area with same-day dispatch.';

const TABLE_HEADERS = ['Plan', 'Coverage Window', 'Response Time', 'Diagnostic Fee', 'Annual Price', 'Emergency Rate'];
const TABLE_ROWS = [
  ['Basic Care', 'Weekdays 8am-5pm', 'Next business day', '89.00', '240.00', '1.5x standard'],
  ['Home Guard', 'Seven days 7am-9pm', 'Same day', '0.00', '420.00', '1.2x standard'],
  ['Total Protection', '24 hours every day', 'Two hours or less', '0.00', '680.00', 'Included'],
];

function tableMarkdown(): { body: string; tableIndex: number; cells: string[] } {
  const filler = Array.from({ length: 20 }, (_, i) => FILLER_PARAGRAPH + ' Section ' + String(i + 1) + '.').join('\n\n');
  const header = '| ' + TABLE_HEADERS.join(' | ') + ' |';
  const sep = '| ' + TABLE_HEADERS.map(() => '---').join(' | ') + ' |';
  const rows = TABLE_ROWS.map((row) => '| ' + row.join(' | ') + ' |').join('\n');
  const body = filler + '\n\n' + header + '\n' + sep + '\n' + rows + '\n';
  const tableIndex = parseBodyBlocks(body).findIndex((block) => block.html.includes('<table'));
  if (tableIndex < 0) throw new Error('fixture table block not found');
  return { body, tableIndex, cells: [...TABLE_HEADERS, ...TABLE_ROWS.flat()] };
}

function fixtureCtx(overrides: Partial<PageContext['assignment']>, photos?: PlacedPhoto[]): PageContext {
  return {
    siteId: 'fit-site',
    siteUrl: 'https://fit.example',
    businessName: 'Viewport Fit',
    clientLink: null,
    contactUrlPath: '/contact',
    nav: [
      { urlPath: '/', title: 'Home', depth: 0 },
      { urlPath: '/services', title: 'Services', depth: 0 },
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
    assets: { stylesheet: '/assets/site.css', background: '/assets/bg.svg', ogCard: '/assets/og.svg', favicon: MARK_96 },
    rendererVersion: '1.8.4',
    ...(photos === undefined ? {} : { photos })
  };
}

function heroPhoto(page: string): PlacedPhoto {
  return { page, placement: 'hero-image', target: 'hero', href: PHOTO_1600, width: 1600, height: 900, loading: 'eager', alt: 'Crew at work', decorative: false };
}

function source(urlPath: string, title: string, bodyMarkdown: string): PageSource {
  return {
    urlPath,
    title,
    metaDescription: 'Fixture page for viewport-fit geometry proofs.',
    pageKind: 'service',
    depth: 0,
    parentUrlPath: null,
    bodyMarkdown,
    schemaGraph: [],
    noindex: false
  };
}

function htmlFor(ctx: PageContext, src: PageSource): string {
  const { page } = renderPage(ctx, src, new Map());
  return page.html.replace(
    '<link rel="stylesheet" href="/assets/site.css">',
    '<style>' + STYLESHEET + '</style>'
  );
}

interface Rect { x: number; y: number; width: number; height: number }

async function withPage<T>(width: number, height: number, html: string, run: (page: Page) => Promise<T>): Promise<T> {
  const browser: Browser = await launchTestBrowser(chromium);
  let context: BrowserContext | null = null;
  try {
    context = await browser.newContext({ viewport: { width, height } });
    await context.tracing.start({ screenshots: true, snapshots: true });
    const page = await context.newPage();
    await page.setContent(html);
    return await run(page);
  } finally {
    if (context) {
      const captureRoute = process.env.TAMDOMA_CAPTURE_DIR;
      if (captureRoute !== undefined) mkdirSync(captureRoute, { recursive: true });
      const traceDir = mkdtempSync(join(captureRoute ?? tmpdir(), 'viewport-fit-'));
      await context.tracing.stop({ path: resolve(traceDir, 'trace.zip') });
      await context.close();
    }
    await browser.close();
  }
}

const docOverflow = (page: Page): Promise<{ scrollWidth: number; clientWidth: number }> =>
  page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));

function expectNoOverflow(label: string, box: { scrollWidth: number; clientWidth: number }): void {
  expect(box.scrollWidth <= box.clientWidth + 1, label + ' scrollWidth ' + box.scrollWidth + ' > clientWidth ' + box.clientWidth).toBe(true);
}

/** Decode-proves the img loaded, then returns its rect and its parent's content-box rect. */
async function photoMetrics(page: Page, selector: string): Promise<{ img: Rect; allowed: number; parent: Rect; natural: number }> {
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.evaluate((sel) => {
    const img = document.querySelector(sel) as HTMLImageElement;
    return img.decode();
  }, selector);
  return page.evaluate((sel) => {
    const img = document.querySelector(sel) as HTMLImageElement;
    const parent = img.parentElement as HTMLElement;
    const cs = getComputedStyle(parent);
    const rect = img.getBoundingClientRect();
    const prect = parent.getBoundingClientRect();
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    return {
      img: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      allowed: parent.clientWidth - padX,
      parent: { x: prect.x + parseFloat(cs.paddingLeft), y: prect.y + parseFloat(cs.paddingTop), width: parent.clientWidth - padX, height: parent.clientHeight - padY },
      natural: img.naturalWidth
    };
  }, selector);
}

function expectPhotoFits(label: string, m: { img: Rect; allowed: number; parent: Rect; natural: number }): void {
  expect(m.natural, label + ' photo must decode a real 1600x900 image').toBe(1600);
  expect(Math.abs(m.img.width - m.allowed) <= 1, label + ' img width ' + m.img.width + ' must equal container-allowed ' + m.allowed).toBe(true);
  expect(Math.abs(m.img.height - (m.img.width * 9) / 16) <= 1, label + ' img height ' + m.img.height + ' must match 16:9 at width ' + m.img.width).toBe(true);
  expect(m.img.x >= m.parent.x - 1 && m.img.x + m.img.width <= m.parent.x + m.parent.width + 1, label + ' img rect outside its content container').toBe(true);
}

describe('criterion 1: hero and inline photos fit their container', () => {
  const cases: { name: string; assignment: Partial<PageContext['assignment']>; urlPath: string; selector: string }[] = [
    { name: 'hero-lede', assignment: { hero: 'hero-lede' }, urlPath: '/fit-lede', selector: 'section.hero img.hero-photo' },
    { name: 'hero-split', assignment: { hero: 'hero-split' }, urlPath: '/fit-split', selector: 'section.hero .hero-text img.hero-photo' },
    { name: 'inline', assignment: { hero: 'hero-plain' }, urlPath: '/fit-inline', selector: 'figure.photo-inline img' }
  ];
  for (const c of cases) {
    for (const viewport of [{ width: 360, height: 800 }, { width: 1440, height: 900 }]) {
      test(c.name + ' photo fits at ' + viewport.width + 'x' + viewport.height, async () => {
        const photos =
          c.name === 'inline'
            ? [{ page: c.urlPath, placement: 'inline', target: '0:after', href: PHOTO_1600, width: 1600, height: 900, loading: 'lazy', alt: 'Inline fixture', decorative: false } satisfies PlacedPhoto]
            : [heroPhoto(c.urlPath)];
        const body = c.name === 'inline' ? FILLER_PARAGRAPH + '\n\n' + FILLER_PARAGRAPH + '\n' : FILLER_PARAGRAPH + '\n';
        const html = htmlFor(fixtureCtx(c.assignment, photos), source(c.urlPath, 'Fit page', body));
        await withPage(viewport.width, viewport.height, html, async (page) => {
          const metrics = await photoMetrics(page, c.selector);
          expectPhotoFits(c.name + '@' + viewport.width, metrics);
          expectNoOverflow(c.name + '@' + viewport.width, await docOverflow(page));
        });
      }, TEST_TIMEOUT_MS);
    }
  }
});

describe('criterion 2: hero-plain long title and photo', () => {
  const ctx = fixtureCtx({ hero: 'hero-plain' }, [heroPhoto('/fit-plain')]);
  const html = htmlFor(ctx, source('/fit-plain', LONG_TITLE, FILLER_PARAGRAPH + '\n'));

  test('photo wraps below the full-width title at 360x800', async () => {
    await withPage(360, 800, html, async (page) => {
      const r = await page.evaluate(() => {
        const img = document.querySelector('section.hero-plain img.hero-photo') as HTMLImageElement;
        const h1 = document.querySelector('section.hero-plain h1') as HTMLElement;
        const c = img.closest('.container') as HTMLElement;
        const ir = img.getBoundingClientRect();
        const hr = h1.getBoundingClientRect();
        const cr = c.getBoundingClientRect();
        return { img: { x: ir.x, y: ir.y, width: ir.width, height: ir.height }, title: { x: hr.x, y: hr.y, width: hr.width, height: hr.height }, container: { x: cr.x, width: cr.width } };
      });
      expect(r.img.y >= r.title.y + r.title.height - 1, 'photo top ' + r.img.y + ' must be at or below title bottom ' + (r.title.y + r.title.height)).toBe(true);
      for (const [name, rect] of [['title', r.title], ['photo', r.img]] as const) {
        expect(rect.x >= r.container.x - 1 && rect.x + rect.width <= r.container.x + r.container.width + 1, name + ' rect outside container').toBe(true);
      }
      expectNoOverflow('hero-plain@360', await docOverflow(page));
    });
  }, TEST_TIMEOUT_MS);

  test('title and photo share one row inside the container at 1440x900', async () => {
    await withPage(1440, 900, html, async (page) => {
      const photo = await photoMetrics(page, 'section.hero-plain img.hero-photo');
      expect(photo.natural, 'hero-plain photo must decode a real 1600x900 image').toBe(1600);
      const r = await page.evaluate(() => {
        const img = document.querySelector('section.hero-plain img.hero-photo') as HTMLImageElement;
        const h1 = document.querySelector('section.hero-plain h1') as HTMLElement;
        const c = img.closest('.container') as HTMLElement;
        const ir = img.getBoundingClientRect();
        const hr = h1.getBoundingClientRect();
        const cr = c.getBoundingClientRect();
        return { img: { x: ir.x, y: ir.y, width: ir.width, height: ir.height }, title: { x: hr.x, y: hr.y, width: hr.width, height: hr.height }, container: { x: cr.x, width: cr.width } };
      });
      const overlap = r.img.y < r.title.y + r.title.height && r.title.y < r.img.y + r.img.height;
      expect(overlap, 'title and photo rects must overlap vertically at 1440: title ' + JSON.stringify(r.title) + ' photo ' + JSON.stringify(r.img)).toBe(true);
      for (const [name, rect] of [['title', r.title], ['photo', r.img]] as const) {
        expect(rect.x >= r.container.x - 1 && rect.x + rect.width <= r.container.x + r.container.width + 1, name + ' rect outside container').toBe(true);
      }
      expectNoOverflow('hero-plain@1440', await docOverflow(page));
    });
  }, TEST_TIMEOUT_MS);
});

describe('criterion 3: wide markdown tables scroll inside a wrapper', () => {
  const { body, tableIndex, cells } = tableMarkdown();

  test('table below the fold scrolls inside .table-scroll without page overflow', async () => {
    const html = htmlFor(fixtureCtx({ hero: 'hero-plain' }), source('/fit-table', 'Plan Comparison', body));
    for (const viewport of [{ width: 360, height: 800 }, { width: 1440, height: 900 }]) {
      await withPage(viewport.width, viewport.height, html, async (page) => {
        expectNoOverflow('table-page@' + viewport.width, await docOverflow(page));
        const m = await page.evaluate(() => {
          const wrapper = document.querySelector('.table-scroll') as HTMLElement;
          if (!wrapper) return null;
          const table = wrapper.querySelector('table') as HTMLElement;
          const rect = wrapper.getBoundingClientRect();
          return { scrollWidth: wrapper.scrollWidth, clientWidth: wrapper.clientWidth, top: rect.top, tableInside: wrapper.contains(table), tableText: (table.textContent ?? '').replace(/\s+/g, ' ') };
        });
        expect(m, '.table-scroll wrapper missing').not.toBeNull();
        const w = m as NonNullable<typeof m>;
        expect(w.top > viewport.height, 'table must start below the first viewport: top ' + w.top).toBe(true);
        expect(w.tableInside, 'table must stay inside its scroll wrapper').toBe(true);
        if (viewport.width === 360) {
          expect(w.scrollWidth > w.clientWidth, 'wrapper scrollWidth ' + w.scrollWidth + ' must exceed clientWidth ' + w.clientWidth + ' at 360').toBe(true);
        }
        for (const cell of cells) {
          expect(w.tableText.includes(cell), 'rendered table must contain cell text "' + cell + '"').toBe(true);
        }
      });
    }
  }, TEST_TIMEOUT_MS);

  test('inline photo after a table stays outside the wrapper at its block position', async () => {
    const photos: PlacedPhoto[] = [
      { page: '/fit-table-photo', placement: 'inline', target: String(tableIndex) + ':after', href: PHOTO_1600, width: 1600, height: 900, loading: 'lazy', alt: 'Inline fixture', decorative: false }
    ];
    const html = htmlFor(fixtureCtx({ hero: 'hero-plain' }, photos), source('/fit-table-photo', 'Plan Comparison', body));
    for (const viewport of [{ width: 360, height: 800 }, { width: 1440, height: 900 }]) {
      await withPage(viewport.width, viewport.height, html, async (page) => {
        expectNoOverflow('table+photo@' + viewport.width, await docOverflow(page));
        const pos = await page.evaluate(() => {
          const wrapper = document.querySelector('.table-scroll') as HTMLElement;
          const figure = document.querySelector('figure.photo-inline') as HTMLElement;
          if (!wrapper || !figure) return null;
          return {
            nextIsFigure: wrapper.nextElementSibling === figure,
            figureInTable: figure.closest('table') !== null,
            figureInWrapper: figure.closest('.table-scroll') !== null
          };
        });
        expect(pos, 'wrapper or figure missing').not.toBeNull();
        const p = pos as NonNullable<typeof pos>;
        expect(p.nextIsFigure, 'figure must sit at its requested block position after the table wrapper').toBe(true);
        expect(p.figureInTable, 'figure must not be inside the table').toBe(false);
        expect(p.figureInWrapper, 'figure must not be inside the scroll wrapper').toBe(false);
        const metrics = await photoMetrics(page, 'figure.photo-inline img');
        expectPhotoFits('table+photo@' + viewport.width, metrics);
      });
    }
  }, TEST_TIMEOUT_MS);
});

describe('criterion 4: mark height unchanged and no overflow backstop', () => {
  const HEADERS = ['brand-left', 'brand-center', 'nav-minimal'] as const;
  // Loaded-mark heights at the recorded favicon's rendered size: 2rem except
  // nav-minimal's 1.25rem, identical at 360x800 and 1440x900 for every variant.
  const BASE_MARK_HEIGHT_PX: Record<(typeof HEADERS)[number], number> = {
    'brand-left': 32,
    'brand-center': 32,
    'nav-minimal': 20
  };

  test('site-mark renders its base height at 360x800 and 1440x900 per header variant', async () => {
    for (const header of HEADERS) {
      const variantHtml = htmlFor(fixtureCtx({ header_nav: header }), source('/fit-mark', 'Mark page', FILLER_PARAGRAPH + '\n'));
      const heights: number[] = [];
      for (const viewport of [{ width: 360, height: 800 }, { width: 1440, height: 900 }]) {
        await withPage(viewport.width, viewport.height, variantHtml, async (page) => {
          const m = await page.evaluate(() => {
            const img = document.querySelector('img.site-mark') as HTMLImageElement;
            return { height: img.getBoundingClientRect().height, natural: img.naturalWidth };
          });
          expect(m.natural, header + ' mark must decode a real image').toBe(96);
          heights.push(m.height);
        });
      }
      const baseHeight = BASE_MARK_HEIGHT_PX[header];
      expect(heights[0], header + ' mark height ' + heights[0] + 'px at 360 must equal base ' + baseHeight + 'px and viewport ' + heights[1] + 'px').toBe(heights[1]);
      expect(heights[0], header + ' mark height ' + heights[0] + 'px must equal the base ' + baseHeight + 'px').toBe(baseHeight);
    }
  }, TEST_TIMEOUT_MS);

  test('stylesheet declares no overflow property on html, body or .container subjects', () => {
    const rules = STYLESHEET.match(/([^{}@]+)\{([^{}]*)\}/g) ?? [];
    const offenders: string[] = [];
    for (const rule of rules) {
      const brace = rule.indexOf('{');
      const selectorList = rule.slice(0, brace).trim();
      const declarations = rule.slice(brace + 1, -1);
      for (const part of selectorList.split(',')) {
        const subject = part.split(/[>+~]/).pop()?.trim() ?? '';
        const targets =
          /^(html|body)(?=[.#\[: ]|$)/.test(subject) || /^\.container(?![\w-])/.test(subject);
        if (targets && /\boverflow(-x|-y)?\s*:/.test(declarations)) {
          offenders.push(selectorList);
        }
      }
    }
    expect(offenders, 'rules declaring overflow on html/body/.container: ' + offenders.join(' | ')).toEqual([]);
  });
});

describe('criterion 5: a long unbreakable word wraps inside its box at 360 (#364)', () => {
  const LONG_WORD = 'www.advancedskinandbodysolutions.com';
  const body =
    'Clients cite ' + LONG_WORD + ' as their example reference domain in briefs.\n\n' +
    '- ' + LONG_WORD + '\n- Shorter entry\n';
  const html = htmlFor(fixtureCtx({ hero: 'hero-plain' }), source('/fit-word', 'Word wrap', body));

  test('paragraph and list item wrap the long word with no element or page overflow at 360x800', async () => {
    await withPage(360, 800, html, async (page) => {
      const report = await page.evaluate((word) => {
        const matches = (root: ParentNode) =>
          [...root.querySelectorAll('main p, main li')].filter((el) => (el.textContent ?? '').includes(word));
        const els = matches(document);
        return {
          count: els.length,
          offenders: els
            .filter((el) => el.scrollWidth > el.clientWidth + 1)
            .map((el) => el.tagName + ':' + el.scrollWidth + '>' + el.clientWidth),
          doc: { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }
        };
      }, LONG_WORD);
      expect(report.count, 'long word must appear in a paragraph and a list item').toBe(2);
      expect(report.offenders, 'elements overflowing their box: ' + report.offenders.join(', ')).toEqual([]);
      expectNoOverflow('long-word@360', report.doc);
    });
  }, TEST_TIMEOUT_MS);
});
