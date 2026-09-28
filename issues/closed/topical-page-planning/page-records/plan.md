# Plan: page-records

Direct synthesis (debate off). Brief plus locked design (QL-O1, QO-O1, QP-O1, QM-O1) plus live surfaces. Design wins on conflict; none found.

## Read-first

- `docs/reference-index.md`
- `.claude/skills/AREA.md`
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`
- `.claude/skills/_shared/scripts/pool-smell.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `learnings/LESSONS.md`

## Decisions

- D1: New module `.claude/workspaces/seo/satellite-network/lib/page-records.ts` holds the shared type plus the single record-value check. `PageRecord` is `{ record_id, subject, title, slug, group, page_kind, route_key }`. Observation adds `source_url, observed_at`. Frozen file is one per network: `pools/page-records.json` as `{ _schema_version: "1.0.0", records: PageRecord[], sources: string[] }`. `record_id` equals `slug` verbatim: criterion 2 makes slugs unique network-wide, so the slug is the stable id with no mapping table. Follows the `QuestionRecord` single-file pattern.
- D2: `RESERVED_SLUGS` moves to `page-records.ts` as the one exported set. `generate-sitemap.ts` imports it and deletes its local copy. The record-value check rejects a slug in that set. No second list.
- D3: Check signature is `assertValidPageRecord(record: PageRecord, bans: BanFile): void`, pure with no I/O. It throws on empty trimmed subject or title, slug outside `^[a-z0-9]+(-[a-z0-9]+)*$`, reserved slug, or any `smellPoolValues([title], bans)` / `smellPoolValues([slug], bans)` failure. Pool build loads bans once via `loadPoolSmellBans` and calls per record. Sitemap trusts frozen pools and does not re-validate values.
- D4: Pool build keeps pool-level checks, not the lib check: duplicate slug or title (case-insensitive) across all records halts `POOLS_SCHEMA_INVALID`; an `article` group matching no `topic_hub` group, or a `comparison` group matching no `topn_list` group (exact string equality), halts `POOLS_SCHEMA_INVALID` naming the child slug and group; per-group minimums (3 articles per `topic_hub` group, 2 comparisons per `topn_list` group) halt `POOLS_SCHEMA_INVALID` naming group, have, need. `route_key` is vocabulary-checked (`default` or `BRAND_ARCHETYPES`) and carried, never used to filter draws and never placed in a slug, so the single-file sum in D5 is exact.
- D5: `PoolKind` gains `page_records`. `requiredPoolCounts` emits one `page_records` need per record kind. `expectedFiles` sums (not max) across all sites for `pools/page-records.json` and halts `POOL_COUNT_INSUFFICIENT` as `page-records.json: have <n> need <sum>`. Legacy `slug-pools/` files for record kinds stay on disk untouched (owned by `legacy-route-retirement`); sitemap stops reading them for record kinds.
- D6: `PoolPaths` gains required `page_records_path`. `networkPoolPaths` points at `<network>/00-network/pools/page-records.json`. `skillPoolPaths` points at a new checked-in stub `.claude/skills/arch-differentiate-satellite-anatomy/data/page-records/hvac.json` with enough records for skill tests. Missing file halts existing `POOL_PATH_MISSING` through `validateInput`.
- D7: Sitemap joint selection (QO-O1) is exhaustive combination search in seeded order, so a feasible pool never halts on draw order. For `info_or_blog`: shuffle hub candidates with the site PRNG, iterate hub combinations of size H, pick the first set whose matching articles (exact group match, outside exclusion) number at least A, then take A in shuffled order. Same shape for `topn_list` plus `comparison`, and for `local_qa` clusters plus questions via `slugify(group)` against cluster slug. No feasible set halts new `PAGE_RECORD_GROUP_CAPACITY` with `{ site_id, page_kind, need, have }`. `GenerateInput` gains optional `excluded_record_ids?: string[]` (empty when omitted).
- D8: Titles and parents: record-backed pages use `record.title`; `question_detail` uses question text; `topic_cluster` uses topic text; every other kind keeps `titleize(slug)` byte for byte. `provider_review` and `service_city` order their rule-named parents by `sha256(seed + slug)` ascending, then assign child `i` to `parents[i % len]`. The `%` distribution stays; build-order modulo goes. `parent-child-rules.json` gains a top-level `_selection` object stating this for those two kinds, and both TS `ParentChildRules` readers gain the optional field.
- D9: `SitemapPage` (both `generate-sitemap.ts` and `schema-mapper.ts`) gains optional `record_id, subject, group`. Record-backed pages set all three. `topic_cluster` sets `group` to its topic text. Schema adds the three as optional strings with no conditional, so pre-leaf sitemaps still validate (criterion 8). Presence on new pages is asserted by the e2e test, not the validator.
- D10: Planner exclusion (QP-O1): pass 1 keeps `drawnRecordIds` across affected sites in config order. Each affected site's exclusion is peer frozen `record_id`s (read from peer `03-ia/sitemap.json`, same read as `peerState`) plus `drawnRecordIds` so far, passed as `excluded_record_ids`. After each site, its new `record_id`s join the set. The frozen record file is read-only; rerun is deterministic because config order plus per-site seed are fixed. A later site that cannot fill halts under D7 and research adds records.
- D11: Briefs: `prepare-briefs.ts` copies `subject` from the sitemap page when present; `page-brief.schema.json` gains optional `subject` (minLength 1). Writer instruction updates list `subject` as a spliced input and say the page is about that subject; comparison adds that the subject frames the angle while the table keeps the full `ranking.order` (QM-O1). Provider review slugs stay `slugify(provider_name)` and `topn_list.providers` stays full order.
- D12: `partner_business` sitemap bytes stay identical (no record or QA kinds). `info_or_blog`, `review_or_comparison`, and `local_qa` byte-freeze fixtures are regenerated to the new expected bytes. `question-records.test.ts` narrows its cross-type byte assertion to `partner_business`.

