# Review B: tailwind-v4-guide

Date: 2026-12-03. Phase: check.review. Verdict: fix.

Base: `7277b65be1ffdb5cb8b733a1c30cdd056581e400`.
Reviewed head: `48bf91ea16dfbec05003ed25434d6621f5219825`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/tailwind-v4-guide`.

## Fixes

### F1: Criterion 4 uses keyword matching to decide the meaning of agent-written instructions

Location: `.claude/hooks/tests/tailwind-integration-guide.test.ts:148–166`, planned by D10 and D12.

Realistic source and trace: implementation A writes the guide as this leaf's product. The criterion proof reads that real guide, selects lines containing `not-prose`, checks for `heading` and a second `prose`, and decides whether an instruction directs custom utilities into a layer by checking `custom utilities`, `@layer utilities` and a list of negation words. These same assertions enter `hooks:selftest` through the existing test-directory runner. The kept green `criterion-tests` run confirms that both semantic judgments are active on this leaf's real output.

Consequence today: the criterion verdict and future suite results depend on keyword placement and inferred negation instead of a reader deciding what the instructions mean. This replaces the choice of whether the guide actually states the required heading rule and forbids the old layered-utilities instruction. The brief requires those meanings, but supplies no literal sentence or one-right-answer keyword grammar. Literal CSS names within a sentence do not make that sentence's meaning a function check.

Contract hit: standing-design's model-choice line (line 11 of the installed file named by design.md) forbids keyword/output-text matches standing in for wording or intent judgment. check-issue explicitly classifies such a test as a Fix without requiring a failed run. The user's Function over form rule also reserves quality judgment for a thinking agent.

Required repair: remove the two semantic prose assertions and record criterion 4's reading, reason and evidence in the existing implementation report. Keep the executable CSS compilation, version equality and fixed-reference/function checks. Do not replace these assertions with another prose classifier. I read the actual changed guide: its mandatory-contract bullet requires individual `@utility` rules and prohibits the old placement, and its prose bullet requires `not-prose` on a carried mockup heading inside `.prose`. The current guide satisfies criterion 4 by that reading. The defect is the scripted acceptance rule.

## Verification evidence

Read brief.md, design.md, plan.md, implementation/report.md, check-issue and its lifecycle/ponytail/lesson references. Reviewed the full five-file diff and commit messages. No product file was edited and no commit was made during this review.

Read kept evidence through `akrogon log`:

- `check criterion-tests: 0`, `implementation/check-criterion-tests-1796332283926-3612413.log`: 9 pass, 0 fail, 41 assertions on the reviewed head. The real compiler receives the guide's extracted block, import and typography plugin. The positive and mechanically layered negative control use the same derived candidates, including the criterion's fixed names.
- `check criterion-tests-red: 1`, `implementation/check-criterion-tests-red-1796331119922-3384396.log`: original-guide failures, 6 fail and 3 pass.
- `check criterion-compile-red: 1`, `implementation/check-criterion-compile-red-1796331255270-3407854.log`: deliberate layered rewrite makes extraction and variant proof red, and the negative control refuses an empty extracted name set. This includes the subsequently added control guard.
- `check typecheck-probe: 0`, `implementation/check-typecheck-probe-1796331482460-3530851.log`: planned hooks typecheck.
- `verify setup: 0`, `implementation/check-setup-1796332303826-3613671.log`: frozen install includes the three pinned dependencies.
- `verify cheap: 0`, `implementation/check-cheap-1796332324811-3613671.log`: current-head configured check, including `hooks:typecheck`, which completes successfully. The report records the green leaf receipt for the reviewed head. No known-red judgment applies.

The current green criterion run follows the final test and guide edits. No planned test, runner or scope was skipped, filtered or disabled by this diff. Existing evidence answers the mechanical criteria, so no rerun was needed. No paid launch or covered live operation was performed or required. Browser computed style remains unproven as explicitly excluded by design.

## Documentation and scope

Opened both changed library documents and the unchanged documentation describing their consumers: reference-index.md, hooks/AREA.md, skills/AREA.md, dev-build-astro route references, quickref.md, the tailwind/font/post-build subroutines, and design-create-components/libraries/tailwind-rule.md. The changed reference points to the existing guide for both class definitions and the pinned install command. Role/surface definitions are absent from its CSS fences. The actual guide pin is 0.5.20, matching the installed version in the green proof. Installed typography source `src/index.js` supplies the documented not-prose exclusion. The known broader category guidance outside Owned is unchanged and does not create another finding in this review.

No AREA.md changed or was deleted. No documentation/index edit is missing for the scoped changes. The kit manifest and baseline remain unchanged as required. Lockfile changes supply the new packages and preserve existing consumers' distinct dependency versions.

## Test-Change trailers

Target range: `origin/main..HEAD`, with target at the recorded base. No `Test-Change:` trailer appears in any of the three commits (`c1b7b15769`, `bf71a4b364`, `48bf91ea16`). Checked the installed `src/test-files.ts` path rule and implement-issue's trailer rule: the only matching path is a new test file committed during planning and frozen at plan handoff. No existing test file changes and no later change to that frozen path occurred, so the absence is valid.

## Nits and operator actions

None. F1 is the only blocking finding.

## 2026-12-03 check.repair

Read both initial reviews for head `48bf91ea16dfbec05003ed25434d6621f5219825`. A reports nits only, with no Fix or operator action. B's F1 is the sole Fix. Re-read the brief, design, plan, implementation report and check-issue references before routing. The worktree is clean and its head is unchanged from the reviewed head.

### Handed to A

- F1: remove the two criterion-4 semantic prose tests and record the writer's reading, reason and evidence for criterion 4 in implementation/report.md. This requires deleting cases and replacing the scripted judgment with a recorded model judgment. check-issue's check.repair rule says "B never deletes a case" and routes recorded model choices to A. This is not an expectation correction that preserves the same cases, so B cannot perform it under the correction exception. Keep the executable CSS, pin and fixed-reference/function checks, cite F1 and standing-design in the repair commit, and include the required `Test-Change:` trailer for the existing test file. Rerun the planned criterion command and configured verification on the repaired committed head.

No Fix repaired by B, no branch edit and no commit in this pass. No proof input changed, so existing green evidence remains applicable to the unchanged mechanical behavior. No check was rerun: the skill requires no verify for the check.fix handoff. No new or widened live action, missing machinery or operator action is involved. A's nits receive no repair work.

## 2026-12-03 check.review after check.fix

Verdict: ready. F1 resolved. No new Fix, Nit or operator action.

Prior reviewed base: `7277b65be1ffdb5cb8b733a1c30cdd056581e400`.
Prior reviewed head: `48bf91ea16dfbec05003ed25434d6621f5219825`.
Handed-off base: `7277b65be1ffdb5cb8b733a1c30cdd056581e400`.
Handed-off and reviewed repair head: `d3cf773ad79e372df78fe72d67ec2395c70bf1bf`.

Re-read the skill and its lifecycle, ponytail and lesson references, brief, design, plan including the new implementation note, and implementation/report.md. Reviewed only the repair diff. Because A refreshed the branch, independently computed `git range-diff 7277b65be1ffdb5cb8b733a1c30cdd056581e400..48bf91ea16dfbec05003ed25434d6621f5219825 7277b65be1ffdb5cb8b733a1c30cdd056581e400..d3cf773ad79e372df78fe72d67ec2395c70bf1bf` through run-check. The three prior commits are unchanged and only `d3cf773ad7` was added. Evidence: `check review-repair-range: 0`, `implementation/check-review-repair-range-1796333433816-3734656.log`, read back with akrogon log.

### Repair judgment

The repair deletes precisely the two semantic keyword/negation tests named by F1 and updates their explanatory comment. The seven executable CSS, pin and fixed-reference/function tests are untouched. No replacement prose classifier, filter or skip was introduced. Accept the deletions under standing-design's model-choice rule and F1: those assertions decided instruction meaning without a literal grammar supplied by the brief. The report explicitly states that no real output had been refused and supplies the actual reason for removal. A passing proxy still violates the reviewed model-choice rule, which requires no failed run. No reproduction or deliberate-break test of the replacement choice is required.

Read the complete unchanged guide and the writer's recorded criterion-4 choice, reason and evidence in the report. The quoted mandatory-contract and prose bullets match the actual guide. They respectively prohibit custom utilities inside `@layer utilities` and require `not-prose` on a carried mockup heading inside `.prose`. The recorded reading satisfies criterion 4, weighs the required evidence, and states the lack of automated prose enforcement. The report's broader claim about every plugin rule is not an assertion newly introduced by this repair and does not change the required heading outcome. Plan.md's dated note records the changed proof interpretation. No documented product behavior changed in the repair. No AREA.md or index changed.

### Current proof and trailer evidence

Read back through akrogon log:

- `check criterion-tests-after-f1: 0`, `implementation/check-criterion-tests-after-f1-1796333266125-3708063.log`: 7 pass, 0 fail, 38 assertions. It runs the same planned bun test command after the final test-file edit on the repair head. The name changes only the capture label.
- `verify setup: 0`, `implementation/check-setup-1796333377505-3711279.log`: frozen dependency install completed.
- `verify cheap: 0`, `implementation/check-cheap-1796333398774-3711279.log`: recorded head is `d3cf773ad79e372df78fe72d67ec2395c70bf1bf`, with successful hooks:typecheck, lint and configured checks. The report records the green leaf receipt for that committed head.

No proof correction changes the command, arguments, remaining cases or runner configuration. Current evidence follows the only repair edit, so no additional suite run is needed. No paid/live operation, known-red judgment or merge-exit evidence applies. Worktree clean and repair diff passes git diff --check.

The target-to-head trailer list now has exactly one entry, on `d3cf773ad7`: `Test-Change: .claude/hooks/tests/tailwind-integration-guide.test.ts review-B.md F1 + standing-design model-choice line: deleted the two criterion-4 cases that judged instruction meaning by keyword matching; no other case changed, remaining 7 tests green on the same head`. Its exact path matches src/test-files.ts and its source/reason matches the reviewed deletion. No earlier trailer was required, as recorded above.

B holds no reusable Nit from this repair. The initial A nits are outside the repair and receive no new work. Request merge with verdict ready.

## 2026-12-03 check.repair after red merge

Disposition: uncovered main red. Stop failed under check-issue's red-merge rule. No leaf repair or handoff to A.

Merge-exit metadata: reason `red`, run `e9238c68-e98f-4e7d-bcc7-bbe3448e8802`, top `d3cf773ad79e372df78fe72d67ec2395c70bf1bf`. The prompt and state.merge_exit supply no refusal, base or base_verdict fields. The matching issues/verify-runs.jsonl row records patch_base `7277b65be1ffdb5cb8b733a1c30cdd056581e400`, SHA equal to top, merge command `bun run framework:verify`, exit 1. No base run is claimed as evidence.

Re-read the skill and references, brief, design, plan, report and latest B re-check. F1 remains resolved. Worktree clean and HEAD unchanged at the rejected top. Read the rejected command's kept log using akrogon log: `implementation/check-verify-1796334402789-3737465.log`. Its four failed units are:

- M1: `capture's settle bound survives a rejected sibling registration of the same URL`, deploy-core.test.ts. The timeout message names `/rejected-beacon` instead of the expected pending `/sw.js`.
- M2: `resume > a receipt id the site no longer returns stops with RECEIPT_DRIFT and creates nothing`, add-offer.test.ts. Local fixture returns INVALID_TOKEN for GET /_emdash/api/manifest.
- M3: `spine runs four stages with real and recorded modes and leaves the committed fixture identical`, spine.test.ts. Conversion's script-execution gate reports `SCRIPT_EXECUTION_FAILED`, `containerGlobal=false loaderRequest=true`, consent step `consent_update dispatch`; 16 gates pass and one fails.
- M4: `(unnamed) test:emdash-conversion`, traced in the log to content-update-lock.test.ts's beforeAll fixture startup. Astro does not listen before its 480000 ms startup bound. The runner finishes with its own summary, 739 pass and 3 fail for the EmDash suite.

