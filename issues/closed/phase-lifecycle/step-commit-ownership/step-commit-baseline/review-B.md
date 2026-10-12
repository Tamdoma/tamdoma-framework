# Review B — check.review

Base: `1b8d3a4373f3a6b898d1634b330a83ac5465a056`
Reviewed head: `b711abe73cda98900308bb41cb18c85763d2af9c`
Verdict: **fix**

Initial blind review. Debate is disabled, so positions/rebuttal artifacts are absent as expected. No peer review read. No code edits or commits made.

## Fixes

### F1 — Empty declared roots freeze the entire repository

Location: `.claude/hooks/infrastructure/step-commit.ts:103–111`.

Realistic source: normal admitted skills whose declared deliverable directory is under the excluded `.spec/` namespace. The shipped `.claude/skills/test-audit-design-impeccable/kit/handoff.example.json` declares `/.spec/workspaces/<workspace>/deliverables/testing/test-audit-design-impeccable/`; `.claude/skills/admin-design-mini-blueprint/SKILL.md:106` also instructs a `.spec` deliverable directory. `resolveStepOutputs` correctly removes these roots. With git automation enabled, admission persists a valid baseline with `roots: []`. Verified completion calls `freezeStepOutputs`, which invokes `git status --porcelain -uall --` without any pathspec, returning every changed file in the repository. `classifyFrozen` treats those paths as newly owned because the baseline entries are empty. The commit caller then commits unrelated operator files.

Consequence today: a successfully completed skill with only excluded outputs can commit all unrelated non-blocklisted modifications and untracked files, including files already dirty before admission. This recreates the ownership defect at repository scope. It violates the brief's declared-output ownership boundary, design's `.spec/` exclusion, and D1/D4 scoped baseline/freeze contract.

Observed real git probe on this head, using a disposable temp repository, real `openDeclaredOutputAuthority`, `freezeStepOutputs`, and `commitStepOutputs`, with a `.spec/out` deliverable and an unrelated `unrelated.txt`:

```text
{"roots":[],"frozen":[{"path":"unrelated.txt","sha256":"ae0c827fa6b5da8c4b65dcc9820dd02e108f0838a67fd189f208f159d677edd5","state":"commit"}]}
[step-commit] committed 7075123: review: done
{"outcome":"committed","committed":true,"sha":"7075123558cc4b07ef5dd45d3993d66d6bd47aa5","holds":[]}
git show --format= --name-only HEAD:
unrelated.txt
```

Probe exited 0 and its temporary repository was removed. Preserve the empty ownership set through freezing instead of calling unscoped status. Add a regression at the admission/freeze boundary, proving unrelated files remain uncommitted for excluded or absent declared roots.

### F2 — Captured-baseline failures have no acceptance test

Criterion: brief C6, baseline cannot be captured or read must hold with its reason and never commit unproven files.

`step-commit-baseline.test.ts` C6 removes the baseline entirely from an otherwise admitted record. No case exercises `baseline.error` from a git or content-read capture failure. The report maps that missing-record test to the full C6 result and says no criteria are unverified. Removing the `baseline.error` handling from freeze/source selection would leave the existing C6 case green. This is a blocking acceptance-test gap under the review test rule, rather than an additional edge case.

Add the smallest real-boundary proof of a capture/read failure during admission, then completion after the failing condition is removed. Assert the persisted capture error produces a reasoned hold, no candidate commits, the index/worktree stay intact, and progression remains unchanged. Record current proof and the required deliberate break for this new failure-handling behavior. No production defect in the currently exercised `baseline.error` branch is claimed.

## Verification

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0.
- Planned acceptance command `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts`: 7 pass, 0 fail on reviewed head.
- `bun test --isolate ./.claude/hooks/tests/step-commit.test.ts ./.claude/hooks/tests/step-commit-disposition.test.ts`: 18 pass, 0 fail.
- An initial combined invocation without `--isolate` produced fixture-cache cross-file failures (13 pass / 12 fail). It was an invalid harness combination, not a configured check failure. The planned single-file acceptance command and the repository's documented isolated mode both pass.
- Implementation report supplies current-head typecheck, parity, contracts and full selftest results. No source changes were made after those runs. The changed-test run is reported red and its single-child retry is green. That child retry does not prove the identical whole `test:changed` command passed. Repair must supply the full configured checks on its repaired head; this review does not claim that red is known-red.
- No merge checks run. No AREA.md changes, no lesson removals, and no operator actions.

