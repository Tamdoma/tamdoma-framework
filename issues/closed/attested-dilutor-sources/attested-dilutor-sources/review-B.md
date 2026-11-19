# Slot B review — attested-dilutor-sources

2026-11-19, `check.review`. Base `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`. Reviewed head `326f97557c72888ebfa27ca1b669af84e54e8583`.

Verdict: **fix**.

## Findings

- **F1 (Fix, C2 / D2): An unparseable attestation timestamp can pass the audit.** The design expects the read side to reject malformed operator-edited rows. A timestamp copied from `date -u -d '2026-11-18T06:00:00Z' '+%Y-%m-%dT%T%:::z'` is `2026-11-18T06:00:00+00`. The ledger's Ajv `date-time` format accepts it at `satellite-ledger.ts:239–257`. Bun's `Date.parse` returns `NaN`, so the window comparison at `audit-core.ts:1238` silently drops the attestation. The real `runNamedCheck` with a loopback live URL returned `pass`. A valid leap-second spelling for the schema, `2016-12-31T23:59:60Z`, behaved the same way. The control value `yesterday` produced `DILUTOR_ATTESTATION_INVALID`. Reject unparseable timestamps with the row path at the read boundary and cover a schema-accepted, runtime-unparseable timestamp in the C2 audit proof. Evidence: `check review-b-attestation-parser: 0 implementation/check-review-b-attestation-parser-1795065049611-354824.log`. The diagnostic exits 0 after printing the observed outcomes.
- **N1 (Nit): An explicit null list is treated as absent.** In the same diagnostic, a ledger containing `"dilutor_attestations": null` passed. The read parser substitutes an empty list at `satellite-ledger.ts:250`. The whole-ledger schema rejects the null value on write. The case was hand-built and no normal ledger writer was found that can emit it. Evidence of a supported writer or importer producing a present null list would promote this to a Fix.

## Verification

- Read the current-head C1–C3 proof logs and matched their completed runs in `issues/timings.jsonl`. The commands match the plan and ran after the pre-pass fixture cleanup. Audit: `check final-audit: 0 implementation/check-final-audit-1795064812562-210250.log`, 21 passed. Pre-pass: `check final-prepass: 0 implementation/check-final-prepass-1795064819095-210720.log`, 8 passed. Attest and swap: `check final-swap: 0 implementation/check-final-swap-1795064813433-210402.log`, 50 passed. The planned tests survived the opening rebase unchanged. The later test edit only adds favicon cleanup, and runner configuration, lockfile, and fixture inputs stayed unchanged. No proof-command correction is recorded.
- Read the recorded condition failures for K1, K3, K4, K8 and K10. The expected test cases went red. The audit reads the ledger per call (K5). The attest withdrawal check and write run in the same locked mutation (K9). The swap removes the row in its withdrawal mutation (K11).
- Current-head leaf verify receipt `36edb031-d570-400d-957e-921ccf062ae0` records setup and `checks.cheap` at exit 0. Read `implementation/check-cheap-1795064852260-214695.log`. `git diff --check` passed. The readiness file has no grants. The planned proofs and the review diagnostic used local fixtures, with no paid or live operation to count.
- C4 passes by reading the audit halt details, render halt, liveness subroutine, and runbook. Both remedies resolve to the named scripts. The docs state the operator-claim limit and the window. Also read the workspace README, render skill, audit skill and quick reference, and followed the reference-index pointers. No `AREA.md` changed.

## Test-Change trailers

- `f45279a6a` — `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`. Adds C1 coverage and C2 validation cases plus C4 executable remedy references. Earlier expectations stay intact.
- `f45279a6a` — `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`. Adds C1 coverage and C4 executable remedy references. Earlier expectations stay intact.
- `f45279a6a` — `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`. Adds C2 attest and C3 swap cases. Earlier expectations stay intact.
- `326f97557` — `.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`. Restores the favicon assignment that the newly added render case writes. The cited `implementation/check-u4-prepass-1795064622048-4168685.log` shows `FAVICON_RECORD_MISMATCH` in the four named existing cases. The current pre-pass proof shows all four passing. No expectation changed.

## 2026-11-19 — check.repair

- **Review B F1 repaired.** `cc5411253` adds the loopback audit reproduction using the GNU date short-offset timestamp from the review. `fa5047e50` makes the shared ledger parser reject a schema-accepted timestamp that `Date.parse` cannot parse. The error includes the ledger path and row's `attested_at` path.
- Red on the reviewed product head with the reproduction applied: `check repair-b-timestamp-red: 1 implementation/check-repair-b-timestamp-red-1795065214369-398857.log`. The audit resolved instead of rejecting. Only the new case failed.
- Current head `fa5047e50a89de41c7a3ec005f03502c5be85dd4`, using all three original plan commands through `akrogon run-check`. Audit: `check repair-b-audit: 0 implementation/check-repair-b-audit-1795065237634-410122.log` (22 passed, including the reproduction). Pre-pass: `check repair-b-prepass: 0 implementation/check-repair-b-prepass-1795065242791-410125.log` (8 passed). Attest and swap: `check repair-b-swap: 0 implementation/check-repair-b-swap-1795065238301-410123.log` (50 passed). `git diff --check` passed.

### Handed to A

- **Review A F1, C1 / D8.** Both shipped example configs omit the optional TTL, whose schema default is 30 days. An attested challenge on such a config hits `MISSING_INPUTS`. Repair the default resolution and its proof together. This requires correcting the planned audit expectation that an omitted TTL halts. Resolve an omitted value from the schema's nested default and retain the refusal for a present invalid value. Prove the default covers an in-window attestation and expires it past the window with the existing audit runner.

