# Merged opening map, review-records

A, 2026-11-12, from slots/map-A.md, map-B.md, map-C.md, map-D.md, HEAD 07d7438ba6. Slot tags cite only lines that slot wrote.

## Verified at HEAD

- #611 red, cause reversed (A,B,C,D): 19 pass / 23 fail. dcf95e7bf8 (2026-10-27, all-kind-design-review U2) removed `assignment` and the `p2` record field on purpose; the test file last changed 68556b1931 (2026-10-22). Failures: about 13 on schema "additional properties" from the stale `p2` base fixture, 8 on `unknown kind "assignment"`, 2 related (B,C,D). No `package.json` script runs the file (A,D). Sibling suites that run pass 148/148 (D).
- #589 true (A,B,C,D). Writer uses `gateRunDir` (run_dir, report_dir, `<deliverable_dir>/_variant-review`, `dirname(log_path)/<id>`). Fixed-path readers: `satellite-review-records.ts` `reviewEnvelopePath` via `parseReviewEnvelope` and `resolve-gate.ts` `envelopeForApproval` (A,B,C,D); `gather-network-state.ts` own join (A,B,D); the design acceptance literal `review_record: "08-review/repairs.json"` (A,B,C,D); `admin-satellite-discard/scripts/discard-update.ts` deletes the fixed path (D). `advance-phase.ts` scans `gateReceiptDirs` (report_dir before run_dir, plus upstream and minted dirs) and binds by `gate_handoff_id` (A,B,C,D). `workflow/scripts/lib/satellite-trial-ledger.ts` `gateRunDirOf` copies the chain a third time (B,D). The subroutine already names `08-review/repairs.json` as the contract and says report_dir "should" be set; nothing fills it (A,B,C,D).
- #610 true, harm limited to readers of the log (A,B,C,D). Stamp `repairs.length` excludes `designRepairs`; stdout already prints `envelope.repairs.length` (C,D). Phase close reads the envelope (`advance-phase.ts` refuses on non-empty repairs), not the stamp (A,B,C,D). One fixture assertion reads the stamp count (`run-fixtures.ts` stamp.repairs === 2) (D; A confirmed).
- #614 true (A,B,C,D). `gatherSite` keeps only entries with the site's own id. Producer fact: `network-plan.ts` logs a `site_id: null` completion for every run, including a targeted rerun of a subset (`affected`), and per-site failures (B; A confirmed). `render-sites.ts` `recordPrepassFailure` logs failures that do not halt a site, and STATUS reading them is intended (D; A confirmed). The ledger sets `halt_reason` only when a site moves to `halted` (`satellite-ledger.ts`) (D; A confirmed). In #614 site-15 was never halted.
- #615 true (A,B,C,D). Account first decided in `init.ts` `runInit` via hosting ledger and config pins (B). `assignedHostingAccounts` / `purchaseApprovalFor` in `purchase-approval.ts` is the one derivation approval, staleness and purchase share; it is order-dependent and throws on an empty pool (A,B,C,D). STATUS after deploy also never shows the account: it reads `deployment_id` and `cf_account_label`, while the deploy log contract writes `_deployment_id` and `cf_hosting_label` (`dev-cf-pages-deploy/scripts/libraries/contracts.ts` `DeployLog`) (D; A confirmed).
- #616 true (A,B,C,D). Read-only `gh api` confirmed one flip on site-14 (pass f4098085f, fail 9d9a19d51, same asset, url `/`, rule 1.0.0) (B,D). Re-judge instruction also in `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` Step 3 (B,D). Prep recaptures every affected site after a repair, so whole-site freshness would not have kept site-14's verdicts (D). `PHOTO_REPAIR_REQUIRED` names only the first failing photo (D).

## Mechanism

Each fact already has an owning record or function, but consumers rebuild it from a second source (handoff outputs, a partial array, a site-filtered log, a deploy log with wrong field names) (A,B,C,D). Photo verdicts have no identity of their own and are re-asked of a variable judge each round (A,B,C,D). The record-shape test runs nowhere, so it rotted silently (A,C,D).

## Agreed at the map (all four slots)

- K-611: keep the P1-only contract; rewrite the stale tests (drop `p2` from the base fixture, delete the removed-`assignment` tests). Restoring `assignment` rejected (A,B,C,D).
- K-610: stamp count from the envelope object (A,B,C,D). Keep `result: DONE`; changing it alters what the completion hook sees and breaks the repair loop (B,D).
- K-589 direction: one owner for the envelope path, the writer stops following handoff fallbacks for this gate, every reader imports it; requiring `report_dir` rejected (A,B,C,D). Open: how the phase close finds it.
- K-615 direction: STATUS uses the existing approval derivation, never a copy (A,B,C,D). Open: which entry point, and empty-pool behavior.

## Points where slots differ

- Wiring the test file into verify: A,D yes (into an existing script); C adds a kind-parity test; B silent. Wiring adds to what blocks at merge (signpost 4a, N4).
- #614 scope of a `site_id: null` entry: D every site; B only the sites the run covered (producer semantics); C read a current ledger record instead.
- #615 entry point: B,C `assignedHostingAccounts` (C moves it to `_shared`); D `purchaseApprovalFor` so the page shows exactly the stored pairs.
- #616 reuse key: C,D `asset_href` + `url_path` + `rule_version`; A adds page entry and provenance; B adds placement and provenance, preferring built page bytes as context. D rejects the page hash (every rebuild changes it). Model id: C,D leave out; B wants a policy epoch. Enforcement: C carry plus verify equality check; D script-side carry; B carry through prep, worker and writer.
- Leaf split: B five leaves; C five; D four (status combined); A four.
- Dependencies: C puts photo after records-tests; D puts photo after envelope (shared file). Both are file overlap, not a runtime need (A,B).

## Practitioner sources

- LLM judges vary on identical inputs; store the verdict rather than re-ask (C: Zheng et al. arXiv 2306.05685, arXiv 2406.07791; D: preprints read via search summaries only). Repeatable is not correct: a carried wrong pass stays wrong; keep a deliberate re-judge path (B: Anthropic "Demystifying evals for AI agents", 2026-01-09; D).
- Views derived from a record must be rebuilt from it, never stored as a second truth (B: Microsoft materialized-view pattern; D).
