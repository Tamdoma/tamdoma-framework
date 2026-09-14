# Brief: pack-validation-errors

## What
`.claude/hooks/infrastructure/pack-manifest-shared.ts` exports one `pushValidationError` and `override-validator.ts`, `run-manifest-validator.ts` and `recipe-validator.ts` use it in place of their byte-identical local `push` helpers, keeping field strings and insertion order.

## Why
Audit S3: the same helper is defined three times.

## Done-criteria
1. Grep shows no local `push` helper in the three validators.
2. override-validator, run-manifest-validator, recipe-validator and pack-manifest-shared tests pass with no expected-error edits.
3. `bun run hooks:parity` and `bun run contracts:verify` pass.
4. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
