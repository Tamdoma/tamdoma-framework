import * as fs from 'fs';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, test as runTest, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';

const SOURCE_ROOT = path.resolve(__dirname, '..', '..', '..');
const project = createTempProjectRoot('posttool-skill-');
const TEMP_ROOT = project.root;
const HOOK_PATH = path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-skill.ts');

const {
  getAllPendingLogReads,
  invalidateCache,
  openDeclaredOutputWindow,
  readHookState,
  setPendingLogRead
} = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { normalizeRepoRelative } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { peekGitQueue } = require('../infrastructure/git-signals') as typeof import('../infrastructure/git-signals');

const SKILL_NAME = 'test-pending-log';
const HANDOFF_REL = '.spec/orchestrator/handoffs/skill-run.json';
const LOG_REL = '.spec/testing/logs/test-pending-log/run.md';

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    try {
      resetFixture();
      fn();
    } finally {
      resetHookState();
    }
  }, { timeout: 120000 });
}

function writeFile(relativePath: string, content: string): void {
  const fullPath = path.join(TEMP_ROOT, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

function resetFixture(): void {
  resetHookState();
  fs.rmSync(path.join(TEMP_ROOT, '.spec'), { recursive: true, force: true });
  fs.rmSync(path.join(TEMP_ROOT, '.claude'), { recursive: true, force: true });
  writeFile(`.claude/skills/${SKILL_NAME}/SKILL.md`, `---
name: ${SKILL_NAME}
version: "1.0.0"
description: "Fixture skill for pending-log semantics"
argument-kind: handoff
output-type: log
---

# ${SKILL_NAME}
`);
  writeFile(HANDOFF_REL, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'skill-run',
    mode: 'direct',
    skill: SKILL_NAME,
    inputs: {},
    outputs: { log_path: LOG_REL },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);
}

function writeLog(relativePath: string = LOG_REL, body: string = '# Execution Log\n'): void {
  writeFile(relativePath, `---
skill: ${SKILL_NAME}
status: success
---

${body}`);
}

function openWindow(): void {
  openDeclaredOutputWindow(normalizeRepoRelative(HANDOFF_REL), {
    handoff_path: HANDOFF_REL,
    exact_paths: [LOG_REL],
    directory_roots: []
  });
}

function windowOpen(): boolean {
  return readHookState(true).active_declared_output_windows?.[normalizeRepoRelative(HANDOFF_REL)] !== undefined;
}

function pendingPaths(): string[] {
  invalidateCache();
  return getAllPendingLogReads().map((entry) => entry.path);
}

function runHook(toolInput: Record<string, unknown>, extra: Record<string, unknown> = {}): SpawnSyncReturns<string> {
  return spawnSync('bun', [HOOK_PATH], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: SKILL_NAME, args: HANDOFF_REL, ...toolInput },
      ...extra
    }),
    encoding: 'utf8',
    timeout: 15000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: TEMP_ROOT,
      TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec'),
      TAMDOMA_TEST_MODE: 'true'
    }
  });
}

test('killed run clears the pending entry and closes the declared-output window', () => {
  setPendingLogRead(LOG_REL);
  openWindow();

  const result = runHook({}, { tool_output: 'Worker terminated before writing its log.' });

  expect(result.status, `killed run exit: ${result.stderr}`).toBe(0);
  expect(pendingPaths(), 'killed run must clear the pending entry').toEqual([]);
  expect(windowOpen(), 'killed run must close the declared-output window').toBe(false);
  expect(result.stdout, 'killed run emits the cleared-missing INFO').toContain('pending-log-cleared-missing');
});

test('async receipt is processed as a terminal return', () => {
  openWindow();

  const result = runHook({}, {
    tool_response: { isAsync: true, status: 'async_launched', agentId: 'fixture' }
  });

  expect(result.status, `async receipt exit: ${result.stderr}`).toBe(0);
  expect(pendingPaths(), 'async receipt must not leave a pending entry').toEqual([]);
  expect(windowOpen(), 'async receipt must close the declared-output window').toBe(false);
  expect(result.stdout, 'async receipt emits the cleared-missing INFO').toContain('pending-log-cleared-missing');
  expect(result.stdout, 'async receipt must not emit the deferred NOTICE').not.toContain('agent-launch-deferred');
});

test('normal completion sets the pending entry and closes the window', () => {
  writeLog(LOG_REL, '# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n');
  openWindow();

  const result = runHook({}, { tool_output: `DONE\nLog: /${LOG_REL}\nCoverage: complete` });

  expect(result.status, `normal completion exit: ${result.stderr}`).toBe(0);
  expect(pendingPaths(), 'normal completion must set the pending entry').toEqual([`/${LOG_REL}`]);
  expect(windowOpen(), 'normal completion must close the declared-output window').toBe(false);
  invalidateCache();
  expect(peekGitQueue().length, 'normal completion must leave git signals queued in the non-git temp root').toBeGreaterThan(0);
});

test('residue completion skips verification and progression but still sets the pending entry', () => {
  writeFile(LOG_REL, `---
skill: ${SKILL_NAME}
status: partial
result: PARTIAL
---

# Execution Log

## Summary

Coverage: residue: header checks
`);
  openWindow();

  const result = runHook({}, { tool_output: `PARTIAL\nLog: /${LOG_REL}\nCoverage: residue: header checks` });

  expect(result.status, `residue completion exit: ${result.stderr}`).toBe(0);
  expect(pendingPaths(), 'residue completion must still set the pending entry').toEqual([`/${LOG_REL}`]);
  expect(windowOpen(), 'residue completion must close the declared-output window').toBe(false);
  invalidateCache();
  expect(peekGitQueue(), 'residue completion must not enqueue git signals').toEqual([]);
});

afterAll(() => {
  project.cleanup();
});
