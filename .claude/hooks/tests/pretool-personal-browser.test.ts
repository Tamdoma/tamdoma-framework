
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { test, expect } from 'bun:test';

/**
 * Runs the real personal-browser PreToolUse handler as a subprocess with a
 * hand-written hook payload on stdin, asserting the decision JSON and exit
 * status (design: criteria 1-2 proof shape). No live model call: charting
 * proofs p1, p1b and p1c already observed the harness side.
 */

const handlerPath = path.join(__dirname, '..', 'pretool', 'pretool-personal-browser.ts');

const TOOL_NAME = 'mcp__claude-in-chrome__tabs_context_mcp';
const AGENT_ID = 'a975de8431d07119c';

interface HookDecision {
  hookSpecificOutput?: {
    hookEventName?: string;
    permissionDecision?: string;
    permissionDecisionReason?: string;
  };
}

function preToolUsePayload(extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: TOOL_NAME,
    tool_input: {},
    session_id: 'pretool-personal-browser-test',
    ...extra,
  });
}

function runHandler(stdin: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [handlerPath], {
    input: stdin,
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: process.cwd() },
  });
}

function assertTerminated(result: SpawnSyncReturns<string>, label: string): void {
  expect(result.error === undefined, `${label} should terminate: ${result.error?.message}`).toBe(true);
  expect(result.signal === null, `${label} should exit normally; signal=${result.signal}`).toBe(true);
}

function decisionFrom(result: SpawnSyncReturns<string>, label: string): HookDecision {
  const stdout = result.stdout.trim();
  expect(stdout !== '', `${label} should print a decision JSON`).toBe(true);
  return JSON.parse(stdout) as HookDecision;
}

console.log('\nPersonal Browser PreToolUse Handler Tests');
console.log('='.repeat(50));

test('a personal-browser call carrying agent_id is denied as a named tool error', () => {
  const result = runHandler(preToolUsePayload({ agent_id: AGENT_ID, agent_type: 'general-purpose' }));
  assertTerminated(result, 'agent_id deny');
  expect(result.status, 'deny exits 0 with a decision').toBe(0);
  const decision = decisionFrom(result, 'agent_id deny');
  const output = decision.hookSpecificOutput;
  expect(output !== undefined, 'decision carries hookSpecificOutput').toBe(true);
  expect(output!.hookEventName).toBe('PreToolUse');
  expect(output!.permissionDecision).toBe('deny');
  const reason = output!.permissionDecisionReason ?? '';
  expect(reason.includes('personal-browser-forbidden'), `reason names the rule: ${reason}`).toBe(true);
  expect(reason.includes(TOOL_NAME), `reason names the tool: ${reason}`).toBe(true);
  expect(reason.includes(AGENT_ID), `reason names the caller agent_id: ${reason}`).toBe(true);
  expect(reason.includes('connectors/browser-automation'), `reason names the replacement: ${reason}`).toBe(true);
});

test('the same tool call without agent_id gets no decision and exit 0', () => {
  for (const [label, extra] of [
    ['agent_id absent', {}],
    ['agent_id empty string', { agent_id: '' }],
  ] as const) {
    const result = runHandler(preToolUsePayload(extra));
    assertTerminated(result, label);
    expect(result.status, label).toBe(0);
    expect(result.stdout.trim() === '', `${label}: no decision output; got ${result.stdout}`).toBe(true);
  }
});

// Criterion 2 permits either blocking shape: a non-zero exit (onFailure
// "block" then stops the call) or an emitted deny decision. Whatever the
// shape, the error must name what was wrong.
function assertNeverAllows(result: SpawnSyncReturns<string>, label: string, errorToken: RegExp): void {
  assertTerminated(result, label);
  if (result.status === 0) {
    const decision = decisionFrom(result, label);
    const output = decision.hookSpecificOutput;
    expect(output?.permissionDecision === 'deny', `${label}: exit 0 without a deny decision`).toBe(true);
    const reason = output?.permissionDecisionReason ?? '';
    expect(errorToken.test(reason), `${label}: deny reason names the fault: ${reason}`).toBe(true);
    return;
  }
  expect(result.stdout.trim() === '', `${label}: non-zero exit prints no allow-shaped output`).toBe(true);
  expect(errorToken.test(result.stderr), `${label}: error names the fault: ${result.stderr}`).toBe(true);
}

