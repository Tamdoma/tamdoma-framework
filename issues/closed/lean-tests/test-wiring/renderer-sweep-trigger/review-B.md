# Review B

2026-12-04, initial check.review.

Base: `2aa27fdba9ea400d3b237ce8c120acc5cb668f0d`.
Reviewed head: `32b9f2a897b29989a341e16784ffc6d98c00fcb4`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/renderer-sweep-trigger`.

Reviewed all four changed files against the brief, design, plan D1–D9 and implementation report. Initial review was blind. No peer review was read, no peer was contacted, and no branch file was changed.

## Findings

No Fixes or Nits found within the leaf's contract. No operator actions.

The gate matches the planned runtime/base/diff decisions, computes transitive imports from the current source, resolves the live REPO/SKILL_DIR/realRepo join forms, and forwards the sweep child's exit status. The variable-only phase import belongs to run-fixture-network's main path, which this sweep does not execute. Dependency changes and non-imported data inputs are the plan's explicitly recorded scope limitations, not missing implementations of the locked triggers.

The criterion-6 split preserves all newest-version assertions and the earlier-version loop's assertions. The package change preserves the current binding suite and satellite fixture scheduling. The expectation directory includes seed pins, which are expectation inputs read by the runner, consistent with the trigger's purpose.

No documented behavior changed. Read `docs/reference-index.md`, `.claude/guides/testing.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md` and the renderer `SKILL.md`. None describes unconditional scheduling of the frozen sweep. No `AREA.md` is in the reviewed diff.

## Verification evidence

Read the cited output through `akrogon log`, including the criterion proofs indexed in `implementation/report.md`.

- E1: Criteria 1–2: the renderer-prefix, expectation-file, direct-import, deep-import and dynamic-import records each show the matching run decision and the complete real sweep, including current-source reproduction and both scenarios. Representative: `implementation/check-c2d-tree-hash-dynamic-1796412743252-618578.log`.
- E2: Criteria 3–4: `check-c3-runtime-missing-one-1796412801691-624677.log` names only version 1.19.0 for the injected runtime. Its real-runtime control skips. All three `check-c4*` records show exit 0 and exactly one stdout line naming the base. Diagnostic notes are on stderr as D5 permits.
- E3: Criterion 5: the unset-base, unknown-ref and independently failing-git records run the full sweep successfully. The 5c fixture substitutes a git executable returning 128 for the planned missing-object injection. This retains the separate valid-base/diff-failure case and the same product command and sweep. It does not filter or weaken any test. The kept `diff-failed` decision and complete sweep establish the required observable result.
- E4: Criterion 6: `check-c6a-loop-skips-unchanged-diff-1796413083992-736818.log` records two passes and 11 assertions with the earlier loop skipped. Committing the same earlier-renderer corruption makes `check-c6a-loop-catches-committed-drift-1796413099247-743902.log` fail on that version's closure hash. `check-c6b-broken-binding-fails-1796413207860-789135.log` has four live-source binding failures and eight passes, including the frozen-bundle controls. The broken binding retains the old schema origin in emitted output, supporting the recorded cause.
- E5: Current-head setup and cheap-check output are present in `check-setup-1796413237502-790481.log` and `check-cheap-1796413275621-790481.log`. Cheap includes 372 wiring passes, zero wiring failures and the satellite fixture-network completion. The report records the green leaf receipt for the reviewed head. No configured test or runner was skipped, filtered or disabled by this diff.

All proof records postdate assembly of the reviewed implementation. The recorded refresh changed no leaf file. The planned criterion-6 filter selects both split tests and was also run after cherry-pick (`check-pick-u3-changed-tests-1796412404050-579511.log`). No paid proof was launched. No live grant is needed for these local records. The full configured check was not repeated because its current-head evidence exists.

## Test-Change trailers

Enumerated `git log --format='%H%n%B' 2aa27fdba9ea400d3b237ce8c120acc5cb668f0d..HEAD` and applied the installed `src/test-files.ts` path rule.

- `20f2d950335537fc46bad4321fa6cbd8b6840bd6`: `Test-Change: .claude/hooks/tests/verify-on-demand.txt renderer-sweep-trigger leaf (design D6): on-demand list gains record-expectations.ts so the sweep script can leave verify while its file stays invocable; no existing expectation changed`. Accepted: design's owned on-demand entry and plan D6 require this addition.
- `32b9f2a897b29989a341e16784ffc6d98c00fcb4`: `Test-Change: .claude/skills/dev-render-satellite/test/site-address-binding.test.ts renderer-sweep-trigger leaf (design leaf architecture): criterion-6 earlier-version closure loop moves behind the sweep gate decision; newest-version assertions unconditional; no existing expectation changed`. Accepted: brief What and design Leaf architecture explicitly require this move. Existing assertions remain intact.

The new gate is under `scripts/`, not a test-classified path. Its commit needs no Test-Change trailer. No existing fixture, expected value or recording changed.

## Additional current-head check

Command: `akrogon run-check --name review-b-binding-file -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && bun test ./.claude/skills/dev-render-satellite/test/site-address-binding.test.ts'`.

After waiting for the other leaf's land lock, the command completed on the unchanged reviewed head. `check review-b-binding-file: 0 implementation/check-review-b-binding-file-1796414508603-1518946.log` (read back with `akrogon log`): 12 pass, 0 fail, 90 assertions, 3.98 seconds. The earlier-version loop skipped and all newest-version binding and closure cases passed. This supplies a direct green control for the full-file broken-binding record, beyond the planned criterion-6-only green.

`git diff --check` is clean and the branch worktree remains clean. No temporary helpers were created.

## Verdict

`ready`. All six done-criteria have sufficient current evidence. No repair is requested.
