# Phase-end record and walks started on the old release

## Question

1. Shape, writer and crash order of the phase-end record.
2. What counts as a dispatch, a repeat and a block.
3. How a walk started on the old release continues (no migration layer).

### Carries

Signposts 6a (phase-end record for the portal), 7a, 8a (no migration layer); lean-scoreboard forks/bench.md and map-merged F11, P6 (record fields); lean-deliverable-record consumes the record.

## Findings

map-merged.md W7, W8; map-rebuttal-C.md 7; map-rebuttal-D.md (W7 two items); picks-final-check-B.md N6; picks-final-check-D.md P2.2, P3.2-3.

## Taken

A's pick under semi-autopilot, 2026-12-05.

1. One append-only `orchestrator/phase-records.jsonl` per workspace, one line per closed visit, keyed by visit (`walk_id`, phase, `entered_at`). `walk_id` is stamped at enter; walks entered on the old release use `blueprint:entered_at`. Written by the advance command only, after promotion and before the tuple rename; always appended, and readers take the last line per visit key, so a retry after a crash between append and rename writes a corrected line and no duplicate counts (B N6, C7). Proven by an injected crash at each boundary: after promotion, after append, after rename; each retry yields one effective line, the next tuple and one promotion (D). Decide never reads the record or the event file; its module imports no reader (B R2). Fields: blueprint, phase, `walk_id`, entered and closed times, `closed_by` (advance, approve, skip, rewind, accept-units), dispatches, repeat dispatches, blocks by code, gate failures, halt codes, session ids, outputs (path, sha256, bytes, mtime), approval origin, accepted units, declared model and effort pins with observed values only when the host reports them, framework release, host version. Rejected: one JSON file per phase (A; rewind and visit identity, C); counters in shared state (B K6b); deriving later from transcripts (lean-scoreboard P6).
2. A dispatch is one admission binding; a repeat is a second binding for the same skill and unit in the same visit; a duplicate stop or callback is not a dispatch; a block-ledger row counts only when its session id is one of the visit's sessions and its time is inside the visit (the ledger sits in the git common dir across worktrees); anything not attributable is written `unknown`, never zero (D).
3. Continue in place: the tuple file and fields stay; old `.hook-state.json` is ignored with one message; removed commands print one message (S7a). A walk parked at a checkpoint is re-derived from tuple and phase definition and takes one fresh approval. The release note tells the operator to finish the current phase on the old release before updating (D: a missing new binding does not prove the old skill made no outside change). A walk updated mid plain phase gets the no-binding refusal naming the skill and listing which declared outputs already exist; the model decides whether to rerun, under S5a with data loss and outside effects leaning keep. Done-criterion fixtures: an old-release `.spec` parked at a checkpoint continues to the next tuple after approval; an old-release `.spec` mid plain phase gets the refusal and no skill effect runs twice. Rejected: re-enter with `enter-blueprint.ts` (resets entry time, B); a migration script (8a); mandatory rerun (D).

Correction, 2026-12-05 (A's pick under semi-autopilot, from lean-deliverable-record forks/outbox.md Taken 3a, peer-checked in that chart's slots/outbox-final-check-*.md): the phase record also carries `bindings`, the walk's bindings as stamped at enter; a blueprint called through `invokes_blueprint` gets its own `walk_id` at its enter and records its own bindings. Reason: two walks of one blueprint in one workspace differ only by bindings, and the outbox projector must not read live `state.md`. Standing dissent: lean-deliverable-record slot D (no current reader). This chart's L4 carries the field.

Correction, 2026-12-05 (A's pick under semi-autopilot, from lean-deliverable-record forks/note.md Taken 6a, peer-checked in slots/note-final-check-*.md): outputs are listed one entry per file (path, sha256, bytes, mtime), including each file inside a declared output folder such as `outputs.deliverable_dir`, never one entry per folder. Reason: a deliverable note's tables and attachments cite one output file and are checked against its hash. If L4 cannot do this, lean-deliverable-record leaves tables and attachments unbuilt.
