import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createFixtureRoot } from '../../../_shared/libraries/fixture-install/index.mjs';

const require = createRequire(import.meta.url);

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
const fx = createFixtureRoot(sourceDir, { installs: ['.'] });
process.on('exit', () => fx.dispose());
const here = fx.fixtureDir;
const skillDir = path.resolve(sourceDir, '..', '..');
const engine = path.join(skillDir, 'scripts', 'migrate-to-baseline.js');
const IGNORE = new Set(['node_modules', 'dist', '.git', '.astro']);
const EXPECTED_ROUTES = ['/', '/about', '/contact'];
const EXPECTED_FORMS = {
  '/contact': [{ action: '/contact', method: 'post', fields: ['email', 'message'] }],
};

const POSITIVES = [
  {
    name: 'origin-astro5',
    scriptsApplied: true,
    cspApplied: true,
    helperLoadingApplied: false,
    changed: ['astro.config.mjs', 'package.json', 'src/content.config.ts', 'src/layouts/BaseLayout.astro'],
  },
  {
    name: 'origin-astro6',
    // 6.4.7 rejects experimental.csp (strict config object without the key),
    // so this fixture carries no CSP block and the step is a no-op. The
    // scripts step applies because the fixture lacks the `check` script.
    scriptsApplied: true,
    cspApplied: false,
    helperLoadingApplied: false,
    changed: ['package.json', 'src/content.config.ts', 'src/layouts/BaseLayout.astro'],
  },
  {
    // Helper bindings arrive as ESM imports (the pre-fix kit shape): the
    // helperLoading step rewrites them into one createRequire block.
    name: 'origin-astro5-esm',
    scriptsApplied: true,
    cspApplied: false,
    helperLoadingApplied: true,
    changed: ['astro.config.mjs', 'package.json', 'src/content.config.ts', 'src/layouts/BaseLayout.astro'],
  },
];

// A project already on the current baseline: every step reports applied=false
// and the emitted patch is empty — the idempotent second-run case.
const NOOP = [
  { name: 'origin-migrated' },
];

const NEGATIVES = [
  { name: 'origin-missing-scripts', code: 'PREFLIGHT_NO_BUILD_SCRIPT', file: 'package.json' },
  { name: 'origin-half-upgraded', code: 'MIGRATION_ORIGIN_UNBUILDABLE', file: null },
  { name: 'origin-unrecognized-config', code: 'PREFLIGHT_UNRECOGNIZED_SHAPE', file: 'astro.config.mjs' },
  // Helper bindings through a bare `require` (no createRequire binding) match
  // neither accepted helper-loading form: preflight refuses.
  { name: 'origin-bare-require', code: 'PREFLIGHT_UNRECOGNIZED_SHAPE', file: 'astro.config.mjs' },
];

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], ...opts });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
    child.on('error', (e) => resolve({ code: 1, stdout, stderr: stderr + String(e) }));
  });
}

function snapshot(root) {
  const out = new Map();
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      const rel = path.relative(root, full).split(path.sep).join('/');
      if (IGNORE.has(rel.split('/')[0])) continue;
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile()) out.set(rel, crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex'));
    }
  }
  walk(root);
  return out;
}

function diffSnapshots(before, after) {
  const diffs = [];
  for (const [rel, hash] of before) {
    if (!after.has(rel)) diffs.push('removed: ' + rel);
    else if (after.get(rel) !== hash) diffs.push('modified: ' + rel);
  }
  for (const rel of after.keys()) {
    if (!before.has(rel)) diffs.push('added: ' + rel);
  }
  return diffs;
}

