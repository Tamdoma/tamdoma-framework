# Review B: site-address-lookup

Date: 2026-11-11. Phase: initial check.review. Verdict: **fix**.

Base: `5450d748cfe3fbec73a768dee6b44ec45ea937fb`.
Reviewed head: `06cd26bf9bbf117820665817344df1ac72ce470d`.
The worktree was clean throughout review. No peer review was read and no peer was contacted. No code was changed or committed.

## Fixes

### F1: Resolving an address strips a valid recorded www hostname

Location: `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts:718-722`, through `canonicalHostname` at line 671.

Actual source: the supported `satellite-ledger-cli.ts write-site-domain --network <id> --site site-1 --mode existing --name www.renamed-host.example --status purchased` operation. The CLI passes the name to `writeSiteDomain`, which records it unchanged. A www subdomain is a valid address. Init also records a configured www hostname unchanged (`init.ts:355-363`).

Trace: `runPlan` reads that ledger, `effectiveSite` calls `siteAddress`, and `canonicalHostname` removes `www.` before `siteBaseUrl` is built. The resulting schema uses `https://renamed-host.example` instead of the recorded `https://www.renamed-host.example`. These are different hosts. The current renderer preserves www (`render-sites.ts:163-182`), so the planner still disagrees with the address the build uses. This violates brief criterion 2 and the shared-lookup contract to use the recorded name. It also changes the address on an unchanged pre-existing www network, contrary to criterion 1.

Reproduction: a temporary copy of the committed criterion-2 test, with only `renamed-host.example` replaced by `www.renamed-host.example` in its CLI argument and expectations. Imports and `import.meta.dir` were made absolute so the copy could run under `$TMPDIR`. Its unchanged baseline and real CLI operation passed. The next plan completed, but the schema assertion for the recorded hostname failed.

`check review-b-www: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/site-address-lookup/implementation/check-review-b-www-1794410244138-3197540.log`

The failure is `the schema should carry the ledger-recorded host`, expected true, received false. The log was read back with `akrogon log`.

Required outcome: preserve the actual recorded hostname when resolving the address, including www. Supporting the existing scheme/trailing-slash case must not replace a valid hostname with a different one. Keep the existing comparison semantics of `canonicalHostname` for update refusal unchanged. Add the regression at the planner/ledger boundary.

### F2: A parsed URL without any hostname bypasses invalid-name refusal

Location: `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts:718-722`.

Source and criterion: brief criterion 3 explicitly requires refusal of a recorded value that is not a valid domain name. `writeSiteDomain` accepts a nonempty name such as `file:///tmp`, as does the CLI using the same writer. This case is within that named negative criterion, rather than an additional domain-policy requirement.

Trace: `canonicalHostname('file:///tmp')` returns the empty string because URL parsing succeeds with an empty hostname. `siteAddress` tests only for null and returns that empty string. The config-wide pre-scan therefore accepts the record, and `effectiveSite` supplies an empty domain to the schema producer. A plan run completes and writes artifacts instead of stopping before plan-file writes. This violates criterion 3 and the documented invalid-record halt.

Reproduction: another temporary copy of the committed invalid-name test, with only `not a domain` replaced by `file:///tmp`. The test prepared its already-planned network, recorded the value through `writeSiteDomain`, and the following plan completed. The existing assertion `the plan run must halt` failed with received true for `error.message === 'plan completed'`.

`check review-b-hostless: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/site-address-lookup/implementation/check-review-b-hostless-1794410278261-3245992.log`

The log was read back with `akrogon log`. Required outcome: a value without a domain hostname must raise the invalid-name error naming site and value before writes. Add this criterion-3 case at the existing planner boundary.

## Verification and scope

