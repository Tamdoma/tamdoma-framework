# Implementation report: section-identity (slot A, phase=implement)

Base: `ae591244de065b64a0f1bae62917378931c1cc03` (origin/main at every refresh; no refresh moved the branch, so no rebase was needed).
Head: `87f930a20bb713f26bddbd636bdc64eb46d366a9`.
Commits: `07925287b7` test steps (planning, on branch before this pass), `f8bdb16e8c` fix, `87f930a20b` test-census reason.

## Changed files

- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts`: `CompositionSection` gains `binding.consumer_id`, `consumer`, `conditional`, `dataSource`, and list forms of `content_source`/`content_mapping`. One resolver (`sectionDataKey`: non-empty binding, then consumer, then a single declared source; the role is never a key) replaces both lookup expressions in `buildPageEntry`. Missing or non-object data stops with `SECTION_DATA_MISSING`, a section with no resolvable id with `SECTION_ID_MISSING`, and a block id of `hero` with `SECTION_ID_INVALID`, each naming file, page, role and key. A conditional block with absent data is skipped unless an unclaimed `<single-source>--…` slice key is present; the hero always stops (G2, G5 in plan.md). `dataSourceProjection` is the one exported decider for `dataSource` sections and refuses every projection in this leaf (before the resolver, after the `ROLE_UNMAPPED` check for blocks, even for `blockType: null` sections; G3). Block `_key` is the resolved section id; the generated ordinal goes. `entryMapBlocks` (G4) builds `{key, section_id}` pairs from `_key` alone and throws `SECTION_KEY_MISSING` on a block with no non-empty string `_key`.
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts`: `compositionFindings` reports a `dataSource` section through `dataSourceProjection` as a `DATASOURCE_SECTION_REFUSED` finding (role and projection in detail and fix), after the `ROLE_UNMAPPED` check for blocks.
- `.claude/skills/dev-build-emdash/scripts/fill-local.ts`: both entry-map loops push `entryMapBlocks(liveBlocks)`; `collectSectionIds`, the `block-N` fallback and the `_type` fallback are deleted.
- `.claude/skills/dev-build-emdash/subroutines/convert.md`: the silent-skip sentence is now the stop rule above, and the finding table gains the `DATASOURCE_SECTION_REFUSED` row.
- `.claude/test-growth/section-identity.md`: test-census reason for the planned steps (see verify below).

## Criterion 6 wiring evidence (outside tests)

Both loops in `fill-local.ts` `main` now hold no pairing of their own:

```text
records.push({ route: entry.route, data_file: dataFile, collection, entry_id: entryId, blocks: entryMapBlocks(liveBlocks) });
records.push({ route, data_file: dataFile, collection: collection.slug, entry_id: entryId, blocks: entryMapBlocks(liveBlocks) });
```

The reviewing seat reads these two call sites in the final diff at check.review. No live run observes them: `fill-local` boots a live EmDash and its deleted test file stays deleted (plan.md).

## Proof results

Planning red run (plan.md): all 8 new steps red on the base code with the 18 pre-existing tests green (`check-criteria-red-1797331761790-2653172.log`). No step in this pass went un-red and no new test file was added, so no deliberate-break run was owed under the gap-decision rule; this seat wrote and edited no test.

- Command: `akrogon run-check --name criteria-green-committed -- sh -c 'bun test --timeout=10000 --isolate ./.claude/skills/dev-build-emdash/test/unit/offer-content.test.ts ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts'` on `f8bdb16e8c`. Result: 26 pass, 0 fail (also 26 pass on the uncommitted tree as `check-criteria-green-1-1797331939945-2659528.log`, before the empty-`_key` tightening). Kept log: `check-criteria-green-committed-1797331981173-2664536.log`. Bun reported 613ms.
- Criterion 8 recorded run on `f8bdb16e8c` (`check-criteria8-committed-1797331985896-2664847.log`): `criteria8-offer-record.ts` printed `offer blocks=1 keys=[story] headings=[Offer details] title=Spring Sale`, `build-seed` printed `build-seed: ok`, the extractor printed `seed blocks=12 keys=[story,cta,intro,story,gallery,faq,contact_form,cta,story,faq,story,faq]`, and both diffs against the key-stripped baselines (`criteria8-offer-before.json`, `criteria8-fixture-before.json`) were empty (`criteria8-diff-OK`). Only `_key` values changed. Plan sized this run in minutes; by check-log timestamps it finished within 5s of the previous check log, including the fixture copy between them.
- `akrogon verify` on `f8bdb16e8c`: red. The one failure was `check:test-census: .claude/skills/dev-build-emdash: test census rose +226 line(s) since ae591244de with no reason file under .claude/test-growth/ in this diff` (`check-cheap-1797331998164-2665165.log`). The cause is in this leaf's diff (the planned test steps), so it was repaired, not retried as known-red: `87f930a20b` adds the reason file above, with no product or test change.
- `akrogon verify` on `87f930a20b`: green (`verify leaf 87f930a20bb713f26bddbd636bdc64eb46d366a9: green`, `check-cheap-1797332029983-2667150.log`). By check-log timestamps the setup-plus-cheap run took about 9s.

Criteria 1-7 map to the kept steps named in plan.md `## Proof by criterion`; each step asserts its own code and message content. Criterion 8 is the recorded run above.

## Known limitations

- Every `dataSource` projection stops conversion in this leaf, including `related-page-routes`; the dataset handling belongs to section-lists (design exclusion, intended).
- Already converted sites keep their old entry-map pairs; no migration (design exclusion).
- The `fill-local` wiring half of criterion 6 is proven by the quoted call sites, not by a live fill run.
- No criterion is unverified.
