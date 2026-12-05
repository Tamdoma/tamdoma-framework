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
