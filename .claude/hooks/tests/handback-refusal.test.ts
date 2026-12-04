import { afterAll, expect, test } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { convertForTest, ledgerConvertedEnv } from './harness/ledger-harness';
import { paginate } from '../../skills/_shared/scripts/context-pages';

/**
 * handback-refusal Test — the SubagentHandback PreToolUse gate (criterion 2),
 * plus the cross-exit counter sharing (criterion 4) and gate stdout hygiene
 * (criterion 5).
 *
 * Proofs for the stop-refusal leaf: a bound worker's SubagentHandback call is
 * denied while its declared log is absent or stale or one of its own
 * background shells is open, at most twice per dispatch across both exits.
 * Shell-liveness cases replay variants of the recorded p10 fork transcript:
 * its delivery check fails pre-fingerprint (dropping only the log
 * obligation), its shell completes by notice in the recording, and edited
 * variants close the shell by a failed notice and by a TaskStop result.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'handback-refusal-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const STATE_DIR = path.join(TEMP_ROOT, '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const EVIDENCE_PATH = path.join(STATE_DIR, 'effort-evidence.jsonl');
const FIXTURES = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures');

const SKILL = 'test-stop-worker';
const P10_SESSION = '032b954c-d99d-4317-aee3-d4bfdbeeb404';
const P10_WORKER = 'a9d813455d4e72a30';
const P10_SHELL = 'b8d6j46tp';

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', SKILL, 'SKILL.md'),
  '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture skill for handback refusal"\nmodel: claude-haiku-5-5\neffort: medium\ncontext: fork\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
);
fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'schemas'), { recursive: true });
fs.copyFileSync(
  path.join(SOURCE_ROOT, '.claude', 'schemas', 'operator-invariant.schema.yaml'),
  path.join(TEMP_ROOT, '.claude', 'schemas', 'operator-invariant.schema.yaml')
);
fs.mkdirSync(path.join(TEMP_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data'), { recursive: true });
fs.copyFileSync(
  path.join(SOURCE_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json'),
  path.join(TEMP_ROOT, '.claude', 'skills', 'dev-lens-connector', 'data', 'lens-connector-handoff.schema.json')
);
writeFile(
  path.join(TEMP_ROOT, '.spec', 'config.md'),
  fs.readFileSync(path.join(SOURCE_ROOT, '.claude', 'workflow', '.spec-template', 'config.md'), 'utf8')
);

const { resetRepoRootCache, setRepoRootOverride } = require('../../skills/_shared/libraries/repo-paths');
const { handleSubagentStop } = require('../posttool/subagentstop-skill') as typeof import('../posttool/subagentstop-skill');
const {
  invalidateCache,
  readHookState
} = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const {
  bindDispatchAgent,
  stampDispatchForked
} = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const { openDeclaredOutputAuthority } = require('../pretool/declared-output-window') as typeof import('../pretool/declared-output-window');
const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
const {
  leaseNow,
  withLeaseAdmission,
  withLeaseOwner
} = require('../infrastructure/session-lease') as typeof import('../infrastructure/session-lease');
const {
  normalizeRepoRelative,
  resetWorkspaceCache
} = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const {
  getSkillEffortPin,
  invalidateCache: invalidateSkillRegistryCache
} = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');

// The new pretool hook lands with the product code; until then every gate
// case must fail rather than silently skip.
let handleHandbackPretool: (raw: Record<string, unknown>) => string;
try {
  handleHandbackPretool = (require('../pretool/pretool-handback') as { handleHandbackPretool: (raw: Record<string, unknown>) => string }).handleHandbackPretool;
} catch {
  handleHandbackPretool = () => { throw new Error('pretool/pretool-handback.ts not implemented'); };
}

function clearStateArtifacts(): void {
  const leaseFilePath = path.join(STATE_DIR, 'session-lease.json');
  for (const filePath of [
    STATE_PATH, STATE_PATH + '.bak', STATE_PATH + '.tmp', STATE_PATH + '.lock',
    EVIDENCE_PATH, leaseFilePath, leaseFilePath + '.lock'
  ]) {
    fs.rmSync(filePath, { recursive: true, force: true });
  }
  fs.rmSync(path.join(STATE_DIR, 'agent-ledger'), { recursive: true, force: true });
  fs.mkdirSync(STATE_DIR, { recursive: true });
  invalidateCache();
  invalidateSkillRegistryCache();
  resetWorkspaceCache();
  if (ledgerConvertedEnv()) convertForTest();
}

async function inTempRoot(fn: () => Promise<void> | void): Promise<void> {
  setRepoRootOverride(TEMP_ROOT);
  try {
    clearStateArtifacts();
    await fn();
  } finally {
    resetRepoRootCache();
  }
}

function readState(): import('../infrastructure/hook-state-core').HookStateData {
  invalidateCache();
  return readHookState(true);
}

function getDispatches(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).skill_dispatches || {};
}

function pathsFor(label: string): { handoff: string; log: string } {
  return {
    handoff: '/.spec/orchestrator/handoffs/gate-' + label + '.json',
    log: '/.spec/testing/logs/' + SKILL + '/gate-' + label + '.md'
  };
}

function writeHandoff(handoffPath: string, logPath: string, id: string): void {
  writeFile(
    path.join(TEMP_ROOT, handoffPath.replace(/^\/+/, '')),
    JSON.stringify({
      $schema: 'handoff-v1',
      id: id,
      mode: 'direct',
      skill: SKILL,
      inputs: {},
      outputs: { log_path: logPath },
      user_confirmation: { proceed: true }
    }, null, 2) + '\n'
  );
}

function writeSuccessLog(logPath: string): void {
  writeFile(
    path.join(TEMP_ROOT, logPath.replace(/^\/+/, '')),
    '---\nskill: ' + SKILL + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n'
  );
}

function removeLog(logPath: string): void {
  fs.rmSync(path.join(TEMP_ROOT, logPath.replace(/^\/+/, '')), { force: true });
}

async function seedAdmission(invokedSkill: string, handoffPath: string, sessionId: string, toolUseId?: string): Promise<void> {
  const parsed = parseHandoffFile(handoffPath);
  if (parsed === null) throw new Error('seedAdmission: unparseable handoff ' + handoffPath);
  const admission = await withLeaseAdmission(sessionId, leaseNow(), async () => {
    openDeclaredOutputAuthority(handoffPath, parsed.handoff, { sessionId, toolUseId, skillName: invokedSkill });
    return { decision: 'allow' } as const;
  });
  if (admission.status !== 'owner') throw new Error('seedAdmission lease refused: ' + admission.reason);
}

async function seedForkedBinding(handoffPath: string, invokedSkill: string, sessionId: string, toolUseId: string | undefined, agentId: string): Promise<void> {
  const windowKey = normalizeRepoRelative(handoffPath);
  const receipt = withLeaseOwner(sessionId, leaseNow(), null, () => bindDispatchAgent(windowKey, {
    agent_id: agentId,
    session_id: sessionId,
    skill: invokedSkill,
    tool_use_id: toolUseId,
    expected_pin: getSkillEffortPin(invokedSkill) ?? undefined
  }));
  if (receipt.status !== 'owner') throw new Error('seedForkedBinding lease refused: ' + receipt.reason);
  const bound = receipt.value;
  if (bound.status !== 'bound') throw new Error('seedForkedBinding rejected: ' + bound.reason);
  stampDispatchForked(windowKey, true);
}

// A bound run in the recorded p10 session: the worker is bound by agent id,
// so the transcript's missing ## Handoff sections cost nothing.
async function seedBoundRun(label: string, agentId: string = P10_WORKER, sessionId: string = P10_SESSION): Promise<{ handoff: string; log: string; sessionId: string; agentId: string }> {
  const { handoff, log } = pathsFor(label);
  writeHandoff(handoff, log, 'gate-' + label);
  removeLog(log);
  await seedAdmission(SKILL, handoff, sessionId, 'tu-gate-' + label);
  await seedForkedBinding(handoff, SKILL, sessionId, 'tu-gate-' + label, agentId);
  return { handoff, log, sessionId, agentId };
}

function readP10Entries(): Array<Record<string, any>> {
  return fs.readFileSync(path.join(FIXTURES, 'fork-terminal-stop', 'transcript-p10-fork.jsonl'), 'utf8')
    .split('\n').filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, any>);
}

function isCompletionNotice(entry: Record<string, any>): boolean {
  const content = entry.message?.content;
  return typeof content === 'string' && content.includes('<task-notification>') && content.includes('<status>completed</status>');
}

// Writes one labelled p10 transcript variant into the session's subagents
// layout, exactly where deriveAgentTranscriptPath looks for it.
function writeP10Variant(sessionId: string, agentId: string, mutate: (entries: Array<Record<string, any>>) => Array<Record<string, any>>): string {
  const entries = mutate(readP10Entries());
  const transcriptPath = path.join(TEMP_ROOT, '.temp', 'gate-transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
  fs.mkdirSync(path.dirname(transcriptPath), { recursive: true });
  fs.writeFileSync(transcriptPath, entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n', 'utf8');
  return transcriptPath;
}

function skillForkPrompt(logPath: string): string {
  const handoff = {
    $schema: 'handoff-v1', id: 'prompt-handoff', mode: 'direct', skill: SKILL, inputs: {},
    outputs: { log_path: logPath }
  };
  const text = [
    'Base directory for this skill: ' + TEMP_ROOT + '/.claude/skills/' + SKILL,
    '',
    '# ' + SKILL + ' (forked)',
    '',
    '## Handoff',
    '',
    '```json',
    '```',
    '',
    '## Handoff',
    '',
    JSON.stringify(handoff, null, 2),
    '',
    '## Instructions',
    '',
    'Do the work, write the log, end your turn.'
  ].join('\n');
  const result = paginate(text);
  if (result.status !== 'ok') {
    throw new Error('skillForkPrompt: paginate failed');
  }
  return result.pages.join('\n');
}

// A delivery-passing transcript (valid fingerprints) with no shells and no
// handback signal: the log obligation applies, and a stop judged on it is
// not-offered terminal. Cases needing the handback call append it themselves.
function writeDeliveryPassingTranscript(sessionId: string, agentId: string, logPath: string): string {
  const transcriptPath = path.join(TEMP_ROOT, '.temp', 'gate-transcripts', sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
  const lines = [
    { type: 'user', isSidechain: true, agentId, sessionId, message: { role: 'user', content: skillForkPrompt(logPath) } }
  ];
  fs.mkdirSync(path.dirname(transcriptPath), { recursive: true });
  fs.writeFileSync(transcriptPath, lines.map((line) => JSON.stringify(line)).join('\n') + '\n', 'utf8');
  return transcriptPath;
}

function gatePayload(run: { sessionId: string; agentId: string }, message: string = 'DONE'): Record<string, unknown> {
  return {
    session_id: run.sessionId,
    agent_id: run.agentId,
    agent_type: 'general-purpose',
    permission_mode: 'auto',
    hook_event_name: 'PreToolUse',
    tool_name: 'SubagentHandback',
    tool_input: { message },
    tool_use_id: 'toolu_gate_handback',
    transcript_path: path.join(TEMP_ROOT, '.temp', 'gate-transcripts', run.sessionId + '.jsonl')
  };
}

// Captures everything the hook writes to stdout inside the callback: the
// denial JSON is written with process.stdout.write (the hook carries no
// console.log at all), so that is the patched surface.
function captureStdout<T>(fn: () => T): { result: T; out: string[] } {
  const lines: string[] = [];
  const originalWrite = process.stdout.write.bind(process.stdout);
  process.stdout.write = ((chunk: unknown, ...rest: unknown[]) => {
    lines.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;
  try {
    return { result: fn(), out: lines };
  } finally {
    process.stdout.write = originalWrite;
  }
}

console.log('Handback Refusal Tests');
console.log('==================================================\n');

// ---------------------------------------------------------------------------
// Criterion 2 — the SubagentHandback gate, shell liveness on the p10 recording
// ---------------------------------------------------------------------------

test('c2: the recorded p10 call passes with no output — delivery failed and its shell completed', async () => {
  await inTempRoot(async () => {
    const run = await seedBoundRun('p10-pass');
    writeP10Variant(run.sessionId, run.agentId, (entries) => entries);
    const { result: outcome, out } = captureStdout(() => handleHandbackPretool(gatePayload(run)));
    expect(outcome, 'shell closed, log obligation dropped: the call passes').toBe('allowed');
    expect(out, 'passing prints nothing').toEqual([]);
  });
}, { timeout: 30000 });

test('c2: with the completion notice removed the same call is denied for the open shell only', async () => {
  await inTempRoot(async () => {
    const run = await seedBoundRun('p10-open');
    writeP10Variant(run.sessionId, run.agentId, (entries) => entries.filter((entry) => !isCompletionNotice(entry)));
    const { result: outcome, out } = captureStdout(() => handleHandbackPretool(gatePayload(run)));
    expect(outcome, 'the open shell denies the handback').toBe('denied');
    expect(out.length, 'exactly one stdout line').toBe(1);
    const printed = JSON.parse(out[0] ?? 'null') as { hookSpecificOutput?: { permissionDecision?: string; permissionDecisionReason?: string } } | null;
    expect(printed?.hookSpecificOutput?.permissionDecision).toBe('deny');
    const reason = printed?.hookSpecificOutput?.permissionDecisionReason ?? '';
    expect(reason, 'the denial names the open shell').toContain(P10_SHELL);
    expect(reason, 'the denial names the TaskStop instruction').toContain('TaskStop ' + P10_SHELL);
    expect(reason, 'delivery failed: the log obligation is dropped').not.toContain('gate-p10-open.md');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.exit_refusals, 'the refusal counted on the dispatch').toBe(1);
  });
}, { timeout: 30000 });

for (const status of ['failed', 'killed', 'stopped']) {
  test('c2: a ' + status + ' notice closes the shell the same way', async () => {
    await inTempRoot(async () => {
      const run = await seedBoundRun('p10-' + status);
      writeP10Variant(run.sessionId, run.agentId, (entries) => entries.map((entry) => {
        if (!isCompletionNotice(entry)) return entry;
        return {
          ...entry,
          message: { ...entry.message, content: (entry.message.content as string).replace('<status>completed</status>', '<status>' + status + '</status>') }
        };
      }));
      const { result: outcome, out } = captureStdout(() => handleHandbackPretool(gatePayload(run)));
      expect(outcome, 'a ' + status + ' notice closes the shell').toBe('allowed');
      expect(out, 'passing prints nothing').toEqual([]);
    });
  }, { timeout: 30000 });
}

test('c2: a TaskStop result for the task id closes the shell', async () => {
  await inTempRoot(async () => {
    const run = await seedBoundRun('p10-taskstop');
    writeP10Variant(run.sessionId, run.agentId, (entries) => {
      const kept = entries.filter((entry) => !isCompletionNotice(entry));
      // Insert the TaskStop exchange before the handback call (the last two
      // entries are the handback tool_use and its result).
      const handbackIndex = kept.findIndex((entry) =>
        entry.type === 'assistant'
        && JSON.stringify(entry).includes('SubagentHandback'));
      const call = {
        type: 'assistant', agentId: run.agentId, sessionId: run.sessionId, version: '2.1.302', effort: 'medium',
        message: {
          role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'tool_use',
          content: [{ type: 'tool_use', id: 'toolu_taskstop_call', name: 'TaskStop', input: { task_id: P10_SHELL } }]
        }
      };
      const result = {
        type: 'user', agentId: run.agentId, sessionId: run.sessionId,
        toolUseResult: { message: 'Successfully stopped task: ' + P10_SHELL + ' (sleep 12 && echo BG-DONE)', task_id: P10_SHELL, task_type: 'local_bash', command: 'sleep 12 && echo BG-DONE' },
        message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_taskstop_call', content: [{ type: 'text', text: '{"message":"Successfully stopped task: ' + P10_SHELL + '","task_id":"' + P10_SHELL + '","task_type":"local_bash"}' }] }] }
      };
      const at = handbackIndex === -1 ? kept.length : handbackIndex;
      return [...kept.slice(0, at), call, result, ...kept.slice(at)];
    });
    const { result: outcome, out } = captureStdout(() => handleHandbackPretool(gatePayload(run)));
    expect(outcome, 'the TaskStop result closes the shell').toBe('allowed');
    expect(out, 'passing prints nothing').toEqual([]);
  });
}, { timeout: 30000 });

test('c2: a delivery-passing worker with a missing log is denied naming the log path', async () => {
  await inTempRoot(async () => {
    const agentId = 'agent-gate-log';
    const run = await seedBoundRun('logdeny', agentId);
    writeDeliveryPassingTranscript(run.sessionId, agentId, run.log);
    const { result: outcome, out } = captureStdout(() => handleHandbackPretool(gatePayload(run)));
    expect(outcome, 'the missing log denies the handback').toBe('denied');
    const printed = JSON.parse(out[0] ?? 'null') as { hookSpecificOutput?: { permissionDecisionReason?: string } } | null;
    expect(printed?.hookSpecificOutput?.permissionDecisionReason ?? '', 'the denial names the log path').toContain('gate-logdeny.md');
  });
}, { timeout: 30000 });

test('c2: a fresh log or a fresh reply Log: line passes with no output', async () => {
  await inTempRoot(async () => {
    const agentId = 'agent-gate-fresh';
    const run = await seedBoundRun('logfresh', agentId);
    writeDeliveryPassingTranscript(run.sessionId, agentId, run.log);
    writeSuccessLog(run.log);
    const { result: outcome, out } = captureStdout(() => handleHandbackPretool(gatePayload(run)));
    expect(outcome, 'log fresh at the declared path: passes').toBe('allowed');
    expect(out, 'passing prints nothing').toEqual([]);

    // The reply-line resolution: the declared path removed but the reply's
    // Log: line names a fresh file.
    removeLog(run.log);
    const altLog = '/.spec/testing/logs/' + SKILL + '/gate-logfresh-alt.md';
    writeSuccessLog(altLog);
    const second = captureStdout(() => handleHandbackPretool(gatePayload(run, 'DONE\nLog: ' + altLog + '\nCoverage complete')));
    expect(second.result, 'the reply Log: line resolves first').toBe('allowed');
  });
}, { timeout: 30000 });

test('c2: a stale reply-selected log is denied naming that file even when the declared path is fresh; refreshing it passes silently', async () => {
  await inTempRoot(async () => {
    const agentId = 'agent-gate-stalereply';
    const run = await seedBoundRun('stalereply', agentId);
    writeDeliveryPassingTranscript(run.sessionId, agentId, run.log);
    writeSuccessLog(run.log);
    const altLog = '/.spec/testing/logs/' + SKILL + '/gate-stalereply-alt.md';
    writeSuccessLog(altLog);
    const altFile = path.join(TEMP_ROOT, altLog.replace(/^\/+/, ''));
    const ancient = new Date(Date.now() - 3600000);
    fs.utimesSync(altFile, ancient, ancient);

    const reply = 'DONE\nLog: ' + altLog + '\nCoverage complete';
    const { result: outcome, out } = captureStdout(() => handleHandbackPretool(gatePayload(run, reply)));
    expect(outcome, 'the stale selected log denies the handback').toBe('denied');
    const printed = JSON.parse(out[0] ?? 'null') as { hookSpecificOutput?: { permissionDecisionReason?: string } } | null;
    const reason = printed?.hookSpecificOutput?.permissionDecisionReason ?? '';
    expect(reason, 'the denial names the stale selected file').toContain('gate-stalereply-alt.md');
    expect(reason, 'never the fresh declared file').not.toContain('gate-stalereply.md');

    writeSuccessLog(altLog);
    const second = captureStdout(() => handleHandbackPretool(gatePayload(run, reply)));
    expect(second.result, 'refreshing the named file passes silently').toBe('allowed');
    expect(second.out, 'passing prints nothing').toEqual([]);
  });
}, { timeout: 30000 });

test('c2: two open shells are both named in one denial', async () => {
  await inTempRoot(async () => {
    const run = await seedBoundRun('twoshells');
    writeP10Variant(run.sessionId, run.agentId, (entries) => {
      const kept = entries.filter((entry) => !isCompletionNotice(entry));
      // A second shell launched after the first, never closed: clone the
      // launch pair with fresh ids.
      const launchIndex = kept.findIndex((entry) => entry.type === 'assistant' && JSON.stringify(entry).includes('sleep 12'));
      const launch = kept[launchIndex];
      const resultEntry = kept[launchIndex + 1];
      const call2 = JSON.parse(JSON.stringify(launch).replace(/vyeTXic6/g, 'zzSecond01').replace(/sleep 12/g, 'sleep 99'));
      const result2 = JSON.parse(JSON.stringify(resultEntry)
        .replace(/vyeTXic6/g, 'zzSecond01')
        .replace(new RegExp(P10_SHELL, 'g'), 'zzshelltwo'));
      return [...kept.slice(0, launchIndex + 2), call2, result2, ...kept.slice(launchIndex + 2)];
    });
    const { result: outcome, out } = captureStdout(() => handleHandbackPretool(gatePayload(run)));
    expect(outcome).toBe('denied');
    const printed = JSON.parse(out[0] ?? 'null') as { hookSpecificOutput?: { permissionDecisionReason?: string } } | null;
    const reason = printed?.hookSpecificOutput?.permissionDecisionReason ?? '';
    expect(reason, 'the first shell is named').toContain('TaskStop ' + P10_SHELL);
    expect(reason, 'the second shell is named').toContain('TaskStop zzshelltwo');
  });
}, { timeout: 30000 });

test('c2: a handback with no binding passes as today', async () => {
  await inTempRoot(async () => {
    const agentId = 'agent-nobinding';
    const outcome = handleHandbackPretool(gatePayload({ sessionId: 'sess-nothing', agentId }));
    expect(outcome, 'no dispatch anywhere: silent pass').toBe('allowed');
  });
}, { timeout: 30000 });

// ---------------------------------------------------------------------------
// Criterion 4 — the cap is shared across both exits
// ---------------------------------------------------------------------------

test('c4: one stop refusal plus one gate denial cap the dispatch; the next gate call passes silently', async () => {
  await inTempRoot(async () => {
    const agentId = 'agent-crossext';
    const run = await seedBoundRun('crossext', agentId);
    const transcriptPath = writeDeliveryPassingTranscript(run.sessionId, agentId, run.log);

    // Exit one: the plain-reply stop refuses first. The transcript carries
    // no handback call yet — a recorded one would make the stop verdict
    // suspended, never terminal, so the refusal order is fixed: stop first.
    const stopOutcome = await handleSubagentStop({
      session_id: run.sessionId,
      agent_id: agentId,
      agent_type: 'general-purpose',
      permission_mode: 'auto',
      hook_event_name: 'SubagentStop',
      stop_hook_active: false,
      agent_transcript_path: transcriptPath,
      last_assistant_message: 'DONE',
      background_tasks: []
    }, 100);
    expect(stopOutcome as string, 'the stop refusal counts first').toBe('refused');

    // Exit two: the worker complies with the block by attempting a handback
    // (the transcript gains the call) with the log still missing — the gate
    // denies, reaching the cap on the same counter.
    fs.appendFileSync(transcriptPath, JSON.stringify({
      type: 'assistant', agentId, sessionId: run.sessionId, version: '2.1.302', effort: 'medium',
      message: {
        role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'tool_use',
        content: [{ type: 'tool_use', id: 'toolu_gate_handback', name: 'SubagentHandback', input: { message: 'DONE' } }]
      }
    }) + '\n');
    expect(handleHandbackPretool(gatePayload(run)), 'the gate denial shares the counter').toBe('denied');
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.exit_refusals, 'both exits counted on the one counter').toBe(2);

    // The cap reached: the next gate call with the log still missing passes
    // silently — today's path.
    const { result: outcome, out } = captureStdout(() => handleHandbackPretool(gatePayload(run)));
    expect(outcome, 'capped: the gate falls open').toBe('allowed');
    expect(out, 'the capped pass prints nothing').toEqual([]);
    expect(getDispatches()[normalizeRepoRelative(run.handoff)]?.exit_refusals, 'the counter never exceeds two').toBe(2);
  });
}, { timeout: 30000 });

// ---------------------------------------------------------------------------
// Criterion 5 — the spawned hook's stdout
// ---------------------------------------------------------------------------

test('c5: the spawned gate hook prints exactly the denial JSON on a refusal and nothing on a pass', async () => {
  await inTempRoot(async () => {
    const run = await seedBoundRun('spawned');
    writeP10Variant(run.sessionId, run.agentId, (entries) => entries.filter((entry) => !isCompletionNotice(entry)));
    const hookPath = path.join(SOURCE_ROOT, '.claude', 'hooks', 'pretool', 'pretool-handback.ts');

    const denied = spawnSync('bun', [hookPath], {
      cwd: TEMP_ROOT,
      input: JSON.stringify(gatePayload(run)),
      encoding: 'utf8',
      timeout: 20000,
      env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
    });
    expect(denied.status, 'denial exits 0: ' + denied.stderr).toBe(0);
    const lines = denied.stdout.split('\n').filter((line: string) => line.trim() !== '');
    expect(lines.length, 'stdout carries exactly one line: ' + denied.stdout).toBe(1);
    const printed = JSON.parse(lines[0] ?? 'null') as { hookSpecificOutput?: { hookEventName?: string; permissionDecision?: string } } | null;
    expect(printed?.hookSpecificOutput?.hookEventName).toBe('PreToolUse');
    expect(printed?.hookSpecificOutput?.permissionDecision).toBe('deny');

    writeSuccessLog(run.log);
    writeP10Variant(run.sessionId, run.agentId, (entries) => entries);
    const passed = spawnSync('bun', [hookPath], {
      cwd: TEMP_ROOT,
      input: JSON.stringify(gatePayload(run)),
      encoding: 'utf8',
      timeout: 20000,
      env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
    });
    expect(passed.status, 'pass exits 0: ' + passed.stderr).toBe(0);
    expect(passed.stdout, 'a passing call prints nothing').toBe('');
  });
}, { timeout: 30000 });

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
