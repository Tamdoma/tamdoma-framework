# Chart: seo-crawl-evidence

## Destination
Technical SEO audits report schema findings only from demonstrably captured structured data, and carry per-URL lab performance and a truthful field-data status for every eligible crawled page.

Route: lifecycle (debate no)

## Forks taken
- [Schema capture](forks/schema-capture.md): 1a approved Screaming Frog profile bound by digest, same crawl (2026-10-13).
- [Schema values](forks/schema-values.md): 2a stored page source from the same crawl, review-needed flags for ratings, hours and business entity (2026-10-13).
- [Run binding](forks/run-binding.md): 3a run-id output folder, provenance written at crawl time, skip-crawl names its run (2026-10-13).
- [Page speed source](forks/page-speed-source.md): 4a direct resumable PSI step plus CrUX API, local key (2026-10-13).
- [Speed quota](forks/speed-quota.md): 5a complete with `quota_exhausted` pages, resumable (2026-10-13).
- [Speed ranking](forks/speed-ranking.md): 7a rank by Google's published Core Web Vitals thresholds (2026-10-13).
- [Field origin](forks/field-origin.md): 6a labelled site-wide field data when a page has none (2026-10-13).

## Open forks
None.

## Fog
None.

## Off route
None.

## Handoff review
Operator 2026-10-13: "1a | 2a". Q1 1a: the plan and the shared-VPS test-crawl grants are approved. Q2 2a: debate no.
Chain: crawl-run-binding writes the run folder and `provenance.json`, read by schema-capture and page-speed-collect. schema-capture's approved-profile state is read by schema-value-flags. page-speed-collect's `pagespeed.json` is read by page-speed-ranking. No single spine command exists: ingest and triage are model-run subroutines. Each consumer leaf replays its producer's recorded real output in its own blocking tests.
Operator 2026-10-13, after the leaf reviews: "3a | 4a". Q3 3a: each test crawl deletes only the Screaming Frog instance folder its own output names, and the door's four proof folders were deleted (Test-Path False). Q4 4a: schema values are read from Screaming Frog's `Structured Data:Contains Structured Data` export instead of stored page source. Broken JSON-LD is not reported.
Handed off 2026-10-13
