/**
 * audit-blueprint criterion 1: the seo workspace selects live-site-audit and
 * its live-audit-preflight phase is approval_required, so
 * "CHECKPOINT OVERRIDE: SKIP" is refused at the paid gate (unrun and with an
 * armed checkpoint_gate) while APPROVE advances to live-audit-pull. Driven
 * through the real UserPromptSubmit entry point against the committed
 * blueprint file; harness follows checkpoint-skip.test.ts.
 */

import { spawnSync, execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { test, expect, beforeAll, afterAll } from 'bun:test';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'live-audit-checkpoint-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const { readHookState, mutateHookStateStrict } = require('../../../hooks/infrastructure/hook-state');
const { resetWorkspaceCache } = require('../../../hooks/infrastructure/paths');
const { parseWorkspaceStateSnapshot, parseBlueprintPhases } = require('../../../hooks/infrastructure/phase-actor');
const { resolveBlueprint } = require('../../../hooks/infrastructure/blueprint-resolution');

const PROMPT_HOOK = path.join(SOURCE_ROOT, '.claude/hooks/userprompt/userprompt-controls.ts');
const APPROVE_SCRIPT = path.join(SOURCE_ROOT, '.claude/workflow/scripts/approve-checkpoint.ts');
const SESSION = 'session-live-audit';
const BP = 'seo/live-site-audit';

function runPrompt(prompt: string, timeout = 30000) {
  return spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: SESSION, prompt }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT },
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

function runApproveScript(phase: string, timeout = 30000) {
  return spawnSync('bun', [APPROVE_SCRIPT, '--phase', phase], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT },
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout
  });
}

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

  execFileSync('git', ['init', TEMP_ROOT], { stdio: 'pipe' });
  execFileSync('git', ['config', 'user.email', 'test@test.com'], { cwd: TEMP_ROOT, stdio: 'pipe' });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: TEMP_ROOT, stdio: 'pipe' });
  fs.writeFileSync(path.join(TEMP_ROOT, 'README.md'), '# test\n');
  execFileSync('git', ['add', '.'], { cwd: TEMP_ROOT, stdio: 'pipe' });
  execFileSync('git', ['commit', '-m', 'initial'], { cwd: TEMP_ROOT, stdio: 'pipe' });

  fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo', 'blueprints'), { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'workspaces', 'seo', 'manifest.yaml'),
    path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo', 'manifest.yaml')
  );
  fs.copyFileSync(
    path.join(SOURCE_ROOT, '.claude', 'workspaces', 'seo', 'blueprints', 'live-site-audit.md'),
    path.join(TEMP_ROOT, '.claude', 'workspaces', 'seo', 'blueprints', 'live-site-audit.md')
  );

  resetWorkspaceCache();
});

afterAll(() => {
  process.chdir(previousCwd);
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
  resetWorkspaceCache();
});

function orchestratorDir(): string {
  return path.join(TEST_SPEC_ROOT, 'orchestrator');
}

function statePath(): string {
  return path.join(orchestratorDir(), 'state.md');
}

function resetAll(): void {
  fs.rmSync(TEST_SPEC_ROOT, { recursive: true, force: true });
  resetWorkspaceCache();
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "tamdoma-framework/1.0.0"',
    'mode: direct',
    'started: null',
    '---',
    '# Project Configuration',
    ''
  ].join('\n'));
  fs.writeFileSync(path.join(orchestratorDir(), 'git-config.yaml'), 'git_automation:\n  enabled: true\n');
}

function blueprintState(phase: string, index: number): void {
  fs.mkdirSync(orchestratorDir(), { recursive: true });
  fs.writeFileSync(statePath(), '---\n' +
    'mode: blueprint\n' +
    'blueprint: ' + BP + '\n' +
    'workflow_state: ready\n' +
    'phase: ' + phase + '\n' +
    'current_phase_index: ' + index + '\n' +
    'phase_entered_at: ' + Date.now() + '\n' +
    'blueprint_bindings: {}\n' +
    'selected_extension_ids: []\n' +
    '---\n# state\n');
}

function readState(): any {
  return parseWorkspaceStateSnapshot(fs.readFileSync(statePath(), 'utf8'), statePath());
}

function hookState(): any {
  return readHookState(true);
}

function checkpointOutcomes(): Record<string, any> {
  return hookState().checkpoint_outcomes ?? {};
}

test('live-site-audit is selectable in seo and preflight parses as approval_required', () => {
  const resolved = resolveBlueprint(BP);
  expect(resolved, 'resolveBlueprint seo/live-site-audit').not.toBeNull();
  expect(resolved!.scope).toBe('workspace');

  const phases = parseBlueprintPhases(BP);
  expect(phases, 'phases parsed').not.toBeNull();
  const preflight = phases!.find((p: any) => p.name === 'live-audit-preflight');
  expect(preflight, 'live-audit-preflight parsed').toBeDefined();
  expect(preflight.approval_required, 'preflight marked approval_required').toBe(true);
  const names = phases!.map((p: any) => p.name);
  expect(names.slice(0, 4)).toEqual(['live-audit-preflight', 'live-audit-pull', 'live-audit-analysis', 'live-audit-review']);
});

test('SKIP on the unrun approval_required preflight refuses unchanged', () => {
  resetAll();
  blueprintState('live-audit-preflight', 0);
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  const out = String(reply.stdout);
  expect(out).not.toContain('Next phase may proceed');
  expect(/approve|stop/i.test(out), 'refusal names approve or stop: ' + out).toBe(true);
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(hookState().checkpoint_gate, 'no gate persisted by the refusal').toBeUndefined();
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);
});

test('SKIP on an armed preflight gate refuses; APPROVE advances to live-audit-pull', () => {
  resetAll();
  blueprintState('live-audit-preflight', 0);
  const enteredAt = readState().phaseEnteredAt;
  mutateHookStateStrict((state: any) => {
    state.checkpoint_gate = {
      blueprint: BP, phase: 'live-audit-preflight', phaseIndex: 0, skill: 'test-audit-live-site', scope: null,
      status: 'awaiting_user', createdAt: enteredAt, resolvedAt: null, phase_entered_at: enteredAt
    };
  });
  const before = fs.readFileSync(statePath(), 'utf8');

  const reply = runPrompt('CHECKPOINT OVERRIDE: SKIP');
  expect(reply.status).toBe(0);
  const out = String(reply.stdout);
  expect(out).not.toContain('Next phase may proceed');
  expect(/approve|stop/i.test(out), 'refusal names approve or stop: ' + out).toBe(true);
  expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  expect(hookState().checkpoint_gate?.status).toBe('awaiting_user');
  expect(Object.keys(checkpointOutcomes()), 'refusal records no outcome').toHaveLength(0);

  // The prompt only stamps the gate; approve-checkpoint.ts resolves it.
  runPrompt('APPROVE');
  const approve = runApproveScript('live-audit-preflight');
  expect(approve.status).toBe(0);
  expect(String(approve.stdout)).toContain('Checkpoint approved');
  expect(readState().phase).toBe('live-audit-pull');
  expect(readState().currentPhaseIndex).toBe(1);
});
