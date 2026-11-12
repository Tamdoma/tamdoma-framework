# Slot B review — 2026-11-11

Verdict: **ready**. No Fixes, Nits or operator actions.

Base/target (`origin/main`): `d41fd0ce3f062f52158fe65d0539473eee82e8c5`.
Reviewed head: `38db64dfea4b04e311ecadd800a81e4d1cb1ec06`.
Reviewed the whole initial diff blind against the brief, design, plan and implementation report. No peer review was read. No product/test changes or commits were made.

## Criteria and contracts

- C1: The display paragraph has one current instruction owner, `subroutines/shared/display-copy-rule.md`. `buildContext` includes it once for `write-satellite-content/display-copy` and `write-satellite-batch` display repair. Traced the create shape to `design-prep.ts:displayCopyHandoff`, and the repair selection to the batch skill's `repairs.display`. The unused constant and both copied paragraphs are gone. Historical session recordings are not current instruction owners.
- C2: The design default route selects both design subroutines and receives one `SITE_PACKAGE_RULES` append. The design repair route resolves to the same selection through `REPAIR_OWNERS`. Both fenced copies are gone. `SITE_PACKAGE_RULES = sitePackageRules()` renders the existing fact exports, including `MANIFEST_VERSION`, which `parseSitePackage` also reads. The package validator does not execute the prose list. The recorded sentence-mutation probe moved the printed text.
- C3: Independently compared base/head `buildContext` strings using identical handoff bytes for all 226 handoff-skill routes and 38 satellite batch cases. The batch cases cover all 16 unit types in create/review modes, all five repair kinds and a mixed non-display batch. Exactly three contexts changed: `write-satellite-content/display-copy`, `design-satellite-homepage/default`, and batch display repair. The other 261 were byte-identical. The appends enter `result.text` before `checkFit`/`paginate`; the existing paging walk passes.
- C4: The actual display and site-package validators are unchanged. Existing acceptance/refusal cases pass in the planned suites.
- C5: Only the fenced-copy equality check and its two tests, plus the display-copy equality case, were removed. The vendored-skill, constraint/override, direction/arrangement, forbidden-field and `--spec` checks remain. The instruction checker passes against the edited documents. Current code has no `DISPLAY_COPY_RULE` or `checkRuleBlock` definition/reference beyond the new constant-absence assertion.

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, both affected skill contracts, the targeted display documents and both designer documents. Their delivery descriptions match the builder. No AREA.md was changed, and no other documented behavior changed.

## Verification evidence

All paths below are under `implementation/`. Cited logs were read with `akrogon log`.

- V1: `check leaf-tests: 0 check-leaf-tests-1794402642160-820941.log` — 46 passed, including both new delivery files and surviving display/instruction cases.
- V2: `check test-satellite-content: 0 check-test-satellite-content-1794402708832-883877.log` — 788 passed through planned `bun run test:satellite-content`.
- V3: `check test-homepage-design: 0 check-test-homepage-design-1794402752518-907626.log` — 220 passed through planned `bun run test:homepage-design`.
- V4: `check hooks-selftest: 0 check-hooks-selftest-1794402928072-1116790.log` — 5009 passed through planned `bun run hooks:selftest`, after the private-copy dependency repair.
- V5: Verify receipt `af5d5028-6ab9-496e-b2b0-0eb08d1b69a5` in `issues/verify-runs.jsonl` records this reviewed head, setup 0 and cheap 0. `check cheap: 0 check-cheap-1794402962184-1293414.log` is the configured check evidence. No full or merge suite was rerun in review.
- V6: `check review-b-context-compare: 0 check-review-b-context-compare-1794403161413-1682647.log` — reviewer C3 comparison, 226 routes + 38 batch cases, 261 unchanged and only the three intended changes. This supplies kept evidence missing from the report's one-off comparison. Ran the configured setup under its install lock first. The detached base worktree and temporary comparison scripts were removed.
- V7: `check review-b-design-instructions: 0 check-review-b-design-instructions-1794403204641-1757714.log` — reviewer ran the configured setup under its lock, then `bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines`; all three documents passed.

The red-before-product logs `check-display-rule-red-1794402407312-582384.log` and `check-site-rules-red-1794402408948-584149.log` fail the real delivery tests for the missing display owner and duplicated package list. The live-export and sentence-mutation probes are kept in `check-probe-live-export-1794402469685-645308.log` and `check-probe-break-moves-1794402476814-652522.log`. Later green suite runs include the final test cases and affected helpers/fixtures. No planned test or runner was skipped, filtered or disabled by this diff, and no proof-command correction was claimed.

