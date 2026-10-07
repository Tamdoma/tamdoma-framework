#!/usr/bin/env bun
/**
 * RECORD COMPOSITION SPINE - records the two live composition-spine runs
 * (plan D6/D7, brief-5): stage 1 is a real page-planner run of
 * design-create-compositions on the committed live fixture pack, stage 2 a
 * real design-compose-batch run consuming the planner's manifest and
 * _batch-assignments. Both go through launchSkillSession with
 * skipPermissions:false against the trusted consumer
 * .temp/proof-34b/consumer; the composer's child transcript is tier-checked
 * with checkChildTier.
 *
 * The consumer is rebuilt from this worktree's HEAD with
 * createAcceptanceConsumer (requires a clean worktree; --no-rebuild reuses
 * the existing consumer for reruns). Committed recordings are written last
 * under .claude/hooks/tests/fixtures/composition-spine/recordings/ so the
 * clean-tree check still precedes every write. Working evidence lands under
 * .temp/composition-spine-record/ during the run.
 *
 * Usage:
 *   bun .claude/workflow/scripts/record-composition-spine.ts
 *   bun .claude/workflow/scripts/record-composition-spine.ts --no-rebuild
 */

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
} from './lib/context-acceptance-consumer';

const ROOT = path.resolve(__dirname, '../../..');
const LIVE_FIXTURE = path.join(ROOT, '.claude/hooks/tests/fixtures/composition-spine/live');
const RECORDINGS_ROOT = path.join(ROOT, '.claude/hooks/tests/fixtures/composition-spine/recordings');
const WORK_ROOT = path.join(ROOT, '.temp/composition-spine-record');
const CONSUMER = CONSUMER_ROOT;

const WORKSPACE = 'spine';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const SCRATCH_REL = '.temp/composition-spine';
const OUTPUT_REL = SCRATCH_REL + '/compositions-out';
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const LOG_DIR_REL = WS_REL + '/logs/design';
const BATCH_SKILL = 'design-compose-batch';
const LAUNCH_PIN = { model: 'claude-sonnet-5-5', effort: 'medium' };

const STRIPPED_ENV_VARS = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

function fail(message: string): never {
  console.error('[record-composition-spine] ' + message);
  process.exit(1);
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
// pack stays canonical; the consumer copy is the run's working input.
function materializeLiveFixture(): void {
  const dest = path.join(CONSUMER, SCRATCH_REL);
  fs.rmSync(dest, { recursive: true, force: true });
  copyDir(LIVE_FIXTURE, dest);
  fs.rmSync(path.join(dest, 'compositions-out'), { recursive: true, force: true });
  writeText(path.join(dest, 'objective.md'), [
    '# Objective',
    '',
    'Write the composition JSON for every unit the batch handoff carries.',
    'Template compositions must list every member unit_id in pages[].',
    '',
  ].join('\n'));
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
    objective: 'Classify every IA page by pageType and write the composition plan, manifest.yaml and _batch-assignments.yaml under output_path. Template units must carry the complete members list and pass batch-lane.ts fit.',
    inputs: {
      output_path: '/' + OUTPUT_REL + '/',
      component_library_path: '/' + SCRATCH_REL + '/component-library',
      component_map: '/' + SCRATCH_REL + '/component-library/_component-map.json',
      content_path: '/' + SCRATCH_REL + '/content',
      ia_path: '/' + SCRATCH_REL + '/ia/ia.md',
      design_system_path: '/' + SCRATCH_REL + '/design-system',
    },
    verified_inputs: ['output_path', 'component_library_path', 'component_map', 'content_path', 'ia_path', 'design_system_path'],
    outputs: {
      deliverable_dir: '/' + OUTPUT_REL + '/',
      log_path: logRel,
    },
  });

  resetSessionState();
  const session = await launchSkillSession({
    consumer: CONSUMER,
    prompt: 'Invoke the Skill tool with skill "design-create-compositions" and args "' + handoffRel + '". Then stop.',
    model: LAUNCH_PIN.model,
    effort: LAUNCH_PIN.effort,
    skipPermissions: false,
  });
  const dispatch = findDispatch(session, 'planner');
  if (dispatch.skill !== 'design-create-compositions' || dispatch.handoff_path !== handoffRel) {
    fail('planner: unexpected dispatch ' + JSON.stringify(dispatch));
  }

  fs.mkdirSync(stageDir, { recursive: true });
  const outDir = path.join(CONSUMER, OUTPUT_REL);
  for (const name of ['manifest.yaml', '_batch-assignments.yaml']) {
    const src = path.join(outDir, name);
    if (!fs.existsSync(src)) {
      fail('planner run did not publish ' + name + ' at ' + repoRel(src));
    }
    copyFile(src, path.join(stageDir, 'artifacts', name));
  }
  copyFile(path.join(CONSUMER, handoffRel.slice(1)), path.join(stageDir, 'artifacts', 'planner-handoff.json'));
  copyTranscript(dispatch, stageDir);
  copyCapture(dispatch, stageDir);
  return { session, dispatch };
}