## 2026-11-19 — check.review after check.fix

Base `ba09596eaf01db6446c619cf32fbfbf0b0e7b2a1`. Reviewed head `1962e61379a097060cc709c490b74dca0b8fca70`. Verdict: **fix**.

### Finding

- **F2 (Fix, introduced in `1962e6137`, D8 / K7): An explicit null TTL passes the audit using the default.** The audit accepts an operator-supplied JSON config at `handoff.inputs.network_config_path` (audit skill Input and `check-dilutor-liveness.md:27–36`). The named check reads this file through `audit-io.ts:67–71`, which parses JSON directly. An operator who clears the TTL by setting `strategy.audit_evidence_ttl_days` to explicit JSON `null` reaches `audit-core.ts:1225`. Its new `??` chooses the schema's default before the positive-integer check, allowing a challenged URL to pass on a config containing an invalid value. D8 and K7 reserve the default for omission and require `MISSING_INPUTS` for a present invalid value. The old path passed the raw value to its positive-integer check and rejected it. The real loopback audit with a copy of the shipped config returned `pass` for both omission and explicit null, and `MISSING_INPUTS` for zero. Evidence: `check recheck-b-null-ttl: 0 implementation/check-recheck-b-null-ttl-1795065666958-727000.log`. The diagnostic exits 0 after printing all three outcomes. Restrict default selection to an absent value and prove that explicit null still halts at the audit boundary.

### Verification

- Ran `git range-diff 0b944b0f8..326f97557 ba09596ea..1962e6137`. All six original commits matched exactly. The four added commits are the two B repairs, A's corrected test and A's TTL repair. A second range diff from B's pre-rebase head `fa5047e50` also matched B's two commits exactly. `git diff --check` passed.
- Review B F1 holds. The current audit log passes the runtime-unparseable timestamp case from `135a8df07` with `6498fb6e3`. Review A F1 holds for omitted values, including the default expiry edge. Read the red test run `check fixA-ttl-red: 1 implementation/check-fixA-ttl-red-1795065334900-445422.log` and the green current-head run. Removing the integer check turned the existing invalid-number case red in `implementation/check-kred-k7-audit-1795065476154-512777.log`.
- Read the three current-head proofs and matched their command exits in `issues/timings.jsonl`: `check fix-audit: 0 implementation/check-fix-audit-1795065489205-532111.log` (23 passed), `check fix-prepass: 0 implementation/check-fix-prepass-1795065497841-534932.log` (8 passed), and `check fix-swap: 0 implementation/check-fix-swap-1795065490663-532945.log` (50 passed). These use the original proof commands. No planned case was disabled. Current-head verify receipt `90d8531e-9036-4dce-930e-0bcad8ef8177` records setup and `checks.cheap` at exit 0. Read `implementation/check-cheap-1795065535590-544417.log`. No covered operation ran in this re-check.
- The changed subroutine doc accurately describes omission. Its liveness and remedy commands resolve. The runbook's remedy and claim text still match. No `AREA.md` changed.

### Test-Change trailers

- `135a8df07` — `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`. The cited GNU date diagnostic reproduces the old acceptance and the new case proves rejection. No prior expectation changed.
- `12c92b3a1` — `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`. The schema and shipped configs support the corrected omission expectation. The cited red log fails on a genuinely omitted value, and today's case proves the default boundary against the schema. The present-invalid test covers zero and a fraction. F2 records the distinct null behavior.
- The previous trailers in `7c84a757d` (audit, pre-pass, swap tests) and `d8c1dd9f8` (pre-pass test) are unchanged from the initial review by range diff.

## 2026-11-19 — check.repair after re-check

- **F2 repaired.** The earlier TTL repair used `??`, which replaced an explicit null before validation. Its test covered zero and a fraction, both of which reach the existing validator. `7e4c605e4` adds null to that test without changing any expected result. `c93d38f1c` selects the schema default only for an omitted TTL. Present invalid values reach the positive-integer check and halt with `MISSING_INPUTS`.
- Searched all tracked TypeScript for `audit_evidence_ttl_days` and `satelliteConfigSchemaDefault`. The named audit and render pre-pass share this TTL reader. The approval gate reads the TTL directly and does not use this defaulting path. The other schema-default caller handles an explicit overlap-policy marker. No second instance of the repaired TTL defaulting path was found.
- On `1962e6137` plus the reproduction, `check repair-b-null-ttl-red: 1 implementation/check-repair-b-null-ttl-red-1795065775114-767276.log` failed only the present-invalid case because the audit resolved for null.
- On `c93d38f1ce7da5cad8569cb197d1dafafa53a153`, the original proof commands passed. `check repair-b-null-ttl-audit: 0 implementation/check-repair-b-null-ttl-audit-1795065802186-776646.log` (23 passed, including the null and default-window cases). `check repair-b-null-ttl-prepass: 0 implementation/check-repair-b-null-ttl-prepass-1795065806721-776647.log` (8 passed). `check repair-b-null-ttl-swap: 0 implementation/check-repair-b-null-ttl-swap-1795065802682-776648.log` (50 passed). `git diff --check` passed.
- `akrogon verify` was green on the committed head. Leaf receipt `26f713f8-7aa7-4988-9032-5c2182c9d4f0` records setup and `checks.cheap` at exit 0. Read `implementation/check-cheap-1795065839105-779980.log`.
