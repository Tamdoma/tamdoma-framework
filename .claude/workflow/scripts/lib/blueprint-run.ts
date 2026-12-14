/**
 * blueprint-run — real blueprint dispatch helpers for the
 * formspark-build-wiring F3 proof repair.
 *
 * One trusted consumer per case (path-keyed trust survives rebuilds), the
 * consumer's workspace + blueprint state entered through the real
 * enter-blueprint script, and each dev-build-astro route dispatched as a
 * blueprint handoff through a headless `claude -p` session whose Skill call
 * is captured by the hook-trace machinery. Batch handoffs come from the real
 * batch-lane.ts create; the runner writes only the fixture surface a real
 * build would have received from earlier phases (planted Astro project,
 * composition maps, writer census, business lane).
 */

import { writeBatchParent } from './batch-parent';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { createAcceptanceConsumer, releaseConsumerMutex, adoptReusedConsumer, CONSUMER_ROOT, type AcceptanceConsumer } from './context-acceptance-consumer';
import { launchSkillSession, type SessionRecord } from './session-trace';

export const PROOF34B_ROOT = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b';
const CONSUMER_PHASE_ACTOR = '.claude/hooks/infrastructure/phase-actor.ts';

export interface BlueprintConsumer {
  consumer: AcceptanceConsumer;
  workspace: string;
  blueprint: string;
  phases: string[];
}

function runBun(consumerRoot: string, script: string): string {
  const out = Bun.spawnSync(['bun', '-e', script], { cwd: consumerRoot, stdout: 'pipe', stderr: 'pipe' });
  if (out.exitCode !== 0) {
    throw new Error('blueprint-run: bun -e failed: ' + out.stderr.toString().slice(0, 400));
  }
  return out.stdout.toString().trim();
}

export function blueprintPhases(consumerRoot: string): string[] {
  const script = 'import { readEffectivePhases } from ' + JSON.stringify(path.join(consumerRoot, CONSUMER_PHASE_ACTOR)) + ';\n'
    + 'const r = readEffectivePhases();\n'
    + 'if (r.status !== "resolved") { console.error(JSON.stringify(r)); process.exit(1); }\n'
    + 'console.log(JSON.stringify(r.phases.map((p: { name: string }) => p.name)));';
  return JSON.parse(runBun(consumerRoot, script)) as string[];
}

// Same sentinel dance as run-context-acceptance: root state names the active
// workspace, enter-blueprint writes the workspace-scoped execution state and
// resets the root sentinel, so the workspace is asserted twice.
function activateWorkspace(consumerRoot: string, workspace: string): void {
  const template = path.join(consumerRoot, '.claude', 'workflow', '.spec-template');
  const specRoot = path.join(consumerRoot, '.spec');
  if (!fs.existsSync(path.join(specRoot, 'config.md')) && fs.existsSync(template)) {
    fs.cpSync(template, specRoot, { recursive: true });
  }
  const statePath = path.join(specRoot, 'orchestrator', 'state.md');
  const text = fs.existsSync(statePath) ? fs.readFileSync(statePath, 'utf8') : '---\nworkspace: ' + workspace + '\n---\n';
  if (new RegExp('^workspace:[ \\t]*' + workspace + '\\s*$', 'm').test(text)) return;
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const next = /^workspace:/m.test(text)
    ? text.replace(/^workspace:.*$/m, 'workspace: ' + workspace)
    : text.replace(/^---\s*\n/, '---\nworkspace: ' + workspace + '\n');
  fs.writeFileSync(statePath, next);
}

function enterBlueprint(consumerRoot: string, blueprint: string, workspace: string, bindings?: Record<string, string>): void {
  const wsState = path.join(consumerRoot, '.spec', 'workspaces', workspace, 'orchestrator', 'state.md');
  const existing = fs.existsSync(wsState) ? fs.readFileSync(wsState, 'utf8') : '';
  if (/^blueprint:\s*\S/m.test(existing) && bindings === undefined) return;
  const argv = ['bun', '.claude/workflow/scripts/enter-blueprint.ts', blueprint];
  for (const [key, value] of Object.entries(bindings ?? {})) {
    argv.push('--bind', key + '=' + value);
  }
  const out = Bun.spawnSync(argv, {
    cwd: consumerRoot, stdout: 'pipe', stderr: 'pipe',
  });
  if (out.exitCode !== 0) {
    throw new Error('blueprint-run: enter-blueprint refused ' + blueprint + ': '
      + (out.stderr.toString() + out.stdout.toString()).slice(0, 500));
  }
}

