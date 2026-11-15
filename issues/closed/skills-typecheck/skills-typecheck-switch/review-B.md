# Review B: skills-typecheck-switch

Date: 2026-11-14. Phase: check.review, initial blind review.
Base: `5ea2048d4a2170ef7393c92f84f90259ecc8f613`.
Reviewed head: `eed335d93c4167be6e943fc0d6d91d1b911dfc72`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and contracts

Reviewed brief, design, plan, implementation report and the complete five-file diff. The implementation follows D1–D6 without changing the compiler config or unrelated scripts. `skills:typecheck` invokes the project, remains in cheap, and inherits strict from `tsconfig.base.json`. The project's include reaches new skill scripts while its exclusions match the approved rule. The three obsolete scripts, their chain references and `tsconfig.ahrefs.json` are removed. Redirect fixtures retain their public entry point and rest-b membership.

The fixed file-list mechanism is removed. Its lesson line is deleted and the matching Applied entry is appended in the same product commit. The excluded test/live and fixture roots are explicitly approved exclusions, not missed replacements.

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md` and `.claude/guides/testing.md`. Existing command descriptions remain correct. Searches of docs, guides, agents, CI and README found no live reference requiring a change for the deleted commands/config. No AREA.md is changed or deleted, so no changed-area path listing is required.

## Verification evidence

All paths below are relative to this leaf. Read saved output through `akrogon log` and matched the completed runs to `issues/timings.jsonl`.

- Criterion 1: `check skills-typecheck-switch-test: 0 implementation/check-skills-typecheck-switch-test-1794652775399-3688417.log` records 4 pass, 0 fail. `check skills-typecheck-green: 0 implementation/check-skills-typecheck-green-1794652779554-3688415.log` records the project invocation. These runs follow the latest test/product commits.
- Criterion 2: `check skills-typecheck-probe-red: 2 implementation/check-skills-typecheck-probe-red-1794652787524-3688742.log` names `.claude/skills/write-content/scripts/skills-typecheck-probe.ts(1,7)` with TS2322. `check skills-typecheck-probe-restored: 0 implementation/check-skills-typecheck-probe-restored-1794652794174-3690192.log` records recovery. Confirmed the probe is absent and the worktree is clean. No package/config edits were needed for the probe.
- Criterion 3: the static test checks every script body and removed name/config. `check redirect-continuity: 0 implementation/check-redirect-continuity-1794652785330-3688740.log` records the fixtures-only invocation and 62 passed, 0 failed.
- Criterion 4: the static test checks removal plus Applied history, and the diff puts both changes in `eed335d93c`.
- Deliberate break: `check plan-test-skills-typecheck-switch-red: 1 implementation/check-plan-test-skills-typecheck-switch-red-1794652726440-3684509.log` records 0 pass, 4 fail against the pre-switch state. The test file is unchanged between its planning commit and reviewed head. The manual compiler probe also demonstrates the new coverage boundary failing deliberately.
- Required checks: `check cheap: 0 implementation/check-cheap-1794652818907-3690530.log`. Read its output, including completion of `skills:typecheck`. The completed leaf receipt `095db635-6578-447b-85a7-59c5a384c12c` in `issues/verify-runs.jsonl` records setup 0, cheap 0 and the reviewed head. Review invocation of `akrogon verify` exited 0 and printed `reuse receipt 095db635-6578-447b-85a7-59c5a384c12c tree=cb21d7458330e2c73431eb4e20636083147c5d5c`, confirming applicability under current configuration.

The report uses the planned commands. No proof-command correction, skipped planned case, disabled runner or stale test/helper proof was found. No covered operation was launched in review. There are no grants or paid/live launches to count; saved logs and timing rows account for the reported local checks. No abandoned capture pair is present. No red required check or known-red judgment applies.

## Test-Change trailers

`git log 5ea2048d4a2170ef7393c92f84f90259ecc8f613..HEAD` contains no `Test-Change:` trailers. Checked the path rule in akrogon's `src/test-files.ts`: the only matching changed path is the newly added `.claude/hooks/tests/skills-typecheck-switch.test.ts`. No existing test, assertion, fixture or recorded output was changed or deleted, so no trailer/source justification is missing. The new tests observe the manifest and filesystem directly, without mocking the unit under test.

## Merge ending: 2026-11-14

Attempt: `81129807-4bd3-473c-8201-87343518f0a7`.
Rebase target / built-on base: `5ea2048d4a2170ef7393c92f84f90259ecc8f613`.
Applied top and rejected tested head: `eed335d93c4167be6e943fc0d6d91d1b911dfc72`.
HEAD matches the applied top and the worktree is clean. No fetch, rebase, code edit or commit was performed by B.

The command's merge verification run `2c47a8fd-3f17-4498-b337-0fd2a4729533` completed red. Its receipt in `issues/verify-runs.jsonl` records setup 0 and command `bun run framework:verify`, exit 1, with log `implementation/check-verify-1794653556015-3709967.log`. Read that log through `akrogon log`. Cheap completed with exit 0. Core completed with exit 1. The hook runner ended with its own summary: 5187 pass, 9 skip, 1 fail across 345 files. Redirect fixtures passed all 62 cases.

Failing test: `verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names`, `.claude/hooks/tests/verify-aliases.test.ts:373–417`. Failure excerpt:

```text
"missingCheap": [],
"missingNames": [
  "test:redirect-continuity:tsc",
  "test:migrate-deploy-workers:typecheck",
],
"orphaned": [],
"unwired": []
```

Cause: the actual merge invocation supplies AKROGON_BASE, and the existing test compares base verification script names with the current manifest. Its missing-name loop treats both approved deleted tsc commands as lost coverage because their source files remain. The leaf's package.json deletions directly cause this failure. This is not an unrelated base red or an inconsistent run, so the unrelated-red retry/known-red path does not apply. The initial ready review missed this existing cross-check. Required merge verification is now blocking.

### Handed to A

Correct the existing verification-closure expectation for the two explicitly approved retired checks while preserving its protection against unintended losses. Source: brief What and criterion 3, design's approved block change and N4 correction, plan D2/D3. Keep the requested product removals. This is a test expectation correction, which merge-issue forbids B from making.

Reproduce on the rejected head using the narrow test command through `akrogon run-check`, with AKROGON_BASE equal to the built-on base above:

```text
bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts -t "framework:verify closure preserves fast steps, base verify files and base verify names"
```

The failed configured merge command was exactly `bun run framework:verify` (no additional arguments). A's repair must record the narrow reproduction red before the correction, its current green result after the correction, and required verification under the lifecycle rules. B did not rerun the full suite because this is a deterministic, leaf-caused expectation conflict requiring A, not a mechanical merge repair. No merge gate, push or broadcast was attempted.

## Re-check after check.fix: 2026-11-14

Prior reviewed/rejected head: `eed335d93c4167be6e943fc0d6d91d1b911dfc72`.
Prior and handed-off base: `5ea2048d4a2170ef7393c92f84f90259ecc8f613`.
Reviewed repair head: `61e4de2de191d4fce0d2ac89483f499280590db3`.
Verdict: **ready**. Previous merge finding resolved. No new Fixes, Nits or operator actions.

Read the current brief, design, plan, report and skill references. Independently computed the required range-diff through `akrogon run-check`: `check review-b-repair-range-diff: 0 implementation/check-review-b-repair-range-diff-1794653814652-4080763.log`, read back with `akrogon log`. Both earlier commits are unchanged; only `61e4de2de` is added. Reviewed its complete diff, limited to `.claude/hooks/tests/verify-aliases.test.ts`.

The repair excuses deleted tsc file-list steps when the project-based skills check remains reachable and its include patterns cover their surviving file arguments. This accepts the two deletions required by the brief/design while retaining the missing-name check for steps outside that coverage. It cannot excuse removal of skills:typecheck itself. Other file-coverage, unwired-test and closure assertions remain intact. The include-based treatment of the old test/live roots matches the design's explicit approval for those roots to leave type checking. No product behavior or documented behavior changed in this repair. Reopened the testing guide and hooks area documentation; no AREA.md changed.

Read the red reproduction, green reproduction, whole-file and criterion-rerun logs through `akrogon log`. `check verify-aliases-repro: 1 implementation/check-verify-aliases-repro-1794653728088-4064482.log` reproduces the two missing names on the rejected code. `check verify-aliases-repro-fixed: 0 implementation/check-verify-aliases-repro-fixed-1794653739352-4065574.log` passes the same narrow command after the edit. `check verify-aliases-full: 0 implementation/check-verify-aliases-full-1794653779498-4077976.log` runs all 30 cases successfully after the repair commit, including the originally failing case. The full run supplies current evidence beyond the filtered reproduction. `check skills-typecheck-switch-test-rerun: 0 implementation/check-skills-typecheck-switch-test-rerun-1794653747694-4066472.log` passes all four original criterion tests.

The report records the original failed merge command and output, rejected base/head, exact narrow reproduction command/arguments and base, repaired head and green results. No proof-command correction was made. Earlier typecheck, probe and redirect proofs remain applicable: the repair changes none of their product inputs, configs, lockfile or original criterion test.

Required leaf verification receipt `c3aafa06-de65-4c60-8d2d-58b59ef4b8d6` records the repair head, setup 0 and cheap 0. Read `implementation/check-cheap-1794653771075-4066604.log` through `akrogon log`; skills:typecheck and the cheap chain complete successfully. The full merge suite has not been rerun since repair and remains for merge. Timing rows match the reported local proof runs. No covered operations, paid launches or abandoned captures require action.

Test-Change trailer in the repaired range:

```text
Test-Change: .claude/hooks/tests/verify-aliases.test.ts corrected expectation; merge run 2c47a8fd-3f17-4498-b337-0fd2a4729533 output flagged the two approved retired names test:redirect-continuity:tsc and test:migrate-deploy-workers:typecheck as missingNames (real output)
```

Accepted: this is an existing test path under src/test-files.ts's rule. The trailer cites the actual merge failure, and brief criterion 3 plus the approved design contradict the old requirement to retain these two names. No other test path changed in repair. HEAD is the reviewed repair commit and the worktree is clean.
