# Merged map: seo-sitemap-membership (#538)

Sources: A, slots/map-B.md, slots/map-C.md, 2026-11-04.

- Cause (A,B,C): the `sitemaps` handler row in `spider-findings-ingest.md` reads presence in `sitemaps_all.csv` as membership; SF docs: the Sitemaps tab lists all discovered URLs (B F8, C E7). In the committed g2b fixture 58 export rows vs 57 `XML Sitemap` destinations (extra: sitemap.xml) (B F5, C E1).
- Q1 Membership record (B,C agree): distinct `Destination` of `all_inlinks.csv` rows with `Type = XML Sitemap`; no new SF selector, no live fetch, no Crawl Analysis. No SF call needed.
- Q2 Who computes the diff: (B) amend the model-executed handler row and re-record; (C) a deterministic mapper beside `build-page-inventory.ts` reading `all_inlinks.csv` and `internal_all.csv`, merging `sitemap-membership` findings, streaming large files (9,138 rows for 57 pages).
- Q3 `Sitemaps:All` (B,C agree): keep the selector; the row stops inferring membership.
- Q4 Absence: (C) zero `XML Sitemap` rows gives one site-scoped "no XML sitemap discovered" fact and no per-URL missing facts (mdconsultingny bundle has 0 rows); (B) a missing link export or `Type` column is a data gap; no negative membership claim when coverage is unproven.
- Q5 Missing-from-sitemap candidates (B): indexable content pages only, not scripts, styles, images or sitemap files; do not filter members by indexability before the bad-member check.
- Q6 Attribution (B,C): `source_file` names the link export; `test/ingest-recording.test.ts` flips from `sitemaps_all.csv`; `integrations/tests/seo-spider-subroutines.test.ts` requires the row to mention orphan and `Inlinks` (C R6).
- Q7 Orphan rule stays: indexable member with `Internal:All.Inlinks = 0`; XML Sitemap edges are not counted as inlinks (B Q5, C Q2 verified 115 = 115).
- Fixture and recording (B,C): `triage-rule-edges/raw/all_inlinks.csv` is header-only; add XML Sitemap rows plus indexable nonmember, non-indexable member and orphan cases; the recording must be re-captured, never hand-patched; the ingest instructions change, so one fresh `claude -p` session through `capture-page-inventory-ingest.ts` is required, under an operator grant (C R5, E5; B A1).
- External operations: no Spider call (B,C); one paid model capture (C), grant-gated.

A's proposed pick: Q1 and Q3 as agreed; Q2 C's deterministic mapper (bulk diff is not a model judgment, 4a); Q4 both: missing export or `Type` column is a data gap, zero XML Sitemap rows gives the one site-scoped fact; Q5 candidates are indexable rows with an HTML content type; one grant-gated capture.

Where slots differ: Q2 (handler amend vs mapper), Q4 (B's gap vs C's site fact; A combines).
