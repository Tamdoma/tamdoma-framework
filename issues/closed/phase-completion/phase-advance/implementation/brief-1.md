# Brief 1: snapshot time, deferred shape, resolver source

## 1. Goal

Add the state shapes every later unit builds on. Plan D3 (phaseEnteredAt plus blueprintBindings on snapshot, finite-number time), D5 part (opened_at on DeferredProgression), D12 part (bindings plus entry_phases frontmatter parse), D15 part (blueprint_binding source).

## 2. Numbered acceptance criteria

1. `WorkspaceStateSnapshot` carries `phaseEnteredAt: number | null` parsed from `phase_entered_at` beside `current_phase_index`, and `blueprintBindings: Record<string,string>` parsed from `blueprint_bindings` (absent or non-record yields `{}`); non-finite `phase_entered_at` yields `null`.
2. Blueprint frontmatter `bindings: [keys]` and `entry_phases: [phases]` parse beside `parseBlueprintPhases` and are exposed to callers (string arrays, absent yields `[]`); non-string entries are dropped.
3. `DeferredProgression` requires `opened_at: number` alongside `skillName`, `logPath`, `handoff_path`.
4. `ResolverSource` includes `'blueprint_binding'`.
5. `bun run hooks:typecheck` passes for the touched files (B runs the full suite later; this worker runs only section 7).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/infrastructure/phase-actor.ts` (snapshot interface near :84, parse near :398, `parseBlueprintPhases` near :323)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/infrastructure/hook-state-core.ts` (`DeferredProgression` near :119)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/types/contracts.ts` (`ResolverSource` near :155)
- Copy pattern: `optionalString` plus `normalizedInputs` in `phase-actor.ts` for frontmatter coercion.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `phase-actor.ts`: extend `WorkspaceStateSnapshot` with `phaseEnteredAt: number | null` and `blueprintBindings: Record<string, string>`; parse in `parseWorkspaceStateSnapshot`; add `parseBlueprintBindings(name): string[]` and `parseBlueprintEntryPhases(name): string[]` (or one definition reader returning both) beside `parseBlueprintPhases`, reading the same frontmatter source.
- `hook-state-core.ts`: add `opened_at: number` to `DeferredProgression`. Update every constructor of it in non-test code to pass a value (callers in later units will supply the real admission time; here keep existing call sites compiling by threading the dispatch record time where available, else the current `Date.now()` as a placeholder the completion unit replaces — document each placeholder path in the return).
- `contracts.ts`: add `'blueprint_binding'` to the `ResolverSource` union, nothing else.
- No behavior change to callers beyond compiling; later units consume these shapes.

## 5. Do-not, reasons and exceptions

- Do not change `advancePhaseFromSnapshot`, `withProgression`, or any hook flow; later units own them and parallel edits to shared logic collide. Exception: revised brief from B.
- Do not add `phase_entered_at` to `workspace-state-template.md` (direct-mode seed without phase fields, stays untouched); only shapes here. Exception: revised brief.
- Do not invent new identity fields (`run_id`, `attempt_id`, unit lists are foreclosed). Exception: none, return a mismatch with evidence instead of changing scope or an interface.
- Do not run the full suite; run only section 7. Exception: none.
- Reasons restated: shared-logic edits collide across sequential workers, the direct-mode seed has no phase tuple, foreclosed fields break the locked design, and the full suite belongs to B after the final worker. Exceptions restated: revised brief from B authorizes a scope or interface change; otherwise return a mismatch.

## 6. Ordered steps

1. `phase-actor.ts` snapshot plus bindings/entry parse (criteria 1, 2): coerce per section 4, drop non-strings, verify with a quick `bun -e` parse probe on a temp state.md and blueprint fixture before editing callers.
2. `hook-state-core.ts` deferred shape (criterion 3): add the field, fix constructors, note placeholders.
3. `contracts.ts` union (criterion 4): one-line addition.
4. Run section 7, record output (criterion 5 support).
- Advisory size: about 3 files and under 12 turns (4 per file for read, edit, test).

## 7. Commands

Run from `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance` only:

```sh
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold on the worktree, section 7 output is pasted, and every deferred-construction placeholder path is listed for the completion unit. No end-to-end artifact from this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
