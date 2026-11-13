/**
 * Transcript positions (transcript-positions leaf, criteria 1-6): reconcile
 * and collision reads consume only bytes appended since the stored position,
 * half-written lines wait, shrink/replacement invalidates, records without a
 * valid position block only their scoped admissions, and the outside-hooks
 * reconcile command reconstructs every position-less record once.
 */

import { test, expect, beforeEach, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { countTranscriptReads } from './harness/transcript-read-counter';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'transcript-positions-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;

const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths');
const { resetWorkspaceCache, setTestSpecRoot } = require('../infrastructure/paths');
const {
  invalidateCache,
  mutateHookStateStrict,
  openDeclaredOutputWindow,
  readHookState,
  resetState
} = require('../infrastructure/hook-state');

setTestSpecRoot(TEST_SPEC_ROOT);

const SESSION = 'sess-pos';
const COMMAND_NAME = 'reconcile-transcript-positions.ts';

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

const { collectDeniedDispatches, reconcileDeniedDispatchesInState, claimSlotDispatch } =
  require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');

function assistantToolUse(toolUseId: string, sessionId: string = SESSION): string {
  return JSON.stringify({
    type: 'assistant',
    sessionId,
    message: { role: 'assistant', content: [{ type: 'tool_use', id: toolUseId, name: 'Skill', input: {} }] }
  });
}

function resultLine(toolUseId: string, kind: string | null, sessionId: string = SESSION): string {
  return JSON.stringify({
    type: 'user',
    sessionId,
    ...(kind === null ? {} : { toolDenialKind: kind }),
    message: { role: 'user', content: [{ type: 'tool_result', content: 'r', is_error: kind !== null, tool_use_id: toolUseId }] }
  });
}

function transcriptFor(name: string, lines: string[]): string {
  const filePath = path.join(TEMP_ROOT, '.temp', 'transcripts', name + '.jsonl');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, lines.join('\n') + '\n');
  return filePath;
}

function posAt(filePath: string, byte: number): Record<string, unknown> {
  const st = fs.statSync(filePath);
  return { path: filePath, byte, dev: st.dev, ino: st.ino };
}

// The same-key retry refusal only fires for blueprint-mode records: write a
// blueprint handoff at the record's handoff_path before seeding.
function writeBlueprintHandoff(key: string): void {
  const abs = path.join(TEMP_ROOT, key);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify({
    $schema: 'handoff-v1',
    id: key,
    mode: 'blueprint',
    skill: 'test-worker',
    blueprint: 'bp',
    phase: 'units',
    inputs: {},
    outputs: { log_path: '/.spec/testing/logs/test-worker/2026-11-12-blue.md' },
    work: { items: [{ unit_id: 'u1' }] }
  }));
}

function seedRecord(key: string, fields: Record<string, unknown>): void {
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[key] = {
      session_id: SESSION,
      skill: 'test-worker',
      handoff_path: '/' + key,
      log_path: '/.spec/testing/logs/' + key + '.md',
      window_key: key,
      opened_at: 1000,
      ...fields
    };
  });
}

function applyCollected(collected: unknown): { retired: number; conflicts: { key: string; kind: string }[] } {
  return mutateHookStateStrict((state: Record<string, any>) =>
    reconcileDeniedDispatchesInState(state, collected as never));
}

function scanPositionOf(key: string): Record<string, unknown> | undefined {
  return (readHookState(true).skill_dispatches?.[key] as Record<string, any> | undefined)?.scan_position;
}

// ============================================================================
// Criterion 2 (bounded reads) + criterion 1 (same verdicts)
// ============================================================================

test('admission reconcile reads only the appended tail for a positioned record', () => {
  const key = '.spec/testing/handoffs/tail.json';
  const filler = Array.from({ length: 40 }, (_, i) => assistantToolUse('tu-pad-' + i));
  const transcript = transcriptFor('tail', filler);
  seedRecord(key, {
    tool_use_id: 'tu-tail',
    caller_transcript_path: transcript,
    scan_position: posAt(transcript, fs.statSync(transcript).size)
  });
  const tail = resultLine('tu-tail', 'permission-rule') + '\n';
  fs.appendFileSync(transcript, tail);
  const size = fs.statSync(transcript).size;

  const counter = countTranscriptReads();
  let report: { retired: number; conflicts: { key: string; kind: string }[] } = { retired: -1, conflicts: [] };
  try {
    const collected = collectDeniedDispatches({ sessionId: SESSION });
    expect(counter.bytesFor(transcript), 'reads bounded by the appended tail, not the file')
      .toBeLessThan(size / 2);
    expect(counter.bytesFor(transcript), 'at least the tail is consumed').toBeGreaterThan(0);
    report = applyCollected(collected);
  } finally {
    counter.restore();
  }
  expect(report.retired, 'the appended denial retires the record').toBe(1);
  expect(readHookState(true).skill_dispatches?.[key], 'record retired').toBeUndefined();
  const attempt = Object.values(readHookState(true).attempt_records ?? {})[0] as Record<string, any>;
  expect(attempt.not_started).toBe('denied');
});

