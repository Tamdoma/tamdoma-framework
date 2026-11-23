/**
 * handoff-inputs-checked
 *
 * Leaf proof for the handoff placeholder sweep: the planner-owned docs carry no
 * fill-by-orchestrator convention, and the placeholder token appears under
 * .claude only in the validator's own pattern and the leaf's proof fixtures.
 *
 * The needle is composed so this file never contains the literal token: the
 * criterion's sweep would otherwise flag this test's own text.
 */

import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';

const CLAUDE_DIR = path.resolve(__dirname, '..', '..');
const TOKEN = ['filled', 'by', 'orchestrator'].join('-');
const VALIDATOR_FILE = '.claude/hooks/validation/validate-handoff-schema.ts';
const FIXTURE_DIR = '.claude/hooks/tests/fixtures/handoff-inputs-checked/';
const MINI_BLUEPRINT_PLAN = path.join(CLAUDE_DIR, 'workflow/orchestrator/mini-blueprint-plan.md');
const SKILL_MD = path.join(CLAUDE_DIR, 'skills/admin-design-mini-blueprint/SKILL.md');
const QUICKREF_MD = path.join(CLAUDE_DIR, 'skills/admin-design-mini-blueprint/kit/quickref.md');

function filesUnder(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(full) : [full];
  });
}

function yamlBlockAfter(source: string, heading: string, file: string): string {
  const pattern = new RegExp(`## ${heading}[\\s\\S]*?\`\`\`yaml\\n([\\s\\S]*?)\`\`\``);
  const match = source.match(pattern);
  expect(
    match !== null,
    `${file} must contain a "## ${heading}" section followed by a fenced yaml block`
  ).toBe(true);
  return match![1];
}

function collectStrings(value: unknown, bucket: string[]): string[] {
  if (typeof value === 'string') {
    bucket.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, bucket);
  } else if (value !== null && typeof value === 'object') {
    for (const nested of Object.values(value as Record<string, unknown>)) {
      collectStrings(nested, bucket);
    }
  }
  return bucket;
}

describe('handoff-inputs-checked docs', () => {
  test('Verify-Phase Handoffs names the phase_handoff_path rule for test-audit-design-impeccable', () => {
    const source = fs.readFileSync(MINI_BLUEPRINT_PLAN, 'utf8');
    const section = source.match(/## Verify-Phase Handoffs([\s\S]*?)(?=\n## |\s*$)/);
    expect(section !== null, 'mini-blueprint-plan.md needs a Verify-Phase Handoffs section').toBe(true);
    const auditRule = section![0].match(/For `test-audit-design-impeccable`, set:([\s\S]*?)(?=\nFor `|\nIf a plan asks|$)/);
    expect(
      auditRule !== null,
      'Verify-Phase Handoffs must carry a `For test-audit-design-impeccable, set:` block'
    ).toBe(true);
    expect(
      auditRule![1].includes('inputs.phase_handoff_path'),
      `The test-audit-design-impeccable rule itself must set inputs.phase_handoff_path; block: ${auditRule![0]}`
    ).toBe(true);
  });

  test('planner phase-plan YAML blocks hold no angle-bracket template value', () => {
    const blocks: Array<{ file: string; block: string }> = [
      { file: SKILL_MD, block: yamlBlockAfter(fs.readFileSync(SKILL_MD, 'utf8'), 'Phase Plan Shape', 'SKILL.md') },
      { file: SKILL_MD, block: yamlBlockAfter(fs.readFileSync(SKILL_MD, 'utf8'), 'Design Request Walk', 'SKILL.md') },
      { file: QUICKREF_MD, block: yamlBlockAfter(fs.readFileSync(QUICKREF_MD, 'utf8'), 'Phase Plan', 'quickref.md') }
    ];
    for (const { file, block } of blocks) {
      const strings = collectStrings(loadYaml(block), []);
      const offenders = strings.filter((value) => /^\s*<.*>\s*$/.test(value));
      expect(
        offenders,
        `${file} yaml block holds angle-bracket template values: ${JSON.stringify(offenders)}`
      ).toEqual([]);
    }
  });

  test('no .claude file holds the token outside the validator and proof fixtures', () => {
    const allowed = new Set([VALIDATOR_FILE]);
    const offenders = filesUnder(CLAUDE_DIR).filter((file) => {
      const relative = path.relative(path.join(CLAUDE_DIR, '..'), file).split(path.sep).join('/');
      if (allowed.has(relative) || relative.startsWith(FIXTURE_DIR)) {
        return false;
      }
      return fs.readFileSync(file, 'utf8').includes(TOKEN);
    });
    expect(
      offenders.map((file) => path.relative(path.join(CLAUDE_DIR, '..'), file)),
      `files holding the token outside the allowed set: ${JSON.stringify(offenders)}`
    ).toEqual([]);
  });
});