## Interfaces

- `PageRecord { record_id: string; subject: string; title: string; slug: string; group: string; page_kind: "article" | "topic_hub" | "topn_list" | "comparison"; route_key: string }`
- `PageRecordObservation = PageRecord & { source_url: string; observed_at: string }`
- `assertValidPageRecord(record: PageRecord, bans: BanFile): void` throws `PageRecordError { code, detail }`
- `RESERVED_SLUGS: ReadonlySet<string>` exported from `page-records.ts`
- `PoolPaths.page_records_path: string`; `PoolKind` plus `"page_records"`
- `GenerateInput.excluded_record_ids?: string[]`
- `SitemapPage` plus `record_id?: string; subject?: string; group?: string` in both sitemap types
- `parent-child-rules.json` plus `_selection: { provider_review: "seeded-hash-round-robin", service_city: "seeded-hash-round-robin", _note: string }`
- `page-brief.schema.json` plus optional `subject`
- New halt `PAGE_RECORD_GROUP_CAPACITY { site_id: string; page_kind: string; need: number; have: number }`

## Acceptance criteria

- C1: research instructions demand the record shape, group rules, derived wording, internal `route_key`, and 3:1 / 2:1 minimums.
- C2: lib check rejects the five value failures; pool build rejects duplicates, dangling groups, minimums, and sums sizing with file/sum/count named; smell extractor covers record titles/slugs with one ban list.
- C3: planner exclusion covers peer holdings plus earlier affected sites; frozen file untouched; rerun identical; peer bytes identical.
- C4: joint selection parents every record child to a matching section; QA joint with text titles; hash-order parenting for record-less kinds stated in rules; title-from-slug gone only for record plus QA pages; coherent-set halt names site/kind/capacity; feasible pool never halts on order.
- C5: new record pages persist `record_id, subject, group`; sections persist `group`; schema plus both TS types carry them.
- C6: brief carries subject; writer frames by subject; comparison keeps full ranking.
- C7: provider slugs plus full ranking unchanged.
- C8: pre-leaf sitemaps validate and keep bytes; planner never touches frozen entries.
- C9: e2e file runs the real chain on the specified fixture mix, asserts ownership, parents, brief subject/title, peer bytes, clean slugs, rerun identity, plus six named-error negatives; output under OS temp with command/exit/path recorded in the implementation report.
- C10: configured `checks` pass.

## Checklist

