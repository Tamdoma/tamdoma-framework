/**
 * Owner file for infrastructure/hook-state.ts.
 *
 * Cases folded from effective-phases.test.ts (1),
 * workspace-pathing-migration.test.ts (1), and
 * workspace-state-scoping.test.ts (4) — plan D3, brief-3.
 * Single temp root: repoRoot()/claudeDir() cache on first call, so all
 * describes share one CLAUDE_PROJECT_DIR; each describe writes the
 * fixtures its input file provided.
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawn, spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { rootSpecDir } from '../infrastructure/paths';
import { resetHookState } from './harness/index';
import { blueprintPhaseAfter, blueprintPhaseIndex } from './harness/state-fixtures';
import { invalidateCache as invalidateHookStateCache } from '../infrastructure/hook-state';
import type { CheckpointGateState } from '../infrastructure/hook-state-core';
import type { StampedCheckpointGate } from '../infrastructure/hook-state';

const sourceRoot = path.resolve(__dirname, '../../..');
let project: TempProjectRoot;
let tempRoot: string;
let pathsModule: { resetWorkspaceCache: () => void };
let hookStateModule: {
  writeHookState: (state: Record<string, unknown>) => void;
  readHookState: () => Record<string, unknown>;
  advancePhase: () => { advanced: boolean; from: string; to: string } | null;
  invalidateCache: () => void;
  setParallelOverride: (type: string) => unknown;
  setCheckpointGate: (gate: { blueprint: string; phase: string; phaseIndex: number; skill: string }) => void;
  resolveCheckpointGate: typeof import('../infrastructure/hook-state').resolveCheckpointGate;
  getCheckpointGate: () => CheckpointGateState | null;
};
let phaseActorModule: {
  getActivePhaseSkill: () => { status: string; value?: { skill: string; phase: string } | null };
  getCurrentPhaseActor: () => { status: string; value?: { actor: string; phase: string } | null };
  invalidatePhaseSkillCache: () => void;
  parseWorkspaceStateSnapshot: typeof import('../infrastructure/phase-actor').parseWorkspaceStateSnapshot;
};
let skillRegistryModule: { invalidateCache: () => void };
let ensureSpecExists: () => { created: boolean; warning?: string };

const PROMPT_HOOK = path.join(sourceRoot, '.claude', 'hooks', 'userprompt', 'userprompt-controls.ts');

function runPrompt(prompt: string): void {
  const reply = spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: 'session-hook-state', prompt }),
    env: { ...process.env },
    cwd: tempRoot,
    encoding: 'utf8',
    timeout: 30000
  });
  if (reply.status !== 0) {
    throw new Error('prompt hook failed: ' + String(reply.stderr));
  }
}

function stampedGateProof(gate?: CheckpointGateState | null): { kind: 'stamp'; stampedGate: StampedCheckpointGate } {
  invalidateHookStateCache();
  const stampedGate = gate ?? hookStateModule.getCheckpointGate();
  if (stampedGate?.prompt_stamp === undefined) {
    throw new Error('checkpoint gate has no prompt stamp: ' + JSON.stringify(stampedGate));
  }
  return { kind: 'stamp', stampedGate: stampedGate as StampedCheckpointGate };
}

const RECORDED_INTENT_PROOF = { kind: 'recorded_intent', recordedAt: '2026-05-11T00:00:00.000Z' } as const;

beforeAll(() => {
  project = createTempProjectRoot('hook-state-');
  tempRoot = project.root;
  pathsModule = require('../infrastructure/paths') as typeof pathsModule;
  hookStateModule = require('../infrastructure/hook-state') as typeof hookStateModule;
  phaseActorModule = require('../infrastructure/phase-actor') as typeof phaseActorModule;
  skillRegistryModule = require('../infrastructure/skill-registry') as typeof skillRegistryModule;
  ensureSpecExists = (require('../infrastructure/ensure-spec-exists') as typeof import('../infrastructure/ensure-spec-exists')).ensureSpecExists;
});


describe('phase-advancement', () => {
/**
 * Phase Advancement Regression Tests
 *
 * Covers deterministic frontmatter advancement paths:
 * - advancePhase for non-checkpoint phases
 * - resolveCheckpointGate('approve') advancing checkpoint phases
 * - final phase transition to completed
 * - idempotency guard on phase/index mismatch
 */

let ROOT_STATE_PATH = '';
let HOOK_STATE_PATH = '';
let HOOK_STATE_LOCK = '';
let WORKSPACE_STATE_PATH = '';

beforeAll(() => {
  for (const subtree of [
    ['workspaces', 'website'],
    ['extensions'],
    ['schemas']
  ]) {
    fs.cpSync(
      path.join(sourceRoot, '.claude', ...subtree),
      path.join(tempRoot, '.claude', ...subtree),
      { recursive: true }
    );
  }
  ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  HOOK_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', '.hook-state.json');
  HOOK_STATE_LOCK = HOOK_STATE_PATH + '.lock';
  WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');
});

let hookState: typeof import('../infrastructure/hook-state');
const phaseActor = (): typeof import('../infrastructure/phase-actor') => require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const phaseIndex = (name: string): number => phaseActor().parseBlueprintPhases('local-business-website')!.findIndex((phase) => phase?.name === name);
const journeyPhaseIndex = (name: string): number => {
  const { parseEffectivePhases, parseWorkspaceStateSnapshot } = phaseActor();
  const resolution = parseEffectivePhases(parseWorkspaceStateSnapshot('---\nmode: blueprint\nblueprint: local-business-website\nselected_extension_ids: [journey-strategy-buildout]\n---\n', WORKSPACE_STATE_PATH)!);
  if (resolution.status !== 'resolved') throw new Error(`journey-strategy-buildout phases did not resolve: ${JSON.stringify(resolution)}`);
  return resolution.phases.findIndex((phase) => phase.name === name);
};

const JOURNEY_STRATEGY_BUILDOUT_PHASE_COUNT = 2;

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function loadModule(): void {
  delete require.cache[require.resolve('../infrastructure/hook-state')];
  hookState = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
}

function cleanupFixture(): void {
  resetWorkspaceCache();
}