test('a positioned claim\'s collision check reads only the appended tail and releases it', () => {
  const key = SESSION + ':meta-batch-slot-1';
  const filler = Array.from({ length: 1000 }, (_, i) => assistantToolUse('tu-pad-c' + i));
  const transcript = transcriptFor('claim-tail', filler);
  mutateHookStateStrict((state: Record<string, any>) => {
    state.slot_dispatches = {
      [key]: {
        session_id: SESSION, slot: 'meta-batch-slot-1', handoff_path: '/.spec/old.json',
        tool_use_id: 'tu-old', claimed_at: Date.now(),
        transcript_path: transcript,
        scan_position: posAt(transcript, fs.statSync(transcript).size)
      }
    };
  });
  // A real admission's transcript always carries the call's own tool_use
  // line; the admission stamp's backward window finds it there.
  const tail = assistantToolUse('tu-new') + '\n' + resultLine('tu-old', null) + '\n';
  fs.appendFileSync(transcript, tail);
  const size = fs.statSync(transcript).size;

  const counter = countTranscriptReads();
  let bytesRead = 0;
  try {
    claimSlotDispatch({ session_id: SESSION, slot: 'meta-batch-slot-1', handoff_path: '/.spec/new.json', tool_use_id: 'tu-new', transcript_path: transcript });
    bytesRead = counter.bytesFor(transcript);
  } finally {
    counter.restore();
  }
  expect(bytesRead, 'collision read + stamp bounded by one window and the tail').toBeLessThan(size / 2);
  const claim = (readHookState(true).slot_dispatches ?? {})[key] as Record<string, any>;
  expect(claim?.tool_use_id, 'ended claim replaced by the colliding admission').toBe('tu-new');
});

test('phase-close collect reads only the appended tail', () => {
  const key = '.spec/testing/handoffs/close-tail.json';
  const filler = Array.from({ length: 40 }, (_, i) => assistantToolUse('tu-pad-d' + i));
  const transcript = transcriptFor('close-tail', filler);
  seedRecord(key, {
    tool_use_id: 'tu-close',
    caller_transcript_path: transcript,
    scan_position: posAt(transcript, fs.statSync(transcript).size)
  });
  const tail = resultLine('tu-close', 'user-rejected') + '\n';
  fs.appendFileSync(transcript, tail);
  const size = fs.statSync(transcript).size;

  const counter = countTranscriptReads();
  try {
    const collected = collectDeniedDispatches();
    expect(counter.bytesFor(transcript), 'close collect bounded by the tail').toBeLessThan(size / 2);
    const report = applyCollected(collected);
    expect(report.retired).toBe(1);
  } finally {
    counter.restore();
  }
});

test('a reconcile with no appended bytes reads nothing and still advances nothing', () => {
  const key = '.spec/testing/handoffs/empty-tail.json';
  const transcript = transcriptFor('empty-tail', [assistantToolUse('tu-empty')]);
  seedRecord(key, {
    tool_use_id: 'tu-empty',
    caller_transcript_path: transcript,
    scan_position: posAt(transcript, fs.statSync(transcript).size)
  });
  const counter = countTranscriptReads();
  try {
    const report = applyCollected(collectDeniedDispatches({ sessionId: SESSION }));
    expect(report.retired).toBe(0);
  } finally {
    counter.restore();
  }
  expect(counter.bytesFor(transcript), 'empty tail reads zero bytes').toBe(0);
  expect(readHookState(true).skill_dispatches?.[key], 'record kept').toBeDefined();
});

// ============================================================================
// Criterion 3 (half-written lines)
// ============================================================================

