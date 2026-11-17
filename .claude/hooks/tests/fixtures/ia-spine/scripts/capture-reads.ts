#!/usr/bin/env bun
/**
 * Reads recording driver (competition-read-skill, U5).
 *
 * Records one real arch-extract-competition-data run for one case, in the
 * operator's Chrome through claude-in-chrome, into fixtures/ia-spine/reads/<case>/
 * so the 'stage 3: reads' describe in ia-spine.test.ts replays it:
 *
 *   run/       reads-plan.yaml, reads/, report.yaml, log.md, and stops/ when present
 *   session/   child transcript, hook captures, handoff, claude result, draft report,
 *              and captures/pretool-browser.json (the first reader browser call)
 *   meta.json  command, revision, date, pins, model usage and cost, Google page loads
 *
 * The consumer archives committed HEAD, so the worktree must be clean. The
 * case business folder is staged at .spec/shared/business/ and the case's
 * recorded phrases.yaml at the keywords deliverable. A first run starts with
 * no reads. A run that ends with stop.yaml (CAPTCHA) writes nothing into
 * reads/<case>/: the whole recording is kept at
 * <evidence-root>/<case>-stopped-<UTC stamp>/ and the driver exits 3. After
 * the operator solves the CAPTCHA, --resume <that dir> seeds its run folder
 * (except log.md and report.yaml) into a fresh consumer and runs the targeted
 * route. The resumed transcript is saved as transcript-child-<n>.jsonl beside
 * the earlier ones. No credentials are needed.
 *
 * Run order: national, ecommerce, buffalo.
 *
 * Usage:
 *   capture-reads.ts --case national|ecommerce|buffalo
 *     [--resume <stopped-dir>]  buffalo only: continue a CAPTCHA-stopped run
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
  type JsonObject,
  type Pin,
  type StagedArtifact,
  type StageSession,
  type StageSpec,
} from '../../client-voice-spine/scripts/capture-shared';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import { launchSkillSession } from '../../../../../workflow/scripts/lib/session-trace';
import type { UserOverlay } from '../../../../../hooks/types/contracts';

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const FIXTURE: string = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'ia-spine');
const READS: string = path.join(FIXTURE, 'reads');

type CaseName = 'national' | 'ecommerce' | 'buffalo';

const phrasesOf = (name: string): string => path.join(FIXTURE, 'phrases', name, 'run', 'phrases.yaml');

const CASES: Record<CaseName, { blueprint: string; business: string; phrases: string; kind: string }> = {
  national: { blueprint: 'national-brand-website', business: path.join(FIXTURE, 'national', 'business'), phrases: phrasesOf('national'), kind: 'national brand' },
  ecommerce: { blueprint: 'ecommerce-website', business: path.join(FIXTURE, 'ecommerce', 'business'), phrases: phrasesOf('ecommerce'), kind: 'e-commerce store' },
  buffalo: { blueprint: 'local-business-website', business: path.join(FIXTURE, 'buffalo', 'business'), phrases: phrasesOf('buffalo'), kind: 'local business' },
};

const SKILL = 'arch-extract-competition-data';
const PHASE = 'competition-research';
const READER_AGENT = 'arch-competition-reader';
const WORKSPACE = 'website';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const RUN_REL = WS_REL + '/deliverables/architecture/competition';
const PHRASES_REL = WS_REL + '/deliverables/architecture/keywords/phrases.yaml';
const LOG_DIR_REL = WS_REL + '/logs/architecture/' + SKILL;
const HANDOFF_REL = WS_REL + '/orchestrator/handoffs/competition-research.json';
const BUSINESS_REL = '.spec/shared/business';
const RUN_FILES: readonly string[] = ['reads-plan.yaml', 'reads', 'report.yaml'];
// A full Buffalo run is 33 reads, 66 loads, about 55 minutes.
const READ_TIMEOUT_MS = 7_200_000;
const SCRIPT_REL = '.claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts';

// The consumer's fixture tree and replay test are removed so the session
// never reads the recordings it is producing (lesson 206).
const STRIP_RELS: readonly string[] = ['.claude/hooks/tests/fixtures/ia-spine', '.claude/hooks/tests/ia-spine.test.ts'];

type ToolUse = { type: string; id?: string; name?: string; input?: { actions?: { name: string }[] } };
type ChildLine = { message?: { content?: ToolUse[] | string } };

interface ReadsMeta {
  case: CaseName;
  capture_command: string;
  source_revision: string;
  recorded_at: string;
  claude_version: string;
  workspace: string;
  blueprint: string;
  phase: string;
  skill: string;
  parent_pin: Pin;
  child_pin: Pin;
  session_id: string;
  model_usage: JsonObject | null;
  total_cost_usd: number | null;
  wall_ms: number;
  google_page_loads: number;
  resumed_from?: string[];
  attempts?: ReadsMeta[];
}

// The log lane requires [YYYY-MM-DD]-[task].md; one date per driver run.
const RUN_DATE: string = today();
const logRel = (name: CaseName): string => LOG_DIR_REL + '/' + RUN_DATE + '-' + name + '-competition-research.md';

function operatorValues(name: CaseName, resume: string | null): UserOverlay {
  const outputs = { deliverable_dir: abs(RUN_REL) + '/', log_path: abs(logRel(name)) };
  return resume === null
    ? {
        objective:
          'Read Google result pages 1 and 2 for every page head term of this ' + CASES[name].kind + ' website in phrases_path, ' +
          "in the operator's Chrome. Write reads-plan.yaml, reads/ and report.yaml under deliverable_dir and the execution log at log_path.",
        outputs,
      }
    : {
        route: 'targeted',
        objective:
          'Resume the reads after a CAPTCHA stop in deliverable_dir: the operator has solved the CAPTCHA in Chrome. ' +
          'Read the missing Google result pages, then write report.yaml under deliverable_dir and the execution log at log_path.',
        outputs,
      };
}

// The stopped run folder, minus its log and report, seeds the resumed consumer.
const resumeSeeds = (resume: string | null): StagedArtifact[] =>
  resume === null
    ? []
    : fs
        .readdirSync(path.join(resume, 'run'))
        .filter((file: string) => file !== 'log.md' && file !== 'report.yaml')
        .map((file: string): StagedArtifact => ({ from: path.join(resume, 'run', file), to: RUN_REL + '/' + file }));

function stageSpec(name: CaseName, resume: string | null): StageSpec {
  return {
    label: name,
    skill: SKILL,
    phase: PHASE,
    handoffRel: HANDOFF_REL,
    operatorValues: operatorValues(name, resume),
    stageArtifacts: [
      { from: CASES[name].business, to: BUSINESS_REL },
      { from: CASES[name].phrases, to: PHRASES_REL },
      ...resumeSeeds(resume),
    ],
  };
}

const transcriptName = (n: number): string => (n === 1 ? 'transcript-child.jsonl' : 'transcript-child-' + n + '.jsonl');
const transcriptsIn = (dir: string): string[] => fs.readdirSync(dir).filter((file: string) => /^transcript-child.*\.jsonl$/.test(file));
const stamp = (): string => new Date().toISOString().replace(/[:.]/g, '-');

function writeStopped(dir: string, spec: StageSpec, result: CaptureStageResult): never {
  writeJson(path.join(dir, 'draft-report.json'), result.report);
  writeJson(path.join(dir, 'operator-values.json'), spec.operatorValues);
  const unresolved = [...result.report.missing_fields, ...result.report.ambiguous_fields].map((f) => f.key);
  fail(spec.label + ': draft ' + result.report.status + ' (unresolved: ' + unresolved.join(', ') + '): recorded the stop at ' + dir + ' without launching a session');
}

function requireFile(consumer: string, rel: string): void {
  if (!fs.existsSync(path.join(consumer, rel))) fail(rel + ' was not written by the ' + SKILL + ' session');
}

/** Writes attempt `n`'s session files; only the first attempt records captures/pretool-browser.json. */
function writeSession(consumer: string, dir: string, spec: StageSpec, result: CaptureStageResult, session: StageSession, n: number): void {
  writeJson(path.join(dir, 'draft-report.json'), result.report);
  writeJson(path.join(dir, 'operator-values.json'), spec.operatorValues);
  const dispatch = session.record.dispatches[0];
  record(consumer, dispatch.child_transcript_path, path.join(dir, transcriptName(n)));
  const captureDir = path.join(consumer, '.temp', 'hook-capture');
  for (const name of ['pretool-' + dispatch.tool_use_id + '.json', 'posttool-' + dispatch.tool_use_id + '.json', 'subagentstop-' + dispatch.agent_id + '.json']) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) record(consumer, src, path.join(dir, 'captures', name));
  }
  if (n === 1) record(consumer, firstReaderBrowserCapture(captureDir), path.join(dir, 'captures', 'pretool-browser.json'));
  record(consumer, path.join(consumer, spec.handoffRel), path.join(dir, 'handoff.json'));
  writeJson(path.join(dir, 'claude-result.json'), JSON.parse(session.claude_result.split(consumer).join(CONSUMER_TOKEN)));
  const relativized = JSON.parse(JSON.stringify(session.record).split(consumer).join(CONSUMER_TOKEN)) as StageSession['record'];
  relativized.dispatches[0].child_transcript_path = transcriptName(n);
  writeJson(path.join(dir, 'session.json'), relativized);
}

