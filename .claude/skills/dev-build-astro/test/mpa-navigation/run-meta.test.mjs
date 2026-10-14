// Meta-test for run.js: copies the fixture root to an os.tmpdir() scratch
// (outside any git repo), corrupts two cases, runs run.js as a child
// process, and asserts exit != 0 with both gate failures named in output.
// Run: node run-meta.test.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const EXCLUDED = new Set(['node_modules', 'dist', '.astro', 'test-results', '.emdash'].map((name) => path.join(here, name)));

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'mpa-meta-'));
try {
  fs.cpSync(here, scratch, { recursive: true, filter: (src) => !EXCLUDED.has(src) });
  fs.symlinkSync(path.join(here, 'node_modules'), path.join(scratch, 'node_modules'));

  // Corruption 1: a custom composition map violating the component-ID
  // contract (verify-composition-coverage.js requires /^comp-[a-z0-9-]+$/)
  // -> 'gate failed: composition-coverage'. The fixture ships no custom
  // maps, so removing the directory produces zero sections and no
  // violation; the map must be planted invalid.
  fs.mkdirSync(path.join(scratch, 'composition-maps', 'custom'), { recursive: true });
  fs.writeFileSync(
    path.join(scratch, 'composition-maps', 'custom', 'bad-page.json'),
    JSON.stringify({ sections: [{ component: 'BAD ID!', order: 1 }] }) + '\n',
  );
  // Corruption 2: analytics-id, consent-lifecycle and script-execution lose
  // their analytics config -> 'gate failed: analytics-id'.
  fs.rmSync(path.join(scratch, 'analytics-config.yaml'), { force: true });

  const res = spawnSync('node', [path.join(scratch, 'run.js')], {
    cwd: scratch,
    encoding: 'utf8',
    timeout: 600_000,
    // The copied run.js cannot resolve the shared fixture-install helper by
    // its relative path from scratch; point it at the real helper.
    env: {
      ...process.env,
      FIXTURE_INSTALL_HELPER: path.resolve(here, '../../../_shared/libraries/fixture-install/index.mjs'),
      // Same story for the browser-owner helper run.js forwards to the
      // playwright spawn; the copied config cannot resolve it relatively.
      TAMDOMA_BROWSER_HELPER: path.resolve(here, '../../../_shared/libraries/browser-owner/index.mjs'),
      MPA_SCRIPTS_DIR: path.resolve(here, '../../scripts'),
    },
  });
  const output = (res.stdout || '') + (res.stderr || '');
  const missing = [];
  if (res.status === 0) missing.push('exit code is 0, want non-zero');
  if (output.includes('MODULE_NOT_FOUND')) missing.push('a verifier module failed to load');
  if (!output.includes('ANALYTICS_ID_CONFIG_NOT_FOUND')) missing.push('analytics verifier did not detect the removed config');
  for (const name of ['gate failed: composition-coverage', 'gate failed: analytics-id']) {
    if (!output.includes(name)) missing.push('output missing ' + JSON.stringify(name));
  }
  if (missing.length > 0) {
    console.error('[FAIL] run-meta: ' + missing.join('; '));
    console.error(output.split('\n').slice(-40).join('\n'));
    process.exit(1);
  }
  console.log('[PASS] run-meta: corrupted run.js reports both gate failures');
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
