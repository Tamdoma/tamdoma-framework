/**
 * satellite-replay-consumer test
 *
 * Proves the live-replay consumer lib against scratch repos under os.tmpdir()
 * (never the worktree):
 * - dirty source tree -> stable 'dirty-worktree' error naming the status lines
 * - clean tree -> consumer holds HEAD's bytes, tracked_bytes sha256 equal the
 *   HEAD blobs, and install ran as 'bun install --frozen-lockfile' (PATH shim
 *   logs argv; no network install)
 * - env carries the trap preload, no ANTHROPIC_API_KEY, no launcher vars
 * - trap blocks fetch to api.anthropic.com (logged), ignores refused localhost
 * - seed writes config + operator-ranking input + recorded observations
 *   (no frozen outputs); readTrapHits parses the log
 * - trust pre-accepted for the consumer dir in a scratch trust store
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { execFileSync } from 'child_process';
import {
  acceptConsumerTrust,
  createReplayConsumer,
  offlineLedgerInitSpawn,
  parseTrapLog,
  scriptEnv,
  seedFixtureNetwork,
  readTrapHits,
  readTrapHitsArmed,
  type ReplayConsumer,
} from '../../workflow/scripts/lib/satellite-replay-consumer';
import type { SatelliteNetworkConfig } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';

const repoRoot = path.resolve(import.meta.dir, '..', '..', '..');
const FIXTURE_ROOT = path.join(
  repoRoot,
  '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network',
);
const INJECTOR_NEEDLE = '$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts';
const BACKTICK = String.fromCharCode(96);

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const p of cleanupPaths) fs.rmSync(p, { recursive: true, force: true });
});

function tmpdir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanupPaths.push(dir);
  return dir;
}

function git(args: string[], cwd: string): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function sha256File(absPath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

function makeSourceRepo(): string {
  const src = tmpdir('replay-src-');
  git(['init', '-q'], src);
  fs.writeFileSync(path.join(src, 'package.json'), JSON.stringify({ name: 'scratch-consumer', version: '0.0.0' }) + '\n');
  fs.writeFileSync(path.join(src, 'bun.lock'), '{"lockfileVersion":1,"packages":{}}\n');
  const skillDir = path.join(src, '.claude', 'skills', 'meta-test-skill');
  fs.mkdirSync(skillDir, { recursive: true });
  const injectorLine = '!' + BACKTICK + INJECTOR_NEEDLE + ' meta-test-skill "$ARGUMENTS"' + BACKTICK;
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), '---\nname: meta-test-skill\n---\n' + injectorLine + '\n');
  git(['add', '-A'], src);
  git(['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'init'], src);
  return src;
}

// One committed file per excluded class plus the kept set the criterion
// names: harness, a plain hooks/tests script, a skill test/ dir's
// non-test-file, bunfig.toml + its preload, and a file named like a
// verbatim machinery entry. The consumer the builder produces must drop
// every excluded path and keep the rest.
function makeJudgeRepo(): string {
  const src = makeSourceRepo();
  const put = (rel: string, content: string): void => {
    const abs = path.join(src, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  };
  put('issues/note.md', 'issue note\n');
  put('learnings/LESSONS.md', '# Lessons\n');
  put('some.test.ts', 'export {}\n');
  put('.claude/hooks/tests/replay.test.ts', 'export {}\n');
  put('.claude/hooks/tests/fixtures/spine/expected.json', '{}\n');
  put('.claude/hooks/tests/harness/helper.ts', 'export const h = 1;\n');
  put('.claude/hooks/tests/harness/fixtures/baseline.json', '{}\n');
  put('.claude/hooks/tests/plain-script.ts', 'export {}\n');
  put('.claude/workflow/scripts/fixtures/snap/x.json', '{}\n');
  put('.claude/workflow/scripts/recordings/proof/x.json', '{}\n');
  put('.claude/workflow/scripts/lib/satellite-trial.ts', 'export {}\n');
  put('.claude/workflow/scripts/run-satellite-live-replay.ts', 'export {}\n');
  put('.claude/workspaces/seo/satellite-network/test/fixture-network/control/c.json', '{}\n');
  put('.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/r/x.json', '{}\n');
  put('.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/r/x.json', '{}\n');
  put('.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/manifest.json', '{}\n');
  put('.claude/skills/arch-plan-satellite-network/test/init-preload.ts', 'export {}\n');
  put('.claude/skills/arch-plan-satellite-network/test/pin.test.ts', 'export {}\n');
  put('bunfig.toml', '[test]\npreload = ["./.claude/hooks/tests/harness/helper.ts"]\n');
  git(['add', '-A'], src);
  git(['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'judges'], src);
  return src;
}

const EXCLUDED_JUDGE_RELS: readonly string[] = [
  'issues',
  'learnings',
  'some.test.ts',
  '.claude/hooks/tests/replay.test.ts',
  '.claude/hooks/tests/fixtures',
  '.claude/workflow/scripts/fixtures',
  '.claude/workflow/scripts/recordings',
  '.claude/workflow/scripts/lib/satellite-trial.ts',
  '.claude/workflow/scripts/run-satellite-live-replay.ts',
  '.claude/workspaces/seo/satellite-network/test/fixture-network',
  '.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings',
  '.claude/skills/test-audit-technical-seo/kit/fixtures/recordings',
  '.claude/skills/arch-plan-satellite-network/test/pin.test.ts',
];

const KEPT_CONSUMER_RELS: readonly string[] = [
  'bunfig.toml',
  '.claude/hooks/tests/harness/helper.ts',
  '.claude/hooks/tests/harness/fixtures/baseline.json',
  '.claude/hooks/tests/plain-script.ts',
  '.claude/skills/arch-plan-satellite-network/test/init-preload.ts',
  '.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/manifest.json',
];

function makeBunShim(): { binDir: string; logPath: string } {
  const dir = tmpdir('replay-bun-shim-');
  const binDir = path.join(dir, 'bin');
  const logPath = path.join(dir, 'argv.log');
  fs.mkdirSync(binDir, { recursive: true });
  const shim = path.join(binDir, 'bun');
  fs.writeFileSync(shim, '#!/bin/sh\necho "$*" >> "' + logPath + '"\nexit 0\n');
  fs.chmodSync(shim, 0o755);
  return { binDir, logPath };
}

async function makeCleanConsumer(): Promise<{ consumer: ReplayConsumer; src: string; shim: { binDir: string; logPath: string }; claudeJson: string }> {
  const src = makeSourceRepo();
  const shim = makeBunShim();
  const evidence = tmpdir('replay-evidence-');
  const claudeJson = path.join(tmpdir('replay-trust-'), 'claude.json');
  const consumer = await createReplayConsumer(evidence, {
    root: src,
    claudeJsonPath: claudeJson,
    env: {
      ...process.env,
      PATH: shim.binDir + path.delimiter + process.env.PATH,
      ANTHROPIC_API_KEY: 'sk-ant-test',
      CLAUDE_PROJECT_DIR: '/wrong',
      TAMDOMA_TEST_SPEC_ROOT: '/wrong',
      CLAUDE_CODE_EFFORT_LEVEL: 'low',
    },
  });
  return { consumer, src, shim, claudeJson };
}

test('dirty worktree throws stable dirty-worktree error naming status lines', async () => {
  const src = makeSourceRepo();
  fs.writeFileSync(path.join(src, 'dirty.txt'), 'uncommitted\n');
  fs.writeFileSync(path.join(src, 'package.json'), '{"name":"mutated"}\n');
  const evidence = tmpdir('replay-evidence-');
  let thrown: Error | null = null;
  try {
    await createReplayConsumer(evidence, { root: src });
  } catch (error) {
    thrown = error as Error;
  }
  expect(thrown).not.toBeNull();
  expect(thrown!.name).toBe('dirty-worktree');
  expect(thrown!.message).toContain('dirty-worktree');
  expect(thrown!.message).toContain('dirty.txt');
  expect(thrown!.message).toContain('package.json');
});

test('allowDirtySource builds a consumer from a dirty source at committed bytes', async () => {
  const src = makeSourceRepo();
  fs.writeFileSync(path.join(src, 'dirty.txt'), 'uncommitted\n');
  fs.writeFileSync(path.join(src, 'package.json'), '{"name":"mutated"}\n');
  const shim = makeBunShim();
  const consumer = await createReplayConsumer(tmpdir('replay-evidence-'), {
    root: src,
    allowDirtySource: true,
    claudeJsonPath: path.join(tmpdir('replay-trust-'), 'claude.json'),
    env: { ...process.env, PATH: shim.binDir + path.delimiter + process.env.PATH },
  });
  expect(consumer.revision).toBe(git(['rev-parse', 'HEAD'], src));
  expect(fs.readFileSync(path.join(consumer.root, 'package.json'), 'utf8').trim()).toBe(
    git(['show', 'HEAD:package.json'], src),
  );
  expect(fs.existsSync(path.join(consumer.root, 'dirty.txt'))).toBe(false);
});

test('clean tree materializes HEAD bytes; install ran frozen via PATH shim', async () => {
  const { consumer, src, shim } = await makeCleanConsumer();
  const head = git(['rev-parse', 'HEAD'], src);
  expect(consumer.revision).toBe(head);
  for (const rel of ['package.json', 'bun.lock']) {
    const headBlob = git(['show', 'HEAD:' + rel], src);
    expect(fs.readFileSync(path.join(consumer.root, rel), 'utf8').trim()).toBe(headBlob);
  }
  expect(consumer.tracked_bytes).toEqual([
    { path: 'package.json', sha256: sha256File(path.join(consumer.root, 'package.json')) },
    { path: 'bun.lock', sha256: sha256File(path.join(consumer.root, 'bun.lock')) },
  ]);
  const argvLog = fs.readFileSync(shim.logPath, 'utf8');
  expect(argvLog).toContain('install --frozen-lockfile');
  // Injector rewrite: consumer SKILL.md names the consumer path, not $(git rev-parse).
  const skillMd = fs.readFileSync(path.join(consumer.root, '.claude', 'skills', 'meta-test-skill', 'SKILL.md'), 'utf8');
  expect(skillMd).toContain(consumer.root + '/.claude/skills/_shared/scripts/inject-context.ts');
  expect(skillMd).not.toContain('$(git rev-parse');
  // consumer is its own git repo
  expect(git(['rev-parse', '--is-inside-work-tree'], consumer.root)).toBe('true');
});

test('consumer env drops API key and launcher vars; trap flag travels separately', async () => {
  const { consumer } = await makeCleanConsumer();
  expect(consumer.env.ANTHROPIC_API_KEY).toBeUndefined();
  expect(consumer.env.CLAUDE_PROJECT_DIR).toBeUndefined();
  expect(consumer.env.TAMDOMA_TEST_SPEC_ROOT).toBeUndefined();
  expect(consumer.env.CLAUDE_CODE_EFFORT_LEVEL).toBeUndefined();
  expect(consumer.env.BUN_OPTIONS).toBeUndefined();
  expect(consumer.env.SATELLITE_REPLAY_TRAP_LOG).toBe(consumer.trap_log_path);
  const preloadFlag = '--preload=';
  expect(consumer.trap_preload_flag.startsWith(preloadFlag)).toBe(true);
  const trapPath = consumer.trap_preload_flag.slice(preloadFlag.length);
  expect(path.isAbsolute(trapPath)).toBe(true);
  expect(fs.existsSync(trapPath)).toBe(true);
  expect(trapPath.startsWith(consumer.root + path.sep)).toBe(true);
  expect(scriptEnv(consumer).BUN_OPTIONS).toBe(consumer.trap_preload_flag);
});

test('trap blocks api.anthropic.com with a log line; refused localhost is untrapped', async () => {
  const { consumer } = await makeCleanConsumer();
  const env = { ...scriptEnv(consumer), PATH: process.env.PATH };
  const code = [
    'try { await fetch("https://api.anthropic.com/v1/x"); } catch (e) { console.log("threw"); }',
    'try { await fetch("http://127.0.0.1:9/"); } catch (e) { console.log("refused"); }',
  ].join(' ');
  const proc = Bun.spawnSync({ cmd: ['bun', '-e', code], env, stdout: 'pipe', stderr: 'pipe' });
  const out = proc.stdout.toString();
  expect(out).toContain('threw');
  expect(out).toContain('refused');
  // The preload arms the log before user code runs, so the hit is the second
  // line; hit lines keep {url, at} and gain no event key.
  const log = fs.readFileSync(consumer.trap_log_path, 'utf8').trim().split('\n');
  expect(log.length).toBe(2);
  expect(JSON.parse(log[0]).event).toBe('armed');
  const hit = JSON.parse(log[1]);
  expect(hit.url).toBe('https://api.anthropic.com/v1/x');
  expect(typeof hit.at).toBe('string');
  expect('event' in hit).toBe(false);
});

const ARMED_LINE = JSON.stringify({ event: 'armed', at: '2026-12-02T00:00:00.000Z' });
const HIT_LINE = JSON.stringify({ url: 'https://api.anthropic.com/v1/messages', at: '2026-12-02T00:00:01.000Z' });

test('parseTrapLog returns the armed count and hits; any other line throws naming it', () => {
  const parsed = parseTrapLog(ARMED_LINE + '\n' + HIT_LINE + '\n' + ARMED_LINE + '\n\n');
  expect(parsed.armed).toBe(2);
  expect(parsed.hits).toEqual([{ url: 'https://api.anthropic.com/v1/messages', at: '2026-12-02T00:00:01.000Z' }]);
  expect(parseTrapLog('').armed).toBe(0);
  for (const bad of [
    'not json',
    '{"event":"armed"}',
    '{"url":1,"at":"2026-12-02T00:00:01.000Z"}',
    '{"url":"https://api.anthropic.com/v1/messages"}',
    '{"event":"boom","at":"2026-12-02T00:00:01.000Z"}',
  ]) {
    let thrown: Error | null = null;
    try {
      parseTrapLog(bad + '\n');
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown, 'no throw for malformed line ' + bad).not.toBeNull();
    expect(thrown!.message).toContain(bad);
  }
});

// A stub consumer naming a scratch log path; no consumer build needed.
function stubConsumer(scratchDir: string, trapLogPath: string, flag: string): ReplayConsumer {
  return { root: scratchDir, revision: 'deadbeef', env: {}, trap_log_path: trapLogPath, trap_preload_flag: flag, tracked_bytes: [] };
}

test('readTrapHitsArmed refuses a log with no armed line when the preload flag is set', async () => {
  const dir = tmpdir('trap-armed-');
  const missing = path.join(dir, 'missing.log');
  for (const setup of [
    { label: 'missing file', path: missing, lines: null },
    { label: 'empty file', path: path.join(dir, 'empty.log'), lines: '' },
    { label: 'hits only', path: path.join(dir, 'hits.log'), lines: HIT_LINE + '\n' },
  ]) {
    if (setup.lines !== null) fs.writeFileSync(setup.path, setup.lines);
    const consumer = stubConsumer(dir, setup.path, '--preload=nope');
    let thrown: Error | null = null;
    try {
      await readTrapHitsArmed(consumer);
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown, 'no refusal for ' + setup.label).not.toBeNull();
    expect(thrown!.message).toContain('trap-not-armed');
  }
});

test('readTrapHitsArmed returns the hits when an armed line exists', async () => {
  const dir = tmpdir('trap-armed-');
  const log = path.join(dir, 'trap.log');
  fs.writeFileSync(log, ARMED_LINE + '\n' + HIT_LINE + '\n');
  const hits = await readTrapHitsArmed(stubConsumer(dir, log, '--preload=nope'));
  expect(hits).toEqual([{ url: 'https://api.anthropic.com/v1/messages', at: '2026-12-02T00:00:01.000Z' }]);
  const clean = path.join(dir, 'clean.log');
  fs.writeFileSync(clean, ARMED_LINE + '\n');
  expect(await readTrapHitsArmed(stubConsumer(dir, clean, '--preload=nope'))).toEqual([]);
});

test('readTrapHitsArmed never refuses when the preload flag is empty', async () => {
  const dir = tmpdir('trap-armed-');
  const missing = path.join(dir, 'missing.log');
  expect(await readTrapHitsArmed(stubConsumer(dir, missing, ''))).toEqual([]);
  const hitsOnly = path.join(dir, 'hits.log');
  fs.writeFileSync(hitsOnly, HIT_LINE + '\n');
  expect((await readTrapHitsArmed(stubConsumer(dir, hitsOnly, ''))).length).toBe(1);
});

test('readTrapHitsArmed returns [] without refusing for an empty trap_log_path', async () => {
  const dir = tmpdir('trap-armed-');
  expect(await readTrapHitsArmed(stubConsumer(dir, '', '--preload=nope'))).toEqual([]);
});

test('trust pre-accepted for consumer dir; other entries preserved', async () => {
  const { consumer, claudeJson } = await makeCleanConsumer();
  const store = JSON.parse(fs.readFileSync(claudeJson, 'utf8')) as { projects: Record<string, { hasTrustDialogAccepted?: boolean }> };
  expect(store.projects[consumer.root].hasTrustDialogAccepted).toBe(true);

  const other = path.join(tmpdir('replay-trust-'), 'claude.json');
  fs.writeFileSync(other, JSON.stringify({ projects: { '/elsewhere': { hasTrustDialogAccepted: true, lastCost: 3 } } }) + '\n');
  acceptConsumerTrust(consumer.root, other);
  const merged = JSON.parse(fs.readFileSync(other, 'utf8')) as { projects: Record<string, Record<string, unknown>> };
  expect(merged.projects['/elsewhere']).toEqual({ hasTrustDialogAccepted: true, lastCost: 3 });
  expect(merged.projects[consumer.root].hasTrustDialogAccepted).toBe(true);
});

test('seed writes config + ranking input + recorded observations; no frozen outputs', async () => {
  const { consumer } = await makeCleanConsumer();
  const seeded = await seedFixtureNetwork(consumer);
  expect(seeded.network_id).toBe('fixture-network-2026-q1');
  const expectedConfig = path.join(
    consumer.root, '.spec', 'workspaces', 'seo', 'satellite-network',
    'fixture-network-2026-q1', 'satellite-network-config.json',
  );
  expect(seeded.config_path).toBe(expectedConfig);
  expect(fs.readFileSync(expectedConfig, 'utf8')).toBe(
    fs.readFileSync(path.join(FIXTURE_ROOT, 'control', 'satellite-network-config.json'), 'utf8'),
  );
  const expectedRanking = path.join(
    consumer.root, '.spec', 'workspaces', 'seo', 'satellite-network',
    'fixture-network-2026-q1', 'operator-ranking.json',
  );
  expect(fs.readFileSync(expectedRanking, 'utf8')).toBe(
    fs.readFileSync(path.join(FIXTURE_ROOT, '00-network', 'operator-ranking.json'), 'utf8'),
  );
  const outDir = path.join(consumer.root, 'seo', 'satellite-network', 'fixture-network-2026-q1', '00-network');
  for (const rel of ['provider-observations.json', 'pool-observations.json']) {
    expect(fs.readFileSync(path.join(outDir, rel), 'utf8')).toBe(
      fs.readFileSync(path.join(FIXTURE_ROOT, '00-network', rel), 'utf8'),
    );
  }
  expect(fs.existsSync(path.join(outDir, 'pools'))).toBe(false);
  expect(fs.existsSync(path.join(outDir, 'citations.json'))).toBe(false);
  expect(fs.existsSync(path.join(outDir, 'providers.json'))).toBe(false);

  fs.writeFileSync(consumer.trap_log_path, [
    { url: 'https://api.anthropic.com/v1/messages', at: '2026-09-28T00:00:00.000Z' },
    { url: 'https://api.anthropic.com/v1/x', at: '2026-09-28T00:00:01.000Z' },
  ].map((row) => JSON.stringify(row)).join('\n') + '\n');
  const hits = await readTrapHits(consumer);
  expect(hits).toEqual([
    { url: 'https://api.anthropic.com/v1/messages', at: '2026-09-28T00:00:00.000Z' },
    { url: 'https://api.anthropic.com/v1/x', at: '2026-09-28T00:00:01.000Z' },
  ]);
});

test('the replay stages fixture About title research before the finalize session', async () => {
  const { consumer } = await makeCleanConsumer();
  const seeded = await seedFixtureNetwork(consumer);
  const titleResearch = path.join('00-network', 'about-titles-research.json');
  const staged = path.join(consumer.root, 'seo', 'satellite-network', seeded.network_id, titleResearch);
  const recorded = fs.readFileSync(path.join(FIXTURE_ROOT, titleResearch), 'utf8');
  expect(fs.readFileSync(staged, 'utf8')).toBe(recorded);

  const config = JSON.parse(fs.readFileSync(seeded.config_path, 'utf8')) as SatelliteNetworkConfig;
  const onlySite = config.sites[0];
  const projected = await seedFixtureNetwork(consumer, {
    ...config, network_id: config.network_id + '-live', sites: [onlySite],
  });
  const projectedResearch = path.join(consumer.root, 'seo', 'satellite-network', projected.network_id, titleResearch);
  const titles = (JSON.parse(recorded) as { titles: Record<string, string> }).titles;
  expect(JSON.parse(fs.readFileSync(projectedResearch, 'utf8'))).toEqual({
    titles: { [onlySite.site_id]: titles[onlySite.site_id] },
  });
});

test('seedFixtureNetwork honors a scratch config and fixture root', async () => {
  const { consumer } = await makeCleanConsumer();
  const scratchRoot = tmpdir('replay-fixture-');
  const inputs = path.join(scratchRoot, '00-network');
  fs.mkdirSync(inputs, { recursive: true });
  fs.writeFileSync(path.join(inputs, 'provider-observations.json'), '{"custom":true}\n');
  const config = {
    _schema_version: '0.5.0',
    network_id: 'scratch-net-1',
    client: { industry: 'plumbing' },
    geography: { region: 'AZ', country: 'US' },
    strategy: { audit_evidence_ttl_days: 14 },
    sites: [{ site_id: 'site-1', site_type: 'info_or_blog', target_city: 'Tucson', domain: { mode: 'new', preferred_name: 'x.example' } }],
    per_site_overrides: [],
  } as SatelliteNetworkConfig;
  const seeded = await seedFixtureNetwork(consumer, config, { fixtureRoot: scratchRoot });
  expect(seeded.network_id).toBe('scratch-net-1');
  expect(JSON.parse(fs.readFileSync(seeded.config_path, 'utf8')).network_id).toBe('scratch-net-1');
  // scratch fixture root carries only provider-observations: that one file is
  // replayed, the ranking is absent, and no frozen outputs exist.
  expect(fs.existsSync(path.join(consumer.root, 'seo', 'satellite-network', 'scratch-net-1', '00-network', 'provider-observations.json'))).toBe(true);
  expect(fs.existsSync(path.join(consumer.root, 'seo', 'satellite-network', 'scratch-net-1', '00-network', 'pool-observations.json'))).toBe(false);
  expect(fs.existsSync(path.join(consumer.root, '.spec', 'workspaces', 'seo', 'satellite-network', 'scratch-net-1', 'operator-ranking.json'))).toBe(false);
});

test('a named revision materializes that revision, not HEAD', async () => {
  const src = makeSourceRepo();
  const first = git(['rev-parse', 'HEAD'], src);
  fs.writeFileSync(path.join(src, 'later.txt'), 'only at the second commit\n');
  git(['add', '-A'], src);
  git(['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'second'], src);
  const shim = makeBunShim();
  const consumer = await createReplayConsumer(tmpdir('replay-evidence-'), {
    root: src,
    revision: first,
    claudeJsonPath: path.join(tmpdir('replay-trust-'), 'claude.json'),
    env: { ...process.env, PATH: shim.binDir + path.delimiter + process.env.PATH },
  });
  expect(consumer.revision).toBe(first);
  expect(fs.existsSync(path.join(consumer.root, 'later.txt'))).toBe(false);
});

test('built consumer drops every judge class and keeps harness, plain scripts and the init preload', async () => {
  const src = makeJudgeRepo();
  const shim = makeBunShim();
  const consumer = await createReplayConsumer(tmpdir('replay-evidence-'), {
    root: src,
    claudeJsonPath: path.join(tmpdir('replay-trust-'), 'claude.json'),
    env: { ...process.env, PATH: shim.binDir + path.delimiter + process.env.PATH },
  });
  for (const rel of EXCLUDED_JUDGE_RELS) {
    expect(fs.existsSync(path.join(consumer.root, rel)), 'excluded judge survived: ' + rel).toBe(false);
  }
  for (const rel of KEPT_CONSUMER_RELS) {
    expect(fs.existsSync(path.join(consumer.root, rel)), 'kept input missing: ' + rel).toBe(true);
  }
});

test('a non-empty consumer destination fails by name and leaves stale bytes', async () => {
  const src = makeSourceRepo();
  const shim = makeBunShim();
  const evidence = tmpdir('replay-evidence-');
  const stale = path.join(evidence, 'consumer', '.claude', 'hooks', 'tests', 'stale.test.ts');
  fs.mkdirSync(path.dirname(stale), { recursive: true });
  fs.writeFileSync(stale, 'stale judge bytes\n');
  let thrown: Error | null = null;
  try {
    await createReplayConsumer(evidence, {
      root: src,
      claudeJsonPath: path.join(tmpdir('replay-trust-'), 'claude.json'),
      env: { ...process.env, PATH: shim.binDir + path.delimiter + process.env.PATH },
    });
  } catch (error) {
    thrown = error as Error;
  }
  expect(thrown).not.toBeNull();
  expect(thrown!.message).toContain(path.join(evidence, 'consumer'));
  expect(fs.readFileSync(stale, 'utf8')).toBe('stale judge bytes\n');
  expect(fs.existsSync(path.join(evidence, 'consumer', 'package.json'))).toBe(false);
});

test('offlineLedgerInitSpawn names the init preload inside the built consumer', async () => {
  const src = makeJudgeRepo();
  const shim = makeBunShim();
  const consumer = await createReplayConsumer(tmpdir('replay-evidence-'), {
    root: src,
    claudeJsonPath: path.join(tmpdir('replay-trust-'), 'claude.json'),
    env: { ...process.env, PATH: shim.binDir + path.delimiter + process.env.PATH },
  });
  const configPath = path.join(consumer.root, '.spec', 'workspaces', 'seo', 'satellite-network', 'n1', 'satellite-network-config.json');
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify({
    network_id: 'n1',
    infrastructure: { cf_hosting_pool: [] },
    sites: [{ site_id: 's1' }],
  }) + '\n');
  const spawned = offlineLedgerInitSpawn(consumer.root, configPath);
  expect(spawned.argv[0]).toBe('--preload');
  expect(fs.existsSync(spawned.argv[1])).toBe(true);
  expect(spawned.argv[1]).toBe(path.join(consumer.root, '.claude/skills/arch-plan-satellite-network/test/init-preload.ts'));
  expect(spawned.env.HOSTING_LEDGER_SEED).toContain('replay-1');
});

test('concurrent trust writers from separate processes keep every entry', async () => {
  const store = path.join(tmpdir('replay-trust-'), 'claude.json');
  fs.writeFileSync(store, JSON.stringify({ projects: { '/elsewhere': { hasTrustDialogAccepted: true } } }) + '\n');
  const lib = path.join(repoRoot, '.claude', 'workflow', 'scripts', 'lib', 'satellite-replay-consumer.ts');
  const writers = 8;
  const perWriter = 25;
  const procs = Array.from({ length: writers }, (_, w) => Bun.spawn(['bun', '-e',
    'const m = await import(' + JSON.stringify(lib) + ');' +
    'for (let i = 0; i < ' + perWriter + '; i++) m.acceptConsumerTrust("/trial-' + w + '-" + i, ' + JSON.stringify(store) + ');',
  ], { stdout: 'pipe', stderr: 'pipe' }));
  const results = await Promise.all(procs.map(async (p) => ({ code: await p.exited, stderr: (await new Response(p.stderr).text()).slice(0, 300) })));
  expect(results.filter((r) => r.code !== 0)).toEqual([]);
  const projects = (JSON.parse(fs.readFileSync(store, 'utf8')) as { projects: Record<string, { hasTrustDialogAccepted?: boolean }> }).projects;
  expect(projects['/elsewhere'].hasTrustDialogAccepted).toBe(true);
  for (let w = 0; w < writers; w++) {
    for (let i = 0; i < perWriter; i++) expect(projects['/trial-' + w + '-' + i]?.hasTrustDialogAccepted).toBe(true);
  }
}, 60_000);
