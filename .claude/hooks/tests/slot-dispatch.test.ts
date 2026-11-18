import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { afterAll, expect, test } from 'bun:test';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'slot-dispatch-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const STATE_DIR = path.join(TEMP_ROOT, '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const BACKUP_PATH = STATE_PATH + '.bak';
const TEMP_PATH = STATE_PATH + '.tmp';
const LOCK_PATH = STATE_PATH + '.lock';

const SLOT = 'meta-batch-slot-1';
const WORKER = 'write-batch';
const SONNET_WORKER = 'write-satellite-batch';

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

// D1 pool fixture: two groups of five, session cap 5.
writeFile(
  path.join(TEMP_ROOT, '.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json'),
  JSON.stringify({
    session_max_claims: 5,
    groups: [
      {
        name: 'opus',
        model: 'claude-opus-5-5',
        effort: 'medium',
        members: ['meta-batch-slot-1', 'meta-batch-slot-2', 'meta-batch-slot-3', 'meta-batch-slot-4', 'meta-batch-slot-5'],
        capacity: 5
      },
      {
        name: 'sonnet',
        model: 'claude-sonnet-5-5',
        effort: 'high',
        members: ['meta-batch-slot-6', 'meta-batch-slot-7', 'meta-batch-slot-8', 'meta-batch-slot-9', 'meta-batch-slot-10'],
        capacity: 5
      }
    ]
  }, null, 2) + '\n'
);

function writeSkill(name: string, model: string, effort: string, description: string): void {
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', name, 'SKILL.md'),
    '---\nname: ' + name + '\nversion: "1.0.0"\ndescription: "' + description + '"\nmodel: ' + model + '\neffort: ' + effort + '\ncontext: fork\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + name + '\n'
  );
}

for (let i = 1; i <= 10; i++) {
  const sonnet = i >= 6;
  writeSkill('meta-batch-slot-' + i, sonnet ? 'claude-sonnet-5-5' : 'claude-opus-5-5', sonnet ? 'high' : 'medium', 'Fixture slot');
}
writeSkill(WORKER, 'claude-opus-5-5', 'medium', 'Fixture worker');
writeSkill(SONNET_WORKER, 'claude-sonnet-5-5', 'high', 'Fixture sonnet worker');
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

const hookCore = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
const hookFacade = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { completeDispatchResult } = require('../posttool/skill-completion') as typeof import('../posttool/skill-completion');
const { validateLogRoute } = require('../validation/validate-log-route') as typeof import('../validation/validate-log-route');
const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
const invalidateCache = hookCore.invalidateCache;
const readHookState = hookCore.readHookState;
const writeHookState = hookCore.writeHookState;
const mutateHookStateStrict = hookCore.mutateHookStateStrict;
const DECLARED_OUTPUT_WINDOW_TTL_MS = hookFacade.DECLARED_OUTPUT_WINDOW_TTL_MS;
const SLOT_SKILL_PATTERN = (hookFacade as unknown as Record<string, unknown>).SLOT_SKILL_PATTERN;
const isSlotSkillName = (hookFacade as unknown as Record<string, (name: string) => boolean>).isSlotSkillName;
const claimSlotDispatch = (hookFacade as unknown as Record<string, (input: { session_id: string; slot: string; handoff_path: string; tool_use_id?: string; transcript_path?: string }) => void>).claimSlotDispatch;
const releaseSlotDispatch = (hookFacade as unknown as Record<string, (sessionId: string, slot: string, toolUseId?: string) => void>).releaseSlotDispatch;
const resolveDispatchIdentity = (hookFacade as unknown as Record<string, (invokedSkill: string, source: import('../types').ParsedHandoff | string | null) => string>).resolveDispatchIdentity;

function clearStateArtifacts(): void {
  const leaseFilePath = path.join(STATE_DIR, 'session-lease.json');
  for (const filePath of [LOCK_PATH, TEMP_PATH, STATE_PATH, BACKUP_PATH, leaseFilePath, leaseFilePath + '.lock']) {
    fs.rmSync(filePath, { recursive: true, force: true });
  }
  fs.mkdirSync(STATE_DIR, { recursive: true });
  invalidateCache();
}

function readState(): import('../infrastructure/hook-state-core').HookStateData {
  invalidateCache();
  return readHookState(true);
}

function getSlotDispatches(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).slot_dispatches || {};
}

function pathsFor(label: string): { handoff: string; log: string; deliverable: string } {
  return {
    handoff: '/.spec/orchestrator/handoffs/slot-' + label + '.json',
    log: '/.spec/writing/logs/' + WORKER + '/2026-11-12-slot-' + label + '.md',
    deliverable: '/.spec/orchestrator/deliverables/slot-' + label
  };
}

function writeHandoff(handoffPath: string, logPath: string, deliverableDir: string, id: string, worker: string = WORKER): void {
  writeFile(
    path.join(TEMP_ROOT, handoffPath.replace(/^\/+/, '')),
    JSON.stringify({
      $schema: 'handoff-v1',
      id: id,
      mode: 'direct',
      skill: worker,
      inputs: {},
      outputs: { log_path: logPath, deliverable_dir: deliverableDir },
      work: { items: [{ unit_id: 'u1', unit_type: 'service-page' }] },
      user_confirmation: { proceed: true }
    }, null, 2) + '\n'
  );
}

function removeLog(logPath: string): void {
  fs.rmSync(path.join(TEMP_ROOT, logPath.replace(/^\/+/, '')), { force: true });
}

// The effort guard attributes each dispatch through the assistant transcript
// entry holding this tool_use_id; spawn cases carry a real fixture transcript
// at the running-version floor so the guard allows and the slot claim runs.
function writeTranscript(sessionId: string, toolUseIds: string[]): string {
  const filePath = path.join(TEMP_ROOT, '.temp', 'transcripts', sessionId + '.jsonl');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const lines = toolUseIds.map((toolUseId) => JSON.stringify({
    type: 'assistant',
    sessionId,
    version: '2.1.280',
    message: {
      role: 'assistant',
      content: [{ type: 'tool_use', id: toolUseId, name: 'Skill', input: {} }]
    }
  }));
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
  return filePath;
}

// A host tool_result entry for one tool_use_id. is_error covers a pretool
// block or a failed call; the claim liveness scan counts either shape.
function toolResultEntry(toolUseId: string, sessionId: string, isError = false): string {
  return JSON.stringify({
    type: 'user',
    sessionId,
    version: '2.1.302',
    message: {
      role: 'user',
      content: [{ type: 'tool_result', content: isError ? 'hook blocked the call' : 'ok', is_error: isError, tool_use_id: toolUseId }]
    }
  });
}

function appendToolResult(transcriptPath: string, toolUseId: string, sessionId: string, isError = false): void {
  fs.appendFileSync(transcriptPath, toolResultEntry(toolUseId, sessionId, isError) + '\n');
}

function runPosttool(skillName: string, args: string, opts: { session_id?: string; tool_use_id?: string; transcript_path?: string; tool_response?: unknown } = {}): ReturnType<typeof spawnSync> {
  const stdin: Record<string, unknown> = {
    tool_name: 'Skill',
    tool_input: { skill: skillName, args: args }
  };
  if (opts.session_id !== undefined) {
    stdin.session_id = opts.session_id;
  }
  if (opts.tool_use_id !== undefined) {
    stdin.tool_use_id = opts.tool_use_id;
  }
  if (opts.transcript_path !== undefined) {
    stdin.transcript_path = opts.transcript_path;
  }
  if (opts.tool_response !== undefined) {
    stdin.tool_response = opts.tool_response;
  }
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-skill.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify(stdin),
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
}

