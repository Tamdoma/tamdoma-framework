# Review B: draft-handoff-identity

Date: 2026-10-28. Phase: check.review. Verdict: **fix**.

Base: `a61f027e07314309da5a2f4254ea571cad140dcc`.
Reviewed head: `805832c2ba056a36a967b8854d672547064b6e75`.

## Findings

### F1 — Workspace reconciliation runs before overlays can replace the result

Fix. Location: `.claude/hooks/infrastructure/handoff-resolver.ts:754-759`, followed by `resolveOverlayEntry` and `applyRemainingOverlayInputs` (line 1079).

Real source: the documented resolver CLI accepts `--workspace` together with `--overlay`, and `orchestrator/input-resolution.md` Step 2 directs the orchestrator to pass supplied inputs through that overlay. The real `dev-build-astro/prep/forms-provision` contract declares `workspace` as the active workspace anchoring its output lane. An overlay carrying another workspace therefore reaches a live input boundary, rather than a fabricated manifest or placeholder list.

Reproduction: draft the real `website/national-brand-website` phase `development-page-assembly-prep` with `--workspace website`, existing inputs `{ "project_name": "klobuk", "output_path": "website/klobuk" }`, and overlay inputs `{ "workspace": "seo" }`. The CLI exits 0 with `status: RESOLVED` and `inputs.workspace: seo`. Its analytics path still starts `/.spec/workspaces/website/`. Dispatch validation returns `valid: true`, while `collectObligations` targets `/.spec/workspaces/seo/context/development/klobuk/unit-specs/form-keys.yaml`.

Consequence today: a supported draft invocation silently produces conflicting workspace identities and directs the forms output and completion check into the wrong workspace. An overlay with an empty workspace also replaces the supplied value, reports RESOLVED, and recreates the unresolved `[workspace]` dispatch failure. This violates brief criterion 4 and the producer's supplied-workspace guarantee. The new agreement check sees only phase/existing inputs before the overlay is applied.

Required repair: ensure later input resolution cannot replace the supplied workspace with a conflicting or empty value, retaining the existing-handoff conflict refusal. Add boundary coverage using the real phase for the overlay cases.

Evidence, read back with `akrogon log`: `check review-b-workspace-overlay: 0 implementation/check-review-b-workspace-overlay-1793228031205-1869736.log`. This diagnostic exercised the real CLI, blueprint, receiving validator and completion collector in an owned temporary project, compared agreeing, differing and empty overlay values, and cleaned the project in `finally`. The zero exit means the diagnostic completed, not that these outcomes satisfy the criterion.

## Verification and scope

- V1: Read the brief, design, plan, implementation report, whole three-file diff, handoff-drafting behavior page, input-resolution contract, affected area/index pointers, project-binding flow, forms manifest, validator and completion substitution. No AREA.md changed and no lesson file changed.
- V2: The report's planned command was run after the final test changes: `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts`. Read back `implementation/check-impl-criteria-proof-1793227862922-1716868.log`: 118 pass, 0 fail on the committed head. No planned runner, helper, fixture or configuration was skipped, filtered or disabled by this diff. No proof-command correction was recorded or needed.
- V3: Read back `implementation/check-cheap-1793227885660-1717480.log`, matching the implementation report's green `akrogon verify` result on the reviewed head. Reused that completed configured check rather than rerunning an unchanged suite.
- V4: Read back the base-red log `implementation/check-plan-t1-t2-t4-t5-red-1793227628268-1586917.log` and both deliberate-break logs `implementation/check-plan-t2b-cleanup-violation-1793227717423-1653176.log` and `implementation/check-plan-t5-preserve-violation2-1793227741949-1662161.log`. They substantiate the reported identity failures and cleanup/preservation conditions. Criteria 1, 2, 3 and 5 have current passing coverage. Criterion 4's nominal case passes, but its supplied-workspace guarantee fails through F1.

## Test-Change audit

The sole trailer in `a61f027e07314309da5a2f4254ea571cad140dcc..HEAD`, on commit `805832c2ba056a36a967b8854d672547064b6e75`, is:

```text
Test-Change: .claude/hooks/tests/handoff-resolver.test.ts new draft-handoff-identity describe covers brief criteria 1-5 (resolver identity sources, unresolved-placeholder reporting, workspace binding)
```

