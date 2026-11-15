#!/usr/bin/env bun
/**
 * Phrases recording driver (keyword-research-skill, U4).
 *
 * Records one real arch-research-keywords run for one case into
 * fixtures/ia-spine/phrases/<case>/ so the 'stage 2: phrases' describe in
 * ia-spine.test.ts replays it:
 *
 *   answers/   every keyword-ideas-*, search-volume-* and manifest-*.json the run saved
 *   run/       plan.yaml, candidates.yaml, groups.yaml, phrases.yaml, log.md
 *   session/   child transcript, hook captures, handoff, claude result, draft report
 *   meta.json  command, revision, date, pins, model usage and cost, DataForSEO cost and requests
 *
 * The consumer archives committed HEAD, so the worktree must be clean. The
 * case business folder is staged at .spec/shared/business/ and the two
 * location lists are saved by the real `locations` command over the
 * committed raw answers with a stubbed fetch, the same way the spine test's
 * saveLists() makes them. Answers already under phrases/<case>/answers/ are
 * seeded into the run folder first, so DataForSEO reuses them at $0; a failed
 * run saves its answers there too.
 *
 * DataForSEO credentials come from the process environment only:
 *   bun --env-file=<framework>/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case buffalo
 *
 * Usage:
 *   capture-phrases.ts --case buffalo|national|ecommerce
 *     [--evidence-root <dir>]   default: a fresh mkdtemp under os.tmpdir()
 *     [--help]                  print usage
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  abs,
  applySessionEnv,
  argValue,
  captureStage,
  cleanup,
  CONSUMER_TOKEN,
  fail,
  log,
  mergeAvailableModels,
  PARENT,
  record,
  today,
  writeJson,
  type CaptureStageDeps,
  type CaptureStageResult,
  type CaptureTarget,
  type StageSession,
  type StageSpec,
} from '../../client-voice-spine/scripts/capture-shared';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import type { UserOverlay } from '../../../../../hooks/types/contracts';
import type { IntegrationConfig, IntegrationContext } from '../../../../../../integrations/_internal/types';
import locations from '../../../../../../integrations/dataforseo/commands/locations';
import { setDataforseoRuntimeForTests } from '../../../../../../integrations/dataforseo/shared';

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const FIXTURE: string = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'ia-spine');
const PHRASES: string = path.join(FIXTURE, 'phrases');
const DFS_FIXTURES: string = path.join(ROOT, 'integrations', 'tests', 'fixtures', 'dataforseo');

type CaseName = 'buffalo' | 'national' | 'ecommerce';

const CASES: Record<CaseName, { blueprint: string; business: string; kind: string }> = {
  buffalo: { blueprint: 'local-business-website', business: path.join(FIXTURE, 'buffalo', 'business'), kind: 'local business' },
  national: { blueprint: 'national-brand-website', business: path.join(FIXTURE, 'national', 'business'), kind: 'national brand' },
  ecommerce: { blueprint: 'ecommerce-website', business: path.join(FIXTURE, 'ecommerce', 'business'), kind: 'e-commerce store' },
};

const SKILL = 'arch-research-keywords';
const PHASE = 'keyword-research';
const WORKSPACE = 'website';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const RUN_REL = WS_REL + '/deliverables/architecture/keywords';
const ANSWERS_REL = RUN_REL + '/answers';
const LOG_DIR_REL = WS_REL + '/logs/architecture/' + SKILL;
const HANDOFF_REL = WS_REL + '/orchestrator/handoffs/keyword-research.json';
const BUSINESS_REL = '.spec/shared/business';
const LISTS_REL = '.spec/shared/dataforseo';
const RUN_FILES: readonly string[] = ['plan.yaml', 'candidates.yaml', 'groups.yaml', 'phrases.yaml'];
const ANSWER_FILE = /^(keyword-ideas|search-volume|manifest)-.*\.json$/;
const CREDENTIAL_ENV: readonly string[] = ['DATAFORSEO_LOGIN', 'DATAFORSEO_PASSWORD'];

// The consumer's fixture tree and replay test are removed so the session
// never reads the recorded answers it is producing.
const STRIP_RELS: readonly string[] = ['.claude/hooks/tests/fixtures/ia-spine', '.claude/hooks/tests/ia-spine.test.ts'];

interface ManifestTotals {
  totals: { spent: number };
  tasks: { attempts: unknown[] }[];
}

// The log lane requires [YYYY-MM-DD]-[task].md; one date per driver run.
const RUN_DATE: string = today();
const logRel = (name: CaseName): string => LOG_DIR_REL + '/' + RUN_DATE + '-' + name + '-keyword-research.md';
const answerFiles = (dir: string): string[] => fs.readdirSync(dir).filter((file: string) => ANSWER_FILE.test(file)).sort();

function operatorValues(name: CaseName): UserOverlay {
  return {
    objective:
      'Research the search phrases for this ' + CASES[name].kind + ' website from the business records under ' +
      'business_data_path and the saved location lists serp_list and ads_list. Write plan.yaml, answers/, ' +
      'candidates.yaml, groups.yaml and phrases.yaml under deliverable_dir and the execution log at log_path.',
    outputs: {
      deliverable_dir: abs(RUN_REL) + '/',
      log_path: abs(logRel(name)),
    },
  };
}

function stageSpec(name: CaseName): StageSpec {
  return {
    label: name,
    skill: SKILL,
    phase: PHASE,
    handoffRel: HANDOFF_REL,
    operatorValues: operatorValues(name),
    stageArtifacts: [{ from: CASES[name].business, to: BUSINESS_REL }],
  };
}

function listContext(out: string, args: Record<string, string>): IntegrationContext {
  return {
    integration: 'dataforseo',
    profile: 'local',
    args: { ...args, out },
    artifactDir: out,
    apiKey: 'capture-phrases-password-sentinel',
    apiKeyEnv: 'DATAFORSEO_PASSWORD',
    envValues: { DATAFORSEO_LOGIN: 'capture-phrases@sentinel.test', DATAFORSEO_PASSWORD: 'capture-phrases-password-sentinel' },
    settings: {},
    missingCredentialEnv: null,
    config: {
      integration: 'dataforseo',
      status: 'active',
      profiles: { local: { credentials: { api_key_env: 'DATAFORSEO_PASSWORD', login_env: 'DATAFORSEO_LOGIN' }, env_file: '.env' } },
    } as IntegrationConfig,
  };
}

async function saveList(out: string, answer: string, args: Record<string, string>): Promise<void> {
  setDataforseoRuntimeForTests({
    fetch: (async () => new Response(fs.readFileSync(answer, 'utf8'), { status: 200, headers: { 'content-type': 'application/json' } })) as unknown as typeof fetch,
  });
  try {
    await locations(listContext(out, args));
  } finally {
    setDataforseoRuntimeForTests(null);
  }
}

// Same command and raw answers as ia-spine.test.ts saveLists().
async function saveLists(consumer: string): Promise<void> {
  const out = path.join(consumer, LISTS_REL);
  fs.mkdirSync(out, { recursive: true });
  await saveList(out, path.join(DFS_FIXTURES, 'locations-us.json'), { country: 'us' });
  await saveList(out, path.join(FIXTURE, 'recordings', 'locations-ads-us.json'), { country: 'us', list: 'ads' });
}

async function seedConsumer(consumer: string, name: CaseName): Promise<void> {
  for (const rel of STRIP_RELS) fs.rmSync(path.join(consumer, rel), { recursive: true, force: true });
  await saveLists(consumer);
  const answers = path.join(consumer, ANSWERS_REL);
  fs.mkdirSync(answers, { recursive: true });
  const saved = path.join(PHRASES, name, 'answers');
  if (!fs.existsSync(saved)) return;
  const files = answerFiles(saved);
  for (const file of files) fs.copyFileSync(path.join(saved, file), path.join(answers, file));
  log('restart: seeded ' + files.length + ' saved answers from ' + path.relative(ROOT, saved));
}

function writeStopped(dir: string, spec: StageSpec, result: CaptureStageResult): never {
  writeJson(path.join(dir, 'draft-report.json'), result.report);
  writeJson(path.join(dir, 'operator-values.json'), spec.operatorValues);
  const unresolved = [...result.report.missing_fields, ...result.report.ambiguous_fields].map((f) => f.key);
  fail(spec.label + ': draft ' + result.report.status + ' (unresolved: ' + unresolved.join(', ') + '): recorded the stop at ' + dir + ' without launching a session');
}

function requireFile(consumer: string, rel: string): void {
  if (!fs.existsSync(path.join(consumer, rel))) fail(rel + ' was not written by the ' + SKILL + ' session');
}

// Answers go to the case folder on success and on failure, so a rerun reuses them.
function saveAnswers(consumer: string, name: CaseName): void {
  const answers = path.join(consumer, ANSWERS_REL);
  const files: string[] = fs.existsSync(answers) ? answerFiles(answers) : [];
  const dest = path.join(PHRASES, name, 'answers');
  if (files.length > 0) fs.mkdirSync(dest, { recursive: true });
  for (const file of files) fs.copyFileSync(path.join(answers, file), path.join(dest, file));
}

function writeSession(consumer: string, dir: string, spec: StageSpec, result: CaptureStageResult, session: StageSession): void {
  writeJson(path.join(dir, 'draft-report.json'), result.report);
  writeJson(path.join(dir, 'operator-values.json'), spec.operatorValues);
  const dispatch = session.record.dispatches[0];
  record(consumer, dispatch.child_transcript_path, path.join(dir, 'transcript-child.jsonl'));
  const captureDir = path.join(consumer, '.temp', 'hook-capture');
  for (const name of ['pretool-' + dispatch.tool_use_id + '.json', 'posttool-' + dispatch.tool_use_id + '.json', 'subagentstop-' + dispatch.agent_id + '.json']) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) record(consumer, src, path.join(dir, 'captures', name));
  }
  record(consumer, path.join(consumer, spec.handoffRel), path.join(dir, 'handoff.json'));
  writeJson(path.join(dir, 'claude-result.json'), JSON.parse(session.claude_result.split(consumer).join(CONSUMER_TOKEN)));
  const relativized = JSON.parse(JSON.stringify(session.record).split(consumer).join(CONSUMER_TOKEN)) as StageSession['record'];
  relativized.dispatches[0].child_transcript_path = 'transcript-child.jsonl';
  writeJson(path.join(dir, 'session.json'), relativized);
}

function dataforseoSpend(answers: string): { cost_usd: number; requests: number } {
  const manifests: ManifestTotals[] = answerFiles(answers)
    .filter((file: string) => file.startsWith('manifest-'))
    .map((file: string) => JSON.parse(fs.readFileSync(path.join(answers, file), 'utf8')) as ManifestTotals);
  return {
    cost_usd: manifests.reduce((sum: number, manifest: ManifestTotals) => sum + manifest.totals.spent, 0),
    requests: manifests.reduce((sum: number, manifest: ManifestTotals) => sum + manifest.tasks.reduce((n: number, task) => n + task.attempts.length, 0), 0),
  };
}

function writeRecording(consumer: ReplayConsumer, runDir: string, name: CaseName, target: CaptureTarget, spec: StageSpec, result: CaptureStageResult, session: StageSession): void {
  const root = consumer.root;
  for (const file of RUN_FILES) requireFile(root, RUN_REL + '/' + file);
  requireFile(root, logRel(name));
  fs.mkdirSync(path.join(runDir, 'run'), { recursive: true });
  for (const file of RUN_FILES) fs.copyFileSync(path.join(root, RUN_REL, file), path.join(runDir, 'run', file));
  record(root, path.join(root, logRel(name)), path.join(runDir, 'run', 'log.md'));
  fs.mkdirSync(path.join(runDir, 'answers'), { recursive: true });
  for (const file of answerFiles(path.join(root, ANSWERS_REL))) fs.copyFileSync(path.join(root, ANSWERS_REL, file), path.join(runDir, 'answers', file));
  writeSession(root, path.join(runDir, 'session'), spec, result, session);
  writeJson(path.join(runDir, 'meta.json'), {
    case: name,
    capture_command: 'bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case ' + name,
    source_revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    workspace: WORKSPACE,
    blueprint: target.blueprint,
    phase: PHASE,
    skill: SKILL,
    parent_pin: target.parent ?? PARENT,
    child_pin: session.expected_child,
    session_id: session.record.session_id,
    model_usage: session.model_usage,
    total_cost_usd: session.total_cost_usd,
    wall_ms: session.wall_ms,
    dataforseo: dataforseoSpend(path.join(root, ANSWERS_REL)),
  });
}

async function capture(consumer: ReplayConsumer, runDir: string, name: CaseName, deps: CaptureStageDeps): Promise<void> {
  await seedConsumer(consumer.root, name);
  fs.rmSync(runDir, { recursive: true, force: true });
  const target: CaptureTarget = { workspace: WORKSPACE, blueprint: CASES[name].blueprint };
  const spec = stageSpec(name);
  const result: CaptureStageResult = await captureStage(consumer, target, spec, deps);
  if (result.status === 'stopped') writeStopped(path.join(runDir, 'session'), spec, result);
  const session = result.session ?? fail(name + ': resolved draft without a session record');
  writeRecording(consumer, runDir, name, target, spec, result, session);
}

/** Records one case; `deps` lets a no-launch check stub the session. Returns the exit status. */
export async function runCase(name: CaseName, evidenceRoot: string, deps: CaptureStageDeps = {}): Promise<number> {
  log('evidence root: ' + evidenceRoot);
  const evidenceDir = path.join(evidenceRoot, 'phrases-' + name);
  const runDir = path.join(evidenceRoot, name);
  const caseDir = path.join(PHRASES, name);
  const consumerRoot = path.join(evidenceDir, 'consumer');
  let status = 0;
  try {
    const consumer = await createReplayConsumer(evidenceDir);
    mergeAvailableModels(consumer.root);
    applySessionEnv(consumer);
    await capture(consumer, runDir, name, deps);
    fs.rmSync(caseDir, { recursive: true, force: true });
    // Copy rather than rename: the evidence root may sit on another device.
    fs.cpSync(runDir, caseDir, { recursive: true });
    fs.rmSync(runDir, { recursive: true, force: true });
    log('recorded ' + path.relative(ROOT, caseDir));
  } catch (error) {
    console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    saveAnswers(consumerRoot, name);
    // Cleanup deletes the consumer: keep the partial run beside it.
    const kept = path.join(evidenceRoot, 'failure-' + new Date().toISOString().replace(/[:.]/g, '-'));
    if (fs.existsSync(runDir)) {
      fs.renameSync(runDir, kept);
      log('failure evidence kept at ' + kept);
    }
    status = 1;
  } finally {
    if (!cleanup(evidenceRoot, evidenceDir)) status = 1;
  }
  return status;
}

const USAGE =
  'usage: capture-phrases.ts --case buffalo|national|ecommerce [--evidence-root <dir>]\n' +
  '  records phrases/<case>/{answers/, run/, session/, meta.json} from one real arch-research-keywords run';

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(USAGE);
    return 0;
  }
  const name = argValue(args, '--case') ?? fail('--case is required\n' + USAGE);
  if (!Object.hasOwn(CASES, name)) fail('--case must be one of ' + Object.keys(CASES).join('|') + ': ' + name);
  const missing = CREDENTIAL_ENV.filter((key: string) => (process.env[key] ?? '').trim() === '');
  if (missing.length > 0) fail('missing DataForSEO credentials in the process environment: ' + missing.join(', '));
  const evidenceRoot = path.resolve(argValue(args, '--evidence-root') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'ia-spine-phrases-')));
  return runCase(name as CaseName, evidenceRoot);
}

if (import.meta.main) process.exit(await main());
