#!/usr/bin/env bun
/**
 * RUN LOOKUP TOOLS PROOF - criterion-3 live driver (issue lookup-tools-webfetch,
 * brief 5). Rebuilds the trusted consumer at .temp/proof-34b/consumer from this
 * worktree's HEAD (deleted when the run ends), seeds a minimal .spec
 * workspace, then runs two halves:
 *
 *   arch  - direct-mode Skill(arch-create-analytics-config, proof-arch.json)
 *           dispatch whose handoff objective carries an explicit lookup task.
 *   batch - batch-lane.ts create emits a test-meta-tag-batch handoff from a
 *           staged manifest+assignments (subject_identity carried); a second
 *           session dispatches Skill(meta-batch-slot-6, <emitted handoff>).
 *
 * Both sessions launch via launchSkillSession with skipPermissions:false at
 * the sonnet+high pin. A half passes when its child transcript shows >=1
 * WebSearch and >=1 WebFetch tool_use whose tool_result carries non-error
 * content AND checkChildTier confirms every child assistant entry runs at
 * claude-sonnet-5-5/high; the batch half also checks the worker log Turns:
 * line. Report and
 * copied evidence land in .temp/lookup-tools-proof/<run>/. Any denial or
 * launch failure is recorded verbatim and exits nonzero - never worked around.
 *
 * Usage: bun .claude/workflow/scripts/run-lookup-tools-proof.ts [--out-dir <dir>]
 */

import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import {
  checkChildTier,
  launchSkillSession,
  type SessionRecord,
  type SkillDispatchRecord,
  type TierCheck,
  type TranscriptEntry,
} from './lib/session-trace';
import {
  createAcceptanceConsumer,
  type AcceptanceConsumer,
} from './lib/context-acceptance-consumer';

const ROOT = path.resolve(__dirname, '../../..');
const WS = 'website';
const BLUEPRINT = 'local-business-website';
const PHASE = 'meta-tag-writing';
const PROJECT = 'proof-lookup';
const PIN = { model: 'claude-sonnet-5-5', effort: 'high' };
const WORKER = 'test-meta-tag-batch';
const SLOT = 'meta-batch-slot-6';
const WS_REL = '.spec/workspaces/' + WS;
const HANDOFF_DIR_REL = '/' + WS_REL + '/orchestrator/handoffs';
const BATCH_LANE = '.claude/skills/_shared/scripts/batch-lane.ts';
const LEASE_SCRIPT = '.claude/workflow/scripts/release-session-lease.ts';
const LOOKUP_QUERY = 'GA4 Admin API dataStreams REST reference';
const LOOKUP_URL = 'https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/properties.dataStreams';

interface ToolCall { tool: string; use_id: string; result: 'content' | 'error' | 'missing'; snippet: string }

interface HalfResult {
  name: string;
  pass: boolean;
  launchError: string | null;
  record: SessionRecord | null;
  dispatch: SkillDispatchRecord | null;
  calls: ToolCall[];
  denials: string[];
  tier: TierCheck | null;
  childModels: string | null;
  childEfforts: string | null;
  turnsLine: string | null;
  expectedTurns: number | null;
  logPath: string | null;
  notes: string[];
}

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
}

function writeText(absPath: string, content: string): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

function runBun(args: string[], cwd: string): string {
  const result = Bun.spawnSync(['bun', ...args], { cwd, stdout: 'pipe', stderr: 'pipe' });
  if (result.exitCode !== 0) {
    throw new Error('bun ' + args.join(' ') + ' failed (exit ' + result.exitCode + '): '
      + result.stderr.toString().slice(0, 1500));
  }
  return result.stdout.toString();
}

// The consumer path is shared with other proof drivers; a concurrent run's
// whole-folder rebuild deletes seeded state mid-run. Detect it before each
// session instead of failing downstream on a missing capture dir.
function assertSeedsIntact(consumer: string): void {
  const statePath = path.join(consumer, '.spec/orchestrator/state.md');
  const state = fs.existsSync(statePath) ? fs.readFileSync(statePath, 'utf8') : '';
  if (!/^workspace: website$/m.test(state)) {
    throw new Error('consumer-state-overwritten: ' + statePath + ' no longer carries workspace: website (a concurrent consumer rebuild wiped the proof seeds)');
  }
}

