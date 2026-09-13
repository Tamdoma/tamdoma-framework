# Sub-brief 1: validator check + test

## 1. Goal

Make the handoff validator reject `inputs.subroutines` with a named error, and pin it with one test. Plan decisions D3, D4.

## 2. Acceptance criteria

1. `validateHandoffEnvelope` in `.claude/hooks/validation/validate-handoff-schema.ts` pushes `inputs-subroutines-removed: inputs.subroutines is not a dispatch field; subroutine selection comes from the blueprint phase route or handoff.route` when `h.inputs` is a record carrying `subroutines`.
2. The check sits in the same removed-field block as `handoff-subroutines-removed` (`:~1228`), guarded by `isRecord(h.inputs)` like the adjacent `outputs.*` checks.
3. New test in `.claude/hooks/tests/validate-handoff-schema.test.ts` posts a `test-verify` direct-mode handoff with `route: 'css-output'` and `inputs.subroutines: ['verify/css-output-coverage']` and asserts the `inputs-subroutines-removed` error.
4. `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` passes (the `./` prefix is required — a bare path is a name filter that runs zero tests green).

## 3. Read-first

- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateHandoffEnvelope` (`:1204-1240`), `isRecord` (`:1200`)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `makeHandoff`/`outputs.ownership` block (`:605-663`) for the `test-verify` handoff pattern; `assertContains` helper (`:127`)
- `.claude/skills/test-verify/SKILL.md` — `routes:` map (`:50-84`; `css-output` is declared at `:80-81`)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- `validate-handoff-schema.ts`: inside `validateHandoffEnvelope`, after the `handoff-subroutines-removed`/`handoff-libraries-removed` checks, add:

  ```ts
  if (isRecord(h.inputs) && (h.inputs as Record<string, unknown>).subroutines !== undefined) {
    errors.push('inputs-subroutines-removed: inputs.subroutines is not a dispatch field; subroutine selection comes from the blueprint phase route or handoff.route');
  }
  ```

- `validate-handoff-schema.test.ts`: add one test near the `outputs.ownership` block (`:640`). Build the handoff on the `makeHandoff` pattern at `:614` (skill `test-verify`, `mode: 'direct'`, `inputs.phase_handoff_path` pointing at the seeded `PHASE_HANDOFF_REL` file, `outputs.log_path`, `user_confirmation`), plus `route: 'css-output'` and `inputs.subroutines: ['verify/css-output-coverage']`. Assert `result.valid === false` and an error starting with `inputs-subroutines-removed:`. If the `outputs.ownership` describe block's local `makeHandoff` is not reachable from the placement, write a small inline handoff literal instead — do not refactor shared helpers.

## 5. Do-not, reasons and exceptions

- Do not change `handoff-subroutines-removed` or any other existing check — this leaf adds one error only.
- Do not add the check anywhere but `validateHandoffEnvelope` — the design places it in the removed-field block.
- Do not modify `test-verify/SKILL.md` — markdown strip is sub-brief 2.
- Do not write under `issues/` in the worktree.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: single-error scope keeps the diff minimal and matches the design; test placement follows the existing removed-field test pattern. Exception: a revised brief from B.

## 6. Ordered steps

1. Write the new test first; run `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` and show it red (missing `inputs-subroutines-removed`). Criterion 3, 4.
2. Add the validator check. Rerun the same test command; show green. Criteria 1, 2, 4.
3. Run the `test_changed` command from section 7; paste output.

Advisory size: 2 files, under 15 turns.

## 7. Commands

`AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec` then:
`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Targeted: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`

## 8. Done-when, evidence and report

Criteria 1-4 verified with pasted output: red-then-green test run, validator diff, `test_changed` output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