test('a half-written last line is not consumed; the completed line resolves on the next read', () => {
  const key = '.spec/testing/handoffs/half.json';
  const transcript = transcriptFor('half', [assistantToolUse('tu-half')]);
  const position = fs.statSync(transcript).size;
  seedRecord(key, {
    tool_use_id: 'tu-half',
    caller_transcript_path: transcript,
    scan_position: posAt(transcript, position)
  });
  const full = resultLine('tu-half', 'permission-rule') + '\n';
  const split = Math.floor(full.length / 2);
  fs.appendFileSync(transcript, full.slice(0, split));

  const first = applyCollected(collectDeniedDispatches({ sessionId: SESSION }));
  expect(first.retired, 'fragment never resolves').toBe(0);
  const kept = scanPositionOf(key);
  expect(kept?.byte, 'position never advances past the incomplete line').toBe(position);

  fs.appendFileSync(transcript, full.slice(split));
  const second = applyCollected(collectDeniedDispatches({ sessionId: SESSION }));
  expect(second.retired, 'completed line resolves on the next read').toBe(1);
  expect(readHookState(true).skill_dispatches?.[key], 'retired once complete').toBeUndefined();
});

test('an admission position stamped mid-line re-reads the completed line', () => {
  const key = '.spec/testing/handoffs/midline.json';
  const call = assistantToolUse('tu-mid') + '\n';
  const partial = JSON.stringify({ type: 'assistant', sessionId: SESSION, partial: true }).slice(0, 20);
  const filePath = path.join(TEMP_ROOT, '.temp', 'transcripts', 'midline.jsonl');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  // The Skill call entry is complete; the transcript then ends inside the
  // next line, so the admission stamp lands mid-line.
  fs.writeFileSync(filePath, call + partial);
  const position = fs.statSync(filePath).size;
  seedRecord(key, {
    tool_use_id: 'tu-mid',
    caller_transcript_path: filePath,
    scan_position: posAt(filePath, position)
  });
  fs.appendFileSync(filePath, ',"rest":true}\n' + resultLine('tu-mid', 'permission-rule') + '\n');

  const report = applyCollected(collectDeniedDispatches({ sessionId: SESSION }));
  expect(report.retired, 'the completed mid-line fragment is re-read and resolves').toBe(1);
});

// ============================================================================
// Criterion 4 (shrink / replacement invalidation)
// ============================================================================

test('a shrunk transcript invalidates the stored position; a same-key retry names the reconcile command', () => {
  const key = '.spec/testing/handoffs/shrunk.json';
  const transcript = transcriptFor('shrunk', [assistantToolUse('tu-shrink'), resultLine('tu-shrink', 'permission-rule')]);
  writeBlueprintHandoff(key);
  seedRecord(key, {
    tool_use_id: 'tu-shrink',
    caller_transcript_path: transcript,
    scan_position: posAt(transcript, fs.statSync(transcript).size)
  });
  const size = fs.statSync(transcript).size;
  fs.truncateSync(transcript, Math.floor(size / 2));

  const report = applyCollected(collectDeniedDispatches({ sessionId: SESSION }));
  expect(report.retired, 'stale position resolves nothing').toBe(0);
  expect(readHookState(true).skill_dispatches?.[key], 'record kept for the reconcile command').toBeDefined();

  let message = '';
  try {
    openDeclaredOutputWindow(key, {
      handoff_path: '/' + key, exact_paths: [], directory_roots: []
    }, Date.now(), {
      session_id: SESSION, skill: 'test-worker', log_path: '/.spec/l.md', tool_use_id: 'tu-retry'
    });
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message, 'same-key retry refused').not.toBe('');
  expect(message.includes(COMMAND_NAME), 'refusal names the reconcile command: ' + message).toBe(true);
});

test('a replaced transcript invalidates the stored position; the stale offset never resolves the record', () => {
  const key = '.spec/testing/handoffs/replaced.json';
  const transcript = transcriptFor('replaced', [assistantToolUse('tu-rep')]);
  const position = fs.statSync(transcript).size;
  writeBlueprintHandoff(key);
  seedRecord(key, {
    tool_use_id: 'tu-rep',
    caller_transcript_path: transcript,
    scan_position: posAt(transcript, position)
  });
  // Replace at the same path (fresh inode): the new file holds a denial for
  // the same id BEFORE the stale offset, so only a stale-offset read could
  // resolve it.
  fs.rmSync(transcript);
  fs.writeFileSync(transcript, resultLine('tu-rep', 'permission-rule') + '\n');

  const report = applyCollected(collectDeniedDispatches({ sessionId: SESSION }));
  expect(report.retired, 'stale position never resolves the record').toBe(0);
  const record = readHookState(true).skill_dispatches?.[key] as Record<string, any> | undefined;
  expect(record, 'record kept for the reconcile command').toBeDefined();
  const attempts = Object.values(readHookState(true).attempt_records ?? {}) as Array<Record<string, any>>;
  expect(attempts.some((a) => a.not_started === 'denied'), 'no denial resolved from the stale offset').toBe(false);

  let message = '';
  try {
    openDeclaredOutputWindow(key, {
      handoff_path: '/' + key, exact_paths: [], directory_roots: []
    }, Date.now(), {
      session_id: SESSION, skill: 'test-worker', log_path: '/.spec/l.md', tool_use_id: 'tu-retry'
    });
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message.includes(COMMAND_NAME), 'same-key retry names the command: ' + message).toBe(true);
});

