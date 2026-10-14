#!/usr/bin/env bun
/**
 * Customer-words research recording driver.
 *
 * Runs one case of write-research-voc (phase info-gathering-research, route
 * default) on a scratch consumer built from the committed tree
 * (createReplayConsumer), through one real 'claude -p' session per case
 * (launchSkillSession), and records it into
 * .claude/hooks/tests/fixtures/client-voice-spine/research/<case>/.
 *
 *   build    website fixture business without voc/research.md (expects a new file)
 *   reuse    same business and scope as the file on disk (expects no write)
 *   refresh  the driver first rewrites the offer line in business/info.md
 *            (recorded in scripts.json), so the scope no longer matches
 *   empty    the invented research/empty-business/ fixture (expects a file
 *            with empty entries and every source tried with its reason)
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-research.ts --case <build|reuse|refresh|empty>[+<case>...] [--evidence-root <dir>]
 *
 * The evidence root is a fresh mkdtemp under os.tmpdir(), printed at run
 * start, unless --evidence-root names one. Cases joined with + run in order in one consumer. build and empty reseed the
 * business folder; reuse and refresh continue from the live voc/research.md.
 * Every case clears the workspace (context, logs, handoffs) first, so each
 * recording holds only its own session. After each session the driver runs
 * the real check script on voc/research.md and records its stdout, stderr and
 * exit status in scripts.json. A missing voc/research.md fails the run.
 *
 * Each recording holds 01-research/ (child transcript, hook captures,
 * handoff, claude result, return text, session record, research-before.md or
 * research-before.absent, research-after.md), artifacts/workspaces/website/
 * (draft under user/research, logs, handoffs), scripts.json and meta.json.
 * The consumer root is written as <consumer>.
 *
 * The worktree must be clean and committed: the consumer archives HEAD.
 * Cleanup removes the consumer and its ~/.claude.json trust entries on success
 * and on failure, then runs the absence check.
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

const ROOT: string = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
// Kept-evidence root: a fresh mkdtemp under os.tmpdir() assigned in main.
// Failure evidence lands inside it, so the root survives as the failure holder.
let EVIDENCE_ROOT: string;
export function failureDir(evidenceRoot: string, caseName: string): string {
  return path.join(evidenceRoot, 'failure-' + caseName + '-' + new Date().toISOString().replace(/[:.]/g, '-'));
}
const SPINE_ROOT: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine');
const FIXTURE_ROOT: string = path.join(SPINE_ROOT, 'research');
const WEBSITE_BUSINESS: string = path.join(SPINE_ROOT, 'website', 'business');
const EMPTY_BUSINESS: string = path.join(FIXTURE_ROOT, 'empty-business');

const CASES = ['build', 'reuse', 'refresh', 'empty'] as const;
type CaseName = (typeof CASES)[number];

const CASE_PIN = 'opus-5-5-medium';
const PROJECT: Record<CaseName, string> = {
  build: 'hollow-brook',
  reuse: 'hollow-brook',
  refresh: 'hollow-brook',
  empty: 'quillmere',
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

const SKILL = 'write-research-voc';
const PHASE = 'info-gathering-research';
const BLUEPRINT = 'local-business-website';
const BLUEPRINT_REL = '.claude/workspaces/website/blueprints/local-business-website.md';
const WORKSPACE = 'website';
const WS_REL = '.spec/workspaces/' + WORKSPACE;
const WORKSPACE_PARTS: readonly string[] = ['context', 'user', 'logs', 'orchestrator/handoffs'];
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const BUSINESS_REL = '.spec/shared/business';
const RESEARCH_REL = BUSINESS_REL + '/voc/research.md';
const OFFER_FILE_REL = BUSINESS_REL + '/business/info.md';
const CHECK_SCRIPT = '.claude/skills/write-research-voc/scripts/check-voc-research.ts';
const OFFER_LINE = '- Business Type: outpatient physical therapy, PLB (Physical Location Business), one clinic patients visit in person';
const REFRESH_OFFER_LINE =
  '- Business Type: pelvic floor therapy only, PLB (Physical Location Business), one clinic patients visit in person. FIXTURE refresh edit: since 2026-10-01 the clinic offers only pelvic floor therapy; the other services ended.';

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };
type Pin = { model: string; effort: string };

interface SessionOutcome {
  label: string;
  skill: string;
  handoff_rel: string;
  expected_child: Pin;
  wall_ms: number;
  total_cost_usd: number | null;
  claude_result: string;
  record: SessionRecord;
  research_before: string | null;
  research_after: string | null;
}

interface ScriptStep {
  label: string;
  argv: string[];
  stdout: string;
  stderr: string;
  status: number | null;
}

interface CaseRun {
  consumer: ReplayConsumer;
  outcomes: SessionOutcome[];
  scripts: ScriptStep[];
}

class CaptureError extends Error {
  name = 'CaptureError';
}

function fail(message: string): never {
  throw new CaptureError('capture-research: ' + message);
}

function log(message: string): void {
  console.log('[capture-research] ' + message);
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

function phaseIndex(consumer: string, phase: string): number {
  const text = fs.readFileSync(path.join(consumer, BLUEPRINT_REL), 'utf8');
  const front = yaml.load(text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') as { phases?: { name?: string }[] };
  const index = (front.phases ?? []).findIndex((p) => p.name === phase);
  if (index < 0) fail('blueprint has no phase named ' + phase);
  return index;
}

function writeWorkspaceState(consumer: string): void {
  writeText(
    path.join(consumer, WS_REL, 'orchestrator/state.md'),
    frontmatterFile(
      {
        _schema_version: '"1.0.0"',
        _created_with: '"capture-research"',
        workflow_state: 'ready',
        mode: 'blueprint',
        blueprint: BLUEPRINT,
        phase: PHASE,
        current_phase_index: phaseIndex(consumer, PHASE),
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
  const stateHead = { _schema_version: '"1.0.0"', _created_with: '"capture-research"', last_updated: '"' + new Date().toISOString() + '"' };
  writeText(path.join(consumer, '.spec/config.md'), frontmatterFile({ ...stateHead, mode: 'blueprint', blueprint: BLUEPRINT }, 'Project Config'));
  writeText(path.join(consumer, '.spec/orchestrator/state.md'), frontmatterFile({ ...stateHead, workspace: WORKSPACE }, 'Orchestrator State'));
}

function seedBusiness(consumer: string, source: string): void {
  fs.rmSync(path.join(consumer, BUSINESS_REL), { recursive: true, force: true });
  fs.cpSync(source, path.join(consumer, BUSINESS_REL), { recursive: true });
}

// build and empty start from their fixture business; reuse and refresh keep
// the live business folder (the first case of a chain always seeds).
function prepareCase(consumer: string, caseName: CaseName, first: boolean): void {
  if (caseName === 'empty') seedBusiness(consumer, EMPTY_BUSINESS);
  else if (caseName === 'build' || first) seedBusiness(consumer, WEBSITE_BUSINESS);
  for (const part of WORKSPACE_PARTS) fs.rmSync(path.join(consumer, WS_REL, part), { recursive: true, force: true });
}

// The refresh case changes the offer so the saved scope no longer matches.
function editOffer(consumer: string): ScriptStep {
  const file = path.join(consumer, OFFER_FILE_REL);
  const text = fs.readFileSync(file, 'utf8');
  if (!text.includes(OFFER_LINE)) fail(OFFER_FILE_REL + ' has no offer line to edit: ' + OFFER_LINE);
  fs.writeFileSync(file, text.replace(OFFER_LINE, REFRESH_OFFER_LINE));
  log('refresh offer edit in ' + OFFER_FILE_REL);
  return {
    label: 'fixture offer edit',
    argv: ['replace-line', abs(OFFER_FILE_REL)],
    stdout: '- ' + OFFER_LINE + '\n+ ' + REFRESH_OFFER_LINE + '\n',
    stderr: '',
    status: 0,
  };
}

function seedHookState(consumer: string): void {
  for (const statePath of [
    path.join(consumer, '.spec/orchestrator/.hook-state.json'),
    path.join(consumer, WS_REL, 'orchestrator/.hook-state.json'),
  ]) {
    if (fs.existsSync(statePath)) fs.rmSync(statePath);
  }
}

function runBun(consumer: ReplayConsumer, label: string, argv: string[]): ScriptStep {
  const run = spawnSync('bun', argv, { cwd: consumer.root, env: consumer.env, encoding: 'utf8' });
  if (run.status !== 0) fail(label + ' exited ' + run.status + ': ' + run.stdout + run.stderr);
  log(label + ': ' + run.stdout.trim());
  return { label, argv, stdout: run.stdout, stderr: run.stderr, status: run.status };
}

function releaseSessionLease(consumer: ReplayConsumer): void {
  runBun(consumer, 'release-session-lease', ['.claude/workflow/scripts/release-session-lease.ts']);
}

function validateHandoff(consumer: ReplayConsumer, handoffRel: string): void {
  runBun(consumer, 'validate-handoff ' + SKILL, ['.claude/hooks/scripts/validate-handoff.ts', SKILL, handoffRel]);
}

// The real check on the saved file. Its verdict (usable, empty or a named
// error) is recorded, not judged: the replay tests judge it.
function checkResearch(consumer: ReplayConsumer): ScriptStep {
  const argv = [CHECK_SCRIPT, abs(RESEARCH_REL)];
  const run = spawnSync('bun', argv, { cwd: consumer.root, env: consumer.env, encoding: 'utf8' });
  log('check-voc-research exited ' + run.status + ': ' + (run.stdout + run.stderr).trim());
  return { label: 'check-voc-research', argv, stdout: run.stdout, stderr: run.stderr, status: run.status };
}

// ---------------------------------------------------------------------------
// Handoff
// ---------------------------------------------------------------------------

function researchHandoff(caseName: CaseName): JsonObject {
  const project = PROJECT[caseName];
  return {
    $schema: 'handoff-v1',
    id: 'research-' + caseName + '-001',
    mode: 'blueprint',
    skill: SKILL,
    phase: PHASE,
    route: 'default',
    blueprint: BLUEPRINT,
    objective: "Find verbatim customer words for this business's offer, audience and market, and keep /.spec/shared/business/voc/research.md current.",
    inputs: { business_data_path: abs(BUSINESS_REL) + '/' },
    verified_inputs: ['business_data_path'],
    outputs: {
      log_path: abs(WS_REL) + '/logs/writing/' + SKILL + '/' + today() + '-' + project + '-' + caseName + '.md',
      deliverable_dir: abs(WS_REL) + '/user/research/' + project + '/',
      business_paths: [abs(RESEARCH_REL)],
    },
  };
}

// ---------------------------------------------------------------------------
// Session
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

function readResearch(consumer: string): string | null {
  const file = path.join(consumer, RESEARCH_REL);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

async function runResearch(run: CaseRun, caseName: CaseName): Promise<void> {
  const consumer = run.consumer;
  const root = consumer.root;
  const handoffRel = HANDOFF_DIR_REL + '/research-' + caseName + '-001.json';
  writeJson(path.join(root, handoffRel), researchHandoff(caseName));
  validateHandoff(consumer, handoffRel);
  writeWorkspaceState(root);
  seedHookState(root);
  releaseSessionLease(consumer);
  const researchBefore = readResearch(root);

  const prompt = 'Invoke the Skill tool with skill "' + SKILL + '" and args "/' + handoffRel + '". Then stop.';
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

  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== SKILL) {
    fail('research: expected exactly one ' + SKILL + ' dispatch, got ' + JSON.stringify(session.dispatches.map((d) => d.skill)));
  }
  const dispatch = session.dispatches[0];
  const expected = declaredPin(root, SKILL);
  const tier = checkChildTier(dispatch, { path: dispatch.child_transcript_path, entries: readTranscript(dispatch.child_transcript_path) }, expected);
  if (!tier.pass) fail('research: checkChildTier failed: ' + tier.failure + ' (transcript ' + dispatch.child_transcript_path + ')');

  const researchAfter = readResearch(root);
  const outcome: SessionOutcome = {
    label: 'research',
    skill: SKILL,
    handoff_rel: handoffRel,
    expected_child: expected,
    wall_ms: wallMs,
    total_cost_usd: parsed.total_cost_usd ?? null,
    claude_result: claudeResult,
    record: session,
    research_before: researchBefore,
    research_after: researchAfter,
  };
  run.outcomes.push(outcome);
  if (researchAfter === null) fail(caseName + ': the session saved no ' + RESEARCH_REL);
  run.scripts.push(checkResearch(consumer));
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
  if (outcome.research_before === null) writeText(path.join(dir, 'research-before.absent'), 'no ' + RESEARCH_REL + ' before the session\n');
  else writeText(path.join(dir, 'research-before.md'), outcome.research_before.split(consumer).join(CONSUMER_TOKEN));
  if (outcome.research_after !== null) writeText(path.join(dir, 'research-after.md'), outcome.research_after.split(consumer).join(CONSUMER_TOKEN));
}

// .spec is ignored by git wherever it appears, so the consumer's workspace
// tree is recorded under artifacts/workspaces.
function recordArtifacts(consumer: string, caseDir: string): void {
  const src = path.join(consumer, WS_REL);
  for (const part of WORKSPACE_PARTS) {
    if (fs.existsSync(path.join(src, part))) record(consumer, path.join(src, part), path.join(caseDir, 'artifacts', 'workspaces', WORKSPACE, part));
  }
}

function recordScripts(consumer: string, caseDir: string, scripts: ScriptStep[]): void {
  writeJson(
    path.join(caseDir, 'scripts.json'),
    scripts.map((s) => ({
      label: s.label,
      argv: s.argv,
      status: s.status,
      stdout: s.stdout.split(consumer).join(CONSUMER_TOKEN),
      stderr: s.stderr.split(consumer).join(CONSUMER_TOKEN),
    })),
  );
}

function writeMeta(caseDir: string, caseName: CaseName, captureCases: string, run: CaseRun, caseWallMs: number): void {
  writeJson(path.join(caseDir, 'meta.json'), {
    case: caseName,
    capture_command: 'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-research.ts --case ' + captureCases,
    source_revision: run.consumer.revision,
    recorded_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    parent: PARENT,
    blueprint: BLUEPRINT,
    phase: PHASE,
    workspace: WORKSPACE,
    project: PROJECT[caseName],
    artifact_root: '.spec/workspaces/' + WORKSPACE + ' (recorded under artifacts/workspaces/)',
    case_wall_ms: caseWallMs,
    sessions: run.outcomes.map((o) => ({
      label: o.label,
      skill: o.skill,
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

function cleanup(evidenceDir: string): boolean {
  fs.rmSync(evidenceDir, { recursive: true, force: true });
  if (fs.existsSync(EVIDENCE_ROOT) && fs.readdirSync(EVIDENCE_ROOT).length === 0) fs.rmSync(EVIDENCE_ROOT, { recursive: true });
  removeTrustEntries(EVIDENCE_ROOT);
  const keys = spawnSync('jq', ['-r', '.projects | keys[]', path.join(os.homedir(), '.claude.json')], { encoding: 'utf8' });
  if (keys.status !== 0) {
    console.error('[capture-research] absence check: jq failed: ' + keys.stderr);
    return false;
  }
  const trusted = keys.stdout.split('\n').filter((key) => key.startsWith(EVIDENCE_ROOT));
  const evidenceGone = spawnSync('test', ['!', '-e', evidenceDir]).status === 0;
  const rootGone = spawnSync('test', ['!', '-e', EVIDENCE_ROOT]).status === 0;
  log('absence check: case dir absent=' + evidenceGone + ' evidence root absent=' + rootGone + ' trust entries under root=' + trusted.length);
  return evidenceGone && trusted.length === 0;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

export function writeRecording(dir: string, run: CaseRun): void {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [index, outcome] of run.outcomes.entries()) recordSession(run.consumer.root, dir, index, outcome);
  recordArtifacts(run.consumer.root, dir);
  recordScripts(run.consumer.root, dir, run.scripts);
}

async function capture(caseNames: CaseName[], evidenceDir: string): Promise<void> {
  const consumer = await createReplayConsumer(evidenceDir);
  mergeAvailableModels(consumer.root);
  applySessionEnv(consumer);
  seedConsumer(consumer.root);

  for (const [index, caseName] of caseNames.entries()) {
    const started = Date.now();
    const caseDir = path.join(FIXTURE_ROOT, caseName);
    const run: CaseRun = { consumer, outcomes: [], scripts: [] };
    try {
      prepareCase(consumer.root, caseName, index === 0);
      if (caseName === 'refresh') run.scripts.push(editOffer(consumer.root));
      await runResearch(run, caseName);
    } catch (error) {
      // Cleanup deletes the consumer: keep the partial run inside the
      // evidence root, outside the absence-checked case dir.
      const dest: string = failureDir(EVIDENCE_ROOT, caseName);
      writeRecording(path.join(dest, caseName), run);
      log('failure evidence kept at ' + path.join(dest, caseName));
      throw error;
    }

    writeRecording(caseDir, run);
    const caseWallMs = Date.now() - started;
    writeMeta(caseDir, caseName, caseNames.join('+'), run, caseWallMs);
    for (const o of run.outcomes) log(o.label + ': wall_ms=' + o.wall_ms + ' total_cost_usd=' + o.total_cost_usd);
    log('recorded ' + path.relative(ROOT, caseDir) + ' case_wall_ms=' + caseWallMs);
  }
}

async function main(): Promise<number> {
  const args: string[] = process.argv.slice(2);
  const caseArg = argValue(args, '--case');
  const parts: string[] = caseArg === null ? [] : caseArg.split('+');
  if (parts.length === 0 || !parts.every((p) => (CASES as readonly string[]).includes(p))) {
    console.error('usage: capture-research.ts --case <' + CASES.join('|') + '>[+<case>...] [--evidence-root <dir>]');
    return 2;
  }
  const caseNames = parts as CaseName[];
  const evidenceFlag: string | null = argValue(args, '--evidence-root');
  EVIDENCE_ROOT = path.resolve(evidenceFlag ?? fs.mkdtempSync(path.join(os.tmpdir(), 'voc-research-step-')));
  log('evidence root: ' + EVIDENCE_ROOT);
  const evidenceDir = path.join(EVIDENCE_ROOT, caseNames.map((c) => c + '-' + CASE_PIN).join('+'));
  let status = 0;
  try {
    await capture(caseNames, evidenceDir);
  } catch (error) {
    console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    status = 1;
  } finally {
    if (!cleanup(evidenceDir)) status = 1;
  }
  return status;
}

if (import.meta.main) process.exit(await main());
