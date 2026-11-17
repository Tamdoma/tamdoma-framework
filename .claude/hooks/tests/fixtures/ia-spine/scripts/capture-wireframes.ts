#!/usr/bin/env bun
/**
 * Wireframe recording driver (wireframe-skill-revamp, U5).
 *
 * Records one real arch-create-wireframe run per case into fixtures/ia-spine/wireframes/<case>/,
 * the layout 'stage 6: wireframes' in ia-spine.test.ts replays:
 *
 *   run/deliverables/architecture/evidence/<case>/     route-facts.yaml, units/, cards/, topic-map.yaml, counts.yaml
 *   run/deliverables/architecture/wireframes/<case>/   _section-source-map/, wireframes/
 *   meta.json   {case, steps: [{step, exit, stdout}], sessions, capture command, revision, pins, cost}
 *   log.md      every session's execution log, in run order
 *   session/    per session: child transcript, hook captures, handoff, claude result
 *
 * Every case: wireframing-prep (captureStage, route prep), the prep gate, batch-lane create, one
 * arch-template-build-batch slot session per handoff, batch-lane sync (step wireframing),
 * wireframing-finalize (captureStage, route finalize), then the traceability gate (step finalize).
 *
 * buffalo also keeps inputs/ (scope.yaml, scope-first.yaml, gbp-profiles.yaml) and first/ (the
 * deliverables when the first finalize closed). It starts from inputs/scope-first.yaml with
 * inputs/gbp-profiles.yaml over facts/gbp-profiles.yaml. The prep gate must print THIN_READ
 * /bed-bugs (step prep-gate, exit 1); the THIN_READ problems are answered good enough
 * (step accept-thin) and the prep attempt is rechecked (step prep-close). After the first finalize,
 * inputs/scope.yaml becomes the page plan, the evidence scripts and plan-units.ts rerun, the new
 * read units join through batch-lane.ts reconcile --add (step reconcile-add), are dispatched and
 * synced with --units (step sync-units), and wireframing-finalize reruns (step finalize-rerun).
 * national and ecommerce stage the committed evidence/<case>/scope.yaml as the page plan.
 *
 * Gates are run by the skill inside its session (run-verification-gates.ts --handoff). After the
 * session the dispatch record is claimed, so the driver's gate steps run the gate scripts with the
 * gates-file arguments and record their own stdout.
 *
 * The consumer archives committed HEAD, so the worktree must be clean. The stage 5 evidence
 * recording is staged at the evidence deliverable so content-parsing reuses its saved responses;
 * DataForSEO credentials are dummies, so a missing response fails instead of spending.
 * The parent session runs claude-opus-5-5 at effort medium (as capture-ia.ts); children run their pins.
 *
 * Usage:
 *   capture-wireframes.ts --case buffalo|national|ecommerce
 *     [--evidence-root <dir>]   default: a fresh mkdtemp under os.tmpdir()
 *     [--help]                  print usage
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as yaml from 'js-yaml';
import {
  abs,
  applySessionEnv,
  argValue,
  captureStage,
  cleanup,
  CONSUMER_TOKEN,
  copyReplacing,
  fail,
  log,
  mergeAvailableModels,
  record,
  runSession,
  spawnBun,
  today,
  writeJson,
  writeText,
  type CaptureTarget,
  type JsonObject,
  type Pin,
  type StagedArtifact,
  type StageSpec,
} from '../../client-voice-spine/scripts/capture-shared';
import { handoffFilesFrom } from '../../client-voice-spine/scripts/capture-website';
import { createReplayConsumer, slotGroupMembers, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import type { SessionRecord } from '../../../../../workflow/scripts/lib/session-trace';
import type { ResolverReport } from '../../../../../hooks/types/contracts';

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const FIXTURE: string = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'ia-spine');
const SCRIPT_REL = '.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts';

type CaseName = 'buffalo' | 'national' | 'ecommerce';

interface CaseInputs {
  blueprint: string;
  business: string;
  businessType: string;
  scope: 'LOCAL' | 'NATIONAL' | 'ECOMMERCE';
  plan: string;
}

const WF_INPUTS: string = path.join(FIXTURE, 'wireframes', 'buffalo', 'inputs');
const CASES: Record<CaseName, CaseInputs> = {
  buffalo: { blueprint: 'local-business-website', business: path.join(FIXTURE, 'buffalo', 'business'), businessType: 'PLB', scope: 'LOCAL', plan: path.join(WF_INPUTS, 'scope-first.yaml') },
  national: { blueprint: 'national-brand-website', business: path.join(FIXTURE, 'national', 'business'), businessType: 'B2B', scope: 'NATIONAL', plan: path.join(FIXTURE, 'evidence', 'national', 'scope.yaml') },
  ecommerce: { blueprint: 'ecommerce-website', business: path.join(FIXTURE, 'ecommerce', 'business'), businessType: 'ECOMMERCE', scope: 'ECOMMERCE', plan: path.join(FIXTURE, 'evidence', 'ecommerce', 'scope.yaml') },
};

const WORKSPACE = 'website';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const SKILL = 'arch-create-wireframe';
const BATCH_SKILL = 'arch-template-build-batch';
const BATCH_PHASE = 'wireframing';
const BUSINESS_REL = '.spec/shared/business';
const IA_REL = WS_REL + '/deliverables/architecture/ia';
const PLAN_REL = IA_REL + '/page-plan.yaml';
const COMPETITION_REL = WS_REL + '/deliverables/architecture/competition';
const DELIVERABLES_REL = WS_REL + '/deliverables';
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const BATCH_LANE = '.claude/skills/_shared/scripts/batch-lane.ts';
const WF_SCRIPTS = '.claude/skills/arch-create-wireframe/scripts/';
const OBJECTIVE_REL = '.temp/wireframe-inputs/card-objective.md';
const READ_FILES: readonly string[] = ['reads-plan.yaml', 'reads', 'report.yaml'];
const IA_FILES: readonly string[] = ['navigation.md', 'competitors.yaml'];
// [ia-c6] pattern: the parent runs Opus at medium, as capture-ia.ts.
const WF_PARENT: Pin = { model: 'claude-opus-5-5', effort: 'medium' };
// [we-c3]: dummy credentials, so a content-parsing task with no saved response fails instead of spending.
const DUMMY_CREDENTIALS: Record<string, string> = { DATAFORSEO_LOGIN: 'replay', DATAFORSEO_PASSWORD: 'replay' };

// The consumer never holds the recordings or the test replaying them (lesson 206).
const STRIP_RELS: readonly string[] = ['.claude/hooks/tests/fixtures/ia-spine', '.claude/hooks/tests/ia-spine.test.ts'];

const evidenceRel = (name: CaseName): string => DELIVERABLES_REL + '/architecture/evidence/' + name;
const wireframesRel = (name: CaseName): string => DELIVERABLES_REL + '/architecture/wireframes/' + name;
const specsRel = (name: CaseName): string => WS_REL + '/context/architecture/' + name + '/unit-specs';
const RUN_DATE: string = today();
const logRel = (skill: string, label: string): string => WS_REL + '/logs/architecture/' + skill + '/' + RUN_DATE + '-' + label + '.md';

interface Step {
  step: string;
  exit: number;
  stdout: string;
}

interface Recorded {
  label: string;
  skill: string;
  phase: string;
  handoff_rel: string;
  child_pin: Pin;
  wall_ms: number;
  total_cost_usd: number | null;
  model_usage: JsonObject | null;
  claude_result: string;
  record: SessionRecord;
  draft_report: ResolverReport | null;
}

interface Run {
  consumer: ReplayConsumer;
  name: CaseName;
  runDir: string;
  target: CaptureTarget;
  steps: Step[];
  sessions: Recorded[];
}

// ---------------------------------------------------------------------------
// Steps and sessions
// ---------------------------------------------------------------------------

/** Runs one bun step and records it; an exit outside `expected` writes its output to the run dir and fails. */
function step(run: Run, name: string, argv: string[], expected: readonly number[]): Step {
  const result = spawnBun(run.consumer, argv);
  const done: Step = { step: name, exit: result.status, stdout: result.stdout };
  run.steps.push(done);
  log(name + ' exited ' + result.status + ': ' + result.stdout.trim());
  if (!expected.includes(result.status)) {
    writeText(path.join(run.runDir, 'failed-' + name + '.txt'), 'argv: ' + argv.join(' ') + '\nexit: ' + result.status + '\n--- stdout\n' + result.stdout + '\n--- stderr\n' + result.stderr);
    fail(name + ' exited ' + result.status + ' (expected ' + expected.join('|') + '): ' + result.stdout + result.stderr);
  }
  return done;
}

