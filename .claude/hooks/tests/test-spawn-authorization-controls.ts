#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { test as runTest, finish } from './harness/test-harness';
import {
  finalizeProvisionalSpawnAdmission,
  getAuthorizedHandoff,
  getProvisionalSpawnAdmission,
  issueIntentGate,
  readHookState,
  recordProvisionalSpawnAdmission,
  resetState,
  setCheckpointGate
} from '../infrastructure/hook-state';
import { parseProceedPrompt } from '../userprompt/userprompt-controls';
import { setTestSpecRoot } from '../infrastructure/paths';

const frameworkRoot = process.cwd();
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-spawn-controls-'));
fs.symlinkSync(path.join(frameworkRoot, '.claude'), path.join(root, '.claude'), 'junction');
process.env.CLAUDE_PROJECT_DIR = root;
setTestSpecRoot(path.join(root, '.spec'));
const userPromptScript = path.join(frameworkRoot, '.claude', 'hooks', 'userprompt', 'userprompt-controls.ts');
const pretoolScript = path.join(frameworkRoot, '.claude', 'hooks', 'pretool', 'pretool-agent.ts');
const posttoolScript = path.join(frameworkRoot, '.claude', 'hooks', 'posttool', 'posttool-agent.ts');
const pretoolWebScript = path.join(frameworkRoot, '.claude', 'hooks', 'pretool', 'pretool-web-surface.ts');
const handoffDirectory = path.join(root, '.spec', 'orchestrator', 'handoffs');