The file matches `src/test-files.ts` in the installed akrogon repository. The cited brief supports the added tests. Existing assertions and cases were preserved. The two removed lines are import declarations replaced with expanded imports, not expectation changes. The new cases exercise the actual draft/validator/completion boundaries without copying placeholder-key lists.

## Disposition

No Nits or operator actions. No code changes or commits made during review. Request `check.repair` for F1.

## 2026-10-28 check.repair

Repaired F1. Both initial reviews cover `805832c2ba056a36a967b8854d672547064b6e75`; A had no Fixes. Repaired head: `66210ad43a89bd3f6bbff8ddf89dbf8effc5361b`.

The initial check ran before the two later input writers, `resolveOverlayEntry` and `applyRemainingOverlayInputs`. Searching workspace reads/writes and tracing both callers confirmed that neither writer rechecked the supplied identity. A shared `assertWorkspaceBindingAgrees` now serves the existing check and checks the completed inputs after required-input and remaining-overlay resolution. Conflicting and empty replacements fail before the draft is returned. The initial existing-input refusal remains in place.

- R1: Test commit `71a859e20b04439c89b410f0758b548c45606f10` adds one reproduction test against the real blueprint phase for differing and empty workspace overlays. Its `Test-Change` trailer cites F1's documented CLI/overlay source and the real forms-provision input contract. No previous test or expectation changed.
- R2: Fix commit `66210ad43a89bd3f6bbff8ddf89dbf8effc5361b` implements the shared agreement check and its final call. No checker, blueprint, substitution consumer or documentation changed. The existing documented supplied-workspace guarantee now survives input resolution.
- R3: Added one implementation note to `plan.md`, citing brief criterion 4 and design Q1. No locked decision or proof command changed.

### Repair evidence

Each cited log was read back with `akrogon log`.

```text
check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/draft-handoff-identity/implementation/check-repair-b-f1-red-1793228256086-2034414.log
check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/draft-handoff-identity/implementation/check-repair-b-f1-green-1793228275338-2036236.log
check repair-b-criteria-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/draft-handoff-identity/implementation/check-repair-b-criteria-proof-1793228304152-2037811.log
```

Before the fix, the new test failed because the draft returned RESOLVED with `inputs.workspace: seo` (118 pass, 1 fail). After the fix, the same file-level command passed both overlay cases (119 pass, 0 fail).

The final criterion run used the planned `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts`, preceded by the configured locked setup, on committed head `17fa94a0964535d8dab6c89acd1ac39b39bb9cab`. All 119 tests passed. This reruns criteria 1-5 because their resolver input changed, including A's unchanged T4 validator/completion proof and T5 conflict/preservation proof. The repair is therefore accepted by planned proofs B did not write.

`akrogon verify` exited 0 and printed `verify leaf 17fa94a0964535d8dab6c89acd1ac39b39bb9cab: green`. Its current configured-check log is `implementation/check-cheap-1793228321989-2038433.log`, read back including the repaired head and successful hooks typecheck. No merge checks were run. Final worktree status is clean and the repair diff passes `git diff --check`.

The first merge transition was refused because the frozen-file guard also requires a `Test-Change` citation for the modified resolver source. Added that citation to the fix commit, amending `17fa94a09` to `66210ad43`. No file content changed, confirmed by `git diff --exit-code 17fa94a0964535d8dab6c89acd1ac39b39bb9cab HEAD`. Running `akrogon verify` on the amended head exited 0 and reused receipt `db16c323-8eed-4352-9a6b-146508feca2b` for unchanged tree `3eb98baf0d03027b8f6a8774b674bf92a1a7644d`. The prior criterion proofs remain current because neither the tests nor their inputs changed. The added source trailer cites F1's real page-assembly-prep CLI/overlay invocation and forms-provision consequence.

No Fixes remain, no operator actions are open, and nothing is handed to A. No reusable Nits are held by B. Ready for merge.

## 2026-10-29 merge: red attempt handed to A

Attempt: `90accf24-cd08-4d7c-9880-b88b9d949c1d`. Wake: `red`. Rejected verify run: `52c72d93-5ce8-46b5-b72c-b52ce3c13a9b`.

