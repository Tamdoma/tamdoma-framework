import { test, expect, beforeEach, afterAll } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

/**
 * Attempt-record preservation (phase-close-obligations U1, AC6): the
 * hot-registry deletions preserve each removed dispatch record into
 * append-only attempt_records before deleting it.
 */

const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'close-attempt-records-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;

const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths');
const { resetWorkspaceCache, setTestSpecRoot } = require('../infrastructure/paths');
const {
  DECLARED_OUTPUT_WINDOW_TTL_MS,
  buildDeclaredOutputAuthority,
  invalidateCache,
  mutateHookStateStrict,
  openDeclaredOutputWindow,
  readHookState,
  resetState
} = require('../infrastructure/hook-state');
const { deleteBlueprintPhaseRecords } = require('../infrastructure/hook-state-checkpoint');

setTestSpecRoot(TEST_SPEC_ROOT);

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

beforeEach(() => {
  resetRepoRootCache();
  resetWorkspaceCache();
  setTestSpecRoot(TEST_SPEC_ROOT);
  invalidateCache();
  resetState();
});

function writeHandoff(rel: string, handoff: Record<string, unknown>): string {
  const abs = path.join(TEST_SPEC_ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(handoff, null, 2));
  return '/.spec/' + rel;
}

function blueprintHandoff(blueprint: string, phase: string, units: string[]): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'h-blue',
    mode: 'blueprint',
    skill: 'test-worker',
    blueprint,
    phase,
    inputs: {},
    outputs: { log_path: '/.spec/testing/logs/blue.md' },
    work: { items: units.map((unit_id) => ({ unit_id })) }
  };
}

function directHandoff(units: string[]): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'h-direct',
    mode: 'direct',
    skill: 'test-worker',
    inputs: {},
    outputs: { log_path: '/.spec/testing/logs/direct.md' },
    work: { items: units.map((unit_id) => ({ unit_id })) }
  };
}

test('deleteBlueprintPhaseRecords preserves each deleted record before deleting it', () => {
  const handoffPath = writeHandoff('testing/handoffs/h-blue.json', blueprintHandoff('bp', 'units', ['u1', 'u2']));
  const key = '.spec/testing/handoffs/h-blue.json';
  const termination = { dispatch_id: key, task_id: 'task-1', stopped_at: '2026-10-09T00:00:00.000Z', confirmed: true };
  const state: Record<string, any> = {
    skill_dispatches: {
      [key]: {
        session_id: 's-1',
        skill: 'test-worker',
        handoff_path: handoffPath,
        log_path: '/.spec/testing/logs/blue.md',
        window_key: key,
        opened_at: 1000,
        completed_at: 2000,
        failure_evidence: 'boom'
      }
    },
    termination_records: { [key]: termination }
  };
  const deleted = deleteBlueprintPhaseRecords(state, 'bp', 'units');
  expect(deleted).toEqual([key]);
  expect(state.skill_dispatches ?? {}).not.toHaveProperty(key);
  const entry = state.attempt_records?.[`${key}:1000`];
  expect(entry).toBeDefined();
  expect(entry.dispatch_id).toBe(key);
  expect(entry.handoff_path).toBe(handoffPath);
  expect(entry.units).toEqual(['u1', 'u2']);
  expect(entry.opened_at).toBe(1000);
  expect(entry.completed_at).toBe(2000);
  expect(entry.failure_evidence).toBe('boom');
  expect(entry.termination).toEqual(termination);
});

test('preservation is idempotent and leaves other phases alone', () => {
  const handoffPath = writeHandoff('testing/handoffs/h-blue.json', blueprintHandoff('bp', 'units', ['u1']));
  const otherPath = writeHandoff('testing/handoffs/h-other.json', blueprintHandoff('bp', 'review', ['u9']));
  const key = '.spec/testing/handoffs/h-blue.json';
  const otherKey = '.spec/testing/handoffs/h-other.json';
  const state: Record<string, any> = {
    skill_dispatches: {
      [key]: {
        session_id: 's-1', skill: 'test-worker', handoff_path: handoffPath,
        log_path: '/.spec/testing/logs/blue.md', window_key: key, opened_at: 1000, completed_at: 2000
      },
      [otherKey]: {
        session_id: 's-2', skill: 'test-worker', handoff_path: otherPath,
        log_path: '/.spec/testing/logs/other.md', window_key: otherKey, opened_at: 3000
      }
    }
  };
  expect(deleteBlueprintPhaseRecords(state, 'bp', 'units')).toEqual([key]);
  expect(deleteBlueprintPhaseRecords(state, 'bp', 'units')).toEqual([]);
  expect(Object.keys(state.attempt_records ?? {})).toEqual([`${key}:1000`]);
  expect(state.attempt_records[`${key}:1000`].termination).toBeNull();
  expect(Object.keys(state.skill_dispatches ?? {})).toEqual([otherKey]);
});

