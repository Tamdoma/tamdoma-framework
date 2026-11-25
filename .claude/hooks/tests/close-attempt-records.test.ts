import { test, expect, beforeEach, afterAll, spyOn } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

/**
 * Phase-leave deletion (phase-leave-retention): leaving a blueprint phase
 * deletes its dispatch records and its attempt records instead of
 * preserving them; records of phases in the entered slot stay. Open-phase
 * preservation paths (TTL prune, denied retirement, retry replacement)
 * still produce attempt records, which the TTL arm bounds separately.
 */

// Minimal ParsedPhase set for direct deleteBlueprintPhaseRecords calls:
// 'units' leaves, 'review' is the entered slot and survives.
function sweepPhases(): Array<Record<string, unknown>> {
  return [
    { name: 'units', skill: 'test-worker', checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null },
    { name: 'review', skill: 'test-worker', checkpoint: false, actor: null, scope: null, parallelizable: false, parallel_with: null }
  ];
}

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

function blueprintHandoff(blueprint: string, phase: string, units: string[], deliverableDir?: string): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'h-blue',
    mode: 'blueprint',
    skill: 'test-worker',
    blueprint,
    phase,
    inputs: {},
    outputs: {
      log_path: '/.spec/testing/logs/test-worker/2026-11-12-blue.md',
      ...(deliverableDir === undefined ? {} : { deliverable_dir: deliverableDir })
    },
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
    outputs: { log_path: '/.spec/testing/logs/test-worker/2026-11-12-direct.md' },
    work: { items: units.map((unit_id) => ({ unit_id })) }
  };
}

test('deleteBlueprintPhaseRecords deletes the leaving phase\'s dispatch and attempt records', () => {
  const handoffPath = writeHandoff('testing/handoffs/h-blue.json', blueprintHandoff('bp', 'units', ['u1', 'u2']));
  const key = '.spec/testing/handoffs/h-blue.json';
  const attemptKey = `${key}:1000`;
  const state: Record<string, any> = {
    skill_dispatches: {
      [key]: {
        session_id: 's-1',
        skill: 'test-worker',
        handoff_path: handoffPath,
        log_path: '/.spec/testing/logs/test-worker/2026-11-12-blue.md',
        window_key: key,
        opened_at: 1000,
        completed_at: 2000,
        failure_evidence: 'boom'
      }
    },
    attempt_records: {
      [attemptKey]: {
        dispatch_id: key,
        handoff_path: handoffPath,
        units: ['u1', 'u2'],
        opened_at: 1000,
        completed_at: 2000,
        termination: null,
        preserved_at: 2001
      }
    },
    termination_records: {
      [key]: { dispatch_id: key, task_id: 'task-1', stopped_at: '2026-10-09T00:00:00.000Z', confirmed: true }
    }
  };
  const roots = deleteBlueprintPhaseRecords(state, 'bp', sweepPhases(), 'review');
  expect(roots).toEqual([]);
  expect(state.skill_dispatches?.[key]).toBeUndefined();
  expect(state.attempt_records?.[attemptKey], 'attempt records for the leaving phase are deleted, not preserved').toBeUndefined();
});

