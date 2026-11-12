# Brief 3 — U3: reconcile reset-with-debt, cleanup exception, Worker-read predecessor

## 1. Goal

Rework `reconcilePendingSite`, `resetPendingAttempt` and the pending-write block in `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`; remove `DEPLOY_RECONCILE_DIST_CHANGED` from `scripts/libraries/halt-codes.ts` and regenerate `data/deploy-error.schema.json` (plan D3, D4, D5, D8).

## 2. Acceptance criteria

1. `activated()` in `reconcilePendingSite`: unchanged inputs → today's `finishActivatedDeploy`. Changed dist or record → cleanup exception: prior `deploy_log.json` `_deployment_id === active.version_id` AND ledger site `current_state === "live"` AND `openCycleSite(ledger, siteId) === null` → `rm` the pending file, `run.pending = null`, return `"finished"`. Otherwise → `resetPendingAttempt(run, pending, true)` and return `"reset"`. `DEPLOY_RECONCILE_DIST_CHANGED` halt is gone.
2. `resetPendingAttempt(run, pending, debt: boolean)`: `debt === true` writes `error: deployResetError(pending.attempt_id)` on the same atomic ledger write (state + failed `09-deploy` entry); `false` keeps `DEPLOY_PENDING_RECONCILIATION`. Callers pass `false`: `active === null`, `active.version_id === previous_version_id`, unrecorded first publication. The `active === null` and `previous`-match reset calls gain the flag; the `uploaded_version_id` and trailing reset branches too.
3. Pending write in `runSingleSiteDeploy` (the `networkMode && !run.dryRun` block): when `run.priorState === "live"`, `previous_version_id` is `(await readActiveDeployment(run, run.projectName))?.version_id ?? null`; `domain_ready` keeps `null`. The `priorLog` read inside that block is removed entirely.
4. `halt-codes.ts` drops `"DEPLOY_RECONCILE_DIST_CHANGED"` from `HALT_CODES`; `data/deploy-error.schema.json` enum regenerated with `bun run skills:generate-schemas` (run from repo root).
5. Planned tests pass: all of `redeploy-reconcile.test.ts` including the new reset/cleanup/predecessor cases, and `deploy-core.test.ts` including the extended schema/enum test.

## 3. Read-first list

- `deploy-core.ts`: `reconcilePendingSite` (:640), `activated()` (:702), `resetPendingAttempt` (:683), `runSingleSiteDeploy` pending-write block (:575–600), `readActiveDeployment` (:662), `finishActivatedDeploy` recorded test (:511), `maybeHashIdenticalUpdate` (:460).
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — import `deployResetError`, `siteOwesDeploy`, `openCycleSite` (already imports `openCycleSite`, `closeCycleSite`, `cycleBaseline`).
- `test/redeploy-reconcile.test.ts` — the committed planned tests (read for expected outcomes; never edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `scripts/deploy-core.ts`, `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json`.
- New import: `deployResetError` from `../../../workspaces/seo/satellite-network/lib/update-cycle` (extend the existing import block from that module).
- `siteOwesDeploy` for the `maybeHashIdenticalUpdate` bypass: return `null` early when `siteOwesDeploy(ledger, site.site_id)` on `run.ledger` (cast to the predicate's param type like existing `NetworkLedger` casts) is true — put this check after the `live`/`openEntry` guards, before the hash compare.
- The cleanup exception reads the prior log with `readJsonFile<DeployLog>(deployLogPath).catch(() => null)` (same pattern as `finishActivatedDeploy`) and the fresh ledger via `readLedger`.
- `resetPendingAttempt` signature: `(run: DeploymentRun, pending: DeployPending, debt: boolean)`. `reconcilePendingSite`'s reset call sites gain the third arg: `false` for `active === null`, `active === previous`, unrecorded-first-pub, and the final fallthrough; `true` only in the changed-inputs branch.
- Needs landed first: U1 (the `deployResetError`/`siteOwesDeploy` exports exist on your HEAD). Shared test resource: none.
- `prepareRun`, `transitionToDeploying`, `finishActivatedDeploy` body unchanged.

## 5. Do-not, reasons and exceptions

- Do not edit `run-network.ts`, `update-cycle.ts`, `discard-update.ts`, docs, or any test file — other units own them; a planned test that is wrong or stays red once your code is correct is a mismatch returned to A, never a test fix.
- Do not change `DeployPending` fields or the 8-field holder shape (design locks it; legacy holders recover unchanged).
- Do not add halt codes or schema fields; the marker is a free `error` string.
- Do not remove `readVersionTag` or the UNRELATED_VERSION/UNRESOLVED branches — those stays are locked design.
- Do not keep the `priorLog` read "for safety": the criterion requires the Worker as predecessor source; the read is dead once the field switches.
- Return a mismatch with evidence instead of changing scope/interfaces; the exception is a revised brief from A. Reasons restated: shared files belong to other units; locked shapes and locked halts are design constraints.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. `halt-codes.ts`: remove the enum member; run `bun run skills:generate-schemas` (→ criterion 4).
3. `deploy-core.ts`: import `deployResetError`, `siteOwesDeploy`; `resetPendingAttempt` gains `debt` (→ criterion 2).
4. `activated()`: unchanged → finish; changed + cleanup conditions → rm holder + `run.pending = null` + return `"finished"`; changed otherwise → `resetPendingAttempt(run, pending, true)` + `"reset"` (→ criterion 1).
5. Pending-write block: `previous_version_id` from `readActiveDeployment` when `priorState === "live"`; drop `priorLog` (→ criterion 3).
6. `maybeHashIdenticalUpdate`: owes-bypass (→ part of criterion 5's T9 case).
7. Run the targeted tests; all must pass.

Advisory size: 3 files, under 20 turns.

## 7. Commands

- `akrogon run-check --name u3-reconcile -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`
- `akrogon run-check --name u3-deploycore -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`

## 8. Done-when, evidence and report

Both test files fully green; `DEPLOY_RECONCILE_DIST_CHANGED` absent from `halt-codes.ts`, the schema enum, and `deploy-core.ts`. Commit on the detached HEAD (message like `feat(rebuilt-attempt-reset): reset superseded attempts with debt and read predecessor from the Worker`) and return commit id, check lines, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
