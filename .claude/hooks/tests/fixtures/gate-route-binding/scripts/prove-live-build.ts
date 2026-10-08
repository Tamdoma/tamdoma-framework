#!/usr/bin/env bun
/**
 * gate-route-binding live-build proof (F2 repair, criteria 8-9).
 *
 * Runs the real publisher into the real completion hook:
 *   1. stage the mpa-navigation fixture into a throwaway root and run a real
 *      `bunx astro build`, so the real build-origin integration writes
 *      .build-published.json (nondefault outDir dist-mpa);
 *   2. seed a real skill_dispatches window opened before the build, then call
 *      completeDispatch with a build-verify handoff carrying NO dist_root;
 *   3. a mock.module spy on node:child_process records every spawnSync argv,
 *      proving the hook resolved ${dist_root} from the published record;
 *   4. assert the dispatch completed clean and retain argv + outcome.
 *
 * Env is rebound BEFORE hook modules import: CLAUDE_PROJECT_DIR -> temp root
 * (its .claude is a symlink to this repo's real tree), TAMDOMA_TEST_SPEC_ROOT
 * -> temp .spec so hook state never touches the real workspace.
 *
 * Usage: bun .claude/hooks/tests/fixtures/gate-route-binding/scripts/prove-live-build.ts
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const FIXTURE = path.join(ROOT, '.claude/hooks/tests/fixtures/gate-route-binding');
const OUT_DIR = path.join(FIXTURE, 'recordings', 'live-build');
const PROJECT_SRC = path.join(ROOT, '.claude/skills/dev-build-astro/test/mpa-navigation');

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-live-build-'));
process.env.CLAUDE_PROJECT_DIR = tempRoot;
process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(tempRoot, '.spec');
process.chdir(tempRoot);

// The hook resolves gate scripts and dist-dir.js under the repo root; point
// the temp root at the real tree so real verifiers run.
fs.symlinkSync(path.join(ROOT, '.claude'), path.join(tempRoot, '.claude'));

function fail(msg: string): never {
  console.error('prove-live-build: ' + msg);
  process.exit(1);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + '\n');
}

// Stage the fixture: copy sources, link installed node_modules, build once.
const PROJECT = path.join(tempRoot, 'site');
{
  const copy = spawnSync('rsync', ['-a',
    '--exclude', 'node_modules', '--exclude', 'dist-mpa', '--exclude', 'dist',
    '--exclude', '.astro', '--exclude', 'test-results', '--exclude', '.env',
    '--exclude', '.build-published.json', '--exclude', '.page-map.json',
    '--exclude', '.render-coverage-report.json', '--exclude', '.script-execution-report.json',
    PROJECT_SRC + '/', PROJECT + '/'], { encoding: 'utf8' });
  if (copy.status !== 0) fail('rsync fixture failed: ' + copy.stderr);
  fs.symlinkSync(path.join(PROJECT_SRC, 'node_modules'), path.join(PROJECT, 'node_modules'));

  // Gate inputs seeded by earlier build stages in real runs.
  writeJson(path.join(PROJECT, '.indexability-intent.json'), {
    schemaVersion: 1,
    routes: [
      { route: '/thank-you', reason: 'nonindexable-archetype:thank-you' },
      { route: '/form-error', reason: 'nonindexable-archetype:form-error' },
    ],
  });
}

// Hook imports happen AFTER env rebind so cached roots point at tempRoot.
const { mockModuleSpawnTap, completeDispatchNow } = await import('./prove-live-build-lib.ts');

// Seed the dispatch window BEFORE the build: built_at must postdate it.
const openedAt = Date.now();
const logRel = '.spec/testing/logs/dev-build-astro/' + new Date().toISOString().slice(0, 10) + '-live-build.md';
const handoffRel = '.spec/orchestrator/handoffs/live-build.json';
fs.mkdirSync(path.join(tempRoot, path.dirname(logRel)), { recursive: true });
fs.writeFileSync(path.join(tempRoot, logRel), '---\nskill: dev-build-astro\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\nlocal_plans: []\nstatus: success\n---\n');
const dispatch = completeDispatchNow.seedDispatch(openedAt, handoffRel, logRel);

// Real build through the real publisher.
const build = spawnSync('bunx', ['astro', 'build'], {
  cwd: PROJECT,
  encoding: 'utf8',
  env: { ...process.env, SITE: 'http://localhost' },
  timeout: 300_000,
});
if (build.status !== 0) fail('astro build failed:\n' + build.stdout + '\n' + build.stderr);
const publishedPath = path.join(PROJECT, '.build-published.json');
if (!fs.existsSync(publishedPath)) fail('no .build-published.json produced');
const published = JSON.parse(fs.readFileSync(publishedPath, 'utf8')) as { built_root: string; built_at: string };
if (!published.built_root.endsWith('dist-mpa/') && !published.built_root.endsWith('dist-mpa')) {
  fail('expected nondefault dist-mpa built_root, got ' + published.built_root);
}

// .page-map.json mirrors verify-page-map.js routeFromFile.
{
  const dist = published.built_root;
  const htmlFiles: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith('.html')) htmlFiles.push(full);
    }
  };
  walk(dist);
  const routeFromFile = (file: string): string => {
    const rel = path.relative(dist, file).split(path.sep).join('/');
    if (rel === 'index.html') return '/';
    if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
    return '/' + rel;
  };
  writeJson(path.join(PROJECT, '.page-map.json'), htmlFiles.map((file) => ({
    route: routeFromFile(file), data_file: null, template: null, sources: [],
  })));
}

// Real completion hook with no handoff dist_root; spy captures gate argv.
const taps = mockModuleSpawnTap();
const handoff = {
  id: 'live-build', skill: 'dev-build-astro', mode: 'direct', route: 'build-verify',
  inputs: {
    project_path: PROJECT,
    composition_maps_path: path.join(PROJECT, 'composition-maps'),
    component_library_path: path.join(PROJECT, 'component-library'),
    analytics_config_path: path.join(PROJECT, 'analytics-config.yaml'),
  },
  outputs: { log_path: logRel },
};
const outcome = completeDispatchNow.run(dispatch, handoff);
taps.restore();

const gateRuns = taps.rows.filter((row) => /scripts[\/\\]verify-[\w.-]+\.(js|ts)/.test(row.argv[0] ?? ''));
const gates = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude/skills/dev-build-astro/verification-gates.json'), 'utf8')) as {
  gates: { id: string; script: string; enabled?: boolean; blocking?: boolean; args?: string[] }[];
};
const enabled = gates.gates.filter((g) => g.enabled !== false && g.blocking === true);

const report = {
  captured_at: new Date().toISOString(),
  project: PROJECT,
  built_root: published.built_root,
  built_at: published.built_at,
  opened_at: openedAt,
  handoff_dist_root: (handoff.inputs as Record<string, string>).dist_root ?? null,
  hook_outcome: outcome,
  gate_runs: gateRuns.map((row) => ({ argv: row.argv, status: row.status })),
};
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });
writeJson(path.join(OUT_DIR, 'proof.json'), report);
copyFileInto(publishedPath, path.join(OUT_DIR, '.build-published.json'));

function copyFileInto(src: string, dest: string): void {
  fs.copyFileSync(src, dest);
}

// Assertions: clean outcome, every enabled gate ran once in file order,
// every gate argv carries the record's built_root and never a handoff value.
const failures: string[] = [];
if (!outcome.ok) failures.push('completion did not succeed: ' + JSON.stringify(outcome));
const ranScripts = gateRuns.map((row) => path.basename(row.argv[0]).replace(/\.js$|\.ts$/, ''));
const expectedScripts = enabled.map((g) => path.basename(g.script).replace(/\.js$|\.ts$/, ''));
if (JSON.stringify(ranScripts) !== JSON.stringify(expectedScripts)) {
  failures.push('gate argv order mismatch: ran ' + JSON.stringify(ranScripts) + ' expected ' + JSON.stringify(expectedScripts));
}
for (const row of gateRuns) {
  const gate = gates.gates.find((g) => row.argv[0].endsWith(g.script));
  if (!gate) { failures.push('unlisted gate script spawned: ' + row.argv[0]); continue; }
  for (const arg of gate.args ?? []) {
    if (arg === '${dist_root}') {
      const idx = row.argv.indexOf('--dist-root');
      const got = idx >= 0 ? row.argv[idx + 1] : undefined;
      if (got !== published.built_root) {
        failures.push(gate.id + ': --dist-root ' + JSON.stringify(got) + ' != record built_root ' + JSON.stringify(published.built_root));
      }
    }
  }
}
if (failures.length > 0) {
  console.error('prove-live-build: FAILED\n' + failures.join('\n'));
  process.exit(1);
}
console.log('prove-live-build: ' + gateRuns.length + ' enabled gates ran with record-derived dist_root; outcome ok; proof at ' + OUT_DIR);
