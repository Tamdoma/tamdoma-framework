import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'remote-image-proxy-control-'));
const helper = path.join(root, 'fixture-install.mjs');
const marker = path.join(root, 'fetch-completed');
const fixtureInstaller = pathToFileURL(
  path.resolve(sourceDir, '../../../_shared/libraries/fixture-install/index.mjs'),
).href;

try {
  fs.writeFileSync(helper, `
import fs from 'node:fs';
import path from 'node:path';
import { createFixtureRoot as install } from ${JSON.stringify(fixtureInstaller)};
export function createFixtureRoot(source, options) {
  const fixture = install(source, options);
  const page = path.join(fixture.fixtureDir, 'test/remote-image/site/src/pages/index.astro');
  const attempt = ${JSON.stringify(`
await fetch(shopifyPlain, { signal: AbortSignal.timeout(500) }).catch((error) => {
  if (!(error instanceof TypeError) && error.name !== 'TimeoutError') throw error;
});
const { writeFileSync } = await import('node:fs');
writeFileSync(${JSON.stringify(marker)}, 'complete');
`)};
  fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace(${JSON.stringify('\n---\n<html')}, attempt + ${JSON.stringify('\n---\n<html')}));
  return fixture;
}
`);
  const result = spawnSync(process.execPath, [path.join(sourceDir, 'run.js')], {
    env: {
      ...process.env,
      FIXTURE_INSTALL_HELPER: helper,
      NODE_USE_ENV_PROXY: '1',
    },
    encoding: 'utf8',
    timeout: 300_000,
  });
  if (result.error) throw result.error;
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  assert.equal(fs.readFileSync(marker, 'utf8'), 'complete');
  assert.equal(result.status, 1, 'a build-time image fetch must fail the no-request proof');
  console.log('remote-image proxy control: attempted fetch rejected');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
