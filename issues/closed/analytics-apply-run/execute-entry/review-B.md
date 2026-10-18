# Review B: execute-entry

Date: 2026-10-17. Phase: `check.review`. Verdict: **fix**.

Base: `d8815709c00bdb0d42c238ba16195219f9d12aff`.
Reviewed head: `ac386d87d8c29d18425538d4e9094e1597705e15`.

Initial blind review of the complete diff. `debate: no`, so no positions or rebuttal artifacts were expected. No peer review was read. Worktree clean. No code changes or commits made.

## Fixes

### F1: Criterion 3 judge accepts the requested error without an observed halt

Location: `.claude/workflow/scripts/run-execute-branch-live.ts:431`.

The apply judge uses `transcriptText.includes('DESIRED_STATE_MISMATCH')` across the entire child transcript. Its real input already includes that token in the handoff objective and injected procedure. The committed apply transcript demonstrates this: retaining only its actual user entries and removing all assistant behavior still makes the exact predicate true. A dispatched session that stops for a different reason or returns without executing the guard can therefore pass this check, provided it makes no Google call or question. This is a defect in the only planned test for brief criterion 3, which requires an observed named mismatch stop.

Evidence: `check review-B-guard-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-review-B-guard-proof-1792252913817-2448279.log`, read back with `akrogon log`. Both the input-only and assistant-removed predicates print `True` using the real recorded session. The recorded assistant's final response actually does report the correct halt, so this finding concerns the judge's inability to catch failure, not a claim that the captured run failed.

Repair: judge the session's produced stop result separately from user input, loaded instructions and tool-result text. Check the named error and the two conflicting values semantically. Demonstrate that removing or replacing the produced halt makes the proof fail, then rerun the planned live command. Do not add a prose layout or exact sentence requirement.

### F2: Two execute-phase descriptions still instruct rerunning planning

Locations: `.claude/workspaces/website/blueprints/ecommerce-website.md:1157` and `.claude/workspaces/website/blueprints/national-brand-website.md:1203`.

Both edited execute-phase sections retain `Re-runs planning (same desired state from Phase ...)` immediately above the new branch instructions. The new procedure explicitly loads the persisted desired state and excludes `planning/generate-desired-state` on apply. These are executable workflow instructions consumed by the orchestrator, whose startup/resume contract reads the selected blueprint. They currently direct the reader to a step that the receiving procedure forbids. Following that instruction regenerates the artifact that the apply guard is meant to check, instead of checking the saved plan.

This hits brief's apply-first-load requirement and plan U2's accuracy requirement for these exact phase descriptions. The local-business description already expresses the intended behavior. Remove the stale planning instruction in the other two sections so all three describe loading/checking the existing artifact.

Trace: `check review-B-doc-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-review-B-doc-trace-1792252933041-2547924.log` and `check review-B-doc-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-review-B-doc-contract-1792252945764-2576957.log`, both read back with `akrogon log`. They show the live blueprint lines, startup reader, and the new Phase 5 wiring. No additional test is needed for this documentation correction.

## Verification

- C1: read the saved red baseline with `akrogon log`: `check c1-execute-handoff: 1 implementation/check-c1-execute-handoff-1792251937705-1145692.log`. It fails at the real validator with missing `desired_state`, `workspace_path`, and `container_path`. The final cheap run includes the updated boundary test. Its inputs derive from each real website blueprint phase and contain no run-created values.
- C2/C3: read `check execute-branch-live: 0 implementation/check-execute-branch-live-1792252755704-1574350.log` with `akrogon log`, inspect both committed receipts and child transcripts. Source revision is `ef86ee34c2a0be2c1cb6986d51e916926d9f118f`. The declined session writes the import and the real verifier exits 0. The apply session reads the two seeded artifacts and produces the named halt with `G-STALE0001` and `G-TEST5678`. Neither has a Google API URL in tool input or an AskUserQuestion call. All three OAuth names are explicitly set to placeholders by the launcher. F1 prevents accepting the runner as a regression check for C3.
- Required checks: retained final `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-cheap-1792252802297-1858810.log` from `akrogon verify` at `54216a8b5`, read back with `akrogon log`. The report records its green verification receipt. `54216a8b5..ac386d87d` has no file diff, only trailer-recording commits. No test, helper, fixture, configuration or exercised product input changed after the cited live/cheap runs. No rerun justified for unchanged checks. Merge checks remain merge-time work.

