# Map C: seo-sitemap-membership (#538)

Read 2026-11-04. Headline: `Sitemaps:All` never stated membership in any run on disk. The one structured record that does is the `Type` = `XML Sitemap` row set in `all_inlinks.csv` (Destination column). The fix is a reading-layer change plus one re-recorded model session; no Screaming Frog call is needed under my picks.

## Forks

- F1 Membership source. 1a `all_inlinks.csv` rows with `Type` = `XML Sitemap`, membership = distinct `Destination` (pick). 1b add a new SF selector `Sitemaps:URLs in Sitemap` (new export file, completeness contract, manifest, five fixture bundles, real SF proof run under grant). 1c fetch live `sitemap.xml` at ingest (time skew against the crawl, network in an analysis session, external call). 1d keep `Sitemaps:All` and force Crawl Analysis (the exact ambiguity the intake hit). Reason for 1a: lock 4a, the record already ships at `extended` tier, both 24.3 runs carry it (57 rows = 57 sitemap URLs in g2b, 449 = 449 in the intake), and it needs no SF change. Cost: fixture and recording rework (R5), test flip (R6).
- F2 Who computes the set diff. 2a a deterministic mapper beside `build-page-inventory.ts` that reads `all_inlinks.csv` + `internal_all.csv` and merges the `sitemap-membership` findings (pick). 2b prose handler row only, the model diffs in session. Reason: diffing 449 against 555 rows, or 9k inlink rows, is where the model miscounted; the page-inventory mapper is the repo's precedent for exactly this. Cost: one script, one unit test over the two fixtures. Dissent I expect: "adding"; answer: it removes a model judgement over bulk rows, which lock 4a asks for.
- F3 Fate of the `Sitemaps:All` export. 3a keep the selector, rewrite the `sitemaps` row to a recognized export that emits no membership facts (pick). 3b drop the selector from the full tier (changes `buildScreamingFrogCommand`, so a real SF pull proof plus grant, and every full-tier fixture bundle and completeness expectation). 3c keep the membership claim. Reason for 3a: fewest moving parts, zero external operation, recorded bundles stay valid. Cost: a file we export and ignore.
- F4 No sitemap crawled. 4a zero `XML Sitemap` rows emits one site-scoped `sitemap-membership` fact "no XML sitemap discovered" and no per-URL missing facts (pick); needs one triage row. 4b emit nothing. 4c every indexable URL "missing". Reason: the 2026-08 mdconsultingny bundle is this case (0 sitemap rows, 26 pages) and 4c would flood the plan. Cost: one triage pattern row.
- F5 Tier of membership facts. 5a leave the handler declared at `full` (pick); 5b declare at `extended`. Reason: scope; the intake is about correctness, not availability.

## What each pick could break or invite

- R1 Big sites: `all_inlinks.csv` is 9,138 rows for 57 pages; the script must stream (repo has `countCsvRows` streaming precedent), and a prose handler could never do this, which is why 2b stays rejected.
- R2 Sitemap index files: Source varies per child sitemap; the Destination union is still right. Do not add "in multiple sitemaps" facts now.
- R3 URL identity: Destination equals the crawled `Address` exactly in g2b (57/57). A sitemap `<loc>` that redirects appears as its 3xx row in `Internal:All`, so "redirected URL in sitemap" is emitted correctly. Unknown: sitemap URLs SF refused to crawl (robots) may lack rows (fog).
- R4 A future profile that turns off Crawl Linked XML Sitemaps silently empties membership; F4 4a makes that visible instead of wrong.
- R5 Fixture `triage-rule-edges/raw/all_inlinks.csv` is header-only; under 1a the orphan fact vanishes unless 10 `XML Sitemap` rows are added. The recording must be re-captured, never hand-patched (standing design line 15). Paid `claude -p` session, 570 s precedent, needs a grant.
- R6 `test/ingest-recording.test.ts` asserts `source_file` contains `sitemaps_all.csv` (line 275); flips to `all_inlinks.csv`. `integrations/tests/seo-spider-subroutines.test.ts` lines 408-413 require the `sitemaps` row to mention orphan and `Inlinks`; the rewritten row or the moved text must keep that or the test moves with it.
- R7 Downstream attribution: remediation items and the intake's log cite `sitemaps_all.csv`; the mapper's `source_file` fixes this for new runs only.