function eq(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function checkPositive(fixture, report, failures) {
  if (report.result !== 'applied') {
    failures.push('result is ' + report.result + ', want applied (halt: ' + JSON.stringify(report.halt) + ')');
    return;
  }
  if (report.routingNote !== 'routing changed to multi-page') {
    failures.push('routingNote is ' + JSON.stringify(report.routingNote));
  }
  if (!report.comparison || report.comparison.pass !== true) {
    failures.push('comparison.pass is not true: ' + JSON.stringify(report.comparison && report.comparison.diffs));
  }
  if (!eq(report.baseline.routes, EXPECTED_ROUTES)) {
    failures.push('routes: ' + JSON.stringify(report.baseline.routes));
  }
  const paths = report.baseline.sitemapUrls.map((u) => new URL(u).pathname).sort();
  if (!eq(paths, EXPECTED_ROUTES)) failures.push('sitemap paths: ' + JSON.stringify(paths));
  if (!eq(report.baseline.forms, EXPECTED_FORMS)) {
    failures.push('forms: ' + JSON.stringify(report.baseline.forms));
  }
  const baseAnalytics = report.baseline.analytics;
  const candAnalytics = report.comparison.candidate.analytics;
  if (baseAnalytics.skipped) failures.push('baseline analytics skipped');
  if (candAnalytics.skipped) failures.push('candidate analytics skipped');
  if (!eq(candAnalytics.perNavigation, baseAnalytics.perNavigation)) {
    failures.push('analytics per-navigation mismatch: ' + JSON.stringify({ baseAnalytics, candAnalytics }));
  }
  for (const obs of baseAnalytics.perNavigation || []) {
    if (!(obs.hits >= 1)) failures.push('no loader emit on ' + obs.route + ': ' + JSON.stringify(obs));
  }
  const steps = report.steps;
  for (const name of ['router', 'zImport', 'dependencies']) {
    if (!steps[name].applied) failures.push('step ' + name + ' not applied');
  }
  for (const name of ['sitemapFinalizer', 'siteUrl']) {
    if (steps[name].applied) failures.push('step ' + name + ' unexpectedly applied');
  }
  if (steps.scripts.applied !== fixture.scriptsApplied) {
    failures.push('step scripts applied=' + steps.scripts.applied + ', want ' + fixture.scriptsApplied);
  }
  if (steps.csp.applied !== fixture.cspApplied) {
    failures.push('step csp applied=' + steps.csp.applied + ', want ' + fixture.cspApplied);
  }
  if (!steps.helperLoading || steps.helperLoading.applied !== fixture.helperLoadingApplied) {
    failures.push('step helperLoading applied=' + JSON.stringify(steps.helperLoading) + ', want ' + fixture.helperLoadingApplied);
  }
  const changed = report.changedFiles.map((c) => c.file).sort();
  if (!eq(changed, [...fixture.changed].sort())) {
    failures.push('changedFiles: ' + JSON.stringify(changed));
  }
  if (report.lockfile !== 'bun.lock') failures.push('lockfile: ' + JSON.stringify(report.lockfile));
}

function checkNoop(fixture, report, failures) {
  if (report.result !== 'applied') {
    failures.push('result is ' + report.result + ', want applied (halt: ' + JSON.stringify(report.halt) + ')');
    return;
  }
  if (!report.comparison || report.comparison.pass !== true) {
    failures.push('comparison.pass is not true: ' + JSON.stringify(report.comparison && report.comparison.diffs));
  }
  const applied = Object.entries(report.steps || {})
    .filter(([, step]) => step && step.applied)
    .map(([name]) => name);
  if (applied.length !== 0) failures.push('applied steps on a migrated project: ' + JSON.stringify(applied));
  const changed = (report.changedFiles || []).map((c) => c.file);
  if (changed.length !== 0) failures.push('changedFiles on a migrated project: ' + JSON.stringify(changed));
}

// Applies the emitted migration to a clone, asserts the rewritten config
// satisfies the architecture pair checks, and reruns the apply to prove
// idempotency.
async function runApply(fixture) {
  const failures = [];
  const projectPath = path.join(here, fixture.name);
  const clone = fs.mkdtempSync(path.join(os.tmpdir(), 'version-migration-apply-' + fixture.name + '-'));
  fs.cpSync(projectPath, clone, { recursive: true });
  const { checkSitemapFinalizer, checkSiteUrl } = require(
    path.join(skillDir, 'scripts', 'verify-astro-architecture.js'));
  for (const round of [1, 2]) {
    const roundDir = fs.mkdtempSync(path.join(os.tmpdir(), 'version-migration-apply-report-'));
    const res = await run('node', [engine, clone, '--apply', '--report-dir', roundDir], { cwd: clone });
    if (res.code !== 0) {
      failures.push('apply round ' + round + ' exit ' + res.code + ': ' + res.stderr.slice(-1500));
      break;
    }
    const report = JSON.parse(fs.readFileSync(path.join(roundDir, 'migration_report.json'), 'utf8'));
    if (round === 1) checkPositive(fixture, report, failures);
    else checkNoop(fixture, report, failures);
  }
  if (failures.length === 0) {
    const finalizer = checkSitemapFinalizer(clone);
    if (!finalizer.ok) failures.push('applied config fails checkSitemapFinalizer: ' + finalizer.message);
    const site = checkSiteUrl(clone);
    if (!site.ok) failures.push('applied config fails checkSiteUrl: ' + site.message);
    const cfg = fs.readFileSync(path.join(clone, 'astro.config.mjs'), 'utf8');
    for (const helper of ['build-origin.cjs', 'sitemap-finalizer.cjs', 'page-map-writer.cjs', 'site-url.cjs']) {
      if (new RegExp("from\s+['\"]\./" + helper.replace('.', '\.') + "['\"]").test(cfg)) {
        failures.push('applied config still ESM-imports ' + helper);
      }
    }
    const requireCount = (cfg.match(/createRequire\(import\.meta\.url\)/g) || []).length;
    if (requireCount !== 1) failures.push('createRequire(import.meta.url) count: ' + requireCount);
  }
  fs.rmSync(clone, { recursive: true, force: true });
  return failures;
}

async function runNoop(fixture) {
  const failures = [];
  const projectPath = path.join(here, fixture.name);
  const before = snapshot(projectPath);
  const reportDir = fs.mkdtempSync(path.join(os.tmpdir(), 'version-migration-' + fixture.name + '-'));
  console.log('version-migration: ' + fixture.name + ' (expect no-op)...');
  const res = await run('node', [engine, projectPath, '--report-dir', reportDir], { cwd: projectPath });
  process.stdout.write(res.stdout);
  process.stderr.write(res.stderr);
  if (res.code !== 0) failures.push('engine exit ' + res.code + ', want 0');
  const reportPath = path.join(reportDir, 'migration_report.json');
  if (!fs.existsSync(reportPath)) {
    failures.push('missing migration_report.json');
  } else {
    checkNoop(fixture, JSON.parse(fs.readFileSync(reportPath, 'utf8')), failures);
  }
  for (const d of diffSnapshots(before, snapshot(projectPath))) {
    failures.push('fixture tree not byte-identical (dry-run): ' + d);
  }
  console.log('version-migration: ' + fixture.name + ' report: ' + reportPath);
  return failures;
}

async function runPositive(fixture) {
  const failures = [];
  const projectPath = path.join(here, fixture.name);
  const before = snapshot(projectPath);
  const reportDir = fs.mkdtempSync(path.join(os.tmpdir(), 'version-migration-' + fixture.name + '-'));
  console.log('version-migration: ' + fixture.name + ' (expect applied)...');
  const res = await run('node', [engine, projectPath, '--report-dir', reportDir], { cwd: projectPath });
  process.stdout.write(res.stdout);
  process.stderr.write(res.stderr);
  if (res.code !== 0) failures.push('engine exit ' + res.code + ', want 0');
  const reportPath = path.join(reportDir, 'migration_report.json');
  if (!fs.existsSync(reportPath)) {
    failures.push('missing migration_report.json');
  } else {
    checkPositive(fixture, JSON.parse(fs.readFileSync(reportPath, 'utf8')), failures);
    for (const artifact of ['migration.patch', 'bun.lock']) {
      if (!fs.existsSync(path.join(reportDir, artifact))) failures.push('missing ' + artifact);
    }
  }
  for (const d of diffSnapshots(before, snapshot(projectPath))) {
    failures.push('fixture tree not byte-identical (dry-run): ' + d);
  }
  console.log('version-migration: ' + fixture.name + ' report: ' + reportPath);
  return failures;
}

async function runNegative(fixture) {
  const failures = [];
  const projectPath = path.join(here, fixture.name);
  const before = snapshot(projectPath);
  const reportDir = fs.mkdtempSync(path.join(os.tmpdir(), 'version-migration-' + fixture.name + '-'));
  console.log('version-migration: ' + fixture.name + ' (expect ' + fixture.code + ')...');
  // A halted engine keeps its working copy, so it gets a temp dir this run
  // owns and removes.
  const engineTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'version-migration-engine-'));
  const res = await run('node', [engine, projectPath, '--report-dir', reportDir],
    { cwd: projectPath, env: { ...process.env, TMPDIR: engineTmp } });
  fs.rmSync(engineTmp, { recursive: true, force: true });
  process.stdout.write(res.stdout);
  process.stderr.write(res.stderr);
  if (res.code === 0) failures.push('engine exit 0, want non-zero halt');
  const reportPath = path.join(reportDir, 'migration_report.json');
  if (!fs.existsSync(reportPath)) {
    failures.push('missing migration_report.json');
  } else {
    const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    if (report.result !== 'halted') failures.push('result is ' + report.result + ', want halted');
    if (!report.halt || report.halt.code !== fixture.code) {
      failures.push('halt: ' + JSON.stringify(report.halt) + ', want code ' + fixture.code);
    } else if ((report.halt.file || null) !== fixture.file) {
      failures.push('halt file is ' + JSON.stringify(report.halt.file) + ', want ' + JSON.stringify(fixture.file));
    }
  }
  for (const d of diffSnapshots(before, snapshot(projectPath))) {
    failures.push('fixture tree not byte-identical after halt: ' + d);
  }
  console.log('version-migration: ' + fixture.name + ' report: ' + reportPath);
  return failures;
}

