# Plan: blueprint-route (synthesis, debate off)

Direct synthesis from brief.md + design.md (state.yaml: `debate: "no"`). No brief/design conflict found; nothing to escalate. This leaf wires phases other leaves ship and owns: the v2 manifest, Q33 purchase rule + approval record, network deploy route, redeploy/reconcile, offline seam, bindings.

## Read-first

- `.claude/workspaces/seo/blueprints/satellite-network.md` (legacy shape, stays byte-identical)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (both-manifest coverage target)
- `.claude/workflow/scripts/advance-phase.ts` (close-branch flags: `--from`, `--manifest`, `--gate-handoff`)
- `.claude/workflow/scripts/contracts-verify.ts` + `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/hooks/validation/validate-phase-sequence.ts` (~:598 warn-only version check) and `validate-parallel-execution.ts` (:530-547)
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`HALT_CODES`, `generateSlugCandidates`, `assertAvailabilityStillRegistrable`, `enforceSpendCaps`, `adoptExistingZone`)
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`, `scripts/run-per-site.ts`, `scripts/libraries/env-resolver.ts`, `scripts/libraries/wrangler-runner.ts`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`, `.../post-deploy/index.ts`, `.../liveness/index.ts`
- `.claude/skills/_shared/libraries/build-record.ts` (`ledgerBuildContract`), `cf-transport/index.ts`, `cf-workers-deploy/index.ts`
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`updateNetworkLedger`), `lib/site-state.ts`, `lib/network-paths.ts`, `schemas/ledger.schema.json`, `scripts/orchestrator-wrapper.ts`, `phase-input-map.json`, `runbook.md`
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (renderer branch writes approval)
- `.claude/skills/cast-satellite-status-report/scripts/run-per-network.ts` (`runPerNetwork` import target)
- `learnings/LESSONS.md`: 2026-09-13 satellite-skill-enumeration-drift (extend enumerations, don't fork), 2026-09-13 fixture-shim-chmod-path-spawn (chmod 0755 wrangler stub), 2026-09-13 bun-test-path-needs-dot-slash, 2026-09-18 real-subprocess-spawn-capture (capture `Bun.spawn` before stubbing), 2026-09-13 leaf-artifacts-authoritative-checkout (artifacts here, code in worktree)

## Decisions

- D1: New shape ships as `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (`version: "2.0.0"`). `satellite-network.md`, wrapper, phase-input map, per-site CLIs untouched; legacy `deploy_mode: satellite` stays.
- D2: `run-network.ts` loops an extracted `runSingleSiteDeploy(handoff)` export from `deploy-core.ts` (which `run-per-site.ts` also calls). No subprocess per site, no second Wrangler/REST implementation; the skill's one-implementation invariant holds.
- D3: Purchase branches on `ledgerBuildContract(ledger)`: `renderer` (0.4.0) = planned-name-only + gate approval; legacy (0.3.0) = today's candidates + approval matrix, byte-identical behavior.
- D4: `purchase_approval` is a top-level 0.4.0 ledger field written via `updateNetworkLedger` from admin-satellite-approve's renderer branch; caps args required only when an affected `new` site is not ready, else approval records without caps and writes no field.
- D5: `cloudflareTransport()` lookup lives at `.claude/skills/_shared/libraries/cf-transport/transport.ts` (design's `cf-transport.ts` path is now a directory; index.ts holds the envelope API). Zero test branches in production: preload registers `Symbol.for('tamdoma.cloudflare.transport')`, absent = real transport.
- D6: `DeployPending` at `<site-root>/09-deploy/deploy_pending.json`, written before any activating wrangler call; reconcile runs before the per-site loop in config order over every site holding the file, including sites outside `affectedSites`.
- D7: Finishing steps keyed by `attempt_id`, each check-before-write in design order (log, state, snapshot, cycle, remove pending). Any post-pending halt leaves `deploying` + failed `09-deploy` entry `DEPLOY_PENDING_RECONCILIATION`, keeps prior log.
- D8: Manifest close branches use live `advance-phase` syntax; `bindings: [network_id]` + `entry_phases: [review-prep]` frontmatter; every v2 handoff carries `network_id`, paths derived via network-paths.ts.
- D9: STATUS reuse is import-only (`runPerNetwork` for final, satellite-review's prep for pre-gate). No new status code, no status phase, no `site-phase-handoffs.ts`, no deploy inventory manifest.
- D10: Tests: extend `test-satellite-network-blueprint.ts` for both manifests; purchase/deploy/offline tests as `bun:test` under each skill's `test/`; resume/close-order/parallel/bindings dispatch tests under `.claude/workspaces/seo/satellite-network/test/`. Producer units stubbed at manifest-unit level (fixture pages), never by importing sibling producer code.

## Needed interfaces

Owned new: `PurchaseApproval`, `purchaseApprovalFor`, `checkPurchaseApproval` (purchase-approval.ts); `runSingleSiteDeploy` (deploy-core.ts export); `scripts/run-network.ts` CLI; `CloudflareTransport`, `cloudflareTransport()` (cf-transport/transport.ts); `installOfflineCloudflare`, `setOfflineControls`, `readOfflineWorkers`, `readOfflineCalls`, `OfflineWorld`, `OfflineControls` (offline-cloudflare/index.ts); `DeployPending` record; ledger `purchase_approval` field; v2 manifest + contracts rows; `live -> deploying` site-state edge.

Consumed (no changes): `ledgerBuildContract`, `parseBuildRecord`, `staleBuildInputs` (build-record.ts); `updateNetworkLedger` (satellite-ledger.ts); `publishSnapshot`, `openCycleSite`, `closeCycleSite`, `affectedSites` (plan-script, via sibling; call by the names in design, guard import path at implement time); `runPerNetwork` (status-report); `advance-phase` CLI; real phase-sequence + parallel-execution validators; `contracts-verify`; existing registrar fetch fixtures + deploy test helpers (`test/_helpers/`, wrangler shim precedent).

## Acceptance criteria (brief 1-18, compressed)

C1 manifest v2 exists with design phase list, version 2.0.0, legacy diff empty. C2 no old impeccable phases, no default/rendered-variants `test-audit-design-impeccable` (parent-of-worker only), none of dev-anonymize-dom/dev-build-astro/arch-discover-page-schema, no `admin-bootstrap-operator-ds` pre-invoke. C3 every row names skill/route/flags/close branch; post-gate = domain + deploy only. C4 no model/effort pin edits in named skills. C5 contracts table covers every v2 handoff, blocking rows name a running script/test, blueprint test + contracts-verify pass for both manifests. C6 legacy resume: old blueprint+index resolves same phase as base; legacy per-site dispatch via wrapper resumes. C7 dispatch-level close order with real advance-phase: content-writing --manifest, finalize, verify --gate-handoff repairs [], rendered-review then review-verify, 10 and 11 sites. C8 10-site/12-page fixture dispatch of every v2 phase raises no parallel-required block, no hand-added parallel_execution. C9 Q33 on 0.4.0: new = exactly planned name or `PLANNED_DOMAIN_UNAVAILABLE` (unavailable/premium/over-cap), others continue, no purchase written; existing adopts planned name only; gate is sole approval (recorded names/accounts/caps), no matrix/selection; missing/stale approval halts before any POST; pre-POST recheck of availability/price/caps; 0.3.0 keeps matrix; registrar-fixture tests each case. C10 `deploy_mode: satellite-network` runs run-network.ts: config-order per-site deploy of ready sites via existing per-site code, liveness, ledger entry per site via updateNetworkLedger; purchase-halted skipped + listed; site-k failure appends failed entry, non-zero, no completion; rerun skips current-hash deployed sites; terminal rule `NETWORK_INCOMPLETE` naming each pending site; STATUS via runPerNetwork import; deploy-helper tests. C11 no site-phase-handoffs.ts or per-site deploy inventory in new route; `deploy_mode: satellite` + per-site inputs intact. C12 post-gate ledger domain change refuses deploy with `STALE_BUILD_DETECTED` naming site_url. C13 runbook documents new route, running networks stay, planned names (+accounts/caps) approved with gate; Workflow block matches phase list. C14 redeploy fixture (site-1 live + open cycle, site-2 live, site-3 handed_off, offline seam, no unmatched calls): only site-1 deploys live->deploying->live via versions upload/deploy, new log/snapshot/deployed entry, peers untouched; preflight failure returns to live; hash-identical update = snapshot + close, no wrangler; purchase no POST; approve caps rules incl. `PURCHASE_CAPS_MISSING`; interrupted first build resumes unfinished only. C15 reconcile kills (upload/deploy boundary, unrelated version, 503 liveness, dist-changed, unresolved first publication, post-step crashes) each rerun to exactly one log/transition/snapshot/deployed entry, no second deploy. C16 snapshots: first deploy publishes per site closing nothing; update publishes second revision + closes; crash-between closes without second deploy; edited source + missing snapshot halts `SNAPSHOT_SOURCE_CHANGED`. C17 two networks on disk, enter with each binding, every drafted v2 handoff names only bound network. C18 `bun run hooks:typecheck`, `bun run hooks:verify`, `framework:verify:core` pass; fixture runs v2 list to gate.

Credentials: design names no fixed env var. Cloudflare auth resolves per-config `account_id_env`/`api_token_env` names via readSecret; tests use the offline seam + fixtures. No `.env` values needed, no check to run.

## Ordered checklist (file -> criterion)

1. `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (new: 14 phases, bindings, Workflow, contracts table) -> C1 C2 C3 C5 C11 C13
2. `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (both-manifest assertions: phase lists, pins untouched, legacy diff empty, absence checks) -> C1 C2 C3 C4 C5
3. `.claude/workflow/scripts/contracts-verify.ts` + coverage fixtures if needed (v2 rows enforced) -> C5
4. `.claude/workspaces/seo/satellite-network/test/v2-resume.test.ts` (C6 legacy resolve + wrapper dispatch) -> C6
5. `.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts` (real advance-phase, 10/11 sites) -> C7
6. `.claude/workspaces/seo/satellite-network/test/v2-parallel.test.ts` (10-site/12-page, real validator) -> C8
7. `.claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts` (two networks, handoff scoping) -> C17
8. `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` (new: interface + two functions) -> C9
9. `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`PLANNED_DOMAIN_UNAVAILABLE`, planned-name branch, pre-POST recheck, terminal rule, transport lookup use) -> C9 C10-terminal
10. `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (`purchase_approval` for 0.4.0) + satellite-ledger.ts type -> C9
11. `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` + SKILL.md (caps args, approval write, `PURCHASE_CAPS_MISSING`, G7 no-POST path) -> C9 C14
12. `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md` (renderer vs legacy contract branches) -> C9
13. `.claude/skills/dev-cf-domain-purchase/test/` (registrar-fixture cases: exact-name, unavailable/premium/over-cap, missing/stale approval, existing adopt, 0.3.0 matrix intact) -> C9
14. `.claude/skills/_shared/libraries/cf-transport/transport.ts` (new lookup) + index.ts re-export; wire `requestCloudflareWorkersApi`, liveness deps, purchase registrar calls -> C14 C15
15. `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (stub + preload + readers; chmod 0755 stub) -> C14 C15 C16
16. `.claude/workspaces/seo/satellite-network/lib/site-state.ts` (`live -> deploying` edge) -> C14
17. `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` (0.4.0 live+open-cycle accept, prior-state-aware failure reset) + post-deploy/index.ts (pending-aware `recordDeployFailure`, finishing steps) -> C14 C15 C16
18. `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (extract `runSingleSiteDeploy`, DeployPending write, reconcile, hash-identical shortcut, `SNAPSHOT_SOURCE_CHANGED`, `NETWORK_INCOMPLETE`) -> C10 C12 C14 C15 C16
19. `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` (new CLI: loop, skip rules, STATUS import, terminal rule) + SKILL.md `satellite-network` variant -> C10 C11
20. `.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts` + `test/redeploy-reconcile.test.ts` (C10/C14/C15/C16 cases on offline seam) -> C10 C12 C14 C15 C16
21. `.claude/workspaces/seo/satellite-network/runbook.md` (new-route section, stay-on-legacy rule, gate approval wording) -> C13
22. Fixture run to gate (needs fixture-network + producer leaves merged; else scratch 10-site fixture, record which) -> C18

## Docs affected

- Agent: `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — new v2 manifest with phases, Workflow, contracts.
- Agent: `.claude/skills/dev-cf-pages-deploy/SKILL.md` — adds `deploy_mode: satellite-network` variant inputs.
- Agent: `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md` — renderer vs legacy purchase branches.
- Agent: `.claude/skills/admin-satellite-approve/SKILL.md` — caps args + gate-recorded purchase approval.
- Human: `.claude/workspaces/seo/satellite-network/runbook.md` — new-route runbook section and stay-on-legacy rule.
- No other agent or human doc is affected.

