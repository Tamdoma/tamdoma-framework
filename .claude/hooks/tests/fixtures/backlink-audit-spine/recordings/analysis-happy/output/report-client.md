# Client Backlink Audit Report

## Report Header

Site: fixture-heating.test

Run: 2026-10-13T00-00-00Z

## Executive Summary

This is the first audit run for fixture-heating.test, so there is no earlier report to compare against. We found one burst of new links in July 2022 [us-8407231], three weak sponsor links that need a manual look [ahrefs-url-rating], and no links that meet the bar for a disavow file this run [disavow-justification-stance].

## What We Reviewed

We reviewed 60 links, 45 distinct anchor texts, and one competitor, fixture-rival.test. We checked link quality from Ahrefs fields [ahrefs-is-spam-field], link timing, anchor mix, and disavow posture.

## Diff vs Prior Run

Baseline run: no prior canonical pack was available for comparison.

## Portfolio Health Snapshot

| signal | summary |
|---|---|
| links reviewed | 60 |
| anchor texts reviewed | 45 |
| links graded high or critical | 3 |
| links in the toxicity window | 0 |
| disavow lines written | 0 |

### Finding 1

18 new links appeared between 2022-07-04 and 2022-07-17, where the site normally gains close to none per day [us-8407231] [us-8577893]. Most came from pages on src-065.test. A spike alone is not proof of a problem, but it is worth confirming how these links were placed [us-8407231].

### Finding 2

Three links from src-073.test scored high on the Ahrefs signals: the site has a Domain Rating of 8, the pages have URL Ratings below 10, and traffic is low [ahrefs-domain-rating] [ahrefs-url-rating] [ahrefs-traffic]. They look like sponsor logo links. No other check flagged this host, so we did not add it to the disavow file.

### Finding 3

10 of 37 legitimate anchor texts use the brand name. The competitor has 0 of 9 [us-6285999]. We report this as context only. The source patent does not set a right number for branded anchors [us-6285999].

### Finding 4

Exact-match anchors make up 0.3333 of the site's anchor texts, compared with 0.2333 for the competitor. The site also has links for 5 service groups where the competitor has none: AC Repair; Ductless Mini-Split; Generator; HVAC Maintenance; Heat Pump. Ahrefs found only weak links between anchor mix and rankings, so neither number is a goal [ahrefs-anchor-study-2020-04-03].

### Finding 5

51 followed links come from pages with low URL Rating, mostly on src-065.test [ahrefs-url-rating]. These are flagged for monitoring, not removal.

## Link Quality and Toxicity

Link quality reference frame: 60 links were graded. 2 clean, 4 low, 51 medium, 3 high, 0 critical, and 0 ungraded [ahrefs-no-spam-score-note].

The separate toxic-link check looks only at links first seen in the last 90 days. No links fall in that window, so every tier is empty [toxicity-tier-0].

## Pages Needing Support

We could not check which service groups have a matching page on the site, because the technical SEO audit for this site is not available yet. The groups are listed under Limitations.

## Disavow Review

No disavow candidates identified this run.

Upload advice: recommended

Nothing is uploaded automatically. One host, src-073.test, was flagged by the Ahrefs signal check only and was held back [ahrefs-url-rating].

## Recommended Actions

No disavow candidates identified this run.

1. Review the three src-073.test sponsor links by hand before any disavow decision [ahrefs-url-rating] [disavow-justification-stance].

2. Confirm how the July 2022 links from src-065.test were placed before treating them as a coordinated surge [disavow-justification-stance].

## Limitations

This is a baseline run, so there are no trends yet. Competitor counts use this site's service and location terms. Page coverage was unavailable for every service group:

- heat pump: unavailable, shared-pack-missing-findings: no findings.json at .temp/backlink-spine-capture/absent-pack
- generator: unavailable, shared-pack-missing-findings: no findings.json at .temp/backlink-spine-capture/absent-pack
- ductless mini split: unavailable, shared-pack-missing-findings: no findings.json at .temp/backlink-spine-capture/absent-pack
- ac repair: unavailable, shared-pack-missing-findings: no findings.json at .temp/backlink-spine-capture/absent-pack
- hvac maintenance: unavailable, shared-pack-missing-findings: no findings.json at .temp/backlink-spine-capture/absent-pack
- cooling: unavailable, shared-pack-missing-findings: no findings.json at .temp/backlink-spine-capture/absent-pack
- plumbing: unavailable, shared-pack-missing-findings: no findings.json at .temp/backlink-spine-capture/absent-pack

## Sources

patent-reference:

- [us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

- [us-8577893] US 8,577,893 B1 — Ranking based on reference contexts

- [us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database

data-studies:

- [ahrefs-anchor-study-2020-04-03] Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03

ahrefs-signal-reference:

- [ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04

- [ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

- [ahrefs-traffic] Ahrefs, Organic traffic metrics, retrieved 2026-05-04

- [ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04

- [ahrefs-no-spam-score-note] Ahrefs, No predefined numeric spam score note, retrieved 2026-05-04

toxicity-rules:

- [toxicity-tier-0] Toxicity Rules, Tier 0 clean residual, backlink audit tiering contract

disavow-rules:

- [disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
