/**
 * Markdown body rules for the package render path. The pooled renderPage and
 * its chrome/output assertions left with the pooled renderer
 * (renderer-package-cutover); markdownBodyToHtml and assertNoRawHtml still
 * feed site-package-render's body expansion, so the markdown-body block is
 * restored verbatim.
 */

import { describe, expect, test } from 'bun:test';
import { assertNoRawHtml, markdownBodyToHtml, RenderPageHalt } from '../scripts/render-page';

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

  // satellite-writer-contract: a web address written as plain text is prose —
  // the satellite renderer must not turn it into a link.
  test('a bare URL renders as text, not an anchor', () => {
    const html = markdownBodyToHtml('Notes live at https://x.example/path for later.\n');
    expect(html).toContain('https://x.example/path');
    expect(html).not.toContain('href="https://x.example/path"');
    expect(html).not.toMatch(/<a [^>]*>https:\/\/x\.example\/path/);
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