function clearFiles(): void {
  if (fs.existsSync(HOOK_STATE_PATH)) {
    fs.unlinkSync(HOOK_STATE_PATH);
  }
  if (fs.existsSync(HOOK_STATE_LOCK)) {
    fs.unlinkSync(HOOK_STATE_LOCK);
  }
  if (fs.existsSync(ROOT_STATE_PATH)) {
    fs.unlinkSync(ROOT_STATE_PATH);
  }
  if (fs.existsSync(WORKSPACE_STATE_PATH)) {
    fs.unlinkSync(WORKSPACE_STATE_PATH);
  }
  resetWorkspaceCache();
}

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(
    ROOT_STATE_PATH,
    `---
mode: direct
workspace: website
---

# Root State
`,
    'utf8'
  );
  resetWorkspaceCache();
}

function writeWorkspaceStateMd(frontmatter: string): void {
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(
    WORKSPACE_STATE_PATH,
    `---\n${frontmatter}\n---\n\n# Workspace State\n`,
    'utf8'
  );
  resetWorkspaceCache();
}

function readFrontmatter(targetPath: string = WORKSPACE_STATE_PATH): string {
  const content = fs.readFileSync(targetPath, 'utf8');
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) {
    throw new Error('Frontmatter not found in state.md');
  }
  return match[1];
}

function getIntField(frontmatter: string, key: string): number {
  const match = frontmatter.match(new RegExp(`${key}:\\s*(\\d+)`));
  if (!match) {
    throw new Error(`Missing numeric field: ${key}`);
  }
  return parseInt(match[1], 10);
}

function getStringField(frontmatter: string, key: string): string {
  const match = frontmatter.match(new RegExp(`^${key}:[ \\t]*([^\\r\\n]*)$`, 'm'));
  if (!match) {
    throw new Error(`Missing field: ${key}`);
  }
  return match[1].trim();
}

function assertNull(actual: unknown, msg: string): void {
  if (actual !== null) {
    throw new Error(`${msg}: expected null, got ${JSON.stringify(actual)}`);
  }
}

beforeEach(() => {
  clearFiles();
  activateWebsiteWorkspace();
  loadModule();
});