interface HookResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    try {
      resetState();
      fs.rmSync(handoffDirectory, { recursive: true, force: true });
      fn();
    } finally {
      resetState();
      fs.rmSync(handoffDirectory, { recursive: true, force: true });
    }
  });
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function runHook(script: string, input: Record<string, unknown>): HookResult {
  const result = spawnSync('bun', [script], {
    cwd: root,
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
    input: JSON.stringify(input),
    encoding: 'utf8'
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function runPrompt(prompt: string, sessionId?: unknown): HookResult {
  return runHook(userPromptScript, {
    prompt,
    ...(sessionId !== undefined ? { session_id: sessionId } : {})
  });
}

function writeDirectHandoff(id: string, skill: string = 'admin-project-init'): string {
  fs.mkdirSync(handoffDirectory, { recursive: true });
  const filePath = path.join(handoffDirectory, `${id}.json`);
  fs.writeFileSync(filePath, JSON.stringify({
    $schema: 'handoff-v1',
    id,
    skill,
    mode: 'direct',
    inputs: {},
    outputs: {
      log_path: `.spec/orchestrator/logs/${id}.md`,
      deliverable_dir: '.spec/orchestrator/deliverables/'
    }
  }), 'utf8');
  return `.spec/orchestrator/handoffs/${id}.json`;
}

function runPretool(handoffPath: string, sessionId: string): HookResult {
  return runHook(pretoolScript, {
    session_id: sessionId,
    tool_name: 'Agent',
    tool_input: {
      prompt: `Handoff: ${handoffPath}`,
      subagent_type: 'general-purpose'
    }
  });
}

function runPosttool(handoffPath: string, toolOutput: string): HookResult {
  return runHook(posttoolScript, {
    tool_name: 'Agent',
    tool_input: {
      prompt: `Handoff: ${handoffPath}`,
      subagent_type: 'general-purpose'
    },
    tool_output: toolOutput
  });
}

console.log('Spawn Authorization Control Tests');
console.log('=================================\n');

test('pure confirmation parser keeps aliases in token two only', () => {
  assert(parseProceedPrompt('proceed. Continue').kind === 'accepted', 'punctuated exact token');
  assert(parseProceedPrompt('proceeed').kind === 'accepted', 'insertion typo');
  assert(parseProceedPrompt('procede').kind === 'accepted', 'transposition typo');
  const tokenTwo = parseProceedPrompt('proceed (B7) now');
  assert(tokenTwo.kind === 'accepted' && tokenTwo.alias === 'B7', 'token-two alias');
  const tokenThree = parseProceedPrompt('proceed now B7');
  assert(tokenThree.kind === 'accepted' && tokenThree.alias === null, 'token-three alias ignored');
  assert(parseProceedPrompt('please proceed').kind === 'unrelated', 'prose prefix remains unrelated');
});

test('grant ON requires normalized session identity', () => {
  const missing = runPrompt('SPAWN GRANT: ON');
  assert(missing.status === 0, `missing-session status: ${missing.status}`);
  assert(missing.stdout.includes('no session identity'), `missing-session feedback: ${missing.stdout}`);
  assert(!readHookState(true).spawn_grant, 'missing session must not create grant');

  const blank = runPrompt('SPAWN GRANT: ON', '   ');
  assert(blank.status === 0, `blank-session status: ${blank.status}`);
  assert(blank.stdout.includes('session identity was malformed'), `blank-session feedback: ${blank.stdout}`);
  assert(!readHookState(true).spawn_grant, 'blank protocol session must not create grant');

  const nonString = runPrompt('SPAWN GRANT: ON', 7);
  assert(nonString.status === 0, `non-string-session status: ${nonString.status}`);
  assert(nonString.stdout.includes('session identity was malformed'), `non-string-session feedback: ${nonString.stdout}`);
  assert(!readHookState(true).spawn_grant, 'non-string protocol session must not create grant');
});

test('malformed session identity blocks enforcement PreTool readers', () => {
  const cases: Array<{ script: string; toolName: string; toolInput: Record<string, unknown>; sessionId: unknown }> = [
    { script: pretoolWebScript, toolName: 'WebFetch', toolInput: { url: 'https://example.com' }, sessionId: '   ' },
    {
      script: pretoolScript,
      toolName: 'Agent',
      toolInput: { prompt: 'Execute write-content', subagent_type: 'general-purpose' },
      sessionId: 7
    }
  ];
  for (const value of cases) {
    const result = runHook(value.script, {
      session_id: value.sessionId,
      tool_name: value.toolName,
      tool_input: value.toolInput
    });
    assert(result.status === 2, `${value.toolName} malformed session must block: ${result.stdout} ${result.stderr}`);
    assert(result.stderr.includes('[tamdoma][BLOCK][hook-input-invalid]'), `${value.toolName} rejection must be visible: ${result.stderr}`);
  }
});

test('grant is carried through PreToolUse and bound to the matching session', () => {
  const grant = runPrompt('SPAWN GRANT: ON', 'session-a');
  assert(grant.stdout.includes('SPAWN GRANT enabled'), `grant feedback: ${grant.stdout}`);
  const handoffPath = writeDirectHandoff('session-grant-handoff');

  const wrongSession = runPretool(handoffPath, 'session-b');
  assert(wrongSession.status === 2, `cross-session spawn should block: ${wrongSession.stdout} ${wrongSession.stderr}`);

  const matchingSession = runPretool(handoffPath, 'session-a');
  assert(matchingSession.status === 0, `matching-session spawn should pass: ${matchingSession.stdout} ${matchingSession.stderr}`);
  const record = getProvisionalSpawnAdmission('session-grant-handoff');
  assert(record?.source === 'session-grant', `grant provenance: ${JSON.stringify(record)}`);
  assert(record?.sessionId === 'session-a', `grant session provenance: ${JSON.stringify(record)}`);
});

test('grant OFF revokes regardless of the current session', () => {
  runPrompt('SPAWN GRANT: ON', 'session-a');
  const off = runPrompt('SPAWN GRANT: OFF', 'session-b');
  assert(off.stdout.includes('SPAWN GRANT disabled'), `revoke feedback: ${off.stdout}`);
  assert(!readHookState(true).spawn_grant, 'grant should be removed');
});

test('fuzzy first-token grammar accepts exact, insertion, transposition, and token-two aliases', () => {
  const exactGate = issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'exact' } });
  runPrompt('proceed. Continue the work');
  assert(Boolean(readHookState(true).intent_gates?.[exactGate.id].confirmedAt), 'exact first token should confirm');

  resetState();
  const insertionGate = issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'insertion' } });
  runPrompt('proceeed with the work');
  assert(Boolean(readHookState(true).intent_gates?.[insertionGate.id].confirmedAt), 'insertion typo should confirm');

  resetState();
  const transpositionGate = issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'transposition' } });
  runPrompt('procede now');
  assert(Boolean(readHookState(true).intent_gates?.[transpositionGate.id].confirmedAt), 'transposition typo should confirm');

  resetState();
  const aliasGate = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', batchId: 'batch-control', handoffId: 'alias' },
    consumeLimit: 2
  });
  runPrompt(`proceed, (${aliasGate.alias}) and continue`);
  assert(Boolean(readHookState(true).intent_gates?.[aliasGate.id].confirmedAt), 'token-two alias should confirm');
});

