#!/usr/bin/env bun
/**
 * IA recording driver (ia-skill-revamp, U4).
 *
 * Records one real session per call into the fixtures that 'stage 4: IA tree
 * and plan' in ia-spine.test.ts and keyword-intent.test.ts replay:
 *
 *   --case buffalo|national|ecommerce   arch-create-ia on the blueprint route, into ia/<case>/
 *       run/      ia.md (the session's [project].md), navigation.md, page-plan.yaml,
 *                 competitors.yaml, suggestions.yaml when written, log.md
 *   --case titles                       arch-create-ia on ia-hand/titles/, objective naming
 *                                       detection/competitors then mapping/title-suggestions,
 *       run/      competitors.yaml, suggestions.yaml, log.md
 *   --audit accept|refuse               test-audit-deliverable (direct) on the recorded Buffalo
 *                                       deliverable; refuse stages it without page-plan.yaml,
 *                 into audit/<x>/report.md (the QA report)
 *   --keyword-intent                    arch-create-ia on the e-commerce case inputs, into
 *                                       ../keyword-intent/ {handoff.json, meta.json, result.json,
 *                                       transcript-child.jsonl, output/}
 *
 * Every case writes session/ (child transcript, hook captures, handoff, claude result,
 * draft report, operator values) and meta.json (command, revision, date, claude version,
 * pins, model usage, cost, wall time, launch command). keyword-intent keeps its own layout.
 * Run files are copied byte for byte; only session/ files carry <consumer> for the consumer path.
 *
 * The consumer archives committed HEAD, so the worktree must be clean. The case business
 * folder is staged at .spec/shared/business/, the recorded phrases.yaml at the keywords
 * deliverable and the recorded competition run at the competition deliverable folder.
 * The parent session runs claude-opus-5-5 at effort medium; the child runs the skill's pin.
 * No credentials are needed.
 *
 * Usage:
 *   capture-ia.ts --case buffalo|national|ecommerce|titles | --audit accept|refuse | --keyword-intent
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
  claudeResultFor,
  cleanup,
  CONSUMER_TOKEN,
  copyReplacing,
  declaredPin,
  fail,
  frontmatterFile,
  log,
  mergeAvailableModels,
  readTranscript,
  record,
  releaseSessionLease,
  seedHookState,
  spawnBun,
  today,
  validateHandoff,
  writeJson,
  writeText,
  type CaptureStageDeps,
  type CaptureStageResult,
  type CaptureTarget,
  type JsonObject,
  type Pin,
  type StagedArtifact,
  type StageSession,
  type StageSpec,
} from '../../client-voice-spine/scripts/capture-shared';
import { checkChildTier, launchSkillSession } from '../../../../../workflow/scripts/lib/session-trace';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import type { ResolverReport } from '../../../../../hooks/types/contracts';

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const FIXTURES: string = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures');
const FIXTURE: string = path.join(FIXTURES, 'ia-spine');
const KEYWORD_INTENT: string = path.join(FIXTURES, 'keyword-intent');
const SCRIPT_REL = '.claude/hooks/tests/fixtures/ia-spine/scripts/capture-ia.ts';

type ReadCase = 'buffalo' | 'national' | 'ecommerce';
type IaCase = ReadCase | 'titles';
type AuditCase = 'accept' | 'refuse';
type Job = { kind: 'case'; name: IaCase } | { kind: 'audit'; name: AuditCase } | { kind: 'keyword-intent' };

interface CaseInputs {
  blueprint: string;
  kind: string;
  business: string;
  phrases: string;
  competition: StagedArtifact[];
}

const WORKSPACE = 'website';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const IA_SKILL = 'arch-create-ia';
const IA_PHASE = 'information-architecture';
const AUDIT_SKILL = 'test-audit-deliverable';
const IA_REL = WS_REL + '/deliverables/architecture/ia';
const PHRASES_REL = WS_REL + '/deliverables/architecture/keywords/phrases.yaml';
const COMPETITION_REL = WS_REL + '/deliverables/architecture/competition';
const BUSINESS_REL = '.spec/shared/business';
const IA_HANDOFF_REL = WS_REL + '/orchestrator/handoffs/information-architecture.json';
const AUDIT_HANDOFF_REL = WS_REL + '/orchestrator/handoffs/ia-audit.json';
const READ_FILES: readonly string[] = ['reads-plan.yaml', 'reads', 'report.yaml'];
const PLAN_FILES: readonly string[] = ['navigation.md', 'page-plan.yaml', 'competitors.yaml', 'suggestions.yaml'];
// keyword-intent.test.ts and [ia-c6] read the launch command: the parent runs Opus at medium.
const IA_PARENT: Pin = { model: 'claude-opus-5-5', effort: 'medium' };

// The consumer never holds the recordings or the tests replaying them (lesson 206).
const STRIP_RELS: readonly string[] = [
  '.claude/hooks/tests/fixtures/ia-spine',
  '.claude/hooks/tests/fixtures/keyword-intent',
  '.claude/hooks/tests/ia-spine.test.ts',
  '.claude/hooks/tests/keyword-intent.test.ts',
];

const readCase = (name: ReadCase, blueprint: string, kind: string): CaseInputs => ({
  blueprint,
  kind,
  business: path.join(FIXTURE, name, 'business'),
  phrases: path.join(FIXTURE, 'phrases', name, 'run', 'phrases.yaml'),
  competition: READ_FILES.map((file: string): StagedArtifact => ({ from: path.join(FIXTURE, 'reads', name, 'run', file), to: COMPETITION_REL + '/' + file })),
});

const TITLES_HAND: string = path.join(FIXTURE, 'ia-hand', 'titles');
const CASES: Record<IaCase, CaseInputs> = {
  buffalo: readCase('buffalo', 'local-business-website', 'local business'),
  national: readCase('national', 'national-brand-website', 'national brand'),
  ecommerce: readCase('ecommerce', 'ecommerce-website', 'e-commerce store'),
  titles: {
    blueprint: 'local-business-website',
    kind: 'local business',
    business: path.join(TITLES_HAND, 'business'),
    phrases: path.join(TITLES_HAND, 'phrases.yaml'),
    competition: [{ from: path.join(TITLES_HAND, 'competition'), to: COMPETITION_REL }],
  },
};

// The log lane requires [YYYY-MM-DD]-[task].md; one date per driver run.
const RUN_DATE: string = today();
const iaLogRel = (label: string): string => WS_REL + '/logs/architecture/' + IA_SKILL + '/' + RUN_DATE + '-' + label + '.md';
const auditLogRel = (name: AuditCase): string => WS_REL + '/logs/testing/' + AUDIT_SKILL + '/' + RUN_DATE + '-ia-audit-' + name + '.md';
const QA_REL = WS_REL + '/deliverables/testing/qa-reports';

const jobLabel = (job: Job): string => (job.kind === 'keyword-intent' ? 'keyword-intent' : job.kind === 'audit' ? 'audit-' + job.name : job.name);
const jobCommand = (job: Job): string =>
  'bun ' + SCRIPT_REL + (job.kind === 'keyword-intent' ? ' --keyword-intent' : job.kind === 'audit' ? ' --audit ' + job.name : ' --case ' + job.name);

const caseStage = (name: IaCase): StagedArtifact[] => [
  { from: CASES[name].business, to: BUSINESS_REL },
  { from: CASES[name].phrases, to: PHRASES_REL },
  ...CASES[name].competition,
];

function iaObjective(name: IaCase): string {
  return name === 'titles'
    ? 'Run only detection/competitors then mapping/title-suggestions: mark every saved result of every current read in ' +
        'competition_report_path, then suggest head terms for the due services in phrases_path from real competitors\' titles. ' +
        'Write competitors.yaml and suggestions.yaml under deliverable_dir and the execution log at log_path.'
    : 'Design the information architecture of this ' + CASES[name].kind + ' website from the head terms in phrases_path, ' +
        'the competition reads in competition_report_path and the business records under business_data_path. Write the IA document, ' +
        'navigation.md, page-plan.yaml, competitors.yaml and suggestions.yaml under deliverable_dir and the execution log at log_path.';
}

// output_path has no producer, so the operator gives it. A local case folder holds no
// business/info.md, so business_info_path names its structured office record instead.
const iaInputs = (name: IaCase): Record<string, string> => ({
  output_path: abs(IA_REL) + '/',
  ...(fs.existsSync(path.join(CASES[name].business, 'business', 'info.md')) ? {} : { business_info_path: abs(BUSINESS_REL) + '/facts/gbp-profiles.yaml' }),
});

function iaSpec(name: IaCase, label: string): StageSpec {
  return {
    label,
    skill: IA_SKILL,
    phase: IA_PHASE,
    handoffRel: IA_HANDOFF_REL,
    operatorValues: { objective: iaObjective(name), inputs: iaInputs(name), outputs: { deliverable_dir: abs(IA_REL) + '/', log_path: abs(iaLogRel(label)) } },
    stageArtifacts: caseStage(name),
  };
}

// ---------------------------------------------------------------------------
// Audit: test-audit-deliverable has no blueprint phase, so it runs direct
// ---------------------------------------------------------------------------

interface BuffaloMeta {
  ia_file: string;
  log_rel: string;
}

const buffaloMeta = (): BuffaloMeta => JSON.parse(fs.readFileSync(path.join(FIXTURE, 'ia', 'buffalo', 'meta.json'), 'utf8')) as BuffaloMeta;

function auditSpec(name: AuditCase): StageSpec {
  const buffalo = buffaloMeta();
  const run = path.join(FIXTURE, 'ia', 'buffalo', 'run');
  const files = name === 'accept' ? PLAN_FILES : PLAN_FILES.filter((file: string) => file !== 'page-plan.yaml');
  return {
    label: 'audit-' + name,
    skill: AUDIT_SKILL,
    phase: 'direct',
    handoffRel: AUDIT_HANDOFF_REL,
    operatorValues: {
      route: 'default',
      objective:
        'Audit the arch-create-ia deliverable in ' + abs(IA_REL) + '/ (scope full) against its specification and the architecture rule pack. ' +
        'The IA was built from phrases at ' + abs(PHRASES_REL) + ', the competition report at ' + abs(COMPETITION_REL) + '/report.yaml ' +
        'and the business folder at ' + abs(BUSINESS_REL) + '/. Write the QA report under deliverable_dir and the execution log at log_path.',
      inputs: {
        target_skill: IA_SKILL,
        deliverable_paths: [abs(IA_REL) + '/'],
        category: 'architecture',
        scope: 'full',
        execution_log_path: abs(buffalo.log_rel),
      },
      outputs: { deliverable_dir: abs(QA_REL) + '/', log_path: abs(auditLogRel(name)) },
    },
    stageArtifacts: [
      ...caseStage('buffalo'),
      { from: path.join(run, 'ia.md'), to: IA_REL + '/' + buffalo.ia_file },
      ...files.filter((file: string) => fs.existsSync(path.join(run, file))).map((file: string): StagedArtifact => ({ from: path.join(run, file), to: IA_REL + '/' + file })),
      { from: path.join(run, 'log.md'), to: buffalo.log_rel },
    ],
  };
}

function writeDirectRoots(consumer: string): void {
  const head = { _schema_version: '"1.0.0"', _created_with: '"phase-capture"', last_updated: '"' + new Date().toISOString() + '"' };
  writeText(path.join(consumer, '.spec/config.md'), frontmatterFile({ ...head, mode: 'direct' }, 'Project Config'));
  writeText(path.join(consumer, '.spec/orchestrator/state.md'), frontmatterFile({ ...head, workspace: WORKSPACE }, 'Orchestrator State'));
  writeText(path.join(consumer, WS_REL, 'orchestrator/state.md'), frontmatterFile({ ...head, workflow_state: 'ready', mode: 'direct' }, 'Workspace State - ' + WORKSPACE));
}

// Same draft-gate-launch order as captureStage, with the resolver in direct mode.
async function directStage(consumer: ReplayConsumer, spec: StageSpec, deps: CaptureStageDeps): Promise<CaptureStageResult> {
  writeDirectRoots(consumer.root);
  for (const artifact of spec.stageArtifacts) copyReplacing(artifact.from, path.join(consumer.root, artifact.to), CONSUMER_TOKEN, consumer.root);
  const overlayRel = '.temp/phase-capture/' + spec.label + '-overlay.json';
  writeJson(path.join(consumer.root, overlayRel), spec.operatorValues);
  const draft = spawnBun(consumer, ['.claude/hooks/infrastructure/handoff-resolver.ts', 'draft', spec.skill, '--mode', 'direct', '--workspace', WORKSPACE, '--overlay', overlayRel]);
  if (draft.status !== 0) fail('handoff-resolver draft ' + spec.label + ' exited ' + draft.status + ': ' + draft.stdout + draft.stderr);
  const report = JSON.parse(draft.stdout) as ResolverReport;
  if (report.status !== 'RESOLVED') return { status: 'stopped', report };
  writeJson(path.join(consumer.root, spec.handoffRel), report.draft_handoff);
  validateHandoff(consumer, spec.skill, spec.handoffRel);
  seedHookState(consumer.root, { workspace: WORKSPACE, blueprint: '' });
  releaseSessionLease(consumer);
  const launch = deps.launch ?? launchSkillSession;
  const prompt = 'Invoke the Skill tool with skill "' + spec.skill + '" and args "/' + spec.handoffRel + '". Then stop.';
  const started = Date.now();
  const session = await launch({ consumer: consumer.root, prompt, model: IA_PARENT.model, effort: IA_PARENT.effort });
  const wallMs = Date.now() - started;
  const claudeResult = claudeResultFor(consumer.root, session.session_id);
  const parsed = JSON.parse(claudeResult) as { total_cost_usd?: number; modelUsage?: JsonObject };
  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== spec.skill) {
    fail(spec.label + ': expected exactly one ' + spec.skill + ' dispatch, got ' + JSON.stringify(session.dispatches.map((d) => d.skill)));
  }
  const dispatch = session.dispatches[0];
  const expected = declaredPin(consumer.root, spec.skill);
  const tier = checkChildTier(dispatch, { path: dispatch.child_transcript_path, entries: readTranscript(dispatch.child_transcript_path) }, expected);
  if (!tier.pass) fail(spec.label + ': checkChildTier failed: ' + tier.failure + ' (transcript ' + dispatch.child_transcript_path + ')');
  return {
    status: 'resolved',
    report,
    session: { expected_child: expected, wall_ms: wallMs, total_cost_usd: parsed.total_cost_usd ?? null, model_usage: parsed.modelUsage ?? null, claude_result: claudeResult, record: session },
  };
}

// ---------------------------------------------------------------------------
// Recording
// ---------------------------------------------------------------------------

function requireFile(consumer: string, rel: string, skill: string): void {
  if (!fs.existsSync(path.join(consumer, rel))) fail(rel + ' was not written by the ' + skill + ' session');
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

function baseMeta(consumer: ReplayConsumer, job: Job, spec: StageSpec, session: StageSession, blueprint: string | null): JsonObject {
  return {
    case: jobLabel(job),
    capture_command: jobCommand(job),
    source_revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    workspace: WORKSPACE,
    blueprint,
    phase: spec.phase,
    skill: spec.skill,
    parent_pin: IA_PARENT,
    child_pin: session.expected_child,
    session_id: session.record.session_id,
    model_usage: session.model_usage,
    total_cost_usd: session.total_cost_usd,
    wall_ms: session.wall_ms,
    launch_command: session.record.argv.map((arg: string) => arg.split(consumer.root).join(CONSUMER_TOKEN)),
  };
}

/** The one [project].md the session wrote in the IA folder. */
function iaFile(consumer: string): string {
  const docs = fs.readdirSync(path.join(consumer, IA_REL)).filter((file: string) => file.endsWith('.md') && file !== 'navigation.md');
  if (docs.length !== 1) fail('expected one [project].md under ' + IA_REL + ', found ' + JSON.stringify(docs));
  return docs[0];
}

