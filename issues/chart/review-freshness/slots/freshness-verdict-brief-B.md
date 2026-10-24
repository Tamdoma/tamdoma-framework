# Fork notes brief: freshness-verdict (slot B)

You are consultant slot B for the chart door. Work independently. Do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-freshness/slots/ and do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-freshness/forks/.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code under study is the subject of the work and may be read in full.

## Context

- Intake (report #349 verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-freshness/INTAKE.md
- Live surfaces (repo /home/ivan/Work/infra/tamdoma/framework, main ff9c9a8ea): .claude/skills/_shared/libraries/satellite-review-records.ts (`reviewFreshness`, `reviewFreshnessSync`, `freshnessFromHashes`, `ReviewFreshness`) and its test file; .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts (`verifyRenderedReview`, `mergeReviewFindings`, `requireMenuOpenEvidence`); .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md; .claude/skills/admin-satellite-approve/scripts/resolve-gate.ts (`assertReviewedBuilds`); .claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts, scripts/lib/state-types.ts, scripts/render-per-site-card.ts; .claude/workflow/scripts/check-satellite-live-replay.ts (`checkReview`); .claude/workspaces/seo/satellite-network/lib/update-cycle.ts (`affectedSites`)
- Locks: the destination in INTAKE.md Scope; the phase doc step 3 behaviour for affected and peer sites.

## Fork

Q1. How should a review's freshness and its pass/fail verdict relate, so a failed review whose recorded hashes no longer match the files on disk is reported stale? Options seen so far: (a) freshness becomes hash-only (`fresh | missing | stale`), the `failed` member leaves `ReviewFreshness`, and every caller reads `result` for the verdict; (b) keep the four-member union and move the hash comparison before the `fail` return, so `failed` means "failed and current"; (c) return both axes as one record (`{ freshness, verdict }`).

Q2. In `verifyRenderedReview`, what happens to a peer (a site not open in the last update cycle) whose review is current but `fail`? Today it halts `PEER_REVIEW_STALE` with detail `peer review failed`. Options seen so far: (a) halt under a new code `PEER_REVIEW_FAILED`; (b) keep halting `PEER_REVIEW_STALE` with the detail naming the failed verdict; (c) let it pass the freshness step and reach `mergeReviewFindings`, which iterates every site including peers.

## Task

Write blind notes per question (Q1, Q2) with five parts each: your pick with reason and cost; each rejected option with reason; evidence with tier (operator, practitioner, better-than-training, model-knowledge), source path or URL and date; pitfalls with what removes each; any question you would ask that the fork does not ask. Check every caller of the freshness functions for a dependency on `failed` meaning current, including tests and fixtures. Say whether anything needs a live or outside call to prove. Inspect code yourself. Keep it compact.

## Return

Write your notes to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-freshness/slots/freshness-verdict-B.md
