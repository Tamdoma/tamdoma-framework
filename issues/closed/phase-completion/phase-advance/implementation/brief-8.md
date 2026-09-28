# Brief 8: repair 17 selftest failures from the phase-advance rework

## 1. Goal

Make `bun run hooks:verify` green by updating stale fixtures and verbatim assertions to the locked phase-advance design. No criterion weakened, no invariant dropped: each fix carries the old intent onto the new surface.

## 2. Numbered acceptance criteria

1. `hook-state.test.ts` phase-advancement, effective-phases, workspace-pathing-migration, and workspace-state-scoping blocks pass: fixtures gain `phase_entered_at` so the exercised path (advance, approve, mismatch-noop) is actually reached; the mismatch test asserts `noop` with time present.
2. `resolve-gate.test.ts` approve test passes via the same fixture-time fix.
3. `phase-actor.test.ts` file-only-consumers test passes with the invariant intact: no `parseBlueprintPhases(` call outside `phase-actor.ts` (reroute the new `hook-state-checkpoint.ts` call through an approved `phase-actor.ts` accessor); behavior unchanged.
4. `phase-actor.test.ts` snapshot-reuse test asserts the new architecture: replace the deleted `advancePhaseFromSnapshot(ctx.phaseSnapshot, ...)` literal with the new checked-progression call shape (`withProgression` plus `advanceFromChecked` in `posttool-core.ts`), keeping a real assertion, not deleting the test.
5. `verification-gates.test.ts` three structural tests pass with updated literals matching the new exact code: verification still runs before the progression dispatch, deliverable verification stays deferred after gates, the dispatch stays guarded by the failure flags. Same invariants, new strings.
6. `extension-selection-flow.test.ts` blueprint-selection test passes: `admin-select-blueprint/SKILL.md` step 5 keeps running `enter-blueprint.ts` (plan D12) and its recipe again shows `active_agent: null` with no `active_skill: null`.
7. `bun run hooks:verify` passes fully (`--isolate` selftest authoritative); `checksums.json` surgically updated if any further hook `.ts` file changes.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/tests/hook-state.test.ts` (failing blocks near :195-:340, :998, :1117)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/tests/phase-actor.test.ts` (structural tests near :740-:790)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/tests/verification-gates.test.ts` (literals near :459-:492)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/infrastructure/hook-state-checkpoint.ts` (new `parseBlueprintPhases(` call is the B3 violation)
- Copy pattern: `phase-advance-replays.test.ts` temp-state fixtures carrying `phase_entered_at`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Test fixtures: add `phase_entered_at: <epoch ms>` to every state.md fixture that drives advance or approve (10 hook-state blocks plus 1 resolve-gate). Time value must predate any dispatch `opened_at` the test creates (use a fixed past epoch).
- `hook-state-checkpoint.ts` plus `phase-actor.ts`: move the phase-list need into `phase-actor.ts` (e.g., an entry-index lookup beside `parseBlueprintEntryPhases`), called from checkpoint code; `withProgression` and advance semantics untouched.
- `posttool-core.ts`: no change; update the test literal to its real new call shape.
- `skill-completion.ts`: no change; update the three test literals to its real new strings (find the actual dispatch line and guard line first).
- `admin-select-blueprint/SKILL.md` step 5: keep the `enter-blueprint.ts` invocation, restore a written-fields recipe block containing `active_agent: null` (plus `phase_entered_at`, `blueprint_bindings`), no `active_skill: null`.
- `checksums.json`: surgical via exported `generateChecksum` for any further touched hook `.ts` file, last write.

## 5. Do-not, reasons and exceptions

- Do not delete or blanket-skip any failing test; each carries an intent that survives on the new surface. Exception: revised brief from B.
- Do not weaken an assertion to a different property (e.g., swapping the deferred-verification check for an unrelated passing check). Exception: none, update the literal to the new exact code.
- Do not change progression, check, bind, or CLI behavior to fit tests; a genuine product defect returns a mismatch with the failing output. Exception: the B3 accessor move, which is behavior-preserving by construction.
- Do not run anything beyond section 7 plus the targeted test files and one final `hooks:verify`. Exception: none.
- Reasons restated: stale-test updates must preserve intent, product behavior is locked, and the suite belongs to B after this repair. Exceptions restated: revised brief authorizes change; otherwise return a mismatch.

## 6. Ordered steps

1. Fixture time (criteria 1-2): add `phase_entered_at` to the 11 fixtures, run `hook-state.test.ts` plus `resolve-gate.test.ts` (`./`-prefixed paths).
2. Consumer reroute (criterion 3): accessor in `phase-actor.ts`, call-site swap, run `phase-actor.test.ts`.
3. Literal updates (criteria 4-5): new snapshot assertion plus three gate literals, run both files.
4. SKILL recipe (criterion 6): restore the fields block, run `extension-selection-flow.test.ts`.
5. Checksums if needed, then section 7 plus one `bun run hooks:verify` (criterion 7).
- Advisory size: about 7 files and under 16 turns.

## 7. Commands

Run from `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance` only:

```sh
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted runs use `./`-prefixed paths, e.g. `bun test --isolate ./.claude/hooks/tests/hook-state.test.ts`. One final `bun run hooks:verify` is authorized for this repair unit.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold, per-file targeted outputs plus the final `hooks:verify` tail are pasted, and any checksums entries touched are listed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
