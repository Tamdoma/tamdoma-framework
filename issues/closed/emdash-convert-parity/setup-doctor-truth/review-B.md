# Review B: setup-doctor-truth

Date: 2026-10-28. Phase: check.review. Verdict: **fix**.

Base: `c59d575f5d9f4a4dbc2c862651618bb135735323`.
Reviewed head: `e96955ca0e8faa24dc67ff3a539008fe027b14f7`.

Reviewed the whole four-file diff against brief criteria 1–6, design Q2–Q4, plan D1–D8, the implementation report, transport/error mapping, repo-path resolution, deploy parsing, and the setup skill's live instructions. Worktree was clean. No peer review was read. No code changes or commits were made.

## Fixes

### F1: Remove the deleted App-access probe from the injected doctor procedure

Location: `.claude/skills/dev-cf-workers-setup/subroutines/phases/doctor.md:23`.

The procedure still directs the worker to run authenticated `gh api` probes for “Cloudflare Workers and Pages App access when smoke input is present.” This leaf deletes that operation from `githubProbeItems`, but leaves its executable skill instructions requiring it.

Realistic source: invoking `dev-cf-workers-setup` with its `default` route and a smoke input. `SKILL.md:27` selects `phases/doctor`, its context-injection commands invoke `inject-context.ts`, and `context-build.ts:322–333` loads the selected subroutine Markdown verbatim. The worker therefore still receives the impossible App-access probe as a required procedure. This is a current instruction/runtime contract mismatch that can send the worker back to the rejected gh CLI probe, despite the script correctly omitting it.

Hits design Q3's deletion and no-App-access-claim contract and the criterion 4 no-installation-probe outcome at the skill entry point. The plan's claim that no affected documentation references the deleted probe is contradicted by this loaded page.

Repair: remove App access from step 5 while retaining the owner-id and private-repo probes and the `cloudflare-github-app` documentation anchor. Review the resulting instruction directly. Do not add a prose-wording test.

Evidence, read back with `akrogon log`:

```text
check review-b-route-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-parity/setup-doctor-truth/implementation/check-review-b-route-trace-1793161749150-3678640.log
check review-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-parity/setup-doctor-truth/implementation/check-review-b-diff-1793161709249-3667232.log
```

## Verification

Reused current evidence on the unchanged reviewed head rather than rerunning completed checks. Read these kept logs with `akrogon log`:

| Evidence | Result |
| --- | --- |
| `check proof-setup-tests: 0 implementation/check-proof-setup-tests-1793161625703-3613329.log` | 28 pass, 0 fail. The exact planned unfiltered `bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` command proves criteria 1–6 through real setup functions and CLI subprocesses. |
| `check proof-cf-transport: 0 implementation/check-proof-cf-transport-1793161627563-3617434.log` | 7 pass, 0 fail. |
| `akrogon verify`, `implementation/check-cheap-1793161648634-3622990.log` | Report records green on the reviewed head. Read the configured cheap-check log, including its base/head identifiers and completed suites. |
| `check plan-red-setup-tests-4: 1 implementation/check-plan-red-setup-tests-4-1793161435171-3484997.log` | Before implementation: 20 pass, 8 fail, including pagination, App-probe removal, and CLI path cases. |
| `check plan-red-c2-single-page: 1 implementation/check-plan-red-c2-single-page-1793161396647-3481264.log` | Deliberate extra-page request turns the single-page criterion red: expected 1 request, received 2. |

Paths in this table are relative to this leaf. Green proof runs postdate the final test/product commits, including their rebase. No later test/helper/fixture changes, proof-command corrections, skipped planned tests, or changed runner configuration were found. The required cheap command does not itself list `test:cf-workers-setup`, contrary to the report's parenthetical description. The separate current unfiltered setup proof supplies that coverage, so this wording error does not invalidate verification.

Pagination preserves provider order, validates each page's positive integer count inside `mapTransport`, and returns only after traversal. Missing metadata and later HTTP failures halt without writing readiness. Probe removal preserves owner/repo checks and the documentation anchor. Every applicable declared path resolves at setup parsing, while generated deploy handoffs preserve declared forms required by deploy's absolute-path refusal. Guarded smoke resolves its read and uses the repository script path and working directory.

Two exploratory searches named nonexistent paths and exited 2 (`review-b-contract-trace`, `review-b-route-source`). These were reviewer lookup errors, not test/check failures. The corrected `review-b-route-trace` command succeeded and supplies F1's trace.

## Test-Change trailers

Only one existing test file matches the installed `src/test-files.ts` rule. Commit `4e6f7bf5da64d6db0e050711f8eec091483b9790` carries:

```text
Test-Change: .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts adds tests for the leaf's done-criteria, extends the zone mock with result_info, and removes the deleted app-probe expectations; no surviving expectation changed
```

Accepted against brief criterion 4 and design Q3, which explicitly remove the App-installation behavior and its old expectations. Owner/private-repo assertions and the zero-secret/blocked-count assertions survive. Adding `result_info` makes the fixture match criteria 1–3's provider envelope. New cases map to the six criteria. Product commit `e96955ca0` changes no test files, so needs no trailer.

## Documentation and scope

