# Slot B review

2026-11-25 · `check.review` · Verdict `fix`

- Base `bc8ea675504d0919e0cdb637e8ec04a5d767a5f3`
- Reviewed head `14a3d6bb48074fb23d8e37fc98e1f84680588183`

## Fixes

**F1 · Criterion 2 proof leaves the office with the failed read out of the selection.** In `.claude/hooks/tests/ia-spine.test.ts:3077`, the failed-read case sets the beta office's home read to failed, places Amherst under alpha, and gives beta's Grand Island zero facts. Both beta areas are ineligible before any home-read check. The test then expects only alpha's Kenmore. A planner that still stops on an eligible area whose office home read failed, or silently drops the area, passes the case. The planning red log `implementation/check-grl-planpages-red-1795621842309-3581053.log` failed because an earlier alpha assertion saw the old `read` field. The separate base repro `implementation/check-grl-geo-missing-red-1795621877018-3583151.log` shows the distinct failure when Amherst is eligible under beta. Give Amherst facts under beta in the existing failed-read case, keep the home read failed, assert that the CLI emits the beta/Amherst row, and show that restoring the missing-home-read stop makes that case red.

**F2 · Criterion 1 refusal loses the route when the forbidden YAML key has a blank value.** A writer's page plan can leave a bare `reads:` on an otherwise valid `geo_area` or `geo_service` entry. The YAML loader parses the value as null. `ia-plan.ts:108` validates the value as a list before the geo rule at `ia-plan.ts:493` runs. The CLI exits with `PAGE_PLAN_INVALID` naming the array index and `reads` field, so the user gets neither the route nor the `READS_MISMATCH` the design requires for any geo entry carrying the key. Apply the geo key-presence rule at the parsing boundary before validating the value as a list, keeping the existing list validation for non-geo entries. Prove the refusal at the CLI on a plan with a blank geo `reads:` key.

## Verification

- `check grl-review-b-boundaries: 0` in `implementation/check-grl-review-b-boundaries-1795624848361-207511.log`. On a scratch copy of the recorded Buffalo competition reads, marking the home read failed still gave 16 Buffalo geo pages, including Alden with eight facts. This confirms the planner behavior on the reviewed head. On a copy of the recorded plan, the real checker refused `reads: []` with `READS_MISMATCH /locations/buffalo-ny/alden` and refused a null value with only `PAGE_PLAN_INVALID ... routes[3].reads: must be a list`.
- Read the kept planned proof logs. `grl-stamp` ran both stamp roles, `grl-check` ran the list-present refusal and non-geo case, `grl-planpages` ran the join test described in F1, and `grl-docs` ran its documentation case. The whole-file runs `implementation/check-grl-page-identity-1795623165285-3734372.log` and `implementation/check-grl-ia-spine-1795623192690-3735448.log` show 39 and 195 passes, respectively, with zero failures. The full files on implementation head `d3f3057594` contain the same test and fixture content as the reviewed head. The later trailer commit leaves tree `3ed92c9abb1105c4c6ce14ccdf9c085f40aa8a86` unchanged.
- Checked the green leaf verify receipt `8898da46-1130-4308-9610-70b746445d9a` for that tree and read its kept `implementation/check-cheap-1795623288742-3773985.log`. The configured cheap command exited 0. No test, fixture, runner, or command changed after that proof. The report's wave-1 scheduling correction deferred fixture-bound cases to the integrated build. Those cases ran in the named full-file commands with the original runner and selection.
- Read the live Page Identity Stamp and Page Plan Check workflow in `arch-create-ia/SKILL.md`, the Page Plan contract, the local mapping sections, the IA spine recording instructions, and the wireframe plan-units contract. The stamp runs before the check. Both writer docs now tell the model to omit the key and describe what the stamp and check do. The scope keeps 16 Buffalo geo entries and 42 routes. The real evidence, wireframe and SEO consumers replay on the re-cut scope. No changed `AREA.md` or index pointers.
- Traced the evidence parse-list union and the wireframe geo facts-only branch. They support the recorded no-fresh-run reasons in `plan.md` for these fixtures. No covered operation was run in review.

## Test-Change trailers

The changed-path rule in `src/test-files.ts` covers both test files and all six paths under the fixture directory. All eight paths have trailers.

