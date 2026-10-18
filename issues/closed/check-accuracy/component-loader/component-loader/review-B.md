# Review B: component-loader

Date: 2026-10-17
Base: `96edc7a12f6df5e56cc28ecaf29257bc13189f80`
Reviewed head: `6cee2f53fe3c87ee2791bd05512e5b0019a59125`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions. Reviewed the whole initial diff against brief, design, plan, implementation report and producer contracts. No debate artifacts exist for this leaf. No peer review was read. No code was changed or committed.

## Contract review

- C1. The recorded design-create-components map reaches Gate 12's verdict. Non-matched entries return before stat/read. The real recording provides the producer-to-reader good case. Inline, malformed matched paths and bound-root variations are synthetic as the design specifies.
- C2. Empty, directory and missing matched paths, and an absent component root, become named `props-unavailable <component>:unreadable` findings. Flat shared-root and category-relative offer-root cases both demonstrate actual Props loading through phantom-prop failures and clean valid bindings.
- C3. Both Props callers import `componentPropsFor`. Coverage source lookup imports the same resolver and preserves its planned null-skip behavior. The parser moved unchanged. The extracted-entries caller's root wiring remains explicitly owned by the sibling leaf.
- C4. Opened the changed Gate 12/13 documentation and the unchanged component-map contract and component-build root contract. The commands bind the explicit root and describe shared/offer roots and no-root findings consistently. No AREA.md changed. No lessons were removed, and no reusable Nit remains to record.

## Verification

Reused current-head evidence after reading its logs through `akrogon log`. All planned commands ran after the final test/helper changes. Required checks and runner configuration were not skipped, filtered or disabled. Criterion-specific filters are the plan's commands, and the full spine run covers all 76 tests. Earlier red criterion evidence demonstrates the missing CLI/root behavior before implementation. No new concern required repeating the green checks.

The following retained check lines use paths relative to this leaf:

```text
check criterion-1: 0 implementation/check-criterion-1-1792269887730-4163923.log
check criterion-2: 0 implementation/check-criterion-2-1792269890723-4165052.log
check criterion-3: 0 implementation/check-criterion-3-1792269890926-4165179.log
check criterion-4: 0 implementation/check-criterion-4-1792269891187-4165336.log
check criterion-4d: 0 implementation/check-criterion-4d-1792269891411-4165616.log
check spine: 0 implementation/check-spine-1792269895111-4166762.log
check action-fixtures: 0 implementation/check-action-fixtures-1792269894662-4166763.log
check extracted-fixtures: 0 implementation/check-extracted-fixtures-1792269895684-4167433.log
check cheap: 0 implementation/check-cheap-1792269928500-4168855.log
check review-b-fixture-audit: 0 implementation/check-review-b-fixture-audit-1792270017129-28039.log
check review-b-head: 0 implementation/check-review-b-head-1792270000056-24779.log
```

Spine: 76 pass, 0 fail. Action fixtures: 22 pass. Extracted fixtures: 19 pass. Required cheap check: green through `akrogon verify` as reported, retained log reviewed. Fixture audit: all 41 maps change only `status` to `matched`, and the moved parser is identical to base.

## Test-Change audit

Applied the installed akrogon `src/test-files.ts` path rule. The trailers below cover the changed pre-existing test files. The fixture and runner changes cite plan D8 and preserve Props checking under the contract-required `status` from `design-create-components/kit/contracts.md`. The old filename assertion changes to the entry-naming outcome required by brief criterion 3 and plan D2. New criterion tests retain the specified outcomes. The implementation commit's additional trailer describes correcting the synthetic bound-root test to the actual stub interface. That correction is already in the preserved test commit on the reviewed history, so the implementation commit has no test-file diff. Its final version is covered by the current green proof.

```text
6cee2f53fe3c87ee2791bd05512e5b0019a59125
Test-Change: .claude/hooks/tests/composition-spine.test.ts one expectation correction in the planned bound-root test: bound prop names now match the stub Props interfaces (headline/stats literal) so the phantom-prop misfit stays the only finding; no criterion changed

94034ed90311457243476e283b7a1a09768b3b3e
Test-Change: .claude/hooks/tests/composition-spine.test.ts component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/action-missing/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/broken-fragment/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/broken-internal-link/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-optional/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-required/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/contact-match/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/email-mismatch/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/form-unwired/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/phone-format-match/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/phone-mismatch/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-bare/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-host/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-token/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-mismatch/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-ok/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-shared-form/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-unverified/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/real-fragment/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/writer-email-match/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/writer-email-mismatch/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/writer-phone-match/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/writer-phone-mismatch/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/165-anchor-comment/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/165-h1-subheadline/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/165-h2-kept/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/165-hero-role/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-blank-shown/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-crossed-caption/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-detached-price/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-dropped-block/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-lost-link-target/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-missing-unit/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-n1-ambiguous/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-n1-missing/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-n1-overlap/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-props-misfit/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-reordered-steps/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/form-mismatch-completes/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-comments-ignored/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-composition-dir/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-full/component-map.json component-loader leaf D8: contract-required status: matched and --component-root wiring for the state-aware loader
```

