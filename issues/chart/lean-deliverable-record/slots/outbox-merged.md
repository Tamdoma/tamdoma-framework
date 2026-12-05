# Outbox fork, merged notes (A, B, C, D), 2026-12-05

Sources: outbox-A.md, -B.md, -C.md, -D.md.

## 1 Shape on disk
- One append-only `outbox/deliverables.jsonl` per workspace beside `orchestrator/phase-records.jsonl`; each line self-contained; readers take the last complete line per record id (A,B,C,D; D changed sides). Rejected: immutable file per visit, cannot take a late or revised note without one file per revision (A,B,C,D); overwrite in place loses what was recorded (A,C).
- Evidence: lean-walk-control forks/record.md Taken 1 (A,B,C,D); signposts-semi-merged.md lock (B,C); Joshi arXiv 2611.19960, 2026-11-15 (A,B,C).
- Pitfalls: torn last line damages the next append: writer starts on a fresh line, reader skips an incomplete last line and reports it, tested by interruption then another append (C,D). Catch-up copies a header still being retried: projector skips the visit equal to the tuple's current visit (B). Two appenders: one projector function is the only writer of the outbox, the note command calls it (A,B,D). Line must be a pure function of its inputs, no projection time in it, so two identical runs collapse (B,C).

## 2 Identity
- Record id = visit key, scoped to the workspace file (A,B,C,D).
- Revision: integer counter raised on content change (A,C) · content hash of the line, no counter, order from line position (B) · nothing beyond the visit key (D). C also proposed a `content_sha256` beside the counter. B: a counter needs read-then-write and can race; D: a revision must not be prescribed as the push key.
- Agreed: nothing is named a portal key; the push chart composes its outside key with tenant and workspace scope under N8 (A,B,C,D). Rerun with no change writes nothing (A,B,C).
- Evidence: portal-old idempotency.ts `replay`, same key with a different body refused (A,B,C); OxyHQ Gemies PR 206, 2026-12-03, replay identity and effect dedup are separate (D); CloudEvents v1.0 (A).
- Pitfall: same visit tuple under two workspace roots must not select each other's record (D).

## 3 Header facts the phase record lacks
- Ask lean-walk-control (unhanded) to add `bindings` to the phase record (A,B,C); omit (D: no current consumer). If refused, leave out, never read live state (B,C).
- Position, total, last-phase marker: omit (A,B,C,D; B changed sides on position and total). B alone keeps a raw "where the advance sent the walk next" (next phase, ended, returned to caller) as the only source for Finished; C and D: `invokes_blueprint` makes "ended" a false completion signal, portal question.
- Evidence: blueprint `bindings:` in advertising-landing-page, satellite-network-v2, live-site-audit (B,C); `walk-receipt.ts` `WalkReceipt` already records bindings (C); `enterBlueprintChecked` writes `blueprint_bindings` into state.md and the next entry replaces them (B).
- Pitfall: projector imports no state.md reader; catch-up after a blueprint edit gives the same header (C,D).

## 4 Cited files
- Path and sha256 from the phase record only, no copy; cost stated: files cited before N8 may be overwritten by later runs and are then text-and-facts only (A,B,C,D).
- B adds a per-file "still the closed bytes" fact at projection; C puts that check in the push (verify hash before upload, skip on mismatch). D: a reader must not present a replacement as the original.
- Evidence: `.spec/` gitignored and excluded from phase-close commits (B,C); rerun overwrites the same promoted folder (B); old portal resources link only (A,B,C).

## 5 Work outside a walk
- Off route for v1; reopen with a concrete run that needs it (A,B,C,D; C changed sides). The changelog need is met inside walks by the note (B,C), see forks/note.md Q4. The Destination says "kept" is not "exported" (D).

## 6 Versioning
- `schema: deliverable-record-v1`; optional additions stay v1; readers ignore unknown keys; a changed meaning bumps to a new version, no converter (8a); the reader reports an unsupported version instead of reading it as v1 (A,B,C,D; B and C changed sides). B: a version bump is handled by rebuilding the outbox from phase records and notes, so those sources are never deleted by this chart.

## Where slots differ
- Q2 revision form: counter (A,C) vs content hash (B) vs none (D).
- Q3 bindings: add (A,B,C) vs omit (D); "next/ended" raw fact (B) vs omit (A,C,D).
- Q4 stale-file fact: at projection (B) vs at push (C).

## Open questions raised
- U4 (B): does a blueprint called through `invokes_blueprint` get its own `walk_id`, and whose bindings does it carry? Answer lives in lean-walk-control forks/advance.md Taken 4.
- U5 (B): mark which cited files are in git and which under `.spec/`.
- Rotation of the outbox: non-goal for v1 (A,C).
