# Brief: sitemap-membership-mapper

## What

Technical SEO ingest takes sitemap membership from the Screaming Frog link export, not from `sitemaps_all.csv`. One deterministic mapper beside `build-page-inventory.ts` reads the discovered link export (`all_inlinks` or `links_all_inlinks`; rows with `Type = XML Sitemap`, membership = distinct `Destination`) and `internal_all.csv`, and is the only producer of `sitemap-membership` findings: members that are non-indexable or not 200, members with no `Internal:All` row (reported from the link row's `Status Code` and `Crawlability`), indexable HTML pages (media type before any `;` is `text/html`) that are not members, and orphans (indexable members with `Inlinks` 0). Each finding cites the link export as its `source_file`. A missing link export (where it is not promised), a missing `Type` column or zero XML Sitemap rows yields a `data_not_available` gap and no per-URL absence claim; a full-tier bundle missing the promised export keeps today's preflight stop. The `sitemaps` registry row keeps the `Sitemaps:All` selector and stops producing membership facts; the ingest session runs the mapper.

## Why

In a full-tier Screaming Frog 24.3 crawl of facemedstore.com, `sitemaps_all.csv` held 555 rows (every internal HTML page, redirects, fonts, PDFs and the sitemap itself) while the live sitemap listed 449 URLs. Read as membership, the run would report 103 non-indexable URLs in the sitemap instead of 10 and could never report an indexable page missing from it; the findings also cite the wrong file (Tamdoma/tamdoma-framework#538). The committed g2b bundle shows the same gap (58 export rows, 57 XML Sitemap destinations).

## Done-criteria

1. On the committed g2b full bundle the mapper reports exactly the 57 XML Sitemap destinations as members, does not report `sitemap.xml` (`application/xml`) as missing, and its findings cite the link export; on the base the ingest contract reads 58.
2. On the triage-rule-edges bundle, with XML Sitemap rows and cases added, the mapper emits a non-indexable member, an indexable HTML nonmember as missing, an orphan once, excludes a non-member non-indexable page and non-HTML assets from missing, reports a member with no `Internal:All` row as a bad member from the link row, and matches `text/html; charset=utf-8`; the existing orphan and description-length cases still hold.
3. Direct mapper calls with no link export, a link export without `Type`, and zero XML Sitemap rows each yield one `data_not_available` gap naming the mapper and no per-URL membership finding; integrated ingest keeps the existing full-tier stop for a missing promised link export, and lower tiers reach the mapper's gap path. (B,C)
4. No other ingest handler emits `sitemap-membership` findings; the registry row for `sitemaps` and the instructions that read it state the new source and still describe the orphan rule.
5. From a clean, committed leaf HEAD, `capture-page-inventory-ingest.ts` (unchanged) captures triage-rule-edges into `/tmp/sitemap-membership-capture/triage-rule-edges` under this leaf's grant; the canonical recording directory is replaced by the complete generated directory without edits, and its recorded findings carry the mapper's membership facts with the link export as `source_file`. The g2b and pack-selection recordings are reused unchanged. (B,C)
