# Client Backlink Audit Report

## Report Header

Site: fixture-heating.test
Run: 2026-10-14T00-00-00Z
Prior run: 2026-10-13T00-00-00Z

## Executive Summary

This second audit of fixture-heating.test is compared with the run from 2026-10-13. The July 2022 burst of new links is still the only burst on record [us-8407231]. One new spam host has two independent signals and is now listed for disavow review [toxicity-tier-3] [disavow-justification-stance]. The spam host listed last time was not seen in this pull.

## What We Reviewed

We reviewed 61 backlinks and the anchor text pointing at fixture-heating.test. We compared them with 2 competitors named in the run setup and checked each link against Ahrefs signals and the toxicity rules [ahrefs-is-spam-field] [toxicity-tier-3].

## Diff vs Prior Run

Branded anchors moved from 18.0% to 16.7% of referring domains. Exact-match anchors moved from 23.6% to 25.6% [us-6285999]. One anchor, "Lakeside HVAC, AC Repair & House Generators", no longer carries the Fixture Heat name, so it now counts as exact-match instead of branded.

Two service groups changed. A heating repair group appeared, built on the anchor "Furnace Repair Springfield FS". The generator group is gone because its only anchor is no longer in the pull [us-6285999].

The link burst from July 2022 is unchanged [us-8407231]. spam-src-101.test is newly flagged. spam-src-100.test, flagged last time, was not seen in this pull. That does not mean it is clean [toxicity-tier-3].

## Portfolio Health Snapshot

| signal | prior run | this run | citation |
|---|---|---|---|
| Branded anchor share (referring domains) | 18.0% | 16.7% | [us-6285999] |
| Links graded high or critical by vendor signals | 4 | 4 | [ahrefs-is-spam-field] |
| Links in the toxic tail (Tier 1 to Tier 3) | 1 | 1 | [toxicity-tier-3] |
| Disavow upload lines | 1 | 1 | [disavow-justification-stance] |

### Finding 1

The host spam-src-101.test links to the site with the anchor "buy backlinks cheap seo links". Ahrefs flags it as spam with weak source metrics, and the toxicity rules place it in Tier 3. It is the one new line in the disavow file [toxicity-tier-3] [spam-signal-vendor-tokens] [ahrefs-is-spam-field].

### Finding 2

A burst of 18 new links appeared between 2022-07-04 and 2022-07-17, after a quiet period with a median of 0 new links per day. The same burst was on record last run. Timing alone does not show the links are bad, so the burst is recorded for context [us-8407231] [us-8577893].

### Finding 3

Branded anchors account for 16.7% of referring domains, against a competitor median of 27.5%. This is a comparison only, and the patent behind it sets no anchor mix [us-6285999].

### Finding 4

Exact-match and bare URL anchors make up 25.6% and 37.8% of referring domains. Competitors sit at 2.9% and 13.6% (median) [us-6285999].

### Finding 5

Three links from src-073.test, a sponsor page naming Fixture Heat, score high on weak source metrics alone. No second detector agrees, so they stay off the disavow file [ahrefs-url-rating] [ahrefs-domain-rating].

## Link Quality and Toxicity

Link quality reference frame: 61 links graded, 2 clean, 4 low, 51 medium, 3 high, 1 critical and 0 ungraded [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-url-rating] [ahrefs-traffic].

The toxicity rules count links in the last 90 days separately. 1 link sits in Tier 3 and none in Tier 1 or Tier 2 [toxicity-tier-1] [toxicity-tier-2] [toxicity-tier-3].

## Pages Needing Support

No page support finding is reported this run. Page coverage could not be checked because no technical SEO pack was linked to this audit. The Limitations section lists each affected cluster.

## Disavow Review

Upload advice: recommended

Nothing is uploaded automatically. The disavow file holds 1 new line, domain:spam-src-101.test. The cumulative file adds it to the 1 line already submitted on 2026-10-01, for 2 lines in total [disavow-justification-stance].

## Recommended Actions

1. Review domain:spam-src-101.test in disavow-cumulative.txt and upload the file if the review agrees. The advice is recommended because a manual action is on record [disavow-justification-stance] [toxicity-tier-3].

2. Keep the src-073.test sponsor links and look at them again next run. Vendor signals alone do not justify disavow [ahrefs-url-rating] [ahrefs-domain-rating].

## Limitations

Page coverage is unavailable for each cluster below:

- heat pump: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- ac repair: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- ductless mini split: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- heating repair: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- hvac maintenance: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- cooling: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted
- plumbing: unavailable, shared-pack-none: no technical_pack recorded; no pack consulted

Few links in this pull carry surrounding text, so the context and topicality checks found nothing to report [us-8577893] [us-7603345].

## Sources

- [us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database (patent-reference)

- [us-7603345] US 7,603,345 B2 — Detecting spam documents in a phrase based information retrieval system (patent-reference)

- [us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria (patent-reference)

- [us-8577893] US 8,577,893 B1 — Ranking based on reference contexts (patent-reference)

- [ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04 (ahrefs-signal-reference)

- [ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04 (ahrefs-signal-reference)

- [ahrefs-traffic] Ahrefs, Organic traffic metrics, retrieved 2026-05-04 (ahrefs-signal-reference)

- [ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04 (ahrefs-signal-reference)

- [toxicity-tier-1] Toxicity Rules, Tier 1 exact-match keyword review, backlink audit tiering contract (toxicity-rules)

- [toxicity-tier-2] Toxicity Rules, Tier 2 programmatic concatenation review, backlink audit tiering contract (toxicity-rules)

- [toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract (toxicity-rules)

- [spam-signal-vendor-tokens] Spam Signals, vendor-token denylist, backlink audit tiering contract (spam-signals)

- [disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03 (disavow-rules)