function claimViaPretool(sessionId: string, slot: string, worker: string, label: string, toolUseIds: string[]): ReturnType<typeof spawnSync> {
  const p = pathsFor(label);
  writeHandoff(p.handoff, p.log, p.deliverable, label, worker);
  removeLog(p.log);
  const transcript = writeTranscript(sessionId, toolUseIds);
  return runPretool(slot, p.handoff, { session_id: sessionId, tool_use_id: toolUseIds[toolUseIds.length - 1], transcript_path: transcript });
}

function runPretool(skillName: string, args: string, opts: { session_id?: string; tool_use_id?: string; transcript_path?: string; agent_id?: string } = {}): ReturnType<typeof spawnSync> {
  const stdin: Record<string, unknown> = {
    tool_name: 'Skill',
    tool_input: { skill: skillName, args: args }
  };
  if (opts.session_id !== undefined) {
    stdin.session_id = opts.session_id;
  }
  if (opts.tool_use_id !== undefined) {
    stdin.tool_use_id = opts.tool_use_id;
  }
  if (opts.transcript_path !== undefined) {
    stdin.transcript_path = opts.transcript_path;
  }
  if (opts.agent_id !== undefined) {
    stdin.agent_id = opts.agent_id;
  }
  return spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'pretool', 'pretool-skill.ts')], {
    cwd: TEMP_ROOT,
    input: JSON.stringify(stdin),
    encoding: 'utf8',
    timeout: 10000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true' }
  });
}

console.log('Slot Dispatch Tests');
console.log('==================================================\n');

test('claim then resolve via handoff returns worker', () => {
  clearStateArtifacts();
  expect(typeof SLOT_SKILL_PATTERN, 'pattern exported').toBe('object');
  expect(isSlotSkillName(SLOT), 'slot matches').toBe(true);
  expect(isSlotSkillName(WORKER), 'worker does not match').toBe(false);
  const p = pathsFor('unit-1');
  writeHandoff(p.handoff, p.log, p.deliverable, 'unit-1');
  claimSlotDispatch({ session_id: 'sess-unit-1', slot: SLOT, handoff_path: p.handoff });
  expect(resolveDispatchIdentity(SLOT, parseHandoffFile(p.handoff)!.handoff), 'resolve returns the handoff worker').toBe(WORKER);
}, { timeout: 30000 });

test('second claim same slot session throws naming slot', () => {
  clearStateArtifacts();
  claimSlotDispatch({ session_id: 'sess-unit-2', slot: SLOT, handoff_path: '/.spec/h.json' });
  let message = '';
  try {
    claimSlotDispatch({ session_id: 'sess-unit-2', slot: SLOT, handoff_path: '/.spec/h2.json' });
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message.length > 0, 'second claim throws').toBe(true);
  expect(message.includes(SLOT), 'throw names slot: ' + message).toBe(true);
}, { timeout: 30000 });

test('identity survives claim release and reclaim', () => {
  clearStateArtifacts();
  const p = pathsFor('unit-3');
  writeHandoff(p.handoff, p.log, p.deliverable, 'unit-3');
  claimSlotDispatch({ session_id: 'sess-unit-3', slot: SLOT, handoff_path: p.handoff, tool_use_id: 'tu-unit-3' });
  releaseSlotDispatch('sess-unit-3', SLOT, 'tu-unit-3');
  // The claim record is gone; identity still resolves from the handoff.
  expect(resolveDispatchIdentity(SLOT, p.handoff), 'released still resolves the worker').toBe(WORKER);
  claimSlotDispatch({ session_id: 'sess-unit-3', slot: SLOT, handoff_path: p.handoff, tool_use_id: 'tu-unit-3b' });
  expect(resolveDispatchIdentity(SLOT, p.handoff), 'reclaim returns worker').toBe(WORKER);
}, { timeout: 30000 });

test('slot without a resolvable handoff resolves to itself', () => {
  clearStateArtifacts();
  expect(resolveDispatchIdentity(SLOT, null), 'null source returns slot').toBe(SLOT);
  expect(resolveDispatchIdentity(SLOT, '/.spec/no-such-handoff.json'), 'missing file returns slot').toBe(SLOT);
  writeFile(
    path.join(TEMP_ROOT, '.spec', 'orchestrator', 'handoffs', 'skill-less.json'),
    JSON.stringify({ id: 'skill-less', mode: 'direct', inputs: {}, outputs: {} }) + '\n'
  );
  expect(resolveDispatchIdentity(SLOT, '/.spec/orchestrator/handoffs/skill-less.json'), 'no skill field returns slot').toBe(SLOT);
  expect(resolveDispatchIdentity(WORKER, null), 'non-slot returns itself').toBe(WORKER);
  expect(resolveDispatchIdentity(WORKER, '/.spec/no-such-handoff.json'), 'non-slot with dead path returns itself').toBe(WORKER);
}, { timeout: 30000 });

test('ttl prune expires old records', () => {
  clearStateArtifacts();
  const now = Date.now();
  mutateHookStateStrict((state: import('../infrastructure/hook-state-core').HookStateData) => {
    state.slot_dispatches = {
      'sess-old:meta-batch-slot-2': {
        session_id: 'sess-old',
        slot: 'meta-batch-slot-2',
        handoff_path: '/.spec/old.json',
        claimed_at: now - DECLARED_OUTPUT_WINDOW_TTL_MS - 1000
      }
    };
  });
  claimSlotDispatch({ session_id: 'sess-new', slot: SLOT, handoff_path: '/.spec/new.json' });
  const dispatches = getSlotDispatches();
  expect(dispatches['sess-old:meta-batch-slot-2'], 'expired pruned').toBe(undefined);
  expect(dispatches['sess-new:' + SLOT] !== undefined, 'fresh kept').toBe(true);
}, { timeout: 30000 });

test('preserveStrictOwnedState keeps key across legacy write', () => {
  clearStateArtifacts();
  claimSlotDispatch({ session_id: 'sess-unit-6', slot: SLOT, handoff_path: '/.spec/h.json' });
  writeHookState({});
  const dispatches = getSlotDispatches();
  expect(dispatches['sess-unit-6:' + SLOT] !== undefined, 'slot preserved').toBe(true);
}, { timeout: 30000 });

test('spawn slot dispatch allowed writes record', () => {
  clearStateArtifacts();
  const p = pathsFor('allowed');
  writeHandoff(p.handoff, p.log, p.deliverable, 'slot-allowed');
  removeLog(p.log);
  const transcript = writeTranscript('sess-spawn-allowed', ['tu-allowed']);
  const pre = runPretool(SLOT, p.handoff, { session_id: 'sess-spawn-allowed', tool_use_id: 'tu-allowed', transcript_path: transcript });
  expect(pre.status, 'pretool exits 0: ' + pre.stderr).toBe(0);
  const dispatches = getSlotDispatches();
  const record = dispatches['sess-spawn-allowed:' + SLOT];
  expect(record !== undefined, 'record written').toBe(true);
  expect(record.handoff_path, 'handoff path recorded').toBe(p.handoff);
}, { timeout: 60000 });