No paid/model/live operation was launched. No grant count applies. Existing red runs were leaf-caused (missing catalog row and missing module in a private-copy test) and repaired before the cited green runs. No known-red exception is needed.

## Test-Change trailers in target..HEAD

- TC1 — `3f64cf8ed1`: `Test-Change: .claude/skills/write-satellite-content/test/display-copy-rule-context.test.ts added — real buildContext delivery of the display rule owner file, once per create and repair dispatch, no second copy; source: leaf plan T1-T3`. Accepted: new C1/C3 boundary tests.
- TC2 — `3f64cf8ed1`: `Test-Change: .claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts added — SITE_PACKAGE_RULES printed once per design context from the live export, values move with MANIFEST_VERSION, no subroutine copy; source: leaf plan T4-T6`. Accepted: new C2/C3 boundary tests.
- TC3 — `49a17c9427`: `Test-Change: .claude/skills/write-satellite-content/test/home-display.test.ts — DISPLAY_COPY_RULE describe and import deleted with the constant; no existing expectation changed; source: brief criterion 1, the constant has no script reader`. Accepted: brief C1 explicitly retires this copy-equality expectation. The delivery tests replace its relevant coverage.
- TC4 — `49a17c9427`: `Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts — verbatim-rule-block test and staged-block agreement test deleted with checkRuleBlock, comments updated to the context-delivery tests; no existing expectation changed; source: brief criterion 5`. Accepted: brief C5 and the design's deleted-expectations decision authorize both removals. The other assertions remain.
- TC5 — `38db64dfea`: `Test-Change: .claude/hooks/tests/inject-context.test.ts — private copy list gains test-audit-satellite-network/scripts so context-build's new site-design import resolves; no existing expectation changed; source: leaf-caused 'Cannot find module contrast-core'`. Accepted: the actual new import reaches `contrast-core`; adding its source to the isolated fixture preserves the existing missing-mapped-file assertion. The final hooks run follows this fixture change.

These are all test paths changed under `src/test-files.ts`'s rule. No lessons were removed or retired, and no reusable Nit remains to record.

## Merge attempt — 2026-11-11

Attempt: `ba6a6701-c3ba-487f-91db-95be38c2b89d`. The command applied the rebase onto `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`; tested/rejected head: `6a932e94b4fe668ba73a325fa82ee1dfe5e9c4ca`. Prior reviewed base/head remain recorded above. I did not fetch, rebase, edit tests or commit. Independently computed range-diff confirms the four leaf commits survive, with only import context from the landed chrome leaf changing the product patch.

### M1 — test expectation correction handed to A

The command-owned merge run `e082397f-1097-427b-8b01-0ba30ca8ae7b` completed red, setup 0. Exact configured command: `bun run framework:verify`. Receipt: `issues/verify-runs.jsonl`. Kept output, read with `akrogon log`: `implementation/check-verify-1794403609231-1844940.log` (exit 1).

Its failing child command was `bun test --isolate ./.claude/skills/write-satellite-content/test/ ./.claude/skills/_shared/libraries/ranked-window.test.ts` (`test:satellite-content`). Result: 794 pass, 1 fail. The single failed case is `chrome label owner context > contexts without chrome-copy writers are byte-for-byte the base build`, at `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts:217`.

Observed failure:

```text
error: batch without chrome differs from the base context
+ ## Rule: display copy
+ # Display copy rule
```

Real source: the newly landed chrome leaf's `noChromeBatchHandoff` includes a `repair.kind: 'display'` unit. The test imports `context-build.ts` from `AKROGON_BASE` into a linked tree, then compares that builder's result against HEAD using the same current documents. The base builder lacks this leaf's display append. The current builder correctly includes the owner file required by brief C1, so this batch now differs. The chrome test's claim that every non-chrome batch remains identical to an earlier repository base does not hold across this authorized display change. This is a test expectation/fixture interaction exposed by integration, not evidence to remove the display rule. Correct the chrome proof's comparison scope while preserving its protection and the display-repair delivery coverage.

This has a direct cause in the leaf diff, so the unrelated-red retry/known-red path does not apply. The merge skill forbids B from correcting test expectations at merge. No whole-suite retry was run before handing this to A.

Narrow reproducer for A on the rejected head: `akrogon run-check --name merge-chrome-context-red -- bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts`. The runner supplies `AKROGON_BASE=ffa7d3117b17b3c6384ed9091a095fc77e7688d3`. Capture red before the correction and green afterward. The repair report must retain the rejected run's command/output/base/head and the rerun command/arguments/base/head/result. Any existing test change needs its source and reason in a `Test-Change:` trailer.

