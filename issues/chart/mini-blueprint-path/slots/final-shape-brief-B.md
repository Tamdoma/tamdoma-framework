# Final-shape check brief, mini-blueprint-path, slot B

Round: A's autopilot picks for forks gate-route (1a 2a 3a), run-time-inputs (1a 2a), walk-runbook (1a), leaf-split.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Task

Read the `## Taken` section of each file in /home/ivan/Work/infra/tamdoma/framework/issues/chart/mini-blueprint-path/forks/: gate-route.md, run-time-inputs.md, walk-runbook.md, leaf-split.md. Mechanisms added from the rebuttals: the shared lookup used by both `draft` and `run-dir` (gate-route 2a, 3a), the scoping of derivation to `repairs_with` phases earlier than the current slot (gate-route 2a), `validateNoFillInputValue` over every `inputs` value plus one anchored `<filled-by-orchestrator...>` entry (run-time-inputs 2a), and the walk-runbook close rule. Run one focused check: does any of these, as written, fail against the code on framework main (name path and symbol), contradict a lock or another Taken answer, or leave the seed's expected behavior unmet? Report only concrete defects with evidence and consequence, or "none". Keep it under 40 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/mini-blueprint-path/slots/final-shape-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/mini-blueprint-path/slots/final-shape-B.md"
