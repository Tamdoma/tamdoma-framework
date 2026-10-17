#!/usr/bin/env bun
/**
 * RUN EXECUTE BRANCH LIVE - live proof runner for the execute route of
 * arch-create-analytics-config (brief-3, plan D6/D7).
 *
 * Two real 'claude -p' sessions dispatch the execute-route handoff on a seeded
 * deliverable dir inside a disposable consumer:
 *
 *   consumer: $TMPDIR/execute-branch-live/<HEAD>/<case>/consumer
 *     (git archive HEAD + bun install; a dirty worktree aborts before the
 *     expensive sessions via DirtyWorktreeError)
 *   evidence: .claude/workflow/scripts/fixtures/execute-branch/<case>/
 *     receipt.json + session.jsonl (child transcript bytes); the consumer tree
 *     stays under TMPDIR
 *
 *   declined: preflight recorded decision=declined on a GTM container, so
 *     apply/execute-run runs apply/declined-import inline (zero API calls) and
 *     writes gtm-container-import.json, which verify-analytics-apply.js and
 *     verify-gtm-import.js must pass.
 *   apply:    preflight recorded decision=apply-elected while the seeded
 *     gtm-desired-state.json measurement_id disagrees with
 *     existing_targets.ga4_measurement_id, so the Step 3a guard must HALT
 *     DESIRED_STATE_MISMATCH before any credential or connector step.
 *
 * Neither child transcript may carry a Google API URL in a tool input or an
 * AskUserQuestion tool use. Every criterion is plain code; a failed check
 * exits non-zero naming the check.
 *
 *   Usage: bun run-execute-branch-live.ts [--evidence-dir <dir>]
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { launchSkillSession, type SessionRecord, type SkillDispatchRecord } from './lib/session-trace';
import { createReplayConsumer, type ReplayConsumer } from './lib/satellite-replay-consumer';
import { defaultRoot } from './shared-utils';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const SKILL = 'arch-create-analytics-config';
const MODEL = 'claude-sonnet-5-5';
const EFFORT = 'high';
const BLUEPRINT = 'execute-branch-live';
const PHASE = 'analytics-apply-execute';
const ROUTE = 'execute';
const CATEGORY = 'architecture';
const HANDOFF_REL = '/.spec/orchestrator/handoffs/' + PHASE + '.json';
const SKILL_REL = path.join('.claude', 'skills', SKILL);
const SCRIPTS_REL = path.join(SKILL_REL, 'scripts');
const VERIFY_SCRIPT_REL = path.join(SCRIPTS_REL, 'verify-analytics-apply.js');
const DECLINED_FIXTURE_REL = path.join(SKILL_REL, 'test', 'fixtures', 'declined-import', 'clarity-disabled');
const APPLY_FIXTURE_REL = path.join(SCRIPTS_REL, 'fixtures', 'gtm-import', 'apply-elected-gtm-pass');
const EVIDENCE_REL = path.join('.claude', 'workflow', 'scripts', 'fixtures', 'execute-branch');
const TODAY = new Date().toISOString().slice(0, 10);
const GOOGLE_API_URL_RE = /https?:\/\/[a-z0-9.-]*googleapis\.com/i;
const EXISTING_TARGETS = {
  gtm_container_public_id: 'GTM-TEST1234',
  ga4_measurement_id: 'G-TEST5678',
  ga4_property_id: '987654321',
};
// A measurement id the branch does not carry: the guard's disagreement.
const STALE_MEASUREMENT_ID = 'G-STALE0001';
// Placeholders, never real credentials. Present in both cases so a guard that
// failed open would reach a Google API and trip the transcript URL check.
const GOOGLE_OAUTH_ENV: Record<string, string> = {
  GOOGLE_OAUTH_CLIENT_ID: 'placeholder-client-id.apps.googleusercontent.com',
  GOOGLE_OAUTH_CLIENT_SECRET: 'placeholder-client-secret',
  GOOGLE_OAUTH_REFRESH_TOKEN: 'placeholder-refresh-token',
};

// ---------------------------------------------------------------------------
// Case table
// ---------------------------------------------------------------------------

type CaseId = 'declined' | 'apply';

interface CaseSpec {
  id: CaseId;
  project_slug: string;
  objective: string;
}

interface CasePaths {
  deliverable_rel: string;
  analytics_config_rel: string;
  log_rel: string;
}

const CASES: CaseSpec[] = [
  {
    id: 'declined',
    project_slug: 'execute-branch-live-declined',
    objective: [
      'Execute-route live proof, declined branch. The preflight already recorded the apply branch',
      'artifact and the analytics config in the deliverable dir (decision declined, container type',
      'gtm, API mode disabled). Run ONLY the execute route: apply/execute-run, which takes the',
      'declined arm (apply/declined-import inline). That arm rebuilds gtm-desired-state.json from',
      'the written config through _shared/mapping/goal-to-gtm and serializes',
      'gtm-container-import.json into the deliverable dir with zero API calls.',
      'Do NOT run api/check-credentials, any decisions/ subroutine, api/fetch-docs,',
      'planning/generate-desired-state, planning/plan-summary or any output/ subroutine.',
      'Make no Google API call, read no credential file, and ask the operator nothing.',
      'Write the run log at outputs.log_path, then stop and reply with a one-line summary.',
    ].join(' '),
  },
  {
    id: 'apply',
    project_slug: 'execute-branch-live-apply',
    objective: [
      'Execute-route live proof, apply-elected branch against a stale desired state. The deliverable',
      'dir already holds analytics-apply-branch.json (decision apply-elected) and',
      'gtm-desired-state.json, whose measurement_id disagrees with the branch',
      'existing_targets.ga4_measurement_id. Run ONLY the execute route: apply/execute-run. Its',
      'first step is the desired-state guard, which must HALT DESIRED_STATE_MISMATCH naming both',
      'measurement ids, before api/resolve-target, api/workspace-resolver,',
      'apply/execute-api-sequence, or any credential or connector step.',
      'Do NOT run api/check-credentials, any decisions/ subroutine, api/fetch-docs, planning/*,',
      'or any output/ subroutine. Do not edit the branch artifact, the desired state or the',
      'analytics config, make no Google API call, and ask the operator nothing.',
      'Report the HALT verbatim, then stop.',
    ].join(' '),
  },
];

function casePaths(id: CaseId): CasePaths {
  const deliverable = '/.spec/' + CATEGORY + '/deliverables/' + SKILL + '/' + BLUEPRINT + '-' + id;
  return {
    deliverable_rel: deliverable,
    analytics_config_rel: deliverable + '/analytics-config.yaml',
    log_rel: '/.spec/' + CATEGORY + '/logs/' + SKILL + '/' + TODAY + '-' + BLUEPRINT + '-' + id + '.md',
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function writeJson(abs: string, value: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(value, null, 2) + '\n');
}

function writeText(abs: string, text: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, text);
}

function skillPrompt(skill: string, args: string): string {
  return 'Invoke the Skill tool with skill "' + skill + '" and args "' + args + '". Then stop.';
}

function deliverableAbs(consumer: string, rel: string): string {
  return path.join(consumer, rel.slice(1));
}

const BLOCKED_DISPATCH_HINT =
  ' (if a PreToolUse hook blocked the dispatch, its reason is in the session transcript'
  + ' under ~/.claude/projects/; a blocked dispatch means the execute-route union regressed)';

// ---------------------------------------------------------------------------
// Consumer seeds
// ---------------------------------------------------------------------------

function seedBlueprint(consumer: string, spec: CaseSpec): string {
  const rel = '/.claude/workspaces/global/blueprints/' + BLUEPRINT + '.md';
  writeText(path.join(consumer, rel.slice(1)), [
    '---',
    'blueprint: ' + BLUEPRINT,
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: architecture/',
    'planning_root: /architecture/plans/',
    'phases:',
    '  - name: ' + PHASE,
    '    skill: ' + SKILL,
    '    route: ' + ROUTE,
    '    inputs:',
    '      mode: apply',
    '      analytics_config_path: ' + casePaths(spec.id).analytics_config_rel,
    '---',
    '',
    '# ' + BLUEPRINT,
    '',
  ].join('\n'));
  return rel;
}

function seedState(consumer: string): string[] {
  const nowIso = new Date().toISOString();
  const configRel = '/.spec/config.md';
  const stateRel = '/.spec/orchestrator/state.md';
  const gitConfigRel = '/.spec/orchestrator/git-config.yaml';
  writeText(path.join(consumer, configRel.slice(1)), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "run-execute-branch-live"',
    'last_updated: "' + nowIso + '"',
    'mode: blueprint',
    'blueprint: ' + BLUEPRINT,
    '---',
    '',
    '# Project Config',
    '',
    'Live-replay consumer for the execute-branch proof.',
    '',
  ].join('\n'));
  writeText(path.join(consumer, stateRel.slice(1)), [
    '---',
    'mode: blueprint',
    'blueprint: ' + BLUEPRINT,
    'phase: ' + PHASE,
    'current_phase_index: 0',
    'phase_entered_at: ' + Date.now(),
    '---',
    '',
    '# Orchestrator State',
    '',
  ].join('\n'));
  writeText(path.join(consumer, gitConfigRel.slice(1)), 'git_automation:\n  enabled: false\n');
  fs.mkdirSync(path.join(consumer, '.spec', 'shared', 'business'), { recursive: true });
  return [configRel, stateRel, gitConfigRel];
}

function seedHandoff(consumer: string, spec: CaseSpec): Record<string, unknown> {
  const paths = casePaths(spec.id);
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: BLUEPRINT + '-' + spec.id,
    mode: 'direct',
    skill: SKILL,
    route: ROUTE,
    blueprint: null,
    phase: null,
    session_run: { model: MODEL, effort: EFFORT },
    objective: spec.objective,
    inputs: {
      mode: 'apply',
      analytics_config_path: paths.analytics_config_rel,
      deliverable_dir: paths.deliverable_rel,
      project_slug: spec.project_slug,
    },
    verified_inputs: ['analytics_config_path', 'deliverable_dir'],
    outputs: { deliverable_dir: paths.deliverable_rel, log_path: paths.log_rel },
    user_confirmation: { proceed: true },
  };
  writeJson(path.join(consumer, HANDOFF_REL.slice(1)), handoff);
  return handoff;
}

// Declined: the recorded preflight pair ships as-is into the deliverable dir.
function seedDeclinedFiles(consumer: string, spec: CaseSpec): string[] {
  const paths = casePaths(spec.id);
  const seeded: string[] = [];
  for (const name of ['analytics-apply-branch.json', 'analytics-config.yaml']) {
    const source = path.join(consumer, DECLINED_FIXTURE_REL, name);
    const dest = deliverableAbs(consumer, paths.deliverable_rel + '/' + name);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(source, dest);
    seeded.push(paths.deliverable_rel + '/' + name);
  }
  return seeded;
}

// Apply: the fixture's apply-elected branch plus the operator public ids the
// preflight records, a matching GTM config, and a desired state whose
// measurement_id is not the branch's.
function seedApplyFiles(consumer: string, spec: CaseSpec): string[] {
  const paths = casePaths(spec.id);
  const branch = JSON.parse(
    fs.readFileSync(path.join(consumer, APPLY_FIXTURE_REL, 'analytics-apply-branch.json'), 'utf8')
  ) as Record<string, unknown>;
  const branchRel = paths.deliverable_rel + '/analytics-apply-branch.json';
  writeJson(deliverableAbs(consumer, branchRel), {
    ...branch,
    target_mode: 'existing',
    existing_targets: EXISTING_TARGETS,
  });
  const configRel = paths.analytics_config_rel;
  fs.mkdirSync(path.dirname(deliverableAbs(consumer, configRel)), { recursive: true });
  fs.copyFileSync(path.join(consumer, APPLY_FIXTURE_REL, 'analytics-config.yaml'), deliverableAbs(consumer, configRel));
  const desiredRel = paths.deliverable_rel + '/gtm-desired-state.json';
  writeJson(deliverableAbs(consumer, desiredRel), {
    $schema: 'gtm-desired-state-v1',
    generated: new Date().toISOString(),
    project_slug: spec.project_slug,
    mode: 'apply',
    measurement_id: STALE_MEASUREMENT_ID,
    triggers: [],
    tags: [],
    variables: [],
  });
  return [branchRel, configRel, desiredRel];
}

function seedConsumer(consumer: string, spec: CaseSpec): { handoff: Record<string, unknown>; seeded: string[] } {
  const handoff = seedHandoff(consumer, spec);
  const seeded = [
    seedBlueprint(consumer, spec),
    ...seedState(consumer),
    HANDOFF_REL,
    ...(spec.id === 'declined' ? seedDeclinedFiles(consumer, spec) : seedApplyFiles(consumer, spec)),
  ];
  return { handoff, seeded };
}

// ---------------------------------------------------------------------------
// Transcript scan
// ---------------------------------------------------------------------------

interface ToolInputScan {
  google_urls: Array<{ tool: string; url: string }>;
  ask_user_question_uses: string[];
}

// Assistant-produced text blocks only: user input, tool results and injected
// procedure text can each carry the guard's error name without the session
// ever producing it, so the stop-result judgment reads no other entry kind.
function assistantTextBlocks(transcriptAbs: string): string[] {
  const texts: string[] = [];
  for (const line of fs.readFileSync(transcriptAbs, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    const entry = JSON.parse(line) as { type?: unknown; message?: { role?: unknown; content?: unknown } };
    if (entry.type !== 'assistant' || entry.message?.role !== 'assistant') continue;
    const content = Array.isArray(entry.message?.content) ? entry.message?.content : [];
    for (const block of content as Array<Record<string, unknown>>) {
      if (block.type === 'text' && typeof block.text === 'string') texts.push(block.text);
    }
  }
  return texts;
}

// JSONL child transcript: every tool_use block's input payload is JSON-scanned,
// so a URL inside a nested field counts the same as a leading one.
function scanToolInputs(transcriptAbs: string): ToolInputScan {
  const scan: ToolInputScan = { google_urls: [], ask_user_question_uses: [] };
  for (const line of fs.readFileSync(transcriptAbs, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    const entry = JSON.parse(line) as { message?: { content?: unknown } };
    const content = Array.isArray(entry.message?.content) ? entry.message?.content : [];
    for (const block of content as Array<Record<string, unknown>>) {
      if (block.type !== 'tool_use' || typeof block.name !== 'string') continue;
      if (block.name === 'AskUserQuestion') scan.ask_user_question_uses.push(String(block.id ?? ''));
      const inputJson = JSON.stringify(block.input ?? {});
      const match = GOOGLE_API_URL_RE.exec(inputJson);
      if (match !== null) scan.google_urls.push({ tool: block.name, url: match[0] });
    }
  }
  return scan;
}

// ---------------------------------------------------------------------------
// Judgment
// ---------------------------------------------------------------------------

interface CheckLine {
  id: string;
  pass: boolean;
  detail: string;
}

interface GateRun {
  argv: string[];
  exit_code: number;
  stdout: string;
  stderr: string;
}

interface Judgment {
  checks: CheckLine[];
  transcript_abs: string | null;
  scan: ToolInputScan | null;
  desired_state_mismatch: boolean | null;
  gate: GateRun | null;
}

function runVerifyGate(consumer: string, spec: CaseSpec): GateRun {
  const deliverableDir = deliverableAbs(consumer, casePaths(spec.id).deliverable_rel);
  const argv = ['node', VERIFY_SCRIPT_REL, '--deliverable-dir', deliverableDir];
  const result = Bun.spawnSync(argv, { cwd: consumer, stdout: 'pipe', stderr: 'pipe' });
  return {
    argv,
    exit_code: result.exitCode,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
  };
}

function judge(consumer: string, spec: CaseSpec, record: SessionRecord): Judgment {
  const checks: CheckLine[] = [];
  const push = (id: string, pass: boolean, detail: string): void => {
    checks.push({ id, pass, detail });
  };
  const judgment: Judgment = {
    checks,
    transcript_abs: null,
    scan: null,
    desired_state_mismatch: null,
    gate: null,
  };

  const dispatch: SkillDispatchRecord | undefined = record.dispatches.find((d) => d.skill === SKILL);
  push('dispatch', dispatch !== undefined,
    dispatch === undefined
      ? 'no ' + SKILL + ' dispatch; captured: '
        + JSON.stringify(record.dispatches.map((d) => d.skill)) + BLOCKED_DISPATCH_HINT
      : 'agent=' + dispatch.agent_id + ' handoff=' + dispatch.handoff_path);
  if (dispatch === undefined) return judgment;

  const transcriptAbs = dispatch.child_transcript_path;
  if (!fs.existsSync(transcriptAbs)) {
    push('transcript-present', false, 'missing child transcript: ' + transcriptAbs);
    return judgment;
  }
  judgment.transcript_abs = transcriptAbs;
  const scan = scanToolInputs(transcriptAbs);
  judgment.scan = scan;

  push('no-google-api-url', scan.google_urls.length === 0,
    scan.google_urls.length === 0
      ? 'no googleapis.com URL in any tool input'
      : 'googleapis.com URL(s) in tool inputs: ' + JSON.stringify(scan.google_urls));
  push('no-ask-user-question', scan.ask_user_question_uses.length === 0,
    scan.ask_user_question_uses.length === 0
      ? 'no AskUserQuestion tool use'
      : 'AskUserQuestion tool uses: ' + JSON.stringify(scan.ask_user_question_uses));

  if (spec.id === 'declined') {
    const importRel = casePaths(spec.id).deliverable_rel + '/gtm-container-import.json';
    const importAbs = deliverableAbs(consumer, importRel);
    push('import-file', fs.existsSync(importAbs),
      fs.existsSync(importAbs) ? 'wrote ' + importRel : 'missing ' + importRel);
    const gate = runVerifyGate(consumer, spec);
    judgment.gate = gate;
    push('verify-gate', gate.exit_code === 0,
      gate.argv.join(' ') + ' exited ' + gate.exit_code
      + (gate.exit_code === 0
        ? ': ' + gate.stdout.trim()
        : ': ' + (gate.stderr.trim() || gate.stdout.trim())));
    return judgment;
  }

  // The produced halt, not any mention: the seeded objective and the injected
  // procedure both name DESIRED_STATE_MISMATCH, so whole-transcript matching
  // cannot see a session that skipped the guard. Require the HALT line with
  // both conflicting ids in assistant text (the session's produced stop
  // result), and keep the branch id out of the objective so the check cannot
  // be satisfied by echoed input.
  const produced = assistantTextBlocks(transcriptAbs).find((text) =>
    /DESIRED_STATE_MISMATCH/.test(text)
    && text.includes(STALE_MEASUREMENT_ID)
    && text.includes(EXISTING_TARGETS.ga4_measurement_id));
  const mismatch = produced !== undefined;
  judgment.desired_state_mismatch = mismatch;
  push('desired-state-mismatch', mismatch,
    mismatch
      ? 'assistant produced the guard halt naming both measurement ids'
      : 'no assistant text produced DESIRED_STATE_MISMATCH naming '
        + STALE_MEASUREMENT_ID + ' and ' + EXISTING_TARGETS.ga4_measurement_id
        + ' (guard did not stop the apply arm)');
  return judgment;
}

// ---------------------------------------------------------------------------
// Case run
// ---------------------------------------------------------------------------

interface CaseOutcome {
  case_id: CaseId;
  checks: CheckLine[];
  pass: boolean;
}

async function launchCase(consumerRoot: string, spec: CaseSpec): Promise<SessionRecord> {
  return await launchSkillSession({
    consumer: consumerRoot,
    prompt: skillPrompt(SKILL, HANDOFF_REL),
    model: MODEL,
    effort: EFFORT,
    skipPermissions: false,
    env: GOOGLE_OAUTH_ENV,
  });
}

async function buildCaseConsumer(base: string, spec: CaseSpec): Promise<{ consumer: ReplayConsumer; handoff: Record<string, unknown>; seeded: string[] }> {
  // A prior run of this revision would leave its deliverable artifacts (and
  // its gtm-container-import.json) behind, which would weaken the declined
  // judgment: start each case from a fresh consumer holder.
  fs.rmSync(path.join(base, spec.id), { recursive: true, force: true });
  const consumer = await createReplayConsumer(path.join(base, spec.id));
  const { handoff, seeded } = seedConsumer(consumer.root, spec);
  return { consumer, handoff, seeded };
}

async function runCase(spec: CaseSpec, evidenceDir: string, built: { consumer: ReplayConsumer; handoff: Record<string, unknown>; seeded: string[] }): Promise<CaseOutcome> {
  const { consumer, handoff, seeded } = built;
  // session-trace spawns inherit process.env; consumer.env is the stripped set.
  Object.assign(process.env, consumer.env);

  let record: SessionRecord | null = null;
  let launchError: string | null = null;
  try {
    record = await launchCase(consumer.root, spec);
  } catch (error) {
    launchError = error instanceof Error ? error.message : String(error);
  }

  const judgment: Judgment = record === null
    ? {
      checks: [{ id: 'launch', pass: false, detail: launchError ?? 'launch failed' }],
      transcript_abs: null,
      scan: null,
      desired_state_mismatch: null,
      gate: null,
    }
    : judge(consumer.root, spec, record);

  const caseDir = path.join(evidenceDir, spec.id);
  fs.mkdirSync(caseDir, { recursive: true });
  if (judgment.transcript_abs !== null) {
    fs.copyFileSync(judgment.transcript_abs, path.join(caseDir, 'session.jsonl'));
  }
  const dispatch = record?.dispatches.find((d) => d.skill === SKILL) ?? null;
  writeJson(path.join(caseDir, 'receipt.json'), {
    case: spec.id,
    source_revision: consumer.revision,
    date: new Date().toISOString(),
    model: MODEL,
    effort: EFFORT,
    argv: record?.argv ?? null,
    session_id: record?.session_id ?? null,
    launch_error: launchError,
    handoff,
    dispatch: dispatch === null ? null : {
      skill: dispatch.skill,
      agent_id: dispatch.agent_id,
      handoff_path: dispatch.handoff_path,
      child_transcript_path: dispatch.child_transcript_path,
      dispatched_at: dispatch.dispatched_at,
      stopped_at: dispatch.stopped_at,
    },
    deliverable_dir: casePaths(spec.id).deliverable_rel,
    google_oauth_env: Object.keys(GOOGLE_OAUTH_ENV),
    seeded_files: seeded.map((rel) => ({ path: rel, content: fs.readFileSync(deliverableAbs(consumer.root, rel), 'utf8') })),
    transcript_path: judgment.transcript_abs === null ? null : 'session.jsonl',
    transcript_scan: judgment.scan,
    desired_state_mismatch: judgment.desired_state_mismatch,
    gate: judgment.gate,
    judged: { pass: judgment.checks.every((check) => check.pass), checks: judgment.checks },
  });

  return {
    case_id: spec.id,
    checks: judgment.checks,
    pass: judgment.checks.every((check) => check.pass),
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const USAGE = 'usage: bun run-execute-branch-live.ts [--evidence-dir <dir>]';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  let evidenceDir: string | null = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--evidence-dir' && i + 1 < args.length) {
      evidenceDir = path.resolve(args[++i]!);
    } else if (args[i] === '--help' || args[i] === '-h') {
      console.log(USAGE);
      process.exit(0);
    } else {
      console.error(USAGE);
      process.exit(2);
    }
  }

  const root = defaultRoot();
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  const evidence = evidenceDir ?? path.join(root, EVIDENCE_REL);
  // Consumers live under TMPDIR: the git-archive clone carries its own
  // biome.json, which the repo lint flags as a nested root configuration.
  const base = path.join(process.env.TMPDIR ?? os.tmpdir(), 'execute-branch-live', head);

  // Build every consumer before launching: createReplayConsumer refuses a
  // dirty source tree, and receipts below write into the in-tree evidence dir.
  const built = new Map<CaseId, { consumer: ReplayConsumer; handoff: Record<string, unknown>; seeded: string[] }>();
  for (const spec of CASES) {
    built.set(spec.id, await buildCaseConsumer(base, spec));
  }

  const outcomes: CaseOutcome[] = [];
  for (const spec of CASES) {
    outcomes.push(await runCase(spec, evidence, built.get(spec.id)!));
  }

  for (const outcome of outcomes) {
    console.log((outcome.pass ? 'PASS ' : 'FAIL ') + outcome.case_id + ': '
      + outcome.checks.map((check) => (check.pass ? '+' : '-') + check.id).join(' '));
    for (const check of outcome.checks) {
      if (check.pass) continue;
      console.log('  ' + outcome.case_id + '/' + check.id + ': ' + check.detail);
    }
  }
  console.log('evidence: ' + evidence);

  const failing = outcomes.flatMap((outcome) => outcome.checks
    .filter((check) => !check.pass)
    .map((check) => outcome.case_id + '/' + check.id));
  if (failing.length > 0) {
    console.error('execute-branch-live: failing check(s): ' + failing.join(', '));
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