function handoffInputs(name: CaseName): Record<string, string> {
  return {
    ia_path: abs(IA_REL) + '/' + iaFileOf(name),
    navigation_path: abs(IA_REL) + '/navigation.md',
    business_type: CASES[name].businessType,
    business_scope: CASES[name].scope,
    output_path: abs(wireframesRel(name)) + '/',
    page_plan_path: abs(PLAN_REL),
    evidence_path: abs(evidenceRel(name)) + '/',
    business_data_path: abs(BUSINESS_REL) + '/',
    competition_report_path: abs(COMPETITION_REL) + '/report.yaml',
    competitor_marks_path: abs(IA_REL) + '/competitors.yaml',
  };
}

const iaRun = (name: CaseName): string => path.join(FIXTURE, 'ia', name, 'run');
// The recorded IA run keeps the session's [project].md as run/ia.md; the skill input keeps its name.
const iaFileOf = (name: CaseName): string => (JSON.parse(fs.readFileSync(path.join(FIXTURE, 'ia', name, 'meta.json'), 'utf8')) as { ia_file: string }).ia_file;

function prepArtifacts(name: CaseName): StagedArtifact[] {
  const ia = iaRun(name);
  return [
    { from: CASES[name].business, to: BUSINESS_REL },
    ...(name === 'buffalo' ? [{ from: path.join(WF_INPUTS, 'gbp-profiles.yaml'), to: BUSINESS_REL + '/facts/gbp-profiles.yaml' }] : []),
    { from: path.join(ia, 'ia.md'), to: IA_REL + '/' + iaFileOf(name) },
    ...IA_FILES.map((file: string): StagedArtifact => ({ from: path.join(ia, file), to: IA_REL + '/' + file })),
    { from: CASES[name].plan, to: PLAN_REL },
    ...READ_FILES.map((file: string): StagedArtifact => ({ from: path.join(FIXTURE, 'reads', name, 'run', file), to: COMPETITION_REL + '/' + file })),
    { from: path.join(FIXTURE, 'evidence', name), to: evidenceRel(name) },
  ];
}