## 2026-10-17 check.repair

Input head: `6cee2f53fe3c87ee2791bd05512e5b0019a59125`.
Repaired head: `53de89bc458b9c73d48e78372c8f300ab782546a`.

F1 repaired in `53de89bc4`: added the explicit component root to the two CLI commands in `extracted-entries-regressions.test.ts` and `writer-proof.test.ts`. This is a command repair. No expectations, assertions, fixtures, product behavior or design decisions changed. Each changed test file has a Test-Change trailer citing review-A F1. Existing tests reproduce the defect, so no new reproduction test was needed.

Before evidence, read through `akrogon log`:

```text
check regressions-red: 1 implementation/check-regressions-red-1792270069459-42797.log
check writer-proof-red: 1 implementation/check-writer-proof-red-1792270070052-42931.log
```

The regression runner had 2 failures and the writer proof had 1 failure because matched components had no bound root. After the command repair:

```text
check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792270116499-129714.log
check repair-b-spine: 0 implementation/check-repair-b-spine-1792270125152-153353.log
check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792270144761-227344.log
```

Read the passing logs back. Both affected files: 18 pass, 0 fail. Planned spine proof, written by A and run on the committed repair: 76 pass, 0 fail, including every done-criterion. Remaining fixture proofs retain their prior green evidence because none of their inputs, helpers, fixtures, commands, config or lockfiles changed. Worktree clean after commit.

Caller audit found the already-bound stage-7 and fixture runners, the deliberate unbound-root criterion case, and `joint-step-order.test.ts`, whose ordered-unit assertion does not depend on Props and was not changed. The missing-root issue here came from omitting two independently defined proof commands during the original caller migration.

N1 remains the design's explicit sibling ownership/dependency, not an additional repair or reusable lesson. No other Nit is held. No operator actions or Handed to A items remain. No live mutations or new grants were needed.

Required verification completed on committed head `53de89bc458b9c73d48e78372c8f300ab782546a`:

```text
verify cheap: 0 implementation/check-cheap-1792270171116-158294.log
verify leaf 53de89bc458b9c73d48e78372c8f300ab782546a: green
```

Read the retained cheap log through `akrogon log`. No merge_checks were run in this repair pass. F1 is closed. Ready for merge.

Phase handoff attempted: `akrogon phase component-loader merge --slot B`. The command is queued waiting for `/home/ivan/.akrogon/.lock`, held by the concurrent `akrogon next --all` process (PID 187334, lock child PID 224821). The phase command (PID 338944) remained pending after more than two minutes. No process was stopped and no lock was changed. The saved state still read `check.repair` while waiting. Repair and verification are complete, but movement to merge is not yet confirmed.

The lock cleared. The queued phase command exited 0 with `moved merge`. Final phase result: merge.

## 2026-10-17 merge: rejected applied stack

Attempt: `01cba731-60c6-4164-9591-10b49b84749f`.
Rebase target / built-on base: `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`.
Tested stack head: `d0911617d82f89ff6c912aedb570ae39ea6f9aca`.
Members: landing-census, schema-guide-types, meta-summary-table, mockup-dependency-kinds, template-faq-headings, font-variables, fidelity-wrapper-root, residue-verdicts, media-identity, motion-probe-scroll, noindex-dist-root.
Worktree matched the supplied top and was clean. No fetch, rebase or commit was performed during this applied-stack pass.

Ran `akrogon verify --attempt 01cba731-60c6-4164-9591-10b49b84749f`.
Configured failing command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

```text
verify verify: 1 implementation/check-verify-1792271689918-811203.log
verify merge d0911617d82f89ff6c912aedb570ae39ea6f9aca: red
check merge-purity-cause: 0 implementation/check-merge-purity-cause-1792271709021-1355593.log
```