const copyRun = (consumer: string, rel: string, dest: string): void => {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(consumer, rel), dest);
};

function writeCase(consumer: ReplayConsumer, runDir: string, job: Job & { kind: 'case' }, spec: StageSpec, result: CaptureStageResult, session: StageSession): void {
  const root = consumer.root;
  const logRel = iaLogRel(spec.label);
  // A titles run that halts after the two files still keeps them; its log is kept when written.
  if (job.name !== 'titles') requireFile(root, logRel, IA_SKILL);
  const extra: JsonObject = {};
  if (job.name === 'titles') {
    for (const file of ['competitors.yaml', 'suggestions.yaml']) requireFile(root, IA_REL + '/' + file, IA_SKILL);
    for (const file of ['competitors.yaml', 'suggestions.yaml']) copyRun(root, IA_REL + '/' + file, path.join(runDir, 'run', file));
  } else {
    for (const file of PLAN_FILES.filter((name: string) => name !== 'suggestions.yaml')) requireFile(root, IA_REL + '/' + file, IA_SKILL);
    const doc = iaFile(root);
    copyRun(root, IA_REL + '/' + doc, path.join(runDir, 'run', 'ia.md'));
    for (const file of PLAN_FILES.filter((name: string) => fs.existsSync(path.join(root, IA_REL, name)))) copyRun(root, IA_REL + '/' + file, path.join(runDir, 'run', file));
    extra.ia_file = doc;
    extra.log_rel = logRel;
  }
  if (fs.existsSync(path.join(root, logRel))) copyRun(root, logRel, path.join(runDir, 'run', 'log.md'));
  writeSession(root, path.join(runDir, 'session'), spec, result, session);
  writeJson(path.join(runDir, 'meta.json'), { ...baseMeta(consumer, job, spec, session, CASES[job.name].blueprint), ...extra });
}