- Read the brief, design, plan, implementation report, reference index, skills AREA, planner skill documentation, changed implementation and tests, ledger writer/CLI, init's domain-record producer, renderer consumer and the existing update-refusal test. No AREA.md changed. The changed planner documentation describes the intended behavior, but F1/F2 contradict it today. Renderer changes, init changes and the replan route remain excluded.
- The plan's test commands and implementation commands have equivalent file/filter scope. No planned test or runner configuration was skipped, filtered further, or disabled by this diff. The changed-host fixture correction preserves the criterion instead of weakening an assertion. There was no proof-command correction.
- Read the kept synthesis reds (`crit1246-red`, `crit3-red`), the intermediate `crit5` drift failure, and current `crit1246-v2`, `crit3-v2`, `crit5-fix`, `full-suite` outputs with `akrogon log`. Current green results are 1/1/1 targeted tests and 82 planner tests. The full-suite run followed the final test/helper edits and includes both new cases. The synthesis reds show the missing binding and missing refusal on the original behavior. Those green proofs do not cover F1/F2.
- Confirmed leaf verify receipt `e32d20f2-65e4-47d9-bad3-04f3b4cf8fb3` in `issues/verify-runs.jsonl`: reviewed head/tree, setup 0, configured cheap check 0. Read its kept output through `akrogon log`. No full check rerun was needed for this review.
- Before dependency-using review proofs, ran the configured setup under its install lock: `check review-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/site-address-lookup/implementation/check-review-b-setup-1794410224094-3172856.log`.
- The report overstates the invalid-name test's fixed-input assertions: `assertFixedInputs` exists only in the first new test. The invalid-name test does compare the entire artifact tree, including persona-seeds. The remaining config/hash preservation is supported by tracing the new validation's read-only path and `appendPlanEntries`, which changes only phase_log. This discrepancy is not a separate correctness finding.
- Audited implementation check logs against the leaf's timing records. There are no model/outside stages, live grants, paid launches, unexplained covered operations or abandoned review captures. Both review reproductions ended with their own test verdict and a `check` line. Their failures are directly caused by the leaf's new lookup, so the unrelated-red retry/known-red rule does not apply.
- Temporary reproduction files were removed after their logs were kept. No additional tests or helpers remain in the worktree.

## Test-Change trailers

