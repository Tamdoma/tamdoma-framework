# Plan: unrecorded-first-publish-reset

## Decisions

- D1. In `reconcilePendingSite` (`deploy-core.ts`), the unrecorded-first-publication tail — `if (active.created_on <= pending.started_at) { reset } else { halt DEPLOY_RECONCILE_UNRESOLVED "unrecorded first publication cannot be reconciled without a version id" }` — is replaced by a plain `resetPendingAttempt` + `return "reset"`. A pending record with `previous_version_id === null` and `uploaded_version_id === null` facing an active deployment resets whatever that version's `created_on`. The rerun deploys the site through the untouched first-publication path (`wrangler deploy`) inside the same `network-deploy` run.
- D2. `created_on` is removed from the `ActiveDeployment` type and from `readActiveDeployment`'s return construction; its generic loses the `created_on` field. Nothing else reads it.
- D3. `DEPLOY_RECONCILE_UNRESOLVED` stays in `halt-codes.ts`, `deploy-error.schema.json` and `kit/quickref.md`: the recorded-id branch (`uploaded_version_id !== null`, different active version) still raises it.
- D4. The `reconcilePendingSite` header comment becomes exactly: "The tag is the redeploy identity; a first publication is identified by its recorded version id, and one that recorded none resets and deploys again rather than adopting the active version." (first sentence "Reconcile one deploy_pending.json holder against the real Worker state (design, "Redeploy and reconciliation")" kept).
- D5. No `DeployPending` field changes: a legacy pending file is already the current shape, so the same pending record proves the no-migration criterion; the test asserts the on-disk key set is exactly the eight contract fields.
- D6. No doc file changes: `SKILL.md` and `kit/quickref.md` do not describe the unrecorded halt; `issues/closed/satellite-network-simplify/satellite-route/blueprint-route/design.md` states it but is closed-leaf history per the leaf design.

## Read-first

- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — `reconcilePendingSite`, `readActiveDeployment`, `resetPendingAttempt`, `runSingleSiteDeploy` first-publication tail.
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` — reconcile-first loop in config order, then `affectedSites` deploy loop.
- `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` — `writePending`, `mutateWorkerState`/`activateVersion`, `wranglerCalls`, and the tests being extended.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/wrangler-replay.ts` — `p1-deploy-existing` case selection and correlated substitution (`REC_DEPLOY_EXISTING_ID` → `ver-<n>`).
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` — world seeding, `wrangler_answers` overrides.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts` — `DeployPending`, `DeployLog`.
- `issues/chart/first-publish-attempt/forks/unrecorded-first-publication.md` (repo checkout, not worktree) — Taken 1a and the live proof that a second `wrangler deploy` over an existing Worker activates a new version.

## Interfaces used (unchanged)

- `resetPendingAttempt(run, pending)` — resets ledger state to `prior_state`, appends a `DEPLOY_PENDING_RECONCILIATION` failed phase-log entry, removes `deploy_pending.json`.
- `finishActivatedDeploy(run, pending, versionId)` — used by the fresh deploy, writes `deploy_log.json` with the parsed id or null.
- `deployedVersionId(stdout)` — `Current Version ID: <id>` parse, null when absent (unchanged).
- `affectedSites` — no cycle → every config site; the reset site is deployed by the normal loop.

## Waves

Serial-solo: one unit, so A implements this plan itself with no workers.