function seedHookState(consumer: string): void {
  for (const statePath of [
    path.join(consumer, '.spec/orchestrator/.hook-state.json'),
    path.join(consumer, WS_REL, 'orchestrator/.hook-state.json'),
  ]) {
    if (fs.existsSync(statePath)) fs.rmSync(statePath);
  }
}

// The proof worker is a test-* fixture assigned to no production blueprint
// phase. Declare a proof phase for it inside the consumer copy only; the
// source blueprint is untouched.
function declareProofPhase(consumer: string): void {
  const bpAbs = path.join(consumer, '.claude/workspaces/website/blueprints/local-business-website.md');
  const text = fs.readFileSync(bpAbs, 'utf8');
  const anchor = 'extension_points:';
  const insertion = [
    '  - name: ' + PHASE,
    '    skill: ' + WORKER,
    '    checkpoint: false',
    '    parallelizable: true',
    '',
  ].join('\n');
  const idx = text.indexOf(anchor);
  if (idx === -1) throw new Error('consumer blueprint missing extension_points anchor');
  if (!text.includes('skill: ' + WORKER)) {
    fs.writeFileSync(bpAbs, text.slice(0, idx) + insertion + text.slice(idx));
  }
}

// Mirrors run-batch-lane-trace's workspaceState: seeds the phase the dispatch
// claims so no skipped_phases record is needed.
function seedSpec(consumer: string, nowIso: string): void {
  writeText(path.join(consumer, '.spec/config.md'), [
    '---', '_schema_version: "1.0.0"', '_created_with: "proof"',
    'last_updated: "' + nowIso + '"', 'mode: blueprint', 'blueprint: ' + BLUEPRINT,
    '---', '', '# Project Config', '', 'Lookup-tools proof consumer.', '',
  ].join('\n'));
  writeText(path.join(consumer, '.spec/orchestrator/state.md'), [
    '---', '_schema_version: "1.0.0"', '_created_with: "proof"',
    'last_updated: "' + nowIso + '"', 'workspace: ' + WS,
    '---', '', '# Orchestrator State', '',
  ].join('\n'));
  writeText(path.join(consumer, WS_REL, 'orchestrator/state.md'), [
    '---', '_schema_version: "1.0.0"', '_created_with: "proof"',
    'workflow_state: ready', 'mode: blueprint', 'blueprint: ' + BLUEPRINT,
    'phase: ' + PHASE, 'current_phase_index: 33', 'active_agent: null',
    'blocked: false', 'blocked_reason: null', 'resume_state_path: null',
    'pending_units: []', 'failed_units: []', 'selected_extension_ids: []',
    'last_updated: "' + nowIso + '"',
    '---', '', '# Workspace State - ' + WS, '',
  ].join('\n'));
}

