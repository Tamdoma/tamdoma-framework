# Fork notes, chart review-records, fork review-facts, slot D

Blind notes, my own position. Read 2026-11-12 at HEAD 07d7438ba6. Evidence tier T1 = code I read or ran at HEAD. Paths are under `.claude/` unless they start with `package.json`. `GR` = `skills/_shared/scripts/gate-repairs.ts`, `ADV` = `workflow/scripts/advance-phase.ts`, `VRR` = `skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `GATHER` = `skills/cast-satellite-status-report/scripts/gather-network-state.ts`, `PA` = `skills/dev-cf-domain-purchase/libraries/purchase-approval.ts`.

## Q1. Envelope home and the phase-close find

Pick: the gate names its envelope in the log stamp it already writes, and `gateReceiptDirs` tries that directory first.
- Change 1, VRR: write the envelope at the exported `reviewEnvelopePath(networkRoot)`. Add `envelope: <repo-relative path>` to the stamp object (VRR:1203-1209), next to `gate_handoff_id`.
- Change 2, GR `gateReceiptDirs`: before the `report_dir` push, read the stamp line of the log at `handoff.outputs.log_path`. If it parses and carries `envelope`, push `dirname(envelope)`. The rest of the list stays for gates that name nothing.
- Change 3, readers: GATHER:182 and `admin-satellite-discard/scripts/discard-update.ts:133` import `reviewEnvelopePath`. The acceptance literal at VRR:1159 becomes `path.relative(networkRoot, reviewEnvelopePath(networkRoot))`. `satellite-trial-ledger.ts` `gateRunDirOf` is deleted and calls the GR function with a root argument (it resolves inside a consumer checkout, so GR needs the root as a parameter).
- Reason: the find then needs nothing from the handoff except `log_path`, which every handoff must have. The envelope stays the one record. The stamp is a pointer, not a second copy of the fact.
- Cost: one stamp field, one small stamp reader in GR, one root parameter. `gateRunDir` loses a caller.

Proof for a blueprint-shaped handoff with no `report_dir` or `run_dir`:
- Shape: `getRequiredOutputKeys` (`hooks/validation/validate-handoff-schema.ts:1128-1138`) requires `outputs.log_path` always and `outputs.deliverable_dir` unless the skill's output type is `log`. So the shape is `{log_path, deliverable_dir: D}` with D chosen by the orchestrator.
- Today, `gateReceiptDirs` (GR:198-248) yields, in order: upstream `<variants_dir or deliverable_dir>/_variant-review` when `inputs.phase_handoff_path` exists, `D/_variant-review`, minted `D/<phase>-*`, `D`, `dirname(log_path)/<id>`. `<network_root>/08-review` is in that list only when D equals it. ADV has no network id (no `network_id` or `networkArtifactRoot` in the file), so it cannot build the path itself. A fixed-path writer alone therefore fails the close for any other D with "no repairs.json bound" (ADV:588).
- With the change: VRR writes the log on every success (VRR:1188-1209, the only exit that writes an envelope). ADV:571 calls `gateReceiptDirs(latest.handoff, phaseOutputs)`. The first candidate is the stamp's directory. ADV:572-579 finds `repairs.json` there, `parseRepairsEnvelope` reads it, and `envelope.gate_handoff_id === latest.handoff.id` binds it. On a HALT there is no log and no envelope, and the close refuses as today.

Rejected:
- Rely on `D` being `08-review`. It worked in #589's network by luck of the value (the envelope landed in `08-review/_variant-review`, so D was `08-review`). It is agreement by configuration, which the Q3 lock rejects.
- The handoff resolver fills `report_dir` (dispatch-contract). Same rejection, and it ties two charts.
- Give ADV the network id, or put a satellite path into GR. Domain knowledge in generic close code.
- A second envelope copy at `dirname(log_path)/<id>`. Two records.
- An extra `advance-phase` argument with the path. The orchestrator would have to know it.

Evidence (all T1, 2026-11-12): GR:198-266, ADV:535-617, VRR:128-150 (handoff needs only `id`), VRR:1127, 1188-1209, validate-handoff-schema.ts:1128-1143, `satellite-trial-ledger.ts:58-65`, `rendered-review-verify.md` frontmatter (inputs `network_id`, `gate_handoff_path`).

Pitfalls:
- An older envelope at the fixed path from an earlier round while the latest run halted. ADV is safe (id binding). `resolve-gate.ts:62-71` reads the fixed path with no id binding. Removed by a fixture: halted rerun after an accepted round, then approve. I did not check whether VRR deletes the envelope on HALT (the subroutine says "absent on any HALT").
- A stale `08-review/_variant-review/repairs.json` in consumer repos from before the fix. The id binding skips it. The stamp candidate comes first anyway.
- Stamp parse failure. Treat as "names nothing" and fall through to the old list, which then refuses. No new catch-all: parse with the existing log-facts reader (`hooks/infrastructure/log-facts.ts`).

Question the fork does not ask: `batch-lane.ts repair` and `gate-repairs.ts run-dir` (orchestrator `parallel.md:195-199`) also locate this gate's `repairs.json` from the handoff. Do they get the same first candidate, or does the repair loop for this gate still look in `gateRunDir`?

## Q2. Halt scope on STATUS

Pick: one helper in `satellite-ledger.ts`, `latestPhaseEntries(ledger, siteId)`, where an entry covers a site when `entry.site_id === siteId` or `entry.site_id === null`, and the latest covering entry per phase wins by array order. STATUS then decides:
- Halted, action "Resolve halt reason": the ledger row says `halted` or `aborted` (the record), or the latest covering entry of some phase is `failed`.
- Halt text: `site.halt_reason` when the row has one, else that failed entry's `error`.
- Otherwise the existing `nextAction` order (GATHER:327-337) is unchanged.
- Reason: the ledger row is the record of a halted site and STATUS never reads its reason today. The phase log stays the source for failures that do not halt a site, which `render-sites.ts:536-541` relies on.
- Cost: one helper, GATHER:223-228 replaced, the local `Ledger` type gains `halt_reason`.

Targeted rerun: `network-plan.ts:634` plans over `affectedSites(ledger, config)`. A subset run logs per-site `network-plan-name-draw` rows, then one `site_id: null` `completed` (`:765`), or one `failed` with the halting site's id or null (`:770-774`). The null completion carries no site list. My rule lets it clear an excluded site's earlier failure of that phase. I accept that: a site left out of the affected set is not being changed by this cycle, so its old plan failure blocks nothing, and if the site is truly stopped the ledger row says `halted` and STATUS shows it from the record.

A `failed` entry with `site_id: null` marks every site. Today it marks none (the filter drops it), so a network-wide pre-pass halt is invisible per site. This is a display change only.

Rejected:
- Ledger row only, drop the log derivation. Loses per-site failures that do not halt, which is function, not redundancy.
- Inline `|| entry.site_id === null` in GATHER. Leaves nine readers with four rules (my map X4) and no shared place.
- Add a `site_ids` scope field to phase-log entries. A schema change on live ledgers (signpost 6a refuses migrating live networks) to cover a case the ledger row already covers.
- Compare `started_at` times. Array order is append order and is what every other reader uses.

Evidence (T1, 2026-11-12): GATHER:223-243, 327-337; `network-plan.ts:634,660,765,770-774`; `satellite-ledger.ts:71,396-407`; `render-sites.ts:534-543`. T2 (Haiku reader, cited lines not all opened): the list of null-site writers (`init.ts:372`, `render-sites.ts:554`, `audit-core.ts:909`).

Pitfalls:
- A null completion from a phase where "network done" does not mean "each site done". Removed by a fixture per null-writing phase (four today).
- The status fixtures type `site_id` as `string` (`test/run-fixtures.ts:48`, T2). The leaf adds the two #614 entries and a subset-rerun case.
- Other readers keep their own rule. Not moved here. The helper is where they go later.

Question the fork does not ask: should the per-site card show the halt text? `render-per-site-card.ts` shows the next action but not `halt_reason` (T2), so the card says "Resolve halt reason" without the reason.

## Q3. Account source on STATUS

Pick: extract the `sites` list of `purchaseApprovalFor` (PA:119-127) into one exported function, `plannedPurchaseSites(ledger, config)`, that also returns the pool entry's `cf_hosting_label`. `purchaseApprovalFor` calls it and adds id, time and caps. STATUS calls the same function.
- Reason: the site set (`sitesNeedingPurchase`) and its order are part of the derivation, because round robin counts earlier picks (PA:88-93, pick-hosting-account/index.ts:55-63). Calling `assignedHostingAccounts` with STATUS's own list or order is a copy of that choice. `purchaseApprovalFor` itself needs a handoff id and stamps a time, so STATUS would pass a dummy.
- The page shows, per site in that list: planned domain, `cf_hosting_label` and `account_id`, the same pair `resolve-gate.ts:205` prints.
- Site that needs no purchase: the row's recorded `cf_hosting_label` when the ledger has one, else "no purchase planned". No simulated pick, since the approval records none.
- Deployed site: read `cf_hosting_label` and `_deployment_id` through the deploy log type in `dev-cf-pages-deploy/scripts/libraries/contracts.ts:235,242`. Delete GATHER's local deploy type and schema (GATHER:43-45,77-79), which is the copy that drifted.
- Empty pool: `assignedHostingAccounts` throws `PURCHASE_ACCOUNT_UNASSIGNED` before its loop, even for zero sites (PA:97-99). STATUS catches that one halt type and shows its code and message in the account column and the warnings list. It does not rethrow, because `runPerNetwork` runs inside the gate (VRR:1186) and a throw there would become a new block (N4).
- Cost: three lines moved in PA, one catch of a named type in GATHER, a new `SiteState` field and column.

Rejected:
- `assignedHostingAccounts` over all ledger sites in ledger order. Different set and order than approval, so pairs can differ.
- Call `purchaseApprovalFor` with a dummy handoff id. Works, reads as a fake approval.
- Read `ledger.purchase_approval`. It does not exist before the gate, which is when the page is needed.
- Let the empty-pool throw fail the page. Turns a report into a gate.

Evidence (T1, 2026-11-12): PA:80-130; pick-hosting-account/index.ts:38-63 (other halts: `EMPTY_HOSTING_POOL`, `INVALID_HOSTING_LABEL`, `POOL_ACCOUNT_DRIFT`, `STICKY_REQUIRES_LABEL`); GATHER:43-45,239; contracts.ts:235,242 (grep); blueprint `satellite-network-v2.md:119`.

Pitfalls:
- The pick halts use a second halt type from `pick-hosting-account`. The leaf names both types in the catch and tests one of each.
- domain-lane may edit PA this session. Removed by ordering: status-facts lands its extraction after domain-lane, or domain-lane carries the three-line extraction.
- After purchases the ledger rows carry labels, so the pick is sticky and the page keeps matching. A fixture with a half-purchased network proves it.

Question the fork does not ask: should STATUS show a mismatch when `ledger.purchase_approval` exists and differs from the current derivation? The purchase lane already checks staleness (PA:142, T2). I would show nothing extra.

## Q4. Test wiring

Pick: add the file's path to the existing `test:audit-satellite-network` command in `package.json`, as its own N4 item. No kind-parity test.
- Reason: #611 was a test nothing ran, not a parser and schema that disagreed. `dcf95e7bf8` changed parser and schema together. `test:audit-satellite-network` is already in `framework:verify:core`, and the repo's style is explicit paths (`test:browser-owner`, `ranked-window.test.ts`).
- If the operator declines the N4 item: the leaf still rewrites the tests and runs the file as its own leaf check. The file can then rot again, and the leaf says so.
- Cost: one path in one script. The suite grows by about 75 ms.

Rejected:
- Kind-parity test. It guards a duplication (hand parser and JSON schema) that did not cause this failure, and it adds a part.
- Neither. The rewritten tests would be unrun again from the day they merge.
- Move the file into the globbed `test/` folder. Same effect on what blocks, and it breaks the colocation the other library tests use.

Evidence (T1, 2026-11-12): `package.json` scripts (the file is in none, `framework:verify:core` includes `test:audit-satellite-network`); `bun test` of the file, 19 pass and 23 fail; `akrogon.yaml` holds only `issues_repo`, so merge checks come from leaf contracts and the verify scripts. Also T1: 11 of 16 `*.test.ts` files directly under `skills/_shared/libraries/` are in no script by basename. I ran six of them (`build-record`, `chrome-copy`, `homepage-design`, `satellite-site-capture`, `static-http`, `tree-hash`): 60 pass, 0 fail. The four `page-measure*` files were not run.

Pitfalls:
- The rewritten file duplicates cases in `test-audit-satellite-network/test/` (148 passing). The leaf drops a case that another run test already covers.
- A red file added to a blocking suite. The leaf wires it only after it is green, in the same change.

Question the fork does not ask: what happens to the other ten unlisted library tests? They pass today and are equally unrun. That is the same failure class as #611 and belongs to one chart, probably not this one.
