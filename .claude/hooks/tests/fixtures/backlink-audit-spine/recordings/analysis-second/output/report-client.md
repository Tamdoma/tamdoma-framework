# Client Backlink Audit Report

## Report Header

Site: fixture-heating.test

Run: 2026-10-14T00-00-00Z

## Executive Summary

Compared with the 2026-10-13 review, brand-name anchors cover one fewer referring domain and service keyword anchors cover two more [us-6285999]. The burst of new links from July 2022 is still in the data [us-8407231]. One new site, spam-src-101.test, links to you with anchor text that sells backlinks, and two separate checks flagged it [toxicity-tier-3]. It replaces spam-src-100.test, which is gone from this pull, as the only line in the disavow file prepared for your review [disavow-justification-stance]. We could not check service-page coverage because no technical audit pack is linked to this run.

## What We Reviewed

We reviewed 61 backlinks and 45 anchor texts pulled for fixture-heating.test, plus backlink data for two competitors: fixture-rival.test and fixture-rival-two.test.

## Diff vs Prior Run

Compared with the 2026-10-13 run:

- Brand-name referring domains went from 16 to 15 and service keyword referring domains went from 21 to 23. Total referring domains went from 89 to 90 [us-6285999].
- Brand share went from 18.0% to 16.7%. The competitor middle value stayed at 27.5% [us-6285999].
- Heating repair is a new service cluster with 2 links. The generator cluster is gone because the "Whole Home Generators" anchor no longer appears [us-6285999].
- The July 2022 link burst and one competitor burst from December 2022 appear in both runs. No new burst appeared [us-8407231].
- spam-src-101.test is newly flagged and spam-src-100.test is no longer flagged [toxicity-tier-3].
- Service-page coverage was unavailable in both runs.

## Portfolio Health Snapshot

| signal | summary |
|---|---|
| anchor mix | 9 of 37 legitimate anchor texts use the brand name [us-6285999] |
| link quality | 2 clean, 4 low, 51 medium, 3 high, 1 critical [ahrefs-url-rating] |
| recent toxic links | 1 link first seen in the last 90 days, in Tier 3 [toxicity-tier-3] |
| disavow file | 1 upload line this run [disavow-justification-stance] |

### Finding 1

One site, spam-src-101.test, links to you with the anchor "buy backlinks cheap seo links". Ahrefs flags the link as spam, the site has DR 1.1 and the page has no traffic [ahrefs-is-spam-field]. The link anchor matches known link vendor wording [spam-signal-vendor-tokens]. Both checks agree, so this site is the one line in your disavow file [disavow-justification-stance].

### Finding 2

Between 2022-07-04 and 2022-07-17, 18 new links appeared, against a usual rate of near zero. This burst was also in the prior review. A burst like this deserves a look, but the patent behind this check does not treat every spike as harmful [us-8407231].

### Finding 3

Three links from src-073.test are graded high. They are sponsor logo images on a site with DR 8 and very little traffic. Only one check flagged them, so they stay off the disavow file [ahrefs-domain-rating].

### Finding 4

Brand-name anchors cover 16.7% of your referring domains, down from 18.0% in the prior review. The middle value across the two competitors is 27.5%. We report this as context. The source patent sets no target mix [us-6285999].

### Finding 5

Four of your service clusters have links only to your site and none to either competitor: AC repair, ductless mini split, HVAC maintenance and heat pump. Heating repair now has 2 links to your site and 1 to a competitor [us-6285999].

## Link Quality and Toxicity

Link quality reference frame: 61 graded links, 2 clean, 4 low, 51 medium, 3 high, 1 critical and 0 ungraded [ahrefs-url-rating].

Toxic-link tiers: 1 link was first seen inside the 90 day review window. It is in Tier 3. Tiers 0, 1 and 2 hold 0 links [toxicity-tier-3].

## Pages Needing Support

We could not evaluate service-page coverage this run. The Limitations section lists each affected service cluster and the reason.

## Disavow Review

Upload advice: recommended

The disavow file holds 1 line: domain:spam-src-101.test. Nothing is uploaded automatically. The advice is recommended because this run records a manual action [disavow-justification-stance].

## Recommended Actions

Review domain:spam-src-101.test in disavow.txt and decide whether to upload it to Google Search Console [disavow-justification-stance].

Check the src-073.test sponsor pages by hand before any disavow decision about them [ahrefs-domain-rating].

## Limitations

Service-page coverage is unavailable for these clusters:

- unavailable: heat pump: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: ac repair: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: ductless mini split: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: heating repair: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: hvac maintenance: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: cooling: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: plumbing: shared-pack-none: no technical_pack recorded; no pack consulted

Trend data covers two runs only. Competitor pulls reuse your service and location vocabulary, so competitor cluster counts are approximate.

## Sources

[us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

[us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database

[ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

[ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04

[ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04

[toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

[spam-signal-vendor-tokens] Spam Signals, vendor-token denylist, backlink audit tiering contract

[disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
