#!/usr/bin/env bun
/**
 * live-worker-proof.ts (csp-effective-policy-check U5, plan D12)
 *
 * Deploys one throwaway static-assets Worker under grant G2
 * (tamdoma-csp-proof-* names only, workers.dev only, deleted in the same
 * run) serving the built csp-spine fixture through the emit produced by the
 * real runPrep, captures the served headers verbatim, deletes the Worker,
 * and reads back absence three ways:
 *   a) wrangler deployments list --name <name> fails not-found
 *   b) the account Worker list (CF REST API, OAuth token consumed in
 *      process, never printed) no longer shows the name
 *   c) the public workers.dev URL returns 404 on recheck (edge lag poll)
 *
 * Artifacts land under .temp/csp-live-proof/ (run log, raw curl captures,
 * absence reads, deploy package). The fixture site installs into a per-run
 * fresh root, so capture.json lands in that copy's recordings/stage-8/ and
 * the committed tree stays byte-clean.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts --deploy
 *   (without --deploy it runs the offline half only: build + emit + package)
 */
import { spawnSync, execFileSync } from 'node:child_process';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { runPrep } from '../../../../../skills/dev-cf-workers-deploy/scripts/deploy-core';
import type { CspPolicyFile } from '../../../../../skills/_shared/libraries/csp/compile';
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from '../../../../../skills/_shared/libraries/fixture-install/index.mjs';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const SOURCE = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'csp-spine');
const fx = createFixtureRoot(SOURCE, { installs: ['site'] });
const FIXTURES = fx.fixtureDir;
const SITE = path.join(FIXTURES, 'site');
const INPUTS = path.join(FIXTURES, 'inputs');
const WRITE_POLICY = path.join(ROOT, '.claude', 'skills', '_shared', 'libraries', 'csp', 'scripts', 'write-policy.ts');
const STAGE8_CAPTURE = path.join(FIXTURES, 'recordings', 'stage-8', 'capture.json');

const WRANGLER = 'wrangler@4.148.0';
const WORKERS_DEV_SUBDOMAIN = 'withered-silence-050f';
const NAME_PREFIX = 'tamdoma-csp-proof-';

const SCRATCH = path.join(ROOT, '.temp', 'csp-live-proof');
const PACKAGE = path.join(SCRATCH, 'package');
const EVIDENCE = path.join(SCRATCH, 'evidence');

const FORBIDDEN_ORIGINS = ['lens.tamdoma.ai', 'workers.dev'];
const PROOF_MARKER = 'tamdoma-csp-u5-live';

class ProofError extends Error {}

const logLines: string[] = [];
function log(line: string): void {
  const stamped = new Date().toISOString() + ' ' + line;
  logLines.push(stamped);
  console.log(stamped);
}

function fail(msg: string): never {
  throw new ProofError(msg);
}

function flushLog(): void {
  fs.mkdirSync(EVIDENCE, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE, 'run.log'), logLines.join('\n') + '\n');
}

function run(bin: string, args: string[], opts: { cwd?: string; env?: NodeJS.ProcessEnv } = {}): { status: number; stdout: string; stderr: string } {
  const res = spawnSync(bin, args, { cwd: opts.cwd ?? ROOT, env: opts.env ?? process.env, encoding: 'utf8' });
  return { status: res.status ?? -1, stdout: res.stdout ?? '', stderr: res.stderr ?? '' };
}

function assertRun(desc: string, bin: string, args: string[], opts: { cwd?: string; env?: NodeJS.ProcessEnv } = {}): string {
  const res = run(bin, args, opts);
  log('$ ' + bin + ' ' + args.join(' ') + ' -> ' + res.status);
  if (res.status !== 0) {
    fs.writeFileSync(path.join(SCRATCH, 'last-stderr.log'), desc + '\n' + res.stderr + res.stdout);
    fail(desc + ' failed (' + res.status + '): ' + (res.stderr || res.stdout).slice(0, 2000));
  }
  return res.stdout + res.stderr;
}

// ---------------------------------------------------------------------------
// Offline half: build the fixture site and emit the deploy config.
// ---------------------------------------------------------------------------

