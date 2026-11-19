# Review B: snapshot-page-reuse

Date: 2026-11-18. Phase: check.review. Verdict: **fix**.

Base: `513133c1e0e9aa8fab4de7d18913c5e4077a31ae`.
Reviewed head: `d6106c832f35cf9134fa1601dc886f46d78797ab`.

## Fixes

### F1: Criterion 3's tests do not test covered-site reservation

Locations: `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts:1825` and `:1871`.

Both tests copy covered site-2's entire sitemap into non-affected peer site-3 before opening the cycle. `previewSiteDraws` already seeds all peer record IDs and QA identities into its exclusion sets before the new covered-site reservation scan. Consequently site-3 reserves every identity these tests attribute to site-2's snapshot. The covered-site reuse branch independently satisfies their keeps-all assertions.

Concrete evidence: in an isolated detached worktree at the reviewed head, removed only the `for (const page of recorded.pages)` reservation loop inside `if (recordedPath === snapshotPath)`, retaining `coveredSiteIds.add(siteId)` and snapshot reuse. Ran:

```sh
bun test --isolate --timeout=120000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'a fresh site draws none of a later covered'
```

Both cases still passed: `2 pass`, `0 fail`, `47 expect() calls`.

Kept evidence, read back with `akrogon log`:

`check b-reservation-break-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-b-reservation-break-proof-1795032844634-2222100.log`

The temporary checkout ran the configured frozen dependency setup under its install lock and was removed afterward. The reviewed worktree remained unchanged. The earlier `check-b-reservation-break-1795032812808-2178377.log` is empty because run-check did not forward heredoc stdin to Python; it ran no proof and is not evidence.

Blocking gap: brief done-criterion 3 and design decision 3 require an earlier fresh affected site to avoid a later covered affected site's records and QA slugs. Neither criterion-3 case catches loss of that reservation. Their recorded base failures exercise covered redraw instead, as the plan itself documents. This is the skill's missing/bad-test exception for an uncovered done-criterion, not a claim of a production collision at the reviewed head.

Required result: use the existing synthetic network helpers and runner to exercise records and QA identities held only by the later covered affected site, with enough eligible alternatives for a successful fresh draw. Show the disjointness assertion failing when the pre-loop reservation is removed or delayed until that covered site's iteration, then passing on the unchanged implementation. Keep the covered-site keeps-all assertions. This requires a corrected criterion case, not new proof machinery.

## Verification and contract audit

Read the brief, design, complete plan, implementation report, skill references, skills area/index, changed behavior documentation, and the whole three-file diff. Traced snapshot selection, peer/covered exclusion seeding, fresh generation, effective ideas and decision application, appended-page construction, title projection, fit selection, staged sitemap construction and checkDrift.

The product diff satisfies the covered predicate without making artifact fallback covered. The pre-decision emitted-slug filter equals the post-decision filter on snapshot pages: existing planned slugs are already included, replay slugs come from deployed applied entries, and newly planned slugs cannot name snapshot pages because resolution rejects those collisions. Fresh sites retain the existing generator path. Non-sitemap drift checks and stage-before-rename remain unchanged. No additional product defect found.

Saved evidence read with `akrogon log`:

- `check-crit-all-final-1795032706170-2031392.log`: 8 criterion tests passed on the final head, 84 assertions. This confirms the named outcomes for these fixtures, subject to F1.
- `check-network-plan-full-1795032641662-1966206.log`: 119 tests passed, 5,326 assertions.
- `check-site-draws-preview-1795032645608-1985079.log`: 14 tests passed, 731 assertions.
- `check-cheap-1795032691521-1991750.log`: configured cheap verification completed. Verify receipt `/home/ivan/.akrogon/verify-passes/5b93242c-136c-47e7-bf24-97248227be91/record.yaml` binds the same base and reviewed head, with `status` 0.

Also read the recorded pre-product red logs for criteria 1, 2, 3a, 3b, 4 and 6. Their failures match the report. No configured runner/test was skipped or disabled in this diff. Final criterion evidence postdates the final test/helper changes and branch refresh. No proof-command correction changes runner semantics or weakens a case. Criterion 4 uses the existing `boundFitInput(..., 'plan')` boundary to inspect the actual fit page list. No new full-suite rerun was needed for this review.

