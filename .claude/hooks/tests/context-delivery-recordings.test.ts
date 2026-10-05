/**
 * context-delivery recordings replay test (spine, plan D2)
 *
 * Replays every committed host-delivery recording under
 * .claude/hooks/tests/fixtures/context-delivery/recordings/ through the real
 * classifier, proving the live check accepts/refuses what real runs produced.
 * Recordings are written by check-context-acceptance.ts --record from real
 * scripted runs (never hand-patched): a recording dir holds meta.json plus
 * transcript.jsonl (fork ran) or failure.json (Skill failed before a fork).
 *
 * - missing index or an empty recordings list fails: recordings must be
 *   committed by the context-acceptance run; the test never skips
 * - meta.json is validated: capture_command string array, non-empty
 *   claude_version, an ISO UTC timestamp (captured_at or the recorded_at_utc
 *   the recorder writes), and expected_verdict (null only for
 *   launch-failure-kind recordings with no recorded verdict)
 * - transcript.jsonl replays through checkContextDelivery with the agentId
 *   from meta.json.agent_id, falling back to the transcript's own sidechain
 *   user agentId (the recorder predates meta.agent_id); the verdict string
 *   must equal meta.expected_verdict verbatim
 * - failure.json replays through the same failure-text classifier the
 *   recorder used to derive the verdict; a recorded 'skill-failure:<word>'
 *   verdict additionally requires the host failure text to contain <word>
 * - pure replay: no network, no claude spawn, no writes
 *
 * RECORDINGS_DIR env var overrides the fixtures path (used to prove replay
 * on a crafted recording); the committed path stays the default.
 */

import * as fs from 'fs';
import * as path from 'path';
import { test, expect } from 'bun:test';
import { checkContextDelivery } from '../infrastructure/context-delivery';
import { classifyFailureEvidence } from '../../workflow/scripts/check-context-acceptance';
import type { ArchivedDispatch } from '../../workflow/scripts/run-context-acceptance';

const RECORDINGS_DIR = process.env.RECORDINGS_DIR
  ?? path.resolve(import.meta.dir, 'fixtures', 'context-delivery', 'recordings');
const INDEX_PATH = path.join(RECORDINGS_DIR, 'recordings.json');

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/;

interface IndexEntry {
  recording?: unknown;
  dir?: unknown;
  case?: unknown;
  kind?: unknown;
  artifact?: unknown;
  expected_verdict?: unknown;
  claude_version?: unknown;
}