function stageSpec(name: CaseName, label: string, phase: string, objective: string, artifacts: StagedArtifact[]): StageSpec {
  return {
    label,
    skill: SKILL,
    phase,
    project: name,
    handoffRel: HANDOFF_DIR_REL + '/' + label + '.json',
    operatorValues: {
      objective,
      inputs: handoffInputs(name),
      outputs: { deliverable_dir: abs(wireframesRel(name)) + '/', log_path: abs(logRel(SKILL, name + '-' + label)) },
    },
    stageArtifacts: artifacts,
  };
}

async function stage(run: Run, spec: StageSpec): Promise<void> {
  const result = await captureStage(run.consumer, run.target, spec);
  if (result.status === 'stopped') {
    writeJson(path.join(run.runDir, 'session', spec.label + '-draft-report.json'), result.report);
    const unresolved = [...result.report.missing_fields, ...result.report.ambiguous_fields].map((f) => f.key);
    fail(spec.label + ': draft ' + result.report.status + ' (unresolved: ' + unresolved.join(', ') + '): no session launched');
  }
  const session = result.session ?? fail(spec.label + ': resolved draft without a session record');
  run.sessions.push({
    label: spec.label,
    skill: spec.skill,
    phase: spec.phase,
    handoff_rel: spec.handoffRel,
    child_pin: session.expected_child,
    wall_ms: session.wall_ms,
    total_cost_usd: session.total_cost_usd,
    model_usage: session.model_usage,
    claude_result: session.claude_result,
    record: session.record,
    draft_report: result.report,
  });
}

