import { test } from 'node:test';
import assert from 'node:assert/strict';

import { resolveChromeBinary } from '../../scripts/render.mjs';
import { RenderFailedError } from '../../scripts/cdp-core.mjs';

test('resolveChromeBinary prefers CHROME_PATH override when it exists', () => {
  const out = resolveChromeBinary({
    env: { CHROME_PATH: '/custom/chrome' },
    platform: 'linux',
    fsExists: (path) => path === '/custom/chrome',
    pathProbe: () => undefined,
  });
  assert.equal(out, '/custom/chrome');
});

test('resolveChromeBinary uses macOS well-known paths in order', () => {
  const seen = [];
  const out = resolveChromeBinary({
    env: {},
    platform: 'darwin',
    fsExists: (path) => {
      seen.push(path);
      return path === '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary';
    },
    pathProbe: () => undefined,
  });
  assert.equal(out, '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary');
  assert.equal(
    seen[0],
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  );
});

test('resolveChromeBinary uses Windows well-known paths in order', () => {
  const out = resolveChromeBinary({
    env: {
      ProgramFiles: 'C:\\Program Files',
      'ProgramFiles(x86)': 'C:\\Program Files (x86)',
      LOCALAPPDATA: 'C:\\Users\\me\\AppData\\Local',
    },
    platform: 'win32',
    fsExists: (path) => path === 'C:\\Users\\me\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe',
    pathProbe: () => undefined,
  });
  assert.equal(out, 'C:\\Users\\me\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe');
});

test('resolveChromeBinary probes Linux PATH candidates in order', () => {
  const names = [];
  const out = resolveChromeBinary({
    env: {},
    platform: 'linux',
    fsExists: () => false,
    pathProbe: (name) => {
      names.push(name);
      return name === 'chromium' ? '/usr/bin/chromium' : undefined;
    },
  });
  assert.equal(out, '/usr/bin/chromium');
  assert.deepEqual(names, [
    'google-chrome-stable',
    'google-chrome',
    'chromium-browser',
    'chromium',
  ]);
});

test('resolveChromeBinary throws chrome_binary_not_found when discovery exhausts', () => {
  assert.throws(
    () => resolveChromeBinary({
      env: {},
      platform: 'linux',
      fsExists: () => false,
      pathProbe: () => undefined,
    }),
    (err) => err instanceof RenderFailedError && err.code === 'chrome_binary_not_found'
  );
});