Rebase target/base: `97157ecc4c3e17a52fdd63bed96601767fa6e06b` (`origin/main`). Rejected tested head/top: `99c537db5c2690153b24bd9c3645652431d5c112`. Prior reviewed base/head: `a61f027e07314309da5a2f4254ea571cad140dcc` / `66210ad43a89bd3f6bbff8ddf89dbf8effc5361b`. HEAD matches the handed-off top and the worktree is clean. The independently computed range-diff maps all five leaf commits unchanged onto the target. No fetch, rebase, repair or commit was performed in this merge pass.

The command's completed merge verification ran exactly:

```text
bun run framework:verify
```

Receipt: merge scope, exit 1, start `2026-10-28T23:11:54.896Z`, end `2026-10-28T23:15:53.845Z`. Read the receipt and its log through `akrogon log`:

```text
/home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/draft-handoff-identity/implementation/check-verify-1793229353061-2763844.log
```

### M1 — Workspace input is absent from resolver provenance

The existing `phase-capture captureStage > resolved research draft writes the handoff, launches, and every required input is draft- or operator-sourced` test fails at `.claude/hooks/tests/phase-capture.test.ts:184`:

```text
error: required input workspace has no draft/operator provenance
Expected: true
Received: false
```

Real source trace: `.claude/workflow/scripts/lib/phase-capture.ts:273-287` invokes the actual resolver CLI with `--workspace target.workspace` for the landing-pages research capture. This leaf's `createDraftHandoff` newly inserts that workspace into inputs; when it is not a receiving-manifest required key, no corresponding `resolved_fields` entry is added. The recorded operator input set supplies no workspace. The existing capture test checks every emitted input and exposes this new mismatch. This is a direct causal connection to the leaf, not a mechanical generator/lint/version failure. A must repair the source/provenance contract or justify any correction to the existing expectation under the real-source rule. B makes no expectation correction at merge.

The failing nested command was:

```text
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests
```

It completed with 4649 pass / 1 fail. Narrow reproduction for A, through `akrogon run-check` after the configured locked setup:

```text
bun test --isolate ./.claude/hooks/tests/phase-capture.test.ts
```

### M2 — Browser capture response missing