// runSlots (capture-website.ts) dispatches on meta-batch-slot-6+, the sonnet group; arch-template-build-batch
// is pinned opus/medium, so the slot-worker-pin-mismatch guard would refuse it. The slots come from the
// pool group matching the worker pin instead.
async function dispatchSlots(run: Run, label: string, handoffRels: string[]): Promise<void> {
  const slots = slotGroupMembers(run.consumer.root, BATCH_SKILL);
  for (const [index, handoffRel] of handoffRels.entries()) {
    const outcome = await runSession(run.consumer, run.target, {
      label: label + '-' + String(index + 1),
      skill: slots[index % slots.length],
      pinSkill: BATCH_SKILL,
      phase: BATCH_PHASE,
      handoffRel,
      handoff: null,
    });
    run.sessions.push({
      label: outcome.label,
      skill: outcome.skill,
      phase: BATCH_PHASE,
      handoff_rel: outcome.handoff_rel,
      child_pin: outcome.expected_child,
      wall_ms: outcome.wall_ms,
      total_cost_usd: outcome.total_cost_usd,
      model_usage: outcome.model_usage,
      claude_result: outcome.claude_result,
      record: outcome.record,
      draft_report: null,
    });
  }
}

// ---------------------------------------------------------------------------
// Phases
// ---------------------------------------------------------------------------

const gateArgs = (name: CaseName): string[] => ['--evidence', evidenceRel(name), '--business', BUSINESS_REL, '--wireframes', wireframesRel(name)];
const manifestRel = (name: CaseName): string => specsRel(name) + '/manifest.yaml';
const assignmentsRel = (name: CaseName): string => specsRel(name) + '/_batch-assignments.yaml';
const batchArgs = (name: CaseName, round: string): string[] => [
  abs(manifestRel(name)),
  abs(assignmentsRel(name)),
  abs(HANDOFF_DIR_REL),
  'wireframe-cards',
  round,
  abs(OBJECTIVE_REL),
  abs(WS_REL + '/logs/architecture/' + BATCH_SKILL),
  BATCH_PHASE,
  BATCH_SKILL,
];

async function prep(run: Run): Promise<void> {
  const name = run.name;
  await stage(
    run,
    stageSpec(name, 'prep', 'wireframing-prep', 'Prepare the wireframes of this website: build the evidence, write route facts, one unit input per usable read, the unit manifest and batch assignments, and run the prep gate. Write the execution log at log_path.', prepArtifacts(name)),
  );
  const gate = step(run, 'prep-gate', [WF_SCRIPTS + 'check-prep.ts', ...gateArgs(name)], [name === 'buffalo' ? 1 : 0]);
  if (name !== 'buffalo') return;
  if (!gate.stdout.includes('THIN_READ /bed-bugs')) fail('prep-gate printed no THIN_READ /bed-bugs line: ' + gate.stdout);
  acceptThin(run);
}

interface TriageEntry {
  problem_id: string;
  kind: string;
  location: string;
  obligation: string;
  phase: string;
  evidence: string;
  acceptable: boolean;
  gate_attempt?: { session: string; window_key: string; opened_at: number };
}

const ACCEPTANCE = '.claude/workflow/scripts/record-residue-acceptance.ts';
const CLOSED = /^(completed|verified;)/;

