# Final-shape check brief: photo-gate-holds-reply after leaf review

Read the last `Correction` paragraph under `## Taken` in /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/forks/walk-gates.md, then the corrected draft /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1aba472b-3236-4750-a83d-0d33861b0865/scratchpad/leaves/photo-gate-holds-reply/photo-gate-holds-reply/ (brief.md, design.md). Changes: photo-gate.ts records its resolved targets on every run and the gate reads that record; the design-prep floor carries the `PHOTO_MIN_VERSION` condition.

One focused check: is there a mechanism or contract error in this shape, or a missing consumer? Name each with path:line read today and the smallest change. Do not re-argue a recorded standing dissent or the rejected options. Say "none" if you find nothing. Under 200 words.

Reading rule: read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, for process text.

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/slots/leaf-final-<X>.md (<X> your slot letter), then run:

hc send t1xr "done <X>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/slots/leaf-final-<X>.md"