test('the sweep is idempotent and keeps the entered slot\'s records', () => {
  const handoffPath = writeHandoff('testing/handoffs/h-blue.json', blueprintHandoff('bp', 'units', [], 'out/units'));
  const otherPath = writeHandoff('testing/handoffs/h-other.json', blueprintHandoff('bp', 'review', ['u9']));
  const key = '.spec/testing/handoffs/h-blue.json';
  const otherKey = '.spec/testing/handoffs/h-other.json';
  const state: Record<string, any> = {
    skill_dispatches: {
      [key]: {
        session_id: 's-1', skill: 'test-worker', handoff_path: handoffPath,
        log_path: '/.spec/testing/logs/test-worker/2026-11-12-blue.md', window_key: key, opened_at: 1000, completed_at: 2000
      },
      [otherKey]: {
        session_id: 's-2', skill: 'test-worker', handoff_path: otherPath,
        log_path: '/.spec/testing/logs/test-worker/2026-11-12-other.md', window_key: otherKey, opened_at: 3000
      }
    },
    attempt_records: {
      [`${otherKey}:3000`]: {
        dispatch_id: otherKey,
        handoff_path: otherPath,
        units: ['u9'],
        opened_at: 3000,
        completed_at: 3100,
        termination: null,
        preserved_at: 3101
      }
    }
  };
  expect(deleteBlueprintPhaseRecords(state, 'bp', sweepPhases(), 'review')).toEqual(['out/units']);
  expect(deleteBlueprintPhaseRecords(state, 'bp', sweepPhases(), 'review')).toEqual([]);
  expect(Object.keys(state.skill_dispatches ?? {})).toEqual([otherKey]);
  expect(state.attempt_records?.[`${otherKey}:3000`], 'entered-slot attempt survives').toBeDefined();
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
        log_path: '/.spec/testing/logs/test-worker/2026-11-12-old.md', window_key: expiredKey,
        opened_at: now - DECLARED_OUTPUT_WINDOW_TTL_MS - 2000,
        completed_at: now - DECLARED_OUTPUT_WINDOW_TTL_MS - 1000,
        failure_evidence: 'NO_LOG: returned without its log'
      },
      [freshKey]: {
        session_id: 's-new', skill: 'test-worker', handoff_path: freshPath,
        log_path: '/.spec/testing/logs/test-worker/2026-11-12-new.md', window_key: freshKey, opened_at: now
      }
    };
  });
  const freshHandoff = JSON.parse(fs.readFileSync(path.join(TEST_SPEC_ROOT, 'testing/handoffs/h-fresh.json'), 'utf8'));
  openDeclaredOutputWindow(
    '.spec/testing/handoffs/h-next.json',
    buildDeclaredOutputAuthority('.spec/testing/handoffs/h-next.json', freshHandoff),
    now,
    { session_id: 's-next', skill: 'test-worker', log_path: '/.spec/testing/logs/test-worker/2026-11-12-next.md' }
  );
  const state = readHookState(true);
  expect(state.skill_dispatches?.[expiredKey]).toBeUndefined();
  expect(state.skill_dispatches?.[freshKey]).toBeDefined();
  const preserved = Object.values((state.attempt_records ?? {}) as Record<string, any>);
  expect(preserved.length).toBe(1);
  expect(preserved[0].dispatch_id).toBe(expiredKey);
  expect(preserved[0].units).toEqual(['u-old']);
  expect(preserved[0].failure_evidence).toContain('NO_LOG: returned without its log');
});

test('unreadable handoff preserves with empty units', () => {
  const key = '.spec/testing/handoffs/h-missing.json';
  const state: Record<string, any> = {
    skill_dispatches: {
      [key]: {
        session_id: 's-1', skill: 'test-worker', handoff_path: '/.spec/testing/handoffs/h-missing.json',
        log_path: '/.spec/testing/logs/test-worker/2026-11-12-missing.md', window_key: key, opened_at: 1000
      }
    }
  };
  expect(deleteBlueprintPhaseRecords(state, 'bp', sweepPhases(), 'review')).toEqual([]);
  mutateHookStateStrict((live: Record<string, any>) => {
    live.skill_dispatches = state.skill_dispatches;
  });
  const now = Date.now();
  openDeclaredOutputWindow(
    '.spec/testing/handoffs/h-next.json',
    { handoff_path: '.spec/testing/handoffs/h-next.json', exact_paths: [], directory_roots: [], business_paths: [] },
    now,
    { session_id: 's-next', skill: 'test-worker', log_path: '/.spec/testing/logs/test-worker/2026-11-12-next.md' }
  );
  const live = readHookState(true);
  const entries = Object.entries((live.attempt_records ?? {}) as Record<string, any>);
  expect(entries.length).toBe(1);
  // Non-blueprint record with an old opened_at prunes by TTL; the handoff is
  // unreadable so no units are attributed. The fresh attempt survives the
  // TTL arm under its horizon; the leaf's arm deletes it only after one TTL.
  expect(entries[0][1].units).toEqual([]);
});


