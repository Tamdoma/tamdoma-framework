# Final-shape check, fork review-facts, slot D

Checked against HEAD 07d7438ba6 on 2026-11-12. Paths are under `.claude/`. Lines refer to review-facts-final-shape.md. Everything not listed passed.

## Wrong against live code

- C1, line 21, "Other null-completion writers (`render-sites.ts`) stay; their completions mean the whole network passed." False for `render-sites.ts`. It builds over `siteIds ?? affectedSites(ledger, config)` (`dev-render-satellite/scripts/render-sites.ts:606`) and logs `network-build` with `site_id` null. A subset build therefore clears an excluded site's earlier `network-build` failure, the same case the shape fixes for `network-plan` only. Either give `network-build` the same per-site completions, or state the accepted cost for it as line 22 does for legacy ledgers. `audit-core.ts` has no `affectedSites` use, so the sentence holds there. `init.ts` I did not check.

## Leaves an implementer to guess

- C2, line 21, empty `affected`. One completion per site in `affected` means zero completions when the set is empty, and `isPlanRecorded` (`_shared/scripts/site-draws.ts:160-163`) then reads "not recorded". State whether an empty set can reach the append at `network-plan.ts:753-765`, and what is logged if it can.
- C3, line 21, tests that pin today's shape. `arch-plan-satellite-network/test/network-plan.test.ts:628` asserts one completed entry with `site_id === null`, and :3557-3626 count completed entries. The comment at `network-plan.ts:750` says the completed entry "stays last". Name these as changing with the producer, per signpost 3a.
- C4, line 10, missing `inputs.network_id` on a handoff whose phase matches. Say what `gateReceiptDirs` does: add no candidate and let the close refuse, or fail. I would add none. The fixed path is then never found, and the refusal at `advance-phase.ts:588` names the tried paths.
- C5, lines 7 and 10, where the path function lives. `gate-repairs.ts` imports only `repo-paths` and `handoff-route` today. Importing `reviewEnvelopePath` from `satellite-review-records.ts` pulls ajv, two JSON schemas, `site-design` and `tree-hash` into every `advance-phase` and `batch-lane` run. `workspaces/seo/satellite-network/lib/network-paths.ts` already holds `networkArtifactRoot` and imports only `node:path` and `hooks/infrastructure/paths`. Put the function there and let the records library import it. A shared script importing from `workspaces/seo` has precedent (`_shared/scripts/site-draws.ts`).
- C6, line 9, the callers to change are known and can be listed now instead of left open: the subroutine command (`rendered-review-verify.md:39`), four workflow scripts (`run-satellite-live-replay.ts:127`, `run-satellite-update-replay.ts:166`, `run-satellite-cadence-capture.ts:110`, `record-homepage-chain.ts:82`), `test/all-kind-review.test.ts:263`, and two fixture-network files that import or spawn it (`workspaces/seo/satellite-network/test/run-fixture-network.ts:1106`, `.../phases/rendered-pairs-test.ts:439`). The replay scripts hand-build gate handoffs with `report_dir`, so each also needs `inputs.network_id`.
- C7, line 30, the two halt classes are real and distinct: `DomainPurchaseHalt` (purchase library) and `DeployHalt` (`dev-cf-pages-deploy/scripts/libraries/halt-codes.ts:44`). The four pick codes are thrown inside `assignedHostingAccounts` through `pickHostingAccount`, so one catch around the one call sees both. The shape is right. Add that `DeployHalt` is matched by its code list, since the class also carries unrelated deploy codes that must propagate.

## Internally consistent, confirmed

- Line 8, removal at run start: the gate script never reads an earlier envelope (its only `repairs.json` uses are the write at :1126-1130 and the literal at :1159), and review prep does not read it either. Removal breaks nothing in those two.
- Line 19: a null `failed` entry is not "covering", so it neither marks nor clears a site. Consistent with today's filter.
- Line 29: `dev-cf-pages-deploy/data/deploy-log.schema.json` exists, and `DeployLog` (`contracts.ts:226`) has `cf_hosting_label`, `cf_account_id` and `_deployment_id`.
- Line 30: the per-site catch at `gather-network-state.ts:142-143` handles only the three artifact error classes and rethrows the rest, as the shape says.

## Standing dissent

- Q4: wiring belongs in the leaf (already recorded). No new dissent.