test('a replaced transcript keeps a held claim\'s collision check refused, naming the command', () => {
  const key = SESSION + ':meta-batch-slot-2';
  const transcript = transcriptFor('claim-replaced', [assistantToolUse('tu-claim-old')]);
  const position = fs.statSync(transcript).size;
  mutateHookStateStrict((state: Record<string, any>) => {
    state.slot_dispatches = {
      [key]: {
        session_id: SESSION, slot: 'meta-batch-slot-2', handoff_path: '/.spec/old.json',
        tool_use_id: 'tu-claim-old', claimed_at: Date.now(),
        transcript_path: transcript,
        scan_position: posAt(transcript, position)
      }
    };
  });
  // Replaced file carrying an "ended" result for the held id: only a stale
  // read could free this claim.
  fs.rmSync(transcript);
  fs.writeFileSync(transcript, resultLine('tu-claim-old', null) + '\n');

  let message = '';
  try {
    claimSlotDispatch({ session_id: SESSION, slot: 'meta-batch-slot-2', handoff_path: '/.spec/new.json', tool_use_id: 'tu-new', transcript_path: transcript });
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message, 'collision refused').not.toBe('');
  expect(message.includes(COMMAND_NAME), 'refusal names the command: ' + message).toBe(true);
  expect((readHookState(true).slot_dispatches ?? {})[key]?.tool_use_id, 'held claim never released from a stale read').toBe('tu-claim-old');
});

// ============================================================================
// Criterion 5 (blocking scope)
// ============================================================================

test('an unpositioned record blocks only a same-key retry and is never read by other reconciles', () => {
  const key = '.spec/testing/handoffs/unpositioned.json';
  const transcript = transcriptFor('unpositioned', [resultLine('tu-unpos', 'permission-rule')]);
  writeBlueprintHandoff(key);
  seedRecord(key, {
    tool_use_id: 'tu-unpos',
    caller_transcript_path: transcript
    // no scan_position: a legacy record awaiting the reconcile command
  });
  const otherKey = '.spec/testing/handoffs/unrelated.json';
  const otherTranscript = transcriptFor('unrelated-t', [assistantToolUse('tu-other')]);
  seedRecord(otherKey, {
    tool_use_id: 'tu-other',
    caller_transcript_path: otherTranscript,
    scan_position: posAt(otherTranscript, 0)
  });

  // A reconcile for this session examines the positioned record and never
  // opens the unpositioned record's transcript.
  const counter = countTranscriptReads();
  let report: { retired: number; conflicts: { key: string; kind: string }[] } = { retired: -1, conflicts: [] };
  try {
    const collected = collectDeniedDispatches({ sessionId: SESSION });
    expect(counter.bytesFor(transcript), 'unpositioned record\'s history is never read').toBe(0);
    report = applyCollected(collected);
  } finally {
    counter.restore();
  }
  expect(report.retired, 'unpositioned record is not reconciled at admission').toBe(0);
  expect(readHookState(true).skill_dispatches?.[key], 'unpositioned record kept').toBeDefined();

  // The same-key retry is refused naming the command.
  let message = '';
  try {
    openDeclaredOutputWindow(key, {
      handoff_path: '/' + key, exact_paths: [], directory_roots: []
    }, Date.now(), {
      session_id: SESSION, skill: 'test-worker', log_path: '/.spec/l.md', tool_use_id: 'tu-retry'
    });
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message.includes(COMMAND_NAME), 'same-key retry names the command: ' + message).toBe(true);

  // An unrelated admission proceeds without touching the blocked record.
  openDeclaredOutputWindow('.spec/testing/handoffs/fresh.json', {
    handoff_path: '/.spec/testing/handoffs/fresh.json', exact_paths: [], directory_roots: []
  }, Date.now(), {
    session_id: SESSION, skill: 'test-worker', log_path: '/.spec/l2.md', tool_use_id: 'tu-fresh'
  });
  expect(readHookState(true).skill_dispatches?.['.spec/testing/handoffs/fresh.json'], 'unrelated admission proceeds').toBeDefined();
});