test('spawn second dispatch same slot session blocked naming slot', () => {
  clearStateArtifacts();
  const p = pathsFor('occupied');
  writeHandoff(p.handoff, p.log, p.deliverable, 'slot-occupied');
  removeLog(p.log);
  const transcript = writeTranscript('sess-spawn-occupied', ['tu-occ-1', 'tu-occ-2']);
  const first = runPretool(SLOT, p.handoff, { session_id: 'sess-spawn-occupied', tool_use_id: 'tu-occ-1', transcript_path: transcript });
  expect(first.status, 'first dispatch allowed: ' + first.stderr).toBe(0);
  removeLog(p.log);
  const second = runPretool(SLOT, p.handoff, { session_id: 'sess-spawn-occupied', tool_use_id: 'tu-occ-2', transcript_path: transcript });
  expect(second.status, 'second dispatch blocked').toBe(2);
  const combined = String(second.stderr || '') + String(second.stdout || '');
  expect(combined.includes(SLOT), 'block names slot: ' + combined).toBe(true);
}, { timeout: 60000 });

test('spawn slot without session refused as unattributable', () => {
  clearStateArtifacts();
  const p = pathsFor('unmapped');
  writeHandoff(p.handoff, p.log, p.deliverable, 'slot-unmapped');
  removeLog(p.log);
  const pre = runPretool(SLOT, p.handoff);
  expect(pre.status, 'unmapped blocked').toBe(2);
  const combined = String(pre.stderr || '') + String(pre.stdout || '');
  expect(combined.includes('slot-unattributable'), 'unattributable refusal: ' + combined).toBe(true);
}, { timeout: 60000 });

test('mixed-group claims admit to the session cap and refuse the next with no record', () => {
  clearStateArtifacts();
  const sessionId = 'sess-cap';
  // Five distinct slots across both groups, tool_use_ids attributable.
  const claims: { slot: string; worker: string }[] = [
    { slot: 'meta-batch-slot-1', worker: WORKER },
    { slot: 'meta-batch-slot-6', worker: SONNET_WORKER },
    { slot: 'meta-batch-slot-2', worker: WORKER },
    { slot: 'meta-batch-slot-7', worker: SONNET_WORKER },
    { slot: 'meta-batch-slot-3', worker: WORKER }
  ];
  claims.forEach((c, i) => {
    const res = claimViaPretool(sessionId, c.slot, c.worker, 'cap-' + i, claims.map((_, j) => 'tu-cap-' + j));
    expect(res.status, 'claim ' + c.slot + ' admitted: ' + res.stderr).toBe(0);
  });
  const sixth = claimViaPretool(sessionId, 'meta-batch-slot-8', SONNET_WORKER, 'cap-5', claims.map((_, j) => 'tu-cap-' + j).concat('tu-cap-5'));
  expect(sixth.status, 'sixth claim refused').toBe(2);
  const combined = String(sixth.stderr || '') + String(sixth.stdout || '');
  expect(/claim cap/i.test(combined), 'refusal mentions the claim cap: ' + combined).toBe(true);
  const dispatches = getSlotDispatches();
  expect(Object.keys(dispatches).filter((k) => k.startsWith(sessionId + ':')).length, 'exactly five live claims').toBe(5);
  expect(dispatches[sessionId + ':meta-batch-slot-8'], 'refused claim leaves no record').toBe(undefined);
}, { timeout: 120000 });

test('release after completion and after failure restores session capacity', () => {
  clearStateArtifacts();
  const sessionId = 'sess-release';
  for (let i = 1; i <= 5; i++) {
    claimSlotDispatch({ session_id: sessionId, slot: 'meta-batch-slot-' + i, handoff_path: '/.spec/r' + i + '.json', tool_use_id: 'tu-r' + i });
  }
  // Completion path: skill-completion releases the slot key for its own call.
  releaseSlotDispatch(sessionId, 'meta-batch-slot-1', 'tu-r1');
  claimSlotDispatch({ session_id: sessionId, slot: 'meta-batch-slot-6', handoff_path: '/.spec/r6.json', tool_use_id: 'tu-r6' });
  expect(getSlotDispatches()[sessionId + ':meta-batch-slot-6'], 'claim after completion release admitted').not.toBe(undefined);
  // Failure path: pretool-skill catch releases the same key shape.
  releaseSlotDispatch(sessionId, 'meta-batch-slot-6', 'tu-r6');
  claimSlotDispatch({ session_id: sessionId, slot: 'meta-batch-slot-7', handoff_path: '/.spec/r7.json', tool_use_id: 'tu-r7' });
  expect(getSlotDispatches()[sessionId + ':meta-batch-slot-7'], 'claim after failure release admitted').not.toBe(undefined);
}, { timeout: 30000 });

test('occupied slot stays refused inside the claim mutation while the session is under cap', () => {
  clearStateArtifacts();
  claimSlotDispatch({ session_id: 'sess-b', slot: SLOT, handoff_path: '/.spec/h.json' });
  claimSlotDispatch({ session_id: 'sess-b', slot: 'meta-batch-slot-2', handoff_path: '/.spec/h2.json' });
  let message = '';
  try {
    claimSlotDispatch({ session_id: 'sess-b', slot: SLOT, handoff_path: '/.spec/h3.json' });
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message.includes(SLOT), 'occupied refusal names slot: ' + message).toBe(true);
  expect(Object.keys(getSlotDispatches()).length, 'no extra record written').toBe(2);
}, { timeout: 30000 });

test('wrong-group dispatch is blocked at the guard with no claim record', () => {
  clearStateArtifacts();
  // Opus-group worker handed to a sonnet-group slot: guard blocks before claim.
  const res = claimViaPretool('sess-wrong-group', 'meta-batch-slot-6', WORKER, 'wrong-group', ['tu-wrong-1']);
  expect(res.status, 'wrong-group dispatch blocked').toBe(2);
  const combined = String(res.stderr || '') + String(res.stdout || '');
  expect(combined.includes('pin'), 'block explains the pin mismatch: ' + combined).toBe(true);
  expect(getSlotDispatches()['sess-wrong-group:meta-batch-slot-6'], 'blocked dispatch left no claim record').toBe(undefined);
}, { timeout: 60000 });

// ============================================================================
// Denied-dispatch retirement (denied-dispatch leaf, criteria 1, 3, 4, 7):
// a Skill call the host denied before it ran releases what pretool reserved
// for it. The dispatch record and its output window retire to not-started
// attempt evidence, the slot claim frees, and the next dispatch admits.
// ============================================================================

const DENIED_FIXTURES = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'denied-dispatch');

function readDispatchState(): Record<string, any> {
  return (readState() as Record<string, any>).skill_dispatches ?? {};
}

function readAttemptRecords(): Array<Record<string, any>> {
  return Object.values((readState() as Record<string, any>).attempt_records ?? {}) as Array<Record<string, any>>;
}

// The host's denial stamp: an is_error tool_result whose enclosing transcript
// entry carries toolDenialKind. Mirrors the recorded probe entries byte-for-
// byte in the fields the sensor reads.
function denialEntry(toolUseId: string, kind: string, sessionId: string): string {
  return JSON.stringify({
    type: 'user',
    sessionId,
    version: '2.1.302',
    toolDenialKind: kind,
    message: {
      role: 'user',
      content: [{ type: 'tool_result', content: 'denied by host', is_error: true, tool_use_id: toolUseId }]
    }
  });
}

