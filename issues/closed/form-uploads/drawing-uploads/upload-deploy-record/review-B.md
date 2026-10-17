# Review B: upload-deploy-record

Date: 2026-10-16. Phase: check.review. Verdict: **fix**.
Base: `ea6b297e367d05c0716bb3eed52eacdfd85238ee`.
Reviewed head: `d3bc440b766377d2f2bcb6f757dae077492a4deb`.

## F1 — Fix: HEAD kit lookup ignores the project subdirectory

Location: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:529` (`assertUploadKitHeadBytes`).

Realistic source: the supported workspace-subdirectory deployment. `SKILL.md` defines `project_root` as the workspace artifact root, distinguishes it from `worker.repo_subdirectory`, and explicitly anchors local files to `project_root`. The existing `prep anchors the local build root to project_root and derives assets.directory from repo_subdirectory` and `bring_up wires both build triggers with worker.repo_subdirectory` tests demonstrate the `website` subdirectory contract. `commitExactFiles` also stages project-relative files from `project_root`, so committing the installed kit there produces `website/upload-worker.mjs` and `website/upload-settings.json` in the repository tree.

Trace: prep copies to `<project_root>/<name>`, but the new checker runs `git show HEAD:<name>` from that directory. A Git tree path after `HEAD:` is repository-root-relative regardless of cwd. In a repository with the site at `website/`, both files can be committed and correct while the checker reports `UPLOAD_KIT_MISMATCH` / `uncommitted`. All four HEAD-check call sites share the defect: bring-up, review deploy, review-off and join bring-up. It can also inspect an unrelated root copy if one exists.

Consequence today: a valid upload site in a supported repository subdirectory cannot complete those phases. This breaks the kit-check contract in done-criterion 3 and the existing deployment layout contract.

Concrete proof on the reviewed head: create a temporary Git repository, copy the framework's two kit files to `website/`, commit them, and call the exported working-byte and HEAD-byte checks with that project directory. `git ls-tree -r --name-only HEAD` showed both `website/` paths. Working bytes passed, then HEAD bytes halted claiming `upload-worker.mjs` was uncommitted. The temporary repository was removed in `finally`.

Evidence:

```text
check review-b-nested-head: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-review-b-nested-head-1792103886274-1189252.log
check review-b-contract-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-review-b-contract-trace-1792103886385-1189443.log
```

Read back the proof with `akrogon log`. Relevant output:

```text
{"committed_files":"website/upload-settings.json\nwebsite/upload-worker.mjs"}
working bytes: pass
DeployHalt: UPLOAD_KIT_MISMATCH: upload kit file upload-worker.mjs differs from its owned source (uncommitted)
```

Required repair: resolve HEAD paths relative to the project directory, preserving root-project behavior. Add a real-Git regression proving correct committed kit files in a nested project pass and drift in that nested committed copy halts, even when a correct root copy exists. The red proof directly exercises newly added code, so the unrelated-check retry rule does not apply.

## Verification and scope

Read brief, locked design, plan, implementation report, ponytail reference, reference index, skills area entry, deploy SKILL.md, prep procedure, quickref, and the forms-config declaration contract. Debate is off, so no positions/rebuttal artifacts were expected. Reviewed all seven changed files and the entire initial diff. No AREA.md or lesson removal is in this diff. The documented surface gains the two quickref halt codes. The implementation also moves preserved-config reads before header writes, as the brief requires.

The planned focused upload command and full deploy-core command were run by implementation. Read back `check-deploy-core-suite-1792103785468-1014893.log`: **293 pass, 0 fail**, including all 13 upload cases, static parity, and existing review commit-list coverage. This run follows the latest test/helper changes at the reviewed head. Read back `check-upload-tests-red-1792103332509-321015.log`: **12 fail, 1 pass**, demonstrating the new behavior tests fail before implementation. Read back the `akrogon verify` cheap-check log `check-cheap-1792103823420-1141609.log`; the implementation report records the green receipt for this exact head. No planned runner/configuration was changed, skipped or disabled. Reused current green evidence instead of rerunning the full suite. The review's new focused proof exposes F1 despite that green suite.

Inspection evidence:

```text
check review-b-inspect: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-review-b-inspect-1792103858465-1176225.log
```

No live account mutation, credentials, or operator action was needed. No code edits or commits were made during review.

## Test-Change trailers

Both trailers target `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.

