#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test as runTest, finish } from './harness/test-harness';
import { assertEqual, assertContains, assertFalse } from './harness/asserts';
import { setTestSpecRoot } from '../infrastructure/paths';

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetRepo();
    fn();
  });
}

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'migrate-mode-source-'));
process.env.CLAUDE_PROJECT_DIR = tempRoot;
setTestSpecRoot(path.join(tempRoot, '.spec'));

const migrateModule = require(path.join(__dirname, '..', 'infrastructure', 'ensure-spec-exists.ts')) as {
  migrateLegacyRootMode: () => { migrated: boolean; mode: string | null };
};

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function rootStatePath(): string {
  return path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
}

function correctionsPath(): string {
  return path.join(tempRoot, '.spec', 'learnings', 'corrections.md');
}

function resetRepo(): void {
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
}

console.log('\nMode Source Migration Tests');
console.log('='.repeat(50));

try {
  test('strips legacy root mode without creating a corrections file', () => {
    writeFile(rootStatePath(), `---
mode: direct
last_updated: null
workspace: website
---

# Root State
`);

    const result = migrateModule.migrateLegacyRootMode();
    const state = fs.readFileSync(rootStatePath(), 'utf8');

    assertEqual(result.migrated, true, 'migration should run');
    assertEqual(result.mode, 'direct', 'original mode should be returned');
    assertFalse(state.includes('mode:'), 'root state mode line should be removed');
    assertContains(state, 'workspace: website', 'workspace field should be preserved');
    assertEqual(fs.existsSync(correctionsPath()), false, 'migration should not create a corrections file');
  });

  test('is idempotent on a clean root sentinel', () => {
    writeFile(rootStatePath(), `---
last_updated: null
workspace: website
---

# Root State
`);

    const result = migrateModule.migrateLegacyRootMode();

    assertEqual(result.migrated, false, 'clean root should not migrate');
    assertEqual(fs.existsSync(correctionsPath()), false, 'clean root should not create corrections log');
  });

  test('handles CRLF without leaving stray carriage returns', () => {
    writeFile(rootStatePath(), "---\r\nmode: blueprint\r\nlast_updated: null\r\nworkspace: website\r\n---\r\n\r\n# Root State\r\n");

    const result = migrateModule.migrateLegacyRootMode();
    const state = fs.readFileSync(rootStatePath(), 'utf8');

    assertEqual(result.migrated, true, 'CRLF migration should run');
    assertFalse(state.includes('\rmode:'), 'mode line should not leave a stray carriage return');
    assertFalse(state.includes('mode:'), 'mode line should be removed');
    assertContains(state, 'last_updated: null', 'following field should be preserved');
    assertEqual(
      state,
      '---\nlast_updated: null\nworkspace: website\n---\n\n# Root State\n',
      'migration should preserve the normalized body exactly'
    );
  });

  test('strips root mode again when it reappears', () => {
    writeFile(rootStatePath(), `---
mode: direct
last_updated: null
workspace: website
---

# Root State
`);

    const firstResult = migrateModule.migrateLegacyRootMode();
    writeFile(rootStatePath(), `---
mode: direct
last_updated: null
workspace: website
---

# Root State
`);

    const secondResult = migrateModule.migrateLegacyRootMode();
    const state = fs.readFileSync(rootStatePath(), 'utf8');

    assertEqual(firstResult.migrated, true, 'first legacy encounter should migrate');
    assertEqual(secondResult.migrated, true, 'second legacy encounter should migrate again');
    assertEqual(secondResult.mode, 'direct', 'second encounter should report observed mode');
    assertFalse(state.includes('mode:'), 'reintroduced root mode should be stripped again');
    assertEqual(fs.existsSync(correctionsPath()), false, 'repeated migration should not create a corrections file');
  });
} finally {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
}

finish();
