# Orphan found only in the sitemap

## Question

Q1. What severity and fixability does an indexable URL found only in the sitemap get, and which category owns it when an `inlinks` zero-inlinks finding exists for the same URL?

### Carries

- Intake #330 (SF-0149 `/blog/`, fact `orphan_url_only_found_in_sitemap`).
- [table-shape](table-shape.md) taken: merged rule table, existing values preserved.

## Findings

- Severity already rates the pattern `warning` under `sitemap-membership`; the `inlinks` rows rate zero inlinks `warning` and split fixability: obvious orphan from missing navigation `auto-fixable`, linking strategy `review-needed`. (A,B,C)
- The ingest `sitemaps` handler row in `spider-findings-ingest.md` states only non-indexable-in-sitemap and missing-from-sitemap facts; no handler states how the orphan fact is produced (sitemap URL with zero `Inlinks` in `Internal:All`). (C, confirmed by A)
- Outside: Screaming Frog's orphan tutorial (https://www.screamingfrog.co.uk/seo-spider/tutorials/find-orphan-pages/, read 2026-10-21) says sitemap-only URLs need internal links unless intentionally unlinked, and broken or redirecting ones are cleaned from the sitemap; Google's crawlable-links page says important pages need an incoming internal link (https://developers.google.com/search/docs/crawling-indexing/links-crawlable). Practitioner tier (vendor tutorial). (B,C)
- Options: 2a `warning` + `review-needed` only (A,B); 2b same fixability split as the `inlinks` orphan rows, one plan item per URL (C); 2c move the fact to `inlinks` at ingest and delete the sitemap clause (C option; new ingest join, already-emitted packs stay unclassified).
- Pitfalls: guidance that reads as a sitemap edit lets a fixer hide the page by removing it from the sitemap (C); the same URL counted under two categories inflates warnings, the harm #330 reports (C).

## Taken

A's pick (autopilot, 2026-10-21): 2b.

Reason: one site fact gets one fixability rule. The orphan-only-in-sitemap row keeps `warning` and takes the same fixability split as the existing `inlinks` orphan rows; the guidance says add an internal link from a relevant page and keep the URL in the sitemap, removing it only when the page is unwanted; a URL carrying both the sitemap orphan fact and an `inlinks` zero-inlinks fact is one plan item under `sitemap-membership`. The ingest `sitemaps` handler row states the orphan fact: a sitemap URL whose `Internal:All` `Inlinks` is 0.

Rejected: 2a, gives the same URL two fixabilities depending on category and changes nothing about the existing `inlinks` split; 2c, new ingest routing and stale packs for no gain over 2b.

Standing dissent: none recorded after rebuttal (A and B had leaned 2a; C's rebuttal showed the split mismatch).
