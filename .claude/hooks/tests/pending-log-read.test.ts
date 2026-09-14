import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test as runTest, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import pendingLogReadRule from '../infrastructure/enforcement/rules/pending-log-read';
import {
  getAllPendingLogReads,
  openDeclaredOutputWindow,
  readHookState,
  setPendingLogRead,
  writeHookState
} from '../infrastructure/hook-state';
import { normalizeRepoRelative, resolveRepoPathField } from '../infrastructure/paths';
import type { NormalizedInvocation, RuleResult } from '../types';

const project = createTempProjectRoot('pending-log-read-');
const TEMP_ROOT = project.root;

function writeFixtureBlueprint(): void {
  const manifestPath = path.join(TEMP_ROOT, '.claude', 'workspaces', 'fixture', 'manifest.yaml');
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, `name: fixture
scope: named
default_artifact_root: fixture/
default_planning_root: .spec/workspaces/fixture/
`, 'utf8');
  const blueprintPath = path.join(TEMP_ROOT, '.claude', 'workspaces', 'fixture', 'blueprints', 'parallel-demo.md');
  fs.mkdirSync(path.dirname(blueprintPath), { recursive: true });
  fs.writeFileSync(blueprintPath, `---
name: parallel-demo
workspace_package: fixture
workspace_scope: named
artifact_root: fixture/
planning_root: .spec/workspaces/fixture/
phases:
  - name: fan-out
    skill: test-verify
    checkpoint: false
    parallelizable: true
---

# Parallel Demo Blueprint
`, 'utf8');
}

writeFixtureBlueprint();

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    try {
      resetHookState();
      fn();
    } finally {
      resetHookState();
    }
  });
}

function writeLog(repoRelativePath: string): void {
  const fullPath = resolveRepoPathField(repoRelativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, '---\nskill: test-verify\nstatus: success\n---\n\n# Log\n', 'utf8');
}

function seedPending(logPath: string, toolCallsSince = 0): void {
  setPendingLogRead(logPath);
  if (toolCallsSince > 0) {
    const state = readHookState(true);
    for (const entry of Object.values(state.pending_log_reads || {})) {
      entry.tool_calls_since = toolCallsSince;
    }
    writeHookState(state);
  }
}

function seedWindow(handoffKey: string, coveredPaths: string[]): void {
  openDeclaredOutputWindow(handoffKey, {
    handoff_path: handoffKey,
    exact_paths: coveredPaths.map((value) => normalizeRepoRelative(value)),
    directory_roots: []
  });
}

function invocation(overrides: Partial<NormalizedInvocation> = {}): NormalizedInvocation {
  return {
    tool: 'Skill',
    skillName: 'test-verify',
    skillNameFromText: null,
    subagentType: null,
    taskPrompt: null,
    handoffPath: '.spec/testing/handoff.json',
    handoff: {
      id: 'pending-log-fixture',
      skill: 'test-verify',
      mode: 'direct',
      inputs: {},
      outputs: { log_path: '.spec/testing/logs/test-verify/next.md' }
    },
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    command: null,
    raw: {},
    ...overrides
  };
}

function parallelPhaseInvocation(): NormalizedInvocation {
  return invocation({
    handoff: {
      id: 'parallel-dispatch',
      skill: 'arch-define-entity',
      mode: 'blueprint',
      blueprint: 'fixture/parallel-demo',
      phase: 'fan-out',
      inputs: {},
      outputs: { log_path: '.spec/testing/logs/arch-define-entity/parallel.md' }
    }
  });
}

function runRule(inv: NormalizedInvocation = invocation()): RuleResult {
  return pendingLogReadRule.run(inv, { phase: 'pre', sessionId: null }) as RuleResult;
}

test('reported entry at threshold blocks the next spawn', () => {
  const logPath = '.spec/testing/logs/test-verify/reported.md';
  writeLog(logPath);
  seedPending(logPath, 5);

  const result = runRule();
  expect(result.blocks.some((block) => block.code === 'pending-log'), `expected pending-log block: ${JSON.stringify(result.blocks)}`).toBe(true);
});

