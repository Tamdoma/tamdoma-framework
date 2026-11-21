# Design: apply-change-rerecord

## Binding decisions, verbatim

### apply-change-context (#731), from issues/chart/completion-log-stops/forks/apply-change-context.md

A's pick under full autopilot, 2026-11-19, not operator words: **1a 2a 3a**.

Reason: 1a fixes all 11 wrappers where the context is built (signpost 3a), precedent context-build.ts:337-343. 2a removes the one ambiguity matching a skip shape; the reply keeps one owner. 3a: both recordings' context changes, so both are stale under the recorded-output rule; the no-change case exercises the early-end shape. The paid re-record is its own leaf (signpost 4a).
Rejected: 1b (fixes 1 of 11, duplicate text), 1c (keeps the optional hop that failed), objective reminder or hook retry (wrong layer), 2b (two owners of the reply), 3b (stale compositions recording), rewording write-content's "skip unrelated post-dispatch sequencing" (C; once injected the log step is inside the route).
Standing dissent: C prefers 2b (reply and facts header in the skeleton).
Binding avoidance mechanisms: the injection keys on the selected subroutine naming `_shared/subroutines/targeted/apply-change.md`, asserted on arch-research-keywords; the re-record leaf states that one passing run does not prove the skip rate is gone.

Exclusion: 1a and 2a belong to leaf apply-change-skeleton-in-context; this leaf owns 3a.

### Signposts: 4a, hard limits (issues/chart/completion-log-stops/forks/signposts.md)

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation: a fresh model call is made because a model-facing input changed (the injected skeleton and its wording), under the leaf grant only.

## Leaf architecture

- Owned: the two recording folders and one new case folder under `.claude/hooks/tests/fixtures/apply-change-routes/recordings/`, the capture driver's case list in `.claude/workflow/scripts/run-apply-change-proof.ts`, `.claude/workflow/scripts/lib/apply-change-diff.ts` (case union at :13 and the one-changed-file rule at :139-150, which a no-change case breaks), `check-apply-change-proof.ts`, and the `.claude/hooks/tests/apply-change-routes.test.ts` recording case lists (:322, :337 on main b68bc3273; the earlier :274 moved when apply-change-skeleton-in-context merged). (A,C)
- Blocked-by: apply-change-skeleton-in-context.
- Needs row N1 (paid model launch grant) approved by the operator 2026-11-20; the grant and its bound are in readiness.yaml. A's reading: the approval named this leaf's row "re-record the apply-change recording" with no bound, and covers the leaf's drafted paid work (both recordings and the no-change case) at the bound in readiness.yaml, which A set no wider than the precedent row the operator approved (at most 2 runs per capture).
