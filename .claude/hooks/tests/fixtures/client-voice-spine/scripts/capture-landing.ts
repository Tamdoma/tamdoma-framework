#!/usr/bin/env bun
/**
 * Landing client-voice recording driver.
 *
 * Runs one case of the landing writer on a scratch consumer built from the
 * committed tree (createReplayConsumer), through real 'claude -p' sessions
 * (launchSkillSession), and records the sessions into
 * .claude/hooks/tests/fixtures/client-voice-spine/landing/<case>/.
 *
 *   happy    copy-prep, copy-execution, copy-verify
 *   stop     copy-prep without any voice source (expects MISSING_VOICE_SOURCE)
 *   neutral  copy-prep without a voice source, with neutral_draft_approval
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case <happy|stop|neutral>
 *     [--evidence-root <dir>]   default: <worktree>/.temp/client-voice/landing-writing-brief (the grant marker)
 *
 * The worktree must be clean and committed: the consumer archives HEAD.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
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
const FIXTURE_SOURCE: string = '/home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/fixtures/landing';
const DEFAULT_EVIDENCE_ROOT: string = path.join(ROOT, '.temp', 'client-voice', 'landing-writing-brief');
const RECORDING_ROOT_REL: string = '.claude/hooks/tests/fixtures/client-voice-spine/landing';

const CASES = ['happy', 'stop', 'neutral'] as const;
type CaseName = (typeof CASES)[number];

const PARENT = { model: 'claude-sonnet-5-5', effort: 'high' } as const;
const ALLOWED_MODELS: readonly string[] = ['claude-sonnet-5-5', 'claude-opus-5-5'];
const STRIPPED_ENV: readonly string[] = [
  'CLAUDE_CODE_SUBAGENT_MODEL',
  'CLAUDE_CODE_SUBAGENT_MODEL_FORCE',
  'CLAUDE_CODE_EFFORT_LEVEL',
  'CLAUDE_PROJECT_DIR',
  'TAMDOMA_TEST_SPEC_ROOT',
];

const BLUEPRINT = 'advertising-landing-page';
const WORKSPACE = 'landing-pages';
const PROJECT = 'month-end-close-review';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const COPY_DIR_REL = WS_REL + '/deliverables/writing/landing-page-copy/' + PROJECT;
const CAMPAIGN_BRIEF_REL = '.spec/shared/business/campaigns/brief.md';
const BUSINESS_INFO_REL = '.spec/shared/business/business/info.md';
const BUSINESS_DIR_REL = '.spec/shared/business/';
const NEUTRAL_APPROVAL = 'operator, 2026-10-08, approved neutral draft for fixture run';

// Blueprint phase order: project-init 0, info-gathering 1, copy-prep 2, copy-execution 3, copy-verify 4.
const PHASE_INDEX = { 'copy-prep': 2, 'copy-execution': 3, 'copy-verify': 4 } as const;

const CAMPAIGN_INPUTS = {
  offer_description:
    "a free month-end close review. Ledgerline reconciles one past month of the restaurant's books and sends back a one-page list of what was wrong and what it cost.",
  target_audience: 'the owner-operator of one or two independent restaurants who still does the books on Sunday nights.',
  primary_pain: 'never knowing real food cost and labor percentages until the accountant calls in April.',
  cta_goal: 'form submit (name, restaurant, POS system, email).',
} as const;

type PhaseName = keyof typeof PHASE_INDEX;
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

interface SessionSpec {
  label: string;
  skill: string;
  phase: PhaseName;
  route: string;
  handoffRel: string;
  handoff: JsonObject;
}

interface SessionOutcome {
  label: string;
  skill: string;
  route: string;
  handoff_rel: string;
  expected_child: { model: string; effort: string };
  wall_ms: number;
  total_cost_usd: number | null;
  claude_result: string;
  record: SessionRecord;
}

function fail(message: string): never {
  console.error('capture-landing: ' + message);
  process.exit(1);
}

function writeJson(abs: string, value: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(value, null, 2) + '\n');
}

function copyFile(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function argValue(args: readonly string[], flag: string): string | null {
  const index = args.indexOf(flag);
  return index === -1 ? null : (args[index + 1] ?? fail(flag + ' needs a value'));
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Consumer: build, settings, env, seeds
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

function seedFile(consumer: string, rel: string, content: string): void {
  const abs = path.join(consumer, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

function frontmatterFile(body: JsonObject, title: string): string {
  const lines = Object.entries(body).map(([key, value]) => key + ': ' + String(value));
  return ['---', ...lines, '---', '', '# ' + title, '', ''].join('\n');
}

function workspaceState(nowIso: string, phase: PhaseName): string {
  return frontmatterFile(
    {
      _schema_version: '"1.0.0"',
      _created_with: '"capture-landing"',
      workflow_state: 'ready',
      mode: 'blueprint',
      blueprint: BLUEPRINT,
      phase,
      current_phase_index: PHASE_INDEX[phase],
      active_agent: 'null',
      blocked: 'false',
      blocked_reason: 'null',
      resume_state_path: 'null',
      pending_units: '[]',
      failed_units: '[]',
      selected_extension_ids: '[]',
      last_updated: '"' + nowIso + '"',
    },
    'Workspace State - ' + WORKSPACE,
  );
}

function seedConsumer(consumer: string, caseName: CaseName, nowIso: string): void {
  fs.cpSync(path.join(FIXTURE_SOURCE, 'business'), path.join(consumer, '.spec', 'shared', 'business'), { recursive: true });
  copyFile(path.join(FIXTURE_SOURCE, 'campaign.md'), path.join(consumer, CAMPAIGN_BRIEF_REL));
  if (caseName !== 'happy') {
    fs.rmSync(path.join(consumer, '.spec', 'shared', 'business', 'brand', 'approved-copy.md'));
  }
  const stateHead = { _schema_version: '"1.0.0"', _created_with: '"capture-landing"', last_updated: '"' + nowIso + '"' };
  seedFile(
    consumer,
    '.spec/config.md',
    frontmatterFile({ ...stateHead, mode: 'blueprint', blueprint: BLUEPRINT }, 'Project Config'),
  );
  seedFile(
    consumer,
    '.spec/orchestrator/state.md',
    frontmatterFile({ ...stateHead, workspace: WORKSPACE }, 'Orchestrator State'),
  );
  seedFile(consumer, WS_REL + '/orchestrator/state.md', workspaceState(nowIso, 'copy-prep'));
}

function seedHookState(consumer: string): void {
  for (const statePath of [
    path.join(consumer, '.spec/orchestrator/.hook-state.json'),
    path.join(consumer, WS_REL, 'orchestrator/.hook-state.json'),
  ]) {
    if (fs.existsSync(statePath)) fs.rmSync(statePath);
  }
}

function releaseSessionLease(consumer: string): void {
  const run = spawnSync('bun', ['.claude/workflow/scripts/release-session-lease.ts'], { cwd: consumer, encoding: 'utf8' });
  if (run.status !== 0) fail('release-session-lease failed: ' + run.stdout + run.stderr);
  console.log('[capture-landing] ' + run.stdout.trim());
}

// ---------------------------------------------------------------------------
// Handoffs
// ---------------------------------------------------------------------------

const abs = (rel: string): string => '/' + rel;

function writerHandoff(
  caseName: CaseName,
  phase: 'copy-prep' | 'copy-execution',
  wireframeRel: string,
  logRel: string,
): JsonObject {
  const route = phase === 'copy-prep' ? 'prep' : 'execution';
  return {
    $schema: 'handoff-v1',
    id: 'landing-' + caseName + '-' + phase + '-001',
    mode: 'blueprint',
    skill: 'write-draft-landing-copy',
    blueprint: BLUEPRINT,
    phase,
    scope: route,
    route,
    objective:
      route === 'prep'
        ? 'Prepare the landing page conversion brief for the Ledgerline free month-end close review.'
        : 'Write the Ledgerline free month-end close review landing page copy from the prepared packet.',
    inputs: {
      wireframe_path: abs(wireframeRel),
      ...CAMPAIGN_INPUTS,
      output_path: abs(COPY_DIR_REL),
      ...(caseName === 'neutral' ? { neutral_draft_approval: NEUTRAL_APPROVAL } : {}),
    },
    verified_inputs: ['wireframe_path', 'output_path'],
    outputs: { deliverable_dir: abs(COPY_DIR_REL) + '/', log_path: abs(logRel) },
  };
}

function verifyHandoff(caseName: CaseName, executionHandoffRel: string, prepHandoffRel: string, logRel: string): JsonObject {
  return {
    $schema: 'handoff-v1',
    id: 'landing-' + caseName + '-copy-verify-001',
    mode: 'blueprint',
    skill: 'test-verify',
    blueprint: BLUEPRINT,
    phase: 'copy-verify',
    scope: 'writing',
    route: 'writing',
    objective: 'Verify the written landing page copy covers every section of the prepared section sequence.',
    inputs: {
      phase_handoff_path: abs(executionHandoffRel),
      previous_phase_handoff_path: abs(prepHandoffRel),
      proper_noun_evidence_path: abs(BUSINESS_INFO_REL),
      business_data_path: abs(BUSINESS_DIR_REL),
    },
    verified_inputs: ['phase_handoff_path', 'previous_phase_handoff_path', 'proper_noun_evidence_path', 'business_data_path'],
    outputs: { log_path: abs(logRel) },
  };
}

function sessionSpecs(caseName: CaseName): SessionSpec[] {
  const date = today();
  const writerLog = (suffix: string): string => WS_REL + '/logs/writing/write-draft-landing-copy/' + date + '-' + PROJECT + '-' + suffix + '.md';
  const handoffRel = (phase: PhaseName): string => HANDOFF_DIR_REL + '/landing-' + caseName + '-' + phase + '-001.json';

  const prep: SessionSpec = {
    label: 'copy-prep',
    skill: 'write-draft-landing-copy',
    phase: 'copy-prep',
    route: 'prep',
    handoffRel: handoffRel('copy-prep'),
    handoff: writerHandoff(caseName, 'copy-prep', CAMPAIGN_BRIEF_REL, writerLog('prep')),
  };
  if (caseName !== 'happy') return [prep];
  const execution: SessionSpec = {
    label: 'copy-execution',
    skill: 'write-draft-landing-copy',
    phase: 'copy-execution',
    route: 'execution',
    handoffRel: handoffRel('copy-execution'),
    handoff: writerHandoff(caseName, 'copy-execution', COPY_DIR_REL + '/prep/section-sequence.md', writerLog('execution')),
  };
  const verify: SessionSpec = {
    label: 'copy-verify',
    skill: 'test-verify',
    phase: 'copy-verify',
    route: 'writing',
    handoffRel: handoffRel('copy-verify'),
    handoff: verifyHandoff(
      caseName,
      execution.handoffRel,
      prep.handoffRel,
      WS_REL + '/logs/testing/test-verify/' + date + '-' + PROJECT + '-copy-verify.md',
    ),
  };
  return [prep, execution, verify];
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

function declaredPin(consumer: string, skill: string): { model: string; effort: string } {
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

async function runSession(consumer: string, spec: SessionSpec): Promise<SessionOutcome> {
  fs.mkdirSync(path.join(consumer, HANDOFF_DIR_REL), { recursive: true });
  writeJson(path.join(consumer, spec.handoffRel), spec.handoff);
  seedFile(consumer, WS_REL + '/orchestrator/state.md', workspaceState(new Date().toISOString(), spec.phase));
  seedHookState(consumer);
  releaseSessionLease(consumer);

  const prompt = 'Invoke the Skill tool with skill "' + spec.skill + '" and args "/' + spec.handoffRel + '". Then stop.';
  const tee = captureClaudeStdout();
  const started = Date.now();
  let record: SessionRecord;
  try {
    record = await launchSkillSession({ consumer, prompt, model: PARENT.model, effort: PARENT.effort });
  } finally {
    tee.restore();
  }
  const wallMs = Date.now() - started;
  const claudeResult = await tee.result();
  const parsed = JSON.parse(claudeResult) as { total_cost_usd?: number };

  if (record.dispatches.length !== 1 || record.dispatches[0].skill !== spec.skill) {
    fail(spec.label + ': expected exactly one ' + spec.skill + ' dispatch, got ' + JSON.stringify(record.dispatches.map((d) => d.skill)));
  }
  const dispatch = record.dispatches[0];
  const expected = declaredPin(consumer, spec.skill);
  const tier = checkChildTier(dispatch, { path: dispatch.child_transcript_path, entries: readTranscript(dispatch.child_transcript_path) }, expected);
  if (!tier.pass) fail(spec.label + ': checkChildTier failed: ' + tier.failure);

  return {
    label: spec.label,
    skill: spec.skill,
    route: spec.route,
    handoff_rel: spec.handoffRel,
    expected_child: expected,
    wall_ms: wallMs,
    total_cost_usd: parsed.total_cost_usd ?? null,
    claude_result: claudeResult,
    record,
  };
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
  copyFile(dispatch.child_transcript_path, path.join(dir, transcriptRel));
  const captureDir = path.join(consumer, '.temp', 'hook-capture');
  for (const name of [
    'pretool-' + dispatch.tool_use_id + '.json',
    'posttool-' + dispatch.tool_use_id + '.json',
    'subagentstop-' + dispatch.agent_id + '.json',
  ]) {
    copyFile(path.join(captureDir, name), path.join(dir, 'captures', name));
  }
  copyFile(path.join(consumer, outcome.handoff_rel), path.join(dir, 'handoff.json'));
  fs.writeFileSync(path.join(dir, 'claude-result.json'), outcome.claude_result);
  fs.writeFileSync(path.join(dir, 'return.txt'), lastAssistantText(readTranscript(dispatch.child_transcript_path)) + '\n');
  // Consumer-absolute paths become relative: the consumer root is dropped and
  // the child transcript points at the committed copy beside session.json.
  const relativized = JSON.parse(JSON.stringify(outcome.record).split(consumer).join('<consumer>')) as SessionRecord;
  relativized.dispatches[0].child_transcript_path = transcriptRel;
  writeJson(path.join(dir, 'session.json'), relativized);
}

// .spec is ignored by git wherever it appears, so the consumer's
// .spec/workspaces tree is recorded under artifacts/workspaces.
function recordArtifacts(consumer: string, caseDir: string): void {
  const src = path.join(consumer, WS_REL);
  for (const part of ['deliverables', 'logs', 'orchestrator/handoffs']) {
    if (fs.existsSync(path.join(src, part))) {
      fs.cpSync(path.join(src, part), path.join(caseDir, 'artifacts', 'workspaces', WORKSPACE, part), { recursive: true });
    }
  }
}

function writeMeta(caseDir: string, caseName: CaseName, consumer: ReplayConsumer, outcomes: SessionOutcome[]): void {
  writeJson(path.join(caseDir, 'meta.json'), {
    case: caseName,
    capture_command: 'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case ' + caseName,
    source_revision: consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    parent: PARENT,
    artifact_root: '.spec (recorded under artifacts/)',
    workspace: WORKSPACE,
    project: PROJECT,
    wireframe_path_note: 'copy-prep wireframe_path is the campaign brief path (plan N8); copy-execution uses the prep section-sequence.md',
    sessions: outcomes.map((o) => ({
      label: o.label,
      skill: o.skill,
      route: o.route,
      session_id: o.record.session_id,
      wall_ms: o.wall_ms,
      total_cost_usd: o.total_cost_usd,
      expected_child: o.expected_child,
    })),
  });
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const caseName = argValue(args, '--case');
  if (caseName === null || !(CASES as readonly string[]).includes(caseName)) fail('usage: --case <' + CASES.join('|') + '>');
  const selected = caseName as CaseName;
  const evidenceRoot = path.resolve(argValue(args, '--evidence-root') ?? DEFAULT_EVIDENCE_ROOT);
  const evidenceDir = path.join(evidenceRoot, selected + '-sonnet-5-5-high');
  const caseDir = path.join(ROOT, RECORDING_ROOT_REL, selected);

  const consumer = await createReplayConsumer(evidenceDir);
  mergeAvailableModels(consumer.root);
  applySessionEnv(consumer);
  seedConsumer(consumer.root, selected, new Date().toISOString());

  fs.rmSync(caseDir, { recursive: true, force: true });
  const outcomes: SessionOutcome[] = [];
  for (const [index, spec] of sessionSpecs(selected).entries()) {
    const outcome = await runSession(consumer.root, spec);
    outcomes.push(outcome);
    recordSession(consumer.root, caseDir, index, outcome);
    console.log('[capture-landing] ' + spec.label + ' done: wall_ms=' + outcome.wall_ms + ' total_cost_usd=' + outcome.total_cost_usd);
  }
  recordArtifacts(consumer.root, caseDir);
  writeMeta(caseDir, selected, consumer, outcomes);
  console.log('[capture-landing] recorded ' + caseDir);
}

if (import.meta.main) await main();