function writeAudit(consumer: ReplayConsumer, runDir: string, job: Job & { kind: 'audit' }, spec: StageSpec, result: CaptureStageResult, session: StageSession): void {
  requireFile(consumer.root, QA_REL, AUDIT_SKILL);
  const reports = fs.readdirSync(path.join(consumer.root, QA_REL)).filter((file: string) => file.endsWith('.md'));
  if (reports.length !== 1) fail('expected one QA report under ' + QA_REL + ', found ' + JSON.stringify(reports));
  copyRun(consumer.root, QA_REL + '/' + reports[0], path.join(runDir, 'report.md'));
  writeSession(consumer.root, path.join(runDir, 'session'), spec, result, session);
  writeJson(path.join(runDir, 'meta.json'), { ...baseMeta(consumer, job, spec, session, null), audited: 'ia/buffalo/run/', staged_without: job.name === 'refuse' ? ['page-plan.yaml'] : [] });
}

const homeRelative = (file: string): string => file.split(os.homedir()).join('~');

function writeKeywordIntent(consumer: ReplayConsumer, runDir: string, job: Job, spec: StageSpec, result: CaptureStageResult, session: StageSession): void {
  const root = consumer.root;
  const logRel = iaLogRel(spec.label);
  for (const file of ['navigation.md', 'page-plan.yaml']) requireFile(root, IA_REL + '/' + file, IA_SKILL);
  requireFile(root, logRel, IA_SKILL);
  const doc = iaFile(root);
  copyRun(root, IA_REL + '/' + doc, path.join(runDir, 'output', 'ia.md'));
  for (const file of ['navigation.md', 'page-plan.yaml']) copyRun(root, IA_REL + '/' + file, path.join(runDir, 'output', file));
  copyRun(root, logRel, path.join(runDir, 'output', 'log.md'));
  const dispatch = session.record.dispatches[0];
  record(root, dispatch.child_transcript_path, path.join(runDir, 'transcript-child.jsonl'));
  record(root, path.join(root, spec.handoffRel), path.join(runDir, 'handoff.json'));
  writeJson(path.join(runDir, 'result.json'), JSON.parse(session.claude_result.split(root).join(CONSUMER_TOKEN)));
  const pretool = JSON.parse(fs.readFileSync(path.join(root, '.temp', 'hook-capture', 'pretool-' + dispatch.tool_use_id + '.json'), 'utf8')) as { transcript_path: string };
  writeJson(path.join(runDir, 'meta.json'), {
    ...baseMeta(consumer, job, spec, session, CASES.ecommerce.blueprint),
    framework_revision: consumer.revision,
    transcript_path: { parent: homeRelative(pretool.transcript_path), child: homeRelative(dispatch.child_transcript_path) },
    deliverable_paths: { 'output/ia.md': abs(IA_REL + '/' + doc), 'output/navigation.md': abs(IA_REL + '/navigation.md'), 'output/page-plan.yaml': abs(IA_REL + '/page-plan.yaml'), 'output/log.md': abs(logRel) },
  });
}