### Narrow reruns on the rejected head

First ran the configured frozen setup under its install flock, through run-check: `check merge-red-setup: 0`, `implementation/check-merge-red-setup-1796334474814-42128.log`. It reports no dependency changes. Inspected the selected tests before running: these use temporary local fixtures, local browsers and existing recordings, with no paid model launch or outside mutation. Each rerun ran through akrogon run-check in this leaf worktree. Read all four completed logs back with akrogon log:

| Unit | Command after `akrogon run-check --name <label> --` | Result and kept log |
| --- | --- | --- |
| M1 | `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "capture's settle bound survives a rejected sibling registration of the same URL"` | `check merge-red-capture: 0`; 1 pass, 0 fail; `implementation/check-merge-red-capture-1796334488811-42597.log` |
| M2 | `bun test --isolate ./.claude/skills/dev-build-emdash/test/add-offer.test.ts -t 'a receipt id the site no longer returns stops with RECEIPT_DRIFT and creates nothing'` | `check merge-red-receipt: 0`; 1 pass, 0 fail; `implementation/check-merge-red-receipt-1796334515871-42606.log` |
| M3 | `bun test --isolate ./.claude/skills/dev-build-emdash/test/spine.test.ts -t 'spine runs four stages with real and recorded modes and leaves the committed fixture identical'` | `check merge-red-spine: 1`; 0 pass, 1 fail; `implementation/check-merge-red-spine-1796334528235-42589.log` |
| M4 | `bun test --isolate ./.claude/skills/dev-build-emdash/test/content-update-lock.test.ts` | `check merge-red-lock: 0`; fixture setup succeeds and both tests pass, 0 fail; `implementation/check-merge-red-lock-1796334512694-42593.log` |

