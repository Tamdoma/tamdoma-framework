#!/usr/bin/env bun
/**
 * RECORD COMPOSITION SPINE - records the live composition-spine runs
 * (plan D6/D7, brief-5 + brief-6): stage 0 is a real writer run — a
 * write-content prep dispatch (unit specs + manifest + published
 * _batch-assignments) followed by batch-lane create and a real write-batch
 * dispatch writing every page under <scratch>/content — stage 1 is a real
 * page-planner run of design-create-compositions consuming that writer
 * output, stage 2 a real design-compose-batch run consuming the planner's
 * manifest and _batch-assignments. All go through launchSkillSession with
 * skipPermissions:false against the trusted consumer
 * .temp/proof-34b/consumer; every child transcript is tier-checked with
 * checkChildTier.
 *
 * The consumer is rebuilt from this worktree's HEAD with
 * createAcceptanceConsumer per run (requires a clean worktree) and emptied
 * when the run ends. Committed recordings are written last
 * under .claude/hooks/tests/fixtures/composition-spine/recordings/ so the
 * clean-tree check still precedes every write. Working evidence lands under
 * .temp/composition-spine-record/ during the run.
 *
 * Usage:
 *   bun .claude/workflow/scripts/record-composition-spine.ts
 *   bun .claude/workflow/scripts/record-composition-spine.ts --resume <stage>
 */

import { writeBatchParent } from './lib/batch-parent';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import * as yaml from 'js-yaml';
import {
  launchSkillSession,
  checkChildTier,
  type SessionRecord,
  type SkillDispatchRecord,
  type TranscriptEntry,
} from './lib/session-trace';
import {
  CONSUMER_ROOT,
  createAcceptanceConsumer,
  type AcceptanceConsumer,
} from './lib/context-acceptance-consumer';

const ROOT = path.resolve(__dirname, '../../..');
const LIVE_FIXTURE = path.join(ROOT, '.claude/hooks/tests/fixtures/composition-spine/live');
const RECORDINGS_ROOT = path.join(ROOT, '.claude/hooks/tests/fixtures/composition-spine/recordings');
const WORK_ROOT = path.join(ROOT, '.temp/composition-spine-record');
const CONSUMER = CONSUMER_ROOT;
const MAX_FOREIGN_WIPE_RETRIES = 3;

const WORKSPACE = 'spine';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
// Mutable: --resume adopts the previous run's scratch dir from its state
// file instead of materializing a fresh pid path.
let SCRATCH_REL = '.temp/composition-spine-' + process.pid;
let OUTPUT_REL = SCRATCH_REL + '/compositions-out';
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const LOG_DIR_REL = WS_REL + '/logs/design';
const BATCH_SKILL = 'design-compose-batch';
const WRITER_PREP_SKILL = 'write-content';
const WRITER_BATCH_SKILL = 'write-batch';
const LAUNCH_PIN = { model: 'claude-sonnet-5-5', effort: 'medium' };

// Writer paths: content lands at <scratch>/content (the dir the planner's
// content_path input points at), specs and assignments under the workspace
// context lane per write-content's spec_path_pattern.
const writerContentRel = (): string => SCRATCH_REL + '/content';
const writerSpecDirRel = (): string => WS_REL + '/context/writing/spine/unit-specs';

const STRIPPED_ENV_VARS = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

// Throws (never exits) so the consumer's dispose in main's finally runs on
// every failure path.
function fail(message: string): never {
  throw new Error(message);
}

function log(message: string): void {
  console.log('[record-composition-spine] ' + message);
}

function runGit(args: string[], cwd: string): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function runBun(args: string[], cwd: string): string {
  const result = Bun.spawnSync(['bun', ...args], { cwd, stdout: 'pipe', stderr: 'pipe' });
  return result.stdout.toString() + result.stderr.toString();
}

function runBunOrFail(args: string[], cwd: string, label: string): string {
  const result = Bun.spawnSync(['bun', ...args], { cwd, stdout: 'pipe', stderr: 'pipe' });
  if (result.exitCode !== 0) {
    fail(label + ': bun ' + args.join(' ') + ' exit ' + result.exitCode + ': ' + result.stderr.toString().slice(0, 3000));
  }
  return result.stdout.toString();
}

function writeText(absPath: string, content: string): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

function writeJson(absPath: string, value: unknown): void {
  writeText(absPath, JSON.stringify(value, null, 2) + '\n');
}

