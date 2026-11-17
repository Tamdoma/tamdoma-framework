/**
 * authoring-quotas.test.ts — quota-vocabulary absence scan for the
 * authoring-quotas leaf, criterion 1: no skill or agent authoring text,
 * template, schema description or audit rule may state a minimum number of
 * checks, verification items or description words, and
 * INSUFFICIENT_VERIFICATION no longer exists. The skill.schema.yaml
 * min_length: 200 character bound stays (literal contract) and is pinned
 * positively here; instruction semantics and the named-source authoring line
 * (criterion 2) are proven by review, not by wording tests.
 *
 * Forbidden literals are built from fragments so this file never matches its
 * own patterns (learnings 2026-09-27 grep-absence self-match).
 */

import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const read = (rel: string): string => fs.readFileSync(path.join(sourceRoot, rel), 'utf8');

const SCANNED_FILES: readonly string[] = [
  '.claude/skills/meta-create-skill/SKILL.md',
  '.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md',
  '.claude/skills/meta-create-skill/subroutines/semantic/description-generation.md',
  '.claude/skills/meta-create-skill/libraries/skill-quickref.md',
  '.claude/skills/meta-create-skill/libraries/semantic-description-guide.md',
  '.claude/skills/meta-create-skill/kit/skill-template.md',
  '.claude/skills/meta-create-skill/kit/partitioned-skill-template.md',
  '.claude/skills/_template/SKILL.md',
  '.claude/skills/meta-update-skill-subroutines/SKILL.md',
  '.claude/skills/meta-update-skill-subroutines/subroutines/spec/validate-schema.md',
  '.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md',
  '.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml',
  '.claude/skills/meta-update-skill-subroutines/kit/quickref.md',
  '.claude/skills/test-audit-deliverable/libraries/rules/meta.md',
  '.claude/schemas/skill.schema.yaml',
  '.claude/schemas/agent.schema.yaml',
  '.claude/agents/_template/agent.md',
  '.claude/docs/creating-components.md',
  '.claude/docs/llm-context.md',
  '.claude/guides/creating-agents.md',
];

const HALT_CODE = 'INSUFFICIENT' + '_' + 'VERIFICATION';
const plusJoin = '\\' + '+'; // literal '+' inside regex fragments

const FORBIDDEN: ReadonlyArray<{ label: string; pattern: RegExp }> = [
  { label: 'INSUFFICIENT_VERIFICATION halt', pattern: new RegExp(HALT_CODE) },
  // a stated word bound on descriptions: "40-80 words", "40–80 words", "(40-80 words)", "under 30 words", "over 80 words".
  // "within 5-7 words" (token proximity) is a distance rule, not a bound, so ranges below 10 are excluded.
  { label: 'description word bound', pattern: /\b[1-9]\d+\s*[-–—]\s*\d+\s*words?\b/i },
  { label: 'description word bound', pattern: /\b(?:under|over|fewer than|at least|no more than|maximum of|minimum of)\s+\d+\s*words?\b/i },
  // a stated minimum count of checks / verification items. Bare "items" is only
  // pinned in N+ form (checklist quotas); "at least N items" belongs to other
  // contracts (procedure_steps) and is not a check count.
  { label: 'check-count quota', pattern: new RegExp('\\b\\d+' + plusJoin + '\\s*(?:binary\\s+|domain-specific\\s+)?(?:checks?|items?|verification items?)\\b', 'i') },
  { label: 'check-count quota', pattern: /\b(?:at\s+least|minimum(?:\s+of)?|must\s+have|has|require[sd]?)\s+\d+\s*(?:binary\s+|domain-specific\s+|\(yes\/no\)\s+)*(?:checks?|verification items?)\b/i },
];

describe('criterion 1: authoring text carries no count quotas', () => {
  for (const rel of SCANNED_FILES) {
    test(`${rel} is quota-free`, () => {
      const text = read(rel);
      for (const { label, pattern } of FORBIDDEN) {
        expect(
          pattern.test(text),
          `${rel} still carries a ${label} matching ${pattern.source}`
        ).toBe(false);
      }
    });
  }

  test('skill.schema.yaml keeps the 200-character description bound', () => {
    const schema = read('.claude/schemas/skill.schema.yaml');
    expect(schema, 'skill.schema.yaml min_length bound removed').toContain('min_length: 200');
  });
});
