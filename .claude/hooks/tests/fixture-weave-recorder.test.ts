import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, expect, test } from 'bun:test';

// fixture-weave-recorder tests: deliberate-break refusals (grant, unit
// names) and failed-run cleanup of scratch consumer + trust keys. The
// recorder runs in a subprocess like record-satellite-write-stage.test.ts:
// a preload mocks the consumer builder, the fixture upstream steps, the
// replay helpers and the tier check so no model call is ever launched from
// the test.

const repo: string = path.resolve(import.meta.dir, '../../..');
const roots: string[] = [];
const recorderRel: string = '.claude/workflow/scripts/record-fixture-weave.ts';
const fixtureTreeRel: string = '.claude/workspaces/seo/satellite-network/test/fixture-network';
const GRANT: string = 'fixture-weave re-record under the 2026-11-11 operator grant';
const OLD_GRANT: string = 'fixture-weave re-record under the 2026-11-05 operator grant';

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

function fixture(): string {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'fixture-weave-recorder-'));
  roots.push(root);
  const scripts: string = path.join(root, '.claude/workflow/scripts');
  fs.mkdirSync(scripts, { recursive: true });
  fs.copyFileSync(path.join(repo, recorderRel), path.join(root, recorderRel));
  fs.symlinkSync(path.join(repo, '.claude/workflow/scripts/lib'), path.join(scripts, 'lib'));
  fs.symlinkSync(path.join(repo, '.claude/workflow/scripts/run-satellite-live-replay.ts'), path.join(scripts, 'run-satellite-live-replay.ts'));
  fs.symlinkSync(path.join(repo, '.claude/skills'), path.join(root, '.claude/skills'));
  const runnerDir: string = path.join(root, '.claude/workspaces/seo/satellite-network/test');
  fs.mkdirSync(runnerDir, { recursive: true });
  fs.symlinkSync(path.join(repo, fixtureTreeRel), path.join(runnerDir, 'fixture-network'));
  fs.symlinkSync(
    path.join(repo, '.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts'),
    path.join(runnerDir, 'run-fixture-network.ts'),
  );
  fs.writeFileSync(path.join(root, '.claude.json'), JSON.stringify({ projects: { '/unrelated': { hasTrustDialogAccepted: true } } }));
  fs.writeFileSync(path.join(root, 'preload.ts'), `
import { mock } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
const root: string = ${JSON.stringify(root)};
const repo: string = ${JSON.stringify(repo)};
const os = await import('os');
mock.module('os', () => ({ ...os, homedir: () => root }));
const recordEvent = (event: string): void => fs.appendFileSync(path.join(root, 'events.jsonl'), JSON.stringify(event) + '\\n');
const consumerModule = await import(path.join(repo, '.claude/workflow/scripts/lib/satellite-replay-consumer.ts'));
mock.module(path.join(repo, '.claude/workflow/scripts/lib/satellite-replay-consumer.ts'), () => ({
  ...consumerModule,
  createReplayConsumer: async (evidenceDir: string) => {
    const consumer: string = path.join(evidenceDir, 'consumer');
    fs.mkdirSync(path.join(consumer, '.claude'), { recursive: true });
    fs.writeFileSync(path.join(consumer, '.claude/settings.json'), '{}');
    consumerModule.acceptConsumerTrust(consumer, path.join(root, '.claude.json'));
    if (process.env.RECORDER_TEST_FAILURE === 'setup') throw new Error('fixture setup failure');
    return { root: consumer, revision: 'fixture', env: {}, trap_log_path: '', trap_preload_flag: '', tracked_bytes: [] };
  },
}));
const runner = await import(path.join(repo, '.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts'));
mock.module(path.join(repo, '.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts'), () => ({
  ...runner,
  execNetworkInit: async () => 'stub', execProviderBuild: async () => 'stub',
  execPoolBuild: async () => 'stub', execNetworkPlan: async () => 'stub',
  execPersonas: async () => 'stub', execSitemaps: async () => 'stub',
  execWeaveCopy: async () => 'stub',
}));
const replay = await import(path.join(repo, '.claude/workflow/scripts/run-satellite-live-replay.ts'));
mock.module(path.join(repo, '.claude/workflow/scripts/run-satellite-live-replay.ts'), () => ({
  ...replay,
  applyConsumerEnv: () => {}, bootstrapWorkspaceState: () => {}, enterBlueprint: () => {},
  advanceOrdinary: () => {}, advanceChecked: () => {},
  readPinnedTier: () => ({ model: 'claude-sonnet-5-5', effort: 'high' }),
  slotGroupMembers: () => ['meta-batch-slot-6'],
  spawnBun: (args: string[]) => {
    const handoff = JSON.parse(fs.readFileSync(args[2], 'utf8'));
    fs.mkdirSync(handoff.outputs.report_dir, { recursive: true });
    fs.writeFileSync(path.join(handoff.outputs.report_dir, 'repairs.json'), JSON.stringify({ repairs: [] }));
    return { code: 0, stdout: '', stderr: '' };
  },
  runBun: (args: string[], cwd: string, label: string) => {
    if (label.includes('prepare-briefs') || label === 'batch-lane create round-2') {
      const round: string = label.includes('prepare-briefs') ? 'round-1' : 'round-2';
      const handoffs: string = path.join(replay.consumerPaths(cwd, 'fixture-network-2026-q1').controlRoot, 'content-handoffs', round);
      fs.mkdirSync(handoffs, { recursive: true });
      const handoffCount: number = Number(process.env.RECORDER_TEST_HANDOFFS ?? '1');
      for (let index = 0; index < handoffCount; index += 1) fs.writeFileSync(path.join(handoffs, 'fixture-' + index + '.json'), '{}');
      fs.writeFileSync(path.join(handoffs, 'objective.md'), '');
      const content: string = path.join(replay.consumerPaths(cwd, 'fixture-network-2026-q1').artifactRoot, 'site-3/04-content');
      fs.mkdirSync(content, { recursive: true });
      fs.writeFileSync(path.join(content, 'link-plan.json'), JSON.stringify({ pages: [] }));
      fs.writeFileSync(path.join(content, 'dilutors.json'), JSON.stringify({ pages: [] }));
    }
  },
  runBatchChunk: async (_consumer: object, _paths: object, _phase: string, jobs: object[], seams: { launch: (job: object) => Promise<unknown> }) => {
    for (const job of jobs) await seams.launch(job);
    if (process.env.RECORDER_TEST_FAILURE === 'session') throw new Error('fixture session failure');
    return [];
  },
}));
const trace = await import(path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts'));
mock.module(path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts'), () => ({
  ...trace,
  checkChildTier: () => ({ pass: true, failure: null }),
  launchSkillSessionAsync: async () => {
    recordEvent('batch');
    return { done: Promise.resolve({ argv: [], cwd: '', session_id: 'stub-batch', dispatches: [] }) };
  },
}));
const contractPath: string = path.join(repo, '.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts');
const contract = await import(contractPath);
mock.module(contractPath, () => ({ ...contract, loadProvidersDossier: () => ({ geographies: [] }) }));
`);
  return root;
}

