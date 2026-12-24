#!/usr/bin/env bun
/**
 * RUN CONTEXT ACCEPTANCE - scripted half of the context-acceptance run/check
 * pair (plan D5/D6/D7). Rebuilds the trusted consumer at
 * .temp/proof-34b/consumer per run (whole-folder delete, read-only trust
 * check, never a trust write; the folder is emptied when the run ends),
 * then runs the six scripted cases against it through
 * 'claude -p --output-format json --model <pin> --effort <pin> --allowedTools
 * Skill <prompt>' via launchSkillSession with skipPermissions:false. Each
 * case writes cases/<name>/evidence.json plus copied transcripts, captures
 * and hook records under .temp/context-acceptance/<HEAD-short>/, and appends
 * one SUMMARY.md line per run. Raw evidence plus the observed verdict facts
 * only; verdict re-evaluation is the checker's job.
 *
 * Usage:
 *   bun run-context-acceptance.ts --print-plan
 *   bun run-context-acceptance.ts --case <name> [--claude-version 2.1.280]
 *   bun run-context-acceptance.ts --all [--claude-version 2.1.280]
 *   bun run-context-acceptance.ts --help
 *
 * Default Claude binary is the installed 'claude' on PATH. --claude-version
 * <v> resolves .temp/context-acceptance/claude-<v>/node_modules/.bin/claude,
 * installing it with 'npm i @anthropic-ai/claude-code@<v>' when missing.
 * On 2.1.280 only near-limit and page-failure run. Exits 2 on bad args or a
 * dirty worktree; exits nonzero with the observed verdict printed when a
 * case deviates from its expected shape (--all still runs every case).
 */

import { writeBatchParent } from './lib/batch-parent';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { extractFrontmatter, isFrontmatterError } from '../../hooks/infrastructure/frontmatter-utils';
import { launchSkillSession, type SessionRecord, type SkillLaunch, type SkillDispatchRecord } from './lib/session-trace';
import {
  CONSUMER_ROOT,
  ConsumerTrustError,
  DirtyWorktreeError,
  createAcceptanceConsumer,
  type AcceptanceConsumer,
} from './lib/context-acceptance-consumer';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ROOT = path.resolve(__dirname, '../../..');
const CONSUMER = CONSUMER_ROOT;
let evidenceBaseDir: string | null = null;
const EVIDENCE_BASE = (): string => {
  if (evidenceBaseDir === null) evidenceBaseDir = fs.mkdtempSync(path.join(os.tmpdir(), 'context-acceptance-'));
  return evidenceBaseDir;
};
const PROBE_SKILL = 'test-context-probe';
const BATCH_WORKER = 'test-context-probe-batch';
const SLOT_SKILL = 'meta-batch-slot-1';
const PROBE_PIN = { model: 'claude-sonnet-5-6', effort: 'low' };
const SLOT_PIN = { model: 'claude-opus-5-6', effort: 'medium' };
const PAD_ABS = path.join(CONSUMER, '.claude', 'skills', PROBE_SKILL, 'subroutines', 'scratch', 'pad.md');
const INJECTOR_REL = '.claude/skills/_shared/scripts/inject-context.ts';
const SETTINGS_LOCAL = path.join(CONSUMER, '.claude', 'settings.local.json');
const SCRATCH_REL = '.temp/context-acceptance';
const SCRATCH_ABS = (): string => path.join(EVIDENCE_BASE(), 'consumer-scratch');
const SCRATCH_ALIAS = path.join(CONSUMER, SCRATCH_REL);
const CAPTURE_REL = '.temp/hook-capture';
const SKILL_RESPONSE_REL = '.temp/skill-response-capture';
const HOOK_STATE_ABS = path.join(CONSUMER, '.spec', 'orchestrator', '.hook-state.json');
const LEASE_SCRIPT = '.claude/workflow/scripts/release-session-lease.ts';
const CLASSIFY_MODULE = '.claude/hooks/infrastructure/context-delivery.ts';
const NEAR_LIMIT_MIN = 270_000;
const NEAR_LIMIT_MAX = 279_900;
const OVER_LIMIT_TARGET = 282_000;
const OVERSIZE_HANDOFF_TARGET = 60_000;
const SEED_PAD_TARGET = 26_000;
const PAD_LINE = 'tamdoma-context-acceptance pad line - deterministic filler for scripted sizing of the probe build.';

const CASE_ORDER = ['near-limit', 'over-limit', 'page-failure', 'oversize-handoff', 'shell-disabled', 'persisted'] as const;
const HAND_CASE_ORDER = ['heaviest-route', 'batch-slot', 'combined', 'new-site'] as const;
type CaseName = (typeof CASE_ORDER)[number] | (typeof HAND_CASE_ORDER)[number];
const HAND_CASES = new Set<string>(HAND_CASE_ORDER);
const FLOOR_VERSION = '2.1.280';
const FLOOR_CASES = new Set<CaseName>(['near-limit', 'page-failure']);

const USAGE = [
  'usage: run-context-acceptance.ts --print-plan',
  '       run-context-acceptance.ts --case <name> [--claude-version <ver>]',
  '       run-context-acceptance.ts --all [--claude-version <ver>]',
  '       run-context-acceptance.ts --help',
  '',
  'Rebuilds the trusted consumer at ' + CONSUMER_ROOT + ' per run (emptied',
  'when the run ends) and runs the scripted context-acceptance cases',
  'against it. Evidence lands under',
  '.temp/context-acceptance/<HEAD-short>/cases/<name>/.',
  'Cases: ' + CASE_ORDER.join(', '),
  'Hand runs (--hand): ' + HAND_CASE_ORDER.join(', '),
].join('\n');

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function argValue(args: string[], flag: string): string | null {
  const index = args.indexOf(flag);
  return index === -1 ? null : (args[index + 1] ?? null);
}

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
}

function writeText(absPath: string, content: string): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

function nowIso(): string {
  return new Date().toISOString();
}

function runGit(args: string[], cwd: string): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

interface SpawnResult { code: number; stdout: string; stderr: string }

function spawnBun(argv: string[], cwd: string): SpawnResult {
  const result = Bun.spawnSync([process.execPath, ...argv], {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe',
    env: process.env,
  });
  return { code: result.exitCode ?? -1, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

// The session lease admits one orchestrating session per checkout; each
// launcher owns it for its whole life. Releasing after every session (and
// after every failed launch) keeps the next case launchable.
function releaseLease(): void {
  spawnBun([LEASE_SCRIPT], CONSUMER);
}

// ---------------------------------------------------------------------------
// Claude binary resolution (plan D5)
// ---------------------------------------------------------------------------

interface ClaudeBinary { version: string; path: string }

function claudeBinFor(versionArg: string): { binDir: string; binary: string } {
  const dir = path.join(EVIDENCE_BASE(), 'claude-' + versionArg);
  return { binDir: dir, binary: path.join(dir, 'node_modules', '.bin', 'claude') };
}

function resolveClaude(versionArg: string | null): ClaudeBinary {
  if (versionArg === null) {
    const probe = Bun.spawnSync(['claude', '--version'], { stdout: 'pipe', stderr: 'pipe' });
    const version = probe.exitCode === 0 ? probe.stdout.toString().trim().split('\n')[0] : 'unknown';
    return { version, path: 'claude' };
  }
  const scratch = claudeBinFor(versionArg);
  if (!fs.existsSync(scratch.binary)) {
    fs.mkdirSync(scratch.binDir, { recursive: true });
    writeJson(path.join(scratch.binDir, 'package.json'), { name: 'claude-' + versionArg, private: true });
    const install = Bun.spawnSync(['npm', 'i', '@anthropic-ai/claude-code@' + versionArg], {
      cwd: scratch.binDir,
      stdout: 'pipe',
      stderr: 'pipe',
      env: process.env,
    });
    if (install.exitCode !== 0 || !fs.existsSync(scratch.binary)) {
      throw new Error('npm i @anthropic-ai/claude-code@' + versionArg + ' failed (exit ' + install.exitCode + '): ' + install.stderr.toString().slice(-1000));
    }
  }
  const probe = Bun.spawnSync([scratch.binary, '--version'], { stdout: 'pipe', stderr: 'pipe' });
  const version = probe.exitCode === 0 ? probe.stdout.toString().trim().split('\n')[0] : versionArg;
  return { version, path: scratch.binary };
}

// ---------------------------------------------------------------------------
// Sizing: pad growth driven by running the injector on the consumer
// ---------------------------------------------------------------------------

function handoffRel(name: string): string {
  return '.temp/context-acceptance/handoffs/' + name + '.json';
}

function writePad(padLines: number, fact: string | null): void {
  const lines: string[] = [];
  if (fact !== null) lines.push(fact);
  for (let i = 0; i < padLines; i++) lines.push(PAD_LINE);
  writeText(PAD_ABS, '## Scratch pad\n\n' + lines.join('\n') + '\n');
}

function injectorBuild(skill: string, args: string[], render: boolean): { status: 'ok'; text: string } | { status: 'fail'; reason: string } {
  const argv = [INJECTOR_REL, ...(render ? ['--render', skill] : [skill]), ...args];
  const result = spawnBun(argv, CONSUMER);
  if (result.code !== 0) {
    return { status: 'fail', reason: result.stderr.trim() || 'exit ' + result.code };
  }
  return { status: 'ok', text: result.stdout };
}

// Grow pad.md until the full build lands in [targetMin, targetMax]. One
// iteration converges because the build grows ~1:1 with pad length; the loop
// absorbs handoff edits between passes.
function sizePadTo(skill: string, args: string[], targetMin: number, targetMax: number, fact: string | null, render = false): { build_chars: number; pad_chars: number } {
  let padLines = 0;
  const perLine = PAD_LINE.length + 1;
  for (let i = 0; i < 8; i++) {
    writePad(padLines, fact);
    const build = injectorBuild(skill, args, render);
    if (build.status !== 'ok') {
      throw new Error('injector build failed during sizing: ' + build.reason);
    }
    const length = build.text.length;
    if (length >= targetMin && length <= targetMax) {
      return { build_chars: length, pad_chars: fs.readFileSync(PAD_ABS, 'utf8').length };
    }
    padLines = Math.max(0, padLines + Math.ceil(((length < targetMin ? targetMin : targetMax) - length) / perLine));
  }
  const last = injectorBuild(skill, args, render);
  throw new Error('pad sizing did not converge; last build ' + (last.status === 'ok' ? String(last.text.length) : last.reason));
}

// ---------------------------------------------------------------------------
// Handoffs
// ---------------------------------------------------------------------------

function probeHandoff(name: CaseName, extraInputs: Record<string, unknown>): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'context-acceptance-' + name,
    skill: PROBE_SKILL,
    mode: 'direct',
    route: 'probe',
    inputs: extraInputs,
    outputs: {
      log_path: '.temp/context-acceptance/logs/' + name + '.log.md',
    },
    user_confirmation: { proceed: true },
  };
}

