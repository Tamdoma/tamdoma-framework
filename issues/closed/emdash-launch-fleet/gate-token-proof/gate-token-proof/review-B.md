# gate-token-proof review B

- Date 2026-11-28. Initial `check.review`.
- Base `141061cc2e0209c6e3736220cd2e8ef2651976f1`.
- Reviewed head `1d53c72ec3e9094aff5fe77b354966dc0df15f4c`.
- Verdict `fix`.

## Fixes

**F1. Replace the DNS failures cited as red-before proof for criteria 2 and 3.** The new tests pass a path as argument three and their fetch stub as argument four. The base takes its probe dependencies in argument three, so it ignores the stub and uses real fetch. In `implementation/check-crit123-plan-red-1795888202132-3025020.log`, the named 401/403/404 case, health URL case and record write case all fail with `ENOTFOUND` before they reach the behavior they assert. The E2 and E3 logs (`check-e2-violation-no-access-detection-1795888391466-3051442.log` and `check-e3-violation-authed-never-pass-1795888415622-3056964.log`) show the same setup failure. Criterion 2 explicitly requires a red on main for a rejected token, a real response shape documented at charting in P3. Run the base with its fetch stub connected and capture rejection and URL failures at the assertions. Demonstrate the Access 302 and 200 checks failing under their intended regression, and show the persistence test failing on the missing disk write with successful stubbed probes. E4 already demonstrates that the test catches an unwanted close. Record the actual red outcomes beside the green proofs.

**F2. Prove that the callers pass the correct gate record path for criterion 3.** The current calls in `launch-core.ts:667`, `run-upgrade.ts:1379` and `run-access-gate.ts:84` pass the right path by inspection. The launch and upgrade tests ignore `_recordPath` in their prove stubs (for example `launch-sequence.test.ts:282` and `upgrade.test.ts:341`). The type check accepts any string. In an actual launch or upgrade, a wrong path could leave the recovery record with an empty prove field until close writes it again, losing evidence if the run stops first. The report's cited `check full run` test for the access-gate CLI is absent. The sole `runCheck` case in `access-gate.test.ts:733` stops on the empty admin-email value before calling `proveGate`. Check the path at the existing launch and upgrade boundaries, and exercise access-gate check through prove so the test can observe the proof on disk before close. Confirm the checks fail when a caller passes a different path.

## Verification

- The implementation's final combined run used a 60-second timeout and included six suites. Its current-head log shows 159 passing tests with both criterion files complete. No test, helper or runner configuration changed after that run. I ran the four commands from the plan with their original 30-second timeout to confirm the same criterion cases pass under the planned invocation.
  - `check crit1-token-duration: 0 implementation/check-crit1-token-duration-1795890227511-3890838.log` (34 pass).
  - `check crit2-probe-verdicts: 0 implementation/check-crit2-probe-verdicts-1795890236142-3893908.log` (34 pass).
  - `check crit3-prove-record: 0 implementation/check-crit3-prove-record-1795890236140-3893909.log` (34 pass).
  - `check crit4-recovery-registry: 0 implementation/check-crit4-recovery-registry-1795890241660-3890836.log` (23 pass).
