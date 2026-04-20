import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeGeolocationOverride,
  ActionFailedError,
} from '../../scripts/cdp-core.mjs';

function isActionFailedWith(messagePattern) {
  return (error) => error instanceof ActionFailedError && messagePattern.test(error.message);
}

test('normalizeGeolocationOverride parses string coordinates and defaults accuracy', () => {
  const result = normalizeGeolocationOverride({
    latitude: '30.2672',
    longitude: '-97.7431',
  });
  assert.deepEqual(result, {
    latitude: 30.2672,
    longitude: -97.7431,
    accuracy: 100,
  });
});

test('normalizeGeolocationOverride accepts explicit integer accuracy', () => {
  const result = normalizeGeolocationOverride({
    latitude: 30.2672,
    longitude: -97.7431,
    accuracy: '25',
  });
  assert.equal(result.accuracy, 25);
});

test('normalizeGeolocationOverride rejects non-finite latitude', () => {
  assert.throws(
    () => normalizeGeolocationOverride({ latitude: 'not-a-number', longitude: '-97.7431' }),
    isActionFailedWith(/latitude must be a finite number/)
  );
});

test('normalizeGeolocationOverride rejects latitude with trailing characters', () => {
  assert.throws(
    () => normalizeGeolocationOverride({ latitude: '30.2672abc', longitude: '-97.7431' }),
    isActionFailedWith(/latitude must be a finite number/)
  );
});

test('normalizeGeolocationOverride rejects malformed longitude string', () => {
  assert.throws(
    () => normalizeGeolocationOverride({ latitude: '30.2672', longitude: '-97.7431.1' }),
    isActionFailedWith(/longitude must be a finite number/)
  );
});

test('normalizeGeolocationOverride rejects blank coordinate string', () => {
  assert.throws(
    () => normalizeGeolocationOverride({ latitude: ' ', longitude: '-97.7431' }),
    isActionFailedWith(/latitude must be a finite number/)
  );
});

test('normalizeGeolocationOverride rejects non-positive accuracy', () => {
  assert.throws(
    () => normalizeGeolocationOverride({ latitude: '30.2672', longitude: '-97.7431', accuracy: '0' }),
    isActionFailedWith(/accuracy must be a positive integer/)
  );
});

test('normalizeGeolocationOverride rejects accuracy with trailing characters', () => {
  assert.throws(
    () => normalizeGeolocationOverride({ latitude: '30.2672', longitude: '-97.7431', accuracy: '100abc' }),
    isActionFailedWith(/accuracy must be a positive integer/)
  );
});