| Commit | Changed path | Citation judgment |
|---|---|---|
| `acf889795e` | `.claude/hooks/tests/ia-spine.test.ts` | The leaf brief supports dropping the old geo-read expectations. The new refusal and prose cases address criteria 1 and 3. F1 identifies the missing criterion 2 proof. |
| `acf889795e` | `.claude/hooks/tests/page-identity.test.ts` | The two added stamp cases implement criterion 1. The prior cases are unchanged. |
| `14a3d6bb48` | `.claude/hooks/tests/fixtures/ia-spine/README.md` | D6 and design correction 5 support describing the Buffalo office keep. |
| `14a3d6bb48` | `.claude/hooks/tests/fixtures/ia-spine/evidence/buffalo/scope.yaml` | D5 and criterion 4 support the re-cut scope with all 16 geo routes preserved. |
| `14a3d6bb48` | `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` | D5 and the README stamp procedure support the restamp. The recorded plan diff removes only geo reads. |
| `14a3d6bb48` | `.claude/hooks/tests/fixtures/ia-spine/scripts/cut-scope.ts` | D4 and design correction 5 support keeping the entries by office after the reads drop. |
| `14a3d6bb48` | `.claude/hooks/tests/fixtures/ia-spine/wireframes/buffalo/inputs/scope-first.yaml` | D5 and the documented wireframe input edit support rebuilding the scope without the two cockroach entries. |
| `14a3d6bb48` | `.claude/hooks/tests/fixtures/ia-spine/wireframes/buffalo/inputs/scope.yaml` | D5 and the documented wireframe input edit support copying the cut and reapplying the Buffalo locks. |

## 2026-11-25 · check.repair

Reviewed both initial records against `14a3d6bb48074fb23d8e37fc98e1f84680588183`. F1 is a correction to the existing criterion 2 proof using the same CLI and test runner. A recorded no Fixes.

### Repaired by B

- **F1.** Commit `0344c28325c32c4cb3f65af00a2ab9d7bfedb9b7` corrects the failed-home-read case in the existing `[ia-c5]` Bun test, which invokes the real `plan-pages.ts` CLI. Previously Amherst's facts belonged to alpha-ny, and the test expected only Kenmore. The case now assigns Amherst's facts to beta-ny and expects both Kenmore and Amherst while beta's home read is failed. Brief criterion 2 is the source. The wrong-office and zero-facts cases still run.
- The deliberate break restored the base's `GEO_READ_MISSING` stop while retaining the current geo row shape. The old case passed in `check grl-f1-old-break: 0` (`implementation/check-grl-f1-old-break-1795625265264-626228.log`). With the same break and test selection, the corrected case failed with `GEO_READ_MISSING: beta-ny has no current ok home read for geo area Amherst` in `check grl-f1-corrected-break: 1` (`implementation/check-grl-f1-corrected-break-1795625281671-931605.log`). With the source restored, the corrected case passed on the commit in `check grl-planpages: 0` (`implementation/check-grl-planpages-1795625295411-937785.log`).
- The same commit passed the planned targeted checks `grl-check` (`implementation/check-grl-check-1795625295625-937781.log`) and `grl-docs` (`implementation/check-grl-docs-1795625295301-937780.log`).
- The planned full IA replay passed all 195 tests in `check grl-ia-spine: 0` (`implementation/check-grl-ia-spine-1795625323576-937779.log`). The page-identity tests and their inputs have the same content as in the prior 39-test green run.

### Handed to A

- **F2.** The geo key-presence check needs a product change and a CLI regression case for a blank `reads:` value. The existing assertions cover list values. The slot B diagnostic logs the blank-value output and checks the exit code, so it does not enforce the required code and route. The product change and its proof go together to A.

## 2026-11-25 · check.review after check.fix

Verdict `fix`. Reviewed base `9fc908d221a431b3377fb78eb37c9abf66d7e5f9`, head `26703e08bca0d2eab96f977c685b4da4ba00c2af`.

- Recomputed `git range-diff bc8ea675504d0919e0cdb637e8ec04a5d767a5f3..14a3d6bb48074fb23d8e37fc98e1f84680588183 9fc908d221a431b3377fb78eb37c9abf66d7e5f9..26703e08bca0d2eab96f977c685b4da4ba00c2af`. All five prior commits matched patch-for-patch. Reviewed the rebased F1 correction `35a589a0f4`, F2 reproduction `76bec8b1be`, and F2 fix `26703e08bc`. The main commit is outside the review.
- F1 holds. The rebased case still gives beta's Amherst facts, fails beta's home read, and asserts the Amherst output row. Its original `Test-Change:` trailer cites criterion 2 and the evidence is recorded above.
- F2's checker diagnostic works. `check grl-f2-repro-red: 1` (`implementation/check-grl-f2-repro-red-1795625426033-1009478.log`) shows the old shape refusal. `check grl-f2-green: 0` (`implementation/check-grl-f2-green-1795625938958-1332281.log`) shows the new case passing with the expected route and `READS_MISMATCH`, and the non-geo blank control still failing shape validation. The reproduction's `Test-Change:` trailer cites F2 and adds a case without changing an expectation.
- The planned whole-file proofs ran after both test and parser changes. `check grl-ia-spine: 0` (`implementation/check-grl-ia-spine-1795625981883-1496984.log`) passed 196 tests, including F1, F2, the planned checker and docs cases, and the consumer replays. `check grl-page-identity: 0` (`implementation/check-grl-page-identity-1795625988329-1523879.log`) passed 39 tests, including the stamp cases. Leaf verify receipt `53e9468b-dc20-4014-b9a3-6f6ce6b41540` is green on the reviewed head. The configured cheap log is `implementation/check-cheap-1795626041628-1548659.log`. The repair changed no runner, fixture, or documented command.

