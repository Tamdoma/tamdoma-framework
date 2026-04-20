import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, sep } from 'node:path';

const KEY = 'BROWSER_CORE_RUNTIME_DIR';
const originalValue = process.env[KEY];
const originalAbsent = !(KEY in process.env);

/** @param {string} cacheKey */
async function loadCore(cacheKey) {
  return import('../../scripts/cdp-core.mjs?t=' + cacheKey);
}

function restoreEnv() {
  if (originalAbsent) delete process.env[KEY];
  else process.env[KEY] = originalValue;
}

after(restoreEnv);

test('RUNTIME_DIR falls back to default when env var is unset', async () => {
  delete process.env[KEY];
  try {
    const core = await loadCore('a');
    assert.ok(
      core.RUNTIME_DIR.includes('.tamdoma' + sep + 'browser-core' + sep + 'runtime'),
      `expected default path, got ${core.RUNTIME_DIR}`,
    );
  } finally {
    restoreEnv();
  }
});

test('RUNTIME_DIR honors absolute override and creates the directory', async () => {
  const dir = mkdtempSync(resolve(tmpdir(), 'bc-runtime-'));
  process.env[KEY] = dir;
  try {
    const core = await loadCore('b');
    assert.equal(core.RUNTIME_DIR, resolve(dir));
    assert.equal(existsSync(dir), true);
    if (process.platform !== 'win32') {
      assert.ok(
        core.sockPath('abcd1234').startsWith(resolve(dir)),
        `sockPath should be rooted at override on POSIX, got ${core.sockPath('abcd1234')}`,
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
    restoreEnv();
  }
});

test('RUNTIME_DIR treats empty string as unset', async () => {
  process.env[KEY] = '';
  try {
    const core = await loadCore('c');
    assert.ok(
      core.RUNTIME_DIR.includes('.tamdoma' + sep + 'browser-core' + sep + 'runtime'),
      `expected default path, got ${core.RUNTIME_DIR}`,
    );
  } finally {
    restoreEnv();
  }
});