## Documentation and scope

Read the validation page describing step commits, the shipped handoff/phase-plan instructions cited in F1, reference-index pointers, brief/design/plan and report. The validation sentence accurately describes the intended hold contract, but F1 breaks its ownership claim for empty roots. Other caller rewiring follows the planned frozen-list contract, including the intentional removal of manifest candidacy derivation. Baseline and commit helpers preserve existing literal-pathspec and unrelated-index behavior in passing tests.

## Test-Change trailers

Test-Change: .claude/hooks/tests/git-ops.test.ts -uall lists every untracked file instead of the collapsed dir entry
Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts a step_commits key is marked only after a real commit; the repo-less fixture asserts the close ran its commit attempt instead
Test-Change: .claude/hooks/tests/step-commit.test.ts commitStepOutputs contract: outputPaths → files + held outcome; step_commits marks only after a real commit
Test-Change: .claude/hooks/tests/step-commit-disposition.test.ts commitStepOutputs contract: outputPaths → files + held outcome; step_commits marks only after a real commit
Test-Change: .claude/hooks/tests/dispatch-outcome.test.ts commitStepOutputs contract: outputPaths → files + held outcome; step_commits marks only after a real commit
Test-Change: .claude/hooks/tests/effort-failures.test.ts commitStepOutputs contract: outputPaths → files + held outcome; step_commits marks only after a real commit
Test-Change: .claude/hooks/tests/effort-evidence-reconcile.test.ts commitStepOutputs contract: outputPaths → files + held outcome; step_commits marks only after a real commit
Test-Change: .claude/hooks/tests/subagent-stop-completion.test.ts commitStepOutputs contract: outputPaths → files + held outcome; step_commits marks only after a real commit
Test-Change: .claude/hooks/tests/step-commit-baseline.test.ts git() helper trim() stripped the porcelain XY leading space so " M path" assertions could not match; status reads gain -uall so per-file paths are asserted instead of collapsed directories
Test-Change: .claude/hooks/tests/step-commit-baseline.test.ts real git output — porcelain without -uall collapses an all-untracked directory to "?? out-c6/", so the assertion names the collapsed prefix

Judgment: the signature and commit-key replacements cite D5/D6 and match the repo-less fixtures. The per-file porcelain changes cite actual git output and D1's `-uall` contract. The baseline helper correction preserves the leading porcelain status byte rather than weakening the expected behavior. The new baseline test file was absent on the target base, so its creation needs no old-file trailer. No missing trailer found under the installed `src/test-files.ts` path rule. Existing assertions remain covered by the frozen-contract tests, subject to F1/F2 above.

## Nits

None recorded. No reusable Nit requires a lesson entry before this fix verdict.

## 2026-10-12 — check.repair B

Reviewed starting head: `b711abe73cda98900308bb41cb18c85763d2af9c`.
Repaired head: `df2ae6a06`.

### Repaired

F1 (same finding in A and B): empty output roots now yield an empty status result, so freezing persists `frozen: []` without invoking unscoped git status. The common state mutation and overlap classification remain unchanged.

- Reproduction commit: `02ec10cb6`, adding one parameterized regression for both absent declared outputs (admitted log-type skills) and excluded `.spec/` declared outputs (the shipped audit/mini-blueprint handoffs cited in review). The test drives real admission and completion with an unrelated operator file already present, asserting no frozen candidates, unchanged HEAD, unchanged unrelated status/content, and unchanged index.
- Fix commit: `df2ae6a06`, three added lines and one removed line in `freezeStepOutputs`.
- Before fix: `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts`, exit 1, 7 pass / 2 fail. Both F1 cases froze and committed unrelated operator files. Evidence: `implementation/repair-B-F1-red.log`.
- After fix: identical command, exit 0, 9 pass / 0 fail, 73 assertions. Evidence: `implementation/repair-B-F1-green.log`.
- The final reproduction's status assertion scopes to the operator file. During test development, comparing all untracked paths also observed the legitimate `.spec/orchestrator/.hook-state.json.bak` created by completion; that assertion was corrected before final red/green evidence and the reproduction commit was finalized.

