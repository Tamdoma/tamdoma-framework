import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';

// topic-facts-writing criteria 1/8: the fact-source rule lives once in the
// quickref Writing brief, the repair brief's bindings are named in every
// instruction the repair and review workers read, and the writer SKILL
// allowlist names the publishers clause.

const SKILLS = path.resolve(__dirname, '../../..') + '/skills';
const read = (rel: string): string => fs.readFileSync(path.join(SKILLS, rel), 'utf8');
const count = (haystack: string, needle: string): number => haystack.split(needle).length - 1;

const writingBrief = (): string => {
  const kit = read('write-satellite-content/kit/quickref.md');
  const start = kit.indexOf('## Writing brief');
  expect(start, 'quickref.md must keep a Writing brief section').toBeGreaterThanOrEqual(0);
  const rest = kit.slice(start + 1);
  const end = rest.indexOf('\n## ');
  return end === -1 ? rest : rest.slice(0, end);
};

const FACT_RULE = /facts? come only from/i;

// Files a satellite writing or repair worker reads; the fact-source rule must
// not be restated in any of them, so it stays stated once in the quickref.
const SUBROUTINES = 'write-satellite-content/subroutines';
const TARGETED_DIR = path.join(SKILLS, SUBROUTINES, 'targeted');
const SCANNED_PROSE = [
  'write-satellite-batch/SKILL.md',
  'write-satellite-content/SKILL.md',
  'write-satellite-content/kit/quickref.md',
  SUBROUTINES + '/phases/finalize.md',
  SUBROUTINES + '/phases/prep.md',
  SUBROUTINES + '/phases/verify.md',
  SUBROUTINES + '/shared/chrome-copy-instruction.md',
  SUBROUTINES + '/shared/disclaimer-instruction.md',
  SUBROUTINES + '/units/dilutor-choice.md',
  ...fs.readdirSync(TARGETED_DIR).filter((name) => name.endsWith('.md')).map((name) => SUBROUTINES + '/targeted/' + name),
];

describe('topic-fact docs', () => {
  test('the Writing brief states the excerpt-backing rule once and names topic_facts bindings', () => {
    const brief = writingBrief();
    expect(brief).toContain('topic_facts');
    expect(brief).toContain('topic_bindings');
    const matches = brief.match(new RegExp(FACT_RULE.source, 'gi'));
    expect(matches?.length ?? 0, 'quickref Writing brief restates the fact rule ' + (matches?.length ?? 0) + ' times').toBe(1);
  });

  test('no satellite prose restates the fact-source rule', () => {
    for (const rel of SCANNED_PROSE) {
      const text = read(rel);
      const brief = rel.endsWith('kit/quickref.md') ? writingBrief() : text;
      const scoped = rel.endsWith('kit/quickref.md') ? brief : text;
      const found = FACT_RULE.test(scoped);
      if (rel.endsWith('kit/quickref.md')) {
        expect(found, 'the fact rule must stay in ' + rel).toBe(true);
      } else {
        expect(found, rel + ' restates the fact rule; keep it in kit/quickref.md only').toBe(false);
      }
    }
  });

  test('repair and review instructions name the repair brief bindings', () => {
    // finding-remedy-records: per-code item resolutions live in the one
    // shared procedure file; the pin binds where the codes are named.
    for (const rel of ['write-satellite-content/subroutines/shared/repair-page-procedure.md']) {
      expect(read(rel), rel + ' must name the topic_binding_ item codes').toContain('topic_binding_');
    }
    const batch = read('write-satellite-batch/SKILL.md');
    expect(batch, 'batch SKILL repair instructions must name topic_bindings').toContain('topic_bindings');
    expect(batch, 'batch SKILL repair instructions must name the brief topic_facts').toContain('topic_facts');
    const lane = read('write-review-copy/subroutines/lanes/satellite.md');
    expect(lane, 'satellite review lane must name the brief topic_facts').toContain('topic_facts');
    expect(lane, 'satellite review lane must name the evidence topic_bindings').toContain('topic_bindings');
  });

  test('no satellite instruction states a meta_description length cap or a disclaimer count cap', () => {
    for (const rel of SCANNED_PROSE) {
      const text = read(rel);
      const found = /\b180\b/.test(text) || /at most one\b[^\n]*disclaimer|one\s+disclaimer\s+sentence/i.test(text);
      expect(found, rel + ' still states the 180-character or one-sentence limit').toBe(false);
    }
  });

  test('the writer SKILL allowlist names the publishers clause', () => {
    const skill = read('write-satellite-content/SKILL.md');
    expect(skill, 'SKILL.md allowlist must name the supplied-fact publishers clause').toContain('topic_facts');
  });
});
