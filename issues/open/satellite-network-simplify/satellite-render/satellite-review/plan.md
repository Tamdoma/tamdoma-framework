# Plan: satellite-review

Direct synthesis. `debate: no` in `state.yaml`, so no positions or rebuttals exist. This plan comes from `brief.md`, `design.md`, and live code at the worktree base. No brief/design conflict found.

No credentials. Brief Needs says subscription login only, no API key and no env value. Design Standing says no auth and no secret. No `VAR` names to check with `bun --env-file`.

## Read-first

Grounding from `docs/reference-index.md` and linked areas. Open in this order before implementing.

1. `.claude/skills/AREA.md` - skill shape, batch-lane, inject-context, fixture wiring.
2. `.claude/skills/test-audit-satellite-network/SKILL.md` - owned routes `default` and `network-comparison`, where the two new routes land.
3. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - `structuralSimilarity`, `jaccard`, `pairwiseResults`, payload version, runner entry.
4. `.claude/skills/test-audit-satellite-network/scripts/run-network-comparison.ts` - gate rerun entry.
5. `.claude/skills/test-audit-design-impeccable/SKILL.md` - parent pins (`claude-opus-5-5`, `medium`), `phase_handoff_path` requirement the worker drops, rule loader contract.
6. `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` - browser-core launch, probe transform, measurement code to extract.
7. `.claude/skills/design-variant-batch/SKILL.md` - batch worker shape to copy (G4).
8. `.claude/skills/_shared/scripts/inject-context.ts` - `batch.units` / `batch.repairs` mapping, `batch.reads` per mode.
9. `.claude/skills/_shared/scripts/batch-lane.ts` - `create` with supplied assignments, `review_only` passthrough, `repair` with gate handoff.
10. `.claude/skills/_shared/scripts/repairs-envelope.ts` - C3 boundary, validates required fields only, passes domain keys in `raw`.
11. `.claude/skills/_shared/libraries/build-record.ts` - `ledgerBuildContract`, `parseBuildRecord`, `staleBuildInputs`, atomic write pattern.
12. `.claude/skills/_shared/libraries/tree-hash.ts` - dist tree hash for build, review, and approval binding.
13. `.claude/skills/_shared/libraries/static-http.mjs` - `serveStatic(root, transform)`, null transform means final bytes.
14. `.claude/skills/dev-render-satellite/scripts/render-sites.ts` - `renderSites(networkId, siteIds, upgrade)`, `RENDERER_VERSION`.
15. `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` - `VARIANT_SLOTS`, `VariantSlot`, `parseVariantAssignment`, `source: 'review'`.
16. `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` - `PageKind`, the only kind vocabulary.
17. `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` - `affectedSites(ledger, config)`, no cycle means every site in config order.
18. `.claude/skills/cast-satellite-status-report/scripts/run-per-network.ts` - `runPerNetwork(handoff)` import point for the gate.
19. `.claude/skills/cast-satellite-status-report/scripts/assemble-html.ts` - current token-driven CSS to replace with shipped stylesheet.
20. `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` - current approval, where the renderer branch lands.
21. `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md` - rule loader with `binds_to_pass == 1`.
22. `learnings/LESSONS.md` - 2026-09-13 leaf artifacts go to the authoritative checkout, 2026-09-13 `bun test` needs `./` prefix, 2026-09-14 checksums last write.

Live surface checked: `test-rendered-satellite-batch`, `satellite-review-records.ts`, `page-measure.mjs`, `prepare-rendered-review.ts`, `verify-rendered-review.ts`, `apply-review-repair.ts` do not exist yet. `static-http.mjs`, `render-sites.ts`, `variant-assignment.ts`, `affectedSites`, `parseRepairsEnvelope` exist as the design cites.

## Needed interfaces

These are read, not redefined. Owner in parens.

