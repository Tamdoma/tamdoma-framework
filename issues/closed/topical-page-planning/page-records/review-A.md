# Review A: page-records

Base: `ce0e1b6550c7b1f96a034209234c829cf349d4f5`
Reviewed head: `aff97d4f7e1839c446dc5467aa6650c47f184599` (10 commits, worktree clean, no `issues/` files).
Debate: `no`, so no positions/rebuttal artifacts exist; review is against plan, design, report, and live contracts.

## Verification evidence

- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok`; warnings only in `test-audit-backlink-portfolio`, pre-existing and unrelated.
- `bun test` over the six leaf suites (`page-records`, `pool-smell`, `question-records`, `build-pools`, `network-plan`, `prepare-briefs`): 85 pass, 0 fail.
- `bun test page-records-e2e.test.ts`: 7 pass, 0 fail; run root `/tmp/page-records-e2e-0tRD4H`. Six named-error negatives present (dangling group, duplicate title, banned title, reserved slug, summed POOL_COUNT_INSUFFICIENT, group minimum), matching C9.
- `.claude/skills/AREA.md` (only AREA file; unchanged by diff): all 13 named paths verified to exist from repo root.
- `data/page-records/hvac.json` stub: 32 records, 4 hubs x 4 articles, 4 lists x 2 comparisons; minimums met, slugs/titles unique case-insensitively, `record_id == slug`.

## Criteria sweep

- C1/C2: schemas, search-pools-citations wording (shape, group rules, derived wording, internal route_key, 3:1/2:1), lib check, pool-build checks all present; `page-records.json: have <n> need <sum>` halt verified live in the e2e negative.
- C3: exclusion is `peerRecordIds` (all non-affected sites, order-independent pre-pass) plus `drawnRecordIds` (affected sites in config order); e2e asserts peer bytes identical and no peer record redrawn.
- C4: joint selection is an exhaustive seeded combination search; record children parent by exact group match; QA joint via `slugify(group)`; `PAGE_RECORD_GROUP_CAPACITY` carries site/kind/need/have; hash-order parenting implemented per `_selection`.
- C5: `record_id/subject/group` persisted on record pages, `group` on `topic_cluster`; schema plus both TS types carry them.
- C6/C7: brief `subject` projected via `sitemapFields`; writer instructions updated; provider slugs and full `ranking.order` untouched.
- C8: `partner_business` byte-freeze restricted to the two `service_city` reparent hunks (see M1); pre-leaf schema compatibility holds via optional fields.
- C10: blocking checks pass (above).

## Report mismatches judged

- M1 (D8 vs D12): plan is internally inconsistent — D8 mandates hash-order `service_city`/`provider_review` parenting, D12 claims identical `partner_business` bytes. Implementation followed D8; the regenerated fixture diff is provably only the two `service_city` reparenting hunks. Correct resolution, disclosed in the report. Nit only.
- M2/M3: worker defects repaired pre-review; the repaired code reads correctly and the e2e covers the exclusion ordering.

## Nits

- N1: `PeerPlanState.recordIds` (network-plan.ts:238, populated at :286) is never read; exclusion actually uses the `peerRecordIds` pre-pass. Dead field left by the M2 repair; delete it.
- N2: `PageRecordObservation = PageRecord & {source_url, observed_at}` implies observations carry `record_id`, but the observations schema has `additionalProperties: false` with no `record_id`, so runtime entries never have it and build-pools re-mints `record_id: entry.slug`. Mirroring the plan's own interface spec; harmless but worth retyping as `Omit<PageRecord,'record_id'> & ...`.
- N3: `PAGE_RECORD_POOL_TOO_SMALL` (new halt on raw section/child pool size) is absent from process.md's failure table and quickref.md's failure list, which cover the other new codes. Doc-authorship item for B.
- N4: SKILL.md Step 1.2 still says only "niche resolves to a data folder under data/slug-pools/"; it now also needs `data/page-records/<niche>.json`. Not wrong (hvac still resolves), just incomplete. Doc item for B.

## Fixes

None.

## Verdict

`nits` — all acceptance criteria verified against code, docs, fixtures, and live test runs; no wrong behavior, broken contract, or reproducible defect found.

## Re-check after check.fix (head `0d185bfbe`, diff `aff97d4f..0d185bfbe`)

Repair diff fixes all four prior findings:
- N1: `PeerPlanState.recordIds` field and population removed; `peerState` restores base shape.
- N2: `PageRecordObservation` retyped to `Omit<PageRecord, 'record_id'> & {source_url, observed_at}`, matching the observations schema.
- N3: `PAGE_RECORD_POOL_TOO_SMALL` added to process.md failure table and quickref list.
- N4: SKILL.md Step 1.2 now names `data/page-records/<niche>.json`.
- Extra: search-pools-citations.md item 7 now states record value failures halt `POOLS_SCHEMA_INVALID` — accurate against build-pools.ts.

Introduced-defect check: `Omit` type is consumed only by `build-pools.ts` field annotation, which re-mints `record_id` at freeze; `recordIds` grep confirms no other reader. The quickref claim that `PAGE_RECORD_POOL_TOO_SMALL` covers "record or QA" pools is loose (jointSelection uses that code for QA, but ensureQaJoint's named QA asserts shadow it in practice); wording only, not a defect. `skills:typecheck` fails with 24 errors in `dev-render-satellite/scripts/render-page.ts`, a file untouched by this leaf and present on base — pre-existing, unrelated, and not a configured check.

Re-verification: `bun run hooks:parity` 17 pass; `bun run contracts:verify` ok; `network-plan`/`page-records`/`build-pools` suites 49 pass, 0 fail.

Verdict: `ready`.

## Merge pass (A)

- Rebase target: `origin/main` `f5871ad81aa8327d4bbde3fe0dd1bbc91216aa76` (AKROGON_BASE refreshed post-rebase).
- Prior reviewed head: `0d185bfbe`. Resolved head: `22eab2e7a`.
- Conflict: `network-plan.test.ts` at commit u6 — HEAD's expert-author tests vs leaf's record-exclusion test. Both sides kept; resolved file carries both blocks, test count 17 pass.
- `git range-diff ce0e1b6..0d185bfbe origin/main..HEAD`: 10 of 11 commits `=`, only u6 `!` with the expected conflict-resolution hunk.

Post-rebase checks:
- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
- `bun run hooks:selftest`: 1895 pass, 0 fail, 123 files.
- Leaf suites rerun: network-plan 17 pass; e2e + question-records + prepare-briefs + build-pools 59 pass.
