/**
 * link-style-rule proofs — #841 / website-at-source link-style.
 *
 * One canonical rule `:where(main p, main td, main th, main dd, main
 * blockquote, main figcaption) a:not([class])` with `color: var(--role-link,
 * currentColor)` and an underline restores body-copy link styling that
 * Tailwind preflight strips. It must exist in the mockup template and in one
 * kit CSS file imported into app.css via a `layer(components)` clause after variant.css, so
 * its 0,1,1 selector beats a carried bare `a { color: inherit; }` (0,0,1)
 * while losing to classed component rules.
 */
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..', '..', '..', '..');
const KIT_CSS = join(ROOT, '.claude/skills/dev-build-astro/kit/pattern-link-styles.css');
const TEMPLATE = join(ROOT, '.claude/skills/design-create-mockup/kit/pattern-mockup-template.html');
const SETUP_DOC = join(ROOT, '.claude/skills/dev-build-astro/subroutines/phases/tailwind-setup.md');
const CHECKER = join(ROOT, '.claude/skills/test-verify/scripts/measure-text-contrast.ts');

const CONTAINERS = 'main p, main td, main th, main dd, main blockquote, main figcaption';
const SELECTOR = `:where(${CONTAINERS}) a:not([class])`;

// The rule body a compliant carrier must emit. Reading these as literals pins
// the selector form (0,1,1) and both declarations; whitespace inside a carrier
// file is normalized before matching.
function ruleBlock(body: string): string {
  const compact = body.replace(/\s+/g, ' ');
  const selectorIdx = compact.indexOf(SELECTOR);
  if (selectorIdx === -1) return '';
  const open = compact.indexOf('{', selectorIdx);
  const close = compact.indexOf('}', open);
  return compact.slice(open + 1, close);
}

function expectRule(file: string, label: string): void {
  const body = readFileSync(file, 'utf8');
  const block = ruleBlock(body);
  expect(block, `${label}: no rule for ${SELECTOR}`).not.toBe('');
  expect(block, `${label}: link color`).toContain('color: var(--role-link, currentColor)');
  expect(block, `${label}: underline`).toContain('text-decoration: underline');
  const occurrences = body.split(SELECTOR).length - 1;
  expect(occurrences, `${label}: rule written ${occurrences} times, want exactly 1`).toBe(1);
}

test('kit CSS file carries the rule unlayered for the layered import', () => {
  const body = readFileSync(KIT_CSS, 'utf8');
  // The setup-phase import assigns layer(components). A wrapper here nests the
  // rule in components.components, which loses `color` to a carried bare
  // a { color: inherit } sitting in the direct components layer.
  expect(body, 'kit file declares no @layer block').not.toContain('@layer');
  expectRule(KIT_CSS, 'kit CSS');
});

test('mockup template carries the identical rule', () => {
  expectRule(TEMPLATE, 'mockup template');
});

test('tailwind-setup.md imports link-styles.css after variant.css in the components layer', () => {
  const doc = readFileSync(SETUP_DOC, 'utf8');
  const link = doc.indexOf('@import "./link-styles.css" layer(components)');
  const variant = doc.indexOf('variant.css');
  expect(link > -1, 'setup doc names the link-styles.css components import').toBe(true);
  expect(variant > -1, 'setup doc names variant.css').toBe(true);
  expect(link > variant, 'link-styles.css import follows variant.css').toBe(true);
});

test('contrast checker uses the same container list', () => {
  const src = readFileSync(CHECKER, 'utf8');
  expect(src, 'checker carries the named container list').toContain('p, td, th, dd, blockquote, figcaption');
  expect(src, 'checker scopes to main').toContain("closest('main')");
});

test('kit CSS beats a bare carried reset (0,1,1 vs 0,0,1)', () => {
  // The pinned selector is the only permitted form: a:not([class]) keeps the
  // attribute-specificity leg (0,1,0) plus the element leg (0,0,1) inside a
  // zero-specificity :where(...) argument.
  const body = readFileSync(KIT_CSS, 'utf8');
  expect(body).toContain('a:not([class])');
  expect(body, 'rule must not over-select to bare `a`').not.toMatch(/:where\([^)]*\)\s*a\s*\{/);
});
