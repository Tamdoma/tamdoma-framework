import { describe, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildContext } from '../../_shared/scripts/context-build';
import { TEST_SPEC_ROOT_ENV } from '../../_shared/libraries/repo-paths';

const SKILL = resolve(import.meta.dir, '..');
const RULE = resolve(SKILL, 'subroutines/shared/cross-site-copy-rule.md');

// The canonical rule statement is the first bullet of the rule file's Rules
// section; the exemption definition is the bullet list under "Exempt
// matches". Both derive from the file itself so a rule edit on either
// surface fails here.
const ruleSource = existsSync(RULE) ? readFileSync(RULE, 'utf8') : '';
const ruleLines = ruleSource.split('\n');

const rulesSection = ruleLines.slice(
  ruleLines.findIndex((line) => line.startsWith('## Rule')),
  ruleLines.findIndex((line) => line.startsWith('## Exempt'))
).filter((line) => line.startsWith('- '));

const exemptSection = ruleLines.slice(
  ruleLines.findIndex((line) => line.startsWith('## Exempt')),
  ruleLines.findIndex((line, i) => i > ruleLines.findIndex((l) => l.startsWith('## Exempt')) && line.startsWith('## '))
).filter((line) => line.startsWith('- '));

describe('cross-site copy rule agreement', () => {
  test('the injected article writer reads the shared rule and every exemption', () => {
    const specRoot = mkdtempSync(join(tmpdir(), 'copy-rule-context-'));
    const previousSpecRoot = process.env[TEST_SPEC_ROOT_ENV];
    process.env[TEST_SPEC_ROOT_ENV] = specRoot;
    try {
      writeFileSync(join(specRoot, 'handoff.json'), JSON.stringify({
        skill: 'write-satellite-batch',
        work: { items: [{ unit_id: 'site-1/page-01', unit_type: 'article', spec_path: 'fixture-brief.json' }] }
      }));
      const result = buildContext({ skillName: 'write-satellite-batch', handoffPath: '/.spec/handoff.json' });
      if (result.status === 'fail') throw new Error(result.reason);
      expect(result.text).toContain('## Subroutine: targeted/page-kind-article');
      for (const line of [...rulesSection, ...exemptSection]) {
        expect(result.text.includes(line), line).toBe(true);
      }
    } finally {
      if (previousSpecRoot === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
      else process.env[TEST_SPEC_ROOT_ENV] = previousSpecRoot;
      rmSync(specRoot, { recursive: true, force: true });
    }
  });
});

// archetype-copy-rules criterion 5: the three review page-kind subroutines
// and the writer context a top-N unit carries stop offering the page-level
// Source: line in either shape; the inline profile-link and plain-host forms
// are the only citation forms named.
describe('review page-kind citation agreement', () => {
  // The page-level line in both shapes the writer could copy: a linked
  // profile name or a bare host followed by a comma and an ISO date.
  const PAGE_LEVEL_LINE = /Source:\s*(\[[^\]]+\]\([^)]*\)|[^,\s][^,]*)\s*,\s*\d{4}-\d{2}-\d{2}/;

  test('the top-N writer context carries no page-level Source: line or profile source lines rule', () => {
    const specRoot = mkdtempSync(join(tmpdir(), 'topn-context-'));
    const previousSpecRoot = process.env[TEST_SPEC_ROOT_ENV];
    process.env[TEST_SPEC_ROOT_ENV] = specRoot;
    try {
      writeFileSync(join(specRoot, 'handoff.json'), JSON.stringify({
        skill: 'write-satellite-batch',
        work: { items: [{ unit_id: 'site-1/best-tucson-hvac', unit_type: 'topn_list', spec_path: 'fixture-brief.json' }] }
      }));
      const result = buildContext({ skillName: 'write-satellite-batch', handoffPath: '/.spec/handoff.json' });
      if (result.status === 'fail') throw new Error(result.reason);
      expect(result.text).toContain('## Subroutine: targeted/page-kind-topn_list');
      expect(PAGE_LEVEL_LINE.test(result.text), 'top-N writer context still offers a page-level Source: line').toBe(false);
    } finally {
      if (previousSpecRoot === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
      else process.env[TEST_SPEC_ROOT_ENV] = previousSpecRoot;
      rmSync(specRoot, { recursive: true, force: true });
    }
  });
});
