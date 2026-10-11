/**
 * Helpers shared by the client-voice capture drivers (capture-website.ts,
 * capture-review.ts): consumer prep, workspace state, real 'claude -p'
 * sessions with the stdout tee, NN-label session recording and the cleanup
 * absence check. Log lines and errors carry the running driver's name.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as yaml from 'js-yaml';
import {
  checkChildTier,
  launchSkillSession,
  type SessionRecord,
  type SkillDispatchRecord,
  type TranscriptEntry,
} from '../../../../../workflow/scripts/lib/session-trace';
import type { ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import { extractFrontmatter } from '../../../../../hooks/infrastructure/frontmatter-utils';

export const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
export const LANDING_FIXTURE_SOURCE: string = '/home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/fixtures/landing';
const CAPTURE_NAME: string = path.basename(Bun.main, '.ts');

export const PARENT = { model: 'claude-sonnet-5-5', effort: 'high' } as const;
const ALLOWED_MODELS: readonly string[] = ['claude-sonnet-5-5', 'claude-opus-5-5'];
const STRIPPED_ENV: readonly string[] = [
  'CLAUDE_CODE_SUBAGENT_MODEL',
  'CLAUDE_CODE_SUBAGENT_MODEL_FORCE',
  'CLAUDE_CODE_EFFORT_LEVEL',
  'CLAUDE_PROJECT_DIR',
  'TAMDOMA_TEST_SPEC_ROOT',
];
// A capture child that greps the consumer would read the replay tests.
export const REPLAY_TEST_RELS: readonly string[] = [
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

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };
export type Pin = { model: string; effort: string };
/** A blueprint workspace: state lives under .spec/workspaces/<workspace>. */
export type WorkspaceTarget = { workspace: string; blueprint: string };

export interface SessionSpec {
  label: string;
  skill: string;
  pinSkill: string;
  phase: string;
  handoffRel: string;
  handoff: JsonObject | null;
}

export interface SessionOutcome {
  label: string;
  skill: string;
  handoff_rel: string;
  expected_child: Pin;
  wall_ms: number;
  total_cost_usd: number | null;
  model_usage: JsonObject | null;
  claude_result: string;
  record: SessionRecord;
}

export interface ScriptStep {
  label: string;
  argv: string[];
  stdout: string;
}

export interface BunRun {
  status: number;
  stdout: string;
  stderr: string;
}

export class CaptureError extends Error {
  name = 'CaptureError';
}

export function fail(message: string): never {
  throw new CaptureError(CAPTURE_NAME + ': ' + message);
}

export function log(message: string): void {
  console.log('[' + CAPTURE_NAME + '] ' + message);
}

export function writeJson(abs: string, value: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(value, null, 2) + '\n');
}

export function writeText(abs: string, content: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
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
// Path-replacing copies: recordings hold <consumer> instead of the consumer
// root, and seeds from earlier recordings get the root back.
// ---------------------------------------------------------------------------

export const CONSUMER_TOKEN = '<consumer>';

function isText(file: string): boolean {
  return !fs.readFileSync(file).includes(0);
}

export function copyReplacing(src: string, dest: string, from: string, to: string): void {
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

export const record = (consumer: string, src: string, dest: string): void => copyReplacing(src, dest, consumer, CONSUMER_TOKEN);
export const restore = (consumer: string, src: string, dest: string): void => copyReplacing(src, dest, CONSUMER_TOKEN, consumer);

// ---------------------------------------------------------------------------
// Consumer: settings, env, state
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

export function frontmatterFile(body: Record<string, string | number>, title: string): string {
  const lines = Object.entries(body).map(([key, value]) => key + ': ' + String(value));
  return ['---', ...lines, '---', '', '# ' + title, '', ''].join('\n');
}

export const workspaceRel = (target: WorkspaceTarget): string => '.spec/workspaces/' + target.workspace;
const blueprintRel = (target: WorkspaceTarget): string => '.claude/workspaces/' + target.workspace + '/blueprints/' + target.blueprint + '.md';

export function blueprintPhases(consumer: string, target: WorkspaceTarget): { name?: string; inputs?: Record<string, string> }[] {
  const text = fs.readFileSync(path.join(consumer, blueprintRel(target)), 'utf8');
  const front = yaml.load(text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') as { phases?: { name?: string; inputs?: Record<string, string> }[] };
  return front.phases ?? [];
}

function phaseIndex(consumer: string, target: WorkspaceTarget, phase: string): number {
  const index = blueprintPhases(consumer, target).findIndex((p) => p.name === phase);
  if (index < 0) fail('blueprint has no phase named ' + phase);
  return index;
}

export function writeSpecRoots(consumer: string, target: WorkspaceTarget): void {
  const stateHead = { _schema_version: '"1.0.0"', _created_with: '"' + CAPTURE_NAME + '"', last_updated: '"' + new Date().toISOString() + '"' };
  writeText(path.join(consumer, '.spec/config.md'), frontmatterFile({ ...stateHead, mode: 'blueprint', blueprint: target.blueprint }, 'Project Config'));
  writeText(path.join(consumer, '.spec/orchestrator/state.md'), frontmatterFile({ ...stateHead, workspace: target.workspace }, 'Orchestrator State'));
}

export function writeWorkspaceState(consumer: string, target: WorkspaceTarget, phase: string): void {
  writeText(
    path.join(consumer, workspaceRel(target), 'orchestrator/state.md'),
    frontmatterFile(
      {
        _schema_version: '"1.0.0"',
        _created_with: '"' + CAPTURE_NAME + '"',
        workflow_state: 'ready',
        mode: 'blueprint',
        blueprint: target.blueprint,
        phase,
        current_phase_index: phaseIndex(consumer, target, phase),
        active_agent: 'null',
        blocked: 'false',
        blocked_reason: 'null',
        resume_state_path: 'null',
        pending_units: '[]',
        failed_units: '[]',
        selected_extension_ids: '[]',
        last_updated: '"' + new Date().toISOString() + '"',
      },
      'Workspace State - ' + target.workspace,
    ),
  );
}

function seedHookState(consumer: string, target: WorkspaceTarget): void {
  for (const statePath of [
    path.join(consumer, '.spec/orchestrator/.hook-state.json'),
    path.join(consumer, workspaceRel(target), 'orchestrator/.hook-state.json'),
  ]) {
    if (fs.existsSync(statePath)) fs.rmSync(statePath);
  }
}

export function spawnBun(consumer: ReplayConsumer, argv: string[]): BunRun {
  const run = spawnSync('bun', argv, { cwd: consumer.root, env: consumer.env, encoding: 'utf8' });
  return { status: run.status ?? -1, stdout: run.stdout, stderr: run.stderr };
}

export function runBun(consumer: ReplayConsumer, label: string, argv: string[]): ScriptStep {
  const run = spawnBun(consumer, argv);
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
// Sessions
// ---------------------------------------------------------------------------

export function declaredPin(consumer: string, skill: string): Pin {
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

export function readTranscript(file: string): TranscriptEntry[] {
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

export async function runSession(consumer: ReplayConsumer, target: WorkspaceTarget, spec: SessionSpec): Promise<SessionOutcome> {
  const root = consumer.root;
  if (spec.handoff !== null) writeJson(path.join(root, spec.handoffRel), spec.handoff);
  validateHandoff(consumer, spec.pinSkill, spec.handoffRel);
  writeWorkspaceState(root, target, spec.phase);
  seedHookState(root, target);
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