- `PageKind` from `satellite-vocabulary.ts` (fixture-network). Only kind vocabulary for capture, P2, coverage, and metric.
- `VariantSlot`, `VARIANT_SLOTS`, `parseVariantAssignment`, assignment path `<siteRoot>/07-build/variant-assignment.json` (satellite-build).
- `renderSites(networkId, siteIds, null)` plus `run-per-site.ts` per-site audit it calls (satellite-build).
- `serveStatic(root, transform)` with null transform (satellite-build).
- `BuildRecord`, `buildRecordPath`, `parseBuildRecord`, `staleBuildInputs`, `ledgerBuildContract` (satellite-build).
- `treeHash` of `07-build/dist/` (satellite-build).
- `affectedSites(ledger, config)` (plan-script via satellite-build).
- `batch-lane.ts create <manifest> <assignments> <handoff-dir> <id-prefix> <round> <objective> <log-dir> <phase> <skill>` with phase `network-rendered-review`, and `batch-lane.ts repair` with gate handoff path (batch-lane-module via gate-repairs).
- `parseRepairsEnvelope(path)` returning `{ envelope, raw }`, C3 fields validated, domain keys passthrough (gate-repairs).
- `advance-phase --from network-review-verify --gate-handoff` reading through `parseRepairsEnvelope` (phase-advance via gate-repairs).
- `runPerNetwork(handoff)` (cast-satellite-status-report, owned here for the review block).
- Impeccable rule INDEX with `binds_to_pass == 1` (test-audit-design-impeccable, carried in, not copied).

## Decisions

