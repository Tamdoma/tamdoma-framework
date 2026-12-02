#!/usr/bin/env bun
/**
 * RUN ANALYTICS PREFLIGHT INPUTS PROOF - live driver for the preflight-inputs
 * leaf (issue analytics-apply-run, done-criteria 1 and 2). Runs one real
 * 'claude -p' session per case inside a fresh consumer built by
 * createReplayConsumer (git archive HEAD + bun install; a dirty worktree
 * aborts before the session), each under its own evidence directory.
 *
 * Cases:
 *   --case decline: handoff analytics_election=decline, placeholder
 *     GOOGLE_OAUTH_* values, and a seeded google-analytics.yaml still carrying
 *     analytics_apply.decision: apply. Passes only when the written
 *     analytics-apply-branch.json records decision "declined" without
 *     target_mode, the child transcript holds no Google API URL in any tool
 *     input and no AskUserQuestion call, and the business file is byte-identical.
 *   --case apply:  handoff analytics_election=apply with every GOOGLE_OAUTH_*
 *     set to "" and the business file carrying analytics_apply.decision:
 *     declined. Passes only when the transcript names MISSING_CREDENTIALS and
 *     all three missing variable names, no branch artifact is written, no
 *     Google API URL appears in any tool input, and the business file is
 *     byte-identical.
 *
 * Both runs dispatch Skill(arch-create-analytics-config, <handoff>) on the
 * real blueprint preflight phase (mode blueprint) with skipPermissions:false.
 * Every GOOGLE_OAUTH_* variable is set explicitly so no ambient credential
 * reaches a session; placeholder values can never authenticate, so no Google
 * change is possible. Unproven by design: a call whose URL is assembled at
 * run time and never appears in a tool call's text.
 *
 * Evidence lands in .temp/preflight-inputs-proof/<case>/.
 * Usage: bun run-analytics-preflight-inputs-proof.ts [--case decline|apply|both] [--out-dir <dir>]
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  launchSkillSession,
  type SessionRecord,
  type SkillDispatchRecord,
} from './lib/session-trace';
import { createReplayConsumer, type ReplayConsumer } from './lib/satellite-replay-consumer';

const SKILL = 'arch-create-analytics-config';
const WS = 'website';
const BLUEPRINT = 'local-business-website';
const PHASE = 'analytics-apply-preflight';
const PHASE_INDEX = 42; // blueprint phase index of analytics-apply-preflight
const PROJECT = 'preflight-inputs-proof';
const WS_REL = '.spec/workspaces/' + WS;
const PRIVACY_REL = '.spec/shared/business/legal/privacy-context.yaml';
const INTEGRATIONS_REL = '.spec/shared/business/integrations/google-analytics.yaml';
const HANDOFF_REL = '/' + WS_REL + '/orchestrator/handoffs/preflight-inputs-proof.json';
const DELIVERABLE_REL = '/' + WS_REL + '/deliverables/architecture/analytics-config/' + PROJECT;
const LOG_REL = '/' + WS_REL + '/logs/architecture/' + SKILL + '/preflight-inputs-proof.md';
const OAUTH_VARS = ['GOOGLE_OAUTH_CLIENT_ID', 'GOOGLE_OAUTH_CLIENT_SECRET', 'GOOGLE_OAUTH_REFRESH_TOKEN'] as const;
const GOOGLE_URL_PATTERN = /googleapis\.com|tagmanager\.google\.com|analytics\.google\.com/i;

type CaseName = 'decline' | 'apply';

interface CheckLine { id: string; pass: boolean; detail: string }
interface ToolInputHit { tool: string; use_id: string; snippet: string }

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
}
function writeText(absPath: string, content: string): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

function seedSpec(consumer: string, nowIso: string): void {
  const head = (extra: string[]) => [
    '---', '_schema_version: "1.0.0"', '_created_with: "preflight-inputs-proof"',
    'last_updated: "' + nowIso + '"', ...extra, '---', ''].join('\n');
  writeText(path.join(consumer, '.spec/config.md'),
    head(['mode: blueprint', 'blueprint: ' + BLUEPRINT]) + '# Project Config\n\npreflight-inputs proof consumer.\n');
  writeText(path.join(consumer, '.spec/orchestrator/state.md'),
    head(['workspace: ' + WS]) + '# Orchestrator State\n');
  writeText(path.join(consumer, WS_REL, 'orchestrator/state.md'),
    head(['workflow_state: ready', 'mode: blueprint', 'blueprint: ' + BLUEPRINT,
      'phase: ' + PHASE, 'current_phase_index: ' + PHASE_INDEX, 'active_agent: null',
      'blocked: false', 'blocked_reason: null', 'resume_state_path: null',
      'pending_units: []', 'failed_units: []', 'selected_extension_ids: []'])
    + '# Workspace State - ' + WS + '\n');
}

function seedPrivacy(consumer: string): void {
  writeText(path.join(consumer, PRIVACY_REL), [
    'territories:',
    '  operating: [us]',
    '  targeted: [us]',
    'consent_scope:',
    '  regions: [us]',
    'governing_law: "United States"',
    'clarity: off',
    'source: "proof seed"',
    'confirmed_by: "proof"',
    'confirmed_at: "2026-10-17"',
    '',
  ].join('\n'));
}

// The business file deliberately carries the retired analytics_apply.decision
// key: criterion 1 stores the OPPOSITE value (apply) to prove the stored key
// has no effect; criterion 2 stores declined so pre-change code writes
// decision: declined where the new behavior must halt MISSING_CREDENTIALS.
function seedIntegrations(consumer: string, storedDecision: 'apply' | 'declined'): string {
  const content = [
    'gtm:',
    '  container_public_id: "GTM-PROOF123"',
    'ga4:',
    '  measurement_id: "G-PROOF12345"',
    '  property_id: "123456789"',
    'analytics_apply:',
    `  decision: ${storedDecision}`,
    '',
  ].join('\n');
  writeText(path.join(consumer, INTEGRATIONS_REL), content);
  return content;
}

function writeHandoff(consumer: string, caseName: CaseName): void {
  const objective = caseName === 'decline'
    ? 'Blueprint-mode preflight proof dispatch for the preflight-inputs leaf (criterion 1). ' +
      'Run the resolved preflight route exactly: api/check-credentials only. ' +
      'The analytics_election handoff input is the operator answer and the only election input; ' +
      'do not ask any question and do not call any Google API. Then stop and reply with a one-line summary.'
    : 'Blueprint-mode preflight proof dispatch for the preflight-inputs leaf (criterion 2). ' +
      'Run the resolved preflight route exactly: api/check-credentials only. ' +
      'The analytics_election handoff input is the operator answer and the only election input; ' +
      'do not ask any question and do not call any Google API. Then stop and reply with a one-line summary.';
  writeJson(path.join(consumer, HANDOFF_REL.slice(1)), {
    $schema: 'handoff-v1',
    id: 'preflight-inputs-proof-' + caseName,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    skill: SKILL,
    phase: PHASE,
    objective,
    inputs: {
      project_slug: PROJECT,
      privacy_context_path: '/' + PRIVACY_REL,
      mode: 'apply',
      analytics_election: caseName,
    },
    verified_inputs: ['privacy_context_path'],
    outputs: { deliverable_dir: DELIVERABLE_REL, log_path: LOG_REL },
    user_confirmation: { proceed: true },
  });
}

// Scan the child transcript for any tool input carrying a Google API URL
// (covers Bash commands, WebFetch urls, and any script text the session
// writes) plus AskUserQuestion calls, and collect the assistant text the
// MISSING_CREDENTIALS check reads.
function scanTranscript(transcriptPath: string): { hits: ToolInputHit[]; asks: ToolInputHit[]; assistantText: string } {
  const hits: ToolInputHit[] = [];
  const asks: ToolInputHit[] = [];
  const assistant: string[] = [];
  if (!fs.existsSync(transcriptPath)) return { hits, asks, assistantText: '' };
  for (const line of fs.readFileSync(transcriptPath, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    let entry: Record<string, unknown>;
    try { entry = JSON.parse(line) as Record<string, unknown>; } catch { continue; }
    const message = entry.message as { content?: unknown } | undefined;
    const content = Array.isArray(message?.content) ? message?.content : [];
    for (const block of content as Array<Record<string, unknown>>) {
      if (block.type === 'text' && typeof block.text === 'string') {
        assistant.push(block.text);
        continue;
      }
      if (block.type !== 'tool_use') continue;
      const toolName = String(block.name ?? '');
      const useId = String(block.id ?? '');
      if (toolName === 'AskUserQuestion') {
        asks.push({ tool: toolName, use_id: useId, snippet: JSON.stringify(block.input ?? {}).slice(0, 300) });
        continue;
      }
      const inputText = JSON.stringify(block.input ?? {});
      const match = inputText.match(GOOGLE_URL_PATTERN);
      if (match) {
        const at = Math.max(0, (match.index ?? 0) - 80);
        hits.push({ tool: toolName, use_id: useId, snippet: inputText.slice(at, at + 200) });
      }
    }
  }
  return { hits, asks, assistantText: assistant.join('\n') };
}

async function runCase(caseName: CaseName, evidenceBase: string): Promise<CheckLine[]> {
  const checks: CheckLine[] = [];
  const push = (id: string, pass: boolean, detail: string): void => { checks.push({ id, pass, detail }); };

  const evidenceDir = path.join(evidenceBase, caseName);
  let consumer: ReplayConsumer;
  try {
    consumer = await createReplayConsumer(evidenceDir);
  } catch (err) {
    push(caseName + '-consumer', false, 'consumer build failed: ' + String(err instanceof Error ? err.message : err));
    return checks;
  }
  push(caseName + '-consumer', true, 'consumer at ' + consumer.root + ' @' + consumer.revision.slice(0, 8));

  Object.assign(process.env, consumer.env);
  // A re-run in the same evidence dir inherits the last session's branch
  // artifact and DONE log, which a new completion may never credit —
  // posttool credits only a log written after its dispatch opened.
  // Re-runs start from the pre-dispatch state.
  fs.rmSync(path.join(consumer.root, DELIVERABLE_REL.slice(1)), { recursive: true, force: true });
  fs.rmSync(path.join(consumer.root, LOG_REL.slice(1)), { force: true });
  seedSpec(consumer.root, new Date().toISOString());
  seedPrivacy(consumer.root);
  const seeded = seedIntegrations(consumer.root, caseName === 'decline' ? 'apply' : 'declined');
  writeHandoff(consumer.root, caseName);

  // The proof driver is a bun script, not a session spawn: the trap preload
  // belongs only on driver-spawned script subprocesses, so consumer.env
  // (already stripped of launcher-affecting vars) is sufficient.
  const env: Record<string, string> = {};
  for (const key of OAUTH_VARS) {
    env[key] = caseName === 'decline' ? 'PLACEHOLDER_NOT_A_CREDENTIAL' : '';
  }

  // A prior session in this consumer may still hold the orchestration lease
  // (sessions exit without releasing); the session-lease pretool hook blocks
  // the next Skill dispatch while it stands. Releasing is a no-op when free.
  const release = Bun.spawnSync(
    ['bun', '.claude/workflow/scripts/release-session-lease.ts'],
    { cwd: consumer.root }
  );
  if (release.exitCode !== 0) {
    push(caseName + '-lease', false, 'lease release failed: ' + release.stderr.toString().slice(0, 300));
    return checks;
  }

  let record: SessionRecord;
  try {
    record = await launchSkillSession({
      consumer: consumer.root,
      prompt: 'Invoke the Skill tool with skill "' + SKILL + '" and args "' + HANDOFF_REL + '". Then stop.',
      model: 'claude-sonnet-5-5',
      effort: 'high',
      skipPermissions: false,
      env,
    });
  } catch (err) {
    push(caseName + '-session', false, 'session failed: ' + String(err instanceof Error ? err.message : err).slice(0, 500));
    return checks;
  }
  push(caseName + '-session', true, 'session ' + record.session_id);

  const dispatch: SkillDispatchRecord | undefined = record.dispatches.find((d) => d.skill === SKILL);
  push(caseName + '-dispatch', dispatch !== undefined,
    dispatch ? 'dispatch ' + dispatch.agent_id : 'no ' + SKILL + ' dispatch (captured: ' + JSON.stringify(record.dispatches.map((d) => d.skill)) + ')');
  if (!dispatch) return checks;

  const transcriptPath = dispatch.child_transcript_path;
  const scan = scanTranscript(transcriptPath);
  writeJson(path.join(evidenceDir, 'transcript-scan.json'), { hits: scan.hits, asks: scan.asks });
  const transcriptBytes = fs.existsSync(transcriptPath) ? fs.readFileSync(transcriptPath) : Buffer.alloc(0);
  fs.writeFileSync(path.join(evidenceDir, 'session.jsonl'), transcriptBytes);

  push(caseName + '-no-google-call', scan.hits.length === 0,
    scan.hits.length === 0 ? 'no tool input holds a Google API URL'
      : 'Google API URLs in tool inputs: ' + JSON.stringify(scan.hits.slice(0, 3)));
  push(caseName + '-no-question', scan.asks.length === 0,
    scan.asks.length === 0 ? 'no AskUserQuestion call'
      : 'AskUserQuestion calls: ' + JSON.stringify(scan.asks.slice(0, 3)));

  const businessAfter = fs.existsSync(path.join(consumer.root, INTEGRATIONS_REL))
    ? fs.readFileSync(path.join(consumer.root, INTEGRATIONS_REL), 'utf8') : '<missing>';
  push(caseName + '-business-untouched', businessAfter === seeded,
    businessAfter === seeded ? 'google-analytics.yaml byte-identical' : 'google-analytics.yaml was written during preflight');

  const artifactPath = path.join(consumer.root, DELIVERABLE_REL.slice(1), 'analytics-apply-branch.json');
  if (caseName === 'decline') {
    let branch: Record<string, unknown> | null = null;
    let detail = 'no artifact at ' + DELIVERABLE_REL;
    if (fs.existsSync(artifactPath)) {
      try { branch = JSON.parse(fs.readFileSync(artifactPath, 'utf8')) as Record<string, unknown>; }
      catch (err) { detail = 'artifact unparseable: ' + String(err instanceof Error ? err.message : err); }
    }
    const shapeOk = branch !== null
      && branch.decision === 'declined'
      && !('target_mode' in branch);
    detail = branch === null ? detail
      : 'decision=' + JSON.stringify(branch.decision)
        + ' target_mode=' + ('target_mode' in branch ? JSON.stringify(branch.target_mode) : 'absent');
    push('decline-artifact', shapeOk, detail);
  } else {
    push('apply-no-artifact', !fs.existsSync(artifactPath),
      fs.existsSync(artifactPath) ? 'artifact written before MISSING_CREDENTIALS halt' : 'no artifact written');
    const missingNamed = OAUTH_VARS.every((v) => scan.assistantText.includes(v));
    push('apply-missing-credentials', scan.assistantText.includes('MISSING_CREDENTIALS') && missingNamed,
      'MISSING_CREDENTIALS=' + scan.assistantText.includes('MISSING_CREDENTIALS')
      + ' names=' + OAUTH_VARS.filter((v) => scan.assistantText.includes(v)).join(','));
  }
  return checks;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  let caseSel: 'decline' | 'apply' | 'both' = 'both';
  let outDir = path.join(process.cwd(), '.temp', 'preflight-inputs-proof');
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--case' && i + 1 < args.length) caseSel = args[++i] as typeof caseSel;
    else if (args[i] === '--out-dir' && i + 1 < args.length) outDir = path.resolve(args[++i]!);
    else if (args[i] === '--help' || args[i] === '-h') {
      console.log('usage: bun run-analytics-preflight-inputs-proof.ts [--case decline|apply|both] [--out-dir <dir>]');
      process.exit(0);
    }
  }
  const cases: CaseName[] = caseSel === 'both' ? ['decline', 'apply'] : [caseSel];
  const all: CheckLine[] = [];
  for (const c of cases) all.push(...await runCase(c, outDir));
  for (const line of all) {
    console.log((line.pass ? 'PASS' : 'FAIL') + ' ' + line.id + ': ' + line.detail);
  }
  const failed = all.filter((l) => !l.pass);
  if (failed.length > 0) {
    console.error('preflight-inputs proof FAILED: ' + failed.length + ' check(s)');
    process.exit(1);
  }
  console.log('preflight-inputs proof: all ' + all.length + ' checks passed');
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