test('a denied slot dispatch releases its claim and the re-dispatch admits', () => {
  clearStateArtifacts();
  const sessionId = 'sess-denied-retry';
  const p = pathsFor('denied-retry');
  writeHandoff(p.handoff, p.log, p.deliverable, 'denied-retry');
  removeLog(p.log);
  const transcript = writeTranscript(sessionId, ['tu-deny-1', 'tu-deny-2']);
  const first = runPretool(SLOT, p.handoff, { session_id: sessionId, tool_use_id: 'tu-deny-1', transcript_path: transcript });
  expect(first.status, 'first dispatch admitted: ' + first.stderr).toBe(0);
  const windowKey = '.spec/orchestrator/handoffs/slot-denied-retry.json';
  expect(getSlotDispatches()[sessionId + ':' + SLOT], 'claim held before denial').not.toBe(undefined);
  expect(readDispatchState()[windowKey], 'dispatch record exists').not.toBe(undefined);

  // The host denies the call before it runs; the stamp lands in the calling
  // transcript between the two admissions.
  fs.appendFileSync(transcript, denialEntry('tu-deny-1', 'permission-rule', sessionId) + '\n');

  const firstWindowOpenedAt = ((readState() as Record<string, any>).active_declared_output_windows?.[windowKey] ?? {}).opened_at ?? 0;

  const second = runPretool(SLOT, p.handoff, { session_id: sessionId, tool_use_id: 'tu-deny-2', transcript_path: transcript });
  expect(second.status, 're-dispatch admitted after denial: ' + second.stderr).toBe(0);
  const record = readDispatchState()[windowKey];
  expect(record, 'the admitted retry wrote a record').not.toBe(undefined);
  expect(record.tool_use_id, 'the live record is the second attempt').toBe('tu-deny-2');
  expect(record.caller_transcript_path, 'admission stored the calling transcript').toBe(transcript);

  const retired = readAttemptRecords().filter((attempt) => attempt.not_started === 'denied');
  expect(retired.length, 'denied attempt preserved as not-started evidence').toBe(1);
  expect(retired[0].denial_kind).toBe('permission-rule');
  expect(retired[0].completed_at, 'denied attempt never completed').toBe(undefined);
  const retryWindow = (readState() as Record<string, any>).active_declared_output_windows?.[windowKey];
  expect(retryWindow, 'the admitted re-dispatch holds its own declared-output window').not.toBe(undefined);
  expect(retryWindow.opened_at > firstWindowOpenedAt, 'the denied window was released and the retry re-opened it').toBe(true);
}, { timeout: 60000 });

test('a subagent retry retires a denial recorded in the main caller transcript', () => {
  clearStateArtifacts();
  const sessionId = 'sess-denied-main-to-agent';
  const p = pathsFor('denied-main-to-agent');
  writeHandoff(p.handoff, p.log, p.deliverable, 'denied-main-to-agent');
  removeLog(p.log);
  const transcript = writeTranscript(sessionId, ['tu-main-denied', 'tu-agent-retry']);
  const first = runPretool(SLOT, p.handoff, {
    session_id: sessionId, tool_use_id: 'tu-main-denied', transcript_path: transcript
  });
  expect(first.status, 'main dispatch admitted: ' + first.stderr).toBe(0);
  fs.appendFileSync(transcript, denialEntry('tu-main-denied', 'permission-rule', sessionId) + '\n');

  const retry = runPretool(SLOT, p.handoff, {
    session_id: sessionId, tool_use_id: 'tu-agent-retry', transcript_path: transcript, agent_id: 'caller-agent'
  });
  expect(retry.status, 'subagent retry admitted: ' + retry.stderr).toBe(0);
  const key = '.spec/orchestrator/handoffs/slot-denied-main-to-agent.json';
  expect(readState().skill_dispatches![key].tool_use_id).toBe('tu-agent-retry');
  expect(readState().slot_dispatches![sessionId + ':' + SLOT].tool_use_id).toBe('tu-agent-retry');
  expect(Object.values(readState().attempt_records!)[0].not_started).toBe('denied');
}, { timeout: 60000 });

test('a denied claim no longer counts toward the session cap', () => {
  clearStateArtifacts();
  const sessionId = 'sess-denied-cap';
  const claims: { slot: string; worker: string }[] = [
    { slot: 'meta-batch-slot-1', worker: WORKER },
    { slot: 'meta-batch-slot-6', worker: SONNET_WORKER },
    { slot: 'meta-batch-slot-2', worker: WORKER },
    { slot: 'meta-batch-slot-7', worker: SONNET_WORKER },
    { slot: 'meta-batch-slot-3', worker: WORKER }
  ];
  const toolUseIds = claims.map((_, j) => 'tu-cap-' + j);
  const transcript = writeTranscript(sessionId, toolUseIds.concat('tu-cap-5'));
  claims.forEach((c, i) => {
    // One tool_use_id per claim so the denial retires exactly one record.
    const res = claimViaPretool(sessionId, c.slot, c.worker, 'denied-cap-' + i, [toolUseIds[i]]);
    expect(res.status, 'claim ' + c.slot + ' admitted: ' + res.stderr).toBe(0);
  });
  // The host denied the fifth claim before it ran: freeing it leaves the cap.
  fs.appendFileSync(transcript, denialEntry('tu-cap-4', 'user-rejected', sessionId) + '\n');

  const p = pathsFor('denied-cap-5');
  writeHandoff(p.handoff, p.log, p.deliverable, 'denied-cap-5', SONNET_WORKER);
  removeLog(p.log);
  const sixth = runPretool('meta-batch-slot-8', p.handoff, { session_id: sessionId, tool_use_id: 'tu-cap-5', transcript_path: transcript });
  expect(sixth.status, 'sixth claim admitted once the denied claim retired: ' + sixth.stderr).toBe(0);
  const dispatches = getSlotDispatches();
  expect(dispatches[sessionId + ':meta-batch-slot-3'], 'denied claim released').toBe(undefined);
  expect(dispatches[sessionId + ':meta-batch-slot-8'], 'new claim recorded').not.toBe(undefined);
}, { timeout: 120000 });

test('a Skill denied inside a subagent retires through that subagent\'s transcript', () => {
  clearStateArtifacts();
  // p14 probe layout: the PreToolUse event carries the main transcript_path
  // plus agent_id; the denial stamp lands only in the agent transcript.
  const sessionId = '1314bbcb-7132-44dc-9aaf-c286af4fbdd3';
  const agentId = 'ada0c75421617e51e';
  const deniedToolUseId = 'toolu_01BGu1eukieSAQRa6YbKgDAT';
  const p = pathsFor('denied-nested');
  writeHandoff(p.handoff, p.log, p.deliverable, 'denied-nested');
  removeLog(p.log);
  const transcriptDir = path.join(TEMP_ROOT, '.temp', 'transcripts', 'nested');
  fs.mkdirSync(path.join(transcriptDir, sessionId, 'subagents'), { recursive: true });
  const mainTranscript = path.join(transcriptDir, sessionId + '.jsonl');
  fs.copyFileSync(path.join(DENIED_FIXTURES, 'p14-main.jsonl'), mainTranscript);
  fs.copyFileSync(
    path.join(DENIED_FIXTURES, 'subagents', 'agent-' + agentId + '.jsonl'),
    path.join(transcriptDir, sessionId, 'subagents', 'agent-' + agentId + '.jsonl')
  );

  const first = runPretool(SLOT, p.handoff, {
    session_id: sessionId,
    tool_use_id: deniedToolUseId,
    transcript_path: mainTranscript,
    agent_id: agentId
  });
  expect(first.status, 'nested dispatch admitted: ' + first.stderr).toBe(0);
  const windowKey = '.spec/orchestrator/handoffs/slot-denied-nested.json';
  const record = readDispatchState()[windowKey];
  expect(record, 'dispatch record exists').not.toBe(undefined);
  expect(record.caller_agent_id, 'caller agent recorded on its own field').toBe(agentId);
  expect(record.agent_id, 'calling subagent never recorded as the dispatch worker').toBe(undefined);

  const second = runPretool(SLOT, p.handoff, {
    session_id: sessionId,
    tool_use_id: 'tu-nested-2',
    transcript_path: mainTranscript
  });
  expect(second.status, 're-dispatch after nested denial admitted: ' + second.stderr).toBe(0);
  expect(readDispatchState()[windowKey].tool_use_id, 'live record is the second attempt').toBe('tu-nested-2');
  expect(readAttemptRecords().some((a) => a.not_started === 'denied' && a.denial_kind === 'permission-rule'), 'nested denial preserved as not-started evidence').toBe(true);
}, { timeout: 60000 });

