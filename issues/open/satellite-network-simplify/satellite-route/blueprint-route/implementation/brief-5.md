# Brief 5: network deploy route + redeploy/reconcile

## 1. Goal

Implement `deploy_mode: satellite-network`, redeploy, reconciliation, and snapshots (plan D2, D6, D7). Covers plan steps 16-20 and criteria C10, C12, C14, C15, C16.

## 2. Numbered acceptance criteria

1. `scripts/run-network.ts <handoff>` deploys each domain-ready site in `affectedSites` config order via the existing per-site code (extracted `runSingleSiteDeploy` shared with `run-per-site.ts`), checks liveness, appends one ledger entry per site via `updateNetworkLedger`, renders final STATUS by importing `runPerNetwork`; SKILL.md gains the `satellite-network` variant (`network_config_path`, `ledger_path`, `network_root`); `deploy_mode: satellite` + per-site inputs unchanged (C11).
2. Purchase-halted/unready sites are skipped, listed, never deployed; site-k failure appends a `failed` entry naming it, exits non-zero, reports no completion; rerun skips sites whose ledger shows a completed deploy of the current dist hash; any site left halted/unready/undeployed exits `NETWORK_INCOMPLETE` naming each with its reason and leaves the phase pending.
3. Post-gate ledger domain change for one site refuses that site's deploy with `STALE_BUILD_DETECTED` naming `site_url`.
4. Redeploy on the C14 fixture (site-1 live + open cycle, site-2 live, site-3 handed_off, offline seam, zero unmatched calls): only site-1 deploys `live -> deploying -> live` via versions upload/deploy with new log/snapshot/`deployed` entry; peers byte-unchanged; preflight failure returns site-1 to `live`; hash-identical update = snapshot + close, no wrangler call; interrupted first build resumes unfinished sites only.
5. Reconciliation (C15): kill after `versions deploy` completes receipt on rerun with no second upload/deploy (same tagged version + history before/after); kill between upload and deploy returns to `prior_state` and deploys once; unrelated active version halts `DEPLOY_RECONCILE_UNRELATED_VERSION`; 503 liveness leaves pending, 200 rerun completes; changed dist halts `DEPLOY_RECONCILE_DIST_CHANGED`; unrecorded-id first publication (and foreign first deployment after `started_at`) halts `DEPLOY_RECONCILE_UNRESOLVED` while recorded-id reconciles and no-deployment pending publishes normally; post-step crashes (live transition, snapshot, cycle close, pre-pending-removal) each rerun to one log/transition/snapshot/`deployed` entry with no pending file and no second deploy (post-close crash finishes despite leaving `affectedSites`).
6. Snapshots (C16): first deploy publishes per site closing nothing; update publishes second revision + closes; crash-between closes with no second deploy; edited source + missing snapshot halts `SNAPSHOT_SOURCE_CHANGED` naming the input.
7. `bun test` on `network-deploy.test.ts` + `redeploy-reconcile.test.ts` green on the offline seam from brief-4.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` + `run-per-site.ts` (extract per-site runner; one-implementation invariant)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` (add 0.4.0 live+open-cycle accept) and `post-deploy/index.ts` (`recordDeployFailure`, ledger transitions)
- `.claude/workspaces/seo/satellite-network/lib/site-state.ts` (add `live -> deploying`)
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (brief-4 output; import paths + env/flags from its report)
- Design.md "Redeploy and reconciliation" + `DeployPending` shape (authoritative command spellings and step order)
- `.claude/skills/cast-satellite-status-report/scripts/run-per-network.ts` (`runPerNetwork` import)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit `lib/site-state.ts`: add `deploying` to `live` edges.
- Edit preflight: for 0.4.0 ledgers accept `live` with an open cycle entry; failure before pending write returns prior state (extend `recordDeployFailure` to reset to `prior_state`, not always `domain_ready`).
- Edit `deploy-core.ts`: extract `runSingleSiteDeploy(handoff)` (run-per-site.ts calls it, behavior unchanged); add `DeployPending { attempt_id, prior_state, previous_version_id, attempted_dist_tree_hash, attempted_build_record_hash, worker_name, started_at, uploaded_version_id }` at `09-deploy/deploy_pending.json` written before any activating call; reconcile pass before the loop (config order, every holder incl. outside `affectedSites`); finishing steps in design order, each check-before-write keyed by `attempt_id`; hash-identical shortcut (snapshot + close only); `SNAPSHOT_SOURCE_CHANGED` guard; `NETWORK_INCOMPLETE` aggregation.
- Cycle/snapshot calls: `publishSnapshot`, `openCycleSite`/`closeCycleSite`, `affectedSites` from plan-script (merged; resolve live import paths, do not reimplement).
- New `scripts/run-network.ts` + SKILL.md variant inputs.
- New `test/network-deploy.test.ts`, `test/redeploy-reconcile.test.ts` on the offline seam (`BUN_OPTIONS=--preload`, stub `bin_dir` first on PATH); assert `readOfflineCalls` shows no unmatched request.
- Halt codes to add: `DEPLOY_RECONCILE_UNRELATED_VERSION`, `DEPLOY_RECONCILE_DIST_CHANGED`, `DEPLOY_RECONCILE_UNRESOLVED`, `DEPLOY_PENDING_RECONCILIATION`, `SNAPSHOT_SOURCE_CHANGED`, `NETWORK_INCOMPLETE`.

## 5. Do-not, reasons and exceptions

- Do not change per-site deploy behavior for `deploy_mode: satellite`: extraction only; existing per-site tests stay green. Exception: none.
- Do not deploy `handed_off` sites or list peers as not-deployed: terminal rule scopes to `affectedSites`. Exception: none.
- Do not reorder finishing steps or skip check-before-write: crash-rerun idempotence depends on both. Exception: none.
- Do not reimplement cycle/snapshot helpers: plan-script owns them; resolve and call. Mismatch with evidence if the live API differs from design. Exception: revised brief from B.
- Restated: per-site behavior frozen (legacy safety), step order + idempotence keys frozen (crash safety); helper API drift returns as mismatch unless B revises the brief.

## 6. Ordered steps

1. Site-state edge + preflight/post-deploy (criteria 3, 4-part): red/green on state + reset paths.
2. `runSingleSiteDeploy` extraction (criterion 1-part): existing per-site tests green, zero behavior change.
3. Pending + reconcile + finishing steps (criteria 4-part, 5): kill-boundary cases red/green one at a time.
4. run-network.ts + variant + terminal rule (criteria 1, 2): loop/skip/failure cases red/green.
5. Snapshots (criterion 6) red/green.
6. Full new test files green + section 7 commands.

Advisory size: about 7 files and under 28 turns; beyond that return mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=4755f583eae9b5b2b8d74a17a23faad9a16b79ab
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts ./.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