test('an unpositioned claim refuses a claim on its slot naming the command; a null-path claim stays plain occupied', () => {
  const claimTranscript = transcriptFor('claim-unpos', [assistantToolUse('tu-held')]);
  const heldKey = SESSION + ':meta-batch-slot-3';
  const nullKey = SESSION + ':meta-batch-slot-4';
  mutateHookStateStrict((state: Record<string, any>) => {
    state.slot_dispatches = {
      [heldKey]: {
        session_id: SESSION, slot: 'meta-batch-slot-3', handoff_path: '/.spec/h.json',
        tool_use_id: 'tu-held', claimed_at: Date.now(), transcript_path: claimTranscript
      },
      [nullKey]: {
        session_id: SESSION, slot: 'meta-batch-slot-4', handoff_path: '/.spec/h2.json',
        tool_use_id: 'tu-held-null', claimed_at: Date.now(), transcript_path: null
      }
    };
  });

  let message = '';
  try {
    claimSlotDispatch({ session_id: SESSION, slot: 'meta-batch-slot-3', handoff_path: '/.spec/h3.json', tool_use_id: 'tu-c3', transcript_path: claimTranscript });
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message.includes(COMMAND_NAME), 'claim on its slot names the command: ' + message).toBe(true);

  message = '';
  try {
    claimSlotDispatch({ session_id: SESSION, slot: 'meta-batch-slot-4', handoff_path: '/.spec/h4.json', tool_use_id: 'tu-c4' });
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message, 'null-path claim still refuses').not.toBe('');
  expect(message.includes('occupied'), 'null-path claim is plain occupied: ' + message).toBe(true);
  expect(message.includes(COMMAND_NAME), 'no command can reconcile a path-less claim').toBe(false);
});

test('an unpositioned claim counting toward the session cap makes the refusal name the command', () => {
  const transcript = transcriptFor('cap-unpos', [assistantToolUse('tu-cap-held')]);
  mutateHookStateStrict((state: Record<string, any>) => {
    state.slot_dispatches = {
      [SESSION + ':meta-batch-slot-1']: { session_id: SESSION, slot: 'meta-batch-slot-1', handoff_path: '/.spec/a.json', tool_use_id: 'tu-1', claimed_at: Date.now(), transcript_path: null },
      [SESSION + ':meta-batch-slot-2']: { session_id: SESSION, slot: 'meta-batch-slot-2', handoff_path: '/.spec/b.json', tool_use_id: 'tu-2', claimed_at: Date.now(), transcript_path: null },
      [SESSION + ':meta-batch-slot-3']: { session_id: SESSION, slot: 'meta-batch-slot-3', handoff_path: '/.spec/c.json', tool_use_id: 'tu-3', claimed_at: Date.now(), transcript_path: null },
      [SESSION + ':meta-batch-slot-4']: { session_id: SESSION, slot: 'meta-batch-slot-4', handoff_path: '/.spec/d.json', tool_use_id: 'tu-4', claimed_at: Date.now(), transcript_path: null },
      [SESSION + ':meta-batch-slot-5']: {
        session_id: SESSION, slot: 'meta-batch-slot-5', handoff_path: '/.spec/e.json',
        tool_use_id: 'tu-cap-held', claimed_at: Date.now(), transcript_path: transcript
      }
    };
  });
  let message = '';
  try {
    claimSlotDispatch({ session_id: SESSION, slot: 'meta-batch-slot-6', handoff_path: '/.spec/f.json', tool_use_id: 'tu-6', transcript_path: transcript });
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message.includes('cap'), 'cap refusal: ' + message).toBe(true);
  expect(message.includes(COMMAND_NAME), 'cap refusal names the command for the unreconciled claim: ' + message).toBe(true);
});

test('a claim stamped by claimSlotDispatch carries its transcript path and position', () => {
  const transcript = transcriptFor('stamp', [assistantToolUse('tu-stamp')]);
  claimSlotDispatch({ session_id: SESSION, slot: 'meta-batch-slot-1', handoff_path: '/.spec/s.json', tool_use_id: 'tu-stamp', transcript_path: transcript });
  const claim = (readHookState(true).slot_dispatches ?? {})[SESSION + ':meta-batch-slot-1'] as Record<string, any>;
  expect(claim.transcript_path, 'claim records the claim-time transcript path').toBe(transcript);
  expect(claim.scan_position?.path, 'claim position binds the transcript').toBe(transcript);
  expect(claim.scan_position?.byte, 'claim position is stamped at claim time').toBe(fs.statSync(transcript).size);
});

