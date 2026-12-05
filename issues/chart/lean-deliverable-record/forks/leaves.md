# Leaves: split and dependencies

## Question

1. How is the work split into leaves, and what does each wait on?

### Carries

forks/outbox.md and forks/note.md `## Taken`; lean-walk-control forks/leaves.md `## Taken` (L4 record, L5 single writer, leaves split further at the akrogon leaf limit once that change merges); map split proposals in slots/map-A.md, map-B.md, map-C.md, map-D.md section 8 and slots/map-rebuttal-C.md.

## Findings

All four slots proposed two or three leaves behind walk control: B D1 projector (after L4) and D2 wire-in (after D1, L5); C two leaves after its rebuttal (contract and projector after L4; advance wire-in and teaching text after D1, L5); D note capture then publication (after L4, L5); A writer, note, chart producer (the producer was dropped in forks/note.md 6a).

## Taken

A's pick under semi-autopilot, 2026-12-05 (signposts 1a measure first; 8a one implementation per job).

1. Two leaves, both in the framework repo:
   - `deliverable-outbox`: record v1 type, pure projector, outbox writer under the kernel lock, reader rules (newest complete line, torn tail, damaged line, unknown version), catch-up command, advance wire-in after the tuple rename (warn-only, open visits removed by the caller) and the advance printing every closed visit key. Blocked by lean-walk-control L4 (record with bindings and per-file outputs) and L5 (single advance).
   - `deliverable-note`: note file format, the `deliverable-note` command and its checks, the undecided list, teaching text in the orchestrator close guidance (summary is the changelog entry, source above the marker, edits through the command), the proofs named in forks/note.md. Blocked by `deliverable-outbox`.
   Proof for both runs in lean-walk-control's L1a scripted acceptance walk fixture plus D's backlink recording; the L1b walk slice reports note count and authoring time before and after (D). Each leaf is split further at the akrogon leaf limit once the operator confirms that change merged.
   Rejected: one leaf (the note needs the outbox's file contract first and is independently checkable); a third chart-producer leaf (forks/note.md 6a).
