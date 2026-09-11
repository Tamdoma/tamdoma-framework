# Merged territory map

## Facts
- (both) Both named failures come from commit 485c6835e (2026-09-08) flipping `info-gathering` in `.claude/workspaces/website/blueprints/local-business-website.md` from `actor: user` to `actor: system`. No commit message or learnings line explains the flip.
- (A) Full chain measured file by file: 6 failures in 4 files. test-phase-actor (2), test-user-phase-gate (2) from the actor flip; test-parallel-execution-mandate (1) from the same commit adding `subroutines: [batch/batch-writer]` to `content-writing-execution` (validate-parallel-execution blocks the test's empty-input dispatch with `batch-inputs-missing`); test-input-manifest-vocabulary (1) from commit 9df4cffb8 changing the path class of font-setup `project_path` without refreshing the test's snapshot list. Every other file passes.
- (B) Sibling blueprints: national-brand-website and ecommerce-website leave info-gathering undeclared, which infers `user` (manual + checkpoint). advertising-landing-page declares `actor: user`. local-business-website is the only blueprint pinning `system`.
- (B) Removing the explicit `actor` line is not neutral: inference yields `user`, so deletion equals revert.
- (B) `hooks:verify:core` in package.json already includes hooks:selftest, so the repo's own verify chain is red independent of the akrogon advisory listing.
- (both) `user-phase-agent-transcription.md` is the probable motive: `actor: user` arms two gates, `user-phase-write` on `/.spec/shared/business/` writes and `user-phase-gate` on Agent/Skill spawns. The report complains about writes only. Its recommended direction is an operator-delegable allowance, unspecified.
- (B) The synthetic fixture blueprint inside test-phase-actor.ts still carries `actor: user` under the same blueprint name, a frozen pre-flip copy.

## Material forks
- F1 (both) Source of truth for the info-gathering actor: ratify `system` and move tests, or restore `user` and address transcription separately.
- F2 (B) A revert re-arms both gates, including the spawn block the report never asked about.
- F3 (A) content-writing-execution: the test contract "authored phases dispatch with empty inputs" conflicts with the batch subroutine declaration that live dispatch needs (L18). Either the test exempts or fixtures batch inputs, or the blueprint declaration goes back and live dispatch re-breaks.
- F4 (A, settled) vocabulary snapshot: refresh the list to the current sweep. No policy content.
- F5 (both) Promotion mechanics: `issues/config.yaml` is akrogon-owned. Named check versus folded into `test`/`test_changed`. Operator edit after merge, not leaf work.
- F6 (both) Import boundary: which reports count as hooks, and the two self-marked Fixed reports.
- F7 (both) Sequencing: the transcription report is both intake and F1's cause. Decide F1 first.

## Pitfalls
- (both) Fixing only test-phase-actor leaves the chain red.
- (B) Changing the test to `system` codifies an undocumented policy with local-business-website as the lone outlier.
- (B) A wholesale revert of the 485c6835e blueprint hunk also drops the batch-writer declaration.
- (A) hooks:selftest adds roughly 25 seconds to every check run once blocking.