function runFit(stageDir: string): string {
  const out = runBun([
    '.claude/skills/_shared/scripts/batch-lane.ts', 'fit',
    '/' + OUTPUT_REL + '/manifest.yaml',
    '/' + OUTPUT_REL + '/_batch-assignments.yaml',
    BATCH_SKILL,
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

function runCreate(stageDir: string): string[] {
  const out = runBunOrFail([
    '.claude/skills/_shared/scripts/batch-lane.ts', 'create',
    '/' + OUTPUT_REL + '/manifest.yaml',
    '/' + OUTPUT_REL + '/_batch-assignments.yaml',
    '/' + HANDOFF_DIR_REL,
    'spine-compositions',
    '1',
    '/' + SCRATCH_REL + '/objective.md',
    '/' + LOG_DIR_REL + '/' + BATCH_SKILL,
    'composition-maps',
    BATCH_SKILL,
  ], CONSUMER, 'batch-lane create');
  writeText(path.join(stageDir, 'create.txt'), out);
  const files = out.split('\n')
    .map((line) => line.trim())
    .filter((line) => /\.json \d+$/.test(line))
    .map((line) => line.split(' ')[0]);
  if (files.length === 0) fail('batch-lane create emitted no handoffs: ' + out);
  return files;
}

async function runComposer(stageDir: string, handoffFiles: string[]): Promise<{ captures: StageCapture[]; tierFailures: { pass: boolean; failure: string | null; model: string | null; effort: string | null }[] }> {
  const captures: StageCapture[] = [];
  const tierFailures: { pass: boolean; failure: string | null; model: string | null; effort: string | null }[] = [];
  for (const [i, absPath] of handoffFiles.entries()) {
    const handoffRel = repoRel(absPath);
    resetSessionState();
    const session = await launchSkillSession({
      consumer: CONSUMER,
      prompt: 'Invoke the Skill tool with skill "' + BATCH_SKILL + '" and args "' + handoffRel + '". Then stop.',
      model: LAUNCH_PIN.model,
      effort: LAUNCH_PIN.effort,
      skipPermissions: false,
    });
    const dispatch = findDispatch(session, 'composer batch ' + i);
    if (dispatch.skill !== BATCH_SKILL || dispatch.handoff_path !== handoffRel) {
      fail('composer: unexpected dispatch ' + JSON.stringify(dispatch));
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
      log('composer dispatch ' + (i + 1) + ' tier check failed: ' + tier.failure);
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

async function main(): Promise<void> {
  for (const key of STRIPPED_ENV_VARS) delete process.env[key];
  const rebuild = !process.argv.includes('--no-rebuild');

  if (rebuild) {
    const status = runGit(['status', '--porcelain'], ROOT);
    if (status !== '') {
      fail('dirty worktree; commit before recording (recordings are written after the consumer build):\n' + status);
    }
  }
  const revision = runGit(['rev-parse', 'HEAD'], ROOT);
  log('source revision ' + revision.slice(0, 12));

  if (rebuild) {
    log('rebuilding trusted consumer at ' + CONSUMER);
    await createAcceptanceConsumer({ root: ROOT });
  } else if (!fs.existsSync(path.join(CONSUMER, '.claude'))) {
    fail('--no-rebuild given but no consumer at ' + CONSUMER);
  }

  const runDir = path.join(WORK_ROOT, revision.slice(0, 12) + '-' + Date.now());
  fs.mkdirSync(runDir, { recursive: true });
  const stage1Dir = path.join(runDir, 'page-planner');
  const stage2Dir = path.join(runDir, 'design-compose-batch');
  log('working dir ' + runDir);

  const nowIso = new Date().toISOString();
  seedSpec(nowIso);
  materializeLiveFixture();

  log('stage 1: launching page-planner session (slow)');
  const planner = await runPlanner(stage1Dir);
  log('stage 1: session ' + planner.session.session_id + ' dispatch ' + planner.dispatch.agent_id);

  const fitOut = runFit(stage1Dir);
  log('stage 1: fit ' + fitOut.trim().replace(/\n/g, ' | '));

  const handoffFiles = runCreate(stage1Dir);
  log('stage 1: batch-lane create emitted ' + handoffFiles.length + ' handoff(s)');

  log('stage 2: launching ' + handoffFiles.length + ' composer session(s) (slow)');
  const composer = await runComposer(stage2Dir, handoffFiles);
  composerOutputs(stage2Dir);
  const allTierPass = composer.tierFailures.every((t) => t.pass);
  if (!allTierPass) {
    log('stage 2: tier check failed; recording kept under ' + stage2Dir + ' (rerun per brief-5 AC5)');
  }

  // Everything below commits to the recordings root only after the runs are
  // done; the clean-tree check already ran above.
  const svc = serviceUnit(stage1Dir);
  const memberIds = svc.members.map((m) => String(m.unit_id)).sort();
  const serviceJsonPath = path.join(stage2Dir, 'artifacts', 'compositions', 'templates', 'service.json');
  const servicePages = fs.existsSync(serviceJsonPath)
    ? (JSON.parse(fs.readFileSync(serviceJsonPath, 'utf8')) as { pages?: unknown[] }).pages ?? []
    : [];

  const plannerRec = path.join(RECORDINGS_ROOT, 'page-planner');
  const composerRec = path.join(RECORDINGS_ROOT, 'design-compose-batch');
  fs.rmSync(plannerRec, { recursive: true, force: true });
  fs.rmSync(composerRec, { recursive: true, force: true });
  copyDir(stage1Dir, plannerRec);
  copyDir(stage2Dir, composerRec);
  writeJson(path.join(plannerRec, 'meta.json'), plannerMeta(revision, memberIds, handoffFiles.length));
  writeJson(path.join(composerRec, 'meta.json'), composerMeta(revision, servicePages.map(String).sort(), composer.tierFailures));

  const index = {
    recordings: [
      { recording: 'page-planner', kind: 'planner', expected: 'members-complete' },
      { recording: 'design-compose-batch', kind: 'composer', expected: 'pages-complete' },
    ],
  };
  writeJson(path.join(RECORDINGS_ROOT, 'recordings.json'), index);

  log('recordings written under ' + path.relative(ROOT, RECORDINGS_ROOT));
  log('service members recorded: ' + memberIds.join(', '));
  log('service pages recorded: ' + servicePages.map(String).sort().join(', '));
  if (!allTierPass) {
    fail('composer child tier check failed; see meta.json tier_checks');
  }
  log('done');
}

main().catch((error) => fail((error as Error).message));