- U1 (wave 1). Owns `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (reconcile tail, `ActiveDeployment`/`readActiveDeployment` `created_on`, header comment) and `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` (case updates). Shared test resource: the offline wrangler replay; used serially by this unit only. No other units; nothing must land first.

Doc checklist: no agent or human doc file is affected (see D6); only the `reconcilePendingSite` code comment changes (D4).

## Criterion proofs

Each proof runs through `akrogon run-check --name <label> -- <cmd>`; the runner is `bun test --isolate` (same invocation style as `test:cf-pages-deploy`). All sit in the same file, so each command runs the file filtered by name pattern.

### C1 — unrecorded first publication with post-`started_at` active version resets and redeploys

- Test: `redeploy-reconcile.test.ts`, modified test `recorded-id first publication reconciles; unrecorded resets and redeploys; foreign recorded id halts UNRESOLVED`.
- Sub-case `reconcile-unrecorded` (was the halt expectation): `writePending` with `prior_state: "domain_ready"`, `previous_version_id: null`, `uploaded_version_id: null`; `activateVersion` plants `NEW_VERSION` created `"2999-01-01"` (after `started_at` `2026-05-09`). Assert: run exit 0; site state `live`; `deploy_pending.json` gone; exactly one `wrangler deploy` call; offline Worker ends with two deployments, latest `ver-2`; `deploy_log.json._deployment_id` is the fresh deploy's parsed id (`ver-2`), never `NEW_VERSION`; ledger carries a `DEPLOY_PENDING_RECONCILIATION` failed entry then a `completed` 09-deploy entry (reset then fresh deploy); network-deploy log reports `site-1: deployed`.
- Observation: real boundary is the offline wrangler replay + fixture ledger; state before = pending + foreign-looking active version, after = live with fresh version; catches the product failure of #562 (halt instead of recovery) and any adoption of the active version.
- Red at planning: shown on the unmodified code — `check unrecorded-reset-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/first-publish-attempt/unrecorded-first-publish-reset/implementation/check-unrecorded-reset-red-1793890165543-3069189.log`; `rerun.exitCode` 1 vs expected 0, and the captured run output contains `DEPLOY_RECONCILE_UNRESOLVED` and `NETWORK_INCOMPLETE`. No temporary edit needed; the defect itself is the violation (this is also the D1 break case: halt-or-adopt in place of reset fails every assertion above).
- Command: `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts --test-name-pattern "recorded-id first publication"` — minutes. Rerun trigger: any change to `deploy-core.ts` reconcile or first-publication deploy path, `wrangler-replay.ts`, `offline-cloudflare`, or the fixture helper.
- Kept-state checks for D1: "resets" (ledger `DEPLOY_PENDING_RECONCILIATION` failed entry, state back to `domain_ready`→deployed→`live`, pending removed only after fresh deploy finishes); "deployed again" (one `deploy` call, second deployment on the Worker); "reaches live" (state `live`, exit 0); "never adopts" (`_deployment_id !== NEW_VERSION`, equals `ver-2`). Each is asserted inside this one invocation; the break case (adopt or halt) fails the same run.

### C2 — active version created before `started_at` (existing behavior)

- Test: existing, unchanged `pending with no deployment resets and publishes normally` (`pending-no-deploy`): pending `started_at` `2999` vs seeded deployment `SEED_TIME`; asserts reset + one `deploy` + `live`.
- Red at planning: none — the behavior is identical before and after D1 (the deleted compare already sent this shape to reset); this is a regression guard, not a new proof. Its role as break case: an implementation that drops the reset branch for old active versions fails it.
- Command: `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts --test-name-pattern "pending with no deployment"` — seconds. Rerun trigger: same as C1.

### C3 — unproven active version never recorded

- Test: same modified test, two assertions.
  - In `reconcile-unrecorded`: `_deployment_id === "ver-2"` (the fresh deploy's printed id) and `!== NEW_VERSION`.
  - New sub-case `reconcile-unrecorded-noid`: same pending + planted post-attempt `NEW_VERSION`, plus `wrangler_answers` override `{ argv: ["deploy"], replace: { "Current Version ID: ver-2\n": "" } }` so the fresh `p1-deploy-existing` answer prints no version line. Assert: run exit 0, site `live`, `_deployment_id === null`, still not `NEW_VERSION`.
- Red at planning: `reconcile-unrecorded-noid` is red on the unmodified code (UNRESOLVED halt) — again the defect itself. Break case for "adopt the active version into the log": recording `NEW_VERSION` fails both assertions.
- Command: same as C1 (single test name covers all three sub-cases) — minutes. Rerun trigger: `deployedVersionId`, `makeDeployLog`, `finishActivatedDeploy` version handling, replay substitution.

### C4 — unchanged outcomes

- Existing unchanged tests in the same file:
  - no active deployment resets: `pending first deployment whose Worker was never created reconciles through the recorded 10007 answer`;
  - recorded id that is active finishes: `reconcile-recorded` sub-case in the modified test;
  - recorded id with different active version halts: `reconcile-foreign` sub-case (still `DEPLOY_RECONCILE_UNRESOLVED`);
  - redeploy tag path: `redeploy deploys only the open-cycle site via tagged versions` and `kill after versions deploy reconciles the receipt`.
- Red at planning: none (regression guards). Break-case coverage: D1's edit touching the recorded-id or previous-version branches fails the corresponding sub-case.
- Command: `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` — minutes. Rerun trigger: any change in this file's surfaces.

### C5 — legacy pending record, no migration

- Asserted inside the modified `reconcile-unrecorded` sub-case: before the run, `deploy_pending.json` is read back and its key set equals the `DeployPending` field list (D5); the same run proves recovery of that byte shape.
- Red at planning: the file-level assertions are red on the unmodified code together with C1. Break case: adding a required pending field or a migration gate fails the key-set assertion or leaves the site halted.
- Command: same as C1 — minutes. Rerun trigger: `DeployPending` contract or `writeDeployPending` changes.

## Skill test entry point

- `test:cf-pages-deploy` (package.json) runs the full skill file set including `redeploy-reconcile.test.ts`; implementation green runs it in full once the criterion proofs pass. Merge checks are owned by the configured `cheap`/`merge_checks`; this leaf adds nothing beyond its own tests.

## Notes

- Conflict: none found between brief and design; the design's correction block is applied verbatim (D3, D4).
- Limitations kept: a version another actor published to that Worker name during the first-publication window is overwritten (accepted in Taken 1a); a reset holder outside `affectedSites` is skipped by the deploy loop, unchanged from today (design, not adopted).
- The leaf makes no live Cloudflare call; the second-deploy-over-existing-Worker behavior is already proven live (readiness proofs, 2026-11-05) and replayed offline.
- Env: design names no credentials; `akrogon status` shows no `Missing:` lines.