## Practitioner questions, pitfalls, external operations

- Q1 Why do two 24.3 runs on the same profile hash differ (58 of 152 vs 555 of 555)? The shape consistent with all three bundles: `Sitemaps:All` lists every page-like internal URL (HTML, PDF, redirects, the sitemap itself) and omits image/CSS/JS rows; g2b has no non-HTML pages, so 58 looked like membership. The intake's Crawl Analysis hypothesis is unneeded but not excluded. Does not change the fix.
- Q2 Is `Inlinks` in `Internal:All` inflated by sitemap rows? No: homepage `Inlinks` 115 = 115 `Hyperlink` rows; the 117 total adds 1 `XML Sitemap` + 1 `HTML Canonical`. The orphan rule (Inlinks 0 and in sitemap) stands.
- Q3 Does the facemedstore raw bundle exist for the leaf as a second real fixture? It is not in this tree (origin repo not local).
- External operations: under 3a none against Screaming Frog. One fresh recorded analysis session through `capture-page-inventory-ingest.ts` because the ingest instructions change (model-facing input), run under an operator grant before handoff. Under 3b or 1b, add one real `seo-spider pull` proof plus grant.

## Evidence (all read 2026-11-04)

- E1 better-than-training: `kit/fixtures/modernmedicalfl-g2b-full/raw/`: `sitemaps_all.csv` 58 rows = 57 `XML Sitemap` destinations + `sitemap.xml`; `internal_all.csv` 152 rows, 94 non-HTML absent from the sitemap export; Link Score and near-duplicate columns empty (no Crawl Analysis). Manifest `sf_version` 24.3, `config_sha256` equals the current `profiles/technical-audit-v1.seospiderconfig` hash.
- E2 better-than-training: `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/.../raw/`: 26 HTML pages = 26 `sitemaps_all` rows, 0 `XML Sitemap` inlink rows (sitemap not crawled; version unknown).
- E3 better-than-training: `subroutines/validation/spider-findings-ingest.md`, Handler Registry `sitemaps` row and Process step 5; `scripts/lib/ingest-registry.ts` `parseIngestRegistry` makes that table the completeness authority (selector cell drives `check-ingest-input-completeness.ts`).
- E4 better-than-training: `integrations/seo-spider/shared.ts` `EXPORT_TIER_FLAGS` and `buildScreamingFrogCommand`: `Links:All Inlinks` at `extended`, `Sitemaps:All` at `full`; no crawl-analysis flag is passed.
- E5 better-than-training: `scripts/capture-page-inventory-ingest.ts` header: the handler runs inside one `claude -p` session; `issues/chart/spider-triage-rows/forks/live-proof.md` Charting proof: 570 s, grant-gated.
- E6 practitioner (intake): 555 vs 449, 449 `XML Sitemap` rows match the live sitemap, true non-indexable count 10.
- E7 better-than-training (SF user guide, tabs page, fetched 2026-11-04): "The Sitemaps tab shows all URLs discovered in a crawl"; "A 'Crawl Analysis' will also need to be performed at the end of the crawl to populate some of the filters"; the `All` filter is undocumented there.
- E8 model-knowledge: SF's crawl-analysis list names the Sitemaps filters (URLs in/not in Sitemap, Orphan URLs, Non-Indexable in Sitemap); `Inlinks` counts hyperlinks only.

## Fog

- The facemedstore `raw/` is not local, so Q1 cannot be settled; it affects only the explanation, not the fix.
- Profile booleans (Crawl Linked XML Sitemaps, auto-analyse) sit in Java-serialized `.seospiderconfig`; only key names are readable. Both 24.3 runs prove sitemap crawling is on in practice.
- Whether an `XML Sitemap` inlink row exists for a sitemap URL SF could not fetch (robots-blocked, timeout). If not, 1a undercounts bad sitemap URLs in that one case.
- Whether a triage row for the F4 site-level fact counts as a scope widening under the chart's locks.
