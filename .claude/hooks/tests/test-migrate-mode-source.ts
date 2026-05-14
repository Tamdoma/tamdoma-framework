#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    resetRepo();
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (error) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(error as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertContains(actual: string, expected: string, message: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`${message}: expected ${JSON.stringify(actual)} to include ${JSON.stringify(expected)}`);
  }
}

function assertFalse(actual: unknown, message: string): void {
  if (actual) {
    throw new Error(`${message}: expected falsy value`);
  }
}

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'migrate-mode-source-'));
process.env.CLAUDE_PROJECT_DIR = tempRoot;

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
  test('strips legacy root mode and logs original value', () => {
    writeFile(rootStatePath(), `---
mode: direct
last_updated: null
workspace: website
---

# Root State
`);

    const result = migrateModule.migrateLegacyRootMode();
    const state = fs.readFileSync(rootStatePath(), 'utf8');
    const corrections = fs.readFileSync(correctionsPath(), 'utf8');

    assertEqual(result.migrated, true, 'migration should run');
    assertEqual(result.mode, 'direct', 'original mode should be returned');
    assertFalse(state.includes('mode:'), 'root state mode line should be removed');
    assertContains(state, 'workspace: website', 'workspace field should be preserved');
    assertContains(corrections, 'MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD |', 'correction entry should carry stable code');
    assertContains(corrections, 'stripped mode: direct', 'correction entry should record original mode');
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
  });

  test('does not re-migrate after the legacy correction marker exists', () => {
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
    const corrections = fs.readFileSync(correctionsPath(), 'utf8');

    assertEqual(firstResult.migrated, true, 'first legacy encounter should migrate');
    assertEqual(secondResult.migrated, false, 'second legacy encounter should not be auto-healed');
    assertEqual(secondResult.mode, 'direct', 'second encounter should report observed mode');
    assertContains(state, 'mode: direct', 'reintroduced root mode should remain for enforcement to block');
    assertEqual(corrections.match(/MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD \|/g)?.length, 1, 'correction marker should be written once');
  });
} finally {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
}

console.log('\n' + '='.repeat(50));
console.log(`Mode Source Migration Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