The named-test filters narrow only this merge diagnosis, as the red-merge rule requires. No test or configured runner was edited. The full merge command was not rerun. All diagnostic processes completed by their own verdict, all printed their `check` receipts, and their hc terminals were removed after exit.

### Causal judgment and stop

M1, M2 and M4 are inconsistent: their narrow reruns pass on unchanged top, and this pass found no main-code defect trace for them. They are not reported as repaired or as main reds.

M3 reproduces the same named failure and underlying script-execution outcome outside land on unchanged top (39.71 seconds, own runner summary). The leaf diff changes only the Tailwind proof file, its two guide files and the three pinned proof dependencies with lockfile resolution. It changes no EmDash fixture, analytics input, spine stage, consent script or gate. Trace: spine.ts runs conversion on its existing scratch copy of test/fixture, then run-gates.ts invokes the unchanged verification registry; verify-script-execution.js checks the analytics global and loader state. Its imports are Node built-ins, js-yaml and the unchanged dist-dir helper, not the new Tailwind proof packages. The lockfile keeps existing Astro/Vite consumer dependency versions at their original values. No plausible cause for the analytics runtime failure exists in this diff.

This meets the red-merge rule's explicit main-red evidence: a narrow rerun is red on head outside land with no cause in the leaf diff. The failed land supplied no cover clearing M3, so return-to-merge is not permitted. No base run, full suite, known-red run or further repeat is needed for this disposition. The leaf's own criteria remain accepted under the preceding re-check, but do not clear the unrelated merge failure.

