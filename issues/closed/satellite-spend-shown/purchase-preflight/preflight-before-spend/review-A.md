# Review A: preflight-before-spend

Base `42c14b81ff` → reviewed head `b49b86a1df`. Verify receipt: leaf scope `cheap` exit 0 on `b49b86a1df` (run `1288c842`). Planned-test evidence: `check pb-suite-fix1: 0` (52/52), `check run-fixtures-final: 0` (26/26), `check u2-validate-handoff: 0` (305), `check pb-greps: 0` (all banned strings gone).

## Per-criterion

1. `EARLY_CHECK_FAILED` before any POST, no log write, lock released, all sites `not_run` — PB1 green; code throws inside the lock `try` before the loop with the fill.
2. Registration total includes prior spend; yearly renewal total covers the run's sites; either breach halts `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` pre-POST — PB2a/PB2b green; `assertPurchaseTotalsWithinCaps(selections, sumPriorSpend(...), caps)` inside the same block.
3. Rerun: registered + registering logs pass preflight, no domain-check for those sites — PB3 green; `liveLogSiteIds` feeds the seam input.
4. No pending `new` → seam never invoked — PB4 green both full and `siteId`-scoped.
5. Deletions + prose — all three files gone, banned strings absent under `.claude/`, Step 1/quickref/per-network name the code step, `LEAF_DECLARED_INPUTS` row removed.

## Checks against plan/design

- D1–D5, D8, D9 implemented as planned; `EARLY_CHECK_FAILED` not in `RUN_SCOPED_HALTS`; loop path untouched.
- Test corrections `b49b86a1`: cited real producers — `writeLivePurchaseLog` always writes `approval.registration_cost`, `spendFromPurchaseLogRecord` exempts only `domain_ready`+`adopted`; PB2a's count of 2 follows `checkEarlyDomains`'s per-account POST. Trailers on all test-file commits.
- AREA.md: none in diff. Deleted `validation/preflight.md` reviewed as the planned deletion; index pointers (SKILL.md catalog, schema-test row) updated in the same diff.
- No model-choice criteria. No paid launches; nothing covered.

## Nits

- N1 — `scripts/purchase-domains.ts` header comment still summarizes the pre-leaf flow ("immediately before each POST … rechecked"); no false claim, but it omits the run-start preflight it now owns. Deferred: prose header, per-network.md carries the behavior; a doc touch in the next purchase leaf suffices. Promotes to Fix if the header starts asserting preflight absence.
- N2 — `per-network.md` step 2 / `quickref.md` say "pending work set"; the seam input also excludes live-logged sites (the intended rerun behavior). Imprecise wording, no wrong instruction; would matter only if an operator expected logged sites to be re-quoted.

## Verdict

`nits` — no Fixes; every done-criterion has kept, current green evidence.
