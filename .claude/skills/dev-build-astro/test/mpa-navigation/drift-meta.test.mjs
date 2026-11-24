// Drift meta-test for run.js: copies the fixture to a scratch root, corrupts
// the motion observer, the layout's lifecycle script, and the typed mobile
// nav copy, and asserts run.js exits non-zero naming KIT_OBSERVER_DRIFT,
// KIT_LIFECYCLE_DRIFT and KIT_MOBILE_NAV_DRIFT. The drift
// checks run before any build, so the child exits early.
// Run: node drift-meta.test.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const EXCLUDED = new Set(['node_modules', 'dist', '.astro', 'test-results', '.emdash'].map((name) => path.join(here, name)));

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'mpa-drift-'));
try {
  fs.cpSync(here, scratch, { recursive: true, filter: (src) => !EXCLUDED.has(src) });
  fs.symlinkSync(path.join(here, 'node_modules'), path.join(scratch, 'node_modules'));

  const observer = path.join(scratch, 'src', 'scripts', 'motion-observer.js');
  fs.writeFileSync(observer, fs.readFileSync(observer, 'utf8') + '\n// planted drift\n');
  const layout = path.join(scratch, 'src', 'layouts', 'BaseLayout.astro');
  const layoutText = fs.readFileSync(layout, 'utf8');
  if (!layoutText.includes('initMotion();')) {
    console.error('[FAIL] drift-meta: fixture layout carries no lifecycle script to corrupt');
    process.exit(1);
  }
  fs.writeFileSync(layout, layoutText.replace('initMotion();', 'initMotion(); /* drift */'));
  const mobileNav = path.join(scratch, 'src', 'components', 'TypedMobileNav.astro');
  fs.writeFileSync(mobileNav, fs.readFileSync(mobileNav, 'utf8') + '\n<!-- planted drift -->');

  const res = spawnSync('node', [path.join(scratch, 'run.js')], {
    cwd: scratch,
    encoding: 'utf8',
    timeout: 120_000,
    env: {
      ...process.env,
      FIXTURE_INSTALL_HELPER: path.resolve(here, '../../../_shared/libraries/fixture-install/index.mjs'),
      TAMDOMA_BROWSER_HELPER: path.resolve(here, '../../../_shared/libraries/browser-owner/index.mjs'),
      MPA_SCRIPTS_DIR: path.resolve(here, '../../scripts'),
    },
  });
  const output = (res.stdout || '') + (res.stderr || '');
  const missing = [];
  if (res.status === 0) missing.push('exit code is 0, want non-zero');
  for (const name of ['KIT_OBSERVER_DRIFT', 'KIT_LIFECYCLE_DRIFT', 'KIT_MOBILE_NAV_DRIFT']) {
    if (!output.includes(name)) missing.push('output missing ' + name);
  }
  if (missing.length > 0) {
    console.error('[FAIL] drift-meta: ' + missing.join('; '));
    console.error(output.split('\n').slice(-40).join('\n'));
    process.exit(1);
  }
  console.log('[PASS] drift-meta: corrupted observer, lifecycle script and mobile nav report all three drift errors');
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
