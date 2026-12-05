# Outbox: file shape, identity, header, cited files, work outside a walk

## Question

1. Shape on disk: one append-only JSONL per workspace where a later line for the same record replaces the earlier one (map X3, B, C), or one immutable JSON file per visit written once after the close (D)?
2. Identity: is the record id the visit key and a separate revision number part of a later push key (B rebuttal R1), or does the chart fix only the local visit key and leave any outside key to N8 (D rebuttal G1/G9)?
3. Header facts the phase record lacks (bindings, phase position, phase total, last-phase marker): ask lean-walk-control, still unhanded, to add them to `phase-records.jsonl` (B rebuttal R4), or have the projector read them at projection time from what the advance holds (C rebuttal X9), or leave them out (D rebuttal X5/X9)?
4. Cited files: reference by path and hash only and accept that later runs overwrite them before N8 (B rebuttal R2), or copy client-named attachments into the outbox at projection?
5. Work outside a walk (changelog, status report, handover runs): a `mode: direct` record in a `global` outbox (C rebuttal X7), or off route until a run shows the need (B, D)?
6. Versioning: additive changes only within `deliverable-record-v1` (B, C) or a new local version allowed when a meaning changes (D rebuttal G3)?

### Carries

- Locks: signposts 7a, 3a, 4a with the deterministic rule and its 2026-12-03 correction, 8a (forks/signposts.md `## Taken`); semi-signposts `## Taken` (6a: workspace is an input, no new `activeWorkspace()` caller); signposts-semi-merged.md `## Changes from A's draft` (minimal append-only outbox per closed phase, no portal payload before N8).
- Upstream: lean-walk-control forks/record.md `## Taken` (phase-records.jsonl, visit key, last line wins, fields), forks/advance.md `## Taken`, forks/leaves.md `## Taken` (L4 record, L5 single writer).
- Map agreed points G1-G12 and pitfalls T1-T10 (slots/map-merged.md); rebuttals slots/map-rebuttal-B.md, -C.md, -D.md.
- Settled in the map by all four slots: projection after the tuple rename, warn-only, the same projector rerun as catch-up (X4); raw `closed_by`, no `started` line (X5); no client id field (G9); no delivery state in the outbox (G10).

## Findings

slots/outbox-A.md, -B.md, -C.md, -D.md (blind notes); slots/outbox-merged.md; rebuttals slots/outbox-rebuttal-B.md, -C.md, -D.md; final checks slots/outbox-final-check-B.md, -C.md, -D.md (shape 1) and slots/outbox-final-check-2-B.md, -C.md, -D.md (shape 2). The kernel lock in 1 was proposed by B and D in check 2 and found in the repo by A (`.claude/hooks/infrastructure/agent-ledger.ts` `withLedgerAppendLock`: flock through Bun FFI, libc or libSystem, released on process exit), so it got no third check.

## Taken

A's pick under semi-autopilot, 2026-12-05. Round printed in A's terminal; reply `1a 2a 3a 4a 5a 6a`. Signposts that decided: 7a (local record, no push before N8), 8a (fix forward, no migration layer, one implementation per job), 4a with the deterministic rule (scripts check only one-right-answer facts), semi lock "minimal append-only outbox per closed phase".

1a. One append-only `outbox/deliverables.jsonl` per workspace beside `orchestrator/phase-records.jsonl`; each line self-contained (header + note); readers take the newest complete (newline-terminated) line per record id and skip an incomplete last line.
  - One kernel file lock (flock, released when the holder exits, the pattern of `agent-ledger.ts` `withLedgerAppendLock`) serializes every caller: the advance, the note command and a catch-up run. A caller waits a bounded time; on timeout the advance only warns and a later catch-up projects the visit. Inside the lock the writer: drops bytes after the last committed newline; reads the open visit keys; for each eligible visit reads the effective (last) phase-record line, the newest outbox line and the current note file; appends only when the new line differs from the newest line for that key. The outbox lock is independent of lean-walk-control's owner; a caller with no Claude ancestor may run catch-up, since the outbox is not the tuple.
  - The projector is a pure function of (phase-record line, note or none); no header value comes from `state.md` or the blueprint file; the caller removes every open visit first (all `parallel-with` members of the open slot, both frames during an `invokes_blueprint` call). The line holds no value that differs between two runs on the same inputs (no projection time).
  - Rejected: one immutable file per visit (cannot take a late or revised note; D changed sides); overwrite in place (loses what was recorded); a pid lock file (pid reuse and stale-lock takeover races, B, C, D); the walk owner as the lock (identity check, admits two calls from one session, B, C, D).
2a. Record id = visit key (`walk_id`, phase, `entered_at`), scoped by the workspace file. No revision field; a rerun writes nothing when its line equals the newest line for that key (compare with the newest line only, so client -> internal -> client keeps the third decision). The push chart derives any outside key, with tenant and workspace scope, under N8. Rejected: a counter (read-then-write race, A and C first); a stored content hash (derivable, C's standing preference).
3a. Correction requested from lean-walk-control (unhanded; appended to its forks/record.md `## Taken`): the phase record adds `bindings`, the walk's bindings as stamped at enter; a called blueprint gets its own `walk_id` at its enter and records its own bindings. Phase position, total, last-phase and "where the walk went next" stay out. If walk control drops the field, bindings stay out; the projector never reads live state. Rejected: read at projection (wrong on catch-up after the next entry replaces `state.md` bindings, B); all five fields (portal progress UI with no consumer; `invokes_blueprint` makes "ended" a false completion, C, D). Standing dissent: D (omit bindings, no current reader).
4a. Outputs by path and sha256 from the phase record only; no copy; no stored "still current" or "in git" flag. Digests are checked when a file is used: at push (push chart) and when the note writer cites a file (forks/note.md). Cost, accepted: files cited before N8 may be overwritten by later runs (`.spec/` is gitignored; reruns reuse promoted folders) and are then sent as text and facts only. Rejected: copying client files into the outbox (a private archive with no consumer).
5a. Work outside a walk (changelog, status report, handover, direct runs): off route for v1, reopened only by a concrete run that needs it; the changelog need inside walks is forks/note.md. The Destination's keep list means kept, not exported. Rejected: `mode: direct` in a `global` outbox (a hand-built header with no phase line; `global` has no physical folder; C changed sides).
6a. `schema: deliverable-record-v1`; `schema` and `record_id` are the fixed outer envelope of every version; optional additions stay v1; readers ignore unknown keys; a changed meaning gets a new version, no converter. A reader meeting an unknown version for a record reports it and never serves an older line for it as current; a complete line with no readable `record_id` makes the reader report the file as damaged. A writer holds back for a record only when its newest line's `schema` is a name it does not know (written by a newer release); an older known name is just a different line.

Binding mechanisms carried into leaves: the kernel lock, in-lock reread order, open-visit removal by the caller, pure projector, no-change no-write, torn-tail rule, damaged-line rule, unknown-version rule, no state.md or blueprint read for header values.

```text
1a
deliverables.jsonl
 v1 header
 v1 header+note  <- newest
 v2 header
```
