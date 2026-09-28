/** Unit tests for page-level rendering rules. */

import { describe, expect, test } from 'bun:test';
import { assertNoRawHtml, markdownBodyToHtml, render404, renderPage, RenderPageHalt, type PageSource } from '../scripts/render-page';
import type { PageContext } from '../templates/context';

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
  assignment: { header_nav: 'brand-left', hero: 'hero-lede', hierarchy: 'standard', columns: 'single', footer: 'single-line' },
  assets: { stylesheet: '/assets/site.x.css', logo: '/assets/logo.x.svg', background: '/assets/bg.x.svg', ogCard: '/assets/og.x.svg' },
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

  test('menu label is carried in context but not rendered', () => {
    const ctx = { ...ctxA, chrome: { ...ctxA.chrome, menuLabel: 'OpenThePanel' } };
    const { page } = renderPage(ctx, sourceFor({}), new Map());
    expect(page.html).not.toContain('OpenThePanel');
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
