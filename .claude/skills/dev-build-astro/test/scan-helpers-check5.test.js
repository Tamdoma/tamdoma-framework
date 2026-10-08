// Check 5 copy-scan tests: script/style bodies and HTML comments are not page
// copy, and checkLiteralTextInPages never blocks (ok stays true under strict).

import { describe, expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { findLiteralTextContent } = require('../scripts/lib/architecture/scan-helpers.js');
const { checkLiteralTextInPages } = require('../scripts/lib/architecture/structure-checks.js');

describe('findLiteralTextContent copy scan', () => {
  test('ignores prose inside script bodies', () => {
    const body = [
      '<main>',
      '  <script is:inline type="text/javascript">',
      "    gtag('consent', 'default', { analytics_storage: 'denied' });",
      '    // This script configures consent defaults for every visitor.',
      '  </script>',
      '  <HeroSection />',
      '</main>',
    ].join('\n');
    expect(findLiteralTextContent(body).found).toBe(false);
  });

  test('ignores prose inside style bodies', () => {
    const body = [
      '<main>',
      '  <style>',
      '    /* Cards get a warm border in every modern browser. */',
      '    .card { border-color: tomato; content: "Hover the card to reveal the offer"; }',
      '  </style>',
      '  <HeroSection />',
      '</main>',
    ].join('\n');
    expect(findLiteralTextContent(body).found).toBe(false);
  });

  test('ignores sentences inside HTML comments', () => {
    const body = [
      '<main>',
      '  <!-- Remember to replace this placeholder page before launch day. -->',
      '  <HeroSection />',
      '</main>',
    ].join('\n');
    expect(findLiteralTextContent(body).found).toBe(false);
  });

  test('still flags literal paragraph text', () => {
    const body = [
      '<main>',
      '  <p>This paragraph is hardcoded page copy that belongs in a data file.</p>',
      '  <HeroSection />',
      '</main>',
    ].join('\n');
    const result = findLiteralTextContent(body);
    expect(result.found).toBe(true);
    expect(result.preview).toContain('This paragraph is hardcoded');
  });
});

describe('checkLiteralTextInPages strict handling', () => {
  function makeProject() {
    const root = mkdtempSync(join(tmpdir(), 'check5-'));
    const pagesDir = join(root, 'src', 'pages');
    mkdirSync(pagesDir, { recursive: true });
    writeFileSync(
      join(pagesDir, 'index.astro'),
      [
        '---',
        "import HeroSection from '../components/HeroSection.astro';",
        '---',
        '<main>',
        '  <p>This paragraph is hardcoded page copy that belongs in a data file.</p>',
        '</main>',
      ].join('\n')
    );
    return root;
  }

  test('returns ok:true with isWarning under strict', () => {
    const result = checkLiteralTextInPages(makeProject(), true);
    expect(result.ok).toBe(true);
    expect(result.isWarning).toBe(true);
    expect(result.files.length).toBe(1);
  });

  test('returns ok:true with isWarning without strict', () => {
    const result = checkLiteralTextInPages(makeProject(), false);
    expect(result.ok).toBe(true);
    expect(result.isWarning).toBe(true);
    expect(result.files.length).toBe(1);
  });
});