// Build a trusted consumer at `root` and put it in blueprint mode. When the
// caller passes reuse:true the folder is left as-is (rerun legs share one
// consumer); otherwise the whole folder is rebuilt from HEAD.
export async function ensureBlueprintConsumer(opts: {
  root: string;
  workspace: string;
  blueprint: string;
  bindings?: Record<string, string>;
  reuse?: boolean;
  env?: Record<string, string | undefined>;
}): Promise<BlueprintConsumer> {
  let consumer: AcceptanceConsumer;
  if (opts.reuse === true && fs.existsSync(path.join(opts.root, '.spec'))) {
    let revision = 'unknown';
    try {
      revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: opts.root, encoding: 'utf8' }).trim();
    } catch { /* unborn consumer git */ }
    const env: Record<string, string> = {};
    for (const [key, value] of Object.entries(process.env)) if (value !== undefined) env[key] = value;
    consumer = adoptReusedConsumer(opts.root, revision, env);
  } else {
    consumer = await createAcceptanceConsumer({ consumerRoot: opts.root, env: opts.env });
  }
  activateWorkspace(consumer.root, opts.workspace);
  enterBlueprint(consumer.root, opts.blueprint, opts.workspace, opts.bindings);
  clearManualEntryGate(opts.root);
  activateWorkspace(consumer.root, opts.workspace);
  return { consumer, workspace: opts.workspace, blueprint: opts.blueprint, phases: blueprintPhases(consumer.root) };
}

export function releaseBlueprintConsumer(bc: BlueprintConsumer): void {
  releaseConsumerMutex(bc.consumer.root);
}

// Blueprint entry arms manual+checkpoint phases (skill: manual + checkpoint:
// true, e.g. project-init) as an operator gate. Proof lanes cannot answer
// checkpoint prompts, so the armed gate blocks every Skill dispatch and the
// whole walk dies before its first leg. Clear the armed gate after entry:
// this does not advance the phase pointer, and each handoff's skipped_phases
// already orders the dispatched legs regardless of the saved phase.
function clearManualEntryGate(consumerRoot: string): void {
  const script = 'import { clearCheckpointGate } from '
    + JSON.stringify(path.join(consumerRoot, '.claude/hooks/infrastructure/hook-state-checkpoint.ts'))
    + ';\nclearCheckpointGate();';
  runBun(consumerRoot, script);
}

// Pool roots persist untracked residue across cases (.spec deliverables,
// logs, unit outcomes, built sites). Each real case starts from a clean
// slate so stale artifacts cannot satisfy assertions or collide with fresh
// dispatch windows.
export function wipeCaseResidue(consumerRoot: string, workspace: string, siteRel: string, projectName: string): void {
  const wipe = [
    siteRel,
    '.temp/f3-handoffs',
    '.temp/f3-fixtures',
    '.temp/formspark-proof',
    '.temp/formspark-build-wiring-proof',
    '.spec/development/logs',
    '.spec/workspaces/' + workspace + '/deliverables',
    '.spec/workspaces/' + workspace + '/context/development/' + projectName,
    '.spec/shared/business/integrations/formspark.yaml',
  ];
  for (const rel of wipe) {
    const abs = path.join(consumerRoot, rel);
    if (fs.existsSync(abs)) fs.rmSync(abs, { recursive: true });
  }
}

// Re-enter the active blueprint with new bindings (the real
// /admin-select-blueprint re-entry for a bound walk) and refresh the resolved
// phase list on the handle.
export function rebindBlueprint(bc: BlueprintConsumer, bindings: Record<string, string>): void {
  activateWorkspace(bc.consumer.root, bc.workspace);
  enterBlueprint(bc.consumer.root, bc.blueprint, bc.workspace, bindings);
  // Re-entry re-arms the manual checkpoint phase; clear it again or every
  // later dispatch is denied at the gate (real-offer-chain leg 2+).
  clearManualEntryGate(bc.consumer.root);
  activateWorkspace(bc.consumer.root, bc.workspace);
  bc.phases = blueprintPhases(bc.consumer.root);
}

export function skippedPhaseNames(bc: BlueprintConsumer, target: string): string[] {
  const index = bc.phases.indexOf(target);
  if (index === -1) throw new Error('blueprint-run: phase ' + target + ' not in ' + bc.blueprint + ': ' + bc.phases.join(','));
  return bc.phases.slice(0, index);
}