test('advancePhase moves non-checkpoint phase forward', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: seo-planning
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'seo-planning')}
phase_entered_at: 1750000000000
active_skill: test-audit-technical-seo
blocked: false`);
    fs.appendFileSync(WORKSPACE_STATE_PATH, '\n## Notes\n\nKeep this body.\n', 'utf8');

    const result = hookState.advancePhase();
    expect(result.status, 'advancePhase should advance').toBe('advanced');
    if (result.status !== 'advanced') throw new Error('advancePhase should advance');
    expect(result.from, 'from phase').toBe('seo-planning');
    expect(result.to, 'to phase').toBe(blueprintPhaseAfter('local-business-website', 'seo-planning'));

    const fm = readFrontmatter();
    expect(getIntField(fm, 'current_phase_index'), 'current_phase_index').toBe(blueprintPhaseIndex('local-business-website', 'seo-planning') + 1);
    expect(getStringField(fm, 'phase'), 'phase').toBe(blueprintPhaseAfter('local-business-website', 'seo-planning'));
    expect(getStringField(fm, 'active_skill'), 'active_skill should be cleared').toBe('');
    expect(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8').endsWith('\n## Notes\n\nKeep this body.\n'), 'state body should be preserved exactly').toBe(true);
  });

  test('advancePhase with empty active_skill leaves the following frontmatter lines intact across two advances', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: seo-planning
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'seo-planning')}
active_skill:
phase_entered_at: 1750000000000
blueprint_bindings: {}
blocked: false`);

    const first = hookState.advancePhase();
    expect(first.status, 'first advancePhase should advance').toBe('advanced');
    if (first.status !== 'advanced') throw new Error('first advancePhase should advance');
    expect(first.to, 'first to phase').toBe(blueprintPhaseAfter('local-business-website', 'seo-planning'));

    let fm = readFrontmatter();
    expect(getStringField(fm, 'active_skill'), 'first advance: active_skill should stay empty').toBe('');
    expect(getIntField(fm, 'phase_entered_at'), 'first advance: phase_entered_at should hold a number').toBeGreaterThan(0);
    expect(getStringField(fm, 'blueprint_bindings'), 'first advance: blueprint_bindings should be intact').toBe('{}');

    const second = hookState.advancePhase();
    expect(second.status, 'second advancePhase should advance').toBe('advanced');
    if (second.status !== 'advanced') throw new Error('second advancePhase should advance');
    expect(second.to, 'second to phase').toBe(blueprintPhaseAfter('local-business-website', blueprintPhaseAfter('local-business-website', 'seo-planning')));

    fm = readFrontmatter();
    expect(getStringField(fm, 'active_skill'), 'second advance: active_skill should stay empty').toBe('');
    expect(getIntField(fm, 'phase_entered_at'), 'second advance: phase_entered_at should hold a number').toBeGreaterThan(0);
    expect(getStringField(fm, 'blueprint_bindings'), 'second advance: blueprint_bindings should be intact').toBe('{}');
    expect(getIntField(fm, 'current_phase_index'), 'current_phase_index').toBe(blueprintPhaseIndex('local-business-website', 'seo-planning') + 2);
  });

  test('advancePhase updates workspace-scoped execution state when root sentinel activates a workspace', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: seo-planning
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'seo-planning')}
phase_entered_at: 1750000000000
active_skill: test-audit-technical-seo
blocked: false`);

    const result = hookState.advancePhase();
    expect(result.status, 'advancePhase should advance').toBe('advanced');
    if (result.status !== 'advanced') throw new Error('advancePhase should advance');
    expect(result.from, 'workspace from phase').toBe('seo-planning');
    expect(result.to, 'workspace to phase').toBe(blueprintPhaseAfter('local-business-website', 'seo-planning'));

    const workspaceFm = readFrontmatter(WORKSPACE_STATE_PATH);
    expect(getIntField(workspaceFm, 'current_phase_index'), 'workspace current_phase_index').toBe(blueprintPhaseIndex('local-business-website', 'seo-planning') + 1);
    expect(getStringField(workspaceFm, 'phase'), 'workspace phase').toBe(blueprintPhaseAfter('local-business-website', 'seo-planning'));

    const rootFm = readFrontmatter(ROOT_STATE_PATH);
    expect(getStringField(rootFm, 'workspace'), 'root sentinel workspace').toBe('website');
  });

  test('resolveCheckpointGate approve advances and clears gate', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: content-writing
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'content-writing')}
phase_entered_at: 1750000000000
active_skill: write-batch
blocked: false`);

    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'content-writing',
      phaseIndex: blueprintPhaseIndex('local-business-website', 'content-writing'),
      skill: 'write-batch'
    });

    runPrompt('approve');
    hookState.resolveCheckpointGate({
      action: 'approve', phase: 'content-writing', owner: 'approve-checkpoint',
      proof: stampedGateProof(hookState.readHookState(true).checkpoint_gate)
    });
    const gate = hookState.getCheckpointGate();
    assertNull(gate, 'checkpoint gate should be cleared');

    const fm = readFrontmatter();
    expect(getIntField(fm, 'current_phase_index'), 'current_phase_index').toBe(blueprintPhaseIndex('local-business-website', 'content-writing') + 1);
    expect(getStringField(fm, 'phase'), 'phase').toBe(blueprintPhaseAfter('local-business-website', 'content-writing'));
    expect(getStringField(fm, 'active_skill'), 'active_skill should be cleared').toBe('');
  });

  test('checkpoint approval refuses when phase context is unavailable', () => {
    writeWorkspaceStateMd(`mode: direct
phase: direct
current_phase_index: 0
active_skill:
blocked: false`);
    fs.appendFileSync(WORKSPACE_STATE_PATH, '\n## Next Action\n\nWait for approval.\n', 'utf8');
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'content-writing',
      phaseIndex: blueprintPhaseIndex('local-business-website', 'content-writing'),
      skill: 'write-batch'
    });
    const workspaceBefore = fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8');

    const result = hookState.resolveCheckpointGate({
      action: 'approve', phase: 'content-writing', owner: 'approve-checkpoint',
      proof: { kind: 'recorded_intent', recordedAt: '2026-11-23T00:00:00.000Z' }
    });

    expect(result.status, 'unavailable approval must refuse, never clear the gate').toBe('invalid-gate');
    expect(hookState.getCheckpointGate()?.status, 'gate stays awaiting after the refusal').toBe('awaiting_user');
    expect(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8'), 'workspace state unchanged by the refusal').toBe(workspaceBefore);
  });

  test('checkpoint approval still checks the phase and owner when phase context is unavailable', () => {
    writeWorkspaceStateMd(`mode: direct
phase: direct
current_phase_index: 0`);
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'content-writing',
      phaseIndex: blueprintPhaseIndex('local-business-website', 'content-writing'),
      skill: 'write-batch',
      approvalSkill: 'admin-satellite-approve'
    });
    const gate = hookState.getCheckpointGate();

    const wrongPhase = hookState.resolveCheckpointGate({ action: 'approve', phase: 'url-indexing', owner: 'admin-satellite-approve', proof: RECORDED_INTENT_PROOF });
    const wrongOwner = hookState.resolveCheckpointGate({ action: 'approve', phase: 'content-writing', owner: 'admin-satellite-reject', proof: RECORDED_INTENT_PROOF });

    expect(wrongPhase.status).toBe('invalid-gate');
    expect(wrongOwner.status).toBe('invalid-gate');
    expect(hookState.getCheckpointGate()).toEqual(gate);
  });

  test('advancePhase transitions final phase to completed', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: url-indexing
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'url-indexing')}
phase_entered_at: 1750000000000
active_skill: dev-index-urls
blocked: false`);

    const result = hookState.advancePhase();
    expect(result.status, 'advancePhase should advance').toBe('advanced');
    if (result.status !== 'advanced') throw new Error('advancePhase should advance');
    expect(result.from, 'from phase').toBe('url-indexing');
    expect(result.to, 'to phase').toBe('completed');

    const fm = readFrontmatter();
    expect(getIntField(fm, 'current_phase_index'), 'current_phase_index').toBe(blueprintPhaseIndex('local-business-website', 'url-indexing') + 1);
    expect(getStringField(fm, 'phase'), 'phase').toBe('completed');
  });

  test('approve without a proof does not type-check and is refused at run time', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: content-writing
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'content-writing')}
phase_entered_at: 1750000000000
active_skill: write-batch
blocked: false`);
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'content-writing',
      phaseIndex: blueprintPhaseIndex('local-business-website', 'content-writing'),
      skill: 'write-batch'
    });
    // @ts-expect-error approve of an awaiting_user gate requires a proof
    const result = hookState.resolveCheckpointGate({ action: 'approve', phase: 'content-writing', owner: 'approve-checkpoint' });

    expect(result.status, 'a proofless approve must refuse').toBe('invalid-gate');
    expect(hookState.getCheckpointGate()?.status, 'gate stays awaiting after the refusal').toBe('awaiting_user');
  });

  test('final effective checkpoint approval is idempotent on repeated calls', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: url-indexing
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'url-indexing') + JOURNEY_STRATEGY_BUILDOUT_PHASE_COUNT}
phase_entered_at: 1750000000000
active_skill: dev-index-urls
blocked: false
selected_extension_ids: [journey-strategy-buildout]`);
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'url-indexing',
      phaseIndex: blueprintPhaseIndex('local-business-website', 'url-indexing') + JOURNEY_STRATEGY_BUILDOUT_PHASE_COUNT,
      skill: 'dev-index-urls'
    });

    runPrompt('approve');
    const result = hookState.resolveCheckpointGate({
      action: 'approve', phase: 'url-indexing', owner: 'approve-checkpoint',
      proof: stampedGateProof(hookState.readHookState(true).checkpoint_gate)
    });
    hookState.resolveCheckpointGate({ action: 'approve', phase: 'url-indexing', owner: 'approve-checkpoint', proof: RECORDED_INTENT_PROOF });

    expect(result.status, 'final checkpoint approval status').toBe('resolved');
    const fm = readFrontmatter();
    expect(getIntField(fm, 'current_phase_index'), 'effective completed index').toBe(blueprintPhaseIndex('local-business-website', 'url-indexing') + JOURNEY_STRATEGY_BUILDOUT_PHASE_COUNT + 1);
    expect(getStringField(fm, 'phase'), 'effective completed phase').toBe('completed');
    const persisted = JSON.parse(fs.readFileSync(HOOK_STATE_PATH, 'utf8')) as {
      step_commits?: string[];
    };
    expect(persisted.step_commits ?? [], 'step commits after repeated approval').toEqual([]);
  });

  test('advancePhase is no-op on phase/index mismatch', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: content-writing-prep
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'wireframing')}
phase_entered_at: 1750000000000
active_skill: write-content
blocked: false`);

    const before = fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8');
    const result = hookState.advancePhase();
    expect(result.status, 'advancePhase should return noop on mismatch').toBe('noop');
    const after = fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8');
    expect(after, 'state.md should be unchanged').toBe(before);
  });

  test('advancePhase blocks invalid extension selection without changing state', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: seo-planning
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'seo-planning')}
phase_entered_at: 1750000000000
active_skill: test-audit-technical-seo
blocked: false
selected_extension_ids: ["ext-alpha"]
extension_selection_log: [{action: add, extension_id: ext-alpha, recorded_at: "2026-06-13T10:00:00Z"}]`);

    const before = fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8');
    const result = hookState.advancePhase();
    expect(result.status, 'advancePhase should return invalid selection').toBe('invalid-selection');
    expect(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8'), 'workspace state must remain unchanged').toBe(before);

    const fm = readFrontmatter();
    expect(getStringField(fm, 'selected_extension_ids'), 'selected_extension_ids').toBe('["ext-alpha"]');
    expect(getStringField(fm, 'extension_selection_log'), 'extension_selection_log').toBe('[{action: add, extension_id: ext-alpha, recorded_at: "2026-06-13T10:00:00Z"}]');
  });

  test('checkpoint approval with invalid selection preserves gate, workspace state, and Git signals', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: seo-planning
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'seo-planning')}
phase_entered_at: 1750000000000
active_skill: test-audit-technical-seo
blocked: false
selected_extension_ids: [ext-alpha]`);
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'seo-planning',
      phaseIndex: blueprintPhaseIndex('local-business-website', 'seo-planning'),
      skill: 'test-audit-technical-seo'
    });
    const workspaceBefore = fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8');
    const hookStateBefore = fs.readFileSync(HOOK_STATE_PATH, 'utf8');

    const result = hookState.resolveCheckpointGate({ action: 'approve', phase: 'seo-planning', owner: 'approve-checkpoint', proof: RECORDED_INTENT_PROOF });

    expect(result.status, 'approval should return invalid selection').toBe('invalid-selection');
    expect(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8'), 'workspace state and pending checkpoint must remain unchanged').toBe(workspaceBefore);
    expect(fs.readFileSync(HOOK_STATE_PATH, 'utf8'), 'gate state and Git signal queue must remain unchanged').toBe(hookStateBefore);
    expect(hookState.getCheckpointGate(), 'checkpoint gate must remain active').not.toBeNull();
  });

  test('checkpoint approval with stale snapshot index preserves gate, state, and Git signals', () => {
    writeWorkspaceStateMd(`mode: blueprint
blueprint: local-business-website
phase: content-writing
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'content-writing') - 1}
phase_entered_at: 1750000000000
active_skill: write-batch
blocked: false`);
    hookState.setCheckpointGate({
      blueprint: 'local-business-website',
      phase: 'content-writing',
      phaseIndex: blueprintPhaseIndex('local-business-website', 'content-writing'),
      skill: 'write-batch'
    });
    const workspaceBefore = fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8');
    const hookStateBefore = fs.readFileSync(HOOK_STATE_PATH, 'utf8');

    const result = hookState.resolveCheckpointGate({ action: 'approve', phase: 'content-writing', owner: 'approve-checkpoint', proof: RECORDED_INTENT_PROOF });

    expect(result.status, 'approval should reject a stale snapshot index').toBe('invalid-gate');
    expect(fs.readFileSync(WORKSPACE_STATE_PATH, 'utf8'), 'workspace state must remain unchanged').toBe(workspaceBefore);
    expect(fs.readFileSync(HOOK_STATE_PATH, 'utf8'), 'gate state and Git signal queue must remain unchanged').toBe(hookStateBefore);
    expect(hookState.getCheckpointGate(), 'checkpoint gate must remain active').not.toBeNull();
  });