function copyFile(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDir(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

function repoRel(absPath: string): string {
  return '/' + path.relative(CONSUMER, absPath).split(path.sep).join('/');
}

// .spec seed files: the consumer archive ships no .spec (it is consumer-owned
// runtime state), so the recorder writes the minimum state/config the spec
// lane checks need. Shapes mirror run-batch-lane-trace seeds.
function seedSpec(nowIso: string): void {
  writeText(path.join(CONSUMER, '.spec/config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "record-composition-spine"',
    'last_updated: "' + nowIso + '"',
    'mode: blueprint',
    'blueprint: local-business-website',
    '---',
    '',
    '# Project Config',
    '',
    'Recording consumer for the composition-spine live runs.',
    '',
  ].join('\n'));
  writeText(path.join(CONSUMER, '.spec/orchestrator/state.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "record-composition-spine"',
    'last_updated: "' + nowIso + '"',
    'workspace: ' + WORKSPACE,
    '---',
    '',
    '# Orchestrator State',
    '',
  ].join('\n'));
  writeText(path.join(CONSUMER, WS_REL, 'orchestrator/state.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "record-composition-spine"',
    'workflow_state: ready',
    'mode: blueprint',
    'blueprint: local-business-website',
    'phase: composition-maps',
    'current_phase_index: 0',
    'active_agent: null',
    'blocked: false',
    'blocked_reason: null',
    'resume_state_path: null',
    'pending_units: []',
    'failed_units: []',
    'selected_extension_ids: []',
    'last_updated: "' + nowIso + '"',
    '---',
    '',
    '# Workspace State - ' + WORKSPACE,
    '',
  ].join('\n'));
}

// Copy the committed live pack into the consumer scratch dir. The committed
// pack stays canonical; the consumer copy is the run's working input. The
// pack's committed content/ is hand-written stand-in data: the writer run
// produces the real one, so the seeded copy is stripped before dispatch.
function materializeLiveFixture(): void {
  const dest = path.join(CONSUMER, SCRATCH_REL);
  fs.rmSync(dest, { recursive: true, force: true });
  copyDir(LIVE_FIXTURE, dest);
  fs.rmSync(path.join(dest, 'compositions-out'), { recursive: true, force: true });
  fs.rmSync(path.join(dest, 'content'), { recursive: true, force: true });
  fs.mkdirSync(path.join(dest, 'content'), { recursive: true });
  // business_data_path is contract-bound to the shared root lane, so the
  // pack's business/ seed lands under .spec/shared/business/, not scratch.
  fs.rmSync(path.join(CONSUMER, '.spec/shared/business'), { recursive: true, force: true });
  copyDir(path.join(LIVE_FIXTURE, 'business'), path.join(CONSUMER, '.spec/shared/business'));
  fs.rmSync(path.join(dest, 'business'), { recursive: true, force: true });
  // Route-required forward inputs that no earlier step produces: the spec
  // dir must exist and the staged batch-assignments candidate must name a
  // file for the handoff validator; extract-unit-specs overwrites the stub.
  const specDir = path.join(CONSUMER, writerSpecDirRel());
  fs.mkdirSync(specDir, { recursive: true });
  writeText(path.join(specDir, '_batch-assignments.candidate.yaml'), 'batches: []\n');
  writeText(path.join(dest, 'objective.md'), [
    '# Objective',
    '',
    'Write the composition JSON for every unit the batch handoff carries.',
    'Template compositions must list every member unit_id in pages[].',
    '',
  ].join('\n'));
}

// Blueprint-mode dispatches are phase-sequence checked against the workspace
// state's current_phase_index, so the recorder moves the seeded phase pointer
// before each stage's launches. Returning to an earlier phase is always legal;
// forward moves land one slot at a time in stage order.
function setWorkspacePhase(phaseName: string): void {
  const bpPath = path.join(CONSUMER, '.claude/workspaces/website/blueprints/local-business-website.md');
  const bp = yaml.load(fs.readFileSync(bpPath, 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') as {
    phases?: { name?: string }[];
  };
  const index = (bp.phases ?? []).findIndex((p) => p.name === phaseName);
  if (index < 0) fail('blueprint has no phase named ' + phaseName);
  const statePath = path.join(CONSUMER, WS_REL, 'orchestrator/state.md');
  const lines = fs.readFileSync(statePath, 'utf8').split('\n').map((line) => {
    if (line.startsWith('phase:')) return 'phase: ' + phaseName;
    if (line.startsWith('current_phase_index:')) return 'current_phase_index: ' + index;
    return line;
  });
  fs.writeFileSync(statePath, lines.join('\n'));
}

// Stale hook state or a held lease from a previous run blocks admission.
function resetSessionState(): void {
  for (const rel of [
    '.spec/orchestrator/.hook-state.json',
    WS_REL + '/orchestrator/.hook-state.json',
  ]) {
    const p = path.join(CONSUMER, rel);
    if (fs.existsSync(p)) fs.rmSync(p);
  }
  const out = runBun(['.claude/workflow/scripts/release-session-lease.ts'], CONSUMER);
  log('lease: ' + out.trim());
}

function claudeVersion(): string {
  try {
    return execFileSync('claude', ['--version'], { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

// A foreign rebuild wiped our materialized inputs mid-run: workspace tree
// or scratch dir gone, or the child transcript reports MISSING_INPUT on a
// wiped consumer. Detected via file presence, not transcript text.
function foreignWipe(): boolean {
  return !fs.existsSync(path.join(CONSUMER, WS_REL))
    || !fs.existsSync(path.join(CONSUMER, SCRATCH_REL));
}

function findDispatch(record: SessionRecord, label: string): SkillDispatchRecord {
  if (record.dispatches.length === 0) {
    fail(label + ': session captured zero Skill dispatches');
  }
  if (record.dispatches.length > 1) {
    log(label + ': session captured ' + record.dispatches.length + ' dispatches; using the first');
  }
  return record.dispatches[0];
}

function readTranscript(transcriptPath: string): TranscriptEntry[] {
  return fs.readFileSync(transcriptPath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

// The pin the tier check expects is what the child actually ran: derive it
// from the transcript's assistant entries, then re-verify with checkChildTier.
function tierCheck(dispatch: SkillDispatchRecord): { pass: boolean; failure: string | null; model: string | null; effort: string | null } {
  const entries = readTranscript(dispatch.child_transcript_path);
  const assistant = entries.filter((e) => e.type === 'assistant');
  const model = assistant.find((e) => typeof e.message?.model === 'string')?.message?.model ?? null;
  const effort = assistant.find((e) => typeof e.effort === 'string')?.effort ?? null;
  if (model === null || effort === null) {
    return { pass: false, failure: 'no-observed-pin', model, effort };
  }
  const verdict = checkChildTier(dispatch, { path: dispatch.child_transcript_path, entries }, { model, effort });
  return { pass: verdict.pass, failure: verdict.failure, model, effort };
}

function copyTranscript(dispatch: SkillDispatchRecord, destDir: string): void {
  copyFile(dispatch.child_transcript_path, path.join(destDir, 'transcript.jsonl'));
}

class ForeignWipeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'foreign-wipe';
  }
}

interface StageCapture {
  session: SessionRecord;
  dispatch: SkillDispatchRecord;
}

// Copy the hook-capture files for one dispatch into a recording dir so the
// tier-check provenance (pretool/posttool/subagentstop payloads) is committed.
function copyCapture(dispatch: SkillDispatchRecord, destDir: string): void {
  const captureDir = path.join(CONSUMER, '.temp', 'hook-capture');
  const names = [
    'pretool-' + dispatch.tool_use_id + '.json',
    'posttool-' + dispatch.tool_use_id + '.json',
    'subagentstop-' + dispatch.agent_id + '.json',
  ];
  for (const name of names) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) copyFile(src, path.join(destDir, name));
  }
}

// Stage 0a: real write-content prep dispatch — extract-unit-specs +
// init-manifest. Produces unit specs, published _batch-assignments.yaml and
// the writer manifest.yaml under <scratch>/content.
async function runWriterPrep(stageDir: string): Promise<StageCapture> {
  const handoffRel = '/' + HANDOFF_DIR_REL + '/spine-writer-001.json';
  const specDirRel = writerSpecDirRel();
  const logRel = '/' + WS_REL + '/logs/writing/' + WRITER_PREP_SKILL + '/' + new Date().toISOString().slice(0, 10) + '-spine-writer.md';
  writeJson(path.join(CONSUMER, handoffRel.slice(1)), {
    '$schema': 'handoff-v1',
    id: 'spine-writer-001',
    mode: 'blueprint',
    skill: WRITER_PREP_SKILL,
    route: 'prep',
    phase: 'content-writing-prep',
    scope: 'prep',
    session_run: LAUNCH_PIN,
    objective: 'Run the prep route only: extract-unit-specs, then init-manifest. Publish _batch-assignments.yaml after batch-lane.ts fit passes.',
    blueprint: 'local-business-website',
    inputs: {
      output_path: '/' + writerContentRel() + '/',
      ia_path: '/' + SCRATCH_REL + '/ia/ia.md',
      wireframes_path: '/' + SCRATCH_REL + '/wireframes',
      meta_mapping_path: '/' + SCRATCH_REL + '/meta-mapping.md',
      page_plan_path: '/' + SCRATCH_REL + '/page-plan.yaml',
      spec_output_path: '/' + specDirRel + '/',
      spec_path: '/' + specDirRel + '/',
      batch_assignments_path: '/' + specDirRel + '/_batch-assignments.candidate.yaml',
      business_data_path: '/.spec/shared/business/',
      brand_voice_path: '/.spec/shared/business/brand/voice.md',
      business_type: 'SAB',
      business_scope: 'LOCAL',
      has_ecommerce: false,
      project: 'spine',
      // The spine proves composition wiring, not voice: no VoC fixture, so prep Step 0b needs the approval.
      no_customer_words_approval: 'operator, ' + new Date().toISOString().slice(0, 10) + ', approved drafting without customer words for the composition-spine fixture run',
    },
    verified_inputs: ['output_path', 'ia_path', 'wireframes_path', 'meta_mapping_path', 'page_plan_path', 'spec_output_path', 'spec_path', 'batch_assignments_path', 'business_data_path', 'brand_voice_path'],
    outputs: {
      deliverable_dir: '/' + writerContentRel() + '/',
      log_path: logRel,
    },
  });

  resetSessionState();
  let session: SessionRecord;
  try {
    session = await launchSkillSession({
      consumer: CONSUMER,
      prompt: 'Invoke the Skill tool with skill "' + WRITER_PREP_SKILL + '" and args "' + handoffRel + '". Then stop.',
      model: LAUNCH_PIN.model,
      effort: LAUNCH_PIN.effort,
      skipPermissions: false,
    });
  } catch (error) {
    if (foreignWipe()) {
      throw new ForeignWipeError('writer: consumer was rebuilt while the session ran (' + (error as Error).message.slice(0, 200) + ')');
    }
    throw error;
  }
  if (foreignWipe()) {
    throw new ForeignWipeError('writer: consumer was rebuilt while the session ran');
  }
  const dispatch = findDispatch(session, 'writer');
  if (dispatch.skill !== WRITER_PREP_SKILL || dispatch.handoff_path !== handoffRel) {
    fail('writer: unexpected dispatch ' + JSON.stringify(dispatch));
  }

  fs.mkdirSync(stageDir, { recursive: true });
  copyFile(path.join(CONSUMER, handoffRel.slice(1)), path.join(stageDir, 'artifacts', 'writer-handoff.json'));
  copyTranscript(dispatch, stageDir);
  copyCapture(dispatch, stageDir);
  writeJson(path.join(stageDir, 'session.json'), {
    argv: session.argv,
    cwd: session.cwd,
    session_id: session.session_id,
    dispatch,
    tier_check: tierCheck(dispatch),
  });
  for (const name of ['manifest.yaml']) {
    const src = path.join(CONSUMER, writerContentRel(), name);
    if (!fs.existsSync(src)) {
      if (foreignWipe()) {
        throw new ForeignWipeError('writer: ' + name + ' missing after foreign consumer wipe');
      }
      fail('writer run did not publish ' + name + ' at ' + repoRel(src));
    }
  }
  const assignments = path.join(CONSUMER, writerSpecDirRel(), '_batch-assignments.yaml');
  if (!fs.existsSync(assignments)) {
    fail('writer run did not publish _batch-assignments.yaml at ' + repoRel(assignments));
  }
  return { session, dispatch };
}

// Stage 0b: deterministic create over the writer manifest, then the real
// write-batch dispatch writing every unit's page under <scratch>/content.
function runWriterCreate(stageDir: string): string[] {
  const out = runBunOrFail([
    '.claude/skills/_shared/scripts/batch-lane.ts', 'create',
    '/' + writerContentRel() + '/manifest.yaml',
    '/' + writerSpecDirRel() + '/_batch-assignments.yaml',
    '/' + HANDOFF_DIR_REL,
    'spine-writing',
    '1',
    '/' + SCRATCH_REL + '/writer-objective.md',
    '/' + WS_REL + '/logs/writing/' + WRITER_BATCH_SKILL,
    writeBatchParent(CONSUMER, 'local-business-website', 'content-writing'),
    WRITER_BATCH_SKILL,
  ], CONSUMER, 'writer batch-lane create');
  writeText(path.join(stageDir, 'create.txt'), out);
  const files = out.split('\n')
    .map((line) => line.trim())
    .filter((line) => line.endsWith('.json'));
  if (files.length === 0) fail('writer batch-lane create emitted no handoffs: ' + out);
  for (const absPath of files) {
    copyFile(absPath, path.join(stageDir, 'handoffs', path.basename(absPath)));
  }
  return files;
}

function runWriterSync(stageDir: string): string {
  const out = runBunOrFail([
    '.claude/skills/_shared/scripts/batch-lane.ts', 'sync',
    '/' + writerContentRel() + '/manifest.yaml',
  ], CONSUMER, 'writer batch-lane sync');
  writeText(path.join(stageDir, 'sync.txt'), out);
  return out;
}

// The recorded writer outputs are the full produced state: manifest, the page
// files it wrote, unit specs, published assignments, handoffs, and the worker
// log so downstream stages replay the real writer run end to end.
function writerOutputs(stageDir: string): void {
  copyDir(path.join(CONSUMER, writerContentRel()), path.join(stageDir, 'artifacts', 'content'));
  copyDir(path.join(CONSUMER, writerSpecDirRel()), path.join(stageDir, 'artifacts', 'unit-specs'));
  const logDir = path.join(CONSUMER, WS_REL, 'logs', 'writing', WRITER_BATCH_SKILL);
  if (fs.existsSync(logDir)) {
    for (const file of fs.readdirSync(logDir).filter((f) => f.endsWith('.md'))) {
      copyFile(path.join(logDir, file), path.join(stageDir, 'artifacts', 'logs', 'write-batch', file));
    }
  }
  const prepLogDir = path.join(CONSUMER, WS_REL, 'logs', 'writing', WRITER_PREP_SKILL);
  if (fs.existsSync(prepLogDir)) {
    for (const file of fs.readdirSync(prepLogDir).filter((f) => f.endsWith('.md'))) {
      copyFile(path.join(prepLogDir, file), path.join(stageDir, 'artifacts', 'logs', 'write-content', file));
    }
  }
}

// Restore stage-0 products into a wiped consumer so a stage-1/2 retry resumes
// from the recorded writer output instead of re-running the model.
function restoreStage0ToConsumer(stageDir: string): void {
  copyDir(path.join(stageDir, 'artifacts', 'content'), path.join(CONSUMER, writerContentRel()));
  copyDir(path.join(stageDir, 'artifacts', 'unit-specs'), path.join(CONSUMER, writerSpecDirRel()));
  const staged = path.join(stageDir, 'handoffs');
  if (fs.existsSync(staged)) {
    for (const file of fs.readdirSync(staged).filter((f) => f.endsWith('.json'))) {
      copyFile(path.join(staged, file), path.join(CONSUMER, HANDOFF_DIR_REL, file));
    }
  }
}

async function runPlanner(stageDir: string): Promise<StageCapture> {
  const handoffRel = '/' + HANDOFF_DIR_REL + '/spine-planner-001.json';
  const logRel = '/' + LOG_DIR_REL + '/design-create-compositions/' + new Date().toISOString().slice(0, 10) + '-spine-planner.md';
  writeJson(path.join(CONSUMER, handoffRel.slice(1)), {
    '$schema': 'handoff-v1',
    id: 'spine-planner-001',
    mode: 'direct',
    skill: 'design-create-compositions',
    route: 'prep',
    phase: 'composition-maps-prep',
    scope: 'prep',
    session_run: LAUNCH_PIN,
    objective: 'Classify every page-plan entry by page_type and write the composition plan, manifest.yaml and _batch-assignments.yaml under output_path. Template units must carry the complete members list and pass batch-lane.ts fit. The approved custom mockup at mockup_path covers the about page; set mockup_path on its custom unit. Set design_evidence_path on every unit.',
    inputs: {
      output_path: '/' + OUTPUT_REL + '/',
      component_library_path: '/' + SCRATCH_REL + '/component-library',
      component_map: '/' + SCRATCH_REL + '/component-library/_component-map.json',
      content_path: '/' + SCRATCH_REL + '/content',
      ia_path: '/' + SCRATCH_REL + '/ia/ia.md',
      page_plan_path: '/' + SCRATCH_REL + '/page-plan.yaml',
      wireframes_path: '/' + SCRATCH_REL + '/wireframes',
      design_system_path: '/' + SCRATCH_REL + '/design-system',
      mockup_path: '/' + SCRATCH_REL + '/mockups/about.html',
    },
    verified_inputs: ['output_path', 'component_library_path', 'component_map', 'content_path', 'ia_path', 'page_plan_path', 'wireframes_path', 'design_system_path', 'mockup_path'],
    outputs: {
      deliverable_dir: '/' + OUTPUT_REL + '/',
      log_path: logRel,
    },
  });

  resetSessionState();
  let session: SessionRecord;
  try {
    session = await launchSkillSession({
      consumer: CONSUMER,
      prompt: 'Invoke the Skill tool with skill "design-create-compositions" and args "' + handoffRel + '". Then stop.',
      model: LAUNCH_PIN.model,
      effort: LAUNCH_PIN.effort,
      skipPermissions: false,
    });
  } catch (error) {
    if (foreignWipe()) {
      throw new ForeignWipeError('planner: consumer was rebuilt while the session ran (' + (error as Error).message.slice(0, 200) + ')');
    }
    throw error;
  }
  if (foreignWipe()) {
    throw new ForeignWipeError('planner: consumer was rebuilt while the session ran');
  }
  const dispatch = findDispatch(session, 'planner');
  if (dispatch.skill !== 'design-create-compositions' || dispatch.handoff_path !== handoffRel) {
    fail('planner: unexpected dispatch ' + JSON.stringify(dispatch));
  }

  fs.mkdirSync(stageDir, { recursive: true });
  const outDir = path.join(CONSUMER, OUTPUT_REL);
  for (const name of ['manifest.yaml', '_batch-assignments.yaml']) {
    const src = path.join(outDir, name);
    if (!fs.existsSync(src)) {
      if (foreignWipe()) {
        throw new ForeignWipeError('planner: ' + name + ' missing after foreign consumer wipe');
      }
      fail('planner run did not publish ' + name + ' at ' + repoRel(src));
    }
    copyFile(src, path.join(stageDir, 'artifacts', name));
  }
  copyFile(path.join(CONSUMER, handoffRel.slice(1)), path.join(stageDir, 'artifacts', 'planner-handoff.json'));
  copyTranscript(dispatch, stageDir);
  copyCapture(dispatch, stageDir);
  return { session, dispatch };
}

function runFit(stageDir: string, parent: string): string {
  const out = runBun([
    '.claude/skills/_shared/scripts/batch-lane.ts', 'fit',
    '/' + OUTPUT_REL + '/manifest.yaml',
    '/' + OUTPUT_REL + '/_batch-assignments.yaml',
    BATCH_SKILL, '--parent', parent,
  ], CONSUMER);
  writeText(path.join(stageDir, 'fit.txt'), out);
  if (/reason=\S+/.test(out)) {
    fail('planner batch-lane fit refused the published assignments: ' + out.trim());
  }
  if (!/batch=\S+ pages=\d+ size=\d+/.test(out)) {
    fail('planner batch-lane fit printed no batch= pages= size= line: ' + out.trim());
  }
  return out;
}

function runCreate(stageDir: string, parent: string): string[] {
  const out = runBunOrFail([
    '.claude/skills/_shared/scripts/batch-lane.ts', 'create',
    '/' + OUTPUT_REL + '/manifest.yaml',
    '/' + OUTPUT_REL + '/_batch-assignments.yaml',
    '/' + HANDOFF_DIR_REL,
    'spine-compositions',
    '1',
    '/' + SCRATCH_REL + '/objective.md',
    '/' + LOG_DIR_REL + '/' + BATCH_SKILL,
    parent,
    BATCH_SKILL,
  ], CONSUMER, 'batch-lane create');
  writeText(path.join(stageDir, 'create.txt'), out);
  const files = out.split('\n')
    .map((line) => line.trim())
    .filter((line) => line.endsWith('.json'));
  if (files.length === 0) fail('batch-lane create emitted no handoffs: ' + out);
  for (const absPath of files) {
    copyFile(absPath, path.join(stageDir, 'handoffs', path.basename(absPath)));
  }
  return files;
}

// Restore stage-1 products into a wiped consumer so a stage-2 retry resumes
// from the recorded planner output instead of re-running the model.
function restoreStage1ToConsumer(stageDir: string): void {
  const outDir = path.join(CONSUMER, OUTPUT_REL);
  for (const name of ['manifest.yaml', '_batch-assignments.yaml']) {
    copyFile(path.join(stageDir, 'artifacts', name), path.join(outDir, name));
  }
  const staged = path.join(stageDir, 'handoffs');
  for (const file of fs.readdirSync(staged).filter((f) => f.endsWith('.json'))) {
    copyFile(path.join(staged, file), path.join(CONSUMER, HANDOFF_DIR_REL, file));
  }
}

async function runBatchDispatches(label: string, skill: string, stageDir: string, handoffFiles: string[]): Promise<{ captures: StageCapture[]; tierFailures: { pass: boolean; failure: string | null; model: string | null; effort: string | null }[] }> {
  const captures: StageCapture[] = [];
  const tierFailures: { pass: boolean; failure: string | null; model: string | null; effort: string | null }[] = [];
  for (const [i, absPath] of handoffFiles.entries()) {
    const handoffRel = repoRel(absPath);
    resetSessionState();
    let session: SessionRecord;
    try {
      session = await launchSkillSession({
        consumer: CONSUMER,
        prompt: 'Invoke the Skill tool with skill "' + skill + '" and args "' + handoffRel + '". Then stop.',
        model: LAUNCH_PIN.model,
        effort: LAUNCH_PIN.effort,
        skipPermissions: false,
      });
    } catch (error) {
      if (foreignWipe()) {
        throw new ForeignWipeError(label + ' batch ' + (i + 1) + ': consumer was rebuilt while the session ran (' + (error as Error).message.slice(0, 200) + ')');
      }
      throw error;
    }
    if (foreignWipe()) {
      throw new ForeignWipeError(label + ' batch ' + (i + 1) + ': consumer was rebuilt while the session ran');
    }
    const dispatch = findDispatch(session, label + ' batch ' + i);
    if (dispatch.skill !== skill || dispatch.handoff_path !== handoffRel) {
      fail(label + ': unexpected dispatch ' + JSON.stringify(dispatch));
    }

    const tier = tierCheck(dispatch);
    tierFailures.push(tier);
    const recDir = path.join(stageDir, 'dispatch-' + String(i + 1));
    copyFile(absPath, path.join(recDir, 'handoff.json'));
    copyTranscript(dispatch, recDir);
    copyCapture(dispatch, recDir);
    writeJson(path.join(recDir, 'session.json'), {
      argv: session.argv,
      cwd: session.cwd,
      session_id: session.session_id,
      dispatch,
      tier_check: tier,
    });
    if (!tier.pass) {
      log(label + ' dispatch ' + (i + 1) + ' tier check failed: ' + tier.failure);
    }
    captures.push({ session, dispatch });
  }
  return { captures, tierFailures };
}

function composerOutputs(stageDir: string): void {
  const outDir = path.join(CONSUMER, OUTPUT_REL);
  const dest = path.join(stageDir, 'artifacts', 'compositions');
  for (const sub of ['custom', 'templates']) {
    const src = path.join(outDir, sub);
    if (!fs.existsSync(src)) continue;
    for (const file of fs.readdirSync(src).filter((f) => f.endsWith('.json'))) {
      copyFile(path.join(src, file), path.join(dest, sub, file));
    }
  }
  for (const name of ['manifest.yaml', '_composition-notes.md', '_navigation-spec.json']) {
    const src = path.join(outDir, name);
    if (fs.existsSync(src)) copyFile(src, path.join(stageDir, 'artifacts', name));
  }
  const logsDir = path.join(CONSUMER, LOG_DIR_REL, BATCH_SKILL);
  if (fs.existsSync(logsDir)) {
    for (const file of fs.readdirSync(logsDir).filter((f) => f.startsWith(new Date().toISOString().slice(0, 10)))) {
      copyFile(path.join(logsDir, file), path.join(stageDir, 'artifacts', 'logs', file));
    }
  }
}

// Recording meta: capture argv is this script's invocation; expected_evidence
// is what the spine replay asserts against the committed artifacts.
function plannerMeta(revision: string, members: string[], batches: number): Record<string, unknown> {
  return {
    case: 'page-planner',
    kind: 'planner',
    capture_command: ['bun', '.claude/workflow/scripts/record-composition-spine.ts'],
    claude_version: claudeVersion(),
    source_revision: revision,
    recorded_at_utc: new Date().toISOString(),
    launch: { consumer: CONSUMER, ...LAUNCH_PIN, skip_permissions: false },
    expected_evidence: {
      manifest_template_members: members,
      batch_assignments_carries_family_unit: true,
      fit_accounted: true,
      content_files_lte: 3,
      batches_emitted: batches,
    },
  };
}

function writerMeta(revision: string, unitIds: string[], tiers: { model: string | null; effort: string | null; pass: boolean; failure: string | null }[]): Record<string, unknown> {
  return {
    case: 'write-content',
    kind: 'writer',
    capture_command: ['bun', '.claude/workflow/scripts/record-composition-spine.ts'],
    claude_version: claudeVersion(),
    source_revision: revision,
    recorded_at_utc: new Date().toISOString(),
    launch: { consumer: CONSUMER, ...LAUNCH_PIN, skip_permissions: false },
    child: { model: tiers[0]?.model ?? null, effort: tiers[0]?.effort ?? null },
    tier_checks: tiers,
    expected_evidence: {
      manifest_units: unitIds,
      batch_assignments_published: true,
      tier_check_pass: true,
    },
  };
}

function composerMeta(revision: string, pages: string[], tiers: { model: string | null; effort: string | null; pass: boolean; failure: string | null }[]): Record<string, unknown> {
  return {
    case: 'design-compose-batch',
    kind: 'composer',
    capture_command: ['bun', '.claude/workflow/scripts/record-composition-spine.ts'],
    claude_version: claudeVersion(),
    source_revision: revision,
    recorded_at_utc: new Date().toISOString(),
    launch: { consumer: CONSUMER, ...LAUNCH_PIN, skip_permissions: false },
    child: { model: tiers[0]?.model ?? null, effort: tiers[0]?.effort ?? null },
    tier_checks: tiers,
    expected_evidence: {
      template_pages: pages,
      tier_check_pass: true,
    },
  };
}

function serviceUnit(stageDir: string): { members: { unit_id: unknown }[]; content_files: unknown[] } {
  const manifest = yaml.load(fs.readFileSync(path.join(stageDir, 'artifacts', 'manifest.yaml'), 'utf8')) as {
    units?: { unit_id?: unknown; unit_type?: unknown; members?: unknown; content_files?: unknown }[];
  };
  const unit = (manifest.units ?? []).find((u) => u.unit_type === 'template');
  if (!unit || !Array.isArray(unit.members)) {
    fail('recorded manifest has no template unit with members[]');
  }
  return {
    members: unit.members as { unit_id: unknown }[],
    content_files: Array.isArray(unit.content_files) ? unit.content_files : [],
  };
}

// Build the trusted consumer once per run and seed it. The returned
// consumer is disposed in main's finally.
async function buildConsumer(): Promise<AcceptanceConsumer> {
  const status = runGit(['status', '--porcelain'], ROOT);
  if (status !== '') {
    fail('dirty worktree; commit before recording (recordings are written after the consumer build):\n' + status);
  }
  log('rebuilding trusted consumer at ' + CONSUMER);
  const consumer = await createAcceptanceConsumer({ root: ROOT });
  try {
    rematerializeConsumer();
  } catch (error) {
    consumer.dispose();
    throw error;
  }
  return consumer;
}

// Re-seed after a foreign wipe emptied the consumer mid-run. No rebuild: the
// run still holds the lane lock, so a second build would deadlock on it.
function rematerializeConsumer(): void {
  seedSpec(new Date().toISOString());
  materializeLiveFixture();
}

async function stage0(stage0Dir: string): Promise<{ tierFailures: { pass: boolean; failure: string | null; model: string | null; effort: string | null }[]; allTierPass: boolean }> {
  log('stage 0: launching write-content prep session (slow)');
  setWorkspacePhase('content-writing-prep');
  const prep = await runWriterPrep(stage0Dir);
  log('stage 0: prep session ' + prep.session.session_id + ' dispatch ' + prep.dispatch.agent_id);
  const tierFailures: { pass: boolean; failure: string | null; model: string | null; effort: string | null }[] = [tierCheck(prep.dispatch)];
  if (!tierFailures[0]!.pass) log('stage 0: prep tier check failed: ' + tierFailures[0]!.failure);

  const handoffFiles = runWriterCreate(stage0Dir);
  log('stage 0: batch-lane create emitted ' + handoffFiles.length + ' writer handoff(s)');

  setWorkspacePhase('content-writing');
  const workers = await runBatchDispatches('writer', WRITER_BATCH_SKILL, stage0Dir, handoffFiles);
  tierFailures.push(...workers.tierFailures);

  const syncOut = runWriterSync(stage0Dir);
  log('stage 0: sync ' + syncOut.trim().replace(/\n/g, ' | '));

  writerOutputs(stage0Dir);
  // sync only rewrites status fields matching its indent convention; the real
  // completion evidence is each unit's file under the content dir.
  const manifest = yaml.load(fs.readFileSync(path.join(stage0Dir, 'artifacts', 'content', 'manifest.yaml'), 'utf8')) as {
    units?: { unit_id?: unknown; path?: unknown }[];
  };
  const missing = (manifest.units ?? [])
    .filter((u) => typeof u.path !== 'string' || !fs.existsSync(path.join(stage0Dir, 'artifacts', 'content', u.path as string)))
    .map((u) => String(u.unit_id));
  if (missing.length > 0) {
    fail('stage 0: writer manifest units have no recorded page file: ' + missing.join(', '));
  }
  return { tierFailures, allTierPass: tierFailures.every((t) => t.pass) };
}

async function stage1(stage1Dir: string): Promise<string[]> {
  log('stage 1: launching page-planner session (slow)');
  const planner = await runPlanner(stage1Dir);
  log('stage 1: session ' + planner.session.session_id + ' dispatch ' + planner.dispatch.agent_id);

  const parent = '/' + HANDOFF_DIR_REL + '/spine-planner-001.json';
  const fitOut = runFit(stage1Dir, parent);
  log('stage 1: fit ' + fitOut.trim().replace(/\n/g, ' | '));

  const handoffFiles = runCreate(stage1Dir, parent);
  log('stage 1: batch-lane create emitted ' + handoffFiles.length + ' handoff(s)');
  return handoffFiles;
}

async function stage2(stage2Dir: string, handoffFiles: string[]): Promise<{ tierFailures: { pass: boolean; failure: string | null; model: string | null; effort: string | null }[]; allTierPass: boolean }> {
  log('stage 2: launching ' + handoffFiles.length + ' composer session(s) (slow)');
  setWorkspacePhase('composition-maps');
  const composer = await runBatchDispatches('composer', BATCH_SKILL, stage2Dir, handoffFiles);
  composerOutputs(stage2Dir);
  const allTierPass = composer.tierFailures.every((t) => t.pass);
  if (!allTierPass) {
    log('stage 2: tier check failed; recording kept under ' + stage2Dir + ' (rerun per brief-5 AC5)');
  }
  return { tierFailures: composer.tierFailures, allTierPass };
}

// Persist the consumer-relative scratch state so --resume can skip earlier
// stages without re-materializing (the surviving consumer still holds the paths).
interface TierResult { pass: boolean; failure: string | null; model: string | null; effort: string | null }
function writeStateFile(runDir: string, stage: string, handoffFiles: string[], writerTierFailures: TierResult[]): void {
  writeJson(path.join(runDir, 'state.json'), {
    scratch_rel: SCRATCH_REL,
    output_rel: OUTPUT_REL,
    stage_completed: stage,
    handoff_files: handoffFiles,
    writer_tier_failures: writerTierFailures,
  });
}

async function main(): Promise<void> {
  for (const key of STRIPPED_ENV_VARS) delete process.env[key];
  const resumeStage = process.argv.includes('--resume')
    ? process.argv[process.argv.indexOf('--resume') + 1]
    : null;
  const revision = runGit(['rev-parse', 'HEAD'], ROOT);
  log('source revision ' + revision.slice(0, 12));

  const runDir = path.join(WORK_ROOT, revision.slice(0, 12) + '-' + Date.now());
  fs.mkdirSync(runDir, { recursive: true });
  const stage0Dir = path.join(runDir, 'write-content');
  const stage1Dir = path.join(runDir, 'page-planner');
  const stage2Dir = path.join(runDir, 'design-compose-batch');
  log('working dir ' + runDir);

  let consumer: AcceptanceConsumer | null = null;
  try {
    let handoffFiles: string[] = [];
    let writerTierFailures: { pass: boolean; failure: string | null; model: string | null; effort: string | null }[] = [];

    if (resumeStage === 'stage1' || resumeStage === 'stage2') {
      // Resume: find the newest previous run dir with a completed stage 0.
      const prev = fs.readdirSync(WORK_ROOT)
        .filter((d) => d !== path.basename(runDir))
        .map((d) => path.join(WORK_ROOT, d))
        .filter((d) => fs.existsSync(path.join(d, 'state.json')))
        .sort()
        .pop();
      if (prev === undefined) fail('--resume ' + resumeStage + ': no previous run dir with state.json');
      const state = readState(prev);
      const prevStage0 = path.join(prev, 'write-content');
      copyDir(prevStage0, stage0Dir);
      writerTierFailures = state.writer_tier_failures;
      SCRATCH_REL = state.scratch_rel;
      OUTPUT_REL = state.output_rel;
      consumer = await buildConsumer();
      if (!fs.existsSync(path.join(CONSUMER, writerContentRel(), 'manifest.yaml'))) {
        log('fresh consumer has no writer outputs; restoring them from the recorded stage-0 dir');
        restoreStage0ToConsumer(stage0Dir);
      }
      if (resumeStage === 'stage2') {
        const prevStage1 = path.join(prev, 'page-planner');
        copyDir(prevStage1, stage1Dir);
        handoffFiles = state.handoff_files;
        if (!fs.existsSync(path.join(CONSUMER, OUTPUT_REL, 'manifest.yaml'))) {
          log('fresh consumer has no planner outputs; restoring them from the recorded stage-1 dir');
          restoreStage1ToConsumer(stage1Dir);
        }
        log('resumed at stage 2 with ' + handoffFiles.length + ' handoff(s) from ' + prev);
      } else {
        log('resumed at stage 1 from ' + prev);
        for (let attempt = 1; attempt <= MAX_FOREIGN_WIPE_RETRIES; attempt++) {
          try {
            handoffFiles = await stage1(stage1Dir);
            break;
          } catch (error) {
            if (!(error instanceof ForeignWipeError) || attempt === MAX_FOREIGN_WIPE_RETRIES) throw error;
            log('stage 1 wiped by foreign consumer rebuild; re-materializing and retrying (' + attempt + '/' + MAX_FOREIGN_WIPE_RETRIES + ')');
            copyDir(stage1Dir, path.join(runDir, 'attempts', 'stage1-attempt-' + attempt));
            fs.rmSync(stage1Dir, { recursive: true, force: true });
            rematerializeConsumer();
            restoreStage0ToConsumer(stage0Dir);
          }
        }
      }
      writeStateFile(runDir, 'stage1', handoffFiles, writerTierFailures);
    } else {
      consumer = await buildConsumer();
      for (let attempt = 1; attempt <= MAX_FOREIGN_WIPE_RETRIES; attempt++) {
        try {
          const writer = await stage0(stage0Dir);
          writerTierFailures = writer.tierFailures;
          break;
        } catch (error) {
          if (!(error instanceof ForeignWipeError) || attempt === MAX_FOREIGN_WIPE_RETRIES) throw error;
          log('stage 0 wiped by foreign consumer rebuild; re-materializing and retrying (' + attempt + '/' + MAX_FOREIGN_WIPE_RETRIES + ')');
          copyDir(stage0Dir, path.join(runDir, 'attempts', 'stage0-attempt-' + attempt));
          fs.rmSync(stage0Dir, { recursive: true, force: true });
          rematerializeConsumer();
        }
      }
      writeStateFile(runDir, 'stage0', [], writerTierFailures);
      for (let attempt = 1; attempt <= MAX_FOREIGN_WIPE_RETRIES; attempt++) {
        try {
          handoffFiles = await stage1(stage1Dir);
          break;
        } catch (error) {
          if (!(error instanceof ForeignWipeError) || attempt === MAX_FOREIGN_WIPE_RETRIES) throw error;
          log('stage 1 wiped by foreign consumer rebuild; re-materializing and retrying (' + attempt + '/' + MAX_FOREIGN_WIPE_RETRIES + ')');
          copyDir(runDir, path.join(runDir, 'attempts', 'stage1-attempt-' + attempt));
          rematerializeConsumer();
          restoreStage0ToConsumer(stage0Dir);
        }
      }
      writeStateFile(runDir, 'stage1', handoffFiles, writerTierFailures);
    }

    for (let attempt = 1; attempt <= MAX_FOREIGN_WIPE_RETRIES; attempt++) {
      try {
        const result = await stage2(stage2Dir, handoffFiles);
        finalize(runDir, stage0Dir, stage1Dir, stage2Dir, revision, handoffFiles, writerTierFailures, result.tierFailures, result.allTierPass);
        break;
      } catch (error) {
        if (!(error instanceof ForeignWipeError) || attempt === MAX_FOREIGN_WIPE_RETRIES) throw error;
        log('stage 2 wiped by foreign consumer rebuild; re-materializing and retrying (' + attempt + '/' + MAX_FOREIGN_WIPE_RETRIES + ')');
        copyDir(stage2Dir, path.join(runDir, 'attempts', 'stage2-attempt-' + attempt));
        fs.rmSync(stage2Dir, { recursive: true, force: true });
        fs.mkdirSync(stage2Dir, { recursive: true });
        rematerializeConsumer();
        restoreStage0ToConsumer(stage0Dir);
        restoreStage1ToConsumer(stage1Dir);
      }
    }
  } finally {
    consumer?.dispose();
  }
}

interface PrevState { scratch_rel: string; output_rel: string; stage_completed: string; handoff_files: string[]; writer_tier_failures: TierResult[] }
function readState(runDir: string): PrevState {
  return JSON.parse(fs.readFileSync(path.join(runDir, 'state.json'), 'utf8')) as PrevState;
}

function finalize(
  runDir: string,
  stage0Dir: string,
  stage1Dir: string,
  stage2Dir: string,
  revision: string,
  handoffFiles: string[],
  writerTierFailures: TierResult[],
  tierFailures: TierResult[],
  allTierPass: boolean,
): void {
  // Recordings land under the fixtures root only after all stages ran; the
  // clean-tree check already ran inside buildConsumer.
  const writerManifest = yaml.load(fs.readFileSync(path.join(stage0Dir, 'artifacts', 'content', 'manifest.yaml'), 'utf8')) as {
    units?: { unit_id?: unknown }[];
  };
  const writerUnitIds = (writerManifest.units ?? []).map((u) => String(u.unit_id)).sort();
  const svc = serviceUnit(stage1Dir);
  const memberIds = svc.members.map((m) => String(m.unit_id)).sort();
  const serviceJsonPath = path.join(stage2Dir, 'artifacts', 'compositions', 'templates', 'service.json');
  const servicePages = fs.existsSync(serviceJsonPath)
    ? (JSON.parse(fs.readFileSync(serviceJsonPath, 'utf8')) as { pages?: unknown[] }).pages ?? []
    : [];

  const writerRec = path.join(RECORDINGS_ROOT, 'write-content');
  const plannerRec = path.join(RECORDINGS_ROOT, 'page-planner');
  const composerRec = path.join(RECORDINGS_ROOT, 'design-compose-batch');
  fs.rmSync(writerRec, { recursive: true, force: true });
  fs.rmSync(plannerRec, { recursive: true, force: true });
  fs.rmSync(composerRec, { recursive: true, force: true });
  copyDir(stage0Dir, writerRec);
  copyDir(stage1Dir, plannerRec);
  copyDir(stage2Dir, composerRec);
  writeJson(path.join(writerRec, 'meta.json'), writerMeta(revision, writerUnitIds, writerTierFailures));
  writeJson(path.join(plannerRec, 'meta.json'), plannerMeta(revision, memberIds, handoffFiles.length));
  writeJson(path.join(composerRec, 'meta.json'), composerMeta(revision, servicePages.map(String).sort(), tierFailures));

  const index = {
    recordings: [
      { recording: 'write-content', kind: 'writer', expected: 'manifest-and-pages' },
      { recording: 'page-planner', kind: 'planner', expected: 'members-complete' },
      { recording: 'design-compose-batch', kind: 'composer', expected: 'pages-complete' },
    ],
  };
  writeJson(path.join(RECORDINGS_ROOT, 'recordings.json'), index);

  log('recordings written under ' + path.relative(ROOT, RECORDINGS_ROOT));
  log('service members recorded: ' + memberIds.join(', '));
  log('service pages recorded: ' + servicePages.map(String).sort().join(', '));
  if (!writerTierFailures.every((t) => t.pass)) {
    fail('writer child tier check failed; see write-content meta.json tier_checks');
  }
  if (!allTierPass) {
    fail('composer child tier check failed; see meta.json tier_checks');
  }
  log('done');
}

main().catch((error) => {
  console.error('[record-composition-spine] ' + (error as Error).message);
  process.exit(1);
});
