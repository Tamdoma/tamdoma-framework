/**
 * handoff-inputs-checked
 *
 * The published phase-plan examples dispatch as written: every phase in the
 * admin-mini-blueprint SKILL.md and resume round-trip yaml blocks passes the
 * real handoff validator's route checks.
 */

import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';
import { createHandoffValidationContext, validateHandoffSchema } from '../validation/validate-handoff-schema';
import { invalidSelectionEffectivePhases } from './harness/state-fixtures';

const CLAUDE_DIR = path.resolve(__dirname, '..', '..');
const SKILL_MD = path.join(CLAUDE_DIR, 'skills/admin-mini-blueprint/SKILL.md');

describe('handoff-inputs-checked docs', () => {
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
});