`capture waits for the current document load after a previous document loads during goto` fails at `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10259`: expected response SHA-256 `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received `undefined`. The deployment suite completed with 574 pass / 1 fail. Its exact command was:

```text
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range-live-harness.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts
```

No plausible cause from the leaf's three-file diff was found for M2. It is not classified as inconsistent or known-red because no retry/base comparison was performed. A can reproduce its narrow case with:

```text
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'capture waits for the current document load after a previous document loads during goto'
```

### Merge disposition

The configured verify command has a direct leaf-related failure in M1, so it does not qualify for the no-cause retry/known-red path. Preserve both failing outcomes for A. No base-red issue was filed, and no second full-suite run was used to replace this completed rejection. Request `check.fix` under the current attempt. No push or merge gate was attempted.

## 2026-10-29 recheck after check.fix

Verdict: **ready**. Review base: `97157ecc4c3e17a52fdd63bed96601767fa6e06b`. Prior reviewed/rejected head: `99c537db5c2690153b24bd9c3645652431d5c112`. Current reviewed head: `db42b3e2565c3718fd7b213f643954f3f26c68ee`.

Scope is only `99c537db5c..db42b3e256`: the two repair commits, adding one assertion and recording workspace provenance in the resolver/types. A did not refresh the branch during check.fix. Main's commits and previously reviewed implementation are outside this recheck.

- C1: M1 is resolved. The real phase-capture CLI supplies `--workspace`; the resolver now emits a corresponding `cli_arg` resolved field, even when the receiving manifest does not require workspace. The original phase-capture test passes unchanged. The new test assertion accurately cites this real consumer failure. No old expectation was corrected or removed.
- C2: F1 remains resolved. Workspace agreement still runs after input resolution, and both differing and empty overlay cases pass. Project-source, unresolved-placeholder, dispatch-validator and completion proofs also pass on the final head.
- C3: M2 is inconsistent. Read back both the rejected merge output and `implementation/check-fix-m2-retry-1793229611965-3159464.log`: the same named browser case passes on narrow retry (1 pass, 2 assertions). No browser code or expectation was changed, no base-red claim is made and no issue is filed from that retry.

### Current proof and receipts

A's `check-fix-m1-green-1793229607839-3157822.log` passed before the final T4 assertion was added. The earlier file with the same label, `check-fix-m1-green-1793229589124-3151941.log`, is actually red on F1. Neither is accepted as final proof for the added assertion. Read both, the M1 original red, the added-assertion red, and the M2 retry using `akrogon log`.

B filled the missing current evidence by running the exact planned resolver-file command and the rejected phase-capture boundary command, after the configured locked setup:

```text
bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts
bun test --isolate ./.claude/hooks/tests/phase-capture.test.ts
check recheck-b-current-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/draft-handoff-identity/implementation/check-recheck-b-current-proof-1793229728368-3199739.log
```

Read-back result: 119 resolver tests / 544 assertions and 4 phase-capture tests / 19 assertions pass on the final head. No test, helper, fixture, dependency or runner changed after this run. No planned case was filtered or disabled, and no proof command was corrected. Added a factual B verification record to `implementation/report.md` carrying the rejected command/output/base/head and the final command arguments/base/head/results.

Read back configured check log `implementation/check-cheap-1793229643738-3163732.log`: green, including hooks typecheck. Receipt `c1bebb9c-760b-48a9-baa4-26ed9cf7b39d` tested `0c7905305034e3e08f9597f5055af3a00026170c`; B independently confirmed the final amended head has the identical tree `8362379f4bfabd94e8b03b6cebb1de94c75cc553` and no file-content difference. This satisfies configured leaf checks and does not claim a new full merge-suite result.

### Trailer and contract audit

All `Test-Change` trailers over `97157ecc4c..db42b3e256` are listed below. The first three preserve the previously reviewed brief/F1 sources. The final two cite M1's actual phase-capture consumer and supplied CLI workspace. The resolver test file matches the installed `src/test-files.ts` rule; the resolver-source trailers also satisfy the frozen-file guard.

```text
Test-Change: .claude/hooks/tests/handoff-resolver.test.ts new draft-handoff-identity describe covers brief criteria 1-5 (resolver identity sources, unresolved-placeholder reporting, workspace binding)
Test-Change: .claude/hooks/tests/handoff-resolver.test.ts F1 documented resolver --workspace/--overlay invocation and forms-provision workspace input can redirect completion to another workspace; reproduce conflicting and empty overlays
Test-Change: .claude/hooks/infrastructure/handoff-resolver.ts F1 real page-assembly-prep --workspace/--overlay invocation could redirect forms-provision completion; enforce the supplied workspace after input resolution
Test-Change: .claude/hooks/tests/handoff-resolver.test.ts M1 merge rejection: phase-capture captureStage provenance check fails on workspace input with no draft/operator source
Test-Change: .claude/hooks/infrastructure/handoff-resolver.ts M1 merge rejection: supplied --workspace lands in inputs before resolution with no resolved_fields provenance entry
```

Opened the handoff-drafting behavior page. No documented behavior changed in the repair. No AREA.md or lesson file changed. No new defect, remaining Fix, operator action or reusable Nit is held by B. Source worktree is clean and the repair diff passes `git diff --check`. No code changes or commits were made in this recheck. Request merge.

## 2026-10-29 merge: second red attempt

Attempt: `2d399dbc-7e90-44a9-af7f-ef85a7603296`. Wake: `red`. Rejected run: `ad854c0c-7902-4f3d-9dbb-57d65364b0d9`.

Rebase target/base: `23b07e52c4b941c41d7d2b60daaef98ebdbf305d`. Rejected tested head/top: `b8bcda902aca91b5148f00421a0d56d5f132ea8d`. Prior reviewed base/head: `97157ecc4c3e17a52fdd63bed96601767fa6e06b` / `db42b3e2565c3718fd7b213f643954f3f26c68ee`.

HEAD matches the applied top; the source worktree is clean. B independently ran the range-diff between these ranges: all seven leaf commits are unchanged by rebase. No fetch, rebase, repair or commit was made in this pass.

The completed configured merge command was exactly `bun run framework:verify`, exit 1, start `2026-10-28T23:52:14.028Z`, end `2026-10-28T23:56:16.217Z`. Read its receipt and the failing sections via `akrogon log`:

```text
/home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/draft-handoff-identity/implementation/check-verify-1793231775268-313577.log
```

### M3 — Required-key census counts an optional CLI-resolved workspace

Four `receiving-contract-draft.test.ts:284` cases fail for `deployment-prep`: `landing-pages/advertising-landing-page`, `website/ecommerce-website`, `website/local-business-website`, and `website/national-brand-website`. In each case:

```text
Expected: ["deploy_action"]
Received: ["deploy_action", "workspace"]
```

Real source and cause: the census iterates shipped blueprint phases and calls `runDraft` with their workspace. This leaf's M1 repair adds `workspace` to `resolved_fields` with source `cli_arg`. `draftedRequiredKeys` at lines 141-147 includes every reported key declared anywhere in the receiving manifest, while `admissionRequiredKeys` at lines 158-170 selects required keys and active variants only. An optional declared workspace therefore becomes a purported required key on the draft side. The new provenance explains the failure directly. This is an expectation/helper correction rather than a mechanical generator, lint or version repair. B cannot correct an existing test expectation at merge; A must reconcile this census with the actual required-input contract while retaining its admission-parity coverage.

The failing nested command was:

```text
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests
```

It completed with 4659 pass / 4 fail across 308 files. Narrow reproduction for A on the rejected head, through run-check after the configured locked setup:

```text
bun test --isolate ./.claude/hooks/tests/receiving-contract-draft.test.ts
```

### M2 — Browser response failure recurred

The same `capture waits for the current document load after a previous document loads during goto` case fails at `deploy-core.test.ts:10259`: expected SHA-256 `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received `undefined`. The deployment suite completed with 574 pass / 1 fail. Its exact command remains:

```text
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range-live-harness.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts
```

The previous narrow retry was green, but this new completed merge run is red. No leaf cause is apparent in the four-file diff, and no new retry or base comparison has established a disposition for this run. Preserve it for A alongside M3. The narrow case is:

```text
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'capture waits for the current document load after a previous document loads during goto'
```

### Disposition

The configured verify command has a direct leaf-related cause in M3, so the no-cause retry/known-red path does not apply to this rejection. No base-red issue was filed. No full-suite retry, test correction, merge gate or push was attempted. Request `check.fix` under attempt `2d399dbc-7e90-44a9-af7f-ef85a7603296`, with M3's required expectation judgment owned by A and the new M2 failure preserved.

## 2026-10-29 recheck after check.fix round 2

Verdict: **ready**. Base: `23b07e52c4b941c41d7d2b60daaef98ebdbf305d`. Prior reviewed/rejected head: `b8bcda902aca91b5148f00421a0d56d5f132ea8d`. Reviewed repair head: `febc0867c37dae64d41d474d19413a9f4982ab97`.

Reviewed only the repair diff between these heads. A amended the prior top without refreshing its base. The complete diff changes one resolver condition and its comment: CLI provenance is emitted only when the receiving manifest has no workspace declaration. No tests, expectations, fixtures, helpers, configuration, docs or dependencies changed. The abandoned helper experiment is absent from the final diff.

M3 is resolved. Manifest-declared workspace keys remain owned by the existing manifest resolution pass, so an inactive variant's workspace no longer appears in the required census. The real deployment-prep census cases all pass unchanged. M1 also remains resolved for the research capture whose manifest does not declare workspace, and F1's final workspace-agreement check remains intact. No new defect is found in the repair.

Read A's rejected-head reproduction `implementation/check-fix-m3-red-1793231956129-649686.log`: the same four blueprint cases fail (239 pass / 4 fail). Read `implementation/check-fix-m3-green2-1793232048703-720119.log`: 366 pass after the final change. No test or helper changed after that proof. No proof-command correction, expectation correction, test exclusion or runner weakening occurred.

B also ran current proofs after locked setup, preserving the exact planned resolver-file command:

```text
bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts
bun test --isolate ./.claude/hooks/tests/receiving-contract-draft.test.ts ./.claude/hooks/tests/phase-capture.test.ts
check review3-b-current-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/draft-handoff-identity/implementation/check-review3-b-current-proof-1793232199590-844413.log
```

Read back result: 119 resolver tests / 544 assertions plus 247 census/capture tests / 322 assertions pass on `febc0867c37dae64d41d474d19413a9f4982ab97`. The unchanged planned tests still prove criteria 1-5. Added the rejected command/output/base/head and current commands/arguments/base/head/results to `implementation/report.md` as B's verification record.

