# Implementation brief: pack-validation-errors

## 1. Goal

Extract the byte-identical local `push` helper from three validators into one exported `pushValidationError` in `pack-manifest-shared.ts`. Plan decisions D1-D6.

## 2. Acceptance criteria

1. `grep -n "function push" .claude/hooks/infrastructure/{override-validator,run-manifest-validator,recipe-validator}.ts` returns nothing; `pushValidationError` is exported once from `pack-manifest-shared.ts` and imported by all three validators.
2. `bun test ./.claude/hooks/tests/override-validator.test.ts ./.claude/hooks/tests/run-manifest-validator.test.ts ./.claude/hooks/tests/recipe-validator.test.ts ./.claude/hooks/tests/pack-manifest-shared.test.ts` passes with no expected-error edits.
3. `bun run hooks:parity` and `bun run contracts:verify` exit 0.
4. `.claude/hooks/checksums.json` regenerated after the last code write; checksums match committed bytes of every touched file.
5. Diff contains no message, field-string or ordering changes; only the helper extraction.

## 3. Read-first

- `.claude/hooks/infrastructure/pack-manifest-shared.ts` (`ValidationError`/`ValidationResult` types lines 84-92, `isPlainRecord` line 117)
- `.claude/hooks/infrastructure/override-validator.ts` (97 lines)
- `.claude/hooks/infrastructure/run-manifest-validator.ts` (91 lines)
- `.claude/hooks/infrastructure/recipe-validator.ts` (171 lines)
- `.claude/hooks/scripts/generate-checksums.ts`
- Pattern to copy: the local `push` helpers themselves; the shared export is the same body moved, not redesigned.
- Skill folder `ponytail.md`.

## 4. Change list and needed interfaces

- `pack-manifest-shared.ts`: add `export function pushValidationError(errors: ValidationError[], source: string, field: string, message: string): void` with body `errors.push({ field: \`${source}:${field}\`, message })`, placed immediately after `isPlainRecord`.
- `override-validator.ts`: delete local `push` (lines 20-22); add `pushValidationError` to the existing value-import block from `./pack-manifest-shared` after `matchesPackInputValue`; rename all 10 `push(errors,` call sites.
- `run-manifest-validator.ts`: delete local `push` (lines 22-24); add `pushValidationError` to the value-import block after `isPlainRecord`; rename all 17 call sites.
- `recipe-validator.ts`: delete local `push` (lines 30-32); add `pushValidationError` to the value-import block after `isPlainRecord`; rename all 9 call sites.
- `.claude/hooks/checksums.json`: regenerated, never hand-edited.

Interface: `pushValidationError(errors: ValidationError[], source: string, field: string, message: string): void` — identical signature and body to the deleted helpers.

## 5. Do-not, reasons and exceptions

- Do not change any validation rule, message string, field string or call order — the leaf is a pure extraction; behavior changes break criterion 5 and sibling leaves own rule changes.
- Do not convert the inline `errors.push` calls inside `pack-manifest-shared.ts` itself — those sites hold fully-computed field strings (`fieldBase`), the helper does not fit them, and the brief scopes the extraction to the three validators.
- Do not edit any test file or expected-error fixture — criterion 2 requires green with no expected-error edits.
- Do not write anything under `issues/` in the worktree — the branch carries code only; `akrogon phase` rejects issue paths.
- Do not hand-edit `checksums.json` — 45 baseline CRLF mismatches exist; it is generated from committed bytes.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: no rule/message/order changes, no shared-file internal conversions, no test edits, no `issues/` paths, no hand-edited checksums; scope or interface conflicts come back as a mismatch, not a workaround.

## 6. Ordered steps

1. `pack-manifest-shared.ts`: add `pushValidationError` after `isPlainRecord` → criterion 1 (partial), verified by `bun test ./.claude/hooks/tests/pack-manifest-shared.test.ts`.
2. `override-validator.ts`: import, delete helper, rename 10 call sites → criterion 1, verified by `bun test ./.claude/hooks/tests/override-validator.test.ts`.
3. `run-manifest-validator.ts`: import, delete helper, rename 17 call sites → criterion 1, verified by `bun test ./.claude/hooks/tests/run-manifest-validator.test.ts`.
4. `recipe-validator.ts`: import, delete helper, rename 9 call sites → criterion 1, verified by `bun test ./.claude/hooks/tests/recipe-validator.test.ts`.
5. Run the criterion-1 grep and the four-file `bun test` line → criteria 1, 2.
6. Run `bun .claude/hooks/scripts/generate-checksums.ts` as the last write to the hook tree → criterion 4.

Advisory size: 5 files (4 source + 1 generated), under 25 turns.

Note: `bun test` paths need the `./` prefix; without it the path is a name filter that runs zero tests green.

## 7. Commands

```text
AKROGON_BASE=799ae0e4e39327fd52e7574a249c87b1c0628f34 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All five criteria hold with pasted command output: the criterion-1 grep, the four-file `bun test` result, the `test_changed` chain result, and confirmation that `generate-checksums.ts` ran after the last code write. No user-visible flow, so no end-to-end artifact is required.

Changed files and reasons: `.claude/hooks/infrastructure/pack-manifest-shared.ts` (added exported `pushValidationError` after `isPlainRecord`, same body as the deleted helpers); `override-validator.ts`, `run-manifest-validator.ts`, `recipe-validator.ts` (deleted local `push`, added import, renamed all call sites); `.claude/hooks/checksums.json` (regenerated by script as last write). Committed as `372dd9204` on the leaf branch.
Tests run: criterion-1 grep returns nothing (exit 1); `bun test` on the four module files: 34 pass, 0 fail; `bun run hooks:parity`: 13 pass, 0 fail; `bun run contracts:verify`: ok (pre-existing warnings only); full `bun test ./.claude/hooks/tests/`: 768 pass / 191 fail / 8 errors, identical counts on stashed base — all pre-existing, none in touched files.
Known limitations: brief estimated 10/17/9 call sites; actual was 9/16/8 (33 total) — the +1 per file was the deleted definition line. `pack-manifest-shared.ts` keeps its own inline `errors.push` calls where field strings are pre-computed (`fieldBase`); out of scope per plan.
Unverified criteria: none
