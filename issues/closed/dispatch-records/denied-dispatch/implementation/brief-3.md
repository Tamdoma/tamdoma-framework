# Sub-brief U3 — close wiring (advance-phase)

## 1. Goal

Run the denied-dispatch reconcile at phase close, plan D8: `decide()` calls
`reconcileDeniedDispatchesInState(state)` once, inside `withProgression`'s
single mutation, before `pendingRefusals` and `blueprintPhaseRecords`;
unfinished-record refusals name a conflicted key with `(denial-conflict)`.

## 2. Numbered acceptance criteria

1. `decide()` calls `reconcileDeniedDispatchesInState(state)` (imported from
   `../../hooks/infrastructure/hook-state`) right after `fromPhase` and
   `enteredAt` are established and the checkpoint check has run, before
   `pendingRefusals(state, args.from, { enteredAt })`.
2. Any `decide` refusal string that names a `skill_dispatches` key found in
   the reconcile report's `conflicts` appends ` (denial-conflict)` to that
   key's mention — cover at least the unfinished-records refusals in
   `checkManifestRule`'s unit-less branch and the plain-phase
   `unfinished dispatch records` refusal. Keep the change minimal: pass the
   conflict keys into `checkManifestRule` (parameter or captured report).
3. Denied-record tests pass: retirement before the refusal, no unit
   coverage, conflicts reported, interrupted/cancelled/unstamped/claimed
   kept, cross-session and later-attempt records untouched.

## 3. Read-first

- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u3/.claude/workflow/scripts/advance-phase.ts` — `decide`, `checkManifestRule`, `blueprintPhaseRecords`.
- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u3/.claude/hooks/infrastructure/hook-state-tracking.ts` — `reconcileDeniedDispatchesInState` and its report shape (U1 landed it).
- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u3/.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `withProgression`: the reconcile must mutate `state` directly, never call `mutateHookStateStrict` (nested strict mutation deadlocks).
- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u3/.claude/hooks/tests/phase-advance-decisions.test.ts` — the committed assertions (read-only).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

- `advance-phase.ts`:
  - import `reconcileDeniedDispatchesInState` alongside the existing
    hook-state imports.
  - `decide()`: `const deniedReport = reconcileDeniedDispatchesInState(state);`
    placed after the `fromPhase.checkpoint` refuse and before
    `pendingRefusals`. All-session reconcile (no session filter).
  - Thread the conflict key set into `checkManifestRule` (new parameter)
    and format the unfinished-record refusals with ` (denial-conflict)`
    after the key when it is in the set; do the same in `decide`'s
    plain-phase unfinished branch (`unfinished dispatch records for phase
    X: key` list). Minimal formatting change only.

Prerequisite: U1's exports (landed). You own exactly `advance-phase.ts`;
nothing else. Shared test resource: none.

## 5. Do-not

- Do not write or edit test files; a red planned test is a mismatch back.
- Do not call `mutateHookStateStrict` or `reconcileDeniedDispatches` inside
  `decide()` (nested strict mutation deadlocks — use the in-state variant).
- Do not change the gate rule, `recordExcusedByProof`, `isNeverForked`, the
  TTL, or the pendingRefusals logic beyond the conflict suffix.
- Interfaces are plan-locked; a needed change returns a mismatch.

## 6. Ordered steps

1. Add the import and the `deniedReport` call in `decide()`.
2. Add the conflict-key parameter to `checkManifestRule` and the
   ` (denial-conflict)` suffix where its refusal strings name record keys;
   same in `decide`'s plain-phase unfinished branch.
3. Run the commands below; fix failures inside `advance-phase.ts`.

~1 file, under 15 turns.

## 7. Commands

```bash
cd /home/ivan/.akrogon/worktrees/framework/denied-dispatch-u3
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun run hooks:typecheck
bun test --timeout=120000 ./.claude/hooks/tests/phase-advance-decisions.test.ts
```

Keep output through `akrogon run-check --name u3-<label> -- <cmd>`.

## 8. Done-when, evidence, report

The six denied-dispatch tests in phase-advance-decisions.test.ts are green
and the file typechecks. Commit only `advance-phase.ts`. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <or none>
