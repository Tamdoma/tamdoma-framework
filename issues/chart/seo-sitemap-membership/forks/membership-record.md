# Sitemap membership record

## Question

1. Which record states membership? 1a (rec) distinct `Destination` of `all_inlinks.csv` rows with `Type = XML Sitemap`; 1b a new SF selector; 1c fetch live XML; 1d force Crawl Analysis.
2. Who computes it? 2a (rec) one deterministic mapper, sole producer of `sitemap-membership` findings; 2b amend the model handler row.
3. What happens without membership evidence? 3a (rec) a missing link export, missing `Type` column or zero XML Sitemap rows is a data gap, with no per-URL negative claim; 3b a site-scoped "no sitemap" finding.
4. Which pages can be "missing from sitemap"? 4a (rec) indexable rows whose media type (before any `;`) is `text/html`.
5. The `Sitemaps:All` export? 5a (rec) keep the selector; the row stops inferring membership.

### Carries

Signposts (forks/signposts.md, Taken): 4a structured records decide; removing over adding; 5a no client `.spec`, recordings re-captured never hand-patched, paid model launches only under an operator-approved bounded grant.

## Findings

Merged: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.

- (A,B,C) `spider-findings-ingest.md` `sitemaps` row reads presence in `sitemaps_all.csv` as membership. SF user guide (Tabs page, fetched 2026-11-04): the Sitemaps tab shows all URLs discovered in a crawl. Committed g2b bundle: 58 export rows vs 57 `XML Sitemap` destinations (extra: sitemap.xml); intake: 555 vs 449.
- (B,C) `integrations/seo-spider/shared.ts` `EXPORT_TIER_FLAGS`: `Links:All Inlinks` already exported; no Spider change needed.
- (C) A bulk set diff (9,138 inlink rows for 57 pages) is where a model session miscounts; `build-page-inventory.ts` is the in-repo precedent for a deterministic mapper (required columns, `data_not_available` with its handler name, exit 0). (B) a mapper must be the sole producer, or duplicate or conflicting facts remain.
- (B) Zero XML Sitemap rows do not prove no sitemap (an empty or uncrawled sitemap looks the same); `triage-rule-edges/raw/all_inlinks.csv` is header-only although `sitemaps_all.csv` has ten rows.
- (C) Real exports write `text/html; charset=utf-8`; `build-page-inventory.ts` matches the media type before `;`.
- (C) A `Type` requirement in a registry row would turn a column gap into a full-tier hard stop via `check-ingest-input-completeness.ts`; `links-inlinks` already owns the `all_inlinks` pattern.
- (B,C) Either route changes model-facing input (the registry row and the fixture's `all_inlinks.csv`), and the recorded `triage-rule-edges` output was produced by one `claude -p` ingest-plus-triage session (`capture-page-inventory-ingest.ts`), so one fresh capture is required under standing design's recorded-output rule; the mapper's own correctness is proven by a deterministic test, so the capture only proves the session runs the mapper and triage classifies its output (C).
- Orphan rule stays: indexable member with `Internal:All.Inlinks = 0`; C verified homepage Inlinks 115 = 115 Hyperlink rows.
- External operations: no Spider call; one paid model capture, grant-gated.

## Taken

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. Decided by 4a: the export already carries the relationship. Rejected 1b, 1c, 1d (new selector or network call, or the ambiguity the intake hit).
- 2a. One deterministic mapper beside `build-page-inventory.ts` reads `all_inlinks.csv` and `internal_all.csv` (streaming) and is the sole producer of `sitemap-membership` findings (bad members: non-indexable or non-200 members; missing: candidate pages not members; orphan: indexable member with Inlinks 0), each citing the link export as `source_file`. The `sitemaps` registry row keeps its selector and stops producing membership facts; the ingest session runs the mapper. Decided by 4a and B's sole-producer condition. Standing dissent (B): prefers amending the handler; carried as the sole-producer criterion.
- 3a. Data gap through the mapper's own `data_not_available` path (no registry `Type` requirement, C), no per-URL absence claim, no new site-level finding or triage row (B). Reason: removing over adding; zero rows do not prove absence.
- 4a. Media type before `;` equals `text/html` (C); members are checked for bad membership before any indexability filter (B).
- 5a. Keep `Sitemaps:All` (B,C).
- Proof: deterministic mapper tests over the g2b and triage-rule-edges bundles (the edge fixture's `all_inlinks.csv` gains XML Sitemap rows and the indexable-nonmember, non-indexable-member and orphan cases); one fresh capture of `triage-rule-edges` through `capture-page-inventory-ingest.ts` under the grant in slots/grant-draft.md, which waits for operator approval.

Corrections after the combined final-shape check and leaf review (slots/final-and-leaf-B.md, slots/final-and-leaf-C.md), A's, 2026-11-04:
- 2a input (B S1): the mapper reads the discovered link export matching `all_inlinks` or `links_all_inlinks` under the existing discovery rules, plus `internal_all.csv`; `source_file` is the selected export's actual basename.
- 2a branch (C D1): a member with no `Internal:All` row is a bad member carrying the link row's `Status Code` and `Crawlability` verbatim; it is never a missing or orphan candidate.
- 3a scope (B L1, C): the mapper's gap path covers direct calls and tiers where the link export is not promised; a full-tier bundle missing the promised link export keeps today's preflight stop.
- Proof (B L3, G1, C D2): the capture runs from a clean, committed leaf HEAD with the unchanged driver and `--dest /tmp/sitemap-membership-capture/triage-rule-edges`; afterwards the canonical recording directory is replaced by the complete generated directory, never edited, and committed separately.
- Other recordings (C D3): `modernmedicalfl-g2b-full` and `technical-pack-selection` are reused; the old handler emitted no membership facts on either and the mapper emits none on g2b (57 members, all indexable 200 with inlinks), so their model-stage output is unchanged.
- Grant effects corrected to the driver (B G2, C): cleanup removes the replay consumer and its trust entry only on success; host transcripts remain; a failed run can leave the consumer, evidence and trust entry; the consumer is a `git archive` of HEAD, so an uncommitted tree refuses.
