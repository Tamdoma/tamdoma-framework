# Design: page-records

## Binding decisions, verbatim

### Page record shape (framework chart topical-page-planning, operator 2026-09-28, "qk - o1 | ql - o1 | qm - o1 | qn - o1 | qo - o1", then "qp o1")
- QL-O1: research freezes one record per page (subject, title, slug, section group) for article, topic_hub, topn_list and comparison, like question records. The sitemap takes parent, slug and title from the record, and the writer brief carries the subject. Modulo parenting and title-from-slug go. Titles get the pool-smell checks.
- QO-O1: sections and pages, question pages included, are selected together within the drawn counts. No coherent set halts with the missing section capacity.
- QP-O1: each page record is used once per network, so no two sites share a title or slug.
- QM-O1: on a top-N list only the client-link item links. Delivered by `client-link-footprint`. This leaf keeps the full ranking.

### Excluded decisions
- QN-O1 (later-cycle articles) belongs to `appended-page-records`.

## Merge notes
(B) and (C) mark lines from slots/leaf-draft-review-B.md and -C.md.
- Held (B) R2: comparison records name the providers compared. Not taken, because a comparison page tables every ranked provider (`page-kind-comparison.md:15-17`), so its subject is an angle, not a pair.
- Held (B) R3: joint allocation across all sites. Taken instead: (C) D5 exclusion set in config order, with pool build sized to the summed need and per-group minimums. A later site that still cannot fill halts with the missing capacity under QO-O1, and research adds records.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates. Research observations are checked-in fixture inputs.
- Secrets: none.
- No vanity tests: criterion 9 runs the real pool build, planner, sitemap generator and brief preparation.
- Negative and edge cases: criteria 2, 4 and 9.
- End to end: criterion 9's command and saved run output are the artifact.

## Leaf architecture

Owned surfaces:
- `arch-discover-providers`: discovery instructions, pool observation and frozen pool schemas, `build-pools.ts`, tests.
- `.claude/workspaces/seo/satellite-network/lib/`: `pool-paths.ts` record types and the shared record-value check.
- `_shared/scripts/pool-smell.ts` extractor and tests.
- `arch-plan-satellite-network`: `network-plan.ts` exclusion set, `schema-mapper.ts` sitemap type.
- `arch-differentiate-satellite-anatomy`: `generate-sitemap.ts`, `data/sitemap.schema.json`, `data/parent-child-rules.json`, tests.
- `write-satellite-content`: `prepare-briefs.ts` subject projection, page-brief schema, writer instructions.
- The fixture network's recorded pool observations.

Interface: one page-record type and one record-value check shared by pool build and `appended-page-records`. Pool-level checks (duplicates, parent references, group minimums, combined size) stay in pool build (B). Sitemap entries persist `record_id`, `subject` and `group` so later cycles can place pages without guessing.

Dependencies: none. `appended-page-records` builds on the record type, record-value check and persisted metadata.

Exclusions:
- No change to provider ranking or rank item links.
- No change to legacy slug pools (legacy-route-retirement).
