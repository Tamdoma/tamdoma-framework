# Brief W1-U1: advance-phase seam + phase-advance split

Worktree: /home/ivan/.akrogon/worktrees/framework/hook-replays-u1
Leaf plan: read `plan.md` in the leaf folder (decisions D1, D3, D5) — the binding facts are copied below.

## 1. Goal

Cut `.claude/hooks/tests/phase-advance-replays.test.ts` (currently ~45.7 s summed, 54 tests, ~120 spawned bun children) so that every outcome it proves through `decide()` is asserted in-process, while the process boundary itself keeps real spawned runs. Land the minimal product export the plan requires. (D1, D3, D5.)

## 2. Acceptance criteria

1. `advance-phase.ts` exports `decide(args: CliArgs, state, snapshot, content)`, `CliArgs`, and `AdvanceDecision`; `main()` behavior, exit codes and printed strings are byte-identical — verified by the kept spawned tests.
2. `.claude/hooks/tests/phase-advance-decisions.test.ts` (seed exists, currently red) holds in-process `withLeaseLock(null, () => withProgression((s,snap,c) => decide(args,s,snap,c)))` cases covering every outcome class the old file proved through the CLI: each refused message class, `advanced` transitions incl. manifest/gate/cohort-last-member/TTL/accept-seeded, `cohort-waiting`, `already-left`, checkpoint-gate-refused close, enter-blueprint selection cases (via exported `enterBlueprintChecked`), bind trio, offer-walk family, registry cases, effort deferral cases that decide() itself covers.
3. `phase-advance-replays.test.ts` keeps ONLY the spawned runs whose subject is a process boundary: usage exit-2 (`--at` with no value), the `[step-commit]`/advance stdout lines, the two real-concurrency races, the checkpoint-approval spawned pair, one record-residue-acceptance CLI run (arg parsing is `main`-only), one effort-evidence-reconcile pair (reconcile `main` is private), and one spawned posttool/stop pair proving forked-receipt→stop→advance wiring (stopAgent progression is `advancePhaseFromSnapshot`, not `decide`).
4. Criterion 1 coverage: report maps every deleted spawned case to the named new in-process test (or the kept spawned test) that asserts the same outcome.
5. The two files together take ≤ ~8 s in a `bun test` run (seed + rewritten file); old file's kept spawned tests stay green.
6. Each kept spawned test is shown red on one deliberate product break, reverted; each new in-process case group gets one deliberate `decide` break shown red, reverted. Record break + revert in report.

## 3. Read-first list

- `.claude/hooks/tests/phase-advance-replays.test.ts` (the whole file — you are shrinking it; reuse its seeding helpers verbatim where they still apply)
- `.claude/workflow/scripts/advance-phase.ts` (decide :682, main :856)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (:563 withProgression, :757 enterBlueprintChecked, :898 advancePhaseFromSnapshot)
- `.claude/hooks/infrastructure/session-lease.ts` (`withLeaseLock`)
- `.claude/hooks/infrastructure/residue-triage.ts` (:186 `applyAnswerToState` — seed accepted dispositions for accept-path tests)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (:16 setRepoRootOverride, :21 resetRepoRootCache, :64 detectRepoRoot)
- `.claude/hooks/tests/phase-advance-decisions.test.ts` (committed seed — extend it; do not add cases to it that change its seed expectations)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files this unit owns (others must not touch them):
- `.claude/workflow/scripts/advance-phase.ts` — add `export` to `decide`, `CliArgs`, `AdvanceDecision`. Nothing else changes.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — extend with the full outcome table.
- `.claude/hooks/tests/phase-advance-replays.test.ts` — delete every case whose decisive action is a `decide()` call or whose assertions an in-process call proves; keep the spawned boundary cases listed in criterion 3.

`decide` signature: `(args: CliArgs, state: HookStateData, snapshot: WorkspaceStateSnapshot, content: string) => ProgressionOutcome<AdvanceDecision>` — call it inside `withProgression` exactly as `main` does (advance-phase.ts:867-868). State seeding: the old file's `setHookField`/`writeState`/`blueprintState` helpers write files directly — copy them (or extract to a shared sibling helper under `.claude/hooks/tests/harness/` if both new files need them; check whether `harness/state-fixtures.ts` already has them before writing a second copy — reuse it if it does).

In-process root pinning (D3): `setRepoRootOverride(TEMP_ROOT)` before infrastructure reads, `resetRepoRootCache()` in finally; env `CLAUDE_PROJECT_DIR`+`TAMDOMA_TEST_SPEC_ROOT` set at module top as the seed shows. `bun test --isolate` runs each file separately, so module-level pinning is safe within a file.

Must land first: nothing. Consumes the synthesis-seeded decisions file (red today).

## 5. Do-not, reasons and exceptions

- Do not export anything else from advance-phase.ts (`handoffUnitIds`, `pendingRefusals`, `triageRefusals`, `checkManifestRule` are already exported; leave the rest private) — the design allows exactly this one seam.
- Do not export `advancePhaseFromSnapshot`, `applyDeferredProgression`, or touch `enter-blueprint.ts`/`record-residue-acceptance.ts` internals — locked interface; spawn instead or seed via `applyAnswerToState`. A test that needs a forbidden export returns a mismatch.
- Do not weaken or rename existing assertions — deleted coverage must appear in the mapping table.
- Do not run `akrogon verify`/`phase`; do not edit files outside the owned list — shared files are A's.
- Restated: scope and interface changes are mismatches returned to A with evidence, never self-authorized.

## 6. Ordered steps

Advisory: ~3 files, under 60 turns.

1. Add the three exports to `advance-phase.ts`. Run the seed test → its `decide is not a function` red must go green. (Criterion 1)
2. Inventory the old file's 54 tests against the retained-outcome table in plan.md; write the in-process cases into the decisions file, reusing/copied seeding helpers. Each old case's outcome maps to a named new test or a kept spawned case. (Criteria 1,2)
3. Slim the replay file to the kept spawned list; run it → green. (Criterion 3)
4. Deliberate breaks: flip one `decide` refusal (e.g. drop the `pendingRefusals` gate) → a new decisions case must go red; stub `parseArgs` → usage exit-2 spawned case must go red; record both, revert. (Criterion 6)
5. Time both files: `bun test` each, sum ≤ ~8 s target.

## 7. Commands

- `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts`
- `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts`
- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first if node_modules is absent in the worktree.
- `tsc --noEmit -p tsconfig.hooks.json` if the export touches types (it does — run it).

## 8. Done-when, evidence and report

Green both files + typecheck, coverage mapping table (old case → new test or kept spawned case), pasted timings, deliberate-break evidence noted. Commits: product export may land with test changes; each commit touching an existing `tests/` file carries `Test-Change: <path> <source and reason>` per the trailer rule (added cases to `phase-advance-decisions.test.ts` count — cite "hook-replays plan W1-U1").

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