function triageReport(run: Run): { stdout: string; problems: TriageEntry[] } {
  const printed = spawnBun(run.consumer, [ACCEPTANCE, '--print-report']);
  if (printed.status !== 0) fail('record-residue-acceptance --print-report exited ' + printed.status + ': ' + printed.stdout + printed.stderr);
  return { stdout: printed.stdout, problems: JSON.parse(printed.stdout) as TriageEntry[] };
}

// THIN_READ problems are leftover (the prep log's residue) or checker (the gate run) problems. The model words the log
// line, so only the script code followed by a route is matched; a checker problem may carry it in its gate evidence.
const THIN_READ = /\bTHIN_READ \//;
const thinProblems = (problems: TriageEntry[]): TriageEntry[] =>
  problems.filter((problem) => problem.acceptable && problem.phase === 'wireframing-prep' && (THIN_READ.test(problem.obligation) || THIN_READ.test(problem.evidence)));

/** Answers `thin` good enough from `report` as step `name`; fails unless every answer is recorded. */
function acceptGoodEnough(run: Run, name: string, report: string, thin: TriageEntry[]): string[] {
  const root = run.consumer.root;
  const reportRel = '.temp/wireframe-inputs/' + name + '-report.json';
  const answersRel = '.temp/wireframe-inputs/' + name + '-answers.txt';
  writeText(path.join(root, reportRel), report);
  writeText(path.join(root, answersRel), thin.map((problem) => problem.problem_id + ': good enough').join('\n') + '\n');
  const accepted = step(run, name, [ACCEPTANCE, '--report', reportRel, '--answers', answersRel], [0]);
  const { recorded } = JSON.parse(accepted.stdout) as { recorded: string[] };
  if (recorded.length !== thin.length) fail(name + ' recorded ' + recorded.length + ' of ' + thin.length + ' problems: ' + accepted.stdout);
  return thin.map((problem) => problem.problem_id);
}

/**
 * Answers the THIN_READ prep-evidence problems good enough, then closes the prep attempt. The residue log skipped the
 * in-session gate, so the first recheck runs it (step prep-gate-run) and its THIN_READ findings are new checker problems;
 * those are answered (step accept-thin-gate) and the same recheck closes the attempt (step prep-close).
 */
function acceptThin(run: Run): void {
  const first = triageReport(run);
  const thin = thinProblems(first.problems);
  if (thin.length === 0) fail('no THIN_READ prep-evidence problem in the triage report: ' + first.stdout);
  const unrun = first.problems.find((problem) => problem.kind === 'unknown' && problem.gate_attempt !== undefined && problem.location === 'unknown:' + SKILL + ':prep-evidence:wireframing-prep');
  const attempt = unrun?.gate_attempt ?? fail('no unrun prep-evidence problem with a gate_attempt in the triage report: ' + first.stdout);
  const recheck = ['.claude/hooks/scripts/recheck-completion.ts', '--step', 'wireframing-prep', '--session', attempt.session, '--window', attempt.window_key, '--opened_at', String(attempt.opened_at)];
  const acceptedFirst = acceptGoodEnough(run, 'accept-thin', first.stdout, thin);
  // recheck-completion exits 0 on `completed` and 1 on `verified; phase still waits on` (both close) or `unresolved`.
  const gateRun = step(run, 'prep-gate-run', recheck, [0, 1]);
  if (CLOSED.test(gateRun.stdout.trim())) return;
  const second = triageReport(run);
  const fresh = thinProblems(second.problems).filter((problem) => !acceptedFirst.includes(problem.problem_id));
  if (fresh.length === 0) fail('prep-gate-run left the attempt open with no new THIN_READ problem: recheck: ' + gateRun.stdout + '\nreport: ' + second.stdout);
  acceptGoodEnough(run, 'accept-thin-gate', second.stdout, fresh);
  const close = step(run, 'prep-close', recheck, [0, 1]);
  if (!CLOSED.test(close.stdout.trim())) fail('prep-close did not close the prep attempt: ' + close.stdout);
}

