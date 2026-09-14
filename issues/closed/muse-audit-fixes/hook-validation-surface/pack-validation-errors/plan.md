# Plan: pack-validation-errors

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: the three validators each carry a byte-identical local `push` (override-validator.ts:20, run-manifest-validator.ts:22, recipe-validator.ts:30) with 10, 17 and 9 call sites; `pack-manifest-shared.ts` exports no such helper today.

## Decisions

- D1: `.claude/hooks/infrastructure/pack-manifest-shared.ts` — add one exported function `pushValidationError(errors: ValidationError[], source: string, field: string, message: string): void` whose body is `errors.push({ field: \`${source}:${field}\`, message })`, placed immediately after `isPlainRecord` (line 117-119) as the first validation helper. No other export changes.
- D2: `.claude/hooks/infrastructure/override-validator.ts` — delete the local `push` (lines 20-22), add `pushValidationError` to the existing value-import block from `./pack-manifest-shared` (after `matchesPackInputValue`), rename all 10 `push(errors,` call sites to `pushValidationError(errors,`. The `ValidationError` type import stays; it still types the `errors` declarations.
- D3: `.claude/hooks/infrastructure/run-manifest-validator.ts` — same change: delete local `push` (lines 22-24), add `pushValidationError` to the value-import block (after `isPlainRecord`), rename all 17 call sites.
- D4: `.claude/hooks/infrastructure/recipe-validator.ts` — same change: delete local `push` (lines 30-32), add `pushValidationError` to the value-import block (after `isPlainRecord`), rename all 9 call sites.
- D5: No validation rule, message string, field string or call order changes anywhere. The only behavioral surface is the function name at call sites; emitted `ValidationError` objects are byte-identical.
- D6: `bun .claude/hooks/scripts/generate-checksums.ts` is the last write to the hook tree before the final commit and is rerun after any rebase; `.claude/hooks/checksums.json` must match committed bytes (45 baseline CRLF mismatches exist; generate from committed bytes, never hand-edit).

## Read-first

- `.claude/hooks/infrastructure/pack-manifest-shared.ts` (`ValidationError`/`ValidationResult` types lines 84-92, `isPlainRecord` line 117)
- `.claude/hooks/infrastructure/override-validator.ts` (whole file, 97 lines)
- `.claude/hooks/infrastructure/run-manifest-validator.ts` (whole file, 91 lines)
- `.claude/hooks/infrastructure/recipe-validator.ts` (whole file, 171 lines)
- `.claude/hooks/scripts/generate-checksums.ts` (checksum scope: all `.ts` under `.claude/hooks/` minus `scripts/`)

## Interfaces

- `pushValidationError(errors: ValidationError[], source: string, field: string, message: string): void` — new export from `pack-manifest-shared.ts`; identical signature and body to the three deleted local `push` helpers.

## Ordered checklist

1. `pack-manifest-shared.ts`: add `pushValidationError` after `isPlainRecord` → `pack-manifest-shared.test.ts` passes.
2. `override-validator.ts`: import + delete helper + rename 10 call sites → `override-validator.test.ts` passes.
3. `run-manifest-validator.ts`: import + delete helper + rename 17 call sites → `run-manifest-validator.test.ts` passes.
4. `recipe-validator.ts`: import + delete helper + rename 9 call sites → `recipe-validator.test.ts` passes.
5. `generate-checksums.ts` run as last write → `checksums.json` matches committed bytes.
6. Full verification below.

## Acceptance criteria

1. `grep -n "function push" .claude/hooks/infrastructure/{override-validator,run-manifest-validator,recipe-validator}.ts` returns nothing; `pushValidationError` is exported once from `pack-manifest-shared.ts` and imported by all three validators.
2. `bun test ./.claude/hooks/tests/override-validator.test.ts ./.claude/hooks/tests/run-manifest-validator.test.ts ./.claude/hooks/tests/recipe-validator.test.ts ./.claude/hooks/tests/pack-manifest-shared.test.ts` passes with no expected-error edits.
3. `bun run hooks:parity` and `bun run contracts:verify` exit 0.
4. `.claude/hooks/checksums.json` regenerated after the last code write and after any rebase; checksums match committed bytes of every touched file.
5. Diff contains no message, field-string or ordering changes; only the helper extraction.

## Verification

```text
bun test ./.claude/hooks/tests/override-validator.test.ts
bun test ./.claude/hooks/tests/run-manifest-validator.test.ts
bun test ./.claude/hooks/tests/recipe-validator.test.ts
bun test ./.claude/hooks/tests/pack-manifest-shared.test.ts
bun run hooks:parity && bun run contracts:verify
bun .claude/hooks/scripts/generate-checksums.ts   # last write, rerun after rebase
```

`bun test` paths need the `./` prefix; without it the path is a name filter that runs zero tests green (learnings 2026-09-13).

## Open limitation

`pack-manifest-shared.ts` keeps its own inline `errors.push` calls in `validateInterceptionMutationModes`, `validateInterceptionScope`, `validateInterceptionManifestFields`, `validatePackInputs`, `validatePackOps` and `validatePackOutputs`. Those sites already hold fully-computed field strings (`fieldBase`), so the new helper does not fit them without a wider refactor; brief scope is the three validators only.

## Dependencies

None.
