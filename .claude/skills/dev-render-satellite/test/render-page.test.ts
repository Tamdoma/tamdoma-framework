/** Unit tests for page-level rendering rules. */

import { describe, expect, test } from 'bun:test';
import { generateSatelliteTokens } from '../../design-create-design-system/scripts/generate-satellite-tokens';
import { assertNoRawHtml, markdownBodyToHtml, render404, renderPage, RenderPageHalt, type PageSource } from '../scripts/render-page';
import { parseTokensYaml } from '../scripts/tokens-css';
import type { PageContext } from '../templates/context';
import { tokensToStylesheet } from '../templates/styles';

const ctxA: PageContext = {
  siteId: 'site-1',
  siteUrl: 'https://a.example',
  businessName: 'Alpha Plumbing',
  clientLink: { url: 'https://client.example/', text: 'client.example' },
  nav: [{ urlPath: '/services', title: 'Services', depth: 0 }],
  chrome: {
    menuLabel: 'Menu',
    footerLine: 'Independent local service reviews.',
    strapline: 'Fixed right the first time',
    notFound: { heading: 'Nothing at this address', body: 'The page you asked for is not published here.', returnLink: 'Back to the homepage' }
  },
  contactUrlPath: '/contact',
  chromePlan: { headerBehaviour: 'pinned', mobileMenu: 'drawer' },
  assignment: { header_nav: 'brand-left', hero: 'hero-lede', hierarchy: 'standard', columns: 'single', footer: 'single-line' },
  assets: { stylesheet: '/assets/site.x.css', background: '/assets/bg.x.svg', ogCard: '/assets/og.x.svg', favicon: '/favicon.png' },
  rendererVersion: '1.0.1'
};

const ctxB: PageContext = { ...ctxA, siteId: 'site-2', businessName: 'Beta Drains' };

describe('markdown body', () => {
  test('paragraphs and headings get text-role classes', () => {
    const html = markdownBodyToHtml('# Hello\n\nSome text here.\n');
    expect(html).toContain('class="text-role-heading"');
    expect(html).toContain('class="text-role-body"');
  });

  test('authored footer halts RAW_HTML_IN_PAGE naming the page url_path', () => {
    const body = 'Text.\n\n<footer>\n<a href="https://c.example/">Cottonwood</a>\n</footer>\n';
    try {
      assertNoRawHtml(body, '/pricing');
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(RenderPageHalt);
      expect((error as RenderPageHalt).code).toBe('RAW_HTML_IN_PAGE');
      expect((error as Error).message).toContain('/pricing');
      expect((error as Error).message).toContain('footer');
    }
  });

  test('raw non-footer HTML halts RAW_HTML_IN_PAGE naming the page url_path', () => {
    for (const body of ['text <div>x</div> more', 'text <section>x</section>']) {
      try {
        assertNoRawHtml(body, '/services/leak-repair');
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(RenderPageHalt);
        expect((error as RenderPageHalt).code).toBe('RAW_HTML_IN_PAGE');
        expect((error as Error).message).toContain('/services/leak-repair');
      }
    }
  });

  test('markup inside code spans and fences does not halt', () => {
    const fence = String.fromCharCode(96, 96, 96);
    const tick = String.fromCharCode(96);
    expect(() => assertNoRawHtml('use ' + tick + '<div>' + tick + ' and ' + tick + tick + '<span>' + tick + tick + ' tags', '/p')).not.toThrow();
    expect(() => assertNoRawHtml('before\n' + fence + '\n<div>escaped</div>\n' + fence + '\nafter', '/p')).not.toThrow();
    expect(() => assertNoRawHtml('code ' + tick + '<div>' + tick + ' then <table>raw</table>', '/p')).toThrow(RenderPageHalt);
  });

  test('markdown links render with text-role-link', () => {
    const html = markdownBodyToHtml('See [client](https://x.example/) now.\n');
    expect(html).toContain('class="text-role-link"');
    expect(html).toContain('href="https://x.example/"');
  });

  test('tight list items emit no <p> tags and stay balanced', () => {
    const html = markdownBodyToHtml('- **A** b c.\n- **D** e f.\n');
    expect(html).toContain('<li class="text-role-body">');
    expect(html).not.toMatch(/<li[^>]*>[\s\S]*?<p[\s>]/);
    const opens = (html.match(/<p[\s>]/g) ?? []).length;
    const closes = (html.match(/<\/p>/g) ?? []).length;
    expect(opens).toBe(closes);
  });

  test('loose list items wrap paragraphs in <p> and stay balanced', () => {
    const html = markdownBodyToHtml('- **A** b c.\n\n- **D** e f.\n');
    expect(html).toContain('<li class="text-role-body">');
    expect(html).toContain('<p class="text-role-body">');
    const opens = (html.match(/<p[\s>]/g) ?? []).length;
    const closes = (html.match(/<\/p>/g) ?? []).length;
    expect(opens).toBe(closes);
    expect(opens).toBe(2);
  });
});

