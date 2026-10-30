# Unit 3 brief: delete the unreachable dual-flag close branch in advance-phase.ts

## 1. Goal

Implement plan decision D5 in `.claude/workflow/scripts/advance-phase.ts`: with `composeEffectivePhases` now refusing dual-flag phases (already landed on this branch), the `needsGate && needsManifest` refusal in `decide` is dead code — delete it, and fix the stale comment on `checkManifestRule`'s zero-units branch, which serves non-dual phases.

## 2. Acceptance criteria

1. The branch

```ts
if (needsGate && needsManifest && args.manifest === null) {
  return refuse(`phase ${args.from} is also parallelizable: pass --manifest <path>`);
}
```

is removed from `decide`; `needsManifest`, `needsGate` and their two surviving refusals stay byte-identical.

2. In `checkManifestRule`, the comment `// No unit obligations (a gate attempt in a dual-flag phase): ...` no longer claims the branch serves only a dual-flag phase; it describes a record carrying no unit obligations (the `test-adv-par` `units` phase exercises it without `repairs_with`). Keep the rest of the comment's meaning: a later same-skill clean completion supersedes a failure, while an unfinished forked record still holds the live-writer lock.

3. `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` passes in full, including the committed tests `decide refuses a blueprint whose phase declares parallelizable and repairs_with` and `decide advances the shipped national-brand render-verify on its bound empty repairs.json`.

## 3. Read-first list

- `.claude/workflow/scripts/advance-phase.ts` — `decide` around line 585 (`needsManifest`, `needsGate` and the three refusals), `checkManifestRule` around line 480 (`units.length === 0` comment).
- `.claude/hooks/infrastructure/phase-actor.ts` — `composeEffectivePhases` now returns `invalid-selection` for dual phases, so `decide`'s `parseEffectivePhases` refusal fires before `fromPhase` is reached; the dual branch can never execute.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — lines ~704 (new refusal test), ~1033 (national-brand advance test), ~868 (the non-dual zero-units test at "decide refuses unfinished dispatch records for the closing phase").
- `ponytail.md` in this skill folder — deletion over addition.

## 4. Change list and needed interfaces

- `.claude/workflow/scripts/advance-phase.ts` only: delete the `needsGate && needsManifest` block (about 4 lines including braces and comment context) and reword the zero-units comment. Keep `const needsManifest = fromPhase.parallelizable === true;` and `const needsGate = fromPhase.repairs_with !== undefined;` — both are still used.
- No test files, no other product files.
- Prerequisites: U1 (`composeEffectivePhases` refusal) and U2 (blueprint flag removal) are already committed on this branch's HEAD.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. A planned test that is red returns as a mismatch with evidence.
- Do not delete the `needsGate`/`needsManifest` declarations or the other two refusal branches; only the dual branch is dead.
- Do not touch `checkManifestRule`'s logic — the zero-units branch stays; only its comment is wrong. If you find the branch actually unreachable in a way the plan missed, return a mismatch naming the trace instead of deleting it.
- Do not change refusal message strings that remain.
- Return a mismatch with evidence instead of widening scope. The exception is a revised brief from A.

## 6. Ordered steps

1. `cd` into the worktree and install deps once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
2. Run `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` — the full file should already pass before your edit (U1+U2 landed). If any test fails now, return a mismatch with the output.
3. Delete the dual branch and reword the comment.
4. Rerun the same file; expect the same green.
5. Commit on the detached HEAD with a message like `refactor(advance-phase): drop dual-flag close branch made unreachable by compose refusal`.
Advisory size: 1 file, under 10 turns.

## 7. Commands

Keep output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Targeted commands:

```sh
akrogon run-check --name u3-tests -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts
akrogon run-check --name u3-typecheck -- bun run hooks:typecheck
```

Run no other suite; A runs criterion proofs and `checks` separately.

## 8. Done-when, evidence and report

`phase-advance-decisions.test.ts` fully green (108 pass, 0 fail), typecheck exit 0, diff limited to `advance-phase.ts`, commit ID, `check` lines cited.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
