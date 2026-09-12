import * as fs from 'fs';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, test as runTest, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';

const SOURCE_ROOT = path.resolve(__dirname, '..', '..', '..');
const project = createTempProjectRoot('posttool-read-');
const TEMP_ROOT = project.root;
const HOOK_PATH = path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-read.ts');

const {
  getAllPendingLogReads,
  invalidateCache,
  setPendingLogRead
} = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');

const LOG_REL = '.spec/testing/logs/test-verify/run.md';
const FRONTMATTER_LOG = `---
skill: test-verify
status: success
result: DONE
---

# Execution Log

Body line one.
Body line two.
`;
const PLAIN_LOG = '# Execution Log\n\nNo frontmatter here.\n';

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

function resetFixture(): void {
  resetHookState();
  fs.rmSync(path.join(TEMP_ROOT, '.spec'), { recursive: true, force: true });
}

function writeLog(content: string = FRONTMATTER_LOG): void {
  const fullPath = path.join(TEMP_ROOT, LOG_REL);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

function pendingPaths(): string[] {
  invalidateCache();
  return getAllPendingLogReads().map((entry) => entry.path);
}

function runRead(toolInput: Record<string, unknown>): SpawnSyncReturns<string> {
  return spawnSync('bun', [HOOK_PATH], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Read',
      tool_input: { file_path: LOG_REL, ...toolInput }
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

test('full read clears the pending entry', () => {
  writeLog();
  setPendingLogRead(LOG_REL);

  const result = runRead({});
  expect(result.status, `full read exit: ${result.stderr}`).toBe(0);
  expect(pendingPaths(), 'full read clears').toEqual([]);
});

test('bounded read covering the frontmatter clears the pending entry', () => {
  writeLog();
  setPendingLogRead(LOG_REL);

  // Frontmatter ends at line 6 (closing ---); offset 1 + limit 6 covers it.
  const result = runRead({ offset: 1, limit: 6 });
  expect(result.status, `covering read exit: ${result.stderr}`).toBe(0);
  expect(pendingPaths(), 'frontmatter-covering read clears').toEqual([]);
});

test('bounded read that stops before the frontmatter end keeps the pending entry', () => {
  writeLog();
  setPendingLogRead(LOG_REL);

  const result = runRead({ offset: 1, limit: 3 });
  expect(result.status, `partial read exit: ${result.stderr}`).toBe(0);
  expect(pendingPaths(), 'partial read keeps the entry').toEqual([LOG_REL]);
  expect(result.stdout, 'partial read emits the partial-read INFO').toContain('pending-log-partial-read');
});

test('read starting after the frontmatter keeps the pending entry', () => {
  writeLog();
  setPendingLogRead(LOG_REL);

  const result = runRead({ offset: 7 });
  expect(result.status, `offset read exit: ${result.stderr}`).toBe(0);
  expect(pendingPaths(), 'offset read keeps the entry').toEqual([LOG_REL]);
});

test('log without frontmatter clears only on a full unbounded read', () => {
  writeLog(PLAIN_LOG);
  setPendingLogRead(LOG_REL);

  const bounded = runRead({ offset: 1, limit: 50 });
  expect(bounded.status, `bounded no-frontmatter read exit: ${bounded.stderr}`).toBe(0);
  expect(pendingPaths(), 'bounded read of a frontmatter-less log keeps the entry').toEqual([LOG_REL]);

  const full = runRead({});
  expect(full.status, `full no-frontmatter read exit: ${full.stderr}`).toBe(0);
  expect(pendingPaths(), 'full read of a frontmatter-less log clears').toEqual([]);
});

test('skill log template frontmatter carries the result block', () => {
  const template = fs.readFileSync(
    path.join(SOURCE_ROOT, '.claude', 'workflow', 'templates', 'skill-log-template.md'),
    'utf8'
  );
  const frontmatter = extractFrontmatter(template);
  expect(frontmatter !== null && !isFrontmatterError(frontmatter), 'template frontmatter parses').toBe(true);
  for (const key of ['result', 'written', 'failed', 'warnings']) {
    expect(Object.prototype.hasOwnProperty.call(frontmatter, key), `template frontmatter has ${key}`).toBe(true);
  }
});

afterAll(() => {
  project.cleanup();
});
