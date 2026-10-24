# Review B: sourced-name-allowlist

Date: 2026-10-21. Phase: check.review. Verdict: **ready**.

Base: `6e35a47d87923b895ca84898d4b6f997bd4bab1c`.
Reviewed head: `e0a3569830023288f5859337eff22d539135898b`.
Worktree was clean. Initial review performed independently, without reading A's review. Debate is off, so no positions or rebuttal artifacts apply.

## Findings

No Fixes, Nits, or operator actions.

## Criteria and contracts

- C1: Both checker boundaries exercise all three requested forms of the fact person. The helper extracts the same capitalized-run shape as the checkers and enumerates contiguous shorter forms. The source claim's comma is retained for the full form and removed at the shorter form's edge.
- C2: Both boundaries still reject `Dr. John Smith`, with assembly proving no page is written.
- C3: Both boundaries pass a top-N methodology note printing `GLP-1, IV` outside links. Comparison uses the same allowlist and methodology paths.
- C4: The assembly test writes an old-shaped brief directly, deletes the ranking label, and supplies a baked allowlist lacking the fact person and derived label. It passes without prepare-briefs. Assembly computes the union once and uses it at both consumers.
- C5: Reviewed SKILL.md, quickref.md, all six named page-kind templates, and both required lines in each of the three repair subroutines. They permit provider-fact and ranking-label names. The changed documentation describes the implemented behavior. No AREA.md is changed.

Traced builder consumers in prepare-briefs.ts and verify-network.ts: both build from the geography through buildReviewProperNounAllowlist. Verify's paragraph scan and runReviewPageChecks receive that rebuilt list. Repair briefs retain provider_context, which assembly reads. Ranking labels are read through parseRanking, including old label-less rankings. Neither checker rule, link stripping, schemas, nor provider producers changed.

## Verification evidence

Read the following kept logs with `akrogon log`. Reused current evidence because no code, test, fixture, helper, or runner changes followed the reported green head. No rerun was needed.

- `check sourced-names-contract: 0 implementation/check-sourced-names-contract-1792584660440-3453302.log`: planned command `bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`, 57 pass, 0 fail.
- `check sourced-names-assemble: 0 implementation/check-sourced-names-assemble-1792584660740-3453389.log`: planned command `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`, 48 pass, 0 fail.
- `verify cheap: 0 implementation/check-cheap-1792584736408-3488825.log`: report records akrogon verify on reviewed head green. Read the kept configured-check output. No planned test or runner was skipped, filtered, or disabled in this diff. The two criterion commands are separate from cheap as explicitly recorded in the plan. Merge verification remains the merge phase's responsibility.
- Red-first logs `implementation/check-sourced-names-contract-1792584514932-3420319.log` and `implementation/check-sourced-names-assemble-1792584518775-3422243.log` show respectively four and five new positive cases failing with unknown_proper_noun before product implementation, while both negative cases pass. The tests landed in `1b311933560ffc497cea1dd1556656965a8ea512` and were unchanged by the product commit. These failures prove sensitivity to the missing behavior.
- `check review-B-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-name-checks/sourced-name-allowlist/implementation/check-review-B-diff-1792584777835-3596285.log`: captured clean status, reviewed head, commit trailers, and complete base-to-head diff, then read back with akrogon log.

No proof-command corrections, live calls, grants, env requirements, lesson removals, or reusable Nits.

## Test-Change trailers

The changed test paths match the test-file rule in src/test-files.ts. The following trailers occur in base..HEAD on `1b311933560ffc497cea1dd1556656965a8ea512`:

```text
Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts gains the sourced-name-allowlist review-checks describe plus a describe import for criteria 1-3 at the runReviewPageChecks boundary.
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts gains the sourced-name-allowlist assembly describe for criteria 1-4 at the assemble-page boundary.
```

Both cite the brief's requested outcomes and add boundary tests. Existing assertions, fixtures, and regression cases remain intact. No prose wording tests were added. The report's exact planned commands ran after the latest test changes and product implementation.