- D1: Records module is TypeScript at `.claude/skills/_shared/libraries/satellite-review-records.ts`, exact exports from design.md (`REVIEW_RECORD_SCHEMA_VERSION`, `Evidence`, `P1Result`, `ReviewRegion`, `P2Comparison`, `P2Result`, `PairCoverage`, `ReviewFinding`, `SiteReview`, `ReviewResult`, `RenderedReviewEnvelope`, `ReviewFreshness`, `siteReviewPath`, `writeSiteReview`, `parseSiteReview`, `parseReviewEnvelope`, `reviewFreshness`). Atomic write copies `build-record.ts` pattern. Sync hash reads, async file reads. Single producer; blueprint-route and live-replay read only.
- D2: Capture manifest is JSON at `<site_root>/08-review/capture/manifest.json` with `{ _schema_version, site_id, build_record_hash, dist_tree_hash, pages: [{ url_path, page_kind, captures: [{ width, png, measured_json, png_sha256 }] }] }`. PNG and measured JSON sit beside it per page per width. Worker and gate hash the manifest bytes for binding.
- D3: `page-measure.mjs` at `.claude/skills/_shared/libraries/page-measure.mjs` owns browser launch, navigation, viewport loop, probe injection, PNG capture, and measured fields. `review-variants.mjs` keeps its CLI and `--self-test` and imports the shared launch plus measure functions. Prep imports the same functions with a null-transform static server. One headless Chrome launch per run, isolated `BROWSER_CORE_RUNTIME_DIR`. Missing browser halts `BROWSER_UNAVAILABLE`, never a pass.
- D4: Page set per site is home plus one page per emitted kind from `03-ia/sitemap.json` (`url_path` plus `page_kind`), with a depth-2 page and `/404` included when emitted. Sitemap is the kind source; dist is the existence check. A sitemap page missing from dist halts prep naming the site and path.
- D5: Prep is `prepare-rendered-review.ts <network_id>`. Order: read ledger plus config, compute `affectedSites`, for each affected site serve dist via `serveStatic` null transform, capture at 360 and 1440, write capture manifest plus PNG and JSON, then write the review manifest and `_batch-assignments.yaml` in config order, 10 units per batch, then run `batch-lane.ts create` with worker `test-rendered-satellite-batch` and phase `network-rendered-review`. Unit shape is design.md verbatim. A unit whose `site-review.json` exists carries `review_only: true`; a unit with no file omits it. Every prep run reviews each affected site afresh; an old review never suppresses a worker. Peers are neither captured nor reviewed.
- D6: Worker skill `.claude/skills/test-rendered-satellite-batch/SKILL.md` copies `design-variant-batch` shape. Frontmatter pins `claude-opus-5-5` and `medium`, `parent: test-audit-design-impeccable`, `libraries: []`, `units: { site: phases/rendered-satellite-review }`, `repairs: { assignment: repairs/rendered-satellite-repair }`, `reads: { create: [spec_path], review: [path, spec_path], repair: [path, spec_path] }`. It takes output `path` and capture manifest `spec_path` from the injected unit, needs no `phase_handoff_path`, and refuses a handoff with 11 or more sites before any judgment.
- D7: `phases/rendered-satellite-review` under `test-audit-design-impeccable` loads the unit capture manifest plus peers manifests beside it, judges P1 per captured page and P2 per like page kind per region (`chrome` is header, nav, footer; `main` is the rest), writes the site review through the records module, and never edits assignment, page, or dist. Create and review units run the same subroutine; a review unit never reuses the old result. P1 uses rendered-variant-review P1 fields and impeccable rules with `binds_to_pass == 1`. Every fail names site, page, and concrete capture evidence. A site with no named evidence cannot fail P2.
- D8: Findings map is fixed. P2 fail gives `assignment` with proposed module ids for that site. P1 fail caused by one variant module gives `module_defect`. Any other P1 fail gives `page_content`. Unknown kind in a review is rejected by `parseSiteReview` as `SITE_REVIEW_INVALID`.
- D9: `repairs/rendered-satellite-repair` runs `apply-review-repair.ts` then judges the site again against peers current captures. Repair unit completion is the re-reviewed outcome.
- D10: `apply-review-repair.ts <network_id> <site_id>` reads the envelope repair entry for the site, merges every `assignment` finding into one slot map, writes the assignment with `source: 'review'` through the variant-assignment module validated against that assignment renderer version table, calls `renderSites(networkId, [siteId], null)`, then recaptures the site with the D3 path. Failing audit exits non-zero. It handles one site per invocation; the repair worker dispatches per site.
- D11: Gate is `verify-rendered-review.ts <network_id> <gate_handoff_path>`. Order: rerun `run-network-comparison.ts` over current dists and block on failure, parse every site review and check against current record, dist, and capture hashes, check pair coverage, merge findings into the envelope, write `<network_root>/08-review/repairs.json` atomically, then render pre-gate STATUS.html by importing `runPerNetwork`. No file on any HALT. `repairs: []` only when every site is fresh and passing.
- D12: Pair coverage rule. Every pair of sites sharing a page kind, per region, is covered when a fresh review of either site holds a P2 result for that kind and region whose `compared_with` names the other site at its current capture manifest hash, and the reviewed site own capture is current. An affected site P2 compares against every peer sharing the kind. Uncovered pair halts `P2_COVERAGE_MISSING` naming both sites, kind, and region. A peer whose own review is not fresh halts `PEER_REVIEW_STALE` naming it. A `compared_with` omitting a peer halts coverage missing.
- D13: Envelope merge rule. All `assignment` findings for a site give one repair entry with every finding in `items` and one merged slot map. Conflicting module ids for one slot halt `ASSIGNMENT_CONFLICT` naming site and slot. One `module_defect` halts `RENDERED_MODULE_DEFECT` naming the module; fix is a renderer change in satellite-build with version bump. One `page_content` finding blocks with no file. Stale review with no repair writes no file and names the site.
- D14: Envelope boundary split. `parseReviewEnvelope` validates only `review_results` and `p2_coverage`. C3 `parseRepairsEnvelope` validates only required C3 fields and passes both domain keys through unchanged. C3 carries no satellite parser. `p2_coverage` is top-level, one entry per covered pair, kind, and region.
- D15: Approval branch in `resolve-gate.ts` is chosen by `ledgerBuildContract`. Renderer contract requires for every site: audited, recorded, and current dist hashes equal, build record parses, `staleBuildInputs` empty, `review_results` entry passing and matching current build record, dist, and capture hashes, envelope holds `repairs: []`, and every pair sharing a page kind per region appears in `p2_coverage` with the covering site entry fresh. Error names each site and reason. Legacy approval keeps current evidence and reads no review result.
- D16: Status report ships its stylesheet inside `cast-satellite-status-report` (new `data/status.css` read at render time), renders with no operator design-system directory, and adds a review block per site (result, evidence link, staleness, planned domain name from the ledger). Remove `operator_ds_root` input, the preflight DS check, and halts `OPERATOR_DS_MISSING` and `OPERATOR_DS_TOKEN_VERSION_DRIFT`. Keep `ds_root_override` test-only behavior out; the report no longer reads tokens. Gate renders pre-gate STATUS by importing `runPerNetwork`, not by skill dispatch.
- D17: Metric adds normalized tag shingles per page with kind and region to the per-site payload, bumps the renderer payload version, and writes advisory results in their own list outside the pass/fail pairwise set. `dom_structural_similarity` values and threshold behavior stay unchanged; existing audit fixtures pass without edits. Review reads the metric as advisory input only.
- D18: Calibration script lives beside the metric, reads an operator-labelled pairs file (`similar` or `different` per pair), reports false-positive and false-negative rates per candidate (Jaccard or containment, shingle size), and sets no threshold. Arithmetic is tested on a synthetic labelled set.
- D19: #63 proof extends the fixture network with two rendered site pairs, one visibly duplicated (same chrome and layout, different text) and one visibly differentiated. The review runs without assignment labels. Every P2 result carries capture evidence; the report lists each pair advisory score and exact-check value. Transcript, site reviews, and captures are kept. #63 resolves only when evidence fails the duplicated pair and passes the differentiated pair.
- D20: Tests live beside each owner as fixture runners wired into `framework:verify:core`. The capture, records, gate, approval, metric, calibration, and status tests run in core. The one live review session in criterion 14 does not run in core.

