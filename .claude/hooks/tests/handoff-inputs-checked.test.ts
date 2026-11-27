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
import { createHandoffValidationContext, validateHandoffSchema } from '../validation/validate-handoff-schema';
import { invalidSelectionEffectivePhases } from './harness/state-fixtures';

const CLAUDE_DIR = path.resolve(__dirname, '..', '..');
const TOKEN = ['filled', 'by', 'orchestrator'].join('-');
const VALIDATOR_FILE = '.claude/hooks/validation/validate-handoff-schema.ts';
const FIXTURE_DIR = '.claude/hooks/tests/fixtures/handoff-inputs-checked/';
const MINI_BLUEPRINT_PLAN = path.join(CLAUDE_DIR, 'workflow/orchestrator/mini-blueprint-plan.md');
const SKILL_MD = path.join(CLAUDE_DIR, 'skills/admin-mini-blueprint/SKILL.md');

function filesUnder(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(full) : [full];
  });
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

  test('every fenced yaml block in the folded planner SKILL.md holds no angle-bracket template value', () => {
    const source = fs.readFileSync(SKILL_MD, 'utf8');
    const blocks = [...source.matchAll(/```yaml\n([\s\S]*?)```/g)].map((match) => match[1]);
    expect(
      blocks.length >= 2,
      `admin-mini-blueprint/SKILL.md carries the folded phase-plan yaml examples, found ${blocks.length}`
    ).toBe(true);
    for (const block of blocks) {
      const strings = collectStrings(loadYaml(block), []);
      const offenders = strings.filter((value) => /^\s*<.*>\s*$/.test(value));
      expect(
        offenders,
        `admin-mini-blueprint/SKILL.md yaml block holds angle-bracket template values: ${JSON.stringify(offenders)}`
      ).toEqual([]);
    }
  });

  test('published phase-plan examples declare the route the dispatch validator requires', () => {
    // Regression guard for the fold-mini-blueprint-planner review finding: a
    // walk built from these examples reaches dispatch as written, and a phase
    // whose skill declares a non-empty routes map is refused without an
    // explicit route. The validator runs on the real skill registry, so the
    // document and the refusal never drift apart again.
    const RESUME_EXAMPLE = path.join(CLAUDE_DIR, 'workflow/orchestrator/resume-round-trip-example.md');
    const documents: Array<[string, string]> = [
      ['admin-mini-blueprint/SKILL.md', fs.readFileSync(SKILL_MD, 'utf8')],
      ['resume-round-trip-example.md', fs.readFileSync(RESUME_EXAMPLE, 'utf8')],
    ];
    // Direct-mode handoffs never resolve blueprint phases, but the context asks
    // for a typed result: the invalid-selection fixture is the harness shape.
    const context = createHandoffValidationContext(() => invalidSelectionEffectivePhases('unused-in-direct-mode', []));
    for (const [label, source] of documents) {
      const blocks = [...source.matchAll(/```yaml\n([\s\S]*?)```/g)].map((match) => match[1]);
      expect(blocks.length >= 1, `${label} carries phase-plan yaml examples`).toBe(true);
      for (const block of blocks) {
        const parsed = loadYaml(block) as { phases?: Array<Record<string, unknown>> } | null;
        const phases = parsed && Array.isArray(parsed.phases) ? parsed.phases : [];
        expect(phases.length >= 1, `${label} yaml block holds a phases list`).toBe(true);
        for (const phase of phases) {
          const handoff = {
            $schema: 'handoff-v1',
            id: `example-${String(phase.name)}`,
            skill: phase.skill,
            mode: 'direct',
            objective: phase.objective ?? '',
            inputs: (phase.inputs as Record<string, unknown> | undefined) ?? {},
            outputs: {},
            ...(typeof phase.route === 'string' ? { route: phase.route } : {}),
          };
          const result = validateHandoffSchema(handoff, phase.skill as string, context);
          const routeErrors = result.errors.filter((error) => error.startsWith('direct-route-required') || error.startsWith('phase-route-unknown') || error.startsWith('phase-route-required'));
          expect(
            routeErrors,
            `${label} phase ${String(phase.name)} (${String(phase.skill)}) must dispatch as written: ${routeErrors.join(' | ')}`
          ).toEqual([]);
        }
      }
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
