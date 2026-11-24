# Final-shape check, hook-guards, slot C (round: A's autopilot picks of 2026-11-22)

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Task

A recorded its picks in /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-guards/forks/approval-record.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-guards/forks/effort-evidence.md (sections "Question", "Findings" pitfalls, "Taken"). Changes against the merged notes: the approve script takes `--words`; the approval-skill, phase and deliverable guards live once in `resolveGateTransition`, the prompt stamp and main-session caller checks in the script; `hookEffortLevel` deleted on every path; the `effort-failure` branch deleted; reconcile also re-reads open `effort_failures` and clears only on `verified`.

Run one focused check: does any binding decision as written break a consumer, contradict a lock, leave a guard with no home, or fail to remove the seed's failure? Name each defect with path and symbol and its consequence. Say "no defect" when none. Under 40 lines. Do not re-argue picks without a concrete defect.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-guards/slots/final-shape-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-guards/slots/final-shape-C.md"
