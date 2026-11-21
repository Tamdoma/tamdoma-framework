# Slot B review — template-family-key

Phase `check.review`, 2026-11-21. Verdict `fix`.

- Base `70dec25fc2fc478f4f4ded91010428bed25a67a1`
- Reviewed head `dd55f1b7aca3dad577cfc7b2b23a4e17269fbcf0`

## Fixes

### F1. Astro assembly still opens templates by type

The changed parameter rule in `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:246` takes the resolver's family key, but the same instructions classify a family as a template type at line 137, iterate once per type at line 240, and open `templates/[type].json` at line 244. The `dev-assemble-batch` page unit receives that subroutine (`.claude/skills/dev-assemble-batch/SKILL.md:13-16`). The whole-build route repeats the type-based lookup in `whole-skill-default.md:157-159,290-295`, contradicting plan D6's account of that reader.

The real source is Buffalo's wireframe-split composition output from #744. That split is a supported path in `design-create-compositions/subroutines/prep/page-planner.md:113-121`. On the reviewed head, the read-only CLI resolves all 123 members in 10 families. The live listing shows `service-location-sanborn.json` has 16 members and the same `SERVICE-LOCATION` type as `service-location.json`, which has 29 distinct members. Following step 1 opens the 29-member file for both keys. Step 2 then takes `getStaticPaths` from that file's `pages[]`, so the Sanborn routes are left out or the base family routes are generated twice. The split family's composition sections are also lost at that lookup.

Use the same resolver key to iterate families, open their composition files and derive their route parameters on these Astro paths. This is the brief's one-template-file-per-family contract and plan D5/D6's page-assembly handoff. Evidence is `check review-b-buffalo-family-keys: 0` in `implementation/check-review-b-buffalo-family-keys-1795256629038-102497.log`. The proof reads the existing Buffalo artifacts and compares every resolver entry to the matching file's members. It does not run a model build.

### F2. The regression test accepts a diagnostic that omits one file key

The criterion 3 case at `.claude/hooks/tests/family-resolver.test.ts:206-215` checks that the diagnostic contains `service-north` and `service` as substrings. A detail ending in only `service-north` passes both checks, even though its only family key is `service-north`. The recorded red run on base code catches the old `service service` diagnostic and does not establish that the case rejects a missing `service` key. The resolver at this head uses both keys. The gap is in the proof of criterion 3, which specifically requires both names. Make the existing case assert both keys as distinct values. Evidence is `check review-b-c3-key-assertions: 0` in `implementation/check-review-b-c3-key-assertions-1795256605528-94347.log`, which applies both current predicates to the one-key detail.

## Verification

- The report's retained head runs use the planned `bun test --isolate` commands and cover the current test versions. The on-head logs show 19 resolver cases in `implementation/check-end-c1c3-family-resolver-1795256391823-4138789.log`, 31 image-assignment cases in `implementation/check-end-c2-image-slots-1795256394278-4143036.log` and 245 passing cases across all five named replay files in `implementation/check-end-c4-replays-1795256416273-4150814.log`. The diff leaves runner config and replay inputs alone. The pass exposes the criterion 3 proof gap noted in F2.
- Pre-implementation logs `implementation/check-plan-c1c3-family-resolver-1795255908132-3931125.log` and `implementation/check-plan-c2-image-slots-1795255912135-3931817.log` show only the intended added cases red against base product code. The report uses the planned commands without a proof-command correction.
- The `akrogon verify` receipt `bf81b402-4864-48aa-b840-99b6ae724afd` matches the reviewed SHA and tree `33f94d1926444687d7856a748ffb64f9b9b0c6e5`. The configured `cheap` check exited 0 in `implementation/check-cheap-1795256449902-4191970.log`. Reviewed all 22 completed check entries against their leaf logs. Grants and paid/live launch counts are zero. The worktree was clean after the probes.
- The resolver's output and diagnostics use the file key. The image assigner joins by that same key, while EmDash continues to use the label for its distinct contract. The content-batch prep pass takes the family name from the resolver key and supplies the composition path to the extraction worker. Its existing type label follows the locked D7 decision. The docs index resolves to the affected skills area. No `AREA.md` changed.

