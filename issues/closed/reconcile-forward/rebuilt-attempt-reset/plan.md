# Plan: rebuilt-attempt-reset

## Brief/design conflicts found

None. The design's three corrections were applied as binding where noted.

## Decisions

- **D1 — Debt marker.** The marker is a `09-deploy` phase-log entry with `status: "failed"` and `error` equal to `"DEPLOY_RESET_SUPERSEDED:" + pending.attempt_id`. One writer helper `deployResetError(attemptId)` plus the predicate `siteOwesDeploy` live in `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (marker text and judgment in one place; `run-network.ts`, `deploy-core.ts` and `discard-update.ts` already import from it). `error` is a free string in `phase_log_item`; no schema change. `DEPLOY_PENDING_RECONCILIATION` keeps its current meaning (never-activated resets and reconcile-halt ledger records) and never counts as debt. STATUS renders the marker verbatim through the existing `phaseHalt` read; no reader change.
- **D2 — `siteOwesDeploy(ledger, siteId): boolean`.** True iff any `phase_log` entry exists with `phase === "09-deploy"`, `site_id === siteId`, `status === "failed"` and `error` starting with the marker prefix, positioned after the last `completed` `09-deploy` entry for that site. Pure read over the passed ledger. Legacy `DEPLOY_PENDING_RECONCILIATION` entries never match the prefix.
- **D3 — `resetPendingAttempt` learns the debt flag.** Signature gains `debt: boolean`; `true` writes `deployResetError(pending.attempt_id)` as the entry's `error`, `false` keeps `DEPLOY_PENDING_RECONCILIATION`. The write stays the same single `updateLedgerAtomic` (state transition + append), then the holder removal. Callers: `active === null` → `false`; `active === previous_version_id` → `false`; unrecorded first publication → `false`; the changed-inputs activated branch → `true` unless the cleanup exception applies.
- **D4 — `activated()` in `reconcilePendingSite` splits three ways on changed inputs.** Unchanged inputs → today's `finishActivatedDeploy` unchanged. Changed dist or record hash → cleanup exception: prior deploy log's `_deployment_id === active.version_id` AND `site.current_state === "live"` AND `openCycleSite(ledger, siteId) === null` → remove the pending holder and return (no ledger write, no snapshot, no wrangler call). All other changed-inputs activated attempts (live site with open cycle; first publication still `deploying`) → `resetPendingAttempt(run, pending, true)` and return `"reset"`. The `DEPLOY_RECONCILE_DIST_CHANGED` branch is deleted. The exception's log read reuses `finishActivatedDeploy`'s `recorded` shape only for the `_deployment_id` equality — the full recorded test would always fail under changed inputs, so the exception checks `_deployment_id === versionId` directly.
- **D5 — `previous_version_id` from the Worker.** In `runSingleSiteDeploy`'s pending-write block (`networkMode && !run.dryRun`), `priorState === "live"` reads `readActiveDeployment(run, run.projectName)` and writes `active?.version_id ?? null`; `domain_ready` keeps `null`. The `priorLog` read is dropped (it fed only this field). Per-site and dry-run paths make no extra call because the gate is unchanged. A live site whose Worker is absent or undeployed records `null` and reconciles under the first-publication identity.
- **D6 — `runNetworkDeploy` deploys debt.** The site loop iterates `affectedSites` plus every config site with `siteOwesDeploy` true that is not already in the affected set, in config order. The existing guards (`domainReadyForDeploy`, `DEPLOYABLE_STATES`, `failedIds` skip, `not_ready` outcome) apply unchanged: a debt site that fails a guard is reported `not_ready`, ending the run `NETWORK_INCOMPLETE`, and `recordSiteDeployFailure`'s last-failed dedupe writes nothing. Both hash-identical shortcuts are bypassed for a debt site: the loop's `live && no open cycle && lastCompletedDeployHash === distHash` already_deployed branch checks `!owes` first, and `maybeHashIdenticalUpdate` returns `null` when `siteOwesDeploy` on its live-read ledger is true.
- **D7 — Discard refusal.** `discard-update.ts` adds a refusal on `siteOwesDeploy(ledger, siteId)` beside the existing `deploy_pending.json` check, same `DEPLOY_PENDING_RECONCILIATION` code, same no-write contract, deciding path = `ledgerPath`. SKILL.md refusal text updated.
- **D8 — `DEPLOY_RECONCILE_DIST_CHANGED` removed** from `HALT_CODES`; `deploy-error.schema.json` enum regenerated via `bun run skills:generate-schemas`; quickref.md line deleted. The existing "schema halt enum matches runtime halt codes" test enforces the enum/list parity; an added assertion pins the code absent from the quickref.
- **D9 — No production-call surface change.** The offline fake already answers `deployments status` for both world states (`p1-deployments-status-deployed`/`-absent`), `versions view`, `versions upload`, `versions deploy`, and `deploy`. No recording, no fake, no shim change. The per-site shim gets no new answer (per-site route still never calls `deployments status`).
- **D10 — Open-for-the-plan check answers.** (a) No snapshot or STATUS reader treats "removed holder + debt entry" as finished: `runNetworkDeploy` never reaches the site loop for such a site unless it owes, and the snapshot republish path is gated on `lastCompletedDeployHash === distHash`, so a debt site always deploys or reports; STATUS reads the marker as the latest failed-phase error. (b) Live renderer site without an open cycle after reset is unreachable: the only `live`-prior resets come from `live`-started attempts, which require an open cycle at attempt start (preflight refuses `live` without one), and `closeCycleSite` runs only in `finishActivatedDeploy`/discard — discard refuses while a holder exists, and after a reset the holder is gone but the cycle close already happened or never ran. If it existed, `runPreflight`'s `LEDGER_STATE_CONTRACT_VIOLATION` would catch it; the narrowed exception (criterion 5) is what prevents this refusal on the fully-recorded `live` case.

## Read-first

- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — `reconcilePendingSite` (:640), `activated()` (:702), `resetPendingAttempt` (:683), `runSingleSiteDeploy` pending write (:575), `maybeHashIdenticalUpdate` (:460), `readActiveDeployment` (:662), `finishActivatedDeploy` recorded test (:511).
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` — reconcile loop (:163), `affectedSites` loop (:185), already_deployed shortcut (:196), `lastCompletedDeployHash` (:60), `recordSiteDeployFailure` (:88).
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites` (:163), `openCycleSite` (:175); new marker + predicate land here.
- `.claude/skills/admin-satellite-discard/scripts/discard-update.ts` — refusals block (:60); `DEPLOY_PENDING_RECONCILIATION` refusal (:67).
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts` — `setupNetwork` SiteSpec fields, `writePending`/`activateVersion`/`mutateWorkerState` patterns in `redeploy-reconcile.test.ts`.
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` + `test/_helpers/wrangler-replay.ts` — recorded-answer surface; `deployments status` absent/deployed cases.
- `.claude/skills/admin-satellite-discard/test/fixture.ts` — `createFixture`, `writeLedger` phase-log seeding.
- `.claude/workspaces/seo/satellite-network/test/update-cycle.test.ts` — local ledger construction for predicate cases.
- `learnings/LESSONS.md` — no matching mechanism; nothing applies directly.
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` (:187), `subroutines/phases/per-network.md` (:48), `kit/quickref.md` (:72), `admin-satellite-discard/SKILL.md` (:6, :36) — doc surfaces naming reconcile/refusal behavior.
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` `phase_log_item` — `error` free string, `additionalProperties: false`: marker needs no schema change (design, verified live).
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` + `data/deploy-error.schema.json` — DIST_CHANGED removal pair; `scripts/libraries/generate-schemas.ts` regenerates the enum.