afterAll(() => {
  cleanupFixture();
});
});

describe('lock-ownership', () => {
/**
 * Lock Ownership Tests
 *
 * Verifies hook-state lock mechanics:
 * - Write aborts when lock cannot be acquired
 * - Lock owner PID is verified before release
 * - Concurrent writers don't corrupt state
 */

let STATE_PATH = '';
let LOCK_PATH = '';

// Save and restore original state
let originalState: string | null = null;

function cleanLock(): void {
  try {
    if (fs.existsSync(LOCK_PATH)) {
      fs.unlinkSync(LOCK_PATH);
    }
  } catch (e) {
    // ignore
  }
}

beforeAll(() => {
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
  pathsModule.resetWorkspaceCache();
  STATE_PATH = path.join(rootSpecDir(), 'orchestrator', '.hook-state.json');
  LOCK_PATH = STATE_PATH + '.lock';
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  try {
    if (fs.existsSync(STATE_PATH)) {
      originalState = fs.readFileSync(STATE_PATH, 'utf8');
    }
  } catch (e) {
    originalState = null;
  }
});

afterAll(() => {
  try {
    cleanLock();
    if (originalState !== null) {
      fs.writeFileSync(STATE_PATH, originalState);
    }
  } catch (e) {
    // Best effort
  }
});

// Test 1: writeHookState aborts when lock cannot be acquired
test('writeHookState aborts when lock held by another PID', () => {
  cleanLock();

  // Create a lock file owned by a different PID
  const fakePid = '999999';
  fs.writeFileSync(LOCK_PATH, fakePid, { flag: 'wx' });

  // Write a known state to the file first
  const knownState = { test_marker: 'before_lock_test' };
  // Direct write (bypass locking to set baseline)
  fs.writeFileSync(STATE_PATH, JSON.stringify(knownState, null, 2));

  try {
    expect(
      () => hookStateModule.writeHookState({ test_marker: 'overwrite_attempt' }),
      'write under a foreign lock should abort instead of overwriting'
    ).toThrow();
    const persisted = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')) as { test_marker?: string };
    expect(persisted.test_marker, 'aborted write must not overwrite state').toBe('before_lock_test');
    expect(fs.readFileSync(LOCK_PATH, 'utf8').trim(), 'foreign lock should remain owned by its PID').toBe(fakePid);
  } finally {
    fs.unlinkSync(LOCK_PATH);
  }
}, 15000);

// Test 3: Concurrent writers produce valid state (not corrupted)
test('concurrent writers produce valid JSON state', async () => {
  cleanLock();

  // Write baseline state
  const baseline = { concurrent_test: true, writer: 'baseline', count: 0 };
  fs.writeFileSync(STATE_PATH, JSON.stringify(baseline, null, 2));

  // Create a helper script that writes to state
  const helperScript = path.join(__dirname, '_concurrent-writer-helper.ts');
  const repoRootDir = path.resolve(__dirname, '..', '..', '..');

  // Spawn two concurrent writers
  const runWriter = (id: string): Promise<{ stdout: string; exitCode: number }> => {
    return new Promise((resolve) => {
      const child = spawn('bun', [helperScript, id], {
        cwd: repoRootDir,
        env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec') },
        stdio: ['ignore', 'pipe', 'pipe']
      });
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
      }, 25000);
      let stdout = '';
      child.stdout.on('data', (data: Buffer) => { stdout += data.toString(); });
      child.stderr.on('data', (data: Buffer) => { stdout += data.toString(); });
      child.on('close', (code: number | null) => {
        clearTimeout(timer);
        resolve({ stdout, exitCode: code || 0 });
      });
    });
  };

  const [result1, result2] = await Promise.all([
    runWriter('writer-A'),
    runWriter('writer-B')
  ]);

  // Verify state file is valid JSON (not corrupted)
  const finalContent = fs.readFileSync(STATE_PATH, 'utf8');
  let finalState: any;
  try {
    finalState = JSON.parse(finalContent);
  } catch (e) {
    throw new Error(`State file is corrupted JSON after concurrent writes: ${(e as Error).message}`);
  }

  // State should be from one writer or the other, not garbage
  expect(
    finalState.writer === 'writer-A' || finalState.writer === 'writer-B',
    `State writer should be A or B, got: ${finalState.writer}`
  ).toBe(true);
}, 30000);