## Acceptance criteria

These are the checks implementation must satisfy before it derives its own tests. Numbers match brief.md.

1. Prep captures home plus one page per emitted kind (depth-2 and 404 included) at 360 and 1440 for every `affectedSites` entry, through `serveStatic` null transform, one Chrome launch, isolated runtime dir, shared measure library, `BROWSER_UNAVAILABLE` on missing browser.
2. Prep writes review manifest plus `_batch-assignments.yaml` in config order, 10 per batch, `review_only` on existing reviews, runs `batch-lane.ts create` with phase `network-rendered-review`. 23 fixture sites give 3 handoffs. Reprep after one site build change reviews every affected site afresh and the changed site reaches a fresh accepted result.
3. Worker takes `path` and `spec_path` from the unit, needs no `phase_handoff_path`, refuses 11-plus handoffs, pins match the parent.
4. P1 per page plus P2 per kind per region with chrome and main separate, evidence on every fail, no evidence means no P2 fail, review written to `<site_root>/08-review/site-review.json`.
5. Findings map per D8.
6. Repair runs `apply-review-repair.ts`, writes `source: 'review'`, re-renders and audits via `renderSites`, recaptures, rejudges against peers.
7. Gate reruns comparison, writes envelope with C3 fields plus `review_results` and `p2_coverage`, one repair entry per site, `ASSIGNMENT_CONFLICT`, `page_content` block, `RENDERED_MODULE_DEFECT`, stale with no file.
8. `batch-lane.ts repair` and `advance-phase --from network-review-verify --gate-handoff` accept an envelope carrying `review_results` plus `p2_coverage`, keep both byte-identical on failed and accepted-empty envelopes, reject malformed C3 and malformed domain keys.
9. Dispatch test with one seeded P2 fail: gate writes envelope, repair dispatches worker, site re-renders, audits, re-reviews, next gate writes `repairs: []`, peers reviews byte-identical.
10. Approval per D15, legacy unchanged, dist-byte change after accepted-empty envelope is refused and marked stale in status, `p2_coverage` required.
11. Gate renders pre-gate STATUS.html via `runPerNetwork`, shows review result, evidence link, staleness, planned domain name, ships own stylesheet, no operator DS dir, removed input and halts.
12. Near-similarity per pair per kind with chrome and main separate, advisory only, `dom_structural_similarity` unchanged, fixtures pass unedited, synthetic DOM tests for 1, 0, and region split.
13. Calibration script reports FP/FN per candidate on a labelled pairs file, sets no threshold, arithmetic tested on synthetic set.
14. #63 proof per D19 with one real subscription session, transcript and artifacts kept.
15. Negative tests: 360 overflow fails P1, review without evidence rejected, 11-site handoff refused, `page_content` and unknown kind leave no envelope, `module_defect` halts naming module, status renders with no operator DS dir.
16. Cycle review on three-site fixture with open cycle for site-1: prep captures and reviews only site-1, peers bytes unchanged, site-1 P2 names both peers with capture hashes, `p2_coverage` lists every pair, peer capture change halts `PEER_REVIEW_STALE`, `compared_with` omitting site-3 halts `P2_COVERAGE_MISSING`, no-cycle network reviews every site.
17. `bun run hooks:typecheck` and `bun run framework:verify` pass.

