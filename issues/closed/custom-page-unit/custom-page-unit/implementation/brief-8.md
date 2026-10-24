# Worker Brief — Fix F1: `sections: null` whitelist in check-writing-pages

## Objective

Repair review finding F1 (`check/review.md`): `check-writing-pages.ts` `readSpec` currently accepts `inputs.sections: null` for every unit type. The contract (`kit/contracts.md`) permits a null sections list only for writer-owned-outline units: `custom-page` and `core-homepage`. A null list on any other `unit_type` must throw `MISSING_INPUT` at `readSpec` exactly as it did before commit `310ba4ec7`.

## Files To Read First

- `.claude/skills/test-verify/scripts/check-writing-pages.ts` — the file you will edit (`readSpec` ~line 160-178, `UnitSpecYaml` ~line 68-85, `structureIssues` ~line 180)
- `.claude/hooks/tests/check-writing-pages.test.ts` — contains the red repro `inputs.sections: null on a wireframe-bound unit type throws MISSING_INPUT` and the re-grounded `inputs.sections: null (custom-page contract) ...` test. Read both; they define the contract. Do not edit tests.
- `.claude/skills/write-content/kit/contracts.md` — search `sections` for the null-legal unit types
- `.claude/hooks/tests/fixtures/check-writing-pages/lbw/unit-specs/teeth-cleaning.yaml` — the spec shape (`unit_type` is a top-level spec field)

## Do

- In `check-writing-pages.ts`: gate the `sections === null` acceptance in `readSpec` on `unit_type` being `custom-page` or `core-homepage`; any other unit type with `sections: null` throws the existing `MISSING_INPUT` input-error path (same message style as the array-type check). `unit_type` is a top-level field in the spec YAML; read it off the loaded spec.
- Keep `structureIssues` unchanged (it stays correct once `readSpec` re-throws). If typing requires it, add `unit_type` to the spec type — smallest diff that compiles under `bun run hooks:typecheck`.
- Do not touch tests, fixtures, docs, recordings, or any other file.

## Acceptance

- `bun test ./.claude/hooks/tests/check-writing-pages.test.ts` — all pass, including the new MISSING_INPUT test
- `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` — all pass (every recorded `sections: null` spec is `unit_type: custom-page`)
- `bun run hooks:typecheck` — clean

## Output Contract

- Exactly one commit on your detached HEAD, conventional message `fix(custom-page-unit): sections:null accepted only for custom-page/core-homepage specs`
- No other file changed

## Report

Return: commit hash, files changed, test counts (pass/fail) for each command in Acceptance, any deviations.