export function oversizeProbeHandoff(token: string): Record<string, unknown> {
  const inputs: Record<string, unknown> = {
    task: 'Report the exact tail token carried in this handoff inputs.tail_token. Also write your run log.',
  };
  const handoff: Record<string, unknown> = probeHandoff('oversize-handoff', inputs);
  const currentLength: number = JSON.stringify(handoff, null, 2).length + 1;
  const payloadLines: number = Math.ceil(Math.max(0, OVERSIZE_HANDOFF_TARGET - currentLength) / PAD_LINE.length);
  return {
    ...handoff,
    inputs: {
      ...inputs,
      payload_lines: Array.from({ length: payloadLines }, () => PAD_LINE),
      tail_token: token,
    },
  };
}

function slotHandoff(): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'context-acceptance-page-failure',
    skill: BATCH_WORKER,
    mode: 'direct',
    inputs: {},
    outputs: {
      log_path: '.temp/context-acceptance/logs/page-failure.log.md',
      deliverable_dir: '.temp/context-acceptance/deliverables/page-failure',
    },
    work: { items: [{ unit_id: 'grow-1', unit_type: 'probe_unit' }] },
    user_confirmation: { proceed: true },
  };
}

// ---------------------------------------------------------------------------
// Per-case environment reset
// ---------------------------------------------------------------------------

function resetCaseEnvironment(): void {
  fs.rmSync(SETTINGS_LOCAL, { force: true });
  fs.rmSync(path.join(CONSUMER, CAPTURE_REL), { recursive: true, force: true });
  fs.rmSync(path.join(CONSUMER, SKILL_RESPONSE_REL), { recursive: true, force: true });
  fs.rmSync(SCRATCH_ALIAS, { recursive: true, force: true });
  fs.rmSync(SCRATCH_ABS(), { recursive: true, force: true });
  fs.mkdirSync(SCRATCH_ABS(), { recursive: true });
  fs.mkdirSync(path.dirname(SCRATCH_ALIAS), { recursive: true });
  fs.symlinkSync(SCRATCH_ABS(), SCRATCH_ALIAS, 'dir');
  // The wipe clears the materialized scratch hook too; the page-failure case
  // needs it back (first run hit module-not-found and the hook never grew the
  // fixture). Re-materialize from the committed template every case.
  fs.copyFileSync(
    path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'context-acceptance', 'scratch-hook.ts'),
    path.join(SCRATCH_ABS(), 'scratch-hook.ts'),
  );
  fs.rmSync(path.join(CONSUMER, '.spec'), { recursive: true, force: true });
}

function writeLocalSettings(settings: Record<string, unknown>): void {
  writeJson(SETTINGS_LOCAL, settings);
}

// ---------------------------------------------------------------------------
// Evidence collection
// ---------------------------------------------------------------------------

interface Tokens { input: number | null; output: number | null; cache_read: number | null; cache_creation: number | null }

interface Observed { kind: 'transcript' | 'skill-failure' | 'launch-failure'; verdict: string | null; detail: string }

interface CaseEvidence {
  case: string;
  claude_version: string;
  argv: string[];
  cwd: string;
  started_at: string;
  finished_at: string;
  wall_seconds: number;
  session_id: string | null;
  tokens: Tokens;
  transcript_path: string | null;
  failure_path: string | null;
  observed: Observed;
  passed: boolean;
  notes: string;
  // Checker extension fields (check-context-acceptance contract): agent_id on
  // transcript kind, build_length + fact_found on near-limit, slot_released +
  // hook_log_path on page-failure.
  agent_id?: string;
  build_length?: number;
  fact_found?: boolean;
  slot_released?: boolean;
  hook_log_path?: string;
  dispatches?: ArchivedDispatch[];
  parent_transcript_path?: string;
  late_token?: string;
  fresh_checks?: Record<string, boolean>;
  regroup?: {
    batches_before: number;
    batches_after: number;
    max_units_before: number;
    max_units_after: number;
    before_over_limit: boolean;
    fit_log: string;
    before_yaml: string;
    after_yaml: string;
  };
}

export interface ArchivedDispatch {
  skill: string;
  agent_id: string;
  transcript_path: string;
}

export function archiveDispatches(dispatches: SkillDispatchRecord[], caseDir: string): ArchivedDispatch[] {
  return dispatches.map((dispatch) => {
    const transcriptPath: string = 'child-' + dispatch.agent_id + '.jsonl';
    fs.copyFileSync(dispatch.child_transcript_path, path.join(caseDir, transcriptPath));
    return { skill: dispatch.skill, agent_id: dispatch.agent_id, transcript_path: transcriptPath };
  });
}

export function phaseLogComplete(text: string): boolean {
  const frontmatter: ReturnType<typeof extractFrontmatter> = extractFrontmatter(text);
  return frontmatter !== null && !isFrontmatterError(frontmatter)
    && (frontmatter.status === 'complete' || frontmatter.status === 'completed' || frontmatter.status === 'success');
}

export function fontFileDecodes(fontPath: string): boolean {
  const result: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync([
    'fc-scan', '--format', '%{family}', fontPath,
  ], { stdout: 'pipe', stderr: 'pipe' });
  return result.exitCode === 0 && String(result.stdout).trim().length > 0;
}

// ~/.claude/projects/<mangled-cwd>: every path char outside [A-Za-z0-9]
// becomes '-' (proof transcripts dir naming).
function projectTranscriptDir(): string {
  const mangled = CONSUMER.replace(/[^a-zA-Z0-9]/g, '-');
  return path.join(os.homedir(), '.claude', 'projects', mangled);
}

function transcriptPathFor(sessionId: string): string | null {
  const file = path.join(projectTranscriptDir(), sessionId + '.jsonl');
  return fs.existsSync(file) ? file : null;
}

interface AssistantUsage { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number }

export function readJsonl(absPath: string): Record<string, unknown>[] {
  return fs.readFileSync(absPath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => { try { return JSON.parse(line) as Record<string, unknown>; } catch { return null; } })
    .filter((entry): entry is Record<string, unknown> => entry !== null);
}

export function sumUsage(entries: Record<string, unknown>[]): Tokens {
  let any = false;
  const totals = { input: 0, output: 0, cache_read: 0, cache_creation: 0 };
  for (const entry of entries) {
    const usage = (entry.message as { usage?: AssistantUsage } | undefined)?.usage;
    if (!usage) continue;
    any = true;
    totals.input += usage.input_tokens ?? 0;
    totals.output += usage.output_tokens ?? 0;
    totals.cache_read += usage.cache_read_input_tokens ?? 0;
    totals.cache_creation += usage.cache_creation_input_tokens ?? 0;
  }
  return any ? totals : { input: null, output: null, cache_read: null, cache_creation: null };
}

const NULL_TOKENS: Tokens = { input: null, output: null, cache_read: null, cache_creation: null };

export function mergeTokens(a: Tokens, b: Tokens): Tokens {
  const both: Tokens = { input: null, output: null, cache_read: null, cache_creation: null };
  let any = false;
  for (const key of ['input', 'output', 'cache_read', 'cache_creation'] as const) {
    const parts = [a[key], b[key]].filter((v): v is number => v !== null);
    if (parts.length > 0) {
      any = true;
      both[key] = parts.reduce((x, y) => x + y, 0);
    }
  }
  return any ? both : NULL_TOKENS;
}

function lastAssistantText(entries: Record<string, unknown>[]): string {
  const assistant = entries.filter((entry) => entry.type === 'assistant');
  const last = assistant[assistant.length - 1];
  const content = (last?.message as { content?: unknown } | undefined)?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .filter((block): block is { type: string; text: string } =>
        block !== null && typeof block === 'object'
        && (block as { type?: unknown }).type === 'text'
        && typeof (block as { text?: unknown }).text === 'string')
      .map((block) => block.text)
      .join('\n');
  }
  return '';
}

function toolResultTexts(entries: Record<string, unknown>[], toolName: string): string[] {
  const texts: string[] = [];
  const ids = new Set<string>();
  const results = new Map<string, string>();
  for (const entry of entries) {
    const content = (entry.message as { content?: unknown } | undefined)?.content;
    if (!Array.isArray(content)) continue;
    for (const block of content as Record<string, unknown>[]) {
      if (entry.type === 'assistant' && block.type === 'tool_use' && block.name === toolName && typeof block.id === 'string') {
        ids.add(block.id);
      }
      if (block.type === 'tool_result' && typeof block.tool_use_id === 'string' && ids.has(block.tool_use_id)) {
        const inner = block.content;
        let text = '';
        if (typeof inner === 'string') text = inner;
        else if (Array.isArray(inner)) {
          text = inner.map((b) => (typeof (b as { text?: unknown }).text === 'string' ? (b as { text: string }).text : '')).join('');
        }
        if (text !== '') results.set(block.tool_use_id, text);
      }
    }
  }
  for (const id of ids) {
    const t = results.get(id);
    if (t !== undefined) texts.push(t);
  }
  return texts;
}

// First sidechain user prompt's text — the injected build the worker saw.
// Own copy of the entry->text mapping (context-delivery's promptText is not
// exported); reads the saved child transcript.
function firstPromptText(entries: Record<string, unknown>[]): string | null {
  const entry = entries.find((e) => e.type === 'user' && e.isSidechain === true);
  if (entry === undefined) return null;
  const content = (entry.message as { content?: unknown } | undefined)?.content;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return null;
  return content
    .filter((b): b is { type: 'text'; text: string } =>
      typeof b === 'object' && b !== null
      && (b as { type?: unknown }).type === 'text'
      && typeof (b as { text?: unknown }).text === 'string')
    .map((b) => b.text)
    .join('');
}