function firstReaderBrowserCapture(captureDir: string): string {
  const files: string[] = fs
    .readdirSync(captureDir)
    .filter((file: string) => file.startsWith('pretool-browser-'))
    .map((file: string) => path.join(captureDir, file))
    .sort((a: string, b: string) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs);
  const reader = files.find((file: string) => (JSON.parse(fs.readFileSync(file, 'utf8')) as { agent_type?: string }).agent_type === READER_AGENT);
  return reader ?? fail('no pretool-browser capture with agent_type ' + READER_AGENT + ' under ' + captureDir + ' (' + files.length + ' browser captures)');
}

function googlePageLoads(transcript: string): number {
  const raw: ToolUse[] = fs
    .readFileSync(transcript, 'utf8')
    .split('\n')
    .filter((line: string) => line.trim() !== '')
    .map((line: string) => JSON.parse(line) as ChildLine)
    .flatMap((line: ChildLine) => (Array.isArray(line.message?.content) ? line.message.content : []))
    .filter((block: ToolUse) => block.type === 'tool_use');
  // The transcript repeats some calls in api-request-blob lines; count each tool_use id once.
  const blocks = [...new Map(raw.map((block: ToolUse) => [block.id, block])).values()];
  const navigates = blocks.filter((block: ToolUse) => block.name === 'mcp__claude-in-chrome__navigate').length;
  const batched = blocks
    .filter((block: ToolUse) => block.name === 'mcp__claude-in-chrome__browser_batch')
    .reduce((sum: number, block: ToolUse) => sum + (block.input?.actions ?? []).filter((item) => item.name === 'navigate').length, 0);
  return navigates + batched;
}