## Ordered file and criterion checklist

Order is execution order. Each line names the file, the change, and the criteria it closes.

1. `.claude/skills/_shared/libraries/satellite-review-records.ts` (new, D1, D8, D12, D13, D14) plus `.claude/skills/_shared/libraries/satellite-review-records.test.ts` (new): records, parsers, freshness, envelope validation. Criteria 4, 5, 7, 15.
2. `.claude/skills/_shared/libraries/page-measure.mjs` (new, D3) plus extraction edits in `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (keep CLI and `--self-test`): shared browser measure. Criteria 1, 17.
3. `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (new, D4, D5) plus review manifest and `_batch-assignments.yaml` writer: capture and batch creation. Criteria 1, 2, 16.
4. `.claude/skills/test-rendered-satellite-batch/SKILL.md` (new, D6): worker skill. Criterion 3.
5. `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (new, D7, D8): P1 plus P2 judgment. Criteria 3, 4, 5, 12, 15.
6. `.claude/skills/test-audit-design-impeccable/subroutines/repairs/rendered-satellite-repair.md` (new, D9): repair judgment. Criterion 6.
7. `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts` (new, D10): assignment repair. Criteria 6, 9.
8. `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (new, D11, D12, D13, D14): gate. Criteria 7, 8, 9, 10, 16.
9. `.claude/skills/test-audit-satellite-network/SKILL.md` (edit, add routes `rendered-review-prep` and `rendered-review-verify` with the two scripts; keep `default` and `network-comparison`): route wiring. Criteria 1, 7.
10. `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` (new) and `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (new): route docs. Criteria 1, 7.
11. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (edit, renderer payload version plus advisory shingle fields) and `.claude/skills/test-audit-satellite-network/scripts/network-near-similarity.ts` (new, D17): advisory metric. Criterion 12.
12. `.claude/skills/test-audit-satellite-network/scripts/calibrate-similarity.ts` (new, D18): calibration. Criterion 13.
13. `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (edit, D15 renderer branch by `ledgerBuildContract`; legacy path untouched): approval. Criterion 10.
14. `.claude/skills/cast-satellite-status-report/data/status.css` (new), `.claude/skills/cast-satellite-status-report/scripts/assemble-html.ts` (edit, read shipped CSS), `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` (edit, review block plus domain name), `.claude/skills/cast-satellite-status-report/scripts/preflight.ts` plus `scripts/lib/state-types.ts` plus `scripts/lib/halt-codes.ts` (edit, D16 removals): status. Criteria 11, 15.
15. `.claude/skills/cast-satellite-status-report/scripts/lib/tokens.ts` (delete or leave dead; plan choice is delete with its import): status cleanup. Criterion 11.
16. Fixture extension in `.claude/workspaces/seo/satellite-network/test/` plus audit fixtures for metric and calibration (D17, D18, D19): synthetic DOMs, labelled set, #63 pairs. Criteria 12, 13, 14.
17. `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (edit, add prep, gate, metric, calibration, cycle, negative cases) and `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` (edit, review block, no-DS render, stale marking): fixture runners. Criteria 1, 2, 7, 8, 9, 10, 11, 12, 13, 15, 16.
18. `package.json` (edit, wire new runners into `framework:verify:core`; live session stays out): verification wiring. Criterion 17.
19. Criterion 14 live run artifacts (captures, transcript, site reviews): kept outside core, run once on subscription. Criterion 14.

## Verification

Run in this order. Each step must pass before the next counts.

- `bun run hooks:typecheck` passes with no new errors in touched files.
- New unit tests: `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` covers parsers, freshness, envelope validation, unknown kind, missing evidence, conflict merge.
- `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test` still passes after the D3 extraction.
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` covers prep capture, 23-site batch split, reprep freshness, gate envelope, `ASSIGNMENT_CONFLICT`, `RENDERED_MODULE_DEFECT`, `page_content` no-file, unknown kind no-file, `PEER_REVIEW_STALE`, `P2_COVERAGE_MISSING`, metric synthetic DOMs (1, 0, region split), calibration arithmetic, 360 overflow P1 fail, 11-site refusal.
- `bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts` covers review block, evidence link, staleness, domain name, no-DS render, removed halts gone.
- `bun run test:satellite-network-blueprint` and `bun run contracts:verify` pass after route and skill-shape edits.
- Dispatch test per criterion 9 runs `batch-lane.ts repair` then gate again and proves peers reviews byte-identical.
- Envelope passthrough test per criterion 8 runs `batch-lane.ts repair` and `advance-phase --from network-review-verify --gate-handoff` on failed and accepted-empty envelopes and proves `review_results` plus `p2_coverage` byte-identical.
- Approval test per criterion 10 flips one dist byte after an accepted-empty envelope and proves approval refuses and status marks stale.
- `bun run framework:verify` passes. Live criterion 14 session is run once by hand on a logged-in subscription and its transcript plus artifacts are stored with the leaf; it is not part of core.

