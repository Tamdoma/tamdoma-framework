import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import {
  normalizeUploadFile,
  ActionFailedError,
} from '../../scripts/cdp-core.mjs';

const workspaceRoot = mkdtempSync(join(tmpdir(), 'browser-core-upload-'));
const fixturesDir = join(workspaceRoot, 'fixtures');
mkdirSync(fixturesDir, { recursive: true });
writeFileSync(join(fixturesDir, 'report.txt'), 'fixture');

after(() => {
  rmSync(workspaceRoot, { recursive: true, force: true });
});

function isActionFailedWith(messagePattern) {
  return (error) => error instanceof ActionFailedError && messagePattern.test(error.message);
}

test('normalizeUploadFile accepts existing workspace-relative path', () => {
  const result = normalizeUploadFile({
    selector: 'input[type="file"]',
    path: 'fixtures/report.txt',
  }, workspaceRoot);
  assert.deepEqual(result, {
    selector: 'input[type="file"]',
    absolutePath: resolve(workspaceRoot, 'fixtures/report.txt'),
  });
});

test('normalizeUploadFile rejects absolute path', () => {
  assert.throws(
    () => normalizeUploadFile({
      selector: 'input[type="file"]',
      path: resolve(workspaceRoot, 'fixtures/report.txt'),
    }, workspaceRoot),
    isActionFailedWith(/path must be workspace-relative/)
  );
});

test('normalizeUploadFile rejects traversal outside workspace', () => {
  assert.throws(
    () => normalizeUploadFile({
      selector: 'input[type="file"]',
      path: '../escape.txt',
    }, workspaceRoot),
    isActionFailedWith(/path escapes workspace root/)
  );
});

test('normalizeUploadFile rejects missing workspace-relative file', () => {
  assert.throws(
    () => normalizeUploadFile({
      selector: 'input[type="file"]',
      path: 'fixtures/missing.txt',
    }, workspaceRoot),
    isActionFailedWith(/path does not exist: fixtures\/missing\.txt|path does not exist: fixtures\\missing\.txt/)
  );
});

test('normalizeUploadFile rejects blank or missing path', () => {
  assert.throws(
    () => normalizeUploadFile({
      selector: 'input[type="file"]',
      path: '   ',
    }, workspaceRoot),
    isActionFailedWith(/path required/)
  );
  assert.throws(
    () => normalizeUploadFile({ selector: 'input[type="file"]' }, workspaceRoot),
    isActionFailedWith(/path required/)
  );
});

test('normalizeUploadFile rejects missing selector', () => {
  assert.throws(
    () => normalizeUploadFile({ path: 'fixtures/report.txt' }, workspaceRoot),
    isActionFailedWith(/selector required/)
  );
});
