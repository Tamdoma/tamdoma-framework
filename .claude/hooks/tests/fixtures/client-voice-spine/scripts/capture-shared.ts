/**
 * Helpers shared by the client-voice capture drivers (capture-website.ts,
 * capture-review.ts): consumer prep, real 'claude -p' sessions with the
 * stdout tee, NN-label session recording and the cleanup absence check.
 * Log lines and errors carry the running driver's name.
 *
 * The generic capture machinery (spec roots, workspace state, handoff
 * validation, session lease, recording copies, resolver-draft stage capture)
 * lives in .claude/workflow/scripts/lib/phase-capture.ts and is re-exported
 * below; what stays here is driver-specific (driver name prefix, session spec
 * wrapper, recording writer, cleanup).
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  checkChildTier,
  launchSkillSession,
  type SessionRecord,
  type SkillDispatchRecord,
  type SkillLaunch,
  type TierCheck,
  type TranscriptEntry,
} from '../../../../../workflow/scripts/lib/session-trace';
import type { ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import {
  claudeResultFor,
  CONSUMER_TOKEN,
  declaredPin,
  PARENT,
  readTranscript,
  record,
  releaseSessionLease,
  seedHookState,
  validateHandoff,
  writeJson,
  writeText,
  writeWorkspaceState,
  type CaptureTarget,
  type JsonObject,
} from '../../../../../workflow/scripts/lib/phase-capture';

export * from '../../../../../workflow/scripts/lib/phase-capture';

/** Back-compat name: workspace target with optional bindings and parent pin. */
export type WorkspaceTarget = CaptureTarget;

export const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
export const LANDING_FIXTURE_SOURCE: string = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'client-voice-spine', 'landing-inputs');
const CAPTURE_NAME: string = path.basename(Bun.main, '.ts');

const ALLOWED_MODELS: readonly string[] = ['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-haiku-5-5'];
const STRIPPED_ENV: readonly string[] = [
  'CLAUDE_CODE_SUBAGENT_MODEL',
  'CLAUDE_CODE_SUBAGENT_MODEL_FORCE',
  'CLAUDE_CODE_EFFORT_LEVEL',
  'CLAUDE_PROJECT_DIR',
  'TAMDOMA_TEST_SPEC_ROOT',
];
// Driver-name-prefixed fail/log keep their per-driver prefix; the moved
// helpers above log under [phase-capture].
export class CaptureError extends Error {
  name = 'CaptureError';
}

export function fail(message: string): never {
  throw new CaptureError(CAPTURE_NAME + ': ' + message);
}

export function log(message: string): void {
  console.log('[' + CAPTURE_NAME + '] ' + message);
}

export function argValue(args: readonly string[], flag: string): string | null {
  const index = args.indexOf(flag);
  return index === -1 ? null : (args[index + 1] ?? fail(flag + ' needs a value'));
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export const abs = (rel: string): string => '/' + rel;

/** Every file under `dir` keyed by its path relative to `dir`. */
export function readTree(dir: string, prefix: string = ''): Record<string, string> {
  return Object.fromEntries(
    fs.readdirSync(path.join(dir, prefix)).sort().flatMap((name): [string, string][] => {
      const rel: string = prefix === '' ? name : prefix + '/' + name;
      return fs.statSync(path.join(dir, rel)).isDirectory() ? Object.entries(readTree(dir, rel)) : [[rel, fs.readFileSync(path.join(dir, rel), 'utf8')]];
    }),
  );
}

// ---------------------------------------------------------------------------
// Consumer: settings, env
// ---------------------------------------------------------------------------

export function mergeAvailableModels(consumer: string): void {
  const file = path.join(consumer, '.claude', 'settings.local.json');
  const existing: JsonObject = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as JsonObject) : {};
  writeJson(file, { ...existing, availableModels: [...ALLOWED_MODELS] });
}

export function applySessionEnv(consumer: ReplayConsumer): void {
  Object.assign(process.env, consumer.env);
  for (const key of STRIPPED_ENV) delete process.env[key];
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export interface SessionSpec {
  label: string;
  skill: string;
  pinSkill: string;
  phase: string;
  handoffRel: string;
  handoff: JsonObject | null;
  maxBudgetUsd?: string;
}

/** The exact launch input runSession hands to launchSkillSession: the parent pin, plus the spec budget only when set. */
export function sessionLaunchInput(consumerRoot: string, prompt: string, parent: { model: string; effort: string }, budget: { maxBudgetUsd?: string }): SkillLaunch {
  return { consumer: consumerRoot, prompt, model: parent.model, effort: parent.effort, ...(budget.maxBudgetUsd !== undefined ? { maxBudgetUsd: budget.maxBudgetUsd } : {}) };
}

export interface SessionOutcome {
  label: string;
  skill: string;
  handoff_rel: string;
  expected_child: { model: string; effort: string };
  wall_ms: number;
  total_cost_usd: number | null;
  model_usage: JsonObject | null;
  tier?: TierCheck;
  claude_result: string;
  record: SessionRecord;
}

export async function runSession(consumer: ReplayConsumer, target: WorkspaceTarget, spec: SessionSpec): Promise<SessionOutcome> {
  const root = consumer.root;
  if (spec.handoff !== null) writeJson(path.join(root, spec.handoffRel), spec.handoff);
  validateHandoff(consumer, spec.pinSkill, spec.handoffRel);
  writeWorkspaceState(root, target, spec.phase);
  seedHookState(root, target);
  releaseSessionLease(consumer);

  const prompt = 'Invoke the Skill tool with skill "' + spec.skill + '" and args "/' + spec.handoffRel + '". Then stop.';
  const started = Date.now();
  const session = await launchSkillSession(sessionLaunchInput(root, prompt, PARENT, { maxBudgetUsd: spec.maxBudgetUsd }));
  const wallMs = Date.now() - started;
  const claudeResult = claudeResultFor(root, session.session_id);
  const parsed = JSON.parse(claudeResult) as { total_cost_usd?: number; modelUsage?: JsonObject };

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
    model_usage: parsed.modelUsage ?? null,
    tier,
    claude_result: claudeResult,
    record: session,
  };
}