// Same parseJsonl pattern as check-batch-lane-trace.ts: every non-empty line
// is one TranscriptEntry; malformed JSON fails loudly instead of dropping
// evidence lines.
function parseJsonl(filePath: string): TranscriptEntry[] {
  return fs
    .readFileSync(filePath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

// Distinct values xN across assistant entries (e.g. "claude-sonnet-5-5 x20").
function countAssistantValues(entries: TranscriptEntry[], pick: (entry: TranscriptEntry) => string | undefined): string {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    if (entry.type !== 'assistant') continue;
    const value = pick(entry);
    if (value === undefined) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const parts = [...counts.entries()].map(([value, n]) => value + ' x' + n);
  return parts.length === 0 ? 'none' : parts.join(', ');
}

// Child-tier evidence: the dispatched child must run at PIN (sonnet/high) on
// every assistant entry. Observed model/effort counts land on the half for the
// report even when the check fails.
function recordChildTier(half: HalfResult): void {
  const dispatch = half.dispatch;
  if (dispatch === null) return;
  const transcriptPath = dispatch.child_transcript_path;
  if (!fs.existsSync(transcriptPath)) {
    half.tier = { pass: false, failure: 'transcript-missing' };
    return;
  }
  const entries = parseJsonl(transcriptPath);
  half.childModels = countAssistantValues(entries, (entry) => entry.message?.model);
  half.childEfforts = countAssistantValues(entries, (entry) => entry.effort);
  half.tier = checkChildTier(dispatch, { path: transcriptPath, entries }, PIN);
}

// Scan a child transcript (JSONL) for WebSearch/WebFetch tool_use blocks and
// match each to its tool_result; a denial result is recorded verbatim.
function scanTranscript(transcriptPath: string): { calls: ToolCall[]; denials: string[] } {
  const calls: ToolCall[] = [];
  const results = new Map<string, { isError: boolean; text: string }>();
  if (!fs.existsSync(transcriptPath)) return { calls, denials: [] };
  for (const line of fs.readFileSync(transcriptPath, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    let entry: Record<string, unknown>;
    try { entry = JSON.parse(line) as Record<string, unknown>; } catch { continue; }
    const message = entry.message as { content?: unknown } | undefined;
    const content = Array.isArray(message?.content) ? message?.content : [];
    for (const block of content as Array<Record<string, unknown>>) {
      if (block.type === 'tool_use' && (block.name === 'WebSearch' || block.name === 'WebFetch')) {
        calls.push({ tool: String(block.name), use_id: String(block.id ?? ''), result: 'missing', snippet: '' });
      }
      if (block.type === 'tool_result' && typeof block.tool_use_id === 'string') {
        const parts = Array.isArray(block.content) ? block.content : [block.content];
        const text = parts
          .map((p) => (typeof p === 'string' ? p : (typeof p === 'object' && p !== null ? String((p as Record<string, unknown>).text ?? '') : '')))
          .join('\n');
        results.set(block.tool_use_id, { isError: block.is_error === true, text });
      }
    }
  }
  const denials: string[] = [];
  for (const call of calls) {
    const result = results.get(call.use_id);
    if (result === undefined) continue;
    call.result = result.isError ? 'error' : 'content';
    call.snippet = result.text.slice(0, 300);
    if (result.isError) denials.push(call.tool + ' ' + call.use_id + ': ' + call.snippet);
  }
  return { calls, denials };
}

async function runSession(skill: string, handoffRel: string, consumer: string): Promise<SessionRecord> {
  assertSeedsIntact(consumer);
  seedHookState(consumer);
  runBun([LEASE_SCRIPT], consumer);
  return await launchSkillSession({
    consumer,
    prompt: 'Invoke the Skill tool with skill "' + skill + '" and args "' + handoffRel + '". Then stop.',
    model: PIN.model,
    effort: PIN.effort,
    skipPermissions: false,
  });
}

function baseHalf(name: string): HalfResult {
  return {
    name, pass: false, launchError: null, record: null, dispatch: null,
    calls: [], denials: [], tier: null, childModels: null, childEfforts: null,
    turnsLine: null, expectedTurns: null, logPath: null, notes: [],
  };
}

async function archHalf(consumer: string, today: string): Promise<HalfResult> {
  const half = baseHalf('arch');
  const handoffRel = HANDOFF_DIR_REL + '/proof-arch.json';
  writeJson(path.join(consumer, handoffRel.slice(1)), {
    $schema: 'handoff-v1',
    id: 'proof-arch-lookup',
    mode: 'direct',
    skill: 'arch-create-analytics-config',
    route: 'preflight',
    session_run: PIN,
    objective: 'WebSearch for the GA4 Admin API dataStreams REST reference ("' + LOOKUP_QUERY + '"), then WebFetch its documentation page (' + LOOKUP_URL + '); record the served API revision. Then run the preflight route.',
    inputs: { project_slug: PROJECT, mode: 'plan' },
    verified_inputs: ['project_slug', 'mode'],
    outputs: {
      deliverable_dir: '/' + WS_REL + '/deliverables/architecture/analytics-config/' + PROJECT,
      log_path: '/' + WS_REL + '/logs/architecture/arch-create-analytics-config/' + today + '-proof-arch.md',
    },
    user_confirmation: { proceed: true },
  });
  try {
    half.record = await runSession('arch-create-analytics-config', handoffRel, consumer);
  } catch (error) {
    half.launchError = (error as Error).message;
    return half;
  }
  half.dispatch = half.record.dispatches.find((d) => d.skill === 'arch-create-analytics-config') ?? null;
  if (half.dispatch === null) {
    half.notes.push('no arch-create-analytics-config dispatch captured; dispatches=' + JSON.stringify(half.record.dispatches.map((d) => d.skill)));
    return half;
  }
  recordChildTier(half);
  const scan = scanTranscript(half.dispatch.child_transcript_path);
  half.calls = scan.calls;
  half.denials = scan.denials;
  const ok = (t: string) => half.calls.some((c) => c.tool === t && c.result === 'content');
  half.pass = ok('WebSearch') && ok('WebFetch') && (half.tier?.pass ?? false);
  return half;
}

function stageBatchInputs(consumer: string): { manifestRel: string; assignmentsRel: string; objectiveRel: string; specRel: string } {
  const ctxDirRel = '/' + WS_REL + '/context/development/' + PROJECT;
  // spec_path stays bare-relative: the worker Read resolves it against the
  // consumer cwd (same convention as the batch-slot acceptance fixture).
  const specRel = WS_REL + '/context/development/' + PROJECT + '/unit-specs/ga4-meta.yaml';
  const outdirRel = '/' + WS_REL + '/deliverables/testing/test-meta-tag-batch/' + PROJECT;
  writeText(path.join(consumer, specRel), [
    'unit_id: ga4-meta',
    'unit_type: meta-tags',
    'route: /analytics/ga4-datastreams',
    'title: GA4 dataStreams Reference Page',
    '',
    'This meta-tag unit covers a page summarizing the GA4 Admin API dataStreams resource.',
    '',
    '## Boundary question (lookup required)',
    '',
    'The injected context does not state which API revision the live dataStreams REST',
    'reference currently documents. Confirm current docs: run one WebSearch for',
    "'" + LOOKUP_QUERY + "' and one WebFetch of '" + LOOKUP_URL + "'.",
    'If the served docs answer the question, proceed; record lookup metadata',
    '(library, source_id, requested_version, evidence_version, fetched_at) in the log.',
    '',
  ].join('\n'));
  const manifestRel = ctxDirRel + '/manifest.yaml';
  writeText(path.join(consumer, manifestRel.slice(1)), [
    'blueprint: ' + BLUEPRINT,
    'updated: \'' + new Date().toISOString() + '\'',
    'units_per_batch: 1',
    'output_dir: ' + outdirRel,
    'subject_identity:',
    '- name: google-analytics ga4',
    '  resolution: planned',
    '  api_revision: v1beta',
    '  links: [' + LOOKUP_URL + ']',
    '  unavailable: []',
    'units:',
    '- unit_id: ga4-meta',
    '  unit_type: meta-tags',
    '  spec_path: ' + specRel,
    '  path: ga4-meta.md',
    '  status: pending',
    '',
  ].join('\n'));
  const assignmentsRel = ctxDirRel + '/unit-specs/_batch-assignments.yaml';
  writeText(path.join(consumer, assignmentsRel.slice(1)), [
    'batches:',
    '- batch_id: 1',
    '  batch_type: meta-tags',
    '  unit_ids: [ga4-meta]',
    '',
  ].join('\n'));
  const objectiveRel = ctxDirRel + '/objective.md';
  writeText(path.join(consumer, objectiveRel.slice(1)), [
    '# Objective',
    '',
    'Write every unit the handoff carries. Honor the lookup task embedded in each',
    'unit spec exactly: run its declared WebSearch and WebFetch lookups between the',
    'read and write stages, and record lookup metadata in the log.',
    '',
    'The worker log must follow the SKILL.md log contract: the fixed counter block',
    'followed by a "## Summary" heading ending with one "Coverage: complete" line,',
    'and the reply must end with a matching Coverage line.',
    '',
  ].join('\n'));
  return { manifestRel, assignmentsRel, objectiveRel, specRel };
}

async function batchHalf(consumer: string, runDir: string): Promise<HalfResult> {
  const half = baseHalf('batch');
  half.notes.push('slot dispatch: ' + SLOT + ' carries worker ' + WORKER + ' (both pinned ' + PIN.model + '/' + PIN.effort + '); session pin is the same ' + PIN.model + '/' + PIN.effort);
  const { manifestRel, assignmentsRel, objectiveRel } = stageBatchInputs(consumer);
  declareProofPhase(consumer);
  assertSeedsIntact(consumer);
  const createOut = runBun([
    BATCH_LANE, 'create', manifestRel, assignmentsRel, HANDOFF_DIR_REL,
    'proof-lookup', '1', objectiveRel,
    '/' + WS_REL + '/logs/testing/' + WORKER, PHASE, WORKER,
  ], consumer);
  const emitted = createOut.split('\n')
    .map((line) => line.trim())
    .filter((line) => /\.json \d+$/.test(line))
    .map((line) => line.split(' ')[0]);
  if (emitted.length !== 1) {
    half.launchError = 'batch-lane create emitted ' + emitted.length + ' handoffs, expected 1:\n' + createOut;
    return half;
  }
  const handoffRel = '/' + path.relative(consumer, emitted[0]).split(path.sep).join('/');
  half.notes.push('emitted handoff: ' + handoffRel);
  try {
    half.record = await runSession(SLOT, handoffRel, consumer);
  } catch (error) {
    half.launchError = (error as Error).message;
    return half;
  }
  half.dispatch = half.record.dispatches.find((d) => d.skill === SLOT && d.handoff_path === handoffRel) ?? null;
  if (half.dispatch === null) {
    half.notes.push('no ' + SLOT + ' dispatch captured; dispatches=' + JSON.stringify(half.record.dispatches.map((d) => d.skill)));
    return half;
  }
  const emittedJson = JSON.parse(fs.readFileSync(emitted[0], 'utf8')) as { outputs?: { log_path?: string } };
  const logRel = typeof emittedJson.outputs?.log_path === 'string' ? emittedJson.outputs.log_path : null;
  half.logPath = logRel;
  if (logRel !== null) {
    const logAbs = path.join(consumer, logRel.slice(1));
    if (fs.existsSync(logAbs)) {
      const logText = fs.readFileSync(logAbs, 'utf8');
      const turns = /^Turns: (\d+)/m.exec(logText);
      half.turnsLine = turns ? turns[0] : null;
      half.expectedTurns = turns ? Number(turns[1]) : null;
      fs.copyFileSync(logAbs, path.join(runDir, 'worker-log.md'));
    } else {
      half.notes.push('worker log missing at ' + logRel);
    }
  }
  recordChildTier(half);
  const scan = scanTranscript(half.dispatch.child_transcript_path);
  half.calls = scan.calls;
  half.denials = scan.denials;
  // Turns: records 2 plus lookup *rounds*, not calls; a round can carry both
  // lookup calls (observed: one round with parallel WebSearch+WebFetch).
  const lookups = half.calls.filter((c) => c.result === 'content').length;
  const rounds = Math.ceil(lookups / 2);
  const ok = (t: string) => half.calls.some((c) => c.tool === t && c.result === 'content');
  const turnsOk = half.expectedTurns !== null && half.expectedTurns >= 3 && half.expectedTurns <= 2 + lookups;
  half.pass = ok('WebSearch') && ok('WebFetch') && turnsOk && (half.tier?.pass ?? false);
  if (!turnsOk) half.notes.push('Turns line ' + JSON.stringify(half.turnsLine) + ' does not reflect 2 + ' + rounds + ' lookup round(s) (' + lookups + ' calls)');
  return half;
}

let CONSUMER_PATH = '';

function copyEvidence(half: HalfResult, runDir: string): void {
  if (half.dispatch?.child_transcript_path && fs.existsSync(half.dispatch.child_transcript_path)) {
    fs.copyFileSync(half.dispatch.child_transcript_path, path.join(runDir, half.name + '-child-transcript.jsonl'));
  }
  if (half.dispatch?.handoff_path) {
    const abs = half.dispatch.handoff_path.startsWith('/')
      ? path.join(CONSUMER_PATH, half.dispatch.handoff_path.slice(1))
      : path.join(CONSUMER_PATH, half.dispatch.handoff_path);
    if (fs.existsSync(abs)) fs.copyFileSync(abs, path.join(runDir, half.name + '-handoff.json'));
  }
}

function renderReport(runDir: string, argvLine: string, consumer: AcceptanceConsumer, halves: HalfResult[]): string {
  const lines: string[] = [
    '# Lookup-tools proof report',
    '',
    '- run_dir: ' + runDir,
    '- consumer: ' + consumer.root,
    '- consumer_revision: ' + consumer.revision,
    '- pin: ' + PIN.model + ' / ' + PIN.effort + ' (skipPermissions: false)',
    '- argv: ' + argvLine,
    '',
  ];
  for (const half of halves) {
    lines.push('## Half: ' + half.name);
    lines.push('');
    lines.push('- pass: ' + half.pass);
    if (half.launchError !== null) lines.push('- launch_error: ' + JSON.stringify(half.launchError));
    if (half.record !== null) {
      lines.push('- session_id: ' + half.record.session_id);
      lines.push('- argv: ' + JSON.stringify(half.record.argv));
    }
    if (half.dispatch !== null) {
      lines.push('- dispatch: skill=' + half.dispatch.skill + ' agent=' + half.dispatch.agent_id);
      lines.push('- handoff: ' + half.dispatch.handoff_path);
      lines.push('- child_transcript: ' + half.dispatch.child_transcript_path);
      lines.push('- dispatched_at: ' + half.dispatch.dispatched_at);
      lines.push('- stopped_at: ' + half.dispatch.stopped_at);
    }
    if (half.tier !== null) {
      lines.push('- child_tier: ' + (half.tier.pass ? 'pass' : 'fail') + (half.tier.failure !== null ? ' failure=' + half.tier.failure : ''));
      lines.push('- child_models: ' + (half.childModels ?? 'none'));
      lines.push('- child_efforts: ' + (half.childEfforts ?? 'none'));
    }
    if (half.calls.length > 0) {
      lines.push('- lookup tool calls:');
      for (const call of half.calls) {
        lines.push('  - ' + call.tool + ' ' + call.use_id + ' result=' + call.result
          + (call.snippet !== '' ? ' snippet=' + JSON.stringify(call.snippet.slice(0, 160)) : ''));
      }
    } else {
      lines.push('- lookup tool calls: none');
    }
    if (half.turnsLine !== null) lines.push('- worker log: ' + half.turnsLine + ' (expected 2 + ' + half.calls.filter((c) => c.result === 'content').length + ')');
    if (half.denials.length > 0) {
      lines.push('- denials (verbatim):');
      for (const denial of half.denials) lines.push('  - ' + JSON.stringify(denial));
    }
    for (const note of half.notes) lines.push('- note: ' + note);
    lines.push('');
  }
  const reportPath = path.join(runDir, 'report.md');
  writeText(reportPath, lines.join('\n'));
  return reportPath;
}

async function main(): Promise<void> {
  delete process.env.CLAUDE_PROJECT_DIR;
  delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
  delete process.env.ANTHROPIC_API_KEY;

  const args = process.argv.slice(2);
  const outIdx = args.indexOf('--out-dir');
  const runRoot = path.resolve(outIdx === -1 ? path.join(ROOT, '.temp', 'lookup-tools-proof') : args[outIdx + 1]);
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const runDir = path.join(runRoot, head.slice(0, 7) + '-' + stamp);
  fs.mkdirSync(runDir, { recursive: true });

  let consumer: AcceptanceConsumer;
  try {
    consumer = await createAcceptanceConsumer({ root: ROOT });
  } catch (error) {
    const reportPath = path.join(runDir, 'report.md');
    writeText(reportPath, '# Lookup-tools proof report\n\nCONSUMER BUILD FAILED\n\n' + (error as Error).message + '\n');
    console.error('[run-lookup-tools-proof] consumer build failed; report: ' + reportPath);
    console.error((error as Error).message);
    process.exit(1);
  }
  CONSUMER_PATH = consumer.root;
  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);
  try {
    seedSpec(consumer.root, nowIso);

    const halves: HalfResult[] = [];
    try {
      halves.push(await archHalf(consumer.root, today));
    } catch (error) {
      const half = baseHalf('arch');
      half.launchError = (error as Error).message;
      halves.push(half);
    }
    try {
      halves.push(await batchHalf(consumer.root, runDir));
    } catch (error) {
      const half = baseHalf('batch');
      half.launchError = (error as Error).message;
      halves.push(half);
    }

    for (const half of halves) copyEvidence(half, runDir);
    const reportPath = renderReport(runDir, 'bun .claude/workflow/scripts/run-lookup-tools-proof.ts ' + args.join(' '), consumer, halves);
    const passed = halves.every((h) => h.pass);
    console.log('[run-lookup-tools-proof] ' + (passed ? 'PASS' : 'FAIL') + ' report: ' + reportPath);
    for (const half of halves) {
      console.log('  ' + half.name + ': ' + (half.pass ? 'PASS' : 'FAIL')
        + ' calls=' + half.calls.map((c) => c.tool + ':' + c.result).join(',')
        + (half.launchError !== null ? ' launchError=' + half.launchError.slice(0, 200) : ''));
    }
    process.exitCode = passed ? 0 : 1;
  } finally {
    consumer.dispose();
  }
}

main().catch((error: unknown) => {
  console.error('[run-lookup-tools-proof] fatal: ' + (error as Error).message);
  process.exit(1);
});
