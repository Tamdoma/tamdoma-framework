# Brief: blueprint-route

## What
New satellite networks run the 8-step shape as a new manifest, `satellite-network-v2.md`: init, research, plan, content, build, human gate, domain, deploy. Content is the batch lane's prep, writing, finalize and verify. Build is render with its audit, then rendered review and its gate. Scripts do every deterministic phase. Model sessions do research, prose and rendered review.

The current `satellite-network.md` stays byte-identical, and its wrapper, phase-input map and per-site CLIs stay, so running networks resume on the phase list they started with.

(F) This leaf owns no producer code. It wires the phases the other leaves ship, and owns two route changes outside them:
- (F) **Deploy:** one network deploy route in dev-cf-pages-deploy that deploys every site in sequence and renders the final STATUS by import.
- (F) **Domain (Q33):** for new-contract networks, purchase buys exactly the planned name or halts for that site.

These leave the new route: the two old impeccable audit phases, dev-anonymize-dom, dev-build-astro, the per-site arch-discover-page-schema phase and the `admin-bootstrap-operator-ds` pre-invoke.

## Why
- Today: 19 phases and about 14N+5 forked Skill calls, about 145 at N=10 (satellite-network.md:9-88). Both impeccable audits review a yaml and SVG placeholders (:32-34, 47-49, contracts :135-136, 139-140, 150-152). The status report needs an operator design system pre-invoked (satellite-network/runbook.md:14, :121).
- The content phase is not parallelizable (satellite-network.md:50-52).
- State resolves a blueprint by name and phase index. A changed phase list raises only a version warning (validate-phase-sequence.ts:598-607), so rewriting satellite-network.md in place would move every running network onto the wrong phase.
- The legacy route still loads `phase-input-map.json` through the wrapper (satellite-network/scripts/orchestrator-wrapper.ts:85-93).
- A parallelizable spawn without `work.items` gets only a notice (validate-parallel-execution.ts:530-535), so a phase flag alone proves no orchestration.
- (F) Per-site deploy forks need per-site inputs a batch create handoff cannot carry (make-batch-handoffs.sh:134-141 against dev-cf-pages-deploy SKILL.md:15-37). A sequential network script removes that need.
- (F) Purchase generates candidates for operator choice after the human gate (dev-cf-domain-purchase `generateSlugCandidates`, libraries/domain-purchase-core.ts:561), while the build embeds `site_url` from the planned name. A different bought name would need a rebuild after the gate.