Read the retained verify log through `akrogon log`, including actual failure output and full core-stage completion. The failing section-purity subcommand is `node .claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js` (`test:section-content-purity`). Its output:

```text
[FAIL] fail-custom-hero-custom-title-impure expected fail
[FAIL] fail-custom-hero-eyebrow-carrier-impure expected fail
[PASS] Composition coverage verified — all compositions have matching data and valid references
```

Cause in this leaf's diff: `verify-composition-coverage.js` now uses the state/root-aware shared resolver, while `verify-section-content-purity-fixtures.js` still materializes component-map entries with only `astroComponent` and copies sources into its component-library directory. It binds only `--component-library-path`, with no `--component-root`; entries lack `status: matched`. The resolver therefore returns no source and hero carrier purity checks skip, accepting both planted impurities. Realistic source: the repository's existing required section-purity fixture runner in `framework:verify:core`. Consequence: the merge check is red and those fixtures cease exercising their intended source checks. Repair the fixture contract/root wiring, keeping the existing expectations. This is another caller migration omission beyond the two test commands repaired for F1.

The same verify log also reports `test:remote-image` failure: `no network attempts during build: CONNECT cdn.shopify.com:443`; its configured subcommand is `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. No independent cause was established for that failure. Seeded negative output from passing self-tests is not counted as additional failures. The demonstrated section-purity cause in the stack means this is not an unrelated-red retry case.

No code may be repaired on a top with members. Calling the attempt-scoped check.fix ending to reject this stack and restore the holder for a solo turn. No push, completion or broadcast occurred.

Observed phase result (exit 0): `stack red; holder turn restarts alone`. This rejects the batch and leaves the holder for its next solo merge turn, rather than moving it to check.fix. No push occurred.

## 2026-10-17 merge: memberless attempt

Attempt: `34e077a8-2fde-46a9-b972-827488cbda5f`.
Applied top: `505bad524b141303eec361c0a2b2c3a9663465f1`.
Built-on base: `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`.
No members. HEAD matched the supplied top and the worktree was clean. No fetch or rebase was performed.

Reproduced the prior stack's known fixture-wiring failure on this memberless top, then made the allowed mechanical repair before full verification. Commit `4df23a318952ac59dec0a1922c55e7e4eec6666c` adds `status: matched` to the purity runner's generated map entries and binds its existing component-library directory through `--component-root`. Existing assertions, expected outcomes and source fixtures are unchanged. The commit carries a Test-Change trailer identifying the prior failure and repair source.

```text
check solo-purity-before: 1 implementation/check-solo-purity-before-1792271777355-1400797.log
check solo-purity-after: 0 implementation/check-solo-purity-after-1792271789319-1413573.log
check solo-repair-commit: 0 implementation/check-solo-repair-commit-1792271789473-1413840.log
```

Read these logs through `akrogon log`. Before: the same two planted hero impurities unexpectedly pass. After: all 16 fixtures pass, including both expected failures. Started required full verification on committed repaired head `4df23a318952ac59dec0a1922c55e7e4eec6666c` with `akrogon verify --attempt 34e077a8-2fde-46a9-b972-827488cbda5f`.

Full merge verification completed green on `4df23a318952ac59dec0a1922c55e7e4eec6666c`:

```text
verify verify: 0 implementation/check-verify-1792272575200-1413983.log
verify merge 4df23a318952ac59dec0a1922c55e7e4eec6666c: green
```

Read the retained log through `akrogon log`. The full runner completed its fast and core stages. Section-purity fixtures pass, and the prior remote-image failure did not recur on this memberless head. No advisory failures are configured. Proceeding to attempt-scoped merged --check.

Clarification after reading `remote-image/proxy-control.js`: the CONNECT failure text is the intentional negative control, which injects a build-time fetch and asserts the child exits 1. The actual no-network build passes and the control reports the attempted fetch was rejected. The earlier stack report treated this raw message as a possible independent failure without tracing the control. Its demonstrated blocking defect remains the two purity fixtures. The memberless full verification passed both the control and the normal run.

`akrogon phase component-loader merged --slot B --check --attempt 34e077a8-2fde-46a9-b972-827488cbda5f` completed with exit 0 and `ok`. Completion-owner context is the component-loader issue and its single supplied leaf brief. Proceeding to the command-owned push.

Final merge call exited 0:

```text
moved merged
deployed fabb2d1bed3e..4df23a318952
```

The command pushed the tested repaired head and moved the leaf to merged. It printed no issue complete or epic complete line, so no completion-owner broadcast was triggered.
