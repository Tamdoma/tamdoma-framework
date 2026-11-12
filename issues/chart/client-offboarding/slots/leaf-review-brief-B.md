# Leaf review and final-shape check, chart client-offboarding, slot B

You are slot B. Two tasks in one return.

1. Final-shape check. A recorded its picks for fork export-shape under full autopilot: /home/ivan/Work/infra/tamdoma/framework/issues/chart/client-offboarding/forks/export-shape.md, section "## Taken" (the "## Findings" section shows the evidence and the charting observations). Check only whether a pick adds a mechanism or contract that is wrong at HEAD 49522eb576 or conflicts with a lock, Taken answer or another pick. Note: Q8 changed after the rebuttals (now deferred, because the kit `Reference:` lines are pointers the builder agent reads).
2. Leaf review as the implementer. Read the draft leaf files in /home/ivan/Work/infra/tamdoma/framework/issues/chart/client-offboarding/slots/leaf-drafts/client-handover/ (ISSUE.md, handover-export/brief.md, design.md, readiness.yaml, state.yaml). Return disagreements with evidence: a done-criterion you cannot meet within the leaf's ownership, one that names a test file or count or claims repo health, a binding decision with no home, a reused interface whose precondition does not hold (check `effective-policy.ts` `collectRequests` and `checkPoliciesForRequests` signatures and behavior), a missing exclusion, a registration surface a new user-invocable admin skill needs, an operation the brief names with no proof in readiness.yaml, or a criterion that rests on something unproven.

Disagreements only, each with file and section and evidence (tier, source, date). Say "none" for a task you accept. Under 50 lines. Locks: never read .env files or token values; no live or paid calls; change no file outside your return.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/client-offboarding/slots/leaf-review-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/client-offboarding/slots/leaf-review-B.md"
