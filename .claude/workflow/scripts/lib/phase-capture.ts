/**
 * PHASE CAPTURE - one capture stage for a named blueprint phase.
 *
 * captureStage builds the stage's handoff from the real handoff-resolver
 * draft for a named blueprint+phase inside a replay consumer, adds only the
 * recorded operator values (a UserOverlay), stages recorded upstream
 * artifacts into the consumer, and launches a 'claude -p' session through
 * launchSkillSession only when the draft is RESOLVED. A MISSING or AMBIGUOUS
 * draft stops the stage before any launch; the caller records the report.
 *
 * The generic helpers below (consumer spec state, handoff validation,
 * session lease, recording copies) moved here from the client-voice
 * capture-shared.ts so capture drivers and this entry share one copy;
 * capture-shared re-exports them, so driver imports are unchanged.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as yaml from 'js-yaml';
import {
  checkChildTier,
  launchSkillSession,
  type SessionRecord,
  type TranscriptEntry,
} from './session-trace';
import type { ReplayConsumer } from './satellite-replay-consumer';
import { extractFrontmatter } from '../../../hooks/infrastructure/frontmatter-utils';
import type { ResolverReport, UserOverlay } from '../../../hooks/types/contracts';

const NAME = 'phase-capture';
export const PARENT = { model: 'claude-sonnet-5-5', effort: 'high' } as const;

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };
export type Pin = { model: string; effort: string };

export class CaptureError extends Error {
  name = 'CaptureError';
}

export function fail(message: string): never {
  throw new CaptureError(NAME + ': ' + message);
}

export function log(message: string): void {
  console.log('[' + NAME + '] ' + message);
}

export function writeJson(abs: string, value: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(value, null, 2) + '\n');
}

export function writeText(abs: string, content: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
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
// Consumer spec state
// ---------------------------------------------------------------------------

export interface CaptureTarget {
  workspace: string;
  blueprint: string;
  /** blueprint_bindings rows written into workspace state, e.g. {offer_slug: project}. */
  bindings?: Record<string, string>;
  /** claude -p parent pin for captureStage; defaults to PARENT. */
  parent?: Pin;
}

export function frontmatterFile(body: Record<string, string | number>, title: string, extraLines: string[] = []): string {
  const lines = Object.entries(body).map(([key, value]) => key + ': ' + String(value));
  return ['---', ...lines, ...extraLines, '---', '', '# ' + title, '', ''].join('\n');
}

export const workspaceRel = (target: CaptureTarget): string => '.spec/workspaces/' + target.workspace;
const blueprintRel = (target: CaptureTarget): string => '.claude/workspaces/' + target.workspace + '/blueprints/' + target.blueprint + '.md';

