import { test } from 'node:test';
import assert from 'node:assert/strict';

import { drainEntries } from '../../scripts/cdp-core.mjs';

/**
 * @param {Array<[string, string, () => Promise<void>]>} entries
 * @returns {Array<[string, string, () => Promise<void>]>}
 */
function cleanupEntries(entries) {
  return entries;
}

test('drainEntries drains a single cleanup with no failures', async () => {
  /** @type {string[]} */
  const calls = [];
  const failures = await drainEntries(cleanupEntries([
    ['geolocation', 'set_geolocation', async () => { calls.push('geolocation'); }],
  ]));
  assert.deepEqual(calls, ['geolocation']);
  assert.deepEqual(failures, []);
});

test('drainEntries drains in reverse insertion order', async () => {
  /** @type {string[]} */
  const calls = [];
  await drainEntries(cleanupEntries([
    ['device_metrics', 'set_viewport', async () => { calls.push('device_metrics'); }],
    ['user_agent', 'set_user_agent', async () => { calls.push('user_agent'); }],
    ['touch', 'emulate_device', async () => { calls.push('touch'); }],
  ]));
  assert.deepEqual(calls, ['touch', 'user_agent', 'device_metrics']);
});

test('re-registering a surface replaces the prior cleanup and preserves latest-writer order', async () => {
  /** @type {string[]} */
  const calls = [];
  /** @type {Map<string, { source_action: string, cleanup: () => Promise<void> }>} */
  const cleanups = new Map();
  cleanups.set('device_metrics', {
    source_action: 'set_viewport',
    cleanup: async () => { calls.push('old'); },
  });
  cleanups.delete('device_metrics');
  cleanups.set('device_metrics', {
    source_action: 'emulate_device',
    cleanup: async () => { calls.push('new'); },
  });
  const entries = cleanupEntries(Array.from(cleanups.entries()).map(([surface, entry]) => [
    surface,
    entry.source_action,
    entry.cleanup,
  ]));
  const failures = await drainEntries(entries);
  assert.deepEqual(calls, ['new']);
  assert.deepEqual(failures, []);
});

test('one failing cleanup does not block later cleanups and failures keep the documented shape', async () => {
  /** @type {string[]} */
  const calls = [];
  const failures = await drainEntries(cleanupEntries([
    ['geolocation', 'set_geolocation', async () => { calls.push('geolocation'); }],
    ['user_agent', 'set_user_agent', async () => { throw new Error('ua cleanup failed'); }],
    ['touch', 'emulate_device', async () => { calls.push('touch'); }],
  ]));
  assert.deepEqual(calls, ['touch', 'geolocation']);
  assert.deepEqual(failures, [{
    surface: 'user_agent',
    source_action: 'set_user_agent',
    error: 'ua cleanup failed',
  }]);
});

test('a second drain over an empty snapshot is idempotent', async () => {
  const first = await drainEntries(cleanupEntries([
    ['geolocation', 'set_geolocation', async () => {}],
  ]));
  const second = await drainEntries([]);
  assert.deepEqual(first, []);
  assert.deepEqual(second, []);
});

test('synchronous throws inside cleanup closures are captured as failures', async () => {
  const failures = await drainEntries(cleanupEntries([
    ['touch', 'emulate_device', () => { throw new Error('sync boom'); }],
  ]));
  assert.deepEqual(failures, [{
    surface: 'touch',
    source_action: 'emulate_device',
    error: 'sync boom',
  }]);
});
