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
  rendererVersion: '1.0.0'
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
    const out = extractAuthoredFooter(body);
    expect(out.body).not.toContain('<footer');
    expect(out.authoredLink).toEqual({ url: 'https://c.example/', text: 'Cottonwood' });
  });

  test('raw non-footer HTML halts RAW_HTML_IN_PAGE', () => {
    expect(() => assertNoRawHtml('text <div>x</div> more')).toThrow(RenderPageHalt);
    expect(() => assertNoRawHtml('text <section>x</section>')).toThrow(RenderPageHalt);
  });

  test('markdown links render with text-role-link', () => {
    const html = markdownBodyToHtml('See [client](https://x.example/) now.\n');
    expect(html).toContain('class="text-role-link"');
    expect(html).toContain('href="https://x.example/"');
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