test('distance-two near misses get guidance only while a gate is pending', () => {
  const gate = issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'near-miss' } });
  const nearMiss = runPrompt('procexx continue');
  assert(nearMiss.stdout.includes('did not confirm the pending spawn'), `near-miss guidance: ${nearMiss.stdout}`);
  assert(!readHookState(true).intent_gates?.[gate.id].confirmedAt, 'near miss must not confirm');

  resetState();
  const unrelated = runPrompt('Please proceed with the work');
  assert(!unrelated.stdout.includes('did not confirm'), `unrelated prompt should remain untouched: ${unrelated.stdout}`);
});

test('bare PROCEED reports ambiguity when multiple alias-less gates are pending', () => {
  issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'ambiguous-a' } });
  issueIntentGate({ kind: 'spawn', scope: { skill: 'dev-build-astro', handoffId: 'ambiguous-b' } });
  const state = readHookState(true);
  delete state.pending_spawn_gate_id;
  const statePath = path.join(root, '.spec', 'orchestrator', '.hook-state.json');
  fs.writeFileSync(statePath, JSON.stringify(state), 'utf8');
  const result = runPrompt('PROCEED');
  assert(result.stdout.includes('multiple pending spawns'), `ambiguity feedback: ${result.stdout}`);
  assert(!result.stdout.includes('no pending spawn'), `ambiguity must not become no-gate success: ${result.stdout}`);
});

test('PostToolUse finalizes ordinary, empty, HALT, and failure-text outputs', () => {
  const outputs = [
    'DONE\nLog: /.spec/testing/logs/ordinary.md',
    '',
    'HALT: MISSING_INPUT: [input]\nLog: /.spec/testing/logs/halt.md',
    'status: failed\nLog: /.spec/testing/logs/failure.md'
  ];
  for (const [index, output] of outputs.entries()) {
    resetState();
    const id = `posttool-finalize-${index}`;
    const handoffPath = writeDirectHandoff(id, 'admin-project-status');
    const pretool = runPretool(handoffPath, 'session-finalize');
    assert(pretool.status === 0, `pretool ${index}: ${pretool.stdout} ${pretool.stderr}`);
    const provisional = getProvisionalSpawnAdmission(id);
    assert(Boolean(provisional), `provisional ${index}`);
    const posttool = runPosttool(handoffPath, output);
    assert(posttool.status === 0, `posttool ${index}: ${posttool.stdout} ${posttool.stderr}`);
    assert(!getProvisionalSpawnAdmission(id), `provisional cleared ${index}`);
    assert(getAuthorizedHandoff(id)?.authorizedAt === provisional?.admittedAt, `original admission time ${index}`);
  }
});

