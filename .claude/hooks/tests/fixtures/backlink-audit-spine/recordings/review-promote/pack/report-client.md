# Client Backlink Audit Report

## Report Header

Site: fixture-heating.test

Run: 2026-10-13T00-00-00Z

## Executive Summary

This first review sets the baseline for future runs. We found one burst of new links in July 2022 [us-8407231] and one link with anchor text that sells backlinks, which two separate checks flagged [toxicity-tier-3]. That one site is the only line in the disavow file prepared for your review [disavow-justification-stance]. We could not check service-page coverage because no technical audit pack is linked to this run.

## What We Reviewed

We reviewed 61 backlinks and 45 anchor texts pulled for fixture-heating.test, plus backlink data for two competitors: fixture-rival.test and fixture-rival-two.test.

## Diff vs Prior Run

Baseline run: no prior canonical pack was available for comparison. Run-over-run deltas start with the next run.

## Portfolio Health Snapshot

| signal | summary |
|---|---|
| anchor mix | 10 of 37 legitimate anchor texts use the brand name [us-6285999] |
| link quality | 2 clean, 4 low, 51 medium, 3 high, 1 critical [ahrefs-url-rating] |
| recent toxic links | 1 link first seen in the last 90 days, in Tier 3 [toxicity-tier-3] |
| disavow file | 1 upload line this run [disavow-justification-stance] |

### Finding 1

One site, spam-src-100.test, links to you with the anchor "buy backlinks cheap seo links". Ahrefs flags the link as spam, the site has DR 1.1 and the page has no traffic [ahrefs-is-spam-field]. The link anchor matches known link vendor wording [spam-signal-vendor-tokens]. Both checks agree, so this site is the one line in your disavow file [disavow-justification-stance].

### Finding 2

Between 2022-07-04 and 2022-07-17, 18 new links appeared, against a usual rate of near zero. A burst like this deserves a look, but the patent behind this check does not treat every spike as harmful [us-8407231].

### Finding 3

Three links from src-073.test are graded high. They are sponsor logo images on a site with DR 8 and very little traffic. Only one check flagged them, so they stay off the disavow file [ahrefs-domain-rating].

### Finding 4

Brand-name anchors cover 18.0% of your referring domains. The middle value across the two competitors is 27.5%. We report this as context. The source patent sets no target mix [us-6285999].

### Finding 5

Five of your service clusters have links only to your site and none to either competitor: AC repair, ductless mini split, generator, HVAC maintenance and heat pump. Heating repair is the reverse. One competitor has links for it and you have none [us-6285999].

## Link Quality and Toxicity

Link quality reference frame: 61 graded links, 2 clean, 4 low, 51 medium, 3 high, 1 critical and 0 ungraded [ahrefs-url-rating].

Toxic-link tiers: 1 link was first seen inside the 90 day review window. It is in Tier 3. Tiers 0, 1 and 2 hold 0 links [toxicity-tier-3].

## Pages Needing Support

We could not evaluate service-page coverage this run. The Limitations section lists each affected service cluster and the reason.

## Disavow Review

Upload advice: recommended

The disavow file holds 1 line: domain:spam-src-100.test. Nothing is uploaded automatically. The advice is recommended because this run records a manual action [disavow-justification-stance].

## Recommended Actions

Review domain:spam-src-100.test in disavow.txt and decide whether to upload it to Google Search Console [disavow-justification-stance].

Check the src-073.test sponsor pages by hand before any disavow decision about them [ahrefs-domain-rating].

## Limitations

Service-page coverage is unavailable for these clusters:

- unavailable: heat pump: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: generator: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: ductless mini split: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: ac repair: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: hvac maintenance: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: cooling: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: plumbing: shared-pack-none: no technical_pack recorded; no pack consulted

This is a baseline run, so it has no trend data. Competitor pulls reuse your service and location vocabulary, so competitor cluster counts are approximate.

## Sources

[us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

[us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database

[ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

[ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04

[ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04

[toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

[spam-signal-vendor-tokens] Spam Signals, vendor-token denylist, backlink audit tiering contract

[disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