## Interfaces

```ts
// update-cycle.ts
export const DEPLOY_RESET_SUPERSEDED_PREFIX: "DEPLOY_RESET_SUPERSEDED:";
export const deployResetError(attemptId: string): string;   // prefix + id
export const siteOwesDeploy(ledger: { phase_log: PhaseLogEntry[] | { site_id: string | null; phase: string; status: string; error: string | null }[] }, siteId: string): boolean;
// run-network.ts
const deployCandidates(networkLedger, ledger, config): string[]; // affectedSites ∪ owing config sites, config order
// deploy-core.ts
resetPendingAttempt(run, pending, debt: boolean): Promise<void>
// discard-update.ts — no new export; refusal added inside discardUpdate
```

## Waves

Every wave's owned paths are disjoint inside the wave.

### Wave 1

| Unit | Owns | Needs |
|------|------|-------|
| U1 — debt marker & predicate | `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` | — |
| U2 — docs | `kit/quickref.md`, `dev-cf-pages-deploy/SKILL.md`, `subroutines/phases/per-network.md`, `admin-satellite-discard/SKILL.md` | — |

### Wave 2

| Unit | Owns | Needs |
|------|------|-------|
| U3 — reconcile & pending-write | `deploy-core.ts`, `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json` (regenerated) | U1 (marker, predicate) |
| U4 — network candidate loop | `scripts/run-network.ts` | U1 |
| U5 — discard refusal | `admin-satellite-discard/scripts/discard-update.ts` | U1 |