async function cards(run: Run): Promise<void> {
  const name = run.name;
  const root = run.consumer.root;
  for (const rel of [manifestRel(name), assignmentsRel(name)]) if (!fs.existsSync(path.join(root, rel))) fail('prep did not write ' + rel);
  writeText(path.join(root, OBJECTIVE_REL), 'Write one topic card per read unit from its unit input, per patterns/topic-card.\n');
  const create = step(run, 'batch-create', [BATCH_LANE, 'create', ...batchArgs(name, '1')], [0]);
  await dispatchSlots(run, 'cards', handoffFilesFrom({ label: 'batch-create', argv: [], stdout: create.stdout }, root));
  step(run, 'wireframing', [BATCH_LANE, 'sync', abs(manifestRel(name))], [0]);
}

async function finalize(run: Run, label: 'finalize' | 'finalize-rerun'): Promise<void> {
  const name = run.name;
  await stage(
    run,
    stageSpec(name, label, 'wireframing-finalize', 'Finalize the wireframes of this website from the topic cards: write one sidecar per stem, assemble the stem lists and briefs, and run the traceability gate. Write the execution log at log_path.', []),
  );
  step(run, label, [WF_SCRIPTS + 'verify-section-traceability.ts', ...gateArgs(name)], [0]);
}

interface ManifestUnit {
  unit_id: string;
}

const manifestIds = (file: string): string[] => (yaml.load(fs.readFileSync(file, 'utf8')) as { units: ManifestUnit[] }).units.map((unit: ManifestUnit) => unit.unit_id);

/** Buffalo round 2: the withheld pages join after the first finalize closed. */
async function addWithheld(run: Run): Promise<void> {
  const name = run.name;
  const root = run.consumer.root;
  const ev = evidenceRel(name);
  const deliverables = DELIVERABLES_REL;
  copyReplacing(path.join(WF_INPUTS, 'scope.yaml'), path.join(root, PLAN_REL), CONSUMER_TOKEN, root);
  const settings = yaml.load(fs.readFileSync(path.join(root, '.claude/skills/arch-research-keywords/data/settings.yaml'), 'utf8')) as { max_cost_usd_per_call: { value: number } };
  step(run, 'build-parse-list', [WF_SCRIPTS + 'build-parse-list.ts', '--plan', PLAN_REL, '--competition', COMPETITION_REL, '--marks', IA_REL + '/competitors.yaml', '--deliverables', deliverables, '--project', name], [0]);
  step(run, 'content-parsing', ['run', 'integration', 'dataforseo', 'content-parsing', '--input', ev + '/content-parsing-tasks.json', '--out', ev, '--max-cost', String(settings.max_cost_usd_per_call.value)], [0]);
  step(run, 'build-digests', [WF_SCRIPTS + 'build-digests.ts', '--deliverables', deliverables, '--project', name], [0]);
  step(run, 'check-evidence', [WF_SCRIPTS + 'check-evidence.ts', '--deliverables', deliverables, '--project', name], [0]);
  // plan-units rewrites route facts and units/; its manifest goes to a scratch dir so the live inventory stays.
  const scratch = '.temp/wireframe-rerun/unit-specs';
  step(run, 'plan-units', [WF_SCRIPTS + 'plan-units.ts', '--plan', PLAN_REL, '--ia', IA_REL + '/' + iaFileOf(name), '--competition', COMPETITION_REL, '--business', BUSINESS_REL, '--deliverables', deliverables, '--project', name, '--specs', scratch], [0]);
  const live = manifestIds(path.join(root, manifestRel(name)));
  const added = manifestIds(path.join(root, scratch, 'manifest.yaml')).filter((id: string) => !live.includes(id));
  if (added.length === 0) fail('plan-units on inputs/scope.yaml added no read unit');
  // reconcile --add reads unit_id, unit_type and output_relpath from each spec and makes the spec its row's spec_path,
  // so each add spec is the unit input plus those keys.
  const specs = added.map((id: string): string => {
    const rel = specsRel(name) + '/added/' + id + '.yaml';
    const unit = yaml.load(fs.readFileSync(path.join(root, ev, 'units', id + '.yaml'), 'utf8')) as JsonObject;
    writeText(path.join(root, rel), yaml.dump({ ...unit, unit_id: id, unit_type: 'read-card', output_relpath: 'cards/' + id + '.yaml' }, { lineWidth: -1, noRefs: true }));
    return abs(rel);
  });
  step(run, 'reconcile-add', [BATCH_LANE, 'reconcile', abs(manifestRel(name)), abs(assignmentsRel(name)), '--skill', BATCH_SKILL, '--add', specs.join(',')], [0]);
  const emitted = step(run, 'batch-rewrite', [BATCH_LANE, 'rewrite', ...batchArgs(name, '2'), '--units', added.join(',')], [0]);
  await dispatchSlots(run, 'cards-added', handoffFilesFrom({ label: 'batch-rewrite', argv: [], stdout: emitted.stdout }, root));
  step(run, 'sync-units', [BATCH_LANE, 'sync', abs(manifestRel(name)), '--units', added.join(',')], [0]);
}