Path classification checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`. The only changed old test file is `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`.

1. `9fd39d4431785021b18183abdfb9280cdb9df6ae`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts brief site-address-lookup done-criteria 1-4 and 6; new red assertions on the planner's address binding`. Accepted: adds criterion cases without removing existing expectations.
2. `06cd26bf9bbf117820665817344df1ac72ce470d`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts renamed the arm-2 host to renamed-host.example, non-overlapping with the config host it must prove absent`. Accepted: the original replacement `moved-site-1.example` contained the old hostname `site-1.example`, contradicting criterion 2's old-host absence requirement. The replacement and assertion changed together, and the current full-suite proof covers them.

## Nits

None.

## Operator actions

None.

## Phase result

`akrogon phase site-address-lookup check.repair --slot B --verdict fix` printed `moved check.repair`. The aggregate review result moved the leaf to check.repair.

## 2026-11-11 check.repair

Repair base: `06cd26bf9bbf117820665817344df1ac72ce470d`. Repaired head: `3a525d217f69211aea8fd15dc0112bc126dfc57a`.

Read both initial reviews. Review-A's single Fix overlaps F1 (hostname rewriting) and F2 (invalid URL components). Both halves are repaired. No locked decision, test expectation, proof command or live authorization changed. No handoff or operator action remains.

- **F1 repaired:** reproduction test commit `41a006f1601c2f38b2330738500785f535ef534f`, product fix `59226c26369070eb98762dee6a3a7a477493e45f`. The real write-site-domain CLI test demonstrated the lost www hostname before the fix. The resolver now removes only an HTTP(S) scheme and trailing slashes, preserving www, case and domain labels. `canonicalHostname` and the update refusal's comparison are unchanged.
- **F2 repaired, including review-A's invalid-input half:** reproduction test commit `e7f9572e38446769539c5a204a9e3c9f9480ad7c`, product fix `3a525d217f69211aea8fd15dc0112bc126dfc57a`. One planner-boundary test exercises hostless URL, userinfo, path, query and fragment records. Every changed arm follows a successful baseline plan. Existing URL parsing still checks parseability, and the normalized recorded value must be a nonempty host without URL components or whitespace. Failure names site/value and leaves artifacts, config bytes and config_hash unchanged.

Each Fix has its own test and product commit. The test commits' final Test-Change trailers cite the respective findings, the real ledger-writing source and brief criterion 3. Existing tests and expectations are unchanged. The added tests are reproductions, not new proof machinery. Search for siteAddress callers found only effectiveSite and the config-wide pre-scan, both using the one repaired resolver. Init and the renderer remain outside this leaf.

One dated implementation note was appended to plan.md before the product repairs, refining D2/D3 to satisfy the existing brief/design requirements. No other plan text or design.md was changed. There are no grants, paid launches, external mutations or temporary fixtures in this pass.

### Kept evidence

All logs below are under `implementation/` beside this review and were read back through `akrogon log`.

| Check line | Result and observation |
|---|---|
| `check repair-b-setup: 0 implementation/check-repair-b-setup-1794410486509-3568007.log` | Configured dependency setup under its install lock. |
| `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1794410507064-3603632.log` | Test added to original head: CLI succeeded, schema omitted the recorded www host. |
| `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1794410529326-3640649.log` | Same reproduction passed after F1's product repair. |
| `check repair-b-f2-red-final: 1 implementation/check-repair-b-f2-red-final-1794410572469-3719225.log` | Final reproduction test on F1's repaired head: file:///tmp completed instead of halting. Earlier red before a type-only test edit is check-repair-b-f2-red-1794410559240-3702159.log. |
| `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1794410592525-3747636.log` | Same test passed for all five invalid values on the final product tree, 195 assertions. |
| `check repair-b-f1-final: 0 implementation/check-repair-b-f1-final-1794410618855-3781542.log` | F1 reproduction rerun after F2, 35 assertions. |
| `check repair-b-crit1246: 0 implementation/check-repair-b-crit1246-1794410619271-3781532.log` | Original planned command with filter `binds the site base URL`: unchanged baseline, ledger rebind, fallback and fixed inputs, 79 assertions. |
| `check repair-b-crit3: 0 implementation/check-repair-b-crit3-1794410618621-3781530.log` | Original planned command with filter `invalid ledger-recorded domain`: invalid-name refusal before writes, 37 assertions. |
| `check repair-b-crit5: 0 implementation/check-repair-b-crit5-1794410618450-3781531.log` | Original planned command with filter `refuses identity and domain edits`: update refusal and existing scheme/trailing-slash compatibility, 154 assertions. |

Every test command is `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t '<filter>'`, through akrogon run-check with the recorded label. All planned criterion proofs were rerun because the shared resolver changed. The three original proof tests were written by A, not B, and pass on the repaired tree. No source changed after these green runs. Both reds are caused by the repaired product defects, so no unrelated-red retry or known-red judgment applies. All runs emitted check lines. No captures were abandoned.

Configured checks: akrogon verify completed green on the committed repaired head. Receipt `a07ab204-5e58-4b5d-ab72-5712734bdf8b` in issues/verify-runs.jsonl records head `3a525d217f69211aea8fd15dc0112bc126dfc57a`, tree `2048cbba945a6830bd4cfe2aaeab930481c39d80`, setup exit 0 and cheap exit 0, completed 2026-11-11T15:24:32.280Z. Kept output: `implementation/check-cheap-1794410672275-3826928.log`, read through akrogon log. No merge_checks were run. Worktree clean and diff whitespace check green. No reusable Nits remain.

Repair disposition: all Fixes repaired, none handed to A. `akrogon phase site-address-lookup merge --slot B` exited 0 and printed `moved merge`.
