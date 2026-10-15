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
const invalidateCache = hookCore.invalidateCache;
const readHookState = hookCore.readHookState;
const writeHookState = hookCore.writeHookState;
const mutateHookStateStrict = hookCore.mutateHookStateStrict;
const DECLARED_OUTPUT_WINDOW_TTL_MS = hookFacade.DECLARED_OUTPUT_WINDOW_TTL_MS;
const SLOT_SKILL_PATTERN = (hookFacade as unknown as Record<string, unknown>).SLOT_SKILL_PATTERN;
const isSlotSkillName = (hookFacade as unknown as Record<string, (name: string) => boolean>).isSlotSkillName;
const claimSlotDispatch = (hookFacade as unknown as Record<string, (input: { session_id: string; slot: string; worker: string; handoff_path: string; tool_use_id?: string }) => void>).claimSlotDispatch;
const releaseSlotDispatch = (hookFacade as unknown as Record<string, (sessionId: string, slot: string) => void>).releaseSlotDispatch;
const resolveDispatchIdentity = (hookFacade as unknown as Record<string, (sessionId: string | null, invokedSkill: string) => string>).resolveDispatchIdentity;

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
    log: '/.spec/orchestrator/logs/slot-' + label + '.md',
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

function claimViaPretool(sessionId: string, slot: string, worker: string, label: string, toolUseIds: string[]): ReturnType<typeof spawnSync> {
  const p = pathsFor(label);
  writeHandoff(p.handoff, p.log, p.deliverable, label, worker);
  removeLog(p.log);
  const transcript = writeTranscript(sessionId, toolUseIds);
  return runPretool(slot, p.handoff, { session_id: sessionId, tool_use_id: toolUseIds[toolUseIds.length - 1], transcript_path: transcript });
}