### Merge cost and disposition

The completed run took 329.937 seconds against the receipt's 347.399-second normal. Slowest groups: rest-c 311.10s, rest-b 296.95s, rest-a 262.68s. Slowest individual scripts: satellite-network 220.69s, emdash-kit 199.01s, cf-workers-deploy 171.99s, version-migration 142.47s, factory-update 136.81s. Source: the same kept merge log. `akrogon flaky` has no new entry dated this run, and no inconsistent retry was claimed.

The homepage-design suite passed all 220 cases in the rejected run. This merge is blocked by M1. No paid/live operation or push was performed. Requested next phase: `check.fix`, slot A, under this attempt.

## Re-check after check.fix — 2026-11-11

Verdict: **fix**. One defect introduced by the repair, F1 below. No Nits or operator actions.

Prior rejected/reviewed head: `6a932e94b4fe668ba73a325fa82ee1dfe5e9c4ca`; prior base and handed-off base: `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`. Handed-off/reviewed head: `baa7f88ecdbfd19580e7e7cb47ed84f6886e4182`. Independently ran `git range-diff ffa7d3117b17b3c6384ed9091a095fc77e7688d3..6a932e94b4fe668ba73a325fa82ee1dfe5e9c4ca ffa7d3117b17b3c6384ed9091a095fc77e7688d3..baa7f88ecdbfd19580e7e7cb47ed84f6886e4182`: the four original leaf commits are unchanged, with only repair `baa7f88ecd` added. Reviewed only that test-file repair. No documented behavior changed; reopened `.claude/guides/testing.md` and the real `test:satellite-content` command in `package.json`.

M1's old-base mismatch is corrected, and the report carries the rejected command/output/base/head, reproducer, green rerun and refresh details. Read back `check-merge-chrome-context-red-1794403788755-2598766.log` (6 pass, 1 fail on rejected head) and `check-merge-chrome-context-green-1794403798454-2608533.log` (7 pass with the old merge base). `check-test-satellite-content-fix-1794403823056-2619750.log` passes all 795 cases through the planned suite. Configured leaf verify receipt `c42106e3-de8c-41ae-bf1c-f865228f5287` records this repaired head, setup 0 and cheap 0, supported by `check-cheap-1794403841503-2644436.log`. These runs follow the final test edit. Product code and other proof inputs did not change in repair. No proof-command correction, skipped case or widened operation was introduced.

### F1 — unconditional display delta breaks the test when its base already contains the append

Location: `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts:225`.

Real source: the repository's normal `bun run test:satellite-content` invocation, whose package command sets no `AKROGON_BASE`. The test explicitly supports this invocation with `process.env.AKROGON_BASE ?? 'HEAD'`. In that mode both builders read HEAD and already produce one display-rule section. The repair unconditionally splices another section into the expected output for the mixed batch, so it expects two and fails against the correct one-section output. The same defect reaches subsequent merge checks after this leaf lands, when their merge base already contains the display append.

Consequence today: the repaired test fails under its existing default-base mode. This is a new failure caused by `baa7f88ecd`, not the old merge failure. It invalidates the repair's permanent test expectation and would block later full verification despite correct product output. The old-base green evidence does not cover this supported execution mode.

Reproduced at the real test boundary, removing only the runner-injected variable to reproduce the normal package-command environment:

```text
akrogon run-check --name review-b-chrome-default-base -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && env -u AKROGON_BASE bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts'
```

`check review-b-chrome-default-base: 1 implementation/check-review-b-chrome-default-base-1794403901073-2766869.log`, read back with `akrogon log`: 6 pass, 1 fail; `batch without chrome differs from the expected context`, expected output contains one extra `## Rule: display copy` section. This has a direct cause in the repair, so no unrelated-red retry/known-red exception applies.

Required correction: remove the assumption that the comparison base always predates display-rule delivery. Preserve the chrome/non-chrome regression protection and one-section display delivery, and show the test passing both against the rejected merge base and with `AKROGON_BASE` unset. This is a test-expectation correction, an exception for slot A under check.repair's repair split.

### Test-Change trailer judgment

TC1–TC5 remain unchanged in substance on the rebased commits. New TC6 in `baa7f88ecd`:

`Test-Change: .claude/skills/write-satellite-content/test/chrome-label-context.test.ts — byte-equality case rebuilt to splice the authorized display-rule section into the expected text; other cases unchanged; source: merge run e082397f red on display-repair unit in noChromeBatchHandoff (review-B M1)`

