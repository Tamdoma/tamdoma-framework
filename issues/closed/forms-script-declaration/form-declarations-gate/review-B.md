# Slot B review

Base `1102819a59d74e401c739cbada46c440d558417b`  
Reviewed head `59cc4846e28f60591504f233e23def277fcfe8c6`  
Verdict `fix`

## Fixes

- **F1 · Criterion 3.** The landing fixture passes without a reserved variant. It writes `/offer-a/v/b` into form-keys and the dist fixture, but its `offers.yaml` row has only `slug` and `form_entries` (`forms-declaration.test.ts:321–344`). The real `prep/forms-provision.md:90–95` takes variant routes from the offer reservation in `offers.yaml`, where `reserve-offer.ts:74–86` writes them to `routes`. `declare-forms.ts:124–132` only checks the slug, so the current green run leaves the named reserved-variant scenario unproved. Use the existing reservation helper or seed a valid reservation with the variant route, and exercise that route through the existing declaration and gate CLIs.
- **F2 · Criterion 4.** The route proof passes with the gate disabled. `gate-route-binding-live-list.test.ts:29–31` derives its expected launch list using the same `enabled` setting as the executor, and the gate-specific test at lines 137–143 checks blocking, routes and artifacts while leaving enablement unasserted. The other planned files check artifact declarations and an older replay that explicitly excludes this script. An isolated `enabled: false` registry omitted the gate on build-verify and all three targeted launch/binding cases still passed. This registry flag would let a mismatched forms manifest through the build-verify gate set. Independently assert one launch on build-verify and none on the other exercised routes. Evidence: `check b-disabled-route-cases: 0 implementation/check-b-disabled-route-cases-1795218138461-3645940.log`.
- **F3 · Criterion 6.** `post-build-gate.md:344` sends `FORMS_YAML_INVALID` to `finalize/forms-declaration` for repair. For either invalid manifest named by criterion 2, a build operator following this row gets blocked at the writer again. `declare-forms.ts:149–153` loads the existing file before writing, and `mergeEntries` at lines 113–115 dereferences each row. The documented writer CLI returned `YAMLException` for the syntax error and `TypeError` for the null row. Clarify what must be resolved at the existing manifest before rerunning the producer. Evidence: `check b-invalid-manifest-recovery: 0 implementation/check-b-invalid-manifest-recovery-1795218138141-3645922.log` (the probe expected both writer calls to exit 1).

## Verification

- C1–C2: `npm run -s test:sb-forms-declaration` passed 17 tests in `implementation/check-c1-sb-forms-declaration-1795217847527-3525128.log`. The self-test exercises all seven finding codes, the two CLI cases exercise syntax and null failures without stacks, and the same synthetic dist passes with the writer's output and fails with the shortened manifest. The gate script matches Buffalo `f772a0b07` apart from the two YAML corrections.
- C3: The landing case invokes both real CLIs with `--offer-slug` and exercises a synthetic dist. See F1 for the difference from the named reservation.
- C4: The planned three-file `bun test --isolate` run passed 30 tests in `implementation/check-c4-gate-binding-1795217851129-3525940.log`. The live row is blocking, bound only to build-verify, and carries `artifacts: []`. See F2 for the missing independent launch assertion.
- C5: The corrected refusal test passed in the planned 299-test run at the reviewed head, `implementation/check-c5-validate-handoff-green-1795217894594-3547816.log`. The report's earlier red attributed to optional `forms_path` was actually a `ReferenceError` in `implementation/check-validate-handoff-red-1795217704411-3459324.log`. The current test failed deliberately when run with the base receiving manifest, which admitted the same handoff with optional `forms_path` (`check b-admission-optional-probe: 1 implementation/check-b-admission-optional-probe-1795218187449-3658243.log`). A separate probe confirmed that the current fixture gives only the `forms_path` error and is valid when that field is supplied (`check b-admission-fixture: 0 implementation/check-b-admission-fixture-1795218050471-3625633.log`).
- C6: Read the changed Content Safety bullet, checklist, and recovery rows against the gate and producer docs. Both named producer files exist. All five build-verify blueprint bindings carry `forms_path`. See F3 for the recovery error.
- `akrogon verify` recorded a green configured cheap check on the reviewed head in `implementation/check-cheap-1795217921587-3552761.log`. C1–C4 proof inputs are unchanged since `95c10858`. The later commit changes only the C5 test. The suite runner and planned file selection are intact. No AREA.md changes. `git diff --check` is clean.
- `grants: []`. The recorded check runs and timings show local setup, test and verify commands. No paid or live operation appears in the artifacts.

## Test-Change trailers

All listed paths match the changed-test rule in akrogon `src/test-files.ts`.

