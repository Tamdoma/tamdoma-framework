// Standalone e2e runner for the mpa-navigation fixture: fixture install,
// astro build, dist server, playwright — without the gate suite. Used by the
// bfcache lifecycle leaf as its criterion proof and as the deliberate-break
// rerun on a fixture switched back to `document` bindings.
// Run: node run-e2e.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { run, createServer } from './e2e-shared.mjs';

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
const { createFixtureRoot } = await import(
  process.env.FIXTURE_INSTALL_HELPER ?? '../../../_shared/libraries/fixture-install/index.mjs'
);
const fx = createFixtureRoot(sourceDir, { installs: ['.'] });
process.on('exit', () => fx.dispose());
const here = fx.fixtureDir;
const distDir = path.join(here, 'dist-mpa');
const browserHelper = process.env.TAMDOMA_BROWSER_HELPER
  ?? path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs');

async function main() {
  fs.rmSync(path.join(here, '.astro'), { recursive: true, force: true });
  console.log('mpa-e2e: astro build...');
  const build = await run('bunx', ['astro', 'build'], { cwd: here, env: { ...process.env, SITE: 'http://localhost' } });
  process.stdout.write(build.stdout);
  process.stderr.write(build.stderr);
  if (build.code !== 0) { console.error('mpa-e2e: astro build failed'); process.exit(1); }

  const server = createServer(distDir);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const port = server.address().port;
  const baseUrl = 'http://127.0.0.1:' + port;
  console.log('mpa-e2e: serving dist on ' + baseUrl);

  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mpa-e2e-'));
  const spec = await run('bunx', ['playwright', 'test', '--project=chromium', '--output=' + outputDir], {
    cwd: here,
    env: { ...process.env, MPA_BASE_URL: baseUrl, TAMDOMA_BROWSER_HELPER: browserHelper },
  });
  process.stdout.write(spec.stdout);
  process.stderr.write(spec.stderr);
  await new Promise((resolve) => server.close(() => resolve()));
  if (spec.code !== 0) { console.error('mpa-e2e: FAILED'); process.exit(1); }
  console.log('mpa-e2e: ok');
}

main().catch((e) => { console.error(e); process.exit(1); });
