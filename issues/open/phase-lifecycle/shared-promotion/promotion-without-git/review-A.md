# Review A — promotion-without-git

Base: `c4d58d025807cae12dd0ca661ef2abcf6907c00f` (AKROGON_BASE)
Reviewed head: `90c3216ad` (8 commits: 2 test, 3 product, 3 fix/test-change)

## Scope read

- `plan.md` D1–D12, `design.md`, `brief.md` done-criteria, `implementation/report.md`.
- Full diff `c4d58d025...HEAD`: `shared-promotion.ts`, `deliverable-verification.ts`, `hook-state-core.ts`, `hook-state-tracking.ts`, `posttool-core.ts`, `skill-completion.ts`, `recheck-completion.ts` (new), two test files, two orchestrator doc lines.

## Findings

**Fixes:** none.

**Nits:**

- N1 — `.claude/hooks/AREA.md` does not list `scripts/recheck-completion.ts`. The file indexes a short "Key files" list, not every script; a missing pointer here costs an operator one `ls`. Deferred: AREA.md was already stale on base (its state path line predates workspace-scoped state). Would promote to a Fix only if a done-criterion or index test required script registration.
- N2 — `ensureSharedPromotion` lets a `renameSync` failure (e.g. EACCES) propagate out of the completer instead of returning an `Error`. The old code's `fs.renameSync` path did the same; consequence is a hook exception rather than a `shared-promotion-failed` notice on a permissions failure that cannot be reproduced in this environment. Deferred: same failure mode existed before the diff.
- N3 — `posttool-core` emits the recheck command twice (`shared-promotion-failed` suffix plus a `shared-promotion-recheck` line) to survive the 260-char emit cap. Duplication is deliberate; one-line notice would be cleaner if the cap allowed. No wrong behavior.

## Verification

- Diff-vs-plan: D1 record-before-rename and no git calls confirmed by reading `ensureSharedPromotion` and grepping `runGit`/`isGitTracked` absent; D4/D5 refusal matrix matches the code paths; D6 `collectObligations` is the single collector; D7 probe/remap confined to a validated record; D9/D10 eligibility, `ctx.recheck` semantics, and outcome stamp match; D11 notice names the command.
- Concurrency: `claimed_at` is written only by `claimDispatch` (hook-state-tracking.ts:422); a recheck replay cannot restamp the claim, and `bindDispatchAgent` still rejects claimed records, so no agent re-admission mid-replay.
- Eligibility edge verified: a record stamped `'passed'` implies the phase already advanced, so the stamp-first refusal is correct ordering.
- AREA.md files in diff: none changed; hooks AREA.md lists no per-script index, so no dead-pointer consequence.
- Docs claim check: `verification.md` and `invoke-contract.md` updated and accurate; no other page claims promotion stages into git.
- Tests: `bun test ./.claude/hooks/tests/promotion-recheck.test.ts` 13 pass 0 fail (rerun at reviewed head); `shared-promotion.test.ts` 14 pass; selftest green at implement close.
- Test-Change trailers in range: 4, each cites its source and reason; changes were to A's own planned tests correcting fixture/expectation defects (claimed_at seeds, claim-preservation assertion on a legitimately pruned record); no existing expectation was weakened.

## Verdict

ready
