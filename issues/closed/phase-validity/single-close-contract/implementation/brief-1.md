# Unit 1 brief: composeEffectivePhases refuses a dual-flag phase

## 1. Goal

Implement plan decisions D1, D2, D3 in `.claude/hooks/infrastructure/phase-actor.ts`: a composed effective phase list holding a phase that declares both `parallelizable: true` and `repairs_with` resolves to `status: 'invalid-selection'`, and `formatInvalidSelection` prints a message naming the phase and both flag literals.

## 2. Acceptance criteria

1. `composeEffectivePhases` over a baseline containing `{ parallelizable: true, repairs_with: 'x' }` returns `{ status: 'invalid-selection', blueprint, failures }` where one failure has `extensionId` equal to the phase name and `reason` equal to `'phase-conflict'`.
2. `formatInvalidSelection` on that result prints a string containing the phase name, `parallelizable`, and `repairs_with`.
3. The existing extension-selection failure shape is unchanged (`extensionId`, `reason` in `not-offered | not-in-registry | invalid-manifest`, `findings`), and selection failures still short-circuit before composition.
4. `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-actor.test.ts` passes in full — the committed test `a phase declaring parallelizable and repairs_with is refused as invalid-selection` (around line 548) is red before your change and must be green after. All 38 other tests in that file must stay green.
5. `bun run hooks:typecheck` exits 0.

## 3. Read-first list

- `.claude/hooks/infrastructure/phase-actor.ts` — `composeEffectivePhases` (around line 520), `InvalidSelectionFailure` (around line 104), `formatInvalidSelection` (around line 160), `EffectivePhasesResult` (around line 113).
- `.claude/hooks/tests/phase-actor.test.ts` — the committed red test at `a phase declaring parallelizable and repairs_with is refused as invalid-selection`; the `effective-phases` describe block shows how `composeEffectivePhases` is called.
- `.claude/hooks/infrastructure/extension-registry.ts` — `coercePhase` shows extension phase fields; `repairs_with` is absent there by design.
- `ponytail.md` in this skill folder — smallest diff wins.

## 4. Change list and needed interfaces

- `InvalidSelectionFailure`: widen `reason` to include `'phase-conflict'` and add an optional `flags?: ('parallelizable' | 'repairs_with')[]` field. Do not split the interface into a union — every consumer either formats failures through `formatInvalidSelection` or carries the array opaquely, and the plan's census records no consumer discriminating on `reason`.
- `composeEffectivePhases`: after the existing `selectionFailures` early return and after the composed `phases` list is built (baseline plus extension insertions, exactly as the current code builds it), scan `phases` for `phase.parallelizable === true && phase.repairs_with !== undefined`. For each hit append `{ extensionId: phase.name, reason: 'phase-conflict', flags: ['parallelizable', 'repairs_with'], findings: [] }` and, when at least one conflict exists, return `{ status: 'invalid-selection', blueprint, failures: conflicts }` — after the insertion mapping, before the `resolved` return. Collect every conflicting phase, not only the first.
- `formatInvalidSelection`: keep the prefix `Invalid extension selection for blueprint "<name>":` byte-identical (five existing assertions across four test files pin it). Add an arm: when `item.reason === 'phase-conflict'`, the detail string is `<extensionId> (phase-conflict: declares parallelizable and repairs_with)`. The extension detail shape `id (reason: file:field: reason)` stays unchanged.
- Files this unit owns: `.claude/hooks/infrastructure/phase-actor.ts` only. No test files. Nothing else.
- Prerequisite: none. Parallel unit u2 edits blueprints and a schema in other paths.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. A planned test that is red because its own expectation is wrong is a mismatch returned with evidence, never a test fix.
- Do not change the refusal ordering: extension-selection failures must still return before composition runs. The phase-conflict check fires only after a valid selection composes, so a walk already refused for selection stays refused.
- Do not touch `advance-phase.ts`, blueprints, schemas, or any consumer of `invalid-selection`; sibling units own those. The exception is a revised brief from A authorizing it.
- Do not rename `extensionId` or restructure `InvalidSelectionFailure` into a discriminated union — producers and opaque consumers are already counted, and a union adds churn without a checked benefit. If you find a consumer that discriminates on `reason` or reads `findings` non-uniformly, return a mismatch naming it.
- Return a mismatch with evidence instead of widening scope. The exception is a revised brief from A.

## 6. Ordered steps

1. `cd` into the worktree and install deps once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
2. Run `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-actor.test.ts` and confirm the new test is red.
3. Edit `phase-actor.ts`: widen `InvalidSelectionFailure`, add the compose scan, add the formatter arm.
4. Rerun the same test file; expect 39/39 green.
5. Run `bun run hooks:typecheck`.
6. Commit on the detached HEAD with a message like `feat(phase-actor): refuse parallelizable+repairs_with phases at composition`.
Advisory size: 1 file, under 12 turns.

## 7. Commands

Keep output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Targeted commands:

```sh
akrogon run-check --name u1-tests -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-actor.test.ts
akrogon run-check --name u1-typecheck -- bun run hooks:typecheck
```

Run no other suite; A runs criterion proofs and `checks` separately.

## 8. Done-when, evidence and report

`phase-actor.test.ts` green (39 pass, 0 fail), `hooks:typecheck` exit 0, commit ID, `check` lines cited.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
