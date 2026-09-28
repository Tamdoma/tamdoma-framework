import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const JSCONFIG = resolve(HERE, '..', '..', 'jsconfig.json');

test('jsconfig.json is valid JSON with expected compilerOptions', () => {
  const raw = readFileSync(JSCONFIG, 'utf8');
  const config = JSON.parse(raw);
  assert.equal(typeof config.compilerOptions, 'object');
  assert.ok(config.compilerOptions !== null);
  assert.equal(config.compilerOptions.moduleResolution, 'node');
});
