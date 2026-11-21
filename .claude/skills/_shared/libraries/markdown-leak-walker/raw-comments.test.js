const { describe, test, expect } = require('bun:test');
const fs = require('fs');
const path = require('path');

const { scanHtml } = require('./index.js');

const writerContentAttributes = JSON.parse(fs.readFileSync(
  path.join(__dirname, '..', '..', 'constants', 'writer-content-attributes.json'),
  'utf8'
)).attributes;

const repoRoot = path.join(__dirname, '..', '..', '..', '..', '..');

function reasons(html) {
  return scanHtml('case.html', html, writerContentAttributes).map(finding => finding.reason);
}

function uniqueReasons(html) {
  return [...new Set(reasons(html))].sort();
}

describe('scanHtml raw comment and excluded-element skips', () => {
  test('comment with a tag inside is skipped whole, including multiline', () => {
    expect(reasons('<img src="a.jpg"><!--\n  USAGE NOTES: <OptimizedImage src={x} />\n-->')).toEqual([]);
    expect(reasons('<!-- <img src="a.png" alt="**draft**"> -->')).toEqual([]);
  });

  test('tracked fixtures with commented markup produce no findings', () => {
    const noindex404 = fs.readFileSync(
      path.join(repoRoot, '.claude/skills/dev-build-astro/scripts/fixtures/verify-404/comment-only-noindex/dist/404.html'),
      'utf8'
    );
    const commentedRedirect = fs.readFileSync(
      path.join(repoRoot, '.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/20-commented-redirect/candidate/dist/offer-b/index.html'),
      'utf8'
    );
    expect(reasons(noindex404)).toEqual([]);
    expect(reasons(commentedRedirect)).toEqual([]);
  });

  test('escaped comment text in visible text is flagged', () => {
    expect(reasons('<p>&lt;!-- note --&gt;</p>')).toContain('html-comment-leak');
    expect(reasons('<img alt="&lt;!--">')).toContain('html-comment-leak:alt');
  });

  test('entities decode once: double-escaped comment text is not flagged', () => {
    expect(reasons('<p>&amp;lt;!--</p>')).toEqual([]);
    expect(reasons('<img alt="&amp;lt;!--">')).toEqual([]);
  });

  test('HTML tokenization sets comment and element boundaries', () => {
    expect(uniqueReasons('<!-- use <pre> for samples --><p>Our **24-hour** team</p><pre>x</pre>')).toEqual(['bold-leak']);
    expect(uniqueReasons('<script>var s="<!--";</script><p>**24-hour**</p><!-- end -->')).toEqual(['bold-leak']);
    expect(uniqueReasons('<div data-x="<!--"><b>*bad*</b><!-- real --></div>')).toEqual(['italic-leak']);
    const preFindings = scanHtml('case.html', '<pre><!-- </pre> -->*sample*</pre><p>*real*</p>', writerContentAttributes);
    expect(preFindings).toHaveLength(1);
    expect(preFindings[0].reason).toBe('italic-leak');
    expect(preFindings[0].column).toBe(38);
    expect(preFindings[0].snippet).toContain('*real*');
    expect(uniqueReasons('<!--><p>**a**</p><!-- x -->')).toEqual(['bold-leak']);
    expect(uniqueReasons('<!---><p>**a**</p>')).toEqual(['bold-leak']);
    expect(uniqueReasons('<!-- a --!><p>**a**</p>')).toEqual(['bold-leak']);
    expect(reasons('<!-- a <p>**a**</p>')).toEqual([]);
  });

  test('skipped spans keep their line breaks', () => {
    const html = '<p>one</p>\n<script>\nignored\n</script>\n<!-- a\nb -->\n<p>*real*</p>';
    const findings = scanHtml('case.html', html, writerContentAttributes);
    expect(findings).toHaveLength(1);
    expect(findings[0].reason).toBe('italic-leak');
    expect(findings[0].line).toBe(7);
  });

  test('excluded raw-text elements that reach EOF are skipped whole', () => {
    const html = [
      '<!DOCTYPE html><p>Visible copy</p><script type="application/ld+json">{"description":"<!--<script>**Draft**"}</script>',
      '<!DOCTYPE html><p>Visible copy</p><style>.notice::after{content:"**"}'
    ];
    expect(html.map(reasons)).toEqual([[], []]);
  });
});