// Test 4: writeHookState removes a stale lock and persists
test('writeHookState clears a stale lock and writes', () => {
  cleanLock();

  // Create a lock file with old mtime (past the 10s stale threshold)
  fs.writeFileSync(LOCK_PATH, '777777', { flag: 'wx' });
  const oldTime = new Date(Date.now() - 15000);
  fs.utimesSync(LOCK_PATH, oldTime, oldTime);

  hookStateModule.writeHookState({ stale_lock_marker: true });

  const persisted = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')) as { stale_lock_marker?: boolean };
  expect(persisted.stale_lock_marker, 'write through a stale lock should persist').toBe(true);

  cleanLock();
});

test('concurrent locked mutations preserve both fields', async () => {
  cleanLock();
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  fs.writeFileSync(STATE_PATH, JSON.stringify({}, null, 2));
  fs.writeFileSync(LOCK_PATH, '999999', { flag: 'wx' });

  const helperScript = path.join(__dirname, '_locked-mutation-helper.ts');
  const repoRootDir = path.resolve(__dirname, '..', '..', '..');

  const runLockedWriter = (mode: string): { ready: Promise<void>; done: Promise<{ stdout: string; exitCode: number }> } => {
    let readyResolve: () => void = () => {};
    const ready = new Promise<void>((resolve) => { readyResolve = resolve; });
    const done = new Promise<{ stdout: string; exitCode: number }>((resolve) => {
      const child = spawn('bun', [helperScript, mode], {
        cwd: repoRootDir,
        env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec') },
        stdio: ['ignore', 'pipe', 'pipe']
      });
      const timer = setTimeout(() => { child.kill('SIGKILL'); }, 25000);
      let stdout = '';
      let readyFired = false;
      const onData = (data: Buffer): void => {
        stdout += data.toString();
        if (!readyFired && stdout.includes('ready')) {
          readyFired = true;
          readyResolve();
        }
      };
      child.stdout.on('data', onData);
      child.stderr.on('data', onData);
      child.on('close', (code: number | null) => {
        clearTimeout(timer);
        if (!readyFired) { readyFired = true; readyResolve(); }
        resolve({ stdout, exitCode: code || 0 });
      });
      child.on('error', () => {
        clearTimeout(timer);
        if (!readyFired) { readyFired = true; readyResolve(); }
        resolve({ stdout, exitCode: 1 });
      });
    });
    return { ready, done };
  };

  const gate = runLockedWriter('gate');
  const override = runLockedWriter('override');

  try {
    await Promise.all([gate.ready, override.ready]);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    try { fs.unlinkSync(LOCK_PATH); } catch (e) { /* already released */ }
    const [gateResult, overrideResult] = await Promise.all([gate.done, override.done]);
    expect(gateResult.exitCode, `gate child should exit 0: ${gateResult.stdout}`).toBe(0);
    expect(overrideResult.exitCode, `override child should exit 0: ${overrideResult.stdout}`).toBe(0);
    const finalState = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')) as { pending_verification_gates?: Record<string, unknown>; parallel_override?: unknown };
    expect(Object.keys(finalState.pending_verification_gates ?? {}).length, `both fields should survive: ${JSON.stringify(finalState)}`).toBe(1);
    expect(finalState.parallel_override, `both fields should survive: ${JSON.stringify(finalState)}`).not.toBe(undefined);
  } finally {
    cleanLock();
  }
}, 30000);
});


describe('checkpoint-gate', () => {
// Setup: Point to test state file to avoid affecting real state
let STATE_PATH = '';
let BACKUP_PATH = '';

function writeCheckpointGateState(): void {
  const rootStatePath = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(rootStatePath), { recursive: true });
  fs.writeFileSync(rootStatePath, `---
mode: direct
workspace: website
---
# Root State
`, 'utf8');
  pathsModule.resetWorkspaceCache();
  const statePath = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, `---
mode: blueprint
blueprint: local-business-website
phase: wireframing
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'wireframing')}
phase_entered_at: 1750000000000
active_skill: arch-create-wireframe
blueprint_bindings: {}
selected_extension_ids: []
---
# Workspace State
`, 'utf8');
  pathsModule.resetWorkspaceCache();
}

// Restore state after tests
function restoreState(): void {
  if (fs.existsSync(BACKUP_PATH)) {
    fs.copyFileSync(BACKUP_PATH, STATE_PATH);
    fs.unlinkSync(BACKUP_PATH);
  } else if (fs.existsSync(STATE_PATH)) {
    fs.unlinkSync(STATE_PATH);
  }
}

// hook-state is unconverted, keep as dynamic require with cache clearing
let hookState: typeof import('../infrastructure/hook-state');
function loadModule(): void {
  delete require.cache[require.resolve('../infrastructure/hook-state')];
  hookState = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
}

