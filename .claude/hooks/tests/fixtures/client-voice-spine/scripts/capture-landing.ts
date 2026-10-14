#!/usr/bin/env bun
/**
 * Landing client-voice recording driver.
 *
 * Runs one case of the landing writer on a scratch consumer built from the
 * committed tree (createReplayConsumer), through real 'claude -p' sessions
 * (launchSkillSession), and records the sessions into
 * .claude/hooks/tests/fixtures/client-voice-spine/landing/<case>/.
 *
 *   happy    write-research-voc (info-gathering-research, records
 *            01-research/research-after.md), then copy-prep, copy-execution,
 *            copy-verify
 *   stop     copy-prep without any voice source (expects MISSING_VOICE_SOURCE)
 *   neutral  copy-prep without a voice source, with neutral_draft_approval
 *   no-voc   copy-prep with an empty voc/research.md (expects NO_CUSTOMER_WORDS)
 *   no-voc-approved
 *            copy-prep with an empty voc/research.md, with no_customer_words_approval
 *
 * stop and neutral seed voc/research.md from the committed
 * landing/happy/01-research/research-after.md. no-voc cases seed the committed
 * research/empty/01-research/research-after.md: research ran and found nothing.
 * voc_research_path is a required path input, so the handoff validator refuses
 * a handoff whose research file is missing before the writer runs.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case <happy|stop|neutral|no-voc|no-voc-approved>[+<case>...]
 *     [--evidence-root <dir>]   default: a fresh mkdtemp under os.tmpdir() (the grant marker)
 *
 * Cases joined with + run in order in one consumer. Each case reseeds the
 * business folder, the campaign brief and the workspace before it runs, so
 * each records only its own work.
 *
 * The worktree must be clean and committed: the consumer archives HEAD.
 * Cleanup removes the consumer and its ~/.claude.json trust entries on success
 * and on failure, then runs the absence check. Failure evidence lands under
 * <evidence-root>/failure-<case>-<stamp>, keeping the evidence root alive;
 * an empty root is removed.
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
import { createReplayConsumer, type ReplayConsumer } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';
import { extractFrontmatter } from '../../../../../hooks/infrastructure/frontmatter-utils';
import { LANDING_FIXTURE_SOURCE as FIXTURE_SOURCE } from './capture-shared';

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
// Failure evidence lands inside the caller's evidence root, so a caller-named
// holder collects it and a default root stays alive until it is removed.
export function failureDir(evidenceRoot: string, caseName: string): string {
  return path.join(evidenceRoot, 'failure-' + caseName + '-' + new Date().toISOString().replace(/[:.]/g, '-'));
}
const RECORDING_ROOT: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine/landing');
const RESEARCH_SOURCE: string = path.join(RECORDING_ROOT, 'happy', '01-research', 'research-after.md');
const EMPTY_RESEARCH_SOURCE: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine/research/empty/01-research/research-after.md');

const CASES = ['happy', 'stop', 'neutral', 'no-voc', 'no-voc-approved'] as const;
type CaseName = (typeof CASES)[number];

// Evidence folder pin per case: the pin of the case's first dispatched skill.
const CASE_PIN: Record<CaseName, string> = {
  happy: 'opus-5-5-medium',
  stop: 'sonnet-5-5-high',
  neutral: 'sonnet-5-5-high',
  'no-voc': 'sonnet-5-5-high',
  'no-voc-approved': 'sonnet-5-5-high',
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
  '.claude/hooks/tests/research-voc-context.test.ts',
  '.claude/hooks/tests/voc-research-check.test.ts',
  '.claude/hooks/tests/landing-writer-voice.test.ts',
  '.claude/hooks/tests/landing-writer-context.test.ts',
  '.claude/hooks/tests/fixtures/client-voice-spine',
];

const BLUEPRINT = 'advertising-landing-page';
const BLUEPRINT_REL = '.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md';
const WORKSPACE = 'landing-pages';
const PROJECT = 'month-end-close-review';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const WORKSPACE_PARTS: readonly string[] = ['deliverables', 'context', 'user', 'logs', 'orchestrator/handoffs'];
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const COPY_DIR_REL = WS_REL + '/deliverables/writing/landing-page-copy/' + PROJECT;
const BUSINESS_REL = '.spec/shared/business';
const CAMPAIGN_BRIEF_REL = BUSINESS_REL + '/campaigns/brief.md';
const BUSINESS_INFO_REL = BUSINESS_REL + '/business/info.md';
const APPROVED_COPY_REL = BUSINESS_REL + '/brand/approved-copy.md';
const RESEARCH_REL = BUSINESS_REL + '/voc/research.md';
const RESEARCH_SKILL = 'write-research-voc';
const NEUTRAL_APPROVAL = 'operator, 2026-10-08, approved neutral draft for fixture run';
const NO_CUSTOMER_WORDS_APPROVAL = (): string => 'operator, ' + today() + ', approved drafting without customer words for the landing fixture run';

const CAMPAIGN_INPUTS = {
  offer_description:
    "a free month-end close review. Ledgerline reconciles one past month of the restaurant's books and sends back a one-page list of what was wrong and what it cost.",
  target_audience: 'the owner-operator of one or two independent restaurants who still does the books on Sunday nights.',
  primary_pain: 'never knowing real food cost and labor percentages until the accountant calls in April.',
  cta_goal: 'form submit (name, restaurant, POS system, email).',
} as const;

type PhaseName = 'info-gathering-research' | 'copy-prep' | 'copy-execution' | 'copy-verify';
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };
type Pin = { model: string; effort: string };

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
  expected_child: Pin;
  wall_ms: number;
  total_cost_usd: number | null;
  claude_result: string;
  record: SessionRecord;
  research_after: string | null;
}

interface CaseRun {
  consumer: ReplayConsumer;
  outcomes: SessionOutcome[];
}

class CaptureError extends Error {
  name = 'CaptureError';
}

function fail(message: string): never {
  throw new CaptureError('capture-landing: ' + message);
}

function log(message: string): void {
  console.log('[capture-landing] ' + message);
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
// Path-replacing copies: recordings hold <consumer> instead of the consumer root.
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

function phaseIndex(consumer: string, phase: PhaseName): number {
  const text = fs.readFileSync(path.join(consumer, BLUEPRINT_REL), 'utf8');
  const front = yaml.load(text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') as { phases?: { name?: string }[] };
  const index = (front.phases ?? []).findIndex((p) => p.name === phase);
  if (index < 0) fail('blueprint has no phase named ' + phase);
  return index;
}

function writeWorkspaceState(consumer: string, phase: PhaseName): void {
  writeText(
    path.join(consumer, WS_REL, 'orchestrator/state.md'),
    frontmatterFile(
      {
        _schema_version: '"1.0.0"',
        _created_with: '"capture-landing"',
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

function seedConsumer(consumer: string): void {
  for (const rel of REPLAY_TEST_RELS) fs.rmSync(path.join(consumer, rel), { recursive: true, force: true });
  const stateHead = { _schema_version: '"1.0.0"', _created_with: '"capture-landing"', last_updated: '"' + new Date().toISOString() + '"' };
  writeText(path.join(consumer, '.spec/config.md'), frontmatterFile({ ...stateHead, mode: 'blueprint', blueprint: BLUEPRINT }, 'Project Config'));
  writeText(path.join(consumer, '.spec/orchestrator/state.md'), frontmatterFile({ ...stateHead, workspace: WORKSPACE }, 'Orchestrator State'));
}

// Every case starts from the fixture business, the campaign brief and an empty
// workspace, also when chained after another case.
function resetCase(consumer: string, caseName: CaseName): void {
  fs.rmSync(path.join(consumer, BUSINESS_REL), { recursive: true, force: true });
  fs.cpSync(path.join(FIXTURE_SOURCE, 'business'), path.join(consumer, BUSINESS_REL), { recursive: true });
  writeText(path.join(consumer, CAMPAIGN_BRIEF_REL), fs.readFileSync(path.join(FIXTURE_SOURCE, 'campaign.md'), 'utf8'));
  if (caseName === 'stop' || caseName === 'neutral') {
    fs.rmSync(path.join(consumer, APPROVED_COPY_REL));
    if (!fs.existsSync(RESEARCH_SOURCE)) fail('missing ' + path.relative(ROOT, RESEARCH_SOURCE) + '; capture happy first');
    writeText(path.join(consumer, RESEARCH_REL), fs.readFileSync(RESEARCH_SOURCE, 'utf8'));
  }
  if (caseName === 'no-voc' || caseName === 'no-voc-approved') {
    if (!fs.existsSync(EMPTY_RESEARCH_SOURCE)) fail('missing ' + path.relative(ROOT, EMPTY_RESEARCH_SOURCE) + '; capture research empty first');
    writeText(path.join(consumer, RESEARCH_REL), fs.readFileSync(EMPTY_RESEARCH_SOURCE, 'utf8'));
  }
  for (const part of WORKSPACE_PARTS) fs.rmSync(path.join(consumer, WS_REL, part), { recursive: true, force: true });
}

function seedHookState(consumer: string): void {
  for (const statePath of [
    path.join(consumer, '.spec/orchestrator/.hook-state.json'),
    path.join(consumer, WS_REL, 'orchestrator/.hook-state.json'),
  ]) {
    if (fs.existsSync(statePath)) fs.rmSync(statePath);
  }
}

function runBun(consumer: ReplayConsumer, label: string, argv: string[]): void {
  const run = spawnSync('bun', argv, { cwd: consumer.root, env: consumer.env, encoding: 'utf8' });
  if (run.status !== 0) fail(label + ' exited ' + run.status + ': ' + run.stdout + run.stderr);
  log(label + ': ' + run.stdout.trim());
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

function researchHandoff(caseName: CaseName): JsonObject {
  return {
    $schema: 'handoff-v1',
    id: 'landing-' + caseName + '-research-001',
    mode: 'blueprint',
    skill: RESEARCH_SKILL,
    phase: 'info-gathering-research',
    route: 'default',
    blueprint: BLUEPRINT,
    objective: "Find verbatim customer words for this business's offer, audience and market, and keep /.spec/shared/business/voc/research.md current.",
    inputs: { business_data_path: abs(BUSINESS_REL) + '/' },
    verified_inputs: ['business_data_path'],
    outputs: {
      log_path: abs(WS_REL) + '/logs/writing/' + RESEARCH_SKILL + '/' + today() + '-' + PROJECT + '-' + caseName + '-research.md',
      deliverable_dir: abs(WS_REL) + '/user/research/' + PROJECT + '/',
      business_paths: [abs(RESEARCH_REL)],
    },
  };
}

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
      voc_research_path: abs(RESEARCH_REL),
      ...(caseName === 'neutral' ? { neutral_draft_approval: NEUTRAL_APPROVAL } : {}),
      ...(caseName === 'no-voc-approved' ? { no_customer_words_approval: NO_CUSTOMER_WORDS_APPROVAL() } : {}),
    },
    verified_inputs: ['wireframe_path', 'output_path', 'voc_research_path'],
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
      business_data_path: abs(BUSINESS_REL) + '/',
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
  const research: SessionSpec = {
    label: 'research',
    skill: RESEARCH_SKILL,
    phase: 'info-gathering-research',
    route: 'default',
    handoffRel: handoffRel('info-gathering-research'),
    handoff: researchHandoff(caseName),
  };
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
  return [research, prep, execution, verify];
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
  writeJson(path.join(root, spec.handoffRel), spec.handoff);
  validateHandoff(consumer, spec.skill, spec.handoffRel);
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
  const expected = declaredPin(root, spec.skill);
  const tier = checkChildTier(dispatch, { path: dispatch.child_transcript_path, entries: readTranscript(dispatch.child_transcript_path) }, expected);
  if (!tier.pass) fail(spec.label + ': checkChildTier failed: ' + tier.failure + ' (transcript ' + dispatch.child_transcript_path + ')');

  const researchFile = path.join(root, RESEARCH_REL);
  return {
    label: spec.label,
    skill: spec.skill,
    route: spec.route,
    handoff_rel: spec.handoffRel,
    expected_child: expected,
    wall_ms: wallMs,
    total_cost_usd: parsed.total_cost_usd ?? null,
    claude_result: claudeResult,
    record: session,
    research_after: spec.skill === RESEARCH_SKILL && fs.existsSync(researchFile) ? fs.readFileSync(researchFile, 'utf8') : null,
  };
}

async function runCase(run: CaseRun, caseName: CaseName): Promise<void> {
  resetCase(run.consumer.root, caseName);
  for (const spec of sessionSpecs(caseName)) {
    const outcome = await runSession(run.consumer, spec);
    run.outcomes.push(outcome);
    log(spec.label + ' done: wall_ms=' + outcome.wall_ms + ' total_cost_usd=' + outcome.total_cost_usd);
    if (spec.skill === RESEARCH_SKILL && outcome.research_after === null) fail(spec.label + ': the session saved no ' + RESEARCH_REL);
  }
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
  if (outcome.research_after !== null) writeText(path.join(dir, 'research-after.md'), outcome.research_after.split(consumer).join(CONSUMER_TOKEN));
}

// .spec is ignored by git wherever it appears, so the consumer's
// .spec/workspaces tree is recorded under artifacts/workspaces.
function recordArtifacts(consumer: string, caseDir: string): void {
  const src = path.join(consumer, WS_REL);
  for (const part of WORKSPACE_PARTS) {
    if (fs.existsSync(path.join(src, part))) record(consumer, path.join(src, part), path.join(caseDir, 'artifacts', 'workspaces', WORKSPACE, part));
  }
}

export function writeRecording(dir: string, run: CaseRun): void {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [index, outcome] of run.outcomes.entries()) recordSession(run.consumer.root, dir, index, outcome);
  recordArtifacts(run.consumer.root, dir);
}

function writeMeta(caseDir: string, caseName: CaseName, captureCases: string, run: CaseRun, caseWallMs: number): void {
  writeJson(path.join(caseDir, 'meta.json'), {
    case: caseName,
    capture_command: 'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case ' + captureCases,
    source_revision: run.consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    parent: PARENT,
    artifact_root: '.spec (recorded under artifacts/)',
    workspace: WORKSPACE,
    project: PROJECT,
    wireframe_path_note: 'copy-prep wireframe_path is the campaign brief path (plan N8); copy-execution uses the prep section-sequence.md',
    case_wall_ms: caseWallMs,
    sessions: run.outcomes.map((o) => ({
      label: o.label,
      skill: o.skill,
      route: o.route,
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
    console.error('[capture-landing] absence check: jq failed: ' + keys.stderr);
    return false;
  }
  const trusted = keys.stdout.split('\n').filter((key) => key.startsWith(evidenceRoot));
  const evidenceGone = spawnSync('test', ['!', '-e', evidenceDir]).status === 0;
  const rootGone = spawnSync('test', ['!', '-e', evidenceRoot]).status === 0;
  log('absence check: case dir absent=' + evidenceGone + ' evidence root absent=' + rootGone + ' trust entries under root=' + trusted.length);
  return evidenceGone && trusted.length === 0;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function capture(caseNames: CaseName[], evidenceRoot: string, evidenceDir: string): Promise<void> {
  const consumer = await createReplayConsumer(evidenceDir);
  mergeAvailableModels(consumer.root);
  applySessionEnv(consumer);
  seedConsumer(consumer.root);

  for (const caseName of caseNames) {
    const started = Date.now();
    const caseDir = path.join(RECORDING_ROOT, caseName);
    const run: CaseRun = { consumer, outcomes: [] };
    try {
      await runCase(run, caseName);
    } catch (error) {
      // Cleanup deletes the consumer: keep the partial run inside the
      // evidence root, outside the absence-checked case dir.
      const dest: string = failureDir(evidenceRoot, caseName);
      writeRecording(path.join(dest, caseName), run);
      log('failure evidence kept at ' + path.join(dest, caseName));
      throw error;
    }

    writeRecording(caseDir, run);
    const caseWallMs = Date.now() - started;
    writeMeta(caseDir, caseName, caseNames.join('+'), run, caseWallMs);
    log('recorded ' + path.relative(ROOT, caseDir) + ' case_wall_ms=' + caseWallMs);
  }
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const caseArg = argValue(args, '--case');
  const parts: string[] = caseArg === null ? [] : caseArg.split('+');
  if (parts.length === 0 || !parts.every((p) => (CASES as readonly string[]).includes(p))) {
    console.error('usage: capture-landing.ts --case <' + CASES.join('|') + '>[+<case>...] [--evidence-root <dir>]');
    return 2;
  }
  const caseNames = parts as CaseName[];
  const evidenceRoot = path.resolve(argValue(args, '--evidence-root') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'landing-writing-brief-')));
  log('evidence root: ' + evidenceRoot);
  const evidenceDir = path.join(evidenceRoot, caseNames.map((c) => c + '-' + CASE_PIN[c]).join('+'));
  let status = 0;
  try {
    await capture(caseNames, evidenceRoot, evidenceDir);
  } catch (error) {
    console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    status = 1;
  } finally {
    if (!cleanup(evidenceRoot, evidenceDir)) status = 1;
  }
  return status;
}

if (import.meta.main) process.exit(await main());