test('same-handoff attempts are preserved mid-phase; a failed attempt survives close, a clean one leaves', () => {
  const { finalizeDispatch, recordDispatchFailure, recordTermination } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
  const handoffPath: string = writeHandoff('testing/handoffs/retry-blue.json', blueprintHandoff('bp', 'units', ['u1', 'u2']));
  const key: string = '.spec/testing/handoffs/retry-blue.json';
  const authority: ReturnType<typeof buildDeclaredOutputAuthority> = buildDeclaredOutputAuthority(handoffPath, parseHandoffFile(handoffPath)!.handoff);
  openDeclaredOutputWindow(key, authority, 1000, {
    session_id: 's-first', skill: 'test-worker', log_path: '/.spec/testing/logs/test-worker/2026-11-12-blue.md'
  });
  recordDispatchFailure(key, 'first attempt failed', 1500, false);
  finalizeDispatch(key, undefined, 2000);
  recordTermination(key, { dispatch_id: key, task_id: 'task-first', stopped_at: '2026-10-09T00:00:00.000Z', confirmed: true });
  openDeclaredOutputWindow(key, authority, 3000, {
    session_id: 's-retry', skill: 'test-worker', log_path: '/.spec/testing/logs/test-worker/2026-11-12-blue.md'
  });
  finalizeDispatch(key, undefined, 4000);
  const midPhase = readHookState(true);
  expect(midPhase.attempt_records![key + ':1000'], 'replaced attempt preserved while the phase is open').toBeDefined();
  expect(midPhase.attempt_records![key + ':1000'].termination!.task_id).toBe('task-first');
  mutateHookStateStrict((state: import('../infrastructure/hook-state').HookStateData) => {
    deleteBlueprintPhaseRecords(state, 'bp', sweepPhases(), 'review');
  });
  const state: import('../infrastructure/hook-state').HookStateData = readHookState(true);
  // copy-decision-replay criterion 4: the failed attempt stays on the
  // record past its phase's close; the clean retry's record leaves.
  expect(state.attempt_records?.[key + ':1000'], 'failed attempt outlives the phase').toBeDefined();
  expect(state.attempt_records?.[key + ':1000'].failure_evidence).toContain('first attempt failed');
  expect(state.attempt_records?.[key + ':3000'], 'clean attempt leaves with the phase').toBeUndefined();
  expect(state.skill_dispatches).toBeUndefined();
});

// gate-rerun-supersede criterion 4: finalizeDispatch stamps completed_at
// only when the record has none or when the outcome changes. A same-outcome
// recheck keeps the original stamp (a restamp would push the record's close
// time past a gate rerun's opened_at and break supersession ordering); an
// outcome change restamps because residue-triage reads it.
test('finalizeDispatch keeps completed_at on same-outcome recheck, restamps on outcome change', () => {
  const { finalizeDispatch } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
  const handoffPath: string = writeHandoff('testing/handoffs/recheck-stamp.json', blueprintHandoff('bp', 'units', ['u1']));
  const key: string = '.spec/testing/handoffs/recheck-stamp.json';
  const authority: ReturnType<typeof buildDeclaredOutputAuthority> = buildDeclaredOutputAuthority(handoffPath, parseHandoffFile(handoffPath)!.handoff);
  openDeclaredOutputWindow(key, authority, 1000, {
    session_id: 's-stamp', skill: 'test-worker', log_path: '/.spec/testing/logs/test-worker/2026-11-12-stamp.md'
  });
  finalizeDispatch(key, undefined, 2000, 'blocked');
  finalizeDispatch(key, undefined, 3000, 'blocked');
  let record = readHookState(true).skill_dispatches![key];
  expect(record.completed_at, 'same-outcome recheck must keep the first completed_at').toBe(2000);
  expect(record.completion_outcome).toBe('blocked');
  finalizeDispatch(key, undefined, 4000, 'passed');
  record = readHookState(true).skill_dispatches![key];
  expect(record.completed_at, 'outcome change must restamp completed_at').toBe(4000);
  expect(record.completion_outcome).toBe('passed');
});

