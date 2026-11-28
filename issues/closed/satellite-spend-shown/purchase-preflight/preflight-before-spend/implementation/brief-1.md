# Brief 1 — U1 code: run-start purchase preflight

Worktree: `/home/ivan/.akrogon/worktrees/framework/preflight-before-spend-u1` (created detached at `42827a6b33`).
Leaf plan: `plan.md` decisions D1–D5, D9. Owned paths: `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts`, `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`, `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`. No shared test resource; no prerequisite unit.

## 1. Goal

Move the purchase run's availability/caps verification in front of the first billable call: inside the `try` whose `finally` releases `purchase-domains.lock`, before the site loop, when the work set holds a pending `new` site, `runPurchase` verifies caps present (PURCHASE_CAPS_MISSING), runs `checkEarlyDomains` through an injectable `earlyCheck` seam (EARLY_CHECK_FAILED), then totals-checks `sumPriorSpend` + verified quotes through `assertPurchaseTotalsWithinCaps` (NETWORK_TOTAL_SPEND_CAP_EXCEEDED). Every preflight halt carries `not_run` site_outcomes for the whole work set. D1–D5, D9.

## 2. Acceptance criteria

Planned tests already committed on this branch at `test/purchase-domains.test.ts` (`3a47d82f50`/`42827a6b33`): PB1, PB2a, PB2b, PB3, PB4 must all pass; every pre-existing test in that file must keep passing (48 pass today, 4 red: PB1, PB2a, PB2b, PB3). You write and edit no test.

- PB1: injected `earlyCheck` returning `{ok:false, problems:[…]}` → `DomainPurchaseHalt` code `EARLY_CHECK_FAILED`, zero fetch calls, no `purchase_log.json`, no leftover `purchase-domains.lock`, `halt.site_outcomes` = every work-set site `not_run`.
- PB2a: real `checkEarlyDomains` via the seam, prior spend 80 + two verified 11.17 vs cap 90 → `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` with `context.total_cost` containing `102.34`, zero registration POSTs, all sites `not_run`, exactly one domain-check call.
- PB2b: two sites renewal 60.00 vs network cap 100 → `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`, message contains `renewal`, zero POSTs.
- PB3: rerun with site-1 `registered` log + site-2 `registering` log → first fetch call is a `/registrar/domain-check` whose body `domains` is exactly `[siteDomain('site-3')]`; run completes; site-2 reconciles to `registered`.
- PB4: no pending `new` in the work set (existing-only pending; and `siteId`-scoped to the existing site) → injected counting seam reports 0 calls.
- `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` removed from `HALT_CODES` and from the expected list in `test/run-fixtures.ts`; `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` green (its 'all plan halt codes' case no longer expects the removed code).

## 3. Read-first list

- `scripts/purchase-domains.ts` — `runPurchase`: `acquirePurchaseLock(lockPath, now)` → `try { for (const site of workSet) {` → `finally { releasePurchaseLock; rebuildPurchaseIndex }`. `siteOutcomes`, `workSet`, `approval`, `accountFor`, `ledgerSiteIds`, `networkRoot`, `options` are all in scope there.
- `libraries/early-check.ts` — `checkEarlyDomains(input, deps)`, `EarlyCheckInput { ledger, config, liveLogSiteIds, siteId }`, `liveLogSiteIds(networkRoot, ledger, config)`, `earlyCheckProblemLines(problems, 'manual')`, `VerifiedName { site_ids, name, registration_cost, renewal_cost, currency }`.
- `libraries/domain-purchase-core.ts` — `DomainPurchaseHalt` (has `.site_outcomes`), `assertPurchaseTotalsWithinCaps(selections, prior, caps)`, `sumPriorSpend`, `PurchaseTotalSelection { site_id, account_id, registration_cost, renewal_cost, currency }`, `HALT_CODES`, `SiteOutcome`.
- `libraries/purchase-approval.ts` — `siteDomainReady(site)`, `PurchaseApproval` (`max_network_spend?: number`).
- `admin-satellite-approve/scripts/resolve-gate.ts` ~lines 165–258 — the identical seam shape: `earlyCheck?: (input: EarlyCheckInput) => Promise<EarlyCheckResult>`; verified→selections through `assignedHostingAccounts`, `PURCHASE_ACCOUNT_UNASSIGNED` on a missing entry. Copy this pattern.
- `.claude/skills/implement-issue`-style guidance: read `ponytail.md` in this skill folder (reuse over new code).

## 4. Change list

`scripts/purchase-domains.ts`:

1. Import `checkEarlyDomains`, `earlyCheckProblemLines`, `liveLogSiteIds`, `assertPurchaseTotalsWithinCaps`, type `EarlyCheckInput`, `EarlyCheckResult`, `PurchaseTotalSelection` (the totals types live in domain-purchase-core; the early-check ones in early-check).
2. `RunPurchaseOptions` gains `earlyCheck?: (input: EarlyCheckInput) => Promise<EarlyCheckResult>`.
3. In `runPurchase`, inside the existing `try` after `acquirePurchaseLock`, before the `for` loop:
   - `const pendingNew = workSet.some((site) => !siteDomainReady(site) && site.domain?.mode === 'new')` — note `site.domain` may be non-null typed; use the actual field shape (`site.domain.mode`; sitesNeedingPurchase guarantees domain non-null).
   - If `pendingNew`, run a block wrapped so every thrown `DomainPurchaseHalt` leaves with `siteOutcomes` = all `workSet` sites `not_run` and `error.site_outcomes` set (mirror the RUN_SCOPED_HALTS fill pattern: push `{ site_id, result: 'not_run' }` for every work-set site, set `error.site_outcomes = [...siteOutcomes]`, rethrow).
   - Inside the block, in order:
     a. `if (approval === null || approval.max_network_spend === undefined || approval.max_account_spend === undefined) throw new DomainPurchaseHalt('PURCHASE_CAPS_MISSING', 'Recorded purchase approval carries no spend caps for a new-mode purchase.', {})`.
     b. `const earlyCheck = options.earlyCheck ?? ((input: EarlyCheckInput) => checkEarlyDomains(input, { fetcher, expectedCurrency: approval.currency }));` then `const early = await earlyCheck({ ledger, config, liveLogSiteIds: liveLogSiteIds(networkRoot, ledger, config), siteId: options.siteId });` On `!early.ok` throw `new DomainPurchaseHalt('EARLY_CHECK_FAILED', <message built from earlyCheckProblemLines(early.problems, 'manual').join(' ')>, { problems: <count or joined kinds> })`. `EARLY_CHECK_FAILED` is already in `HALT_CODES`; do NOT add it to `RUN_SCOPED_HALTS`.
     c. selections: for each `early.verified` row, each `siteId` of `row.site_ids` → `const account = accountFor(siteId)` — but `accountFor` does `accounts.get(siteId) as CfHostingPoolEntry` and can return `undefined`; check and throw `PURCHASE_ACCOUNT_UNASSIGNED` like resolve-gate.ts does. Selection: `{ site_id, account_id: account.account_id, registration_cost: row.registration_cost, renewal_cost: row.renewal_cost, currency: row.currency }`.
     d. `const totals = assertPurchaseTotalsWithinCaps(selections, sumPriorSpend(networkRoot, ledgerSiteIds, approval.currency), { max_network_spend: approval.max_network_spend, max_account_spend: approval.max_account_spend }); if (!totals.ok) throw totals.error;`
4. Keep the per-site loop, its `PURCHASE_APPROVAL_MISSING`/`PURCHASE_CAPS_MISSING` guards, `assertPlannedDomainRegistrable`, per-POST `assertPurchaseWithinCaps` verbatim (D5 — the loop guards also perform TS narrowing).
5. Comment style: match the file's existing `// D…:`/`// <leaf>:` header comments; one short comment naming preflight-before-spend is enough.

`libraries/domain-purchase-core.ts`: remove `'MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE',` from `HALT_CODES` (keep `EMPIRICAL_VERIFICATION_ACCOUNT_MISMATCH` — not in scope).

`test/run-fixtures.ts`: remove `'MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE',` from the expected halt-code list (the only edit; expected list otherwise unchanged).

## 5. Do-not, reasons and exceptions

- Do not edit `test/purchase-domains.test.ts` or any other test: a planned test that stays red once your code is correct is a mismatch — return it with evidence, never fix the test. Exception: none; only A may correct an expectation.
- Do not add `EARLY_CHECK_FAILED` to `RUN_SCOPED_HALTS` — it is thrown before the loop, so the set never sees it (design X1). Exception: none.
- Do not change `resolveToken`, `checkEarlyDomains`, `assertPurchaseTotalsWithinCaps`, `liveLogSiteIds`, or the site loop's pre-POST checks — the design locks them as-is. Exception: none.
- Do not touch `purchase-log.schema.json`'s `preflight_notes` field or `resolveZoneBranch` — out of scope.
- Do not run `git stash` in any form — shared stash across worktrees. To set work aside, commit WIP and `git reset --soft 42827a6b33` before making your one returned commit.
- Do not run the full suite or `akrogon verify` — only the commands in section 7.

## 6. Ordered steps

1. Edit `libraries/domain-purchase-core.ts` (HALT_CODES) and `test/run-fixtures.ts` (expected list). ~5 min.
2. Edit `scripts/purchase-domains.ts`: imports, option, preflight block.
3. `bun install --frozen-lockfile --backend=copyfile` once in your worktree if `node_modules` is absent.
4. Run the targeted commands (section 7); expect PB1–PB4 green and all 51 other tests green.
5. Commit as ONE commit on the detached HEAD, message `feat(preflight-before-spend): run-start early-check and totals preflight` plus trailer `Test-Change: .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts removes MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE from the expected list; no existing expectation changed` — the file is under `test/` so the trailer is required.

Advisory size: ~3 files, under 40 turns.

## 7. Commands

Keep output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line in your report.

- `bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts`
- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`
- `bun run skills:typecheck` if it exists in package.json (check first; skip if absent)

## 8. Done-when, evidence and report

PB1–PB4 pass, all other purchase-domains tests pass, run-fixtures green, one commit on the worktree's detached HEAD, and the report below filled with pasted `check` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
