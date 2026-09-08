/**
 * Shared mini-harness for hook test files.
 *
 * Usage:
 *   import { test, finish } from './harness/test-harness';
 *   test('scenario produces expectation', () => { ... });
 *   await test('async scenario', async () => { ... });
 *   finish();
 *
 * test() executes the body immediately at the call site, so module-scope
 * setup interleaved between test() calls keeps its current ordering.
 * Async bodies return a promise the caller awaits at top level (Bun
 * supports top-level await), which serializes execution without a queue.
 * finish() owns the exit-code contract shared by every converted footer
 * family: exit 1 when any test failed, exit 0 otherwise.
 *
 * Importing this module installs a temp .spec sandbox when none is active,
 * so a test file run directly with `bun` can never write into the live .spec.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot, TEST_SPEC_ROOT_ENV } from '../../infrastructure/paths';

if (!process.env[TEST_SPEC_ROOT_ENV]) {
  setTestSpecRoot(fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-hooks-spec-')));
}

let passed = 0;
let failed = 0;

function recordPass(name: string): void {
  passed++;
  console.log(`  ✓ ${name}`);
}

function recordFail(name: string, error: Error): void {
  failed++;
  console.log(`  ✗ ${name}`);
  console.log(`    Error: ${error.message}`);
}

export function test(name: string, fn: () => void | Promise<void>): Promise<void> | void {
  try {
    const result = fn();
    if (result instanceof Promise) {
      return result.then(
        () => recordPass(name),
        (e) => recordFail(name, e as Error)
      );
    }
    recordPass(name);
  } catch (e) {
    recordFail(name, e as Error);
  }
}

export function finish(): never {
  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}