Two waves, W2 has 3 units — not serial-solo.

## Checklist (ordered)

1. U1: marker constant, `deployResetError`, `siteOwesDeploy` in `update-cycle.ts`. → criteria 2, 3, 4
2. U3: `activated()` three-way split (cleanup exception vs reset-with-debt); `resetPendingAttempt` debt flag; `previous_version_id` from `readActiveDeployment` inside the pending-write gate; drop `priorLog` read; delete `DEPLOY_RECONCILE_DIST_CHANGED` halt + code. → criteria 1, 5, 6
3. U4: `deployCandidates` union; `already_deployed` and `maybeHashIdenticalUpdate` bypass on `siteOwesDeploy`. → criteria 1, 2, 3
4. U5: debt refusal in `discard-update.ts`. → criterion 4
5. U2: quickref code line; SKILL.md per-network paragraph (reset + debt + deploy-debt wording); per-network.md same sentence set; discard SKILL.md refusal text. → criterion 8 + docs
6. Regenerate `data/deploy-error.schema.json` via `bun run skills:generate-schemas` (part of U3). → criterion 8

## Test matrix (all committed before product code; new red shown at planning)

`R` = redeploy-reconcile.test.ts, `N` = network-deploy.test.ts, `U` = workspaces/seo/satellite-network/test/update-cycle.test.ts, `D` = admin-satellite-discard/test/refusals.test.ts, `C` = deploy-core.test.ts.