test('a termination bound to an earlier attempt never lands on a later attempt\'s history', () => {
  const { finalizeDispatch, recordTermination, recordDispatchFailure } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
  const handoffPath: string = writeHandoff('testing/handoffs/retry-bound.json', blueprintHandoff('bp', 'units', ['u1']));
  const key: string = '.spec/testing/handoffs/retry-bound.json';
  const authority: ReturnType<typeof buildDeclaredOutputAuthority> = buildDeclaredOutputAuthority(handoffPath, parseHandoffFile(handoffPath)!.handoff);
  openDeclaredOutputWindow(key, authority, 1000, {
    session_id: 's-first', skill: 'test-worker', log_path: '/.spec/testing/logs/test-worker/2026-11-12-blue.md'
  });
  recordDispatchFailure(key, 'killed run: session s-first ended', 1500, true);
  finalizeDispatch(key, undefined, 2000);
  // The close binds its termination to attempt s-first@1000.
  mutateHookStateStrict((state: Record<string, any>) => {
    state.termination_records = state.termination_records || {};
    state.termination_records[key] = {
      dispatch_id: key,
      task_id: 'task-first',
      stopped_at: '2026-10-09T00:00:00.000Z',
      confirmed: true,
      attempt: { session_id: 's-first', opened_at: 1000 }
    };
  });
  openDeclaredOutputWindow(key, authority, 3000, {
    session_id: 's-retry', skill: 'test-worker', log_path: '/.spec/testing/logs/test-worker/2026-11-12-blue.md'
  });
  finalizeDispatch(key, undefined, 4000);
  const state = readHookState(true);
  expect(state.attempt_records![key + ':1000'].termination!.task_id).toBe('task-first');
  expect(state.attempt_records![key + ':3000'].termination, 'retry attempt must not inherit the bound termination').toBeNull();
});

test('recordTermination stamps the attempt binding from the live record', () => {
  const { recordTermination } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const { parseHandoffFile } = require('../infrastructure/handoff') as typeof import('../infrastructure/handoff');
  const handoffPath: string = writeHandoff('testing/handoffs/bound-stamp.json', blueprintHandoff('bp', 'units', ['u1']));
  const key: string = '.spec/testing/handoffs/bound-stamp.json';
  const authority: ReturnType<typeof buildDeclaredOutputAuthority> = buildDeclaredOutputAuthority(handoffPath, parseHandoffFile(handoffPath)!.handoff);
  openDeclaredOutputWindow(key, authority, 5000, {
    session_id: 's-live', skill: 'test-worker', log_path: '/.spec/testing/logs/test-worker/2026-11-12-blue.md', tool_use_id: 'tu-live'
  });
  recordTermination(key, { dispatch_id: key, task_id: 'task-live', stopped_at: '2026-10-09T00:00:00.000Z', confirmed: true });
  const term = readHookState(true).termination_records![key];
  expect(term.attempt).toEqual({ session_id: 's-live', opened_at: 5000, tool_use_id: 'tu-live' });
});

