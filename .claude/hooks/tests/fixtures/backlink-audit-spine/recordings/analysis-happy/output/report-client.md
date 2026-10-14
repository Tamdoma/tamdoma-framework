# Client Backlink Audit Report

## Report Header

Site: fixture-heating.test

Run: 2026-10-13T00-00-00Z

## Executive Summary

This first review sets the baseline for future runs. One link from spam-src-100.test uses an anchor that advertises bought backlinks and is flagged as spam by Ahrefs, and two separate checks agree on it, so it is the one line in this run's disavow file [toxicity-tier-3]. We also found a burst of new links in July 2022 [us-8407231] and three weak links from a single site that only one check flagged [ahrefs-domain-rating]. We could not check service-page coverage because no technical audit pack is linked to this run.

## What We Reviewed

We reviewed 61 backlinks, 61 referring domains and 45 anchor texts pulled for fixture-heating.test. We also pulled 30 backlinks for one competitor, fixture-rival-test, to compare anchor patterns.

## Diff vs Prior Run

Baseline run: no prior canonical pack was available for comparison.

## Portfolio Health Snapshot

| signal | summary |
|---|---|
| anchor mix | 10 of 37 legitimate anchor texts use the brand name [us-6285999] |
| link quality | 2 clean, 4 low, 51 medium, 3 high, 1 critical [ahrefs-domain-rating] |
| recent toxic links | 1 link first seen in the last 90 days, in Tier 3 [toxicity-tier-3] |
| disavow file | 1 upload line this run [disavow-justification-stance] |

### Finding 1

On 2026-10-02 a link appeared from spam-src-100.test with the anchor "buy backlinks cheap seo links". Ahrefs marks it as spam, the site has Domain Rating 1.1 and no traffic, and the anchor matches our list of link-vendor phrases [spam-signal-vendor-tokens]. Two independent checks flag this host, so it is listed in disavow.txt for your review [ahrefs-is-spam-field].

### Finding 2

Between 2022-07-04 and 2022-07-17, 18 new links appeared, against a usual rate of near zero. Most are image links from two sites, src-065.test and src-064.test. A burst like this deserves a look, but the patent behind this check does not treat every spike as harmful [us-8407231].

### Finding 3

Three links from src-073.test are graded high: the site has Domain Rating 8 and very little traffic. Only one check flagged them, so they stay off the disavow file until a second check agrees [ahrefs-domain-rating].

### Finding 4

Your anchor profile and fixture-rival-test's look very different. 16 of your 89 referring domains link with your brand name, while 228 of the competitor's 246 referring domains use anchors our classifier files as spam. We report this as context and set no target mix [us-6285999].

### Finding 5

51 of 61 links come from pages with low URL Rating or a low Domain Rating. These are graded medium and marked for monitoring, not removal [ahrefs-url-rating].

## Link Quality and Toxicity

Link quality reference frame: 61 graded links, 2 clean, 4 low, 51 medium, 3 high, 1 critical and 0 ungraded [ahrefs-url-rating].

Toxic-link tiers: one link was first seen inside the 90-day review window and it sits in Tier 3. Tiers 0, 1 and 2 hold no links [toxicity-tier-3].

## Pages Needing Support

We could not evaluate service-page coverage this run. The Limitations section lists each affected service cluster and the reason.

## Disavow Review

Upload advice: recommended

disavow.txt holds one line, domain:spam-src-100.test, backed by two separate checks. The combined file adds it to the line you uploaded on 2026-10-01, for 2 lines in total. Nothing is uploaded automatically [disavow-justification-stance].

## Recommended Actions

Review disavow.txt and, if you agree with the spam-src-100.test line, upload disavow-cumulative.txt in Search Console. This run records a manual action, so upload advice is recommended. A new upload replaces the list already in Search Console, which is why the combined file carries both lines [disavow-justification-stance].

Check the three src-073.test pages by hand before any disavow decision on that host [ahrefs-domain-rating].

## Limitations

Service-page coverage is unavailable for these clusters:

- unavailable: heat pump: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: generator: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: ductless mini split: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: ac repair: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: hvac maintenance: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: cooling: shared-pack-none: no technical_pack recorded; no pack consulted
- unavailable: plumbing: shared-pack-none: no technical_pack recorded; no pack consulted

This is a baseline run, so it has no trend data. The competitor comparison covers one competitor and uses your service vocabulary for its anchors.

## Sources

[us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database

[us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

[ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04

[ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04

[ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

[toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

[spam-signal-vendor-tokens] Spam Signals, vendor-token denylist, backlink audit tiering contract

[disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
