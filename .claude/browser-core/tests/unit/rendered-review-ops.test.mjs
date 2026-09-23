import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ActionFailedError,
  normalizeEmulateMedia,
  normalizeSetScriptEnabled,
  normalizeWheel,
} from '../../scripts/cdp-core.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = resolve(HERE, '..', '..', 'scripts', 'cdp-core.mjs');

/**
 * @param {RegExp} messagePattern
 * @returns {(error: unknown) => boolean}
 */
function isActionFailedWith(messagePattern) {
  return (error) => error instanceof ActionFailedError && messagePattern.test(error.message);
}

test('normalizeEmulateMedia accepts reduced-motion and none', () => {
  assert.deepEqual(normalizeEmulateMedia({ value: 'reduced-motion' }), { value: 'reduced-motion' });
  assert.deepEqual(normalizeEmulateMedia({ value: 'none' }), { value: 'none' });
});

test('normalizeSetScriptEnabled accepts boolean-like flags', () => {
  assert.deepEqual(normalizeSetScriptEnabled({ enabled: 'true' }), { enabled: true });
  assert.deepEqual(normalizeSetScriptEnabled({ enabled: 'false' }), { enabled: false });
  assert.deepEqual(normalizeSetScriptEnabled({ enabled: true }), { enabled: true });
});

test('normalizeWheel accepts finite deltas', () => {
  assert.deepEqual(normalizeWheel({ dx: '10', dy: '-20' }), { dx: 10, dy: -20 });
  assert.deepEqual(normalizeWheel({ dx: 0, dy: 480.5 }), { dx: 0, dy: 480.5 });
});

test('normalizeEmulateMedia rejects a bad media value', () => {
  assert.throws(
    () => normalizeEmulateMedia({ value: 'dark' }),
    isActionFailedWith(/value must be reduced-motion or none/)
  );
});

test('normalizeSetScriptEnabled rejects a non-boolean flag', () => {
  assert.throws(
    () => normalizeSetScriptEnabled({ enabled: 'yes' }),
    isActionFailedWith(/enabled must be true or false/)
  );
});

test('normalizeWheel rejects non-finite deltas', () => {
  assert.throws(
    () => normalizeWheel({ dx: 'abc', dy: 10 }),
    isActionFailedWith(/dx must be a finite number/)
  );
  assert.throws(
    () => normalizeWheel({ dx: 10 }),
    isActionFailedWith(/dy must be a finite number/)
  );
});

test('rendered-review ops are treated as target-scoped commands', () => {
  for (const cmd of ['emulate_media', 'set_script_enabled', 'wheel']) {
    const result = spawnSync(process.execPath, [SCRIPT, cmd], { encoding: 'utf8' });
    assert.notEqual(result.status, 0, cmd);
    assert.match(result.stderr, /target ID required/, cmd);
    assert.doesNotMatch(result.stderr, /Unknown command/, cmd);
  }
});