// ---------------------------------------------------------------------------
// Recording
// ---------------------------------------------------------------------------

function copyDeliverables(run: Run, dest: string): void {
  for (const rel of [evidenceRel(run.name), wireframesRel(run.name)]) {
    const src = path.join(run.consumer.root, rel);
    if (!fs.existsSync(src)) fail(rel + ' was not written');
    fs.cpSync(src, path.join(dest, path.relative(WS_REL, rel)), { recursive: true });
  }
}

function writeSession(run: Run, index: number, session: Recorded): void {
  const root = run.consumer.root;
  const dir = path.join(run.runDir, 'session', String(index + 1).padStart(2, '0') + '-' + session.label);
  const dispatch = session.record.dispatches[0];
  record(root, dispatch.child_transcript_path, path.join(dir, 'transcript-child.jsonl'));
  const captureDir = path.join(root, '.temp', 'hook-capture');
  for (const name of ['pretool-' + dispatch.tool_use_id + '.json', 'posttool-' + dispatch.tool_use_id + '.json', 'subagentstop-' + dispatch.agent_id + '.json']) {
    if (fs.existsSync(path.join(captureDir, name))) record(root, path.join(captureDir, name), path.join(dir, 'captures', name));
  }
  record(root, path.join(root, session.handoff_rel), path.join(dir, 'handoff.json'));
  if (session.draft_report !== null) writeJson(path.join(dir, 'draft-report.json'), session.draft_report);
  writeJson(path.join(dir, 'claude-result.json'), JSON.parse(session.claude_result.split(root).join(CONSUMER_TOKEN)));
  const relativized = JSON.parse(JSON.stringify(session.record).split(root).join(CONSUMER_TOKEN)) as SessionRecord;
  relativized.dispatches[0].child_transcript_path = 'transcript-child.jsonl';
  writeJson(path.join(dir, 'session.json'), relativized);
}

