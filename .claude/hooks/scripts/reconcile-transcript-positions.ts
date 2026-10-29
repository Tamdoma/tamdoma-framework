#!/usr/bin/env bun
/**
 * RECONCILE TRANSCRIPT POSITIONS - reconstruct positions the hooks refuse on
 *
 * Usage: bun .claude/hooks/scripts/reconcile-transcript-positions.ts
 *
 * One explicit, outside-hooks pass over every dispatch record and slot claim
 * whose transcript is resolvable but whose stored position cannot decide it:
 *
 * - Records (skill_dispatches): reads the calling transcript once, stamps
 *   admission_position at the first line naming the call's tool_use_id, then
 *   applies the denial verdict — a host-denied attempt retires to
 *   not_started evidence with its denied_position, an undecided call keeps
 *   its record with scan_position at the read's end.
 * - Slot claims (slot_dispatches) stamped with a transcript path: an ended
 *   call's claim is released; a live call's scan_position is stamped at the
 *   read's end.
 * - Pending inline entries copy their dispatch record's admission position;
 *   a record-less entry records start_position: null.
 * - A record whose transcript cannot be resolved is marked
 *   transcript_unavailable; a null-path claim and an unreadable transcript
 *   are untouched — bootstrap never invents positions it cannot read.
 *
 * Exits 0 when the pass wrote at least one position, released one claim or
 * marked one record; exits 2 with a summary line when nothing needed it.
 */

import {
  callingTranscriptPath,
  denialHits,
  dispatchMatchesSnapshot,
  slotDispatchMatchesSnapshot,
  mutateHookStateStrict,
  readHookState,
  reconcileDeniedDispatchesInState
} from '../infrastructure/hook-state';
import type { DeniedCollect, DeniedDispatchInput } from '../infrastructure/hook-state';
import { positionHolds, readTranscriptTail } from '../infrastructure/transcript-position';
import type { TranscriptPosition, TranscriptTail } from '../infrastructure/transcript-position';

function positionFor(tail: TranscriptTail, transcript: string, byte: number): TranscriptPosition {
  return { path: transcript, byte, dev: tail.dev, ino: tail.ino };
}

// The record's admission stamp: the end of the first transcript line naming
// the call's id — its tool_use entry — so the inline interval locate resumes
// at the call. Falls back to the file's own start.
function admissionPositionFor(tail: TranscriptTail, transcript: string, toolUseId: string): TranscriptPosition {
  const call = tail.lines.find((line) => line.text.includes(toolUseId));
  return positionFor(tail, transcript, call?.endByte ?? 0);
}