function run(root: string, args: string[], failure: string, env: Record<string, string> = {}): { code: number; stderr: string; stdout: string } {
  const result = Bun.spawnSync({
    cmd: [process.execPath, '--preload', path.join(root, 'preload.ts'), path.join(root, recorderRel), ...args],
    cwd: root,
    env: { ...process.env, RECORDER_TEST_FAILURE: failure, ...env },
    stdout: 'pipe', stderr: 'pipe',
  });
  return { code: result.exitCode, stderr: result.stderr.toString(), stdout: result.stdout.toString() };
}

function loggedScratchRoot(stdout: string): string {
  return stdout.match(/^.*scratch root: (\S+)/m)?.[1] ?? '';
}

const hashTree = (root: string): Map<string, string> => {
  const out = new Map<string, string>();
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile()) out.set(path.relative(root, p), Bun.hash(fs.readFileSync(p)).toString(16));
    }
  };
  walk(root);
  return out;
};

// criterion 2: a wrong or missing --grant literal, missing --units, or a
// unit that is neither a page in the site's sitemap nor its chrome unit
// refuses with exit 2 before any consumer build or session launch.
// weave-recorder-session-limit: --max-sessions is required, a whole number
// from 1 to 24; the consumed 2026-11-05 grant literal is refused.
for (const args of [
  [] as string[],
  ['--grant', 'wrong literal', '--units', 'site-3/our-story'],
  ['--grant', GRANT] as string[],
  ['--grant', GRANT, '--units', 'site-3/no-such-page'],
  ['--grant', GRANT, '--units', 'site-3/bogus/extra'],
  ['--grant', GRANT, '--units', 'site-9/our-story'],
  ['--grant', GRANT, '--units', 'site-3/our-story'] as string[],
  ['--grant', GRANT, '--units', 'site-3/our-story', '--max-sessions', '1.5'],
  ['--grant', GRANT, '--units', 'site-3/our-story', '--max-sessions', 'abc'],
  ['--grant', GRANT, '--units', 'site-3/our-story', '--max-sessions', '0'],
  ['--grant', GRANT, '--units', 'site-3/our-story', '--max-sessions', '-1'],
  ['--grant', GRANT, '--units', 'site-3/our-story', '--max-sessions', '25'],
  ['--grant', OLD_GRANT, '--units', 'site-3/our-story', '--max-sessions', '4'],
]) {
  test(`usage refusal for ${args.join(' ') || '(no args)'} exits 2, builds nothing and leaves the fixture`, () => {
    const root: string = fixture();
    const before = hashTree(path.join(repo, fixtureTreeRel));
    // 'session' failure keeps rows the unguarded recorder would accept from
    // reaching a real launch: runBatchChunk throws before any session.
    const result = run(root, args, 'session');
    expect(result.code).toBe(2);
    expect(fs.existsSync(loggedScratchRoot(result.stdout))).toBe(false);
    expect(hashTree(path.join(repo, fixtureTreeRel))).toEqual(before);
  });
}