1. `lib/page-records.ts` (new type, reserved set, value check) — C2.
2. `lib/pool-paths.ts` (`page_records_path`, both resolvers) — C2, C4.
3. `arch-discover-providers/schemas/pool-observations.schema.json` (`page_records` array) — C1.
4. `arch-discover-providers/schemas/frozen-pools.schema.json` (`page-records` def) — C2.
5. `arch-discover-providers/scripts/build-pools.ts` (freeze one file, call lib check, pool-level checks, summed sizing) — C1, C2.
6. `_shared/scripts/pool-smell.ts` (extractor reads record titles/slugs) — C2.
7. `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (records load, exclusion, joint search, hash parenting, titles, metadata) — C3, C4, C5, C7.
8. `arch-differentiate-satellite-anatomy/data/sitemap.schema.json` (optional three fields) — C5, C8.
9. `arch-differentiate-satellite-anatomy/data/parent-child-rules.json` (`_selection` note) — C4.
10. `arch-differentiate-satellite-anatomy/data/page-records/hvac.json` (skill stub records) — C4, C9.
11. `arch-plan-satellite-network/scripts/network-plan.ts` (exclusion set, record collection) — C3, C8.
12. `arch-plan-satellite-network/scripts/schema-mapper.ts` (optional three fields) — C5.
13. `write-satellite-content/scripts/prepare-briefs.ts` (subject copy) — C6.
14. `write-satellite-content/data/page-brief.schema.json` (optional subject) — C6.
15. Research subroutine `search-pools-citations.md` (record instructions) — C1.
16. Writer instructions `page-kind-article.md`, `page-kind-topic_hub.md`, `page-kind-topn_list.md`, `page-kind-comparison.md` (subject splice plus framing) — C6.
17. `arch-differentiate-satellite-anatomy/SKILL.md`, `kit/quickref.md`, `process.md` (record routing, titles, parenting, new halt) — C4, C5.
18. `arch-discover-providers/SKILL.md`, `subroutines/finalize/build-pools-file.md` (page-records pool plus halts) — C1, C2.
19. Fixtures under `arch-differentiate-satellite-anatomy/test/fixtures/page-records/` plus regenerated byte-freeze files — C4, C8, C9.
20. `arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` (real chain plus six negatives) — C9.
21. Narrow `question-records.test.ts` cross-type byte assertion to `partner_business` — C4, C8.
22. Run `bun run hooks:parity && bun run contracts:verify` — C10.

## Docs affected

- Agent doc `arch-discover-providers/subroutines/discovery/search-pools-citations.md`: add page-record shape, group, wording, minimums.
- Agent docs `write-satellite-content/subroutines/targeted/page-kind-{article,topic_hub,topn_list,comparison}.md`: add subject input plus about-subject framing.
- Agent docs `arch-differentiate-satellite-anatomy/SKILL.md`, `kit/quickref.md`, `process.md`: replace slug-pool routing, title, and parenting claims for record plus QA kinds.
- Agent docs `arch-discover-providers/SKILL.md`, `subroutines/finalize/build-pools-file.md`: add page-records pool and halt details.
- Human docs: none mention these surfaces, so none change.

## Verification

- `bun test ./claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` green; run output under `os.tmpdir()` with command, exit, and path recorded.
- `bun test ./claude/skills/arch-discover-providers/test/build-pools.test.ts` green (updated fixtures).
- `bun test ./claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts` green (narrowed assertion).
- `bun test ./claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` green.
- `bun test ./claude/skills/write-satellite-content/test/prepare-briefs.test.ts` green.
- `bun run hooks:parity && bun run contracts:verify` green.
- Grep each touched doc for every claim about the changed surface (slug pools, titleize, modulo, brief fields) so no second stale sentence survives.

## Open limitation

A pre-leaf deployed site cannot be replanned onto records: its snapshot entries lack metadata, so the existing drift gate halts rather than regenerating them. Old networks stay frozen with no migration path in this leaf.

## Dependencies

None. One implement pass in checklist order.

## Credentials

None. Brief and design name no variable, so no env check runs.

## Implementation notes (2026-09-28)

- D6 refinement: `skillPoolPaths` resolves `page_records_path` as `data/page-records/<niche>.json`; only `hvac.json` ships, other niches halt `POOL_PATH_MISSING` like any missing skill pool.
- D6 refinement: `local_qa` and `pool-smell` test fixtures use minimal `page-records.json` files with zero records; `local_qa` never reads page records, the files satisfy existence checks only.
- D5 refinement: the shared `fixture-network` observations gain `page_records` sized to the summed need so the existing fixture run stays green; the e2e leaf test uses its own self-contained fixture network instead.