beforeAll(() => {
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
  for (const subtree of [
    ['workspaces', 'website'],
    ['extensions'],
    ['schemas']
  ]) {
    fs.cpSync(
      path.join(sourceRoot, '.claude', ...subtree),
      path.join(tempRoot, '.claude', ...subtree),
      { recursive: true }
    );
  }
  pathsModule.resetWorkspaceCache();
  STATE_PATH = path.join(rootSpecDir(), 'orchestrator', '.hook-state.json');
  BACKUP_PATH = STATE_PATH + '.test-backup';
  if (fs.existsSync(STATE_PATH)) {
    fs.copyFileSync(STATE_PATH, BACKUP_PATH);
  }
});

beforeEach(() => {
  resetHookState();
  loadModule();
});

afterAll(() => {
  restoreState();
});

test('setCheckpointGate creates gate', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should exist').not.toBeNull();
  expect(gate!.blueprint, 'Blueprint').toBe('local-business-website');
  expect(gate!.phase, 'Phase').toBe('wireframes');
  expect(gate!.phaseIndex, 'Phase index').toBe(4);
  expect(gate!.skill, 'Skill').toBe('arch-create-wireframe');
  expect(gate!.status, 'Initial status').toBe('awaiting_user');
  expect(gate!.createdAt, 'createdAt should be set').not.toBeNull();
  expect(gate!.resolvedAt, 'resolvedAt should be null initially').toBeNull();
});

test('getCheckpointGate returns null when no gate', () => {
  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should be null when not set').toBeNull();
});

test('resolveCheckpointGate approve clears gate', () => {
  writeCheckpointGateState();
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframing',
    phaseIndex: blueprintPhaseIndex('local-business-website', 'wireframing'),
    skill: 'arch-create-wireframe'
  });

  runPrompt('approve');
  hookState.resolveCheckpointGate({
    action: 'approve', phase: 'wireframing', owner: 'approve-checkpoint',
    proof: stampedGateProof(hookState.readHookState(true).checkpoint_gate)
  });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should be cleared after approve').toBeNull();
});

test('resolveCheckpointGate stop keeps gate', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  hookState.resolveCheckpointGate({ action: 'stop' });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should still exist').not.toBeNull();
  expect(gate!.status, 'Status should be stopped').toBe('stopped');
});

test('clearCheckpointGate removes gate', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  hookState.clearCheckpointGate();

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should be cleared').toBeNull();
});

test('Gate persists without TTL', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  // Reload module to simulate session restart
  loadModule();

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should persist across module reload').not.toBeNull();
  expect(gate!.phase, 'Phase should persist').toBe('wireframes');
});

test('resolveCheckpointGate returns null when no gate', () => {
  const result = hookState.resolveCheckpointGate({ action: 'approve', phase: 'wireframes', owner: 'approve-checkpoint', proof: RECORDED_INTENT_PROOF });
  expect(result.status, 'Should resolve with no gate').toBe('resolved');
  if (result.status !== 'resolved') throw new Error('Should resolve with no gate');
  expect(result.gate, 'Should return null gate').toBeNull();
});

test('Gate can be re-set after approval', () => {
  writeCheckpointGateState();
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframing',
    phaseIndex: blueprintPhaseIndex('local-business-website', 'wireframing'),
    skill: 'arch-create-wireframe'
  });

  runPrompt('approve');
  hookState.resolveCheckpointGate({
    action: 'approve', phase: 'wireframing', owner: 'approve-checkpoint',
    proof: stampedGateProof(hookState.readHookState(true).checkpoint_gate)
  });

  // Set new gate for next phase
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'content-writing',
    phaseIndex: 5,
    skill: 'write-content'
  });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'New gate should exist').not.toBeNull();
  expect(gate!.phase, 'New phase').toBe('content-writing');
  expect(gate!.status, 'New gate should be awaiting_user').toBe('awaiting_user');
});

test('Duplicate-skill: scope field preserved in gate', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'seo-validation',
    phaseIndex: 9,
    skill: 'test-audit-technical-seo',
    scope: 'validation'
  });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should exist').not.toBeNull();
  expect(gate!.skill, 'Skill').toBe('test-audit-technical-seo');
  expect(gate!.scope, 'Scope should be preserved').toBe('validation');
  expect(gate!.phase, 'Phase should be seo-validation not seo-planning').toBe('seo-validation');
});

test('Stop semantics: status is stopped after D', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  hookState.resolveCheckpointGate({ action: 'stop' });

  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should still exist').not.toBeNull();
  expect(gate!.status, 'Status should be stopped').toBe('stopped');
  // PreTool would block ALL spawns when status === 'stopped'
});

test('Resume clears stopped gate', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  hookState.resolveCheckpointGate({ action: 'stop' });

  // Verify stopped
  let gate = hookState.getCheckpointGate();
  expect(gate!.status, 'Should be stopped').toBe('stopped');

  // Resume
  const result = hookState.resumeCheckpoint();
  expect(result, 'Resume should return result').not.toBeNull();
  expect(result!.resumed, 'resumed should be true').toBe(true);

  // Gate should be cleared
  gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should be cleared after resume').toBeNull();
});

test('Resume does nothing if not stopped', () => {
  hookState.setCheckpointGate({
    blueprint: 'local-business-website',
    phase: 'wireframes',
    phaseIndex: 4,
    skill: 'arch-create-wireframe'
  });

  // Not stopped - still awaiting_user
  const result = hookState.resumeCheckpoint();
  expect(result, 'Resume should return null if not stopped').toBeNull();

  // Gate should still exist
  const gate = hookState.getCheckpointGate();
  expect(gate, 'Gate should still exist').not.toBeNull();
  expect(gate!.status, 'Status should still be awaiting_user').toBe('awaiting_user');
});
});

