/**
 * Rubric/renderer/allowlist agreement for the hero-scrim pass (brief
 * criterion 2). The rendered-satellite-review rubric's "Text over photos"
 * bullet names one translucent scrim class plus its backing rgba value;
 * this test takes both from the rubric text itself (never from the
 * implementation) and proves the generated stylesheet paints that class
 * with that backing and a white foreground, and that the colour allowlist
 * accepts exactly that pair on that class while still rejecting a
 * different value there. A rubric, renderer or allowlist change on one
 * side breaks this test; renderer-vs-allowlist agreement without the
 * rubric is also covered by the allowlist's in-file self-test
 * (test:renderer-colour) which keeps rejecting other rgba values on
 * .hero-scrim.
 */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateSatelliteTokens } from '../../design-create-design-system/scripts/generate-satellite-tokens';
import { parseTokensYaml } from '../scripts/tokens-css';
import { checkStylesheet } from '../scripts/check-colour-allowlist';
import { tokensToStylesheet } from '../templates/styles';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const RUBRIC = readFileSync(
  resolve(REPO, '.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md'),
  'utf8',
);

const bullet: string | undefined = RUBRIC.split('\n').find((l) => l.startsWith('- Text over photos'));
const sentences = (): string[] =>
  (bullet ?? '').split(/(?<=[.!?:])\s+/).map((s) => s.trim()).filter((s) => s.length > 0);
const scrimClauses = (): string[] => sentences().filter((s) => /rgba\(/i.test(s));
const scrimLiteral = (): string | undefined =>
  scrimClauses().map((s) => s.match(/rgba\([^)]*\)/i)).find((m) => m !== null)?.[0];
const scrimClass = (): string | undefined => scrimClauses()[0]?.match(/\.([a-z0-9-]+)/)?.[1];

const TOKENS_YAML = generateSatelliteTokens({
  persona_id: 'rubric-scrim-agreement',
  business_name: 'Rubric Scrim Agreement',
} as never);

const ruleFor = (css: string, cls: string): string | null => {
  const pattern = new RegExp('\\.' + cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}');
  const match = css.match(pattern);
  return match === null ? null : match[1];
};

const decls = (rule: string): Record<string, string> =>
  Object.fromEntries(
    rule
      .split(';')
      .map((d) => d.trim())
      .filter((d) => d.length > 0)
      .map((d) => {
        const i = d.indexOf(':');
        return [d.slice(0, i).trim(), d.slice(i + 1).trim()];
      }),
  );

describe('rendered-review rubric text-over-photos clause shape (criterion 1)', () => {
  test('the bullet keeps the opaque-pair pass, the fail clause and the strict section-background clause', () => {
    expect(bullet, '"Text over photos" bullet present').not.toBeUndefined();
    expect(bullet).toContain('hero-background');
    expect(bullet).toContain('bg-surface-card');
    expect(bullet).toContain('surface_foreground');
    expect(/fail/i.test(bullet ?? '')).toBe(true);
    const sectionClause = sentences().find((s) => s.includes('section-background'));
    expect(sectionClause, 'section-background clause present').not.toBeUndefined();
    expect(sectionClause).toContain('bg-surface-card');
  });

  test('the bullet carries exactly one scrim clause naming a class and a clearly-readable bound', () => {
    expect(scrimClauses()).toHaveLength(1);
    expect(scrimClauses()[0]).toMatch(/\.[a-z0-9-]+/);
    expect(/clearly readable/i.test(scrimClauses()[0] ?? '')).toBe(true);
  });
});

describe('rubric scrim clause agrees with renderer and allowlist (criterion 2)', () => {
  test('the generated stylesheet paints the rubric class with the rubric rgba and a white foreground', () => {
    const cls = scrimClass();
    const rgba = scrimLiteral();
    expect(cls, 'rubric scrim clause names a class').not.toBeUndefined();
    expect(rgba, 'rubric scrim clause names an rgba value').not.toBeUndefined();
    const rule = ruleFor(tokensToStylesheet(parseTokensYaml(TOKENS_YAML)), cls as string);
    expect(rule, `.${cls} rule present in tokensToStylesheet output`).not.toBeNull();
    const d = decls(rule as string);
    const normalise = (s: string) => s.replace(/\s+/g, '').toLowerCase();
    expect(normalise(d['background'] ?? d['background-color'] ?? '')).toBe(normalise(rgba as string));
    expect(d['--fg-heading']).toBe('#fff');
    expect(d['--fg-muted']).toBe('#fff');
  });

  test('the colour allowlist accepts the rubric pair on the rubric class and rejects a different value', () => {
    const cls = scrimClass();
    const rgba = scrimLiteral();
    expect(cls).not.toBeUndefined();
    expect(rgba).not.toBeUndefined();
    const accepted = checkStylesheet(`.${cls} { background: ${rgba}; }`, TOKENS_YAML, 'probe.css');
    expect(accepted).toEqual([]);
    const rejected = checkStylesheet(`.${cls} { background: rgba(1,2,3,.5); }`, TOKENS_YAML, 'probe.css');
    expect(rejected.length).toBeGreaterThan(0);
  });
});