### Fix introduced by the repair

**F3 · Wireframe prep now accepts a plan that the shared parser previously refused.** The documented wireframe build passes its handoff's `page_plan_path` directly to `build-parse-list.ts` (Step 1 of `.claude/skills/arch-create-wireframe/subroutines/prep/plan-units.md`). A writer's or editor's bare `reads:` on a geo row reaches that CLI through its normal `--plan` input. `wireframe-evidence.ts:142` calls the same `readPagePlan` used by the checker. The repair at `ia-plan.ts:133` normalizes null in that shared loader, so only the IA checker goes on to reject the key. On the real Buffalo scope with a bare `reads:` added to Alden, wireframe prep exited 0 and wrote both the parse list and the vendor task input for 67 pages. Before the repair the shared list shape rejected that null value with `PAGE_PLAN_INVALID`. The Page Plan contract requires list values, and criterion 1 changes the IA checker's diagnostic. Keep the route-specific failure in the checker and preserve strict downstream parsing. Verify that the checker still names Alden and that wireframe prep stops before writing outputs on the same invalid plan.

Evidence: `check grl-recheck-parse-list: 0` (`implementation/check-grl-recheck-parse-list-1795626122925-1628620.log`) records the successful local reproduction. The probe used the documented CLI with the recorded Buffalo reads and marks. Its scratch files were removed after the run.

## 2026-11-25 · check.repair for F3

Reviewed head `26703e08bca0d2eab96f977c685b4da4ba00c2af`. The F2 test exercises only the IA checker. The wireframe evidence replay uses valid scopes, so it passes despite the shared parser widening. The prior `grl-recheck-parse-list` diagnostic explicitly reproduces the bad success and is not an acceptance test. The worktree is clean.

The changed loader also serves `readStampedPlan` callers in wireframe units, content prep, and SEO checking. Keeping the shared loader strict preserves the previous shape validation across those callers. The IA checker can report the forbidden geo key with its route at its own boundary.

### Handed to A

- **F3.** The parser change and its regression proof go together. No existing test requires `build-parse-list.ts` to reject a blank geo `reads:` key. Add a red-first case at that CLI using a scratch copy of the Buffalo scope and its recorded reads and marks. Require `PAGE_PLAN_INVALID` and absence of both output files. Keep the existing F2 checker case green so it still requires the route and `READS_MISMATCH`. The reproduction and kept log are in the preceding review entry.

## 2026-11-25 · check.review after F3 repair

Verdict `ready`. Reviewed base `ff008d31181890460144ee0f0c569ae8edc12e91`, head `f68f938659cd1c5428000e9ac83b620218eda91d`.

- Recomputed `git range-diff 9fc908d221a431b3377fb78eb37c9abf66d7e5f9..26703e08bca0d2eab96f977c685b4da4ba00c2af ff008d31181890460144ee0f0c569ae8edc12e91..f68f938659cd1c5428000e9ac83b620218eda91d`. Every prior patch matched. The only new leaf commits are the F3 reproduction `6db1f4a91a` and fix `f68f938659`.
- F3 is resolved. Wireframe evidence still calls the strict `readPagePlan`. All `readStampedPlan` callers inherit the same strict validation. The new test uses the documented parse-list CLI on the Buffalo scope with a blank Alden `reads:` and checks for `PAGE_PLAN_INVALID` and an empty evidence output. It failed before the fix with exit 0 (`implementation/check-grl-f3-repro-red-1795626300659-1899662.log`) and passed after (`implementation/check-grl-f3-green-1795626342808-1964938.log`). The `Test-Change:` trailer cites F3 and adds one case with no prior assertion changes.
- F2 remains fixed. Only `checkPagePlan` uses the checker-specific loader. Its unchanged CLI case still requires the geo route and `READS_MISMATCH` and confirms that blank non-geo `reads:` retains the shape error (`implementation/check-grl-f2-green2-1795626343866-1966040.log`). The Page Plan contract and wireframe prep instructions agree with the repaired behavior.
- The reviewed head passed 197 IA spine tests, including F1, F2, and F3, and all 39 page-identity tests. Read `implementation/check-grl-ia-spine-1795626418552-1991434.log` and `implementation/check-grl-page-identity-1795626423255-2081646.log`. Both full runs followed the final code and test changes. Green leaf verify receipt `fe0916b4-a5ce-44a9-8261-fad63a9e99ec` records the configured cheap check at exit 0 (`implementation/check-cheap-1795626464107-2084123.log`). The repair used local replay evidence.