The earlier dirty-worktree live failure was repaired before the green run, by building both consumers before writing evidence. No current unexplained red check remains. The apply path after the mismatch guard remains unproven as explicitly allowed by the design.

## Documentation and scope

Reviewed the route/catalog/Phase 5, new receiving procedure, internal procedure contracts, outputs template, gate reader, context-loading catalog, and the three changed blueprint phase descriptions. F2 is the documentation defect on the changed behavior. No `AREA.md` or lessons removal appears in this diff. Internal procedures keep their real required inputs, and the new route declares only dispatch inputs. The existing `target_mode` handoff follows the explicit sister-leaf merge-order agreement.

## Test-Change trailers

Listed from `d8815709c..HEAD`, using the installed `src/test-files.ts` path rule. Sources judged against this brief/design and generated/evidence provenance:

- `52564594f`: `.claude/hooks/tests/analytics-config-contracts.test.ts` adds criterion 1 at the validator boundary. Source: brief criterion 1. Accepted.
- `d622d1d5c`: `.claude/hooks/tests/analytics-config-contracts.test.ts` changes the old route assertions to the single receiving procedure and removes declined-import as a route entry. Source: brief/design single entry requirement. Accepted.
- `7d20bd2db`: `.claude/hooks/tests/inject-context.test.ts` changes the route list. Same source. Accepted.
- `7d20bd2db`: `.claude/hooks/tests/validate-handoff-schema.test.ts` adds the new required mode field to the existing optional/required conflict inventory. Source: plan D1 requires mode while the skill retains optional mode for other routes. Existing validation remains running. Accepted.
- `dcd358298`: `.claude/hooks/tests/context-loading-coverage.md` records regenerated coverage for the additional procedure. Source: plan D9/D10. Accepted.
- `36786b6f9`: four trailers for `.claude/workflow/scripts/fixtures/execute-branch/{declined,apply}/{receipt.json,session.jsonl}` identify the recorded live proof. Source: brief criteria 2/3 and plan D7. They add evidence and replace no old assertion. F1 applies to its judge.
- `ac386d87d`: `.claude/hooks/tests/analytics-config-contracts.test.ts` repeats the route-change source and `.claude/workflow/scripts/fixtures/execute-branch/.gitkeep` identifies the empty evidence-directory placeholder. No file content changes in this commit. Accepted as supplemental records.

No planned test was removed, filtered or disabled. The report uses the planned C1/live/verify commands. No Nits or operator actions remain to record. Reusable F1 evidence-judgment lesson saved uncommitted in the registered checkout's learnings.

## 2026-10-17 check.repair

Starting head: `ac386d87d8c29d18425538d4e9094e1597705e15`.
Repaired head: `296d0452050867c109e439562272e38d1e6e3cdd`.
Read both initial reviews. Seat-qualified finding IDs below distinguish their two F1s.

### Repairs

- **A-F1 repaired**, commit `8689259a75d2872040f04b64562d5f326027f3fe`: the declined import matrix now says `apply/declined-import` runs **inside `apply/execute-run`** on the execute route. Before: it placed declined-import directly on the route. Evidence: `check repair-A-F1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-repair-A-F1-1792253056322-2703325.log`, read with `akrogon log`; its diff preserves both before and after wording.
- **B-F2 repaired**, commit `296d0452050867c109e439562272e38d1e6e3cdd`: removed the stale `Re-runs planning` bullet from the ecommerce and national-brand execute descriptions. Both retain the existing instruction to check the planned desired state against the branch artifact. Evidence: `check repair-B-F2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-repair-B-F2-1792253062900-2713273.log`, read with `akrogon log`; its diff records the removed instructions and retained behavior.