/** Every session's execution log, in run order; slot logs come from their handoffs. */
function writeLog(run: Run): void {
  const root = run.consumer.root;
  const parts = run.sessions.map((session: Recorded): string => {
    const handoff = JSON.parse(fs.readFileSync(path.join(root, session.handoff_rel), 'utf8')) as { outputs: { log_path: string } };
    const rel = handoff.outputs.log_path.replace(/^\//, '');
    if (!fs.existsSync(path.join(root, rel))) fail(session.label + ': log ' + rel + ' was not written');
    return '<!-- ' + session.label + ': ' + rel + ' -->\n' + fs.readFileSync(path.join(root, rel), 'utf8');
  });
  writeText(path.join(run.runDir, 'log.md'), parts.join('\n'));
}

function writeRecording(run: Run): void {
  copyDeliverables(run, path.join(run.runDir, 'run'));
  run.sessions.forEach((session: Recorded, index: number) => writeSession(run, index, session));
  writeLog(run);
  const sum = (values: (number | null)[]): number => values.reduce((total: number, value: number | null) => total + (value ?? 0), 0);
  writeJson(path.join(run.runDir, 'meta.json'), {
    case: run.name,
    steps: run.steps,
    capture_command: 'bun ' + SCRIPT_REL + ' --case ' + run.name,
    source_revision: run.consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    workspace: WORKSPACE,
    blueprint: run.target.blueprint,
    skill: SKILL,
    parent_pin: WF_PARENT,
    total_cost_usd: sum(run.sessions.map((session: Recorded) => session.total_cost_usd)),
    wall_ms: sum(run.sessions.map((session: Recorded) => session.wall_ms)),
    sessions: run.sessions.map((session: Recorded) => ({
      label: session.label,
      skill: session.skill,
      phase: session.phase,
      child_pin: session.child_pin,
      session_id: session.record.session_id,
      model_usage: session.model_usage,
      total_cost_usd: session.total_cost_usd,
      wall_ms: session.wall_ms,
      launch_command: session.record.argv.map((arg: string) => arg.split(run.consumer.root).join(CONSUMER_TOKEN)),
    })),
  });
}

async function capture(run: Run): Promise<void> {
  const root = run.consumer.root;
  for (const rel of STRIP_RELS) fs.rmSync(path.join(root, rel), { recursive: true, force: true });
  // The resolver refuses an overlay output_path missing on disk.
  for (const rel of [wireframesRel(run.name), evidenceRel(run.name)]) fs.mkdirSync(path.join(root, rel), { recursive: true });
  if (run.name === 'buffalo') fs.cpSync(WF_INPUTS, path.join(run.runDir, 'inputs'), { recursive: true });
  await prep(run);
  await cards(run);
  await finalize(run, 'finalize');
  if (run.name !== 'buffalo') return;
  copyDeliverables(run, path.join(run.runDir, 'first'));
  await addWithheld(run);
  await finalize(run, 'finalize-rerun');
}

/** Records one case. Returns the exit status. */
export async function runCase(name: CaseName, evidenceRoot: string): Promise<number> {
  log('evidence root: ' + evidenceRoot);
  const evidenceDir = path.join(evidenceRoot, 'wireframes-' + name);
  const runDir = path.join(evidenceRoot, name);
  const dest = path.join(FIXTURE, 'wireframes', name);
  let status = 0;
  try {
    const consumer = await createReplayConsumer(evidenceDir, { env: { ...process.env, ...DUMMY_CREDENTIALS } });
    mergeAvailableModels(consumer.root);
    applySessionEnv(consumer);
    fs.rmSync(runDir, { recursive: true, force: true });
    fs.mkdirSync(runDir, { recursive: true });
    const run: Run = { consumer, name, runDir, target: { workspace: WORKSPACE, blueprint: CASES[name].blueprint, parent: WF_PARENT }, steps: [], sessions: [] };
    try {
      await capture(run);
    } finally {
      writeJson(path.join(runDir, 'steps.json'), run.steps);
    }
    writeRecording(run);
    fs.rmSync(path.join(runDir, 'steps.json'));
    fs.rmSync(dest, { recursive: true, force: true });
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
  'usage: capture-wireframes.ts --case buffalo|national|ecommerce [--evidence-root <dir>]\n' +
  '  records ia-spine/wireframes/<case>/{run/, meta.json, log.md, session/} from one real arch-create-wireframe run\n' +
  '  (wireframing-prep, wireframing batch slots, wireframing-finalize); buffalo also records inputs/ and first/\n' +
  '  and adds the withheld cockroach pages after the first finalize';

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(USAGE);
    return 0;
  }
  const name = argValue(args, '--case') ?? fail('--case is required\n' + USAGE);
  if (!Object.hasOwn(CASES, name)) fail('--case must be one of ' + Object.keys(CASES).join('|') + ': ' + name);
  const evidenceRoot = path.resolve(argValue(args, '--evidence-root') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'ia-spine-wireframes-')));
  return runCase(name as CaseName, evidenceRoot);
}

if (import.meta.main) process.exit(await main());
