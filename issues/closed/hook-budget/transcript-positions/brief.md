# Brief: transcript-positions

## What

Skill admission, slot-claim collision and phase close learn host denials of earlier Skill calls by reading only transcript bytes appended since each call was admitted, so their cost no longer grows with transcript length; records without a valid position are reconstructed by one explicit outside-hook command.

## Why

#476: every Skill admission re-parses the calling transcript from its first line (`denialKindsForTranscript`), reading to end of file whenever any call is open; at 132 MB admission took 11 s against the 8 s fail-closed pretool-skill timeout and blocked every dispatch in the session. The earlier single-pass fix (denied-dispatch-scan) kept the growth term; the slot-liveness scan (`808046af4b`) added a second whole-transcript read.

## Done-criteria

1. A denied Skill call is retired at the next admission, a slot whose call has a tool_result is released on collision, and phase close still refuses on a denial conflict, with the same verdicts as the base on the same transcripts (red-first: a transcript where the base reads the whole file for one open call).
2. Each of admission reconcile, slot-collision check and phase-close reconcile reads only transcript bytes after the stored position of the records it examines: on a large transcript with one open call and a small appended tail, the bytes read are bounded by the tail, not the file size.
3. A half-written last line is not consumed: a later read sees the completed line and resolves it.
4. A transcript that shrank or was replaced (different device/inode at the same path) invalidates the stored position; the affected record is not resolved from the stale offset.
5. A record or slot claim without a valid position blocks only a same-key retry, a claim on its slot and a claim while it counts toward the session cap, each refusal naming the reconcile command; other admissions proceed without reading its history.
6. (C) The explicit reconcile command, run outside hooks, reconstructs positions for every dispatch record without one, for every slot claim stamped with its claim-time transcript path, and for legacy pending-inline entries where an admission position exists, resolving their denials; a slot claim made without a transcript path stores that absence, is released only by the existing claim expiry, and is outside bootstrap scope; a following admission does not repeat the bootstrap read.
7. An inline completion interval is found by parsing forward from the admission position its pending entry carries; for a skill with no dispatch record the start line is located by id substring before parsing forward.
