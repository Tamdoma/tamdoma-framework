import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ActionFailedError,
  drainEntries,
  normalizeSetViewport,
  normalizeSetUserAgent,
  normalizeEmulateDevice,
  normalizeSetLocale,
  normalizeSetTimezone,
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

test('normalizeSetLocale derives Accept-Language from a region tag', () => {
  assert.deepEqual(normalizeSetLocale('de-DE', undefined), {
    locale: 'de-DE',
    acceptLanguage: 'de-DE,de;q=0.9',
  });
});

test('normalizeSetLocale keeps a bare language tag as-is and honors an explicit header', () => {
  assert.deepEqual(normalizeSetLocale('hr', undefined), {
    locale: 'hr',
    acceptLanguage: 'hr',
  });
  assert.deepEqual(normalizeSetLocale('hr-HR', 'hr-HR,hr;q=0.8,en;q=0.5'), {
    locale: 'hr-HR',
    acceptLanguage: 'hr-HR,hr;q=0.8,en;q=0.5',
  });
});

test('normalizeSetLocale rejects a non-BCP-47 locale', () => {
  assert.throws(
    () => normalizeSetLocale('not a locale', undefined),
    isActionFailedWith(/locale must be a BCP 47 tag/)
  );
});

test('normalizeSetTimezone accepts IANA ids and UTC and rejects garbage', () => {
  assert.deepEqual(normalizeSetTimezone('Europe/Zagreb'), { timezoneId: 'Europe/Zagreb' });
  assert.deepEqual(normalizeSetTimezone('America/Argentina/Buenos_Aires'), { timezoneId: 'America/Argentina/Buenos_Aires' });
  assert.deepEqual(normalizeSetTimezone('UTC'), { timezoneId: 'UTC' });
  assert.throws(
    () => normalizeSetTimezone('CEST+2'),
    isActionFailedWith(/timezone must be an IANA id/)
  );
});

test('locale and timezone cleanups drain on stop alongside the other override surfaces', async () => {
  /** @type {string[]} */
  const calls = [];
  const failures = await drainEntries([
    ['geolocation', 'set_geolocation', async () => { calls.push('geolocation'); }],
    ['locale', 'set_locale', async () => { calls.push('locale'); }],
    ['timezone', 'set_timezone', async () => { calls.push('timezone'); }],
    ['user_agent', 'set_user_agent', async () => { calls.push('user_agent'); }],
  ]);
  assert.deepEqual(failures, []);
  assert.deepEqual(calls, ['user_agent', 'timezone', 'locale', 'geolocation']);
});
