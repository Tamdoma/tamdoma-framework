#!/usr/bin/env bun
/**
 * RECORD TOPIC OWNERSHIP - records one real discovery/topic-ownership session
 * on the three-theme test network (theme-owned-research-plan D12).
 *
 * Builds a throwaway consumer from the committed revision, stages the
 * network's config, planted observations and providers.json in it, and runs
 * one prompt-only 'claude -p' session (claude-opus-5-5/medium, capped at
 * --max-budget-usd 4, no permission skip) that follows the subroutine. After a
 * completed session the appended observations, the judgments, the transcript
 * and meta.json land under three-theme-network/recording/, then the real pool
 * build (plain, owned) and the not-live preview replay them outside the
 * session. Every run writes <evidence>/receipt.json; the consumer folder and
 * its ~/.claude.json trust entry are removed on success and failure.
 *
 * Usage: bun .claude/workflow/scripts/record-topic-ownership.ts --grant <approval words> --max-budget-usd 4
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { buildArgv, launchSkillSession, SessionExitError, sessionCost, type SessionCost, type SessionRecord, type SkillLaunch } from './lib/session-trace';
import { createReplayConsumer, type ReplayConsumer } from './lib/satellite-replay-consumer';
import { sha256, stableJsonForHash } from '../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot, type TempProjectRoot } from '../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { main as buildPoolsMain } from '../../skills/arch-discover-providers/scripts/build-pools';
import { buildProviders } from '../../skills/arch-discover-providers/scripts/build-providers';
import { previewSiteDraws, type DrawStatus, type PreviewArgs } from '../../skills/_shared/scripts/site-draws';
import { loadTopicOwnership, TOPIC_OWNERSHIP_FILENAME, type TopicOwnership } from '../../workspaces/seo/satellite-network/lib/topic-ownership';

const ROOT: string = path.resolve(import.meta.dir, '../../..');
const NETWORK_ROOT: string = path.join(ROOT, '.claude/workspaces/seo/satellite-network/test/three-theme-network');
const RECORDING: string = path.join(NETWORK_ROOT, 'recording');
const SUBROUTINE_REL = '.claude/skills/arch-discover-providers/subroutines/discovery/topic-ownership.md';
const SKILL_REL = '.claude/skills/arch-discover-providers';
const BUDGET_USD = '4';
const JUDGMENTS = 'topic-ownership-judgments.json';
const USAGE = 'usage: record-topic-ownership.ts --grant <approval words> --max-budget-usd 4';

type Outcome = 'completed' | 'cap-stop' | 'failed';
interface Observations { network_id: string; page_records: Array<{ slug: string }>; [key: string]: unknown }
interface Replay { plain_build_exit: number; about_titles_exit: number; owned_build_exit: number; draw_statuses: Record<string, DrawStatus> }
interface Receipt {
  argv: string[];
  launched: boolean;
  outcome: Outcome;
  subtype: string;
  total_cost_usd: number | 'unknown';
  consumer_absent: boolean;
  trust_entry_absent: boolean;
  session_id?: string;
  evidence_dir: string;
}

class UsageError extends Error {}

function parseArgs(args: string[]): { grant: string } {
  const flags: Map<string, string> = new Map();
  for (let i = 0; i < args.length; i += 2) flags.set(args[i], args[i + 1] ?? '');
  const grant: string = (flags.get('--grant') ?? '').trim();
  const known: boolean = [...flags.keys()].every((flag) => flag === '--grant' || flag === '--max-budget-usd');
  if (args.length !== 4 || !known || grant === '' || flags.get('--max-budget-usd') !== BUDGET_USD) throw new UsageError(USAGE);
  return { grant };
}

function readJson<T>(absPath: string): T {
  return JSON.parse(fs.readFileSync(absPath, 'utf8')) as T;
}

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
}

function trustStore(): string {
  return path.join(os.homedir(), '.claude.json');
}

function trustKeys(consumerRoot: string): string[] {
  if (!fs.existsSync(trustStore())) return [];
  return Object.keys(readJson<{ projects?: Record<string, unknown> }>(trustStore()).projects ?? {})
    .filter((key) => key === consumerRoot || key.startsWith(consumerRoot + path.sep));
}

function cleanup(consumerRoot: string): { consumer_absent: boolean; trust_entry_absent: boolean } {
  fs.rmSync(consumerRoot, { recursive: true, force: true });
  if (trustKeys(consumerRoot).length > 0) {
    const data: { projects: Record<string, unknown> } = readJson<{ projects: Record<string, unknown> }>(trustStore());
    const dropped: Set<string> = new Set(trustKeys(consumerRoot));
    const kept: Record<string, unknown> = Object.fromEntries(Object.entries(data.projects).filter(([key]) => !dropped.has(key)));
    writeJson(trustStore(), { ...data, projects: kept });
  }
  return { consumer_absent: !fs.existsSync(consumerRoot), trust_entry_absent: trustKeys(consumerRoot).length === 0 };
}

function stageNetwork(stageRoot: string, networkId: string, observations: Observations): { configPath: string; net00: string } {
  const configPath: string = path.join(stageRoot, '.spec/workspaces/seo/satellite-network', networkId, 'satellite-network-config.json');
  const net00: string = path.join(stageRoot, 'seo/satellite-network', networkId, '00-network');
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.copyFileSync(path.join(NETWORK_ROOT, 'control', 'satellite-network-config.json'), configPath);
  writeJson(path.join(net00, 'pool-observations.json'), observations);
  const providerObservations: unknown = readJson<unknown>(path.join(NETWORK_ROOT, '00-network', 'provider-observations.json'));
  writeJson(path.join(net00, 'provider-observations.json'), providerObservations);
  fs.copyFileSync(path.join(NETWORK_ROOT, '00-network', 'about-titles-research.json'), path.join(net00, 'about-titles-research.json'));
  fs.writeFileSync(path.join(net00, 'providers.json'), stableJsonForHash(buildProviders(providerObservations, readJson<unknown>(configPath), { minProviders: 8 }) as never), 'utf8');
  return { configPath, net00 };
}

function sessionPrompt(consumerRoot: string, networkId: string): string {
  const configPath: string = path.join(consumerRoot, '.spec/workspaces/seo/satellite-network', networkId, 'satellite-network-config.json');
  const outputPath: string = path.join(consumerRoot, 'seo/satellite-network', networkId, '00-network');
  return [
    'Read ' + SUBROUTINE_REL + ' and follow it for network ' + networkId + '.',
    'network_config_path: ' + configPath,
    'output_path: ' + outputPath,
    'Run its scripts from ' + SKILL_REL + '.',
    'Finish when the owned build exits 0 or the subroutine says stop.',
    'End with a short list of any persona or keyword conflicts you found.',
  ].join('\n');
}

// Appended entries per array key; throws when the session changed a planted prefix.
function appendedEntries(planted: Observations, after: Observations): Record<string, unknown[]> {
  const out: Record<string, unknown[]> = {};
  for (const [key, value] of Object.entries(planted)) {
    if (!Array.isArray(value)) continue;
    const now: unknown = after[key];
    if (!Array.isArray(now) || now.length < value.length || !value.every((entry, i) => Bun.deepEquals(entry, now[i]))) {
      throw new Error('observations prefix changed: ' + key);
    }
    if (now.length > value.length) out[key] = now.slice(value.length);
  }
  return out;
}

async function build(configPath: string, net00: string, ownership: string | null): Promise<number> {
  const log = (chunk: string): void => { process.stdout.write(chunk); };
  // research-worker-commands binding decision 3: the script refuses path
  // arguments outside the temp project root, so the recording judgments are
  // staged inside net00 before the build.
  let stagedOwnership: string | null = null;
  if (ownership !== null) {
    stagedOwnership = path.join(net00, 'topic-ownership-judgments.json');
    fs.copyFileSync(ownership, stagedOwnership);
  }
  return buildPoolsMain(
    ['--network-config', configPath, '--observations', path.join(net00, 'pool-observations.json'), '--output-dir', net00, ...(stagedOwnership === null ? [] : ['--ownership', stagedOwnership])],
    log,
    (chunk: string): void => { process.stderr.write(chunk); },
  );
}

async function freezeAboutTitles(configPath: string, net00: string): Promise<number> {
  return buildPoolsMain(
    ['--about-titles', path.join(net00, 'about-titles-research.json'), '--network-config', configPath, '--output-dir', net00],
    (chunk: string): void => { process.stdout.write(chunk); },
    (chunk: string): void => { process.stderr.write(chunk); },
  );
}

// Free replay of the recording through the real pool build and the not-live preview.
async function replay(networkId: string, observations: Observations, appendedSlugs: string[]): Promise<Replay> {
  const project: TempProjectRoot = createTempProjectRoot('record-topic-ownership-');
  try {
    resetRepoRootCache();
    const { configPath, net00 } = stageNetwork(project.root, networkId, observations);
    const plain: number = await build(configPath, net00, null);
    const titles: number = plain === 0 ? await freezeAboutTitles(configPath, net00) : 1;
    const owned: number = titles === 0 ? await build(configPath, net00, path.join(RECORDING, JUDGMENTS)) : 1;
    if (owned !== 0) return { plain_build_exit: plain, about_titles_exit: titles, owned_build_exit: owned, draw_statuses: {} };
    const ownership: TopicOwnership = loadTopicOwnership(path.join(net00, 'pools', TOPIC_OWNERSHIP_FILENAME));
    writeJson(path.join(RECORDING, 'accepted-records.json'), appendedSlugs.map((record_id) => ({
      record_id,
      site_id: ownership.sites.find((row) => row.record_ids.includes(record_id))?.site_id ?? null,
    })));
    const raw: PreviewArgs['config'] = readJson<PreviewArgs['config']>(configPath);
    const preview = await previewSiteDraws({
      config: { ...raw, dilutor_count_range: raw.dilutor_count_range ?? { min: 0, max: 0 }, per_site_overrides: raw.per_site_overrides ?? [] },
      config_hash: sha256(stableJsonForHash(readJson<unknown>(configPath) as never)),
      artifact_root: path.dirname(net00),
      ledger: null,
      live: false,
      ownership,
    });
    return { plain_build_exit: plain, about_titles_exit: titles, owned_build_exit: owned, draw_statuses: Object.fromEntries(preview.sites.map((site) => [site.site_id, site.status])) };
  } finally {
    project.cleanup();
    resetRepoRootCache();
  }
}

async function recordSession(consumer: ReplayConsumer, session: SessionRecord, networkId: string, planted: Observations): Promise<void> {
  const consumer00: string = path.join(consumer.root, 'seo/satellite-network', networkId, '00-network');
  const after: Observations = readJson<Observations>(path.join(consumer00, 'pool-observations.json'));
  const appended: Record<string, unknown[]> = appendedEntries(planted, after);
  writeJson(path.join(RECORDING, 'appended-observations.json'), { network_id: networkId, ...appended });
  fs.copyFileSync(path.join(consumer00, JUDGMENTS), path.join(RECORDING, JUDGMENTS));
  const transcript: string = path.join(os.homedir(), '.claude', 'projects', consumer.root.replace(/[^A-Za-z0-9_-]/g, '-'), session.session_id + '.jsonl');
  fs.copyFileSync(transcript, path.join(RECORDING, 'transcript.jsonl'));

  const appendedSlugs: string[] = ((appended.page_records ?? []) as Array<{ slug: string }>).map((entry) => entry.slug);
  const result: Replay = await replay(networkId, after, appendedSlugs);
  writeJson(path.join(RECORDING, 'meta.json'), {
    source_revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    capture_command: ['bun', '.claude/workflow/scripts/record-topic-ownership.ts', ...process.argv.slice(2)],
    session_id: session.session_id,
    replay: result,
  });
  const drawn: boolean = Object.values(result.draw_statuses).length > 0 && Object.values(result.draw_statuses).every((status) => status === 'drawn');
  if (result.plain_build_exit !== 0 || result.about_titles_exit !== 0 || result.owned_build_exit !== 0 || !drawn) {
    throw new Error('replay failed, recording kept for review: ' + JSON.stringify(result));
  }
}

function receiptCost(consumerRoot: string, session: SessionRecord | null, caught: unknown): { subtype: string; total_cost_usd: number | 'unknown' } {
  const cost: SessionCost = caught instanceof SessionExitError ? caught.cost
    : session !== null ? sessionCost(fs.readFileSync(path.join(consumerRoot, '.temp', 'hook-capture', 'result-' + session.session_id + '.json'), 'utf8'))
    : { known: false };
  return cost.known ? { subtype: cost.subtype, total_cost_usd: cost.total_cost_usd } : { subtype: 'unknown', total_cost_usd: 'unknown' };
}

async function record(): Promise<void> {
  parseArgs(process.argv.slice(2));
  const evidenceDir: string = path.join(ROOT, '.temp', 'record-topic-ownership', new Date().toISOString().replace(/:/g, '-'));
  const consumerRoot: string = path.join(evidenceDir, 'consumer');
  fs.mkdirSync(evidenceDir, { recursive: true });
  console.log('evidence dir: ' + evidenceDir);

  let argv: string[] = [];
  let launched = false;
  let session: SessionRecord | null = null;
  let caught: unknown = null;
  try {
    const consumer: ReplayConsumer = await createReplayConsumer(evidenceDir, { claudeJsonPath: trustStore() });
    const networkId: string = readJson<{ network_id: string }>(path.join(NETWORK_ROOT, 'control', 'satellite-network-config.json')).network_id;
    const planted: Observations = readJson<Observations>(path.join(NETWORK_ROOT, '00-network', 'pool-observations.json'));
    stageNetwork(consumer.root, networkId, planted);
    const launch: SkillLaunch = {
      consumer: consumer.root,
      prompt: sessionPrompt(consumer.root, networkId),
      model: 'claude-opus-5-5',
      effort: 'medium',
      skipPermissions: false,
      allowedTools: ['Read', 'Write', 'Bash', 'WebSearch', 'WebFetch'],
      env: consumer.env,
      maxBudgetUsd: BUDGET_USD,
    };
    argv = buildArgv(launch);
    launched = true;
    session = await launchSkillSession(launch);
    await recordSession(consumer, session, networkId, planted);
  } catch (error) {
    caught = error;
    throw error;
  } finally {
    const cost = launched ? receiptCost(consumerRoot, session, caught) : { subtype: 'none', total_cost_usd: 'unknown' as const };
    const absence = cleanup(consumerRoot);
    const capStop: boolean = caught instanceof SessionExitError && caught.cost.known && caught.cost.subtype === 'error_max_budget_usd';
    const receipt: Receipt = {
      argv,
      launched,
      outcome: caught === null ? 'completed' : capStop ? 'cap-stop' : 'failed',
      ...cost,
      ...absence,
      ...(session === null ? {} : { session_id: session.session_id }),
      evidence_dir: evidenceDir,
    };
    writeJson(path.join(evidenceDir, 'receipt.json'), receipt);
    if (receipt.outcome === 'completed') writeJson(path.join(RECORDING, 'receipt.json'), receipt);
    if (!absence.consumer_absent || !absence.trust_entry_absent) {
      console.error('cleanup incomplete: ' + JSON.stringify(absence));
      process.exitCode = 1;
    }
  }
}

if (import.meta.main) {
  record().catch((error: Error) => {
    console.error(error.message);
    process.exitCode = error instanceof UsageError ? 2 : 1;
  });
}
