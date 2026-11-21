# Slot B review

- Base `3c82a850ed8dd1f815fe4adeaa5166dc72356355`
- Reviewed head `244ab00aa2606f176d647297b05bc3393be7c602`
- Verdict `fix`

## Fixes

**F1. Criterion 1b needs to verify that the CLI returns a draft for the requested skill.** In `.claude/hooks/tests/handoff-resolver.test.ts:3247`, `toBeDefined()` accepts `draft_handoff: null`. For the planned `draft write-content --mode direct` invocation over the mixed skills tree, a zero-exit report with a null draft and quiet stderr would pass the new test while leaving the caller without a draft. Assert the returned draft identifies `write-content`, using the same CLI and fixture. The current production code builds the draft from the requested skill in `handoff-resolver.ts:750` and serializes it at line 1087.

**F2. Criterion 3 needs to verify the status and names on the same coverage line.** In `.claude/hooks/tests/skill-registry.test.ts:224`, exit 1 and three separate stdout substring checks never observe the status of `argument_kind_coverage`. The real CLI renders each detail's status separately from its exit code, which uses the aggregate failed count (`skill-registry.ts:618`). A coverage detail marked PASS with both names and a nonzero aggregate count would pass the test, while the operator would read a passing coverage result. Assert the failure marker and both names on the `argument_kind_coverage` result line. Keep the exit-code assertion.

Both are proof gaps against named done-criteria. The Bun assertion probe accepts both simulated bad outputs with the existing matchers. Its kept output is `implementation/check-scan-kind-review-assertions-1795274424029-3302230.log`.

## Verification

The product diff deletes one emit. Registration with a null kind, the refusal, the coverage check, the other scan warnings, and discovery are intact. No documented behavior changed. Reviewed the reference index, hook overview, skill guide, invoke contract, and handoff drafting contract. The diff contains no area index changes.

The report's four planned commands match the plan. The proof logs postdate the test commit and the product change. The diff changes no runner configuration or test filters. Verified the following logs with `akrogon log`.

| Proof | Before or deliberate break | Passing head |
|---|---|---|
| 1a valid Skill dispatch | `check-scan-kind-t1a-1795274124119-2961861.log` fails on the two warning lines after the exit-0 check. | `check-scan-kind-t1a-1795274198191-3052327.log` |
| 1b resolver draft | `check-scan-kind-t1b-1795274128139-2962787.log` fails on the two warning lines after the exit and draft field checks. | `check-scan-kind-t1b-1795274205591-3057320.log`. See F1 for the draft assertion. |
| 2 named refusal | `check-scan-kind-t2-break-1795274150279-2994466.log` fails when the CLI rule emits `handoff-missing` instead of the expected code. | `check-scan-kind-t2-1795274209743-3062674.log` shows the block code and both skill names. |
| 3 coverage report | `check-scan-kind-t3-break-1795274154660-2999058.log` fails when selftest exits zero. | `check-scan-kind-t3-1795274221772-3066560.log`. See F2 for the coverage-status assertion. |

Configured `cheap` check passed on the reviewed head. Verify receipt `5cb09487-a7f7-4e67-8163-582fbf50e333` names `implementation/check-cheap-1795274288717-3080792.log` and records exit 0. `git diff --check` passed. The 15 check logs match the 15 completed timing records, including the review probe. The runs account for local tests and setup. The leaf had no paid or live operation.

## Test-Change trailers

All four trailers in the base-to-head range are in `5403515f6`. Their paths match the Akrogon test-file rule and each trailer is a single parsed line.

- `Test-Change: .claude/hooks/tests/pretool-skill.test.ts new test proves criterion 1: allowed Skill dispatch over folders missing/invalid argument-kind prints no registry-argument-kind-invalid WARN`. Criterion 1a supports the addition and the old emit makes it fail.
- `Test-Change: .claude/hooks/tests/handoff-resolver.test.ts new test proves criterion 1: handoff-resolver draft over the same folders prints no registry-argument-kind-invalid WARN`. Criterion 1b supports the addition and the warning assertion has red/green evidence. F1 covers the draft result.
- `Test-Change: .claude/hooks/tests/skill-invocation-guard.test.ts extended the invalid argument-kind case with the missing-key folder (criterion 2)`. Criterion 2 and plan D2 support extending the existing case. The original invalid-value assertions remain.
- `Test-Change: .claude/hooks/tests/skill-registry.test.ts new test proves criterion 3: selftest argument_kind_coverage still FAILs naming both folders`. Criterion 3 supports the addition. F2 covers the status of that specific result.

## 2026-11-21 check.repair

Both reviews cover `244ab00aa`. Slot A recorded no fixes. The two Slot B findings require changes to existing test expectations, which belong to Slot A in `check.fix`. Both use the planned Bun runner and existing fixtures. The review probe above provides the evidence for the assertion gaps.

### Handed to A

- F1, criterion 1b. In the existing Bun resolver CLI test, require the returned draft to identify `write-content`. The current expectation accepts a null draft.
- F2, criterion 3. In the existing Bun registry CLI test, require the failure marker and both fixture names on the `argument_kind_coverage` line. The current expectations accept a passing coverage line when the aggregate exit is 1.

## 2026-11-21 re-check

Base `3c82a850ed8dd1f815fe4adeaa5166dc72356355`. Reviewed repair `244ab00aa..9ca490671ebd8416e0cf281cab844be6769f9885`.

- F1 resolved. The CLI test checks that the returned draft identifies `write-content`. A null draft yields no matching skill. The planned command passed on the committed repair in `implementation/check-scan-kind-recheck-t1b-1795274661122-3406170.log`.
- F2 resolved. The test checks the failure marker and both fixture names on the coverage result line. It also checks the CLI exit status. A passing coverage line fails the marker assertion. The planned command passed on the committed repair in `implementation/check-scan-kind-recheck-t3-1795274660928-3406171.log`.

The repair touches only those two assertions and their immediate setup. The warning assertions, other criterion proofs and runner configuration are intact. No documented behavior changed. The two `Test-Change:` trailers below match the reviewed fixes and name the exact test paths.

- `Test-Change: .claude/hooks/tests/handoff-resolver.test.ts draft assertion now requires draft_handoff.skill === 'write-content' instead of any defined draft — review-B F1`.
- `Test-Change: .claude/hooks/tests/skill-registry.test.ts coverage assertions now require the ✗ marker and both folder names on the argument_kind_coverage line — review-B F2`.

Verify receipt `1f848740-e02a-40ab-b34a-fa4e4a0afcc8` records a green `cheap` check on the repaired head. Read the configured check and the targeted proof logs back with `akrogon log`. The 22 check logs match the 22 completed timing records. `git diff --check` passed.

Verdict `ready`.
