# U2: posttool close commit — `posttool-core.ts`

## 1. Goal

Implement plan D5 for the posttool auto-advance site: `checkedProgression` returns the closing roots with the `advanced` result, and `processBlueprintProgression` runs `commitPhaseClose` after `withProgression` returns. Only `.claude/hooks/posttool/posttool-core.ts` changes.

## 2. Acceptance criteria

- `CheckedProgression`'s advanced variant carries `closingRoots: string[]` (add the field only to the advanced variant; other variants unchanged).
- In `checkedProgression`'s advanced branch: `const closingRoots = advancement.to === 'completed' ? collectClosingRoots(state, progression.blueprintName, progression.phases, advancement.to) : deleteBlueprintPhaseRecords(state, progression.blueprintName, progression.phases, advancement.to);` — i.e., replace the existing `if (advancement.to !== 'completed') deleteBlueprintPhaseRecords(...)` with the captured call, and collect without deleting for `completed`. Return `closingRoots` on the advanced result.
- In `processBlueprintProgression`, after `runProgression()` returns and only when the outcome status is `advanced`, call `commitPhaseClose` on BOTH paths (the lease-owner path `result.value` and the direct path), wrapped in try/catch that logs `[phase-close] commit warning: <msg>` to stderr, placed before `emitCheckedProgression`.
- `commitPhaseClose` args: `blueprint: progression.blueprintName`, `step: outcome.from`, `index: progression.matchedIdx + 1`, `total: progression.phases.length`, `roots: outcome.closingRoots`, `commitKey: 'phase-close:' + progression.blueprintName + ':' + outcome.from + ':' + enteredAt` where `enteredAt` is the phase-entered timestamp for this visit — read how U1 named it in `hook-state-checkpoint.ts` (`commitPhaseEnteredAt`, from `snapshot.phaseEnteredAt`); expose the same value on the advanced result only if needed, or use `progression.matchedIdx`-stable key — CHECK what `checkedProgression` has in scope (`enteredAt` variable exists there; return it as `commitPhaseEnteredAt` on the advanced variant to match U1's convention).
- Import `commitPhaseClose` and `collectClosingRoots` via the existing imports (`hook-state-checkpoint`/`step-commit` modules are already imported in this file — extend them).

## 3. Read-first

- `.claude/hooks/posttool/posttool-core.ts` — `CheckedProgression` type (~372), `checkedProgression` (~390–513, the advanced branch ~460–513), `processBlueprintProgression` (~560–585)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `collectClosingRoots`, `GateTransitionOutcome.closingRoots`/`commitPhaseEnteredAt`, the `resolveGateTransition` commit block (~692) — copy that call's shape
- `.claude/hooks/infrastructure/step-commit.ts` — `commitPhaseClose` signature (~600–685)
- `plan.md` at the leaf folder root (D5)

## 4. Change list

Owns ONLY `.claude/hooks/posttool/posttool-core.ts`.
Prerequisite: U1 landed (0a3f8a3845 — your worktree is created from it; `commitPhaseClose`/`collectClosingRoots` already exist).
Shared test resource: `.claude/hooks/tests/phase-close-commit.test.ts` P1–P3 exercise you; do NOT edit tests.
Creation commit: 0a3f8a3845.

## 5. Do-not, reasons and exceptions

- Do NOT edit any other file (advance-phase.ts is U3's; test files are U4's; hook-state-checkpoint.ts is landed).
- Do NOT run git inside the state callback — roots leave as a return value; the commit runs after `withProgression` returns. This is the core constraint of the leaf.
- Do NOT run `git stash` — shared stash. WIP commit + `git reset --soft <creation commit>` instead, then one final commit.
- Mismatch, don't improvise: if the advanced result type doesn't accept the field cleanly, return a mismatch with evidence — exception is a revised brief from A.

## 6. Ordered steps

1. Extend the advanced variant of `CheckedProgression` with `closingRoots` (and `commitPhaseEnteredAt` if needed for the key).
2. In `checkedProgression`, capture the delete/collect result as `closingRoots` and return it.
3. In `processBlueprintProgression`, add the guarded `commitPhaseClose` call on both paths before `emitCheckedProgression`.
4. `bun run hooks:typecheck`; run targeted tests below — P1, P2, P3 should go green; P5 stays red (U3).

Advisory: 1 file, ~15 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` missing.
- `bun run hooks:typecheck`
- `akrogon run-check --name u2-tests -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/phase-close-commit.test.ts`

Expect P1–P3 green. If P1's gate half fails at `out-gate`, check that the checkpoint-site commit landed in U1 (it did — look for `commitPhaseClose` call in `resolveGateTransition`) and report the failure line, don't patch around it.

## 8. Done-when, evidence and report

Done when: typecheck clean; P1–P3 pass; P5's only failure is the `out-par` output_dir assertion (U3's manifest union). Commit once: `feat(phase-close-commit): commit closing roots on posttool advance`. Return the SHA.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
