# Brief: denied-scan-single-pass

## What

`reconcileDeniedDispatchesInState` in `.claude/hooks/infrastructure/hook-state-tracking.ts` finds host denial stamps by reading each distinct calling transcript once per reconcile. Today it reads once per dispatch record. Every record's retire, keep or conflict outcome stays the same. The function keeps its signature and report shape, so admission (`pretool-skill.ts`) and phase close (`advance-phase.ts`) need no change.

## Why

In a long session the reconcile ran `deniedToolUseKind` once per same-session dispatch record, and each call streamed the whole transcript. With 46 records on an 84 MB transcript that took about 7.6 s, close to the 8 s pretool-skill hook timeout. The host then killed the hook and launched the Skill with no dispatch record, slot claim or declared-output window (Tamdoma/tamdoma-framework#337). Charting measured one full scan at about 1 ms/MB (298 ms on a 289 MB transcript). On a synthetic 88 MB file with 46 ids, 46 scans took 714 ms and one pass took 137 ms.

## Done-criteria

1. A reconcile over many same-session dispatch records whose calling transcript is the same file opens and reads that file once. Before this change it reads the file once per record.
2. One reconcile over a mixed batch decides every record as the per-record check did before:
   - A stamped, denied record retires to `not_started: 'denied'` evidence and releases its slot claim and declared-output window.
   - A record whose first matching `tool_result` is unstamped is kept, even when a later result for the same id is stamped.
   - A record with no result yet is kept.
   - A record from another session is kept when the reconcile is session-filtered.
   - A stamped record that also holds a receipt, claim or completion is kept and reported as a conflict.
3. Records whose calling transcripts differ are each decided from their own file in the same reconcile. That covers a main caller transcript and a nested agent transcript.
4. An unreadable calling transcript keeps every record that names it, while records naming other readable transcripts in the same reconcile are still decided.
5. Admission and phase close keep their current denied-dispatch behavior: a denied slot dispatch releases its claim and the re-dispatch admits, a subagent retry retires a denial in the main caller transcript, and phase close receives the same `deniedConflicts`.

Before and after reconcile timings on the same host, at a stated transcript size and record count, go in the implementation report as evidence, not as a pass or fail cap.