- `659dbe430d3c756f642427228c59258a6c70fd2b`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts plan.synthesis — adds the uploads record and kit criterion block; no existing expectation changed`. Accepted: adds criterion tests, with no old expectation removed or weakened.
- `d3bc440b766377d2f2bcb6f757dae077492a4deb`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts brief requires worker.uploads as a prep-owned preserved region and an uncommitted-file halt; fixes the fixture so the file is truly uncommitted and adds the region to the expected manifest`. Accepted: the brief requires that owned region and uncommitted-file scenario. Resetting the staged file makes the fixture represent the named scenario rather than weakening its assertion.

## Nits and operator actions

None.

## 2026-10-16 — check.repair

Repaired **F1**. Review A contains no Fixes. No operator actions or items handed to A remain. Repair head: `989cf64ae2b0e54ecafdb93f4afe4f79769dcb4e`.

- Reproduction commit: `160bc76c3dc544c02582519c3426bfc692b2a36f`. Adds one real-Git test for a site under `website/`. Correct committed nested kit files must pass. Committed nested settings drift must halt even when both repository-root copies are correct and the nested working copy has been restored. The test removes its temporary repository in `finally`. Its `Test-Change` trailer cites F1 and the supported workspace-subdirectory contract. No existing expectation changed.
- Fix commit: `989cf64ae2b0e54ecafdb93f4afe4f79769dcb4e`. Changes `HEAD:<name>` to `HEAD:./<name>` in the shared checker. Git resolves the explicit relative path from `projectRoot`, fixing all four callers without additional lookup state or commands. Repository-root project behavior remains covered by the original phase tests.

