# Slot B review

Initial review, 2026-11-21. Verdict `fix`.

- Base `008cc396383522df9389de72bd87e676183e1326`
- Reviewed head `8e36dfd1085694f99ac7552d4025b662fc751d99`

## Fixes

- **F1. An unreadable variant file crashes both checkers.** A build can have a matched image entry whose Astro file is visible to the checker but lacks read permission. `componentFileFor` can stat a regular file in that state, and the unguarded read in `.claude/skills/_shared/libraries/component-loader/index.js:171` throws before either checker emits its finding. In a temporary copy of the passing fixtures I removed read permission from the selected variant files. Both CLI invocations exited 1 with an uncaught `EACCES` and empty finding streams. The brief requires a finding when the selected component file is unreadable. The extraction gate needs that line to route the repair to the component producer. Evidence: `check review-b-unreadable-variant: 0 implementation/check-review-b-unreadable-variant-1795246396995-1412476.log`. The diagnostic exit confirms that both CLIs failed as reproduced.
- **F2. The candidate test permits a fallback to base Props.** The assertion at `.claude/skills/design-create-compositions/test/variant-component-lookup.test.ts:39` accepts any output containing `props-unavailable`. I deliberately broke a temporary copy of the real candidate CLI so that it still emitted the finding and then loaded the base Props. The CLI added `props-misfit image` and all three tests still passed. Criterion 1 explicitly requires no base fallback. The existing test can check that this fixture emits only the expected blocking finding. The extraction fixture already checks the finding count. Evidence: `check review-b-candidate-fallback-proof: 0 implementation/check-review-b-candidate-fallback-proof-1795246446236-1421565.log`.
- **F3. Both findings identify the healthy base component as unreadable.** Component-build Step 7 explicitly supports separate base and image files. When the selected image file goes missing from such a build, both checkers take the finding target from `section.component` (`check-candidate-bindings.js:652` and `check-extracted-entries.js:975`). Both report `comp-hero:unreadable` even though `comp-hero.astro` exists and the failing map entry is `comp-hero-image`. Gate 12 documents the unreadable matched component as the target. Extraction coverage Step 4 hands the line verbatim to the component-build producer, so the repair is pointed at the wrong component. This is the concrete consequence of plan D2. Evidence: the unmodified CLI output in the F2 log and `check review-b-extracted-missing-target: 0 implementation/check-review-b-extracted-missing-target-1795246460626-1422073.log`.

## Verification

- Read back the plan's pre-fix fixture runs and the implementation's current-head runs. The extracted-entry fixtures caught all three changed cases before the fix and passed after it. The focused candidate run caught the pass and missing-file regressions before the fix. The planned candidate suite passed all 21 tests on the implementation head. The unknown-property rejection also passed before the fix. No runner, fixture or helper changed after the reported green runs.
- The implementation's configured `cheap` check passed on the reviewed head. The plan places `test:action-check` in `cheap`, while `package.json` puts it under `framework:verify:rest-c`. I ran the planned standalone action fixture command to keep current-head evidence. `check review-b-action-fixtures: 0 implementation/check-review-b-action-fixtures-1795246397984-1412475.log` includes the passing image-variant case.
- Checked the variant contract in `.claude/skills/design-create-compositions/kit/contracts.md`, finalize Gate 12 in `subroutines/finalize/composition-validator.md`, and the build's component-build and extraction coverage subroutines. F3 records the behavior that diverges from the documented finding contract. The diff changes no `AREA.md` or index pointers.
- `Test-Change:` trailers in `008cc39638..8e36dfd108`: none. The files matched by Akrogon's test path rule were all added. The two modified files were product scripts.
- No grant-backed launch or credential was used. The leaf timing records and check logs show local proof commands.
- `git diff --check` passed and the implementation worktree was clean at the reviewed head.

## 2026-11-21 check.repair

Reviewed head `8e36dfd108`. Repaired head `eedfca06ab`.

- **F1 repaired** in `37463291f8` (CLI reproduction) and `4dd68a9f1c` (product fix). The shared loader returns `unreadable` for filesystem failures from the file read, and rethrows unrelated errors. The candidate regression ran as an unprivileged user. It skips Windows and root because chmod does not give the test the same read-denied behavior there. The extraction CLI also reported the expected finding on a permission-denied variant.
  - Red `check repair-unreadable-red: 1 implementation/check-repair-unreadable-red-1795246647074-1435670.log` with `EACCES` on stderr.
  - Green `check repair-unreadable-green: 0 implementation/check-repair-unreadable-green-1795246665331-1436500.log`.
- **F3 repaired** in `60266c32e1` (CLI reproduction) and `eedfca06ab` (product fix). Both checkers use the existing map-entry identity lookup to report the selected component ID. The lookup's existing architecture-check caller uses the same function through the resolver module. The repair changes plan D2's diagnostic target to match the Gate 12 contract.
  - Red `check repair-variant-target-red: 1 implementation/check-repair-variant-target-red-1795246684390-1439258.log` showing `comp-hero:unreadable`.
  - Green `check repair-variant-bindings: 0 implementation/check-repair-variant-bindings-1795246718602-1442616.log`. The extraction CLI also reported `comp-hero-image:unreadable` for missing and permission-denied files. `check repair-extraction-variant-target: 0 implementation/check-repair-extraction-variant-target-1795246718193-1442622.log`.

