#!/usr/bin/env bun
/**
 * Landing composition recording driver (landing-composition leaf, U7).
 *
 * Records one real three-stage landing composition walk into
 * recordings/landing/ so the 'landing recording' describe in
 * composition-spine.test.ts replays it:
 *
 *   prep      composition-maps-prep     design-create-compositions (captureStage)
 *   compose   composition-maps          design-compose-batch      (batch-lane create + one session)
 *   finalize  composition-maps-finalize design-create-compositions (captureStage)
 *
 * Staged upstream recordings compose the input surface (labelled synthetic in
 * the plan: no recorded walk produced both):
 *   - landing_copy_path  client-voice-spine/landing/happy/artifacts/.../landing-page-copy/month-end-close-review/
 *                        (landing-page.md, the two legal pages, prep/section-sequence.md)
 *   - component_map      declared-surfaces/recordings/components/output/_component-map.json
 *                        (the map sits at the recording output root, not in a
 *                        component-library/ subdir; every entry is needs-creation)
 *   - design_system_path declared-surfaces/recordings/design-system/output/tokens.yaml
 *
 * The compose stage's handoff is authored by batch-lane create, never by the
 * resolver: the prep session writes manifest.yaml + _batch-assignments.yaml,
 * create emits one handoff for the single planned unit, the session builds it,
 * and batch-lane sync derives the unit status. Exactly one handoff and one
 * work.items entry are expected; more means the planner wrote extra units,
 * which is a driver-visible defect and stops the walk.
 *
 * Any draft that is not RESOLVED, a wrong-skill dispatch and a missing
 * plan/manifest/composition/notes artifact stops the run and names the stage.
 * The worktree must be clean and committed: the consumer archives HEAD.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts
 *     [--evidence-root <dir>]   default: a fresh mkdtemp under os.tmpdir()
 *     [--help]                  print usage
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  applySessionEnv,
  argValue,
  captureStage,
  cleanup,
  CONSUMER_TOKEN,
  fail,
  log,
  mergeAvailableModels,
  record,
  runBun,
  runSession,
  writeJson,
  writeSpecRoots,
  writeText,
  writeWorkspaceState,
  type CaptureStageResult,
  type SessionOutcome,
  type StageSpec,
} from '../../client-voice-spine/scripts/capture-shared';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import type { ResolverReport, UserOverlay } from '../../../../../hooks/types/contracts';

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const FIXTURES = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures');
const FIXTURE = path.join(FIXTURES, 'composition-spine');
const REC = path.join(FIXTURE, 'recordings');
const REC_DIR = path.join(REC, 'landing');

const WORKSPACE = 'landing-pages';
const BLUEPRINT = 'advertising-landing-page';
const PROJECT = 'offer-a';
const TARGET = { workspace: WORKSPACE, blueprint: BLUEPRINT, bindings: { offer_slug: PROJECT } } as const;

const COPY_SOURCE = path.join(
  FIXTURES,
  'client-voice-spine', 'landing', 'happy', 'artifacts',
  'workspaces', 'landing-pages', 'deliverables', 'writing', 'landing-page-copy', 'month-end-close-review',
);
const COMPONENT_MAP_SOURCE = path.join(FIXTURES, 'declared-surfaces', 'recordings', 'components', 'output', '_component-map.json');
const TOKENS_SOURCE = path.join(FIXTURES, 'declared-surfaces', 'recordings', 'design-system', 'output', 'tokens.yaml');

const WS_REL = '.spec/workspaces/' + WORKSPACE;
const DELIV = WS_REL + '/deliverables';
const COPY_REL = DELIV + '/writing/landing-page-copy/' + PROJECT;
const MAP_REL = DELIV + '/design/components/' + PROJECT + '/_component-map.json';
const TOKENS_REL = DELIV + '/design/systems/' + PROJECT + '/tokens.yaml';
const OUT_DIR_REL = DELIV + '/design/compositions/' + PROJECT;
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const COMPOSE_LOG_DIR_REL = WS_REL + '/logs/design/design-compose-batch';
const MANIFEST_REL = OUT_DIR_REL + '/manifest.yaml';
const ASSIGNMENTS_REL = OUT_DIR_REL + '/_batch-assignments.yaml';
const PLAN_REL = OUT_DIR_REL + '/_composition-plan.yaml';
const NOTES_REL = OUT_DIR_REL + '/_composition-notes.md';
const VOCAB_REL = OUT_DIR_REL + '/_vocabulary-manifest.json';
const COMPOSE_OBJECTIVE_REL = '.temp/phase-capture/compose-objective.md';
const BATCH_LANE = '.claude/skills/_shared/scripts/batch-lane.ts';

const REQUIRED_NOTES: readonly string[] = [
  'Assignment check passed: YES',
  'All candidate bindings pass: YES',
  'All action checks pass: YES',
];

const COMPOSE_OBJECTIVE = '# Objective\n\nWrite the composition JSON for every unit the batch handoff carries.\n';

const abs = (rel: string): string => '/' + rel;

interface JsonObject {
  [key: string]: unknown;
}

interface ComposeHandoff {
  work?: { items?: { unit_id?: string; output_path?: string }[] };
}

// Operator values for the two resolver-drafted stages. output_path is operator
// territory (the phase's own inputs row on finalize, an overlay value on prep),
// and the two output destinations are the handoff's.
const PREP_OPERATOR_VALUES: UserOverlay = {
  objective:
    'Plan the composition for the ' + PROJECT + ' landing page. Read the landing census under ' +
    'landing_copy_path, plan the base page landing-page on /' + PROJECT + ' as CUSTOM with the two ' +
    'legal pages SECONDARY and zero template types, and write _composition-plan.yaml, manifest.yaml and the ' +
    'published _batch-assignments.yaml under output_path.',
  inputs: { output_path: abs(OUT_DIR_REL) + '/' },
  outputs: {
    deliverable_dir: abs(OUT_DIR_REL) + '/',
    log_path: abs(WS_REL + '/logs/design/design-create-compositions') + '/2026-10-18-landing-compositions-prep.md',
  },
};

const FINALIZE_OPERATOR_VALUES: UserOverlay = {
  objective:
    'Validate the landing composition deliverables under output_path. Run every composition-validator ' +
    'gate over the composed landing page, write the validation report to _composition-notes.md and the ' +
    'vocabulary manifest to _vocabulary-manifest.json under output_path, and record the run in the ' +
    'handoff log.',
  inputs: { output_path: abs(OUT_DIR_REL) + '/' },
  outputs: {
    deliverable_dir: abs(OUT_DIR_REL) + '/',
    // The spec lane rules require a date-prefixed structured log name.
    log_path: abs(WS_REL + '/logs/design/design-create-compositions') + '/2026-10-18-landing-compositions-finalize.md',
  },
};

function prepSpec(): StageSpec {
  return {
    label: 'prep',
    skill: 'design-create-compositions',
    phase: 'composition-maps-prep',
    project: PROJECT,
    handoffRel: HANDOFF_DIR_REL + '/landing-compositions-prep.json',
    operatorValues: PREP_OPERATOR_VALUES,
    stageArtifacts: [
      { from: COPY_SOURCE, to: COPY_REL },
      { from: COMPONENT_MAP_SOURCE, to: MAP_REL },
      // check-batch-reads requires the manifest's tokens_path to exist at
      // batch-lane create time, so tokens stage before the planner writes
      // manifest units.
      { from: TOKENS_SOURCE, to: TOKENS_REL },
    ],
  };
}

function finalizeSpec(): StageSpec {
  return {
    label: 'finalize',
    skill: 'design-create-compositions',
    phase: 'composition-maps-finalize',
    project: PROJECT,
    handoffRel: HANDOFF_DIR_REL + '/landing-compositions-finalize.json',
    operatorValues: FINALIZE_OPERATOR_VALUES,
    // The staged map is needs-creation throughout, so finalize binds no
    // component_root and no component file is read.
    stageArtifacts: [
      { from: TOKENS_SOURCE, to: TOKENS_REL },
      // composition-validator requires business_data_path since the
      // office-phone-set contract change; the resolver's exact
      // shared-business binding resolves only when /.spec/shared/business/
      // exists in the consumer.
      {
        from: path.join(FIXTURES, 'client-voice-spine', 'landing-inputs', 'business'),
        to: '.spec/shared/business',
      },
    ],
  };
}

function seedConsumer(consumer: string): void {
  writeSpecRoots(consumer, TARGET);
  // The resolver's overlay path check requires output_path to exist before the
  // draft runs (finalize declares it as a phase input).
  fs.mkdirSync(path.join(consumer, OUT_DIR_REL), { recursive: true });
}

interface StageRun {
  label: string;
  skill: string;
  phase: string;
  handoff_rel: string;
  report?: ResolverReport;
  operator_values?: UserOverlay;
  outcome: SessionOutcome;
}

function capturedRun(spec: StageSpec, result: CaptureStageResult): StageRun {
  if (result.status === 'stopped') fail(spec.label + ': draft ' + result.report.status + ', no session launched');
  const session = result.session ?? fail(spec.label + ': resolved draft without a session record');
  return {
    label: spec.label,
    skill: spec.skill,
    phase: spec.phase,
    handoff_rel: spec.handoffRel,
    report: result.report,
    operator_values: spec.operatorValues,
    outcome: {
      label: spec.label,
      skill: spec.skill,
      handoff_rel: spec.handoffRel,
      expected_child: session.expected_child,
      wall_ms: session.wall_ms,
      total_cost_usd: session.total_cost_usd,
      model_usage: session.model_usage,
      claude_result: session.claude_result,
      record: session.record,
    },
  };
}

function writeStopped(dir: string, spec: StageSpec, result: CaptureStageResult): never {
  writeJson(path.join(dir, 'draft-report.json'), result.report);
  writeJson(path.join(dir, 'operator-values.json'), spec.operatorValues);
  writeJson(path.join(dir, 'stop.json'), {
    status: result.report.status,
    phase: spec.phase,
    skill: spec.skill,
    unresolved_fields: [...result.report.missing_fields, ...result.report.ambiguous_fields].map((f) => f.key),
  });
  fail(spec.label + ': draft ' + result.report.status + ': recorded the stop at ' + dir + ' without launching a session');
}

// One stage dir: session.json + transcript-child.jsonl + captures/ + handoff,
// plus the draft report and the output tree the stage wrote (capture-finalize's
// writeRecording per stage).
function writeStageRecording(consumer: string, dir: string, stage: StageRun): void {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  if (stage.report !== undefined) writeJson(path.join(dir, 'draft-report.json'), stage.report);
  if (stage.operator_values !== undefined) writeJson(path.join(dir, 'operator-values.json'), stage.operator_values);
  const dispatch = stage.outcome.record.dispatches[0];
  record(consumer, dispatch.child_transcript_path, path.join(dir, 'transcript-child.jsonl'));
  const captureDir = path.join(consumer, '.temp', 'hook-capture');
  for (const name of [
    'pretool-' + dispatch.tool_use_id + '.json',
    'posttool-' + dispatch.tool_use_id + '.json',
    'subagentstop-' + dispatch.agent_id + '.json',
  ]) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) record(consumer, src, path.join(dir, 'captures', name));
  }
  record(consumer, path.join(consumer, stage.handoff_rel), path.join(dir, 'handoff.json'));
  writeJson(path.join(dir, 'claude-result.json'), JSON.parse(stage.outcome.claude_result.split(consumer).join(CONSUMER_TOKEN)));
  const relativized = JSON.parse(JSON.stringify(stage.outcome.record).split(consumer).join(CONSUMER_TOKEN)) as JsonObject & {
    dispatches: { child_transcript_path?: string }[];
  };
  relativized.dispatches[0].child_transcript_path = 'transcript-child.jsonl';
  writeJson(path.join(dir, 'session.json'), relativized);
  const output = path.join(consumer, OUT_DIR_REL);
  if (fs.existsSync(output)) record(consumer, output, path.join(dir, 'output'));
  log('recorded ' + path.relative(ROOT, dir));
}

function requireFile(consumer: string, rel: string, stage: string): void {
  if (!fs.existsSync(path.join(consumer, rel))) fail(stage + ': ' + rel + ' was not written by the ' + stage + ' stage');
}

async function prepStage(consumer: ReplayConsumer, runDir: string): Promise<StageRun> {
  const spec = prepSpec();
  const result: CaptureStageResult = await captureStage(consumer, TARGET, spec);
  if (result.status === 'stopped') {
    writeStopped(path.join(runDir, 'prep'), spec, result);
  }
  const run = capturedRun(spec, result);
  writeStageRecording(consumer.root, path.join(runDir, 'prep'), run);
  requireFile(consumer.root, PLAN_REL, 'prep');
  requireFile(consumer.root, MANIFEST_REL, 'prep');
  requireFile(consumer.root, ASSIGNMENTS_REL, 'prep');
  return run;
}

async function composeStage(consumer: ReplayConsumer, runDir: string): Promise<StageRun> {
  const skill = 'design-compose-batch';
  writeText(path.join(consumer.root, COMPOSE_OBJECTIVE_REL), COMPOSE_OBJECTIVE);
  const parentRel = '.temp/compose-parent.json';
  writeText(path.join(consumer.root, parentRel), JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'design-create-compositions',
    blueprint: BLUEPRINT, phase: 'composition-maps',
    inputs: {}, outputs: { log_path: '/.temp/compose-parent.md' },
  }, null, 2) + '\n');
  const created = runBun(consumer, 'batch-lane create', [
    BATCH_LANE, 'create',
    abs(MANIFEST_REL), abs(ASSIGNMENTS_REL), abs(HANDOFF_DIR_REL),
    'landing-compositions', '1',
    abs(COMPOSE_OBJECTIVE_REL), abs(COMPOSE_LOG_DIR_REL),
    abs(parentRel), skill,
  ]);
  const handoffs: string[] = created.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.endsWith('.json'));
  if (handoffs.length !== 1) fail('compose: batch-lane create emitted ' + handoffs.length + ' handoffs, expected 1');
  const handoffAbs = handoffs[0];
  const handoff = JSON.parse(fs.readFileSync(handoffAbs, 'utf8')) as ComposeHandoff;
  const items = handoff.work?.items ?? [];
  if (items.length !== 1) {
    fail('compose: handoff carries ' + items.length + ' work.items, expected 1: ' + items.map((item) => item.unit_id).join(' '));
  }
  const item = items[0];
  const outputRel = String(item.output_path ?? '').replace(/^\//, '');
  if (outputRel === '') fail('compose: handoff item ' + item.unit_id + ' carries no output_path');
  const handoffRel = path.relative(consumer.root, handoffAbs).split(path.sep).join('/');

  writeWorkspaceState(consumer.root, TARGET, 'composition-maps');
  const outcome = await runSession(consumer, TARGET, {
    label: 'compose',
    skill,
    pinSkill: skill,
    phase: 'composition-maps',
    handoffRel,
    handoff: null,
  });
  const run: StageRun = {
    label: 'compose',
    skill,
    phase: 'composition-maps',
    handoff_rel: handoffRel,
    outcome,
  };
  writeStageRecording(consumer.root, path.join(runDir, 'compose'), run);
  runBun(consumer, 'batch-lane sync', [BATCH_LANE, 'sync', abs(MANIFEST_REL)]);
  requireFile(consumer.root, outputRel, 'compose');
  return run;
}

async function finalizeStage(consumer: ReplayConsumer, runDir: string): Promise<StageRun> {
  const spec = finalizeSpec();
  const result: CaptureStageResult = await captureStage(consumer, TARGET, spec);
  if (result.status === 'stopped') {
    writeStopped(path.join(runDir, 'finalize'), spec, result);
  }
  const run = capturedRun(spec, result);
  writeStageRecording(consumer.root, path.join(runDir, 'finalize'), run);
  requireFile(consumer.root, NOTES_REL, 'finalize');
  requireFile(consumer.root, VOCAB_REL, 'finalize');
  const notes = fs.readFileSync(path.join(consumer.root, NOTES_REL), 'utf8');
  for (const line of REQUIRED_NOTES) {
    if (!notes.includes(line)) fail('finalize: ' + NOTES_REL + ' lacks "' + line + '"');
  }
  return run;
}

function writeMeta(runDir: string, consumer: ReplayConsumer, runs: StageRun[], caseWallMs: number): void {
  writeJson(path.join(runDir, 'meta.json'), {
    case: 'landing',
    consumed_copy_recording: 'client-voice-spine/landing/happy',
    capture_command: 'bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts',
    source_revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    blueprint: WORKSPACE + '/' + BLUEPRINT,
    workspace: WORKSPACE,
    project: PROJECT,
    artifact_root: OUT_DIR_REL,
    case_wall_ms: caseWallMs,
    sessions: runs.map((run) => ({
      label: run.label,
      skill: run.skill,
      phase: run.phase,
      handoff_rel: run.handoff_rel,
      operator_values: run.operator_values === undefined ? null : run.label + '/operator-values.json',
      session_id: run.outcome.record.session_id,
      wall_ms: run.outcome.wall_ms,
      total_cost_usd: run.outcome.total_cost_usd,
      expected_child: run.outcome.expected_child,
    })),
  });
}

async function capture(consumer: ReplayConsumer, runDir: string): Promise<void> {
  seedConsumer(consumer.root);
  fs.rmSync(runDir, { recursive: true, force: true });
  const started = Date.now();
  const runs: StageRun[] = [await prepStage(consumer, runDir), await composeStage(consumer, runDir), await finalizeStage(consumer, runDir)];
  writeMeta(runDir, consumer, runs, Date.now() - started);
}

const USAGE =
  'usage: capture-landing-composition.ts [--evidence-root <dir>]\n' +
  '  records recordings/landing/{meta.json, prep/, compose/, finalize/} from one real three-stage walk';

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(USAGE);
    return 0;
  }
  const evidenceRoot = path.resolve(
    argValue(args, '--evidence-root') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'composition-landing-')),
  );
  log('evidence root: ' + evidenceRoot);
  const evidenceDir = path.join(evidenceRoot, 'landing-compositions-sonnet-5-6-high');
  const runDir = path.join(evidenceRoot, 'landing');
  let status = 0;
  try {
    const consumer = await createReplayConsumer(evidenceDir);
    mergeAvailableModels(consumer.root);
    applySessionEnv(consumer);
    await capture(consumer, runDir);
    fs.mkdirSync(REC, { recursive: true });
    fs.rmSync(REC_DIR, { recursive: true, force: true });
    // Copy rather than rename: the evidence root may sit on another device.
    fs.cpSync(runDir, REC_DIR, { recursive: true });
    fs.rmSync(runDir, { recursive: true, force: true });
    log('recorded ' + path.relative(ROOT, REC_DIR));
  } catch (error) {
    console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    // Cleanup deletes the consumer: keep the partial walk beside it, outside
    // the absence-checked evidence dir.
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

if (import.meta.main) process.exit(await main());