async function capture(consumer: ReplayConsumer, runDir: string, job: Job, deps: CaptureStageDeps): Promise<void> {
  for (const rel of STRIP_RELS) fs.rmSync(path.join(consumer.root, rel), { recursive: true, force: true });
  fs.rmSync(runDir, { recursive: true, force: true });
  const iaCase: IaCase = job.kind === 'case' ? job.name : 'ecommerce';
  const spec = job.kind === 'audit' ? auditSpec(job.name) : iaSpec(iaCase, jobLabel(job));
  const target: CaptureTarget = { workspace: WORKSPACE, blueprint: CASES[iaCase].blueprint, parent: IA_PARENT };
  // The resolver refuses an overlay output_path missing on disk; the audit reads the staged IA folder.
  fs.mkdirSync(path.join(consumer.root, IA_REL), { recursive: true });
  const result = job.kind === 'audit' ? await directStage(consumer, spec, deps) : await captureStage(consumer, target, spec, deps);
  if (result.status === 'stopped') {
    writeJson(path.join(runDir, 'session', 'draft-report.json'), result.report);
    const unresolved = [...result.report.missing_fields, ...result.report.ambiguous_fields].map((f) => f.key);
    fail(spec.label + ': draft ' + result.report.status + ' (unresolved: ' + unresolved.join(', ') + '): no session launched');
  }
  const session = result.session ?? fail(spec.label + ': resolved draft without a session record');
  if (job.kind === 'case') writeCase(consumer, runDir, job, spec, result, session);
  else if (job.kind === 'audit') writeAudit(consumer, runDir, job, spec, result, session);
  else writeKeywordIntent(consumer, runDir, job, spec, result, session);
}