test('TTL prune preserves expired records and keeps fresh ones live', () => {
  const now = Date.now();
  const expiredPath = writeHandoff('testing/handoffs/h-expired.json', directHandoff(['u-old']));
  const freshPath = writeHandoff('testing/handoffs/h-fresh.json', directHandoff(['u-new']));
  const expiredKey = '.spec/testing/handoffs/h-expired.json';
  const freshKey = '.spec/testing/handoffs/h-fresh.json';
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = {
      [expiredKey]: {
        session_id: 's-old', skill: 'test-worker', handoff_path: expiredPath,
        log_path: '/.spec/testing/logs/old.md', window_key: expiredKey,
        opened_at: now - DECLARED_OUTPUT_WINDOW_TTL_MS - 2000,
        completed_at: now - DECLARED_OUTPUT_WINDOW_TTL_MS - 1000,
        failure_evidence: 'killed run: no log on disk'
      },
      [freshKey]: {
        session_id: 's-new', skill: 'test-worker', handoff_path: freshPath,
        log_path: '/.spec/testing/logs/new.md', window_key: freshKey, opened_at: now
      }
    };
  });
  const freshHandoff = JSON.parse(fs.readFileSync(path.join(TEST_SPEC_ROOT, 'testing/handoffs/h-fresh.json'), 'utf8'));
  openDeclaredOutputWindow(
    '.spec/testing/handoffs/h-next.json',
    buildDeclaredOutputAuthority('.spec/testing/handoffs/h-next.json', freshHandoff),
    now,
    { session_id: 's-next', skill: 'test-worker', log_path: '/.spec/testing/logs/next.md' }
  );
  const state = readHookState(true);
  expect(state.skill_dispatches?.[expiredKey]).toBeUndefined();
  expect(state.skill_dispatches?.[freshKey]).toBeDefined();
  const preserved = Object.values((state.attempt_records ?? {}) as Record<string, any>);
  expect(preserved.length).toBe(1);
  expect(preserved[0].dispatch_id).toBe(expiredKey);
  expect(preserved[0].units).toEqual(['u-old']);
  expect(preserved[0].failure_evidence).toContain('killed run');
});

test('unreadable handoff preserves with empty units', () => {
  const key = '.spec/testing/handoffs/h-missing.json';
  const state: Record<string, any> = {
    skill_dispatches: {
      [key]: {
        session_id: 's-1', skill: 'test-worker', handoff_path: '/.spec/testing/handoffs/h-missing.json',
        log_path: '/.spec/testing/logs/missing.md', window_key: key, opened_at: 1000
      }
    }
  };
  expect(deleteBlueprintPhaseRecords(state, 'bp', 'units')).toEqual([]);
  mutateHookStateStrict((live: Record<string, any>) => {
    live.skill_dispatches = state.skill_dispatches;
  });
  const now = Date.now();
  openDeclaredOutputWindow(
    '.spec/testing/handoffs/h-next.json',
    { handoff_path: '.spec/testing/handoffs/h-next.json', exact_paths: [], directory_roots: [], business_paths: [] },
    now + DECLARED_OUTPUT_WINDOW_TTL_MS + 5000,
    { session_id: 's-next', skill: 'test-worker', log_path: '/.spec/testing/logs/next.md' }
  );
  const live = readHookState(true);
  const entries = Object.entries((live.attempt_records ?? {}) as Record<string, any>);
  expect(entries.length).toBe(1);
  // Non-blueprint record with an old opened_at prunes by TTL; the handoff is
  // unreadable so no units are attributed.
  expect(entries[0][1].units).toEqual([]);
});


test('same-handoff admission preserves both attempts after close cleanup', () => {
  const { finalizeDispatch, recordDispatchFailure, recordTermination } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
  const handoffPath: string = writeHandoff('testing/handoffs/retry-blue.json', blueprintHandoff('bp', 'units', ['u1', 'u2']));
  const key: string = '.spec/testing/handoffs/retry-blue.json';
  const authority: ReturnType<typeof buildDeclaredOutputAuthority> = buildDeclaredOutputAuthority(handoffPath, parseHandoffFile(handoffPath)!.handoff);
  openDeclaredOutputWindow(key, authority, 1000, {
    session_id: 's-first', skill: 'test-worker', log_path: '/.spec/testing/logs/blue.md'
  });
  recordDispatchFailure(key, 'first attempt failed', 1500, false);
  finalizeDispatch(key, undefined, 2000);
  recordTermination(key, { dispatch_id: key, task_id: 'task-first', stopped_at: '2026-10-09T00:00:00.000Z', confirmed: true });
  openDeclaredOutputWindow(key, authority, 3000, {
    session_id: 's-retry', skill: 'test-worker', log_path: '/.spec/testing/logs/blue.md'
  });
  finalizeDispatch(key, undefined, 4000);
  mutateHookStateStrict((state: import('../infrastructure/hook-state').HookStateData) => {
    deleteBlueprintPhaseRecords(state, 'bp', 'units');
  });
  const state: import('../infrastructure/hook-state').HookStateData = readHookState(true);
  expect(state.attempt_records![key + ':1000']).toBeDefined();
  expect(state.attempt_records![key + ':1000'].units).toEqual(['u1', 'u2']);
  expect(state.attempt_records![key + ':1000'].failure_evidence).toBe('first attempt failed');
  expect(state.attempt_records![key + ':1000'].completed_at).toBe(2000);
  expect(state.attempt_records![key + ':1000'].termination!.task_id).toBe('task-first');
  expect(state.attempt_records![key + ':3000'].completed_at).toBe(4000);
  expect(state.skill_dispatches).toBeUndefined();
});

