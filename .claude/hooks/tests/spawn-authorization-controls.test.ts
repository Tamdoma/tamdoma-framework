
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, test as runTest, expect } from 'bun:test';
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
  expect(parseProceedPrompt('proceed. Continue').kind === 'accepted', 'punctuated exact token').toBe(true);
  expect(parseProceedPrompt('proceeed').kind === 'accepted', 'insertion typo').toBe(true);
  expect(parseProceedPrompt('procede').kind === 'accepted', 'transposition typo').toBe(true);
  const tokenTwo = parseProceedPrompt('proceed (B7) now');
  expect(tokenTwo.kind === 'accepted' && tokenTwo.alias === 'B7', 'token-two alias').toBe(true);
  const tokenThree = parseProceedPrompt('proceed now B7');
  expect(tokenThree.kind === 'accepted' && tokenThree.alias === null, 'token-three alias ignored').toBe(true);
  expect(parseProceedPrompt('please proceed').kind === 'unrelated', 'prose prefix remains unrelated').toBe(true);
});

test('grant ON requires normalized session identity', () => {
  const missing = runPrompt('SPAWN GRANT: ON');
  expect(missing.status === 0, `missing-session status: ${missing.status}`).toBe(true);
  expect(missing.stdout.includes('no session identity'), `missing-session feedback: ${missing.stdout}`).toBe(true);
  expect(!readHookState(true).spawn_grant, 'missing session must not create grant').toBe(true);

  const blank = runPrompt('SPAWN GRANT: ON', '   ');
  expect(blank.status === 0, `blank-session status: ${blank.status}`).toBe(true);
  expect(blank.stdout.includes('session identity was malformed'), `blank-session feedback: ${blank.stdout}`).toBe(true);
  expect(!readHookState(true).spawn_grant, 'blank protocol session must not create grant').toBe(true);

  const nonString = runPrompt('SPAWN GRANT: ON', 7);
  expect(nonString.status === 0, `non-string-session status: ${nonString.status}`).toBe(true);
  expect(nonString.stdout.includes('session identity was malformed'), `non-string-session feedback: ${nonString.stdout}`).toBe(true);
  expect(!readHookState(true).spawn_grant, 'non-string protocol session must not create grant').toBe(true);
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
    expect(result.status === 2, `${value.toolName} malformed session must block: ${result.stdout} ${result.stderr}`).toBe(true);
    expect(result.stderr.includes('[tamdoma][BLOCK][hook-input-invalid]'), `${value.toolName} rejection must be visible: ${result.stderr}`).toBe(true);
  }
});

test('grant is carried through PreToolUse and bound to the matching session', () => {
  const grant = runPrompt('SPAWN GRANT: ON', 'session-a');
  expect(grant.stdout.includes('SPAWN GRANT enabled'), `grant feedback: ${grant.stdout}`).toBe(true);
  const handoffPath = writeDirectHandoff('session-grant-handoff');

  const wrongSession = runPretool(handoffPath, 'session-b');
  expect(wrongSession.status === 2, `cross-session spawn should block: ${wrongSession.stdout} ${wrongSession.stderr}`).toBe(true);

  const matchingSession = runPretool(handoffPath, 'session-a');
  expect(matchingSession.status === 0, `matching-session spawn should pass: ${matchingSession.stdout} ${matchingSession.stderr}`).toBe(true);
  const record = getProvisionalSpawnAdmission('session-grant-handoff');
  expect(record?.source === 'session-grant', `grant provenance: ${JSON.stringify(record)}`).toBe(true);
  expect(record?.sessionId === 'session-a', `grant session provenance: ${JSON.stringify(record)}`).toBe(true);
});

test('grant OFF revokes regardless of the current session', () => {
  runPrompt('SPAWN GRANT: ON', 'session-a');
  const off = runPrompt('SPAWN GRANT: OFF', 'session-b');
  expect(off.stdout.includes('SPAWN GRANT disabled'), `revoke feedback: ${off.stdout}`).toBe(true);
  expect(!readHookState(true).spawn_grant, 'grant should be removed').toBe(true);
});

test('fuzzy first-token grammar accepts exact, insertion, transposition, and token-two aliases', () => {
  const exactGate = issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'exact' } });
  runPrompt('proceed. Continue the work');
  expect(Boolean(readHookState(true).intent_gates?.[exactGate.id].confirmedAt), 'exact first token should confirm').toBe(true);

  resetState();
  const insertionGate = issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'insertion' } });
  runPrompt('proceeed with the work');
  expect(Boolean(readHookState(true).intent_gates?.[insertionGate.id].confirmedAt), 'insertion typo should confirm').toBe(true);

  resetState();
  const transpositionGate = issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'transposition' } });
  runPrompt('procede now');
  expect(Boolean(readHookState(true).intent_gates?.[transpositionGate.id].confirmedAt), 'transposition typo should confirm').toBe(true);

  resetState();
  const aliasGate = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', batchId: 'batch-control', handoffId: 'alias' },
    consumeLimit: 2
  });
  runPrompt(`proceed, (${aliasGate.alias}) and continue`);
  expect(Boolean(readHookState(true).intent_gates?.[aliasGate.id].confirmedAt), 'token-two alias should confirm').toBe(true);
});