export function blueprintPhases(consumer: string, target: CaptureTarget): { name?: string; inputs?: Record<string, string> }[] {
  const text = fs.readFileSync(path.join(consumer, blueprintRel(target)), 'utf8');
  const front = yaml.load(text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') as { phases?: { name?: string; inputs?: Record<string, string> }[] };
  return front.phases ?? [];
}

function phaseIndex(consumer: string, target: CaptureTarget, phase: string): number {
  const index = blueprintPhases(consumer, target).findIndex((p) => p.name === phase);
  if (index < 0) fail('blueprint has no phase named ' + phase);
  return index;
}

function bindingLines(bindings: Record<string, string> | undefined): string[] {
  const entries = Object.entries(bindings ?? {});
  if (entries.length === 0) return [];
  return ['blueprint_bindings:', ...entries.map(([key, value]) => '  ' + key + ': ' + value)];
}

export function writeSpecRoots(consumer: string, target: CaptureTarget): void {
  const stateHead = { _schema_version: '"1.0.0"', _created_with: '"' + NAME + '"', last_updated: '"' + new Date().toISOString() + '"' };
  writeText(path.join(consumer, '.spec/config.md'), frontmatterFile({ ...stateHead, mode: 'blueprint', blueprint: target.blueprint }, 'Project Config'));
  writeText(path.join(consumer, '.spec/orchestrator/state.md'), frontmatterFile({ ...stateHead, workspace: target.workspace }, 'Orchestrator State'));
}

export function writeWorkspaceState(consumer: string, target: CaptureTarget, phase: string): void {
  writeText(
    path.join(consumer, workspaceRel(target), 'orchestrator/state.md'),
    frontmatterFile(
      {
        _schema_version: '"1.0.0"',
        _created_with: '"' + NAME + '"',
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
      bindingLines(target.bindings),
    ),
  );
}

export function seedHookState(consumer: string, target: CaptureTarget): void {
  for (const statePath of [
    path.join(consumer, '.spec/orchestrator/.hook-state.json'),
    path.join(consumer, workspaceRel(target), 'orchestrator/.hook-state.json'),
  ]) {
    if (fs.existsSync(statePath)) fs.rmSync(statePath);
  }
}

export interface BunRun {
  status: number;
  stdout: string;
  stderr: string;
}

export interface ScriptStep {
  label: string;
  argv: string[];
  stdout: string;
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

export function releaseSessionLease(consumer: ReplayConsumer): void {
  runBun(consumer, 'release-session-lease', ['.claude/workflow/scripts/release-session-lease.ts']);
}

export function validateHandoff(consumer: ReplayConsumer, skill: string, handoffRel: string): void {
  runBun(consumer, 'validate-handoff ' + skill, ['.claude/hooks/scripts/validate-handoff.ts', skill, handoffRel]);
}

// ---------------------------------------------------------------------------
// Session pieces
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
export function captureClaudeStdout(): { result: () => Promise<string>; restore: () => void } {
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

// ---------------------------------------------------------------------------
// Stage capture
// ---------------------------------------------------------------------------

/** One recorded upstream artifact staged into the consumer before the draft. */
export interface StagedArtifact {
  /** Absolute source path (a committed recording file or fixture source). */
  from: string;
  /** Destination path inside the consumer, consumer-relative. */
  to: string;
}

export interface StageSpec {
  label: string;
  skill: string;
  phase: string;
  project?: string;
  /** Consumer-relative handoff path the resolver draft is written to. */
  handoffRel: string;
  /** Expanded operator values, written to .temp and passed via --overlay. */
  operatorValues: UserOverlay;
  stageArtifacts: StagedArtifact[];
}

export interface StageSession {
  expected_child: Pin;
  wall_ms: number;
  total_cost_usd: number | null;
  model_usage: JsonObject | null;
  claude_result: string;
  record: SessionRecord;
}

export interface CaptureStageResult {
  status: 'resolved' | 'stopped';
  report: ResolverReport;
  session?: StageSession;
}

export interface CaptureStageDeps {
  launch?: typeof launchSkillSession;
  draft?: (argv: string[]) => ResolverReport;
}

const RESOLVER_REL = '.claude/hooks/infrastructure/handoff-resolver.ts';

function draftReport(consumer: ReplayConsumer, target: CaptureTarget, spec: StageSpec, overlayRel: string): ResolverReport {
  const argv = [
    RESOLVER_REL,
    'draft',
    spec.skill,
    '--mode', 'blueprint',
    '--blueprint', target.blueprint,
    '--phase', spec.phase,
    '--workspace', target.workspace,
    '--overlay', overlayRel,
  ];
  if (spec.project !== undefined) argv.push('--project', spec.project);
  const run = spawnBun(consumer, argv);
  if (run.status !== 0) fail('handoff-resolver draft ' + spec.label + ' exited ' + run.status + ': ' + run.stdout + run.stderr);
  return JSON.parse(run.stdout) as ResolverReport;
}

/**
 * Build the stage's handoff from the real resolver draft and launch only a
 * RESOLVED draft. Returns the report either way; `session` is set only when
 * the draft resolved and the session ran.
 */
export async function captureStage(
  consumer: ReplayConsumer,
  target: CaptureTarget,
  spec: StageSpec,
  deps: CaptureStageDeps = {},
): Promise<CaptureStageResult> {
  // Workspace state must exist before the resolver drafts: its blueprint
  // context and project binding read .spec from disk.
  writeSpecRoots(consumer.root, target);
  writeWorkspaceState(consumer.root, target, spec.phase);
  for (const artifact of spec.stageArtifacts) copyReplacing(artifact.from, path.join(consumer.root, artifact.to), CONSUMER_TOKEN, consumer.root);

  const overlayRel = '.temp/phase-capture/' + spec.label + '-overlay.json';
  writeJson(path.join(consumer.root, overlayRel), spec.operatorValues);
  const report = deps.draft !== undefined ? deps.draft([RESOLVER_REL]) : draftReport(consumer, target, spec, overlayRel);

  // The resolver ranks AMBIGUOUS before MISSING; launch only a RESOLVED draft.
  if (report.status !== 'RESOLVED') {
    const names = [...report.missing_fields, ...report.ambiguous_fields].map((f) => f.key).join(', ');
    log(spec.label + ': draft ' + report.status + ', unresolved: ' + names + ' - no session launched');
    return { status: 'stopped', report };
  }

  writeJson(path.join(consumer.root, spec.handoffRel), report.draft_handoff);
  validateHandoff(consumer, spec.skill, spec.handoffRel);
  seedHookState(consumer.root, target);
  releaseSessionLease(consumer);

  const parent = target.parent ?? PARENT;
  const prompt = 'Invoke the Skill tool with skill "' + spec.skill + '" and args "/' + spec.handoffRel + '". Then stop.';
  const launch = deps.launch ?? launchSkillSession;
  const tee = captureClaudeStdout();
  const started = Date.now();
  let session: SessionRecord;
  try {
    session = await launch({ consumer: consumer.root, prompt, model: parent.model, effort: parent.effort });
  } finally {
    tee.restore();
  }
  const wallMs = Date.now() - started;
  const claudeResult = await tee.result();
  // A returned session always has the claude JSON result (launchSkillSession
  // throws before returning without one); an injected launch may emit none.
  const parsed = (claudeResult === '' ? {} : JSON.parse(claudeResult)) as { total_cost_usd?: number; modelUsage?: JsonObject };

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
    session: {
      expected_child: expected,
      wall_ms: wallMs,
      total_cost_usd: parsed.total_cost_usd ?? null,
      model_usage: parsed.modelUsage ?? null,
      claude_result: claudeResult,
      record: session,
    },
  };
}

/** Path for the per-case operator-values template under a capture driver. */
export function operatorValuesPath(scriptDir: string, caseName: string, stageLabel: string): string {
  return path.join(scriptDir, 'operator-values', caseName, stageLabel + '.json');
}

/** Load one case's overlay file and expand its {date}/{case} placeholders. */
export function loadOperatorValues(file: string, substitutions: Record<string, string>): UserOverlay {
  let text = fs.readFileSync(file, 'utf8');
  for (const [key, value] of Object.entries(substitutions)) text = text.split('{' + key + '}').join(value);
  return JSON.parse(text) as UserOverlay;
}

