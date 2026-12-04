#!/usr/bin/env bun
/**
 * SEO planning recording driver (seo-planning-narrow, D11).
 *
 * Records one real test-audit-technical-seo planning run per case into fixtures/ia-spine/seo-planning/<case>/,
 * the layout 'stage 7: SEO planning' in ia-spine.test.ts replays:
 *
 *   handoff.json            the resolved seo-planning handoff
 *   session.json            the session record
 *   transcript-child.jsonl  the skill's child transcript
 *   output/                 meta-mapping.md, schema-recommendations.md, log.md
 *   meta.json               {case, steps: [{step, exit, stdout}], sessions, capture command, revision, pins, cost}
 *
 * The run stages the inputs the stage 6 wireframes were built from and replayed with: the page plan
 * (buffalo wireframes/buffalo/inputs/scope.yaml, national and ecommerce evidence/<case>/scope.yaml), the
 * recorded wireframes (wireframes/<case>/run/deliverables/architecture/wireframes/<case>/) and the
 * business folder (buffalo/business with wireframes/buffalo/inputs/gbp-profiles.yaml over
 * facts/gbp-profiles.yaml and buffalo/office-coordinates.yaml as facts/office-coordinates.yaml,
 * <case>/business for the others). It then runs the blueprint phase seo-planning
 * (captureStage, route planning-<scope>, buffalo is local), and after the session runs check-seo-plan.ts on
 * the output as the recorded step check-seo-plan. A nonzero exit fails the capture.
 *
 * The consumer archives committed HEAD, so the worktree must be clean. The parent session runs
 * claude-opus-5-5 at effort medium (as capture-wireframes.ts); the child runs the skill's pin.
 *
 * Usage:
 *   capture-seo-planning.ts --case buffalo|national|ecommerce
 *     [--evidence-root <dir>]   default: a fresh mkdtemp under os.tmpdir()
 *     [--recording-dir <dir>]   write the recording under <dir>/<case> instead of the committed fixture tree
 *     [--max-budget-usd <n>]    pass --max-budget-usd <n> to the launched claude session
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
  record,
  spawnBun,
  today,
  writeJson,
  type CaptureStageDeps,
  type CaptureTarget,
  type Pin,
  type StagedArtifact,
  type StageSession,
  type StageSpec,
} from '../../client-voice-spine/scripts/capture-shared';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import type { SessionRecord } from '../../../../../workflow/scripts/lib/session-trace';

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const FIXTURE: string = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'ia-spine');
const SCRIPT_REL = '.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts';

type CaseName = 'buffalo' | 'national' | 'ecommerce';

interface CaseInputs {
  blueprint: string;
  business: StagedArtifact[];
  plan: string;
  inputs: Record<string, string>;
}

const WORKSPACE = 'website';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const SKILL = 'test-audit-technical-seo';
const PHASE = 'seo-planning';
const BUSINESS_REL = '.spec/shared/business';
const PLAN_REL = WS_REL + '/deliverables/architecture/ia/page-plan.yaml';
const HANDOFF_REL = WS_REL + '/orchestrator/handoffs/seo-planning.json';
const CHECK = '.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts';
const OUTPUT_FILES: readonly string[] = ['meta-mapping.md', 'schema-recommendations.md'];
const WF_INPUTS: string = path.join(FIXTURE, 'wireframes', 'buffalo', 'inputs');
// As capture-wireframes.ts: the parent runs Opus at medium.
const PARENT: Pin = { model: 'claude-opus-5-5', effort: 'medium' };

const CASES: Record<CaseName, CaseInputs> = {
  buffalo: {
    blueprint: 'local-business-website',
    business: [
      { from: path.join(FIXTURE, 'buffalo', 'business'), to: BUSINESS_REL },
      { from: path.join(WF_INPUTS, 'gbp-profiles.yaml'), to: BUSINESS_REL + '/facts/gbp-profiles.yaml' },
      { from: path.join(FIXTURE, 'buffalo', 'office-coordinates.yaml'), to: BUSINESS_REL + '/facts/office-coordinates.yaml' },
    ],
    plan: path.join(WF_INPUTS, 'scope.yaml'),
    // Local planning requires a Schema.org type; schema.org has no pest control subtype.
    inputs: { business_schema_type: 'HomeAndConstructionBusiness' },
  },
  national: {
    blueprint: 'national-brand-website',
    business: [{ from: path.join(FIXTURE, 'national', 'business'), to: BUSINESS_REL }],
    plan: path.join(FIXTURE, 'evidence', 'national', 'scope.yaml'),
    inputs: {},
  },
  ecommerce: {
    blueprint: 'ecommerce-website',
    business: [{ from: path.join(FIXTURE, 'ecommerce', 'business'), to: BUSINESS_REL }],
    plan: path.join(FIXTURE, 'evidence', 'ecommerce', 'scope.yaml'),
    inputs: {},
  },
};

const wireframesRel = (name: CaseName): string => WS_REL + '/deliverables/architecture/wireframes/' + name;
const deliverableRel = (name: CaseName): string => WS_REL + '/deliverables/testing/seo-planning/' + name;
const logRel = (name: CaseName): string => WS_REL + '/logs/testing/' + SKILL + '/' + today() + '-' + name + '-seo-planning.md';

interface Step {
  step: string;
  exit: number;
  stdout: string;
}

/** The recording destination of one case: under `--recording-dir` when given, else the committed fixture default. */
export function recordingDestFor(name: string, recordingDir: string | null): string {
  if (recordingDir !== null) return path.join(recordingDir, name);
  return path.join(FIXTURE, 'seo-planning', name);
}

