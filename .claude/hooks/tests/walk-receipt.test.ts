import { test, expect, afterAll } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';

const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'walk-receipt-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');

const { buildWalkReceipt, latestCompletedPhaseDispatch, walkReceiptPath } = require('../infrastructure/walk-receipt');

function writeHandoff(file: string, handoff: Record<string, unknown>): string {
  const abs = path.join(TEMP_ROOT, '.spec', 'handoffs', file);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff));
  return '/.spec/handoffs/' + file;
}

function blueprintHandoffPath(file: string, skill = 'dev-worker', blueprint = 'bp-a', phase = 'units'): string {
  return writeHandoff(file, {
    $schema: 'handoff-v1',
    id: file,
    mode: 'blueprint',
    skill,
    blueprint,
    phase,
    inputs: {},
    outputs: { log_path: '/.spec/logs/' + file + '.log' }
  });
}

function record(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    session_id: 's1',
    skill: 'dev-worker',
    handoff_path: blueprintHandoffPath('h-default.json'),
    log_path: '/.spec/logs/default.log',
    window_key: 'w1',
    opened_at: 100,
    completed_at: 200,
    ...over
  };
}

function snapshot(over: Record<string, unknown> = {}) {
  return {
    path: path.join(TEMP_ROOT, '.spec', 'workspaces', 'ws1', 'orchestrator', 'state.md'),
    mode: 'blueprint',
    workflowState: 'ready',
    blueprint: 'bp-a',
    phase: 'done',
    currentPhaseIndex: 1,
    phaseEnteredAt: 50,
    blueprintBindings: { offer_slug: 'offer-a' },
    selectedExtensionIds: [],
    ...over
  };
}

test('buildWalkReceipt returns null without blueprint-mode records', () => {
  expect(buildWalkReceipt({ skill_dispatches: {} }, snapshot())).toBeNull();
  expect(buildWalkReceipt({}, snapshot())).toBeNull();
  const nonBlueprint = record({ handoff_path: writeHandoff('solo.json', { id: 'solo', skill: 'x', inputs: {}, outputs: {} }) });
  expect(buildWalkReceipt({ skill_dispatches: { k: nonBlueprint } }, snapshot())).toBeNull();
  const missing = record({ handoff_path: '/.spec/handoffs/nope.json' });
  expect(buildWalkReceipt({ skill_dispatches: { k: missing } }, snapshot())).toBeNull();
});

test('buildWalkReceipt assembles previous-walk fields and dispatches', () => {
  const h1 = blueprintHandoffPath('h1.json', 'dev-worker', 'bp-a', 'units');
  const h2 = blueprintHandoffPath('h2.json', 'dev-review', 'bp-a', 'review');
  const state = {
    skill_dispatches: {
      'k-one': record({ skill: 'dev-worker', handoff_path: h1, log_path: '/.spec/logs/1.log', opened_at: 300, completed_at: 400 }),
      'k-two': record({ skill: 'dev-review', handoff_path: h2, log_path: '/.spec/logs/2.log', opened_at: 100, completed_at: 600 })
    },
    step_commits: ['abc123', 'def456']
  };
  const receipt = buildWalkReceipt(state, snapshot({ phase: 'review', workflowState: 'phase_review' }));
  expect(receipt).not.toBeNull();
  expect(receipt.schema).toBe('walk-receipt-v1');
  expect(receipt.blueprint).toBe('bp-a');
  expect(receipt.bindings).toEqual({ offer_slug: 'offer-a' });
  expect(receipt.phase).toBe('review');
  expect(receipt.workflow_state).toBe('phase_review');
  expect(receipt.finished).toBe(false);
  expect(receipt.step_commits).toEqual(['abc123', 'def456']);
  expect(typeof receipt.written_at).toBe('string');
  expect(receipt.dispatches).toHaveLength(2);
  const first = receipt.dispatches.find((d: any) => d.key === 'k-one');
  expect(first).toEqual({ key: 'k-one', skill: 'dev-worker', handoff_path: h1, log_path: '/.spec/logs/1.log', opened_at: 300, completed_at: 400 });
});

test('buildWalkReceipt carries an unfinished record without a completed_at stamp', () => {
  const h = blueprintHandoffPath('h-unfinished.json');
  const state = {
    skill_dispatches: {
      'k-open': record({ handoff_path: h, opened_at: 500, completed_at: undefined }),
      'k-done': record({ handoff_path: h, opened_at: 100, completed_at: 700 })
    }
  };
  const receipt = buildWalkReceipt(state, snapshot({ phase: 'completed' }));
  expect(receipt.dispatches).toHaveLength(2);
  const open = receipt.dispatches.find((d: any) => d.key === 'k-open');
  expect('completed_at' in open).toBe(false);
  const done = receipt.dispatches.find((d: any) => d.key === 'k-done');
  expect(done.completed_at).toBe(700);
});

test('finished is true only when phase is completed', () => {
  const h = blueprintHandoffPath('h3.json');
  const state = { skill_dispatches: { k: record({ handoff_path: h }) } };
  const done = buildWalkReceipt(state, snapshot({ phase: 'completed' }));
  expect(done.finished).toBe(true);
  expect(done.phase).toBe('completed');
  const open = buildWalkReceipt(state, snapshot({ phase: 'units' }));
  expect(open.finished).toBe(false);
});

test('latestCompletedPhaseDispatch returns the latest completed record for the phase', () => {
  const h1 = blueprintHandoffPath('latest-1.json', 'dev-worker', 'bp-a', 'units');
  const h2 = blueprintHandoffPath('latest-2.json', 'dev-worker', 'bp-a', 'units');
  const other = blueprintHandoffPath('latest-3.json', 'dev-worker', 'bp-a', 'review');
  const state = {
    skill_dispatches: {
      'k-old': record({ handoff_path: h1, opened_at: 100, completed_at: 200 }),
      'k-new': record({ handoff_path: h2, opened_at: 300, completed_at: 400 }),
      'k-open': record({ handoff_path: h1, opened_at: 500, completed_at: undefined }),
      'k-other': record({ handoff_path: other, opened_at: 600, completed_at: 700 })
    }
  };
  const latest = latestCompletedPhaseDispatch(state, 'bp-a', 'units');
  expect(latest?.windowKey).toBe('k-new');
  expect(latest?.handoff.phase).toBe('units');
  expect(latestCompletedPhaseDispatch(state, 'bp-a', 'missing')).toBeNull();
  expect(latestCompletedPhaseDispatch({ skill_dispatches: {} }, 'bp-a', 'units')).toBeNull();
});

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

test('walkReceiptPath joins sanitized segments under walks/', () => {
  const dir = path.join(TEMP_ROOT, '.spec', 'workspaces', 'ws1', 'orchestrator');
  const p = walkReceiptPath(dir, 'bp-a', { offer_slug: 'offer-a' }, 111);
  expect(p).toBe(path.join(dir, 'walks', 'bp-a', 'offer-a', '111.json'));

  const multi = walkReceiptPath(dir, 'bp-a', { offer_slug: 'offer-a', region: 'eu-1' }, 222);
  expect(multi).toBe(path.join(dir, 'walks', 'bp-a', 'offer-a+eu-1', '222.json'));

  const adversarial = walkReceiptPath(dir, 'bp-a', { offer_slug: '../../etc/Offer A/' }, 333);
  expect(adversarial).toBe(path.join(dir, 'walks', 'bp-a', '------etc-Offer-A-', '333.json'));
  expect(adversarial.startsWith(dir)).toBe(true);
});