- Criterion 1 shows the original 24-hour token value going red on main and E1 catching a changed app duration. Criterion 4 shows the base returning exit 0 for an omitted registry, followed by exit 2 on the reviewed head. E5 fails at registry validation after substituting the deploy config in the placeholder path. The current test observes the selected registry's account and token reaching project-local Wrangler. The upgrade test asserts that the freeze plan includes `/_emdash/api`.
- The configured `akrogon verify` setup and cheap check both exited 0 on this head. Logs are `implementation/check-setup-1795890026850-3856766.log` and `implementation/check-cheap-1795890047184-3856766.log`.
- I ran the two package commands named by the plan's rerun instructions. `bun run test:cf-workers-deploy` passed, 632 tests, in `check review-b-cf-workers-deploy: 0 implementation/check-review-b-cf-workers-deploy-1795890285547-3900050.log`.
- `bun run test:emdash-launch` failed two `acceptance-labels.test.ts` cases on the head and the exact retry (146 pass each) and on the compared base (144 pass). All three runs completed. The English case gets `Content` instead of `Body`. The Croatian case gets `Sadržaj` and `Blocks` instead of `Tekst` and `Blokovi`. The tests run `build-seed` and read generated field labels without reaching the changed gate code. The same failures on the base establish a pre-existing failure in this supplemental suite. The configured check and the narrow criterion commands passed.
  - `check review-b-emdash-launch: 1 implementation/check-review-b-emdash-launch-1795890424401-3900051.log`
  - `check review-b-emdash-launch-retry: 1 implementation/check-review-b-emdash-launch-retry-1795890613717-3939505.log`
  - `check review-b-emdash-launch-base: 1 implementation/check-review-b-emdash-launch-base-1795890853922-3986228.log`
  - Last operation: created [#942](https://github.com/Tamdoma/tamdoma-framework/issues/942).
  - Next: none, intake submitted.
- The optional spine run and its base comparison fail the same conversion heading assertion before the launch stage. Read back `implementation/check-spine-retry-1795889697719-3751544.log` and `implementation/check-spine-base-probe-1795889743481-3770678.log`. The report links the existing intake at [#941](https://github.com/Tamdoma/tamdoma-framework/issues/941).
- The report notes an earlier upgrade check invocation that stopped before its test began. The lane has a single timed `u3-lane-verify` start/end pair, exit 0, and no abandoned capture pair for that name. The completed lane and final runs supply the evidence. No paid sessions or live Cloudflare operations in this pass.

## Docs and index

The recovery subroutine declares `registry_path` and passes `--registry` in the command. The EmDash skill's recovery pointer resolves, the command script and placeholder kit exist, and the live recovery harness already passes the flag. The Workers Deploy skill's Access gate section remains accurate for the gate lifecycle. No changed `AREA.md` or lesson files.

## Test-Change trailers

All five trailers come from `8a87d4c4bfb0c35bd29aa0301832e2a2cab7e512`. These five paths are the entire set selected by the test-file rule.

- `.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts` changes the token and probe expectations under design 2a and 3a and brief criteria 1 and 2, adds the response and persistence cases, and moves existing calls to the criterion 3 signature.
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts` adds the two criterion 4 cases, updates existing recovery arguments to meet the required-flag decision, and updates the prove stub for criterion 3. Existing success and unsafe-close expectations remain.
- `.claude/skills/dev-build-emdash/test/launch-recovery.test.ts` updates the prove stubs for criterion 3. No expectation changes.
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` updates the prove stub for criterion 3. No expectation changes.
- `.claude/skills/dev-build-emdash/test/upgrade.test.ts` updates the prove stub for criterion 3. No expectation changes.

## 2026-11-28 check.repair

Repaired both findings from B's review on `1d53c72ec3e9094aff5fe77b354966dc0df15f4c`. Slot A recorded no fixes. Both repairs used the existing Bun test runner and fixtures.

**F1** (`66a6ca88ba`). Criterion 2 requires failure on the original code for 401 and 403. The old comparison passed the stub through the fourth argument, which the base never read. I ran the full access-gate suite on the detached base `141061cc2e0209c6e3736220cd2e8ef2651976f1` with a test-only adapter forwarding the same stub in argument three. The tracked test now reports each of the three status inputs independently, with the same assertions. I also reran both planned probe breaks on the reviewed product code in the detached checkout.

- `check repair-b-f1-base: 1 implementation/check-repair-b-f1-base-1795891148794-191294.log`. The base succeeds on 401, 403 and 404 when the test expects a halt. The path test sees `/_emdash/api` where it expects `/_emdash/api/health`. The persistence test reaches the file read after successful probes and gets `ENOENT`. The Access 302 case passes on the base.
- `check repair-b-f1-access-302: 1 implementation/check-repair-b-f1-access-302-1795891162592-260354.log`. Classifying the authed Access redirect as passed makes the proof return without halting.
- `check repair-b-f1-authed-200: 1 implementation/check-repair-b-f1-authed-200-1795891174626-265963.log`. Rejecting successful authed probes makes the expected success case halt with `ACCESS_PROOF_FAILED` and status 200.
- `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1795891182644-266713.log`. All 36 cases pass with the reviewed product restored and the same test inputs. The original E4 evidence still shows the assertion catching a close written by prove.

**F2** (`33b3a078d7`). Criterion 3 requires the real callers to supply the gate record path. The existing launch and upgrade prove stubs now read the record at the supplied path and compare it to the record just opened by their fixture. The new `runCheck` case exercises the real proof writer and reads the recorded proof at the first app delete while the record is still open. This case supplies the coverage missing from the initial implementation report.

- `check repair-b-f2-wrong-path: 1 implementation/check-repair-b-f2-wrong-path-1795891198851-267742.log`. With `.wrong` appended to each caller's path in the detached checkout, the launch and upgrade stubs reach `ENOENT` at their new reads, and `runCheck` reaches its first delete with `proofs.prove` still null at the expected path.
- `check repair-b-final-callers: 0 implementation/check-repair-b-final-callers-1795891241561-271204.log`. All 104 cases across access-gate, launch-sequence and upgrade pass on committed head `33b3a078d7d7002aba58b9dfe7bc25b261eccb6c`.

The three planned access-gate invocations each pass 37 cases on the committed head. Criterion 4 reuses its prior 23-pass run since the recovery test and its inputs are identical to the reviewed head.

- `check crit1-token-duration: 0 implementation/check-crit1-token-duration-1795891240542-271201.log`
- `check crit2-probe-verdicts: 0 implementation/check-crit2-probe-verdicts-1795891240542-271203.log`
- `check crit3-prove-record: 0 implementation/check-crit3-prove-record-1795891240542-271202.log`

The detached checkout used for the deliberate breaks was removed. No live Cloudflare operations or paid sessions.

`akrogon verify` returned `verify leaf 33b3a078d7d7002aba58b9dfe7bc25b261eccb6c: green`. Setup and cheap both exited 0. Kept logs are `implementation/check-setup-1795891249947-272602.log` and `implementation/check-cheap-1795891271006-272602.log`.