export interface BlueprintHandoffSpec {
  id: string;
  skill: string;
  phase: string;
  inputs: Record<string, unknown>;
  logRel: string;
  deliverableDirRel?: string;
  objective?: string;
  skipBlueprintGate?: boolean;
}

// One blueprint-mode handoff in the shape the orchestrator emits: verified
// inputs, spec-rooted log path, user_confirmation, and skipped_phases so the
// phase-sequence gate admits a mid-blueprint entry.
export function makeBlueprintHandoff(bc: BlueprintConsumer, spec: BlueprintHandoffSpec): Record<string, unknown> {
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: spec.id,
    skill: spec.skill,
    mode: 'blueprint',
    blueprint: bc.blueprint,
    phase: spec.phase,
    workspace: bc.workspace,
    inputs: spec.inputs,
    verified_inputs: Object.keys(spec.inputs),
    outputs: {
      log_path: spec.logRel,
      ...(spec.deliverableDirRel !== undefined ? { deliverable_dir: spec.deliverableDirRel } : {}),
    },
    user_confirmation: { proceed: true },
    ...(spec.objective !== undefined ? { objective: spec.objective } : {}),
  };
  if (spec.skipBlueprintGate !== true) {
    handoff.skipped_phases = skippedPhaseNames(bc, spec.phase);
  }
  return handoff;
}

export function writeHandoff(consumerRoot: string, dirRel: string, handoff: Record<string, unknown>): string {
  const rel = dirRel + '/' + String(handoff.id) + '.json';
  const abs = path.join(consumerRoot, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2) + '\n');
  return rel;
}

// Dispatch one skill through a headless session. skipPermissions stays
// default (skip) because assembled workers write files and run package
// commands; Skill dispatches are still captured by the hook trace.
function releaseLease(consumerRoot: string): void {
  Bun.spawnSync(['bun', '.claude/workflow/scripts/release-session-lease.ts'], {
    cwd: consumerRoot, stdout: 'pipe', stderr: 'pipe',
  });
}

export async function dispatchSkill(
  bc: BlueprintConsumer,
  skill: string,
  handoffRel: string,
  extraEnv?: Record<string, string>,
): Promise<SessionRecord> {
  const prompt = 'Invoke the Skill tool with skill "' + skill + '" and args "' + handoffRel + '". '
    + 'When a hook blocks your run-log write, fix the log: keep it under 2400 characters and list '
    + 'only subroutine ids that exist as files under the skill subroutines directory in local_plans. '
    + 'Retry the write until it lands. Then stop.';
  try {
    return await launchSkillSession({
      consumer: bc.consumer.root,
      prompt,
      model: 'claude-sonnet-5-5',
      effort: 'medium',
      env: { CALL_LOG: bc.consumer.root + '/.temp/formspark-proof/call-log.jsonl', ...extraEnv },
    });
  } finally {
    releaseLease(bc.consumer.root);
  }
}

// A prompt-only session for blueprint phases whose skill is `internal`
// (pre-deploy validation runs as an orchestrator step, not a Skill dispatch).
// Returns the record plus the session's transcript text for assertions.
export async function dispatchPrompt(
  bc: BlueprintConsumer,
  prompt: string,
  extraEnv?: Record<string, string>,
): Promise<{ record: SessionRecord; transcript: string }> {
  let record: SessionRecord;
  try {
    record = await launchSkillSession({
      consumer: bc.consumer.root,
      prompt,
      model: 'claude-sonnet-5-5',
      effort: 'medium',
      env: { CALL_LOG: bc.consumer.root + '/.temp/formspark-proof/call-log.jsonl', ...extraEnv },
    });
  } finally {
    releaseLease(bc.consumer.root);
  }
  return { record, transcript: sessionTranscriptText(bc.consumer.root, record.session_id) };
}

