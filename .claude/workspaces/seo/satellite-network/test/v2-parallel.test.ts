/**
 * v2-parallel.test.ts (blueprint-route brief 2, criterion 3 / plan C8)
 *
 * A 10-site / 12-page fixture dispatch of every satellite-network-v2 phase
 * through the real parallel-execution validator raises no parallel-required
 * block, and the test adds no parallel_execution state: the workspace state
 * frontmatter written here carries none (asserted), so the block could only
 * be bypassed by the handoff lane itself.
 *
 * Control: the same validator still blocks a real parallelizable skill
 * (write-content) when an in-lane spawn of >= parallel_mandatory_min_items
 * items omits parallel markers and state, proving the check is live.
 *
 * Hermetic: state under a per-file TAMDOMA_TEST_SPEC_ROOT; repo read-only.
 */

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { extractFrontmatter, isFrontmatterError } from '../../../../hooks/infrastructure/frontmatter-utils';
import { rootSpecDir, setTestSpecRoot } from '../../../../hooks/infrastructure/paths';
import { resolvePhaseActor, type ParsedPhase } from '../../../../hooks/infrastructure/phase-actor';
import { validateParallelExecution } from '../../../../hooks/validation/validate-parallel-execution';
import { writeActiveWorkspaceState } from '../../../../hooks/tests/harness/state-fixtures';

const REPO = join(import.meta.dir, '..', '..', '..', '..', '..');
const BLUEPRINT = 'satellite-network-v2';
const NETWORK_ID = 'v2par-2026-q2';
const SITE_COUNT = 10;
const PAGES_PER_SITE = 12;

let specRoot = '';
let restoreSpecRoot: (() => void) | undefined;

function spec(): string {
  return rootSpecDir();
}

function wsStatePath(): string {
  return join(spec(), 'workspaces', 'seo', 'orchestrator', 'state.md');
}

function v2Phases(): ParsedPhase[] {
  const content = readFileSync(join(REPO, '.claude', 'workspaces', 'seo', 'blueprints', BLUEPRINT + '.md'), 'utf8');
  const frontmatter = extractFrontmatter(content);
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    throw new Error('v2 manifest frontmatter unreadable');
  }
  return (frontmatter.phases as Array<Record<string, unknown>>).map((phase) => ({
    name: String(phase.name),
    skill: String(phase.skill),
    checkpoint: phase.checkpoint === true,
    actor: typeof phase.actor === 'string' ? phase.actor as ParsedPhase['actor'] : null,
    scope: typeof phase.scope === 'string' ? phase.scope : null,
    parallelizable: phase.parallelizable === true,
    parallel_with: null,
    route: typeof phase.route === 'string' ? phase.route : undefined,
    repairs_with: typeof phase.repairs_with === 'string' ? phase.repairs_with : undefined
  }));
}

function writePhaseState(phase: ParsedPhase, index: number): void {
  writeFileSync(
    wsStatePath(),
    '---\nmode: blueprint\nblueprint: ' + BLUEPRINT + '\nblueprint_version: "2.0.0"\n' +
    'workflow_state: phase_active\nphase: ' + phase.name + '\ncurrent_phase_index: ' + index + '\n' +
    'phase_entered_at: 1\nblueprint_bindings:\n  network_id: "' + NETWORK_ID + '"\n' +
    'selected_extension_ids: []\n---\n\n# state\n',
    'utf8'
  );
}

function skillPath(skill: string): string {
  return join(REPO, '.claude', 'skills', skill, 'SKILL.md');
}

// Dispatch params the way the v2 route emits them: batch phases carry the
// manifest's unit ids in work.items; every other phase carries the network.
function dispatchParams(phase: ParsedPhase, unitIds: string[]): {
  taskContent: string;
  fullSkillPath: string;
  skillName: string;
  workItems: string[];
  handoffInputs: Record<string, unknown>;
} {
  return {
    taskContent: 'Dispatch ' + phase.skill + ' for ' + phase.name + ' of ' + BLUEPRINT,
    fullSkillPath: skillPath(phase.skill),
    skillName: phase.skill,
    workItems: phase.parallelizable ? unitIds : [NETWORK_ID],
    handoffInputs: {
      network_id: NETWORK_ID,
      manifest_path: '.spec/workspaces/seo/satellite-network/' + NETWORK_ID + '/manifest.yaml'
    }
  };
}

beforeAll(() => {
  specRoot = mkdtempSync(join(tmpdir(), 'v2-parallel-spec-'));
  restoreSpecRoot = setTestSpecRoot(specRoot);
  writeActiveWorkspaceState(join(spec(), 'orchestrator', 'state.md'), 'seo');
  mkdirSync(join(spec(), 'workspaces', 'seo', 'orchestrator'), { recursive: true });
  writeFileSync(join(spec(), 'orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: false\n', 'utf8');
});

afterAll(() => {
  restoreSpecRoot?.();
  rmSync(specRoot, { recursive: true, force: true });
});

describe('v2 dispatch parallel enforcement', () => {
  test('every v2 phase dispatches with no parallel-required block and no parallel_execution state', () => {
    const phases = v2Phases();
    // The URL indexing pair follows network-deploy in order (property, not a fixed phase count).
    const deployIdx = phases.findIndex((phase) => phase.name === 'network-deploy');
    const quoteIdx = phases.findIndex((phase) => phase.name === 'url-indexing-quote');
    const submitIdx = phases.findIndex((phase) => phase.name === 'url-indexing');
    expect(quoteIdx).toBe(deployIdx + 1);
    expect(submitIdx).toBe(quoteIdx + 1);
    const unitIds = Array.from(
      { length: SITE_COUNT * PAGES_PER_SITE },
      (_, i) => 'site-' + Math.floor(i / PAGES_PER_SITE + 1) + '-page-' + (i % PAGES_PER_SITE + 1)
    );

    const blocks: string[] = [];
    let userPhases = 0;
    phases.forEach((phase, index) => {
      writePhaseState(phase, index);
      // The hand-written parallel_execution state C8 forbids: assert absent.
      expect(readFileSync(wsStatePath(), 'utf8')).not.toContain('parallel_execution');

      if (resolvePhaseActor(phase) === 'user') {
        userPhases += 1;
        return;
      }
      const result = validateParallelExecution(dispatchParams(phase, unitIds));
      if (!result.allowed && /parallel-required|PARALLEL_EXECUTION_MANDATE_VIOLATION/.test(result.message ?? '')) {
        blocks.push(phase.name + ': ' + result.message);
      } else if (!result.allowed) {
        blocks.push(phase.name + ': unexpected block: ' + result.message);
      }
    });

    expect(userPhases).toBe(1); // network-human-gate, checkpoint: true
    expect(blocks).toEqual([]);
  });

  test('control: validator still blocks a real parallelizable skill over the item threshold without parallel state', () => {
    const phases = v2Phases();
    const index = phases.findIndex((phase) => phase.name === 'content-writing');
    writePhaseState(phases[index], index);

    const result = validateParallelExecution({
      taskContent: 'write 12 pages',
      fullSkillPath: skillPath('write-content'),
      skillName: 'write-content',
      workItems: Array.from({ length: 12 }, (_, i) => 'page-' + (i + 1)),
      handoffSubroutines: ['units/write-page'],
      handoffInputs: { unit_spec_path: '.spec/x/unit.yaml' },
      blueprint: BLUEPRINT,
      phase: 'content-writing'
    });
    expect(result.allowed).toBe(false);
    expect(result.message ?? '').toContain('parallel-required');
  });
});
