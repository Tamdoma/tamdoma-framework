#!/usr/bin/env bun
/**
 * RECORD SATELLITE WRITE STAGE - records one real write-satellite-batch run
 * (client-voice spine stage 4, satellite lane; plan D10/D11/D13b).
 *
 * The invented Summit network seed (fixtures/client-voice-spine/satellite-write/seed)
 * is placed in a replay consumer built from this worktree's committed HEAD, the
 * real prepare-briefs.ts emits the batch handoffs, chrome.json is written by
 * recorder code (not a model step), and the batch handoff runs through slot
 * meta-batch-slot-6 (claude-sonnet-5-5/high) in one real session. The real
 * finalize-network.ts and verify-network.ts then run, verify must accept, and
 * checkChildTier must pass for every dispatch. The recording is written last
 * and the scratch consumer plus its ~/.claude.json trust keys are removed.
 * The scratch consumer root is a fresh mkdtemp under os.tmpdir(), printed at
 * run start.
 *
 * Usage: bun .claude/workflow/scripts/record-satellite-write-stage.ts
 * A failed run exits 1 after removing its scratch consumer and trust keys.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { checkChildTier, launchSkillSessionAsync, type SessionRecord, type SkillDispatchRecord, type TranscriptEntry } from './lib/session-trace';
import { createReplayConsumer, type ReplayConsumer } from './lib/satellite-replay-consumer';
import {
  advanceChecked,
  advanceOrdinary,
  applyConsumerEnv,
  bootstrapWorkspaceState,
  consumerPaths,
  enterBlueprint,
  readPinnedTier,
  releaseLease,
  repoRel,
  runBatchChunk,
  runBun,
  runGatePhase,
  skillPrompt,
  watchDispatchCapture,
  type BatchChunkJob,
  type BatchChunkSeams,
  type ConsumerPaths,
} from './run-satellite-live-replay';
import { parseChromeJson, sectionRoots } from '../../skills/_shared/libraries/chrome-copy';
import { sealSkippedReview } from './lib/skipped-review-seal';

const ROOT: string = path.resolve(__dirname, '../../..');
export const FIXTURE_ROOT: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write');
export const SEED_ROOT: string = path.join(FIXTURE_ROOT, 'seed');
export const RECORDING_ROOT: string = path.join(FIXTURE_ROOT, 'recording');
export const NETWORK_ID = 'summit-notes-2026-q4';
export const SITE_ID = 'site-1';
export const CONSUMER_PLACEHOLDER = '{{CONSUMER_ROOT}}';

// Consumer-relative scratch label kept for log lines; the real root is a
// per-run mkdtemp under os.tmpdir() assigned in record().
const SCRATCH_LABEL = 'client-voice/satellite-writing-brief';
let SCRATCH_ROOT: string;
let EVIDENCE_DIR: string;
const SLOT = 'meta-batch-slot-6';
const EXPECTED_TIER: Tier = { model: 'claude-sonnet-5-5', effort: 'high' };
const GRANT = '2026-10-23 operator grant, satellite-topic-facts topic-facts-writing';
const CAPTURE_COMMAND: string[] = ['bun', '.claude/workflow/scripts/record-satellite-write-stage.ts'];
const PREP_SCRIPT = '.claude/skills/write-satellite-content/scripts/prepare-briefs.ts';
const FINALIZE_SCRIPT = '.claude/skills/write-satellite-content/scripts/finalize-network.ts';
const VERIFY_SCRIPT = '.claude/skills/write-satellite-content/scripts/verify-network.ts';
const CONTENT_MANIFEST = '_content-manifest.yaml';
const BATCH_ASSIGNMENTS = '_batch-assignments.yaml';
const STRIPPED_SESSION_ENV: string[] = ['CLAUDE_CODE_SUBAGENT_MODEL', 'CLAUDE_CODE_SUBAGENT_MODEL_FORCE', 'CLAUDE_CODE_EFFORT_LEVEL'];
const PHASES_TO_PREP: [string, string][] = [
  ['foundation-init', 'network-research'],
  ['network-research', 'network-plan'],
  ['network-plan', 'content-prep'],
];

interface Tier { model: string; effort: string }

interface TierRecord { pass: boolean; failure: string | null; model: string; effort: string }

interface SitemapPage { url_path: string; slug: string; page_kind: string; parent_url_path: string | null; display_title: string }

interface Sitemap {
  site_id: string;
  site_type: 'info_or_blog';
  geography: { city: string; region: string };
  pages: SitemapPage[];
}

interface ChromeFile {
  _schema_version: '1.0.0';
  site_id: string;
  nav_routes: string[];
  nav_labels: Record<string, string>;
  menu_label: string;
  not_found: { heading: string; body: string; return_link: string };
  footer_line: string;
}

// The forked slot binds its agent_id when the Skill call returns, which is after
// the whole child run, so the default 120 s dispatch watch is too short here.
const DISPATCH_BIND_TIMEOUT_MS: number = 900_000;
const BIND_SEAMS: BatchChunkSeams = {
  launch: (job) => launchSkillSessionAsync(job.launch),
  watchDispatch: (_job, watch) => watchDispatchCapture({ ...watch, timeoutMs: DISPATCH_BIND_TIMEOUT_MS }),
  release: releaseLease,
};

function fail(message: string): never {
  throw new Error('[record-satellite-write-stage] ' + message);
}

function log(message: string): void {
  console.log('[record-satellite-write-stage] ' + message);
}

function writeText(absPath: string, content: string): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

function writeJson(absPath: string, value: unknown): void {
  writeText(absPath, JSON.stringify(value, null, 2) + '\n');
}

function readJson<T>(absPath: string): T {
  return JSON.parse(fs.readFileSync(absPath, 'utf8')) as T;
}

// Layout: seed/control -> the workspace control root, seed/artifact -> the
// artifact root, seed/business -> .spec/shared/business. The ed-07 copy at the
// seed root is a comparison reference and is never placed.
export function placeSeed(repoRoot: string): void {
  const paths: ConsumerPaths = consumerPaths(repoRoot, NETWORK_ID);
  fs.cpSync(path.join(SEED_ROOT, 'control'), paths.controlRoot, { recursive: true });
  fs.cpSync(path.join(SEED_ROOT, 'artifact'), paths.artifactRoot, { recursive: true });
  fs.cpSync(path.join(SEED_ROOT, 'business'), path.join(repoRoot, '.spec', 'shared', 'business'), { recursive: true });
}

// Recorded text files carry the scratch consumer's absolute root only as a
// placeholder, so a replay in any temp repo compares equal.
export function rewriteConsumerPaths(text: string, consumerRoot: string): string {
  return text.split(consumerRoot).join(CONSUMER_PLACEHOLDER);
}

// Deterministic chrome copy for the seed site (prep.md chrome step, not a
// model step): one nav label per section root from its sitemap display title,
// generic not-found copy, and a footer line from the sitemap's own geography.
export function buildChrome(sitemap: Sitemap): ChromeFile {
  const titleByRoute: Map<string, string> = new Map(sitemap.pages.map((page) => [page.url_path, page.display_title]));
  const home: SitemapPage | undefined = sitemap.pages.find((page) => page.page_kind === 'home');
  if (home === undefined) throw new Error('seed sitemap has no home page');
  const nav_labels: Record<string, string> = Object.fromEntries(
    sectionRoots(sitemap.pages, sitemap.site_type).map((root) => [root.route, titleByRoute.get(root.route) ?? '']),
  );
  const chrome: ChromeFile = {
    _schema_version: '1.0.0',
    site_id: sitemap.site_id,
    nav_routes: Object.keys(nav_labels),
    nav_labels,
    menu_label: 'Menu',
    not_found: {
      heading: 'Page not found',
      body: 'That page is not here. The home page lists everything we have written.',
      return_link: 'Back to the home page',
    },
    footer_line: home.display_title + ', written in ' + sitemap.geography.city + ', ' + sitemap.geography.region,
  };
  parseChromeJson(chrome, sitemap.site_id, { kind: 'routes', sitemap: sitemap.pages });
  return chrome;
}

function writeAvailableModels(consumerRoot: string): void {
  const settingsPath: string = path.join(consumerRoot, '.claude', 'settings.json');
  const settings: Record<string, unknown> = readJson<Record<string, unknown>>(settingsPath);
  writeJson(settingsPath, { ...settings, availableModels: [EXPECTED_TIER.model] });
}

function clearSessionEnv(): void {
  for (const key of STRIPPED_SESSION_ENV) delete process.env[key];
}

function claudeVersion(): string {
  return execFileSync('claude', ['--version'], { encoding: 'utf8' }).trim();
}

function readTranscript(transcriptPath: string): TranscriptEntry[] {
  return fs.readFileSync(transcriptPath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

function tierCheck(dispatch: SkillDispatchRecord): TierRecord {
  const verdict = checkChildTier(
    dispatch,
    { path: dispatch.child_transcript_path, entries: readTranscript(dispatch.child_transcript_path) },
    EXPECTED_TIER,
  );
  return { pass: verdict.pass, failure: verdict.failure, ...EXPECTED_TIER };
}

function copyRewritten(src: string, dest: string, consumerRoot: string): void {
  writeText(dest, rewriteConsumerPaths(fs.readFileSync(src, 'utf8'), consumerRoot));
}

function copyTreeRewritten(srcDir: string, destDir: string, consumerRoot: string): string[] {
  const names: string[] = fs.readdirSync(srcDir).sort();
  for (const name of names) copyRewritten(path.join(srcDir, name), path.join(destDir, name), consumerRoot);
  return names;
}

function jobsFor(consumer: ReplayConsumer, paths: ConsumerPaths): BatchChunkJob[] {
  const pin: Tier = readPinnedTier(consumer.root, SLOT);
  if (pin.model !== EXPECTED_TIER.model || pin.effort !== EXPECTED_TIER.effort) {
    fail('slot ' + SLOT + ' pins ' + pin.model + '/' + pin.effort + ', expected ' + EXPECTED_TIER.model + '/' + EXPECTED_TIER.effort);
  }
  const handoffDir: string = path.join(paths.controlRoot, 'content-handoffs', 'round-1');
  const files: string[] = fs.readdirSync(handoffDir).filter((file) => file.endsWith('.json')).sort();
  if (files.length === 0) fail('prepare-briefs emitted no batch handoffs under ' + handoffDir);
  return files.map((file): BatchChunkJob => {
    const handoffRel: string = path.relative(consumer.root, path.join(handoffDir, file));
    return {
      slot: SLOT,
      handoff_rel: handoffRel,
      launch: { consumer: consumer.root, prompt: skillPrompt(SLOT, handoffRel), model: pin.model, effort: pin.effort },
    };
  });
}

function writeRecording(input: {
  consumer: ReplayConsumer;
  paths: ConsumerPaths;
  sessions: SessionRecord[];
  tierChecks: TierRecord[];
  gateHandoffAbs: string;
  repairsAbs: string;
  startedAt: number;
}): void {
  const { consumer, paths, sessions, tierChecks } = input;
  const contentDir: string = path.join(paths.artifactRoot, SITE_ID, '04-content');
  fs.rmSync(RECORDING_ROOT, { recursive: true, force: true });
  const units: string[] = copyTreeRewritten(path.join(contentDir, 'briefs'), path.join(RECORDING_ROOT, 'briefs'), consumer.root)
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.slice(0, -'.json'.length));
  copyTreeRewritten(path.join(paths.controlRoot, 'content-handoffs', 'round-1'), path.join(RECORDING_ROOT, 'handoffs', 'round-1'), consumer.root);
  copyRewritten(path.join(paths.artifactRoot, CONTENT_MANIFEST), path.join(RECORDING_ROOT, 'manifest', CONTENT_MANIFEST), consumer.root);
  copyRewritten(path.join(paths.artifactRoot, BATCH_ASSIGNMENTS), path.join(RECORDING_ROOT, 'manifest', BATCH_ASSIGNMENTS), consumer.root);
  copyRewritten(path.join(contentDir, 'chrome.json'), path.join(RECORDING_ROOT, 'chrome.json'), consumer.root);
  copyTreeRewritten(path.join(contentDir, 'bodies'), path.join(RECORDING_ROOT, 'bodies'), consumer.root);
  copyTreeRewritten(path.join(contentDir, 'evidence'), path.join(RECORDING_ROOT, 'evidence'), consumer.root);
  copyTreeRewritten(path.join(contentDir, 'pages'), path.join(RECORDING_ROOT, 'pages'), consumer.root);
  copyRewritten(input.gateHandoffAbs, path.join(RECORDING_ROOT, 'verify', 'gate-handoff.json'), consumer.root);
  copyRewritten(input.repairsAbs, path.join(RECORDING_ROOT, 'verify', 'repairs.json'), consumer.root);

  const captureDir: string = path.join(consumer.root, '.temp', 'hook-capture');
  const sessionCostUsd = (session: SessionRecord): number => {
    const result: { total_cost_usd?: unknown } = readJson<{ total_cost_usd?: unknown }>(path.join(captureDir, 'result-' + session.session_id + '.json'));
    if (typeof result.total_cost_usd !== 'number') fail('result file for session ' + session.session_id + ' carries no numeric total_cost_usd');
    return result.total_cost_usd;
  };
  const dispatches: SkillDispatchRecord[] = sessions.flatMap((session) => session.dispatches.filter((d) => d.skill === SLOT));
  dispatches.forEach((dispatch, i) => {
    const session: SessionRecord = sessions.find((s) => s.session_id === dispatch.session_id) as SessionRecord;
    const dir: string = path.join(RECORDING_ROOT, 'dispatch-' + (i + 1));
    writeJson(path.join(dir, 'session.json'), {
      argv: session.argv,
      cwd: session.cwd,
      session_id: session.session_id,
      dispatch,
      tier_check: tierChecks[i],
    });
    fs.copyFileSync(dispatch.child_transcript_path, path.join(dir, 'transcript.jsonl'));
    for (const name of [
      'pretool-' + dispatch.tool_use_id + '.json',
      'posttool-' + dispatch.tool_use_id + '.json',
      'subagentstop-' + dispatch.agent_id + '.json',
    ]) {
      fs.copyFileSync(path.join(captureDir, name), path.join(dir, name));
    }
  });

  writeJson(path.join(RECORDING_ROOT, 'meta.json'), {
    case: 'satellite-write',
    kind: 'writer',
    capture_command: CAPTURE_COMMAND,
    claude_version: claudeVersion(),
    source_revision: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    recorded_at_utc: new Date().toISOString(),
    launch: { consumer: consumer.root, slot: SLOT, model: EXPECTED_TIER.model, effort: EXPECTED_TIER.effort },
    child: EXPECTED_TIER,
    tier_checks: tierChecks,
    grant: GRANT,
    total_cost_usd: sessions.reduce((sum, session) => sum + sessionCostUsd(session), 0),
    network_id: NETWORK_ID,
    site_id: SITE_ID,
    unit_ids: units,
    session_ids: sessions.map((s) => s.session_id),
    wall_seconds: Math.round((Date.now() - input.startedAt) / 1000),
  });
}

function removeTrustKeys(): void {
  const store: string = path.join(os.homedir(), '.claude.json');
  const data: { projects?: Record<string, unknown> } = readJson<{ projects?: Record<string, unknown> }>(store);
  const kept: [string, unknown][] = Object.entries(data.projects ?? {}).filter(([key]) => key !== SCRATCH_ROOT && !key.startsWith(SCRATCH_ROOT + path.sep));
  writeText(store, JSON.stringify({ ...data, projects: Object.fromEntries(kept) }, null, 2) + '\n');
}

function cleanup(): void {
  fs.rmSync(SCRATCH_ROOT, { recursive: true, force: true });
  const store: string = path.join(os.homedir(), '.claude.json');
  if (fs.existsSync(store)) removeTrustKeys();
  const remainingKeys: number = fs.existsSync(store)
    ? Object.keys(readJson<{ projects?: Record<string, unknown> }>(store).projects ?? {})
      .filter((key) => key === SCRATCH_ROOT || key.startsWith(SCRATCH_ROOT + path.sep)).length
    : 0;
  log('cleanup check: test ! -e ' + SCRATCH_ROOT + ' -> ' + (fs.existsSync(SCRATCH_ROOT) ? 'FAIL (exists)' : 'ok (absent)'));
  log('cleanup check: ~/.claude.json projects keys under ' + SCRATCH_ROOT + ' -> ' + remainingKeys);
  if (fs.existsSync(SCRATCH_ROOT) || remainingKeys !== 0) fail('cleanup incomplete');
}

async function recordAttempt(startedAt: number): Promise<void> {
  const consumer: ReplayConsumer = await createReplayConsumer(EVIDENCE_DIR);
  applyConsumerEnv(consumer);
  clearSessionEnv(); // consumer.env carries the launcher's copies; delete after applyConsumerEnv
  writeAvailableModels(consumer.root);

  const paths: ConsumerPaths = consumerPaths(consumer.root, NETWORK_ID);
  placeSeed(consumer.root);
  bootstrapWorkspaceState(paths);
  enterBlueprint(consumer.root, NETWORK_ID);
  for (const [from, to] of PHASES_TO_PREP) advanceOrdinary(consumer.root, from, to);

  runBun([PREP_SCRIPT, NETWORK_ID], consumer.root, 'prepare-briefs');
  const sitemap: Sitemap = readJson<Sitemap>(path.join(paths.artifactRoot, SITE_ID, '03-ia', 'sitemap.json'));
  writeJson(path.join(paths.artifactRoot, SITE_ID, '04-content', 'chrome.json'), buildChrome(sitemap));
  advanceOrdinary(consumer.root, 'content-prep', 'content-writing');

  const sessions: SessionRecord[] = await runBatchChunk(consumer, paths, 'content-writing', jobsFor(consumer, paths), BIND_SEAMS);
  const dispatches: SkillDispatchRecord[] = sessions.flatMap((session) => session.dispatches.filter((d) => d.skill === SLOT));
  if (dispatches.length !== sessions.length) fail('expected one ' + SLOT + ' dispatch per session, got ' + dispatches.length + ' for ' + sessions.length + ' sessions');
  log('sessions: ' + sessions.map((s) => s.session_id).join(', '));

  advanceChecked(consumer.root, 'content-writing', '--manifest', paths.networkOut + '/' + CONTENT_MANIFEST, 'content-finalize');
  runBun([FINALIZE_SCRIPT, NETWORK_ID], consumer.root, 'finalize-network');
  advanceOrdinary(consumer.root, 'content-finalize', 'content-review');
  sealSkippedReview({ networkRoot: paths.artifactRoot, label: 'write-stage-verify', cwd: consumer.root });
  advanceOrdinary(consumer.root, 'content-review', 'content-verify');

  const reviewDir: string = path.join(paths.controlRoot, 'content-verify');
  const repairsAbs: string = path.join(paths.artifactRoot, '08-review', 'repairs.json');
  const gate = runGatePhase(consumer, paths, {
    networkId: NETWORK_ID,
    phaseName: 'content-verify',
    gateSkill: 'write-satellite-content',
    gateScript: VERIFY_SCRIPT,
    gateId: 'content-verify-gate-1',
    scriptRepairsAbs: repairsAbs,
    scriptLogRel: null,
    receiptRepairsAbs: path.join(reviewDir, 'repairs.content-verify-gate-1.json'),
    receiptLogRel: repoRel(consumer.root, path.join(reviewDir, 'content-verify-gate-1.log.json')),
  }, []);
  if (gate.repairUnitIds.length !== 0) fail('verify did not accept; repairs for ' + JSON.stringify(gate.repairUnitIds));

  const tierChecks: TierRecord[] = dispatches.map(tierCheck);
  for (const check of tierChecks) {
    if (!check.pass) fail('child tier check failed: ' + JSON.stringify(check));
  }

  writeRecording({ consumer, paths, sessions, tierChecks, gateHandoffAbs: gate.handoffAbs, repairsAbs, startedAt });
  log('recording written to ' + path.relative(ROOT, RECORDING_ROOT));
}

async function record(): Promise<void> {
  const startedAt: number = Date.now();
  SCRATCH_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'satellite-write-stage-'));
  EVIDENCE_DIR = path.join(SCRATCH_ROOT, 'write-sonnet-high');
  log('scratch root: ' + SCRATCH_ROOT + ' (' + SCRATCH_LABEL + ')');
  try {
    await recordAttempt(startedAt);
  } catch (error) {
    try {
      cleanup();
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Satellite recording and cleanup failed');
    }
    throw error;
  }
  cleanup();
  log('wall time: ' + Math.round((Date.now() - startedAt) / 1000) + 's');
}

if (import.meta.main) {
  record().catch((error: Error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
