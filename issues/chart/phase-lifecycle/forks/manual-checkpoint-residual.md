# Manual checkpoint residual

## Question
Q1. #223's backlink symptom is #225. Does its earlier manual `seo-review` checkpoint failure share that cause, or is it a separate phase-entry defect, and who supplies the original phase-entry and failure records?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)
- [skill-fork-lifecycle](../../skill-fork-lifecycle/CHART.md) SubagentStop owns completion
- [log-contract intake](../../log-contract/INTAKE.md) reports a completed checkpoint phase silently skipping its gate

## Findings
- SubagentStop calls the shared completer `.claude/hooks/posttool/subagentstop-skill.ts:78`; failed context delivery prevents progression `skill-completion.ts:179`, `:281`, `:294` (B).
- Read hook only clears the read gate `posttool-read.ts:93-102` (A,B); the report's deferred-Read model is stale (B).
- Manual checkpoints arm on entry, a different path `hook-state-checkpoint.ts:181`, `:213` (B, low confidence).
- A's effort-deferral hypothesis `skill-completion.ts:289`, `:755` is unconfirmed (A).
- Round 2026-10-12: notes [A](../slots/manual-checkpoint-residual-A.md), [B](../slots/manual-checkpoint-residual-B.md), [merged](../slots/manual-checkpoint-residual-merged.md), [B rebuttal](../slots/manual-checkpoint-residual-rebuttal-B.md). The local Comfort First checkout holds June 8 backlink records only. The October run happened on another host (A,B). `seo-review` is a manual checkpoint with no worker (`technical-seo-audit.md:18-29`). Missing: M1 host and revision, M2 state before and after, M3 analysis handoff and log, M4 entry event and later manual changes (B).

## Taken
Operator 2026-10-12: "1a".
1. 1a: off this chart's route, cause unresolved. No implementation without records. A recurrence after the #225 and #217 fixes, or the original October records (M1-M4), reopens it as its own report. #223 stays a source of the #225 leaf. Its closing note says the backlink symptom was fixed and the earlier `seo-review` report was never confirmed or reproduced.