// Prompt sessions carry no handoff, so their writes to deliverables/ have no
// declared output window — orchestrator-write blocks them regardless of
// agent_id. Open one directly in the consumer hook state before launching;
// this mirrors what a Skill dispatch would register for the same path.
export function openProofOutputWindow(bc: BlueprintConsumer, key: string, directoryRoots: string[]): void {
  const handoffRel = '.temp/f3-handoffs/' + key + '.json';
  const handoffAbs = path.join(bc.consumer.root, handoffRel);
  fs.mkdirSync(path.dirname(handoffAbs), { recursive: true });
  fs.writeFileSync(handoffAbs, JSON.stringify({
    $schema: 'handoff-v1', id: key, skill: 'proof-window', mode: 'blueprint',
    blueprint: bc.blueprint, phase: 'pre-deploy-validation', workspace: bc.workspace,
    inputs: {}, verified_inputs: [], outputs: { log_path: '/.spec/development/logs/proof-window/' + key + '.md' },
    user_confirmation: { proceed: true },
  }, null, 2));
  const script = `
import { mutateHookStateStrict } from './.claude/hooks/infrastructure/hook-state';
const key = '.temp/f3-handoffs/${key}.json';
mutateHookStateStrict((state) => {
  state.active_declared_output_windows = state.active_declared_output_windows || {};
  state.active_declared_output_windows[key] = {
    handoff_path: key,
    exact_paths: [],
    directory_roots: ${JSON.stringify(directoryRoots)},
    business_paths: [],
    opened_at: Date.now(),
    expires_at: Date.now() + 30 * 60 * 1000,
  };
});
console.log('window opened');`;
  const out = Bun.spawnSync(['bun', '-e', script], {
    cwd: bc.consumer.root,
    env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: path.join(bc.consumer.root, '.spec') },
    stdout: 'pipe', stderr: 'pipe',
  });
  if (out.exitCode !== 0) throw new Error('openProofOutputWindow: ' + out.stderr.toString().slice(0, 300));
}

const PROJECTS_DIR = path.join(os.homedir(), '.claude', 'projects');

export function transcriptPathFor(consumerRoot: string, sessionId: string): string | null {
  // Claude project dirs encode cwd with both '/' and '.' replaced by '-'.
  const key = consumerRoot.replace(/[/.]/g, '-');
  const dir = path.join(PROJECTS_DIR, key);
  const file = path.join(dir, sessionId + '.jsonl');
  if (fs.existsSync(file)) return file;
  if (!fs.existsSync(dir)) return null;
  const match = fs.readdirSync(dir).find((f) => f.startsWith(sessionId));
  return match === undefined ? null : path.join(dir, match);
}

