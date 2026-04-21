import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ActionFailedError,
  normalizeSetViewport,
  normalizeSetUserAgent,
  normalizeEmulateDevice,
} from '../../scripts/cdp-core.mjs';

/**
 * @param {RegExp} messagePattern
 * @returns {(error: unknown) => boolean}
 */
function isActionFailedWith(messagePattern) {
  return (error) => error instanceof ActionFailedError && messagePattern.test(error.message);
}

test('normalizeSetViewport defaults deviceScaleFactor and mobile', () => {
  assert.deepEqual(normalizeSetViewport({
    width: '390',
    height: '844',
  }), {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: false,
  });
});

test('normalizeSetViewport rejects invalid width', () => {
  assert.throws(
    () => normalizeSetViewport({ width: 'abc', height: '844' }),
    isActionFailedWith(/width must be a positive integer/)
  );
});

test('normalizeSetUserAgent accepts a direct string input', () => {
  assert.deepEqual(
    normalizeSetUserAgent('Mozilla/5.0 Example'),
    { userAgent: 'Mozilla/5.0 Example' }
  );
});

test('normalizeSetUserAgent validates optional metadata', () => {
  const result = normalizeSetUserAgent({
    userAgent: 'Mozilla/5.0 Example',
    userAgentMetadata: {
      architecture: 'x86',
      bitness: '64',
      brands: [{ brand: 'Chromium', version: '147' }],
      fullVersionList: [{ brand: 'Chromium', version: '147.0.7727.57' }],
      mobile: false,
      model: '',
      platform: 'Windows',
      platformVersion: '19.0.0',
      wow64: false,
    },
  });
  assert.equal(result.userAgent, 'Mozilla/5.0 Example');
  assert.equal(result.userAgentMetadata?.platform, 'Windows');
});

test('normalizeEmulateDevice parses a JSON device spec', () => {
  const result = normalizeEmulateDevice(JSON.stringify({
    width: 390,
    height: 844,
    deviceScaleFactor: 3,
    mobile: true,
    userAgent: 'Mozilla/5.0 Mobile Example',
    touch: true,
    maxTouchPoints: 5,
  }));
  assert.deepEqual(result, {
    width: 390,
    height: 844,
    deviceScaleFactor: 3,
    mobile: true,
    userAgent: 'Mozilla/5.0 Mobile Example',
    userAgentMetadata: undefined,
    touch: true,
    maxTouchPoints: 5,
  });
});

test('normalizeEmulateDevice rejects invalid JSON', () => {
  assert.throws(
    () => normalizeEmulateDevice('{not json}'),
    isActionFailedWith(/device spec must be valid JSON/)
  );
});
