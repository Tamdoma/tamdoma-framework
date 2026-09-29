# Brief: satellite-review

## What
(F) One leaf owns the whole review loop: capture, the review batch worker, its one repair, the review gate, renderer approval and the pre-gate status report.

- **Prep:** a script serves each site's final dist over HTTP and captures home and one page per emitted page kind (a depth-2 page and the 404 included) at desktop and mobile widths. It then opens the review batches.
- **Worker:** a new batch worker `test-rendered-satellite-batch` (parent test-audit-design-impeccable) reviews up to 10 sites per subscription session. It judges function per page and distinctness across sites, with the impeccable rules that apply to shipped pages. It writes one review file per site.
- **Repair:** a distinctness failure gets new variant modules for that site only. The site is re-rendered, audited, captured and judged again against its peers.
- **Gate:** reruns the network comparison and writes the C3 repairs envelope. (B) The envelope also carries each site's review result bound to the reviewed build, dist and capture hashes. It renders the pre-gate STATUS.html.

(B) Status and approval read that review-results section and reject a missing, failed or stale result. cast-satellite-status-report ships its own styling (#62). The network audit adds an advisory near-similarity metric beside the unchanged exact check (Q11).

## Why
- Today the two impeccable audits check design-system and image artifacts per site. They never check the shipped pages, and they cost 2N sessions.
- The exact check is Jaccard over whole-page tag-sequence hashes (audit-core.ts:642-645, :1299-1302). One extra tag defeats a match, so ten sites with identical chrome passed at 0.04 (#63).
- The renderer makes variety. Only a rendered review proves it (Q10).
- The status report needs `admin-bootstrap-operator-ds` output before it renders (cast-satellite-status-report scripts/lib/state-types.ts:25, :138, scripts/preflight.ts:16-18), and that skill cannot be invoked (#62).
- Approval checks only audit freshness, not which bytes were audited or reviewed (admin-satellite-approve resolve-gate.ts:6-15).
- A batch create handoff cannot feed test-audit-design-impeccable, which requires `phase_handoff_path` (SKILL.md:29-33), so the review needs its own self-contained worker.

## Done-criteria
1. The prep route's script captures, for every site in `affectedSites` (every site on a network with no cycle), home and one page per emitted kind (depth-2 and 404 included) at 360px and 1440px. It writes a capture manifest plus PNG and measured JSON per site, page and width.
   - (B) It serves pages through the static server (satellite-build design.md, "Static HTTP server") with no transform.
   - It drives browser-core with one headless Chrome launch in an isolated `BROWSER_CORE_RUNTIME_DIR`, as review-variants.mjs does (review-variants.mjs:18-22).
   - The measurement code moves out of review-variants.mjs into one shared library that both import. review-variants.mjs keeps its CLI and `--self-test`.
   - A missing browser halts `BROWSER_UNAVAILABLE` and never counts as a pass.
2. Prep writes the review manifest in design.md, one unit per site, 10 sites per batch, (B) and `_batch-assignments.yaml` in config order. It runs `batch-lane.ts create` with the worker and phase `network-rendered-review`. A test with 23 fixture sites shows 3 handoffs. (B) A unit whose site review exists carries `review_only: true`. Test: run prep, write reviews, change one site's build, run prep again. Every affected site gets a worker, and the changed site reaches a fresh accepted result.
3. (F) `test-rendered-satellite-batch` takes everything from the injected unit: the output `path` and the capture manifest as `spec_path`. It needs no `phase_handoff_path`. It refuses a handoff with 11 or more sites. Its pins copy the parent's (`claude-opus-5-5`, `medium`, SKILL.md:7-8).
4. Each site gets a P1 functional result per captured page, using the rendered-variant-review P1 fields and the impeccable rules with `binds_to_pass == 1`, and a P2 distinctness result against the other sites per like page kind, with chrome and main judged separately. Every fail names the site, the page and concrete capture evidence. A site with no named evidence cannot fail P2. The worker writes `<site_root>/08-review/site-review.json` (design.md).
5. Findings: a P2 fail gives an `assignment` finding with proposed module ids for that site. (F) A P1 fail caused by one variant module gives a `module_defect` finding. Any other P1 fail gives a `page_content` finding.
6. The assignment repair runs `apply-review-repair.ts` (design.md). It writes the site's assignment with `source: 'review'`, re-renders and audits that site through `renderSites` (satellite-build design.md, "Renderer entry"), recaptures it, and the worker judges it again against the peers' current captures.
7. (both) The gate route reruns the network comparison over current dists, reads every site review, and writes the envelope in design.md: the C3 fields plus `review_results`, one entry per site with its result, evidence path and the reviewed build record, dist and capture manifest hashes. `repairs: []` only when every site's result is fresh and passing.
   - (B) All `assignment` findings for a site give one repair entry, with every finding in `items` and one merged slot map. Conflicting module ids for one slot halt `ASSIGNMENT_CONFLICT` with no file. Test: a site failing two slots gives one repair entry and one re-render.
   - A `page_content` finding blocks with no file (gate-repairs criterion 3).
   - (F) A `module_defect` halts `RENDERED_MODULE_DEFECT` naming the module, with no file. The fix is a renderer change in satellite-build with a version bump.
   - A stale review with no repair and any HALT write no file and name the site.
8. (B) A test runs `batch-lane.ts repair` and `advance-phase --from network-review-verify --gate-handoff` on an envelope carrying `review_results`, and both accept it. (B) It covers a failed envelope and an accepted `repairs: []` envelope, each keeping `review_results` byte-identical, and a malformed required C3 field, which is rejected. `parseReviewEnvelope` rejects a malformed `review_results`. The envelope used by both commands also carries `p2_coverage`, kept byte-identical, and `parseReviewEnvelope` rejects a malformed `p2_coverage`.
9. (B) Dispatch test on the fixture: one seeded P2 fail. The gate writes the envelope, `batch-lane.ts repair` dispatches the worker, the site is re-rendered, audited and re-reviewed, and the next gate run writes `repairs: []`. The peers' site reviews are byte-identical before and after (partial re-review).
10. (B) Renderer approval (admin-satellite-approve resolve-gate.ts, chosen by `ledgerBuildContract`) requires, for every site: the audited, recorded and current dist hashes are equal, the build record parses, `staleBuildInputs` is empty, and its `review_results` entry is passing and matches the current build record, dist and capture hashes. The envelope must hold `repairs: []`. The error names each site and reason. Legacy approval keeps its current evidence and reads no review result. Test: one dist byte changed after an accepted empty envelope is refused by approval and marked stale in status. Approval also requires every pair of sites sharing a page kind, per region, to appear in `p2_coverage`, with the covering site's `review_results` entry fresh. Test: approval recorded, then one affected site's dist byte changed, is refused (Q42).
11. The gate renders the pre-gate STATUS.html by importing `runPerNetwork` (run-per-network.ts:11), not by a skill dispatch. It shows each site's review result, evidence link, staleness and (F) planned domain name. The report ships its stylesheet inside cast-satellite-status-report and renders with no operator design-system directory. The `operator_ds_root` input, the preflight check and the `OPERATOR_DS_MISSING` and `OPERATOR_DS_TOKEN_VERSION_DRIFT` halts (scripts/lib/halt-codes.ts:7, :10) are removed.
12. The network comparison writes a near-similarity result per site pair and per like page kind, with chrome and main scores separate. It is marked advisory and never changes pass/fail. `dom_structural_similarity` values and threshold behaviour are unchanged, and existing audit fixtures pass without edits. The review reads the metric. Tests on synthetic DOMs: identical input scores 1, disjoint input scores 0, and chrome and main are scored separately.
13. A calibration script reads an operator-labelled pairs file (similar or different) and reports false-positive and false-negative rates for each candidate: Jaccard or containment, and shingle size. It sets no threshold. Its arithmetic is tested on a synthetic labelled set.
14. #63 proof on the fixture network, with one real review session on the subscription. The fixture adds two rendered site pairs, one visibly duplicated (same chrome and layout, different text) and one visibly differentiated. The review runs without the assignment labels. Every P2 result carries capture evidence, and the report lists each pair's advisory score and exact-check value. The transcript, site reviews and captures are kept. #63 is marked resolved only when the evidence fails the duplicated pair and passes the differentiated pair.
15. Negative tests, one per case: a 360px overflow fails P1, a site review without evidence is rejected by its parser, an 11-site handoff is refused, a `page_content` finding and an unknown kind each leave no envelope, a `module_defect` halts naming the module, and the status report renders with no operator design-system directory.
16. (D1, D4) Cycle review on a reviewed three-site fixture with an open cycle for site-1. Tests:
    - Prep captures and reviews only site-1. site-2 and site-3 capture and review bytes are unchanged.
    - site-1's P2 results name both peers with their capture hashes, and the envelope's `p2_coverage` lists every pair.
    - A peer capture file changed after its review halts `PEER_REVIEW_STALE`.
    - A site-1 review whose `compared_with` omits site-3 halts `P2_COVERAGE_MISSING`.
    - A network with no cycle captures and reviews every site.
17. `bun run hooks:typecheck` and `bun run framework:verify` pass. The capture, records, gate, approval, metric, calibration and status tests run in `framework:verify:core`. The live review session does not.

## Needs
- A logged-in Claude Code subscription on the machine running criterion 14. No API key and no env value.
- The operator's roughly 20-30 labelled site pairs are not needed to finish this leaf. They are needed only before any later decision to make the metric blocking.