Owner/next action: the operator must resolve the EmDash spine script-execution failure on main before recovering this leaf. Reproduce with the M3 command above and inspect its consent_update dispatch evidence. No permission, credential or live-mutation authorization is missing. No branch file changed and no commit was made. No item is handed to A. Stop command: `akrogon phase tailwind-v4-guide failed --slot B --reason "main red: EmDash spine script-execution remains red on narrow rerun; see review-B.md"`.

## 2026-12-03 check.review after main-red recovery

Verdict: ready. F1 remains resolved. M3's main-red stop is cleared by current evidence. No new Fix, Nit or operator action.

Prior reviewed base/head: `7277b65be1ffdb5cb8b733a1c30cdd056581e400` / `d3cf773ad79e372df78fe72d67ec2395c70bf1bf`.
Handed-off base/head: `4753e3de16f6c7cf8bfb053d139ce20101ae3c05` / `c2340677dfa7315656de672843f18b6ce7808846`.

Re-read brief, design, plan including implementation notes, report, and the check-issue skill and its references. The report records recovery by rebasing onto main's EmDash fix, with no in-branch repair or conflict. Independently computed the required range-diff through `akrogon run-check --name review-recovered-range -- git range-diff 7277b65be1ffdb5cb8b733a1c30cdd056581e400..d3cf773ad79e372df78fe72d67ec2395c70bf1bf 4753e3de16f6c7cf8bfb053d139ce20101ae3c05..c2340677dfa7315656de672843f18b6ce7808846`. Read back `check review-recovered-range: 0`, `implementation/check-review-recovered-range-1796336972188-674936.log`: all four leaf commits compare equal, with no added or changed commit. Main's commits are not reviewed as leaf repair. The five leaf-owned files are also byte-identical between the rejected and recovered heads. No documented leaf behavior, AREA.md or index changed. Worktree clean, merge-base matches the handed-off base, and diff --check passes.