test('a claim made without a transcript path records the absence', () => {
  claimSlotDispatch({ session_id: SESSION, slot: 'meta-batch-slot-1', handoff_path: '/.spec/s.json', tool_use_id: 'tu-nopath' });
  const claim = (readHookState(true).slot_dispatches ?? {})[SESSION + ':meta-batch-slot-1'] as Record<string, any>;
  expect(claim.transcript_path, 'absence is stored explicitly').toBe(null);
  expect(claim.scan_position, 'no position without a path').toBeUndefined();
});

// ============================================================================
// Criterion 6 (outside-hooks reconcile command)
// ============================================================================

test('the reconcile command reconstructs every position-less record and claim once', () => {
  // Legacy dispatch record: no position, a denial stamped in its transcript.
  const recordKey = '.spec/testing/handoffs/legacy.json';
  const recordTranscript = transcriptFor('legacy-record', [resultLine('tu-legacy', 'permission-rule')]);
  seedRecord(recordKey, {
    tool_use_id: 'tu-legacy',
    caller_transcript_path: recordTranscript
  });
  mutateHookStateStrict((state: Record<string, any>) => {
    state.active_declared_output_windows = {
      [recordKey]: { handoff_path: '/' + recordKey, exact_paths: [], directory_roots: [], opened_at: 1, expires_at: Date.now() + 60000 }
    };
  });
  // Legacy claim stamped with its claim-time transcript path: ended result.
  const claimTranscript = transcriptFor('legacy-claim', [resultLine('tu-claim-legacy', null)]);
  const claimKey = SESSION + ':meta-batch-slot-7';
  const nullClaimKey = SESSION + ':meta-batch-slot-8';
  const absentClaimKey = SESSION + ':meta-batch-slot-9';
  mutateHookStateStrict((state: Record<string, any>) => {
    state.slot_dispatches = {
      [claimKey]: { session_id: SESSION, slot: 'meta-batch-slot-7', handoff_path: '/.spec/lc.json', tool_use_id: 'tu-claim-legacy', claimed_at: 1, transcript_path: claimTranscript },
      [nullClaimKey]: { session_id: SESSION, slot: 'meta-batch-slot-8', handoff_path: '/.spec/nc.json', tool_use_id: 'tu-claim-null', claimed_at: 1, transcript_path: null },
      [absentClaimKey]: { session_id: SESSION, slot: 'meta-batch-slot-9', handoff_path: '/.spec/ac.json', tool_use_id: 'tu-claim-absent', claimed_at: 1 }
    };
  });
  // Pending inline entry whose dispatch record carries an admission position.
  const entryTranscript = transcriptFor('legacy-entry', [assistantToolUse('tu-pend')]);
  const admissionPos = posAt(entryTranscript, 0);
  const pendingKey = SESSION + ':tu-pend';
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches['.spec/testing/handoffs/inline.json'] = {
      session_id: SESSION, skill: 'test-worker', handoff_path: '/.spec/testing/handoffs/inline.json',
      log_path: '/.spec/testing/logs/test-worker/2026-11-12-inline.md', window_key: '.spec/testing/handoffs/inline.json',
      tool_use_id: 'tu-pend', opened_at: 500,
      caller_transcript_path: entryTranscript,
      admission_position: admissionPos,
      scan_position: posAt(entryTranscript, fs.statSync(entryTranscript).size)
    };
    state.pending_inline_completions = {
      [pendingKey]: {
        session_id: SESSION,
        skill: 'test-worker',
        start_tool_use_id: 'tu-pend',
        transcript_path: entryTranscript,
        expected: { model: 'claude-opus-5-5', effort: 'medium' },
        ctx: { skillName: 'test-worker', argsPath: '.spec/testing/handoffs/inline.json' }
      }
    };
  });
  // An unresolvable record (no caller fields) is marked, not scanned forever.
  const unresolvableKey = '.spec/testing/handoffs/unresolvable.json';
  seedRecord(unresolvableKey, { tool_use_id: 'tu-unresolvable' });

  const result = spawnSync('bun', [path.join(SOURCE_ROOT, '.claude', 'hooks', 'scripts', 'reconcile-transcript-positions.ts')], {
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 20000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: TEMP_ROOT,
      TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT,
      TAMDOMA_TEST_MODE: 'true'
    }
  });
  expect(result.status, 'reconcile command exits clean: ' + result.stderr).toBe(0);

  const state = readHookState(true);
  const attempts = Object.values(state.attempt_records ?? {}) as Array<Record<string, any>>;
  expect(attempts.some((a) => a.not_started === 'denied' && a.denial_kind === 'permission-rule'), 'legacy record retired as denied').toBe(true);
  expect(state.skill_dispatches?.[recordKey], 'retired record removed').toBeUndefined();
  expect(state.active_declared_output_windows?.[recordKey], 'its window released').toBeUndefined();
  expect(state.slot_dispatches?.[claimKey], 'ended legacy claim released').toBeUndefined();
  expect(state.slot_dispatches?.[nullClaimKey], 'null-path claim out of bootstrap scope').toBeDefined();
  expect(state.slot_dispatches?.[absentClaimKey], 'claim with no stored path untouched').toBeDefined();
  const entry = (state.pending_inline_completions ?? {})[pendingKey] as Record<string, any> | undefined;
  expect(entry?.start_position, 'entry copies the record\'s admission position').toEqual(admissionPos);
  const unresolvable = state.skill_dispatches?.[unresolvableKey] as Record<string, any> | undefined;
  expect(unresolvable?.transcript_unavailable, 'unresolvable record marked').toBe(true);
  expect(unresolvable?.admission_position, 'bootstrap never invents an admission position').toBeUndefined();

  // A following admission does not repeat the bootstrap read: the positioned
  // record reads only its (empty) tail.
  const counter = countTranscriptReads();
  let bytesRead = -1;
  try {
    applyCollected(collectDeniedDispatches({ sessionId: SESSION }));
    bytesRead = counter.bytesFor(entryTranscript);
  } finally {
    counter.restore();
  }
  expect(bytesRead, 'no history re-read after bootstrap').toBe(0);
});