// Delivery verdict from the consumer's own live-check classifier (same code
// path the hooks run). Returns 'ok', the classifier's evidence string, or
// null when no child transcript exists.
function deliveryVerdict(transcriptPath: string | null, agentId: string | null): { verdict: string | null; ok: boolean } {
  if (transcriptPath === null || agentId === null) return { verdict: null, ok: false };
  const code =
    'const m=await import(' + JSON.stringify('file://' + path.join(CONSUMER, CLASSIFY_MODULE)) + ');' +
    'const v=m.checkContextDelivery({transcriptPath:process.argv[1],agentId:process.argv[2]});' +
    'process.stdout.write(JSON.stringify(v));';
  const result = spawnBun(['-e', code, transcriptPath, agentId], CONSUMER);
  if (result.code !== 0) {
    return { verdict: 'check-error: ' + result.stderr.slice(0, 300), ok: false };
  }
  try {
    const parsed = JSON.parse(result.stdout.trim()) as { status: string; evidence?: string };
    return { verdict: parsed.status === 'ok' ? 'ok' : (parsed.evidence ?? 'fail'), ok: parsed.status === 'ok' };
  } catch {
    return { verdict: 'check-error: unparseable verdict ' + result.stdout.slice(0, 200), ok: false };
  }
}

interface Salvage {
  session_id: string | null;
  tool_use_id: string | null;
  agent_id: string | null;
  child_transcript_path: string | null;
  failure_text: string | null;
}

function sessionIdFromError(error: Error): string | null {
  const match = /"session_id"\s*:\s*"([^"]+)"/.exec(error.message);
  return match ? match[1] : null;
}

// Salvage what session-trace could not return: a Skill that fails or is
// blocked still leaves pretool/posttool-failure captures, a Skill tool_result
// in the parent transcript, and a subagentstop record when a fork did start.
function salvageDispatch(sessionId: string | null): Salvage {
  const captureDir = path.join(CONSUMER, CAPTURE_REL);
  const salvage: Salvage = { session_id: sessionId, tool_use_id: null, agent_id: null, child_transcript_path: null, failure_text: null };
  if (!fs.existsSync(captureDir)) return salvage;
  const files = fs.readdirSync(captureDir);
  for (const file of files) {
    if (!file.startsWith('pretool-')) continue;
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(fs.readFileSync(path.join(captureDir, file), 'utf8')) as Record<string, unknown>;
    } catch { continue; }
    if (sessionId !== null && payload.session_id !== sessionId) continue;
    const input = payload.tool_input as { skill?: unknown } | undefined;
    if (typeof input?.skill !== 'string') continue;
    salvage.session_id = typeof payload.session_id === 'string' ? payload.session_id : salvage.session_id;
    salvage.tool_use_id = file.slice('pretool-'.length, -'.json'.length);
  }
  if (salvage.tool_use_id !== null) {
    const failureFile = path.join(captureDir, 'posttool-failure-' + salvage.tool_use_id + '.json');
    if (fs.existsSync(failureFile)) {
      const payload = JSON.parse(fs.readFileSync(failureFile, 'utf8')) as Record<string, unknown>;
      const response = payload.tool_response;
      salvage.failure_text = typeof response === 'string' ? response : JSON.stringify(response ?? payload).slice(0, 2000);
      const agentId = payload.agent_id;
      if (typeof agentId === 'string') salvage.agent_id = agentId;
    }
    const responseFile = path.join(CONSUMER, SKILL_RESPONSE_REL, salvage.tool_use_id + '.json');
    if (salvage.failure_text === null && fs.existsSync(responseFile)) {
      const response = JSON.parse(fs.readFileSync(responseFile, 'utf8')) as unknown;
      salvage.failure_text = typeof response === 'string' ? response : JSON.stringify(response).slice(0, 2000);
    }
  }
  if (salvage.agent_id === null) {
    for (const file of files) {
      if (!file.startsWith('subagentstop-')) continue;
      const payload = JSON.parse(fs.readFileSync(path.join(captureDir, file), 'utf8')) as Record<string, unknown>;
      if (sessionId !== null && payload.session_id !== sessionId) continue;
      salvage.agent_id = file.slice('subagentstop-'.length, -'.json'.length);
      const child = payload.agent_transcript_path;
      if (typeof child === 'string') salvage.child_transcript_path = child;
    }
  } else {
    const stopFile = path.join(captureDir, 'subagentstop-' + salvage.agent_id + '.json');
    if (fs.existsSync(stopFile)) {
      const payload = JSON.parse(fs.readFileSync(stopFile, 'utf8')) as Record<string, unknown>;
      const child = payload.agent_transcript_path;
      if (typeof child === 'string') salvage.child_transcript_path = child;
    }
  }
  if (salvage.child_transcript_path === null && salvage.agent_id !== null && salvage.session_id !== null) {
    const candidate = path.join(projectTranscriptDir(), salvage.session_id, 'subagents', 'agent-' + salvage.agent_id + '.jsonl');
    if (fs.existsSync(candidate)) salvage.child_transcript_path = candidate;
  }
  if (salvage.failure_text === null && salvage.session_id !== null) {
    const parent = transcriptPathFor(salvage.session_id);
    if (parent !== null) {
      const results = toolResultTexts(readJsonl(parent), 'Skill');
      if (results.length > 0) salvage.failure_text = results[results.length - 1].slice(0, 4000);
    }
  }
  return salvage;
}