test('same-args direct receipt preserves the replaced attempt through TTL cleanup', () => {
  const { bindDispatchAgent } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const handoffPath: string = writeHandoff('testing/handoffs/retry-direct.json', directHandoff(['u1']));
  const key: string = '.spec/testing/handoffs/retry-direct.json';
  mutateHookStateStrict((state: import('../infrastructure/hook-state').HookStateData) => {
    state.skill_dispatches = {
      [key]: {
        session_id: 's-first', skill: 'test-worker', handoff_path: handoffPath,
        log_path: '/.spec/testing/logs/test-worker/2026-11-12-direct.md', window_key: key,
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
  const { collectDeniedDispatches, reconcileDeniedDispatchesInState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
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
        log_path: '/.spec/testing/logs/test-worker/2026-11-12-direct.md', window_key: key, tool_use_id: 'tu-denied',
        opened_at: 1000, caller_transcript_path: transcript,
        scan_position: positionAt(transcript, 0)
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
    reconcileDeniedDispatchesInState(state, collectDeniedDispatches({ sessionId: 'sess-denied' })));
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

// Denied-dispatch single-pass scan (denied-scan-single-pass leaf, criteria
// 1-4): one reconcile resolves every record's calling transcript in a single
// streamed pass per file instead of one pass per record.

const SINGLE_SESSION = 'sess-single';

function positionAt(filePath: string, byte: number): Record<string, unknown> {
  const st = fs.statSync(filePath);
  return { path: filePath, byte, dev: st.dev, ino: st.ino };
}

function dispatchRecord(handoffPath: string, key: string, fields: Record<string, unknown>): Record<string, unknown> {
  const caller = fields.caller_transcript_path;
  // The position binds the resolved calling transcript: an agent-lane
  // caller's tool_result lands in its derived agent file, matching
  // callingTranscriptPath.
  const resolved = typeof caller === 'string' && typeof fields.caller_agent_id === 'string'
    ? path.join(path.dirname(caller), SINGLE_SESSION, 'subagents', 'agent-' + fields.caller_agent_id + '.jsonl')
    : caller;
  return {
    session_id: SINGLE_SESSION, skill: 'test-worker', handoff_path: handoffPath,
    log_path: '/.spec/testing/logs/test-worker/2026-11-12-direct.md', window_key: key, opened_at: 1000,
    // Records admitted under transcript-positions carry a scan position bound
    // to their calling transcript; byte 0 stands in for the admission stamp.
    ...(typeof resolved === 'string' && fs.existsSync(resolved)
      ? { transcript_path: resolved, scan_position: positionAt(resolved, 0) }
      : {}),
    ...fields
  };
}

// A user entry whose tool_result carries the host's denial stamp; a null kind
// writes an unstamped result.
function resultEntry(toolUseId: string, kind: string | null, sessionId: string): string {
  return JSON.stringify({
    type: 'user',
    sessionId,
    version: '2.1.302',
    ...(kind === null ? {} : { toolDenialKind: kind }),
    message: {
      role: 'user',
      content: [{ type: 'tool_result', content: 'result', is_error: kind !== null, tool_use_id: toolUseId }]
    }
  });
}

function writeTranscriptLines(fileName: string, lines: string[]): string {
  const filePath = path.join(TEMP_ROOT, '.temp', fileName);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, lines.join('\n') + '\n');
  return filePath;
}

function opensFor(spy: ReturnType<typeof spyOn>, transcript: string): number {
  return spy.mock.calls.filter((call: unknown[]) => call[0] === transcript).length;
}

test('a reconcile over records sharing one calling transcript opens that file once', () => {
  const { collectDeniedDispatches, reconcileDeniedDispatchesInState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const transcript = writeTranscriptLines('single-pass.jsonl',
    Array.from({ length: 12 }, (_, i) => resultEntry('tu-shared-' + i, 'permission-rule', SINGLE_SESSION)));
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = {};
    for (let i = 0; i < 12; i++) {
      const key = '.spec/testing/handoffs/shared-' + i + '.json';
      state.skill_dispatches[key] = dispatchRecord('/.spec/testing/handoffs/shared-' + i + '.json', key, {
        tool_use_id: 'tu-shared-' + i, caller_transcript_path: transcript
      });
    }
  });

  const spy = spyOn(fs, 'openSync');
  let report = { retired: 0, conflicts: [] as { key: string; kind: string }[] };
  let opens = 0;
  try {
    const collected = collectDeniedDispatches({ sessionId: SINGLE_SESSION });
    opens = opensFor(spy, transcript);
    report = mutateHookStateStrict((state: Record<string, any>) =>
      reconcileDeniedDispatchesInState(state, collected));
  } finally {
    spy.mockRestore();
  }
  expect(opens, 'one streamed pass per distinct calling transcript').toBe(1);
  expect(report.retired).toBe(12);
});

test('one reconcile decides every record the way the per-record check did', () => {
  const { collectDeniedDispatches, reconcileDeniedDispatchesInState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const transcript = writeTranscriptLines('mixed-batch.jsonl', [
    resultEntry('tu-denied', 'user-rejected', SINGLE_SESSION),
    resultEntry('tu-unstamped', null, SINGLE_SESSION),
    resultEntry('tu-unstamped', 'permission-rule', SINGLE_SESSION),
    resultEntry('tu-conflict', 'automode-blocked', SINGLE_SESSION),
    // A stamped result in another session: only the candidate session filter
    // keeps this record, so removing the filter turns the case red.
    resultEntry('tu-other', 'permission-rule', 'sess-other')
  ]);
  const keys = {
    denied: '.spec/testing/handoffs/m-denied.json',
    unstamped: '.spec/testing/handoffs/m-unstamped.json',
    pending: '.spec/testing/handoffs/m-pending.json',
    other: '.spec/testing/handoffs/m-other.json',
    conflict: '.spec/testing/handoffs/m-conflict.json'
  };
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = {
      [keys.denied]: dispatchRecord('/.spec/testing/handoffs/m-denied.json', keys.denied, {
        tool_use_id: 'tu-denied', caller_transcript_path: transcript
      }),
      [keys.unstamped]: dispatchRecord('/.spec/testing/handoffs/m-unstamped.json', keys.unstamped, {
        tool_use_id: 'tu-unstamped', caller_transcript_path: transcript
      }),
      [keys.pending]: dispatchRecord('/.spec/testing/handoffs/m-pending.json', keys.pending, {
        tool_use_id: 'tu-pending', caller_transcript_path: transcript
      }),
      [keys.other]: { ...dispatchRecord('/.spec/testing/handoffs/m-other.json', keys.other, {
        tool_use_id: 'tu-other', caller_transcript_path: transcript
      }), session_id: 'sess-other' },
      [keys.conflict]: dispatchRecord('/.spec/testing/handoffs/m-conflict.json', keys.conflict, {
        tool_use_id: 'tu-conflict', caller_transcript_path: transcript, claimed_at: 1100
      })
    };
    state.active_declared_output_windows = {
      [keys.denied]: { handoff_path: keys.denied, exact_paths: [], directory_roots: [], opened_at: 1000, expires_at: 2000 }
    };
    state.slot_dispatches = {
      [SINGLE_SESSION + ':meta-batch-slot-1']: { session_id: SINGLE_SESSION, slot: 'meta-batch-slot-1', worker: 'test-worker', handoff_path: keys.denied, tool_use_id: 'tu-denied', claimed_at: 1100 }
    };
  });

  const report = mutateHookStateStrict((state: Record<string, any>) =>
    reconcileDeniedDispatchesInState(state, collectDeniedDispatches({ sessionId: SINGLE_SESSION })));

  expect(report.retired).toBe(1);
  expect(report.conflicts).toEqual([{ key: keys.conflict, kind: 'automode-blocked' }]);
  const state = readHookState(true);
  expect(state.skill_dispatches ?? {}).not.toHaveProperty(keys.denied);
  expect(state.attempt_records![keys.denied + ':1000'].not_started).toBe('denied');
  expect(state.attempt_records![keys.denied + ':1000'].denial_kind).toBe('user-rejected');
  expect(state.active_declared_output_windows ?? {}, 'window released').not.toHaveProperty(keys.denied);
  expect(state.slot_dispatches ?? {}, 'claim released').toEqual({});
  expect(state.skill_dispatches![keys.unstamped], 'unstamped first result keeps the record').toBeDefined();
  expect(state.skill_dispatches![keys.pending], 'no result yet keeps the record').toBeDefined();
  expect(state.skill_dispatches![keys.other], 'other session kept under the session filter').toBeDefined();
  expect(state.skill_dispatches![keys.conflict], 'conflicted record kept').toBeDefined();
});

test('records resolved to different calling transcripts are each decided from their own file', () => {
  const { collectDeniedDispatches, reconcileDeniedDispatchesInState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const mainTranscript = writeTranscriptLines('caller-main.jsonl', [
    resultEntry('tu-main', 'permission-rule', SINGLE_SESSION)
  ]);
  const nestedTranscript = path.join(path.dirname(mainTranscript), SINGLE_SESSION, 'subagents', 'agent-agent-1.jsonl');
  fs.mkdirSync(path.dirname(nestedTranscript), { recursive: true });
  fs.writeFileSync(nestedTranscript, resultEntry('tu-nested', 'automode-unavailable', SINGLE_SESSION) + '\n');
  const mainKey = '.spec/testing/handoffs/t-main.json';
  const nestedKey = '.spec/testing/handoffs/t-nested.json';
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = {
      [mainKey]: dispatchRecord('/.spec/testing/handoffs/t-main.json', mainKey, {
        tool_use_id: 'tu-main', caller_transcript_path: mainTranscript
      }),
      [nestedKey]: dispatchRecord('/.spec/testing/handoffs/t-nested.json', nestedKey, {
        tool_use_id: 'tu-nested', caller_transcript_path: mainTranscript, caller_agent_id: 'agent-1'
      })
    };
  });

  const spy = spyOn(fs, 'openSync');
  let report = { retired: 0, conflicts: [] as { key: string; kind: string }[] };
  let mainOpens = 0;
  let nestedOpens = 0;
  try {
    const collected = collectDeniedDispatches();
    mainOpens = opensFor(spy, mainTranscript);
    nestedOpens = opensFor(spy, nestedTranscript);
    report = mutateHookStateStrict((state: Record<string, any>) =>
      reconcileDeniedDispatchesInState(state, collected));
  } finally {
    spy.mockRestore();
  }
  expect(mainOpens, 'main caller transcript read once').toBe(1);
  expect(nestedOpens, 'nested agent transcript read once').toBe(1);
  expect(report.retired).toBe(2);
  const state = readHookState(true);
  expect(state.skill_dispatches ?? {}).not.toHaveProperty(mainKey);
  expect(state.skill_dispatches ?? {}).not.toHaveProperty(nestedKey);
  expect(state.attempt_records![nestedKey + ':1000'].denial_kind).toBe('automode-unavailable');
});

test('an unreadable calling transcript keeps its records while other files still decide', () => {
  const { collectDeniedDispatches, reconcileDeniedDispatchesInState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
  const readable = writeTranscriptLines('readable.jsonl', [resultEntry('tu-ok', 'permission-rule', SINGLE_SESSION)]);
  const missing = path.join(TEMP_ROOT, '.temp', 'missing-transcript.jsonl');
  const okKey = '.spec/testing/handoffs/u-ok.json';
  const deadKey = '.spec/testing/handoffs/u-dead.json';
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = {
      [deadKey]: dispatchRecord('/.spec/testing/handoffs/u-dead.json', deadKey, {
        tool_use_id: 'tu-dead', caller_transcript_path: missing
      }),
      [okKey]: dispatchRecord('/.spec/testing/handoffs/u-ok.json', okKey, {
        tool_use_id: 'tu-ok', caller_transcript_path: readable
      })
    };
  });

  const report = mutateHookStateStrict((state: Record<string, any>) =>
    reconcileDeniedDispatchesInState(state, collectDeniedDispatches()));

  expect(report.retired).toBe(1);
  const state = readHookState(true);
  expect(state.skill_dispatches![deadKey], 'record with unreadable transcript kept').toBeDefined();
  expect(state.skill_dispatches ?? {}).not.toHaveProperty(okKey);
});