Configured-check receipt `4ee5111f-a1e4-4a6c-b87e-70d80bdab43b` is green on this exact head and tree `6cc5b4d83575007194ee87249cc560d56f95e5af`. Read its log `implementation/check-cheap-1793232094222-735664.log`, including successful hooks typecheck. No full merge-suite run is claimed here.

M2 remains inconsistent: read `implementation/check-fix-m2-retry2-1793231977942-659126.log`, where the same browser case passes again (1 test, 2 assertions), alongside the new rejected merge log. No browser change or expectation correction was made and no base-red claim is supported. The next merge run must still pass integration verification.

Audited all five `Test-Change` trailers over `23b07e52c4..febc0867c3` against their brief/F1/M1/M3 sources and the installed test-file rule. Four are unchanged from the prior complete listing. The resolver-source trailer now reads:

```text
Test-Change: .claude/hooks/infrastructure/handoff-resolver.ts M1 merge rejection: supplied --workspace lands in inputs before resolution with no resolved_fields provenance entry; M3: cli_arg emission gated to manifests that do not declare workspace
```

The source and reason match the observed shipped-blueprint failures and final diff. Opened the handoff-drafting behavior page; no documented behavior changed. No AREA.md or lesson file changed. No remaining Fix, operator action or reusable Nit is held by B. Source worktree is clean, `git diff --check` passes, and B made no code changes or commits. Request merge.

## 2026-10-29 merge: M2 red after full retry and base comparison

Attempt: `22f08911-5970-4a90-872a-68a95d4c2e88`. Base/rebase target: `1b33953b6c43d71a01834760fe318a9506d3d5ff`. Rejected tested head/top: `2eda27df0752e1cbe1d0a9aee72d0cedfb413093`.

The source worktree is clean and HEAD matches the handed-off top. B computed `git range-diff 23b07e52c4b941c41d7d2b60daaef98ebdbf305d..febc0867c37dae64d41d474d19413a9f4982ab97 1b33953b6c43d71a01834760fe318a9506d3d5ff..2eda27df0752e1cbe1d0a9aee72d0cedfb413093`: all seven leaf commits are unchanged. No fetch, rebase, repair or commit was performed. The completion owner's six leaf briefs were gathered, but no merge or broadcast was performed.

### Completed verification evidence

The configured command in all compared runs is exactly `bun run framework:verify`. The only failing test on the head is M2, `capture waits for the current document load after a previous document loads during goto`, at `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10259`:

```text
Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53"
Received: undefined
```

- E1: Original head run `3cd27fad-9255-44fc-9214-5c835c785832` exited 1. Read its log: `implementation/check-verify-1793233500543-1384471.log`. The deployment suite completed with 574 pass / 1 fail; there were no leaf-related test failures.
- E2: Because no plausible cause in the leaf's four-file diff was found, B ran the required unchanged-head retry, `akrogon verify --attempt 22f08911-5970-4a90-872a-68a95d4c2e88`. Run `c4989dbd-feff-482a-98f8-b230ff9aa890` exited 1 on the identical head/tree `23701114e06b5ccacb49b0ffa1ad9775b3fd0130`. Read its log: `implementation/check-verify-1793233761076-1559658.log`. M2 failed again (574 pass / 1 fail in deployment); all 4678 hook tests passed.
- E3: B then ran `akrogon verify --attempt 22f08911-5970-4a90-872a-68a95d4c2e88 --known-red`. It exited 1 and printed `verify known-red 2eda27df0752e1cbe1d0a9aee72d0cedfb413093: fail`. Comparison run `236f12f1-8700-4867-8aa7-d67c5b619e0e` reused a completed green run `69cccd22-0e81-4c8f-bc43-5140984249f0` of the same configured command on exact base `1b33953b6c43d71a01834760fe318a9506d3d5ff`, tree `11a35de00ac54149fe8513462c80fd7b021e3f33`. Read the reused base log with `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/forms-empty-map/implementation/check-verify-1793233228329-1209914.log`. The exact M2 test name appears as `(pass)`, so the base run exercised the real case and provides no matching base failure.

