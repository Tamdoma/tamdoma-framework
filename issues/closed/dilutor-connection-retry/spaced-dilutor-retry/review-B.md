# Slot B review of spaced-dilutor-retry

2026-11-25, `check.review`. Verdict `fix`.

Base `044c006479ff482638660a8b9fe87cd0c6edb4ff`. Reviewed head `ebd726ffb7cb0c3e73a1acc66e1003254f04a09b`.

## Fix

- **F1. The C5 test can fail the merge suite on an accurate doc edit.** `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts:628` runs under `test:audit-satellite-network:unit` in `framework:verify:core` (`package.json:199`, `:248`). It requires the wording “up to two retries” and uses a word-pair regex to judge the timeout verdict in the author-written subroutine. Applying the current assertions to that subroutine in memory rejected the equivalent wording “at most two retries” and accepted an edit saying timeout is “never unverified.” The test can block a correct author edit and accept a directive that sends the operator down the wrong path. C5 requires the retry and verdict rules in substance. The standing-design rule limits text matching to literal contracts and leaves the wording judgment to review. Use direct review for the C5 prose and keep any text assertion tied to the literal `error_code` field. Evidence: `check b-c5-wording: 0 implementation/check-b-c5-wording-1795645274056-3129331.log`.

## Verification

- C1–C4. The probe consumes the injected or default wait list in order and stops on a non-retryable outcome. The final transport attempt retains the specified verdict and connection error in the evidence row. The attestation coverage and the render pre-pass use the existing halt rules. The planned head runs passed 30 unit tests and all 12 selected fixtures. Read back `implementation/check-c12345-dilutor-liveness-unit-1795645083732-3066956.log` and `implementation/check-c3-run-fixtures-1795645086145-3067649.log`. Both used the planned commands on the final head with the current tests, configuration and fixtures. The fixture filter matches the planned scope.
- The C1 red-first evidence shows `DILUTOR_LIVENESS_FAILED` after two attempts against the same reset fixture. The unchanged planning patch across the rebase is shown by `git range-diff 8b090776f7..7120ea5ee1 044c006479..a178771431`. Read back the unit and fixture baseline failures and the no-retry deliberate-break logs, including `implementation/check-c3-run-fixtures-retrybreak-1795644772797-2915173.log`.
- C5. Direct review confirms that Steps 2 and 3 and Outputs specify the ordered waits, retryable outcomes, terminal verdicts and `error_code`. The linked check, attestation and swap scripts exist. The runbook, workspace README, render skill and audit quick reference stay accurate. The diff contains no `AREA.md` changes.
- The implementation report records a green `akrogon verify` on the reviewed head. Read back its setup and cheap logs, `implementation/check-setup-1795645100411-3070566.log` and `implementation/check-cheap-1795645122173-3070566.log`. `git diff --check` passed. The review diagnostic used local files and no paid or live operation.

## Test-Change trailers

`origin/main..HEAD` contains two trailers, both in `a178771431a69bf6f449c3f6c729fcf964da0ad2`.

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts adds reset-then-200 live-after-3, closed-port unverified with error_code, timeout unverified, attested-transport covered, default wait list and doc-rule cases per brief done-criteria 1-5, all red on base, and corrects the always-500 case from 2 to 3 attempts per done-criterion 3
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts corrects the persistent-500 case to 3 attempts and the connection-failure and timeout cases to 3-attempt unverified per brief done-criteria 2-3, extends the challenge/4xx rows with one-attempt assertions, and injects short retry waits so no case pays the real spacing
```

Both paths match the installed `test-files.ts` rule. The first trailer's C1–C4 citations support the additions and the changed 500 expectation. Its doc-rule coverage claim is subject to F1. The second trailer's C2–C3 citations support the transport and 500 expectations, and the deliberate break confirms the new attempt assertions exercise the existing no-retry behavior.

## 2026-11-25 check.repair

F1 repaired in `2cfc1ab802f44e6729f8256ccabc5be1fd54708a`. The existing C5 case previously required “up to two retries,” a timeout/“unverified” word pair and the field name. The revised case checks the literal `error_code` field named in brief criterion 5. Direct review confirms the ordered waits, retryable outcomes and final verdicts in the subroutine as required by C5 and standing design.

- The original suite rejected “at most two retries” with 29 passes and one failure. The repaired suite accepted the same edit with all 30 cases passing. `check b-c5-before-rephrase: 1 implementation/check-b-c5-before-rephrase-1795645460275-3196857.log`, `check b-c5-after-rephrase: 0 implementation/check-b-c5-after-rephrase-1795645471878-3200904.log`.
- Removing the field name from Outputs made the revised case fail while the other 29 cases passed. Restored the doc byte for byte. `check b-c5-missing-field: 1 implementation/check-b-c5-missing-field-1795645473026-3204150.log`.
- The planned unit command passed all 30 cases on the repair commit. C3's 12-fixture proof still applies because its test, product inputs and fixture setup are unchanged. `check c12345-dilutor-liveness-unit: 0 implementation/check-c12345-dilutor-liveness-unit-1795645487972-3211016.log`.
- `akrogon verify` exited 0 on the repair commit. Read back `implementation/check-setup-1795645493492-3212415.log` and `implementation/check-cheap-1795645515587-3212415.log`. The branch diff passed `git diff --check`.