describe('effective-phases', () => {
  const ROOT_STATE_PATH = (): string => path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  const WORKSPACE_STATE_PATH = (): string => path.join(tempRoot, '.spec', 'workspaces', 'global', 'orchestrator', 'state.md');
  const HOOK_STATE_PATH = (): string => path.join(tempRoot, '.spec', 'workspaces', 'global', 'orchestrator', '.hook-state.json');

  function resetCaches(): void {
    pathsModule.resetWorkspaceCache();
    phaseActorModule.invalidatePhaseSkillCache();
  }

  function activateFixtureState(phase: string, phaseIndex: number, selectedExtensionIds: string[]): void {
    fs.mkdirSync(path.dirname(ROOT_STATE_PATH()), { recursive: true });
    fs.writeFileSync(ROOT_STATE_PATH(), `---
workspace: global
---
`, 'utf8');
    fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH()), { recursive: true });
    fs.writeFileSync(WORKSPACE_STATE_PATH(), `---
mode: blueprint
blueprint: global/fixture-extension-proof
phase: ${phase}
current_phase_index: ${phaseIndex}
phase_entered_at: 1750000000000
selected_extension_ids: [${selectedExtensionIds.join(', ')}]
---
`, 'utf8');
    resetCaches();
  }

  beforeAll(() => {
    for (const subtree of [
      ['workspaces', 'global'],
      ['extensions'],
      ['schemas'],
      ['workflow']
    ]) {
      fs.cpSync(
        path.join(sourceRoot, '.claude', ...subtree),
        path.join(tempRoot, '.claude', ...subtree),
        { recursive: true }
      );
    }
    // The skill registry reads only each skill's SKILL.md; copying the
    // ~100MB skills tree here times the setup budget out under suite load.
    const copySkillFiles = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          copySkillFiles(full);
        } else if (entry.isFile() && entry.name === 'SKILL.md') {
          const dest = full.replace(sourceRoot, tempRoot);
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.copyFileSync(full, dest);
        }
      }
    };
    copySkillFiles(path.join(sourceRoot, '.claude', 'skills'));
  });

  test('checkpoint approval advances through inserted effective phase before clearing gate', () => {
    activateFixtureState('fixture-evidence-review', 2, ['fixture-extension-proof']);
    fs.rmSync(HOOK_STATE_PATH(), { force: true });
    hookStateModule.setCheckpointGate({
      blueprint: 'global/fixture-extension-proof',
      phase: 'fixture-evidence-review',
      phaseIndex: 2,
      skill: 'test-verify'
    });
    runPrompt('approve');
    const resolution = hookStateModule.resolveCheckpointGate({
      action: 'approve', phase: 'fixture-evidence-review', owner: 'approve-checkpoint',
      proof: stampedGateProof()
    });
    const state = phaseActorModule.parseWorkspaceStateSnapshot(fs.readFileSync(WORKSPACE_STATE_PATH(), 'utf8'), WORKSPACE_STATE_PATH());
    expect(resolution.status === 'resolved', `checkpoint approval should resolve: ${JSON.stringify(resolution)}`).toBe(true);
    expect(state?.phase === 'fixture-final-check' && state.currentPhaseIndex === 3, `unexpected advanced state: ${JSON.stringify(state)}`).toBe(true);
    expect(hookStateModule.getCheckpointGate() === null, 'checkpoint gate must clear after successful advance').toBe(true);
  });
});

describe('workspace-pathing-migration', () => {
  function writeFile(target: string, content: string): void {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, 'utf8');
  }

  function writeRootState(frontmatter: string): void {
    writeFile(path.join(tempRoot, '.spec', 'orchestrator', 'state.md'), `${frontmatter}\n\n# Root State\n`);
  }

  function writeWorkspaceState(frontmatter: string): void {
    writeFile(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'), `${frontmatter}\n\n# Workspace State\n`);
  }

  function writeWorkspaceManifest(name: string, scope: 'named' | 'global', artifactRoot: string | null, planningRoot: string): void {
    writeFile(
      path.join(tempRoot, '.claude', 'workspaces', name, 'manifest.yaml'),
      `name: ${name}
scope: ${scope}
default_artifact_root: ${artifactRoot ?? 'null'}
default_planning_root: ${planningRoot}
`
    );
  }

  function writeWorkspaceBlueprint(name: string, content?: string, workspace = 'website'): void {
    writeFile(
      path.join(tempRoot, '.claude', 'workspaces', workspace, 'blueprints', `${name}.md`),
      content ?? `---
name: ${name}
version: "1.0.0"
workspace_package: ${workspace}
workspace_scope: named
artifact_root: ${workspace}/
planning_root: .spec/workspaces/${workspace}/
phases:
  - name: drafting
    skill: write-content
    checkpoint: false
  - name: user-review
    skill: manual
    checkpoint: true
---
`
    );
  }

  function resetCaches(): void {
    pathsModule.resetWorkspaceCache();
    hookStateModule.invalidateCache();
    phaseActorModule.invalidatePhaseSkillCache();
  }

  beforeAll(() => {
    writeFile(
      path.join(tempRoot, '.claude', 'schemas', 'operator-invariant.schema.yaml'),
      fs.readFileSync(path.join(__dirname, '..', '..', 'schemas', 'operator-invariant.schema.yaml'), 'utf8')
    );
    writeFile(path.join(tempRoot, '.claude', 'workflow', 'orchestrator.md'), '# Orchestrator\n');
    writeFile(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'config.md'), '# Config\n');
    writeFile(
      path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'orchestrator', 'state.md'),
      `---
workspace: null
phase: null
last_updated: null
---

# Template State
`
    );
    writeFile(
      path.join(tempRoot, '.claude', 'workflow', 'templates', 'workspace-state-template.md'),
      `---
mode: direct
workspace: null
phase: null
active_agent: null
blocked: false
last_updated: null
---

# Workspace Template State
`
    );
    writeWorkspaceManifest('website', 'named', 'website/', '.spec/workspaces/website/');
    writeWorkspaceManifest('global', 'global', null, '.spec/workspaces/global/');
  });

  test('hook-state persistence and phase advancement stay workspace-local', () => {
    writeWorkspaceBlueprint('workspace-demo');
    writeRootState(`---
workspace: website
phase: root-sentinel
last_updated: null
---`);
    writeWorkspaceState(`---
mode: blueprint
blueprint: workspace-demo
phase: drafting
current_phase_index: 0
phase_entered_at: 1750000000000
last_updated: null
---`);
    resetCaches();

    hookStateModule.writeHookState({ notices: { smoke: { last: 1, count: 1 } } });

    const workspaceHookStatePath = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', '.hook-state.json');
    const rootHookStatePath = path.join(tempRoot, '.spec', 'orchestrator', '.hook-state.json');
    expect(fs.existsSync(workspaceHookStatePath), 'Workspace hook-state written').toBe(true);
    expect(fs.existsSync(rootHookStatePath), 'Root hook-state not mirrored').toBe(false);
    expect(Boolean(hookStateModule.readHookState().notices), 'Hook-state read succeeds from workspace path').toBe(true);

    const result = hookStateModule.advancePhase();
    expect(result?.to, 'Workspace phase advanced').toBe('user-review');

    const workspaceState = fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'), 'utf8');
    const rootState = fs.readFileSync(path.join(tempRoot, '.spec', 'orchestrator', 'state.md'), 'utf8');
    expect(workspaceState.includes('phase: user-review'), 'Workspace state updated').toBe(true);
    expect(workspaceState.includes('current_phase_index: 1'), 'Workspace phase index updated').toBe(true);
    expect(rootState.includes('phase: root-sentinel'), 'Root sentinel state unchanged').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, 'website', '.spec')), 'Legacy workspace-local .spec should stay unused').toBe(false);
  });
});

