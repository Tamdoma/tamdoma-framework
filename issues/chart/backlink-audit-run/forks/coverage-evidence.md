# Service page coverage evidence

## Question
Q1. Technical SEO findings list diagnostic URLs, not a full page inventory (Robert's pack includes a 404 `/toys-for-tots/`). What evidence may service-page-coverage use to claim a cluster has zero, one or covered service pages, and what does it recommend from that?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a, 3a, 4a
- [cross-audit identity](cross-audit-identity.md) (pack selection)

## Findings
- Candidates come from diagnostic finding addresses (`service-page-coverage.md:87`) and become statuses and missing-page recommendations (`:132-134`). A correct pack binding does not prove pages are live or that absence from findings means absence from the site (B, cross-audit-identity rebuttal F4).
- The diff contract excludes `unavailable` (`libraries/run-diff-contract.md:46-50`). The fixture reads `service_page_coverage` while the real writer uses `coverage_findings` (`scripts/verify-diff-fixture.py:88-92`) (B).
- Today's rule drops 123 of the 145 eligible pages in Robert's April 20 crawl (depth filter) and misassigns by single shared words ("air", "heating"). Robert's June reports advise strengthening heating on that basis (`report-team.md:85-97`, `report-client.md:27,47,57`) (A,B,C).
- Robert's pack names 144 of 145 live pages only because title/H2 findings fire on nearly every page. Proof needs a site whose healthy pages emit no findings (C).
- The crawl's `internal_all.csv` is the full inventory, but it is not promoted and Robert's pack points to it by a Windows path (A,B,C).
- Slots: [A](../slots/coverage-evidence-A.md), [B](../slots/coverage-evidence-B.md), [C](../slots/coverage-evidence-C.md), [merged](../slots/coverage-evidence-merged.md), [B rebuttal](../slots/coverage-evidence-rebuttal-B.md), [B rebuttal 2](../slots/coverage-evidence-rebuttal2-B.md), [C rebuttal 2](../slots/coverage-evidence-rebuttal2-C.md).

## Taken
Operator 2026-10-12: "1a | 2a | 3a | 4a" (after two plain restatements). Slot C (pi, muse-wonder-full-1.0, thinking high) joined at the operator's request for this fork.
- Inventory (agreed by A, B and C, not asked): the technical producer adds a declared page inventory inside its existing shared `findings.json`, mapped by the producer from the crawl's `Internal:All` export, with crawl root, date, manifest status and per-page address, status, content type, indexability, canonical, title and H1, covered by cross-audit-identity Taken 1a's fingerprint. Never a raw CSV copy. Every path depth counts. Only HTTP 200 indexable HTML pages resolved to distinct canonical pages count. No canonical tag is fine. Conflicting canonical or missing facts make the page unresolved. Excluded section names apply at any path segment.
1. 1a: a fixed rule creates counts. A taxonomy phrase matches when its words appear consecutively within one path segment, plural-tolerant. The agent may only mark a page unclear. If that page could move a cluster across the 0/1/2 boundary, the cluster is `unavailable` with its reason. Robert result: AC 7, heating 17, water heaters 2, oil delivery 2, indoor air quality 5. Rejected 1b (agent assignment): not reproducible across runs, breaks the deterministic diff (`diff-vs-prior-run.md:37`), cannot be tested on recorded exports, and costs a page read per page per audit.
2. 2a: `zero` keeps an add-page seed only when the crawl is recorded complete and rooted at the site root, the taxonomy is analyst-authored (not the default fallback, `anchor-cluster-keywords.md:40-45`), no not-live page matches, and no unclear flag applies. Wording: no page found in the dated crawl, add one or confirm the service is not offered. A matching dead, redirected or noindex page is listed separately and gets a fix-this-page seed instead. `one` loses the expand seed and severity (Google spam policies, doorway abuse, updated 2026-08-28, checked 2026-10-12). `covered` is a count, never worded as adequate. Severity for a qualifying zero keeps scaling by cluster size. Rejected 2b (no seeds from counts): the client report may not invent recommendations (`render-client-report.md:103`), so real gaps would have no owner.
3. 3a: no live sitemap fetch. Without an inventory, coverage is `unavailable` with a reason naming the missing technical audit. This replaces the sitemap step in cross-audit-identity Taken 1a's absence route. Rejected 3b: a live fetch is unrecorded evidence and cannot be replayed (pull-handoff Taken 1a).
4. 4a: no crawl age limit. The crawl date is shown with every coverage result. Rejected 4b: a fixed cutoff adds a number to maintain.
- Diff and reports: `unavailable` and the evidence split are carried through coverage, consolidation, diff and both reports (`run-diff-contract.md:46-50` excludes `unavailable` today). The first run under the new rule is a coverage migration baseline (`run-diff-contract.md:113-117` pattern). A missing cluster never defaults to `zero` (`verify-diff-fixture.py:88-92,227-229`).
- Ordering for the leaf split: first make non-inventory evidence `unavailable` with no seed, which alone stops the false client advice, then the producer inventory (C).
- Sequencing note: severity keys off `cluster_anchor_count`, which pull-handoff Taken 3a may redefine (C, low confidence).