function main(): void {
  const input: DeniedDispatchInput = {};
  const state = readHookState(true);
  const dispatches = state.skill_dispatches ?? {};
  const claims = state.slot_dispatches ?? {};

  // Records needing reconstruction, resolved to their calling transcript;
  // a record whose transcript cannot be resolved is marked unavailable.
  const records: { key: string; transcript: string }[] = [];
  const unresolvable: string[] = [];
  for (const [key, record] of Object.entries(dispatches)) {
    if (record.transcript_unavailable === true || record.tool_use_id === undefined) continue;
    const transcript = callingTranscriptPath(record, input);
    if (transcript === null) {
      unresolvable.push(key);
      continue;
    }
    if (record.scan_position !== undefined
      && record.scan_position.path === transcript
      && positionHolds(record.scan_position)) {
      continue;
    }
    records.push({ key, transcript });
  }
  // Claims stamped with a transcript path and no valid position. Absent and
  // null transcript_path fields stay untouched — nothing was recorded.
  const staleClaims = Object.entries(claims).filter(([, claim]) =>
    claim.tool_use_id !== undefined
    && typeof claim.transcript_path === 'string'
    && !(claim.scan_position !== undefined
      && claim.scan_position.path === claim.transcript_path
      && positionHolds(claim.scan_position)));

  // Collection IO outside the lock: each needed transcript read once.
  const tails = new Map<string, TranscriptTail>();
  const readTail = (transcript: string): TranscriptTail | undefined => {
    let tail = tails.get(transcript);
    if (tail === undefined) {
      const read = readTranscriptTail(transcript, 0);
      if (read !== null) {
        tail = read;
        tails.set(transcript, read);
      }
    }
    return tail;
  };
  const collected: DeniedCollect = { input: {}, tails: new Map(), hits: new Map(), records: new Map() };
  const wanted = new Map<string, Map<string, Set<string>>>();
  for (const { transcript } of records) {
    const tail = readTail(transcript);
    if (tail !== undefined) collected.tails.set(transcript, tail);
  }
  for (const { key, transcript } of records) {
    if (!collected.tails.has(transcript)) continue;
    const record = dispatches[key];
    let bySession = wanted.get(transcript);
    if (bySession === undefined) {
      bySession = new Map();
      wanted.set(transcript, bySession);
    }
    let ids = bySession.get(record.session_id);
    if (ids === undefined) {
      ids = new Set();
      bySession.set(record.session_id, ids);
    }
    ids.add(record.tool_use_id!);
  }
  for (const [transcript, tail] of collected.tails) {
    const fileWanted = wanted.get(transcript);
    if (fileWanted === undefined) continue;
    for (const [sid, byId] of denialHits(tail.lines, fileWanted)) {
      let bySession = collected.hits.get(sid);
      if (bySession === undefined) {
        bySession = new Map();
        collected.hits.set(sid, bySession);
      }
      for (const [id, hit] of byId) bySession.set(id, hit);
    }
  }
  const claimHits = new Map<string, { ended: boolean }>();
  for (const [key, claim] of staleClaims) {
    const tail = readTail(claim.transcript_path as string);
    if (tail === undefined) continue;
    const hits = denialHits(tail.lines, new Map([[claim.session_id, new Set([claim.tool_use_id!])]]));
    claimHits.set(key, { ended: hits.get(claim.session_id)?.has(claim.tool_use_id!) ?? false });
  }

  let written = 0;
  let released = 0;
  mutateHookStateStrict((live) => {
    for (const key of unresolvable) {
      const record = live.skill_dispatches?.[key];
      if (record === undefined || !dispatchMatchesSnapshot(record, dispatches[key])) continue;
      record.transcript_unavailable = true;
      written += 1;
    }
    for (const { key, transcript } of records) {
      const record = live.skill_dispatches?.[key];
      if (record === undefined || !dispatchMatchesSnapshot(record, dispatches[key])) continue;
      const tail = tails.get(transcript);
      if (tail === undefined) continue; // unreadable: nothing to bind
      if (record.admission_position === undefined) {
        record.admission_position = admissionPositionFor(tail, transcript, record.tool_use_id!);
      }
      if (record.scan_position === undefined) {
        record.scan_position = record.admission_position;
      }
      collected.records.set(key, { record: structuredClone(record), position: positionFor(tail, transcript, 0) });
      written += 1;
    }
    // The shared apply: denied records retire, the rest advance their scan
    // position to the read's end. collected.input has no session filter.
    reconcileDeniedDispatchesInState(live, collected);
    for (const [key, snapshot] of staleClaims) {
      const claim = live.slot_dispatches?.[key];
      const outcome = claimHits.get(key);
      if (claim === undefined || outcome === undefined || !slotDispatchMatchesSnapshot(claim, snapshot)) continue;
      const tail = tails.get(snapshot.transcript_path as string)!;
      if (!positionHolds(positionFor(tail, snapshot.transcript_path as string, 0))) continue;
      if (outcome.ended) {
        delete live.slot_dispatches![key];
        released += 1;
        continue;
      }
      claim.scan_position = positionFor(tail, claim.transcript_path as string, tail.nextByte);
      written += 1;
    }
    for (const entry of Object.values(live.pending_inline_completions ?? {})) {
      if (entry.start_position !== undefined) continue;
      const record = Object.values(live.skill_dispatches ?? {}).find((dispatch) =>
        dispatch.session_id === entry.session_id && dispatch.tool_use_id === entry.start_tool_use_id);
      entry.start_position = record?.admission_position ?? null;
      written += 1;
    }
  });

  if (written === 0 && released === 0) {
    process.stderr.write('reconcile-transcript-positions: nothing needed reconstruction\n');
    process.exit(2);
  }
  process.stdout.write(`reconcile-transcript-positions: ${written} positions written, ${released} claims released\n`);
  process.exit(0);
}

main();