test('same-args direct receipt preserves the replaced attempt through TTL cleanup', () => {
  const { bindDispatchAgent } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const handoffPath: string = writeHandoff('testing/handoffs/retry-direct.json', directHandoff(['u1']));
  const key: string = '.spec/testing/handoffs/retry-direct.json';
  mutateHookStateStrict((state: import('../infrastructure/hook-state').HookStateData) => {
    state.skill_dispatches = {
      [key]: {
        session_id: 's-first', skill: 'test-worker', handoff_path: handoffPath,
        log_path: '/.spec/testing/logs/direct.md', window_key: key,
        opened_at: 1000, claimed_at: 1500, completed_at: 2000,
        failure_evidence: 'first direct attempt failed'
      }
    };
  });
  expect(bindDispatchAgent(key, { agent_id: 'agent-retry' }, 3000).status).toBe('bound');
  expect(readHookState(true).attempt_records).toBeDefined();
  expect(readHookState(true).attempt_records![key + ':1000'].failure_evidence).toBe('first direct attempt failed');
  openDeclaredOutputWindow('next.json', { handoff_path: 'next.json', exact_paths: [], directory_roots: [] },
    3000 + DECLARED_OUTPUT_WINDOW_TTL_MS + 1,
    { session_id: 's-next', skill: 'test-worker', log_path: '' });
  const state: import('../infrastructure/hook-state').HookStateData = readHookState(true);
  expect(state.attempt_records![key + ':1000'].units).toEqual(['u1']);
  expect(state.attempt_records![key + ':3000'].opened_at).toBe(3000);
  expect(state.skill_dispatches![key]).toBeUndefined();
});

// Denied-dispatch retirement (denied-dispatch leaf, criteria 1, 3, 7): the
// one identity-checked mutation keeps the attempt as not-started evidence
// with the denial kind and releases that attempt's window and slot claim.
test('retirement keeps the denied attempt as not-started evidence and releases its window and claim', () => {
  const { reconcileDeniedDispatchesInState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const handoffPath = writeHandoff('testing/handoffs/denied.json', directHandoff(['u-denied']));
  const key = '.spec/testing/handoffs/denied.json';
  const transcript = path.join(TEMP_ROOT, '.temp', 'denied-transcript.jsonl');
  fs.mkdirSync(path.dirname(transcript), { recursive: true });
  fs.writeFileSync(transcript, [
    JSON.stringify({ type: 'assistant', sessionId: 'sess-denied', version: '2.1.302', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'tu-denied', name: 'Skill', input: {} }] } }),
    JSON.stringify({ type: 'user', sessionId: 'sess-denied', version: '2.1.302', toolDenialKind: 'automode-blocked', message: { role: 'user', content: [{ type: 'tool_result', content: 'denied', is_error: true, tool_use_id: 'tu-denied' }] } })
  ].join('\n') + '\n');
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = {
      [key]: {
        session_id: 'sess-denied', skill: 'test-worker', handoff_path: handoffPath,
        log_path: '/.spec/testing/logs/direct.md', window_key: key, tool_use_id: 'tu-denied',
        opened_at: 1000, caller_transcript_path: transcript
      }
    };
    state.active_declared_output_windows = {
      [key]: { handoff_path: handoffPath, exact_paths: [], directory_roots: [], opened_at: 1000, expires_at: 2000 }
    };
    state.slot_dispatches = {
      'sess-denied:meta-batch-slot-1': { session_id: 'sess-denied', slot: 'meta-batch-slot-1', worker: 'test-worker', handoff_path: key, tool_use_id: 'tu-denied', claimed_at: 1100 },
      'sess-denied:meta-batch-slot-2': { session_id: 'sess-denied', slot: 'meta-batch-slot-2', worker: 'test-worker', handoff_path: 'other.json', tool_use_id: 'tu-other', claimed_at: 1100 }
    };
  });

  const report = mutateHookStateStrict((state: Record<string, any>) =>
    reconcileDeniedDispatchesInState(state, { sessionId: 'sess-denied' }));
  expect(report.conflicts, 'no conflicts on a clean denial').toEqual([]);
  const state = readHookState(true);
  const attempt = state.attempt_records![key + ':1000'];
  expect(attempt).toBeDefined();
  expect(attempt.not_started).toBe('denied');
  expect(attempt.denial_kind).toBe('automode-blocked');
  expect(attempt.completed_at, 'never counts as completed work').toBeUndefined();
  expect(state.skill_dispatches ?? {}, 'record retired').not.toHaveProperty(key);
  expect(state.active_declared_output_windows ?? {}, 'window released').not.toHaveProperty(key);
  expect(state.slot_dispatches!['sess-denied:meta-batch-slot-1'], 'matching claim released').toBeUndefined();
  expect(state.slot_dispatches!['sess-denied:meta-batch-slot-2'], 'another attempt\'s claim untouched').toBeDefined();
});
