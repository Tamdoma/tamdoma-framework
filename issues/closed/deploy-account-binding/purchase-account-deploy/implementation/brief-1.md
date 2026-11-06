# Worker brief — unit U1: deploy-time purchase-account binding (code)

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-account-deploy-u1` (detached at the leaf's committed HEAD; it already carries the committed criterion tests).

## 1. Goal

Implement plan decisions D1, D2, D3, D5 (comment part): `prepareRun` binds the account id recorded in the site's domain purchase log, deleting the deploy-time `pickHostingAccount` derivation; `readDomainPurchaseLog` validates the consumed fields at the read boundary; `purchase-approval.ts`'s stale comment is corrected. The committed tests for this change are already on HEAD and currently fail (red) against base behavior — this unit turns them green.

## 2. Numbered acceptance criteria

1. `prepareRun` (`.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`) runs its account work in exactly this order: `findLedgerSite(ledger, handoff.inputs.site_id)` halting `INVALID_HANDOFF` when the site is absent → `readDomainPurchaseLog` → first `cf_hosting_pool` entry whose `account_id` equals `cf_assigned_hosting_account_id`, else `POOL_ACCOUNT_DRIFT` naming the absent id → `resolveAccount` on that entry (unchanged `MISSING_ENV`) → resolved id differs from the purchase id → `POOL_ACCOUNT_DRIFT` naming both ids → ledger `cf_account_id` differs from the purchase id → `POOL_ACCOUNT_DRIFT` naming both ids. The `pickHostingAccount` call, its import, and the purchase-vs-resolved `DOMAIN_NOT_READY` comparison are deleted. No rotation strategy, per-site override, or `cf_hosting_label` is read for selection; no fallback pick; duplicate pool `account_id`s match the first entry.
2. `readDomainPurchaseLog` (`.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`) still reads `08-domain/purchase_log.json` via `readJsonFile` and halts `DOMAIN_NOT_READY` on read/parse failure (existing `.catch`), and additionally halts `DOMAIN_NOT_READY` before returning for: a non-object parsed value, a `domain` that is not a non-empty string, `propagation_check` missing or `all_resolved` not strictly `true`, and `cf_assigned_hosting_account_id` missing or empty. Keep the `DomainPurchaseLog` type naming only the consumed fields.
3. `reconcilePendingSite` is not edited (it enters through `prepareRun` and inherits the checks); `existingSkippedDeployLog` is not edited. `pickHostingAccount`, its subroutine dir, and its callers in purchase-approval/init are not edited.
4. `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` `assignedHostingAccounts` comment: the clause "the same way deploy assigns labels as it walks" is wrong — deploy binds the purchase log account id. Correct it to say so in one sentence (e.g. "…simulated in order, since deploy later binds the account id each purchase log records"). One comment edit, no code change.
5. Every DRIFT halt's message or context names the conflicting ids: absent id for absent-from-pool; `purchase_account_id` + `resolved_account_id` for env mismatch; `purchase_account_id` + `ledger_account_id` (or equivalent names carrying both ids in the message/context) for ledger drift. The tests assert `error.message` contains both id strings, so include both ids in the halt message string.
6. The committed tests in `test/deploy-core.test.ts` and `test/network-deploy.test.ts` pass on your worktree's committed head; `test/subroutines/prep/pick-hosting-account.test.ts` and `test/shutdown-core.test.ts` remain green.

## 3. Read-first list

- `scripts/deploy-core.ts` — `prepareRun` (lines ~154-200), `runSingleSiteDeploy` catch block (`writeEarlyFailure` when `run` is null), `reconcilePendingSite`.
- `subroutines/validation/preflight/index.ts` — `readDomainPurchaseLog` (lines ~35-44).
- `subroutines/prep/pick-hosting-account/index.ts` — interface to preserve; `scripts/libraries/ledger.ts` (`findLedgerSite`), `scripts/libraries/env-resolver.ts` (`resolveAccount`), `scripts/libraries/halt-codes.ts` (`halt`, `DeployHalt`), `scripts/libraries/contracts.ts` (`CfHostingPoolEntry`, `SiteLedger`).
- `test/deploy-core.test.ts` and `test/network-deploy.test.ts` — committed criterion tests (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (edit no other file):

- `scripts/deploy-core.ts`: rewrite `prepareRun`'s account block per criterion 1; remove the `pickHostingAccount` import; remove the `DomainPurchaseLog`/`DOMAIN_NOT_READY` comparison.
- `subroutines/validation/preflight/index.ts`: extend `readDomainPurchaseLog` per criterion 2.
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts`: one comment sentence.

Interfaces: `readDomainPurchaseLog(siteRoot) → { domain: string; cf_assigned_hosting_account_id: string; propagation_check: { all_resolved: boolean } }`; `resolveAccount(entry) → ResolvedCloudflareAccount` with `resolved_account_id`; `halt(code, message, phase, context)` (phase `validation/preflight`).

No prerequisite units (wave 1); the committed test files at HEAD are the contract — U2's cases run under section 7's commands. Shared test resource: the `deploy-core.test.ts`/`network-deploy.test.ts` fixtures your changes must satisfy.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file, fixture helper, schema, or `.env*`: tests are committed by plan A and a red or wrong test is a mismatch, not a fix.
- Do NOT change `pickHostingAccount`, `reconcilePendingSite`'s body, `runPreflight`, `transitionToLive`, `writeEarlyFailure`, or anything outside the owned paths: the design's exclusion list locks them.
- Do NOT add fallback accounts, new halt codes, or new files: 2a says identity checks only under `POOL_ACCOUNT_DRIFT`.
- Do NOT rename `cf_assigned_hosting_account_id` reads or introduce a label read anywhere in deploy prep: labels and rotation must stay unread (criterion 4 / D1).
- If the brief's expected behavior contradicts the code you find, return a mismatch naming the conflict, the actual code, and the smallest correction — do not widen scope. Exception: only a revised brief from A authorizes scope change.

## 6. Ordered steps

1. `preflight/index.ts`: extend `readDomainPurchaseLog` boundary validation (criterion 2).
2. `deploy-core.ts`: rewrite `prepareRun` (criterion 1); delete the import and the DOMAIN_NOT_READY comparison.
3. `purchase-approval.ts`: fix the comment clause (criterion 4).
4. Run the section-7 commands in the worker worktree; iterate until green.

Advisory size: 3 files, under ~20 turns.

## 7. Commands

Run in the worker worktree after `bun install --frozen-lockfile --backend=copyfile`:

```bash
akrogon run-check --name u1-deploy-core -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts
akrogon run-check --name u1-network-deploy -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts
akrogon run-check --name u1-picker -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/subroutines/prep/pick-hosting-account.test.ts ./.claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts
```

## 8. Done-when, evidence and report

Done when all six acceptance criteria hold and every section-7 command exits 0 with its `check <label>: 0` line cited. Commit the product changes on the detached HEAD with a message naming the unit; paste the `check` lines and a one-line diffstat in your report. `akrogon log <path>` reads a cited log.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