| Commit | Path | Trailer source and judgment |
|---|---|---|
| `898139467` | `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` | Adds the seven-code self-test, YAML syntax and null-row checks, and landing case for criteria 1–3. The addition is in scope. F1 covers the claimed reservation. |
| `898139467` | `.claude/hooks/tests/gate-route-binding-live-list.test.ts` | Criterion 4 and the dated Buffalo route-filter port justify the route-specific expectation and `forms_path` input. The main symlink stays in use. F2 covers the remaining execution-proof gap. |
| `898139467` | `.claude/hooks/tests/gate-route-binding-replay.test.ts` | Criterion 4 and contracts picks 5 and 8 explicitly authorize the exclusion. The preserved recording predates the gate. Fresh recording belongs to `gate-route-binding-rerecord`. |
| `898139467` | `.claude/hooks/tests/validate-handoff-schema.test.ts` | C5 names the admission case. The commit adds it alongside the existing cases. |
| `59cc4846e` | `.claude/hooks/tests/validate-handoff-schema.test.ts` | Corrects the new C5 case's cache function and handoff envelope. `validate-handoff-schema.ts:888` appends the input description, so the revised assertion checks the input-specific error. The current red/green evidence above covers the corrected case. |

## 2026-11-21 check.repair

- **F3 repaired** in `c62fcd6d7`. Before, the failure table directed an invalid forms.yaml to `finalize/forms-declaration` directly. The review probe showed both invalid-input examples fail in that writer. The corrected row directs the operator to “Restore a valid forms-config-v1 copy of forms.yaml with other owners' entries intact” before rerunning the writer and build. The checklist no longer describes every validation failure as a parse failure. C6 verified by reading the recovery row against the writer's existing-manifest read and scope merge.
- The planned C4 and C5 runs passed on `c62fcd6d7` after the doc repair. C4 had 30 passes (`check b-repair-c4: 0 implementation/check-b-repair-c4-1795218325483-3770515.log`). C5 had 299 passes (`check b-repair-c5: 0 implementation/check-b-repair-c5-1795218328724-3770516.log`). The C1–C3 suite inputs are unchanged. The latest C4 green run still has the proof gap in F2.
- Both slots reviewed `59cc4846e`. Slot A recorded no additional findings. Worktree clean after the F3 commit.

### Handed to A

- **F1 · C3** is a missing case in the planned `npm run -s test:sb-forms-declaration` proof. Use the existing reservation helper or a valid offers.yaml fixture with the variant recorded under `routes`, then prove the offer-bound declaration and gate against the built variant.
- **F2 · C4** is a test-expectation correction in `gate-route-binding-live-list.test.ts`. Use the existing live-list harness and planned three-file Bun command to assert one actual form-declarations launch on build-verify and none on the other exercised routes. Show that disabling the gate makes the assertion fail.

## 2026-11-21 check.review after repair

Base `1102819a59d74e401c739cbada46c440d558417b`  
Prior reviewed head `59cc4846e28f60591504f233e23def277fcfe8c6`  
Reviewed head `c666ef6eca0bd5502e9db589c2699184f684a647`  
Verdict `ready`

- **F1 closed.** The landing fixture now uses `reserveOffer` to write the reservation for variant `b`. It asserts the exact index and variant routes produced by the real offer-bound declaration CLI before running the gate against the published dist fixture. The shortened manifest still fails on the variant route.
- **F2 closed.** The new cases count observed script launches with expectations independent of the registry's enabled flag. They expect one launch on build-verify and zero on default and page-assembly-finalize. With the gate disabled, only the positive case failed, with expected 1 and observed 0 (`check probe-gate-disabled: 1 implementation/check-probe-gate-disabled-1795218452835-3912303.log`).
- **F3 closed.** The doc repair in `c62fcd6d7` is intact. The recovery row requires a valid manifest that preserves other owners' entries before rerunning the declaration writer.

C1–C3 and C4 reran on the committed head using the plan commands. C1–C3 passed 17 tests (`check b-recheck-c1-c3: 0 implementation/check-b-recheck-c1-c3-1795218574588-3968498.log`). C4 passed 33 tests (`check b-recheck-c4: 0 implementation/check-b-recheck-c4-1795218577223-3968497.log`). C5's 299-test repair run remains applicable (`check repair-c5-validate-handoff: 0 implementation/check-repair-c5-validate-handoff-1795218461030-3915385.log`). The repaired tree `216065ae3d752a50fa7854431e457aa04c936d2d` has the green leaf receipt `fc2b03a0-4d2c-491a-8168-029d06134c65`, with output in `implementation/check-cheap-1795218490908-3916585.log`.

Both `Test-Change` trailers in `c666ef6ec` cite the applicable review finding and name the exact changed test file. The landing fixture change follows C3's reserved-variant requirement. The additive launch assertions follow C4's route and execution-count requirements. The base, proof commands, and test selection are unchanged. No additional findings. The repair diff passes `git diff --check`.

## 2026-11-21 merge attempt 893ef577-1685-4ccd-abe4-e82ea5e60b66