for (const kind of ['interrupted', 'cancelled']) {
  test('a ' + kind + ' stamp keeps the record while its ended claim is reclaimed', () => {
    clearStateArtifacts();
    const sessionId = 'sess-denied-' + kind;
    const p = pathsFor('denied-' + kind);
    writeHandoff(p.handoff, p.log, p.deliverable, 'denied-' + kind);
    removeLog(p.log);
    const transcript = writeTranscript(sessionId, ['tu-keep-1', 'tu-keep-2']);
    const first = runPretool(SLOT, p.handoff, { session_id: sessionId, tool_use_id: 'tu-keep-1', transcript_path: transcript });
    expect(first.status, 'first dispatch admitted: ' + first.stderr).toBe(0);
    fs.appendFileSync(transcript, denialEntry('tu-keep-1', kind, sessionId) + '\n');

    // The stamp's tool_result proves the call ended: the claim frees and the
    // re-dispatch admits, while the ambiguous stamp still retires nothing —
    // the unfinished record is replaced by the second attempt, not denied.
    const second = runPretool(SLOT, p.handoff, { session_id: sessionId, tool_use_id: 'tu-keep-2', transcript_path: transcript });
    expect(second.status, 'ended claim frees so the re-dispatch admits: ' + second.stderr).toBe(0);
    const windowKey = '.spec/orchestrator/handoffs/slot-denied-' + kind + '.json';
    expect(readDispatchState()[windowKey]?.tool_use_id, 'the live record is the second attempt').toBe('tu-keep-2');
    expect(readAttemptRecords().filter((a) => a.not_started === 'denied'), 'nothing retired as denied').toEqual([]);
    expect(getSlotDispatches()[sessionId + ':' + SLOT]?.tool_use_id, 'claim is the second call').toBe('tu-keep-2');
  }, { timeout: 60000 });
}

test('an execution error without a denial stamp keeps the record while its claim is reclaimed', () => {
  clearStateArtifacts();
  const sessionId = 'sess-denied-unstamped';
  const p = pathsFor('denied-unstamped');
  writeHandoff(p.handoff, p.log, p.deliverable, 'denied-unstamped');
  removeLog(p.log);
  const transcript = writeTranscript(sessionId, ['tu-unstamped-1', 'tu-unstamped-2']);
  const first = runPretool(SLOT, p.handoff, { session_id: sessionId, tool_use_id: 'tu-unstamped-1', transcript_path: transcript });
  expect(first.status, 'first dispatch admitted: ' + first.stderr).toBe(0);
  // is_error tool_result, no toolDenialKind: the tool ran and failed, so its
  // claim frees; the record itself is never retired as denied.
  fs.appendFileSync(transcript, JSON.stringify({
    type: 'user',
    sessionId,
    version: '2.1.302',
    message: { role: 'user', content: [{ type: 'tool_result', content: 'execution failed', is_error: true, tool_use_id: 'tu-unstamped-1' }] }
  }) + '\n');

  const second = runPretool(SLOT, p.handoff, { session_id: sessionId, tool_use_id: 'tu-unstamped-2', transcript_path: transcript });
  expect(second.status, 'ended claim frees so the re-dispatch admits: ' + second.stderr).toBe(0);
  expect(readDispatchState()['.spec/orchestrator/handoffs/slot-denied-unstamped.json']?.tool_use_id, 'the live record is the second attempt').toBe('tu-unstamped-2');
  expect(readAttemptRecords().filter((a) => a.not_started === 'denied'), 'unstamped error never retires as denied').toEqual([]);
  expect(getSlotDispatches()[sessionId + ':' + SLOT]?.tool_use_id, 'claim is the second call').toBe('tu-unstamped-2');
}, { timeout: 60000 });

// ============================================================================
// Resumed-agent completion (slot-worker-identity leaf): identity comes from
// the handoff, so a dispatch whose slot claim was released or expired before
// its completion still completes against the worker's log-facts, the recheck
// script replays the same identity, and the log-route gate names the same
// skill the completer does.
// ============================================================================

function factsLog(skill: string): string {
  return '---\nskill: ' + skill + '\nresult: DONE\ncoverage: complete\nunits:\n  - { unit_id: u1, result: done }\ninventory: []\nlocal_plans: []\nstatus: success\n---\n\n# Log\n';
}

interface ResumedFixture {
  handoffRel: string;
  logRel: string;
  windowKey: string;
}

// A claimed slot dispatch whose slot record is gone: the resume shape from
// #314 — release or TTL prune ran before the worker's completion arrived.
// The declared deliverable_dir holds one file so deliverable verification
// passes; identity is the only moved surface under test.
function seedResumedDispatch(label: string, staleClaim: boolean): ResumedFixture {
  const p = pathsFor('resumed-' + label);
  writeHandoff(p.handoff, p.log, p.deliverable, 'resumed-' + label);
  const handoffRel = p.handoff.replace(/^\/+/, '');
  const logRel = p.log.replace(/^\/+/, '');
  writeFile(path.join(TEMP_ROOT, p.deliverable.replace(/^\/+/, ''), 'unit-u1.md'), '# unit\n');
  const record: import('../infrastructure/hook-state-core').SkillDispatch = {
    session_id: 'sess-resumed-' + label,
    tool_use_id: 'tu-resumed-' + label,
    skill: SLOT,
    handoff_path: handoffRel,
    log_path: logRel,
    window_key: handoffRel,
    opened_at: Date.now() - 1000,
    claimed_at: staleClaim ? 1_500 : Date.now() - 500,
    completed_at: Date.now() - 100,
    completion_outcome: 'blocked',
    failure_evidence: 'log-facts unresolved: skill'
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = { [handoffRel]: record };
  });
  return { handoffRel, logRel, windowKey: handoffRel };
}

test('a resumed slot dispatch completes against its handoff worker, not the released slot record', () => {
  clearStateArtifacts();
  const fixture = seedResumedDispatch('completion', true);
  writeFile(path.join(TEMP_ROOT, fixture.logRel), factsLog(WORKER));
  invalidateCache();
  const dispatch = (readState().skill_dispatches as Record<string, import('../infrastructure/hook-state-core').SkillDispatch>)[fixture.windowKey];
  const handoff = parseHandoffFile(fixture.handoffRel)!.handoff;
  const result = completeDispatchResult(dispatch, {
    skillName: SLOT,
    argsPath: fixture.handoffRel,
    handoff,
    recheck: true
  });
  expect(result, 'completion returned a result').not.toBe(null);
  expect(result!.outcome, 'log with skill: ' + WORKER + ' passes log-facts: ' + JSON.stringify(result)).toBe('passed');
  expect(result!.outcome === 'passed' ? result!.skill : null, 'completion names the worker').toBe(WORKER);
}, { timeout: 30000 });