/** The earlier attempts' metas, oldest first, each without its own attempt list. */
function priorAttempts(resume: string): ReadsMeta[] {
  const { attempts = [], resumed_from: _resumed, ...last } = JSON.parse(fs.readFileSync(path.join(resume, 'meta.json'), 'utf8')) as ReadsMeta;
  return [...attempts, last];
}

function writeRecording(consumer: ReplayConsumer, runDir: string, name: CaseName, resume: string | null, stopped: boolean, target: CaptureTarget, spec: StageSpec, result: CaptureStageResult, session: StageSession): void {
  const root = consumer.root;
  requireFile(root, logRel(name));
  if (stopped) record(root, path.join(root, RUN_REL), path.join(runDir, 'run'));
  else {
    for (const file of RUN_FILES) requireFile(root, RUN_REL + '/' + file);
    const files = fs.existsSync(path.join(root, RUN_REL, 'stops')) ? [...RUN_FILES, 'stops'] : RUN_FILES;
    for (const file of files) record(root, path.join(root, RUN_REL, file), path.join(runDir, 'run', file));
  }
  record(root, path.join(root, logRel(name)), path.join(runDir, 'run', 'log.md'));
  const sessionDir = path.join(runDir, 'session');
  if (resume !== null) {
    // Earlier attempts' transcripts and the first reader browser call carry over unchanged.
    const prior = path.join(resume, 'session');
    fs.mkdirSync(path.join(sessionDir, 'captures'), { recursive: true });
    for (const file of transcriptsIn(prior)) fs.copyFileSync(path.join(prior, file), path.join(sessionDir, file));
    fs.copyFileSync(path.join(prior, 'captures', 'pretool-browser.json'), path.join(sessionDir, 'captures', 'pretool-browser.json'));
  }
  writeSession(root, sessionDir, spec, result, session, resume === null ? 1 : transcriptsIn(sessionDir).length + 1);
  const attempts = resume === null ? null : priorAttempts(resume);
  const meta: ReadsMeta = {
    case: name,
    capture_command: 'bun ' + SCRIPT_REL + ' --case ' + name + (resume === null ? '' : ' --resume ' + resume),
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
    google_page_loads: transcriptsIn(sessionDir).reduce((sum: number, file: string) => sum + googlePageLoads(path.join(sessionDir, file)), 0),
    ...(attempts === null ? {} : { resumed_from: attempts.map((attempt: ReadsMeta) => attempt.session_id), attempts }),
  };
  writeJson(path.join(runDir, 'meta.json'), meta);
}