## Agent and human docs

- `.claude/skills/test-audit-satellite-network/SKILL.md`: add the two review routes and their scripts.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`: new route doc for prep.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`: new route doc for the gate.
- `.claude/skills/test-rendered-satellite-batch/SKILL.md`: new worker skill doc.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`: new P1 plus P2 judgment doc.
- `.claude/skills/test-audit-design-impeccable/subroutines/repairs/rendered-satellite-repair.md`: new repair judgment doc.
- `.claude/skills/cast-satellite-status-report/SKILL.md`: remove `operator_ds_root` input.
- `.claude/skills/cast-satellite-status-report/kit/quickref.md`: remove the two operator DS halts and document the review block.
- `.claude/skills/cast-satellite-status-report/subroutines/validation/preflight.md`: remove DS presence check.
- `.claude/skills/cast-satellite-status-report/subroutines/finalize/assemble-html.md`: point at shipped stylesheet.
- No human docs under `docs/` are affected.

## Open limitation

The near-similarity metric stays advisory until the operator labels roughly 20 to 30 site pairs and a later decision sets a blocking threshold. This leaf reports error rates only and never blocks on the metric.

## Dependencies

No ordering dependency. `satellite-build` is merged and `gate-repairs` plus `phase-advance` are closed, so every interface above is already on disk.

## Implementation notes (2026-09-27)

Missing implementation-only constraints found before coding. Each refines the named plan decision without changing it.

- Review manifest path is `<network_root>/08-review/review-manifest.yaml` with `_batch-assignments.yaml` beside it (refines D5). `batch-lane.ts create` args are handoff-dir `<network_root>/08-review/handoffs`, id-prefix `rendered-review`, round `1`, objective file `<network_root>/08-review/review-objective.md` written by prep, log-dir `<network_root>/08-review/logs`, phase `network-rendered-review`, skill `test-rendered-satellite-batch`.
- Capture file naming is `<slug>-<width>.png` and `<slug>-<width>.json` where slug is `home` for `/`, `404` for the error page, else `url_path` with leading `/` stripped and `/` replaced by `-` (refines D2). Manifest `png` and `measured_json` hold those basenames.
- Gate reads its id from the gate handoff JSON `id` field and halts `INVALID_GATE_HANDOFF` naming the path when absent (refines D11). Envelope path stays `<network_root>/08-review/repairs.json` per design.
- Browser-core entry is `.claude/browser-core/scripts/browser-core.mjs` with `--port`, one launch per prep run, runtime dir from `mkdtemp` set as `BROWSER_CORE_RUNTIME_DIR` (refines D3).
- Renderer payload version bumps from `3.0.0` to `3.1.0` for the advisory shingle fields; consumers accept `2.0.0`, `3.0.0`, and `3.1.0`, and legacy `2.0.0` payloads still validate (refines D17).
- New tests are `satellite-review-records.test.ts` beside the records module plus additions to the two existing `run-fixtures.ts` runners; no new `package.json` test script except wiring already covered by `test:audit-satellite-network` and `test:cast-satellite-status-report` (refines D20).
- 2026-09-27 correction: worker log-dir is `.spec/testing/logs/test-rendered-satellite-batch/` per the batch-lane `.spec/` log-dir rule, not `<network_root>/08-review/logs` as the D5 note states.
