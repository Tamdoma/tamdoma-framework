# Client Backlink Audit Report

## Report Header

Site: fixture-heating.test
Run: 2026-10-13T00-00-00Z
Data pulled: 2026-10-13T00:00:00Z

## Executive Summary

This is the first audit of fixture-heating.test, so it sets the baseline for later runs. We found one burst of new links in July 2022 [us-8407231] and one spam link that is ready for disavow review [toxicity-tier-3]. Branded anchors make up a smaller share of links than the median of the two competitors we compared [us-6285999].

## What We Reviewed

We reviewed 61 backlinks to https://fixture-heating.test/ and 45 distinct anchor texts. We also reviewed the links of 2 competitors: fixture-rival-test and fixture-rival-two-test.

## Diff vs Prior Run

Baseline run: no prior canonical pack was available for comparison, so this run records current values only and shows no run-over-run deltas.

## Portfolio Health Snapshot

| anchor type | referring domains | share |
|---|---:|---:|
| branded | 16 | 18.0% |
| exact match | 21 | 23.6% |
| generic | 10 | 11.2% |
| naked url | 34 | 38.2% |
| other spam | 8 | 9.0% |

### Finding 1

18 new links appeared between 2022-07-04 and 2022-07-17. Before that window the site gained almost no links per day. Fast link growth can be normal, for example after press coverage, so we list it for review and do not treat it as a penalty [us-8407231].

### Finding 2

One link from spam-src-100.test uses the anchor "buy backlinks cheap seo links". Ahrefs marks it as spam, and the source site has very low authority. It is in Tier 3 and is the only new line in the disavow file [toxicity-tier-3] [ahrefs-is-spam-field] [disavow-justification-stance].

### Finding 3

Branded anchors account for 18.0% of referring domains. The competitor median is 27.5%, from 0.4% for fixture-rival-test and 54.5% for fixture-rival-two-test [us-6285999].

### Finding 4

Exact-match anchors account for 23.6% of referring domains, against a competitor median of 3.0%. Naked-URL anchors account for 38.2%, against 13.6% [ahrefs-anchor-study-2020-04-03].

### Finding 5

Three sponsor-page links from src-073.test grade high on weak-source signals. No other check flagged them, so they stay out of the disavow file [ahrefs-url-rating] [disavow-justification-stance].

## Link Quality and Toxicity

Link quality reference frame: 61 graded links, 2 clean, 4 low, 51 medium, 3 high, 1 critical and 0 ungraded [ahrefs-is-spam-field].

Toxic-link tiers within the 90-day window: Tier 0 0, Tier 1 0, Tier 2 0 and Tier 3 1 [toxicity-tier-3].

## Pages Needing Support

We could not check service-page coverage in this run, because no technical SEO crawl was linked to it. The Limitations section lists each affected service cluster.

## Disavow Review

Upload advice: recommended

Nothing is uploaded automatically. The disavow file has 1 new line, for spam-src-100.test. The cumulative file adds the 1 line you uploaded on 2026-10-01, for 2 lines in total [disavow-justification-stance].

## Recommended Actions

1. Review the line `domain:spam-src-100.test` in `disavow-cumulative.txt`, then upload the file to Google Search Console if you agree with it [disavow-justification-stance].
2. Check the links gained between 2022-07-04 and 2022-07-17 against any campaigns or press from that period [us-8407231].
3. Leave the src-073.test sponsor links in place unless another check flags them [ahrefs-url-rating].

## Limitations

This is a baseline run, so it shows no trends. Coverage was unavailable for every service cluster:

- heat pump: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- generator: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- ductless mini split: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- ac repair: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- hvac maintenance: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- cooling: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- plumbing: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted

One competitor brand name, "Fixture Rival", was taken from that competitor's own host and anchor text.

## Sources

### patent-reference

- [us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database
- [us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

### data-studies

- [ahrefs-anchor-study-2020-04-03] Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03

### ahrefs-signal-reference

- [ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04
- [ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

### toxicity-rules

- [toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

### disavow-rules

- [disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
