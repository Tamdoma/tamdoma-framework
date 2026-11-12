# Design: status-facts

## Binding decisions, verbatim

From issues/chart/review-records/forks/map-locks.md, Taken:

A's picks, 2026-11-12, under full autopilot; consensus of A, B, C and D at the map. Not operator words.
- Q4: reuse the approval's derivation, never a copy. Which entry point is fork review-facts Q3. Rejected: a STATUS-local allocation (the simulation is order-dependent, so a copy drifts).

From issues/chart/review-records/forks/review-facts.md, Taken (A's pick under autopilot, not operator words):

- Q2 (2a): halted when the ledger row is halted or aborted, or the latest covering entry for some phase failed; producers write per-site completions over the sites they covered; a null completion still covers every site for built ledgers. Reason: fix the producer (4a) and fix built networks forward (6a). Rejected: ledger-only halt (C; drops render-sites pre-pass failures logged for STATUS on purpose), null covers every site with no producer fix (D; a subset rerun clears an excluded site's failure), legacy path inference (B; parses machine-local paths). Accepted cost: in a legacy ledger an excluded site's old failure is hidden.
- Q3 (3a): one extracted function in `purchase-approval.ts` that approval, staleness and STATUS call; deploy fields read through the deploy schema and type; named halts caught by code list around the one call. Reason: STATUS shows exactly the pairs approval records. Rejected: calling `purchaseApprovalFor` (fakes an approval), `assignedHostingAccounts` over another site list (can disagree), moving the resolver to `_shared` (no new behavior).

Binding shape, issues/chart/review-records/slots/review-facts-final-shape.md, checked twice by B, C and D.

Q2 Halt on STATUS (pick 2a):

- [corr: C] STATUS shows a site halted, with next action "Resolve halt reason", when the ledger row's `current_state` is `halted` (or `aborted`), using `halt_reason` as the text; this covers operator rejection (`admin-satellite-reject` `writeHaltReasons`), which writes no phase_log failure.
- Also halted when, for some phase, the latest entry covering the site is `failed`. Covering: an entry with the site's id, or [corr: D] a `site_id: null` `completed` entry, which covers every site. A `site_id: null` `failed` entry still marks no site (unchanged from today).
- Text when both exist: the ledger `halt_reason`, else the failed entry's `error`.
- Producers: `network-plan.ts` appends one `completed` entry per site in `affected` instead of one `site_id: null` completion, and [corr2: B,D] `dev-render-satellite/scripts/render-sites.ts` appends one `completed` `network-build` entry per site in its `targets` (`siteIds ?? affectedSites(...)`) instead of one `site_id: null` completion, so a new targeted run cannot clear an excluded site's failure. [corr2: C] A `network-plan` per-site entry carries the run's `output_hash` and only its own site's `deliverables`. [corr3: C,D] A `network-build` per-site entry carries the run's `input_hash`, `output_hash` and the run's one deliverable (the `reports/<network>-render-sites.md` report path), so every entry of one run carries the same pair; the `failed` branch stays one entry (the halt's site id, else null); the append stays skipped when `devSource` is set. [corr2: D] If the site set is empty no completion is written; Open for the plan: whether an empty set can reach either append. `site-draws.ts` `isPlanRecorded` keeps working (any completed entry). The tests that pin one null completion (`arch-plan-satellite-network/test/network-plan.test.ts` single-null-completion and completed-count cases, and the `network-plan.ts` comment that the completed entry "stays last"; the render-sites equivalents) change with the producers (signpost 3a). Remaining null-completion writers (`init.ts`, `audit-core.ts`) are whole-network runs; Open for the plan: confirm `init.ts` has no subset path.
- Built networks: the null-completion reading fixes #614's network and other built ledgers without a rerun (signpost 6a). Accepted cost: in a legacy ledger, a site that failed network-plan or network-build and was left out of a later subset run shows no failure; its `current_state` still shows it has not progressed.
- [corr2: C] A `site_id: null` `failed` entry (render-sites pre-pass error with no site) still shows on no site, unchanged from today; surfacing network-wide failures on the page is recorded under Off route, not built here.
- The per-site card shows the halt text next to the action [D, unasked: the card shows only the action today]. Open for the plan: whether that is one line in `render-per-site-card.ts`.

Q3 Account on STATUS (pick 3a):

- `purchase-approval.ts` gains one exported function that builds the planned purchase sites with their assigned pool entries (site id, domain name, mode, `cf_hosting_label`, `account_id`) from `sitesNeedingPurchase` and `assignedHostingAccounts` in their current order. [corr: D] `purchaseApprovalFor` and `checkPurchaseApproval` both call it; STATUS calls it once per network.
- STATUS shows planned domain, label and account id per purchase-set site. Sites outside it show the ledger's `cf_hosting_label`, else the `per_site_overrides` label, else "no purchase planned"; never a simulated pick.
- Deployed sites: STATUS reads `cf_hosting_label`, `cf_account_id`, `_deployment_id` and `live_url` from `09-deploy/deploy_log.json`. [corr: B] It validates that file with the deploy step's own runtime schema (`dev-cf-pages-deploy/data/deploy-log.schema.json`) and its `DeployLog` type, keeping the existing malformed-artifact partial-render behavior; the gatherer's local deploy type and schema go.
- [corr: B,D] Errors: the gatherer catches `DomainPurchaseHalt` with code `PURCHASE_ACCOUNT_UNASSIGNED` and `DeployHalt` with the `pick-hosting-account` codes (`EMPTY_HOSTING_POOL`, `INVALID_HOSTING_LABEL`, `POOL_ACCOUNT_DRIFT`, `STICKY_REQUIRES_LABEL`) around the one network-wide call, and renders the code and message in each purchase-set site's account cell and the warnings list; [corr2: D] `DeployHalt` is matched by that code list only, since the class also carries unrelated deploy codes, and any other error propagates. This is an explicit boundary, not the existing per-site partial-render catch, which today rethrows these types.
- domain-lane carry: status-facts owns the extraction; domain-lane keeps approval and STATUS on that function. No ordering between the charts (file overlap only).

Signposts that bind here (issues/chart/review-records/forks/signposts.md, A's picks): 3a replace duplicates with one part (the gatherer's local deploy type and schema go); 4a fix producers, and every change to what blocks is the operator's; 6a fix forward (built ledgers are read correctly through the null-completion rule, no migration).

Excluded here, owned elsewhere: map-locks Q1 to Q3 and review-facts Q1 and Q4 belong to `records-tests` and `envelope-one-path`. `envelope-one-path` changes the envelope read in `gather-network-state.ts` to import `reviewEnvelopePath`; whichever lands second rebases onto the other. The eight other inline `phase_log` readers keep their own rules (chart Off route). Surfacing network-wide `site_id: null` failures on the page is Off route. issues/chart/domain-lane carries the note that this leaf owns the extraction in `purchase-approval.ts`.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: criteria 1, 2, 4 and 5 are bug reproductions shown red first on the existing STATUS fixture harness (`cast-satellite-status-report/test/run-fixtures.ts`): a ledger with a fixed network-plan failure and a null completion, a rejected site, a pre-purchase network, and a deploy log with the real field names. Criterion 3 changes the producers, so the tests that pin one null completion (`arch-plan-satellite-network/test/network-plan.test.ts`, `dev-render-satellite/test/run-render-sites.test.ts`) change with them as false expectations, each with its reason. Criterion 4 compares STATUS with `purchaseApprovalFor` on the same fixture ledger and config, never with a hand-copied list of pairs. Criterion 6 needs one case per behavior: an empty pool renders codes, and one unlisted error still fails. Criterion 7 is guarded by the existing frozen 0.5.0 status fixture. (A,D) No model or outside call is involved and no machinery is added.

## Leaf architecture

Owned surfaces:
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`: `gatherSite` halt selection (covering entries, ledger `halt_reason`), the account and planned-domain fields, the deploy read through `dev-cf-pages-deploy/data/deploy-log.schema.json` and the `DeployLog` type, the explicit catch around the one network-wide account call. Its local `DeployArtifact` type and `deploySchema` go.
- `.claude/skills/cast-satellite-status-report/scripts/render-per-site-card.ts` (halt text) and `render-site-table.ts` (domain, halt and account columns), plus the warnings list. (B,C,D)
- `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts` `SiteState` and `data/network-state.schema.json` `sites.items` (`additionalProperties: false`, checked by `validateState`): the new planned-domain, label and account-id fields, and `fallbackSite`'s required fields. (B,C,D) Open for the plan: whether a new `SiteState` field bumps `stateModelVersion` (`'1.0.0'`), which the `STATE_MODEL_VERSION_DRIFT` status fixture checks. (D)
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`: its deploy logs write `cf_account_label` and `deployment_id`; they change to the deploy schema's real shape. (D)
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts`: one exported function returning the planned purchase sites with site id, domain name, mode, `cf_hosting_label` and `account_id`, built from `sitesNeedingPurchase` and `assignedHostingAccounts` in their current order; `purchaseApprovalFor` and `checkPurchaseApproval` call it. Open for the plan: its name. Typing: STATUS keeps its own config and ledger reads and never adds the strict `assertValidSatelliteConfig` (charting proof B4: it rejects the frozen 0.5.0 config, a live network's shape); the extracted function's parameters are typed to the fields it reads (`Pick` of `NetworkLedger` and `SatelliteNetworkConfig`) and the gatherer's local `Ledger` / `NetworkConfig` types gain exactly those fields. Open for the plan: whether `sitesNeedingPurchase` and `assignedHostingAccounts` already read only fields an old config carries, so a live 0.5.0 network yields an empty purchase set without a pick halt. (A,C,D)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`appendPlanEntries`, `entryFor`; each per-site entry's deliverables come from that site's `stagedBySite` entry, never from splitting the flat list by path (D)) and `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (the `network-build` completion append): per-site completions.
- Tests that pin one null completion in those two skills, changed with the producers.

Consumers of the changed state:
- `nextAction` in `gather-network-state.ts` already returns "Resolve halt reason" for a `halted` or `aborted` row or a non-null halt; the new part is the text source (`halt_reason`) and the covering-entry selection.
- `site-draws.ts` `isPlanRecorded` accepts any `completed` network-plan entry: still true with per-site entries.
- `satellite-ledger.ts` `writeHaltReasons` (called by `admin-satellite-reject/scripts/resolve-gate.ts`) sets `current_state` and `halt_reason` together: read, not changed.
- `checkPurchaseApproval` compares the stored approval with a fresh derivation: it now calls the extracted function, so its comparison and STATUS use the same pairs.
- `resolve-gate.ts` records `purchaseApprovalFor`'s result: unchanged output.
- `init.ts` and `audit-core.ts` keep writing `site_id: null` completions as whole-network runs. Open for the plan: confirm `init.ts` has no subset path.
- Open for the plan: whether an empty site set can reach either producer append (if so, no completion is written).
- Open for the plan: whether the card's halt text is one line in `render-per-site-card.ts`.
- Open for the plan: what the deploy summary shows when `_deployment_id` is null (a dry-run deploy).

Exclusions: no new ledger field, no timestamp comparison, no simulated pick for sites outside the purchase set, no move of the resolver to `_shared`, no change to the other phase_log readers, no `package.json` change.

Held disagreement: C and D asked that each leaf carry only its own reports in `sources`. Kept as drafted: shapes.md gives a report one completion owner (here the issue `review-records`) and puts its identity on every leaf beneath that owner, so each report closes when the issue completes. (A)
