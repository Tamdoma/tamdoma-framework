# Slot B initial review

Base `34b0efd19f41bb15bc33701e17fcfb9b052d7048`  
Reviewed head `8ad9b4a6dcf7b389d254225b6e0c014e0c19342d`  
Verdict `fix`

## Findings

- **F1. The backlink audit replay still compares its recording with the live skill pin.** The configured `cheap` check runs `bun run test:backlink-audit-spine`. In `.claude/hooks/tests/backlink-audit-spine.test.ts:195-213`, that replay reads the checkout's `test-audit-backlink-portfolio/SKILL.md` and passes its model and effort to `checkChildTier`. The committed analysis-happy recording already has `expected_child` in `meta.json`, and `replay.ts` exposes it through `meta()`. A framework pin edit makes the configured check reject that valid recording because its transcript still carries the original pin. This leaves the live dependency D4 was intended to remove and violates C2. Read the recording's `expected_child` and prove both live-pin independence and rejection of a broken recorded pin.
- **F2. Full hook verification still enforces copied live pin values.** `hooks:selftest` exercises `.claude/hooks/tests/ia-spine.test.ts:1671` and `:2209`, which read `arch-research-keywords` and `arch-extract-competition-data` from the checkout and assert literal models. `.claude/hooks/tests/business-record-lane.test.ts:32` copies the live `admin-add-business-records` skill into its scratch project and `:146` compares the registry pin with a literal model and effort. `.claude/hooks/tests/batch-scripts.test.ts:45` and `.claude/hooks/tests/validate-handoff-schema.test.ts:3371` likewise copy the checkout's `admin-satellite-help` pin, and their no-group checks at `:335` and `:3523` require its current literal pin in the error. A maintainer changing a pin and its oracle together can leave `contracts:verify` green while these assertions still reject the change. This violates C3. Preserve the blueprint and registry contracts and the no-group rejection while removing the copied live values.

## Verification

- C1 held. `check c1-break: 1 implementation/check-c1-break-1795100425220-2323500.log` named `write-review-copy/SKILL.md: effort-mismatch`. `check c1-revert: 0 implementation/check-c1-revert-1795100426468-2323691.log` reported `contracts: ok`. The surviving oracle checks top-level traversal, missing or mismatched pins, stale entries and slot-group compatibility. The retained regeneration test checks all 11 slots byte for byte.
- The named C2 runs covered the changed tests. `check break-live-effort-recorded-before: 1 implementation/check-break-live-effort-recorded-before-1795100003049-2112474.log` showed the original five failures. `check c2-live-pin-break: 0 implementation/check-c2-live-pin-break-1795100081850-2195421.log` passed 193 tests. `check c2-meta-pin-break: 1 implementation/check-c2-meta-pin-break-1795100097408-2201667.log` showed the expected five failures across the four changed recordings. The D3 files and replay inputs stayed identical after that run.
- The U3 correction preserves the replay boundary. The original effort-only changes put batch workers outside the configured slot groups and broke real routing. The corrected edit moves the affected workers to another valid group while still changing their live pins. `check u3-live-break-4: 0 implementation/check-u3-live-break-4-1795100356122-2288807.log` ran all 205 tests across the five planned files. `check u3-meta-break: 1 implementation/check-u3-meta-break-1795100367375-2293625.log` ran the same 205 tests and failed the two recorded-pin checks as intended. The U3 worker commit `490210065` and the reviewed head have identical U3 test inputs. The two other picked edits affect the separate slot-regeneration test and satellite fixture script.
- `check final-tests: 0 implementation/check-final-tests-1795100444041-2323813.log` passed 444 tests across all nine planned files. `check pick-u2: 0 implementation/check-pick-u2-1795100407096-2320603.log` passed the satellite blueprint fixture suite. `check final-typecheck: 0 implementation/check-final-typecheck-1795100453102-2327673.log` passed. `check cheap: 0 implementation/check-cheap-1795100483191-2328184.log` passed the configured check. The branch changes no runner or filters. I read the kept logs and used the current evidence for those runs.
- C3 failed by inspection as detailed in F2. I found no second call to the live effort oracle. The fixture-skill checks and live capture scripts have distinct inputs and uses. No documented behavior changed in the testing guide, workflow area, reference index or satellite runbook.
- The 31 implementation check logs match 31 check endings in `issues/timings.jsonl`. The leaf ran deterministic checks over existing recordings and used no paid or live grant.

## Test-Change trailers

| Commit | Path named in trailer | Source judgment |
| --- | --- | --- |
| `804682791` | `.claude/hooks/tests/client-voice-spine.test.ts` | Brief C2 supports replaying the recorded pin and checking agreement between the session and top-level pins. |
| `804682791` | `.claude/hooks/tests/local-area-facts.test.ts` | Brief C2 supports reading the S6 pin from its capture metadata. |
| `29ac8d611` | `.claude/hooks/tests/skill-effort-pins.test.ts` | Pin-test duplicates option a supports the deletion as a batch. `collectEffortOracleFindings` and its `contracts-verify.test.ts` cases retain the pin checks. |
| `e4b70ed41` | `.claude/workflow/scripts/test-satellite-network-blueprint.ts` | Pin-test duplicates option a names the deletion. The path is outside `src/test-files.ts`'s match rule, so this trailer is optional. |
| `8ad9b4a6d` | `.claude/hooks/tests/composition-spine.test.ts` | The design's open question and D4 cover these sites. Finalize and landing read capture metadata, and the other recordings keep their captured values in test constants. |
| `8ad9b4a6d` | `.claude/hooks/tests/csp-spine.test.ts` | The design's open question and D4 cover this site. The constant preserves the expected tier of the stage-1 recording. |
| `8ad9b4a6d` | `.claude/hooks/tests/finished-site-review.test.ts` | The design's open question and D4 cover this site. The constant preserves the expected tier of both recordings. |
| `8ad9b4a6d` | `.claude/hooks/tests/schema-spine.test.ts` | The design's open question and D4 cover these sites. The constants preserve the expected tiers for the producer and worker recordings. |
| `8ad9b4a6d` | `.claude/hooks/tests/writer-proof.test.ts` | The design's open question and D4 cover these sites. The constants preserve the expected tiers of the writer and extract recordings. |

