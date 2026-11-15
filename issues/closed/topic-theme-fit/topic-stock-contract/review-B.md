# Review B: topic-stock-contract (check.review, initial)

- Base: `8fcfb0dfcfe4d800184785724101a40a78a4e246`
- Reviewed head: `bc53af766a434ab67515f04ac6355753db6a5502`
- Verdict: `nits`

## Verification evidence

- Leaf tests on the reviewed head: `check review-b-topic-ownership: 0 .../implementation/check-review-b-topic-ownership-1794603444680-4149702.log` (18 pass, 0 fail across `topic-ownership.test.ts` and `topic-ownership-absent.test.ts`).
- A's runs on the same head, read and accepted: `check-rebased-topic-ownership-*`, `check-rebased-topic-ownership-absent-*`, `check-rebased-c5-line-*`, the three suites (anatomy 27/0, provider-discovery 164/0, satellite-network-plan 275/0) and `akrogon verify` green (`check-cheap-1794603343547-4058730.log`).
- Red evidence: planning base red (`check-c1-4-base-red-*`, 17 fail), C5 pool-order break (`check-c5-red-pool-order-*`), C5 line base red (`check-c5-line-base-red-*`), C2 list-order break during implement (`check-c2-red-list-order-*`). C1 carries its own break in the test (bypassed draw must fail the ownership check).
- Proof commands: A ran the whole `topic-ownership.test.ts` file instead of each `-t "criterion N"` filter. The file run is a superset of the planned filters on the same runner and file, so it is equivalent. All runs postdate the last change to the test files (tests commit `442bef62ea`, rebased; runs on `bc53af766a`). No test, filter or runner config is skipped or disabled.
- No grants, no paid or live operation, no count lines needed.

## Criteria

1. C1: `build-pools.ts --ownership` plus `previewSiteDraws` with the frozen record. Every topical page id is in its site's row, no id on two sites, per-kind counts equal the bypassed draw, bypassed draw reports violations. Traced: `ownedRow` in `site-draws.ts` picks the row by the current `siteId`, `buildPages` filters all three pools by `Set` membership in pool order after `resolveCounts`.
2. C2: frozen bytes equal after reordering (D5 normalization in `bindTopicOwnership`), and the reordered record passed straight to the preview gives equal bytes (D6).
3. C3: every listed fault is refused with exit 1, `pools/` tree bytes unchanged and no frozen record. `bindStagedOwnership` runs after `assertPoolsSmellClean` and before the scratch gate and the write loop, so nothing under `pools/` is written on refusal. Surplus unowned stock and empty lists pass (C1).
4. C4: all five codes print `<site>: <CODE> page_kind <k> need <n> have <m>` through `assertPoolSize` → `previewFailure` → `drawReport`. Ownership reaches the build gate through `parityGate` → `selectFitSites`.
5. C5: no-ownership preview digest pinned at the old base matches, no ownership file written, the no-ownership capacity line gains `page_kind`. `network-plan.ts` passes no ownership, so plans take the unchanged path.

## Test-Change trailers in `8fcfb0dfcf..HEAD`

- `442bef62ea`: `.claude/skills/arch-discover-providers/test/build-pools.test.ts`. The change adds one assertion to "sufficient totals with thin topic groups halt --check naming site, need and have" and changes or deletes no existing expectation. The cited source is brief criterion 5 ("Failed draws keep their refusal codes and gain the site, page kind, need and count on hand"). Accepted.

## Docs

- No `AREA.md` in the diff.
- `subroutines/finalize/build-pools-file.md`: the `--ownership` paragraph, the halt list and the `POOL_DRAWS_FAILED` line format match the code (`--check` exit 2, recorded-network refusal, binding axes, normalization, written path).
- `kit/quickref.md`: the four `TOPIC_OWNERSHIP_*` rows match `bindTopicOwnership` and the recorded-network refusal.
- Checked readers that walk `pools/`: `network-plan.ts` `poolHashes` only hashes every file, `pool-smell.ts` scans named files and the name and slug pool directories, not the `pools/` root. The new `pools/topic-ownership.json` breaks no reader.

## Fixes

None.

## Nits

- N1 `implementation/report.md` changed-file item 4 names `.claude/skills/arch-plan-satellite-network/scripts/generate-sitemap.ts`. The changed file is `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`. Deferred because the report is not shipped and the commit diff names the right path. It would be a Fix if a later seat or doc relied on the report path.
- N2 A build without `--ownership` after an ownership build leaves the earlier `pools/topic-ownership.json` in place, bound to the older stock (plan D11). Nothing reads the record in this leaf (plan L1), so there is no consequence today. Deferred to theme-owned-research-plan, which loads the record and will meet `TOPIC_OWNERSHIP_STALE`. It would become a Fix if a reader trusted the file without checking its binding.
- N3 `bindTopicOwnership` also refuses two QA topics with one slug inside the same row. The brief names the two-site case only. This is stricter than asked but harmless, because two such topics on one site would emit duplicate cluster slugs. No realistic source shows a valid record refused by it.

None of these Nits is a reusable lesson, so no `learnings/` line is written.

## Operator actions

None.

## check.repair (2026-11-13)

Repaired head `98edc64b6213f01fa291d7e2c53a27f1ccf85a1a` (from `bc53af766a`).

### A's F1: anatomy docs name removed detail keys

- Commit `98edc64b62` (docs, its own commit).
- Before, `.claude/skills/arch-differentiate-satellite-anatomy/process.md:39`: "detail carries site_id, page_kind, pool_size, required." `kit/quickref.md:43` had the same sentence, found by grepping for every other instance.
- After, both files: "detail carries site_id, page_kind, need, have." This matches `assertPoolSize` (`generate-sitemap.ts:363`) and the two rows below it. `grep -rn "pool_size, required"` over the skill returns nothing.
- No product code, test, proof command or proof input changed, so no done-criterion proof was rerun. Earlier green proof stands.
- `akrogon verify` on `98edc64b62`: `verify leaf 98edc64b6213f01fa291d7e2c53a27f1ccf85a1a: green`.

Handed to A: none. Operator actions: none. A's N1 matches my N3. No reusable Nit, so no `learnings/` line.
