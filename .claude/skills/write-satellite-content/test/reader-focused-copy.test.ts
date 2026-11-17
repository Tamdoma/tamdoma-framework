import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// reader-focused-copy: the repair and content-review surfaces reach the
// reader-focus rule by reference, verify.md points at the shared rule file
// and never restates its bullets, and the cross-site finding code stays.

const SKILLS = resolve(import.meta.dir, '..', '..');
const WSC = resolve(SKILLS, 'write-satellite-content');
const RULE_FILE = resolve(WSC, 'subroutines/shared/cross-site-copy-rule.md');
const VERIFY = resolve(WSC, 'subroutines/phases/verify.md');
const REPAIR = resolve(WSC, 'subroutines/targeted/repair-paragraphs.md');
const ABOUT = resolve(WSC, 'subroutines/targeted/page-kind-about.md');
const LANE = resolve(SKILLS, 'write-review-copy/subroutines/lanes/satellite.md');

const read = (file: string): string => readFileSync(file, 'utf8');

function ruleLines(source: string): string[] {
  const lines = source.split('\n');
  return lines.slice(
    lines.findIndex((line) => line.startsWith('## Rule')),
    lines.findIndex((line) => line.startsWith('## Exempt'))
  ).filter((line) => line.startsWith('- '));
}

function exemptLines(source: string): string[] {
  const lines = source.split('\n');
  const start = lines.findIndex((line) => line.startsWith('## Exempt'));
  const end = lines.findIndex((line, i) => i > start && line.startsWith('## '));
  return lines.slice(start, end === -1 ? lines.length : end).filter((line) => line.startsWith('- '));
}

describe('reader-focus rule references', () => {
  test('the paragraphs repair subroutine reaches the rule by reference', () => {
    const repair = read(REPAIR);
    expect(repair, 'repair-paragraphs names the Writing brief').toContain('kit/quickref.md');
    expect(repair, 'repair-paragraphs names the reader-focus rule').toContain('reader-focus');
  });

  test('the content-review satellite lane reads the Writing brief by reference', () => {
    const lane = read(LANE);
    expect(lane).toContain('kit/quickref.md');
    expect(lane).toContain('## Writing brief');
  });
});

describe('heading and framing findings agreement', () => {
  test('the cross-site rule file names the heading findings once, for verify.md to point at', () => {
    // satellite-writer-contract: the shared file is the single statement —
    // verify.md reads it by reference and never copies its bullets.
    const bullets = ruleLines(read(RULE_FILE)).filter((line) => /heading/i.test(line));
    const phase = read(VERIFY);
    for (const line of bullets) {
      expect(phase, 'verify.md restates heading finding line ' + JSON.stringify(line)).not.toContain(line);
    }
    expect(phase, 'verify.md routes judgment findings to cross_site_copy_review').toContain('cross_site_copy_review');
    const rules = read(RULE_FILE);
    expect(rules, 'rule file names the finding kind').toContain('cross_site_copy_review');
  });

  test('verify.md never restates the rule file exemptions and points at the file', () => {
    const rules = read(RULE_FILE);
    const phase = read(VERIFY);
    for (const line of exemptLines(rules)) {
      expect(phase, 'verify.md restates exemption line ' + JSON.stringify(line)).not.toContain(line);
    }
    expect(phase, 'verify.md does not point at the shared rule file').toContain('cross-site-copy-rule.md');
  });
});

describe('page-kind instruction fields', () => {
  test('the about page keeps research_method and the section-intents binding', () => {
    const file = read(ABOUT);
    // writer-move-duties: the research_method identity field stays bound and
    // the section plan comes from direction.section_intents.
    expect(file).toContain('research_method');
    expect(file).toContain('direction.section_intents');
  });
});
