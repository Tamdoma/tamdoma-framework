# Slot B review

- Base `1fb08dce994cbf0ca4dfcd1589a7a1f17b06883e`
- Reviewed head `31e025d906431d0f5c937e15c0b4031c297b0567`
- Verdict `ready`

Both CLIs use the shared loader. The literal type alias yields a Props map for membership checks. An unresolved member type keeps its prop name and skips shape rejection. The three unreadable contracts reach the existing `props-unavailable` finding for matched map entries. Neither CLI's producer labels nor component selection changed in this diff.

Step 2 in `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` names both supported declaration forms and the finding emitted for inherited, imported and non-literal Props. The phase pointer resolves from the skill. The finalize validator describes the same finding for an unreadable matched entry. No AREA files changed.

## Verification

| Evidence | Result |
| --- | --- |
| `bun run test:check-extracted-entries` at reviewed head | All 38 fixture directories passed, including the three new cases. Both this run and the implementation log show 38, correcting the report's count of 41. `implementation/check-review-b-extraction-1795245593079-832052.log` |
| `bun test --isolate ./.claude/skills/design-create-compositions/test/` at reviewed head | 20 passed. The recorded red run failed both new tests with empty findings. The candidate test and fixture paths are identical between the original red-first commit and the final red-first commit. `implementation/check-review-b-candidate-1795245586126-832058.log` and `implementation/check-props-forms-candidate-1795245214598-607673.log` |
| Final extraction fixtures against the original loader | The planning log used an earlier fixture layout. A detached run of the same suite on `653fff7b73` confirmed that the final absent-prop and unreadable cases both fail on the old loader with exit 0 where exit 1 was expected. In the same scratch worktree, restoring the old named-type shape on the reviewed head also turned the positive extraction case red with `props-misfit cta`. The candidate deliberate-break log shows the same rejection. `implementation/check-review-b-extraction-regressions-1795245670344-832064.log` and `implementation/check-alias-shape-break-1795245289340-616784.log` |
| Composition spine | 110 passed after the inline shape fixture correction. The final amended commits produce the same tree as the proven implementation. `implementation/check-composition-spine-1795245349216-645138.log` |
| Configured `cheap` check | Exit 0 in the leaf receipt for the reviewed head, run `a03d6afb-6ae5-416b-901b-364032d9fa76`. `implementation/check-cheap-1795245431644-658147.log` |

The planned suites ran through their named runner commands. No runner, configuration or lockfile changes filter or disable a planned case. No covered operation was launched and the leaf has no grants.

## Test-Change trailers

Both trailers appear in `653fff7b73` and name the only existing test files changed under the `src/test-files.ts` rule. The previous `season: Fact` stub depended on treating an unresolved reference as an object. Both replacements keep the original wrong-literal assertion meaningful under the brief's unknown-shape rule.

- `Test-Change: .claude/hooks/tests/composition-spine.test.ts season typed member switches to an inline object literal; a named member type has unknown shape under the leaf's alias rule and is never shape-rejected, so the Fact reference no longer rejects a string.` The replacement preserves the same `props-misfit` assertion and matches the corresponding Buffalo Exterminators test hunk.
- `Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/object-prop/components/comp-section-content.astro same substitution on the season prop for the same reason; consumer diff e3c55ccc7..61909e327.` The cited diff contains the exact fixture substitution, and the fixture's expected finding remains intact.

## 2026-11-21 check.repair

Repaired A's F1 in `8dd7883a10` over reviewed head `31e025d906`. Both changes are source comments.

- `scripts/lib/candidate-binding.js` previously described only `"interface Props"` and returned `null` only for source that could not be parsed. The revised summary names both readable forms, distinguishes no declaration from an unreadable declaration, and documents a null member shape.
- `scripts/check-candidate-bindings.js` previously listed `"a Props interface yielding no props"` among the cases that emit `props-unavailable`. It now ties that finding to the shared loader's file and Props readability result, which covers imported, inherited, and non-literal declarations.

Both planned proofs passed on the repair commit. The extraction runner passed 38 fixture directories (`implementation/check-repair-b-extraction-1795245802799-1225153.log`) and the candidate-binding suite passed 20 tests (`implementation/check-repair-b-candidate-1795245796301-1225152.log`). The composition spine passed all 110 tests (`implementation/check-repair-b-spine-1795245797990-1225151.log`). Step 2 still describes the two readable forms and the finding for unreadable forms.

`akrogon verify` recorded a green leaf receipt on `8dd7883a10`. The configured `cheap` check exited 0 (`implementation/check-cheap-1795245844182-1231364.log`).

## 2026-11-21 merge attempt 4638f53b-f2df-4db3-a4d4-1b2ce33fb109

The applied rebase onto `70dec25fc2fc478f4f4ded91010428bed25a67a1` replayed the three reviewed commits unchanged. The original top `e3042b0ac7020acb5e06088f3dd3b57a6d0aac5a` failed `bun run framework:verify` in run `eaf80ff2-f2fe-492a-9cae-f65d14cb261d` (`implementation/check-verify-1795256137496-3624362.log`).

- The verify closure reported `props-forms.test.ts` as unwired. The existing closure test with `AKROGON_BASE=70dec25fc2fc478f4f4ded91010428bed25a67a1` reproduced the failure on the original top (`implementation/check-merge-b-verify-registration-before-1795256221344-3978234.log`).
- In `test:e2e:emdash-kit`, the browser case `fresh localId with content=0 serves an empty collection` timed out after 240000 ms while waiting for local Astro to listen. The leaf diff touches none of that test's inputs or server startup code.

Commit `81f0510e4438eb929947b724fdba5da43d50858b` wires the existing Props regression into `framework:verify:rest-d` through `test:candidate-props-forms`. The same closure test passed all 34 checks (`implementation/check-merge-b-verify-registration-after-1795256236217-3978840.log`). The new alias ran both existing cases successfully (`implementation/check-merge-b-candidate-props-1795256235843-3978841.log`). No test files or expectations changed in the repair commit.

The planned extraction runner passed 39 fixture directories (`implementation/check-merge-b-props-extraction-1795256261983-3991072.log`). The planned candidate directory run passed 20 tests (`implementation/check-merge-b-props-candidate-1795256256212-3991073.log`). Step 2 still names both supported Props forms.

`akrogon verify --attempt 4638f53b-f2df-4db3-a4d4-1b2ce33fb109` passed on `81f0510e4438eb929947b724fdba5da43d50858b`. The merge receipt for run `7bbbd602-986a-495c-ae1b-6ad2fd3166f8` records exit 0 for `bun run framework:verify` (`implementation/check-verify-1795257020354-3979007.log`). The previously timed-out EmDash test passed along with the other 15 browser cases. The Props suite ran through the new registration and passed both cases.