// Reads and parses recordings.json. Structural errors are returned so the
// "recordings must be committed" test can fail with one clear message instead
// of every replay test failing on the same parse problem.
function loadIndex(): { entries: IndexEntry[] } | { error: string } {
  if (!fs.existsSync(INDEX_PATH)) {
    return {
      error: `recordings index missing at ${INDEX_PATH}: recordings must be committed by the context-acceptance run (check-context-acceptance.ts --record)`,
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  } catch (error) {
    return { error: `recordings index unparseable at ${INDEX_PATH}: ${(error as Error).message}` };
  }
  const recordings = (parsed as { recordings?: unknown }).recordings;
  if (!Array.isArray(recordings)) {
    return { error: `recordings index at ${INDEX_PATH} lacks a recordings array` };
  }
  if (recordings.length === 0) {
    return {
      error: 'recordings index lists zero recordings: recordings must be committed by the context-acceptance run (check-context-acceptance.ts --record)',
    };
  }
  return { entries: recordings as IndexEntry[] };
}

// Contract fields on meta.json. A present-but-invalid field fails naming it.
// expected_verdict may be null only for launch-failure recordings.
function metaErrors(meta: Record<string, unknown>): string[] {
  const errors: string[] = [];
  if (!Array.isArray(meta.capture_command) || meta.capture_command.some((a) => typeof a !== 'string')) {
    errors.push('meta.capture_command must be a string array');
  }
  if (typeof meta.claude_version !== 'string' || meta.claude_version === '') {
    errors.push('meta.claude_version must be a non-empty string');
  }
  // The recorder writes recorded_at_utc; the planned name is captured_at.
  const capturedAt = meta.captured_at ?? meta.recorded_at_utc;
  if (typeof capturedAt !== 'string' || !ISO_UTC.test(capturedAt) || Number.isNaN(Date.parse(capturedAt))) {
    errors.push('meta.captured_at must be an ISO UTC timestamp');
  }
  if (meta.expected_verdict !== null && typeof meta.expected_verdict !== 'string') {
    errors.push('meta.expected_verdict must be a string or null');
  }
  if (meta.expected_verdict === null && meta.kind !== 'launch-failure') {
    errors.push('meta.expected_verdict is null on a non launch-failure recording');
  }
  if (meta.agent_id !== undefined && (typeof meta.agent_id !== 'string' || meta.agent_id === '')) {
    errors.push('meta.agent_id must be a non-empty string when present');
  }
  return errors;
}

// agentId for checkContextDelivery: meta.json.agent_id when the recorder
// writes it, else the agentId of the first sidechain user entry in the
// recorded transcript (the field the classifier itself requires).
function deriveAgentId(transcriptPath: string, meta: Record<string, unknown>): string | null {
  if (typeof meta.agent_id === 'string' && meta.agent_id !== '') return meta.agent_id;
  let first: string | null = null;
  for (const line of fs.readFileSync(transcriptPath, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    let entry: Record<string, unknown>;
    try {
      entry = JSON.parse(line) as Record<string, unknown>;
    } catch {
      continue;
    }
    if (typeof entry.agentId !== 'string' || entry.agentId === '') continue;
    if (first === null) first = entry.agentId;
    if (entry.type === 'user' && entry.isSidechain === true) return entry.agentId;
  }
  return first;
}

// Host failure text out of the recorded PostToolUseFailure payload: same
// field precedence as posttool-failure-skill.ts extractFailureText, falling
// back to the raw file when no known field holds text.
function failureText(failurePath: string): string {
  const raw = fs.readFileSync(failurePath, 'utf8');
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return raw;
  }
  const response = parsed.tool_response;
  if (typeof response === 'string' && response !== '') return response;
  if (typeof response === 'object' && response !== null && !Array.isArray(response)) {
    const nested = (response as Record<string, unknown>).error;
    if (typeof nested === 'string' && nested !== '') return nested;
  }
  for (const key of ['tool_output', 'error', 'message']) {
    const value = parsed[key];
    if (typeof value === 'string' && value !== '') return value;
  }
  return raw;
}

// Verdict the recorder expected, as a comparable value: 'ok' or the evidence
// string replays verbatim; a 'skill-failure:<word>' verdict reduces to the
// reason word the failure-text classifier must derive; anything else is the
// recorded failure text and reduces through the same classifier.
function expectedComparable(expected: string): { verbatim: string } | { reason: string | null } {
  if (expected === 'ok' || expected.startsWith('context-delivery ')) return { verbatim: expected };
  const skillFailure = /^skill-failure:(\S+)$/.exec(expected);
  if (skillFailure !== null) return { reason: skillFailure[1] };
  // A bare reason word (the recorder's normal form) compares directly;
  // anything else is raw failure text reduced through the same classifier.
  if (/^[a-z][a-z-]+$/.test(expected)) return { reason: expected };
  return { reason: classifyFailureEvidence(expected) };
}

const index = loadIndex();

test('recordings index exists and lists committed recordings', () => {
  if ('error' in index) {
    throw new Error(index.error);
  }
  expect(index.entries.length).toBeGreaterThan(0);
});

const entries = 'entries' in index ? index.entries : [];

for (const [position, entry] of entries.entries()) {
  const name = typeof entry.dir === 'string' && entry.dir !== ''
    ? entry.dir
    : (typeof entry.recording === 'string' && entry.recording !== '' ? entry.recording : `index-entry-${position}`);

  test(`recording ${name} replays its recorded verdict`, () => {
    const dir = path.join(RECORDINGS_DIR, name);
    expect(fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory() ?? false).toBe(true);

    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')) as Record<string, unknown>;
    expect(metaErrors(meta), `recording ${name} meta.json`).toEqual([]);
    if (typeof entry.expected_verdict === 'string' && typeof meta.expected_verdict === 'string') {
      expect(meta.expected_verdict, `recording ${name} index/meta verdict drift`).toBe(entry.expected_verdict);
    }

    const transcriptPath = path.join(dir, 'transcript.jsonl');
    const failurePath = path.join(dir, 'failure.json');
    if (fs.existsSync(transcriptPath)) {
      const agentId = deriveAgentId(transcriptPath, meta);
      expect(agentId, `recording ${name}: no agentId in meta.json.agent_id or the transcript`).not.toBeNull();
      const verdict = checkContextDelivery({ transcriptPath, agentId });
      const actual = verdict.status === 'ok' ? 'ok' : verdict.evidence;
      // The recorder stores the derived reason word; the classifier emits the
      // full evidence string. Normalize to the reason word for comparison.
      const toReason = (v: unknown): string | null =>
        typeof v === 'string' ? (/^context-delivery ([a-z-]+)/.exec(v)?.[1] ?? v) : null;
      expect(toReason(actual), `recording ${name} verdict`).toBe(toReason(meta.expected_verdict));
      if (meta.case === 'combined') {
        const dispatches: ArchivedDispatch[] = meta.dispatches as ArchivedDispatch[];
        expect(dispatches.length).toBe(2);
        for (const dispatch of dispatches) {
          expect(checkContextDelivery({
            transcriptPath: path.join(dir, dispatch.transcript_path),
            agentId: dispatch.agent_id,
          })).toEqual({ status: 'ok' });
        }
      }
    } else if (fs.existsSync(failurePath)) {
      const text = failureText(failurePath);
      const actualReason = classifyFailureEvidence(text);
      const expected = meta.expected_verdict;
      if (expected === null) {
        expect(actualReason, `recording ${name} verdict`).toBeNull();
      } else {
        const wanted = expectedComparable(expected as string);
        if ('verbatim' in wanted) {
          throw new Error(`recording ${name}: failure.json artifact cannot replay expected verdict ${JSON.stringify(expected)}`);
        }
        expect(actualReason, `recording ${name} verdict expected=${JSON.stringify(expected)} actual=${JSON.stringify(actualReason)}`).toBe(wanted.reason);
        const skillFailure = /^skill-failure:(\S+)$/.exec(expected as string);
        if (skillFailure !== null) {
          expect(text.includes(skillFailure[1]), `recording ${name} failure text lacks reason word ${skillFailure[1]}`).toBe(true);
        }
      }
    } else {
      throw new Error(`recording ${name}: neither transcript.jsonl nor failure.json present in ${dir}`);
    }
  });
}
