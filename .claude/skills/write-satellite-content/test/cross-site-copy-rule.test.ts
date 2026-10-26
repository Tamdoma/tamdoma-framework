import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SKILL = resolve(import.meta.dir, '..');
const RULE = resolve(SKILL, 'subroutines/shared/cross-site-copy-rule.md');
const QUICKREF = resolve(SKILL, 'kit/quickref.md');
const VERIFY_PHASE = resolve(SKILL, 'subroutines/phases/verify.md');
const REPAIR_PARAGRAPHS = resolve(SKILL, 'subroutines/targeted/repair-paragraphs.md');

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
  test('the shared rule file exists with a rule statement and an exemption list', () => {
    expect(existsSync(RULE), 'missing ' + RULE).toBe(true);
    expect(rulesSection.length, 'rule bullets found').toBeGreaterThan(0);
    expect(exemptSection.length, 'exemption bullets found').toBeGreaterThan(0);
  });

  test('the writer guidance states the rule verbatim', () => {
    expect(rulesSection.length, 'rule bullets found in ' + RULE).toBeGreaterThan(0);
    const quickref = readFileSync(QUICKREF, 'utf8');
    for (const line of rulesSection) {
      expect(quickref, 'quickref missing rule line ' + JSON.stringify(line)).toContain(line);
    }
  });

  test('the verify phase instructions state the rule and the exemption definition verbatim', () => {
    expect(rulesSection.length + exemptSection.length, 'rule bullets found in ' + RULE).toBeGreaterThan(0);
    const phase = readFileSync(VERIFY_PHASE, 'utf8');
    for (const line of [...rulesSection, ...exemptSection]) {
      expect(phase, 'verify.md missing line ' + JSON.stringify(line)).toContain(line);
    }
    expect(phase).toContain('cross-site-copy-rule.md');
  });

  test('the paragraphs repair subroutine resolves both copy codes and points to the rule', () => {
    const repair = readFileSync(REPAIR_PARAGRAPHS, 'utf8');
    expect(repair).toContain('cross_site_sentence_repeat');
    expect(repair).toContain('cross_site_copy_review');
    expect(repair).toContain('cross-site-copy-rule.md');
  });
});