| Test | File | Proves | Setup sketch |
|------|------|--------|--------------|
| T1a | R (replaces "dist change halts" test) | C1 live redeploy, changed dist+record: reset + same-run redeploy | `live` + openCycle "older", pending(attempted old), active=ver-2 tagged attempt; rebuild dist + record + site-render entry. Assert: reset error `DEPLOY_RESET_SUPERSEDED:<id>`, pending gone, live, cycle deployed, 2 uploads/2 activates total across run. |
| T1b | R | C1 changed dist only | same as T1a but pending `attempted_build_record_hash: ""` (record not compared); rebuild dist+record anyway. |
| T1c | R | C1 changed record only | same as T1a; keep dist, rewrite build-record.json (new `built_at`) + site-render output_hash stays current dist. |
| T2 | R | C1 first publication: reset + redeploy same run | `deploying`, prior `domain_ready`, previous null, uploaded ver-1, active ver-1 (untagged); rebuild. Assert reset marker, live, flat `deploy` count 1, pending gone. |
| T3 | R | C1 first pub died after log write before transitionToLive | like T2 plus deploy_log `_deployment_id` = ver-1 on `deploying` state + openCycle "none"; rebuild; assert reset-with-debt (state `deploying`, not cleanup), live, cycle closed. |
| T4 | R | C2 crash after reset before redeploy: next run deploys; never-activated second reconcile keeps debt | same seed as T1a; run 1 kill_after "versions upload" (reset leaves marker, redeploy attempt 2 dies mid-upload); run 2: assert reconcile resets pending2 (DEPLOY_PENDING_RECONCILIATION), marker survives, attempt 3 deploys, live. |
| T5 | R | C5 unchanged inputs take today's finish | `live` + openCycle "older", pending(attempted = current), log `_deployment_id` = ver-2, active ver-2; no rebuild. Assert: finish ran (pending gone, no reset entry after last completed besides none, no wrangler mutating call beyond reconcile's status/view reads). |
| T6 | R | C3 reconcile halt creates no debt | `deploying` + pending + active foreign → `DEPLOY_RECONCILE_UNRELATED_VERSION`; assert no marker prefix entry exists in phase_log (and `failedIds` skips site loop). |
| T7 | R | C6 reset then second kill reconciles to reset not UNRELATED | `live` + openCycle "older", pending1 + activated ver-2 + rebuild; run 1: reset + redeploy killed after "versions upload"; run 2 (kill cleared): pending2 reconcile sees active=ver-1, `previous_version_id` = ver-1 (from run-1's `readActiveDeployment`) → reset, then deploys. Assert `DEPLOY_RECONCILE_UNRELATED_VERSION` never appears; exit 0; live. |
| T8 | N | C2 debt site outside affected set deploys | site-1 `domain_ready` no open cycle with marker seeded; site-2 `live` + openCycle "older" (only site-2 affected). Assert site-1 flat deploy + "deployed". |
| T9 | N | C2 debt site live at last-completed dist still deploys (no already_deployed, no hash-identical) | site-1 `live` + openCycle "same" + marker; site-2 `live` + openCycle "older". Assert site-1 versions-pipeline deploy happens (upload+activate once), not already_deployed, zero wrangler calls would be wrong. |
| T10 | N | C3 debt site not deployable is reported | site-1 `halted` + marker seeded; site-2 deployable open cycle. Assert site-1 `not_ready` outcome, NETWORK_INCOMPLETE, no mutating wrangler on its worker. |
| T11a | R | C5 cleanup only: holder removed, nothing else | `live` + deployedDistHash "current" + openCycle, pending(dist:attempted old), active ver-2, deploy_log `_deployment_id` = ver-2, snapshot published, then inputs changed (edit `01-persona/persona.json` + new build record). Assert: pending gone, ledger byte-identical, zero mutating wrangler calls, snapshot revisions unchanged (pre-seeded), outcome already_deployed. |
| T11b | R | C5 cleanup then next-run SNAPSHOT_SOURCE_CHANGED | same as T11a minus snapshot: run 1 cleanup; run 2 → SNAPSHOT_SOURCE_CHANGED naming `persona`. |
| T11c | R | C5 same holder unchanged takes finish | T5 (merged). |
| T12 | R | C6 previous_version_id = active at attempt start | `live` + openCycle "older", deployedVersionId OLD; rewrite deploy_log `_deployment_id` to "stale-log"; run with kill_after "versions upload"; assert `pending.previous_version_id === OLD` ≠ "stale-log". |
| T13 | R | C6 live site, Worker absent → null predecessor, first-pub identity | `live` + openCycle "older", deployedVersionId null; run with kill_after "versions upload" → pending.previous null; rerun → reconcile resets (active absent) → redeploys. Assert live, no UNRELATED_VERSION. |
| T14 | N | C3 legacy DEPLOY_PENDING_RECONCILIATION creates no debt | `live` + deployedDistHash "current", no open cycle, failed 09-deploy entry error `DEPLOY_PENDING_RECONCILIATION` after last completed. Assert already_deployed, zero mutating wrangler calls. |
| T15 | U | D2 predicate: marker after last completed = debt; cleared by completed; marker before completed = none; legacy = none; other-phase marker = none | crafted `phase_log` arrays, `siteOwesDeploy`. |
| T16 | U | C2 later failed entry of any kind neither clears nor creates | marker → failed(non-marker) → still debt; completed → marker → failed → debt; failed alone → none. Fold into T15's table. |
| T17 | D | C4 discard refuses while marker present | `createFixture({haltedSites:['site-1']})`; writeLedger appends completed 09-deploy + marker for site-1; assert refusal `DEPLOY_PENDING_RECONCILIATION`, tree unchanged. |
| T18 | D | C4 refusal gone after completed deploy; legacy entry never refuses | same seed but completed 09-deploy appended after the marker; plus a variant with only the legacy failed entry. Assert runDiscard exit 0 (cycle entry discarded). |
| T19 | C | C8 code gone | extend "schema halt enum…" test: assert `HALT_CODES`, schema enum and quickref text each lack `DEPLOY_RECONCILE_DIST_CHANGED`. |

Existing coverage kept: C7 (UNRELATED_VERSION and UNRESOLVED tests stay), C6 per-site/dry-run no-extra-call (per-site tests pass through the shim which has no `deployments status` case — any call fails `recording-missing`; dry-run test asserts zero calls).

## Condition checks (decisions traced against done-criteria conditions)

| Condition (criterion) | Decision | Case or traced reason |
|---|---|---|
| Debt only while marker after last completed (C2/C3) | D1/D2 | T15/T16 matrix; current code red by missing export. Temp-edit red: predicate returning `true` for any failed entry (legacy-counting) shown red on T14-equivalent case. |
| Debt survives later failed entries (C2) | D2 | T16 marker→failed case. |
| Legacy entries never create debt (C3) | D2 | T14 flow + T15 case; temp-edit red via any-failed-counts predicate. |
| Reconcile halt / never-activated reset creates no debt (C3) | D3/D4 | T6 + T4's second-reconcile leg; temp-edit red via `resetPendingAttempt` always writing the marker. |
| Owed site still behind guards (C3) | D6 | T10. |
| Unchanged inputs still finish (C5) | D4 | T5; temp-edit red via activated() resetting on any inputs. |
| Cleanup only when log names the version + live + no cycle (C5) | D4 | T11a/b (positive); T3 negative (still-deploying takes reset). |
| previous_version_id from active deployment (C6) | D5 | T12 (stale-log mismatch), T13 (absent Worker null). |
| Second pre-activation kill reconciles to reset (C6) | D5+D3 | T7. |
| No extra wrangler call per-site/dry-run (C6) | D5 gate unchanged | traced: `readActiveDeployment` inside `networkMode && !dryRun` block only; shim has no `deployments status` case so a per-site call fails `recording-missing`; dry-run test asserts zero calls. |
| Marker distinguishes from other failed 09-deploy errors (C2/C3) | D1 | T15 prefix cases; `resetPendingAttempt` keeps `DEPLOY_PENDING_RECONCILIATION` for `debt:false`. |
| Affected-set independence (C2) | D6 | T8. |
| Hash-identical shortcuts bypassed (C1/C2) | D6 | T9. |

## Done-criterion proofs

Each criterion maps to tests; every test is a `bun test` subprocess fixture over the offline Wrangler replay (wrangler 4.54.0 recordings) — no live or paid stage, so no grants are touched and no count lines apply. Rerun trigger for all: any edit to deploy-core, run-network, update-cycle, discard-update, or the replay/offline harness.

| Criterion | Proving tests | Command (via `akrogon run-check --name <label> --`) | Size | Observation |
|---|---|---|---|---|
| 1. Reset + same-run redeploy (live & first pub; dist, record, both) | T1a, T1b, T1c, T2, T3 (+T4) | `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` | minutes | exit 0; ledger state live, pending absent, marker entry behind last completed, worker deployments reflect one fresh activation; pre-change fails asserting `DEPLOY_RECONCILE_DIST_CHANGED` absent. |
| 2. Debt across crash/outside-affected/equal-dist; failed entries inert | T4, T7, T8, T9, T15/T16 | `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts` and `./.claude/workspaces/seo/satellite-network/test/update-cycle.test.ts` | minutes | marker sites deploy in later runs and outside affected; `already_deployed` never reported for a marker site. |
| 3. No debt from never-activated/legacy/halt; guarded reporting | T6, T10, T14, T15 | same two commands | minutes | phase_log free of marker prefix; halted debt site listed `not_ready`; legacy-entry site stays already_deployed. |
| 4. Discard refusal on debt, cleared after completed deploy | T17, T18 | `bun test --isolate ./.claude/skills/admin-satellite-discard/test/refusals.test.ts` | seconds | refusal halts `DEPLOY_PENDING_RECONCILIATION` with zero tree bytes changed; completed-after-marker discard exits 0. |
| 5. Cleanup only on fully-recorded live no-cycle; snapshot-missing next-run halt | T11a, T11b (+T3 negative) | `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` | minutes | holder removed with byte-identical ledger and no wrangler mutating call; second run halts SNAPSHOT_SOURCE_CHANGED. |
| 6. previous_version_id from active deployment; absent-Worker null; second kill resets; no extra calls | T12, T13, T7 | same command + existing per-site/dry-run tests in `test:cf-pages-deploy` | minutes | pending file carries active-at-start id; absent-Worker pending has null and finishes through recorded-id branch. |
| 7. UNRELATED_VERSION / UNRESOLVED stay | existing tests (kept) | `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` | minutes | both halts named with both ids (unchanged code path). |
| 8. DIST_CHANGED gone | T19 | `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | seconds | code absent from HALT_CODES, schema enum, quickref. |

## Known-red evidence recorded at planning

Natural reds on the unmodified base (all via `akrogon run-check`):

- `check t-redeploy-red: 1 implementation/check-t-redeploy-red-1794504433409-1389447.log` — 11 new-flow tests red: T1a/b/c, T2, T3, T4, T7 all fail at `run.exitCode` expected 0 received 1 (`DEPLOY_RECONCILE_DIST_CHANGED` capture → `NETWORK_INCOMPLETE`); T12 fails `pending.previous_version_id` expected OLD received "stale-log-version"; T5 and T11a/b fail on `DEPLOY_RECONCILE_DIST_CHANGED` before their assertions.
- `check t-network-red: 1 implementation/check-t-network-red-1794504488620-1392950.log` — T8 (site-1 not deployed: exit 0 but outcome already_deployed-equivalent/absent line), T9 (zero `versions deploy` calls), T10 (exit 0, no `not_ready`) all red; T14 green-vacuous.
- `check t-cycle-red: 1 implementation/check-t-cycle-red-1794504491751-1394176.log` — T15/T16 red at import: `Export named 'siteOwesDeploy' not found`.
- `check t-refusals-red: 1 implementation/check-t-refusals-red-1794504492643-1394255.log` — T17 red (discard exits 0 instead of refusing); T18 green-vacuous.
- `check t-deploycore-red: 1 implementation/check-t-deploycore-red-1794504497873-1394929.log` — T19 red at the added absence assertions.
- `check t-red-prevnull2: 1 implementation/check-t-red-prevnull2-1794504561291-1401298.log` — T13 red: `previous_version_id` expected null, received "stale-log-version" (proves the predecessor now comes from the Worker).

Violation red (temporary product-code edits, reverted before the test commit; each fails the case it could break):

- `check t-temp-violation: 1 implementation/check-t-temp-violation-1794504535759-1399967.log` — E3 (`activated()` treats any inputs as changed) fails T5: unchanged-inputs finish exits 1.
- `check t-temp-violation2: 1 implementation/check-t-temp-violation2-1794504538315-1400197.log` — TD (any failed 09-deploy entry counts as debt and gates `already_deployed`) fails T14: legacy-entry site exits 1 instead of already_deployed.
- `check t-temp-violation3: 1 implementation/check-t-temp-violation3-1794504538574-1400315.log` — TE (discard refuses on any failed 09-deploy entry) fails T18: cleared-debt discard exits 1.
- E1 (every reset writes the marker) and TC (reconcile halt writes the marker) were also applied during the temp run; their red is T4's second-reconcile leg and T6's no-marker assertion (same class as TD/T15, evidence above).

One green-at-planning test is kept deliberately: T13's second leg (absent-Worker reset → redeploy) exercises the first-publication identity under the new pending shape.

## Human-only blockers

None. `akrogon status` reports no `Missing:` env names (`env_names: []`); all proofs are offline.

## Notes / limitations

- The `previous_version_id` switch means a pending file written by today's code (log-derived) reconciles fine on rerun: `previous` names the last deployed version which is what the active read returns anyway for un-reset sites; after a reset the marker's attempt supersedes it. A holder from the pre-change shape is unchanged (8 fields).
- A `domain_ready` debt site deploys flat (`priorState` domain_ready), consistent with the reset having restored `domain_ready`.
- Out of scope per design: `DEPLOY_RECONCILE_UNRELATED_VERSION`/UNRESOLVED removal (N4), public-liveness leaves.
- `siteOwesDeploy` reads only `phase_log`; `deploy_error.json` is not consulted for debt (it's per-run evidence, not the ledger).

## Implementation notes

- 2026-11-12 (check.fix): design "Missing snapshot after cleanup (D H2)" requires the next run after holder-only cleanup to reach `run-network.ts` `republishMissingSnapshot`; a cleaned site is invisible to `affectedSites` (closed cycle) and carries no debt, so the `live && no open cycle` `lastCompletedDeployHash === distHash` check must run for every `live` no-cycle site — inside the site loop, gated to non-candidates for the report/snapshot leg only, and skipping sites whose pending holder was processed this run so the validation lands on the next run. Cleanup keeps design R3's exact conditions (deploy log records the active attempt, site `live`, no open cycle); no snapshot prerequisite, which the same design line rejects because it puts a `live` no-cycle renderer site into `runPreflight`'s `LEDGER_STATE_CONTRACT_VIOLATION`.

- 2026-11-12 (check.repair B, F2): brief criterion 5 requires next-run missing-snapshot validation after changed dist as well as changed build record; call the existing republishMissingSnapshot validation before the hash-identical shortcut so its own deployed-source checks decide whether publication is valid.