const sourceFor = (overrides: Partial<PageSource>): PageSource => ({
  urlPath: '/services/leak-repair',
  title: 'Leak Repair',
  metaDescription: 'Leak repair services.',
  pageKind: 'service',
  depth: 1,
  parentUrlPath: '/services',
  bodyMarkdown: 'Body text.',
  schemaGraph: [],
  noindex: false,
  ...overrides
});

describe('chrome copy', () => {
  test('strapline renders as a brand tagline when present', () => {
    const { page } = renderPage(ctxA, sourceFor({}), new Map());
    expect(page.html).toContain('<p class="brand-strapline text-role-muted">Fixed right the first time</p>');
  });

  test('no strapline element when chrome has none', () => {
    const ctx = { ...ctxA, chrome: { ...ctxA.chrome, strapline: null } };
    const { page } = renderPage(ctx, sourceFor({}), new Map());
    expect(page.html).not.toContain('brand-strapline');
  });

  test('footer line renders after copyright and before links', () => {
    const { page } = renderPage(ctxA, sourceFor({}), new Map());
    const footer = page.html.slice(page.html.indexOf('<footer'));
    const copyIdx = footer.indexOf('&copy; Alpha Plumbing');
    const lineIdx = footer.indexOf('Independent local service reviews.');
    const linkIdx = footer.indexOf('client.example');
    expect(copyIdx).toBeGreaterThanOrEqual(0);
    expect(lineIdx).toBeGreaterThan(copyIdx);
    expect(linkIdx).toBeGreaterThan(lineIdx);
  });

  test('menu label renders inside the details summary', () => {
    const ctx = { ...ctxA, chrome: { ...ctxA.chrome, menuLabel: 'OpenThePanel' } };
    const { page } = renderPage(ctx, sourceFor({}), new Map());
    expect(page.html).toContain('<span class="menu-label">OpenThePanel</span>');
  });
});

describe('header brand', () => {
  const ctxFor = (headerBehaviour: PageContext['chromePlan']['headerBehaviour']): PageContext => ({
    ...ctxA,
    chromePlan: { headerBehaviour, mobileMenu: 'drawer' }
  });

  test('the header shows the recorded favicon mark plus the business name once, no logo image', () => {
    for (const headerBehaviour of ['static', 'pinned'] as const) {
      const html = renderPage(ctxFor(headerBehaviour), sourceFor({}), new Map()).page.html;
      expect(html).toContain(
        '<a class="text-role-heading" href="/"><img class="site-mark" src="/favicon.png" alt=""><span class="brand-text">Alpha Plumbing</span></a>'
      );
      expect(html).not.toContain('site-logo');
    }
  });

  test('pinned-bar carries the same mark brand line in the topbar', () => {
    const html = renderPage(ctxFor('pinned-bar'), sourceFor({}), new Map()).page.html;
    expect(html).toContain(
      '<a class="text-role-heading" href="/"><img class="site-mark" src="/favicon.png" alt=""><span class="brand-text">Alpha Plumbing</span></a>'
    );
    expect(html).not.toContain('site-logo');
  });
});

