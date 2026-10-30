# Sub-brief 3 (W1-U3): record-design-step elapsed from live record or latest attempt

## 1. Goal

Implement plan decision D6: `record-design-step.ts` logs `elapsed_ms` from the live
`skill_dispatches` record for the handoff first, else the newest `attempt_records` entry
(latest `opened_at`), else null — replacing the current attempt-records-first-match read.

## 2. Numbered acceptance criteria

1. The elapsed lookup in `record-design-step.ts` becomes: scan `state.skill_dispatches` values
   whose `handoff_path` `matches()` the handoff argument (same `matches` predicate already in
   the file); when at least one matches take the latest by `opened_at`; else scan
   `state.attempt_records` values the same way and take the latest by `opened_at`.
2. `elapsed_ms = completed_at - opened_at` only when both fields are numbers; otherwise null.
   An attempt whose record is live wins over every attempt record regardless of ordering.
3. Row shape, `--network`/`DESIGN_LOG_PATH` destination, exit codes (2 usage, 1 no
   effort-evidence record) unchanged.
4. The two CLI tests pass:
   - `a live dispatch record logs its elapsed; a stale attempt does not shadow it`
     (elapsed from `skill_dispatches`).
   - `with no live record the latest attempt for the handoff supplies elapsed`
     (`'win:2000'` chosen over `'win:1000'`, elapsed 600 not 100).
   The third test in that file (`pre-advance`) is W2-U4's and stays red under this unit —
   do not run it.
5. `bun run hooks:typecheck` is clean.

## 3. Read-first list

- `docs/reference-index.md`, `.claude/hooks/AREA.md`
- `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts` — the only file.
  The `matches()` predicate (~line 84) and the `attempt_records` read (~lines 95-105) are the
  exact surface.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch` (`handoff_path`,
  `opened_at`, `completed_at`) and `AttemptRecord` shapes.
- `.claude/hooks/tests/record-design-step-timing.test.ts` — the two CLI tests (the contract).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns: `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts` only.

State object extends the existing typed read: the `hookStatePath` JSON parse gains
`skill_dispatches?: Record<string, { handoff_path?: string; opened_at?: number;
completed_at?: number }>` beside `attempt_records`. Selection helper: pick the entry with max
`opened_at` among matches (ties irrelevant — same window). Keep the read's `existsSync` guard.

Prerequisite units: none (Wave 1). Shared test resource: none — the two CLI tests write their
own scratch state; the seam test in the same file is another unit's and must not be run or
edited.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a planned test that is wrong or red returns a mismatch.
- Do not run or fix the `pre-advance` test in this file — `recordDesignSteps` does not exist
  yet; that is W2-U4's target.
- Do not change log destination, schema, or exit behavior — callers and tests depend on them.
- Do not add fields to the row — `elapsed_ms` non-null is the whole contract.
- An interface conflict is a mismatch to return, never a scope change: the exception is a
  revised brief from A.

## 6. Ordered steps

0. `bun install --frozen-lockfile --backend=copyfile` in this worktree (deps not installed).
1. Read the elapsed block (~lines 95-105) and `matches()`.
2. Implement criteria 1–2.
3. Run the targeted tests; iterate to green.
4. `bun run hooks:typecheck`.
5. Commit with a `fix(phase-leave-retention):` message.

Advisory size: 1 file, ~8 turns.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/record-design-step-timing.test.ts -t 'dispatch record logs|latest attempt'
bun run hooks:typecheck
```
Keep output only via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>:`
line.

## 8. Done-when, evidence and report

Both named CLI tests are green on this worktree and typecheck is clean.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