describe('workspace-state-scoping', () => {
  const posttoolSkillScript = path.join(__dirname, '..', 'posttool', 'posttool-skill.ts');

  function invalidateCaches(): void {
    pathsModule.resetWorkspaceCache();
    hookStateModule.invalidateCache();
    phaseActorModule.invalidatePhaseSkillCache();
    skillRegistryModule.invalidateCache();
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
context: fork
argument-kind: handoff
---

# Skill
`, 'utf8');

    invalidateCaches();
  }

  function rootStatePath(): string {
    return path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  }

  function workspaceStatePath(workspace = 'website'): string {
    return path.join(tempRoot, '.spec', 'workspaces', workspace, 'orchestrator', 'state.md');
  }

  function workspaceHookStatePath(workspace = 'website'): string {
    return path.join(tempRoot, '.spec', 'workspaces', workspace, 'orchestrator', '.hook-state.json');
  }

  function writeRootState(frontmatter: string): void {
    const target = rootStatePath();
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Root State\n`, 'utf8');
    invalidateCaches();
  }

  function writeWorkspaceState(frontmatter: string, workspace = 'website'): void {
    const target = workspaceStatePath(workspace);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Workspace State\n`, 'utf8');
    invalidateCaches();
  }

  function readFile(filePath: string): string {
    return fs.readFileSync(filePath, 'utf8');
  }

  function runPosttoolSkill(input: Record<string, unknown>): SpawnSyncReturns<string> {
    return spawnSync('bun', [posttoolSkillScript], {
      cwd: tempRoot,
      env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot },
      input: JSON.stringify(input),
      encoding: 'utf8'
    });
  }

  beforeEach(() => {
    resetRepo();
  });

  test('hook-state persists under the active workspace .spec directory', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    ensureSpecExists();

    hookStateModule.setParallelOverride('sequential');

    expect(fs.existsSync(workspaceHookStatePath()), 'workspace hook-state file should exist').toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'orchestrator', '.hook-state.json')), 'root hook-state file should stay absent').toBe(false);
    const stored = JSON.parse(readFile(workspaceHookStatePath())) as { parallel_override?: { type: string } };
    expect(stored.parallel_override?.type, 'parallel override should be stored in workspace state').toBe('sequential');
  });

  test('advancePhase updates workspace execution state without mutating the root sentinel', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    writeWorkspaceState(`mode: blueprint
blueprint: mini-workspace
phase: content-writing-prep
current_phase_index: 0
phase_entered_at: 1750000000000
active_skill: write-content
blocked: false`);

    const beforeRoot = readFile(rootStatePath());
    const result = hookStateModule.advancePhase();
    const afterWorkspace = readFile(workspaceStatePath());

    expect(result?.to, 'workspace state should advance to next phase').toBe('approval');
    expect(afterWorkspace, 'workspace phase index should advance').toContain('current_phase_index: 1');
    expect(afterWorkspace, 'workspace phase should advance').toContain('phase: approval');
    expect(readFile(rootStatePath()), 'root sentinel should remain unchanged').toBe(beforeRoot);
  });

  test('posttool-skill writes pending log state and phase advancement under workspace scope', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    writeWorkspaceState(`mode: blueprint
blueprint: mini-workspace
phase: content-writing-prep
current_phase_index: 0
phase_entered_at: 1750000000000
active_skill: write-content
blocked: false`);
    fs.writeFileSync(workspaceHookStatePath(), JSON.stringify({
      skill_dispatches: {
        '.spec/workspaces/website/orchestrator/handoffs/skill-run.json': {
          session_id: 'test-session',
          skill: 'write-content',
          handoff_path: '.spec/workspaces/website/orchestrator/handoffs/skill-run.json',
          log_path: '.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md',
          window_key: '.spec/workspaces/website/orchestrator/handoffs/skill-run.json',
          opened_at: Date.now()
        }
      }
    }), 'utf8');
    const logPath = path.join(tempRoot, '.spec', 'workspaces', 'website', 'logs', 'writing', 'write-content', '2026-03-12-project.md');
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.writeFileSync(logPath, '---\nskill: write-content\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n', 'utf8');
    const handoffPath = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'skill-run.json');
    fs.mkdirSync(path.dirname(handoffPath), { recursive: true });
    fs.writeFileSync(handoffPath, `${JSON.stringify({
      $schema: 'handoff-v1',
      id: 'skill-run',
      mode: 'blueprint',
      blueprint: 'mini-workspace',
      phase: 'content-writing-prep',
      skill: 'write-content',
      inputs: {},
      outputs: { log_path: '.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md' },
      user_confirmation: { proceed: true }
    }, null, 2)}\n`, 'utf8');

    const leaseFilePath = path.join(tempRoot, '.spec', 'orchestrator', 'session-lease.json');
    fs.mkdirSync(path.dirname(leaseFilePath), { recursive: true });
    fs.writeFileSync(leaseFilePath, JSON.stringify({ session_id: 'test-session', last_seen: Date.now() }), 'utf8');
    const beforeRoot = readFile(rootStatePath());
    const result = runPosttoolSkill({
      tool_name: 'Skill',
      tool_input: { skill: 'write-content', args: '.spec/workspaces/website/orchestrator/handoffs/skill-run.json' },
      tool_output: 'DONE'
    });

    expect(result.status, `posttool-skill should succeed: ${result.stderr || result.stdout}`).toBe(0);
    expect(fs.existsSync(workspaceHookStatePath()), 'workspace hook-state should be created by posttool').toBe(true);
    expect(readFile(workspaceStatePath()), 'workspace state should auto-advance').toContain('phase: approval');
    expect(readFile(rootStatePath()), 'root sentinel should stay untouched after posttool completion').toBe(beforeRoot);
  });
});

afterAll(() => {
  project.cleanup();
});
