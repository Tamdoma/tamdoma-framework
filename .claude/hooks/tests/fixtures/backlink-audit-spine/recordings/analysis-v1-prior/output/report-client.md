# Client Backlink Audit Report

## Report Header

Site: fixture-heating.test

Target URL: https://fixture-heating.test/

Run: 2026-10-14T00-00-00Z

Compared with: run 2026-10-13T00-00-00Z

## Executive Summary

We reviewed the links pointing to fixture-heating.test and compared them with the previous audit. Most of the profile looks the same as last time. One spam placement is new, and we recommend reviewing it for the disavow file [toxicity-tier-3] [disavow-justification-stance].

A burst of 18 new links in July 2022 is still the largest timing pattern in the profile [us-8407231]. Brand share cannot be compared directly with the previous audit, because the way brand share is counted changed between the two audits [us-6285999].

## What We Reviewed

We reviewed 61 backlinks from 90 referring domains, 45 distinct anchor texts, and the link profiles of two competitors, fixture-rival.test and fixture-rival-two.test. All link data came from the Ahrefs API.

## Diff vs Prior Run

The previous audit was saved before the brand-share counting rules changed. Brand share was 17.98% in the previous audit and is 16.67% in this one. Each number was counted under its own audit's rules, so the gap between them does not show a change in the number of branded referring domains [us-6285999].

The same July 2022 link burst on your site, and the same December 2022 burst on fixture-rival.test, appear in both audits. No burst is new and none has gone [us-8407231].

One new host, spam-src-101.test, was flagged as toxic in this window. The host flagged last time, spam-src-100.test, did not appear in this window. That does not prove it is clean [toxicity-tier-3].

Two service clusters changed shape. A second anchor joined the AC repair cluster, and a heating repair cluster appeared. The generator cluster has no exact-match anchor this time.

## Portfolio Health Snapshot

Of the 90 referring domains, 15 use your brand name, 34 use a bare URL, 23 use service keywords, 10 use generic words such as "Read more", and 8 are spam anchors. These counts describe the profile and are not a target to reach [ahrefs-anchor-study-2020-04-03].

### Finding 1

Your site picked up 18 new links between 2022-07-04 and 2022-07-17, while the 90 days before that window had a median of zero new links per day. The detector grades this window critical. The patent behind it scores link timing but does not call every burst manipulative, so these links need a manual look rather than automatic action [us-8407231].

### Finding 2

One link from spam-src-101.test uses the anchor "buy backlinks cheap seo links". It sits in Tier 3, the direct spam tier, because its anchor matches link-vendor wording [toxicity-tier-3] [spam-signal-vendor-tokens]. Ahrefs also marks this link as spam [ahrefs-is-spam-field]. Two separate checks agree, so it is the only new line in the disavow file [disavow-justification-stance].

### Finding 3

Three links from a sponsor page on src-073.test come from a page and site with very low authority and little traffic [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic]. No other check flags them, so they stay out of the disavow file and are listed for monitoring only [disavow-justification-stance].

### Finding 4

16.67% of your referring domains use your brand name. The median for the two competitors is 27.47%. This comparison is context, and the patent we rely on sets no correct brand share [us-6285999] [ahrefs-anchor-study-2020-04-03].

### Finding 5

Your site has service-keyword links in four clusters where neither competitor has any: AC Repair, Ductless Mini-Split, HVAC Maintenance, and Heat Pump [ahrefs-anchor-study-2020-04-03].

## Link Quality and Toxicity

Link quality reference frame: Ahrefs signals graded 61 target links. Of these, 2 are clean, 4 low, 51 medium, 3 high, 1 critical, and 0 ungraded [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-url-rating] [ahrefs-traffic].

The separate toxic-link review looks only at links first seen in the last 90 days. It found 1 link in that window, and it sits in Tier 3 [toxicity-tier-3].

## Pages Needing Support

We could not check which service pages exist, because this audit had no technical SEO crawl to compare against. The Limitations section lists each cluster.

## Disavow Review

Upload advice: recommended

The new disavow file has one line: domain:spam-src-101.test. The cumulative file has 2 lines: that new line plus the one line from the list you uploaded on 2026-10-01. Nothing is uploaded automatically. Please review each line before any upload [disavow-justification-stance].

## Recommended Actions

1. Review the spam-src-101.test link and, if you agree, add its line to your disavow file in Google Search Console [toxicity-tier-3] [disavow-justification-stance].
2. Keep the src-073.test sponsor links under watch. They need no action now, because only one check flags them [ahrefs-url-rating] [disavow-justification-stance].
3. Look over the 18 links from July 2022 to confirm where they came from [us-8407231].

## Limitations

Brand share from the previous audit was counted under older rules, so the 17.98% and 16.67% figures are not a like-for-like comparison [us-6285999].

A host that is no longer flagged was not seen in this window. That is not evidence that it is clean [toxicity-tier-3].

Service-page coverage was unavailable for every cluster. Reason for each:

- heat pump: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- ac repair: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- ductless mini split: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- heating repair: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- hvac maintenance: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- cooling: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- plumbing: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted

## Sources

### patent-reference

- [us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database
- [us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

### data-studies

- [ahrefs-anchor-study-2020-04-03] Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03

### ahrefs-signal-reference

- [ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04
- [ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04
- [ahrefs-traffic] Ahrefs, Organic traffic metrics, retrieved 2026-05-04
- [ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

### toxicity-rules

- [toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

### spam-signals

- [spam-signal-vendor-tokens] Spam Signals, vendor-token denylist, backlink audit tiering contract

### disavow-rules

- [disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