test('F2: apply changes only unchanged dispatches selected during collection', () => {
  const transcript: string = transcriptFor('snapshot', [resultLine('legacy', 'permission-rule'), assistantToolUse('positioned')]);
  seedRecord('legacy', { tool_use_id: 'legacy', caller_transcript_path: transcript });
  seedRecord('positioned', { tool_use_id: 'positioned', caller_transcript_path: transcript, scan_position: posAt(transcript, fs.statSync(transcript).size) });
  applyCollected(collectDeniedDispatches({ sessionId: SESSION }));
  const legacyAfter: ReturnType<typeof scanPositionOf> = scanPositionOf('legacy');
  const collected: ReturnType<typeof collectDeniedDispatches> = collectDeniedDispatches({ sessionId: SESSION });
  fs.renameSync(transcript, transcript + '.old');
  fs.writeFileSync(transcript, assistantToolUse('replacement') + '\n');
  const replacement: ReturnType<typeof posAt> = posAt(transcript, fs.statSync(transcript).size);
  seedRecord('positioned', { tool_use_id: 'replacement', caller_transcript_path: transcript, scan_position: replacement });
  applyCollected(collected);
  const replacementAfter: ReturnType<typeof scanPositionOf> = scanPositionOf('positioned');
  resetState();
  const shrunk: string = transcriptFor('snapshot-shrinks-after-read', [assistantToolUse('live')]);
  const beforeResult: number = fs.statSync(shrunk).size;
  seedRecord('shrinks', { tool_use_id: 'live', caller_transcript_path: shrunk, scan_position: posAt(shrunk, beforeResult) });
  fs.appendFileSync(shrunk, resultLine('live', 'permission-rule') + '\n');
  const stale: ReturnType<typeof collectDeniedDispatches> = collectDeniedDispatches({ sessionId: SESSION });
  fs.truncateSync(shrunk, beforeResult);
  applyCollected(stale);
  expect({ legacy: legacyAfter, replacement: replacementAfter, keptAfterShrink: readHookState(true).skill_dispatches?.shrinks !== undefined })
    .toEqual({ legacy: undefined, replacement, keptAfterShrink: true });
});


test('F3: a pathless claim ignores a later admission transcript until expiry', () => {
  const transcript: string = transcriptFor('pathless-collision', [resultLine('held', null), assistantToolUse('next')]);
  claimSlotDispatch({ session_id: SESSION, slot: 'meta-batch-slot-1', handoff_path: '/.spec/held.json', tool_use_id: 'held' });
  const counter: ReturnType<typeof countTranscriptReads> = countTranscriptReads();
  let bytes: number = 0;
  try {
    expect(() => claimSlotDispatch({ session_id: SESSION, slot: 'meta-batch-slot-1', handoff_path: '/.spec/next.json', tool_use_id: 'next', transcript_path: transcript })).toThrow('occupied');
    bytes = counter.bytesFor(transcript);
  } finally {
    counter.restore();
  }
  expect(bytes).toBe(0);
  expect(readHookState(true).slot_dispatches?.[SESSION + ':meta-batch-slot-1']?.tool_use_id).toBe('held');
});