Reran the planned candidate suite (23 passed), extracted-entry fixtures (`check repair-variant-entries: 0 implementation/check-repair-variant-entries-1795246722585-1442617.log`) and standalone action fixtures (`check repair-action-fixtures: 0 implementation/check-repair-action-fixtures-1795246719108-1442620.log`). The composition page-map suite passed all 11 tests (`check repair-composition-page-map: 0 implementation/check-repair-composition-page-map-1795246719834-1442621.log`). These runs used the tree committed as `eedfca06ab`. The configured `akrogon verify` check is pending the merge path.

### Handed to A

- **F2** requires correcting an existing test expectation. Criterion 1's no-base-fallback proof in `variant-component-lookup.test.ts` currently accepts extra blocking findings. Use the planned Bun candidate suite to check that the missing-file case emits only the expected `props-unavailable` finding, then show that the F2 deliberate fallback fails the strengthened assertion.

## 2026-11-21 check.review after check.fix

Verdict `ready`. Base `008cc396383522df9389de72bd87e676183e1326`, prior reviewed head `8e36dfd1085694f99ac7552d4025b662fc751d99`, current head `8d8e3d41debc5c848e5f4cb4fda14a99b8213f1a`. The base did not move. The only change after B's repaired head `eedfca06ab` is the missing-file assertion and its comment.

- **F1 and F3 confirmed.** Slot A's candidate suite exercised both regression tests on the current head. The extraction CLI evidence above covers the same missing and permission-denied variant paths. The report's check.fix entry records the selected variant ID as the current behavior and supersedes the initial limitation about the base ID.
- **F2 confirmed.** The current test requires the one expected finding line. I independently reintroduced the fallback in a temporary copy of the current checker. The missing-file case alone failed on the extra `props-misfit image` line. `check recheck-fallback-red: 1 implementation/check-recheck-fallback-red-1795246886568-1490767.log`.
- Read back `check checkfix-bindings: 0 implementation/check-checkfix-bindings-1795246804118-1457388.log` (23 passed) and `check checkfix-entries: 0 implementation/check-checkfix-entries-1795246808789-1457685.log` (all fixtures passed). The action and page-map inputs are identical to B's passing runs. The configured leaf check passed on the current tree in verify run `bcb175dc-e116-42ec-a47b-5766595154da` (`check cheap: 0 implementation/check-cheap-1795246834704-1459749.log`).
- The three `Test-Change:` trailers in base through head cover `variant-component-lookup.test.ts`. `37463291f8` cites F1 and the brief's unreadable-file requirement, `60266c32e1` cites F3 and component-build Step 7's separate-file layout, and `8d8e3d41de` cites F2 and the demonstrated fallback. All match the changes and their evidence.
- No new defect found in the repair diff. No grant-backed operation ran. `git diff --check` passed and the worktree was clean.

## 2026-11-21 merge attempt 26dc6958

Rebased prior reviewed head `8d8e3d41debc5c848e5f4cb4fda14a99b8213f1a` from base `008cc396383522df9389de72bd87e676183e1326` onto `aa306706b1d6b37e2f5046a25f23a29170c26439`. Resolved head `9931cd13964c0bbfccdce41972a517a1159e8709`.

Resolved two import conflicts in `check-extracted-entries.js` by retaining main's binding resolution and section-contract imports alongside the leaf's component resolver. The range diff accounts for all eight commits. The extraction checker conflicts and the loader's surrounding Props parser context explain the three differing patches. `git diff --check` passed and the retired-lesson helper found no removals. Evidence `check merge-variant-range: 0 implementation/check-merge-variant-range-1795259608489-1444044.log`.

On the rebased head, the extraction and action fixtures passed, the candidate suite passed 27 tests, and the composition page-map suite passed 11 tests. Evidence `check merge-variant-proofs: 0 implementation/check-merge-variant-proofs-1795259638376-1444464.log`.

The full merge suite exposed an unwired test file in the `verify-aliases` closure check. `package.json` already ran the action fixtures through `test:action-check`, but that Bun invocation omitted `variant-component-lookup.test.ts`. Commit `0b3285a376eff425412cb375a18c3b6cfcb291d3` adds the variant test to the existing invocation without changing test expectations or the planned proof commands. The closure suite passed all 34 tests (`check merge-variant-registration: 0 implementation/check-merge-variant-registration-1795259855317-1691406.log`), and `test:action-check` ran the variant file and passed 21 tests (`check merge-variant-action: 0 implementation/check-merge-variant-action-1795259856645-1691408.log`).

The first `akrogon verify --attempt 26dc6958-8371-41a0-9e73-8a10143d040a` completed red on base `aa306706b1d6b37e2f5046a25f23a29170c26439` and head `9931cd13964c0bbfccdce41972a517a1159e8709`. The closure check named `.claude/skills/design-create-compositions/test/variant-component-lookup.test.ts` in `unwired`. Receipt run `fe446e46-d381-4a14-bac6-1697e70c2aec`. Evidence `verify verify: 1 implementation/check-verify-1795260375717-1444586.log`.

The rerun of `akrogon verify --attempt 26dc6958-8371-41a0-9e73-8a10143d040a` was green on `0b3285a376eff425412cb375a18c3b6cfcb291d3` over the same base. Receipt run `e6864d32-0e6b-4aa2-84fb-e4437dc45d98`. Setup `verify setup: 0 implementation/check-setup-1795260387929-1824964.log`. Full suite `verify verify: 0 implementation/check-verify-1795261155642-1824964.log`. The full suite ran the variant test and passed the closure check.

The final merge gate returned `ok`. Akrogon reported `moved merged` and `deployed aa306706b1d6..0b3285a376ef`. Confirmed the leaf state is `merged` and remote `refs/heads/main` points to `0b3285a376eff425412cb375a18c3b6cfcb291d3`.