### Handed to A

F2 — missing C6 capture-failure acceptance case and its deliberate-break proof. The check.repair rules hand missing planned units to A and allow B to write only its own bug-reproduction test. This is a missing case in the existing real-boundary test harness, not missing evidence machinery. B leaves plan/design and this unimplemented acceptance case unchanged. A must add the capture/read-failure case and update the implementation report's current evidence.

### Verification

C1–C5 and the existing C6 missing-baseline scenario pass through the planned acceptance command above. C6 capture-error coverage remains explicitly open under F2. All configured checks are being run on `df2ae6a06`; final exits and exact commands will be recorded below from `implementation/repair-B-checks.json`. No merge checks run. No operator actions or new scope added.

### Final configured check results

Repaired head: `df2ae6a06dc0c8dc21aa7d3a33f87a5bc6019188`. Every configured check completed with exit 0:

- `parity`: exit 0; `implementation/repair-B-check-parity.log`.
- `contracts`: exit 0; `implementation/repair-B-check-contracts.log`.
- `test`: exit 0; `implementation/repair-B-check-test.log`.
- `test_changed`: exit 0; `implementation/repair-B-check-test_changed.log`.
- `selftest`: exit 0; `implementation/repair-B-check-selftest.log`.
- `cheap`: exit 0; `implementation/repair-B-check-cheap.log`.

Exact command arguments and log paths: `implementation/repair-B-checks.json`. The full `test_changed` check passed, replacing the earlier incomplete same-command retry evidence. No comparison/base run needed in this pass. All available done-criterion tests pass; the missing C6 capture-failure case remains F2, handed to A. Destination requested: `check.fix`.

## 2026-10-12 — check.review B after check.fix

Verdict: **ready**.
Prior reviewed base/head: `1b8d3a4373f3a6b898d1634b330a83ac5465a056` / `b711abe73cda98900308bb41cb18c85763d2af9c`.
Handed-off and reviewed base/head: `bd562668dea904aad6bb1f9124801dcd6b7334a3` / `9ac6e93c798e0c7a43cd64f58ef172c1ba64d4e3`.

### Repair scope and findings

Computed `git range-diff 1b8d3a437..b711abe73 bd56266..9ac6e93c` independently. The original eight commits match except the U2 import hunk's unchanged context now includes `VerificationDisposition` from main. The three added commits are B's empty-root reproduction/fix (`b820b23f0`, `09afb4a9f`) and A's C6b test (`9ac6e93c7`). Compared B's pre-refresh repair with its rebased equivalent: the repaired step-commit source and baseline test file are identical before the C6b addition. Main's independent commits were not reviewed as repairs. No conflict resolution or additional production change introduced by refresh.

- F1 resolved: the empty-root path never invokes unscoped git status and persists an empty frozen list. Both no-output and excluded-output regressions pass and prove unrelated file status/content, HEAD and index remain intact.
- F2 resolved: C6b uses a real permission-denied content read at admission, restores file access, and completes through the real boundary. It observes the persisted capture error and frozen_error, unchanged HEAD/index, both declared files still untracked, and successful completion finalization. Existing C2 separately proves hold does not stop blueprint progression. A records a deliberate removal of the freeze-time capture-error guard producing a red C6b test, then restoration producing green. The test addition follows the updated C6 proof row. No existing expectation was changed.
- No new blocking defect introduced by the repair. No Nits, operator actions, AREA.md changes or lesson removals in this repair scope. Existing validation documentation's ownership/hold contract now matches the repaired empty-root path.

### Current verification

