# Brief 3: verify-rendered-review peer/freshness branches + phase doc

Worktree: /home/ivan/.akrogon/worktrees/framework/hash-only-freshness-u3

## 1. Goal

Plan decisions D2 and D6. `verifyRenderedReview` treats freshness as hash-only: a peer checks freshness first (non-`fresh` halts `PEER_REVIEW_STALE` with the freshness word), then a `fresh` peer whose review is `fail` halts `PEER_REVIEW_STALE` with detail `peer review failed`. Affected sites are unchanged except `failed` can never appear. Phase doc Process step 3 describes this.

## 2. Acceptance criteria

- In the per-site loop of `verifyRenderedReview` (`.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`), the `!affected.has(siteId)` branch: `freshness !== 'fresh'` → `GateHalt("PEER_REVIEW_STALE", "site=<id>: peer review " + freshness)`; otherwise `review.result === 'fail'` → `GateHalt("PEER_REVIEW_STALE", "site=<id>: peer review failed")`.
- Affected branch unchanged in behavior: `missing`/`stale` → `SITE_REVIEW_MISSING`/`SITE_REVIEW_STALE`; `fresh` continues to `requireMenuOpenEvidence` and the merge.
- `rendered-review-verify.md` Process step 3 rewritten: hash-only freshness for both branches, current failed peers halt `PEER_REVIEW_STALE` detail `peer review failed`, peers exempt from menu-open evidence.
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "failed review"` passes its three cases; `bun run test:audit-satellite-network` passes wholly.

## 3. Read-first list

- `verify-rendered-review.ts` — freshness loop around lines 340-375 (`freshness === "missing" || freshness === "stale"` affected branch, `!affected` peer branch).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the three planned cases (`gate-stale-fail-2026-q2`, `cycle-peer-fail-2026-q2`, `cycle-peer-stale-fail-2026-q2`) plus helpers `stageReviewNetwork`/`expectVerifyHalt` (committed; do not edit).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — step 3.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `ReviewFreshness` union landed in wave 1 (`fresh|missing|stale`).

## 4. Change list and needed interfaces

- `verify-rendered-review.ts` peer branch: keep `freshness !== 'fresh'` → `PEER_REVIEW_STALE` (unchanged); add the fresh-peer verdict check halting `PEER_REVIEW_STALE` detail `peer review failed` before `reviews.set` — never reaching `requireMenuOpenEvidence`, pair coverage or `mergeReviewFindings`.
- `rendered-review-verify.md` step 3: describe both branches under hash-only freshness and the `peer review failed` detail; update the "fresh-or-failed affected review" wording (the union has no `failed`; a current failed review reads `fresh`).
- Owns: `verify-rendered-review.ts`, `rendered-review-verify.md`. Must land after wave 1's `satellite-review-records.ts` (done). No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not edit `run-fixtures.ts` or any test: planned; a wrong or red test returns a mismatch with evidence.
- Do not touch `mergeReviewFindings`, coverage logic, `requireMenuOpenEvidence`, or `captureCurrent`: out of scope.
- Do not add halt codes: `PEER_REVIEW_STALE` covers both details.
- Do not mention `failed` freshness in the doc: it no longer exists; describe `fresh`/`stale`/`missing` plus the peer verdict check.
- Any conflict returns a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Edit the peer branch in `verify-rendered-review.ts`.
3. Rewrite phase doc step 3.
4. Run section-7 commands. About 2 files, under 15 turns.
5. Commit both files; return the commit id.

## 7. Commands

`bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "failed review"`
`bun run test:audit-satellite-network`

## 8. Done-when, evidence and report

All criteria green and committed. Keep command output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line; cite only a short excerpt in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
