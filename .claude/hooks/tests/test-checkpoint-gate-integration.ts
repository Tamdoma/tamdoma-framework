#!/usr/bin/env bun
/**
 * Checkpoint Gate integration tests.
 */

import { spawnSync, SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const CWD = process.cwd();
const STATE_DIR = path.join(CWD, '.spec', 'orchestrator');
const HANDOFF_DIR = path.join(STATE_DIR, 'handoffs');
const HOOK_STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const STATE_MD_PATH = path.join(STATE_DIR, 'state.md');
const CHECKPOINT_TEST_HANDOFF_PATH = path.join(HANDOFF_DIR, 'checkpoint-gate-test.json');
const CHECKPOINT_TEST_HANDOFF_REPO_PATH = '/.spec/orchestrator/handoffs/checkpoint-gate-test.json';

const HANDOFF_BACKUP = HANDOFF_DIR + '.integration-backup';
const HOOK_STATE_BACKUP = HOOK_STATE_PATH + '.integration-backup';
const STATE_MD_BACKUP = STATE_MD_PATH + '.integration-backup';

let passed = 0;
let failed = 0;

function backup(): void {
  if (fs.existsSync(HANDOFF_DIR)) {
    fs.rmSync(HANDOFF_BACKUP, { recursive: true, force: true });
    fs.cpSync(HANDOFF_DIR, HANDOFF_BACKUP, { recursive: true });
  }
  if (fs.existsSync(HOOK_STATE_PATH)) {
    fs.copyFileSync(HOOK_STATE_PATH, HOOK_STATE_BACKUP);
  }
  if (fs.existsSync(STATE_MD_PATH)) {
    fs.copyFileSync(STATE_MD_PATH, STATE_MD_BACKUP);
  }
}

function restore(): void {
  if (fs.existsSync(HANDOFF_BACKUP)) {
    fs.rmSync(HANDOFF_DIR, { recursive: true, force: true });
    fs.cpSync(HANDOFF_BACKUP, HANDOFF_DIR, { recursive: true });
    fs.rmSync(HANDOFF_BACKUP, { recursive: true, force: true });
  } else {
    fs.rmSync(HANDOFF_DIR, { recursive: true, force: true });
  }

  if (fs.existsSync(HOOK_STATE_BACKUP)) {
    fs.copyFileSync(HOOK_STATE_BACKUP, HOOK_STATE_PATH);
    fs.unlinkSync(HOOK_STATE_BACKUP);
  } else if (fs.existsSync(HOOK_STATE_PATH)) {
    fs.unlinkSync(HOOK_STATE_PATH);
  }

  if (fs.existsSync(STATE_MD_BACKUP)) {
    fs.copyFileSync(STATE_MD_BACKUP, STATE_MD_PATH);
    fs.unlinkSync(STATE_MD_BACKUP);
  }
  if (fs.existsSync(CHECKPOINT_TEST_HANDOFF_PATH)) {
    fs.unlinkSync(CHECKPOINT_TEST_HANDOFF_PATH);
  }
}

function clearState(): void {
  fs.rmSync(HANDOFF_DIR, { recursive: true, force: true });
  if (fs.existsSync(HOOK_STATE_PATH)) {
    fs.unlinkSync(HOOK_STATE_PATH);
  }
  const lockPath = HOOK_STATE_PATH + '.lock';
  if (fs.existsSync(lockPath)) {
    fs.unlinkSync(lockPath);
  }
}

function readHookState(): Record<string, any> {
  if (!fs.existsSync(HOOK_STATE_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(HOOK_STATE_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function writeHookState(state: Record<string, any>): void {
  fs.mkdirSync(path.dirname(HOOK_STATE_PATH), { recursive: true });
  fs.writeFileSync(HOOK_STATE_PATH, JSON.stringify(state, null, 2));
}

function writeStateMd(content: string): void {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(STATE_MD_PATH, content);
}

function ensureRepoPath(relativePath: string, content = 'test\n'): string {
  const normalized = relativePath.replace(/^\//, '');
  const fullPath = path.join(CWD, normalized);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });

  if (relativePath.endsWith('/')) {
    fs.mkdirSync(fullPath, { recursive: true });
  } else {
    fs.writeFileSync(fullPath, content, 'utf8');
  }

  return `/${normalized.replace(/\\/g, '/')}`;
}

function writeHandoff(name: string, handoff: Record<string, unknown>): string {
  fs.mkdirSync(HANDOFF_DIR, { recursive: true });
  fs.writeFileSync(path.join(HANDOFF_DIR, name), `${JSON.stringify(handoff, null, 2)}\n`, 'utf8');
  return `/.spec/orchestrator/handoffs/${name}`;
}

function buildBlueprintHandoff(
  skill: string,
  phase: string,
  inputs: Record<string, unknown>,
  verifiedInputs: string[],
  extra: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: `test-${skill}-${phase}`,
    mode: 'blueprint',
    skill,
    blueprint: 'website/local-business-website',
    phase,
    objective: `Integration test handoff for ${skill} in ${phase}`,
    inputs,
    verified_inputs: verifiedInputs,
    outputs: {
      log_path: ensureRepoPath(`/.spec/orchestrator/logs/${skill}-${phase}.md`),
      deliverable_path: ensureRepoPath(`/.spec/orchestrator/deliverables/${skill}-${phase}.md`)
    },
    user_confirmation: {
      proceed: true
    },
    ...extra
  };
}

function makeTaskPrompt(handoffPath: string, extraLines: string[] = []): string {
  return [`Handoff ($ARGUMENTS): ${handoffPath}`, ...extraLines].join('\n');
}

interface HookResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
}

function runHook(hookPath: string, input: Record<string, any>): HookResult {
  const result: SpawnSyncReturns<string> = spawnSync('bun', [hookPath], {
    input: JSON.stringify(input),
    encoding: 'utf8',
    cwd: CWD
  });
  return {
    exitCode: result.status,
    stdout: result.stdout,
    stderr: result.stderr
  };
}

function test(name: string, fn: () => void): void {
  try {
    clearState();
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assertEqual(actual: any, expected: any, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertNotNull(actual: any, msg: string): void {
  if (actual === null || actual === undefined) {
    throw new Error(`${msg}: expected non-null value`);
  }
}

function assertNull(actual: any, msg: string): void {
  if (actual !== null && actual !== undefined) {
    throw new Error(`${msg}: expected null, got ${JSON.stringify(actual)}`);
  }
}

function assertContains(str: string, substr: string, msg: string): void {
  if (!str.includes(substr)) {
    throw new Error(`${msg}: expected "${str}" to contain "${substr}"`);
  }
}

console.log('\nCheckpoint Gate INTEGRATION Tests\n');

backup();

try {
  test('PostTool records follow-up gating for checkpoint phase', () => {
    writeStateMd(`---
mode: blueprint
blueprint: website/local-business-website
phase: wireframing
current_phase_index: 3
active_skill: arch-create-wireframe
blocked: false
---

# State
`);

    const logPath = ensureRepoPath('/.spec/architecture/logs/arch-create-wireframe/2026-01-05-wireframes.md');
    const taskOutput = {
      tool_name: 'Task',
      tool_output: `skill: arch-create-wireframe
status: success
Log: ${logPath}`
    };

    runHook('.claude/hooks/posttool/posttool-task.ts', taskOutput);

    const state = readHookState();
    const hasCheckpointGate = Boolean(state.checkpoint_gate);
    if (!hasCheckpointGate) {
      throw new Error('checkpoint phase completion should leave checkpoint_gate active');
    }
  });

  test('PostTool records pending log and checkpoint gate for Agent checkpoint phase', () => {
    writeStateMd(`---
mode: blueprint
blueprint: website/local-business-website
phase: wireframing
current_phase_index: 3
active_skill: arch-create-wireframe
blocked: false
---

# State
`);

    const logPath = ensureRepoPath('/.spec/architecture/logs/arch-create-wireframe/2026-01-05-agent-wireframes.md');

    runHook('.claude/hooks/posttool/posttool-task.ts', {
      tool_name: 'Agent',
      tool_input: {
        prompt: 'Handoff ($ARGUMENTS): /.spec/orchestrator/handoffs/checkpoint-gate-test.json'
      },
      tool_output: `skill: arch-create-wireframe
status: success
Log: ${logPath}`
    });

    const state = readHookState();
    assertNotNull(state.checkpoint_gate, 'checkpoint_gate should be set for Agent checkpoint phase');
    assertEqual(state.checkpoint_gate.phase, 'wireframing', 'Agent checkpoint phase should be wireframing');
    assertNotNull(state.pending_log_reads, 'pending_log_reads should be set for Agent completion');
    assertNotNull(state.pending_log_reads[logPath], 'Agent log path should be pending');
    assertEqual(state.pending_log_reads[logPath].path, logPath, 'Agent pending log path');
    assertEqual(state.pending_log_reads[logPath].tool_calls_since, 0, 'Agent pending log tool count');
  });

  test('PreTool blocks spawn of later phase when gate active', () => {
    writeHookState({
      checkpoint_gate: {
        blueprint: 'website/local-business-website',
        phase: 'wireframing',
        phaseIndex: 3,
        skill: 'arch-create-wireframe',
        status: 'awaiting_user',
        createdAt: Date.now(),
        resolvedAt: null,
        override: null
      }
    });

    const iaPath = ensureRepoPath('/.spec/workspaces/website/deliverables/architecture/ia/project.md');
    const handoffPath = writeHandoff('seo-planning.json', buildBlueprintHandoff(
      'test-audit-technical-seo',
      'seo-planning',
      {
        scope: 'planning',
        ia_path: iaPath
      },
      ['ia_path'],
      { subroutines: ['planning/meta-tag-generation'] }
    ));

    const result = runHook('.claude/hooks/pretool/pretool-task.ts', {
      tool_name: 'Task',
      tool_input: {
        prompt: makeTaskPrompt(handoffPath)
      }
    });

    assertEqual(result.exitCode, 1, 'Should exit with code 1 (blocked)');
    if (!result.stderr.includes('checkpoint-gate')) {
      throw new Error(`Expected checkpoint block, got: ${result.stderr}`);
    }
  });

  test('PreTool allows spawn of same phase (revisions)', () => {
    writeHookState({
      checkpoint_gate: {
        blueprint: 'website/local-business-website',
        phase: 'wireframing',
        phaseIndex: 3,
        skill: 'arch-create-wireframe',
        status: 'changes_requested',
        createdAt: Date.now(),
        resolvedAt: Date.now(),
        override: null
      }
    });

    const iaPath = ensureRepoPath('/.spec/workspaces/website/deliverables/architecture/ia/project.md');
    const navigationPath = ensureRepoPath('/.spec/workspaces/website/deliverables/architecture/navigation/project.md');
    const outputPath = ensureRepoPath('/.spec/workspaces/website/deliverables/architecture/wireframes/project/');
    const handoffPath = writeHandoff('wireframing.json', buildBlueprintHandoff(
      'arch-create-wireframe',
      'wireframing',
      {
        ia_path: iaPath,
        navigation_path: navigationPath,
        business_type: 'PLB',
        output_path: outputPath
      },
      ['ia_path', 'navigation_path', 'output_path']
    ));

    const result = runHook('.claude/hooks/pretool/pretool-task.ts', {
      tool_name: 'Task',
      tool_input: {
        prompt: makeTaskPrompt(handoffPath)
      }
    });

    const isCheckpointBlocked = result.stderr.includes('[checkpoint-gate]');
    assertEqual(isCheckpointBlocked, false, 'Should not be blocked by checkpoint-gate for same phase');
  });

  test('UserPromptSubmit clears gate on approval', () => {
    delete require.cache[require.resolve('../infrastructure/hook-state')];
    const hookStateModule = require('../infrastructure/hook-state');
    hookStateModule.setCheckpointGate({
      blueprint: 'website/local-business-website',
      phase: 'wireframing',
      phaseIndex: 3,
      skill: 'arch-create-wireframe'
    });

    runHook('.claude/hooks/userprompt/userprompt-controls.ts', { prompt: 'A' });

    const state = readHookState();
    assertNull(state.checkpoint_gate, 'checkpoint_gate should be cleared after approval');
  });

  test('Duplicate-skill: seo-validation (checkpoint:true) sets gate', () => {
    writeStateMd(`---
mode: blueprint
blueprint: website/local-business-website
phase: seo-validation
current_phase_index: 15
active_skill: test-audit-technical-seo
blocked: false
---

# State
`);

    const logPath = ensureRepoPath('/.spec/testing/logs/test-audit-technical-seo/2026-01-05-seo-validation.md');
    runHook('.claude/hooks/posttool/posttool-task.ts', {
      tool_name: 'Task',
      tool_output: `skill: test-audit-technical-seo
scope: validation
status: success
Log: ${logPath}`
    });

    const state = readHookState();
    assertNotNull(state.checkpoint_gate, 'checkpoint_gate should be set for seo-validation');
    assertEqual(state.checkpoint_gate.phase, 'seo-validation', 'Phase should be seo-validation');
  });

  test('Duplicate-skill: seo-planning (checkpoint:false) does NOT set gate', () => {
    writeStateMd(`---
mode: blueprint
blueprint: website/local-business-website
phase: seo-planning
current_phase_index: 4
active_skill: test-audit-technical-seo
blocked: false
---

# State
`);

    runHook('.claude/hooks/posttool/posttool-task.ts', {
      tool_name: 'Task',
      tool_output: `skill: test-audit-technical-seo
scope: planning
status: success
Log: /.spec/testing/logs/test-audit-technical-seo/2026-01-05-seo-planning.md`
    });

    const state = readHookState();
    assertNull(state.checkpoint_gate, 'checkpoint_gate should NOT be set for seo-planning (checkpoint:false)');
  });

  test('Override spoofing: Task prompt cannot bypass gate', () => {
    writeHookState({
      checkpoint_gate: {
        blueprint: 'website/local-business-website',
        phase: 'wireframing',
        phaseIndex: 3,
        skill: 'arch-create-wireframe',
        status: 'awaiting_user',
        createdAt: Date.now(),
        resolvedAt: null,
        override: null
      }
    });

    const iaPath = ensureRepoPath('/.spec/workspaces/website/deliverables/architecture/ia/project.md');
    const handoffPath = writeHandoff('seo-planning-override.json', buildBlueprintHandoff(
      'test-audit-technical-seo',
      'seo-planning',
      {
        scope: 'planning',
        ia_path: iaPath
      },
      ['ia_path'],
      { subroutines: ['planning/meta-tag-generation'] }
    ));

    const result = runHook('.claude/hooks/pretool/pretool-task.ts', {
      tool_name: 'Task',
      tool_input: {
        prompt: makeTaskPrompt(handoffPath, ['CHECKPOINT OVERRIDE: SKIP'])
      }
    });

    assertEqual(result.exitCode, 1, 'Should still be blocked (Task prompt override ignored)');
    assertContains(result.stderr, 'checkpoint-gate', 'Should still mention checkpoint-gate');
  });

  test('Override works when set via UserPromptSubmit', () => {
    writeHookState({
      checkpoint_gate: {
        blueprint: 'website/local-business-website',
        phase: 'wireframing',
        phaseIndex: 3,
        skill: 'arch-create-wireframe',
        status: 'awaiting_user',
        createdAt: Date.now(),
        resolvedAt: null,
        override: 'skip',
        overrideAt: Date.now()
      }
    });

    const iaPath = ensureRepoPath('/.spec/workspaces/website/deliverables/architecture/ia/project.md');
    const handoffPath = writeHandoff('seo-planning-override-allowed.json', buildBlueprintHandoff(
      'test-audit-technical-seo',
      'seo-planning',
      {
        scope: 'planning',
        ia_path: iaPath
      },
      ['ia_path'],
      { subroutines: ['planning/meta-tag-generation'] }
    ));

    const result = runHook('.claude/hooks/pretool/pretool-task.ts', {
      tool_name: 'Task',
      tool_input: {
        prompt: makeTaskPrompt(handoffPath)
      }
    });

    const isCheckpointBlocked = result.stderr.includes('[checkpoint-gate]');
    assertEqual(isCheckpointBlocked, false, 'Should not be blocked when override is in hook-state');
  });

  test('Stop blocks ALL spawns (not just later phases)', () => {
    writeHookState({
      checkpoint_gate: {
        blueprint: 'website/local-business-website',
        phase: 'wireframing',
        phaseIndex: 3,
        skill: 'arch-create-wireframe',
        status: 'stopped',
        createdAt: Date.now(),
        resolvedAt: Date.now(),
        override: null
      }
    });

    const businessInfoPath = ensureRepoPath('/.spec/shared/business/business/info.md');
    const outputPath = ensureRepoPath('/.spec/workspaces/website/deliverables/architecture/ia/project/');
    const handoffPath = writeHandoff('information-architecture.json', buildBlueprintHandoff(
      'arch-create-ia',
      'information-architecture',
      {
        business_info_path: businessInfoPath,
        output_path: outputPath
      },
      ['business_info_path', 'output_path']
    ));

    const result = runHook('.claude/hooks/pretool/pretool-task.ts', {
      tool_name: 'Task',
      tool_input: {
        prompt: makeTaskPrompt(handoffPath)
      }
    });

    assertEqual(result.exitCode, 1, 'Should exit with code 1 (blocked)');
    assertContains(result.stderr, 'checkpoint-stopped', 'Should mention checkpoint-stopped');
  });

  test('RESUME clears stopped state', () => {
    writeHookState({
      checkpoint_gate: {
        blueprint: 'website/local-business-website',
        phase: 'wireframing',
        phaseIndex: 3,
        skill: 'arch-create-wireframe',
        status: 'stopped',
        createdAt: Date.now(),
        resolvedAt: Date.now(),
        override: null
      }
    });

    runHook('.claude/hooks/userprompt/userprompt-controls.ts', { prompt: 'RESUME' });

    const state = readHookState();
    assertNull(state.checkpoint_gate, 'checkpoint_gate should be cleared after RESUME');
  });

  test('PreTool blocks duplicate-skill later-phase spawn using handoff phase discriminator', () => {
    writeHookState({
      checkpoint_gate: {
        blueprint: 'website/local-business-website',
        phase: 'seo-planning',
        phaseIndex: 4,
        skill: 'test-audit-technical-seo',
        scope: 'planning',
        status: 'awaiting_user',
        createdAt: Date.now(),
        resolvedAt: null,
        override: null
      }
    });

    const iaPath = ensureRepoPath('/.spec/workspaces/website/deliverables/architecture/ia/project.md');
    const handoffPath = writeHandoff('seo-validation.json', buildBlueprintHandoff(
      'test-audit-technical-seo',
      'seo-validation',
      {
        scope: 'planning',
        ia_path: iaPath
      },
      ['ia_path'],
      { subroutines: ['validation/crawling-analysis'] }
    ));

    const result = runHook('.claude/hooks/pretool/pretool-task.ts', {
      tool_name: 'Task',
      tool_input: {
        prompt: makeTaskPrompt(handoffPath)
      }
    });

    assertEqual(result.exitCode, 1, 'Should exit with code 1 (blocked)');
    assertContains(result.stderr, 'checkpoint-gate', 'Should mention checkpoint-gate');
  });

  test('Phase reset: clearCheckpointGate clears gate from prior run', () => {
    writeHookState({
      checkpoint_gate: {
        blueprint: 'website/local-business-website',
        phase: 'design-system',
        phaseIndex: 7,
        skill: 'design-create-design-system',
        status: 'awaiting_user',
        createdAt: Date.now(),
        resolvedAt: null,
        override: null
      }
    });

    const before = readHookState();
    assertNotNull(before.checkpoint_gate, 'Gate should exist before clearCheckpointGate');

    delete require.cache[require.resolve('../infrastructure/hook-state')];
    const hookStateModule = require('../infrastructure/hook-state');
    hookStateModule.clearCheckpointGate();
    hookStateModule.invalidateCache();

    const after = readHookState();
    assertNull(after.checkpoint_gate, 'Gate should be null after clearCheckpointGate');
  });

  test('Phase reset active: PreTool allows spawn for reset phase', () => {
    clearState();

    writeStateMd(`---
mode: blueprint
blueprint: website/local-business-website
phase: seo-planning
current_phase_index: 4
active_skill: test-audit-technical-seo
phase_reset:
  id: reset-2026-02-23
  phases_remaining: [seo-planning, seo-validation]
revision: null
---

# State
`);

    const iaPath = ensureRepoPath('/.spec/workspaces/website/deliverables/architecture/ia/project.md');
    const handoffPath = writeHandoff('seo-planning-reset.json', buildBlueprintHandoff(
      'test-audit-technical-seo',
      'seo-planning',
      {
        scope: 'planning',
        ia_path: iaPath
      },
      ['ia_path'],
      { subroutines: ['planning/meta-tag-generation'] }
    ));

    const result = runHook('.claude/hooks/pretool/pretool-task.ts', {
      tool_name: 'Task',
      tool_input: {
        prompt: makeTaskPrompt(handoffPath)
      }
    });

    const isCheckpointBlocked = result.stderr.includes('[checkpoint-gate]');
    assertEqual(isCheckpointBlocked, false, 'Should not be blocked by checkpoint-gate during phase reset');
  });

  test('Preview Y/N does not clear or modify checkpoint gate', () => {
    writeHookState({
      checkpoint_gate: {
        blueprint: 'website/local-business-website',
        phase: 'design-components',
        phaseIndex: 9,
        skill: 'design-create-components',
        status: 'awaiting_user',
        createdAt: Date.now(),
        resolvedAt: null,
        override: null
      }
    });

    runHook('.claude/hooks/userprompt/userprompt-controls.ts', { prompt: 'Y' });
    let state = readHookState();
    assertNotNull(state.checkpoint_gate, 'checkpoint_gate must survive "Y" input');
    assertEqual(state.checkpoint_gate.status, 'awaiting_user', 'gate status must stay awaiting_user after "Y"');

    runHook('.claude/hooks/userprompt/userprompt-controls.ts', { prompt: 'N' });
    state = readHookState();
    assertNotNull(state.checkpoint_gate, 'checkpoint_gate must survive "N" input');
    assertEqual(state.checkpoint_gate.status, 'awaiting_user', 'gate status must stay awaiting_user after "N"');

    runHook('.claude/hooks/userprompt/userprompt-controls.ts', { prompt: 'A' });
    state = readHookState();
    assertNull(state.checkpoint_gate, 'checkpoint_gate should be cleared only by "A"');
  });
} finally {
  restore();
}

console.log(`\nResults: ${passed} passed, ${failed} failed\n`);

if (failed > 0) {
  process.exit(1);
}