The source legitimately authorizes correcting the old expectation, but the implementation fails in F1's supported mode. This is the only added/changed trailer since the rejected head, and the only changed test path under `src/test-files.ts`. No code was edited or committed during re-check. No paid/live operation was launched, and no reusable Nit remains.

## check.repair — 2026-11-11

Head remains `baa7f88ecdbfd19580e7e7cb47ed84f6886e4182`, base `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`; worktree clean. Re-read the current brief, design, plan, report and latest re-check. F1 is the only open Fix and requires correcting a test expectation. The check-issue skill explicitly excludes this from B's repairs. No other Fix is available for B to repair, and no operator action is open. No files in the worktree changed, no commits were made and no checks were rerun; the existing F1 reproduction remains current.

### Handed to A

- F1: correct `chrome-label-context.test.ts`'s unconditional extra display-rule expectation; exception: **any correction of a test expectation**. Preserve the existing regression protection and prove both the old merge-base mode and the unset-`AKROGON_BASE` mode. Before evidence: `check review-b-chrome-default-base: 1 implementation/check-review-b-chrome-default-base-1794403901073-2766869.log`. The prior repair missed because it encoded the rejected base's missing section as a permanent assumption. Remove that assumption rather than making correct product output satisfy it.

Requested disposition: `check.fix`, slot A. No paid/live operation was launched.

## Re-check after F1 repair — 2026-11-11

Verdict: **ready**. M1 and F1 are resolved. No new Fix, Nit or operator action.

Prior reviewed head: `baa7f88ecdbfd19580e7e7cb47ed84f6886e4182`. Handed-off/reviewed head: `de1d77914208bf5cbf49e36d5cb647891b057129`. Prior and handed-off base: `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`. Independently computed the required range-diff through `akrogon run-check`: `check review-b-range-f1: 0 implementation/check-review-b-range-f1-1794404227228-3277820.log`. Read it back with `akrogon log`: the five existing commits are unchanged and only `de1d779142` is added. Reviewed that repair only, with the earlier findings and acceptance evidence retained.

The repair inspects the fetched base builder source before adding the authorized display section to expected output. A base predating display delivery gets the section once; HEAD and later bases already containing the append compare directly. This fixes F1 while retaining M1's correction. The exact output comparison and all four existing contexts remain. Product code, test inputs and runner configuration are unchanged. Reopened `.claude/guides/testing.md`; no documented behavior changed and no AREA.md changed.

Current evidence, all read back with `akrogon log`, under `implementation/`:

- V8: `check fix-chrome-default-base-red: 1 check-fix-chrome-default-base-red-1794404040505-3023296.log` reproduces F1 on the prior head: 6 pass, 1 fail under `env -u AKROGON_BASE`.
- V9: `check fix-chrome-merge-base-green: 0 check-fix-chrome-merge-base-green-1794404049483-3035296.log` and `check fix-chrome-default-base-green: 0 check-fix-chrome-default-base-green-1794404049483-3035294.log` each pass all 7 cases after the repair, covering the old merge base and the HEAD default respectively.
- V10: `check test-satellite-content-fix2: 0 check-test-satellite-content-fix2-1794404104115-3078543.log` — planned `bun run test:satellite-content`, 795 pass with the merge-base environment.
- V11: `check suite-default-base-green: 0 check-suite-default-base-green-1794404130386-3114865.log` — the same planned suite without `AKROGON_BASE`, 795 pass.
- V12: leaf verify receipt `e3d8194a-cf95-4f0c-8365-6300167c57ca` records the reviewed head, setup 0 and cheap 0; `check-cheap-1794404153234-3154532.log` is its kept configured-check output.

Both suite runs follow the committed final test change. The report preserves the earlier rejected merge command/output/base/head and the reproducer/rerun details, and adds F1's red/green evidence. No product repair or proof-command correction was made. No repeated suite run was needed in review because the current evidence covers the affected test and both execution modes.

TC1–TC6 remain as previously judged. New TC7 in `de1d779142`:

`Test-Change: .claude/skills/write-satellite-content/test/chrome-label-context.test.ts — splice conditioned on the base builder lacking the display-rule append; expected text and other cases unchanged; source: review-B F1, 'check review-b-chrome-default-base: 1' under env -u AKROGON_BASE`

Accepted against the recorded F1 reproduction. This is the only changed test path/trailer in the repair. No code was edited or committed by B. No paid/live operation was launched, no lessons were removed, and no reusable Nit remains. Requested disposition: merge.