// criterion 3: a failed run removes the scratch consumer and every trust key
// it accepted, leaving the fixture tree untouched.
for (const failure of ['setup', 'session']) {
  test(`failed ${failure} attempt removes scratch and trust without a model call`, () => {
    const root: string = fixture();
    const before = hashTree(path.join(repo, fixtureTreeRel));
    const result = run(root, ['--grant', GRANT, '--units', 'site-3/our-story', '--max-sessions', '4'], failure);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(`fixture ${failure} failure`);
    const scratchRoot: string = loggedScratchRoot(result.stdout);
    expect(scratchRoot.startsWith(os.tmpdir() + path.sep)).toBe(true);
    expect(fs.existsSync(scratchRoot)).toBe(false);
    expect(JSON.parse(fs.readFileSync(path.join(root, '.claude.json'), 'utf8'))).toEqual({ projects: { '/unrelated': { hasTrustDialogAccepted: true } } });
    expect(hashTree(path.join(repo, fixtureTreeRel))).toEqual(before);
  });
}

// working-title-name: batch-lane emits one handoff per units_per_batch slice,
// so a named site can span several handoffs. The recorder accepts the count
// batch-lane emits and sizes the batch-session guard from it (create handoffs
// plus one mechanical repair per named site plus one copy repair), so a
// four-handoff site reaches the session launch instead of refusing.
test('a named site split across four batch handoffs reaches the session launch', () => {
  const root: string = fixture();
  const result = run(root, ['--grant', GRANT, '--units', 'site-3/our-story', '--max-sessions', '24'], 'session', { RECORDER_TEST_HANDOFFS: '4' });
  expect(result.stderr).not.toContain('batch-lane create emitted');
  expect(result.stderr).not.toContain('session guard');
  expect(result.stderr).toContain('fixture session failure');
  expect(result.code).toBe(1);
});

// weave-recorder-session-limit criterion 5: the batch pool ceiling still
// stops a run at 22 batch sessions when --max-sessions is set higher (24).
// 23 create handoffs trip the existing guard before any launch.
test('batch pool ceiling stops a 23-session run above the session limit', () => {
  const root: string = fixture();
  const before = hashTree(path.join(repo, fixtureTreeRel));
  const result = run(root, ['--grant', GRANT, '--units', 'site-3/our-story', '--max-sessions', '24'], 'session', { RECORDER_TEST_HANDOFFS: '23' });
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('session guard: batch session 23 exceeds budget 22');
  const eventsFile: string = path.join(root, 'events.jsonl');
  const events: string[] = fs.existsSync(eventsFile)
    ? fs.readFileSync(eventsFile, 'utf8').trim().split('\n').map((line: string): string => JSON.parse(line) as string)
    : [];
  expect(events).toEqual(new Array(22).fill('batch'));
  expect(hashTree(path.join(repo, fixtureTreeRel))).toEqual(before);
});

// A recorded keep-set body that predates a dossier credit rule is baseline
// residue for verify to report, not a pre-launch halt: site-2's recorded
// desert-line-plumbing credits maps.example while its rebuilt dossier
// provider carries a google_business_profile.
test('keep-set evidence synthesis accepts a recorded body that predates the dossier credit rule', async () => {
  const { buildProviders } = await import(path.join(repo, '.claude/skills/arch-discover-providers/scripts/build-providers.ts'));
  const { loadProvidersDossier } = await import(path.join(repo, '.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts'));
  const { synthesizeEvidence } = await import(path.join(repo, recorderRel));
  const fixtureRoot: string = path.join(repo, fixtureTreeRel);
  const readFixture = <T>(rel: string): T => JSON.parse(fs.readFileSync(path.join(fixtureRoot, rel), 'utf8')) as T;
  const config: object = readFixture('control/satellite-network-config.json');
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'fixture-weave-keep-set-'));
  roots.push(root);
  const providersPath: string = path.join(root, 'providers.json');
  fs.writeFileSync(providersPath, JSON.stringify(buildProviders(
    readFixture('00-network/provider-observations.json'),
    config,
    { minProviders: 8, operatorRanking: readFixture('00-network/operator-ranking.json') },
  )));
  const manifest: { pages: { slug: string }[] } =
    readFixture('sites/site-2/04-content/weave-manifest.json');
  const entry = manifest.pages.find((page) => page.slug === 'desert-line-plumbing');
  if (entry === undefined) throw new Error('site-2 manifest has no desert-line-plumbing entry');
  const evidence: Record<string, unknown> = await synthesizeEvidence({
    siteRootAbs: path.join(fixtureRoot, 'sites/site-2'),
    slug: entry.slug,
    entry,
    dossier: loadProvidersDossier(providersPath),
    targetCity: 'Tucson',
  });
  expect(evidence.slug).toBe('desert-line-plumbing');
});