The reproduction was red before the fix and green afterward with the same command, `bun test --timeout=30000 -t "upload HEAD checks" ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Each run first completed the configured setup under the install lock. Logs were read back with `akrogon log`.

```text
check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-repair-b-f1-red-1792103959738-1223672.log
check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-repair-b-f1-green-1792103966132-1226720.log
```

Reran both planned proof commands on the committed repair head after the latest code/test changes. The planned proofs written by A pass unchanged, satisfying the independent-proof requirement for B's repair. C1–C4 pass in the upload block, and C5 and the remaining phase regressions pass in the full file.

```text
check repair-b-upload-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-repair-b-upload-proofs-1792103972561-1229774.log
check repair-b-deploy-core: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-repair-b-deploy-core-1792104045317-1230264.log
```

Results: focused upload command **14 pass / 0 fail**. Full planned deploy-core command **294 pass / 0 fail**, 1,598 assertions. Both logs were read back. `akrogon verify` then completed green on the same committed head (checks only, no merge checks):

```text
verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-cheap-1792104019329-1239147.log
verify leaf 989cf64ae2b0e54ecafdb93f4afe4f79769dcb4e: green
```

Read back the cheap-check log. Final repair diff inspection and `git diff --check` passed, with a clean worktree:

```text
check repair-b-final-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-repair-b-final-diff-1792103991640-1239769.log
```

Disposition: F1 closed. No reusable Nits held by B, no plan/design edits, no live account actions, and no handoff to A. Ready for merge.

## 2026-10-16 — merge

Attempt: `33a7f554-6c1c-4ebf-b873-d6cc36401d4a`. Memberless applied top and tested HEAD: `989cf64ae2b0e54ecafdb93f4afe4f79769dcb4e`. Built on `ea6b297e367d05c0716bb3eed52eacdfd85238ee`. Worktree clean. No fetch, rebase, repair or new commit was needed.

`akrogon verify --attempt 33a7f554-6c1c-4ebf-b873-d6cc36401d4a` completed green on the assigned top, running the configured full framework merge check in a fresh checkout. Receipt run: `fb2c9cff-9752-4179-9801-aa47013a651e`. No advisory checks are configured.

```text
verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-verify-1792104418910-1344381.log
verify merge 989cf64ae2b0e54ecafdb93f4afe4f79769dcb4e: green
```

Read the listed log back with `akrogon log`. `akrogon phase upload-deploy-record merged --slot B --check --attempt 33a7f554-6c1c-4ebf-b873-d6cc36401d4a` returned `ok`, accepting the tested head and trailers. Gathered all six drawing-uploads leaf briefs and its ISSUE.md before the final merge call. The owner still has unfinished deploy-config and scope-guard leaves.

The final merge call returned `rerun tested=989cf64ae2b0e54ecafdb93f4afe4f79769dcb4e pushed=d8c7ae0987c33a01c96682887e9d9f4a244384d1`: remote main advanced before push. Akrogon mechanically restacked the memberless branch onto `c10da25febb3912ba91f2c77cc9cbe025b5b8b74`. Worktree is clean at the new top `d8c7ae0987c33a01c96682887e9d9f4a244384d1`. Restarted the full `akrogon verify --attempt 33a7f554-6c1c-4ebf-b873-d6cc36401d4a` on that tree under the same attempt. No manual rebase or new changes were made.

Restacked verification was red. Run: `62eac6df-cd0a-46cc-b4bb-fac3e42a47ff`. Base: `c10da25febb3912ba91f2c77cc9cbe025b5b8b74`. Tested head: `d8c7ae0987c33a01c96682887e9d9f4a244384d1`. Invoked `akrogon verify --attempt 33a7f554-6c1c-4ebf-b873-d6cc36401d4a`; receipt command: `bun run framework:verify`, exit 1. The failing unit is `bun .claude/skills/admin-factory-update/test/run-fixtures.ts` (`test:factory-update`), specifically `root-meta.fixtures.ts:43`.

```text
verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-verify-1792104829110-2368496.log
error: root .gitignore last line is not the end marker: ["issues/parked/**/*.log","issues/chart/*/direct/**/*.log",""]
FAIL root-meta.fixtures.ts
```

Read the log back with `akrogon log`. The seven-file leaf diff touches neither `.gitignore`, the factory-update runner nor its fixture. The incoming base includes `8fd92bd89 chore: ignore open, parked and chart direct check logs`, matching the observed trailing entries. No plausible cause in the leaf's diff was found. Per Shared endings, reran the exact `akrogon verify --attempt 33a7f554-6c1c-4ebf-b873-d6cc36401d4a` on unchanged HEAD before deciding disposition. No test expectation was changed.

The unchanged retry also failed in `root-meta.fixtures.ts:43` with the same `.gitignore` closing-marker error. Retry run: `1074f7f6-8ce8-46b6-92bd-722a05ad39c6`. Command and arguments unchanged: `akrogon verify --attempt 33a7f554-6c1c-4ebf-b873-d6cc36401d4a`, running receipt command `bun run framework:verify`. Base remains `c10da25febb3912ba91f2c77cc9cbe025b5b8b74`, tested head remains `d8c7ae0987c33a01c96682887e9d9f4a244384d1`.

```text
verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-verify-1792105185321-3314710.log
error: root .gitignore last line is not the end marker: ["issues/parked/**/*.log","issues/chart/*/direct/**/*.log",""]
FAIL root-meta.fixtures.ts
verify merge d8c7ae0987c33a01c96682887e9d9f4a244384d1: red
```

Read the retry log back with `akrogon log`. This is a repeated red check, not an inconsistent result. The Shared endings rule requires routing this memberless leaf to A's `check.fix`. No successful push or merged transition occurred. A must resolve the `.gitignore`/factory-update contract and carry current green evidence for the reproducing command on the repaired head. B changed no test expectation and made no merge repair commits.

## 2026-10-16 — check.review after check.fix

Verdict: **ready**. Prior merge-reviewed/rejected head: `d8c7ae0987c33a01c96682887e9d9f4a244384d1`. Reviewed repair head: `8b3f62fb9ddcf72f8dde396a1765f7f75b4431b1`. Rejected and repaired base: `c10da25febb3912ba91f2c77cc9cbe025b5b8b74`. A added one commit directly to the rejected head without refreshing the branch, so the repair scope is `d8c7ae098..8b3f62fb9`; no additional rebase/range-diff review was needed.

Reviewed only the repair to `.claude/skills/admin-factory-update/test/root-meta.fixtures.ts`. The old last-line assertion contradicted the actual incoming `.gitignore` content from `8fd92bd89` and the shared-root implementation: `splitBlock` retains `before` and `after`, while block updates preserve project text outside the framework markers. The new assertion retains the first-line begin-marker check, requires exactly one begin and end, and derives the interior from the end marker rather than the end of the file. Missing, repeated or reversed markers still fail. The six actual `git check-ignore` behavior probes are unchanged. No deployed behavior or documented contract changed, and no AREA.md or lessons file changed.

The repair commit's trailer is accepted against that real source:

```text
Test-Change: .claude/skills/admin-factory-update/test/root-meta.fixtures.ts shared-root policy permits project text after the markers; base 8fd92bd89 adds issue-log ignores there, so pin a single well-ordered marker pair and scan the interior only
```

Confirmed the implementation report's linked reproduction and rerun evidence with `akrogon log`: `bun run test:factory-update` fails on the rejected head before the edit and passes all 47 fixture files afterward. The report also cites `bun run framework:verify`, the exact reproducing merge command, green after the latest repair. Its log records base `c10da25febb3912ba91f2c77cc9cbe025b5b8b74`, head `8b3f62fb9ddcf72f8dde396a1765f7f75b4431b1`, `PASS root-meta.fixtures.ts`, and both verification stages exiting 0. This agrees with the rejected base/head already recorded above and the direct-parent relationship inspected here. No test runner, configuration or planned test was skipped or disabled. Reused these current green runs rather than rerunning unchanged checks.

```text
check factory-update-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-factory-update-red-1792105302625-3996178.log
check factory-update-fix: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-factory-update-fix-1792105414980-219335.log
check framework-verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-framework-verify-1792105734113-432507.log
check recheck-b-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-recheck-b-repair-diff-1792105814285-869404.log
check recheck-b-policy: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-recheck-b-policy-1792105833328-878136.log
check recheck-b-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-recheck-b-contract-1792105844761-883296.log
```

F1 remains repaired and untouched by A's commit. The repeated red merge check is resolved. No new Fix, reusable Nit, or operator action remains. Worktree clean; no code edits or commits made during re-check.

## 2026-10-16 — merge after check.fix

Attempt: `b57349a5-573c-44b7-8826-c9fc0dbd65ec`. Memberless applied top: `84a74f148bb1b6ac6d2c117242866459f1cffd7d`, built on `7995328a3c552c37d23125bf3f48ccbd7c7bcf4e`. Worktree clean. No fetch, manual rebase, repair or new commit needed.

Ran `akrogon verify --attempt b57349a5-573c-44b7-8826-c9fc0dbd65ec` in the assigned worktree. Full configured merge verification passed in a fresh checkout:

```text
verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-uploads/drawing-uploads/upload-deploy-record/implementation/check-verify-1792106190566-908595.log
verify merge 84a74f148bb1b6ac6d2c117242866459f1cffd7d: green
```

Read the listed log back with `akrogon log`. No advisory checks configured. `akrogon phase upload-deploy-record merged --slot B --check --attempt b57349a5-573c-44b7-8826-c9fc0dbd65ec` returned `ok`. Gathered drawing-uploads ISSUE.md and all six leaf briefs before the final merge call.