describe('site nav and menu', () => {
  const ctxFor = (headerNav: string, headerBehaviour: PageContext['chromePlan']['headerBehaviour'], mobileMenu: PageContext['chromePlan']['mobileMenu'] = 'drawer'): PageContext => ({
    ...ctxA,
    chromePlan: { headerBehaviour, mobileMenu },
    assignment: { ...ctxA.assignment, header_nav: headerNav }
  });

  test('every header variant renders the full section-root nav inside details', () => {
    const nav = [
      { urlPath: '/services', title: 'Services', depth: 0 },
      { urlPath: '/repairs', title: 'Repairs', depth: 0 },
      { urlPath: '/about', title: 'About us', depth: 0 }
    ];
    for (const headerNav of ['brand-left', 'brand-center', 'nav-minimal']) {
      const { page } = renderPage({ ...ctxFor(headerNav, 'static'), nav }, sourceFor({}), new Map());
      const details = page.html.match(/<details class="site-menu menu-drawer">[\s\S]*?<\/details>/);
      expect(details, headerNav).not.toBeNull();
      const block = details?.[0] ?? '';
      expect(block).toContain('<span class="menu-label">Menu</span>');
      expect(block).toContain('<nav class="bg-surface-card" aria-label="Site">');
      expect(block.indexOf('Services')).toBeLessThan(block.indexOf('Repairs'));
      expect(block.indexOf('Repairs')).toBeLessThan(block.indexOf('About us'));
      expect(page.html).not.toContain('role="menu"');
    }
  });

  test('menu class follows chromePlan.mobileMenu', () => {
    for (const menu of ['drawer', 'overlay', 'sheet'] as const) {
      const { page } = renderPage(ctxFor('brand-left', 'static', menu), sourceFor({}), new Map());
      expect(page.html).toContain('<details class="site-menu menu-' + menu + '">');
    }
  });

  test('pinned renders a sticky header; static renders none', () => {
    const pinned = renderPage(ctxFor('brand-left', 'pinned'), sourceFor({}), new Map()).page.html;
    expect(pinned).toContain('<header class="site-header bg-surface-card" data-behaviour="pinned">');
    const stat = renderPage(ctxFor('brand-left', 'static'), sourceFor({}), new Map()).page.html;
    expect(stat).toContain('<header class="site-header bg-surface-card">');
    expect(stat).not.toContain('data-behaviour="pinned"');
  });

  test('pinned-bar renders a body-level sticky topbar plus a static header nav', () => {
    const html = renderPage(ctxFor('brand-left', 'pinned-bar'), sourceFor({}), new Map()).page.html;
    const topbar = html.indexOf('<div class="site-topbar bg-surface-card">');
    const header = html.indexOf('<header class="site-header bg-surface-card">');
    expect(topbar).toBeGreaterThan(-1);
    expect(header).toBeGreaterThan(topbar);
    const topbarBlock = html.slice(topbar, header);
    expect(topbarBlock).toContain('<details class="site-menu menu-drawer">');
    expect(topbarBlock).toContain('Alpha Plumbing');
    expect(topbarBlock).toContain('Fixed right the first time');
    expect(html.slice(header)).toContain('<nav class="bg-surface-card" aria-label="Site">');
    expect(html).not.toContain('data-behaviour="pinned"');
  });

  test('h2/h3 headings get deduped id slugs per page', () => {
    const body = '## Repairs\n\nText.\n\n### Repairs\n\nMore.\n\n## Repairs\n\nEnd.\n';
    const { page } = renderPage(ctxA, sourceFor({ bodyMarkdown: body }), new Map());
    expect(page.html).toContain('<h2 class="text-role-heading" id="repairs">Repairs</h2>');
    expect(page.html).toContain('<h3 class="text-role-heading" id="repairs-2">Repairs</h3>');
    expect(page.html).toContain('<h2 class="text-role-heading" id="repairs-3">Repairs</h2>');
    const ids = [...page.html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('one inline script closes the menu on Escape and refocuses the summary', () => {
    const { page } = renderPage(ctxA, sourceFor({}), new Map());
    const scripts = page.html.match(/<script>/g) ?? [];
    expect(scripts.length).toBe(1);
    const script = page.html.slice(page.html.indexOf('<script>') + 8, page.html.indexOf('</script>'));
    expect(script).toContain('Escape');
    expect(script).toContain('menu.open = false');
    expect(script).toContain('focus()');
    expect(script.split('\n').filter((line) => line.length > 0).length).toBeLessThanOrEqual(15);
    expect(page.html).not.toContain('scroll');
  });
});

describe('noindex plumbing', () => {
  test('noindex source keeps canonical and gains robots noindex', () => {
    const { page } = renderPage(ctxA, sourceFor({ noindex: true }), new Map());
    expect(page.html).toContain('<meta name="robots" content="noindex">');
    expect(page.html).toContain('<link rel="canonical" href="https://a.example/services/leak-repair">');
  });

  test('indexable source emits canonical without robots meta', () => {
    const { page } = renderPage(ctxA, sourceFor({}), new Map());
    expect(page.html).not.toContain('name="robots"');
    expect(page.html).toContain('<link rel="canonical"');
  });
});

describe('contact page without a form', () => {
  test('contact page emits no form element and no named inputs', () => {
    const { page } = renderPage(
      ctxA,
      sourceFor({ urlPath: '/contact', pageKind: 'contact' }),
      new Map()
    );
    expect(page.html).not.toContain('<form');
    expect(page.html).not.toContain('<input');
    expect(page.html).not.toContain('<textarea');
    expect(page.html).not.toContain('contact-form');
  });

  test('no page kind emits a form element', () => {
    for (const pageKind of ['home', 'service', 'service_city', 'about', 'contact', 'blog_post', 'topn_list', 'provider_review', 'comparison', 'article', 'topic_hub', 'question_detail', 'topic_cluster', 'geo_cluster', 'thank_you'] as const) {
      const { page } = renderPage(
        ctxA,
        sourceFor({ urlPath: '/p-' + pageKind, pageKind: pageKind as PageSource['pageKind'] }),
        new Map()
      );
      expect(page.html, pageKind).not.toContain('<form');
    }
  });
});

describe('cards columns module', () => {
  const cardsCtx = { ...ctxA, assignment: { ...ctxA.assignment, columns: 'cards' } };

  // The audit's firstRankedListItem walks h2 -> nextElementSibling to the first
  // <ol>: the ranked-list heading and its list must sit inside one card.
  test('each h2-led section renders one card holding its whole block run', () => {
    const body = 'Intro.\n\n## Ranked list\n\n1. One\n2. Two\n\n## Second\n\nTail.\n';
    const { page } = renderPage(cardsCtx, sourceFor({ bodyMarkdown: body }), new Map());
    const cards = page.html.split('<section class="body-card bg-surface-card"').slice(1);
    expect(cards.length).toBe(3);
    const rankedCard = cards.find((card) => card.includes('id="ranked-list"'));
    expect(rankedCard).toBeDefined();
    expect(rankedCard).toContain('<ol>');
  });
});

describe('two-col stacking', () => {
  // theme_mode 'both' for this persona id, so the stylesheet carries light and dark token blocks.
  const tokens = parseTokensYaml(
    generateSatelliteTokens({ persona_id: 'render-page-test', business_name: 'Button Contrast' } as never)
  );
  const stylesheet = tokensToStylesheet(tokens);

  test('.layout-two-col stacks to one column under the 48rem breakpoint', () => {
    expect(stylesheet).toContain('.layout-two-col { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 2rem; }');
    const media = stylesheet.match(/@media \(max-width: 48rem\) \{[^}]*\.layout-two-col[^{]*\{ grid-template-columns: minmax\(0, 1fr\); \} \}/);
    expect(media, 'layout-two-col stacking rule inside the 48rem media block').not.toBeNull();
  });
});

describe('title suffix', () => {
  const extractTitle = (html: string): string => html.match(/<title>([^<]*)<\/title>/)![1];

  test('a page whose title equals business_name renders it once, without a pipe suffix', () => {
    const { page } = renderPage(ctxA, sourceFor({ urlPath: '/', title: 'Alpha Plumbing', pageKind: 'home' }), new Map());
    expect(extractTitle(page.html)).toBe('Alpha Plumbing');
    expect(page.html).toContain('<h1 class="text-role-heading">Alpha Plumbing</h1>');
  });

  test('a punctuated sourced title keeps its bytes and still gets the business suffix', () => {
    const title = 'Ar\u014de Health & Wellness Co.';
    const { page } = renderPage(ctxA, sourceFor({ title, pageKind: 'provider_review' }), new Map());
    expect(extractTitle(page.html)).toBe('Ar\u014de Health &amp; Wellness Co. | Alpha Plumbing');
    expect(page.html).toContain('<h1 class="text-role-heading">Ar\u014de Health &amp; Wellness Co.</h1>');
  });
});

describe('404 page', () => {
  test('404 differs across personas', () => {
    const a = render404(ctxA).html;
    const b = render404(ctxB).html;
    expect(a).not.toBe(b);
    expect(a).toContain('Alpha Plumbing');
    expect(b).toContain('Beta Drains');
  });

  test('404 renders not_found copy with robots noindex and no canonical', () => {
    const html = render404(ctxA).html;
    expect(html).toContain('Nothing at this address');
    expect(html).toContain('The page you asked for is not published here.');
    expect(html).toContain('<a href="/" class="text-role-link">Back to the homepage</a>');
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).not.toContain('rel="canonical"');
  });
});
