/**
 * effort-evidence Test
 *
 * Fixture JSONL coverage for the evidence builder plus hook-state round-trips:
 * - fork completeness: verified, multi-block final, mismatch, missing,
 *   lagging tool_use ending, zero entries, unattributed entries
 * - inline interval: multi round trip, operator-prompt boundary, tool_result
 *   records never close, zero-entry no-model-request, never-closed pending
 * - appendEvidence JSONL append
 * - state: expected_pin, held pending-stop fields, pending inline completions,
 *   effort failures, deferred progressions, ordinary gate unchanged
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { countTranscriptReads } from './harness/transcript-read-counter';
import { resetHookState } from './harness/index';
import { resetWorkspaceCache, specPath } from '../infrastructure/paths';
import {
  appendEvidence,
  buildForkEvidence,
  buildInlineEvidence,
  findInlineInterval,
  inspectWorkerTranscript,
  waitForForkComplete,
} from '../infrastructure/effort-evidence';
import type { EvidenceMeta } from '../infrastructure/effort-evidence';
import {
  clearEffortFailure,
  drainPendingStop,
  getPendingVerificationGate,
  holdPendingStop,
  listEffortFailures,
  mutateHookStateStrict,
  openPendingInlineCompletion,
  putDeferredProgression,
  readHookState,
  resolveVerificationGate,
  setEffortFailure,
  setPendingVerificationGate,
  takeDeferredProgression,
  takePendingInlineCompletion,
} from '../infrastructure/hook-state';

const SESSION = 'sess-1';
const AGENT = 'agent-abc';
const START_TOOL_USE = 'toolu_start';
const EXPECTED = { model: 'claude-opus-5-5', effort: 'medium' };

let project: TempProjectRoot;
const cleanupPaths: string[] = [];

beforeAll(() => {
  project = createTempProjectRoot('effort-evidence-');
  resetWorkspaceCache();
});

afterAll(() => {
  project.cleanup();
  resetWorkspaceCache();
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

beforeEach(() => {
  resetHookState();
});

function meta(overrides: Partial<EvidenceMeta> = {}): EvidenceMeta {
  return {
    session_id: SESSION,
    skill: 'dev-test',
    worker: null,
    handoff_path: '.spec/handoffs/x.md',
    tool_use_id: START_TOOL_USE,
    agent_id: AGENT,
    source: 'subagentstop',
    supersedes: null,
    ...overrides,
  };
}

function assistantEntry(opts: {
  sessionId?: string;
  agentId?: string;
  model?: string;
  effort?: string;
  version?: string;
  stopReason?: string;
  content?: unknown[];
  isSidechain?: boolean;
} = {}): Record<string, unknown> {
  return {
    type: 'assistant',
    sessionId: opts.sessionId ?? SESSION,
    ...(opts.agentId !== undefined ? { agentId: opts.agentId } : {}),
    version: opts.version ?? '2.1.280',
    effort: opts.effort ?? 'medium',
    isSidechain: opts.isSidechain ?? false,
    message: {
      role: 'assistant',
      model: opts.model ?? 'claude-opus-5-5',
      stop_reason: opts.stopReason ?? 'end_turn',
      content: opts.content ?? [{ type: 'text', text: 'done' }],
    },
  };
}

function forkAssistant(opts: Parameters<typeof assistantEntry>[0] = {}): Record<string, unknown> {
  return assistantEntry({ agentId: AGENT, ...opts });
}

// A Claude Code <synthetic> assistant entry as written on this host: model
// "<synthetic>", stop_reason "stop_sequence", no effort, zero usage (a
// version stamp is still present). Fork callers attribute it so the
// transcript stays complete; inline callers leave it unattributed like the
// main-lane entries the host writes.
function syntheticEntry(opts: { sessionId?: string; agentId?: string; timestamp?: string } = {}): Record<string, unknown> {
  return {
    type: 'assistant',
    sessionId: opts.sessionId ?? SESSION,
    ...(opts.agentId !== undefined ? { agentId: opts.agentId } : {}),
    ...(opts.timestamp !== undefined ? { timestamp: opts.timestamp } : {}),
    version: '2.1.312',
    isSidechain: false,
    message: {
      role: 'assistant',
      model: '<synthetic>',
      stop_reason: 'stop_sequence',
      usage: { input_tokens: 0, output_tokens: 0 },
      content: [{ type: 'text', text: 'No response requested.' }],
    },
  };
}

function toolResultEntry(toolUseId: string): Record<string, unknown> {
  return {
    type: 'user',
    sessionId: SESSION,
    isSidechain: false,
    uuid: 'u-' + toolUseId,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: toolUseId, content: 'ok' }] },
  };
}

function operatorPrompt(uuid: string): Record<string, unknown> {
  return {
    type: 'user',
    sessionId: SESSION,
    isSidechain: false,
    uuid,
    message: { role: 'user', content: 'next please' },
  };
}

function skillCallEntry(toolUseId: string): Record<string, unknown> {
  return assistantEntry({
    stopReason: 'tool_use',
    content: [{ type: 'tool_use', id: toolUseId, name: 'Skill', input: {} }],
  });
}

function writeTranscript(entries: Record<string, unknown>[]): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'effort-evidence-'));
  cleanupPaths.push(dir);
  const filePath = path.join(dir, 'transcript.jsonl');
  fs.writeFileSync(filePath, entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n');
  return filePath;
}

function forkInput(transcriptPath: string | null, overrides: Record<string, unknown> = {}) {
  return {
    kind: 'fork' as const,
    transcriptPath,
    agentId: AGENT,
    sessionId: SESSION,
    hookEffortLevel: 'medium' as string | null,
    // These fixtures end on an assistant entry whose text is the default
    // 'done'; the stop's last message proves arrival.
    lastAssistantMessage: 'done' as string | null,
    ...overrides,
  };
}

function inlineInput(transcriptPath: string, overrides: Record<string, unknown> = {}) {
  return {
    kind: 'inline' as const,
    transcriptPath,
    startToolUseId: START_TOOL_USE,
    endToolUseId: null as string | null,
    operatorPromptUuid: null as string | null,
    ...overrides,
  };
}

describe('buildForkEvidence', () => {
  test('complete matching transcript verifies with full record shape', () => {
    const transcriptPath = writeTranscript([
      { type: 'user', agentId: AGENT, sessionId: SESSION, message: { role: 'user', content: 'go' } },
      forkAssistant(),
    ]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta());
    expect(record.schema).toBe('effort-evidence/v1');
    expect(typeof record.record_id).toBe('string');
    expect(record.dispatch_id).toBe(SESSION + ':' + START_TOOL_USE);
    expect(record.dispatch_kind).toBe('fork');
    expect(record.transcript_path).toBe(transcriptPath);
    expect(record.interval).toBeNull();
    expect(record.expected).toEqual(EXPECTED);
    expect(record.observed).toEqual({
      models: ['claude-opus-5-5'],
      efforts: ['medium'],
      hook_effort_level: 'medium',
      host_versions: ['2.1.280'],
      assistant_messages: 1,
    });
    expect(record.status).toBe('verified');
    expect(record.reason).toBeNull();
    expect(record.source).toBe('subagentstop');
    expect(record.supersedes).toBeNull();
  });

  test('multi-entry final response with several text blocks verifies', () => {
    const transcriptPath = writeTranscript([
      forkAssistant({ stopReason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_read', name: 'Read', input: {} }] }),
      toolResultEntry('toolu_read'),
      forkAssistant({ content: [{ type: 'text', text: 'part one' }, { type: 'text', text: 'part two' }] }),
    ]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath, { lastAssistantMessage: 'part onepart two' }), meta());
    expect(record.status).toBe('verified');
    expect(record.observed.assistant_messages).toBe(2);
  });

  test('effort disagreement on complete evidence is mismatch', () => {
    const transcriptPath = writeTranscript([forkAssistant({ effort: 'high' })]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta());
    expect(record.status).toBe('mismatch');
    expect(record.reason).toBe('effort-mismatch');
  });

  test('model disagreement is mismatch', () => {
    const transcriptPath = writeTranscript([forkAssistant({ model: 'claude-sonnet-4-5' })]);
    expect(buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta()).status).toBe('mismatch');
  });

  test('below-floor host version is mismatch', () => {
    const transcriptPath = writeTranscript([forkAssistant({ version: '2.1.279' })]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta());
    expect(record.status).toBe('mismatch');
    expect(record.reason).toBe('host-version-below-floor');
  });

  test('hook effort level disagreement is mismatch', () => {
    const transcriptPath = writeTranscript([forkAssistant()]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath, { hookEffortLevel: 'low' }), meta());
    expect(record.status).toBe('mismatch');
  });

  test('null hook effort level still verifies', () => {
    const transcriptPath = writeTranscript([forkAssistant()]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath, { hookEffortLevel: null }), meta());
    expect(record.status).toBe('verified');
  });

  test('null transcript path is unverified missing-transcript', () => {
    const record = buildForkEvidence(EXPECTED, forkInput(null), meta());
    expect(record.status).toBe('unverified');
    expect(record.reason).toBe('missing-transcript');
    expect(record.transcript_path).toBeNull();
  });

  test('nonexistent transcript file is unverified missing-transcript', () => {
    const record = buildForkEvidence(EXPECTED, forkInput('/nonexistent/agent.jsonl'), meta());
    expect(record.status).toBe('unverified');
    expect(record.reason).toBe('missing-transcript');
  });

  test('transcript still ending on tool_use is unverified', () => {
    const transcriptPath = writeTranscript([
      forkAssistant({ stopReason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_read', name: 'Read', input: {} }] }),
      toolResultEntry('toolu_read'),
    ]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta());
    expect(record.status).toBe('unverified');
    expect(record.reason).toBe('incomplete-transcript');
  });

  test('fork with zero assistant entries is unverified, not no-model-request', () => {
    const transcriptPath = writeTranscript([
      { type: 'user', agentId: AGENT, sessionId: SESSION, message: { role: 'user', content: 'go' } },
    ]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta());
    expect(record.status).toBe('unverified');
    expect(record.reason).toBe('no-assistant-entries');
  });

  test('assistant entry from another agent makes the fork unverified', () => {
    const transcriptPath = writeTranscript([
      forkAssistant(),
      forkAssistant({ agentId: 'agent-other' }),
    ]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta());
    expect(record.status).toBe('unverified');
    expect(record.reason).toBe('unattributed-entries');
  });

  test('assistant entry missing effort is mismatch', () => {
    const entry = forkAssistant();
    delete (entry as { effort?: unknown }).effort;
    const transcriptPath = writeTranscript([entry]);
    expect(buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta()).status).toBe('mismatch');
  });

  test('assistant entry missing model is mismatch', () => {
    const entry = forkAssistant();
    delete ((entry.message as { model?: unknown }).model);
    const transcriptPath = writeTranscript([entry]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta());
    expect(record.status).toBe('mismatch');
    expect(record.reason).toBe('model-mismatch');
  });

  test('assistant entry missing version is mismatch', () => {
    const entry = forkAssistant();
    delete (entry as { version?: unknown }).version;
    const transcriptPath = writeTranscript([entry]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta());
    expect(record.status).toBe('mismatch');
    expect(record.reason).toBe('host-version-below-floor');
  });

  test('synth-c1: a synthetic entry between attributed real turns verifies', () => {
    const transcriptPath = writeTranscript([
      { type: 'user', agentId: AGENT, sessionId: SESSION, message: { role: 'user', content: 'go' } },
      forkAssistant({ stopReason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_read', name: 'Read', input: {} }] }),
      toolResultEntry('toolu_read'),
      syntheticEntry({ agentId: AGENT }),
      forkAssistant(),
    ]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta());
    expect(record.status).toBe('verified');
    expect(record.observed.assistant_messages).toBe(2);
    expect(record.observed.models).toEqual(['claude-opus-5-5', 'claude-opus-5-5']);
    expect(record.observed.efforts).toEqual(['medium', 'medium']);
  });

  test('synth-c2: a real turn on the wrong model still mismatches beside a synthetic entry', () => {
    const transcriptPath = writeTranscript([
      forkAssistant(),
      syntheticEntry({ agentId: AGENT }),
      forkAssistant({ model: 'claude-sonnet-4-5' }),
    ]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta());
    expect(record.status).toBe('mismatch');
    expect(record.reason).toBe('model-mismatch');
  });

  test('synth-c2: a real turn on the wrong effort still mismatches beside a synthetic entry', () => {
    const transcriptPath = writeTranscript([
      forkAssistant(),
      syntheticEntry({ agentId: AGENT }),
      forkAssistant({ effort: 'high' }),
    ]);
    const record = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta());
    expect(record.status).toBe('mismatch');
    expect(record.reason).toBe('effort-mismatch');
  });

  test('synth-c3: a complete fork transcript holding only synthetic entries is no-model-request', () => {
    const transcriptPath = writeTranscript([syntheticEntry({ agentId: AGENT })]);
    const record = buildForkEvidence(
      EXPECTED,
      forkInput(transcriptPath, { lastAssistantMessage: 'No response requested.' }),
      meta(),
    );
    expect(record.status).toBe('no-model-request');
    expect(record.observed.assistant_messages).toBe(0);
  });
});

describe('waitForForkComplete', () => {
  // Regression for the PostToolUse early-stop drain: a SubagentStop arrives
  // before the forked receipt binds the agent, the stop is held, and the drain
  // completes the dispatch while the child transcript is still mid-flush.
  // Without the wait the record lands unverified, which defers only this
  // dispatch's progression; the wait keeps the window short so the log's
  // progression applies in the same run instead of on reconcile.
  test('held stop drains verified once the transcript closes with end_turn', () => {
    const transcriptPath = writeTranscript([
      { type: 'user', agentId: AGENT, sessionId: SESSION, message: { role: 'user', content: 'go' } },
      forkAssistant({ stopReason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_read', name: 'Read', input: {} }] }),
      toolResultEntry('toolu_read'),
    ]);
    // Transcript still open: last assistant entry is tool_use, so the probe
    // starts unverified. A concurrent flush appends end_turn mid-wait.
    expect(buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta()).status).toBe('unverified');

    // Spawned appender writes the final end_turn entry ~300ms into the wait.
    // waitForForkComplete blocks via Atomics.wait so the test thread cannot
    // append mid-wait itself; the spawned process simulates the flush.
    const closerPath = path.join(path.dirname(transcriptPath), 'closer.js');
    fs.writeFileSync(closerPath, 'setTimeout(function () { require("fs").appendFileSync(process.argv[2], ' + JSON.stringify(JSON.stringify(forkAssistant({ content: [{ type: 'text', text: 'last message' }] }))) + ' + String.fromCharCode(10)); }, 300);');
    Bun.spawn(['bun', closerPath, transcriptPath], { stdout: 'ignore', stderr: 'ignore' });

    holdPendingStop(SESSION, AGENT, 'last message', {
      agent_transcript_path: transcriptPath,
      effort_level: 'medium',
    });
    const held = drainPendingStop(SESSION, AGENT);
    expect(held?.agent_transcript_path).toBe(transcriptPath);

    // Mirrors posttool-skill.ts early-stop drain: wait, then build evidence.
    waitForForkComplete(held!.agent_transcript_path!, AGENT, SESSION, held!.last_assistant_message ?? null);
    const record = buildForkEvidence(EXPECTED, {
      kind: 'fork',
      transcriptPath: held!.agent_transcript_path!,
      agentId: AGENT,
      sessionId: SESSION,
      hookEffortLevel: held!.effort_level ?? null,
      lastAssistantMessage: held!.last_assistant_message ?? null,
    }, meta({ source: 'early-stop' }));

    expect(record.status).toBe('verified');
    expect(record.observed.assistant_messages).toBe(2);
    expect(listEffortFailures()).toEqual({});
  });
});

describe('findInlineInterval', () => {
  test('collects assistant entries until the next Skill tool_use', () => {
    const transcriptPath = writeTranscript([
      skillCallEntry(START_TOOL_USE),
      toolResultEntry(START_TOOL_USE),
      assistantEntry({ stopReason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_read', name: 'Read', input: {} }] }),
      toolResultEntry('toolu_read'),
      assistantEntry(),
      skillCallEntry('toolu_next'),
    ]);
    const interval = findInlineInterval(transcriptPath, START_TOOL_USE);
    expect(interval.entries.length).toBe(2);
    expect(interval.end).toEqual({ kind: 'skill_tool_use', tool_use_id: 'toolu_next' });
  });

  test('operator prompt closes the interval with its uuid', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry(),
      operatorPrompt('uuid-op-1'),
    ]);
    const interval = findInlineInterval(transcriptPath, START_TOOL_USE);
    expect(interval.entries.length).toBe(1);
    expect(interval.end).toEqual({ kind: 'operator_prompt', uuid: 'uuid-op-1' });
  });

  test('user tool_result records never close the interval', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry({ stopReason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_read', name: 'Read', input: {} }] }),
      toolResultEntry('toolu_read'),
      toolResultEntry('toolu_other'),
      operatorPrompt('uuid-op-2'),
    ]);
    const interval = findInlineInterval(transcriptPath, START_TOOL_USE);
    expect(interval.end).toEqual({ kind: 'operator_prompt', uuid: 'uuid-op-2' });
  });

  test('meta and compact-summary user records do not close the interval', () => {
    const metaUser = {
      type: 'user', sessionId: SESSION, isSidechain: false, isMeta: true, uuid: 'u-meta',
      message: { role: 'user', content: 'Caveat: local' },
    };
    const compactUser = {
      type: 'user', sessionId: SESSION, isSidechain: false, isCompactSummary: true, uuid: 'u-compact',
      message: { role: 'user', content: 'summary' },
    };
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry(),
      metaUser,
      compactUser,
      operatorPrompt('uuid-op-3'),
    ]);
    const interval = findInlineInterval(transcriptPath, START_TOOL_USE);
    expect(interval.end).toEqual({ kind: 'operator_prompt', uuid: 'uuid-op-3' });
  });

  test('sidechain assistant entries are excluded from the interval', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry({ isSidechain: true, agentId: 'agent-nested' }),
      assistantEntry(),
      operatorPrompt('uuid-op-4'),
    ]);
    const interval = findInlineInterval(transcriptPath, START_TOOL_USE);
    expect(interval.entries.length).toBe(1);
  });

  test('never-closed interval returns null end', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry({ stopReason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_read', name: 'Read', input: {} }] }),
      toolResultEntry('toolu_read'),
    ]);
    const interval = findInlineInterval(transcriptPath, START_TOOL_USE);
    expect(interval.entries.length).toBe(1);
    expect(interval.end).toBeNull();
  });

  test('missing start tool_result yields empty open interval', () => {
    const transcriptPath = writeTranscript([assistantEntry(), operatorPrompt('uuid-op-5')]);
    const interval = findInlineInterval(transcriptPath, START_TOOL_USE);
    expect(interval.entries).toEqual([]);
    expect(interval.end).toBeNull();
  });

  test('a stored position parses forward from it and never reads the prefix', () => {
    // The admission position is stamped after the call's tool_use line and
    // before its tool_result: parsing forward from there yields the whole
    // interval while reading only the appended tail.
    const transcriptPath = writeTranscript([
      assistantEntry(),
      skillCallEntry(START_TOOL_USE),
      toolResultEntry(START_TOOL_USE),
      assistantEntry(),
      skillCallEntry('toolu_next'),
    ]);
    const callLine = JSON.stringify(assistantEntry());
    const position = callLine.length + 1 + JSON.stringify(skillCallEntry(START_TOOL_USE)).length + 1;
    const st = fs.statSync(transcriptPath);
    const startPosition = { path: transcriptPath, byte: position, dev: st.dev, ino: st.ino };

    const counter = countTranscriptReads();
    let bytesRead = 0;
    let fileReads = 0;
    try {
      const interval = findInlineInterval(transcriptPath, START_TOOL_USE, startPosition);
      expect(interval.entries.length).toBe(1);
      expect(interval.end).toEqual({ kind: 'skill_tool_use', tool_use_id: 'toolu_next' });
      bytesRead = counter.bytesFor(transcriptPath);
      fileReads = counter.fileReadsFor(transcriptPath);
    } finally {
      counter.restore();
    }
    expect(fileReads, 'no whole-file read for a positioned interval').toBe(0);
    // The tail is bounded by the stored position plus the one-byte probe
    // that proves the position sits on a line boundary.
    expect(bytesRead, 'only the tail after the stored position is read')
      .toBeLessThanOrEqual(st.size - position + 1);
  });

  test('a position bound to another file falls back to the id-substring locate', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry(),
      skillCallEntry('toolu_next'),
    ]);
    const other = writeTranscript([assistantEntry()]);
    const st = fs.statSync(other);
    const foreign = { path: other, byte: 0, dev: st.dev, ino: st.ino };
    const interval = findInlineInterval(transcriptPath, START_TOOL_USE, foreign);
    expect(interval.entries.length).toBe(1);
    expect(interval.end).toEqual({ kind: 'skill_tool_use', tool_use_id: 'toolu_next' });
  });

  test('an invalid position falls back to the id-substring locate', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry(),
      skillCallEntry('toolu_next'),
    ]);
    const stale = { path: transcriptPath, byte: fs.statSync(transcriptPath).size + 1000, dev: 1, ino: 1 };
    const interval = findInlineInterval(transcriptPath, START_TOOL_USE, stale);
    expect(interval.entries.length).toBe(1);
    expect(interval.end).toEqual({ kind: 'skill_tool_use', tool_use_id: 'toolu_next' });
  });

  test('a null position locates the start line by id substring and parses forward', () => {
    const transcriptPath = writeTranscript([
      skillCallEntry(START_TOOL_USE),
      toolResultEntry(START_TOOL_USE),
      assistantEntry(),
      skillCallEntry('toolu_next'),
    ]);
    const interval = findInlineInterval(transcriptPath, START_TOOL_USE, null);
    expect(interval.entries.length).toBe(1);
    expect(interval.end).toEqual({ kind: 'skill_tool_use', tool_use_id: 'toolu_next' });
  });
});

describe('buildInlineEvidence', () => {
  test('multi round trip interval verifies once closed by operator prompt', () => {
    const transcriptPath = writeTranscript([
      skillCallEntry(START_TOOL_USE),
      toolResultEntry(START_TOOL_USE),
      assistantEntry({ stopReason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_read', name: 'Read', input: {} }] }),
      toolResultEntry('toolu_read'),
      assistantEntry(),
      operatorPrompt('uuid-op-6'),
    ]);
    const record = buildInlineEvidence(EXPECTED, inlineInput(transcriptPath), meta({ source: 'inline-reconcile' }));
    expect(record.status).toBe('verified');
    expect(record.dispatch_kind).toBe('inline');
    expect(record.interval).toEqual({
      start_tool_use_id: START_TOOL_USE,
      end: { kind: 'operator_prompt', uuid: 'uuid-op-6' },
    });
    expect(record.observed.assistant_messages).toBe(2);
  });

  test('closed interval with zero assistant entries is no-model-request', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      skillCallEntry('toolu_next'),
    ]);
    const record = buildInlineEvidence(EXPECTED, inlineInput(transcriptPath), meta());
    expect(record.status).toBe('no-model-request');
    expect(record.dispatch_kind).toBe('no-model-request');
    expect(record.interval?.end).toEqual({ kind: 'skill_tool_use', tool_use_id: 'toolu_next' });
  });

  test('closed interval with assistant entries is never no-model-request', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry(),
      skillCallEntry('toolu_next'),
    ]);
    const record = buildInlineEvidence(EXPECTED, inlineInput(transcriptPath), meta());
    expect(record.status).toBe('verified');
    expect(record.dispatch_kind).toBe('inline');
  });

  test('never-closed interval stays unverified with null end', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry({ stopReason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_read', name: 'Read', input: {} }] }),
    ]);
    const record = buildInlineEvidence(EXPECTED, inlineInput(transcriptPath), meta({ source: 'cli-reconcile' }));
    expect(record.status).toBe('unverified');
    expect(record.reason).toBe('interval-open');
    expect(record.interval).toEqual({ start_tool_use_id: START_TOOL_USE, end: null });
  });

  test('caller-supplied end does not close the interval and records null end', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry(),
    ]);
    const record = buildInlineEvidence(
      EXPECTED,
      inlineInput(transcriptPath, { endToolUseId: 'toolu_next' }),
      meta(),
    );
    expect(record.interval?.end).toBeNull();
    expect(record.status).toBe('unverified');
  });

  test('lane: script entries still count as assistant entries, never no-model-request', () => {
    const transcriptPath = writeTranscript([
      { ...toolResultEntry(START_TOOL_USE), lane: 'script' },
      { ...assistantEntry(), lane: 'script' },
      { ...skillCallEntry('toolu_next'), lane: 'script' },
    ]);
    const record = buildInlineEvidence(EXPECTED, inlineInput(transcriptPath), meta());
    expect(record.status).toBe('verified');
    expect(record.dispatch_kind).toBe('inline');
    expect(record.observed.assistant_messages).toBe(1);
  });

  test('effort mismatch inside a closed interval is mismatch', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry({ effort: 'high' }),
      operatorPrompt('uuid-op-7'),
    ]);
    const record = buildInlineEvidence(EXPECTED, inlineInput(transcriptPath), meta());
    expect(record.status).toBe('mismatch');
  });

  test('synth-c1: a synthetic entry inside a closed interval verifies', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry(),
      syntheticEntry(),
      assistantEntry(),
      operatorPrompt('uuid-op-8'),
    ]);
    const record = buildInlineEvidence(EXPECTED, inlineInput(transcriptPath), meta());
    expect(record.status).toBe('verified');
    expect(record.observed.assistant_messages).toBe(2);
    expect(record.observed.models).toEqual(['claude-opus-5-5', 'claude-opus-5-5']);
    expect(record.observed.efforts).toEqual(['medium', 'medium']);
  });

  test('synth-c2: a real turn on the wrong model in a synthetic-bearing interval mismatches', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry(),
      syntheticEntry(),
      assistantEntry({ model: 'claude-sonnet-4-5' }),
      operatorPrompt('uuid-op-9'),
    ]);
    const record = buildInlineEvidence(EXPECTED, inlineInput(transcriptPath), meta());
    expect(record.status).toBe('mismatch');
    expect(record.reason).toBe('model-mismatch');
  });

  test('synth-c2: a real turn on the wrong effort in a synthetic-bearing interval mismatches', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      assistantEntry(),
      syntheticEntry(),
      assistantEntry({ effort: 'high' }),
      operatorPrompt('uuid-op-10'),
    ]);
    const record = buildInlineEvidence(EXPECTED, inlineInput(transcriptPath), meta());
    expect(record.status).toBe('mismatch');
    expect(record.reason).toBe('effort-mismatch');
  });

  test('synth-c3: a closed interval whose only assistant entries are synthetic is no-model-request', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      syntheticEntry(),
      syntheticEntry(),
      skillCallEntry('toolu_next'),
    ]);
    const record = buildInlineEvidence(EXPECTED, inlineInput(transcriptPath), meta());
    expect(record.status).toBe('no-model-request');
    expect(record.dispatch_kind).toBe('no-model-request');
    expect(record.observed.assistant_messages).toBe(0);
    expect(record.interval?.end).toEqual({ kind: 'skill_tool_use', tool_use_id: 'toolu_next' });
  });

  test('synth-c3: an open interval whose only assistant entries are synthetic stays unverified', () => {
    const transcriptPath = writeTranscript([
      toolResultEntry(START_TOOL_USE),
      syntheticEntry(),
    ]);
    const record = buildInlineEvidence(EXPECTED, inlineInput(transcriptPath), meta());
    expect(record.status).toBe('unverified');
    expect(record.reason).toBe('interval-open');
    expect(record.interval?.end).toBeNull();
  });
});

describe('inspectWorkerTranscript', () => {
  test('synth-c4: a crashed child ending on an attributed synthetic entry is terminal ended', () => {
    const transcriptPath = writeTranscript([
      syntheticEntry({ agentId: AGENT, timestamp: '2026-11-18T10:00:00.000Z' }),
    ]);
    const inspection = inspectWorkerTranscript(transcriptPath, AGENT, SESSION);
    expect(inspection.terminal?.shape).toBe('ended');
    expect(inspection.openLaunches).toEqual([]);
  });
});

describe('appendEvidence', () => {
  test('appends one JSON line per record to effort-evidence.jsonl', () => {
    const transcriptPath = writeTranscript([assistantEntry()]);
    const first = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta());
    const second = buildForkEvidence(EXPECTED, forkInput(transcriptPath), meta({ source: 'cli-reconcile', supersedes: first.record_id }));
    appendEvidence(first);
    appendEvidence(second);
    const filePath = specPath('orchestrator', 'effort-evidence.jsonl');
    const lines = fs.readFileSync(filePath, 'utf8').trim().split('\n');
    expect(lines.length).toBe(2);
    const parsed = lines.map((line) => JSON.parse(line) as { record_id: string; supersedes: string | null });
    expect(parsed[0].record_id).toBe(first.record_id);
    expect(parsed[1].supersedes).toBe(first.record_id);
  });
});

describe('effort state helpers', () => {
  test('SkillDispatch expected_pin round-trips through state', () => {
    mutateHookStateStrict((state) => {
      state.skill_dispatches = {
        '.spec/handoffs/x.md': {
          session_id: SESSION,
          skill: 'dev-test',
          handoff_path: '.spec/handoffs/x.md',
          log_path: '.spec/development/logs/dev-test/2026-11-12-x.md',
          window_key: '.spec/handoffs/x.md',
          expected_pin: EXPECTED,
          opened_at: Date.now(),
        },
      };
    });
    const dispatch = readHookState(true).skill_dispatches?.['.spec/handoffs/x.md'];
    expect(dispatch?.expected_pin).toEqual(EXPECTED);
  });

  test('holdPendingStop carries transcript path and effort level to drainPendingStop', () => {
    holdPendingStop(SESSION, AGENT, 'last message', {
      agent_transcript_path: '/tmp/agent-abc.jsonl',
      effort_level: 'medium',
    });
    const held = drainPendingStop(SESSION, AGENT);
    expect(held?.last_assistant_message).toBe('last message');
    expect(held?.agent_transcript_path).toBe('/tmp/agent-abc.jsonl');
    expect(held?.effort_level).toBe('medium');
    expect(drainPendingStop(SESSION, AGENT)).toBeNull();
  });

  test('openPendingInlineCompletion then takePendingInlineCompletion removes atomically', () => {
    const entry = {
      session_id: SESSION,
      skill: 'dev-test',
      start_tool_use_id: START_TOOL_USE,
      transcript_path: '/tmp/main.jsonl',
      expected: EXPECTED,
      ctx: { skillName: 'dev-test', argsPath: '.spec/handoffs/x.md', toolOutput: 'out' },
    };
    openPendingInlineCompletion(SESSION + ':' + START_TOOL_USE, entry);
    const taken = takePendingInlineCompletion(SESSION + ':' + START_TOOL_USE);
    expect(taken).toEqual(entry);
    expect(takePendingInlineCompletion(SESSION + ':' + START_TOOL_USE)).toBeNull();
  });

  test('effort failures coexist per dispatch_id and clear individually', () => {
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'build', handoff_path: '.spec/h/a.md', status: 'mismatch', record_id: 'r1' });
    setEffortFailure('sess-1:t2', { skill: 'dev-b', phase: 'test', handoff_path: null, status: 'unverified', record_id: 'r2' });
    const failures = listEffortFailures();
    expect(Object.keys(failures).sort()).toEqual(['sess-1:t1', 'sess-1:t2']);
    expect(failures['sess-1:t2'].status).toBe('unverified');
    clearEffortFailure('sess-1:t1');
    expect(Object.keys(listEffortFailures())).toEqual(['sess-1:t2']);
    clearEffortFailure('sess-1:t2');
    expect(listEffortFailures()).toEqual({});
  });

  test('putDeferredProgression then takeDeferredProgression removes atomically', () => {
    // The stored record carries session_id: the helper derives it from the
    // dispatch id when the caller omits it (consume-only gate identity).
    const progression = { skillName: 'dev-test', logPath: '.spec/development/logs/dev-test/2026-11-12-x.md', handoff_path: '.spec/handoffs/x.md', opened_at: 1000, session_id: SESSION };
    putDeferredProgression(SESSION + ':' + START_TOOL_USE, progression);
    expect(takeDeferredProgression(SESSION + ':' + START_TOOL_USE)).toEqual(progression);
    expect(takeDeferredProgression(SESSION + ':' + START_TOOL_USE)).toBeNull();
  });

  test('ordinary verification gate is unchanged and separate', () => {
    setPendingVerificationGate({ skill: 'dev-test', gateId: 'g1', script: 's.sh', phase: 'build', output: 'failed' });
    setEffortFailure('sess-1:t1', { skill: 'dev-a', phase: 'build', handoff_path: null, status: 'mismatch', record_id: 'r1' });
    resolveVerificationGate();
    expect(getPendingVerificationGate()).toBeNull();
    expect(Object.keys(listEffortFailures())).toEqual(['sess-1:t1']);
  });
});


test('F7: positioned inline reads stop at the first close despite later history', () => {
  const transcript: string = writeTranscript([skillCallEntry(START_TOOL_USE), toolResultEntry(START_TOOL_USE), assistantEntry(), skillCallEntry('boundary')]);
  const position: number = Buffer.byteLength(JSON.stringify(skillCallEntry(START_TOOL_USE)) + '\n');
  const intervalSize: number = fs.statSync(transcript).size - position;
  fs.appendFileSync(transcript, (JSON.stringify(assistantEntry()) + '\n').repeat(20000));
  const stat: fs.Stats = fs.statSync(transcript);
  const counter: ReturnType<typeof countTranscriptReads> = countTranscriptReads();
  let bytes: number = 0;
  try {
    expect(findInlineInterval(transcript, START_TOOL_USE, { path: transcript, byte: position, dev: stat.dev, ino: stat.ino }).end)
      .toEqual({ kind: 'skill_tool_use', tool_use_id: 'boundary' });
    bytes = counter.bytesFor(transcript);
  } finally {
    counter.restore();
  }
  expect(bytes).toBeLessThanOrEqual(intervalSize + 65537);
});
