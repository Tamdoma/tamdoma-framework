# Brief: test-portability final-shape check, slot C

You are slot C, a consultant on the chart at /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630. Slot A (the door, hc address t3k) owns the record. This is one focused check, not a new map or review.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Context you receive

- Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/forks/test-portability.md, sections `## Question` and `### Carries`.
- Merged notes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/test-portability-merged.md.
- The proposed final shape (A's autopilot pick) to check: /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/test-portability-final-shape.md.
- Code at HEAD 033322bc19 in /home/ivan/Work/infra/tamdoma/framework, read-only for you. Scratch probes under /tmp/claude-1000/ only.
- Security: never read .env files (.env.example included) or any token value.

## Task

Check each of C1 to C6 in the proposed final shape:

1. Can a builder implement it and prove it as stated, given the code you inspect?
2. Does it break an existing proof or test, or leave a trap the shape does not remove?
3. Does it conflict with a Carries lock or signpost?

Return only disagreements, each with the correction code, what is wrong, the evidence (path and function, tier, date) and the change you propose. Do not re-argue a pick already rebutted unless you have new evidence. Write `none` when you have none. Under 300 words. Edit no file other than your return file.

## Return

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/test-portability-final-check-C.md, then run:

`hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/test-portability-final-check-C.md"`
