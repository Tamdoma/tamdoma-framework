#!/usr/bin/env bun
/**
 * Website-lane client-voice recording driver.
 *
 * Runs one case of the website writer lane on a scratch consumer built from
 * the committed tree (createReplayConsumer), through real 'claude -p' sessions
 * (launchSkillSession) and the real batch-lane scripts, and records the
 * sessions into .claude/hooks/tests/fixtures/client-voice-spine/website/<case>/.
 *
 *   happy    write-content prep, batch-lane create, write-batch slot dispatch,
 *            batch-lane sync, test-verify route writing
 *   stop     prep without brand/voice.md (expects MISSING_VOICE_SOURCE)
 *   neutral  prep without brand/voice.md, with neutral_draft_approval
 *   no-voc   prep without voc/research.md (expects NO_CUSTOMER_WORDS)
 *   no-voc-approved
 *            prep without voc/research.md, with no_customer_words_approval
 *   refine   design-create-mockup mockup-refine on the recorded happy homepage,
 *            then the write-content apply-change writer sync of its content edits,
 *            then the blueprint's refine coverage run on final.html
 *   repair   gate-repairs emit + batch-lane repair from a FIXTURE finding inside
 *            the refine approved block, then a write-batch slot dispatch
 *   rewrite  create run of the writer and extraction lanes (prep, write-batch,
 *            dev-extract-batch, FIXTURE finalize write-back, approved save,
 *            render), then the saved-source edits and a selected-page rewrite of
 *            sports-injury and summit through both lanes with sync --units, with
 *            sha256 snapshots before and after. Runs alone,
 *            under its own evidence root.
 *
 * happy, stop and neutral seed voc/research.md from the committed
 * research/build/01-research/research-after.md (capture-research.ts --case build).
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case <happy|stop|neutral|no-voc|no-voc-approved|refine|repair|rewrite>[+<case>...]
 *     [--evidence-root <dir>]   default: <worktree>/.temp/client-voice/website-writing-brief
 *
 * Cases joined with + run in order in one consumer. The prep-only cases
 * (happy, stop, neutral, no-voc, no-voc-approved) reseed the business folder
 * and clear the workspace first, so each records only its own work. refine and
 * repair continue from the earlier cases' live state instead of reseeding from
 * their recordings.
 *
 * The worktree must be clean and committed: the consumer archives HEAD.
 * Cleanup removes the consumer and its ~/.claude.json trust entries on success
 * and on failure, then runs the absence check.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as yaml from 'js-yaml';
import {
  checkChildTier,
  launchSkillSession,
  type SessionRecord,
  type SkillDispatchRecord,
  type TranscriptEntry,
} from '../../../../../workflow/scripts/lib/session-trace';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import { extractFrontmatter } from '../../../../../hooks/infrastructure/frontmatter-utils';

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const DEFAULT_EVIDENCE_ROOT: string = path.join(ROOT, '.temp', 'client-voice', 'website-writing-brief');
const REWRITE_ROOT: string = path.join(ROOT, '.temp', 'client-voice', 'selected-page-rewrite');
const FAILURE_ROOT: string = path.join(ROOT, '.temp', 'client-voice', 'website-writing-failures');
const FIXTURE_ROOT: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine/website');
const INPUTS: string = path.join(FIXTURE_ROOT, 'inputs');
const RESEARCH_SOURCE: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine/research/build/01-research/research-after.md');
const TOKENS_SOURCE: string = path.join(ROOT, '.claude/hooks/tests/fixtures/composition-spine/live/design-system/tokens.yaml');

const CASES = ['happy', 'stop', 'neutral', 'no-voc', 'no-voc-approved', 'refine', 'repair', 'rewrite'] as const;
type CaseName = (typeof CASES)[number];
const PREP_ONLY_CASES = ['happy', 'stop', 'neutral', 'no-voc', 'no-voc-approved'] as const;
type PrepCaseName = (typeof PREP_ONLY_CASES)[number];
const isPrepCase = (caseName: CaseName): caseName is PrepCaseName => (PREP_ONLY_CASES as readonly string[]).includes(caseName);

// Evidence folder pin per case: the pin of the case's first dispatched skill.
const CASE_PIN: Record<CaseName, string> = {
  happy: 'sonnet-5-5-high',
  stop: 'sonnet-5-5-high',
  neutral: 'sonnet-5-5-high',
  'no-voc': 'sonnet-5-5-high',
  'no-voc-approved': 'sonnet-5-5-high',
  refine: 'opus-5-5-medium',
  repair: 'sonnet-5-5-high',
  rewrite: 'sonnet-5-5-high',
};

const PARENT = { model: 'claude-sonnet-5-5', effort: 'high' } as const;
const ALLOWED_MODELS: readonly string[] = ['claude-sonnet-5-5', 'claude-opus-5-5'];
const STRIPPED_ENV: readonly string[] = [
  'CLAUDE_CODE_SUBAGENT_MODEL',
  'CLAUDE_CODE_SUBAGENT_MODEL_FORCE',
  'CLAUDE_CODE_EFFORT_LEVEL',
  'CLAUDE_PROJECT_DIR',
  'TAMDOMA_TEST_SPEC_ROOT',
];
// A capture child that greps the consumer would read the replay tests.
const REPLAY_TEST_RELS: readonly string[] = [
  '.claude/hooks/tests/client-voice-spine.test.ts',
  '.claude/hooks/tests/website-writer-voice.test.ts',
  '.claude/hooks/tests/website-writer-context.test.ts',
  '.claude/hooks/tests/website-rewrite.test.ts',
  '.claude/hooks/tests/research-voc-context.test.ts',
  '.claude/hooks/tests/voc-research-check.test.ts',
  '.claude/hooks/tests/landing-writer-voice.test.ts',
  '.claude/hooks/tests/landing-writer-context.test.ts',
  '.claude/hooks/tests/fixtures/client-voice-spine',
];

const BLUEPRINT = 'local-business-website';
const BLUEPRINT_REL = '.claude/workspaces/website/blueprints/local-business-website.md';
const WORKSPACE = 'website';
const PROJECT = 'hollow-brook';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const WORKSPACE_PARTS: readonly string[] = ['deliverables', 'context', 'logs', 'orchestrator/handoffs'];
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const INPUTS_REL = '.temp/website-inputs';
const CONTENT_REL = WS_REL + '/deliverables/writing/pages/' + PROJECT;
const SPEC_DIR_REL = WS_REL + '/context/writing/' + PROJECT + '/unit-specs';
const MOCKUPS_REL = WS_REL + '/deliverables/design/mockups/' + PROJECT;
const DESIGN_SYSTEM_REL = WS_REL + '/deliverables/design/design-system/' + PROJECT;
const BUSINESS_REL = '.spec/shared/business';
const VOICE_REL = BUSINESS_REL + '/brand/voice.md';
const RESEARCH_REL = BUSINESS_REL + '/voc/research.md';
const WRITE_BATCH_LOG_DIR_REL = WS_REL + '/logs/writing/write-batch';
const BATCH_LANE = '.claude/skills/_shared/scripts/batch-lane.ts';
const GATE_REPAIRS = '.claude/skills/_shared/scripts/gate-repairs.ts';
const RUN_COVERAGE = '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts';
const NEUTRAL_APPROVAL = 'operator, 2026-10-09, approved a plain neutral draft for the website fixture run';
const NO_CUSTOMER_WORDS_APPROVAL = (): string => 'operator, ' + today() + ', approved drafting without customer words for the website fixture run';
const VARIANT_FILE = 'variant-01-plain.html';
const REFINE_ROUND = 'round-001';
const REPAIR_GATE_ID = 'website-repair-gate-001';
const SITE_REL = 'website/' + PROJECT + '-site';
const EXTRACT_MANIFEST_REL = SITE_REL + '/manifest.yaml';
const EXTRACT_ASSIGNMENTS_REL = WS_REL + '/context/development/' + PROJECT + '/_content-batch-assignments.yaml';
const EXTRACT_LOG_DIR_REL = WS_REL + '/logs/development/dev-extract-batch';
const REWRITE_INPUTS_REL = INPUTS_REL + '/rewrite';
const REWRITE_ROUTES: readonly string[] = ['/services/sports-injury/', '/locations/summit/'];

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };
type Pin = { model: string; effort: string };

interface SessionSpec {
  label: string;
  skill: string;
  pinSkill: string;
  phase: string;
  handoffRel: string;
  handoff: JsonObject | null;
}

interface SessionOutcome {
  label: string;
  skill: string;
  handoff_rel: string;
  expected_child: Pin;
  wall_ms: number;
  total_cost_usd: number | null;
  claude_result: string;
  record: SessionRecord;
}

interface ScriptStep {
  label: string;
  argv: string[];
  stdout: string;
}

interface CaseRun {
  consumer: ReplayConsumer;
  caseDir: string;
  outcomes: SessionOutcome[];
  scripts: ScriptStep[];
  snapshots: Record<string, Record<string, string>>;
}

class CaptureError extends Error {
  name = 'CaptureError';
}

function fail(message: string): never {
  throw new CaptureError('capture-website: ' + message);
}

function log(message: string): void {
  console.log('[capture-website] ' + message);
}

function writeJson(abs: string, value: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(value, null, 2) + '\n');
}

function writeText(abs: string, content: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

function argValue(args: readonly string[], flag: string): string | null {
  const index = args.indexOf(flag);
  return index === -1 ? null : (args[index + 1] ?? fail(flag + ' needs a value'));
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

const abs = (rel: string): string => '/' + rel;

// ---------------------------------------------------------------------------
// Path-replacing copies: recordings hold <consumer> instead of the consumer
// root, and seeds from earlier recordings get the root back.
// ---------------------------------------------------------------------------

const CONSUMER_TOKEN = '<consumer>';

function isText(file: string): boolean {
  return !fs.readFileSync(file).includes(0);
}

function copyReplacing(src: string, dest: string, from: string, to: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.statSync(src).isDirectory()) {
    for (const name of fs.readdirSync(src)) copyReplacing(path.join(src, name), path.join(dest, name), from, to);
    return;
  }
  if (!isText(src)) {
    fs.copyFileSync(src, dest);
    return;
  }
  fs.writeFileSync(dest, fs.readFileSync(src, 'utf8').split(from).join(to));
}

const record = (consumer: string, src: string, dest: string): void => copyReplacing(src, dest, consumer, CONSUMER_TOKEN);
const restore = (consumer: string, src: string, dest: string): void => copyReplacing(src, dest, CONSUMER_TOKEN, consumer);

// ---------------------------------------------------------------------------
// Consumer: settings, env, seeds, state
// ---------------------------------------------------------------------------

function mergeAvailableModels(consumer: string): void {
  const file = path.join(consumer, '.claude', 'settings.local.json');
  const existing: JsonObject = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as JsonObject) : {};
  writeJson(file, { ...existing, availableModels: [...ALLOWED_MODELS] });
}

function applySessionEnv(consumer: ReplayConsumer): void {
  Object.assign(process.env, consumer.env);
  for (const key of STRIPPED_ENV) delete process.env[key];
}

function frontmatterFile(body: Record<string, string | number>, title: string): string {
  const lines = Object.entries(body).map(([key, value]) => key + ': ' + String(value));
  return ['---', ...lines, '---', '', '# ' + title, '', ''].join('\n');
}

function phaseIndex(consumer: string, phase: string): number {
  const text = fs.readFileSync(path.join(consumer, BLUEPRINT_REL), 'utf8');
  const front = yaml.load(text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') as { phases?: { name?: string }[] };
  const index = (front.phases ?? []).findIndex((p) => p.name === phase);
  if (index < 0) fail('blueprint has no phase named ' + phase);
  return index;
}

function writeWorkspaceState(consumer: string, phase: string): void {
  writeText(
    path.join(consumer, WS_REL, 'orchestrator/state.md'),
    frontmatterFile(
      {
        _schema_version: '"1.0.0"',
        _created_with: '"capture-website"',
        workflow_state: 'ready',
        mode: 'blueprint',
        blueprint: BLUEPRINT,
        phase,
        current_phase_index: phaseIndex(consumer, phase),
        active_agent: 'null',
        blocked: 'false',
        blocked_reason: 'null',
        resume_state_path: 'null',
        pending_units: '[]',
        failed_units: '[]',
        selected_extension_ids: '[]',
        last_updated: '"' + new Date().toISOString() + '"',
      },
      'Workspace State - ' + WORKSPACE,
    ),
  );
}

function seedConsumer(consumer: string, caseName: CaseName): void {
  for (const rel of REPLAY_TEST_RELS) fs.rmSync(path.join(consumer, rel), { recursive: true, force: true });
  fs.cpSync(path.join(FIXTURE_ROOT, 'business'), path.join(consumer, BUSINESS_REL), { recursive: true });
  fs.cpSync(INPUTS, path.join(consumer, INPUTS_REL), { recursive: true });
  const stateHead = { _schema_version: '"1.0.0"', _created_with: '"capture-website"', last_updated: '"' + new Date().toISOString() + '"' };
  writeText(path.join(consumer, '.spec/config.md'), frontmatterFile({ ...stateHead, mode: 'blueprint', blueprint: BLUEPRINT }, 'Project Config'));
  writeText(path.join(consumer, '.spec/orchestrator/state.md'), frontmatterFile({ ...stateHead, workspace: WORKSPACE }, 'Orchestrator State'));
  fs.mkdirSync(path.join(consumer, CONTENT_REL), { recursive: true });
  if (caseName === 'refine' || caseName === 'repair') restoreWorkspace(consumer, 'happy');
  if (caseName === 'refine') seedRefineInputs(consumer);
  if (caseName === 'repair') restoreWorkspace(consumer, 'refine');
  if (caseName === 'rewrite') seedRewriteInputs(consumer);
  writeWorkspaceState(consumer, 'content-writing-prep');
}

// Prep-only cases start from the fixture business and an empty workspace, also
// when chained after another case.
function resetPrepCase(consumer: string, caseName: PrepCaseName): void {
  fs.rmSync(path.join(consumer, BUSINESS_REL), { recursive: true, force: true });
  fs.cpSync(path.join(FIXTURE_ROOT, 'business'), path.join(consumer, BUSINESS_REL), { recursive: true });
  if (caseName === 'stop' || caseName === 'neutral') fs.rmSync(path.join(consumer, VOICE_REL));
  if (caseName === 'happy' || caseName === 'stop' || caseName === 'neutral') {
    if (!fs.existsSync(RESEARCH_SOURCE)) fail('missing ' + path.relative(ROOT, RESEARCH_SOURCE) + '; capture research build first');
    writeText(path.join(consumer, RESEARCH_REL), fs.readFileSync(RESEARCH_SOURCE, 'utf8'));
  }
  for (const part of WORKSPACE_PARTS) fs.rmSync(path.join(consumer, WS_REL, part), { recursive: true, force: true });
  fs.mkdirSync(path.join(consumer, CONTENT_REL), { recursive: true });
  // Route-required forward input: extract-unit-specs overwrites the stub.
  writeText(path.join(consumer, SPEC_DIR_REL, '_batch-assignments.candidate.yaml'), 'batches: []\n');
}

// Earlier recordings seed later cases: the recorded workspace tree is copied
// back with the consumer root restored.
function restoreWorkspace(consumer: string, fromCase: CaseName): void {
  const src = path.join(FIXTURE_ROOT, fromCase, 'artifacts', 'workspaces', WORKSPACE);
  if (!fs.existsSync(src)) fail('missing ' + fromCase + ' recording at ' + path.relative(ROOT, src) + '; capture ' + fromCase + ' first');
  restore(consumer, src, path.join(consumer, WS_REL));
}

function seedRefineInputs(consumer: string): void {
  const refine = path.join(INPUTS, 'refine');
  const mockups = path.join(consumer, MOCKUPS_REL);
  writeText(path.join(mockups, VARIANT_FILE), fs.readFileSync(path.join(refine, VARIANT_FILE), 'utf8'));
  writeText(path.join(mockups, '_variant-assignments.yaml'), fs.readFileSync(path.join(refine, '_variant-assignments.yaml'), 'utf8'));
  writeText(path.join(mockups, '_variant-review', 'summary.json'), fs.readFileSync(path.join(refine, 'summary.json'), 'utf8'));
  writeText(path.join(mockups, '_lens-review', REFINE_ROUND, 'annotations.json'), fs.readFileSync(path.join(refine, 'annotations.json'), 'utf8'));
  writeText(path.join(consumer, DESIGN_SYSTEM_REL, 'tokens.yaml'), fs.readFileSync(TOKENS_SOURCE, 'utf8'));
}

// The create prep publishes the batch candidate; the spec folder must exist.
// The saved-source edits reach the consumer only at the rewrite step.
function seedRewriteInputs(consumer: string): void {
  writeText(path.join(consumer, RESEARCH_REL), fs.readFileSync(RESEARCH_SOURCE, 'utf8'));
  fs.mkdirSync(path.join(consumer, SPEC_DIR_REL), { recursive: true });
  fs.rmSync(path.join(consumer, REWRITE_INPUTS_REL, 'saved-source'), { recursive: true });
  fs.cpSync(path.join(INPUTS, 'rewrite', 'site'), path.join(consumer, SITE_REL), { recursive: true });
  writeText(path.join(consumer, EXTRACT_ASSIGNMENTS_REL), fs.readFileSync(path.join(INPUTS, 'rewrite', 'extraction', '_content-batch-assignments.yaml'), 'utf8'));
}

function seedHookState(consumer: string): void {
  for (const statePath of [
    path.join(consumer, '.spec/orchestrator/.hook-state.json'),
    path.join(consumer, WS_REL, 'orchestrator/.hook-state.json'),
  ]) {
    if (fs.existsSync(statePath)) fs.rmSync(statePath);
  }
}

function runBun(consumer: ReplayConsumer, label: string, argv: string[]): ScriptStep {
  const run = spawnSync('bun', argv, { cwd: consumer.root, env: consumer.env, encoding: 'utf8' });
  if (run.status !== 0) fail(label + ' exited ' + run.status + ': ' + run.stdout + run.stderr);
  log(label + ': ' + run.stdout.trim());
  return { label, argv, stdout: run.stdout };
}

function releaseSessionLease(consumer: ReplayConsumer): void {
  runBun(consumer, 'release-session-lease', ['.claude/workflow/scripts/release-session-lease.ts']);
}

function validateHandoff(consumer: ReplayConsumer, skill: string, handoffRel: string): void {
  runBun(consumer, 'validate-handoff ' + skill, ['.claude/hooks/scripts/validate-handoff.ts', skill, handoffRel]);
}

// ---------------------------------------------------------------------------
// Handoffs
// ---------------------------------------------------------------------------

function prepHandoff(caseName: PrepCaseName | 'rewrite'): JsonObject {
  const withVoicePath = caseName === 'happy' || caseName === 'rewrite' || caseName === 'no-voc' || caseName === 'no-voc-approved';
  const iaRoot = caseName === 'rewrite' ? REWRITE_INPUTS_REL : INPUTS_REL;
  const inputs: JsonObject = {
    output_path: abs(CONTENT_REL) + '/',
    ia_path: abs(iaRoot) + '/ia/ia.md',
    wireframes_path: abs(INPUTS_REL) + '/wireframes',
    meta_mapping_path: abs(iaRoot) + '/meta-mapping.md',
    spec_output_path: abs(SPEC_DIR_REL) + '/',
    spec_path: abs(SPEC_DIR_REL) + '/',
    batch_assignments_path: abs(SPEC_DIR_REL) + '/_batch-assignments.candidate.yaml',
    business_data_path: abs(BUSINESS_REL) + '/',
    ...(withVoicePath ? { brand_voice_path: abs(VOICE_REL) } : {}),
    ...(caseName === 'neutral' ? { neutral_draft_approval: NEUTRAL_APPROVAL } : {}),
    ...(caseName === 'no-voc-approved' ? { no_customer_words_approval: NO_CUSTOMER_WORDS_APPROVAL() } : {}),
    business_type: 'PLB',
    business_scope: 'LOCAL',
    has_ecommerce: false,
    project: PROJECT,
  };
  const verified = ['output_path', 'ia_path', 'wireframes_path', 'meta_mapping_path', 'spec_output_path', 'spec_path', 'batch_assignments_path', 'business_data_path'];
  return {
    $schema: 'handoff-v1',
    id: 'website-' + caseName + '-prep-001',
    mode: 'blueprint',
    skill: 'write-content',
    route: 'prep',
    phase: 'content-writing-prep',
    scope: 'prep',
    blueprint: BLUEPRINT,
    objective: 'Run the prep route only: extract-unit-specs, then init-manifest. Publish _batch-assignments.yaml after batch-lane.ts fit passes.',
    inputs,
    verified_inputs: withVoicePath ? [...verified, 'brand_voice_path'] : verified,
    outputs: {
      deliverable_dir: abs(CONTENT_REL) + '/',
      log_path: abs(WS_REL) + '/logs/writing/write-content/' + today() + '-' + PROJECT + '-' + caseName + '-prep.md',
    },
  };
}

// Rewrite-mode prep: re-spec the selected units against the published assignments.
function rewritePrepHandoff(rewriteIds: readonly string[]): JsonObject {
  const create = prepHandoff('rewrite') as { inputs: JsonObject; outputs: JsonObject };
  return {
    ...create,
    id: 'website-rewrite-prep-002',
    objective:
      'Run the prep route in rewrite mode for the units in rewrite_unit_ids only: extract-unit-specs, then init-manifest. ' +
      fs.readFileSync(path.join(INPUTS, 'rewrite', 'objective.md'), 'utf8').trim(),
    inputs: {
      ...create.inputs,
      batch_assignments_path: abs(SPEC_DIR_REL) + '/_batch-assignments.yaml',
      rewrite_unit_ids: [...rewriteIds],
    },
    outputs: {
      ...create.outputs,
      log_path: abs(WS_REL) + '/logs/writing/write-content/' + today() + '-' + PROJECT + '-rewrite-prep-rewrite.md',
    },
  };
}

function verifyHandoff(batchHandoffRel: string, prepHandoffRel: string): JsonObject {
  return {
    $schema: 'handoff-v1',
    id: 'website-happy-verify-001',
    mode: 'blueprint',
    skill: 'test-verify',
    blueprint: BLUEPRINT,
    phase: 'content-writing-verify',
    scope: 'writing',
    route: 'writing',
    objective: 'Verify the written website pages cover every required wireframe section and keep proper nouns to the business records.',
    inputs: {
      phase_handoff_path: abs(batchHandoffRel),
      previous_phase_handoff_path: abs(prepHandoffRel),
      proper_noun_evidence_path: abs(BUSINESS_REL) + '/',
    },
    verified_inputs: ['phase_handoff_path', 'previous_phase_handoff_path', 'proper_noun_evidence_path'],
    outputs: {
      log_path: abs(WS_REL) + '/logs/testing/test-verify/' + today() + '-' + PROJECT + '-content-writing-verify.md',
    },
  };
}

interface ManifestUnit { unit_id: string; route: string; path: string }

function homepageUnit(consumer: string): ManifestUnit {
  const manifest = yaml.load(fs.readFileSync(path.join(consumer, CONTENT_REL, 'manifest.yaml'), 'utf8')) as { units?: ManifestUnit[] };
  const unit = (manifest.units ?? []).find((u) => u.route === '/');
  if (unit === undefined) fail('happy manifest has no unit with route /');
  return unit;
}

function refineHandoff(consumer: string): JsonObject {
  const mockups = abs(MOCKUPS_REL);
  return {
    $schema: 'handoff-v1',
    id: 'website-refine-001',
    mode: 'blueprint',
    skill: 'design-create-mockup',
    blueprint: BLUEPRINT,
    phase: 'mockups-refine',
    route: 'mockup-refine',
    objective: 'Apply the pulled client Lens annotations to the chosen homepage variant (refine round 1).',
    inputs: {
      chosen_variant_path: mockups + '/' + VARIANT_FILE,
      annotations_path: mockups + '/_lens-review/' + REFINE_ROUND + '/annotations.json',
      content_path: abs(CONTENT_REL),
      output_path: mockups,
      design_system_path: abs(DESIGN_SYSTEM_REL),
      pages: [homepageUnit(consumer).unit_id],
      client_direction: 'Apply the client annotations only. Keep the layout and section order.',
    },
    verified_inputs: ['chosen_variant_path', 'annotations_path', 'content_path', 'output_path', 'design_system_path'],
    options: {
      parallel_override: {
        reason: 'Single-unit refine of the client-chosen variant; batching does not apply to a one-file refine round',
        authorized_by: 'operator',
        applies_to_round: REFINE_ROUND,
      },
    },
    outputs: {
      deliverable_dir: mockups,
      log_path: abs(WS_REL) + '/logs/design/design-create-mockup/' + today() + '-' + PROJECT + '-refine.md',
    },
  };
}

interface AppliedAnnotations { rounds: { entries: { disposition: string }[] }[] }

// The blueprint's writer sync: one direct apply-change per refined writer page.
function refineSyncHandoff(consumer: string): JsonObject {
  const applied = abs(MOCKUPS_REL) + '/_applied-annotations.json';
  const { rounds } = JSON.parse(fs.readFileSync(path.join(consumer, applied.slice(1)), 'utf8')) as AppliedAnnotations;
  if (!rounds.at(-1)?.entries.some((e) => e.disposition === 'applied_content')) fail('refine recorded no applied_content entry in ' + applied);
  return {
    $schema: 'handoff-v1',
    id: 'website-refine-sync-001',
    mode: 'direct',
    skill: 'write-content',
    phase: 'content-writing-finalize',
    route: 'apply-change',
    objective: 'Write the applied_content entries of refine round 1 into the homepage writer page.',
    inputs: {
      content_path: abs(CONTENT_REL) + '/' + homepageUnit(consumer).path,
      applied_annotations_path: applied,
    },
    verified_inputs: ['content_path', 'applied_annotations_path'],
    outputs: {
      deliverable_dir: abs(CONTENT_REL) + '/',
      log_path: abs(WS_REL) + '/logs/writing/write-content/' + today() + '-' + PROJECT + '-refine-sync.md',
    },
  };
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

function declaredPin(consumer: string, skill: string): Pin {
  const front = extractFrontmatter(fs.readFileSync(path.join(consumer, '.claude', 'skills', skill, 'SKILL.md'), 'utf8')) as {
    model?: unknown;
    effort?: unknown;
  };
  if (typeof front.model !== 'string' || typeof front.effort !== 'string') fail('skill ' + skill + ' has no model/effort pin');
  return { model: front.model, effort: front.effort };
}

// launchSkillSession discards the claude JSON result. Tee the claude child's
// stdout so the result (cost, return text) is captured without editing the
// shared helper.
function captureClaudeStdout(): { result: () => Promise<string>; restore: () => void } {
  const original = Bun.spawn;
  let captured: Promise<string> = Promise.resolve('');
  Bun.spawn = ((...spawnArgs: unknown[]) => {
    const proc = (original as (...a: unknown[]) => ReturnType<typeof Bun.spawn>)(...spawnArgs);
    const argv = spawnArgs[0];
    if (!Array.isArray(argv) || argv[0] !== 'claude' || !(proc.stdout instanceof ReadableStream)) return proc;
    const [forSession, forCapture] = proc.stdout.tee();
    captured = new Response(forCapture).text();
    return new Proxy(proc, {
      get(target, prop) {
        if (prop === 'stdout') return forSession;
        const value = Reflect.get(target, prop, target) as unknown;
        return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
      },
    });
  }) as typeof Bun.spawn;
  return { result: () => captured, restore: () => { Bun.spawn = original; } };
}

function readTranscript(file: string): TranscriptEntry[] {
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

async function runSession(consumer: ReplayConsumer, spec: SessionSpec): Promise<SessionOutcome> {
  const root = consumer.root;
  if (spec.handoff !== null) writeJson(path.join(root, spec.handoffRel), spec.handoff);
  validateHandoff(consumer, spec.pinSkill, spec.handoffRel);
  writeWorkspaceState(root, spec.phase);
  seedHookState(root);
  releaseSessionLease(consumer);

  const prompt = 'Invoke the Skill tool with skill "' + spec.skill + '" and args "/' + spec.handoffRel + '". Then stop.';
  const tee = captureClaudeStdout();
  const started = Date.now();
  let session: SessionRecord;
  try {
    session = await launchSkillSession({ consumer: root, prompt, model: PARENT.model, effort: PARENT.effort });
  } finally {
    tee.restore();
  }
  const wallMs = Date.now() - started;
  const claudeResult = await tee.result();
  const parsed = JSON.parse(claudeResult) as { total_cost_usd?: number };

  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== spec.skill) {
    fail(spec.label + ': expected exactly one ' + spec.skill + ' dispatch, got ' + JSON.stringify(session.dispatches.map((d) => d.skill)));
  }
  const dispatch = session.dispatches[0];
  const expected = declaredPin(root, spec.pinSkill);
  const tier = checkChildTier(dispatch, { path: dispatch.child_transcript_path, entries: readTranscript(dispatch.child_transcript_path) }, expected);
  if (!tier.pass) fail(spec.label + ': checkChildTier failed: ' + tier.failure + ' (transcript ' + dispatch.child_transcript_path + ')');

  return {
    label: spec.label,
    skill: spec.skill,
    handoff_rel: spec.handoffRel,
    expected_child: expected,
    wall_ms: wallMs,
    total_cost_usd: parsed.total_cost_usd ?? null,
    claude_result: claudeResult,
    record: session,
  };
}

function handoffFilesFrom(step: ScriptStep, root: string): string[] {
  const files = step.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /\.json \d+$/.test(line))
    .map((line) => path.relative(root, line.split(' ')[0]));
  if (files.length === 0) fail(step.label + ' emitted no handoffs: ' + step.stdout);
  return files;
}

// The write-batch and dev-extract-batch pins are sonnet/high, whose pool group starts at slot 6.
function slotSkill(index: number): string {
  return 'meta-batch-slot-' + String(6 + index);
}

async function runSlots(run: CaseRun, label: string, handoffRels: string[], pinSkill: string, phase: string): Promise<void> {
  for (const [index, handoffRel] of handoffRels.entries()) {
    run.outcomes.push(
      await runSession(run.consumer, {
        label: label + '-' + String(index + 1),
        skill: slotSkill(index),
        pinSkill,
        phase,
        handoffRel,
        handoff: null,
      }),
    );
  }
}

async function runHappy(run: CaseRun): Promise<void> {
  const root = run.consumer.root;
  const prepRel = HANDOFF_DIR_REL + '/website-happy-prep-001.json';
  run.outcomes.push(await runSession(run.consumer, { label: 'prep', skill: 'write-content', pinSkill: 'write-content', phase: 'content-writing-prep', handoffRel: prepRel, handoff: prepHandoff('happy') }));
  for (const rel of [CONTENT_REL + '/manifest.yaml', SPEC_DIR_REL + '/_batch-assignments.yaml']) {
    if (!fs.existsSync(path.join(root, rel))) fail('prep did not publish ' + rel);
  }

  const create = runBun(run.consumer, 'batch-lane create', [
    BATCH_LANE, 'create',
    abs(CONTENT_REL) + '/manifest.yaml',
    abs(SPEC_DIR_REL) + '/_batch-assignments.yaml',
    abs(HANDOFF_DIR_REL),
    'website-writing',
    '1',
    abs(INPUTS_REL) + '/writer-objective.md',
    abs(WRITE_BATCH_LOG_DIR_REL),
    'content-writing',
    'write-batch',
  ]);
  run.scripts.push(create);
  const batchRels = handoffFilesFrom(create, root);
  await runSlots(run, 'write', batchRels, 'write-batch', 'content-writing');
  run.scripts.push(runBun(run.consumer, 'batch-lane sync', [BATCH_LANE, 'sync', abs(CONTENT_REL) + '/manifest.yaml']));

  const verifyRel = HANDOFF_DIR_REL + '/website-happy-verify-001.json';
  run.outcomes.push(await runSession(run.consumer, { label: 'verify', skill: 'test-verify', pinSkill: 'test-verify', phase: 'content-writing-verify', handoffRel: verifyRel, handoff: verifyHandoff(batchRels[0], prepRel) }));
}

async function runPrepOnly(run: CaseRun, caseName: Exclude<PrepCaseName, 'happy'>): Promise<void> {
  const prepRel = HANDOFF_DIR_REL + '/website-' + caseName + '-prep-001.json';
  run.outcomes.push(await runSession(run.consumer, { label: 'prep', skill: 'write-content', pinSkill: 'write-content', phase: 'content-writing-prep', handoffRel: prepRel, handoff: prepHandoff(caseName) }));
}

async function runRefine(run: CaseRun): Promise<void> {
  const root = run.consumer.root;
  const freshness = runBun(run.consumer, 'check-refine-freshness', [
    '.claude/skills/design-create-mockup/scripts/check-refine-freshness.ts',
    '--variant', abs(MOCKUPS_REL) + '/' + VARIANT_FILE,
    '--variants-dir', abs(MOCKUPS_REL),
  ]);
  run.scripts.push(freshness);
  run.outcomes.push(await runSession(run.consumer, {
    label: 'refine',
    skill: 'design-create-mockup',
    pinSkill: 'design-create-mockup',
    phase: 'mockups-refine',
    handoffRel: HANDOFF_DIR_REL + '/website-refine-001.json',
    handoff: refineHandoff(root),
  }));
  run.outcomes.push(await runSession(run.consumer, {
    label: 'refine-sync',
    skill: 'write-content',
    pinSkill: 'write-content',
    phase: 'mockups-refine',
    handoffRel: HANDOFF_DIR_REL + '/website-refine-sync-001.json',
    handoff: refineSyncHandoff(root),
  }));
  run.scripts.push(runBun(run.consumer, 'refine coverage', [RUN_COVERAGE, '--handoff', abs(HANDOFF_DIR_REL) + '/website-refine-001.json']));
}

async function runRepair(run: CaseRun): Promise<void> {
  const root = run.consumer.root;
  const repairInputs = path.join(INPUTS, 'repair');
  const gateHandoffRel = HANDOFF_DIR_REL + '/' + REPAIR_GATE_ID + '.json';
  const gateHandoff = JSON.parse(fs.readFileSync(path.join(repairInputs, 'gate-handoff.json'), 'utf8')) as { outputs: { log_path: string } };
  writeJson(path.join(root, gateHandoffRel), gateHandoff);
  writeText(path.join(root, gateHandoff.outputs.log_path.slice(1)), fs.readFileSync(path.join(repairInputs, 'gate-log.md'), 'utf8'));

  const runDir = runBun(run.consumer, 'gate-repairs run-dir', [GATE_REPAIRS, 'run-dir', abs(gateHandoffRel)]);
  run.scripts.push(runDir);
  const runDirRel = path.relative(root, runDir.stdout.trim());
  writeText(path.join(root, runDirRel, 'findings.json'), fs.readFileSync(path.join(repairInputs, 'findings.json'), 'utf8'));
  run.scripts.push(runBun(run.consumer, 'gate-repairs emit', [GATE_REPAIRS, 'emit', abs(runDirRel) + '/findings.json', abs(runDirRel) + '/repairs.json']));

  const repair = runBun(run.consumer, 'batch-lane repair', [
    BATCH_LANE, 'repair',
    abs(runDirRel) + '/repairs.json',
    abs(HANDOFF_DIR_REL),
    'website-repair',
    '2',
    abs(INPUTS_REL) + '/writer-objective.md',
    abs(WRITE_BATCH_LOG_DIR_REL),
    'content-writing',
    'write-batch',
    abs(gateHandoffRel),
  ]);
  run.scripts.push(repair);
  await runSlots(run, 'repair', handoffFilesFrom(repair, root), 'write-batch', 'content-writing');
}

// Consumer-relative path -> sha256 of every spec (with internal-links.yaml and
// the writer assignments), writer page, extraction assignments, extracted JSON
// and rendered HTML.
function snapshot(consumer: string): Record<string, string> {
  const sets: Array<[string, RegExp]> = [
    [SPEC_DIR_REL, /./],
    [CONTENT_REL, /\.md$/],
    [EXTRACT_ASSIGNMENTS_REL, /./],
    [SITE_REL + '/src/data', /\.json$/],
    [SITE_REL + '/dist', /\.html$/],
  ];
  const rels = sets.flatMap(([rel, keep]): string[] => {
    const full = path.join(consumer, rel);
    if (fs.statSync(full).isFile()) return [rel];
    return (fs.readdirSync(full, { recursive: true }) as string[])
      .map((name) => rel + '/' + name)
      .filter((file) => keep.test(file) && fs.statSync(path.join(consumer, file)).isFile());
  });
  return Object.fromEntries(
    rels.sort().map((rel): [string, string] => [rel, createHash('sha256').update(fs.readFileSync(path.join(consumer, rel))).digest('hex')]),
  );
}

function extractArgs(round: string): string[] {
  return [
    abs(EXTRACT_MANIFEST_REL),
    abs(EXTRACT_ASSIGNMENTS_REL),
    abs(HANDOFF_DIR_REL),
    'website-extract',
    round,
    abs(REWRITE_INPUTS_REL) + '/extract-objective.md',
    abs(EXTRACT_LOG_DIR_REL),
    'development-data-extraction',
    'dev-extract-batch',
  ];
}

function writerArgs(round: string, objectiveRel: string): string[] {
  return [
    abs(CONTENT_REL) + '/manifest.yaml',
    abs(SPEC_DIR_REL) + '/_batch-assignments.yaml',
    abs(HANDOFF_DIR_REL),
    'website-writing',
    round,
    abs(objectiveRel),
    abs(WRITE_BATCH_LOG_DIR_REL),
    'content-writing',
    'write-batch',
  ];
}

function saveAndRender(run: CaseRun, label: string): void {
  run.scripts.push(runBun(run.consumer, label + ' approved-page-data save', ['.claude/skills/dev-build-astro/scripts/approved-page-data.js', 'save', '--root', SITE_REL + '/src/data']));
  run.scripts.push(runBun(run.consumer, label + ' render', ['node_modules/astro/bin/astro.mjs', 'build', '--root', SITE_REL]));
}

// The writer unit ids at REWRITE_ROUTES: prep picks the ids, the IA fixes the routes.
function rewriteUnitIds(consumer: string): string[] {
  const writer = yaml.load(fs.readFileSync(path.join(consumer, CONTENT_REL, 'manifest.yaml'), 'utf8')) as { units: ManifestUnit[] };
  return REWRITE_ROUTES.map((route) => {
    const ids: string[] = writer.units.filter((u) => u.route === route).map((u) => u.unit_id);
    if (ids.length !== 1) fail('expected 1 writer manifest row at route ' + route + ', got ' + JSON.stringify(ids));
    return ids[0];
  });
}

// Extraction rows whose spec_path is a rewritten writer page.
function extractRewriteIds(consumer: string, rewriteIds: readonly string[]): string[] {
  const writer = yaml.load(fs.readFileSync(path.join(consumer, CONTENT_REL, 'manifest.yaml'), 'utf8')) as { units: ManifestUnit[] };
  const pages = writer.units.filter((u) => rewriteIds.includes(u.unit_id)).map((u) => abs(CONTENT_REL) + '/' + u.path);
  const extract = yaml.load(fs.readFileSync(path.join(consumer, EXTRACT_MANIFEST_REL), 'utf8')) as { units: Array<{ unit_id: string; spec_path: string }> };
  const ids = extract.units.filter((u) => pages.includes(u.spec_path)).map((u) => u.unit_id);
  if (ids.length !== rewriteIds.length) fail('expected ' + rewriteIds.length + ' extraction rows on ' + JSON.stringify(pages) + ', got ' + JSON.stringify(ids));
  return ids;
}

// FIXTURE finalize write-back (plan I6): the image-prop-wiring Step 5 shape
// (images[] plus the single-image alias) on each extracted page's hero entry,
// so the rewrite runs on finalized JSON whose extraction records are voided.
// The render scaffold prints strings only, so src needs no public/ asset.
function applyFinalizeWriteBack(consumer: string): void {
  const extract = yaml.load(fs.readFileSync(path.join(consumer, EXTRACT_MANIFEST_REL), 'utf8')) as { units: Array<{ unit_id: string; path: string }> };
  for (const unit of extract.units) {
    const file = path.join(consumer, SITE_REL, unit.path);
    const data = JSON.parse(fs.readFileSync(file, 'utf8')) as { hero?: JsonObject; sections?: Record<string, JsonObject> };
    const hero: JsonObject | undefined = data.hero ?? data.sections?.hero;
    if (hero === undefined) fail('finalize write-back: no hero entry in ' + unit.path);
    const image: JsonObject = {
      slot: 'hero',
      src: '/images/' + unit.path.replace(/^src\/data\//, '').replace(/\.json$/, '') + '/hero.webp',
      alt: 'Hollow Brook ' + unit.unit_id + ' hero',
      source: 'composition',
      treatment: {},
    };
    hero.images = [image];
    hero.image = image;
    writeJson(file, data);
  }
}

async function runRewrite(run: CaseRun): Promise<void> {
  const root = run.consumer.root;
  const prepRel = HANDOFF_DIR_REL + '/website-rewrite-prep-001.json';
  run.outcomes.push(await runSession(run.consumer, { label: 'prep', skill: 'write-content', pinSkill: 'write-content', phase: 'content-writing-prep', handoffRel: prepRel, handoff: prepHandoff('rewrite') }));
  for (const rel of [CONTENT_REL + '/manifest.yaml', SPEC_DIR_REL + '/_batch-assignments.yaml']) {
    if (!fs.existsSync(path.join(root, rel))) fail('prep did not publish ' + rel);
  }
  const rewriteIds: string[] = rewriteUnitIds(root);

  const create = runBun(run.consumer, 'batch-lane create', [BATCH_LANE, 'create', ...writerArgs('1', INPUTS_REL + '/writer-objective.md')]);
  run.scripts.push(create);
  await runSlots(run, 'write', handoffFilesFrom(create, root), 'write-batch', 'content-writing');
  run.scripts.push(runBun(run.consumer, 'batch-lane sync', [BATCH_LANE, 'sync', abs(CONTENT_REL) + '/manifest.yaml']));

  const extract = runBun(run.consumer, 'batch-lane create extract', [BATCH_LANE, 'create', ...extractArgs('1')]);
  run.scripts.push(extract);
  await runSlots(run, 'extract', handoffFilesFrom(extract, root), 'dev-extract-batch', 'development-data-extraction');
  run.scripts.push(runBun(run.consumer, 'batch-lane sync extract', [BATCH_LANE, 'sync', abs(EXTRACT_MANIFEST_REL)]));
  applyFinalizeWriteBack(root);
  saveAndRender(run, 'create');
  run.snapshots['before'] = snapshot(root);

  fs.cpSync(path.join(INPUTS, 'rewrite', 'saved-source'), path.join(root, BUSINESS_REL), { recursive: true });

  const rewritePrepRel = HANDOFF_DIR_REL + '/website-rewrite-prep-002.json';
  run.outcomes.push(await runSession(run.consumer, { label: 'rewrite-prep', skill: 'write-content', pinSkill: 'write-content', phase: 'content-writing-prep', handoffRel: rewritePrepRel, handoff: rewritePrepHandoff(rewriteIds) }));

  const rewrite = runBun(run.consumer, 'batch-lane rewrite', [
    BATCH_LANE, 'rewrite', ...writerArgs('2', REWRITE_INPUTS_REL + '/objective.md'), '--units', rewriteIds.join(','),
  ]);
  run.scripts.push(rewrite);
  await runSlots(run, 'rewrite', handoffFilesFrom(rewrite, root), 'write-batch', 'content-writing');
  run.scripts.push(runBun(run.consumer, 'batch-lane sync rewrite', [BATCH_LANE, 'sync', abs(CONTENT_REL) + '/manifest.yaml', '--units', rewriteIds.join(',')]));

  const recreate = runBun(run.consumer, 'batch-lane create after rewrite', [BATCH_LANE, 'create', ...writerArgs('3', INPUTS_REL + '/writer-objective.md')]);
  run.scripts.push(recreate);
  if (recreate.stdout.trim() !== '') fail('batch-lane create after the rewrite printed handoffs: ' + recreate.stdout);

  const extractIds: string[] = extractRewriteIds(root, rewriteIds);
  const extractRewrite = runBun(run.consumer, 'batch-lane rewrite extract', [
    BATCH_LANE, 'rewrite', ...extractArgs('2'), '--units', extractIds.join(','),
  ]);
  run.scripts.push(extractRewrite);
  await runSlots(run, 'extract-rewrite', handoffFilesFrom(extractRewrite, root), 'dev-extract-batch', 'development-data-extraction');
  run.scripts.push(runBun(run.consumer, 'batch-lane sync extract rewrite', [BATCH_LANE, 'sync', abs(EXTRACT_MANIFEST_REL), '--units', extractIds.join(',')]));
  saveAndRender(run, 'rewrite');
  run.snapshots['after'] = snapshot(root);
}

// ---------------------------------------------------------------------------
// Recording
// ---------------------------------------------------------------------------

function lastAssistantText(entries: TranscriptEntry[]): string {
  const assistant = entries.filter((entry) => entry.type === 'assistant') as Array<{
    message?: { content?: Array<{ type?: string; text?: string }> };
  }>;
  const last = assistant[assistant.length - 1];
  return (last?.message?.content ?? []).filter((c) => c.type === 'text').map((c) => c.text ?? '').join('\n');
}

function recordSession(consumer: string, caseDir: string, index: number, outcome: SessionOutcome): void {
  const dir = path.join(caseDir, String(index + 1).padStart(2, '0') + '-' + outcome.label);
  const dispatch: SkillDispatchRecord = outcome.record.dispatches[0];
  const transcriptRel = 'transcript-child.jsonl';
  record(consumer, dispatch.child_transcript_path, path.join(dir, transcriptRel));
  const captureDir = path.join(consumer, '.temp', 'hook-capture');
  for (const name of [
    'pretool-' + dispatch.tool_use_id + '.json',
    'posttool-' + dispatch.tool_use_id + '.json',
    'subagentstop-' + dispatch.agent_id + '.json',
  ]) {
    record(consumer, path.join(captureDir, name), path.join(dir, 'captures', name));
  }
  record(consumer, path.join(consumer, outcome.handoff_rel), path.join(dir, 'handoff.json'));
  writeText(path.join(dir, 'claude-result.json'), outcome.claude_result.split(consumer).join(CONSUMER_TOKEN));
  writeText(path.join(dir, 'return.txt'), lastAssistantText(readTranscript(dispatch.child_transcript_path)).split(consumer).join(CONSUMER_TOKEN) + '\n');
  const relativized = JSON.parse(JSON.stringify(outcome.record).split(consumer).join(CONSUMER_TOKEN)) as SessionRecord;
  relativized.dispatches[0].child_transcript_path = transcriptRel;
  writeJson(path.join(dir, 'session.json'), relativized);
}

// .spec is ignored by git wherever it appears, so the consumer's workspace
// tree is recorded under artifacts/workspaces.
function recordArtifacts(consumer: string, caseDir: string): void {
  const src = path.join(consumer, WS_REL);
  for (const part of WORKSPACE_PARTS) {
    if (fs.existsSync(path.join(src, part))) record(consumer, path.join(src, part), path.join(caseDir, 'artifacts', 'workspaces', WORKSPACE, part));
  }
}

// The extraction site sits outside .spec: its manifest, outcomes, data and
// rendered HTML go under artifacts/site.
function recordSite(consumer: string, caseDir: string): void {
  for (const part of ['manifest.yaml', 'unit-outcomes.json', 'src/data', 'dist']) {
    const src = path.join(consumer, SITE_REL, part);
    if (fs.existsSync(src)) record(consumer, src, path.join(caseDir, 'artifacts', 'site', part));
  }
}

function recordScripts(consumer: string, caseDir: string, scripts: ScriptStep[]): void {
  writeJson(
    path.join(caseDir, 'scripts.json'),
    scripts.map((s) => ({ label: s.label, argv: s.argv, stdout: s.stdout.split(consumer).join(CONSUMER_TOKEN) })),
  );
}

function writeMeta(caseDir: string, caseName: CaseName, captureCases: string, run: CaseRun, caseWallMs: number): void {
  writeJson(path.join(caseDir, 'meta.json'), {
    case: caseName,
    capture_command: 'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ' + captureCases,
    source_revision: run.consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    parent: PARENT,
    workspace: WORKSPACE,
    project: PROJECT,
    artifact_root: '.spec/workspaces/' + WORKSPACE + ' (recorded under artifacts/workspaces/)',
    case_wall_ms: caseWallMs,
    sessions: run.outcomes.map((o) => ({
      label: o.label,
      skill: o.skill,
      handoff_rel: o.handoff_rel,
      session_id: o.record.session_id,
      wall_ms: o.wall_ms,
      total_cost_usd: o.total_cost_usd,
      expected_child: o.expected_child,
    })),
  });
}

// ---------------------------------------------------------------------------
// Cleanup and absence check
// ---------------------------------------------------------------------------

function removeTrustEntries(prefix: string): void {
  const store = path.join(os.homedir(), '.claude.json');
  if (!fs.existsSync(store)) return;
  const data = JSON.parse(fs.readFileSync(store, 'utf8')) as { projects?: Record<string, object> };
  if (data.projects === undefined) return;
  for (const key of Object.keys(data.projects)) {
    if (key.startsWith(prefix)) delete data.projects[key];
  }
  fs.writeFileSync(store, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function cleanup(evidenceRoot: string, evidenceDir: string): boolean {
  fs.rmSync(evidenceDir, { recursive: true, force: true });
  if (fs.existsSync(evidenceRoot) && fs.readdirSync(evidenceRoot).length === 0) fs.rmSync(evidenceRoot, { recursive: true });
  removeTrustEntries(evidenceRoot);
  const keys = spawnSync('jq', ['-r', '.projects | keys[]', path.join(os.homedir(), '.claude.json')], { encoding: 'utf8' });
  if (keys.status !== 0) {
    console.error('[capture-website] absence check: jq failed: ' + keys.stderr);
    return false;
  }
  const trusted = keys.stdout.split('\n').filter((key) => key.startsWith(evidenceRoot));
  const evidenceGone = spawnSync('test', ['!', '-e', evidenceDir]).status === 0;
  const rootGone = spawnSync('test', ['!', '-e', evidenceRoot]).status === 0;
  log('absence check: case dir absent=' + evidenceGone + ' evidence root absent=' + rootGone + ' trust entries under root=' + trusted.length);
  // The rewrite grant names its evidence root itself as the absence target.
  return evidenceGone && trusted.length === 0 && (rootGone || evidenceRoot !== REWRITE_ROOT);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function writeRecording(dir: string, run: CaseRun): void {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [index, outcome] of run.outcomes.entries()) recordSession(run.consumer.root, dir, index, outcome);
  recordArtifacts(run.consumer.root, dir);
  recordSite(run.consumer.root, dir);
  recordScripts(run.consumer.root, dir, run.scripts);
  for (const [name, hashes] of Object.entries(run.snapshots)) writeJson(path.join(dir, 'hashes-' + name + '.json'), hashes);
}

async function runCase(run: CaseRun, caseName: CaseName): Promise<void> {
  if (isPrepCase(caseName)) resetPrepCase(run.consumer.root, caseName);
  if (caseName === 'happy') await runHappy(run);
  else if (isPrepCase(caseName)) await runPrepOnly(run, caseName);
  else if (caseName === 'refine') await runRefine(run);
  else if (caseName === 'rewrite') await runRewrite(run);
  else await runRepair(run);
}

async function capture(caseNames: CaseName[], evidenceDir: string): Promise<void> {
  const consumer = await createReplayConsumer(evidenceDir);
  mergeAvailableModels(consumer.root);
  applySessionEnv(consumer);
  seedConsumer(consumer.root, caseNames[0]);

  for (const caseName of caseNames) {
    const started = Date.now();
    const caseDir = path.join(FIXTURE_ROOT, caseName);
    const run: CaseRun = { consumer, caseDir, outcomes: [], scripts: [], snapshots: {} };
    try {
      await runCase(run, caseName);
    } catch (error) {
      // Cleanup deletes the consumer: keep the partial run outside the
      // recordings and outside the absence-checked folder for the mismatch report.
      writeRecording(path.join(FAILURE_ROOT, caseName), run);
      log('failure evidence kept at ' + path.relative(ROOT, path.join(FAILURE_ROOT, caseName)));
      throw error;
    }

    fs.rmSync(caseDir, { recursive: true, force: true });
    writeRecording(caseDir, run);
    const caseWallMs = Date.now() - started;
    writeMeta(caseDir, caseName, caseNames.join('+'), run, caseWallMs);
    for (const o of run.outcomes) log(o.label + ': wall_ms=' + o.wall_ms + ' total_cost_usd=' + o.total_cost_usd);
    log('recorded ' + path.relative(ROOT, caseDir) + ' case_wall_ms=' + caseWallMs);
  }
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const caseArg = argValue(args, '--case');
  const parts: string[] = caseArg === null ? [] : caseArg.split('+');
  if (parts.length === 0 || !parts.every((p) => (CASES as readonly string[]).includes(p))) {
    console.error('usage: capture-website.ts --case <' + CASES.join('|') + '>[+<case>...] [--evidence-root <dir>]');
    return 2;
  }
  const caseNames = parts as CaseName[];
  if (caseNames.includes('rewrite') && caseNames.length > 1) {
    console.error('capture-website.ts: --case rewrite runs alone');
    return 2;
  }
  const evidenceRoot = path.resolve(argValue(args, '--evidence-root') ?? (caseNames[0] === 'rewrite' ? REWRITE_ROOT : DEFAULT_EVIDENCE_ROOT));
  const evidenceDir = path.join(evidenceRoot, caseNames.map((c) => c + '-' + CASE_PIN[c]).join('+'));
  let status = 0;
  try {
    await capture(caseNames, evidenceDir);
  } catch (error) {
    console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    status = 1;
  } finally {
    if (!cleanup(evidenceRoot, evidenceDir)) status = 1;
  }
  return status;
}

if (import.meta.main) process.exit(await main());