The updated `arch-plan-satellite-network/SKILL.md` describes the changed draw behavior and remaining drift checks. No AREA.md changed. No lesson was removed. No paid/model/live operation, grant, fixture cleanup authorization or count bound applies to these synthetic tests.

## Test-Change trailers

`src/test-files.ts` classifies the changed `test/network-plan.test.ts` path as a test file. One trailer exists in base..HEAD, on `5e01fea1ac02ad77548606ab9f7af360430cacf8`:

> Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts rewrite the changed-pools PLAN_DRIFT expectation to planned byte-equal drawn pages, replace the atomicity drift source with a snapshot link-plan anchor mutation, add six criterion cases for covered-site page reuse

The existing expectation changes are justified by brief criterion 5 and design decisions 4–5, implemented by plan D12. The pool-edit expectation now matches snapshot reuse, and the atomicity test retains its final bytes/mtimes and failed-entry checks using detectable link-plan drift. The added cases need no prior-source citation. F1 concerns the strength of the new reservation cases, not the validity of these expectation changes.

## Nits

None.

## Operator actions

None.

## check.repair — 2026-11-18

Read both initial reviews for head `d6106c832f35cf9134fa1601dc886f46d78797ab`, plus the current brief, design, plan, implementation report and skill references. A records no Fixes. B's F1 is the only Fix. A's N1 describes the same fixture masking demonstrated by F1; N2 concerns a stale plan commit reference and requires no repair in this pass.

### Handed to A

- **F1 — brief criterion 3:** missing effective reservation cases, runnable with the existing `bun test --isolate --timeout=120000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` runner and existing synthetic network/snapshot helpers. Add or correct record-ID and QA-identity cases so the later covered affected site is the sole holder of the tested identities, enough alternate pool stock remains, and removing or delaying its pre-loop reservation fails the fresh site's disjointness assertion. Retain the covered site's keeps-all assertions and record deliberate-break red plus unchanged-product green. This meets check.repair's explicit missing-case handoff exception; no proof machinery or product change is required by this finding.

No Fix is repairable by B under this split. No code, test, plan or design changed, and no commit was made. Existing evidence remains current for unchanged inputs, so no tests or configured verification were rerun before the `check.fix` handoff. No paid/live/model launch, operator action or reusable Nit held by B remains.

## check.review re-check — 2026-11-18

Verdict: **ready**. F1 is resolved. No new Fixes, Nits or operator actions.

Base remains `513133c1e0e9aa8fab4de7d18913c5e4077a31ae`. Prior reviewed head: `d6106c832f35cf9134fa1601dc886f46d78797ab`. Repair head: `55f8b0ebf03e7917c21393c88b448dba83b8bac3`. The prior head is the merge-base of itself and the repair head; the sole added commit changes only the two criterion-3 cases in `network-plan.test.ts`. No check.fix refresh was recorded or observed, so there is no rebased range to compare. Reviewed only this repair diff and its supporting evidence.

### F1 confirmation

The cases no longer copy covered site-2's identities into peer site-3. Their shared pools retain identities from the original draws, with sufficient stock for the earlier fresh site after peer and covered exclusions. The record case interleaves the remaining records to expose a collision without reservation. Both cases remove topic ownership, eliminating its independent restriction to site-owned stock. The actual `runPlan` boundary and all disjointness, covered keeps-all and completion assertions remain intact. No generator, preview or planner is mocked or changed.

Read these kept logs with `akrogon log`:

- `check crit3-break-reservation-final: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-crit3-break-reservation-final-1795033923087-2763687.log` — with only the covered reservation loop removed, both cases reach the disjointness assertions and fail on covered `fixture-topic_hub-4` and `fixture-q-e-i`. They do not fail on pool capacity or planner setup.
- `check crit3-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-crit3-final-1795033941094-2764823.log` — final cases pass after restoration, 47 assertions.
- `check crit3-on-head: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-crit3-on-head-1795033961581-2768352.log` — both cases pass on the committed repair head, 47 assertions. This run postdates the final test changes and commit. The earlier restored run had 53 assertions; it is not substituted for this current run.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-cheap-1795033985101-2768749.log` — configured verification completed. Receipt `/home/ivan/.akrogon/verify-passes/0b41b448-b1aa-47dd-83b2-c710eef9901c/record.yaml` names the repair head and unchanged base, is not pending, and its `status` is 0.

The deliberate-break evidence catches the exact missing reservation identified by F1. Current committed-head green evidence proves the retained assertions and unchanged implementation. The existing runner and helpers are used without filtering away either criterion-3 case or changing runner semantics. The other criterion cases, shared helpers and product inputs are unchanged, so their prior accepted evidence remains applicable. No extra rerun was needed during re-check.

### Repair Test-Change trailer

On `55f8b0ebf03e7917c21393c88b448dba83b8bac3`:

> Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts correct the criterion-3 record and QA cases per review F1 — the prior peer-doctoring masked the covered reservation; source is B's check.review finding and the break run check-crit3-break-reservation-final

Accepted against brief criterion 3 and F1's observed masked-reservation proof. The changed fixture setups replace the masking source without weakening an assertion. The initial trailer judgment above remains unchanged.

No documented product behavior changed in the repair. No AREA.md, runner configuration, shared fixture helper or lesson changed. The plan's appended implementation note records the fixture correction. No paid/live/model launch occurred, and B holds no reusable Nit to record. The worktree is clean at the repair head.

## Merge attempt — 2026-11-18

Attempt: `5677f06c-5fb9-4502-8808-2af28a6a1d49`. Applied rebase target: `0b8ae046ae8be815e8fdb85345c837b95f0be1b0`. Prior reviewed head: `55f8b0ebf03e7917c21393c88b448dba83b8bac3`. Rebased/tested top: `696e697f203ccd59923704385ac01343dd88f810`. Worktree clean. No fetch, rebase or repair by B.

`check merge-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-merge-range-diff-1795036399774-3979330.log`, read with `akrogon log`, shows all four patches unchanged across the automatic rebase (`git range-diff 513133c1e0e9aa8fab4de7d18913c5e4077a31ae..55f8b0ebf03e7917c21393c88b448dba83b8bac3 0b8ae046ae8be815e8fdb85345c837b95f0be1b0..696e697f203ccd59923704385ac01343dd88f810`).

### Initial red and retry judgment

Land verification run `611088a8-25e0-4682-97f8-c3ef391c5771`, command `akrogon verify --attempt 5677f06c-5fb9-4502-8808-2af28a6a1d49`, ran configured merge command `bun run framework:verify` on the rebased top and exited 1. Kept failing log, read with `akrogon log`: `implementation/check-verify-1795036309454-3565174.log`.

Failing nested commands, exactly as configured:

- `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/`: `startLocalEmDash resolves after listen on 127.0.0.1 and localhost` failed because `bunx astro dev --background --force --host 127.0.0.1 --port 36299` exited 1 before listening. The suite ended with its own summary: 140 pass, 1 fail.
- `bun test --isolate ./.claude/skills/write-satellite-content/test/ ./.claude/skills/_shared/libraries/ranked-window.test.ts ./.claude/skills/_shared/libraries/provider-ranking.test.ts ./.claude/skills/_shared/libraries/network-text/network-text.test.ts`: `content-forecast > content run baseline: the settled run reproduces base bytes` timed out after 5000ms (reported elapsed 444438.06ms). Its later unhandled error was `MISSING_INPUT: providers_path /var/tmp/akrogon-content-run-baseline-repo/seo/satellite-network/prep-test-2026-01/00-network/providers.json`. `content-forecast > forecast answers the real run per site (title, add, drop, sibling)` then failed with exit 1 and a missing `_content-manifest.yaml` under an incorrectly rooted temporary path. The suite ended with its own summary: 926 pass, 2 fail, 1 error.

No plausible leaf cause: no EmDash launcher, content-prep/forecast test, content fixture, runner or configuration changed. Content prep imports only unchanged `readPlanCitations` from site-draws, not the modified preview path. The baseline test uses a shared fixed-path fixture and blocking flock; its timeout and subsequent missing-input/path failures do not exercise snapshot reuse. All six snapshot-page-reuse named tests passed in the initial merge run. This warrants the lifecycle rule's one unchanged-head retry, not a test-expectation edit or unrelated repair.

Started retry `f94ec808-872b-45d1-9bab-08f8dbb89ea9` with the same `akrogon verify --attempt 5677f06c-5fb9-4502-8808-2af28a6a1d49` on the unchanged top. Result pending.

### Retry result and merge ending

Retry `f94ec808-872b-45d1-9bab-08f8dbb89ea9` completed red on the same target `0b8ae046ae8be815e8fdb85345c837b95f0be1b0` and head `696e697f203ccd59923704385ac01343dd88f810`. Exact top-level command remained `akrogon verify --attempt 5677f06c-5fb9-4502-8808-2af28a6a1d49`; failing configured command remained `bun run framework:verify`.

Receipt: `/home/ivan/.akrogon/verify-passes/f94ec808-872b-45d1-9bab-08f8dbb89ea9/record.yaml`, completed with `status` 1. Kept output, read with `akrogon log`:

`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-verify-1795037092678-3966833.log`

Repeated failures under the exact satellite-content command recorded above:

- `content-forecast > content run baseline: the settled run reproduces base bytes` timed out after 5000ms, with elapsed 203652.88ms, then reported the same `MISSING_INPUT: providers_path /var/tmp/akrogon-content-run-baseline-repo/seo/satellite-network/prep-test-2026-01/00-network/providers.json` from `prepare-briefs.test.ts:3165`.
- `content-forecast > forecast answers the real run per site (title, add, drop, sibling)` failed at `prepare-briefs.test.ts:3186`, exit 1, with a missing manifest under `/home/ivan/.akrogon/worktrees/framework/verify-f94ec808-872b-45d1-9bab-08f8dbb89ea9/var/tmp/akr-1000/6855/d57758b4/run-lmHMiL/prep-briefs-hbLxvH/seo/satellite-network/prep-test-2026-01/_content-manifest.yaml`. The suite ended by its own summary: 926 pass, 2 fail, 1 error.

Additional retry failures under exact nested command `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`:

- `private browser boundary > after a font check ends its private browser and runtime are gone; the version read cleans up the same way` failed at `chain-capture-private-browser.test.ts:399`: `private browser port observed while held`, received null.
- `private browser boundary > the private launch picks CDP_BROWSER_BINARY, then CHROME_PATH, then the pinned Chromium — never PATH — and chromeVersion is its --version` failed with `CHAIN_FONT_REFUSED site-2 http://127.0.0.1:33437/: browser navigation failed: goto: net::ERR_CONNECTION_REFUSED`. The suite ended by its own summary: 204 pass, 1 skip, 2 fail.

