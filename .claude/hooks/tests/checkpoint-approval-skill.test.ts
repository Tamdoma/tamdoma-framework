/**
 * Checkpoint approval_skill tests (gate-approval-skill leaf, done-criteria 1-2)
 *
 * A checkpoint phase may declare `approval_skill`, naming the skill that owns
 * its approval. A generic Approve/A/approved. prompt on a gate carrying the
 * field only stamps the prompt onto the gate: no refusal line names the owner,
 * the gate stays armed and the phase unchanged. The refusal naming the owner
 * moves to approve-checkpoint.ts --phase, which exits non-zero, and to
 * CHECKPOINT OVERRIDE: SKIP, whose resolver refusal still names the owning
 * skill. The field reaches the record only through real arming:
 * entry/reconcile arming of a manual checkpoint gate, completion-time arming,
 * and the transient skip target of an unrun phase. Driven through the real
 * UserPromptSubmit entry point against real hook-state and workspace state.md
 * seeded on the real seo/satellite-network-v2 blueprint frontmatter. Harness
 * follows checkpoint-skip.test.ts.
 */

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { test, expect, beforeAll, afterAll } from 'bun:test';
import type { HookStateData } from '../infrastructure/hook-state-core';
import type { WorkspaceStateSnapshot } from '../infrastructure/phase-actor';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'checkpoint-approval-skill-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const { readHookState } = require('../infrastructure/hook-state');
const { withProgression, reconcileChecked } = require('../infrastructure/hook-state-checkpoint');
const { resetWorkspaceCache } = require('../infrastructure/paths');
const { parseBlueprintPhases } = require('../infrastructure/phase-actor');

const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const APPROVE_SCRIPT = path.join(SOURCE_ROOT, '.claude/workflow/scripts/approve-checkpoint.ts');

const SESSION = 'session-approval-skill';
const BLUEPRINT = 'satellite-network-v2';
const GATE_PHASE = 'network-human-gate';
const OWNER = 'admin-satellite-approve';

function childEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: TEMP_ROOT,
    TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT
  };
}

function runPrompt(prompt: string, timeout = 30000) {
  return spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({
      hook_event_name: 'UserPromptSubmit',
      session_id: SESSION,
      prompt
    }),
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

function runApproveScript(args: string[], timeout = 30000) {
  return spawnSync('bun', [APPROVE_SCRIPT, ...args], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

// ============================================================================
// Fixture seeding
// ============================================================================

let previousCwd = '';

beforeAll(() => {
  previousCwd = process.cwd();
  process.chdir(TEMP_ROOT);

  fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'schemas'), path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
  fs.cpSync(
    path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template'),
    path.join(TEMP_ROOT, '.claude', 'workflow', '.spec-template'),
    { recursive: true }
  );

  // The real seo package: its manifest and the real satellite-network-v2
  // blueprint frontmatter, so approval_skill reaches the gate through the
  // same parsing the production walk uses.
  fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo'), { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'workspaces', 'seo', 'manifest.yaml'),
    path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo', 'manifest.yaml')
  );
  fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo', 'blueprints'), { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'workspaces', 'seo', 'blueprints', BLUEPRINT + '.md'),
    path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo', 'blueprints', BLUEPRINT + '.md')
  );
  fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'workspaces', 'global'), { recursive: true });
  fs.writeFileSync(
    path.join(TEMP_ROOT, '.claude', 'workspaces', 'global', 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );

  resetWorkspaceCache();
});

afterAll(() => {
  process.chdir(previousCwd);
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
  resetWorkspaceCache();
});

// ============================================================================
// State helpers
// ============================================================================

function rootOrchestratorDir(): string {
  return path.join(TEST_SPEC_ROOT, 'orchestrator');
}

function workspaceOrchestratorDir(): string {
  return path.join(TEST_SPEC_ROOT, 'workspaces', 'seo', 'orchestrator');
}

function statePath(): string {
  return path.join(workspaceOrchestratorDir(), 'state.md');
}

function resetAll(): void {
  fs.rmSync(TEST_SPEC_ROOT, { recursive: true, force: true });
  fs.rmSync(path.join(TEMP_ROOT, '.temp'), { recursive: true, force: true });
  resetWorkspaceCache();
  fs.mkdirSync(rootOrchestratorDir(), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "tamdoma-framework/1.0.0"',
    'mode: blueprint',
    'started: null',
    '---',
    '# Project Configuration',
    ''
  ].join('\n'));
  fs.writeFileSync(path.join(rootOrchestratorDir(), 'state.md'), '---\nworkspace: seo\n---\n# Root State\n');
}

function blueprintWorkspaceState(phase: string, index: number): void {
  fs.mkdirSync(workspaceOrchestratorDir(), { recursive: true });
  fs.writeFileSync(statePath(), '---\n' +
    'mode: blueprint\n' +
    'blueprint: ' + BLUEPRINT + '\n' +
    'workflow_state: ready\n' +
    'phase: ' + phase + '\n' +
    'current_phase_index: ' + index + '\n' +
    'phase_entered_at: ' + Date.now() + '\n' +
    'blueprint_bindings: {network_id: "fixture-network"}\n' +
    'selected_extension_ids: []\n' +
    '---\n# state\n');
}