- Rebase target `32dda558260a05ed4f80fbb6a8676507bc98707d` and rejected top `b786f8f0960f69ab41fab8a6a93e6e3e552e2e04`. Range-diff against `1102819a59..c666ef6ec` matched all five commits unchanged. Worktree clean.
- Automatic `akrogon verify --attempt 893ef577-1685-4ccd-abe4-e82ea5e60b66`, run `2ef1ad38-6850-4a90-a372-427c4896db97`, recorded the failing command `bun run framework:verify` with exit 1. Log `implementation/check-verify-1795222145677-1044482.log`.
- **F4 · C1 proof.** The full suite's existing `no-test-respawn.test.ts` guard reports `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts :: Bun.spawnSync -> --self-test`. The failing case is “owned surfaces spawn no test files, lanes or self-test runs > no banned literal inside any spawn call”. The leaf added that nested self-test invocation. The receipt's other red case, “a consumer repo with no framework objects > test:satellite-content exits 0”, reports the same guard failure in the nested suite. The configured command has a cause in this leaf, so the known-red path does not apply.
- **Handed to A.** Reproduce F4 on the rejected top with `bun test --isolate ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` through `akrogon run-check`. Use the existing Bun runner and gate CLI to keep all seven finding-code cases and the passing case observable without spawning self-test mode from a test. Keep the guard intact and rerun the narrow guard and `npm run -s test:sb-forms-declaration` on the repaired head. This changes how C1 is proven, so A owns the correction and its evidence.
- The same merge log also prints a remote-image fixture failure, `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443`. Verify recorded no separate remote-image failure name. The leaf diff does not touch its runner or fixture, and this pass established no cause for that assertion. The recorded command remains red and needs a fresh merge receipt after repair.

## 2026-11-21 check.review after merge repair

Base `32dda558260a05ed4f80fbb6a8676507bc98707d`  
Rejected merge top `b786f8f0960f69ab41fab8a6a93e6e3e552e2e04`  
Reviewed head `2a8451849977a8d15e31baf29e2e390873e16b8f`  
Verdict `fix`

- **F4 code and proof verified.** The only repair diff is in `forms-declaration.test.ts`. Its `Test-Change` trailer cites F4. The Bun suite now exercises the real gate CLI with the same eight fixtures, including the passing case and each finding code. C1's planned command is still `npm run -s test:sb-forms-declaration`. That command passed 24 tests on the committed head (`check b-f4-recheck-forms: 0 implementation/check-b-f4-recheck-forms-1795222408177-1637572.log`). The narrow merge guard `bun test --isolate ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` passed seven (`check b-f4-recheck-guard: 0 implementation/check-b-f4-recheck-guard-1795222407617-1637583.log`). The guard and product script are unchanged. In an isolated scratch copy, dropping `FORM_UNDECLARED` generation failed the new undeclared case because the gate returned success (`check b-f4-undeclared-break: 1 implementation/check-b-f4-undeclared-break-1795222407618-1637681.log`).
- **F5 · Merge repair evidence.** The F4 section of `implementation/report.md` gives the commands, failure text, green output and repaired head, but omits the rejected run's base and head and the green rerun's base. Its earlier summary still gives the pre-rebase base `1102819a59`. This leaves the mandatory merge-repair record unable to tie the red and green results to the rebased code. Record the rejected merge run `2ef1ad38-6850-4a90-a372-427c4896db97` at the base and rejected top above, and record the narrow rerun at the same base and repaired head above. Include the equivalence evidence from the deliberate omission probe. The existing logs and receipt supply the evidence. This finding needs a report correction only.
- Configured leaf verification is green for the repaired tree `286969e5338d2d9d5ef744eed936fcf3a0542b18`, receipt `235cec6d-88a0-4d8f-a7bd-0ef8e77ea2ef`, log `implementation/check-cheap-1795222323662-1495820.log`. The worktree is clean and the repair diff passes `git diff --check`.

## 2026-11-21 check.repair for F5

- **F5 closed.** The F4 section of `implementation/report.md` now ties the rejected `bun run framework:verify` receipt to base `32dda558260a05ed4f80fbb6a8676507bc98707d` and head `b786f8f0960f69ab41fab8a6a93e6e3e552e2e04`. The green narrow guard and forms runs name the same base and repaired head `2a8451849977a8d15e31baf29e2e390873e16b8f`. The section records the original and replacement CLI arguments, all eight preserved scenarios and the failing `FORM_UNDECLARED` omission probe. The initial base is now labelled as historical.
- The implementation report is a leaf artifact. The committed tree and all proof inputs are unchanged, so the previous 24 forms and seven guard passes remain applicable. `akrogon verify` exited 0 and reused receipt `235cec6d-88a0-4d8f-a7bd-0ef8e77ea2ef` for tree `286969e5338d2d9d5ef744eed936fcf3a0542b18`. No further findings are open from the repair review.
