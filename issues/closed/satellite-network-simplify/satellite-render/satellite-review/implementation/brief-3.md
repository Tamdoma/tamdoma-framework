# Brief-3: repair script plus review gate

## 1. Goal

Close the loop: site repair re-renders and recaptures, the gate merges findings into the C3 envelope with coverage checks. Plan D10, D11, D12, D13, D14 plus implementation notes (gate id, envelope path). Covers checklist items 7 and 8.

## 2. Numbered acceptance criteria

1. `apply-review-repair.ts <network_id> <site_id>` reads the envelope repair entry for the site, merges every `assignment` finding into one slot map, writes the assignment with `source: 'review'` through the variant-assignment module validated against that assignment renderer version table, calls `renderSites(networkId, [siteId], null)`, then recaptures the site via brief-1 measure path. Failing audit exits non-zero. One site per invocation.
2. `verify-rendered-review.ts <network_id> <gate_handoff_path>` reruns `run-network-comparison.ts` over current dists and blocks on failure, parses every site review, checks current record, dist, and capture hashes, checks pair coverage, merges the envelope, writes `<network_root>/08-review/repairs.json` atomically, then renders pre-gate STATUS via imported `runPerNetwork`. No file on any HALT. `repairs: []` only when every site is fresh and passing.
3. Pair coverage: every pair sharing a page kind per region is covered when a fresh review of either site holds a P2 result for that kind and region whose `compared_with` names the other site at its current capture hash with own capture current. Uncovered pair halts `P2_COVERAGE_MISSING` naming both sites, kind, and region. Peer review not fresh halts `PEER_REVIEW_STALE` naming it.
4. Merge: all `assignment` findings for a site give one repair entry with every finding in `items` and one merged slot map; conflicting module ids for one slot halt `ASSIGNMENT_CONFLICT` naming site and slot. One `module_defect` halts `RENDERED_MODULE_DEFECT` naming the module. One `page_content` finding blocks with no file. Stale review with no repair writes no file naming the site. Unknown kind in a review is rejected with no envelope.
5. Cycle: three-site fixture with open cycle for site-1 reviews only site-1 in prep (peers bytes unchanged), site-1 P2 names both peers with capture hashes, `p2_coverage` lists every pair, peer capture change halts stale, `compared_with` omitting site-3 halts coverage missing, no-cycle network reviews every site.
6. Dispatch: one seeded P2 fail flows gate to `batch-lane.ts repair` to worker to re-render, audit, re-review, then next gate writes `repairs: []` with peers reviews byte-identical. Envelope passthrough: `repair` and `advance-phase --from network-review-verify --gate-handoff` keep `review_results` plus `p2_coverage` byte-identical on failed and accepted-empty envelopes and reject malformed C3 and malformed domain keys.

## 3. Read-first list

- Plan D10-D14 plus implementation notes in `../plan.md`
- Design `Gate` plus `Site review and envelope` sections in `../design.md`
- Brief-1 records module plus brief-2 prep capture (import, do not modify)
- `dev-render-satellite/scripts/render-sites.ts` (`renderSites` signature) and `scripts/variant-assignment.ts`
- `_shared/scripts/repairs-envelope.ts` (C3 boundary) and `batch-lane.ts` repair usage
- `cast-satellite-status-report/scripts/run-per-network.ts` (`runPerNetwork` import)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `dev-render-satellite/scripts/apply-review-repair.ts`: read envelope via `parseReviewEnvelope(networkRoot)`, find repair entry by `unit_id === site_id`, merge `items[].slots` into `Record<VariantSlot,string>` (conflict here also halts `ASSIGNMENT_CONFLICT`), write via variant-assignment writer with `source: 'review'`, call `renderSites(networkId, [siteId], null)`, recapture by importing the prep capture helper (extract a `captureSite(siteRoot, networkId)` helper from brief-2 prep into a shared module both import; do not duplicate the browser loop).
- New `test-audit-satellite-network/scripts/verify-rendered-review.ts`: gate handoff id from JSON `id` field else `INVALID_GATE_HANDOFF`; comparison rerun by importing `runNetworkComparison` from `audit-core.ts` or spawning `run-network-comparison.ts` (pick the in-process import when it exists, else spawn; one path only); `parseSiteReview` per site; `reviewFreshness` per site; coverage over `PageKind` shared kinds from sitemaps; envelope write atomic; STATUS via `runPerNetwork(handoff)` with a constructed status handoff (network_id, network_root, output to `<network_root>/STATUS.html`, log under `08-review/logs`).
- Tests in `test-audit-satellite-network/test/run-fixtures.ts`: gate envelope, conflict, module defect, page_content no-file, unknown kind no-file, stale no-file, coverage missing, peer stale, cycle scoping, dispatch flow, passthrough. Red then green.

## 5. Do-not, reasons and exceptions

- Do not write the envelope on any HALT or stale-without-repair: a leftover file would read as a live verdict. Exception: none.
- Do not validate C3 fields in the gate beyond calling `parseRepairsEnvelope` for the passthrough test: domain validation stays in `parseReviewEnvelope`. Exception: none.
- Do not duplicate the browser capture loop: extract one helper shared by prep and repair. Exception: none.
- Do not change status report rendering beyond the `runPerNetwork` call: brief-5 owns the report. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: no file on HALT, boundary split kept, one capture helper, no report redesign; mismatch over silent change.

## 6. Ordered steps

1. Repair script (criterion 1): derive merge plus re-render tests, then implement green.
2. Gate skeleton plus merge (criteria 2, 4): derive envelope tests, then implement rerun, parse, merge, atomic write green.
3. Coverage plus cycle (criteria 3, 5): derive coverage tests, then implement checks green.
4. Dispatch plus passthrough (criterion 6): derive flow tests with seeded fail, then wire `repair` and `advance-phase` evidence green.
5. Run section 7 command; repair within this brief only.

Advisory size: about 5 files and under 20 turns (4 per file); beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=17cfef2aa18dbb8679251114e6fe6f0c501dfb92 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted test output and the section 7 command green. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
