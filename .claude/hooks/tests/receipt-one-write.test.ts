import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';
import { afterAll, expect, test } from 'bun:test';

/**
 * receipt-one-write: one hook-state lock acquisition per forked Skill
 * receipt. The spawned hook runs under --preload receipt-lock-count-preload,
 * which counts successful O_EXCL creates of the state lock file — the
 * acquisition primitive — so each line in the count file is one
 * mutateHookStateStrict acquisition inside the hook process.
 *
 * Outcomes covered: bound, refused bind (claimed blueprint record),
 * lease-refused with admission proof (still binds), lease-refused without
 * proof (unbound ids), each for a slot skill and a non-slot handoff skill,
 * plus the bound drain inside the write and the refusal keeping held stops.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'receipt-one-write-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const STATE_DIR = path.join(TEMP_ROOT, '.spec', 'orchestrator');
const STATE_PATH = path.join(STATE_DIR, '.hook-state.json');
const LOCK_PATH = STATE_PATH + '.lock';
const COUNT_PATH = path.join(STATE_DIR, 'receipt-lock-count.txt');
const LEASE_PATH = path.join(STATE_DIR, 'session-lease.json');
const HOOK_PATH = path.join(SOURCE_ROOT, '.claude', 'hooks', 'posttool', 'posttool-skill.ts');
const PRELOAD_PATH = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'harness', 'receipt-lock-count-preload.ts');

const SLOT = 'meta-batch-slot-1';
const HANDOFF_SKILL = 'test-receipt-worker';
const POSITIONAL_SKILL = 'test-receipt-positional';

const { invalidateCache, readHookState, mutateHookStateStrict } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { normalizeRepoRelative } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function writeSkill(name: string, argKind: string): void {
  writeFile(
    path.join(TEMP_ROOT, '.claude', 'skills', name, 'SKILL.md'),
    '---\nname: ' + name + '\nversion: "1.0.0"\ndescription: "Receipt fixture"\nmodel: claude-opus-5-5\neffort: medium\ncontext: fork\nargument-kind: ' + argKind + '\noutput-type: log\n---\n\n# ' + name + '\n'
  );
}

writeSkill(SLOT, 'handoff');
writeSkill(HANDOFF_SKILL, 'handoff');
writeSkill(POSITIONAL_SKILL, 'positional');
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

function clearStateArtifacts(): void {
  for (const filePath of [LOCK_PATH, STATE_PATH + '.tmp', STATE_PATH, STATE_PATH + '.bak', LEASE_PATH, LEASE_PATH + '.lock', COUNT_PATH]) {
    fs.rmSync(filePath, { recursive: true, force: true });
  }
  fs.mkdirSync(STATE_DIR, { recursive: true });
  invalidateCache();
}

function readState(): import('../infrastructure/hook-state-core').HookStateData {
  invalidateCache();
  return readHookState(true);
}

function getDispatches(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).skill_dispatches || {};
}

function getSlotDispatches(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).slot_dispatches || {};
}

function getPendingStops(): Record<string, any> {
  return (readState() as unknown as Record<string, any>).pending_skill_stops || {};
}

function acquisitions(): number {
  if (!fs.existsSync(COUNT_PATH)) return 0;
  return fs.readFileSync(COUNT_PATH, 'utf8').split('').filter((char) => char === 'A').length;
}

function writeHandoff(handoffPath: string, id: string, mode: 'direct' | 'blueprint'): void {
  writeFile(
    path.join(TEMP_ROOT, handoffPath.replace(/^\/+/, '')),
    JSON.stringify({
      $schema: 'handoff-v1',
      id,
      mode,
      blueprint: mode === 'blueprint' ? 'test-blueprint' : undefined,
      phase: mode === 'blueprint' ? 'p1' : undefined,
      skill: HANDOFF_SKILL,
      inputs: {},
      outputs: { log_path: '/.spec/testing/logs/' + HANDOFF_SKILL + '/' + id + '.md' },
      user_confirmation: { proceed: true }
    }, null, 2) + '\n'
  );
}

// The admission record the receipt binds, seeded directly so the count only
// sees the receipt run's own acquisitions.
function seedDispatch(handoffPath: string, fields: Record<string, unknown>): string {
  const key = normalizeRepoRelative(handoffPath);
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[key] = {
      session_id: fields.session_id,
      skill: HANDOFF_SKILL,
      handoff_path: handoffPath,
      log_path: '',
      window_key: key,
      opened_at: Date.now(),
      ...fields
    };
  });
  return key;
}

function seedSlotClaim(sessionId: string, toolUseId: string): string {
  const key = sessionId + ':' + SLOT;
  mutateHookStateStrict((state: Record<string, any>) => {
    state.slot_dispatches = state.slot_dispatches || {};
    state.slot_dispatches[key] = {
      session_id: sessionId,
      slot: SLOT,
      handoff_path: '/.spec/orchestrator/handoffs/seed.json',
      claimed_at: Date.now(),
      tool_use_id: toolUseId
    };
  });
  return key;
}

function seedHeldStop(sessionId: string, agentId: string, outcome: 'terminal' | 'suspended'): string {
  const key = sessionId + ':' + agentId;
  mutateHookStateStrict((state: Record<string, any>) => {
    state.pending_skill_stops = state.pending_skill_stops || {};
    state.pending_skill_stops[key] = {
      session_id: sessionId,
      agent_id: agentId,
      received_at: Date.now(),
      last_assistant_message: 'DONE',
      rule_outcome: outcome
    };
  });
  return key;
}

function writeLease(sessionId: string | null): void {
  if (sessionId === null) {
    fs.rmSync(LEASE_PATH, { force: true });
    return;
  }
  writeFile(LEASE_PATH, JSON.stringify({ session_id: sessionId, last_seen: Date.now() }));
}

function runReceipt(toolInput: Record<string, unknown>, extra: Record<string, unknown> = {}): ReturnType<typeof spawnSync> {
  return spawnSync('bun', ['--preload', PRELOAD_PATH, HOOK_PATH], {
    cwd: TEMP_ROOT,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: toolInput,
      ...extra
    }),
    encoding: 'utf8',
    timeout: 15000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: TEMP_ROOT,
      TAMDOMA_TEST_SPEC_ROOT: path.join(TEMP_ROOT, '.spec'),
      TAMDOMA_TEST_MODE: 'true',
      RECEIPT_STATE_LOCK: LOCK_PATH,
      RECEIPT_LOCK_COUNT_FILE: COUNT_PATH
    }
  });
}

const HANDOFF = '/.spec/orchestrator/handoffs/receipt.json';
const SESSION = 'sess-receipt';
const OTHER_SESSION = 'sess-other';
const TOOL_USE = 'tu-receipt-1';
const AGENT = 'a-receipt-1';
const RECEIPT = { status: 'forked', agentId: AGENT, taskId: 'task-receipt-1' };

console.log('Receipt One-Write Tests');
console.log('======================================\n');

test('slot bound receipt takes the hook-state lock once and releases the claim', () => {
  clearStateArtifacts();
  writeHandoff(HANDOFF, 's1', 'direct');
  const key = seedDispatch(HANDOFF, { session_id: SESSION, tool_use_id: TOOL_USE });
  const slotKey = seedSlotClaim(SESSION, TOOL_USE);
  writeLease(SESSION);

  const r = runReceipt({ skill: SLOT, args: HANDOFF }, { tool_response: RECEIPT, session_id: SESSION, tool_use_id: TOOL_USE });
  expect(r.status, 'exit: ' + r.stderr).toBe(0);
  expect(acquisitions(), 'one lock acquisition for the whole receipt').toBe(1);
  expect(getSlotDispatches()[slotKey], 'slot released inside the one write').toBeUndefined();
  const record = getDispatches()[key];
  expect(record?.agent_id, 'bound agent').toBe(AGENT);
  expect(record?.task_id, 'supplied task id kept').toBe('task-receipt-1');
  expect(record?.forked, 'fork stamp inside the one write').toBe(true);
});

test('slot refused bind takes the hook-state lock once, releases and keeps unbound ids', () => {
  clearStateArtifacts();
  writeHandoff(HANDOFF, 's2', 'blueprint');
  const key = seedDispatch(HANDOFF, { session_id: SESSION, tool_use_id: TOOL_USE, claimed_at: Date.now() });
  const slotKey = seedSlotClaim(SESSION, TOOL_USE);
  writeLease(SESSION);

  const r = runReceipt({ skill: SLOT, args: HANDOFF }, { tool_response: RECEIPT, session_id: SESSION, tool_use_id: TOOL_USE });
  expect(r.status, 'exit: ' + r.stderr).toBe(0);
  expect(getSlotDispatches()[slotKey], 'slot released on refusal').toBeUndefined();
  const record = getDispatches()[key];
  expect(record?.agent_id, 'refused bind writes no agent').toBeUndefined();
  expect(record?.unbound_agent_id, 'real ids kept for a later stop').toBe(AGENT);
  expect(record?.unbound_task_id).toBe('task-receipt-1');
  expect(record?.forked).toBe(true);
  expect(acquisitions(), 'one lock acquisition for the refused receipt').toBe(1);
});

test('slot lease-refused receipt with admission proof binds in one write', () => {
  clearStateArtifacts();
  writeHandoff(HANDOFF, 's3', 'direct');
  const key = seedDispatch(HANDOFF, { session_id: SESSION, tool_use_id: TOOL_USE });
  const slotKey = seedSlotClaim(SESSION, TOOL_USE);
  writeLease(OTHER_SESSION);

  const r = runReceipt({ skill: SLOT, args: HANDOFF }, { tool_response: RECEIPT, session_id: SESSION, tool_use_id: TOOL_USE });
  expect(r.status, 'exit: ' + r.stderr).toBe(0);
  expect(acquisitions(), 'one lock acquisition for the proof bind').toBe(1);
  expect(getSlotDispatches()[slotKey], 'slot released').toBeUndefined();
  const record = getDispatches()[key];
  expect(record?.agent_id, 'admission proof binds as today').toBe(AGENT);
  expect(record?.forked).toBe(true);
});

test('slot lease-refused receipt without proof stamps unbound ids in one write and leaves a held stop', () => {
  clearStateArtifacts();
  writeHandoff(HANDOFF, 's4', 'direct');
  const key = seedDispatch(HANDOFF, { session_id: SESSION, tool_use_id: 'tu-admission-other' });
  const slotKey = seedSlotClaim(SESSION, TOOL_USE);
  const stopKey = seedHeldStop(SESSION, AGENT, 'terminal');
  writeLease(OTHER_SESSION);

  const r = runReceipt({ skill: SLOT, args: HANDOFF }, { tool_response: RECEIPT, session_id: SESSION, tool_use_id: TOOL_USE });
  expect(r.status, 'exit: ' + r.stderr).toBe(0);
  expect(getSlotDispatches()[slotKey], 'slot released even unbound').toBeUndefined();
  const record = getDispatches()[key];
  expect(record?.agent_id, 'no admission proof: no bind').toBeUndefined();
  expect(record?.unbound_agent_id).toBe(AGENT);
  expect(record?.unbound_task_id).toBe('task-receipt-1');
  expect(record?.forked).toBe(true);
  expect(getPendingStops()[stopKey], 'held stop never drains without a bind').toBeDefined();
  expect(acquisitions(), 'one lock acquisition for the unbound receipt').toBe(1);
});

test('non-slot bound receipt takes the lock once', () => {
  clearStateArtifacts();
  writeHandoff(HANDOFF, 'n1', 'blueprint');
  const key = seedDispatch(HANDOFF, { session_id: SESSION, tool_use_id: TOOL_USE });
  writeLease(SESSION);

  const r = runReceipt({ skill: HANDOFF_SKILL, args: HANDOFF }, { tool_response: RECEIPT, session_id: SESSION, tool_use_id: TOOL_USE });
  expect(r.status, 'exit: ' + r.stderr).toBe(0);
  expect(acquisitions(), 'one lock acquisition').toBe(1);
  const record = getDispatches()[key];
  expect(record?.agent_id).toBe(AGENT);
  expect(record?.task_id).toBe('task-receipt-1');
  expect(record?.forked).toBe(true);
});

test('non-slot refused bind takes the lock once and keeps unbound ids and the held stop', () => {
  clearStateArtifacts();
  writeHandoff(HANDOFF, 'n2', 'blueprint');
  const key = seedDispatch(HANDOFF, { session_id: SESSION, tool_use_id: TOOL_USE, claimed_at: Date.now() });
  const stopKey = seedHeldStop(SESSION, AGENT, 'suspended');
  writeLease(SESSION);

  const r = runReceipt({ skill: HANDOFF_SKILL, args: HANDOFF }, { tool_response: RECEIPT, session_id: SESSION, tool_use_id: TOOL_USE });
  expect(r.status, 'exit: ' + r.stderr).toBe(0);
  const record = getDispatches()[key];
  expect(record?.agent_id, 'claimed record stays unbound').toBeUndefined();
  expect(record?.claimed_at !== undefined, 'claimed record untouched').toBe(true);
  expect(record?.unbound_agent_id).toBe(AGENT);
  expect(record?.forked).toBe(true);
  expect(getPendingStops()[stopKey], 'refused bind never drains').toBeDefined();
  expect(record?.suspended_stop, 'refused bind records no suspended stop').toBeUndefined();
  expect(acquisitions(), 'one lock acquisition').toBe(1);
});

test('non-slot lease-refused receipt with admission proof binds in one write', () => {
  clearStateArtifacts();
  writeHandoff(HANDOFF, 'n3', 'direct');
  const key = seedDispatch(HANDOFF, { session_id: SESSION, tool_use_id: TOOL_USE });
  writeLease(OTHER_SESSION);

  const r = runReceipt({ skill: HANDOFF_SKILL, args: HANDOFF }, { tool_response: RECEIPT, session_id: SESSION, tool_use_id: TOOL_USE });
  expect(r.status, 'exit: ' + r.stderr).toBe(0);
  expect(acquisitions(), 'one lock acquisition').toBe(1);
  const record = getDispatches()[key];
  expect(record?.agent_id, 'proof binds').toBe(AGENT);
  expect(record?.forked).toBe(true);
});

test('non-slot lease-refused receipt without proof stamps unbound ids in one write', () => {
  clearStateArtifacts();
  writeHandoff(HANDOFF, 'n4', 'direct');
  const key = seedDispatch(HANDOFF, { session_id: SESSION, tool_use_id: 'tu-admission-other' });
  writeLease(OTHER_SESSION);

  const r = runReceipt({ skill: HANDOFF_SKILL, args: HANDOFF }, { tool_response: RECEIPT, session_id: SESSION, tool_use_id: TOOL_USE });
  expect(r.status, 'exit: ' + r.stderr).toBe(0);
  const record = getDispatches()[key];
  expect(record?.agent_id).toBeUndefined();
  expect(record?.unbound_agent_id).toBe(AGENT);
  expect(record?.forked).toBe(true);
  expect(acquisitions(), 'one lock acquisition').toBe(1);
});

test('non-slot non-lease positional receipt binds in one write', () => {
  clearStateArtifacts();

  const r = runReceipt({ skill: POSITIONAL_SKILL, args: 'status --all' }, { tool_response: RECEIPT, session_id: SESSION, tool_use_id: TOOL_USE });
  expect(r.status, 'exit: ' + r.stderr).toBe(0);
  expect(acquisitions(), 'one lock acquisition').toBe(1);
  const record = getDispatches()['status --all'];
  expect(record?.agent_id).toBe(AGENT);
  expect(record?.forked).toBe(true);
});

test('a bound receipt drains its held stop inside the one write; suspended recording is the second acquisition', () => {
  clearStateArtifacts();
  writeHandoff(HANDOFF, 'd6', 'blueprint');
  const key = seedDispatch(HANDOFF, { session_id: SESSION, tool_use_id: TOOL_USE });
  const stopKey = seedHeldStop(SESSION, AGENT, 'suspended');
  writeLease(SESSION);

  const r = runReceipt({ skill: HANDOFF_SKILL, args: HANDOFF }, { tool_response: RECEIPT, session_id: SESSION, tool_use_id: TOOL_USE });
  expect(r.status, 'exit: ' + r.stderr).toBe(0);
  // Two acquisitions total: the receipt write holding the drain, then the
  // unchanged suspended-stop recording outside it. A separate drain write
  // would count three.
  expect(acquisitions(), 'receipt write plus suspended-stop record').toBe(2);
  const record = getDispatches()[key];
  expect(record?.agent_id).toBe(AGENT);
  expect(getPendingStops()[stopKey], 'held stop drained inside the write').toBeUndefined();
  expect(record?.suspended_stop?.rule_outcome ?? record?.suspended_stop, 'suspended stop recorded after the write').toBeDefined();
});

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
