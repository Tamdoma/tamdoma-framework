# Worker brief 3 — attempt-bound termination readers (plan U3) + AREA.md line (U4)

Worktree: `/home/ivan/.akrogon/worktrees/framework/dead-session-close-u3`

## 1. Goal

Implement plan D8's advance-phase side and U4: `advance-phase.ts` reads terminations attempt-bound, and `.claude/hooks/AREA.md` gains one line naming the binding.

## 2. Acceptance criteria

1. In `advance-phase.ts`, both reads of `state.termination_records?.[entry.key]` become attempt-bound through `terminationForAttempt(state, entry.key, entry.record)`: inside `recordExcusedByProof` (`return state.termination_records?.[entry.key] !== undefined;`) and the zero-unit unfinished branch in `checkManifestRule` (`state.termination_records?.[entry.key] === undefined`).
2. `terminationForAttempt` is imported from `'../../hooks/infrastructure/hook-state'` (lands via U1's commit; verify the import resolves before coding).
3. `.claude/hooks/AREA.md` gains exactly one line under `## Key files`, after the `agent_lifecycle` bullet: termination records are bound to the confirmed attempt (`{session_id, opened_at, tool_use_id}`) and all readers go through `terminationForAttempt`; a pre-binding record matches only an attempt opened before it was written.
4. The two new tests in `phase-advance-decisions.test.ts` pass (`a session-ended close lets the phase advance once a later dispatch's units prove`, `a retry admitted at the killed attempt's handoff is not excused by its termination`); every pre-existing test in that file stays green.

## 3. Read-first list

- `.claude/workflow/scripts/advance-phase.ts` — `recordExcusedByProof` (~line 426), `checkManifestRule`'s zero-unit branch (~line 508), the import block (~line 17).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `terminationForAttempt` (added by U1; read its contract there).
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — the two new tests (search "session-ended" and "retry admitted").
- `.claude/hooks/AREA.md` — the Key files section.
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`.

## 4. Change list and needed interfaces

- `advance-phase.ts`: two substitutions, import addition. No signature changes; `recordExcusedByProof` keeps `(state, entry, records, manifestDir, fresh)`.
- `.claude/hooks/AREA.md`: one bullet, ≤40 total lines, only `## Key files`.

Owned paths: `advance-phase.ts`, `.claude/hooks/AREA.md`. No shared test resource. Prerequisite: U1's export must exist — check `grep terminationForAttempt .claude/hooks/infrastructure/hook-state.ts` first; if missing, return a mismatch naming the missing export rather than implementing it.

## 5. Do-not, reasons and exceptions

- Do not touch `stop-excluded-worker.ts`, hook-state files or tests — other units own them.
- Do not change refusal strings or which branch returns them; only the lookup changes.
- Do not add comments restating the diff; the AREA.md line is the doc.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`; verify `terminationForAttempt` exists.
2. Edit `advance-phase.ts` (criteria 1–2).
3. Edit `.claude/hooks/AREA.md` (criterion 3).
4. Run section-7 command; both new tests green, file otherwise green.
5. Commit.

Advisory size: 2 files, under 12 turns.

## 7. Commands

```bash
akrogon run-check --name u3-bound-reads -- bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts
akrogon run-check --name u3-typecheck -- bun run hooks:typecheck
```

## 8. Done-when, evidence and report

- `phase-advance-decisions.test.ts` fully green; typecheck green.
- Commit on detached HEAD touching only the two files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
