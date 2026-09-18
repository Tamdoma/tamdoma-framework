import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, test as runTest, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { extractFrontmatter, isFrontmatterError, splitFrontmatter } from '../infrastructure/frontmatter-utils';
import { readCoversLogFrontmatter } from '../posttool/posttool-read';

const SOURCE_ROOT = path.resolve(__dirname, '..', '..', '..');
const project = createTempProjectRoot('posttool-read-');
const TEMP_ROOT = project.root;
const HOOK_PATH = path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-read.ts');

const {
  getAllPendingLogReads,
  invalidateCache,
  readHookState,
  setPendingLogRead
} = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');

const {
  normalizeRepoRelative
} = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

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

function readAcknowledgments(): Record<string, string> {
  invalidateCache();
  return readHookState(true).read_acknowledgments || {};
}

function sha256Hex(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

function summaryLastNonEmpty(content: string): string | null {
  const lines = content.split('\n');
  const summaryIdx = lines.findIndex((line) => line.trim() === '## Summary');
  if (summaryIdx === -1) return null;
  const after = lines.slice(summaryIdx + 1);
  const nextHeading = after.findIndex((line) => line.startsWith('## '));
  const region = nextHeading === -1 ? after : after.slice(0, nextHeading);
  const nonEmpty = region.filter((line) => line.trim() !== '');
  return nonEmpty.length > 0 ? nonEmpty[nonEmpty.length - 1].trim() : null;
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

test('covering full read records a content-hash acknowledgment', () => {
  writeLog();
  const result = runRead({});
  expect(result.status, `ack full read exit: ${result.stderr}`).toBe(0);
  expect(readAcknowledgments()[normalizeRepoRelative(LOG_REL)], 'ack hash matches disk bytes').toBe(sha256Hex(FRONTMATTER_LOG));
});

test('bounded covering read records a content-hash acknowledgment', () => {
  writeLog();
  const result = runRead({ offset: 1, limit: 6 });
  expect(result.status, `ack covering read exit: ${result.stderr}`).toBe(0);
  expect(readAcknowledgments()[normalizeRepoRelative(LOG_REL)], 'bounded covering ack').toBe(sha256Hex(FRONTMATTER_LOG));
});

test('offset read records no acknowledgment', () => {
  writeLog();
  const result = runRead({ offset: 7 });
  expect(result.status, `ack offset exit: ${result.stderr}`).toBe(0);
  expect(readAcknowledgments()[normalizeRepoRelative(LOG_REL)], 'offset records nothing').toBe(undefined);
});

test('limit-short read records no acknowledgment', () => {
  writeLog();
  const result = runRead({ offset: 1, limit: 3 });
  expect(result.status, `ack limit-short exit: ${result.stderr}`).toBe(0);
  expect(readAcknowledgments()[normalizeRepoRelative(LOG_REL)], 'limit-short records nothing').toBe(undefined);
});

test('unreadable file records no acknowledgment', () => {
  const result = runRead({});
  expect(result.status, `ack unreadable exit: ${result.stderr}`).toBe(0);
  expect(readAcknowledgments()[normalizeRepoRelative(LOG_REL)], 'unreadable records nothing').toBe(undefined);
});

test('unchanged-hash read does not rewrite state', () => {
  writeLog();
  const statePath = path.join(TEMP_ROOT, '.spec', 'orchestrator', '.hook-state.json');
  const backupPath = statePath + '.bak';
  const first = runRead({});
  expect(first.status, `first ack exit: ${first.stderr}`).toBe(0);
  expect(readAcknowledgments()[normalizeRepoRelative(LOG_REL)], 'first ack recorded').toBe(sha256Hex(FRONTMATTER_LOG));
  expect(fs.existsSync(statePath), 'state exists after first ack').toBe(true);
  expect(fs.existsSync(backupPath), 'no backup after first ack').toBe(false);
  const pinned = new Date('2020-01-01T00:00:00.000Z');
  fs.utimesSync(statePath, pinned, pinned);
  const second = runRead({});
  expect(second.status, `second ack exit: ${second.stderr}`).toBe(0);
  expect(readAcknowledgments()[normalizeRepoRelative(LOG_REL)], 'ack unchanged').toBe(sha256Hex(FRONTMATTER_LOG));
  expect(fs.existsSync(backupPath), 'second identical read writes no backup').toBe(false);
  expect(fs.statSync(statePath).mtimeMs, 'second identical read touches nothing').toBe(pinned.getTime());
});

test('batch-log fixtures carry the contract shape and covering reads', () => {
  const cases = [
    { name: 'complete', status: 'success', result: 'DONE', coverage: 'Coverage: complete' },
    { name: 'partial', status: 'partial', result: 'PARTIAL', coveragePrefix: 'Coverage: residue:' },
    { name: 'failed', status: 'failed', result: 'FAILED', coverage: 'Coverage: complete' }
  ] as const;
  for (const fixture of cases) {
    const fixturePath = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'batch-logs', `${fixture.name}.md`);
    expect(fs.existsSync(fixturePath), `${fixture.name} fixture exists`).toBe(true);
    const content = fs.readFileSync(fixturePath, 'utf8');
    const frontmatter = extractFrontmatter(content);
    expect(frontmatter !== null && !isFrontmatterError(frontmatter), `${fixture.name} frontmatter parses`).toBe(true);
    for (const key of ['skill', 'task', 'started', 'completed', 'status', 'result', 'written', 'failed', 'warnings']) {
      expect(Object.prototype.hasOwnProperty.call(frontmatter, key), `${fixture.name} has ${key}`).toBe(true);
    }
    expect((frontmatter as Record<string, unknown>).status, `${fixture.name} status`).toBe(fixture.status);
    expect((frontmatter as Record<string, unknown>).result, `${fixture.name} result`).toBe(fixture.result);
    const routeIdx = content.indexOf('Route: whole-skill');
    const summaryIdx = content.indexOf('## Summary');
    expect(routeIdx !== -1 && summaryIdx !== -1 && routeIdx < summaryIdx, `${fixture.name} Route before Summary`).toBe(true);
    const last = summaryLastNonEmpty(content);
    if ('coverage' in fixture) {
      expect(last, `${fixture.name} Coverage last line`).toBe(fixture.coverage);
    } else {
      expect(last?.startsWith(fixture.coveragePrefix), `${fixture.name} Coverage residue`).toBe(true);
      expect((last?.length ?? 0) > fixture.coveragePrefix.length, `${fixture.name} residue has unit`).toBe(true);
    }
    const split = splitFrontmatter(content);
    expect(split !== null, `${fixture.name} splits frontmatter`).toBe(true);
    const frontmatterEndLine = split!.frontmatter.split('\n').length + 2;
    expect(readCoversLogFrontmatter(fixturePath, { offset: 1, limit: frontmatterEndLine }), `${fixture.name} bounded covering read`).toBe(true);
    expect(readCoversLogFrontmatter(fixturePath, { offset: 1, limit: frontmatterEndLine - 1 }), `${fixture.name} short read fails`).toBe(false);
  }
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
