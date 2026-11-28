# Slot B review

- Date 2026-11-24
- Phase `check.review`
- Base `11baee480afbcbcdc535427f77bc5485a6e7463e`
- Reviewed head `61b9bc421b29265cdecb4b31aa7ffedb9e73b77c`
- Verdict `fix`

## Fixes

1. **F1. Criterion 3 can pass with a missing Mice list item.** In `.claude/skills/dev-build-astro/test/section-reader.test.ts:161-206`, the direct markdown case checks only two of the five nested items. The later sweep includes the full pre-rendered `service-intro.content`, which already contains all five items from Buffalo `27035ebad:website/src/data/service-location/mice.json`. In the isolated review probe, omitting the real row “Cracks in the foundation and gaps along the sill” from `blocksMarkdown(unclaimedBlocks(...))` left all four criterion 3 cases green. The source-byte test covers criterion 1. The criterion 3 behavior test needs to assert all five source rows through normalization, unclaimed blocks and markdown with only the section heading already rendered. The unmodified head returns all five in that scenario.
2. **F2. Criterion 5 can pass after changing the recorded reader.** The assertion at `section-reader.test.ts:82` checks only that the recorded copy differs from the kit. The review probe appended a comment to the actual recorded copy in scratch and all 12 tests passed. The schema spine builds from `fixture-site` and overlays only the recorded pages, so it cannot detect drift in the recorded utility. Prove that the recorded reader matches its pre-port bytes for this leaf. The reviewed head does match those bytes.

Both deliberate breaks and the passing cases are in the kept log `implementation/check-review-b-criterion-coverage-1795519520689-451947.log`. The baseline probe on the reviewed head is in `implementation/check-review-b-named-fixtures-1795519543884-464818.log`. Both ran through `akrogon run-check` and exited 0. The criterion 3 filter was used only to isolate the behavioral assertion from the byte assertion in the diagnostic.

## Verification

- Compared the committed canonical fixture with Buffalo `6159d9942:website/src/utils/section-content.ts` (last changed `71d43ef278`). Compared the kit with the Buffalo blob after the single `Surface` substitution, both active fixtures with the kit, the original kit prefix with the current kit and the recorded copy with its base blob. All matched.
- Compared the JSON fixture sections with the named Buffalo commits. Kenmore and Mice match `27035ebad`, and Kaisertown matches `ba79aa88e`. The baseline probe found 12 distinct Kenmore cards and no remaining link list.
- Read the three planned test logs on product head `fc37f2eb19`: `check-section-reader-tests-1795519282460-368923.log` (12 passed), `check-composition-spine-1795519286098-369077.log` (110 passed), and `check-schema-spine-1795519293777-370132.log` (35 passed). The report uses the commands in the plan. No runner configuration or planned test was skipped or disabled. The test files, fixture inputs, helpers, configuration and lockfiles have the same bytes at the reviewed head. The later commit adds trailers and has the same tree `8f1b6b38cefd6174484bc56c5665138142977146`.
- Checked the planning red and five deliberate breaks in the kept logs. The unported reader failed to provide a walk export. The later breaks failed the expected `Surface`, fixture parity, dedupe, quote, nested list and legacy-helper assertions. F1 and F2 identify specific failures those breaks miss.
- Read the green `cheap` result and receipt `c3e827f4-3cbf-48d1-8f03-140142a63e36` for the reviewed tree. No paid or live operations ran during review.
- Followed the reference index to the skills and hooks areas and checked the kit README, contracts, page template and assembly/finalize guidance. No documented behavior changed. No AREA or index file changed. Confirmed N3 acceptance in the chart signposts.

## Test-Change trailers

The two trailers in `61b9bc421` are the only trailers in `origin/main..HEAD`. Both fixture paths are covered by the `fixtures` segment rule in the installed `src/test-files.ts`.

- `.claude/hooks/tests/fixtures/composition-spine/stage11-site/src/utils/section-content.ts` refreshed as the byte copy of the ported kit reader, citing brief criterion 5. Accepted. The bytes match, and `spineBuild` copies the scaffold before building the recorded stage 10 page that imports `sectionParts`.
- `.claude/hooks/tests/fixtures/schema-spine/fixture-site/src/utils/section-content.ts` refreshed as the byte copy of the ported kit reader, citing brief criterion 5 and the recorded-output exclusion. Accepted. The bytes match, and the fixture `ContentBlock.astro` imports `sectionParts` in the real build. The committed recorded utility still matches base.

## 2026-11-24 check.repair

Both fixes belong to B as test-expectation corrections on the existing Bun runner. Slot A reported no Fixes or operator actions. The repair changed only `section-reader.test.ts`.

- **F1 repaired in `e4056a19c4`.** The Mice case previously used the full typed `content` as already rendered. It now supplies only the section heading and checks every existing expected row in the unclaimed Markdown, as brief criterion 3 requires for the five rows from Buffalo `27035ebad:website/src/data/service-location/mice.json`. The old test passed with a missing row in `check-review-b-criterion-coverage-1795519520689-451947.log`. The corrected case failed when the same row was deliberately omitted in `check-repair-b-f1-mice-row-break-1795519632643-483964.log` (exit 1, all 12 tests ran).
- **F2 repaired in `5f0f0cf3a7`.** The assertion previously accepted any recorded content unequal to the kit. It now requires SHA-256 `4b189a378c0eabd34144241d921c6bc48d740b080a8fb25b7697861d83a4e550`, computed from the recorded reader at base `11baee480a` and confirmed on the reviewed head. This proves brief criterion 5 and design K12. The old test passed after a comment was appended in `check-review-b-criterion-coverage-1795519520689-451947.log`. The corrected assertion failed after the same edit in `check-repair-b-f2-recorded-reader-break-1795519652966-484825.log` (exit 1, all 12 tests ran).

The planned command `bun test --isolate ./.claude/skills/dev-build-astro/test/section-reader.test.ts` passed all 12 tests at `5f0f0cf3a727d183f37ab95f91fd4cf61bcea472`, with 111 assertions, in `check-repair-b-section-reader-1795519663249-485436.log` (exit 0). Retained the 110-test composition spine and 35-test schema spine proofs from implementation because their tests, dependencies and build inputs did not change. Both repair commits include a `Test-Change:` trailer naming the brief criterion and source.

`akrogon verify` returned green for `5f0f0cf3a727d183f37ab95f91fd4cf61bcea472` with receipt `73d0396b-4723-413d-a6b8-5dcfdce4b2d0` and `check-cheap-1795519694897-485891.log` (exit 0). Both fixes are closed.
