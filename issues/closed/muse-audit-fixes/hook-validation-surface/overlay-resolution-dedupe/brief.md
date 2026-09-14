# Brief: overlay-resolution-dedupe

## What
`.claude/hooks/infrastructure/handoff-resolver.ts` extracts `checkOverlayEntryPath` covering the security check, existence check and verification recording shared by the two overlay sites, each caller keeping its own terminal step (write input plus RESOLVED versus return eligibility). The unused `resolveInRepo` import and the dead `--prior-log` accumulation branch are deleted; the flag falls into the generic parser, repeated flags stay accepted and missing-value errors unchanged.

## Why
Audit S5, S6: a duplicated security block and dead code.

## Done-criteria
1. handoff-resolver.test.ts passes unedited; a new case covers a repeated `--prior-log` flag not erroring.
2. Grep shows `resolveInRepo` absent from handoff-resolver.ts and one overlay path-check implementation.
3. Required and remaining-input differences, security rejection and returned draft are asserted unchanged.
4. `bun run hooks:parity` and `bun run contracts:verify` pass.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