// Concatenate the readable text of a session/child transcript (jsonl of
// messages with content blocks); used for HALT/FAIL/WARN assertions.
export function transcriptText(jsonlPath: string): string {
  const out: string[] = [];
  for (const line of fs.readFileSync(jsonlPath, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    try {
      const row = JSON.parse(line) as {
        type?: string;
        message?: { content?: unknown };
        content?: unknown;
      };
      const content = row.message?.content ?? row.content;
      const blocks = Array.isArray(content) ? content : [{ text: typeof content === 'string' ? content : '' }];
      for (const block of blocks as Array<{ type?: string; text?: string; content?: unknown; name?: string }>) {
        if (typeof block.text === 'string') out.push(block.text);
        if (block.type === 'tool_result') {
          const inner = Array.isArray(block.content) ? block.content : [];
          for (const part of inner as Array<{ text?: string }>) {
            if (typeof part.text === 'string') out.push(part.text);
          }
        }
        if (block.type === 'tool_use') out.push(JSON.stringify(block));
      }
    } catch {
      // non-JSON line; skip
    }
  }
  return out.join('\n');
}

export function sessionTranscriptText(consumerRoot: string, sessionId: string): string {
  const file = transcriptPathFor(consumerRoot, sessionId);
  if (file === null) return '';
  return transcriptText(file);
}

// Pull every child transcript (Skill subagent) text for a session.
export function dispatchTranscriptText(record: SessionRecord): string {
  return record.dispatches
    .map((d) => (fs.existsSync(d.child_transcript_path) ? transcriptText(d.child_transcript_path) : ''))
    .join('\n');
}

export function consumerPath(bc: BlueprintConsumer, rel: string): string {
  return path.join(bc.consumer.root, rel.replace(/^\//, ''));
}

export function consumerExists(bc: BlueprintConsumer, rel: string): boolean {
  return fs.existsSync(consumerPath(bc, rel));
}

export function consumerRead(bc: BlueprintConsumer, rel: string): string {
  return fs.readFileSync(consumerPath(bc, rel), 'utf8');
}

export function consumerWrite(bc: BlueprintConsumer, rel: string, content: string): void {
  const abs = consumerPath(bc, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

export function archiveFile(bc: BlueprintConsumer, rel: string, caseDir: string): string | null {
  const abs = consumerPath(bc, rel);
  if (!fs.existsSync(abs)) return null;
  const name = rel.replace(/^\.temp\//, '').replace(/^\.spec\//, 'spec-').replace(/[\/]/g, '__');
  fs.copyFileSync(abs, path.join(caseDir, name));
  return name;
}

// Run the consumer's real batch-lane create, returning the emitted handoff
// relative paths (sorted). Mirrors the orchestrator's dispatch-time step.
export function createBatchHandoffs(bc: BlueprintConsumer, spec: {
  manifestRel: string;
  assignmentsRel: string;
  handoffDirRel: string;
  idPrefix: string;
  round: string;
  objectiveRel: string;
  logDirRel: string;
  phase: string;
  skill: string;
}): string[] {
  const dir = consumerPath(bc, spec.handoffDirRel);
  const before = new Set(fs.existsSync(dir) ? fs.readdirSync(dir) : []);
  const out = Bun.spawnSync(['bun', '.claude/skills/_shared/scripts/batch-lane.ts', 'create',
    spec.manifestRel, spec.assignmentsRel, spec.handoffDirRel,
    spec.idPrefix, spec.round, spec.objectiveRel,
    spec.logDirRel, writeBatchParent(bc.consumer.root, bc.blueprint, spec.phase), spec.skill], { cwd: bc.consumer.root, stdout: 'pipe', stderr: 'pipe' });
  if (out.exitCode !== 0) {
    throw new Error('blueprint-run: batch-lane create refused: ' + out.stderr.toString().slice(0, 800)
      + out.stdout.toString().slice(0, 400));
  }
  // Only handoffs this invocation created belong to this leg; the dir
  // persists between legs and stale files would be redispatched.
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && !before.has(f)).sort();
  // batch-lane emits the envelope but never stamps skipped_phases; the
  // orchestrator attaches them at dispatch, so the runner does the same here.
  const skips = skippedPhaseNames(bc, spec.phase);
  for (const f of files) {
    const file = path.join(dir, f);
    const handoff = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
    handoff.skipped_phases = skips;
    fs.writeFileSync(file, JSON.stringify(handoff, null, 2) + '\n');
  }
  return files.map((f) => spec.handoffDirRel + '/' + f);
}

// Re-derive each manifest unit's status from the outcome store — the
// orchestrator's sync step between batch dispatch and finalize.
export function syncBatchManifest(bc: BlueprintConsumer, manifestRel: string): void {
  const out = Bun.spawnSync(['bun', '.claude/skills/_shared/scripts/batch-lane.ts', 'sync', manifestRel],
    { cwd: bc.consumer.root, stdout: 'pipe', stderr: 'pipe' });
  if (out.exitCode !== 0) {
    throw new Error('blueprint-run: batch-lane sync refused: ' + out.stderr.toString().slice(0, 500));
  }
}

// The posttool evaluator fires once at dispatch-complete; when the worker's
// log lands after it, the recorded attempt stays unresolved and the recorder
// is idempotent per (request, attempt, unit) — re-running the same handoff
// is a no-op. Re-record under a fresh attempt id so the disposition
// reconciles, mirroring a retry attempt on the same request.
export function reevaluateBatchOutcome(bc: BlueprintConsumer, batchHandoffRel: string, logRel: string): void {
  const handoff = JSON.parse(consumerRead(bc, batchHandoffRel)) as Record<string, unknown>;
  handoff.id = String(handoff.id) + '-reeval';
  // The batch's declared log_path already holds a DONE log by the time a
  // re-eval dispatches. Give the re-eval its own log path: each attempt's
  // log stays whole as its own evidence, and posttool credits only a log
  // written after its dispatch opened.
  const outputs = handoff.outputs as Record<string, unknown> | undefined;
  if (outputs && typeof outputs.log_path === 'string' && outputs.log_path.endsWith('.md')) {
    outputs.log_path = outputs.log_path.replace(/\.md$/, '-reeval.md');
  }
  const reevalRel = batchHandoffRel.replace(/\.json$/, '') + '-reeval.json';
  consumerWrite(bc, reevalRel, JSON.stringify(handoff, null, 2) + '\n');
  const expr = [
    "const { evaluateAttempt } = require('./.claude/skills/_shared/scripts/unit-outcomes');",
    `evaluateAttempt(${JSON.stringify(reevalRel)}, ${JSON.stringify(logRel)});`,
  ].join(' ');
  const out = Bun.spawnSync(['bun', '-e', expr], { cwd: bc.consumer.root, stdout: 'pipe', stderr: 'pipe' });
  if (out.exitCode !== 0) {
    throw new Error('blueprint-run: outcome re-eval failed: ' + out.stderr.toString().slice(0, 500));
  }
}