test('recheck-completion replays a released slot dispatch to the worker identity', () => {
  clearStateArtifacts();
  const fixture = seedResumedDispatch('recheck', true);
  writeFile(path.join(TEMP_ROOT, fixture.logRel), factsLog(WORKER));
  writeFile(
    path.join(STATE_DIR, 'session-lease.json'),
    JSON.stringify({ session_id: 'sess-resumed-recheck', last_seen: Date.now() }) + '\n'
  );
  invalidateCache();
  const result = spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'scripts', 'recheck-completion.ts'), '--step', SLOT], {
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 20000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: TEMP_ROOT,
      TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec'),
      TAMDOMA_TEST_MODE: 'true'
    }
  });
  const output = (result.stdout || '') + (result.stderr || '');
  expect(output, 'recheck reports verified or completed: ' + output).toMatch(/verified|completed/);
  expect(output, 'recheck never reports unresolved: ' + output).not.toContain('unresolved');
  const record = (readState().skill_dispatches as Record<string, { notice_line?: string }>)[fixture.windowKey];
  expect(record?.notice_line ?? '', 'notice names the worker: ' + JSON.stringify(record)).toContain(WORKER);
}, { timeout: 60000 });

test('the log-route gate and the completion check name the same skill for one slot log', () => {
  clearStateArtifacts();
  const fixture = seedResumedDispatch('route', false);
  const { openDeclaredOutputWindow } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  openDeclaredOutputWindow(fixture.handoffRel, {
    handoff_path: fixture.handoffRel,
    exact_paths: [fixture.logRel],
    directory_roots: []
  }, Date.now(), { session_id: 'sess-resumed-route', skill: WORKER, log_path: fixture.logRel });
  const result = validateLogRoute(path.join(TEMP_ROOT, fixture.logRel), factsLog(WORKER));
  expect(result.allowed, 'the edit hook accepts the skill the completer names: ' + (result.message ?? '')).toBe(true);
}, { timeout: 30000 });

test('a completed older call\'s release never removes a newer claim on the slot', () => {
  clearStateArtifacts();
  const fixture = seedResumedDispatch('newer-claim', false);
  writeFile(path.join(TEMP_ROOT, fixture.logRel), factsLog(WORKER));
  // The slot was reclaimed by a newer call; the completing record belongs to
  // the older one. Its release must not take the newer claim with it.
  claimSlotDispatch({ session_id: 'sess-resumed-newer-claim', slot: SLOT, handoff_path: '/.spec/newer-claim.json', tool_use_id: 'tu-newer-claim' });
  invalidateCache();
  const dispatch = (readState().skill_dispatches as Record<string, import('../infrastructure/hook-state-core').SkillDispatch>)[fixture.windowKey];
  const handoff = parseHandoffFile(fixture.handoffRel)!.handoff;
  completeDispatchResult(dispatch, {
    skillName: SLOT,
    argsPath: fixture.handoffRel,
    handoff,
    recheck: true
  });
  expect(getSlotDispatches()['sess-resumed-newer-claim:' + SLOT]?.tool_use_id, 'newer claim survives the older completion').toBe('tu-newer-claim');
}, { timeout: 30000 });

test('resolveDispatchByToolUse resolves only the calling session\'s record', () => {
  clearStateArtifacts();
  const resolver = (hookFacade as unknown as Record<string, (toolUseId: string, sessionId?: string | null) => Record<string, unknown> | null>).resolveDispatchByToolUse;
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = {
      'a.json': { session_id: 'sess-dup-a', skill: 'test', handoff_path: 'a.json', log_path: '', window_key: 'a.json', tool_use_id: 'tu-dup', opened_at: 1 },
      'b.json': { session_id: 'sess-dup-b', skill: 'test', handoff_path: 'b.json', log_path: '', window_key: 'b.json', tool_use_id: 'tu-dup', opened_at: 2 }
    };
  });
  expect(resolver('tu-dup', 'sess-dup-b')?.window_key, 'session-scoped lookup finds the matching record').toBe('b.json');
  expect(resolver('tu-dup', 'sess-dup-c'), 'another session never matches').toBe(null);
}, { timeout: 30000 });

// ============================================================================
// Slot claim liveness (slot-claim-liveness leaf): a claim is freed when the
// Skill call that made it ended — posttool releases its own call's claim
// first, and an admission colliding with a claim whose tool_use_id already
// holds a tool_result in this call's transcript replaces it. Claims with no
// tool_use_id or no tool_result stay held until the TTL.
// ============================================================================

function spawnSecondDispatch(sessionId: string, transcript: string): ReturnType<typeof spawnSync> {
  const p = pathsFor('liveness-second');
  writeHandoff(p.handoff, p.log, p.deliverable, 'liveness-second');
  removeLog(p.log);
  return runPretool(SLOT, p.handoff, { session_id: sessionId, tool_use_id: 'tu-live-2', transcript_path: transcript });
}

test('a claim whose call already has a tool_result is replaced by the next admission', () => {
  clearStateArtifacts();
  const sessionId = 'sess-live-result';
  const p = pathsFor('live-result');
  writeHandoff(p.handoff, p.log, p.deliverable, 'live-result');
  removeLog(p.log);
  const transcript = writeTranscript(sessionId, ['tu-live-1', 'tu-live-2']);
  const first = runPretool(SLOT, p.handoff, { session_id: sessionId, tool_use_id: 'tu-live-1', transcript_path: transcript });
  expect(first.status, 'first dispatch admitted: ' + first.stderr).toBe(0);
  expect(getSlotDispatches()[sessionId + ':' + SLOT].tool_use_id, 'claim held').toBe('tu-live-1');

  // The call ended (success shape); the next admission reclaims the slot.
  appendToolResult(transcript, 'tu-live-1', sessionId);
  const second = spawnSecondDispatch(sessionId, transcript);
  expect(second.status, 're-dispatch over an ended claim admitted: ' + second.stderr).toBe(0);
  expect(getSlotDispatches()[sessionId + ':' + SLOT].tool_use_id, 'live claim is the second call').toBe('tu-live-2');
}, { timeout: 60000 });

test('an ended claim is reclaimed when the session is at the claim cap', () => {
  clearStateArtifacts();
  const sessionId: string = 'sess-live-at-cap';
  const transcript: string = writeTranscript(sessionId, ['tu-full-1', 'tu-live-2']);
  for (let i: number = 1; i <= 5; i++) {
    claimSlotDispatch({ session_id: sessionId, slot: 'meta-batch-slot-' + i, handoff_path: '/.spec/full-' + i + '.json', tool_use_id: 'tu-full-' + i, transcript_path: transcript });
  }
  appendToolResult(transcript, 'tu-full-1', sessionId);

  const second: ReturnType<typeof spawnSync> = spawnSecondDispatch(sessionId, transcript);
  expect(second.status, 'ended claim is replaced at capacity: ' + second.stderr).toBe(0);
  expect(getSlotDispatches()[sessionId + ':' + SLOT].tool_use_id, 'the replacement owns the slot').toBe('tu-live-2');
  expect(Object.keys(getSlotDispatches()).length, 'replacement keeps exactly five claims').toBe(5);
}, { timeout: 60000 });

test('a pretool-blocked call whose error tool_result is stamped frees its claim-only orphan', () => {
  clearStateArtifacts();
  const sessionId = 'sess-live-orphan';
  // The claim with no skill_dispatches record: the shape a pretool block
  // after claim but before admission leaves, and a pretool timeout orphans.
  const transcript = writeTranscript(sessionId, ['tu-orphan-1', 'tu-live-2']);
  claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/orphan.json', tool_use_id: 'tu-orphan-1', transcript_path: transcript });
  appendToolResult(transcript, 'tu-orphan-1', sessionId, true);

  const second = spawnSecondDispatch(sessionId, transcript);
  expect(second.status, 'orphaned ended claim reclaimed: ' + second.stderr).toBe(0);
  expect(getSlotDispatches()[sessionId + ':' + SLOT].tool_use_id, 'live claim is the new call').toBe('tu-live-2');
}, { timeout: 60000 });