## Test-Change trailers

Both trailers are on `2e85095aff` in `origin/main..HEAD`. Both file paths match the installed test-file rule and both diffs add cases to existing test files without changing or removing old expectations.

- `.claude/hooks/tests/family-resolver.test.ts` cites brief criteria 1 and 3. Correct source, two added CLI cases, and confirmed red-first. F2 covers the missing distinct-key assertion.
- `.claude/hooks/tests/image-slot-assignment.test.ts` cites brief criterion 2. Correct source, with a red-first assignment case checking that each member receives its owning template's slots.

## 2026-11-21 check.repair

**F1 repaired** in `b92b4e18e174abfd72800dd02a1d9214814aa5f4`. Before, page assembly said “For each template type” and both execution paths opened `templates/[type].json`. The whole-build path also selected by IA template type. After, both paths open `templates/<family-key>.json` for each key in the resolver's `families` map. The whole-build path joins member IDs to writer-manifest routes. Following the repaired instructions for the two Buffalo entries in `implementation/check-review-b-buffalo-family-keys-1795256629038-102497.log` now opens `service-location-sanborn.json` for its 16 members and `service-location.json` for its 29 members. The route parameter and collision rule from step 2 still apply. The plan's implementation note records the additional doc steps required by the brief.

Criterion 4's planned five-file replay command ran on the repair commit. `check repair-b-c4-replays: 0` in `implementation/check-repair-b-c4-replays-1795256853811-159926.log` records 245 passing tests. Criteria 1–3 exercise the resolver and image assigner and do not consume the repaired docs. Their earlier results carry forward, with the criterion 3 assertion correction due below. The worktree is clean.

### Handed to A

- **F2** is a correction of an existing test expectation for criterion 3. In the existing case in `.claude/hooks/tests/family-resolver.test.ts`, assert that both file keys occur as distinct values and that a diagnostic with only `service-north` fails. Use the planned `bun test --isolate ./.claude/hooks/tests/family-resolver.test.ts` proof.

## 2026-11-21 check.review after check.fix

Verdict `ready`. Base `70dec25fc2fc478f4f4ded91010428bed25a67a1`. Reviewed head `fd2ea3da9532a152b364d9c628be4ad940f1f308`. The base stayed the same. Reviewed the two repair commits after `dd55f1b7aca3dad577cfc7b2b23a4e17269fbcf0`.

- **F1 closed.** `b92b4e18e1` uses the printed family key for the composition lookup in both Astro assembly paths. The two Buffalo keys now point at their own files and member lists under the revised instructions. The planned criterion 4 suite passed all 245 cases on that repair (`check repair-b-c4-replays: 0`, `implementation/check-repair-b-c4-replays-1795256853811-159926.log`). The subsequent commit only changes the resolver test, so that proof still applies. No `AREA.md` changed.
- **F2 closed.** `fd2ea3da95` requires both literal file keys in the sorted diagnostic suffix. The deliberate break produces a diagnostic naming only `service-north` and fails the corrected criterion 3 assertion (`check fix-f2-red-break: 1`, `implementation/check-fix-f2-red-break-1795256948522-175480.log`). With the production implementation restored, the planned resolver command passes all 19 tests (`check fix-f2-green: 0`, `implementation/check-fix-f2-green-1795256952441-176655.log`). The commit's `Test-Change:` trailer names the exact file, cites brief criterion 3 and identifies the failure the previous assertion missed. The other original trailers retain their prior review.
- Criterion 2's 31 passing cases carry forward from `implementation/check-end-c2-image-slots-1795256394278-4143036.log`. Both repair commits leave its runner, test and inputs intact.
- Configured `cheap` check exited 0 for the reviewed head and tree `819fad293d8f689a48d32068ed9a86b268a82dac` (receipt `c5dab485-9d7b-455f-931a-0cfe894f4142`, `implementation/check-cheap-1795256982114-178247.log`). All 28 completed check records match the kept logs. There were zero paid or live launches. The worktree is clean.

Both prior fixes are resolved. The repair diff introduces no new finding.
