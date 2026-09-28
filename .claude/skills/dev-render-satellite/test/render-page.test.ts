/** Unit tests for page-level rendering rules. */

import { describe, expect, test } from 'bun:test';
import { assertNoRawHtml, extractAuthoredFooter, markdownBodyToHtml, render404, RenderPageHalt } from '../scripts/render-page';
import type { PageContext } from '../templates/context';

const ctxA: PageContext = {
  siteId: 'site-1',
  siteUrl: 'https://a.example',
  businessName: 'Alpha Plumbing',
  clientLink: { url: 'https://client.example/', text: 'client.example' },
  nav: [{ urlPath: '/', title: 'Home', depth: 0 }],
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

  test('authored footer is stripped and link extracted', () => {
    const body = 'Text.\n\n<footer>\n<a href="https://c.example/">Cottonwood</a>\n</footer>\n';
    const out = extractAuthoredFooter(body, '/');
    expect(out.body).not.toContain('<footer');
    expect(out.authoredLink).toEqual({ url: 'https://c.example/', text: 'Cottonwood' });
  });

  test('authored footer markup halt names the page url_path', () => {
    const body = 'Text.\n\n<footer>\n<span>x</span>\n</footer>\n';
    try {
      extractAuthoredFooter(body, '/pricing');
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(RenderPageHalt);
      expect((error as RenderPageHalt).code).toBe('RAW_HTML_IN_PAGE');
      expect((error as Error).message).toContain('/pricing');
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

describe('404 page', () => {
  test('404 differs across personas', () => {
    const a = render404(ctxA).html;
    const b = render404(ctxB).html;
    expect(a).not.toBe(b);
    expect(a).toContain('Alpha Plumbing');
    expect(b).toContain('Beta Drains');
  });
});
