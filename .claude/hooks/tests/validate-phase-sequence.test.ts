/**
 * Owner file for validation/validate-phase-sequence.ts.
 *
 * Case folded from effective-phases.test.ts (1) — plan D3, brief-3.
 * The case asserts four modules; it lands here because the primary
 * assertion is the validatePhaseSequence block (recorded in the
 * brief-3 mapping).
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';

const sourceRoot = path.resolve(__dirname, '../../..');
let project: TempProjectRoot;
let tempRoot: string;
let ROOT_STATE_PATH: string;
let WORKSPACE_STATE_PATH: string;
let invalidatePhaseSkillCache: typeof import('../infrastructure/phase-actor').invalidatePhaseSkillCache;
let draft: typeof import('../infrastructure/handoff-resolver').draft;
let validateHandoffSchema: typeof import('../validation/validate-handoff-schema').validateHandoffSchema;
let validateParallelExecution: typeof import('../validation/validate-parallel-execution').validateParallelExecution;
let validatePhaseSequence: typeof import('../validation/validate-phase-sequence').validatePhaseSequence;
let ensureSpecExists: () => { created: boolean; warning?: string };
let hookStateInvalidateCache: () => void;
let skillRegistryInvalidateCache: () => void;
let resetWorkspaceCache: () => void;

function resetCaches(): void {
  resetWorkspaceCache();
  invalidatePhaseSkillCache();
}

function activateFixtureState(phase: string, phaseIndex: number, selectedExtensionIds: string[]): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(ROOT_STATE_PATH, `---
workspace: global
---
`, 'utf8');
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, `---
mode: blueprint
blueprint: global/fixture-extension-proof
phase: ${phase}
current_phase_index: ${phaseIndex}
selected_extension_ids: [${selectedExtensionIds.join(', ')}]
---
`, 'utf8');
  resetCaches();
}

beforeAll(() => {
  project = createTempProjectRoot('validate-phase-sequence-');
  tempRoot = project.root;
  for (const subtree of [
    ['workspaces', 'global'],
    ['extensions'],
    ['schemas'],
    ['skills'],
    ['workflow']
  ]) {
    fs.cpSync(
      path.join(sourceRoot, '.claude', ...subtree),
      path.join(tempRoot, '.claude', ...subtree),
      { recursive: true }
    );
  }
  ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'global', 'orchestrator', 'state.md');
  invalidatePhaseSkillCache = (require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor')).invalidatePhaseSkillCache;
  draft = (require('../infrastructure/handoff-resolver') as typeof import('../infrastructure/handoff-resolver')).draft;
  validateHandoffSchema = (require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema')).validateHandoffSchema;
  validateParallelExecution = (require('../validation/validate-parallel-execution') as typeof import('../validation/validate-parallel-execution')).validateParallelExecution;
  validatePhaseSequence = (require('../validation/validate-phase-sequence') as typeof import('../validation/validate-phase-sequence')).validatePhaseSequence;
  ensureSpecExists = (require('../infrastructure/ensure-spec-exists') as typeof import('../infrastructure/ensure-spec-exists')).ensureSpecExists;
  hookStateInvalidateCache = (require('../infrastructure/hook-state') as { invalidateCache: () => void }).invalidateCache;
  skillRegistryInvalidateCache = (require('../infrastructure/skill-registry') as { invalidateCache: () => void }).invalidateCache;
  resetWorkspaceCache = (require('../infrastructure/paths') as typeof import('../infrastructure/paths')).resetWorkspaceCache;
});

test('invalid selection blocks phase validation, handoff validation, drafting, and parallel inference', () => {
  activateFixtureState('fixture-setup', 0, ['not-offered']);
  const phaseResult = validatePhaseSequence({ skillName: 'manual', phaseName: 'fixture-setup' });
  expect(!phaseResult.allowed && phaseResult.message.includes('Invalid extension selection'), 'phase validator must block invalid selection').toBe(true);

  const handoffResult = validateHandoffSchema({
    $schema: 'handoff-v1',
    skill: 'test-verify',
    mode: 'blueprint',
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-setup',
    inputs: {},
    outputs: { log_path: '.spec/testing/logs/test-verify/fixture-setup.md' },
    user_confirmation: { proceed: true }
  }, 'test-verify');
  expect(handoffResult.errors.some((error) => error.includes('handoff-invalid: Invalid extension selection')), 'handoff validator must block invalid selection').toBe(true);

  let draftError = '';
  try {
    draft({
      skillName: 'test-verify',
      mode: 'blueprint',
      blueprint: 'global/fixture-extension-proof',
      phase: 'fixture-setup',
      manifest: null,
      fileExists: () => true,
      loadInvariants: () => []
    });
  } catch (error) {
    draftError = (error as Error).message;
  }
  expect(draftError.includes('Invalid extension selection'), `handoff drafting must stop: ${draftError}`).toBe(true);

  const parallelResult = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/design-create-components/SKILL.md',
    skillName: 'design-create-components',
    workItems: ['fixture'],
    handoffInputs: {},
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-setup'
  });
  expect(!parallelResult.allowed && parallelResult.message?.includes('extension-selection-invalid') === true, 'parallel inference must block invalid selection').toBe(true);
});

describe('workspace-state-scoping', () => {
  function invalidateCaches(): void {
    resetWorkspaceCache();
    hookStateInvalidateCache();
    invalidatePhaseSkillCache();
    skillRegistryInvalidateCache();
  }

  function resetRepo(): void {
    for (const entry of ['.spec', 'website', '.claude']) {
      fs.rmSync(path.join(tempRoot, entry), { recursive: true, force: true });
    }

    fs.mkdirSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'orchestrator'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'patches'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'workflow', 'templates'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'workspaces'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'workspaces', 'global', 'blueprints'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'workspaces', 'website', 'blueprints'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'skills', 'write-content'), { recursive: true });

    fs.writeFileSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'config.md'), `---
mode: direct
---

# Config
`, 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'orchestrator', 'state.md'), `---
last_updated: null
workspace:
---

# Project State
`, 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'workflow', 'templates', 'workspace-state-template.md'), `---
mode: direct
workspace: null
phase: null
active_agent: null
blocked: false
last_updated: null
---

# Workspace State
`, 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'patches', '.gitkeep'), '', 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'workspaces', 'website', 'manifest.yaml'), `name: website
scope: named
default_artifact_root: website/
default_planning_root: .spec/workspaces/website/
`, 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'workspaces', 'global', 'manifest.yaml'), `name: global
scope: global
default_artifact_root: null
default_planning_root: .spec/workspaces/global/
`, 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'workspaces', 'website', 'blueprints', 'mini-workspace.md'), `---
workspace_package: website
workspace_scope: named
artifact_root: website/
planning_root: .spec/workspaces/website/
phases:
  - name: content-writing-prep
    skill: write-content
    checkpoint: false
  - name: approval
    skill: manual
    checkpoint: true
    actor: user
---

# Mini Workspace Blueprint
`, 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'skills', 'write-content', 'SKILL.md'), `---
name: write-content
---

# Skill
`, 'utf8');

    invalidateCaches();
  }

  function writeRootState(frontmatter: string): void {
    const target = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Root State\n`, 'utf8');
    invalidateCaches();
  }

  function writeWorkspaceState(frontmatter: string, workspace = 'website'): void {
    const target = path.join(tempRoot, '.spec', 'workspaces', workspace, 'orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Workspace State\n`, 'utf8');
    invalidateCaches();
  }

  beforeEach(() => {
    resetRepo();
  });

  test('phase-sequence validator reads workspace-package blueprint instead of the root sentinel', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    writeWorkspaceState(`mode: blueprint
blueprint: mini-workspace
phase: content-writing-prep
current_phase_index: 0
active_skill: write-content
blocked: false`);

    const result = validatePhaseSequence({ phaseName: 'approval' });
    expect(result.allowed, 'workspace validator should block skipped phases').toBe(false);
    expect(result.message, 'block message should mention the skipped phase').toContain('Skipped');
  });
});

afterAll(() => {
  resetCaches();
  project.cleanup();
});