test('F4: expired unpositioned claims do not block their replacement', () => {
  const transcript: string = transcriptFor('expired-unpositioned', [assistantToolUse('next')]);
  mutateHookStateStrict((state: import('../infrastructure/hook-state').HookStateData) => {
    state.slot_dispatches = {
      [SESSION + ':meta-batch-slot-1']: { session_id: SESSION, slot: 'meta-batch-slot-1', handoff_path: '/.spec/old.json', tool_use_id: 'expired', claimed_at: 1, transcript_path: transcript }
    };
  });
  claimSlotDispatch({ session_id: SESSION, slot: 'meta-batch-slot-1', handoff_path: '/.spec/next.json', tool_use_id: 'next', transcript_path: transcript });
  expect(readHookState(true).slot_dispatches?.[SESSION + ':meta-batch-slot-1']?.tool_use_id).toBe('next');
});


test('F5: bootstrap replaces a scan offset invalidated by transcript shrink', () => {
  const transcript: string = transcriptFor('bootstrap-shrink', Array.from({ length: 100 }, () => assistantToolUse('live')));
  seedRecord('shrink', { tool_use_id: 'live', caller_transcript_path: transcript, scan_position: posAt(transcript, fs.statSync(transcript).size) });
  fs.writeFileSync(transcript, assistantToolUse('live') + '\n');
  const result: ReturnType<typeof spawnSync> = spawnSync('bun', [path.join(SOURCE_ROOT, '.claude/hooks/scripts/reconcile-transcript-positions.ts')], {
    cwd: TEMP_ROOT, env: { ...process.env, TAMDOMA_TEST_MODE: 'true' }, encoding: 'utf8'
  });
  expect(result.status).toBe(0);
  expect(scanPositionOf('shrink')?.byte).toBe(fs.statSync(transcript).size);
  const counter: ReturnType<typeof countTranscriptReads> = countTranscriptReads();
  let bytes: number = 0;
  try {
    applyCollected(collectDeniedDispatches({ sessionId: SESSION }));
    bytes = counter.bytesFor(transcript);
  } finally {
    counter.restore();
  }
  expect(bytes).toBe(0);
});


test('F6: legacy inline bootstrap keeps an unknown admission position absent', () => {
  const transcript: string = transcriptFor('bootstrap-inline', [resultLine('inline-legacy', null), assistantToolUse('boundary')]);
  seedRecord('inline', { tool_use_id: 'inline-legacy', caller_transcript_path: transcript });
  mutateHookStateStrict((state: import('../infrastructure/hook-state').HookStateData) => {
    state.pending_inline_completions = {
      [SESSION + ':inline-legacy']: { session_id: SESSION, skill: 'test-worker', start_tool_use_id: 'inline-legacy', transcript_path: transcript,
        expected: { model: 'claude-opus-5-5', effort: 'medium' }, ctx: { skillName: 'test-worker', argsPath: '' } }
    };
  });
  const result: ReturnType<typeof spawnSync> = spawnSync('bun', [path.join(SOURCE_ROOT, '.claude/hooks/scripts/reconcile-transcript-positions.ts')], {
    cwd: TEMP_ROOT, env: { ...process.env, TAMDOMA_TEST_MODE: 'true' }, encoding: 'utf8'
  });
  expect(result.status).toBe(0);
  const state: import('../infrastructure/hook-state').HookStateData = readHookState(true);
  const entry: import('../infrastructure/hook-state-core').PendingInlineCompletion = state.pending_inline_completions![SESSION + ':inline-legacy'];
  const { findInlineInterval } = require('../infrastructure/effort-evidence') as typeof import('../infrastructure/effort-evidence');
  expect({ admission: state.skill_dispatches!.inline.admission_position, start: entry.start_position,
    end: findInlineInterval(transcript, entry.start_tool_use_id, entry.start_position).end }).toEqual({
    admission: undefined, start: null, end: { kind: 'skill_tool_use', tool_use_id: 'boundary' }
  });
});


test('F9: an unavailable-marked record never bootstraps history inside admission', () => {
  const transcript: string = transcriptFor('unavailable-history', Array.from({ length: 20000 }, () => assistantToolUse('pad')));
  seedRecord('unavailable', { tool_use_id: 'unavailable', caller_transcript_path: transcript, transcript_unavailable: true });
  const counter: ReturnType<typeof countTranscriptReads> = countTranscriptReads();
  let bytes: number = 0;
  try {
    applyCollected(collectDeniedDispatches({ sessionId: SESSION }));
    bytes = counter.bytesFor(transcript);
  } finally {
    counter.restore();
  }
  expect(bytes).toBe(0);
  expect(scanPositionOf('unavailable')).toBeUndefined();
});