## Verification

- `bun run hooks:typecheck`, `bun run hooks:verify`, `framework:verify:core` (C18).
- `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` and `bun run contracts:verify` (C5).
- `./`-prefixed `bun test` on each touched/new test file (C6-C10, C12, C14-C17).
- `git diff <base> -- .claude/workspaces/seo/blueprints/satellite-network.md` empty; no model/effort diffs in named skills (C1, C4).
- Fixture dispatch of every v2 phase to the gate leaves an artifact log path in the implementation report (standing design: end-to-end evidence).

## Open limitation

First-publication reconcile with no recorded version id halts `DEPLOY_RECONCILE_UNRESOLVED` for operator triage; nothing remote identifies the publisher, so automation cannot safely finish it.

## Ordering dependency

Final C18 fixture run needs fixture-network's fixture plus research-pools, content-batch, satellite-review, phase-advance merged. Everything else implements standalone; run step 22 last.

## Implementation notes (2026-09-28, check.fix round 1)

Review-driven refinements; no locked decision changed.

- D4 refined (review A-F1): the gate writes `purchase_approval` whenever any affected non-deferred site lacks a ready domain, not only when a `new` site does — otherwise an existing-only surface deadlocks (`PURCHASE_APPROVAL_MISSING` before adoption). Caps stay required only when a pending site is `new`-mode (adoption is free); the record covers all needing sites in both cases.
- D4 refined (review B-F1): caps are validated at the gate CLI — both flags together, finite numbers > 0 — else `PURCHASE_CAPS_MISSING`. The writer must guarantee the schema it writes (`exclusiveMinimum: 0`); unvalidated `Number()` records NaN/null.
- Terminal rule clarified (review B-F2): reconcile and snapshot-republish halts in run-network are captured per site into failed outcomes like site-loop halts, preserving the specific code in the reason; the run still ends `NETWORK_INCOMPLETE`. Non-affected pending holders that halt also force `NETWORK_INCOMPLETE`.
- D7 refined (review B-F3): a deploy log with `liveness_check.skipped` does not count as recorded, so a rerun without the skip flag performs liveness.
- D7 applied (review B-N2): `recordReconcileHalt` ledger entries record `DEPLOY_PENDING_RECONCILIATION`, matching `recordDeployFailure`; the specific halt code stays in `deploy_error.json`. Verified readers first: the only phase-log error check, `existingSkippedDeployLog` looking for `LIVENESS_SKIPPED`, sees only the pending-null legacy path (`recordDeployFailure` keeps the code there), and STATUS's display-only failure lookup is unaffected.
- C13 wording (review A-F2): pre-gate STATUS shows planned names + assigned accounts; caps are approved with the gate via flags and printed by the approval, not shown in STATUS. Design already said this; the runbook overstated it.