function phaseIndex(name: string): number {
  const phases = parseBlueprintPhases('seo/' + BLUEPRINT);
  return phases.findIndex((phase: { name: string }) => phase.name === name);
}

function hookState(): HookStateData {
  return readHookState(true);
}

function checkpointOutcomes(): Record<string, unknown> {
  return hookState().checkpoint_outcomes ?? {};
}

/**
 * Arm the manual checkpoint gate at network-human-gate through the real
 * checked path: reconcile-phase's arming is the same armManualCheckpointGate
 * the checked advance and blueprint entry use, so the gate record carries
 * whatever the armed phase declares.
 */
function armGate(): void {
  const result = withProgression((state: HookStateData, snapshot: WorkspaceStateSnapshot, content: string) =>
    reconcileChecked(state, snapshot, content));
  if (result.status !== 'realigned') {
    throw new Error('reconcile did not realign at the human gate: ' + JSON.stringify(result));
  }
  expect(result.armed, 'armed phase is the human gate').toBe(GATE_PHASE);
}

function seedAtGate(): string {
  resetAll();
  blueprintWorkspaceState(GATE_PHASE, phaseIndex(GATE_PHASE));
  armGate();
  const gate = hookState().checkpoint_gate;
  expect(gate, 'network-human-gate armed after reconcile').toBeDefined();
  expect(gate!.phase).toBe(GATE_PHASE);
  expect(gate!.status).toBe('awaiting_user');
  expect(gate!.approval_skill, 'armed gate carries the phase approval_skill').toBe(OWNER);
  return fs.readFileSync(statePath(), 'utf8');
}

// ============================================================================
// C1: a generic approve on an approval_skill gate only stamps the prompt;
// the script refuses naming the owner
// ============================================================================

test.each(['Approve', 'A', 'approved.'])(
  'generic approve prompt "%s" stamps an approval_skill gate and leaves it armed, the phase unchanged, without naming the owner',
  (prompt) => {
    const before = seedAtGate();

    const reply = runPrompt(prompt);
    expect(reply.status).toBe(0);
    const out = String(reply.stdout);
    expect(out, 'no refusal line names the owning skill').not.toContain(OWNER);
    expect(out, 'no approval confirmation').not.toContain('Checkpoint approved');

    const gate = hookState().checkpoint_gate;
    expect(gate, 'gate survives the stamp').toBeDefined();
    expect(gate!.phase).toBe(GATE_PHASE);
    expect(gate!.status).toBe('awaiting_user');
    expect(gate!.prompt_stamp?.text, 'the prompt text stamps the gate').toBe(prompt);
    expect(typeof gate!.prompt_stamp?.key).toBe('string');
    expect(typeof gate!.prompt_stamp?.at).toBe('number');
    expect(fs.readFileSync(statePath(), 'utf8'), 'state.md byte-identical after stamping').toBe(before);
    expect(Object.keys(checkpointOutcomes()), 'stamping records no outcome').toHaveLength(0);
  }
);

test('approve-checkpoint.ts --phase on the approval_skill gate refuses naming the owning skill', () => {
  const before = seedAtGate();
  runPrompt('approve');

  const result = runApproveScript(['--phase', GATE_PHASE]);
  expect(result.status, 'script refuses the skill-owned gate').not.toBe(0);
  expect(String(result.stderr + result.stdout), 'refusal names the owning skill').toContain(OWNER);

  const gate = hookState().checkpoint_gate;
  expect(gate, 'gate survives the refusal').toBeDefined();
  expect(gate!.phase).toBe(GATE_PHASE);
  expect(gate!.status).toBe('awaiting_user');
  expect(fs.readFileSync(statePath(), 'utf8'), 'state.md byte-identical after refusal').toBe(before);
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);
});

// ============================================================================
// C2: skip on the armed gate is refused the same way
// ============================================================================

test('CHECKPOINT OVERRIDE: SKIP on the armed approval_skill gate is refused naming the owning skill', () => {
  const before = seedAtGate();

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  const out = String(reply.stdout);
  expect(out, 'reply names the owning skill').toContain(OWNER);
  expect(out, 'no skip confirmation').not.toContain('Checkpoint skipped');

  const gate = hookState().checkpoint_gate;
  expect(gate, 'gate survives the refusal').toBeDefined();
  expect(gate!.phase).toBe(GATE_PHASE);
  expect(fs.readFileSync(statePath(), 'utf8'), 'state.md byte-identical after refusal').toBe(before);
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);
});

// ============================================================================
// C2: skip on an unrun approval_skill phase is refused through the transient
// skip target (no persisted gate)
// ============================================================================

test('CHECKPOINT OVERRIDE: SKIP on an unrun approval_skill phase is refused naming the owning skill', () => {
  resetAll();
  blueprintWorkspaceState(GATE_PHASE, phaseIndex(GATE_PHASE));
  const before = fs.readFileSync(statePath(), 'utf8');
  expect(hookState().checkpoint_gate, 'no persisted gate before the prompt').toBeUndefined();

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  const out = String(reply.stdout);
  expect(out, 'reply names the owning skill').toContain(OWNER);
  expect(out, 'no skip confirmation').not.toContain('Checkpoint skipped');

  expect(hookState().checkpoint_gate, 'no gate persisted by the refusal').toBeUndefined();
  expect(fs.readFileSync(statePath(), 'utf8'), 'state.md byte-identical after refusal').toBe(before);
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);
});