Judgment: the retry remains red and the base comparison does not support known-red acceptance. The failure is not dismissed merely because earlier isolated-case retries passed. No base-red issue was filed, because this pass has no evidence that the compared base fails. No source-level cause is established for M2.

### Handoff to A

The exact failing deployment command remains the eleven-file `bun test --isolate --timeout=30000 ...` invocation recorded in the preceding M2 sections, exposed by `bun run test:cf-workers-deploy`. The previous single-case retries were green while full integration runs were red. A should preserve the failing scope when seeking a reproduction rather than treating another isolated-case green as proof that the full-scope rejection is resolved. The narrowest retained failing suite can be invoked through run-check as:

```text
bun run test:cf-workers-deploy
```

Do not run the whole configured merge command through run-check. Preserve the rejected and repaired base/head, exact reproduction arguments and outcomes in the implementation report. No existing expectation was corrected by B. No merge gate or push was attempted. Request `check.fix` under this attempt because the completed retry and known-red gate remain red.

## 2026-10-29 recheck after check.fix round 3

Verdict: **ready**. Base: `1b33953b6c43d71a01834760fe318a9506d3d5ff`. Prior reviewed/rejected head: `2eda27df0752e1cbe1d0a9aee72d0cedfb413093`. Reviewed head: `18d3e54b0e924618b857ef76e975366f42392327`.

Reviewed only the single repair commit and complete diff from the rejected head. No branch refresh occurred. The only changed file is `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`. Settlement now observes a 100 ms window of loaded/empty-pending checks across renderer tasks before advancing. The existing load signal, pending-request accounting, request digest recording, timeout and cleanup paths remain in use. No test, fixture, expectation, runner, configuration or dependency changed. No new defect is established by this repair review.

### M2 and verification

The preceding merge entry retains the product failure on the rejected head: the same nested eleven-file deployment suite ran red under full integration, with M2's absent response digest. Read A's kept post-repair `implementation/check-fix-m2-deploy-suite-1793235050253-2628013.log`: 575 pass / 0 fail across those eleven files, including the exact previously failing case, delayed fetch chains and hung-request failures.

B does not count A's directly invoked local full-suite runs or unspecified temporary logs as accepted verification. The retained deployment-suite run is the narrower proof; a fresh full parallel merge run remains necessary. The known-red comparison stays rejected and no base-red issue is filed.

B independently exercised all six existing settlement regressions on committed head, after the configured locked setup:

```text
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern "capture (waits for|fails its settle|records and finishes|enforces its settle)"
check review4-b-settlement-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pipeline-plumbing/draft-handoff-identity/implementation/check-review4-b-settlement-proof-1793235795102-3333590.log
```

Read-back result: 6 pass / 0 fail, 23 assertions. This includes the prior M2 case, chained responses at both widths, pages that continue pinging, both unfinished-request cases and a page task blocked by a load handler. The focused filter is an additional repair check; it does not replace the retained complete 575-test deployment run or skip any planned leaf proof. Earlier F1/M1/M3 and criteria 1-5 proofs retain their evidence because their resolver code, tests and inputs did not change in this repair.

Read configured-check log `implementation/check-cheap-1793235580158-3174171.log`: green on this exact head, including hooks typecheck. Receipt `9fffa08a-95f7-405a-a4eb-5dc2b3b6d9f2` matches tree `0b93f593d5a80cadf1ab5a909806475f1b046e3c`. No configured merge check was run in this review. Added a factual round-3 verification record to the implementation report, including rejected command/output/base/head, final commands/head and the retained versus unkept evidence distinction.

### Scope and trailer audit

The five earlier trailers remain as recorded in the preceding rechecks. The sixth trailer in `1b33953b6c..18d3e54b0e` is:

```text
Test-Change: .claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts M2 merge rejection: deploy-core 'capture waits for the current document load' and 'capture fails its settle bound' fail under framework:verify load, pass isolated
```

The source is the observed merge rejection and existing settlement checks. The path is product source rather than a test file under the installed `src/test-files.ts` rule. No test expectation was changed or removed.

Opened the deployment preflight behavior page and capture helper's documented settlement contract. No documented deployment outcome changed. No AREA.md or lesson file changed. Source worktree is clean and the repair diff passes `git diff --check`. No remaining Fix, operator action or reusable Nit is held by B. No code change or commit was made in this review. Request merge, with full parallel integration verification still required there.