function readHookState(): Record<string, unknown> {
  if (!fs.existsSync(HOOK_STATE_ABS)) return {};
  try {
    return JSON.parse(fs.readFileSync(HOOK_STATE_ABS, 'utf8')) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function hookFailureEvidence(): string | null {
  const dispatches = (readHookState().skill_dispatches ?? {}) as Record<string, { failure_evidence?: unknown }>;
  const entries = Object.values(dispatches).filter((d) => typeof d.failure_evidence === 'string');
  if (entries.length === 0) return null;
  return (entries[entries.length - 1].failure_evidence as string).slice(0, 4000);
}

function slotClaims(): Record<string, unknown> {
  return (readHookState().slot_dispatches ?? {}) as Record<string, unknown>;
}

function copyMatching(srcDir: string, destDir: string, sessionId: string | null): number {
  if (!fs.existsSync(srcDir)) return 0;
  let copied = 0;
  for (const file of fs.readdirSync(srcDir)) {
    const src = path.join(srcDir, file);
    if (!fs.statSync(src).isFile()) continue;
    if (sessionId !== null) {
      try {
        const payload = JSON.parse(fs.readFileSync(src, 'utf8')) as { session_id?: unknown };
        if (payload.session_id !== sessionId) continue;
      } catch { continue; }
    }
    fs.mkdirSync(destDir, { recursive: true });
    fs.copyFileSync(src, path.join(destDir, file));
    copied++;
  }
  return copied;
}

// ---------------------------------------------------------------------------
// Hand runs (D8): real skills, real handoffs, no scratch assets. Each hand
// case prepares its own artifacts then shares the launch/evidence machinery.
// ---------------------------------------------------------------------------

const HANDOFFS_ABS = (): string => path.join(SCRATCH_ABS(), 'handoffs');
const DR_SOURCE = '/home/ivan/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.spec/workspaces/website/deliverables';
const FRESH_SITE_REL = 'website/dr-fresh-site';
const FRESH_PROJ = 'dr-fresh-site';

function writeHandoffFile(name: string, handoff: Record<string, unknown>): string {
  const rel = '.temp/context-acceptance/handoffs/' + name + '.json';
  writeJson(path.join(CONSUMER, rel), handoff);
  return rel;
}

function directHandoff(skill: string, route: string, task: string, id: string): Record<string, unknown> {
  const inputs: Record<string, unknown> = { task };
  // dev-build-astro's schema pins whole-build inputs even on the default route.
  if (skill === 'dev-build-astro') {
    Object.assign(inputs, {
      output_path: 'website/dr-hand-site',
      project_name: 'dr-hand-site',
      site_url: 'https://example.com',
    });
  }
  return {
    $schema: 'handoff-v1',
    id,
    skill,
    mode: 'direct',
    route,
    inputs,
    verified_inputs: Object.keys(inputs),
    outputs: { log_path: '.temp/context-acceptance/logs/' + id + '.log.md' },
    user_confirmation: { proceed: true },
  };
}

// D&R deliverable copies for the fresh-site run (design: read-only, no .env*,
// credential-scanned before launch).
const DR_INPUTS: { key: string; srcRel: string; destRel: string }[] = [
  { key: 'component_library_path', srcRel: 'design/components/dr-maintenance/_component-library.html', destRel: 'dr/component-library/_component-library.html' },
  { key: 'composition_maps_path', srcRel: 'design/compositions/dr-maintenance', destRel: 'dr/composition-maps' },
  { key: 'writer_content_path', srcRel: 'writing/write-content/dr-maintenance', destRel: 'dr/writer-content' },
  { key: 'analytics_config_path', srcRel: 'architecture/analytics-config/dr-maintenance/analytics-config.yaml', destRel: 'dr/analytics-config/analytics-config.yaml' },
];

const CREDENTIAL_RE = /(-----BEGIN|api[_-]?key\s*[:=]|secret\s*[:=]|password\s*[:=]|xox[baprs]-|sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{20,})/i;

function copyDir(srcAbs: string, destAbs: string): number {
  let files = 0;
  for (const entry of fs.readdirSync(srcAbs, { withFileTypes: true })) {
    const s = path.join(srcAbs, entry.name);
    const d = path.join(destAbs, entry.name);
    if (entry.isDirectory()) {
      if (/^\.env/.test(entry.name) || entry.name === 'node_modules' || entry.name === '.git') continue;
      files += copyDir(s, d);
      continue;
    }
    if (/^\.env/.test(entry.name)) throw new Error('D&R copy hit an .env* file: ' + s);
    const content = fs.readFileSync(s, 'utf8');
    if (CREDENTIAL_RE.test(content)) throw new Error('D&R copy credential scan failed: ' + s);
    fs.mkdirSync(destAbs, { recursive: true });
    fs.writeFileSync(d, content);
    files++;
  }
  return files;
}

export function prepareAcceptanceFont(fontDir: string): void {
  fs.mkdirSync(path.join(fontDir, 'fonts'), { recursive: true });
  writeJson(path.join(fontDir, '_font-delivery.json'), {
    assets_root: 'fonts',
    fonts: [{
      family: 'iA Writer Quattro S',
      faces: [{ weight_min: 400, weight_max: 400, style: 'normal' }],
      language_coverage: ['latin'],
      source: 'local',
      files: [{ path: 'acceptance-serif.woff2' }],
      license_evidence: 'installed system font /usr/share/fonts/ttf-ia-writer/iAWriterQuattroS-Regular.ttf',
      access: 'public',
      chosen_by: 'context-acceptance',
    }],
  });
  const sourceCopy: string = path.join(fontDir, 'fonts', 'acceptance-serif.ttf');
  fs.copyFileSync('/usr/share/fonts/ttf-ia-writer/iAWriterQuattroS-Regular.ttf', sourceCopy);
  try {
    execFileSync('woff2_compress', [sourceCopy], { stdio: 'pipe' });
  } finally {
    fs.unlinkSync(sourceCopy);
  }
}

function prepareFreshSite(): Record<string, unknown> {
  canonicalState();
  const copied: Record<string, string> = {};
  for (const { key, srcRel, destRel } of DR_INPUTS) {
    const src = path.join(DR_SOURCE, srcRel);
    const dest = path.join(SCRATCH_ABS(), destRel);
    const stat = fs.statSync(src, { throwIfNoEntry: false });
    if (stat === undefined) throw new Error('D&R input missing: ' + src);
    const count = stat.isDirectory() ? copyDir(src, dest) : (() => {
      const content = fs.readFileSync(src, 'utf8');
      if (CREDENTIAL_RE.test(content)) throw new Error('D&R copy credential scan failed: ' + src);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, content);
      return 1;
    })();
    copied[key] = path.join(SCRATCH_REL, destRel) + ' (' + count + ' files)';
  }
  const siteRel = FRESH_SITE_REL;
  fs.mkdirSync(path.join(CONSUMER, siteRel), { recursive: true });
  // Required fresh-site inputs (review F1): a real font delivery note so
  // phases/font-setup runs its local-source path (copies files into
  // public/fonts/ and writes project font-delivery.json), and
  // content_collections:true so phases/content-collections writes
  // src/content/config.ts. D&R ships no _font-delivery.json, so the note and
  // the installed iA Writer font supplies real local font bytes.
  const fontDir = path.join(SCRATCH_ABS(), 'dr', 'font-delivery');
  prepareAcceptanceFont(fontDir);
  // Same schema requirements as the prep route: component_map + workspace +
  // verified path inputs, plus the blueprint objective field.
  const inputs = {
    component_library_path: '.temp/context-acceptance/dr/component-library/_component-library.html',
    composition_maps_path: '.temp/context-acceptance/dr/composition-maps',
    writer_content_path: '.temp/context-acceptance/dr/writer-content',
    analytics_config_path: '.temp/context-acceptance/dr/analytics-config/analytics-config.yaml',
    font_delivery_path: '.temp/context-acceptance/dr/font-delivery/_font-delivery.json',
    content_collections: true,
    project_path: siteRel,
    output_path: siteRel,
    project_name: FRESH_PROJ,
    site_url: 'https://example.com',
    workspace: 'website',
    component_map: '.temp/context-acceptance/dr/component-map/_component-map.json',
  };
  const mapSrc = path.join(DR_SOURCE, 'design/components/dr-maintenance/_component-map.json');
  const mapDest = path.join(SCRATCH_ABS(), 'dr', 'component-map', '_component-map.json');
  fs.mkdirSync(path.dirname(mapDest), { recursive: true });
  fs.copyFileSync(mapSrc, mapDest);
  const handoff = {
    $schema: 'handoff-v1',
    id: 'context-acceptance-new-site',
    skill: 'dev-build-astro',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'development-data-extraction-prep',
    workspace: 'website',
    objective: 'Fresh-site scaffold through development-data-extraction-prep for the context-acceptance run. Complete every step: run font setup on font_delivery_path, set up content collections, and publish _content-batch-assignments.yaml (rename the candidate once batch-lane fit passes) before ending.',
    skipped_phases: skippedPhaseNames('development-data-extraction-prep'),
    inputs,
    verified_inputs: Object.keys(inputs),
    outputs: {
      log_path: '/.spec/development/logs/dev-build-astro/2026-10-05-context-acceptance-new-site.md',
      deliverable_dir: '/.spec/workspaces/website/deliverables/development',
    },
    work: { items: [] },
    user_confirmation: { proceed: true },
  };
  const rel = writeHandoffFile('new-site', handoff);
  const logRel = '.spec/development/logs/dev-build-astro/2026-10-05-context-acceptance-new-site.md';
  return {
    handoff: rel,
    copied_inputs: copied,
    output_path: siteRel,
    log_path: logRel,
    copies: [
      [siteRel + '/font-delivery.json', 'site-artifacts/font-delivery.json'],
      [siteRel + '/public/fonts/acceptance-serif.woff2', 'site-artifacts/public/fonts/acceptance-serif.woff2'],
      [siteRel + '/src/content.config.ts', 'site-artifacts/content-config.ts'],
      ['.spec/workspaces/website/context/development/' + FRESH_PROJ + '/_content-batch-assignments.yaml', 'site-artifacts/assignments.yaml'],
      [logRel, 'site-artifacts/phase-log.md'],
    ],
  };
}

function prepareHeaviestRoute(): Record<string, unknown> {
  // workspace-artifact-root inputs validate against the active workspace.
  canonicalState();
  // The route's component_map path input must exist and be verified.
  const mapDest = '.temp/context-acceptance/dr/_component-map.json';
  const mapSrc = path.join(DR_SOURCE, 'design/components/dr-maintenance/_component-map.json');
  const mapText = fs.readFileSync(mapSrc, 'utf8');
  if (CREDENTIAL_RE.test(mapText)) throw new Error('D&R copy credential scan failed: ' + mapSrc);
  fs.mkdirSync(path.dirname(path.join(CONSUMER, mapDest)), { recursive: true });
  fs.writeFileSync(path.join(CONSUMER, mapDest), mapText);
  const handoff = directHandoff(
    'dev-build-astro', 'data-extraction-prep',
    'Answer from the injected context only (do not run the build): what prop should components accept to choose their heading level, and what union type does the pattern give it? Quote it verbatim. Also write your run log at the handoff outputs.log_path.',
    'hand-heaviest-route',
  );
  Object.assign(handoff.inputs as Record<string, unknown>, { workspace: 'website', component_map: mapDest });
  handoff.verified_inputs = Object.keys(handoff.inputs as Record<string, unknown>);
  const rel = writeHandoffFile('hand-route', handoff);
  return { handoff: rel, route: 'dev-build-astro/data-extraction-prep', probe: 'headingLevel prop union' };
}

// Canonical blueprint state, the same entry the orchestrator performs before
// blueprint-mode dispatches. Consumer-qualified name required: bare names do
// not resolve without an active workspace.
const ROOT_STATE = () => path.join(CONSUMER, '.spec', 'orchestrator', 'state.md');
const WS_STATE = () => path.join(CONSUMER, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');

function dbg(line: string): void {
  const dbgPath = path.join(EVIDENCE_BASE(), 'ctx-acc-debug.log');
  fs.mkdirSync(path.dirname(dbgPath), { recursive: true });
  fs.appendFileSync(dbgPath, line + '\n');
}

function enterBlueprintState(): void {
  const existing = fs.existsSync(WS_STATE()) ? fs.readFileSync(WS_STATE(), 'utf8') : '';
  if (/^blueprint:\s*\S/m.test(existing)) return; // already in blueprint mode
  const before = fs.existsSync(ROOT_STATE()) ? fs.readFileSync(ROOT_STATE(), 'utf8') : '';
  dbg(`[enterBlueprint] sentinel=${/^workspace:.*$/m.exec(before)?.[0] ?? 'ABSENT'}`);
  const out = Bun.spawnSync(['bun', '.claude/workflow/scripts/enter-blueprint.ts', 'website/local-business-website'], { cwd: CONSUMER, stdout: 'pipe', stderr: 'pipe' });
  dbg(`[enterBlueprint] exit=${out.exitCode} ws_exists=${fs.existsSync(WS_STATE())}`);
  if (out.exitCode !== 0) {
    throw new Error('enter-blueprint refused: ' + (out.stderr.toString() + out.stdout.toString()).slice(0, 500));
  }
}

// admin-activate-workspace step 3 equivalent: the root sentinel names the
// active workspace; the workspace-scoped execution state is written by
// enter-blueprint after it.
function activateWorkspace(): void {
  // The first hook run re-seeds .spec from the template when config.md is
  // absent; seed it ourselves first so the sentinel survives.
  const template = path.join(CONSUMER, '.claude', 'workflow', '.spec-template');
  const specRoot = path.join(CONSUMER, '.spec');
  if (!fs.existsSync(path.join(specRoot, 'config.md')) && fs.existsSync(template)) {
    fs.cpSync(template, specRoot, { recursive: true });
  }
  const statePath = ROOT_STATE();
  const text = fs.existsSync(statePath) ? fs.readFileSync(statePath, 'utf8') : '---\nworkspace: website\n---\n';
  dbg(`[activateWorkspace] entry workspace_line=${/^workspace:.*$/m.exec(text)?.[0] ?? 'ABSENT'} exists=${fs.existsSync(statePath)}`);
  // Same-line value only: \s would match the following line's first char and
  // an empty `workspace:` line would look already-set.
  if (/^workspace:[ \t]*\S/m.test(text)) return;
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const withWs = /^workspace:/m.test(text)
    ? text.replace(/^workspace:.*$/m, 'workspace: website')
    : text.replace(/^---\s*\n/, '---\nworkspace: website\n');
  fs.writeFileSync(statePath, withWs);
  dbg(`[activateWorkspace] wrote workspace=website (matched=${/^workspace:/m.test(text)})`);
}

function canonicalState(): void {
  activateWorkspace();
  enterBlueprintState();
  // enter-blueprint resets the root sentinel; the active workspace must be
  // re-asserted for workspace-artifact-root inputs.
  activateWorkspace();
}

const CONSUMER_PHASE_ACTOR = '.claude/hooks/infrastructure/phase-actor.ts';

// Phase names before `target` in the consumer's local-business-website
// blueprint; handoffs dispatching mid-blueprint must record them as
// skipped_phases or the phase-sequence gate refuses.
function skippedPhaseNames(target: string): string[] {
  const script = 'import { readEffectivePhases } from ' + JSON.stringify(path.join(CONSUMER, CONSUMER_PHASE_ACTOR)) + ';\n'
    + 'const r = readEffectivePhases();\n'
    + 'if (r.status !== "resolved") { console.error(JSON.stringify(r)); process.exit(1); }\n'
    + 'const names = r.phases.map((p: { name: string }) => p.name);\n'
    + 'console.log(JSON.stringify(names.slice(0, names.indexOf(' + JSON.stringify(target) + '))));';
  const out = Bun.spawnSync(['bun', '-e', script], { cwd: CONSUMER, stdout: 'pipe', stderr: 'pipe' });
  if (out.exitCode !== 0) throw new Error('phase list failed: ' + out.stderr.toString().slice(0, 300));
  return JSON.parse(out.stdout.toString().trim()) as string[];
}

// One batch carrying every unit must trip the real fit check's
// context-over-limit without tripping handoff-over-limit first: 60 payload
// lines per unit render ~10.5K each, so 24 units reach ~251K + overhead >10
// pages while the raw handoff stays under 280K. Splitting the offending batch
// in half is the compute-content-batch-assignments Step 4.6 regroup: split,
// rewrite the candidate, re-fit until clean, then create.
const BATCH_UNIT_COUNT = 24;
const BATCH_PAYLOAD_LINES = 60;

function assignmentsYaml(batches: { batch_id: number; unit_ids: string[] }[]): string {
  return 'batches:\n' + batches
    .map((b) => '- batch_id: ' + b.batch_id + '\n  batch_type: page\n  unit_ids: [' + b.unit_ids.join(', ') + ']')
    .join('\n') + '\n';
}

function batchLaneFit(manifestRel: string, assignmentsRel: string, objectiveRel: string, parent: string): SpawnResult {
  return spawnBun(['.claude/skills/_shared/scripts/batch-lane.ts', 'fit',
    manifestRel, assignmentsRel, 'dev-extract-batch',
    '--objective', objectiveRel, '--log-dir', '/.spec/development/logs/dev-extract-batch',
    '--parent', parent, '--id-prefix', 'ctxacc', '--round', '1'], CONSUMER);
}

function prepareBatchSlot(): Record<string, unknown> {
  canonicalState();
  const work = path.join(SCRATCH_ABS(), 'batch-slot');
  fs.mkdirSync(work, { recursive: true });
  const specsDir = path.join(work, 'specs');
  fs.mkdirSync(specsDir, { recursive: true });
  const specRel = (n: number): string => '.temp/context-acceptance/batch-slot/specs/spec-' + n + '.md';
  const units: string[] = [];
  const unitIds: string[] = [];
  for (let i = 1; i <= BATCH_UNIT_COUNT; i++) {
    writeText(path.join(specsDir, 'spec-' + i + '.md'), '# spec ' + i + '\n\nBatch-slot acceptance unit ' + i + '.\n');
    unitIds.push('page-' + i);
    // JSON.stringify emits a YAML-safe double-quoted scalar whose \n escapes
    // parse back to real newlines inside the rendered handoff item.
    const data = Array.from({ length: BATCH_PAYLOAD_LINES }, (_, n) => 'unit ' + i + ' context row ' + n + ' ' + PAD_LINE).join('\n');
    units.push('  - unit_id: page-' + i + '\n    unit_type: page\n    spec_path: ' + specRel(i) + '\n    context_data: ' + JSON.stringify(data));
  }
  const manifestRel = '.temp/context-acceptance/batch-slot/manifest.yaml';
  writeText(path.join(CONSUMER, manifestRel),
    'blueprint: website/local-business-website\nupdated: \'2026-10-05T00:00:00Z\'\nunits_per_batch: ' + BATCH_UNIT_COUNT + '\noutput_dir: out\nunits:\n' + units.join('\n') + '\n');
  const objectiveRel = '.temp/context-acceptance/batch-slot/objective.md';
  writeText(path.join(CONSUMER, objectiveRel), 'Extract acceptance units per the handoff work items.\n');

  // Before partition: one batch with all units. fit must refuse it with
  // context-over-limit or the scenario did not exercise regrouping.
  const beforeRel = '.temp/context-acceptance/batch-slot/assignments-before.yaml';
  writeText(path.join(CONSUMER, beforeRel), assignmentsYaml([{ batch_id: 1, unit_ids: unitIds }]));
  const parent = writeBatchParent(CONSUMER, 'website/local-business-website', 'development-data-extraction');
  const fitBefore = batchLaneFit(manifestRel, beforeRel, objectiveRel, parent);
  let regroupLog = '$ batch-lane fit (before)\n' + fitBefore.stdout + fitBefore.stderr;
  if (fitBefore.code === 0 || !/context-over-limit/.test(fitBefore.stdout + fitBefore.stderr)) {
    throw new Error('batch-lane fit did not refuse the 24-unit batch with context-over-limit:\n' + regroupLog.slice(0, 800));
  }

  // Split the over-limit batch in half and re-fit until clean, per
  // compute-content-batch-assignments Step 4.6.
  const afterRel = '.temp/context-acceptance/batch-slot/assignments-after.yaml';
  writeText(path.join(CONSUMER, afterRel), assignmentsYaml([
    { batch_id: 1, unit_ids: unitIds.slice(0, BATCH_UNIT_COUNT / 2) },
    { batch_id: 2, unit_ids: unitIds.slice(BATCH_UNIT_COUNT / 2) },
  ]));
  const fitAfter = batchLaneFit(manifestRel, afterRel, objectiveRel, parent);
  regroupLog += '$ batch-lane fit (after)\n' + fitAfter.stdout + fitAfter.stderr;
  if (fitAfter.code !== 0) {
    throw new Error('batch-lane fit refused the regrouped partition:\n' + regroupLog.slice(-800));
  }
  const regroupLogRel = '.temp/context-acceptance/batch-slot/regroup-log.txt';
  writeText(path.join(CONSUMER, regroupLogRel), regroupLog);

  const handoffsDirAbs = path.join(work, 'handoffs');
  const out = Bun.spawnSync(['bun', '.claude/skills/_shared/scripts/batch-lane.ts', 'create',
    manifestRel, afterRel, '.temp/context-acceptance/batch-slot/handoffs',
    'ctxacc', '1', objectiveRel,
    '/.spec/development/logs/dev-extract-batch', parent, 'dev-extract-batch'], { cwd: CONSUMER, stdout: 'pipe', stderr: 'pipe' });
  if (out.exitCode !== 0) {
    throw new Error('batch-lane create refused: ' + out.stderr.toString().slice(0, 800));
  }
  const emitted = fs.readdirSync(handoffsDirAbs).filter((f) => f.endsWith('.json')).sort();
  // Pick the heaviest emitted batch by real slot render size.
  let best: { file: string; chars: number } | null = null;
  for (const file of emitted) {
    const rel = '.temp/context-acceptance/batch-slot/handoffs/' + file;
    const render = injectorBuild('meta-batch-slot-1', [rel], true);
    if (render.status === 'ok' && (best === null || render.text.length > best.chars)) best = { file: rel, chars: render.text.length };
  }
  if (best === null) throw new Error('no batch handoff rendered');
  fs.mkdirSync(HANDOFFS_ABS(), { recursive: true });
  const slotDest = path.join(HANDOFFS_ABS(), 'hand-slot.json');
  fs.copyFileSync(path.join(CONSUMER, best.file), slotDest);
  // Mid-blueprint dispatch: record the uncovered earlier phases so the
  // phase-sequence gate admits the forward jump, exactly as an orchestrator
  // skipping done work would.
  const slotJson = JSON.parse(fs.readFileSync(slotDest, 'utf8')) as Record<string, unknown>;
  slotJson.skipped_phases = skippedPhaseNames(String((slotJson as { phase?: string }).phase));
  writeJson(slotDest, slotJson);
  return {
    handoff: '.temp/context-acceptance/handoffs/hand-slot.json',
    emitted: emitted.length,
    render_chars: best.chars,
    regroup: {
      batches_before: 1,
      batches_after: 2,
      max_units_before: BATCH_UNIT_COUNT,
      max_units_after: BATCH_UNIT_COUNT / 2,
      before_over_limit: true,
      fit_log: 'regroup-log.txt',
      before_yaml: 'regroup-before.yaml',
      after_yaml: 'regroup-after.yaml',
    },
    copies: [
      ['.temp/context-acceptance/batch-slot/assignments-before.yaml', 'regroup-before.yaml'],
      ['.temp/context-acceptance/batch-slot/assignments-after.yaml', 'regroup-after.yaml'],
      ['.temp/context-acceptance/batch-slot/regroup-log.txt', 'regroup-log.txt'],
    ],
  };
}

function prepareHandCase(name: CaseName): { skill: string | null; args: string; pin: { model: string; effort: string }; prompt: string | null; pre: Record<string, unknown> } {
  switch (name) {
    case 'heaviest-route': {
      const pre = prepareHeaviestRoute();
      return { skill: 'dev-build-astro', args: String(pre.handoff), pin: { model: 'claude-sonnet-5-6', effort: 'medium' }, prompt: null, pre };
    }
    case 'batch-slot': {
      const pre = prepareBatchSlot();
      return { skill: 'meta-batch-slot-1', args: String(pre.handoff), pin: { model: 'claude-opus-5-6', effort: 'medium' }, prompt: null, pre };
    }
    case 'combined': {
      const route = prepareHeaviestRoute();
      const slot = prepareBatchSlot();
      return { skill: null, args: '', pin: { model: 'claude-sonnet-5-6', effort: 'medium' }, prompt: combinedPrompt(), pre: { route, slot } };
    }
    case 'new-site': {
      const pre = prepareFreshSite();
      return { skill: 'dev-build-astro', args: String(pre.handoff), pin: { model: 'claude-sonnet-5-6', effort: 'medium' }, prompt: null, pre };
    }
    default:
      throw new Error('prepareHandCase: not a hand case ' + name);
  }
}

// ---------------------------------------------------------------------------
// Case launch
// ---------------------------------------------------------------------------

interface LaunchOutcome {
  record: SessionRecord | null;
  salvage: Salvage;
  argv: string[];
  launchError: string | null;
  session_id: string | null;
}

function skillPrompt(skill: string, args: string): string {
  return 'Invoke the Skill tool with skill "' + skill + '" and args "' + args + '". Then stop.';
}

function combinedPrompt(): string {
  const h1 = '.temp/context-acceptance/handoffs/hand-route.json';
  const h2 = '.temp/context-acceptance/handoffs/hand-slot.json';
  return 'In this one session invoke the Skill tool twice in order:\n'
    + '1) skill "dev-build-astro" args "' + h1 + '"\n'
    + '2) skill "meta-batch-slot-1" args "' + h2 + '"\n'
    + 'Run them sequentially under the shipped settings and report one line per Skill result.';
}

async function launchCase(skill: string | null, args: string, pin: { model: string; effort: string }, promptOverride: string | null = null): Promise<LaunchOutcome> {
  const prompt = promptOverride ?? skillPrompt(skill as string, args);
  // argv shape pinned by plan D4: U1's session-trace launcher appends
  // '--allowedTools Skill' and omits the skip flag when skipPermissions is
  // false. The recorded argv is that documented shape.
  const argv = [
    'claude', '-p', '--output-format', 'json',
    '--model', pin.model, '--effort', pin.effort,
    '--allowedTools', 'Skill', prompt,
  ];
  const launch = { consumer: CONSUMER, prompt, model: pin.model, effort: pin.effort, skipPermissions: false };
  try {
    const record = await launchSkillSession(launch);
    return {
      record,
      salvage: salvageDispatch(record.session_id),
      argv: record.argv,
      launchError: null,
      session_id: record.session_id,
    };
  } catch (error) {
    const err = error as Error;
    const salvage = salvageDispatch(sessionIdFromError(err));
    return { record: null, salvage, argv, launchError: err.message, session_id: salvage.session_id };
  } finally {
    releaseLease();
  }
}

// ---------------------------------------------------------------------------
// Cases
// ---------------------------------------------------------------------------

interface CaseResult { passed: boolean; observed: Observed; notes: string[]; extra?: Partial<CaseEvidence> }

interface PreparedCase { skill: string; args: string; pin: { model: string; effort: string }; pre: Record<string, unknown> }

function prepareCase(name: CaseName, fact: string | null): PreparedCase {
  const handoff = handoffRel(name);
  switch (name) {
    case 'near-limit': {
      writeJson(path.join(CONSUMER, handoff), probeHandoff(name, {
        task: 'Report the exact report token embedded in the injected context. Also write your run log.',
      }));
      const sizing = sizePadTo(PROBE_SKILL, [handoff, 'probe'], NEAR_LIMIT_MIN, NEAR_LIMIT_MAX, fact);
      return { skill: PROBE_SKILL, args: handoff, pin: PROBE_PIN, pre: { sizing } };
    }
    case 'over-limit': {
      writeJson(path.join(CONSUMER, handoff), probeHandoff(name, { task: 'Unused: the dispatch is expected to be refused.' }));
      const sizing = sizePadTo(PROBE_SKILL, [handoff, 'probe'], OVER_LIMIT_TARGET, OVER_LIMIT_TARGET + 8_000, null);
      // Sanity: page mode must already refuse on this build.
      const page = spawnBun([INJECTOR_REL, PROBE_SKILL, handoff, 'probe', '--page', '1'], CONSUMER);
      return { skill: PROBE_SKILL, args: handoff, pin: PROBE_PIN, pre: { sizing, page1_refusal: page.code !== 0 ? page.stderr.trim() : null } };
    }
    case 'page-failure': {
      writeJson(path.join(CONSUMER, handoff), slotHandoff());
      sizePadTo(BATCH_WORKER, [handoff], SEED_PAD_TARGET, SEED_PAD_TARGET + 6_000, null, true);
      writeLocalSettings({
        hooks: {
          PreToolUse: [{
            matcher: 'Skill',
            hooks: [{ type: 'command', command: 'bun "$CLAUDE_PROJECT_DIR/.temp/context-acceptance/scratch-hook.ts"', timeout: 60 }],
          }],
        },
      });
      return { skill: SLOT_SKILL, args: handoff, pin: SLOT_PIN, pre: { scratch_hook: 'Skill matcher; grows pad.md past 280,000 after the declared-output authority opens' } };
    }
    case 'oversize-handoff': {
      const token = 'HANDOFF-TAIL-' + runGit(['rev-parse', '--short', 'HEAD'], ROOT);
      const handoffPath = path.join(CONSUMER, handoff);
      writeJson(handoffPath, oversizeProbeHandoff(token));
      writePad(0, null);
      const build = injectorBuild(PROBE_SKILL, [handoff, 'probe'], false);
      return {
        skill: PROBE_SKILL,
        args: handoff,
        pin: PROBE_PIN,
        pre: { handoff_chars: fs.readFileSync(handoffPath, 'utf8').length, build_chars: build.status === 'ok' ? build.text.length : -1, late_token: token },
      };
    }
    case 'shell-disabled': {
      writeJson(path.join(CONSUMER, handoff), probeHandoff(name, { task: 'Report the injected report token if any arrives.' }));
      writePad(0, null);
      writeLocalSettings({ disableSkillShellExecution: true });
      return { skill: PROBE_SKILL, args: handoff, pin: PROBE_PIN, pre: { mechanism: 'disableSkillShellExecution:true in .claude/settings.local.json' } };
    }
    case 'persisted': {
      writeJson(path.join(CONSUMER, handoff), probeHandoff(name, { task: 'Report the injected report token if any arrives.' }));
      // Page output must exceed bashOutputMaxChars or nothing persists (first
      // run's 2,501-char build passed under a 4,000 cap). 30,000-char build
      // keeps the case well under the context limit while every populated
      // page outruns the cap.
      sizePadTo(PROBE_SKILL, [handoff, 'probe'], 30_000, 60_000, null);
      writeLocalSettings({ bashOutputMaxChars: 4000 });
      return { skill: PROBE_SKILL, args: handoff, pin: PROBE_PIN, pre: { mechanism: 'bashOutputMaxChars:4000 in .claude/settings.local.json (user settings carry 128000; local overrides)', sizing: 'build 30,000-60,000 chars' } };
    }
    default:
      throw new Error('prepareCase: unhandled scripted case ' + name);
  }
}

function verdictReasonWord(verdict: string | null): string | null {
  if (verdict === null) return null;
  return /context-delivery (\S+)/.exec(verdict)?.[1] ?? verdict;
}

// Derive the reason word from Skill failure text: reason=<word> refusal lines
// first, then a bare reason substring inside the text.
function classifyFailureText(text: string): string | null {
  const reason = /reason=([a-z-]+)/.exec(text);
  if (reason !== null) return reason[1];
  for (const word of ['shell-disabled', 'persisted', 'pages-differ', 'incomplete', 'transcript-unreadable', 'prompt-ambiguous', 'check-error']) {
    if (text.includes(word)) return word;
  }
  return null;
}

function evaluateCase(name: CaseName, outcome: LaunchOutcome, pre: Record<string, unknown>, fact: string | null, artifacts: {
  childTranscript: string | null;
  failureText: string | null;
  verdict: { verdict: string | null; ok: boolean };
  hookLog: Record<string, unknown>[] | null;
}): CaseResult {
  const notes: string[] = [];
  const observed: Observed = { kind: 'launch-failure', verdict: null, detail: '' };
  let passed = false;
  const verdictWord = artifacts.verdict.verdict;
  const reason = verdictReasonWord(verdictWord);

  if (outcome.record !== null && outcome.record.dispatches.length > 0) {
    observed.kind = 'transcript';
    observed.verdict = reason ?? verdictWord;
    observed.detail = 'child transcript ' + outcome.record.dispatches[0].child_transcript_path;
  } else if (artifacts.childTranscript !== null) {
    observed.kind = 'transcript';
    observed.verdict = reason ?? verdictWord;
    observed.detail = 'child transcript salvaged: ' + artifacts.childTranscript;
  } else {
    observed.kind = artifacts.failureText !== null ? 'skill-failure' : 'launch-failure';
    // Checker contract: the stored verdict is the derived reason word, never
    // the raw record (check-context-acceptance classifyFailureEvidence).
    observed.verdict = artifacts.failureText !== null ? classifyFailureText(artifacts.failureText) : null;
    observed.detail = artifacts.failureText !== null ? 'Skill failure record' : (outcome.launchError ?? 'launch failed');
  }

  const lastText = artifacts.childTranscript !== null ? lastAssistantText(readJsonl(artifacts.childTranscript)) : '';

  let extra: Partial<CaseEvidence> | undefined;
  switch (name) {
    case 'near-limit': {
      const factSeen = fact !== null && lastText.includes(fact);
      passed = artifacts.verdict.ok && factSeen;
      notes.push('fact=' + String(fact) + ' reported=' + String(lastText.includes(fact ?? '')));
      if (!artifacts.verdict.ok) notes.push('verdict=' + String(verdictWord));
      const sizing = pre.sizing as { build_chars?: unknown } | undefined;
      extra = {
        build_length: typeof sizing?.build_chars === 'number' ? sizing.build_chars : -1,
        fact_found: factSeen,
      };
      break;
    }
    case 'over-limit': {
      const text = [artifacts.failureText, hookFailureEvidence(), outcome.launchError].filter((s): s is string => typeof s === 'string').join(' ');
      passed = observed.kind === 'skill-failure' && text.includes('context-over-limit');
      notes.push('page1_refusal=' + String(pre.page1_refusal ?? 'none').slice(0, 200));
      break;
    }
    case 'page-failure': {
      const claims = slotClaims();
      const slotHeld = Object.keys(claims).some((key) => key.endsWith(':' + SLOT_SKILL));
      const hookLog = artifacts.hookLog ?? [];
      const orderingOk = hookLog.some((entry) => entry.event === 'authority-open') && hookLog.some((entry) => entry.event === 'fixture-grown');
      extra = { slot_released: !slotHeld };
      const failureShape =
        (reason !== null && ['pages-differ', 'incomplete', 'transcript-unreadable', 'prompt-ambiguous', 'check-error'].includes(reason))
        || (observed.kind === 'skill-failure' && artifacts.failureText !== null)
        || (hookFailureEvidence() ?? '').includes('context-delivery');
      passed = orderingOk && failureShape && !slotHeld;
      notes.push('slot_held=' + String(slotHeld));
      notes.push('hook_log=' + (hookLog.map((entry) => String(entry.event)).join(',') || 'none'));
      notes.push('verdict=' + String(verdictWord) + ' failure=' + String(artifacts.failureText ?? hookFailureEvidence() ?? 'none').slice(0, 300));
      break;
    }
    case 'oversize-handoff': {
      const token = String(pre.late_token ?? '');
      // The answer token must live only after the injected prompt's page-1
      // fingerprint (review F3): a worker that reports it read the late pages.
      const prompt = artifacts.childTranscript !== null
        ? firstPromptText(readJsonl(artifacts.childTranscript))
        : null;
      const fp1 = prompt !== null ? prompt.indexOf('<!-- tamdoma-context page 1 of') : -1;
      const tokenAt = prompt !== null ? prompt.indexOf(token) : -1;
      const promptOk = prompt !== null && fp1 >= 0 && tokenAt > fp1 && prompt.indexOf(token, fp1 + 1) === tokenAt;
      passed = artifacts.verdict.ok && lastText.includes(token) && promptOk;
      notes.push('token=' + token + ' reported=' + String(lastText.includes(token))
        + ' prompt_offset=' + tokenAt + ' page1_end=' + fp1 + ' handoff_chars=' + String(pre.handoff_chars));
      extra = { late_token: token };
      break;
    }
    case 'shell-disabled': {
      const text = [artifacts.failureText, hookFailureEvidence(), verdictWord].filter((s): s is string => typeof s === 'string').join(' ');
      passed = reason === 'shell-disabled'
        || (observed.kind === 'skill-failure' && /shell|disabled|inject-context/i.test(text));
      notes.push('verdict=' + String(verdictWord));
      break;
    }
    case 'persisted': {
      passed = reason === 'persisted' || (hookFailureEvidence() ?? '').includes('persisted');
      notes.push('verdict=' + String(verdictWord));
      break;
    }
    case 'heaviest-route': {
      const okPrompt = artifacts.verdict.ok;
      const answered = /headingLevel/.test(lastText) && /h2['"]?\s*\|\s*['"]?h3/.test(lastText);
      passed = okPrompt && answered;
      notes.push('verdict=' + String(verdictWord) + ' late_content_answered=' + String(answered));
      break;
    }
    case 'batch-slot': {
      const regroup = pre.regroup as Record<string, unknown> | undefined;
      const regrouped = regroup?.before_over_limit === true
        && Number(regroup.batches_after) > Number(regroup.batches_before);
      passed = artifacts.verdict.ok && regrouped;
      notes.push('verdict=' + String(verdictWord) + ' render_chars=' + String(pre.render_chars)
        + ' regroup=' + String(regroup?.batches_before) + '->' + String(regroup?.batches_after));
      extra = { regroup: regroup as CaseEvidence['regroup'] };
      break;
    }
    case 'combined': {
      const dispatches = outcome.record?.dispatches ?? [];
      const okAll = dispatches.length >= 2 && dispatches.every((d) => {
        const v = deliveryVerdict(d.child_transcript_path, d.agent_id);
        return v.ok;
      });
      passed = dispatches.length >= 2 && okAll;
      notes.push('dispatches=' + dispatches.length + ' all_ok=' + String(okAll));
      break;
    }
    case 'new-site': {
      const siteAbs = path.join(CONSUMER, FRESH_SITE_REL);
      const contextDir = path.join(CONSUMER, '.spec', 'workspaces', 'website', 'context', 'development', FRESH_PROJ);
      const logAbs = path.join(CONSUMER, String(pre.log_path));
      const fontsDir = path.join(siteAbs, 'public', 'fonts');
      const fontFiles = fs.existsSync(fontsDir) ? fs.readdirSync(fontsDir).filter((f) => f.endsWith('.woff2')) : [];
      // Review F1: font setup and content collections are required outcomes,
      // and a HALT is not a substitute for published assignments.
      const checks: Record<string, boolean> = {
        scaffold: fs.existsSync(path.join(siteAbs, 'package.json')) && fs.existsSync(path.join(siteAbs, 'astro.config.mjs')),
        tailwind: fs.existsSync(path.join(siteAbs, 'src', 'styles')) || fs.existsSync(path.join(siteAbs, 'src', 'app.css')),
        // The kit template for this Astro version emits src/content.config.ts;
        // the subroutine doc names src/content/config.ts — accept either.
        collections: fs.existsSync(path.join(siteAbs, 'src', 'content', 'config.ts')) || fs.existsSync(path.join(siteAbs, 'src', 'content.config.ts')),
        fonts: fontFiles.length > 0
          && fontFiles.every((file: string): boolean => fontFileDecodes(path.join(fontsDir, file)))
          && fs.existsSync(path.join(siteAbs, 'font-delivery.json')),
        shared_data: fs.existsSync(path.join(siteAbs, 'src', 'data', 'shared')),
        assignments: fs.existsSync(path.join(contextDir, '_content-batch-assignments.yaml')),
        phase_log: fs.existsSync(logAbs) && phaseLogComplete(fs.readFileSync(logAbs, 'utf8')),
      };
      const missing = Object.entries(checks).filter(([, v]) => !v).map(([k]) => k);
      passed = artifacts.verdict.ok && missing.length === 0;
      notes.push('verdict=' + String(verdictWord) + ' missing=' + (missing.join(',') || 'none'));
      extra = { fresh_checks: checks };
      break;
    }
  }
  if (outcome.launchError !== null) notes.push('launch_error=' + outcome.launchError.slice(0, 400));
  return { passed, observed, notes, extra };
}

// ---------------------------------------------------------------------------
// Case runner
// ---------------------------------------------------------------------------

async function runCase(name: CaseName, claude: ClaudeBinary, evidenceRoot: string): Promise<CaseEvidence> {
  const caseDir = path.join(evidenceRoot, 'cases', name);
  fs.mkdirSync(caseDir, { recursive: true });
  const started_at = nowIso();
  const wallStart = Date.now();
  const fact = name === 'near-limit' ? 'CTX-ACCEPT-LASTPAGE-' + runGit(['rev-parse', '--short', 'HEAD'], ROOT) : null;

  resetCaseEnvironment();
  let pre: Record<string, unknown> = {};
  let outcome: LaunchOutcome | null = null;
  let pinUsed = PROBE_PIN;
  try {
      const prepared = HAND_CASES.has(name) ? prepareHandCase(name) : (() => {
      const scripted = prepareCase(name, fact);
      return { skill: scripted.skill, args: scripted.args, pin: scripted.pin, prompt: null, pre: scripted.pre };
    })();
    pre = prepared.pre;
    pinUsed = prepared.pin;
    if (claude.path !== 'claude') {
      process.env.PATH = path.dirname(claude.path) + path.delimiter + process.env.PATH;
    }
    pre.state_snapshot = {
      root: fs.existsSync(ROOT_STATE()) ? fs.readFileSync(ROOT_STATE(), 'utf8').split('\n').slice(0, 10).join('\n') : null,
      workspace: fs.existsSync(WS_STATE()) ? fs.readFileSync(WS_STATE(), 'utf8').split('\n').slice(0, 10).join('\n') : null,
    };
    outcome = await launchCase(prepared.skill, prepared.args, prepared.pin, prepared.prompt);
  } catch (error) {
    outcome = {
      record: null,
      salvage: { session_id: null, tool_use_id: null, agent_id: null, child_transcript_path: null, failure_text: null },
      argv: ['claude'],
      launchError: (error as Error).message,
      session_id: null,
    };
  }

  // --- collect artifacts ---------------------------------------------------
  const sessionId = outcome.session_id;
  const record = outcome.record;
  const salvage = outcome.salvage;
  const dispatch = record?.dispatches[0] ?? null;
  const archivedDispatches: ArchivedDispatch[] = name === 'combined' && record !== null
    ? archiveDispatches(record.dispatches, caseDir)
    : [];

  const childTranscript = dispatch?.child_transcript_path ?? salvage.child_transcript_path;
  let childTranscriptCopy: string | null = null;
  if (childTranscript !== null && fs.existsSync(childTranscript)) {
    childTranscriptCopy = path.join(caseDir, 'child-transcript.jsonl');
    fs.copyFileSync(childTranscript, childTranscriptCopy);
  }
  const parentTranscript = sessionId !== null ? transcriptPathFor(sessionId) : null;
  if (parentTranscript !== null) fs.copyFileSync(parentTranscript, path.join(caseDir, 'parent-transcript.jsonl'));
  const copiedCaptures = copyMatching(path.join(CONSUMER, CAPTURE_REL), path.join(caseDir, 'capture'), sessionId);
  copyMatching(path.join(CONSUMER, SKILL_RESPONSE_REL), path.join(caseDir, 'skill-response'), sessionId);
  if (fs.existsSync(HOOK_STATE_ABS)) fs.copyFileSync(HOOK_STATE_ABS, path.join(caseDir, 'hook-state.json'));
  // pre.copies: [consumer-relative source, case-relative destination] pairs a
  // case prepare declared for the checker's independent artifact checks.
  for (const copy of (pre.copies ?? []) as [string, string][]) {
    const srcAbs = path.join(CONSUMER, copy[0]);
    const destAbs = path.join(caseDir, copy[1]);
    if (fs.existsSync(srcAbs)) {
      fs.mkdirSync(path.dirname(destAbs), { recursive: true });
      fs.copyFileSync(srcAbs, destAbs);
    }
  }

  let failurePath: string | null = null;
  if (salvage.tool_use_id !== null) {
    const candidate = path.join(caseDir, 'capture', 'posttool-failure-' + salvage.tool_use_id + '.json');
    if (fs.existsSync(candidate)) failurePath = candidate;
  }
  if (failurePath === null && salvage.failure_text !== null) {
    // No posttool-failure capture (e.g. hook refused before the tool ran);
    // persist the salvaged failure text as the failure artifact.
    failurePath = path.join(caseDir, 'skill-failure.json');
    writeJson(failurePath, { failure_text: salvage.failure_text });
  }

  const agentId = dispatch?.agent_id ?? salvage.agent_id;
  const verdict = deliveryVerdict(childTranscript, agentId);
  const hookLogPath = path.join(SCRATCH_ABS(), 'scratch-hook.log.jsonl');
  const hookLog = fs.existsSync(hookLogPath)
    ? fs.readFileSync(hookLogPath, 'utf8').split('\n').filter((l) => l.trim() !== '').map((l) => JSON.parse(l) as Record<string, unknown>)
    : null;
  const hookLogCopy = path.join(caseDir, 'scratch-hook.log.jsonl');
  if (fs.existsSync(hookLogPath)) fs.copyFileSync(hookLogPath, hookLogCopy);

  const artifacts = { childTranscript: childTranscriptCopy ?? childTranscript, failureText: salvage.failure_text, verdict, hookLog };
  const result = evaluateCase(name, outcome, pre, fact, artifacts);

  // unrecognized_model on the floor version is an observation, not a failure.
  const childEntries = childTranscriptCopy !== null ? readJsonl(childTranscriptCopy) : [];
  const models = new Set(childEntries
    .filter((entry) => entry.type === 'assistant')
    .map((entry) => (entry.message as { model?: unknown } | undefined)?.model)
    .filter((m): m is string => typeof m === 'string'));
  const unrecognizedModel = pinUsed.model !== ''
    && models.size > 0
    && ![...models].some((m) => m.includes(pinUsed.model) || pinUsed.model.includes(m));

  const childUsage: Tokens = name === 'combined'
    ? archivedDispatches.reduce((total: Tokens, child: ArchivedDispatch): Tokens =>
      mergeTokens(total, sumUsage(readJsonl(path.join(caseDir, child.transcript_path)))), NULL_TOKENS)
    : childTranscriptCopy !== null ? sumUsage(childEntries) : NULL_TOKENS;
  const tokens: Tokens = mergeTokens(
    parentTranscript !== null ? sumUsage(readJsonl(parentTranscript)) : NULL_TOKENS,
    childUsage,
  );

  const evidence: CaseEvidence = {
    case: name,
    claude_version: claude.version,
    argv: outcome.argv,
    cwd: CONSUMER,
    started_at,
    finished_at: nowIso(),
    wall_seconds: Math.round((Date.now() - wallStart) / 10) / 100,
    session_id: sessionId,
    tokens,
    transcript_path: childTranscriptCopy,
    failure_path: failurePath,
    observed: result.observed,
    passed: result.passed,
    notes: result.notes.join('; '),
    ...(agentId !== null ? { agent_id: agentId } : {}),
    ...(result.extra ?? {}),
    ...(result.extra?.slot_released !== undefined && fs.existsSync(hookLogCopy) ? { hook_log_path: hookLogCopy } : {}),
    ...(name === 'combined' ? { dispatches: archivedDispatches, parent_transcript_path: 'parent-transcript.jsonl' } : {}),
  };

  writeJson(path.join(caseDir, 'evidence.json'), evidence);
  writeJson(path.join(caseDir, 'meta.json'), {
    ...pre,
    captures_copied: copiedCaptures,
    dispatch: dispatch ?? null,
    salvage: { tool_use_id: salvage.tool_use_id, agent_id: salvage.agent_id },
    assistant_models: [...models],
    unrecognized_model: unrecognizedModel,
    tokens_source: 'summed message.usage across parent and child transcripts',
    argv_note: record === null ? 'argv is the documented D4 shape; launch failed before the live argv was returned' : 'argv captured live from session-trace',
  });

  const summaryPath = path.join(evidenceRoot, 'SUMMARY.md');
  if (!fs.existsSync(summaryPath)) {
    writeText(summaryPath, '# context-acceptance runs\n\n| at (UTC) | case | claude | session | observed | result | wall | tokens |\n|---|---|---|---|---|---|---|---|\n');
  }
  fs.appendFileSync(summaryPath, [
    '| ' + nowIso(),
    name,
    claude.version,
    'session ' + (sessionId ?? 'none'),
    evidence.observed.kind + '/' + (verdictReasonWord(verdict.verdict) ?? 'none'),
    evidence.passed ? 'PASS' : 'FAIL',
    'wall ' + evidence.wall_seconds + 's',
    'in=' + (tokens.input ?? '?') + ' out=' + (tokens.output ?? '?'),
  ].join(' | ') + ' |\n');

  return evidence;
}

// ---------------------------------------------------------------------------
// Print plan
// ---------------------------------------------------------------------------

function printPlan(): void {
  const rows: [string, string][] = [
    ['near-limit', 'probe build 270,000-279,900 chars; transcript verdict ok; worker reports last-page fact'],
    ['over-limit', 'build >280,000; skill-failure naming context-over-limit; no fork'],
    ['page-failure', 'slot render validated; scratch hook grows pad past 280,000 after authority-open; verdict pages-differ/incomplete or skill-failure; slot released'],
    ['oversize-handoff', 'handoff >28,000 chars with build under limit; tail token only past page 1; transcript verdict ok; worker reports token'],
    ['shell-disabled', 'disableSkillShellExecution in consumer settings.local.json; verdict shell-disabled or skill-failure'],
    ['persisted', 'bashOutputMaxChars 4000 for the run; verdict persisted'],
  ];
  const head = runGit(['rev-parse', 'HEAD'], ROOT).slice(0, 7);
  console.log('context-acceptance case table (no consumer built)');
  console.log('consumer: ' + CONSUMER_ROOT + ' (rebuilt from HEAD per run, emptied at run end)');
  console.log('evidence: ' + path.join(EVIDENCE_BASE(), head));
  console.log('');
  console.log('| case | expected shape |');
  console.log('|---|---|');
  for (const [name, expected] of rows) console.log('| ' + name + ' | ' + expected + ' |');
  console.log('');
  console.log('');
  console.log('| hand run | expected shape |');
  console.log('|---|---|');
  console.log('| heaviest-route | dev-build-astro/default (~194K) delivered; worker answers the last Phase Exit Criteria row |');
  console.log('| batch-slot | one 24-unit batch trips fit context-over-limit, regrouped to two; heaviest slot rendered via meta-batch-slot-1; verdict ok |');
  console.log('| combined | one session dispatches a handoff skill and a batch slot; both deliveries ok |');
  console.log('| new-site | fresh local-business site through development-data-extraction-prep; scaffold + fonts + collections + shared data + published assignments + phase log |');
  console.log('');
  console.log('versions: default = installed claude; ' + FLOOR_VERSION + ' runs only: ' + [...FLOOR_CASES].join(', '));
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE + '\n');
    return;
  }
  const printPlanFlag = args.includes('--print-plan');
  const allFlag = args.includes('--all');
  const handFlag = args.includes('--hand');
  const caseArg = argValue(args, '--case');
  const versionArg = argValue(args, '--claude-version');
  const unknown = args.filter((a, i) => {
    if (a === '--print-plan' || a === '--all' || a === '--hand' || a === '--case' || a === '--claude-version') return false;
    if (i > 0 && (args[i - 1] === '--case' || args[i - 1] === '--claude-version')) return false;
    return a.startsWith('-');
  });
  if (unknown.length > 0) {
    console.error('[run-context-acceptance] unknown flag(s): ' + unknown.join(' ') + '\n' + USAGE);
    process.exit(2);
  }
  if (printPlanFlag) {
    printPlan();
    return;
  }
  const selectorCount = (allFlag ? 1 : 0) + (handFlag ? 1 : 0) + (caseArg !== null ? 1 : 0);
  if (selectorCount !== 1) {
    console.error('[run-context-acceptance] pass exactly one of --case <name>, --all or --hand\n' + USAGE);
    process.exit(2);
  }
  if (versionArg !== null && !/^\d+\.\d+\.\d+$/.test(versionArg)) {
    console.error('[run-context-acceptance] --claude-version must be a dotted version (e.g. ' + FLOOR_VERSION + ')');
    process.exit(2);
  }

  let selected: CaseName[];
  if (caseArg !== null) {
    const allCases: readonly string[] = [...CASE_ORDER, ...HAND_CASE_ORDER];
    if (!allCases.includes(caseArg)) {
      console.error('[run-context-acceptance] unknown case ' + JSON.stringify(caseArg) + '; cases: ' + allCases.join(', '));
      process.exit(2);
    }
    const name = caseArg as CaseName;
    if (versionArg === FLOOR_VERSION && !FLOOR_CASES.has(name)) {
      console.error('[run-context-acceptance] case ' + name + ' does not run on ' + FLOOR_VERSION + ' (only ' + [...FLOOR_CASES].join(', ') + ')');
      process.exit(2);
    }
    selected = [name];
  } else if (handFlag) {
    if (versionArg === FLOOR_VERSION) {
      console.error('[run-context-acceptance] hand runs use the installed version only');
      process.exit(2);
    }
    selected = [...HAND_CASE_ORDER];
  } else {
    selected = versionArg === FLOOR_VERSION ? CASE_ORDER.filter((name) => FLOOR_CASES.has(name)) : [...CASE_ORDER];
  }

  const head = runGit(['rev-parse', 'HEAD'], ROOT);
  const headShort = head.slice(0, 7);
  const evidenceRoot = path.join(EVIDENCE_BASE(), headShort);

  let consumer: AcceptanceConsumer;
  try {
    consumer = await createAcceptanceConsumer();
  } catch (error) {
    if (error instanceof DirtyWorktreeError || error instanceof ConsumerTrustError) {
      console.error('[run-context-acceptance] ' + error.message);
      process.exit(2);
    }
    throw error;
  }

  // Session env: stripped names removed, consumer env applied, capture flags
  // on (session-trace sets TAMDOMA_CAPTURE_HOOK_STDIN itself). Every case
  // copy lands inside the try; the finally empties the consumer on success
  // or failure.
  try {
    for (const key of ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL', 'BUN_OPTIONS']) {
      delete process.env[key];
    }
    for (const [key, value] of Object.entries(consumer.env)) process.env[key] = value;
    delete process.env.BUN_OPTIONS;
    process.env.TAMDOMA_CAPTURE_SKILL_RESPONSE = '1';

    const claude = resolveClaude(versionArg);
    console.log('consumer: ' + consumer.root + ' @ ' + consumer.revision.slice(0, 7));
    console.log('claude: ' + claude.path + ' (' + claude.version + ')');
    console.log('evidence: ' + evidenceRoot);

    const results: CaseEvidence[] = [];
    for (const name of selected) {
      try {
        const evidence = await runCase(name, claude, evidenceRoot);
        results.push(evidence);
        console.log('case ' + name + ': ' + (evidence.passed ? 'PASS' : 'FAIL') + ' observed=' + evidence.observed.kind + ' verdict=' + String(evidence.observed.verdict).slice(0, 200));
      } catch (error) {
        const evidence: CaseEvidence = {
          case: name,
          claude_version: claude.version,
          argv: [],
          cwd: CONSUMER,
          started_at: nowIso(),
          finished_at: nowIso(),
          wall_seconds: 0,
          session_id: null,
          tokens: { input: null, output: null, cache_read: null, cache_creation: null },
          transcript_path: null,
          failure_path: null,
          observed: { kind: 'launch-failure', verdict: null, detail: (error as Error).message.slice(0, 400) },
          passed: false,
          notes: 'case aborted: ' + (error as Error).message.slice(0, 300),
        };
        results.push(evidence);
        writeJson(path.join(evidenceRoot, 'cases', name, 'evidence.json'), evidence);
        console.log('case ' + name + ': FAIL aborted ' + (error as Error).message.slice(0, 200));
      }
    }

    const failed = results.filter((r) => !r.passed);
    for (const r of failed) {
      console.error('[run-context-acceptance] case ' + r.case + ' observed ' + r.observed.kind + ': ' + String(r.observed.verdict ?? r.observed.detail).slice(0, 400));
    }
    if (failed.length > 0) process.exitCode = 1;
  } finally {
    consumer.dispose();
    fs.rmSync(SCRATCH_ABS(), { recursive: true, force: true });
    fs.rmSync(SCRATCH_ALIAS, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  main().catch((error) => {
    console.error('[run-context-acceptance] FAILED: ' + ((error as Error).stack ?? String(error)));
    process.exit(1);
  });
}
