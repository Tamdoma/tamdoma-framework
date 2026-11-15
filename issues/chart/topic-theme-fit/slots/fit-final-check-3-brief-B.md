# Brief: fit final-shape check, slot B

You are slot B, a consultant on the chart at /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit. Slot A (the door, hc address t3k) owns the record. This is one focused check, not a new map or review.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Context you receive

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/INTAKE.md, section `## Source: Tamdoma/tamdoma-framework#583`.
- Fork with the binding decisions: /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/forks/fit.md, sections `## Question`, `### Carries` and `## Taken`.
- The operator's answers: /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/forks/shortage-and-recording.md, sections `## Question` and `## Taken`.
- Locks: a config edit before first deploy stays refused (`CONFIG_HASH_MISMATCH`); config bytes, config hash and seeds do not change; a live network stays as it is; scripts check function only.
- Operator correction, verbatim: "loosen the themes, don't make it too strict".
- The proposed final shape to check: /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/fit-final-shape-3.md.
- Code at HEAD 7f6b9be9a4 in /home/ivan/Work/infra/tamdoma/framework, read-only for you.

## Task

This is revision 3. Only C3 and C4 changed (marked rev 3), after the revision 2 checks (slots/fit-final-check-2-B.md, -C.md, -D.md, readable). Check only C3 and C4 in revision 3:

1. Does it carry out the operator's correction without undoing the operator's picks 1a, 2a, 3a or a lock?
2. Can a builder implement it and prove it as stated, given the code you inspect?
3. Does it break an existing proof or leave a trap the shape does not remove?

Return only disagreements, each with the correction code, what is wrong, the evidence (path and section or function, tier, date) and the change you propose. Write `none` when you have none. Edit no file other than your return file.

## Return

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/fit-final-check-3-B.md, then run:

`hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/topic-theme-fit/slots/fit-final-check-3-B.md"`