## 2026-11-19 check.repair

Both initial reviews cover head `8ad9b4a6dcf7b389d254225b6e0c014e0c19342d`. A and B reported the same backlink replay defect as F1. Both fixes correct existing test expectations and fall under the check-issue repair exception for slot A. The worktree is clean at the reviewed head.

I read A's retained F1 proof. `check a-review-backlink-live-break: 1 implementation/check-a-review-backlink-live-break-1795100542133-2345828.log` failed only the recorded-tier test, and `check a-review-backlink-green: 0 implementation/check-a-review-backlink-green-1795100547216-2349428.log` passed all 50 after revert.

### Handed to A

- **F1 (A and B), test expectation correction.** Check the backlink replay tier against `meta().expected_child`. C2 uses the existing `bun run test:backlink-audit-spine` runner to show that the live-pin edit now stays green and a temporary edit to the recording's `expected_child` goes red, with both edits reverted.
- **F2 (B), test expectation correction.** Remove the literal live pin comparisons in `ia-spine`, `business-record-lane`, `batch-scripts` and `validate-handoff-schema` under C3. Keep the assertions for blueprint routing, registry admission and the no-group error. Use the existing Bun hook tests for the changed files, and cite C3 in their `Test-Change:` trailers.

## 2026-11-19 check.review round 1

Base `34b0efd19f41bb15bc33701e17fcfb9b052d7048`  
Prior reviewed head `8ad9b4a6dcf7b389d254225b6e0c014e0c19342d`  
Reviewed head `07d0cfe9b207fc0e5025705f4f69fc8e7c70dcca`  
Verdict `ready`

Range-diff confirmed that the original four commits are identical. The repair adds only `8546a3163` and `07d0cfe9b`.

- **F1 resolved.** The backlink audit test checks the same recorded dispatch and transcript with `meta().expected_child`. The live effort edit failed before the fix and now passes all 50 cases, including the unbroken run. A temporary edit to the recorded effort fails only the recorded-tier test. Evidence is in `check f1-green: 0 implementation/check-f1-green-1795100829671-2502118.log`, `check f1-live-break: 0 implementation/check-f1-live-break-1795100839060-2512296.log` and `check f1-meta-break: 1 implementation/check-f1-meta-break-1795100850965-2533895.log`.
- **F2 resolved.** The IA tests retain route, phase and admission checks, and the business-record test still requires a fork pin. The two no-group tests set a fixture pin on their private skill copy and still require the rejection for that pin. The four-file live-pin edit failed at all five prior assertions before the fix and passed all 534 cases afterward. Changing the fixture pin to a valid group pair caused both no-group tests to fail, showing that both still exercise the refusal. Evidence is in `check f2-live-break-before: 1 implementation/check-f2-live-break-before-1795101042921-2680837.log`, `check f2-live-break: 0 implementation/check-f2-live-break-1795100979355-2648701.log` and `check f2-fixture-pin-break: 1 implementation/check-f2-fixture-pin-break-1795101065991-2713886.log`.

The repaired head passed `check fix-final-tests: 0 implementation/check-fix-final-tests-1795101136245-2721199.log` with 1,028 tests across 14 files, `check fix-typecheck: 0 implementation/check-fix-typecheck-1795101144832-2752851.log`, `check fix-contracts: 0 implementation/check-fix-contracts-1795101146035-2754826.log` and the configured check `check cheap: 0 implementation/check-cheap-1795101192581-2760998.log`. C1's earlier deliberate break still applies because the oracle and skill pins have identical inputs. The repair changes no planned runner, fixture recording, or documented behavior. The 43 kept check logs match the 43 completed runs and there are no unmatched run starts or abandoned capture pairs. I reused that evidence on the clean head.

The new `Test-Change:` trailers cite the applicable brief criterion and reviewed failure. Each source supports its assertion change.

| Commit | Path | Source |
| --- | --- | --- |
| `8546a3163` | `.claude/hooks/tests/backlink-audit-spine.test.ts` | F1 and C2, recorded child tier from capture metadata |
| `07d0cfe9b` | `.claude/hooks/tests/ia-spine.test.ts` | F2 and C3, live model literals removed from the blueprint phase tests |
| `07d0cfe9b` | `.claude/hooks/tests/business-record-lane.test.ts` | F2 and C3, successful registry pin resolution checked |
| `07d0cfe9b` | `.claude/hooks/tests/batch-scripts.test.ts` | F2 and C3, no-group rejection uses the private fixture pin |
| `07d0cfe9b` | `.claude/hooks/tests/validate-handoff-schema.test.ts` | F2 and C3, parallel bound rejection uses the private fixture pin |