test('PostToolUse warns and leaves ledgers unchanged when provisional admission is missing', () => {
  const missingPath = writeDirectHandoff('posttool-missing', 'admin-project-status');
  const missing = runPosttool(missingPath, 'DONE');
  assert(missing.stdout.includes('spawn-finalization-missing-provisional'), `missing warning: ${missing.stdout}`);
  assert(!getAuthorizedHandoff('posttool-missing'), 'missing finalization must not synthesize finalized state');

  const admission = recordProvisionalSpawnAdmission({
    handoffId: 'posttool-finalized',
    source: 'utility-allowlist'
  });
  assert(admission.outcome === 'admitted', 'finalized seed admission');
  assert(finalizeProvisionalSpawnAdmission('posttool-finalized').outcome === 'finalized', 'finalized seed move');
  const finalizedPath = writeDirectHandoff('posttool-finalized', 'admin-project-status');
  const finalized = runPosttool(finalizedPath, 'DONE');
  assert(finalized.stdout.includes('spawn-finalization-missing-provisional'), `finalized warning: ${finalized.stdout}`);
  assert(!getProvisionalSpawnAdmission('posttool-finalized'), 'finalized warning must not recreate provisional state');
  assert(Boolean(getAuthorizedHandoff('posttool-finalized')), 'finalized warning must preserve finalized state');
});

test('checkpoint A/B/C/D controls remain outside the spawn confirmation grammar', () => {
  const expectations: Array<{ token: string; status: string | null }> = [
    { token: 'A', status: null },
    { token: 'B', status: 'reviewing' },
    { token: 'C', status: 'changes_requested' },
    { token: 'D', status: 'stopped' }
  ];
  for (const expectation of expectations) {
    resetState();
    setCheckpointGate({
      blueprint: 'website/local-business-website',
      phase: 'content-writing',
      phaseIndex: 1,
      skill: 'write-content'
    });
    const result = runPrompt(expectation.token, 'session-checkpoint');
    assert(result.stdout.includes('checkpoint'), `${expectation.token} should resolve checkpoint: ${result.stdout}`);
    const gate = readHookState(true).checkpoint_gate;
    assert((gate?.status || null) === expectation.status, `${expectation.token} status: ${gate?.status}`);
  }
});

test('authorization persistence failure blocks utility admission', () => {
  const stateTempPath = path.join(root, '.spec', 'orchestrator', '.hook-state.json.tmp');
  const handoffPath = writeDirectHandoff('persistence-failure', 'admin-project-status');
  fs.mkdirSync(stateTempPath, { recursive: true });
  try {
    const result = runPretool(handoffPath, 'session-persistence');
    assert(result.status === 2, `persistence failure must block: ${result.stdout} ${result.stderr}`);
    assert(result.stderr.includes('[tamdoma][ERROR][enforcement-rule-error]'), `rule failure should be visible: ${result.stderr}`);
    assert(!getAuthorizedHandoff('persistence-failure'), 'failed persistence must not expose finalized provenance');
    assert(!getProvisionalSpawnAdmission('persistence-failure'), 'failed persistence must not expose provisional provenance');
  } finally {
    fs.rmSync(stateTempPath, { recursive: true, force: true });
  }
});

test('normative docs do not require fresh confirmation for every spawn', () => {
  const forbiddenClaims: Array<{ file: string; phrase: string }> = [
    { file: 'handoff-schema.md', phrase: 'Must include `proceed: true` before invoke' },
    { file: 'input-resolution.md', phrase: '`user_confirmation.proceed: true` required after PROCEED confirmation' },
    { file: 'interaction-checkpoints.md', phrase: 'MANDATORY USER CONFIRMATION BEFORE spawning any skill' },
    { file: 'interaction-checkpoints.md', phrase: 'Still wait for explicit PROCEED-family authority before spawn' },
    { file: 'invoke-contract.md', phrase: 'Do not invoke without explicit user authority from the PROCEED family' },
    { file: 'mini-blueprint-plan.md', phrase: '- `user_confirmation.proceed: true`' }
  ];
  for (const claim of forbiddenClaims) {
    const document = fs.readFileSync(
      path.join(frameworkRoot, '.claude', 'workflow', 'orchestrator', claim.file),
      'utf8'
    );
    assert(!document.includes(claim.phrase), `${claim.file} retains universal claim: ${claim.phrase}`);
  }
});

fs.rmSync(root, { recursive: true, force: true });
finish();
