# Final-shape check, analytics-port, slot C (round: A's autopilot picks on port-unit, live-clause, apply-proof-gaps)

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Proposed final shape (corrections against map-merged.md marked NEW)

Read the three fork files' `## Question` and `## Findings`: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/forks/port-unit.md, live-clause.md, apply-proof-gaps.md. A's picks: port-unit 1a; live-clause 1a, 2a; apply-proof-gaps 1a, 2a, 3a.

- NEW live-clause 1a: reading R2 (A's, labelled; R1 named): the reference publish on GTM-WM22RG2N counts; leaf `analytics-live-readback` runs the framework copy on a copy of Buffalo's saved deliverable dir, input file named by path, after a read-only `versions:live` read shows version 10 with this skill's description; result `readback-only`, `matched: true`, zero writes.
- NEW live-clause 2a: two issues; `analytics-apply-port` (leaves `analytics-apply-port`, `apply-proves-its-run`, sources empty) and `analytics-live-readback` (one leaf, blocked-by `analytics-apply-port`, sources #795).
- NEW apply-proof-gaps 1a: exact own-resource content check (duplicates halt before publish); `DESIRED_STATE_MISMATCH` moved into `apply-gtm-api.ts`; `run-execute-branch-live.ts` and `.claude/workflow/scripts/fixtures/execute-branch/{apply,declined}` deleted; `outputs.json` removed before the first API call; stale text list without `Analytics.astro`.

## Task

One focused check: does any NEW line break a lock (seed-795 `## Taken`, signposts 3a, 5a, 6a), contradict evidence you hold, or leave a criterion a leaf cannot pass? Return only defects with fact, evidence and consequence, or "none". Under 25 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/slots/final-shape-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-port/slots/final-shape-C.md"
