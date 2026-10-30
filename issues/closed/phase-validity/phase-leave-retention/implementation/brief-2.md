# Sub-brief 2 (W1-U2): TTL arm for unattributed attempt records in pruneSkillDispatches

## 1. Goal

Implement plan decision D5: `pruneSkillDispatches` deletes `attempt_records` entries whose
handoff file no longer attributes a blueprint phase to them, once
`preserved_at + DECLARED_OUTPUT_WINDOW_TTL_MS <= now`, subject to two keep guards.

## 2. Numbered acceptance criteria

1. Inside `pruneSkillDispatches(state, now)`, after the `skill_dispatches` pruning loop (so an
   attempt's guard is a *live* record — a same-tick-expired dispatch does not guard), iterate
   `state.attempt_records`:
   - Skip entries with `preserved_at + DECLARED_OUTPUT_WINDOW_TTL_MS > now` (under horizon).
   - Parse `parseHandoffFile(attempt.handoff_path)?.handoff`; when it has
     `mode === 'blueprint'` and `typeof phase === 'string'` → keep (its own walk's sweep owns
     it; blueprint identity is NOT compared).
   - Keep when `state.skill_dispatches?.[attempt.dispatch_id]` exists (live retry holds the
     window for `resolveRetryTransfers`).
   - Keep when any `state.hard_breaks` fact has `dispatch === attempt.dispatch_id` (standing
     fact keeps replacement evidence).
   - Otherwise delete the entry.
2. Empty-map cleanup for `attempt_records` matches the file's existing style (`delete
   state.attempt_records` when it becomes empty).
3. `attempt.handoff_path === ''` counts as unattributed (deletable past the horizon).
4. Every new case in `.claude/hooks/tests/lifecycle-prune.test.ts` under
   `attempt-record TTL arm (phase-leave-retention C3)` passes, and the file's earlier
   `pruneAgentLifecycle retention` cases still pass. Do not edit any test.
5. `bun run hooks:typecheck` is clean.

## 3. Read-first list

- `docs/reference-index.md`, `.claude/hooks/AREA.md`
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `pruneSkillDispatches` (~:451),
  `blueprintHandoffPhase` (~:361) for the attribution shape, `preserveAttemptRecord` (~:401),
  `DECLARED_OUTPUT_WINDOW_TTL_MS` (:55).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `AttemptRecord` (`dispatch_id`,
  `handoff_path`, `preserved_at`), `HardBreakFact` (`dispatch` field), `SkillDispatch`.
- `.claude/hooks/infrastructure/handoff.ts` — `parseHandoffFile` (null-safe, returns
  `{handoff, fullPath} | null`; already imported in hook-state-tracking.ts).
- `.claude/hooks/tests/lifecycle-prune.test.ts` — `pruneAt(now)` tick and the appended
  `attempt-record TTL arm` describe block (the exact contract).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/infrastructure/hook-state-tracking.ts` only.

Placement: after the `skill_dispatches` loop and its empty-map delete, before the
`retired_completion_notices` loop (the guard reads the final live set of this tick).

Predicate order (cheapest first): horizon check → attribution parse → live-dispatch guard →
hard-break guard. A handoff file read happens at most once per candidate past the horizon;
`handoff_path === ''` short-circuits before the parse the way `blueprintHandoffPhase` does.

Prerequisite units: none (Wave 1). Shared test resource: none — the unit's test file is
`lifecycle-prune.test.ts` only, already committed on branch HEAD.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a planned test that is wrong or red returns a mismatch.
- Do not attribute by blueprint identity — an attempt attributed to a different blueprint's
  walk is kept the same way (design: bounded by walks).
- Do not delete attributed attempts on the phase field value — open-phase attribution keeps
  them regardless of which walk phase the handoff names.
- Do not touch `preserveAttemptRecord`, the dispatch TTL loop, `pruneAgentLifecycle`, or any
  other prune arm — this unit adds one arm.
- An interface conflict is a mismatch to return, never a scope change: the exception is a
  revised brief from A.

## 6. Ordered steps

0. `bun install --frozen-lockfile --backend=copyfile` in this worktree (deps not installed).
1. Read `pruneSkillDispatches` and the `AttemptRecord`/`HardBreakFact` shapes.
2. Add the attempt arm exactly per criterion 1.
3. Run the targeted test; iterate to green.
4. `bun run hooks:typecheck`.
5. Commit with a `fix(phase-leave-retention):` message.

Advisory size: 1 file, ~10 turns.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/lifecycle-prune.test.ts
bun run hooks:typecheck
```
Keep output only via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>:`
line.

## 8. Done-when, evidence and report

The lifecycle-prune file is fully green on this worktree and typecheck is clean.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
