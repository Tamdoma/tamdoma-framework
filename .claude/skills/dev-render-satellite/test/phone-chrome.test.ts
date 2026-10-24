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
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { launchTestBrowser } from '../../_shared/libraries/browser-owner/index.mjs';
import { serveStatic } from '../../_shared/libraries/static-http.mjs';
import { generateSatelliteTokens } from '../../design-create-design-system/scripts/generate-satellite-tokens';
import { renderPage, type PageSource } from '../scripts/render-page';
import { parseTokensYaml, resolveHex } from '../scripts/tokens-css';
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

// The logo fixture: a wide mark so the brand anchor's image half is probed
// distinctly from its text (satellite-renderer-1-11-2 criterion 1).
const MARK_WIDE =
  'data:image/svg+xml,' +
  encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='320' height='48'></svg>");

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
  mark?: string;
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
      favicon: overrides.mark ?? MARK_96,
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

function htmlFor(overrides: Parameters<typeof fixtureCtx>[0], css?: string): string {
  const profile = overrides.profile ?? DEFAULT_PROFILE;
  const { page } = renderPage(fixtureCtx(overrides), SOURCE, new Map());
  return page.html.replace(
    '<link rel="stylesheet" href="/assets/site.css">',
    '<style>' + (css ?? stylesheetFor(profile)) + '</style>'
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

  // The 1.11.1 stylesheet is rendered once through that version's frozen bundle
// on a minimal pinned site (pair-release fixture pattern); the same surface
// probe must fail under it for brand-center with the longest brand.
let css111: { css: string; tokensYaml: string } | null = null;
const frozen111Stylesheet = (): { css: string; tokensYaml: string } => {
  if (css111 !== null) return css111;
  const root = mkdtempSync(join(tmpdir(), 'css-111-'));
  const siteRoot = join(root, 'site-1');
  const put = (rel: string, content: string): void => {
    const p = join(siteRoot, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  };
  try {
    put('01-persona/persona.json', JSON.stringify({
      _schema_version: '1.1.0',
      persona_id: '0123456789abcdef',
      business_name: 'Baseline Fixture',
      brand_archetype: 'pragmatic',
      temperament: 'neutral',
      tone_of_voice: 'Plain fixture voice for a fixture persona used by the baseline stylesheet render.',
      writing_instructions: 'Write fixture copy that names the service plainly and keeps every sentence short and declarative.',
      voice_seed: {
        sentence_length_band: { min: 8, max: 20, target_mean: 14, target_variance: 4 },
        formality: 2,
        signature_transitions: ['For example', 'In practice', 'By contrast', 'As a result', 'Even so'],
        banned_transitions: ['Moreover', 'Furthermore', 'Indeed', 'Henceforth', 'Notwithstanding'],
        sensory_preference: 'visual',
        clause_depth_target: 1
      },
      editorial_identity: {
        identity_id: 'ed-01',
        site_reason: 'fixture',
        topic_focus: 'fixture plumbing',
        research_method: 'fixture',
        voice: 'fixture'
      }
    }));
    put('03-ia/sitemap.json', JSON.stringify({ seed: 'css111-seed', site_type: 'partner_business', pages: [
      { url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: 'Home', depth: 0 },
      { url_path: '/contact', slug: 'contact', page_kind: 'contact', parent_url_path: null, display_title: 'Contact', depth: 0 },
      { url_path: '/contact/thank-you', slug: 'thank-you', page_kind: 'thank_you', parent_url_path: '/contact', display_title: 'Thank You', depth: 1 }
    ] }));
    put('02-schema/schema.json', JSON.stringify({ _schema_version: '0.1.0', _identity_binding_hash: '0'.repeat(64), site_id: 'site-1', site_type: 'partner_business', pages: {
      home: { page_kind: 'home', template_id: 'fixture', entities: ['WebPage'], payload: [{ '@type': 'WebPage', '@id': 'fixture-page' }] },
      contact: { page_kind: 'contact', template_id: 'fixture', entities: ['WebPage'], payload: [{ '@type': 'WebPage', '@id': 'fixture-page' }] },
      'thank-you': { page_kind: 'thank_you', template_id: 'fixture', entities: ['WebPage'], payload: [{ '@type': 'WebPage', '@id': 'fixture-page' }] }
    } }));
    put('03-ia/chrome-plan.json', JSON.stringify({ _schema_version: '1.0.0', site_id: 'site-1', header_behaviour: 'static', mobile_menu: 'drawer' }));
    put('04-content/chrome.json', JSON.stringify({ _schema_version: '1.0.0', site_id: 'site-1', nav_labels: {}, menu_label: 'Menu', not_found: { heading: 'Not found', body: 'Missing page.', return_link: 'Home' }, footer_line: 'Fixture footer.' }));
    put('04-content/briefs/contact.json', JSON.stringify({ slug: 'contact', page_kind: 'contact', contact_pair: { field_profile: 'minimal', layout: 'stacked' } }));
    const fm = (slug: string, kind: string, urlPath: string, title: string): string => ['---', '_schema_version: 2.0.0', 'kind: ' + kind, 'meta_description: Fixture.', 'schema_payload_path: 02-schema/schema.json', 'slug: ' + slug, 'title: ' + title, 'url_path: ' + urlPath, '---', '', 'Fixture copy.', ''].join('\n');
    put('04-content/pages/home.md', fm('home', 'home', '/', 'Fixture Home'));
    put('04-content/pages/contact.md', fm('contact', 'contact', '/contact', 'Contact'));
    put('04-content/pages/thank-you.md', fm('thank-you', 'thank_you', '/contact/thank-you', 'Thanks'));
    put('07-build/variant-assignment.json', JSON.stringify({ _schema_version: '1.1.0', site_id: 'site-1', renderer_version: '1.11.1', source: 'fixture', profile: 'prof-editorial', slots: { header_nav: 'brand-left', hero: 'hero-plain', hierarchy: 'standard', columns: 'single', footer: 'single-line' } }));
    const requestPath = join(siteRoot, '07-build', '.render-request.json');
    writeFileSync(requestPath, JSON.stringify({ site_root: siteRoot, site_id: 'site-1', site_url: 'https://site-1.fixture.test', seed: 'css111-seed' }));
    const proc = spawnSync('bun', [resolve(__dirname, '..', 'renderers', '1.11.1', 'render.js'), requestPath], { encoding: 'utf8' });
    rmSync(requestPath, { force: true });
    if (proc.status !== 0) throw new Error('1.11.1 bundle failed: ' + proc.stderr.slice(-400));
    const cssName = readdirSync(join(siteRoot, '07-build', 'dist', 'assets')).find((name) => name.endsWith('.css'));
    css111 = {
      css: readFileSync(join(siteRoot, '07-build', 'dist', 'assets', cssName as string), 'utf8'),
      tokensYaml: readFileSync(join(siteRoot, '05-design-system', 'tokens.yaml'), 'utf8')
    };
    return css111;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};


describe('criterion 1 (#382): the open menu paints one opaque surface over the whole viewport, toggle row included', () => {
  // The probe: computed background equals the card surface token with alpha 1,
  // the container box covers the viewport, and hit tests at the brand text and
  // logo return the open menu or a descendant — never a header or topbar node.
  const openSurfaceEval = `(() => {
    const menu = document.querySelector('details.site-menu[open]') ?? document.querySelector('details.site-menu');
    const rect = menu.getBoundingClientRect();
    const bg = getComputedStyle(menu).backgroundColor;
    const chrome = document.querySelector('.site-topbar') ?? document.querySelector('.site-header');
    const anchor = chrome.querySelector('a');
    const mark = anchor.querySelector('img');
    const range = document.createRange();
    const textNode = [...anchor.childNodes].find((n) => n.nodeType === Node.TEXT_NODE || (n.nodeType === Node.ELEMENT_NODE && !n.matches('img')));
    range.selectNodeContents(textNode);
    const textRect = [...range.getClientRects()][0];
    const markRect = mark ? mark.getBoundingClientRect() : null;
    const hitAt = (r) => {
      const cx = Math.min(Math.max(r.left + r.width / 2, 0), window.innerWidth - 1);
      const cy = Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1);
      const hit = document.elementFromPoint(cx, cy);
      if (hit === null) return 'none';
      if (hit === menu || menu.contains(hit)) return 'menu';
      let p = hit;
      while (p && p !== document.body) { if (p.classList && (p.classList.contains('site-header') || p.classList.contains('site-topbar'))) return 'header:' + hit.tagName + '.' + hit.className; p = p.parentElement; }
      return 'other:' + hit.tagName + '.' + hit.className;
    };
    const summary = menu.querySelector('summary');
    const sRect = summary.getBoundingClientRect();
    return {
      bg,
      coversViewport: rect.top <= 0 && rect.left <= 0 && rect.bottom >= window.innerHeight && rect.right >= window.innerWidth,
      coversToggleRow: sRect.top >= 0 && sRect.top < rect.bottom && sRect.bottom <= rect.bottom,
      brandTextHit: textRect ? hitAt(textRect) : 'no-text-rect',
      markHit: markRect ? hitAt(markRect) : 'no-mark'
    };
  })()`;

  const expectedCardBg = (): string => {
    const scheme = TOKENS.schemes.light;
    const hex = scheme.surface.card;
    const n = Number.parseInt(hex.slice(1), 16);
    return 'rgb(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ')';
  };

  for (const kind of MENU_KINDS) {
    test('open ' + kind + ' menu surface is opaque and covers the brand in every chrome combination', async () => {
      await ready;
      const failures: string[] = [];
      const want = expectedCardBg();
      let cell = 0;
      for (const variant of HEADER_VARIANTS) {
        for (const behaviour of BEHAVIOURS) {
          for (const brand of ['long', 'logo'] as const) {
            for (const width of [320, 360, 390]) {
              const profile = PROFILE_POOL[cell % PROFILE_POOL.length] as DesignProfile;
              cell++;
              const label = kind + '/' + variant + '/' + behaviour + '/' + brand + '@' + width + ' (' + profile.id + ')';
              const html = htmlFor({
                header_nav: variant,
                headerBehaviour: behaviour,
                mobileMenu: kind,
                businessName: brand === 'long' ? LONG_NAME : 'Logo Fixture Co',
                mark: brand === 'logo' ? MARK_WIDE : undefined,
                profile
              });
              await withPage(context as BrowserContext, html, async (page) => {
                await page.setViewportSize({ width, height: 800 });
                await openMenu(page);
                const got = await page.evaluate(openSurfaceEval);
                if (got.bg !== want) failures.push(label + ' bg=' + got.bg);
                if (!got.coversViewport) failures.push(label + ' does not cover viewport');
                if (!got.coversToggleRow) failures.push(label + ' toggle outside the surface box');
                if (got.brandTextHit !== 'menu') failures.push(label + ' brand text hit=' + got.brandTextHit);
                if (got.markHit !== 'menu') failures.push(label + ' mark hit=' + got.markHit);
              });
            }
          }
        }
      }
      expect(failures, failures.join('\n')).toEqual([]);
    }, TEST_TIMEOUT_MS);
  }

  test('the same check fails on the 1.11.1 stylesheet for brand-center with the longest brand', async () => {
    await ready;
    const html = htmlFor(
      { header_nav: 'brand-center', headerBehaviour: 'static', mobileMenu: 'overlay', businessName: LONG_NAME },
      frozen111Stylesheet().css
    );
    await withPage(context as BrowserContext, html, async (page) => {
      await page.setViewportSize({ width: 390, height: 800 });
      await openMenu(page);
      const got = await page.evaluate(openSurfaceEval);
      const passes =
        got.bg === expectedCardBg() &&
        got.coversViewport &&
        got.coversToggleRow &&
        got.brandTextHit === 'menu' &&
        got.markHit === 'menu';
      expect(passes, '1.11.1 CSS must fail the opaque-surface check (got ' + JSON.stringify(got) + ')').toBe(false);
    });
  }, TEST_TIMEOUT_MS);
});

describe('criterion 2 (#382): open-menu toggle renders in the stamped surface foreground in both schemes', () => {
  const rgbOf = (hex: string): string => {
    const n = Number.parseInt(hex.slice(1), 16);
    return 'rgb(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ')';
  };

  for (const scheme of ['light', 'dark'] as const) {
    test('toggle glyph and label use the card link foreground in ' + scheme + ' (themeMode both)', async () => {
      await ready;
      const palette = TOKENS.schemes[scheme];
      const want = rgbOf(resolveHex(palette, palette.surfaceForeground.card.link, scheme + '.card.link'));
      const ctx2 = await (browser as Browser).newContext({ viewport: { width: 360, height: 800 }, colorScheme: scheme });
      try {
        for (const kind of MENU_KINDS) {
          const html = htmlFor({ mobileMenu: kind, profile: DEFAULT_PROFILE });
          await withPage(ctx2, html, async (page) => {
            await openMenu(page);
            const got = await page.evaluate(() => {
              const summary = document.querySelector('details.site-menu > summary') as HTMLElement;
              const icon = summary.querySelector('.menu-icon') as HTMLElement;
              const label = summary.querySelector('.menu-label') as HTMLElement;
              return { iconColor: getComputedStyle(icon).color, labelColor: getComputedStyle(label).color };
            });
            expect(got.iconColor, kind + ' icon in ' + scheme).toBe(want);
            expect(got.labelColor, kind + ' label in ' + scheme).toBe(want);
          });
        }
      } finally {
        await ctx2.close();
      }
    }, TEST_TIMEOUT_MS);
  }

  // Closed phone header and desktop header must render exactly as they do
  // under the frozen 1.11.1 stylesheet: the new rules are scoped to [open].
  const chromeSnapshotEval = `(() => {
    const pick = (el) => el === null ? null : (() => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return { c: cs.color, bg: cs.backgroundColor, disp: cs.display, pos: cs.position, pad: cs.padding, rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] }; })();
    const header = document.querySelector('.site-header');
    const topbar = document.querySelector('.site-topbar');
    const menu = document.querySelector('details.site-menu');
    return {
      header: pick(header), topbar: pick(topbar),
      brand: pick((topbar ?? header).querySelector('a')),
      summary: pick(menu.querySelector('summary')),
      navList: pick(menu.querySelector('nav'))
    };
  })()`;

  test('closed phone and desktop chrome match 1.11.1 across variants and behaviours', async () => {
    await ready;
    // Computed-style parity needs identical inputs on both sides: the frozen
    // site's own tokens and profile, and its /assets/fonts hrefs repointed at
    // the test font server so font metrics match.
    const baseline = frozen111Stylesheet();
    const baselineTokens = parseTokensYaml(baseline.tokensYaml);
    const baselineProfile = (PROFILE_POOL.find((p) => p.id === 'prof-editorial') ?? DEFAULT_PROFILE) as DesignProfile;
    const baselineFaces = fontFacesFor(baselineProfile).map((face) => ({ ...face, href: (fontServer as { origin: string }).origin + '/' + face.file }));
    const currentCss = tokensToStylesheet(baselineTokens, baselineProfile, baselineFaces);
    const oldCss = baseline.css.replaceAll('/assets/fonts/', (fontServer as { origin: string }).origin + '/');
    const diffs: string[] = [];
    for (const variant of HEADER_VARIANTS) {
      for (const behaviour of BEHAVIOURS) {
        for (const width of [360, 1440]) {
          const label = variant + '/' + behaviour + '@' + width;
          const args = { header_nav: variant, headerBehaviour: behaviour, mobileMenu: 'drawer', businessName: LONG_NAME } as const;
          const fresh = htmlFor({ ...args, profile: baselineProfile }, currentCss);
          const legacy = htmlFor(args, oldCss);
          let freshSnap: unknown = null;
          let legacySnap: unknown = null;
          await withPage(context as BrowserContext, fresh, async (page) => {
            await page.setViewportSize({ width, height: 800 });
            freshSnap = await page.evaluate(chromeSnapshotEval);
          });
          await withPage(context as BrowserContext, legacy, async (page) => {
            await page.setViewportSize({ width, height: 800 });
            legacySnap = await page.evaluate(chromeSnapshotEval);
          });
          if (JSON.stringify(freshSnap) !== JSON.stringify(legacySnap)) diffs.push(label);
        }
      }
    }
    expect(diffs, 'closed/desktop chrome drifted vs 1.11.1: ' + diffs.join(', ')).toEqual([]);
  }, TEST_TIMEOUT_MS);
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

test('criterion 5: the change ships as frozen renderer 1.11.2 over 1.11.1', async () => {
  const { RENDERER_VERSION } = await import('../scripts/render-sites');
  expect(RENDERER_VERSION, 'RENDERER_VERSION ' + RENDERER_VERSION + ' must be 1.11.2').toBe('1.11.2');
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
