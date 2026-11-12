# Brief 4 — U4: debt sites as deploy candidates in runNetworkDeploy

## 1. Goal

Make `runNetworkDeploy` deploy every site that owes a deploy (plan D6): union `affectedSites` with config sites carrying the reset marker, behind the existing guards, bypassing the already_deployed shortcut.

## 2. Acceptance criteria

1. The site loop iterates `config.sites` order, filtered to `affectedSites(networkLedger, config)` OR `siteOwesDeploy(ledger, siteId)`. A debt site outside the affected set deploys in the same run (flat deploy for `domain_ready`, versions pipeline for `live` with open cycle).
2. All existing guards unchanged: `failedIds` skip, `domainReadyForDeploy`, `DEPLOYABLE_STATES`; a debt site failing a guard reports `not_ready` and the run ends `NETWORK_INCOMPLETE`.
3. The `live && no open cycle && lastCompletedDeployHash === distHash` already_deployed shortcut never applies to a debt site (debt bypass: check `!siteOwesDeploy(...)` in that branch). `maybeHashIdenticalUpdate` inside `deploy-core.ts` is bypassed by U3; do not touch that file.
4. Planned tests in `network-deploy.test.ts` pass: "a site owing a deploy deploys even when it is outside the affected set", "a site owing a deploy is deployed even when its rebuilt dist equals the last completed deploy hash", "a site owing a deploy that is not in a deployable state is reported, not deployed", "a legacy DEPLOY_PENDING_RECONCILIATION entry after the last completed deploy creates no debt"; all existing tests still pass.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` — the site loop (:185–230), `DEPLOYABLE_STATES` (:55), `domainReadyForDeploy` (:58), `lastCompletedDeployHash` (:60), imports (:14).
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `siteOwesDeploy` (landed by U1 on your HEAD; extend the existing import line that already pulls `affectedSites`, `openCycleSite`).
- `test/network-deploy.test.ts` — the four planned tests and `appendDeployEntries` helper (read; never edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `scripts/run-network.ts` only.
- `siteOwesDeploy(ledger, siteId)` takes the deploy `Ledger` cast like existing code: `siteOwesDeploy(ledger as unknown as Parameters<typeof siteOwesDeploy>[0], siteId)` or a local cast matching how `networkLedger` is already produced — follow the file's `as unknown as NetworkLedger` pattern, whichever needs fewer lines.
- Candidate set: keep the `for (const siteId of ...)` loop over config order; compute `const candidateIds = config.sites.map(s => s.site_id).filter(id => affectedSet.has(id) || siteOwesDeploy(ledger, id))` where `affectedSet = new Set(affectedSites(networkLedger, config))`.
- In the already_deployed branch add `&& !siteOwesDeploy(...)` to the `lastCompletedDeployHash(ledger, siteId) === distHash` condition (or early-skip the whole `live && no open cycle` block when owing — choose the smaller diff).
- Needs landed first: U1 (`siteOwesDeploy` export). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `deploy-core.ts`, `update-cycle.ts`, `discard-update.ts`, docs, or tests — other units own them; a red planned test once your code is correct is a mismatch returned to A.
- Do not weaken the guards (`domainReadyForDeploy`, `DEPLOYABLE_STATES`) or `recordSiteDeployFailure`'s dedupe — criterion 3 requires debt adds candidates only.
- Do not special-case `failed` entries for clearing debt: the predicate's "after last completed" rule already handles it.
- Do not reorder the reconcile pass: holders reconcile before the site loop, unchanged.
- Return a mismatch with evidence instead of changing scope/interfaces; the exception is a revised brief from A. Reasons restated: sibling files are other units' scope; the guards are locked behavior.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Import `siteOwesDeploy`; build the config-order candidate union (→ criterion 1).
3. Bypass `already_deployed` when `siteOwesDeploy` (→ criterion 3).
4. Run the targeted test file (→ criterion 4).

Advisory size: 1 file, under 10 turns.

## 7. Commands

- `akrogon run-check --name u4-network -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts`

## 8. Done-when, evidence and report

The whole file is green. Commit on the detached HEAD (message like `feat(rebuilt-attempt-reset): deploy sites owing a reset replacement deploy`) and return commit id, check line, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
