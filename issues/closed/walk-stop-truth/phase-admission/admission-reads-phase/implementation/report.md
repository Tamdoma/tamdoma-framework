# Implementation report: admission-reads-phase

Slot A, implement pass, 2026-11-23. Delegated run: 1 wave, 2 workers.

## Base and head

- Base: `origin/main` at 889c3e2cb7 (rebased at pass start; refresh at end: no movement)
- Head: 8ee2057bef
- Branch commits:
  - 3d9c21ff5a test commit (planning): tests 18/19 + phase-mismatch test; deleted done-log tests 1,7,13-17; updated tests 8,12; describe renamed
  - 65a4a54dcd U1: admission reads saved phase only (validator + blueprintHandoffPhase export)
  - c018fe1c6c U2: eligibility phase-mismatch message
  - 8ee2057bef A repair: restored `blueprintNamesEquivalent` (it also served the blueprint-mismatch check — U1's deletion would have refused shorthand blueprint names the leaf was not meant to touch)

## Changed files and reasons

- `.claude/hooks/validation/validate-phase-sequence.ts` — deleted `currentPhaseDoneLogPath`, its INFO allow branch, `hasDoneLog`; expected-slot names join `requiredNames` unconditionally; blocked refusal appends ` recheck with bun .claude/hooks/scripts/recheck-completion.ts --step <openPhase>` only when an open `skill_dispatches` record resolves to the open phase via `blueprintHandoffPhase`; dead imports removed.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `blueprintHandoffPhase` now exported.
- `.claude/hooks/scripts/recheck-completion.ts` — `eligibility` splits passed vs phase-mismatch: `phase <x> is not current (<y>)`.
- `.claude/hooks/tests/validate-phase-sequence.test.ts`, `phase-advance-replays.test.ts` — planning-era test commit (locked).

## Criterion proofs (all green on head 8ee2057bef)

- C1+C2: `bun test --timeout=30000 ./.claude/hooks/tests/validate-phase-sequence.test.ts` — 22 pass 0 fail; tests 18/19 green (refusal despite DONE log; open phase named; recheck only with open record). Red-before logged at planning (`check admission-tests-red: 1`). Log: `check admission-tests-green: 0 .../check-admission-tests-green-1795470668851-94867.log`
- C3: `bun test --timeout=30000 ./.claude/hooks/tests/phase-advance-replays.test.ts` — 54 pass 0 fail; phase-mismatch test prints `phase a1 is not current (a2)`. Log: `check replays-green: 0 .../check-replays-green-1795470694247-100694.log`
- C4: `! grep -rn "currentPhaseDoneLogPath\|hasDoneLog" .claude/ --include="*.ts"` — 0 hits. Log: `check admission-grep-green: 0 .../check-admission-grep-green-1795470674020-98916.log`

## Checks

- `bun run hooks:typecheck` — clean (`check typecheck: 0 .../check-typecheck-1795470666242-88122.log`)
- `akrogon verify` on committed head 8ee2057bef — **green** (`verify leaf 8ee2057bef7f516a7ec0748c2b40f6ef993ac418: green`)

## Worker returns

- U1 (sa-1, worktree u1): commit 763c9120c3 cherry-picked as 65a4a54dcd. Targeted tests green in worker worktree. Worktree removed.
- U2 (sa-2, worktree u2): commit 658bcab75 cherry-picked as c018fe1c6c. Targeted tests green. Worktree removed.

## Known limitations

- The recheck hint is printed for any ≥1 open record naming the open phase; `--step <phase>` is phase-scoped (the CLI lists exact-attempt selectors when several exist) — by design D4.
- `phaseNow` null in the eligibility message prints literal `null` — plan D5 reading.
- Pre-entry refusal (`opened_at <= phase_entered_at`) untouched; its cover is `posttool-progression.test.ts`.

## Unverified criteria

None.