test('a claim whose call has no tool_result yet still blocks the next admission', () => {
  clearStateArtifacts();
  const sessionId = 'sess-live-pending';
  const transcript = writeTranscript(sessionId, ['tu-pend-1', 'tu-live-2']);
  claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/pending.json', tool_use_id: 'tu-pend-1', transcript_path: transcript });

  const second = spawnSecondDispatch(sessionId, transcript);
  expect(second.status, 'live claim still refuses').toBe(2);
  expect(getSlotDispatches()[sessionId + ':' + SLOT].tool_use_id, 'original claim untouched').toBe('tu-pend-1');
}, { timeout: 60000 });

test('claims without tool_use_id or transcript stay held until the TTL', () => {
  clearStateArtifacts();
  const sessionId = 'sess-live-held';
  const transcript = writeTranscript(sessionId, ['tu-live-2']);

  claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/noid.json' });
  let second = spawnSecondDispatch(sessionId, transcript);
  expect(second.status, 'id-less claim held').toBe(2);
  expect(getSlotDispatches()[sessionId + ':' + SLOT].tool_use_id, 'id-less claim untouched').toBe(undefined);

  clearStateArtifacts();
  claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/noresult.json', tool_use_id: 'tu-noresult-1', transcript_path: transcript });
  second = spawnSecondDispatch(sessionId, transcript);
  expect(second.status, 'call with no tool_result held').toBe(2);
  expect(getSlotDispatches()[sessionId + ':' + SLOT].tool_use_id, 'unresulted claim untouched').toBe('tu-noresult-1');

  clearStateArtifacts();
  claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/nop.json', tool_use_id: 'tu-nopath-1' });
  let message = '';
  try {
    claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/nop2.json', tool_use_id: 'tu-nopath-2', transcript_path: path.join(TEMP_ROOT, '.temp', 'transcripts', 'no-such-file.jsonl') });
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message.includes(SLOT), 'missing transcript resolves nothing, occupied: ' + message).toBe(true);
  expect(getSlotDispatches()[sessionId + ':' + SLOT].tool_use_id, 'claim survives unreadable transcript').toBe('tu-nopath-1');
}, { timeout: 120000 });

test('posttool releases the call\'s claim on the inline-deferral path without completing a dispatch', () => {
  clearStateArtifacts();
  const sessionId = 'sess-live-defer';
  claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/defer.json', tool_use_id: 'tu-defer-1' });
  // The slot pin is non-null, so a call carrying session, tool_use_id and a
  // transcript path takes the inline-deferral branch and exits without
  // reaching completion processing; its claim is already released.
  const res = runPosttool(SLOT, '/.spec/orchestrator/handoffs/defer.json', {
    session_id: sessionId,
    tool_use_id: 'tu-defer-1',
    transcript_path: path.join(TEMP_ROOT, '.temp', 'transcripts', 'sess-live-defer.jsonl')
  });
  expect(res.status, 'posttool exits clean: ' + res.stderr).toBe(0);
  expect(getSlotDispatches()[sessionId + ':' + SLOT], 'claim released before deferral').toBe(undefined);
}, { timeout: 60000 });

test('posttool releases the call\'s claim on the forked-receipt path without a dispatch record', () => {
  clearStateArtifacts();
  const sessionId = 'sess-live-receipt';
  claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/receipt.json', tool_use_id: 'tu-receipt-1' });
  const res = runPosttool(SLOT, '/.spec/orchestrator/handoffs/receipt.json', {
    session_id: sessionId,
    tool_use_id: 'tu-receipt-1',
    tool_response: { status: 'forked', agentId: 'agent-receipt-1' }
  });
  expect(res.status, 'posttool exits clean: ' + res.stderr).toBe(0);
  expect(getSlotDispatches()[sessionId + ':' + SLOT], 'claim released before receipt binding').toBe(undefined);
}, { timeout: 60000 });

test('posttool still releases the call\'s claim when the deferral write fails', () => {
  clearStateArtifacts();
  const sessionId = 'sess-live-fail';
  claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/fail.json', tool_use_id: 'tu-fail-1' });
  // Corrupt one field the deferral write indexes into; the release mutation
  // only touches slot_dispatches and rewrites the state untouched, then the
  // deferral write throws on the string field.
  mutateHookStateStrict((state: Record<string, unknown>) => {
    state.pending_inline_completions = 'corrupt';
  });
  const res = runPosttool(SLOT, '/.spec/orchestrator/handoffs/fail.json', {
    session_id: sessionId,
    tool_use_id: 'tu-fail-1',
    transcript_path: path.join(TEMP_ROOT, '.temp', 'transcripts', 'sess-live-fail.jsonl')
  });
  expect(res.status, 'hook still exits clean: ' + res.stderr).toBe(0);
  expect(getSlotDispatches()[sessionId + ':' + SLOT], 'claim released before the failing step').toBe(undefined);
}, { timeout: 60000 });

test('posttool releasing an older call never removes a newer claim on the slot', () => {
  clearStateArtifacts();
  const sessionId = 'sess-live-newer';
  // The newer call claimed the slot after the older call's claim was
  // reclaimed; the older call's posttool then arrives late.
  claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/newer.json', tool_use_id: 'tu-newer-2' });
  const res = runPosttool(SLOT, '/.spec/orchestrator/handoffs/receipt.json', {
    session_id: sessionId,
    tool_use_id: 'tu-older-1',
    tool_response: { status: 'forked', agentId: 'agent-older-1' }
  });
  expect(res.status, 'posttool exits clean: ' + res.stderr).toBe(0);
  expect(getSlotDispatches()[sessionId + ':' + SLOT]?.tool_use_id, 'newer claim survives the older release').toBe('tu-newer-2');
}, { timeout: 60000 });

test('releaseSlotDispatch deletes only the claim whose tool_use_id matches the releasing call', () => {
  clearStateArtifacts();
  claimSlotDispatch({ session_id: 'sess-rel-id', slot: SLOT, handoff_path: '/.spec/a.json', tool_use_id: 'tu-rel-2' });
  releaseSlotDispatch('sess-rel-id', SLOT, 'tu-rel-1');
  expect(getSlotDispatches()['sess-rel-id:' + SLOT]?.tool_use_id, 'mismatched release keeps the claim').toBe('tu-rel-2');

  releaseSlotDispatch('sess-rel-id', SLOT, 'tu-rel-2');
  expect(getSlotDispatches()['sess-rel-id:' + SLOT], 'matching release deletes').toBe(undefined);

  claimSlotDispatch({ session_id: 'sess-rel-id', slot: SLOT, handoff_path: '/.spec/b.json', tool_use_id: 'tu-rel-3' });
  releaseSlotDispatch('sess-rel-id', SLOT);
  expect(getSlotDispatches()['sess-rel-id:' + SLOT]?.tool_use_id, 'id-less release deletes nothing').toBe('tu-rel-3');
}, { timeout: 30000 });

test('a refused re-dispatch never frees the claim it collided with', () => {
  clearStateArtifacts();
  const sessionId = 'sess-live-refused';
  const transcript = writeTranscript(sessionId, ['tu-keep-1', 'tu-live-2']);
  claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/keep.json', tool_use_id: 'tu-keep-1', transcript_path: transcript });
  const second = spawnSecondDispatch(sessionId, transcript);
  expect(second.status, 'occupied refusal').toBe(2);
  expect(getSlotDispatches()[sessionId + ':' + SLOT]?.tool_use_id, 'the refused admission left the live claim held').toBe('tu-keep-1');
}, { timeout: 60000 });