## Done-criteria
1. `.claude/workspaces/seo/blueprints/satellite-network-v2.md` exists with the phase list in design.md and `version: "2.0.0"`. `git diff <base> -- .claude/workspaces/seo/blueprints/satellite-network.md` is empty.
2. The new manifest names no `default` or `rendered-variants` use of `test-audit-design-impeccable` and neither old impeccable phase. That skill appears only as the parent of the review batch worker. The manifest names none of `dev-anonymize-dom`, `dev-build-astro` and `arch-discover-page-schema`. Its runbook section has no `admin-bootstrap-operator-ds` pre-invoke.
3. Every phase row names its skill, route, flags and close branch as in design.md. (F) No phase follows the human gate except domain purchase and network deploy.
4. Every phase's skill keeps its approved model and effort pins. No pin changes in this leaf.
5. The Phase Contracts table covers every cross-phase handoff of the new manifest. Each blocking row's `enforced_by` names a script or test that runs. `test-satellite-network-blueprint.ts` and `contracts-verify` pass for both manifests.
6. A resume test loads a state with `blueprint: satellite-network`, `blueprint_version: 1.0.0` and an index past content, and the phase-sequence validator resolves the same phase name as at the base commit. A second test dispatches one legacy per-site phase through `orchestrator-wrapper.ts` and its phase-input map, and resumes it.
7. (F) Close order, tested at dispatch level with the real `advance-phase`: `content-writing` closes on `--manifest` once every unit's page exists, then `content-finalize` runs, then `content-verify` closes on `--gate-handoff` with `repairs: []`. The same test covers `network-rendered-review` then `network-review-verify`, with 10 sites (one batch) and 11 sites (two batches).
8. A 10-site, 12-page fixture dispatch of every new-route phase raises no `parallel-required` block (validate-parallel-execution.ts:542-547), and no state `parallel_execution` block is added by hand.
9. (F) Q33: for a 0.4.0 ledger, the purchase candidate list for a `new` site is exactly its planned `domain.name`. An unavailable, premium or over-cap planned name halts `PLANNED_DOMAIN_UNAVAILABLE` for that site, writes no purchase, and the other sites continue. An `existing` site adopts only its planned name. (B) On a 0.4.0 ledger the human gate is the only approval: approval records the purchase approval in design.md (planned names, assigned accounts, network and per-account caps), and purchase presents no matrix and asks for no selection. Purchase halts before any POST on a missing approval (`PURCHASE_APPROVAL_MISSING`) or a stale one (`PURCHASE_APPROVAL_STALE`, recorded name or account differs), and rechecks availability, price and caps before each POST. A price above the approved caps halts that site with `PLANNED_DOMAIN_UNAVAILABLE`. A 0.3.0 ledger keeps today's candidate generation and approval matrix. Tests cover each case with the existing registrar fetch fixtures, (B) including a recorded approval that purchases, a missing approval, a stale approval and an over-cap price.
10. (F) Deploy: `deploy_mode: satellite-network` runs `scripts/run-network.ts` (design.md). It deploys each site whose domain is ready, in config order, through the existing per-site deploy code, checks liveness, and appends one ledger entry per site through `updateNetworkLedger` (plan-script design.md, "Ledger header and update primitive"). A site halted at purchase is not deployed and is listed in STATUS. A deploy failure on site k appends a `failed` entry naming it, exits non-zero and reports no completion. A rerun does not redeploy a site whose ledger shows a completed deploy of its current dist hash. (B) Purchase and deploy follow the terminal rule in design.md: any site left halted, unready or undeployed gives `NETWORK_INCOMPLETE` naming it, a non-zero exit and a pending phase. Test: one purchase-halted site and one deployed site give no purchase or deploy completion, and a rerun after the halt clears completes both without redeploying the deployed site. The run renders the final STATUS by importing `runPerNetwork`. Tests use the existing deploy test helpers.
11. (F) `site-phase-handoffs.ts` and any per-site deploy inventory are absent from the new route. `deploy_mode: satellite` and its per-site inputs stay for legacy networks.
12. (F) No rebuild after the gate: a dispatch test changes one site's ledger domain name after the gate, and network deploy refuses that site with `STALE_BUILD_DETECTED` naming `site_url` (satellite-build criterion 19).
13. The runbook documents the new route for new networks, states that running networks stay on `satellite-network`, and (F) states that the planned domain names shown in the pre-gate STATUS are approved with the gate (B: with the assigned accounts and the spend caps passed to approval). The Workflow block of the new manifest matches its phase list.
14. (G1, G9, D1) Redeploy on the fixture with site-1 and site-2 `live`, site-3 `handed_off` and an open cycle for site-1. The tests install the offline seam, since dry-run skips the ledger transitions (post-deploy/index.ts:167, :216), and assert that `readOfflineCalls` shows no unmatched request. An existing-mode domain adopts through the world's zones.
    - Deploy runs only site-1. It goes `live -> deploying -> live` through `versions upload` and `versions deploy`, and writes the new deploy log, snapshot and a `deployed` cycle entry. site-2 and site-3 ledger entries and artifact trees are unchanged.
    - A preflight failure returns site-1 to `live`.
    - An update whose dist equals the baseline makes no wrangler call, publishes the snapshot and closes the entry.
    - Purchase completes with no POST.
    - Approve without caps succeeds, and with a not-ready `new` affected domain and no caps it halts `PURCHASE_CAPS_MISSING`.
    - A fresh two-site network whose first deploy published site-1 and failed site-2 resumes the deploy phase. site-1 is skipped with no wrangler call and site-2 deploys.
15. (D5) Reconciliation on the offline seam:
    - `kill_parent_after: 'versions deploy'` leaves site-1 `deploying` with `deploy_pending.json` and the old deploy log. The rerun, after `setOfflineControls` clears the kill, finds the tagged version active and completes the receipt with no second upload or deploy. `readOfflineWorkers` shows the same tagged version and deployment history before and after the rerun.
    - A kill after `versions upload` and before `versions deploy` leaves the previous version active. The rerun returns to `live` and deploys once.
    - A world whose Worker has an untagged version active at reconcile halts `DEPLOY_RECONCILE_UNRELATED_VERSION`.
    - A liveness 503 after activation leaves the site pending, and a rerun with 200 completes it.
    - A dist changed between attempt and rerun halts `DEPLOY_RECONCILE_DIST_CHANGED`.
    - A first publication killed after `deploy` and before its version id is recorded halts `DEPLOY_RECONCILE_UNRESOLVED`, and so does a foreign first deployment created after `started_at`. One whose id was recorded reconciles as activated. A pending first publication with no deployment deploys normally.
    - A crash injected after the live transition, after snapshot publication, after cycle closure and just before the pending file is removed each rerun to one deploy log, one transition, one snapshot revision, a `deployed` entry and no pending file, with no second wrangler deploy. After the cycle closure crash, the site is outside `affectedSites` and is still finished.
16. (D6) Snapshots:
    - A fresh network's first deploy publishes a snapshot for every site and closes no cycle entry.
    - An update deploy publishes a second revision and closes the entry.
    - A rerun after a crash between snapshot publication and cycle close closes the entry with no second deploy.
    - A source file edited after deploy, with the snapshot missing, halts `SNAPSHOT_SOURCE_CHANGED`.
17. Bindings: two networks on disk, entry with each `network_id` binding, and every drafted v2 handoff names only the bound network.
18. `bun run hooks:typecheck`, `bun run hooks:verify` and `framework:verify:core` pass. The fixture network runs through the new phase list up to the human gate.

## Needs
None.