/** Runs one session into `runDir`; returns true when the run folder still holds stop.yaml (CAPTCHA). */
async function capture(consumer: ReplayConsumer, runDir: string, name: CaseName, resume: string | null, deps: CaptureStageDeps): Promise<boolean> {
  for (const rel of STRIP_RELS) fs.rmSync(path.join(consumer.root, rel), { recursive: true, force: true });
  fs.rmSync(runDir, { recursive: true, force: true });
  const target: CaptureTarget = { workspace: WORKSPACE, blueprint: CASES[name].blueprint };
  const spec = stageSpec(name, resume);
  const launch = deps.launch ?? launchSkillSession;
  const result: CaptureStageResult = await captureStage(consumer, target, spec, {
    ...deps,
    launch: (l) => launch({ ...l, chrome: true, timeoutMs: READ_TIMEOUT_MS }),
  });
  if (result.status === 'stopped') writeStopped(path.join(runDir, 'session'), spec, result);
  const session = result.session ?? fail(name + ': resolved draft without a session record');
  const stopped = fs.existsSync(path.join(consumer.root, RUN_REL, 'stop.yaml'));
  writeRecording(consumer, runDir, name, resume, stopped, target, spec, result, session);
  return stopped;
}

/**
 * Records one case, or resumes the stopped recording at `resume`; `deps` lets
 * a no-launch check stub the session. Returns the exit status: 3 when the run
 * stopped at a CAPTCHA.
 */
export async function runCase(name: CaseName, evidenceRoot: string, deps: CaptureStageDeps = {}, resume: string | null = null): Promise<number> {
  log('evidence root: ' + evidenceRoot);
  const evidenceDir = path.join(evidenceRoot, 'reads-' + name);
  const runDir = path.join(evidenceRoot, name);
  const caseDir = path.join(READS, name);
  const consumerRoot = path.join(evidenceDir, 'consumer');
  let status = 0;
  try {
    const consumer = await createReplayConsumer(evidenceDir);
    mergeAvailableModels(consumer.root);
    applySessionEnv(consumer);
    if (await capture(consumer, runDir, name, resume, deps)) {
      const kept = path.join(evidenceRoot, name + '-stopped-' + stamp());
      fs.renameSync(runDir, kept);
      log('stopped at CAPTCHA: rerun after the operator solves it: bun ' + SCRIPT_REL + ' --case ' + name + ' --resume ' + kept);
      status = 3;
    } else {
      fs.rmSync(caseDir, { recursive: true, force: true });
      // Copy rather than rename: the evidence root may sit on another device.
      fs.cpSync(runDir, caseDir, { recursive: true });
      fs.rmSync(runDir, { recursive: true, force: true });
      log('recorded ' + path.relative(ROOT, caseDir));
    }
  } catch (error) {
    console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    // Cleanup deletes the consumer: keep the partial run folder beside the evidence.
    const partial = path.join(consumerRoot, RUN_REL);
    if (fs.existsSync(partial)) record(consumerRoot, partial, path.join(runDir, 'partial-run'));
    const kept = path.join(evidenceRoot, 'failure-' + stamp());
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
  'usage: capture-reads.ts --case national|ecommerce|buffalo [--resume <stopped-dir>] [--evidence-root <dir>]\n' +
  '  records reads/<case>/{run/, session/, meta.json} from one real arch-extract-competition-data run in the operator\'s Chrome\n' +
  '  a CAPTCHA stop keeps the run at <evidence-root>/<case>-stopped-<UTC stamp>/ and exits 3\n' +
  '  --resume <stopped-dir> (buffalo only) continues it on the targeted route after the operator solves the CAPTCHA\n' +
  '  run order: national, ecommerce, buffalo';

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(USAGE);
    return 0;
  }
  const name = argValue(args, '--case') ?? fail('--case is required\n' + USAGE);
  if (!Object.hasOwn(CASES, name)) fail('--case must be one of ' + Object.keys(CASES).join('|') + ': ' + name);
  const resume = argValue(args, '--resume');
  if (resume !== null && name !== 'buffalo') fail('--resume takes --case buffalo only: ' + name);
  const evidenceRoot = path.resolve(argValue(args, '--evidence-root') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'ia-spine-reads-')));
  return runCase(name as CaseName, evidenceRoot, {}, resume === null ? null : path.resolve(resume));
}

if (import.meta.main) process.exit(await main());
