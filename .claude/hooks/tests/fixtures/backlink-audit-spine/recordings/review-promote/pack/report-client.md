# Backlink Audit Report: fixture-heating.test

## Report header

Site: https://fixture-heating.test/<br>
Run: 2026-10-13T00-00-00Z<br>
Data pulled: 2026-10-13

## Executive summary

This first audit of fixture-heating.test found no links that need to be disavowed now. The link profile has one clear event: a burst of 18 new links in July 2022 after a quiet period. That burst is old and is shown here for context, not as proof of harm [us-8407231].

Most links come from sites with modest authority. Three links from one site, src-073.test, scored weakest on the Ahrefs data, but no second check agreed, so we are holding them for review instead of disavowing them [ahrefs-url-rating] [disavow-justification-stance].

## What we reviewed

We reviewed 45 anchor texts, 60 individual links and 60 linking domains for fixture-heating.test, pulled from the Ahrefs API. We also pulled 30 links for one competitor, `fixture-rival-test`, to compare how the two link profiles are built.

## Diff vs prior run

This is the first audit for this site, so there is no earlier run to compare against. The numbers in this report become the starting point for the next audit.

## Portfolio health snapshot

| measure | value |
|---|---:|
| Anchor texts reviewed | 45 |
| Brand-name anchors | 10 |
| Service-keyword anchors | 15 |
| Bare URL anchors | 5 |
| Generic anchors | 7 |
| Spam-pattern anchors | 8 |
| Links graded | 60 |
| Links in the toxic tiers | 0 |
| Disavow lines written | 0 |

### Finding 1

New links arrived in a short burst between 2022-07-04 and 2022-07-17: 18 links in 14 days, after 90 days with almost no new links. Our surge check rates this window as critical because the jump is so sharp. Google's link history patents describe changes in link rate as something search engines can measure, but they do not say a spike is harmful by itself [us-8407231] [us-8577893]. The burst is more than four years old, so we treat it as history to watch, not a problem to fix.

### Finding 2

Three links from src-073.test scored `high` on the Ahrefs signals: the linking pages have low URL Rating, the site has low Domain Rating and little traffic [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic]. No other check flagged this site. Our rule is that a site needs two independent signals before it goes into a disavow file, so src-073.test is held for review [disavow-justification-stance].

### Finding 3

51 of the 60 links are graded `medium`. These are followed links from pages or sites with low Ahrefs ratings or little traffic [ahrefs-url-rating] [ahrefs-domain-rating]. None of them is marked as spam by Ahrefs [ahrefs-is-spam-field]. They are worth watching over time, but they do not call for action today.

### Finding 4

Compared with `fixture-rival-test`, more of fixture-heating.test's anchors use the brand name (22.2% of anchor texts against 0.0%). Service keyword anchors are 33.3% against 23.3%. These numbers describe the two sites. Published anchor research shows weak links between anchor shares and rankings, so we do not set a target for them [ahrefs-anchor-study-2020-04-03].

### Finding 5

No additional material finding identified for this slot.

## Link quality and toxicity

Link quality reference frame: 60 links were graded on Ahrefs data. 2 are clean, 4 low, 51 medium, 3 high, 0 critical and 0 ungraded [ahrefs-is-spam-field] [ahrefs-domain-rating].

A separate toxic link check sorts recent links into four tiers. It found 0 links in any tier within the last 90 days [toxicity-tier-1] [toxicity-tier-3].

## Pages needing support

We could not check which service pages exist on the site for this run, so this section lists no page gaps. The limitations section names each service group affected.

## Disavow review

No disavow candidates identified this run.

Upload advice: recommended

The advice is "recommended" because a manual action was recorded for this site. With no candidates, there is nothing to upload from this run. Nothing is ever uploaded automatically [disavow-justification-stance].

## Recommended actions

No disavow candidates identified this run.

Confirm the recorded manual action in Google Search Console, since that record is what drives the upload advice [disavow-justification-stance]. Keep src-073.test on the review list and check it again in the next audit [ahrefs-url-rating].

## Limitations

Service page coverage could not be checked for any service group. Each group is listed with the reason the check was unavailable:

- heat pump: unavailable, `shared-pack-none: no technical_pack recorded; no pack consulted`
- generator: unavailable, `shared-pack-none: no technical_pack recorded; no pack consulted`
- ductless mini split: unavailable, `shared-pack-none: no technical_pack recorded; no pack consulted`
- ac repair: unavailable, `shared-pack-none: no technical_pack recorded; no pack consulted`
- hvac maintenance: unavailable, `shared-pack-none: no technical_pack recorded; no pack consulted`
- cooling: unavailable, `shared-pack-none: no technical_pack recorded; no pack consulted`
- plumbing: unavailable, `shared-pack-none: no technical_pack recorded; no pack consulted`

The linking pages in this pull carry no page text, so we could not test whether each linking site matches the topic of its anchor [us-7603345]. The competitor was read with fixture-heating.test's service vocabulary, so its keyword counts may be off if it offers different services.

## Sources

Kit `patent-reference`:

[us-7603345] US 7,603,345 B2 — Detecting spam documents in a phrase based information retrieval system

[us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

[us-8577893] US 8,577,893 B1 — Ranking based on reference contexts

Kit `data-studies`:

[ahrefs-anchor-study-2020-04-03] Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03

Kit `ahrefs-signal-reference`:

[ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04

[ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04

[ahrefs-traffic] Ahrefs, Organic traffic metrics, retrieved 2026-05-04

[ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

Kit `toxicity-rules`:

[toxicity-tier-1] Toxicity Rules, Tier 1 exact-match keyword review, backlink audit tiering contract

[toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

Kit `disavow-rules`:

[disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