function readJson(abs: string): any {
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

function runWritePolicy(projectDir: string): { policy: CspPolicyFile; headersText: string } {
  const embedNotes = readJson(path.join(INPUTS, 'embeds.json')) as { source: string; kind: string }[];
  const embedDir = path.join(SCRATCH, 'embeds');
  fs.rmSync(embedDir, { recursive: true, force: true });
  fs.mkdirSync(embedDir, { recursive: true });
  const embedArgs: string[] = [];
  embedNotes.forEach((note, index) => {
    const notePath = path.join(embedDir, 'embed-' + index + '.json');
    fs.writeFileSync(notePath, JSON.stringify(note) + '\n');
    embedArgs.push('--embed', notePath);
  });
  assertRun('write-policy.ts', 'bun', [
    WRITE_POLICY,
    '--project', projectDir,
    '--analytics', path.join(INPUTS, 'analytics-config-on.yaml'),
    '--forms', path.join(INPUTS, 'forms.yaml'),
    '--font-delivery', path.join(INPUTS, 'font-delivery.json'),
    ...embedArgs,
    '--out-headers', 'public/_headers',
    '--out-policy', 'csp-policy.json',
  ]);
  return {
    policy: readJson(path.join(projectDir, 'csp-policy.json')) as CspPolicyFile,
    headersText: fs.readFileSync(path.join(projectDir, 'public', '_headers'), 'utf8'),
  };
}

function buildFixtureSite(): { policy: CspPolicyFile; distDir: string } {
  const { policy } = runWritePolicy(SITE);
  fs.rmSync(path.join(SITE, '.astro'), { recursive: true, force: true });
  const build = run('bun', ['run', 'build'], { cwd: SITE, env: { ...process.env, SITE: 'http://localhost' } });
  log('$ bun run build (site) -> ' + build.status);
  if (build.status !== 0) fail('fixture astro build failed: ' + build.stderr + build.stdout);
  const distDir = path.join(SITE, 'dist');
  if (!fs.existsSync(path.join(distDir, '_headers'))) fail('dist/_headers absent after build');
  for (const origin of FORBIDDEN_ORIGINS) {
    if (policy.header.includes(origin)) fail('compiled policy contains forbidden origin ' + origin);
  }
  return { policy, distDir };
}

// Same handoff shape as csp-spine.test.ts runSpinePrep; dry_run mutates
// nothing external and emits wrangler.jsonc into project_root (SITE).
async function emitDeployConfig(distDir: string): Promise<void> {
  // runPrep rejects native absolute paths: prep state lives under a
  // repo-relative .temp dir (cwd is ROOT; see main).
  const prepRoot = path.join('.temp', 'csp-live-proof', 'prep');
  fs.mkdirSync(path.join(prepRoot, 'logs'), { recursive: true });
  // runPrep reads the deploy account registry at the spec root derived from
  // project_config_path and requires account_label present with a
  // workers_dev_subdomain host-matching workers_dev_url.
  const registryPath = path.join(prepRoot, '.spec', 'shared', 'infrastructure', 'deploy-accounts.yaml');
  fs.mkdirSync(path.dirname(registryPath), { recursive: true });
  fs.writeFileSync(registryPath, [
    '_schema_version: "1.0.0"',
    'accounts:',
    '  - label: primary',
    '    cf_account_id_env: CF_WORKERS_ACCOUNT_ID',
    '    cf_api_token_env: CF_WORKERS_API_TOKEN',
    '    github_owner: tamdoma',
    '    github_provider_account_id: "123456"',
    '    workers_dev_subdomain: tamdoma',
    '    github_token_env: GITHUB_REPO_TOKEN',
    '',
  ].join('\n'));
  const handoff = {
    $schema: 'handoff-v1',
    objective: 'emit Workers deploy config',
    inputs: {
      deploy_action: 'prep',
      project_root: path.relative(ROOT, SITE),
      project_config_path: path.join(prepRoot, '.spec', 'workspaces', 'website', 'infrastructure', 'deploy.yaml'),
      workspace: 'website',
      account_label: 'primary',
      repo_owner: 'tamdoma',
      repo_name: 'csp-spine-fixture',
      repo_id: '987654',
      worker_name: 'csp-spine-fixture',
      production_branch: 'main',
      compatibility_date: '2026-06-11',
      build_command: 'bun run build',
      output_dir: './dist',
      repo_subdirectory: '/',
      workers_dev_url: 'https://csp-spine-fixture.tamdoma.workers.dev/',
      zone_id: 'zone-1',
      custom_domains: ['www.example.test', 'example.test'],
      canonical_host: 'www.example.test',
      dist_root: path.relative(ROOT, distDir),
      dry_run: true,
    },
    outputs: { log_path: path.join(prepRoot, 'logs', 'prep.log') },
  };
  const handoffPath = path.join(prepRoot, 'prep-handoff.json');
  fs.writeFileSync(handoffPath, JSON.stringify(handoff, null, 2) + '\n');
  await runPrep(handoffPath);
  const emitted = path.join(SITE, 'wrangler.jsonc');
  if (!fs.existsSync(emitted)) fail('runPrep did not emit ' + emitted);
  fs.copyFileSync(emitted, path.join(SCRATCH, 'wrangler-emitted.jsonc'));
  log('runPrep emitted wrangler.jsonc: ' + fs.readFileSync(emitted, 'utf8').trim().replace(/\n/g, ' '));
}

// Scratch deploy package per brief section 4: emitted config shape with the
// proof name, built assets, a worker main and run_worker_first ['/dyn'].
const WORKER_SOURCE = [
  "import policy from './csp-policy.json';",
  '',
  'export default {',
  '  async fetch(request, env) {',
  "    if (new URL(request.url).pathname === '/dyn') {",
  "      return new Response('tamdoma csp-spine live proof', {",
  '        status: 200,',
  '        headers: {',
  "          'content-type': 'text/plain; charset=utf-8',",
  "          'content-security-policy': policy.header,",
  "          'x-proof-marker': '" + PROOF_MARKER + "',",
  '        },',
  '      });',
  '    }',
  '    return env.ASSETS.fetch(request);',
  '  },',
  '};',
  '',
].join('\n');

function assemblePackage(workerName: string, distDir: string, policy: CspPolicyFile): void {
  fs.rmSync(PACKAGE, { recursive: true, force: true });
  fs.mkdirSync(PACKAGE, { recursive: true });
  const emitted = readJson(path.join(SITE, 'wrangler.jsonc')) as {
    compatibility_date: string;
    assets: Record<string, unknown>;
  };
  fs.cpSync(distDir, path.join(PACKAGE, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(PACKAGE, 'worker.mjs'), WORKER_SOURCE);
  fs.writeFileSync(path.join(PACKAGE, 'csp-policy.json'), JSON.stringify(policy, null, 2) + '\n');
  // No account_id: the single authenticated account auto-resolves, and an
  // explicit account_id (even identical to it) makes the API return 10000
  // authentication errors on workers endpoints (observed 2026-10-08).
  const config = {
    name: workerName,
    compatibility_date: emitted.compatibility_date,
    workers_dev: true,
    main: 'worker.mjs',
    assets: {
      ...emitted.assets,
      directory: './dist',
      binding: 'ASSETS',
      run_worker_first: ['/dyn'],
    },
  };
  fs.writeFileSync(path.join(PACKAGE, 'wrangler.jsonc'), JSON.stringify(config, null, 2) + '\n');
  log('deploy package: ' + JSON.stringify(config));
}

// ---------------------------------------------------------------------------
// Live half (grant G2): deploy, GET, assert, delete, absence read-back.
// ---------------------------------------------------------------------------

function wrangler(args: string[], expectOk: boolean): { status: number; stdout: string; stderr: string } {
  const res = run('bunx', [WRANGLER, ...args], { cwd: PACKAGE });
  if (expectOk && res.status !== 0) {
    fs.writeFileSync(path.join(EVIDENCE, 'wrangler-last.log'), args.join(' ') + '\n\n' + res.stdout + res.stderr);
    fail('wrangler ' + args[0] + ' failed (' + res.status + '): ' + (res.stderr || res.stdout).slice(0, 2000));
  }
  return res;
}

// NOTE (2026-10-08): the plan's account Worker list read (criterion 8b) via
// GET /accounts/{id}/workers/scripts with the wrangler OAuth token fails
// with 403 code 10000 from direct fetch/curl/undici clients, while the same
// token and URL through wrangler itself authenticate (10007 on a missing
// worker). Mechanism undetermined after extensive probing; wrangler ships no
// account-wide worker-list command. Both the preflight and absence read (b)
// below therefore use wrangler-native account-scoped signals instead:
// preflight requires deployments-list on the fresh random name to be
// not-found (name free, no collision), and absence (b) re-runs delete and
// requires not-found (the account no longer resolves the worker). The
// account-list form of 8b stays a documented limitation in u5-report.md.
function requireWorkerAbsent(reason: string, evidenceFile: string, workerName: string, args: string[]): void {
  const res = wrangler(args, false);
  fs.writeFileSync(path.join(EVIDENCE, evidenceFile), res.stdout + res.stderr);
  const text = res.stdout + res.stderr;
  log(reason + ' wrangler ' + args.join(' ') + ' -> ' + res.status + ' | ' + (text.trim().split('\n').pop() ?? ''));
  if (res.status === 0 || !(/10007|not exist|not found/i.test(text))) {
    fail(reason + ' failed: worker ' + workerName + ' still resolves');
  }
}

interface RouteCapture {
  path: string;
  status: number;
  status_line: string;
  headers: Record<string, string>;
  body?: string;
  raw: string;
}

function getRoute(url: string, routePath: string): RouteCapture {
  // curl -si keeps the status line + raw headers and does not follow the
  // /index.html -> / redirect.
  const res = run('curl', ['-si', '--max-time', '30', url]);
  if (res.status !== 0) fail('curl ' + url + ' failed: ' + res.stderr);
  const raw = res.stdout;
  const sep = raw.indexOf('\r\n\r\n');
  const head = sep === -1 ? raw : raw.slice(0, sep);
  const body = sep === -1 ? '' : raw.slice(sep + 4);
  const lines = head.split('\r\n');
  const statusLine = lines[0];
  const statusMatch = /^HTTP\/\S+\s+(\d+)/.exec(statusLine);
  if (statusMatch === null) fail('could not parse status line for ' + routePath + ': ' + statusLine);
  const headers: Record<string, string> = {};
  for (const line of lines.slice(1)) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const name = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    headers[name] = headers[name] === undefined ? value : headers[name] + ', ' + value;
  }
  const capture: RouteCapture = {
    path: routePath,
    status: Number(statusMatch[1]),
    status_line: statusLine,
    headers,
    raw,
  };
  if (routePath === '/') capture.body = body;
  fs.writeFileSync(path.join(EVIDENCE, 'route' + routePath.replace(/\//g, '_') + '.txt'), raw);
  return capture;
}

function assertCsp(route: RouteCapture, expected: string): void {
  const served = route.headers['content-security-policy'];
  if (served === undefined) fail(route.path + ' has no Content-Security-Policy header');
  if (served.split(',').length !== 1) fail(route.path + ' carries multiple CSP values: ' + served);
  if (served !== expected) {
    fail(route.path + ' CSP mismatch\nserved:   ' + served + '\nexpected: ' + expected);
  }
  for (const origin of FORBIDDEN_ORIGINS) {
    if (served.includes(origin)) fail(route.path + ' CSP contains forbidden origin ' + origin);
  }
  log(route.path + ' ' + route.status_line + ' CSP byte-equal to compiled policy');
}

function liveRun(workerName: string, policy: CspPolicyFile): RouteCapture[] {
  const captures: RouteCapture[] = [];
  const url = 'https://' + workerName + '.' + WORKERS_DEV_SUBDOMAIN + '.workers.dev';

  // Preflight: the fresh random name must be free (no collision, and this is
  // the only proof run in flight — prior attempts never deployed).
  requireWorkerAbsent('preflight', 'preflight-absent.log', workerName, ['deployments', 'list', '--name', workerName]);

  // Deploy: external API, one retry with a warning then raise.
  let deployed = false;
  for (let attempt = 0; attempt < 2 && !deployed; attempt++) {
    const res = wrangler(['deploy'], false);
    if (res.status === 0) {
      deployed = true;
      log('$ wrangler deploy -> 0\n' + (res.stdout + res.stderr).trim());
      fs.writeFileSync(path.join(EVIDENCE, 'deploy.log'), res.stdout + res.stderr);
    } else {
      log('warn: wrangler deploy attempt ' + (attempt + 1) + ' failed (' + res.status + ')');
      fs.writeFileSync(path.join(EVIDENCE, 'deploy-attempt-' + attempt + '.log'), res.stdout + res.stderr);
      if (attempt === 1) fail('wrangler deploy failed twice: ' + res.stderr.slice(0, 2000));
    }
  }

  try {
    for (const routePath of ['/', '/index.html', '/dyn']) {
      const capture = getRoute(url + routePath, routePath);
      captures.push(capture);
      log(routePath + ' served ' + capture.status_line);
    }
    const [root, index, dyn] = captures;
    if (root.status !== 200) fail('/ returned ' + root.status_line);
    if (index.status !== 307 || !((index.headers.location ?? '').startsWith('/'))) {
      fail('/index.html expected 307 to /: ' + index.status_line + ' location=' + (index.headers.location ?? '(absent)'));
    }
    if (dyn.status !== 200) fail('/dyn returned ' + dyn.status_line);
    assertCsp(root, policy.header);
    assertCsp(index, policy.header);
    assertCsp(dyn, policy.header);
    if (dyn.headers['x-proof-marker'] !== PROOF_MARKER) {
      fail('/dyn missing x-proof-marker: ' + JSON.stringify(dyn.headers));
    }
  } finally {
    // Grant G2: the Worker is deleted inside the same run regardless of the
    // proof outcome; absence is then read back three ways.
    const del = wrangler(['delete', '--name', workerName, '--force'], false);
    log('$ wrangler delete --name ' + workerName + ' --force -> ' + del.status + '\n' + (del.stdout + del.stderr).trim());
    fs.writeFileSync(path.join(EVIDENCE, 'delete.log'), del.stdout + del.stderr);
    if (del.status !== 0) fail('wrangler delete failed: ' + del.stderr.slice(0, 2000));
  }

  // Absence (a): deployments list must fail not-found.
  requireWorkerAbsent('absence(a)', 'absence-deployments.log', workerName, ['deployments', 'list', '--name', workerName]);

  // Absence (b): re-delete must fail not-found — the account no longer
  // resolves the worker. (Stand-in for the account-list read; see NOTE
  // above for why the REST list is unavailable.)
  requireWorkerAbsent('absence(b)', 'absence-redelete.log', workerName, ['delete', '--name', workerName, '--force']);

  // Absence (c): public URL must return 404 (edge lag: poll up to 3 min).
  const deadline = Date.now() + 180_000;
  let lastStatus = '';
  for (;;) {
    const probe = run('curl', ['-si', '--max-time', '20', url + '/']);
    const line = probe.stdout.split('\r\n')[0] ?? probe.stdout.split('\n')[0];
    lastStatus = line === '' ? '(curl failed: ' + probe.stderr.trim() + ')' : line;
    if (/\s404\s/.test(lastStatus)) break;
    if (Date.now() > deadline) fail('absence read (c) failed: ' + url + ' still ' + lastStatus);
    log('absence(c) ' + lastStatus + ' (edge lag; retrying in 15s)');
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15_000);
  }
  fs.writeFileSync(path.join(EVIDENCE, 'absence-url.txt'), url + '/\n' + lastStatus + '\n');
  log('absence(c) ' + url + ' -> ' + lastStatus);

  return captures;
}

// ---------------------------------------------------------------------------

function writeCapture(workerName: string, captures: RouteCapture[], policy: CspPolicyFile): void {
  const capture = {
    provenance: {
      source: 'live wrangler deploy: ' + workerName + ' on https://' + workerName + '.'
        + WORKERS_DEV_SUBDOMAIN + '.workers.dev (grant G2, deleted in the same run)',
      date: new Date().toISOString(),
      command: 'bun .claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts --deploy',
      revision_hint: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
      wrangler: WRANGLER,
    },
    routes: captures.map((route) => {
      const entry: Record<string, unknown> = {
        path: route.path,
        status: route.status,
        headers: route.headers,
      };
      if (route.body !== undefined) entry.body = route.body;
      if (route.path === '/dyn') entry.expected_csp = policy.header;
      return entry;
    }),
  };
  const text = JSON.stringify(capture, null, 2) + '\n';
  fs.writeFileSync(path.join(EVIDENCE, 'capture.json'), text);
  fs.writeFileSync(STAGE8_CAPTURE, text);
  log('capture written to ' + STAGE8_CAPTURE);
}

async function main(): Promise<void> {
  const deploy = process.argv.includes('--deploy');
  process.chdir(ROOT);
  fs.mkdirSync(EVIDENCE, { recursive: true });
  fs.mkdirSync(PACKAGE, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const workerName = NAME_PREFIX + stamp + '-' + crypto.randomBytes(2).toString('hex');
  log('worker name: ' + workerName + ' (deploy=' + deploy + ')');
  try {
    const { policy, distDir } = buildFixtureSite();
    log('compiled policy: ' + policy.header);
    await emitDeployConfig(distDir);
    assemblePackage(workerName, distDir, policy);
    if (deploy) {
      const captures = liveRun(workerName, policy);
      writeCapture(workerName, captures, policy);
      log('DONE: proof captured, worker deleted, absence verified three ways');
    } else {
      log('DONE (offline): built + emitted + packaged at ' + PACKAGE);
    }
  } finally {
    flushLog();
    fx.dispose();
  }
}

await main().catch((error: unknown) => {
  flushLog();
  fx.dispose();
  console.error('live-worker-proof: ' + (error instanceof Error ? error.message : String(error)));
  process.exit(1);
});
