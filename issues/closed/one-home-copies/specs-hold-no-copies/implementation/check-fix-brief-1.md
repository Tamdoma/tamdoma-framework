## 1. Goal

Fix F1, D3–D4: selected writer rewrites re-spec the unit, then batch-lane must publish the current ordered source paths for the rewrite and subsequent repairs. The pre-cutover manifest row has voice and research only; the read gate blocked the service record declared by the new spec.

## 2. Acceptance criteria

1. A selected write-batch rewrite emits current deduplicated voice, non-null VoC and record paths from the spec and stores that exact list on the selected manifest row. Other worker/lane behavior, old specs without the current record-path contract, and already-aligned rows remain unchanged.
2. Keep D4's existing init-manifest voice-prefix halt and batch refusal behavior. Other rows stay the same with current outcomes; repair already reads the persisted row. Do not change outcome hashing or inputs/context_paths.
3. The tests A added are red before this change and pass afterward. Existing cases also pass.

## 3. Read first

Read your SKILL folder's ponytail reference at /home/ivan/.pi/agent/skills/implement-issue/ponytail.md, plus batch-lane.ts emitDeclared, rewrite and reconcile; unit-outcomes.ts requestIdFor and transferInventory; init-manifest.md Rewrite Mode; batch-lane-rewrite.test.ts.

## 4. Owned files and interfaces

Wave 1, no prerequisites except A's tests. Worktree /home/ivan/.akrogon/worktrees/framework/specs-hold-no-copies-u1, created at f6e985466caf326071b58f85dbe5fe8c74501873. Own only .claude/skills/_shared/scripts/batch-lane.ts and .claude/skills/write-content/subroutines/prep/init-manifest.md. No shared test resource with u2. Use existing source assembly factored from reconcile --add. The current writer spec has `inputs.record_paths`; other lane specs may be Markdown. Pass the update into rewrite item building and reuse emitHandoffs afterStage to persist only after validation and fit, before emitting handoff files. requestIdFor hashes source_paths, so stage the successor manifest and use existing transferInventory (skip selected ids) before replacing the published manifest. See reconcile for staging and cleanup. No new command or extra model step.

## 5. Do-not, reasons and exceptions

No test, fixture, unrelated cleanup or paid fixture launch. If a test expectation is wrong, return its evidence to A, don't change it. Keep all commands unattended. No sleeps, polling, editors or confirmation, and wait for command exit. Reformulate harness denials without bypassing credentials, environment or grants. Never read or name a secret env file. Never use git stash: worktrees share it. If needed use a separate base worktree or commit WIP then soft-reset to the creation SHA and return one commit. Never stop by process name. Do not start more agents.

## 6. Ordered steps

1. Trace the existing emitter and transfer path, then make the minimal write-batch-only refresh.
2. Correct the init-manifest's stale statement that reconcile owns every later row change, preserving the voice check. Describe the selected-source refresh owned by rewrite, not a second prep write.
3. Run §7 and commit. Expected size: two files, under 12 turns.

## 7. Commands

`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, then `akrogon run-check --name check-fix-specs-rewrite-worker -- bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts ./.claude/hooks/tests/batch-lane-reconcile.test.ts`. No full verify.

## 8. Done-when, evidence and report

Commit only owned files and add the commit ID here. A reads the kept run-check log before picking. Report with `hc send t3v5 "<commit and brief or blocker>"`.

Commit `042843eb10ab7ae16bcd79103b33dd411018d9a0`

Changed files and reasons

- `.claude/skills/_shared/scripts/batch-lane.ts` shares ordered, deduplicated source assembly with reconcile. Selected writer rows with stale paths use the refreshed list in their handoff and manifest. Publication follows validation and fit and carries current outcomes for unselected rows.
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` documents the dispatch-time refresh and retains the voice-prefix halt.

Tests run and results

- Frozen install with the §7 lock and copyfile backend passed.
- Both §7 suites on the base had 16 passes and one fail. The new regression received `[]` instead of the service record path. [Before log](check-check-fix-specs-rewrite-worker-before-1795656951574-2804479.log)
- Both §7 suites with the repair had 17 passes and zero failures. [After log](check-check-fix-specs-rewrite-worker-1795657033963-2840180.log)
- `git diff --check` passed. The commit contains only the two owned files and the worktree is clean.

Known limitations

- No known defect in the assigned repair.

Unverified criteria

- The targeted tests do not directly exercise the live prep voice-prefix halt or the non-writer lane. The existing halt text remains intact, and the refresh is gated to `write-batch`. Full verification and paid fixture launches were outside this assignment.

