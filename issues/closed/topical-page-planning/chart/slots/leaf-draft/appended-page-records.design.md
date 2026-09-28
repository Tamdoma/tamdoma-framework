# Design: appended-page-records

## Binding decisions, verbatim

### Page record shape (framework chart topical-page-planning, operator 2026-09-28)
- QN-O1 ("qn - o1"): pages added in later cycles bind the same record and join an existing matching section, or are reported unplaceable. Published routes never move.
- QP-O1 ("qp o1"): each page record is used once per network.

### Excluded decisions
- Initial research records and sitemap selection belong to `page-records`.

## Merge notes
(B) and (C) mark lines from slots/leaf-draft-review-B.md and -C.md.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: criterion 7 runs the real cadence conversion, ledger validation, planner and brief preparation.
- Negative and edge cases: criteria 3, 4 and 7.
- End to end: criterion 7's command and saved run output are the artifact.

## Leaf architecture

Owned surfaces:
- `write-satellite-publish-cadence`: `run-drip-cadence.ts`, `data/drip-suggestions.schema.json`, new-article prompt and mapping instructions, fixtures.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` and `schemas/ledger.schema.json` idea shape.
- `arch-plan-satellite-network/scripts/network-plan.ts` append path and slug handling, tests.
- `write-satellite-content`: `prepare-briefs.ts` and `update-units.ts` slug and subject for new articles.

Interface: reuses the record-value check and persisted sitemap `group` from `page-records`, and its e2e fixture network.

Dependencies: blocked by `page-records`, which creates the record type, record-value check, persisted metadata and fixture.

Exclusions:
- No new sections in a later cycle.
- No re-slugging, re-parenting or metadata backfill of published pages.
