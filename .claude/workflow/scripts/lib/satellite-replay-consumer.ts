/**
 * satellite-replay-consumer — live-replay consumer builder (plan D1/D2/D3).
 *
 * createReplayConsumer refuses a dirty tree, materializes the named revision
 * (default HEAD) into <evidenceDir>/consumer via git archive minus
 * CONSUMER_ARCHIVE_PATHSPECS (refusing a non-empty consumer/), rewrites
 * .claude SKILL.md injectors to the consumer path (same rewrite as run-batch-lane-trace),
 * copies the fetch-trap preload in, and runs 'bun install --frozen-lockfile'.
 * The returned env carries no ANTHROPIC_API_KEY and no launcher-affecting
 * vars. BUN_OPTIONS is deliberately NOT part of env: the claude CLI is a
 * bun-compiled binary, so inheriting the trap preload would trap the CLI's
 * own subscription API calls and every session would fail. The flag travels
 * on trap_preload_flag instead, and scriptEnv() applies it only to
 * driver-spawned bun script subprocesses. The run script applies
 * consumer.env onto process.env before any launchSkillSession call
 * (session-trace spawns inherit process.env).
 * Trust for the fresh consumer dir is pre-accepted in the claude trust store
 * (default ~/.claude.json), the resolution the claude trust error prescribes.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { CONSUMER_ARCHIVE_PATHSPECS } from './consumer-exclusions';
import { extractFrontmatter, isFrontmatterError } from '../../../hooks/infrastructure/frontmatter-utils';
import { loadAboutTitles } from '../../../workspaces/seo/satellite-network/lib/about-titles';
import type { SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

export interface ReplayConsumer {
  root: string;
  revision: string;
  env: Record<string, string>;
  trap_log_path: string;
  trap_preload_flag: string;               // '--preload=<consumer trap>'; script spawns only, never session env
  tracked_bytes: { path: 'package.json' | 'bun.lock'; sha256: string }[];
}

// Env for driver-spawned bun script subprocesses: consumer env plus the trap
// preload. Never applied to session (claude CLI) spawns; see above.
export function scriptEnv(consumer: ReplayConsumer): Record<string, string> {
  return { ...consumer.env, BUN_OPTIONS: consumer.trap_preload_flag };
}

export interface ReplayConsumerOptions {
  root?: string;                         // source repo; default: this framework worktree
  env?: Record<string, string | undefined>; // base env; default: process.env
  claudeJsonPath?: string;               // trust store; default: ~/.claude.json
  revision?: string;                     // revision to archive; default: HEAD
  allowDirtySource?: boolean;            // skip the dirty-worktree refusal; default refuse. print-plan only: it records no evidence, so the label provenance the refusal protects has no consumer.
}

export interface FixtureSeedOptions {
  fixtureRoot?: string;                  // fixture tree root; default: fixture-network/
}

const LIB_DIR = __dirname;
const FRAMEWORK_ROOT = path.resolve(LIB_DIR, '..', '..', '..', '..');
const TRAP_REL = path.join('.claude', 'workflow', 'scripts', 'lib', 'satellite-replay-fetch-trap.ts');
const TRAP_SOURCE = path.join(LIB_DIR, 'satellite-replay-fetch-trap.ts');
const FIXTURE_REL = path.join('.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network');
const STRIPPED_ENV_VARS = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];
const TRACKED_FILES: ReadonlyArray<'package.json' | 'bun.lock'> = ['package.json', 'bun.lock'];
const TRUST_LOCK_TIMEOUT_MS = 10_000;
const TRUST_LOCK_RETRY_MS = 10;

export class DirtyWorktreeError extends Error {
  constructor(status: string) {
    super('dirty-worktree: refusing to build a replay consumer from an uncommitted tree:\n' + status);
    this.name = 'dirty-worktree';
  }
}

function runGit(args: string[], cwd: string): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function sha256File(absPath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

// Copied SKILL.md injectors embed the source-tree toplevel via git rev-parse;
// rewrite them to the consumer path so inject lines resolve inside the
// consumer (same rewrite as run-batch-lane-trace.ts).
function rewriteInjectors(consumer: string): void {
  const skillsDir = path.join(consumer, '.claude', 'skills');
  const needle = '$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts';
  const replacement = consumer + '/.claude/skills/_shared/scripts/inject-context.ts';
  if (!fs.existsSync(skillsDir)) return;
  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillMd = path.join(skillsDir, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) continue;
    const content = fs.readFileSync(skillMd, 'utf8');
    if (!content.includes(needle)) continue;
    fs.writeFileSync(skillMd, content.split(needle).join(replacement), 'utf8');
  }
}

function lockHolderDead(lockPath: string): boolean {
  let content: string;
  try {
    content = fs.readFileSync(lockPath, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw e;
  }
  const pid = Number.parseInt(content, 10);
  if (!Number.isInteger(pid) || pid <= 0) return false; // holder is still writing its pid
  try {
    process.kill(pid, 0);
    return false;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ESRCH') return true;
    throw e;
  }
}

// O_EXCL lock with a bounded wait; a lock whose pid is no longer alive is broken.
// ponytail: two waiters breaking the same stale lock at once can race; fine for
// crashed-holder recovery, upgrade to flock(2) if stale locks become common.
function withTrustLock<T>(store: string, fn: () => T): T {
  const lockPath = store + '.tamdoma-trust.lock';
  const waitBuf = new Int32Array(new SharedArrayBuffer(4));
  const deadline = Date.now() + TRUST_LOCK_TIMEOUT_MS;
  for (;;) {
    try {
      fs.writeFileSync(lockPath, String(process.pid), { flag: 'wx' });
      break;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
    }
    if (lockHolderDead(lockPath)) {
      fs.rmSync(lockPath, { force: true });
      continue;
    }
    if (Date.now() >= deadline) {
      throw new Error('satellite-replay-consumer: trust lock ' + lockPath + ' still held after ' + TRUST_LOCK_TIMEOUT_MS + 'ms');
    }
    Atomics.wait(waitBuf, 0, 0, TRUST_LOCK_RETRY_MS);
  }
  try {
    return fn();
  } finally {
    fs.rmSync(lockPath);
  }
}

// claude -p refuses an untrusted workspace cwd (trust dialog can only be
// accepted by a person, and there is no CLI bypass). The consumer dir is
// fresh per run, so pre-accept trust for it: the resolution the claude
// error message itself prescribes. Scoped to one projects[] key; every
// other entry is preserved byte-wise.
export function acceptConsumerTrust(consumerRoot: string, claudeJsonPath?: string): void {
  const store = claudeJsonPath ?? path.join(os.homedir(), '.claude.json');
  fs.mkdirSync(path.dirname(store), { recursive: true });
  withTrustLock(store, () => writeTrust(store, consumerRoot));
}

function writeTrust(store: string, consumerRoot: string): void {
  let data: Record<string, unknown> = {};
  if (fs.existsSync(store)) {
    try {
      data = JSON.parse(fs.readFileSync(store, 'utf8')) as Record<string, unknown>;
    } catch {
      throw new Error('satellite-replay-consumer: cannot parse ' + store + '; trust ' + consumerRoot + ' manually and rerun');
    }
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('satellite-replay-consumer: ' + store + ' holds no JSON object; trust ' + consumerRoot + ' manually and rerun');
    }
  }
  const projects = (data.projects ?? {}) as Record<string, unknown>;
  const entry = (projects[consumerRoot] ?? {}) as Record<string, unknown>;
  entry.hasTrustDialogAccepted = true;
  projects[consumerRoot] = entry;
  data.projects = projects;
  const tmp = store + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, store);
}

export async function createReplayConsumer(
  evidenceDir: string,
  options: ReplayConsumerOptions = {},
): Promise<ReplayConsumer> {
  const sourceRoot = options.root ?? FRAMEWORK_ROOT;
  const status = runGit(['status', '--porcelain'], sourceRoot);
  if (status !== '' && options.allowDirtySource !== true) throw new DirtyWorktreeError(status);
  const revision = runGit(['rev-parse', '--verify', (options.revision ?? 'HEAD') + '^{commit}'], sourceRoot);

  const consumerRoot = path.join(evidenceDir, 'consumer');
  // A non-empty destination is a stale or foreign tree: never extract over
  // it — leftover bytes would silently blend into the fresh consumer.
  if (fs.existsSync(consumerRoot) && fs.readdirSync(consumerRoot).length > 0) {
    throw new Error('satellite-replay-consumer: refusing to build over non-empty ' + consumerRoot);
  }
  fs.mkdirSync(consumerRoot, { recursive: true });
  const archivePath = path.join(evidenceDir, 'head.tar');
  runGit(['archive', '-o', archivePath, revision, ...CONSUMER_ARCHIVE_PATHSPECS], sourceRoot);
  execFileSync('tar', ['-xf', archivePath, '-C', consumerRoot]);
  fs.rmSync(archivePath);
  runGit(['init', '-q'], consumerRoot);
  rewriteInjectors(consumerRoot);

  const trapDest = path.join(consumerRoot, TRAP_REL);
  if (!fs.existsSync(TRAP_SOURCE)) throw new Error('satellite-replay-consumer: missing trap preload ' + TRAP_SOURCE);
  fs.mkdirSync(path.dirname(trapDest), { recursive: true });
  fs.copyFileSync(TRAP_SOURCE, trapDest);

  const trapLogPath = path.join(evidenceDir, 'trap.log');
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(options.env ?? process.env)) {
    if (value !== undefined) env[key] = value;
  }
  for (const key of STRIPPED_ENV_VARS) delete env[key];
  const trapPreloadFlag = '--preload=' + trapDest;
  env.SATELLITE_REPLAY_TRAP_LOG = trapLogPath;

  const install = Bun.spawnSync(['bun', 'install', '--frozen-lockfile'], {
    cwd: consumerRoot,
    env,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  if (install.exitCode !== 0) {
    throw new Error('satellite-replay-consumer: bun install --frozen-lockfile failed (exit ' + install.exitCode + '): ' + install.stderr.toString());
  }
  acceptConsumerTrust(consumerRoot, options.claudeJsonPath);

  return {
    root: consumerRoot,
    revision,
    env,
    trap_log_path: trapLogPath,
    trap_preload_flag: trapPreloadFlag,
    tracked_bytes: TRACKED_FILES.map((rel) => ({
      path: rel,
      sha256: sha256File(path.join(consumerRoot, rel)),
    })),
  };
}

// The skill's model/effort pin, read live from its SKILL.md frontmatter
// inside the consumer (never a driver-held copy).
export function readPinnedTier(consumerRoot: string, skill: string): { model: string; effort: string } {
  const file = path.join(consumerRoot, '.claude', 'skills', skill, 'SKILL.md');
  if (!fs.existsSync(file)) throw new Error('missing SKILL.md for pin read: ' + file);
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const end = lines.findIndex((line, i) => i > 0 && line === '---');
  const head = lines[0] === '---' && end > 0 ? lines.slice(1, end) : [];
  const frontmatterValue = (key: string): string => {
    const line = head.find((l) => l.startsWith(key + ':'));
    const value = line?.slice(key.length + 1).trim();
    if (!value) throw new Error('skill ' + skill + ' frontmatter missing ' + key + ': ' + file);
    return value;
  };
  return { model: frontmatterValue('model'), effort: frontmatterValue('effort') };
}

const SLOT_POOL_REL = path.join('.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json');

// The meta-batch-slot-N member names of the pool group matching the worker
// skill's pin. Batch dispatch must land on a slot whose pin equals the
// worker's (the slot-worker-pin-mismatch guard refuses otherwise), so the
// group is keyed by the WORKER's pin, never slot-1's.
export function slotGroupMembers(consumerRoot: string, workerSkill: string): string[] {
  const file = path.join(consumerRoot, SLOT_POOL_REL);
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as {
    groups?: { name?: unknown; model?: unknown; effort?: unknown; members?: unknown }[];
  };
  const pin = readPinnedTier(consumerRoot, workerSkill);
  const group = (parsed.groups ?? []).find((g) => g.model === pin.model && g.effort === pin.effort);
  const members = group !== undefined && Array.isArray(group.members) ? group.members : [];
  if (members.length < 1) throw new Error('batch slot pool has no group for ' + pin.model + '/' + pin.effort + ': ' + file);
  return members.filter((member): member is string => typeof member === 'string');
}

// One declared route's subroutine list, read from the skill's own SKILL.md
// inside the consumer (the skill's copy, never a driver-held list). Throws
// when the skill file, frontmatter or route key is absent.
export function readSkillRoute(consumerRoot: string, skill: string, route: string): string[] {
  const file = path.join(consumerRoot, '.claude', 'skills', skill, 'SKILL.md');
  if (!fs.existsSync(file)) throw new Error('missing SKILL.md for route read: ' + file);
  const fm = extractFrontmatter(fs.readFileSync(file, 'utf8'));
  if (fm === null || isFrontmatterError(fm)) throw new Error('SKILL.md has no parseable frontmatter: ' + file);
  const routes = fm.routes;
  if (typeof routes !== 'object' || routes === null || Array.isArray(routes)) {
    throw new Error('skill ' + skill + ' declares no routes map: ' + file);
  }
  const entries = (routes as Record<string, unknown>)[route];
  if (!Array.isArray(entries) || entries.some((entry) => typeof entry !== 'string')) {
    throw new Error('skill ' + skill + ' declares no route ' + route + ': ' + file);
  }
  return entries as string[];
}

// The research-session objective for recorded-observation replays: the
// subroutine list comes from readSkillRoute, so a changed finalize route
// changes the text with no driver edit. Shared by both replay drivers.
export function researchFinalizeObjective(consumerRoot: string, networkId: string): string {
  const entries = readSkillRoute(consumerRoot, 'arch-discover-providers', 'finalize');
  // The discovery ban must not reach the topic-facts or topic-ownership
  // steps: topic-facts runs a targeted WebSearch for pages no citation
  // capture answers, and topic-ownership runs its themed top-up searches.
  const exempt = ['finalize/topic-facts', 'discovery/topic-ownership'].filter((entry) => entries.includes(entry));
  const searchBan = exempt.length > 0
    ? ' Do not run WebSearch outside ' + exempt.join(' and ') + ': the search step outputs are the recorded replay inputs, a fresh discovery search cannot rank the fixture client, and each of ' + exempt.join(', ') + ' may run only the targeted searches its own subroutine names.'
    : ' Do not run WebSearch: the search step outputs are the recorded replay inputs, and a fresh search cannot rank the fixture client.';
  return 'Replay the recorded search outputs already in output_path (provider-observations.json, pool-observations.json) through the finalize route arch-discover-providers declares (route "finalize") for network ' + networkId + ': run ' + entries.join(' then ') + ' with the handoff inputs, verify providers.json plus pools/ and citations.json, and write the execution log.' + searchBan;
}

export async function seedFixtureNetwork(
  consumer: ReplayConsumer,
  config?: SatelliteNetworkConfig,
  options: FixtureSeedOptions = {},
): Promise<{ network_id: string; config_path: string }> {
  const fixtureRoot = options.fixtureRoot ?? path.join(FRAMEWORK_ROOT, FIXTURE_REL);
  const defaultConfigPath = path.join(fixtureRoot, 'control', 'satellite-network-config.json');
  const seed = config ?? (JSON.parse(fs.readFileSync(defaultConfigPath, 'utf8')) as SatelliteNetworkConfig);
  const networkId = seed.network_id;
  const controlRoot = path.join(consumer.root, '.spec', 'workspaces', 'seo', 'satellite-network', networkId);
  const configPath = path.join(controlRoot, 'satellite-network-config.json');
  fs.mkdirSync(controlRoot, { recursive: true });
  if (config === undefined) {
    fs.copyFileSync(defaultConfigPath, configPath);
  } else {
    fs.writeFileSync(configPath, JSON.stringify(seed, null, 2) + '\n');
  }

  // Research input seeding (fixture-network replay pattern): the recorded
  // search outputs are replayed as inputs to the real build steps. A fully
  // live WebSearch cannot rank the fixture's fictional client (fresh
  // providers match neither the recorded ranking override nor organic
  // client-first ranking, proven by live-replay run 4), so the research
  // session runs the finalize subroutines over these recorded observations.
  // Only research inputs are seeded: no pools/ and no citations.json, so the
  // build-pools preflight reports EMPTY rather than half-frozen.
  const recorded00 = path.join(fixtureRoot, '00-network');
  const consumer00 = path.join(consumer.root, 'seo', 'satellite-network', networkId, '00-network');
  for (const rel of ['provider-observations.json', 'pool-observations.json']) {
    const src = path.join(recorded00, rel);
    if (fs.existsSync(src)) {
      fs.mkdirSync(consumer00, { recursive: true });
      fs.copyFileSync(src, path.join(consumer00, rel));
    }
  }
  const titleResearch = 'about-titles-research.json';
  const recordedTitles = path.join(recorded00, titleResearch);
  if (fs.existsSync(recordedTitles)) {
    fs.mkdirSync(consumer00, { recursive: true });
    const stagedTitles = path.join(consumer00, titleResearch);
    if (config === undefined) {
      fs.copyFileSync(recordedTitles, stagedTitles);
    } else {
      const { titles } = loadAboutTitles(recordedTitles, recorded00);
      const siteIds = new Set(seed.sites.map((site) => site.site_id));
      const selected = Object.fromEntries(Object.entries(titles).filter(([siteId]) => siteIds.has(siteId)));
      fs.writeFileSync(stagedTitles, JSON.stringify({ titles: selected }, null, 2) + '\n');
    }
  }
  // The operator-supplied ranking override is seeded on the input side.
  const recordedRanking = path.join(recorded00, 'operator-ranking.json');
  if (fs.existsSync(recordedRanking)) {
    fs.copyFileSync(recordedRanking, path.join(controlRoot, 'operator-ranking.json'));
  }
  return { network_id: networkId, config_path: configPath };
}

// Fresh init assigns hosting through the shared D1 ledger; replay init
// spawns run the CLI under the consumer's init-preload.ts, which
// substitutes an in-memory ledger seeded from HOSTING_LEDGER_SEED and a
// fixture HOSTING_LEDGER_ORIGIN. Seeds mirror the config's cf_hosting_pool
// (padded so every site can draw an account when the pool is short), so the
// labeled config the replay hashes later carries the recorded env names.
export function offlineLedgerInitSpawn(consumerRoot: string, configPath: string): { argv: string[]; env: Record<string, string> } {
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as SatelliteNetworkConfig;
  const pool = config.infrastructure?.cf_hosting_pool ?? [];
  const pad = Array.from({ length: Math.max(0, config.sites.length - pool.length) }, (_, i) => ({
    cf_hosting_label: 'replay-' + (i + 1),
    account_id: (i + 100).toString(16).padStart(32, '0'),
    account_id_env: '',
    api_token_env: ''
  }));
  const seed = [...pool, ...pad].map((entry) => ({
    account_id: entry.account_id,
    label: entry.cf_hosting_label,
    ...(entry.account_id_env === '' ? {} : { account_id_env: entry.account_id_env, api_token_env: entry.api_token_env })
  }));
  return {
    argv: ['--preload', path.join(consumerRoot, '.claude/skills/arch-plan-satellite-network/test/init-preload.ts')],
    env: { HOSTING_LEDGER_SEED: JSON.stringify(seed), HOSTING_LEDGER_ORIGIN: 'https://replay.local/replay/consumer', INIT_CHECK_FIXTURE: 'ok' }
  };
}

// Shared parser for the trap log: an {"event":"armed"} line with a string
// at counts as armed, a line with no event key and string url/at is a hit.
// Anything else is malformed and throws naming the line verbatim.
export function parseTrapLog(text: string): { armed: number; hits: { url: string; at: string }[] } {
  let armed = 0;
  const hits: { url: string; at: string }[] = [];
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue;
    const malformed = (): never => {
      throw new Error('satellite-replay-consumer: malformed trap log line: ' + line);
    };
    let entry: { event?: unknown; url?: unknown; at?: unknown };
    try {
      entry = JSON.parse(line) as typeof entry;
    } catch {
      throw new Error('satellite-replay-consumer: malformed trap log line: ' + line);
    }
    if (typeof entry !== 'object' || entry === null) malformed();
    if (entry.event === 'armed' && typeof entry.at === 'string') {
      armed += 1;
    } else if (!('event' in entry) && typeof entry.url === 'string' && typeof entry.at === 'string') {
      hits.push({ url: entry.url, at: entry.at });
    } else {
      malformed();
    }
  }
  return { armed, hits };
}

export async function readTrapHits(consumer: ReplayConsumer): Promise<{ url: string; at: string }[]> {
  if (!fs.existsSync(consumer.trap_log_path)) return [];
  return parseTrapLog(fs.readFileSync(consumer.trap_log_path, 'utf8')).hits;
}

// Armed variant of readTrapHits: when the consumer carries a trap preload
// flag, a log without a single armed line (missing file included) means the
// preload never ran inside the consumer processes — the evidence cannot
// prove the trap was live, so the read refuses instead of returning hits.
export async function readTrapHitsArmed(consumer: ReplayConsumer): Promise<{ url: string; at: string }[]> {
  if (consumer.trap_log_path === '') return [];
  const parsed = fs.existsSync(consumer.trap_log_path)
    ? parseTrapLog(fs.readFileSync(consumer.trap_log_path, 'utf8'))
    : { armed: 0, hits: [] };
  if (consumer.trap_preload_flag !== '' && parsed.armed === 0) {
    throw new Error('satellite-replay-consumer: trap-not-armed: no armed line in ' + consumer.trap_log_path);
  }
  return parsed.hits;
}
