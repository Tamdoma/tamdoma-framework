# Design: sitemap-membership-mapper

## Binding decisions, verbatim

From issues/chart/seo-sitemap-membership/forks/membership-record.md, Taken:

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

Signposts carried (issues/chart/seo-sitemap-membership/forks/signposts.md, Taken): 4a structured records decide; removing over adding; 5a framework code, instructions and framework fixtures only, never client `.spec`; recordings re-captured, never hand-patched; paid launches only under the approved grant in readiness.yaml.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: the mapper is product code proven by deterministic tests over committed bundles (criterion 1 fails on the base); the model stage is proven by one fresh capture through the existing driver because its instructions and input data change; no new machinery; the driver is not changed.

## Leaf architecture

Owned surfaces:
- a new mapper script beside `.claude/skills/test-audit-technical-seo/scripts/build-page-inventory.ts` (name for the plan), streaming CSV reads, its own required columns and `data_not_available` path;
- `subroutines/validation/spider-findings-ingest.md`: the `sitemaps` registry row and the Process step that runs the mapper; no `Type` requirement added to any registry row (`links-inlinks` owns `all_inlinks`);
- fixtures: `kit/fixtures/triage-rule-edges/raw/all_inlinks.csv` and `raw/internal_all.csv` (membership, nonmember, non-indexable, non-HTML, charset and out-of-crawl cases, keeping the orphan and description-length cases), `manifest.json` row counts, INDEX.md counts; the complete re-captured recording under `kit/fixtures/recordings/triage-rule-edges/` (B L2, C);
- tests: `test/ingest-recording.test.ts` attribution expectation (`sitemaps_all.csv` to the link export) and `integrations/tests/seo-spider-subroutines.test.ts` row expectations (orphan and `Inlinks` text), plus the mapper's own test, chosen by the plan.

Consumers of the changed state: `capture-page-inventory-ingest.ts` `main` removes its destination before `createReplayConsumer` (`satellite-replay-consumer.ts`) archives HEAD and refuses a dirty tree, so the capture targets a `/tmp` destination from a committed HEAD (B,C); the reused `modernmedicalfl-g2b-full` and `technical-pack-selection` recordings feed `ingest-recording.test.ts`, `seo-findings-ingest.test.ts` and `stop-recordings.test.ts` (C); `scripts/lib/ingest-registry.ts` `parseIngestRegistry` and `check-ingest-input-completeness.ts` read the registry table (selector cell drives completeness; unchanged selector keeps full-tier completeness as today); triage reads `sitemap-membership` findings; the analysis lane and remediation items cite `source_file`.

Exclusions: `integrations/seo-spider/shared.ts` selectors and profile unchanged; no Spider call; no live sitemap fetch; no site-level "no sitemap" finding or triage row; the driver `capture-page-inventory-ingest.ts` unchanged.