test('distance-two near misses get guidance only while a gate is pending', () => {
  const gate = issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'near-miss' } });
  const nearMiss = runPrompt('procexx continue');
  expect(nearMiss.stdout.includes('did not confirm the pending spawn'), `near-miss guidance: ${nearMiss.stdout}`).toBe(true);
  expect(!readHookState(true).intent_gates?.[gate.id].confirmedAt, 'near miss must not confirm').toBe(true);

  resetState();
  const unrelated = runPrompt('Please proceed with the work');
  expect(!unrelated.stdout.includes('did not confirm'), `unrelated prompt should remain untouched: ${unrelated.stdout}`).toBe(true);
});

test('bare PROCEED reports ambiguity when multiple alias-less gates are pending', () => {
  issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'ambiguous-a' } });
  issueIntentGate({ kind: 'spawn', scope: { skill: 'dev-build-astro', handoffId: 'ambiguous-b' } });
  const state = readHookState(true);
  delete state.pending_spawn_gate_id;
  const statePath = path.join(root, '.spec', 'orchestrator', '.hook-state.json');
  fs.writeFileSync(statePath, JSON.stringify(state), 'utf8');
  const result = runPrompt('PROCEED');
  expect(result.stdout.includes('multiple pending spawns'), `ambiguity feedback: ${result.stdout}`).toBe(true);
  expect(!result.stdout.includes('no pending spawn'), `ambiguity must not become no-gate success: ${result.stdout}`).toBe(true);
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
    expect(pretool.status === 0, `pretool ${index}: ${pretool.stdout} ${pretool.stderr}`).toBe(true);
    const provisional = getProvisionalSpawnAdmission(id);
    expect(Boolean(provisional), `provisional ${index}`).toBe(true);
    const posttool = runPosttool(handoffPath, output);
    expect(posttool.status === 0, `posttool ${index}: ${posttool.stdout} ${posttool.stderr}`).toBe(true);
    expect(!getProvisionalSpawnAdmission(id), `provisional cleared ${index}`).toBe(true);
    expect(getAuthorizedHandoff(id)?.authorizedAt === provisional?.admittedAt, `original admission time ${index}`).toBe(true);
  }
});

test('PostToolUse warns and leaves ledgers unchanged when provisional admission is missing', () => {
  const missingPath = writeDirectHandoff('posttool-missing', 'admin-project-status');
  const missing = runPosttool(missingPath, 'DONE');
  expect(missing.stdout.includes('spawn-finalization-missing-provisional'), `missing warning: ${missing.stdout}`).toBe(true);
  expect(!getAuthorizedHandoff('posttool-missing'), 'missing finalization must not synthesize finalized state').toBe(true);

  const admission = recordProvisionalSpawnAdmission({
    handoffId: 'posttool-finalized',
    source: 'utility-allowlist'
  });
  expect(admission.outcome === 'admitted', 'finalized seed admission').toBe(true);
  expect(finalizeProvisionalSpawnAdmission('posttool-finalized').outcome === 'finalized', 'finalized seed move').toBe(true);
  const finalizedPath = writeDirectHandoff('posttool-finalized', 'admin-project-status');
  const finalized = runPosttool(finalizedPath, 'DONE');
  expect(finalized.stdout.includes('spawn-finalization-missing-provisional'), `finalized warning: ${finalized.stdout}`).toBe(true);
  expect(!getProvisionalSpawnAdmission('posttool-finalized'), 'finalized warning must not recreate provisional state').toBe(true);
  expect(Boolean(getAuthorizedHandoff('posttool-finalized')), 'finalized warning must preserve finalized state').toBe(true);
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
    expect(result.stdout.includes('checkpoint'), `${expectation.token} should resolve checkpoint: ${result.stdout}`).toBe(true);
    const gate = readHookState(true).checkpoint_gate;
    expect((gate?.status || null) === expectation.status, `${expectation.token} status: ${gate?.status}`).toBe(true);
  }
});

test('authorization persistence failure blocks utility admission', () => {
  const stateTempPath = path.join(root, '.spec', 'orchestrator', '.hook-state.json.tmp');
  const handoffPath = writeDirectHandoff('persistence-failure', 'admin-project-status');
  fs.mkdirSync(stateTempPath, { recursive: true });
  try {
    const result = runPretool(handoffPath, 'session-persistence');
    expect(result.status === 2, `persistence failure must block: ${result.stdout} ${result.stderr}`).toBe(true);
    expect(result.stderr.includes('[tamdoma][ERROR][enforcement-rule-error]'), `rule failure should be visible: ${result.stderr}`).toBe(true);
    expect(!getAuthorizedHandoff('persistence-failure'), 'failed persistence must not expose finalized provenance').toBe(true);
    expect(!getProvisionalSpawnAdmission('persistence-failure'), 'failed persistence must not expose provisional provenance').toBe(true);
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
    expect(!document.includes(claim.phrase), `${claim.file} retains universal claim: ${claim.phrase}`).toBe(true);
  }
});

afterAll(() => {
  fs.rmSync(root, { recursive: true, force: true });
});
