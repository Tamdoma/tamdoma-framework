# Brief U1: attempt preservation (phase-close-obligations)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-close-obligations-u1`. Do all work there, on its detached HEAD. Commit only your chunk when done and return the commit SHA.

## 1. Goal

Durable attempt records preserved before hot-registry cleanup. Plan D7, leaf AC6 (brief criterion 6).

## 2. Numbered acceptance criteria

1. `deleteBlueprintPhaseRecords` preserves every record it deletes into `attempt_records`, then deletes. Each entry carries dispatch id (window key), `handoff_path`, units, `opened_at`/`completed_at`, `failure_evidence`, and termination ref. Entries stay readable after the close.
2. `pruneSkillDispatches` preserves before deleting expired records, completed-expired and unfinished-expired alike.
3. Preservation is append-only and idempotent: key `window_key:opened_at`; preserving the same record twice neither duplicates nor overwrites.
4. The termination ref equals the live `termination_records[key]` entry or null when absent.
5. Delete/prune selection semantics are unchanged: the same records are deleted and the same survive. If any existing test asserts absence of a deleted record, stop and return a mismatch (section 5) instead of touching that test.

Tests: new `.claude/hooks/tests/close-attempt-records.test.ts` only (no existing file covers this surface). One test may prove several criteria.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-core.ts` (`HookStateData`, `SkillDispatch`, `ConfirmedTermination`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`pruneSkillDispatches`)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`deleteBlueprintPhaseRecords`)
- `.claude/hooks/infrastructure/handoff.ts` (`parseHandoffFile`)
- `.claude/workflow/scripts/advance-phase.ts` (`handoffUnitIds`, read-only reference)
- `.claude/hooks/tests/phase-advance-replays.test.ts` top harness (temp spec-sandbox pattern to copy)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

- `hook-state-core.ts`: add `AttemptRecord { dispatch_id: string; handoff_path: string; units: string[]; opened_at: number; completed_at?: number; failure_evidence?: string; termination: ConfirmedTermination | null; preserved_at: number }`, add `attempt_records?: Record<string, AttemptRecord>` to `HookStateData`, add exported `preserveAttemptRecord(state, key, record)` keyed `${key}:${record.opened_at}`, skipping when the key exists. Derive `units` from `parseHandoffFile(record.handoff_path)` work items (`unit_id` each, same fallbacks as `handoffUnitIds`); `[]` when the handoff is unreadable. No cost field exists on the dispatch record; copy nothing cost-specific.
- `hook-state-tracking.ts`: call `preserveAttemptRecord` immediately before each `delete state.skill_dispatches[key]` in `pruneSkillDispatches`.
- `hook-state-checkpoint.ts`: call `preserveAttemptRecord` immediately before each delete in `deleteBlueprintPhaseRecords`.
- New test file above proving criteria 1-4 through the real functions on the temp spec sandbox.

Chunks that must land first: none. Paths this unit owns: the three files above plus the new test file. Shared test resource: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not change which records get deleted or pruned. Reason: lifetime rules are locked (L02 criterion 8); this unit only preserves. Exception: none.
- Do not invent a cost field or any field not on the dispatch record. Reason: invented evidence is false evidence (plan open limitation). Exception: none.
- Do not touch `advance-phase.ts`, other tests, or docs. Reason: owned by U2/U3/U5; shared edits break the wave. Exception: none.
- Do not change scope or an interface on conflict. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction, then wait for a revised brief.

Restated: keep delete/prune selection identical, copy only real record fields, stay inside your four paths, and return a mismatch rather than reinterpreting the plan.

## 6. Ordered steps

1. Read the section 3 files. Write the failing test file first (criteria 1-4).
2. Implement `AttemptRecord` + `preserveAttemptRecord` + both call sites.
3. Run the new test file green.
4. Run the section 7 command green.
5. Commit only your chunk; return the SHA with the section 8 report.

Advisory size: about 4 files and under 16 turns.

## 7. Commands

Run from the worktree root:

```sh
export AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted check for red/green: `bun test --isolate ./.claude/hooks/tests/close-attempt-records.test.ts` (the `./` prefix is required).

## 8. Done-when, evidence and report

Done when criteria 1-4 pass, criterion 5 holds (no existing test touched), and section 7 is green. Paste command results. No `Test-Change:` trailer (no existing test file changed). Never commit anything under `issues/`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