const destOf = (job: Job): string => (job.kind === 'keyword-intent' ? KEYWORD_INTENT : path.join(FIXTURE, job.kind === 'audit' ? 'audit' : 'ia', job.name));

/** Records one job; `deps` lets a no-launch check stub the session. Returns the exit status. */
export async function runJob(job: Job, evidenceRoot: string, deps: CaptureStageDeps = {}): Promise<number> {
  log('evidence root: ' + evidenceRoot);
  const label = jobLabel(job);
  const evidenceDir = path.join(evidenceRoot, 'ia-' + label);
  const runDir = path.join(evidenceRoot, label);
  let status = 0;
  try {
    const consumer = await createReplayConsumer(evidenceDir);
    mergeAvailableModels(consumer.root);
    applySessionEnv(consumer);
    await capture(consumer, runDir, job, deps);
    const dest = destOf(job);
    // keyword-intent keeps its README; every recorded file is replaced and catalog.md goes.
    if (job.kind === 'keyword-intent') {
      for (const file of fs.readdirSync(dest).filter((name: string) => name !== 'README.md')) fs.rmSync(path.join(dest, file), { recursive: true, force: true });
    } else fs.rmSync(dest, { recursive: true, force: true });
    // Copy rather than rename: the evidence root may sit on another device.
    fs.cpSync(runDir, dest, { recursive: true });
    fs.rmSync(runDir, { recursive: true, force: true });
    log('recorded ' + path.relative(ROOT, dest));
  } catch (error) {
    console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    const partial = path.join(evidenceDir, 'consumer', WS_REL);
    if (fs.existsSync(partial)) fs.cpSync(partial, path.join(runDir, 'partial-workspace'), { recursive: true });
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
  'usage: capture-ia.ts --case buffalo|national|ecommerce|titles | --audit accept|refuse | --keyword-intent [--evidence-root <dir>]\n' +
  '  --case       records ia-spine/ia/<case>/{run/, session/, meta.json} from one real arch-create-ia run\n' +
  '  --audit      records ia-spine/audit/<x>/{report.md, session/, meta.json} from one test-audit-deliverable run on ia/buffalo/ (record buffalo first)\n' +
  '  --keyword-intent  re-records fixtures/keyword-intent/ from one arch-create-ia run on the e-commerce inputs';

function parseJob(args: readonly string[]): Job {
  const name = argValue(args, '--case');
  const audit = argValue(args, '--audit');
  const given = [name !== null, audit !== null, args.includes('--keyword-intent')].filter(Boolean).length;
  if (given !== 1) fail('give exactly one of --case, --audit, --keyword-intent\n' + USAGE);
  if (name !== null) return Object.hasOwn(CASES, name) ? { kind: 'case', name: name as IaCase } : fail('--case must be one of ' + Object.keys(CASES).join('|') + ': ' + name);
  if (audit !== null) return audit === 'accept' || audit === 'refuse' ? { kind: 'audit', name: audit } : fail('--audit must be accept|refuse: ' + audit);
  return { kind: 'keyword-intent' };
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(USAGE);
    return 0;
  }
  const job = parseJob(args);
  const evidenceRoot = path.resolve(argValue(args, '--evidence-root') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'ia-spine-ia-')));
  return runJob(job, evidenceRoot);
}

if (import.meta.main) process.exit(await main());