Opened the changed behavior's doctor and guarded-smoke pages, parent skill, quick reference, reference index, and relevant deploy/path contracts. F1 is the affected documentation defect. No `AREA.md` or lesson-file changes occur in this diff. No operator actions or additional nits.

Requested next phase: `check.repair`, verdict `fix`. The phase command determines the aggregate transition after both initial reviews.

## 2026-10-28 check.repair

Repaired F1 in commit `7d5c2ac314fb5ff3f943fbbe3fc744e7a7c75611`, based on reviewed head `e96955ca0e8faa24dc67ff3a539008fe027b14f7`. Read both initial reviews. A reported no blocking findings. No handoffs to A or operator actions remain.

Added the required dated implementation note to `plan.md` before repairing the omitted design-Q3 step. The only committed change removes the App-access probe from the loaded doctor procedure. Owner-id and private-repo probes remain. The documentation anchor is untouched.

Before: step 5 required “owner id, private smoke repo access, and Cloudflare Workers and Pages App access”. After: it requires “owner id and private smoke repo access”. The before-scope search found no other doctor App-access instructions in this skill. The browser-automation page's approval rule for GitHub App dashboard mutations is a separate, valid contract and was left unchanged. This is a documentation fix, so no reproduction test or prose-wording assertion was added.

Evidence, read back with `akrogon log`:

```text
check repair-b-before: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-parity/setup-doctor-truth/implementation/check-repair-b-before-1793161846213-3737991.log
check repair-b-doc-commit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-parity/setup-doctor-truth/implementation/check-repair-b-doc-commit-1793161851821-3738417.log
check repair-b-setup-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-parity/setup-doctor-truth/implementation/check-repair-b-setup-proof-1793161856743-3738732.log
```

Ran the configured locked dependency setup, then the unchanged planned `bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` proof on the repaired commit: **28 pass, 0 fail**. B did not author or modify these tests. The transport proof's code, inputs and dependencies are unchanged, so its prior green evidence remains valid.

Ran `akrogon verify` on the committed head, run `3069fcf5-d5b4-4ef3-83ed-9d9f7240fe20`: `verify leaf 7d5c2ac314fb5ff3f943fbbe3fc744e7a7c75611: green`. Its configured cheap-check log is `implementation/check-cheap-1793161874091-3738973.log`, read back with `akrogon log`. No merge checks were run.

Worktree is clean. The repair changes no existing test file, so no `Test-Change` trailer is required. A's N1 describes a stylistic preference without a defect or reusable failure mechanism, so no repair or lesson entry is warranted. No reusable nits remain held by B.

Repair complete. Requested next phase: `merge`.

## 2026-10-28 merge attempt 3acabdec-e786-456f-8f3d-aba7236e55c0

Command-applied rebase target: `40123045e5db8f78579d0cc122bd8c9c400e2b10`. Prior reviewed base/head: `c59d575f5d9f4a4dbc2c862651618bb135735323` / `7d5c2ac314fb5ff3f943fbbe3fc744e7a7c75611`. Applied and tested top: `54413cae88377a24a60daa71be2126b414144449`. Worktree clean. B did not fetch, rebase, or change code.

Computed `git range-diff c59d575f5d9f4a4dbc2c862651618bb135735323..7d5c2ac314fb5ff3f943fbbe3fc744e7a7c75611 40123045e5db8f78579d0cc122bd8c9c400e2b10..54413cae88377a24a60daa71be2126b414144449`: all three commits are equivalent, now `0ace7f32b`, `3fdbad722`, `54413cae8`. Evidence read back with `akrogon log`:

```text
check merge-b-top: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-parity/setup-doctor-truth/implementation/check-merge-b-top-1793175449090-2569836.log
```

The land run's `akrogon verify --attempt 3acabdec-e786-456f-8f3d-aba7236e55c0`, run `50329519-b272-44c9-800a-d5c614f04ced`, failed its configured `verify` command. Read `implementation/check-verify-1793175416894-2245875.log` with `akrogon log`. Cheap passed. Core exited 1 with one deploy-test failure:

```text
TimeoutError: waitForLoadState: Timeout 30000ms exceeded.
(fail) join prep records an unbuilt liveness route as notBuilt [30699.70ms]
567 pass, 1 fail
```

The timeout occurs in deploy `scripts/libraries/unchanged-output.ts:677` while waiting for browser network idle, reached by `deploy-core.test.ts:8109`. Neither that library nor deploy tests changed in this leaf. The only shared transport runtime change adds dry-run pagination metadata, which does not affect browser capture or network-idle events. No plausible leaf cause was found. Ran the required retry on the unchanged top with the same `akrogon verify --attempt 3acabdec-e786-456f-8f3d-aba7236e55c0`, run `d874d225-eedd-42c2-9e07-77c5d07c7c75`.

Retry result: **green**, `verify merge 54413cae88377a24a60daa71be2126b414144449: green`. Configured command receipt: `verify verify: 0 implementation/check-verify-1793176712097-2570926.log`, read back with `akrogon log`. The formerly failing test passed and the deploy suite finished with 568 pass, 0 fail. Cheap and core both exited 0. The first red is **inconsistent**, supported by the original and retry logs above. No known-red run or base-red filing is warranted for a green retry. No code changes or advisory failures.

Gathered both completion-owner leaf briefs (`convert-fit-parity`, `setup-doctor-truth`) before final merge gates.