The recovery report carries the rejected merge command and failure, rejected base/head, M3 reproduction command and red receipt, recovered base/head, and the identical reproduction command's green result. Prior red evidence is already retained above on the rejected head. This pass made no product repair and requires no new reproduction test.

Read current kept logs through akrogon log:

- `check repro-m3-spine: 0`, `implementation/check-repro-m3-spine-1796336818776-641722.log`: the exact M3 command recorded above now completes with 1 pass, 0 fail and 123 assertions in 91.48 seconds on the recovered head. This clears the previously reproducible script-execution failure after main's fix. M1, M2 and M4 had already passed their narrow reruns and had no blocking main trace.
- `check criterion-tests-rebased: 0`, `implementation/check-criterion-tests-rebased-1796336872044-651231.log`: the planned criterion command on the recovered head, 7 pass, 0 fail, 38 assertions. Only its capture label differs from the original command.
- `verify cheap: 0`, `implementation/check-cheap-1796336907614-651923.log`: current-head configured check completes, including hooks:typecheck and lint. Independently read the matching issues/verify-runs.jsonl receipt `8027dfaa-67b3-43fb-a24f-23b4af027329`: scope leaf, SHA `c2340677dfa7315656de672843f18b6ce7808846`, patch_base `4753e3de16f6c7cf8bfb053d139ce20101ae3c05`, setup 0, cheap exit 0, completed end timestamp.

No proof command, test case, helper or runner configuration changed in the leaf rebase. Current runs follow the refresh, so no additional rerun is justified. No paid launch or covered live operation was introduced. The full merge suite remains the land command's responsibility.

The single target-to-head `Test-Change:` trailer now belongs to replayed commit `c2340677df`, retaining the exact test path, F1/standing-design source and deletion reason accepted in the preceding review. All earlier trailer judgments and criterion-4 recorded-reading acceptance remain valid because their commits and product text compare equal. No reusable Nit is held by B. Request merge with verdict ready.