// Regression probe for the resolved-version path: bun.lock is JSONC whose
// sha512 integrity strings contain `//`, so whole-file JSON.parse after
// comment-stripping fails. The engine must read the resolved version from the
// packages entry directly — a range spec resolved above baseline is kept,
// never pinned down.
function probeBunLockResolution(failures) {
  const { stepDeps } = require(engine);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'version-migration-bunlock-'));
  fs.writeFileSync(path.join(dir, 'bun.lock'), [
    '{',
    '  "lockfileVersion": 1,',
    '  "packages": {',
    '    "astro": ["astro@7.5.0", "", {}, "sha512-ab//cd=="],',
    '  },',
    '}',
    '',
  ].join('\n'));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
    name: 'probe', type: 'module',
    dependencies: { astro: '^7.0.0' },
    engines: { node: '>=24.0.0' },
  }, null, 2));
  const baseline = {
    astro: '7.3.3', svelte: '9.0.1', svelteFramework: '5.57.0', sitemap: '3.7.4',
    sharp: '0.35.4', tailwindcss: '4.3.3', tailwindcssVite: '4.3.3',
    check: '0.9.10', typescript: '6.0.3', nodeEngine: '>=22.12.0',
  };
  const res = stepDeps(path.join(dir, 'package.json'), baseline);
  const astro = res.perPackage.astro;
  if (!astro || astro.to !== '^7.0.0') {
    failures.push('bun.lock probe: astro ' + JSON.stringify(astro) + ', want kept ^7.0.0');
  }
  const engines = res.perPackage['engines.node'];
  if (!engines || engines.to !== '>=24.0.0') {
    failures.push('bun.lock probe: engines.node ' + JSON.stringify(engines) + ', want kept >=24.0.0');
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  if (pkg.devDependencies['@astrojs/check'] !== '0.9.10' || pkg.devDependencies.typescript !== '6.0.3') {
    failures.push('bun.lock probe: check toolchain not added: ' + JSON.stringify(pkg.devDependencies));
  }
}

