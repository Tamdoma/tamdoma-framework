# Client Backlink Audit Report

## Report Header

Site: fixture-heating.test

Run: 2026-10-13T00-00-00Z

## Executive Summary

This first review sets the baseline for future runs. We found one spam link that two checks agree on [toxicity-tier-3], one burst of new links in July 2022 [us-8407231], and three weak links from a single site [ahrefs-domain-rating]. The disavow file holds one line for review [disavow-justification-stance]. We could not check service-page coverage because no technical audit pack is linked to this run.

## What We Reviewed

We reviewed 61 backlinks, 61 referring domains and 45 anchor texts pulled for fixture-heating.test, plus 30 backlinks for the competitor fixture-rival-test.

## Diff vs Prior Run

Baseline run: no prior canonical pack was available for comparison.

## Portfolio Health Snapshot

| signal | summary |
|---|---|
| anchor mix | 10 of 37 legitimate anchor texts use the brand name [us-6285999] |
| link quality | 2 clean, 4 low, 51 medium, 3 high, 1 critical [ahrefs-domain-rating] |
| recent toxic links | 1 link first seen in the last 90 days, in Tier 3 [toxicity-tier-3] |
| disavow file | 1 upload line for review [disavow-justification-stance] |

### Finding 1

One link from spam-src-100.test was first seen inside the last 90 days. Ahrefs marks it as spam, the source has almost no authority or traffic, and the anchor text sells links. Two separate checks agree, so it is the only line in this run's disavow file [ahrefs-is-spam-field] [toxicity-tier-3].

### Finding 2

Between 2022-07-04 and 2022-07-17, 18 new links appeared, against a usual rate of near zero. A burst like this is worth a look, but the patent behind this check does not treat every spike as harmful [us-8407231].

### Finding 3

Three links from src-073.test are graded high: the site has Domain Rating 8 and very little traffic. Only one check flagged them, so they stay off the disavow file until a second check agrees [ahrefs-domain-rating].

### Finding 4

Exact-match anchors account for 21 of 89 referring domains for your site. For fixture-rival-test the share is 0.060976, against 0.235955 for your site. We report this as context. The source study found only weak links between anchor mix and ranking [ahrefs-anchor-study-2020-04-03].

### Finding 5

Brand-name anchors make up 10 of 37 legitimate anchor texts. We report this as context. The source patent sets no target mix [us-6285999].

## Link Quality and Toxicity

Link quality reference frame: 61 graded links, 2 clean, 4 low, 51 medium, 3 high, 1 critical and 0 ungraded [ahrefs-url-rating].

Toxic-link tiers: 1 link was first seen inside the 90-day review window. It sits in Tier 3, and Tiers 0, 1 and 2 hold no links [toxicity-tier-3].

## Pages Needing Support

We could not evaluate service-page coverage this run. The Limitations section lists each affected service cluster and the reason.

## Disavow Review

Upload advice: recommended

The disavow file lists domain:spam-src-100.test. Nothing is uploaded automatically. The three src-073.test links are held back because only one check flagged them [disavow-justification-stance].

## Recommended Actions

Review the spam-src-100.test line in disavow.txt and upload it only after an analyst confirms it [disavow-justification-stance].

Check the three src-073.test pages by hand before any disavow decision [ahrefs-domain-rating].

## Limitations

Service-page coverage is unavailable for these clusters:

- unavailable: heat pump: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: generator: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: ductless mini split: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: ac repair: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: hvac maintenance: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: cooling: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: plumbing: shared-pack-none: no technical_pack recorded; no pack consulted

This is a baseline run, so it has no trend data. The competitor comparison uses one competitor, so it is a narrow reference point.

## Sources

[us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database

[us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

[ahrefs-anchor-study-2020-04-03] Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03

[ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04

[ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04

[ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

[toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

[disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
