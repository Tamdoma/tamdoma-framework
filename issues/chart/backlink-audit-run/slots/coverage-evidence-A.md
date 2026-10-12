# Coverage evidence notes, Slot A

Read 2026-10-12. Pick formed before reading B's notes. S = `.claude/skills/test-audit-backlink-portfolio/`. RP = `/home/ivan/Work/mutual/United Comfort Group/Robert B Payne/` (read-only).

## Pick: count live pages from the crawl's full page list, at any depth, matching vocabulary as words
Candidates come from the technical crawl's full internal page export, not from diagnostic findings. Only HTML pages with status 200 that are indexable count, at any path depth. The crawl is reached through the selected pack's recorded provenance (cross-audit-identity 1a). The sitemap source applies the same depth rule. A page matches a cluster when a vocabulary term appears as whole words in the URL path, with hyphens read as spaces. The finding records the source and crawl date. Recommendations say "no live page found in the <date> crawl", never "the site has no page".

Reason: today's rule gives wrong client advice on real data. Coverage keeps only apex and first-level addresses from findings (`S/subroutines/analysis/service-page-coverage.md` Sourcing 1) and matches whole path segments against vocabulary tokens (Token Matching). RP's crawl export `seo/robertbpayne-com/crawls/2026.04.20.04.38.43/raw/internal_all.csv` has 145 live indexable HTML pages, and 117 of them sit two levels deep, including `/air-conditioning/repair/`, `/heating/furnaces/` and `/heating/oil-delivery/`. RP's vocabulary clusters, today's rule versus a word match over all live pages:

| Cluster | Today | All live pages |
|---|---|---|
| air-conditioning | 1 | 18 |
| heating | 1 | 27 |
| oil-delivery | 0 | 4 |
| indoor-air-quality | 0 | 6 |

Today would tell the client to add oil-delivery and indoor-air-quality pages that exist. Findings list problem URLs only: RP's shallow findings include 2 URLs that aren't live indexable pages (for example 404 `/toys-for-tots/`), and a clean page with no issue would never appear.

Cost: coverage reads one more file from the crawl folder through declared provenance. The match rule changes. Fixture and proof run on the RP-shaped export.

## Rejected
- Keep findings URLs and only drop 404s: a page with no problems still never appears.
- Sitemap only: sitemaps are often incomplete, and the crawl already exists.

## Pitfalls
- Location pages counting as service pages, like `/service-area/fredericksburg-va/`: vocabulary words decide the match, and location tokens are not cluster vocabulary.
- Crawl too old: the crawl date is shown, not hidden.
- Pack without reachable crawl provenance (legacy): it falls to sitemap with a recorded reason.

## Questions not in the fork
- Should page titles also count as match evidence (for example "Oil Delivery" in Title 1) when the URL path is generic?