async function main() {
  console.log('version-migration: fixtures ' + here);
  let failed = false;
  {
    const failures = [];
    probeBunLockResolution(failures);
    if (failures.length > 0) {
      failed = true;
      console.error('version-migration: FAIL bun.lock resolution probe');
      for (const f of failures) console.error('  - ' + f);
    } else {
      console.log('version-migration: PASS bun.lock resolution probe');
    }
  }
  for (const fixture of POSITIVES) {
    const failures = await runPositive(fixture);
    if (failures.length > 0) {
      failed = true;
      console.error('version-migration: FAIL ' + fixture.name);
      for (const f of failures) console.error('  - ' + f);
    } else {
      console.log('version-migration: PASS ' + fixture.name);
    }
  }
  for (const fixture of NOOP) {
    const failures = await runNoop(fixture);
    if (failures.length > 0) {
      failed = true;
      console.error('version-migration: FAIL ' + fixture.name);
      for (const f of failures) console.error('  - ' + f);
    } else {
      console.log('version-migration: PASS ' + fixture.name);
    }
  }
  for (const fixture of POSITIVES.filter((f) => f.helperLoadingApplied)) {
    const failures = await runApply(fixture);
    if (failures.length > 0) {
      failed = true;
      console.error('version-migration: FAIL apply ' + fixture.name);
      for (const f of failures) console.error('  - ' + f);
    } else {
      console.log('version-migration: PASS apply ' + fixture.name);
    }
  }
  for (const fixture of NEGATIVES) {
    const failures = await runNegative(fixture);
    if (failures.length > 0) {
      failed = true;
      console.error('version-migration: FAIL ' + fixture.name);
      for (const f of failures) console.error('  - ' + f);
    } else {
      console.log('version-migration: PASS ' + fixture.name);
    }
  }
  if (failed) {
    console.error('version-migration: FAILED');
    process.exit(1);
  }
  console.log('version-migration: ok');
}

main().catch((e) => { console.error(e); process.exit(1); });