function stageSpec(name: CaseName, budget: { maxBudgetUsd?: string } = {}): StageSpec {
  return {
    maxBudgetUsd: budget.maxBudgetUsd,
    label: 'seo-planning',
    skill: SKILL,
    phase: PHASE,
    project: name,
    handoffRel: HANDOFF_REL,
    operatorValues: {
      objective:
        'Plan the title, meta description, H1 and JSON-LD schema of every page in page_plan_path from its wireframe view and the business records. ' +
        'Write meta-mapping.md and schema-recommendations.md under deliverable_dir and the execution log at log_path.',
      // The skill manifest requires scope; the resolver does not fill it from the phase.
      inputs: {
        scope: 'planning',
        page_plan_path: abs(PLAN_REL),
        wireframes_path: abs(wireframesRel(name)) + '/',
        business_data_path: abs(BUSINESS_REL) + '/',
        ...CASES[name].inputs,
      },
      outputs: { deliverable_dir: abs(deliverableRel(name)) + '/', log_path: abs(logRel(name)) },
    },
    stageArtifacts: [
      ...CASES[name].business,
      { from: CASES[name].plan, to: PLAN_REL },
      { from: path.join(FIXTURE, 'wireframes', name, 'run', 'deliverables', 'architecture', 'wireframes', name), to: wireframesRel(name) },
    ],
  };
}

async function capture(consumer: ReplayConsumer, name: CaseName, deps: CaptureStageDeps, options: { maxBudgetUsd?: string } = {}): Promise<{ spec: StageSpec; session: StageSession; steps: Step[] }> {
  const root = consumer.root;
  fs.mkdirSync(path.join(root, deliverableRel(name)), { recursive: true });
  const spec = stageSpec(name, options);
  const target: CaptureTarget = { workspace: WORKSPACE, blueprint: CASES[name].blueprint, parent: PARENT };
  const result = await captureStage(consumer, target, spec, deps);
  if (result.status === 'stopped') {
    const unresolved = [...result.report.missing_fields, ...result.report.ambiguous_fields].map((f) => f.key);
    fail(spec.label + ': draft ' + result.report.status + ' (unresolved: ' + unresolved.join(', ') + '): no session launched\n' + JSON.stringify(result.report, null, 2));
  }
  const session = result.session ?? fail(spec.label + ': resolved draft without a session record');
  for (const rel of [...OUTPUT_FILES.map((file: string) => deliverableRel(name) + '/' + file), logRel(name)]) {
    if (!fs.existsSync(path.join(root, rel))) fail(rel + ' was not written by the ' + SKILL + ' session');
  }
  const check = spawnBun(consumer, [CHECK, '--plan', PLAN_REL, '--wireframes', wireframesRel(name), '--business', BUSINESS_REL, '--deliverables', deliverableRel(name)]);
  const step: Step = { step: 'check-seo-plan', exit: check.status, stdout: check.stdout };
  log('check-seo-plan exited ' + check.status + ': ' + check.stdout.trim());
  if (check.status !== 0) fail('check-seo-plan exited ' + check.status + ': ' + check.stdout + check.stderr);
  return { spec, session, steps: [step] };
}