test('payload that does not parse never yields an allow', () => {
  const result = runHandler('this is not json');
  assertNeverAllows(result, 'unparseable stdin', /json|parse/i);
});

test('payload lacking tool_name never yields an allow', () => {
  const payload = JSON.stringify({ hook_event_name: 'PreToolUse', tool_input: {} });
  const result = runHandler(payload);
  assertNeverAllows(result, 'missing tool_name', /tool_name/);
});

test('payload lacking tool_input never yields an allow', () => {
  const payload = JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: TOOL_NAME });
  const result = runHandler(payload);
  assertNeverAllows(result, 'missing tool_input', /tool_input/);
});

test('a payload naming an event other than PreToolUse never yields an allow', () => {
  const payload = JSON.stringify({
    hook_event_name: 'PostToolUse',
    tool_name: TOOL_NAME,
    tool_input: {},
    agent_id: AGENT_ID,
  });
  const result = runHandler(payload);
  assertNeverAllows(result, 'wrong event', /PreToolUse/);
});

// competition-read-skill criterion 1: the arch-competition-reader agent is the
// one subagent type that passes; every other caller stays denied.
const READER = 'arch-competition-reader';
const RECORDED_BROWSER_INPUT = path.join(
  __dirname, 'fixtures', 'ia-spine', 'reads', 'buffalo', 'session', 'captures', 'pretool-browser.json'
);

function assertPasses(result: SpawnSyncReturns<string>, label: string): void {
  assertTerminated(result, label);
  expect(result.status, `${label}: ${result.stderr}`).toBe(0);
  expect(result.stdout.trim() === '', `${label}: no decision output; got ${result.stdout}`).toBe(true);
}

function assertDenied(result: SpawnSyncReturns<string>, label: string): void {
  assertTerminated(result, label);
  expect(result.status, label).toBe(0);
  expect(decisionFrom(result, label).hookSpecificOutput?.permissionDecision, label).toBe('deny');
}

function otherCallers(payload: Record<string, unknown>): [string, Record<string, unknown>][] {
  const { agent_type: _dropped, ...noType } = payload;
  return [
    ['general-purpose', { ...payload, agent_type: 'general-purpose' }],
    ['arch-create-ia', { ...payload, agent_type: 'arch-create-ia' }],
    ['no agent_type', noType],
  ];
}

test('an arch-competition-reader subagent payload passes with no decision (criterion 1)', () => {
  const payload = JSON.parse(preToolUsePayload({ agent_id: AGENT_ID, agent_type: READER })) as Record<string, unknown>;
  assertPasses(runHandler(JSON.stringify(payload)), READER);
  for (const [label, other] of otherCallers(payload)) assertDenied(runHandler(JSON.stringify(other)), label);
});

test('a recorded arch-competition-reader claude-in-chrome call passes; the same input as general-purpose, another agent type or no agent type is denied (criterion 1)', () => {
  const recorded = JSON.parse(fs.readFileSync(RECORDED_BROWSER_INPUT, 'utf8')) as Record<string, unknown>;
  expect(recorded.hook_event_name).toBe('PreToolUse');
  expect(String(recorded.tool_name).startsWith('mcp__claude-in-chrome__'), String(recorded.tool_name)).toBe(true);
  expect(typeof recorded.agent_id === 'string' && recorded.agent_id !== '', 'recorded input is a subagent call').toBe(true);
  expect(recorded.agent_type).toBe(READER);
  assertPasses(runHandler(JSON.stringify(recorded)), 'recorded reader call');
  for (const [label, other] of otherCallers(recorded)) assertDenied(runHandler(JSON.stringify(other)), `recorded as ${label}`);
});
