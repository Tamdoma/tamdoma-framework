# Review A — rebuilt-attempt-reset (check.review, initial)

Base: `be597f3f52ada2bbd75a888b28b9884eb3e87676`. Reviewed head: `8553260583` (7 commits). Diff: 15 files, +695/−35.

## Verification evidence

- `check-final-changed-1794506349545-1802883.log` — `bun test --isolate` all 5 touched test files on `8553260583`: 153 pass, 0 fail.
- `check-final-verify-1794506373141-1811747.log` — `akrogon verify` on `8553260583`: exit 0 (runs configured `checks`).
- `check-typecheck-1794506281128-1786650.log` — `bun run hooks:typecheck`: exit 0.
- `check-skillscheck-1794506292166-1789704.log` — skills tsc: exit 2, all errors pre-existing in files outside this leaf's diff (verified: zero hits in the 5 touched source files).
- Diff read in full against plan D1–D10, brief criteria 1–8, design binding list.

## Judgment

The implementation matches the plan: `siteOwesDeploy` predicate and `DEPLOY_RESET_SUPERSEDED` marker (D1–D2), `resetPendingAttempt(debt)` called `true` only from the changed-inputs activated branch (D3), three-way `activated()` split with cleanup for fully-recorded live no-cycle (D4, narrowed by A to require the attempt's snapshot revision — consistent with the design's "fully recorded" wording; the correction is cited in `8553260583` and in the report), predecessor from `readActiveDeployment` (D5), candidate union and both shortcut bypasses (D6), discard refusal reusing the existing code and shape (D7), `DEPLOY_RECONCILE_DIST_CHANGED` removed from enum + schema + quickref (D8). UNRELATED_VERSION and UNRESOLVED branches untouched. No new wrangler surface; offline replay fakes unchanged; no ledger schema change.

Test quality: all new tests run the real network-deploy boundary through the offline Wrangler replay; none mocks the unit under test. Each corrected planned expectation carries a `Test-Change:` trailer citing the real output.

## Findings

### N1 — deploy-index can stay stale after the cleanup path (Nit)

Reproduction/concern: `finishActivatedDeploy` writes the deploy log, transitions live, publishes snapshot, closes the cycle, then updates `09-network/deploy-index.json` and removes the pending file. A crash in the narrow window between cycle-close and `updateDeployIndex` leaves a holder whose site is fully recorded under the cleanup test (log + snapshot + no open cycle); cleanup then removes the holder and never runs `updateDeployIndex`, leaving the index on the previous version.

Why deferred: `deploy-index.json` is write-only today — no TypeScript reader exists anywhere (verified: only `paths.ts` and `post-deploy/index.ts` reference it; docs list it as an output artifact). Consequence today is a stale diagnostic file, and the crash window requires dying mid-finish plus a later dist/record rebuild.

Promotion evidence: any consumer reading `deploy-index.json` for STATUS or reconcile decisions; then it is a Fix against criterion 5's "holder removal is the only action" completeness.

### N2 — SKILL.md debt-deploy sentence omits the ledger-contract gate (Nit)

Concern: `.claude/skills/dev-cf-pages-deploy/SKILL.md:187` says a site owing a deploy "deploys in this and later runs even outside `affectedSites`" behind `domainReadyForDeploy`/`DEPLOYABLE_STATES` guards. A third gate applies: `runPreflight` requires `domain_ready` or `live` + open cycle, so a live debt site with no open cycle reports `LEDGER_STATE_CONTRACT_VIOLATION` instead of deploying until a cycle opens (proven by the corrected test). Same in `per-network.md:48`.

Why deferred: the named guards are correct; the omission is a precision gap in prose. The run itself reports the site and reason accurately, so no behavioral consequence.

Promotion evidence: if an operator or doc consumer relies on "deploys in this run" being unconditional and plans rollout timing around it, tighten the sentence to name the cycle requirement.

## Verdict

`nits`

## AREA.md check

No `AREA.md` files in the reviewed diff.

## Doc surfaces

Touched docs carry no dead pointers; `quickref.md` line removal matches the enum removal (verified: `DEPLOY_RECONCILE_DIST_CHANGED` absent from `halt-codes.ts`, `deploy-error.schema.json`, `quickref.md`, and `deploy-core.ts` on the reviewed head).
