import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const { checkSiteUrl } = require('../scripts/lib/architecture/site-url-check.js');

const fixtureProject = (name) => {
  const projectPath = fs.mkdtempSync(path.join(os.tmpdir(), 'site-url-env-' + name + '-'));
  fs.cpSync(path.join(here, 'site-url-fixtures', name), projectPath, { recursive: true });
  fs.copyFileSync(path.join(here, '..', 'kit', 'pattern-site-url.cjs'), path.join(projectPath, 'site-url.cjs'));
  return projectPath;
};

describe('criterion 4: committed .env.production may hold only SITE', () => {
  test.each([
    ['env-foreign-key', false],
    ['env-bare-line', false],
    ['env-site-only', true],
  ])('%s -> ok=%s', (name, expectedOk) => {
    const projectPath = fixtureProject(name);
    try {
      const result = checkSiteUrl(projectPath);
      expect(result.ok).toBe(expectedOk);
      if (!expectedOk) expect(result.message).not.toContain('kit contract');
    } finally {
      fs.rmSync(projectPath, { recursive: true, force: true });
    }
  });
});