// ---------------------------------------------------------------------------
// Recording
// ---------------------------------------------------------------------------

export function lastAssistantText(entries: TranscriptEntry[]): string {
  const assistant = entries.filter((entry) => entry.type === 'assistant') as Array<{
    message?: { content?: Array<{ type?: string; text?: string }> };
  }>;
  const last = assistant[assistant.length - 1];
  return (last?.message?.content ?? []).filter((c) => c.type === 'text').map((c) => c.text ?? '').join('\n');
}

export function recordSession(consumer: string, caseDir: string, index: number, outcome: SessionOutcome): void {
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

// ---------------------------------------------------------------------------
// Cleanup and absence check
// ---------------------------------------------------------------------------

export interface EvidenceRootOption {
  readonly evidenceRoot: string;
  readonly callerNamed: boolean;
}

/**
 * Evidence-root precedence for every capture driver: an explicit
 * --evidence-root, then AKROGON_EVIDENCE, then a fresh mkdtemp under
 * os.tmpdir() with the driver's prefix. Only an env-sourced root is
 * created here: akrogon sets the variable and leaves the folder to the
 * command. An env root counts as caller-named, so owned-root cleanup
 * never removes it and failure evidence under it survives the run.
 */
export function resolveEvidenceRoot(explicit: string | null, mkdtempPrefix: string): EvidenceRootOption {
  if (explicit !== null) return { evidenceRoot: path.resolve(explicit), callerNamed: true };
  const envRoot: string | undefined = process.env.AKROGON_EVIDENCE;
  if (envRoot) {
    fs.mkdirSync(envRoot, { recursive: true });
    return { evidenceRoot: path.resolve(envRoot), callerNamed: true };
  }
  return { evidenceRoot: fs.mkdtempSync(path.join(os.tmpdir(), mkdtempPrefix)), callerNamed: false };
}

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

/** Removes `evidenceDir`, then `evidenceRoot` when empty, and the trust entries under the root. */
export function cleanup(evidenceRoot: string, evidenceDir: string): boolean {
  fs.rmSync(evidenceDir, { recursive: true, force: true });
  if (fs.existsSync(evidenceRoot) && fs.readdirSync(evidenceRoot).length === 0) fs.rmSync(evidenceRoot, { recursive: true });
  removeTrustEntries(evidenceRoot);
  const keys = spawnSync('jq', ['-r', '.projects | keys[]', path.join(os.homedir(), '.claude.json')], { encoding: 'utf8' });
  if (keys.status !== 0) {
    console.error('[' + CAPTURE_NAME + '] absence check: jq failed: ' + keys.stderr);
    return false;
  }
  const trusted = keys.stdout.split('\n').filter((key) => key.startsWith(evidenceRoot));
  const evidenceGone = spawnSync('test', ['!', '-e', evidenceDir]).status === 0;
  const rootGone = spawnSync('test', ['!', '-e', evidenceRoot]).status === 0;
  log('absence check: case dir absent=' + evidenceGone + ' evidence root absent=' + rootGone + ' trust entries under root=' + trusted.length);
  return evidenceGone && trusted.length === 0;
}

/**
 * Post-run evidence-root lifecycle for drivers whose consumer trees sit
 * beside kept evidence under one root: clean every consumer dir, then drop
 * an owned (default mkdtemp) root on success or keep it as the failure
 * evidence holder. A caller-named root keeps its remaining evidence. Any
 * failed absence check flips the status to 1.
 */
export function finishEvidenceRun(evidenceRoot: string, consumerDirs: readonly string[], owned: boolean, succeeded: boolean): number {
  let ok = true;
  for (const dir of consumerDirs) ok = cleanup(evidenceRoot, dir) && ok;
  if (succeeded && owned && fs.existsSync(evidenceRoot)) fs.rmSync(evidenceRoot, { recursive: true });
  if (!succeeded && fs.existsSync(evidenceRoot)) log('failure evidence kept at ' + evidenceRoot);
  return ok ? 0 : 1;
}

// `record`, `restore`, `writeJson`, `writeText`, `copyReplacing`,
// `workspaceRel`, `writeSpecRoots`, `writeWorkspaceState`, `seedHookState`,
// `releaseSessionLease`, `validateHandoff`, `declaredPin`, `readTranscript`,
// `claudeResultFor`, `spawnBun`, `runBun`, `ScriptStep`, `BunRun`,
// `frontmatterFile`, `blueprintPhases`, `CONSUMER_TOKEN`, `PARENT`,
// `captureStage`, `StageSpec`, `StagedArtifact`, `CaptureStageResult`,
// `StageSession`, `CaptureTarget`, `loadOperatorValues`, `operatorValuesPath`,
// `Json`, `JsonObject`, `Pin` are re-exported from phase-capture via the
// `export *` above. The imported names are bound here for local use.
