/**
 * page-plan-flag-docs (composition-contract-by-prop, criterion 3): every
 * website subroutine that invokes derive-page-data.ts or build-entry.ts
 * passes the page plan flag, each one declares the page_plan_path input,
 * and every website blueprint binds page_plan_path on the phases whose
 * route reaches those subroutines. Token-level pins over the live
 * subroutine and blueprint text, same shape as page-data-build-entry-docs.
 *
 * RED before implementation: no subroutine mentions --page-plan and no
 * dev-build-astro blueprint phase binds page_plan_path.
 */
import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';

const ROOT: string = path.resolve(import.meta.dir, '../../..');
const rel = (p: string): string => path.join(ROOT, p);
const read = (p: string): string => fs.readFileSync(rel(p), 'utf8');

const ASTRO_SUBS = '.claude/skills/dev-build-astro/subroutines';

// derive-page-data.ts invocations live in these two subroutine files;
// build-entry.ts invocations live in the other five.
const DERIVE_INVOCATIONS: Array<[string, string]> = [
  ['prep/derive-page-data.md', `${ASTRO_SUBS}/prep/derive-page-data.md`],
  ['phases/content-extraction.md', `${ASTRO_SUBS}/phases/content-extraction.md`],
];
const ENTRY_INVOCATIONS: Array<[string, string]> = [
  ['phases/whole-skill-default.md', `${ASTRO_SUBS}/phases/whole-skill-default.md`],
  ['phases/build-verify.md', `${ASTRO_SUBS}/phases/build-verify.md`],
  ['phases/post-build-gate.md', `${ASTRO_SUBS}/phases/post-build-gate.md`],
  ['targeted/apply-change.md', `${ASTRO_SUBS}/targeted/apply-change.md`],
  ['targeted/apply-site-annotations.md', `${ASTRO_SUBS}/targeted/apply-site-annotations.md`],
];
describe('subroutine invocations pass --page-plan', () => {
  for (const [label, file] of [...DERIVE_INVOCATIONS, ...ENTRY_INVOCATIONS]) {
    test(`${label} invocation carries --page-plan`, () => {
      const lines: string[] = read(file).split('\n');
      const scriptName = label.startsWith('prep/') || label === 'phases/content-extraction.md'
        ? 'scripts/derive-page-data.ts'
        : 'scripts/build-entry.ts';
      const invocationLines = lines.filter((line) =>
        line.includes(scriptName) || line.trimStart().startsWith('--') || line.trimStart().startsWith('[--'));
      expect(
        invocationLines.some((line) => line.includes(scriptName)),
        `${label} has an invocation line`,
      ).toBe(true);
      expect(invocationLines.some((line) => line.includes('--page-plan'))).toBe(true);
    });
    test(`${label} declares the page_plan_path input`, () => {
      expect(read(file)).toContain('page_plan_path');
    });
  }
});

// Blueprint phases whose route reaches a flagged invocation:
//   development-data-extraction-prep   route data-extraction-prep -> prep/derive-page-data
//   development-page-assembly-finalize route includes phases/build-verify
//   development-build-verify           route build-verify -> build-verify + post-build-gate
//   apply-approved-fixes (technical-seo-fix)  route apply-change -> targeted/apply-change
const BLUEPRINT_PHASES: Array<[string, string, string[]]> = [
  ['local-business-website', '.claude/workspaces/website/blueprints/local-business-website.md',
    ['development-data-extraction-prep', 'development-page-assembly-finalize', 'development-build-verify']],
  ['national-brand-website', '.claude/workspaces/website/blueprints/national-brand-website.md',
    ['development-data-extraction-prep', 'development-page-assembly-finalize', 'development-build-verify']],
  ['ecommerce-website', '.claude/workspaces/website/blueprints/ecommerce-website.md',
    ['development-data-extraction-prep', 'development-page-assembly-finalize', 'development-build-verify']],
  ['technical-seo-fix', '.claude/workspaces/website/blueprints/technical-seo-fix.md',
    ['apply-approved-fixes']],
];

function phaseBlock(text: string, name: string): string {
  const start = text.indexOf(`- name: ${name}`);
  if (start < 0) return '';
  const rest = text.slice(start);
  const end = rest.indexOf('\n  - name:', 1);
  return end < 0 ? rest : rest.slice(0, end);
}

describe('website blueprints bind page_plan_path', () => {
  for (const [blueprint, file, phases] of BLUEPRINT_PHASES) {
    for (const phase of phases) {
      test(`${blueprint} ${phase} binds page_plan_path`, () => {
        const block = phaseBlock(read(file), phase);
        expect(block.length, `${blueprint} holds a phase named ${phase}`).toBeGreaterThan(0);
        expect(block).toContain('page_plan_path:');
      });
    }
  }
});
