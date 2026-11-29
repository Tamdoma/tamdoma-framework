/**
 * csp-spine test (csp-contribution-compiler brief-5, plan D9-D12)
 *
 * End-to-end spine over the CSP contribution chain: analytics security hints
 * -> collected contributions -> compileCsp -> pre-build _headers/csp-policy
 * materialization -> deploy-config shipping -> worker-generated responses.
 *
 * - stage 1 replays the committed 'claude -p' recording of a real
 *   arch-create-analytics-config run: exactly one dispatch, child tier pin,
 *   and a security block of typed csp_contributions only (no Lens/preview
 *   origins, no csp_hints, no headers key). Absent recording ->
 *   MISSING_PREREQ failure.
 * - stages 2+3 run the real write-policy.ts CLI over fixtures/csp-spine/inputs
 *   (analytics on and analytics off) and assert the compiled policy surface
 *   plus the owned region shape (markers, /* block, /_assets/* rule).
 * - stage 4 runs 'bun run build' in the fresh-root fixture site (deps
 *   installed once per run by createFixtureRoot) after writing public/_headers +
 *   csp-policy.json via write-policy.ts; .build-origin.json must record the
 *   compiled CSP header and contributions_sha256, and a changed contribution
 *   must produce a different sha (staleness case).
 * - stage 5 calls the real runPrep (deploy-core.ts) dry-run with the fixture
 *   site as project_root and its dist as dist_root: public/_headers must
 *   equal the built _headers byte-equal or prep halts HEADERS_STALE. A second
 *   prep against a baseline-only dist (analytics off) with a matching
 *   public/_headers passes — the deploy-core.ts:1883 regression.
 * - stage 6 bundles the real pattern-emdash-worker.ts against a stub
 *   @emdash-cms/cloudflare package and a constructor-only cloudflare:workers
 *   shim (bun cannot resolve the runtime module in-process), instantiates the
 *   default WorkerEntrypoint class, and asserts a redirect response carries
 *   the compiled Content-Security-Policy.
 * - stage 7 runs the real check-effective-policy.ts CLI --built over the
 *   site dist produced by ensureBuiltSite(); a scratch dist whose _headers
 *   drops the youtube frame-src grant fails naming frame-src.
 * - stage 8 replays the committed recordings/stage-8/capture.json through
 *   the CLI --served mode. The capture is hand-written (door-proof shape)
 *   until the live Worker run recaptures it; a mutated capture whose served
 *   '/' policy drops the youtube frame-src token must fail.
 * - red case: a contribution dropped from the shipped headers must fail the
 *   stage-5 byte-equality check; the test simulates the drift and expects the
 *   drift check to flag it.
 *
 * No network in the test itself: astro build uses the fixture's installed
 * deps, runPrep runs dry-run in-process. Scratch state lives in per-run
 * mkdtemp roots outside the checkout (os.tmpdir / scratch repos).
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, describe, expect, test } from 'bun:test';
import { load as loadYaml } from 'js-yaml';
import { checkChildTier, type SessionRecord, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import { runPrep } from '../../skills/dev-cf-workers-deploy/scripts/deploy-core';
import { createScratchRepo } from './harness/scratch-repo';
import { requireStage1Recording } from './harness/prereq';
import { resetRepoRootCache, setRepoRootOverride } from '../../skills/_shared/libraries/repo-paths';
import type { CspPolicyFile } from '../../skills/_shared/libraries/csp/compile';
import { createFixtureRoot } from '../../skills/_shared/libraries/fixture-install/index.mjs';

// ROOT is .claude (composition-spine convention).
const ROOT = path.resolve(import.meta.dir, '..', '..');
// Per-run fresh root: the site installs and every generated artifact lives in
// the copy, so the committed fixture tree stays byte-clean.
const SOURCE = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'csp-spine');
const fx = createFixtureRoot(SOURCE, { installs: ['site'] });
afterAll(() => fx.dispose());
const FIXTURES = fx.fixtureDir;
const SITE = path.join(FIXTURES, 'site');
const INPUTS = path.join(FIXTURES, 'inputs');
const STAGE1 = path.join(FIXTURES, 'recordings', 'stage-1');
// recordedPin: the skill pin each recording was captured at; a later pin change does not re-record it.
const STAGE1_PIN = { model: 'claude-sonnet-5-5', effort: 'high' } as const;
const WRITE_POLICY = path.join(
  ROOT,
  'skills',
  '_shared',
  'libraries',
  'csp',
  'scripts',
  'write-policy.ts',
);
const EMDASH_WORKER_PATTERN = path.join(
  ROOT,
  'skills',
  'dev-build-astro',
  'kit',
  'emdash',
  'pattern-emdash-worker.ts',
);
const EMDASH_REDIRECTS = path.join(
  ROOT,
  'skills',
  'dev-build-astro',
  'kit',
  'emdash',
  'worker-redirects.ts',
);
const VERIFY_FRESHNESS = path.join(
  ROOT,
  'skills',
  'dev-build-astro',
  'scripts',
  'verify-csp-freshness.ts',
);
const CHECK_EFFECTIVE_POLICY = path.join(
  ROOT,
  'skills',
  '_shared',
  'libraries',
  'csp',
  'scripts',
  'check-effective-policy.ts',
);
const STAGE8_CAPTURE = path.join(FIXTURES, 'recordings', 'stage-8', 'capture.json');
const FIXTURE_BASE_URL = 'https://csp-spine-fixture.tamdoma.workers.dev';

function readJson(abs: string): any {
  return JSON.parse(fs.readFileSync(abs, 'utf8')) as any;
}

function transcriptEntries(recDir: string): TranscriptEntry[] {
  return fs.readFileSync(path.join(recDir, 'transcript-child.jsonl'), 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
}

// ---------------------------------------------------------------------------
// write-policy driver: runs the real CLI over fixtures/csp-spine/inputs into
// whichever project root is handed in; outputs land at <project>/public/_headers
// and <project>/csp-policy.json.
// ---------------------------------------------------------------------------

interface PolicyRun {
  status: number;
  stderr: string;
  headersText: string;
  policy: CspPolicyFile;
  policyBytes: string;
}

function scratchDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function runWritePolicy(projectDir: string, opts: { analyticsOn: boolean; forms?: string }): PolicyRun {
  const embedNotes = readJson(path.join(INPUTS, 'embeds.json')) as { source: string; kind: string }[];
  const embedDir = scratchDir('csp-spine-embeds-');
  try {
    const embedArgs: string[] = [];
    embedNotes.forEach((note, index) => {
      const notePath = path.join(embedDir, 'embed-' + index + '.json');
      fs.writeFileSync(notePath, JSON.stringify(note) + '\n');
      embedArgs.push('--embed', notePath);
    });
    // The writer discovers the note by name at <project>/font-delivery.json.
    fs.copyFileSync(path.join(INPUTS, 'font-delivery.json'), path.join(projectDir, 'font-delivery.json'));
    const args = [
      WRITE_POLICY,
      '--project', projectDir,
      ...(opts.analyticsOn ? ['--analytics', path.join(INPUTS, 'analytics-config-on.yaml')] : []),
      '--forms', opts.forms ?? path.join(INPUTS, 'forms.yaml'),
      ...embedArgs,
    ];
    const run = spawnSync('bun', args, { cwd: ROOT, encoding: 'utf8' });
    const headersPath = path.join(projectDir, 'public', '_headers');
    const policyPath = path.join(projectDir, 'csp-policy.json');
    return {
      status: run.status ?? -1,
      stderr: run.stderr,
      headersText: fs.existsSync(headersPath) ? fs.readFileSync(headersPath, 'utf8') : '',
      policy: fs.existsSync(policyPath)
        ? (JSON.parse(fs.readFileSync(policyPath, 'utf8')) as CspPolicyFile)
        : { contributions: [], contributions_sha256: '', header: '' },
      policyBytes: fs.existsSync(policyPath) ? fs.readFileSync(policyPath, 'utf8') : '',
    };
  } finally {
    fs.rmSync(embedDir, { recursive: true, force: true });
  }
}

function cspLine(headersText: string): string {
  const match = /Content-Security-Policy:\s*(.+)/.exec(headersText);
  if (match === null) throw new Error('no CSP line in _headers:\n' + headersText);
  return match[1].trim();
}

const BASELINE_HEADER =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'";

const FORBIDDEN_ORIGINS = ['lens.tamdoma.ai', 'pages.dev', 'workers.dev'];

function assertPolicySurface(policy: CspPolicyFile, headersText: string): void {
  const csp = cspLine(headersText);
  expect(policy.header).toBe(csp);
  expect(policy.contributions_sha256).toMatch(/^[0-9a-f]{64}$/);
  // forms.yaml: formspark action origin + 'self' form-action + botpoison grants
  expect(csp).toContain("form-action 'self' https://submit-form.com");
  expect(csp).toContain('https://unpkg.com');
  expect(csp).toContain('https://api.botpoison.com');
  expect(csp).toContain('script-src');
  expect(csp).toContain('connect-src');
  // font-delivery: googleapis stylesheet + pinned gstatic + provider-embed kit
  expect(csp).toContain('https://fonts.googleapis.com');
  expect(csp).toContain('https://fonts.gstatic.com');
  expect(csp).toContain('https://use.typekit.net');
  // embeds.json: youtube iframe
  expect(csp).toContain('frame-src');
  expect(csp).toContain('https://www.youtube.com');
  // baseline directives always ship
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("base-uri 'self'");
  // no Lens or preview/staging origin may reach a production policy
  for (const origin of FORBIDDEN_ORIGINS) {
    expect(csp).not.toContain(origin);
    expect(JSON.stringify(policy)).not.toContain(origin);
  }
}

// Builds the fixture site (writes policy + headers first, then astro build).
// Shared by stage 4 assertions and stage 5's dist_root.
function ensureBuiltSite(): void {
  const policyPath = path.join(SITE, 'csp-policy.json');
  const headersPath = path.join(SITE, 'dist', '_headers');
  const policy = fs.existsSync(policyPath)
    ? (JSON.parse(fs.readFileSync(policyPath, 'utf8')) as CspPolicyFile)
    : null;
  if (
    fs.existsSync(headersPath)
    && policy !== null
    && fs.readFileSync(headersPath, 'utf8').includes(policy.header)
  ) {
    return;
  }
  const run = runWritePolicy(SITE, { analyticsOn: true });
  expect(run.status, run.stderr).toBe(0);
  fs.rmSync(path.join(SITE, '.astro'), { recursive: true, force: true });
  const build = spawnSync('bun', ['run', 'build'], {
    cwd: SITE,
    env: { ...process.env, SITE: 'http://localhost' },
    encoding: 'utf8',
  });
  expect(build.status, build.stderr + build.stdout).toBe(0);
}

// The stage-5 shipped-headers check: prep must land public/_headers holding
// exactly the built dist_root _headers bytes.
function expectShippedHeaders(projectRoot: string, distHeaders: string): void {
  const shipped = fs.readFileSync(path.join(projectRoot, 'public', '_headers'), 'utf8');
  expect(shipped).toBe(distHeaders);
}

interface PrepFixture {
  root: string;
  projectConfigPath: string;
  prepHandoffPath: string;
  logsDir: string;
}

function prepFixturePaths(scratchRoot: string, name: string): PrepFixture {
  const rel = path.join('.temp', 'csp-spine-tests', name + '-' + process.pid + '-' + Date.now());
  return {
    root: scratchRoot,
    projectConfigPath: path.join(rel, '.spec', 'workspaces', 'website', 'infrastructure', 'deploy.yaml'),
    prepHandoffPath: path.join(rel, 'prep-handoff.json'),
    logsDir: path.join(rel, 'logs'),
  };
}

async function runSpinePrep(distRoot: string): Promise<PrepFixture> {
  // runPrep resolves repo-relative fields against repoRoot(), so pin it to a
  // scratch repo for the in-process call; fixture.root is the scratch root
  // and callers remove it wholesale. A throw after creation removes the
  // scratch root here so a failing prep cannot strand it.
  const scratch = createScratchRepo('csp-spine-');
  const fixture = prepFixturePaths(scratch.root, 'prep');
  try {
    // project_root and dist_root resolve against the pinned scratch root:
    // absolute paths are rejected by the handoff path contract and '..'
    // segments climb out of the scratch repo, so link both targets inside it
    // and pass plain root-relative names.
    fs.symlinkSync(SITE, path.join(scratch.root, 'site'), 'dir');
    fs.symlinkSync(distRoot, path.join(scratch.root, 'prep-dist'), 'dir');
    // runPrep reads the deploy account registry at the path derived from
    // project_config_path (specRootForConfig + shared/infrastructure) and
    // requires the account_label entry's workers_dev_subdomain to host-match
    // workers_dev_url.
    const registryPath = path.join(
      scratch.root,
      path.dirname(path.dirname(path.dirname(path.dirname(fixture.projectConfigPath)))),
      'shared',
      'infrastructure',
      'deploy-accounts.yaml',
    );
    fs.mkdirSync(path.dirname(registryPath), { recursive: true });
    fs.writeFileSync(registryPath, [
      '_schema_version: "1.0.0"',
      'accounts:',
      '  - label: primary',
      '    cf_account_id_env: CF_WORKERS_ACCOUNT_ID',
      '    cf_api_token_env: CF_WORKERS_API_TOKEN',
      '    build_token_uuid_env: CF_WORKERS_BUILD_TOKEN_UUID',
      '    github_owner: tamdoma',
      '    github_provider_account_id: "123456"',
      '    workers_dev_subdomain: tamdoma',
      '    github_token_env: GITHUB_REPO_TOKEN',
      '',
    ].join('\n'));
    const handoff = {
      $schema: 'handoff-v1',
      id: 'csp-spine-prep',
      objective: 'emit Workers deploy config',
      inputs: {
        deploy_action: 'prep',
        project_root: 'site',
        project_config_path: fixture.projectConfigPath,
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
        dist_root: 'prep-dist',
        dry_run: true,
      },
      outputs: { log_path: path.join(fixture.logsDir, 'prep.log') },
    };
    const handoffAbs = path.join(scratch.root, fixture.prepHandoffPath);
    fs.mkdirSync(path.dirname(handoffAbs), { recursive: true });
    fs.writeFileSync(handoffAbs, JSON.stringify(handoff, null, 2) + '\n');
    resetRepoRootCache();
    setRepoRootOverride(scratch.root);
    try {
      await runPrep(fixture.prepHandoffPath);
    } finally {
      resetRepoRootCache();
    }
    return fixture;
  } catch (error) {
    scratch.cleanup();
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Stage table: every spine stage listed once; all eight are real or replayed.
// ---------------------------------------------------------------------------
describe('stage table', () => {
  const stages = readJson(path.join(FIXTURES, 'stages.json')) as {
    pipeline: string;
    stages: { n: number; name: string; mode: string; provenance: string }[];
  };

  test('lists all 8 stages exactly once', () => {
    expect(stages.stages.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  test('every stage is real or recorded (no stand-ins remain)', () => {
    for (const s of stages.stages) {
      expect(['recording', 'real']).toContain(s.mode);
      expect(typeof s.name).toBe('string');
      expect(s.name.length).toBeGreaterThan(0);
      expect(typeof s.provenance).toBe('string');
      expect(s.provenance.length).toBeGreaterThan(0);
    }
  });
});

// ---------------------------------------------------------------------------
// Stage 1 (replay): recorded arch-create-analytics-config run.
// ---------------------------------------------------------------------------
describe('stage 1: arch-create-analytics-config recording', () => {
  const load = (): SessionRecord => {
    const sessionPath = path.join(STAGE1, 'session.json');
    requireStage1Recording(sessionPath);
    return readJson(sessionPath);
  };

  test('records exactly one arch-create-analytics-config dispatch', () => {
    const session = load();
    expect(session.dispatches.length).toBe(1);
    expect(session.dispatches[0].skill).toBe('arch-create-analytics-config');
    expect(readJson(path.join(STAGE1, 'handoff.json')).$schema).toBe('handoff-v1');
  });

  test('child transcript matches the pin it was recorded at', () => {
    const session = load();
    const tier = checkChildTier(
      session.dispatches[0],
      { path: session.dispatches[0].child_transcript_path, entries: transcriptEntries(STAGE1) },
      STAGE1_PIN,
    );
    expect(tier.pass).toBe(true);
  });

  test('recorded analytics-config carries only typed csp contributions', () => {
    const raw = fs.readFileSync(path.join(STAGE1, 'output', 'analytics-config.yaml'), 'utf8');
    const doc = loadYaml(raw) as { security?: Record<string, unknown> };
    const security = doc.security;
    expect(typeof security).toBe('object');
    const contributions = security?.csp_contributions;
    expect(Array.isArray(contributions)).toBe(true);
    expect((contributions as unknown[]).length).toBeGreaterThan(0);
    expect(typeof security?.csp_posture).toBe('object');
    expect(security).not.toHaveProperty('headers');
    for (const gone of ['lens.tamdoma.ai', 'pages.dev', 'workers.dev', 'csp_hints']) {
      expect(raw).not.toContain(gone);
    }
  });
});

// ---------------------------------------------------------------------------
// Stages 2+3 (real): contribution collection + compilation via write-policy.
// ---------------------------------------------------------------------------
describe('stages 2-3: contributions compile to a production policy', () => {
  test('analytics-on policy covers formspark, botpoison, fonts, embed, analytics and baseline', () => {
    const dir = scratchDir('csp-spine-s2-');
    try {
      const run = runWritePolicy(dir, { analyticsOn: true });
      expect(run.status, run.stderr).toBe(0);
      assertPolicySurface(run.policy, run.headersText);
      const csp = cspLine(run.headersText);
      for (const origin of [
        'https://www.googletagmanager.com',
        'https://www.google-analytics.com',
        'https://www.clarity.ms',
        'https://c.bing.com',
      ]) {
        expect(csp).toContain(origin);
      }
      // Region property (headers-cache-region lock 4a): the writer's rules
      // live inside the marked region, so the file opens with the begin
      // marker before the /* block and ends the region with the end marker
      // after the /_assets/* immutable rule.
      expect(run.headersText.startsWith('# tamdoma:headers:begin\n/*\n')).toBe(true);
      expect(run.headersText).toContain('/_assets/*\n  Cache-Control: public, max-age=31536000, immutable');
      expect(run.headersText).toContain('# tamdoma:headers:end');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('analytics-off policy ships the same non-analytics grants (no --analytics input by design)', () => {
    expect(fs.existsSync(path.join(INPUTS, 'analytics-config-off.yaml'))).toBe(false);
    const dir = scratchDir('csp-spine-s2-');
    try {
      const run = runWritePolicy(dir, { analyticsOn: false });
      expect(run.status, run.stderr).toBe(0);
      assertPolicySurface(run.policy, run.headersText);
      const csp = cspLine(run.headersText);
      expect(csp).not.toContain('googletagmanager');
      expect(csp).not.toContain('google-analytics');
      expect(csp).not.toContain('clarity.ms');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

// The freshness scenario, shared by the stage-4 test and the scratch-lifetime
// failure case so both exercise the same embedDir cleanup: scratchDir is
// created inside, every step after it is in try, and the finally removes it.
// freshForms names the forms input for the current-build check; the stale
// check always writes its own forms-two.yaml inside embedDir.
function runFreshnessScenario(freshForms: string): { embedDir: string } {
  const embedDir = scratchDir('csp-spine-fresh-embeds-');
  try {
    const embedNotes = readJson(path.join(INPUTS, 'embeds.json')) as { source: string; kind: string }[];
    const embedArgs: string[] = [];
    embedNotes.forEach((note, index) => {
      const notePath = path.join(embedDir, 'embed-' + index + '.json');
      fs.writeFileSync(notePath, JSON.stringify(note) + '\n');
      embedArgs.push('--embed', notePath);
    });
    const freshnessArgs = (forms: string): string[] => [
      VERIFY_FRESHNESS,
      '--project', SITE,
      '--dist-root', path.join(SITE, 'dist'),
      '--analytics', path.join(INPUTS, 'analytics-config-on.yaml'),
      '--forms', forms,
      ...embedArgs,
    ];
    const fresh = spawnSync('bun', freshnessArgs(freshForms), {
      cwd: ROOT,
      encoding: 'utf8',
    });
    expect(fresh.status, fresh.stderr).toBe(0);

    const secondForm = fs.readFileSync(path.join(INPUTS, 'forms.yaml'), 'utf8') + [
      '  - provider: formspark',
      '    form_id: "SecondF0rm"',
      '    form_key: "site/second"',
      '    name: "Second form"',
      '    owner: "csp-spine-fixture"',
      '    action: "https://submit-form.com/SecondF0rm"',
      '    source: "/about"',
      '    source_ref: "inputs/formspark.yaml"',
      '',
    ].join('\n');
    const formsPath = path.join(embedDir, 'forms-two.yaml');
    fs.writeFileSync(formsPath, secondForm);
    const stale = spawnSync('bun', freshnessArgs(formsPath), { cwd: ROOT, encoding: 'utf8' });
    expect(stale.status, stale.stderr).toBe(1);
    expect(stale.stderr).toContain('CSP_STALE');
    expect(stale.stderr).toContain('owner=build-owner');
    return { embedDir };
  } finally {
    fs.rmSync(embedDir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// Stage 4 (real build): the policy region written pre-build lands in
// dist/_headers and the .build-origin.json csp block; a changed contribution
// changes the sha.
// ---------------------------------------------------------------------------
describe('stage 4: fixture astro build ships the written policy', () => {
  test('dist/_headers is byte-equal to the written file and build identity records the csp block', () => {
    ensureBuiltSite();
    const writtenHeaders = fs.readFileSync(path.join(SITE, 'public', '_headers'), 'utf8');
    const builtHeaders = fs.readFileSync(path.join(SITE, 'dist', '_headers'), 'utf8');
    expect(builtHeaders).toBe(writtenHeaders);
    const policy = JSON.parse(
      fs.readFileSync(path.join(SITE, 'csp-policy.json'), 'utf8'),
    ) as CspPolicyFile;
    const origin = readJson(path.join(SITE, 'dist', '.build-origin.json')) as {
      csp: { header: string | null; contributions_sha256: string | null };
    };
    expect(origin.csp.header).toBe(cspLine(builtHeaders));
    expect(origin.csp.contributions_sha256).toBe(policy.contributions_sha256);
  });

  test('a changed contribution produces a different contributions_sha256 than the recorded build', () => {
    ensureBuiltSite();
    const policy = JSON.parse(
      fs.readFileSync(path.join(SITE, 'csp-policy.json'), 'utf8'),
    ) as CspPolicyFile;
    const secondForm = fs.readFileSync(path.join(INPUTS, 'forms.yaml'), 'utf8') + [
      '  - provider: formspark',
      '    form_id: "SecondF0rm"',
      '    form_key: "site/second"',
      '    name: "Second form"',
      '    owner: "csp-spine-fixture"',
      '    action: "https://submit-form.com/SecondF0rm"',
      '    source: "/about"',
      '    source_ref: "inputs/formspark.yaml"',
      '',
    ].join('\n');
    const dir = scratchDir('csp-spine-s4-');
    try {
      const formsPath = path.join(dir, 'forms-two.yaml');
      fs.writeFileSync(formsPath, secondForm);
      const rerun = runWritePolicy(dir, { analyticsOn: true, forms: formsPath });
      expect(rerun.status, rerun.stderr).toBe(0);
      expect(rerun.policy.contributions_sha256).not.toBe(policy.contributions_sha256);
      const origin = readJson(path.join(SITE, 'dist', '.build-origin.json')) as {
        csp: { contributions_sha256: string | null };
      };
      expect(rerun.policy.contributions_sha256).not.toBe(origin.csp.contributions_sha256);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('csp-freshness accepts the current build and returns CSP_STALE when a contribution input changes post-build', () => {
    ensureBuiltSite();
    runFreshnessScenario(path.join(INPUTS, 'forms.yaml'));
  });
});

// ---------------------------------------------------------------------------
// Stage 5 (real, dry run): runPrep ships dist_root/_headers into
// public/_headers byte-equal, analytics on and off (:1883 regression).
// ---------------------------------------------------------------------------
describe('stage 5: runPrep requires the built _headers byte-equal in public/', () => {
  test('prep with the analytics-on dist passes the byte-equal headers check', async () => {
    ensureBuiltSite();
    const built = fs.readFileSync(path.join(SITE, 'dist', '_headers'), 'utf8');
    const pending: string[] = [];
    try {
      const fixture = await runSpinePrep(path.join(SITE, 'dist'));
      pending.push(fixture.root);
      expectShippedHeaders(SITE, built);
    } finally {
      for (const root of pending.splice(0)) fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test('prep with a baseline-only dist and matching public/_headers passes without writing', async () => {
    const pending: string[] = [];
    try {
      const baselineSite = scratchDir('csp-spine-baseline-site-');
      pending.push(baselineSite);
      const baselineRun = spawnSync('bun', [
        WRITE_POLICY,
        '--project', baselineSite,
      ], { cwd: ROOT, encoding: 'utf8' });
      expect(baselineRun.status ?? -1, baselineRun.stderr).toBe(0);
      const baseline = fs.readFileSync(path.join(baselineSite, 'public', '_headers'), 'utf8');
      expect(baseline).toContain('Content-Security-Policy: ' + BASELINE_HEADER);
      expect(baseline).not.toContain('googletagmanager');

      const previous = fs.readFileSync(path.join(SITE, 'public', '_headers'), 'utf8');
      fs.writeFileSync(path.join(SITE, 'public', '_headers'), baseline);
      try {
        const distDir = scratchDir('csp-spine-baseline-dist-');
        pending.push(distDir);
        fs.writeFileSync(path.join(distDir, '_headers'), baseline);
        const fixture = await runSpinePrep(distDir);
        pending.push(fixture.root);
        expectShippedHeaders(SITE, baseline);
        expect(fs.existsSync(path.join(INPUTS, 'analytics-config-off.yaml'))).toBe(false);
      } finally {
        fs.writeFileSync(path.join(SITE, 'public', '_headers'), previous);
      }
    } finally {
      for (const root of pending.splice(0)) fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// Stage 6 (real, in-process): the kit emdash worker sets the compiled CSP on
// the responses it generates.
// ---------------------------------------------------------------------------
describe('stage 6: emdash worker responses carry the compiled CSP', () => {
  test('a redirect response carries Content-Security-Policy equal to the policy header', async () => {
    const scratch = scratchDir('csp-spine-s6-');
    try {
      const srcDir = path.join(scratch, 'src');
      const emdashDir = path.join(srcDir, 'emdash');
      fs.mkdirSync(emdashDir, { recursive: true });
      fs.copyFileSync(EMDASH_WORKER_PATTERN, path.join(srcDir, 'worker.ts'));
      fs.copyFileSync(EMDASH_REDIRECTS, path.join(emdashDir, 'worker-redirects.ts'));
      for (const file of ['security-headers.json', 'canonical-host.json', 'static-build.json']) {
        fs.copyFileSync(
          path.join(ROOT, 'skills/dev-build-astro/test/emdash-kit/site/src/emdash', file),
          path.join(emdashDir, file),
        );
      }
      fs.writeFileSync(
        path.join(emdashDir, 'worker-redirects.json'),
        JSON.stringify({
          version: 1,
          rules: [{ source: '/old', destination: 'https://new.example.test', status: 301 }],
        }) + '\n',
      );
      // Stub @emdash-cms/cloudflare/worker via a scratch node_modules package.
      const stubPkg = path.join(scratch, 'node_modules', '@emdash-cms', 'cloudflare');
      fs.mkdirSync(stubPkg, { recursive: true });
      fs.writeFileSync(path.join(stubPkg, 'package.json'), JSON.stringify({
        name: '@emdash-cms/cloudflare',
        version: '0.0.0-fixture',
        exports: { './worker': './worker.ts' },
      }) + '\n');
      fs.writeFileSync(path.join(stubPkg, 'worker.ts'), [
        'export class PluginBridge {}',
        'export function createScheduledHandler() {',
        '  return async (_controller: unknown, _env: unknown, _ctx: unknown) => {};',
        '}',
        'export default {',
        '  async fetch(_request: Request, _env: unknown, _ctx: unknown) {',
        "    return new Response('emdash-stub', { status: 200 });",
        '  },',
        '};',
        '',
      ].join('\n'));
      // src/emdash/ exists, so the writer itself emits
      // src/emdash/csp-policy.json beside <project>/csp-policy.json.
      const policy = runWritePolicy(scratch, { analyticsOn: true });
      expect(policy.status, policy.stderr).toBe(0);
      expect(fs.existsSync(path.join(emdashDir, 'csp-policy.json'))).toBe(true);
      // The worker entry is a cloudflare:workers WorkerEntrypoint, which bun
      // cannot resolve in-process; bundle it with a constructor shim that
      // mirrors the runtime contract the class actually uses (constructor
      // ctx/env assignment), then drive a real instance. Importing the
      // typescript source directly must keep failing, because the import
      // itself is the unbundlable proof this stage's harness encodes.
      const bundle = await Bun.build({
        entrypoints: [path.join(srcDir, 'worker.ts')],
        target: 'browser',
        format: 'esm',
        plugins: [{
          name: 'shim-cloudflare-workers',
          setup(build): void {
            build.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'cf-workers', namespace: 'shim' }));
            build.onLoad({ filter: /.*/, namespace: 'shim' }, () => ({
              contents: 'export class WorkerEntrypoint { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }',
            }));
          },
        }],
      });
      if (!bundle.success) throw new Error('stage-6 worker bundle failed: ' + bundle.logs.join('\n'));
      const workerModule = await import(
        'data:text/javascript;base64,' + Buffer.from(await bundle.outputs[0]!.text()).toString('base64')
      ) as { default: new (ctx: unknown, env: unknown) => { fetch(request: Request): Promise<Response> } };
      const worker = new workerModule.default({}, {});
      const response = await worker.fetch(new Request('http://x/old'));
      expect(response.status).toBe(301);
      expect(response.headers.get('location')).toBe('https://new.example.test/');
      expect(response.headers.get('Content-Security-Policy')).toBe(policy.policy.header);
      const passthrough = await worker.fetch(new Request('http://x/other'));
      expect(passthrough.status).toBe(200);
      expect(passthrough.headers.get('Content-Security-Policy')).toBe(policy.policy.header);
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// Scratch lifetime (scratch-lifetime leaf): a prep that throws after creating
// its scratch repo must leave no csp-spine-* root under os.tmpdir(). The throw
// is forced at the real boundary: loadBuiltHeaders readFile on a _headers that
// is a directory raises EISDIR inside the real runPrep.
// ---------------------------------------------------------------------------
describe('scratch lifetime', () => {
  test('a throwing freshness step leaves no csp-spine-fresh-embeds-* scratch under os.tmpdir()', () => {
    // The freshness child exits nonzero on an unreadable forms input, so the
    // real fresh-run expect throws after embedDir exists — the failure the
    // criterion names — and the scenario's finally must remove the root.
    const missingForms = path.join(os.tmpdir(), 'csp-spine-no-such-forms.yaml');
    expect(() => runFreshnessScenario(missingForms)).toThrow();
    const leaked = fs.readdirSync(os.tmpdir()).filter(
      (entry) => entry.startsWith('csp-spine-fresh-embeds-'),
    );
    expect(leaked).toEqual([]);
  });

  test('a throwing spine prep leaves no csp-spine-* scratch under os.tmpdir()', async () => {
    const before = new Set(fs.readdirSync(os.tmpdir()));
    const bogusDist = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'spine-dist-')), 'dist');
    fs.mkdirSync(path.join(bogusDist, '_headers'), { recursive: true });
    try {
      await expect(runSpinePrep(bogusDist)).rejects.toThrow();
    } finally {
      fs.rmSync(path.dirname(bogusDist), { recursive: true, force: true });
    }
    const leaked = fs.readdirSync(os.tmpdir()).filter(
      (entry) => entry.startsWith('csp-spine-') && !before.has(entry),
    );
    expect(leaked).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Red case: a contribution dropped from the shipped deploy headers must turn
// stage 5's byte-equality check red. Simulated drift must be caught, not pass.
// ---------------------------------------------------------------------------
describe('red case: missing contribution in shipped headers flags drift', () => {
  test('a _headers missing one compiled contribution fails the shipped-headers check', () => {
    ensureBuiltSite();
    const built = fs.readFileSync(path.join(SITE, 'dist', '_headers'), 'utf8');
    const drifted = built.replace(' https://www.youtube.com', '');
    expect(drifted).not.toBe(built);
    expect(() => expectShippedHeaders(SITE, drifted)).toThrow();
  });
});

// ---------------------------------------------------------------------------
// Stage 7 (real): check-effective-policy.ts --built over the stage-4 dist.
// ---------------------------------------------------------------------------
interface CliFinding {
  verdict: string;
  directive: string;
  request_url: string;
  policy_source: string;
  detail: string;
}

function runCheckEffectivePolicy(args: string[]): { status: number; stdout: string; stderr: string } {
  const run = spawnSync('bun', [CHECK_EFFECTIVE_POLICY, ...args], { cwd: ROOT, encoding: 'utf8' });
  return { status: run.status ?? -1, stdout: run.stdout, stderr: run.stderr };
}

function cliFindings(stdout: string, stderr: string): CliFinding[] {
  const payload = stdout.trim() !== '' ? stdout : stderr;
  return (JSON.parse(payload) as { findings: CliFinding[] }).findings;
}

describe('stage 7: effective-policy check on built output', () => {
  test('the built dist passes --built with no findings', () => {
    ensureBuiltSite();
    const run = runCheckEffectivePolicy([
      '--built',
      '--dist-root', path.join(SITE, 'dist'),
      '--project-root', SITE,
      '--base-url', FIXTURE_BASE_URL,
    ]);
    expect(run.status, run.stderr + run.stdout).toBe(0);
    expect(cliFindings(run.stdout, run.stderr)).toHaveLength(0);
  }, 240000);

  test('a dist whose _headers drops the youtube frame-src grant fails naming frame-src', () => {
    ensureBuiltSite();
    const scratch = scratchDir('csp-spine-s7-');
    try {
      const dist = path.join(scratch, 'dist');
      fs.cpSync(path.join(SITE, 'dist'), dist, { recursive: true });
      const headersPath = path.join(dist, '_headers');
      const headers = fs.readFileSync(headersPath, 'utf8');
      const drifted = headers.replace(' https://www.youtube.com', '');
      expect(drifted).not.toBe(headers);
      fs.writeFileSync(headersPath, drifted);
      const run = runCheckEffectivePolicy([
        '--built',
        '--dist-root', dist,
        '--project-root', SITE,
        '--base-url', FIXTURE_BASE_URL,
      ]);
      expect(run.status, run.stderr).toBe(1);
      const findings = cliFindings(run.stdout, run.stderr);
      expect(findings.some((finding) =>
        finding.directive === 'frame-src'
        && finding.request_url.includes('www.youtube.com'))).toBe(true);
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// Stage 8 (recording): replay the committed served-headers capture through
// check-effective-policy.ts --served. Hand-written until the live run.
// ---------------------------------------------------------------------------
describe('stage 8: served-policy check replays the committed capture', () => {
  test('the hand-written capture passes --served', () => {
    expect(fs.existsSync(STAGE8_CAPTURE)).toBe(true);
    const run = runCheckEffectivePolicy([
      '--served',
      '--capture', STAGE8_CAPTURE,
      '--base-url', FIXTURE_BASE_URL,
    ]);
    expect(run.status, run.stderr + run.stdout).toBe(0);
    expect(cliFindings(run.stdout, run.stderr)).toHaveLength(0);
  });

  test('a served / policy missing the youtube frame-src token fails the check', () => {
    const capture = readJson(STAGE8_CAPTURE) as {
      routes: { path: string; headers: Record<string, string> }[];
    };
    const mutated = JSON.parse(JSON.stringify(capture)) as typeof capture;
    const route = mutated.routes.find((entry) => entry.path === '/');
    if (route === undefined) throw new Error('stage-8 capture has no / route');
    const original = route.headers['content-security-policy'];
    route.headers['content-security-policy'] = original.replace(' https://www.youtube.com', '');
    expect(route.headers['content-security-policy']).not.toBe(original);
    const dir = scratchDir('csp-spine-s8-');
    try {
      const capturePath = path.join(dir, 'capture.json');
      fs.writeFileSync(capturePath, JSON.stringify(mutated, null, 2) + '\n');
      const run = runCheckEffectivePolicy([
        '--served',
        '--capture', capturePath,
        '--base-url', FIXTURE_BASE_URL,
      ]);
      expect(run.status, run.stderr).toBe(1);
      const findings = cliFindings(run.stdout, run.stderr);
      expect(findings.some((finding) =>
        finding.directive === 'frame-src'
        && finding.request_url.includes('www.youtube.com'))).toBe(true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