- Frozen-dependency setup and `akrogon guard own-modules`: exit 0.
- `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts` on reviewed head: **10 pass / 0 fail**, 84 assertions.
- A's current-head report records successful typecheck, parity, contracts and full `test:changed` on refreshed base `bd56266`. New test/helper code has not changed since those runs.
- A's full `bun run hooks:selftest` failed with three non-leaf units plus the checkout guard's gained ignored entries. Its two-file retry did not establish a whole-command pass. B preserved the full first log under `implementation/recheck-B-selftest-first.log`, wrote the comparison record before retrying, and ran that identical whole-folder command once on the same head. Retry: **exit 0, 3724 pass / 0 fail**, checkout guard passed. Disposition: **inconsistent**, no base run or base-defect claim. Both unit and stage outcomes and log references are in `implementation/recheck-B-selftest-comparison.yaml` and its Markdown companion. This supersedes the narrower retry as verification evidence.
- Full configured `cheap` command through `akrogon run-check`: exit 0 on reviewed head, including current typechecks/parity/contracts and the remaining cheap gates. No merge checks run.

### Repair Test-Change trailers

- `b820b23f0`: `.claude/hooks/tests/step-commit-baseline.test.ts`, review A/B F1's real admitted log-only/.spec-output source. Accepted as the reproduction for the fixed ownership bug.
- `9ac6e93c7`: `.claude/hooks/tests/step-commit-baseline.test.ts`, new case in existing file with no old expectation changed. Its commit body cites review F2's missing capture/read-failure acceptance proof. Accepted.

No code edits or commits during this re-check. Requested next phase: merge.

## 2026-10-12 — merge B, attempt 37ddc822-7d86-45ca-a09d-976e15eab2f3

Applied stack verified: holder only, no carried members. HEAD equals the prompted top `9ac6e93c798e0c7a43cd64f58ef172c1ba64d4e3`; worktree clean. Refreshed AKROGON_BASE from config: `bd562668dea904aad6bb1f9124801dcd6b7334a3`. No fetch, rebase or commit in this applied-top pass.

All six configured checks are named in merge_covers, so the filtered set is the single configured merge check `verify`, executed through `akrogon run-check` with frozen install, ownership guard and `bun run framework:verify`. Full output: `implementation/merge-B-37ddc822-verify.log`; exact argv and terminal result: `implementation/merge-B-37ddc822-result.json`. Verification is running; no tested stamp or push requested yet.

Completion context gathered: step-commit-ownership ISSUE.md names only this leaf; phase-lifecycle EPIC.md still has other open issue leaves. The leaf brief explains the #224 ownership defect and its six scoped-commit/hold outcomes. No other carried member can finish a completion owner in this attempt.

### First merge verify result

Configured `verify` exited 1, complete, on the exact prompted top. The only failing test unit is `test:playback-probe` / `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` / `pause persistence observes the page re-entry callback inside the window`. The browser output was `paused:true`, `resumed:false`; the IntersectionObserver callback did not re-enter within the expression window. Inspected this real-browser fixture's input/timer path and the whole leaf changed-file list: neither browser/playback code nor its inputs are touched, and this test does not call the changed skill/git machinery. No plausible cause in the leaf diff. Other `[FAIL]` strings belong to deliberate negative fixtures in stages completing successfully.

Before retrying, wrote `implementation/merge-B-37ddc822-compare.md` with command/args, scope, revisions, material conditions, first exit/log and unit evidence. Running exactly one retry of the same full configured `verify` command. The test-created untracked Python cache was removed to restore the first run's clean worktree conditions. No narrower child retry and no code change.

### Merge verify retry result

Same full configured command, args, cwd, scope and unchanged top: exit 0, complete. Playback timing test passes and all framework verification stages pass. Disposition: inconsistent; no base run and no known-red/base-defect claim. Attempt-bound comparison: `implementation/merge-B-37ddc822-compare.yaml`, with first/retry logs and per-unit outcomes. Both command argv/results are preserved in the corresponding result JSON files. Removed the test-created Python cache after completion; no code changes or commits. Requesting tested stamp with this comparison, then the command-owned push.