These are first-round documentation repairs, each in its own commit. No tests, expectations, recorded fixtures, implementation code, brief, design or plan were edited. The final diff is three documentation files, one insertion and three deletions. No operator actions or new live grants are required.

### Current verification

Setup ran under the configured install lock before the dependency-using proof. All results below are on repaired head `296d0452050867c109e439562272e38d1e6e3cdd`.

- C1: planned `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts`, written by A, passed 5/5. `check repair-B-C1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-repair-B-C1-1792253066424-2715199.log`, read with `akrogon log`.
- C2/C3: reran the existing planned runner because `kit/contracts.md` is injected session input. Command: `bun .claude/workflow/scripts/run-execute-branch-live.ts --evidence-dir /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/repair-B-live`. Only the evidence destination differs from the plan's default, keeping new captures under the leaf without replacing tracked test artifacts. Same two seeded cases, fresh consumers, launcher, model and placeholder OAuth identity. No Google resource is created or retained. `check repair-B-live: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-repair-B-live-1792253180841-2765385.log`, read with `akrogon log`. Both receipts name the repaired revision. The declined import passes the real gate, exit 0. Both tool-input scans show zero Google URLs and zero questions. In addition to the existing judge, read the final assistant result: the apply session reports `HALT: DESIRED_STATE_MISMATCH` with `G-STALE0001` and `G-TEST5678`. That establishes the current run outcome while B-F1 remains open. Evidence: `check repair-B-live-results: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-repair-B-live-results-1792253198453-3166068.log`, read with `akrogon log`. Receipts and transcripts are in `implementation/repair-B-live/{declined,apply}/`.
- Required checks: `akrogon verify` exited 0 and printed `verify leaf 296d0452050867c109e439562272e38d1e6e3cdd: green`. Kept result: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-cheap-1792253109359-2715289.log`, read with `akrogon log`. No merge checks ran. No code or proof input changed after these results.

### Handed to A

- **B-F1**: correct the criterion-3 proof's expectation/judge. The `check.repair` exception assigns any correction of a test expectation to A. Existing machinery is present (`run-execute-branch-live.ts`, `launchSkillSession`, `createReplayConsumer`), so this is neither a missing-machinery stop nor an operator action. Judge the produced stop result, demonstrate rejection when it is absent/replaced, and rerun the current live proof. The two documentation repairs above are complete and require no A work.

No reusable Nits remain. The previously recorded evidence-judgment lesson remains uncommitted in the registered checkout. Destination: `check.fix` for A to repair B-F1.

## 2026-10-17 check.review after check.fix round 1

Verdict: **ready**.

Original reviewed base/head: `d8815709c00bdb0d42c238ba16195219f9d12aff` / `ac386d87d8c29d18425538d4e9094e1597705e15`.
B repair handoff head: `296d0452050867c109e439562272e38d1e6e3cdd`.
Current reviewed head: `543fdd95695c47b7bc84f2de5932a1865a428866`.

Reviewed only repairs since the original reviewed head, confirming B's two documentation commits and inspecting A's `62466febc` judge repair plus `543fdd956` refreshed captures. The report records no branch refresh/rebase and this pass did not follow a rejected merge, so neither a range-diff nor merge-red replay applies. Worktree clean. No code, tests or commits changed during this review.

### Findings resolved

- **A-F1 closed:** contracts.md places declined-import inside execute-run, matching the live route.
- **B-F2 closed:** both blueprint execute sections now check the saved plan without instructing planning to rerun.
- **B-F1 closed:** the judge reads text only from assistant entries with assistant role and requires the named mismatch plus both seeded measurement IDs in a produced text block. It no longer accepts the error solely from the injected handoff/procedure or tool results. Independently exercised the actual helper and predicate extracted from the current source against the refreshed recorded transcript. The real response passes. User-input-only entries fail. Removing the assistant's mismatch response also fails even though the original input still contains the error name. Both negative variants satisfy the old whole-transcript predicate. Evidence: `check recheck-B-judge-eval: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-recheck-B-judge-eval-1792253472760-3509076.log`, read with `akrogon log`. The probe runs in memory and adds no test or temporary file.

An initial probe invocation using `bun -` failed before executing the probe (`Module not found .../[stdin]`): `check recheck-B-judge: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-recheck-B-judge-1792253456915-3503761.log`, read with `akrogon log`. Correcting the invocation to `bun -e` produced the successful result above. This is an invocation error, not a failed product test or required check.

### Verification and trailers

Read `check execute-branch-live: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-execute-branch-live-1792253365044-3349846.log` with `akrogon log`. Both refreshed receipts name repaired code revision `62466febcfd96ea25340220adbf1b40de0dd011a`. Inspected the new final assistant results: declined writes the import and the real verifier exits 0; apply produces the named mismatch with `G-STALE0001` and `G-TEST5678` and stops. Tool-input scans contain no Google URL or operator question. The receipt commit changes captures only, with no subsequent judge/helper/input edits. Inspection recorded as `check recheck-B-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-recheck-B-evidence-1792253441592-3500431.log`, read with `akrogon log`.

The report records `akrogon verify` green on current head `543fdd95695c47b7bc84f2de5932a1865a428866`; read its retained `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-cheap-1792253400474-3457543.log` with `akrogon log`. C1's unchanged proof remains covered by that check. No planned test was filtered, disabled or skipped. Existing current proof was retained rather than repeating the live sessions or full checks without a remaining concern.

Additional `Test-Change:` trailers in `543fdd956` list each of the four changed `.claude/workflow/scripts/fixtures/execute-branch/{declined,apply}/{receipt.json,session.jsonl}` files. All cite fresh live captures on the repaired judge. Accepted against B-F1 and brief criteria 2/3: these are new observed runs, not weakened assertions. The judge runner path is outside the installed test-file matcher and needs no trailer. B's documentation repairs change no matched test file.

No new documented product behavior changed in A's repair. The affected execute-run contract still describes the same named stop before credentials or API calls, and the repaired blueprint/kit descriptions agree with it. No AREA.md or lesson removal is in the repair diff. No new Fixes, Nits, handoffs or operator actions remain. The existing evidence-judgment lesson remains in the registered checkout, uncommitted for the operator.

## 2026-10-17 merge

Attempt: `d7a6fa79-2179-49df-8259-7f8653dc420b`.
Applied top/tested head: `543fdd95695c47b7bc84f2de5932a1865a428866`.
Built on: `d8815709c00bdb0d42c238ba16195219f9d12aff`. No members, rebase, code changes or additional commits in this pass. Worktree was clean.

Ran `akrogon verify --attempt d7a6fa79-2179-49df-8259-7f8653dc420b`. Exit 0, `verify merge 543fdd95695c47b7bc84f2de5932a1865a428866: green`. Configured merge check `framework:verify` ran in the fresh verification checkout, including fast/hook suites and the complete core/browser suites. The `cheap` check is covered by this merge check under `merge_covers`.

Kept evidence: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-run/execute-entry/implementation/check-verify-1792254313623-3532266.log`, read back with `akrogon log`. The lengthy browser run completed normally. No failed checks, advisory failures, mechanical repairs or retry were needed. An exploratory lookup for a nonexistent parent `epic.md` was corrected by reading the actual `ISSUE.md`; it was not a test failure.

Read the completion owner's `ISSUE.md` and both leaf briefs (`execute-entry`, `preflight-inputs`) before landing. The command owns the push, closure and completed-folder moves. Any completion line will receive the required broadcast from this merge seat.

Landing check returned `ok`. The final `akrogon phase execute-entry merged --slot B --attempt d7a6fa79-2179-49df-8259-7f8653dc420b` exited 0 and printed `moved merged` and `deployed d8815709c00b..543fdd95695c`. No `issue complete` or `epic complete` line was emitted, so no completion broadcast was due.