function runPretool(skillName: string, args: string, opts: { session_id?: string; tool_use_id?: string; transcript_path?: string } = {}): ReturnType<typeof spawnSync> {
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

test('claim then resolve returns worker', () => {
  clearStateArtifacts();
  expect(typeof SLOT_SKILL_PATTERN, 'pattern exported').toBe('object');
  expect(isSlotSkillName(SLOT), 'slot matches').toBe(true);
  expect(isSlotSkillName(WORKER), 'worker does not match').toBe(false);
  claimSlotDispatch({ session_id: 'sess-unit-1', slot: SLOT, worker: WORKER, handoff_path: '/.spec/h.json' });
  expect(resolveDispatchIdentity('sess-unit-1', SLOT), 'resolve returns worker').toBe(WORKER);
}, { timeout: 30000 });

test('second claim same slot session throws naming slot', () => {
  clearStateArtifacts();
  claimSlotDispatch({ session_id: 'sess-unit-2', slot: SLOT, worker: WORKER, handoff_path: '/.spec/h.json' });
  let message = '';
  try {
    claimSlotDispatch({ session_id: 'sess-unit-2', slot: SLOT, worker: WORKER, handoff_path: '/.spec/h2.json' });
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message.length > 0, 'second claim throws').toBe(true);
  expect(message.includes(SLOT), 'throw names slot: ' + message).toBe(true);
}, { timeout: 30000 });

test('release frees slot', () => {
  clearStateArtifacts();
  claimSlotDispatch({ session_id: 'sess-unit-3', slot: SLOT, worker: WORKER, handoff_path: '/.spec/h.json' });
  releaseSlotDispatch('sess-unit-3', SLOT);
  expect(resolveDispatchIdentity('sess-unit-3', SLOT), 'released resolves to itself').toBe(SLOT);
  claimSlotDispatch({ session_id: 'sess-unit-3', slot: SLOT, worker: WORKER, handoff_path: '/.spec/h.json' });
  expect(resolveDispatchIdentity('sess-unit-3', SLOT), 'reclaim returns worker').toBe(WORKER);
}, { timeout: 30000 });

test('unmapped slot resolves to itself', () => {
  clearStateArtifacts();
  expect(resolveDispatchIdentity('sess-unit-4', SLOT), 'no mapping returns slot').toBe(SLOT);
  expect(resolveDispatchIdentity(null, SLOT), 'null session returns slot').toBe(SLOT);
  expect(resolveDispatchIdentity('sess-unit-4', WORKER), 'non-slot returns itself').toBe(WORKER);
}, { timeout: 30000 });

test('ttl prune expires old records', () => {
  clearStateArtifacts();
  const now = Date.now();
  mutateHookStateStrict((state: import('../infrastructure/hook-state-core').HookStateData) => {
    state.slot_dispatches = {
      'sess-old:meta-batch-slot-2': {
        session_id: 'sess-old',
        slot: 'meta-batch-slot-2',
        worker: WORKER,
        handoff_path: '/.spec/old.json',
        claimed_at: now - DECLARED_OUTPUT_WINDOW_TTL_MS - 1000
      }
    };
  });
  claimSlotDispatch({ session_id: 'sess-new', slot: SLOT, worker: WORKER, handoff_path: '/.spec/new.json' });
  const dispatches = getSlotDispatches();
  expect(dispatches['sess-old:meta-batch-slot-2'], 'expired pruned').toBe(undefined);
  expect(dispatches['sess-new:' + SLOT] !== undefined, 'fresh kept').toBe(true);
}, { timeout: 30000 });

test('preserveStrictOwnedState keeps key across legacy write', () => {
  clearStateArtifacts();
  claimSlotDispatch({ session_id: 'sess-unit-6', slot: SLOT, worker: WORKER, handoff_path: '/.spec/h.json' });
  writeHookState({});
  const dispatches = getSlotDispatches();
  expect(dispatches['sess-unit-6:' + SLOT] !== undefined, 'slot preserved').toBe(true);
  expect(dispatches['sess-unit-6:' + SLOT].worker, 'worker preserved').toBe(WORKER);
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
  expect(record.worker, 'worker recorded').toBe(WORKER);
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
  const combined = (second.stderr || '') + (second.stdout || '');
  expect(combined.includes(SLOT), 'block names slot: ' + combined).toBe(true);
}, { timeout: 60000 });

test('spawn slot without session blocked on skill mismatch', () => {
  clearStateArtifacts();
  const p = pathsFor('unmapped');
  writeHandoff(p.handoff, p.log, p.deliverable, 'slot-unmapped');
  removeLog(p.log);
  const pre = runPretool(SLOT, p.handoff);
  expect(pre.status, 'unmapped blocked').toBe(2);
  const combined = (pre.stderr || '') + (pre.stdout || '');
  expect(combined.includes('Handoff skill mismatch'), 'mismatch error: ' + combined).toBe(true);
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
  const combined = (sixth.stderr || '') + (sixth.stdout || '');
  expect(/claim cap/i.test(combined), 'refusal mentions the claim cap: ' + combined).toBe(true);
  const dispatches = getSlotDispatches();
  expect(Object.keys(dispatches).filter((k) => k.startsWith(sessionId + ':')).length, 'exactly five live claims').toBe(5);
  expect(dispatches[sessionId + ':meta-batch-slot-8'], 'refused claim leaves no record').toBe(undefined);
}, { timeout: 120000 });

test('release after completion and after failure restores session capacity', () => {
  clearStateArtifacts();
  const sessionId = 'sess-release';
  for (let i = 1; i <= 5; i++) {
    claimSlotDispatch({ session_id: sessionId, slot: 'meta-batch-slot-' + i, worker: WORKER, handoff_path: '/.spec/r' + i + '.json' });
  }
  // Completion path: skill-completion releases the slot key.
  releaseSlotDispatch(sessionId, 'meta-batch-slot-1');
  claimSlotDispatch({ session_id: sessionId, slot: 'meta-batch-slot-6', worker: SONNET_WORKER, handoff_path: '/.spec/r6.json' });
  expect(getSlotDispatches()[sessionId + ':meta-batch-slot-6'], 'claim after completion release admitted').not.toBe(undefined);
  // Failure path: pretool-skill catch releases the same key shape.
  releaseSlotDispatch(sessionId, 'meta-batch-slot-6');
  claimSlotDispatch({ session_id: sessionId, slot: 'meta-batch-slot-7', worker: SONNET_WORKER, handoff_path: '/.spec/r7.json' });
  expect(getSlotDispatches()[sessionId + ':meta-batch-slot-7'], 'claim after failure release admitted').not.toBe(undefined);
}, { timeout: 30000 });

test('occupied slot stays refused inside the claim mutation while the session is under cap', () => {
  clearStateArtifacts();
  claimSlotDispatch({ session_id: 'sess-b', slot: SLOT, worker: WORKER, handoff_path: '/.spec/h.json' });
  claimSlotDispatch({ session_id: 'sess-b', slot: 'meta-batch-slot-2', worker: WORKER, handoff_path: '/.spec/h2.json' });
  let message = '';
  try {
    claimSlotDispatch({ session_id: 'sess-b', slot: SLOT, worker: WORKER, handoff_path: '/.spec/h3.json' });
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
  const combined = (res.stderr || '') + (res.stdout || '');
  expect(combined.includes('pin'), 'block explains the pin mismatch: ' + combined).toBe(true);
  expect(getSlotDispatches()['sess-wrong-group:meta-batch-slot-6'], 'blocked dispatch left no claim record').toBe(undefined);
}, { timeout: 60000 });

afterAll(() => {
  clearStateArtifacts();
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});







