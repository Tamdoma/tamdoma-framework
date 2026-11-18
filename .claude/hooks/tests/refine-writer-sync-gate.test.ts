import { cpSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { afterAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { blueprintPhaseIndex } from './harness/state-fixtures';
import type { EnforcementContext, NormalizedInvocation } from '../types';

const sourceRoot = resolve(__dirname, '../../..');
const nodeModulesRoot = dirname(dirname(require.resolve('js-yaml/package.json')));
const project = createTempProjectRoot('refine-writer-sync-gate-');
const tempRoot = project.root;
cpSync(join(sourceRoot, '.claude', 'workspaces', 'landing-pages'), join(tempRoot, '.claude', 'workspaces', 'landing-pages'), { recursive: true });
symlinkSync(nodeModulesRoot, join(tempRoot, 'node_modules'), 'junction');

const checkpointGateRule = require('../infrastructure/enforcement/rules/checkpoint-gate').default as typeof import('../infrastructure/enforcement/rules/checkpoint-gate').default;
const { setCheckpointGate } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');

function writeLandingState(): void {
  const workspaceState = join(tempRoot, '.spec', 'workspaces', 'landing-pages', 'orchestrator', 'state.md');
  mkdirSync(dirname(workspaceState), { recursive: true });
  writeFileSync(join(tempRoot, '.spec', 'config.md'), '---\nmode: blueprint\n---\n', 'utf8');
  writeFileSync(join(tempRoot, '.spec', 'orchestrator', 'state.md'), '---\nworkspace: landing-pages\n---\n\n# Root State\n', 'utf8');
  writeFileSync(workspaceState, `---\nmode: blueprint\nblueprint: advertising-landing-page\nphase: mockups-refine\ncurrent_phase_index: ${blueprintPhaseIndex('advertising-landing-page', 'mockups-refine')}\nphase_entered_at: 1750000000000\nactive_skill:\n---\n\n# State\n`, 'utf8');
  require('../infrastructure/paths').resetWorkspaceCache();
}

async function spawn(handoff: Record<string, unknown>): Promise<string[]> {
  const invocation: NormalizedInvocation = {
    tool: 'Skill',
    skillName: typeof handoff.skill === 'string' ? handoff.skill : null,
    skillNameFromText: null,
    subagentType: null,
    taskPrompt: null,
    handoffPath: null,
    handoff: { id: 'sync-gate-test', skill: '', inputs: {}, outputs: { log_path: 'test.log' }, ...handoff },
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    command: null,
    raw: {},
  };
  const ctx: EnforcementContext = { phase: 'pre', sessionId: null };
  const result = await checkpointGateRule.run(invocation, ctx);
  return (result?.blocks ?? []).map((block) => block.code);
}

beforeEach(() => {
  mkdirSync(join(tempRoot, '.spec', 'orchestrator'), { recursive: true });
  writeLandingState();
  setCheckpointGate({ blueprint: 'advertising-landing-page', phase: 'mockups-refine', phaseIndex: blueprintPhaseIndex('advertising-landing-page', 'mockups-refine'), skill: 'design-create-mockup' });
});

afterAll(() => {
  require('../infrastructure/paths').resetWorkspaceCache();
  project.cleanup();
});

test('landing writer sync dispatch is admitted while the mockups-refine gate is pending', async () => {
  expect(await spawn({
    blueprint: 'advertising-landing-page',
    skill: 'write-draft-landing-copy',
    mode: 'direct',
    phase: 'copy-execution',
    route: 'apply-change',
    inputs: {
      landing_copy_path: '/.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/example/landing-page.md',
      applied_annotations_path: '/.spec/workspaces/landing-pages/deliverables/design/mockups/example/_applied-annotations.json'
    }
  })).toEqual([]);
});

test('a later phase stays blocked by the same pending gate', async () => {
  expect(await spawn({ blueprint: 'advertising-landing-page', skill: 'design-create-components', phase: 'design-components' })).toContain('checkpoint-gate');
});