The EmDash startup test passed on retry. That initial unit was inconsistent, but the overall verify remained red. The leaf's named snapshot-page-reuse tests passed again. Neither run was killed or stopped by B. No plausible leaf cause for the remaining failures was found, and B made no unrelated repair or test-expectation correction.

Ran the required known-red command on the unchanged head:

```sh
akrogon verify --attempt 5677f06c-5fb9-4502-8808-2af28a6a1d49 --known-red
```

Exit 1: `verify known-red 696e697f203ccd59923704385ac01343dd88f810: fail`.

The base already has a whole-green merge row in `issues/verify-runs.jsonl`: run `5918e9b3-46f4-468c-b7f9-f4a58be6a4cb`, SHA `0b8ae046ae8be815e8fdb85345c837b95f0be1b0`, tree `b6b4e87fc67e00ec4d9bdb43a712d75e3eccb2a9`, setup 0, `bun run framework:verify` exit 0, ended `2026-11-18T20:58:24.397Z`. Its log was read with `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/headed-launch-first/headed-launch-first/implementation/check-verify-1795035503426-3187536.log`. Known-red therefore skipped a new base pass. A green base cannot cover a red head, so no causal-fit agreement or base-red filing applies. The repeated red must block merge despite the absence of an identified leaf cause.

Hand back to A under the red-merge ending. Start reproduction through `akrogon run-check` with the narrow failing test files, not the full merge suite:

```sh
bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'content-forecast'
bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts -t 'private browser boundary'
```

The logged configured commands above retain the original full scope if narrower runs do not reproduce the failures. A must record the rejected base/head, failing evidence and any repair or proof-command correction under the applicable rule. B has not run `merged --check`, pushed or changed code. No operator action or new grant is required. Worktree remains clean at the rejected head.

## check.review after red merge — 2026-11-18

Verdict: **fix** for F2 below. F1 remains resolved. No new product defect or test change was found.

Rejected base: `0b8ae046ae8be815e8fdb85345c837b95f0be1b0`. Rejected and current head: `696e697f203ccd59923704385ac01343dd88f810`. The check.fix pass made no commit or code change and reports no branch refresh. There is no repair diff or new Test-Change trailer to inspect. Prior patch and trailer judgments remain applicable. No documented product behavior changed.

### Evidence read

- `check repro-content-forecast2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-repro-content-forecast2-1795037617040-467005.log` — 4 pass, 58 filtered, 0 fail, 88 assertions; baseline elapsed 184713.98ms.
- `check repro-private-browser: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-repro-private-browser-1795037712200-565999.log` — 5 pass, 1 filtered, 0 fail, 63 assertions; includes both previously failing browser tests and runtime removal output.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-cheap-1795037741893-615271.log` — completed configured leaf verification. Receipt `/home/ivan/.akrogon/verify-passes/8d26c05d-e90a-4b46-8fc1-0c34fafcdbdc/record.yaml` has scope `leaf`, the current head and rejected base, only `bun run framework:verify:cheap`, and status 0. It is not a merge receipt.

All three logs were read with `akrogon log`. Also read the abandoned content-forecast capture pair and its nonblank `cleared-f89c7b1f-b305-4a14-afaf-daef897a75d9.md`: that attempt was killed by an outer timeout and supplies no test verdict. The completed replacement run is the evidence considered above.

### F2: The red-merge resolution omits the commands needed to assess its evidence

Location: `implementation/report.md:54`–61, Red-merge resolution.

The report lists successful check labels and log filenames, but neither the rejected command and failing output nor the exact narrow rerun commands and arguments. The logs contain Bun banners and test verdicts, not invocation arguments. In particular, the content baseline passes after about 185 seconds while the report describes the rejected run's 5-second timeout. Without the actual invocation, including any `--timeout`, shell timeout, filter or wrapper argument, the review cannot establish what changed between the failing and passing proof conditions or assess whether a proof-command correction needs its equivalence record.

The report also calls `akrogon verify` on this head green without naming its leaf/cheap scope. The new receipt proves cheap verification only; the full merge receipts on this unchanged head remain red and the known-red result above is fail. Narrow green tests support the statement that those selected runs passed. They do not establish a green merge result or prove parallel load was the cause.

This is a material verification-record gap under check-issue's explicit red-merge re-check rule, which requires the implementation report to carry the recorded failing command/output, rejected base/head, and rerun command/arguments/base/head/green result, and treats missing evidence as a Fix. The concrete source is this pass's resolution of the rejected merge runs `611088a8-25e0-4682-97f8-c3ef391c5771` and `f94ec808-872b-45d1-9bab-08f8dbb89ea9`; the consequence today is that its claimed resolution cannot be checked for scope or runner changes from the report and cited proof logs.

Required correction: add the exact rejected and rerun invocations and arguments, base/head references, short failing-output excerpts and kept log references to `implementation/report.md`. State that the new receipt is leaf/cheap green and that full merge verification must run in the next merge turn. If timeout or other proof semantics changed, record the old/new command, reason and applicable equivalence evidence. Otherwise explicitly record unchanged command semantics and treat the narrower green observations as inconsistent prior failures, with parallel-load causation left as an inference. No product repair or new full-suite run is requested by this finding.

No other Fix, Nit, operator action, paid/model/live activity or reusable Nit held by B was introduced. B changed no code and ran no additional tests because the code and saved proof inputs are unchanged. F2 requires A's verification record/proof-command accounting under the existing runner, not new proof machinery.

## check.repair after F2 — 2026-11-18

Read the latest re-check finding, current brief, design, plan, implementation report and skill references. F2 is the only open Fix at head `696e697f203ccd59923704385ac01343dd88f810`; F1 remains resolved. The report still omits the actual narrow rerun commands and timeout arguments and does not distinguish its new leaf/cheap receipt from merge verification.

### Handed to A

- **F2 — missing red-merge verification recording / proof-command accounting:** A must record the exact rejected and rerun commands, arguments and timeouts, rejected and rerun base/head, brief failing-output excerpts, kept log references and green narrow results in `implementation/report.md`. Existing tools are `akrogon run-check`, the existing `bun test` cases and their already-kept logs. Record any command-semantic correction under plan.synthesis's proof-command rule, or explicitly state unchanged semantics. Label the new receipt leaf/cheap green and reserve full merge verification for the next merge turn. This meets the missing-recording/proof-command handoff exception: B cannot reconstruct unrecorded invocation arguments from Bun verdict logs or attest to A's actual invocation. No new case, machinery, product change or full-suite rerun is requested.

No other Fix is available for B to repair. Worktree remains clean at the same head; no code, test, plan or design changed and no commit was made. No test or verification rerun was needed for this handoff. No operator action, grant use or reusable Nit held by B remains. Move to `check.fix` for A's evidence correction.

## check.review of F2 evidence correction — 2026-11-18

Verdict: **fix**. F1 stays resolved. F2 is partly corrected but remains open for its timeout-semantics accounting. No new Fix is added.

Reviewed base: `0b8ae046ae8be815e8fdb85345c837b95f0be1b0`. Current and rejected head: `696e697f203ccd59923704385ac01343dd88f810`. No code/test changes, commits or refresh occurred. The repair is solely the expanded Red-merge resolution section of `implementation/report.md`; there is no new diff, Test-Change trailer or documented product behavior to review.

The report now records rejected commands, failing output, base/head, exact narrow commands and their green results, and correctly labels receipt `8d26c05d-e90a-4b46-8fc1-0c34fafcdbdc` leaf/cheap green with full merge verification still owed. Those parts of F2 are resolved. Read the same kept narrow-result logs again; they still show 4 content-forecast tests and 5 private-browser tests passing.

### F2 remaining: the added timeout changes the deadline that failed

The report now reveals `--timeout=300000` on both narrow reruns but calls command semantics unchanged. It says this raises an outer cap distinct from the content-forecast suite's internal 5000ms deadline. That explanation contradicts the installed runner and test source.

`check b-timeout-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-b-timeout-contract-1795038056901-731654.log`, read back with `akrogon log`, records `bun test --help`:

> --timeout=<val> Set the per-test timeout in milliseconds, default is 5000.

The baseline test at `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts:3129` ends at `:3182` without a timeout override. The file declares no separate 5000ms deadline or `setDefaultTimeout`. Thus the narrow command replaces the default 5000ms per-test budget with 300000ms. It changes the very deadline the rejected runner reported, rather than preserving an independent internal deadline. A test passing at 184713.98ms under that replacement is not evidence of unchanged timeout behavior.

Concrete source and consequence remain F2's red-merge resolution: `bun run framework:verify` timed this test out, while A's exact rerun command now disclosed a raised timeout. Treating those as identical proof conditions prevents judging whether the new command is an acceptable correction. This is the material proof-command evidence gap already identified by F2, not an objection to an increased timeout in itself and not a new product defect.

Required result: correct the claim of unchanged timeout semantics. If relying on the 300000ms command, record it as a proof-command correction with the actual old/new per-test deadlines, reason, retained relevant tests/cases and evidence that a deliberate break still fails under the corrected command, per plan.synthesis's equivalence rule. Alternatively supply a green narrow run with unchanged deadline semantics. Preserve the accurate leaf/cheap-versus-merge distinction. No full merge suite or unrelated runner refactor is requested in this review.

No new operator action, Nit, grant use, paid/model/live activity or code change. B ran only the installed Bun help command to verify the disputed contract. The configured checks and earlier leaf-criterion evidence are unchanged; the full merge receipt remains for the next merge turn after this finding is resolved.

## check.repair of F2 timeout accounting — 2026-11-18

Read the latest re-check, brief, design, plan, report and skill references. F2's timeout accounting is the only open Fix at unchanged head `696e697f203ccd59923704385ac01343dd88f810`. F1 and F2's missing invocation/scope details remain resolved.

### Handed to A

- **F2 — proof-command correction exception:** the report's rerun added `--timeout=300000`, replacing Bun's default 5000ms per-test deadline. A must correct the claim that a separate internal 5000ms deadline stayed in force. Either record the actual old/new deadline correction, reason and equivalence evidence (retained relevant cases and a deliberate break that still fails under the corrected command), or supply a green narrow run with unchanged deadline semantics. Existing `bun test` and `akrogon run-check` suffice. Preserve the recorded rejected/rerun base and head, exact commands and logs, and leaf/cheap-versus-merge distinction. No new full merge run, product change or proof machinery is requested. This is check.repair's explicit needed-proof-command-correction exception and stays with A.

There is no other Fix for B to repair. No code, test, plan or design changed, no commit was made, and no tests or configured checks were rerun. Worktree remains clean. No operator action, grant use or reusable Nit held by B remains. Move to `check.fix` for A's correction.

## check.review of completed F2 correction — 2026-11-18

Verdict: **ready** for the next merge turn. F1 and F2 are resolved. No new Fix, Nit or operator action.

Reviewed base: `0b8ae046ae8be815e8fdb85345c837b95f0be1b0`. Reviewed head remains `696e697f203ccd59923704385ac01343dd88f810`. This pass changes only the evidence in the report and the dated plan implementation note. No code, test, committed fixture, runner configuration, commit or refresh changed; no repair range-diff or new Test-Change trailer is required. The worktree is clean, including the temporarily corrupted baseline fixture.

### F2 resolution

The report now explicitly corrects the false separate-deadline claim and records default 5000ms versus corrected 300000ms as a proof-command correction, with exact commands, rejected/rerun base and head, reason, retained relevant cases, and diagnostic-only scope. The correction concerns reproduction of the rejected merge, not a change to this leaf's criterion commands or the configured merge command.

Accepted its equivalence evidence under the plan.synthesis rule. The saved corrected content-forecast command already ran all four relevant cases green. A deliberate corruption of the expected baseline still reaches the byte-equality assertion and fails under the corrected deadline, establishing that the extra time does not suppress the functional check. Its tracked input was restored and is byte-identical to HEAD, so no new input revision invalidates the earlier unbroken green result.

New kept logs read in full with `akrogon log`:

- `check repro-cf-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-repro-cf-break-1795038249167-915941.log` — the baseline test fails at `prepare-briefs.test.ts:3180` with `name-topics.json differs from base`, after 29228.91ms. This is the intended byte-equality failure, not a timeout.
- `check repro-pb-default: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-repro-pb-default-1795038281840-930291.log` — 3 pass, 2 fail; the same missing-port and refused-navigation cases as the rejected merge, at the default deadline.
- `check repro-pb-default2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/snapshot-page-reuse/snapshot-page-reuse/implementation/check-repro-pb-default2-1795038379107-945234.log` — the immediate unchanged-command/head retry passes all 5 cases, 63 assertions, and reports private runtime removals. Record this narrow browser check as **inconsistent**, with the preceding red and this green. No known-red cover or base-red filing is claimed for that green retry.

The earlier accepted corrected content green is `check-repro-content-forecast2-1795037617040-467005.log` (4 pass, 88 assertions). Receipt `8d26c05d-e90a-4b46-8fc1-0c34fafcdbdc` still proves only configured leaf/cheap verification, status 0, on the reviewed head. The report retains the failed full merge receipts and known-red failure and explicitly reserves full merge verification for the next merge turn. This review does not clear those old merge receipts or assert a green merge result.

No documented product behavior changed. Original criterion evidence and trailer judgments remain applicable to unchanged code; the previously accepted automatic-rebase range-diff remains the patch-equivalence evidence. B ran no extra tests: current saved evidence suffices. No paid/live/model launches, operator actions or reusable Nits held by B remain. Request `merge` with verdict `ready`.