test('in-flight entry with a live declared-output window is exempt and kept', () => {
  const logPath = '.spec/testing/logs/test-verify/in-flight.md';
  seedPending(logPath, 5);
  seedWindow('.spec/testing/handoffs/in-flight.json', [logPath]);

  const result = runRule();
  expect(result.blocks.length, `in-flight entry must not block: ${JSON.stringify(result.blocks)}`).toBe(0);
  expect(result.notices.length, `in-flight entry must not warn: ${JSON.stringify(result.notices)}`).toBe(0);
  expect(getAllPendingLogReads().length, 'in-flight entry must be kept').toBe(1);
});

test('dead entry with no log and no window is deleted without blocking', () => {
  seedPending('.spec/testing/logs/test-verify/dead.md', 5);

  const result = runRule();
  expect(result.blocks.length, `dead entry must not block: ${JSON.stringify(result.blocks)}`).toBe(0);
  expect(getAllPendingLogReads().length, 'dead entry must be deleted').toBe(0);
});

test('dispatch into a parallelizable phase returns before counting', () => {
  const logPath = '.spec/testing/logs/test-verify/parallel.md';
  writeLog(logPath);
  seedPending(logPath, 5);

  const result = runRule(parallelPhaseInvocation());
  expect(result.blocks.length, `parallel-phase dispatch must not block: ${JSON.stringify(result.blocks)}`).toBe(0);
  const entry = getAllPendingLogReads()[0];
  expect(entry.tool_calls_since, 'parallel-phase early return must not increment the counter').toBe(5);
});

test('baseline reported seed 3 warns with calls_since 4 and keeps entry', () => {
  const logPath = '.spec/testing/logs/test-verify/baseline-reported-3.md';
  writeLog(logPath);
  seedPending(logPath, 3);
  const result = runRule();
  expect(result.blocks.length, `reported seed 3 must not block: ${JSON.stringify(result.blocks)}`).toBe(0);
  expect(result.warnings.length, `reported seed 3 must warn: ${JSON.stringify(result.warnings)}`).toBe(1);
  expect(result.warnings[0].code, 'warn code').toBe('pending-log');
  expect(result.warnings[0].meta?.calls_since, 'calls_since seed+1').toBe(4);
  expect(getAllPendingLogReads().length, 'reported entry kept').toBe(1);
});

test('baseline reported seed 4 blocks with calls_since 5 and keeps entry', () => {
  const logPath = '.spec/testing/logs/test-verify/baseline-reported-4.md';
  writeLog(logPath);
  seedPending(logPath, 4);
  const result = runRule();
  expect(result.blocks.length, `reported seed 4 must block: ${JSON.stringify(result.blocks)}`).toBe(1);
  expect(result.blocks[0].code, 'block code').toBe('pending-log');
  expect(result.blocks[0].meta?.calls_since, 'calls_since seed+1').toBe(5);
  expect(result.warnings.length, `reported seed 4 must not warn when blocking: ${JSON.stringify(result.warnings)}`).toBe(0);
  expect(getAllPendingLogReads().length, 'reported entry kept').toBe(1);
});

test('baseline reported seed 5 blocks with calls_since 6 and keeps entry', () => {
  const logPath = '.spec/testing/logs/test-verify/baseline-reported-5.md';
  writeLog(logPath);
  seedPending(logPath, 5);
  const result = runRule();
  expect(result.blocks.length, `reported seed 5 must block: ${JSON.stringify(result.blocks)}`).toBe(1);
  expect(result.blocks[0].code, 'block code').toBe('pending-log');
  expect(result.blocks[0].meta?.calls_since, 'calls_since seed+1').toBe(6);
  expect(result.warnings.length, `reported seed 5 must not warn when blocking: ${JSON.stringify(result.warnings)}`).toBe(0);
  expect(getAllPendingLogReads().length, 'reported entry kept').toBe(1);
});

