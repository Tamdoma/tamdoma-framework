# Client Backlink Audit Report

## Report Header

Site: fixture-heating.test

Run: 2026-10-13T00-00-00Z

## Executive Summary

This first review sets the baseline for future runs. One link from a site that sells links is now on the disavow file, backed by two separate checks [disavow-justification-stance]. We found a burst of new links in July 2022 [us-8407231] and three weak links from a single site [ahrefs-domain-rating]. Your site has service pages for most of the services people link to, and the generator service has none in the 2026-04-20T11-40-45Z crawl.

## What We Reviewed

We reviewed 61 backlinks, 61 referring domains and 45 anchor texts pulled for fixture-heating.test. We also pulled the same data for two competitors, fixture-rival.test and fixture-rival-two.test.

## Diff vs Prior Run

Baseline run: no prior canonical pack was available for comparison.

## Portfolio Health Snapshot

| signal | summary |
|---|---|
| anchor mix | 10 of 37 legitimate anchor texts use the brand name [us-6285999] |
| link quality | 2 clean, 4 low, 51 medium, 3 high, 1 critical [ahrefs-domain-rating] |
| recent toxic links | 1 link first seen in the last 90 days, in Tier 3 [toxicity-tier-3] |
| disavow file | 1 new upload line [disavow-justification-stance] |

### Finding 1

A link from spam-src-100.test uses the anchor "buy backlinks cheap seo links". Ahrefs marks it as spam, and the source page has almost no authority or traffic. Two checks agree, so the host is on the disavow file [ahrefs-is-spam-field] [toxicity-tier-3].

### Finding 2

Between 2022-07-04 and 2022-07-17, 18 new links appeared, against a usual rate of near zero. A burst like this is worth a look, but the patent behind this check does not treat every spike as harmful [us-8407231].

### Finding 3

Three links from src-073.test are graded high: the site has Domain Rating 8 and very little traffic. Only one check flagged them, so they stay off the disavow file until a second check agrees [ahrefs-domain-rating].

### Finding 4

No page for the generator service turned up in the 2026-04-20T11-40-45Z crawl, although other sites link to you with generator wording. Add one or confirm the service is not offered.

### Finding 5

Anchors that use the brand name cover 0.1798 of your referring domains. The two competitors sit at 0.004 and 0.5455 on the same measure. We report this as context, and the source patent sets no target mix [us-6285999].

## Link Quality and Toxicity

Link quality reference frame: 61 graded links, 2 clean, 4 low, 51 medium, 3 high, 1 critical and 0 ungraded [ahrefs-url-rating].

Toxic-link tiers: 1 link was first seen inside the review window of 90 days and it sits in Tier 3. Tiers 0, 1 and 2 hold no rows [toxicity-tier-3].

## Pages Needing Support

- heat pump: 3 pages, crawl 2026-04-20T11-40-45Z
- generator: 0 pages, crawl 2026-04-20T11-40-45Z: no page found in the 2026-04-20T11-40-45Z crawl — add one or confirm the service is not offered
- ductless mini split: 1 page, crawl 2026-04-20T11-40-45Z
- hvac maintenance: 3 pages, crawl 2026-04-20T11-40-45Z
- cooling: 7 pages, crawl 2026-04-20T11-40-45Z
- plumbing: 2 pages, crawl 2026-04-20T11-40-45Z

These matched pages redirect instead of serving content:

- fix this page: https://fixture-heating.test/how-do-i-know-if-my-heat-pump-is-working-properly/ (status 301)
- fix this page: https://fixture-heating.test/air-conditioners/ (status 301)
- fix this page: https://fixture-heating.test/air-conditioners/installation/ (status 301)
- fix this page: https://fixture-heating.test/hvac-services/geothermal-heating-cooling/ (status 301)

The crawl also matched 52 image files by name. The team report lists each one.

## Disavow Review

Upload advice: recommended

Nothing is uploaded automatically. The new file adds one line, domain:spam-src-100.test, and keeps the one line from your last uploaded list. src-073.test is held back because only one check flagged it [disavow-justification-stance].

## Recommended Actions

1. Review disavow-cumulative.txt and upload it in Search Console if you agree with the spam-src-100.test line [disavow-justification-stance].
2. Check the src-073.test pages by hand before any disavow decision [ahrefs-domain-rating].
3. Add a generator service page or confirm the service is not offered.
4. Fix or retire the redirected pages listed under Pages Needing Support.

## Limitations

Service-page coverage is unavailable for this cluster:

- unavailable: ac repair: unclear-mark:https://fixture-heating.test/air-conditioning/repair/

This is a baseline run, so it has no trend data. The pull has no source-page text, so the topic match check could not run.

## Sources

[us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database

[us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

[ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04

[ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04

[ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

[toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

[disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