function writeRecording(consumer: ReplayConsumer, name: CaseName, runDir: string, spec: StageSpec, session: StageSession, steps: Step[]): void {
  const root = consumer.root;
  const dispatch = session.record.dispatches[0];
  record(root, dispatch.child_transcript_path, path.join(runDir, 'transcript-child.jsonl'));
  record(root, path.join(root, spec.handoffRel), path.join(runDir, 'handoff.json'));
  const relativized = JSON.parse(JSON.stringify(session.record).split(root).join(CONSUMER_TOKEN)) as SessionRecord;
  relativized.dispatches[0].child_transcript_path = 'transcript-child.jsonl';
  writeJson(path.join(runDir, 'session.json'), relativized);
  fs.mkdirSync(path.join(runDir, 'output'), { recursive: true });
  for (const file of OUTPUT_FILES) fs.copyFileSync(path.join(root, deliverableRel(name), file), path.join(runDir, 'output', file));
  fs.copyFileSync(path.join(root, logRel(name)), path.join(runDir, 'output', 'log.md'));
  const handoff = JSON.parse(fs.readFileSync(path.join(root, spec.handoffRel), 'utf8')) as { route: string };
  writeJson(path.join(runDir, 'meta.json'), {
    case: name,
    steps,
    capture_command: 'bun ' + SCRIPT_REL + ' --case ' + name,
    source_revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    workspace: WORKSPACE,
    blueprint: CASES[name].blueprint,
    phase: PHASE,
    route: handoff.route,
    skill: SKILL,
    parent_pin: PARENT,
    total_cost_usd: session.total_cost_usd ?? 0,
    wall_ms: session.wall_ms,
    sessions: [
      {
        label: spec.label,
        skill: SKILL,
        phase: PHASE,
        child_pin: session.expected_child,
        session_id: session.record.session_id,
        model_usage: session.model_usage,
        total_cost_usd: session.total_cost_usd,
        wall_ms: session.wall_ms,
        launch_command: session.record.argv.map((arg: string) => arg.split(root).join(CONSUMER_TOKEN)),
      },
    ],
  });
}

/** Records one case; `deps` lets a no-launch check stub the session. `options.recordingDir` redirects the recording destination, `options.maxBudgetUsd` caps every launched session. Returns the exit status. */
export async function runCase(name: CaseName, evidenceRoot: string, deps: CaptureStageDeps = {}, options: { maxBudgetUsd?: string; recordingDir?: string | null } = {}): Promise<number> {
  log('evidence root: ' + evidenceRoot);
  const evidenceDir = path.join(evidenceRoot, 'seo-planning-' + name);
  const runDir = path.join(evidenceRoot, name);
  const dest = recordingDestFor(name, options.recordingDir ?? null);
  let status = 0;
  try {
    const consumer = await createReplayConsumer(evidenceDir);
    mergeAvailableModels(consumer.root);
    applySessionEnv(consumer);
    fs.rmSync(runDir, { recursive: true, force: true });
    fs.mkdirSync(runDir, { recursive: true });
    const { spec, session, steps } = await capture(consumer, name, deps, options);
    writeRecording(consumer, name, runDir, spec, session, steps);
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
  'usage: capture-seo-planning.ts --case buffalo|national|ecommerce [--evidence-root <dir>] [--recording-dir <dir>] [--max-budget-usd <n>]\n' +
  '  records ia-spine/seo-planning/<case>/{handoff.json, session.json, meta.json, transcript-child.jsonl, output/}\n' +
  '  (under --recording-dir <dir>, <dir>/<case>/ instead) from one real test-audit-technical-seo run of the\n' +
  '  seo-planning phase (route planning-<scope>) over the page plan, recorded wireframes and business folder\n' +
  '  of the case, then runs check-seo-plan.ts on the output; --max-budget-usd caps every launched claude session';

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(USAGE);
    return 0;
  }
  const name = argValue(args, '--case') ?? fail('--case is required\n' + USAGE);
  if (!Object.hasOwn(CASES, name)) fail('--case must be one of ' + Object.keys(CASES).join('|') + ': ' + name);
  const evidenceRoot = path.resolve(argValue(args, '--evidence-root') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'ia-spine-seo-planning-')));
  const recordingDirArg = argValue(args, '--recording-dir');
  return runCase(name as CaseName, evidenceRoot, {}, {
    maxBudgetUsd: argValue(args, '--max-budget-usd') ?? undefined,
    recordingDir: recordingDirArg === null ? null : path.resolve(recordingDirArg),
  });
}

if (import.meta.main) process.exit(await main());