test('baseline in-flight seed 3 stays silent and keeps entry', () => {
  const logPath = '.spec/testing/logs/test-verify/baseline-inflight-3.md';
  seedPending(logPath, 3);
  seedWindow('.spec/testing/handoffs/baseline-inflight-3.json', [logPath]);
  const result = runRule();
  expect(result.blocks.length, `in-flight seed 3 must not block: ${JSON.stringify(result.blocks)}`).toBe(0);
  expect(result.warnings.length, `in-flight seed 3 must not warn: ${JSON.stringify(result.warnings)}`).toBe(0);
  expect(result.notices.length, `in-flight seed 3 must not notice: ${JSON.stringify(result.notices)}`).toBe(0);
  expect(getAllPendingLogReads().length, 'in-flight entry kept').toBe(1);
});

test('baseline in-flight seed 4 stays silent and keeps entry', () => {
  const logPath = '.spec/testing/logs/test-verify/baseline-inflight-4.md';
  seedPending(logPath, 4);
  seedWindow('.spec/testing/handoffs/baseline-inflight-4.json', [logPath]);
  const result = runRule();
  expect(result.blocks.length, `in-flight seed 4 must not block: ${JSON.stringify(result.blocks)}`).toBe(0);
  expect(result.warnings.length, `in-flight seed 4 must not warn: ${JSON.stringify(result.warnings)}`).toBe(0);
  expect(result.notices.length, `in-flight seed 4 must not notice: ${JSON.stringify(result.notices)}`).toBe(0);
  expect(getAllPendingLogReads().length, 'in-flight entry kept').toBe(1);
});

test('baseline in-flight seed 5 stays silent and keeps entry', () => {
  const logPath = '.spec/testing/logs/test-verify/baseline-inflight-5.md';
  seedPending(logPath, 5);
  seedWindow('.spec/testing/handoffs/baseline-inflight-5.json', [logPath]);
  const result = runRule();
  expect(result.blocks.length, `in-flight seed 5 must not block: ${JSON.stringify(result.blocks)}`).toBe(0);
  expect(result.warnings.length, `in-flight seed 5 must not warn: ${JSON.stringify(result.warnings)}`).toBe(0);
  expect(result.notices.length, `in-flight seed 5 must not notice: ${JSON.stringify(result.notices)}`).toBe(0);
  expect(getAllPendingLogReads().length, 'in-flight entry kept').toBe(1);
});

test('baseline dead seed 3 stays silent and deletes entry', () => {
  seedPending('.spec/testing/logs/test-verify/baseline-dead-3.md', 3);
  const result = runRule();
  expect(result.blocks.length, `dead seed 3 must not block: ${JSON.stringify(result.blocks)}`).toBe(0);
  expect(result.warnings.length, `dead seed 3 must not warn: ${JSON.stringify(result.warnings)}`).toBe(0);
  expect(result.notices.length, `dead seed 3 must not notice: ${JSON.stringify(result.notices)}`).toBe(0);
  expect(getAllPendingLogReads().length, 'dead entry deleted').toBe(0);
});

test('baseline dead seed 4 stays silent and deletes entry', () => {
  seedPending('.spec/testing/logs/test-verify/baseline-dead-4.md', 4);
  const result = runRule();
  expect(result.blocks.length, `dead seed 4 must not block: ${JSON.stringify(result.blocks)}`).toBe(0);
  expect(result.warnings.length, `dead seed 4 must not warn: ${JSON.stringify(result.warnings)}`).toBe(0);
  expect(result.notices.length, `dead seed 4 must not notice: ${JSON.stringify(result.notices)}`).toBe(0);
  expect(getAllPendingLogReads().length, 'dead entry deleted').toBe(0);
});

test('baseline dead seed 5 stays silent and deletes entry', () => {
  seedPending('.spec/testing/logs/test-verify/baseline-dead-5.md', 5);
  const result = runRule();
  expect(result.blocks.length, `dead seed 5 must not block: ${JSON.stringify(result.blocks)}`).toBe(0);
  expect(result.warnings.length, `dead seed 5 must not warn: ${JSON.stringify(result.warnings)}`).toBe(0);
  expect(result.notices.length, `dead seed 5 must not notice: ${JSON.stringify(result.notices)}`).toBe(0);
  expect(getAllPendingLogReads().length, 'dead entry deleted').toBe(0);
});

afterAll(() => {
  project.cleanup();
});