test('evidence of an ended older call cannot replace a newer claim on the slot', () => {
  clearStateArtifacts();
  const sessionId = 'sess-live-replaced';
  const transcript = writeTranscript(sessionId, ['tu-old-1', 'tu-new-2']);
  appendToolResult(transcript, 'tu-old-1', sessionId);
  // The slot was reclaimed between inspection and mutation: the live claim
  // belongs to a newer call with no result, and only the older call's
  // tool_result is in the transcript.
  claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/newest.json', tool_use_id: 'tu-new-2', transcript_path: transcript });

  let message = '';
  try {
    claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/third.json', tool_use_id: 'tu-third-3', transcript_path: transcript });
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message.includes(SLOT), 'refused as occupied: ' + message).toBe(true);
  expect(getSlotDispatches()[sessionId + ':' + SLOT]?.tool_use_id, 'newer claim survives the stale evidence').toBe('tu-new-2');
}, { timeout: 30000 });

// The inspection→mutation interleave itself: B holds the state lock inside
// its mutation while it swaps the claim, so A's inspection read (lock-free)
// always sees the ended claim and A's mutation always reads the post-swap
// state — only the locked identity check keeps the newer claim.
test('a claim replaced between collision inspection and the mutation refuses as occupied', async () => {
  clearStateArtifacts();
  const sessionId = 'sess-live-race';
  const transcript = writeTranscript(sessionId, ['tu-old-1']);
  // The claim's scan position sits before its call's result line, so the
  // collision inspection sees the ended claim while the mutation waits on
  // the swapper's lock.
  const stampAt = fs.statSync(transcript).size;
  appendToolResult(transcript, 'tu-old-1', sessionId);
  const st = fs.statSync(transcript);
  claimSlotDispatch({ session_id: sessionId, slot: SLOT, handoff_path: '/.spec/race-old.json', tool_use_id: 'tu-old-1', transcript_path: transcript });
  mutateHookStateStrict((state: Record<string, any>) => {
    state.slot_dispatches[sessionId + ':' + SLOT].scan_position = { path: transcript, byte: stampAt, dev: st.dev, ino: st.ino };
  });

  const env = { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_MODE: 'true', TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec') };
  // B mutates under the lock but stalls before writing, holding it: the
  // lock-free inspection keeps seeing the ended claim while the mutation
  // waits, exactly the inspection→mutation interleave.
  const swapper = Bun.spawn({ cmd: ['bun', '-e', [
    'const { mutateHookStateStrict } = require(process.env.CORE);',
    'mutateHookStateStrict((state) => {',
    '  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3500);',
    '  state.slot_dispatches[process.env.KEY] = { session_id: process.env.SID, slot: process.env.SLOT, handoff_path: \'/.spec/race-new.json\', claimed_at: Date.now(), tool_use_id: \'tu-new-2\' };',
    '});',
  ].join('\n')], cwd: TEMP_ROOT, env: { ...env, CORE: path.join(SOURCE_ROOT, '.claude', 'hooks', 'infrastructure', 'hook-state-core.ts'), KEY: sessionId + ':' + SLOT, SID: sessionId, SLOT: SLOT }, stdout: 'pipe', stderr: 'pipe' });
  await Bun.sleep(1200);

  const claimant = spawnSync('bun', ['-e', [
    'const { claimSlotDispatch } = require(process.env.FACADE);',
    'try {',
    '  claimSlotDispatch({ session_id: process.env.SID, slot: process.env.SLOT, handoff_path: \'/.spec/race-a.json\', tool_use_id: \'tu-a-3\', transcript_path: process.env.TP });',
    '  console.log(\'CLAIMED\');',
    '} catch (e) { console.log(\'REFUSED:\' + e.message); }',
  ].join('\n')], { cwd: TEMP_ROOT, encoding: 'utf8', timeout: 20000, env: { ...env, FACADE: path.join(SOURCE_ROOT, '.claude', 'hooks', 'infrastructure', 'hook-state.ts'), SID: sessionId, SLOT: SLOT, TP: transcript } });
  const out = (claimant.stdout || '') + (claimant.stderr || '');
  const swapperExit = await swapper.exited;
  expect(swapperExit, 'swapper mutation commits').toBe(0);
  expect(out.includes('occupied'), 'stale evidence refused as occupied: ' + out).toBe(true);
  expect(out.includes('CLAIMED'), 'the colliding call was never admitted: ' + out).toBe(false);
  expect(getSlotDispatches()[sessionId + ':' + SLOT]?.tool_use_id, 'the swapped-in claim survives').toBe('tu-new-2');
}, { timeout: 60000 });

// ============================================================================
// Transcript positions (transcript-positions leaf, criterion 5): a record or
// slot claim without a valid position blocks only the admissions its
// unreconciled state can change, each refusal naming the reconcile command.
// ============================================================================

test('a dispatch whose held claim has no valid position refuses the collision naming the reconcile command', () => {
  clearStateArtifacts();
  const sessionId = 'sess-unpositioned-claim';
  const transcript = writeTranscript(sessionId, ['tu-held-unpos', 'tu-live-2']);
  mutateHookStateStrict((state: Record<string, any>) => {
    state.slot_dispatches = {
      [sessionId + ':' + SLOT]: {
        session_id: sessionId,
        slot: SLOT,
        handoff_path: '/.spec/held-unpos.json',
        tool_use_id: 'tu-held-unpos',
        claimed_at: Date.now(),
        transcript_path: transcript
      }
    };
  });

  const second = spawnSecondDispatch(sessionId, transcript);
  expect(second.status, 'unpositioned claim refuses: ' + second.stdout).toBe(2);
  const combined = String(second.stderr || '') + String(second.stdout || '');
  expect(combined.includes('reconcile-transcript-positions.ts'), 'refusal names the command: ' + combined).toBe(true);
  expect(getSlotDispatches()[sessionId + ':' + SLOT]?.tool_use_id, 'held claim untouched').toBe('tu-held-unpos');
}, { timeout: 60000 });

test('a same-key retry over a record with no valid position is refused naming the reconcile command', () => {
  clearStateArtifacts();
  const sessionId = 'sess-unpositioned-record';
  const p = pathsFor('unpositioned-record');
  writeHandoff(p.handoff, p.log, p.deliverable, 'unpositioned-record');
  removeLog(p.log);
  const transcript = writeTranscript(sessionId, ['tu-unpos-old', 'tu-unpos-new']);
  const windowKey = '.spec/orchestrator/handoffs/slot-unpositioned-record.json';
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = {
      [windowKey]: {
        session_id: sessionId,
        skill: SLOT,
        handoff_path: p.handoff,
        log_path: p.log,
        window_key: windowKey,
        tool_use_id: 'tu-unpos-old',
        opened_at: Date.now(),
        caller_transcript_path: transcript
      }
    };
  });

  const retry = runPretool(SLOT, p.handoff, { session_id: sessionId, tool_use_id: 'tu-unpos-new', transcript_path: transcript });
  expect(retry.status, 'same-key retry refused: ' + retry.stdout).toBe(2);
  const combined = String(retry.stderr || '') + String(retry.stdout || '');
  expect(combined.includes('reconcile-transcript-positions.ts'), 'refusal names the command: ' + combined).toBe(true);
  expect(readState().skill_dispatches![windowKey].tool_use_id, 'unreconciled record kept').toBe('tu-unpos-old');
}, { timeout: 60000 });

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});







