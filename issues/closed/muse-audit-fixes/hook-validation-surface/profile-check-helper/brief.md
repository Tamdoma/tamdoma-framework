# Brief: profile-check-helper

## What
`.claude/hooks/index.ts` runs its three profiled checks through one `runProfiledCheck` helper that carries the yaml-frontmatter `result.fatal` block condition and the log-size and log-route pre-check warning output, preserving order, messages and exit behavior. `.claude/hooks/infrastructure/validation-profile.ts` builds strict, balanced and fast from one shared safety base (the 7 invariant BLOCK keys including `log-route`) plus per-profile quality overrides, with every resulting severity unchanged.

## Why
Audit S14, S15: the gate pattern is written three times and 7 of 13 profile keys are repeated identically across three maps.

## Done-criteria
1. A new `.claude/hooks/tests/validation-profile.test.ts` asserts all 39 profile severities equal the pre-change table (strict all BLOCK; balanced and fast as listed in slots/map-A-simplicity.md) and that the CLI dump key order is unchanged.
2. Fatal YAML in fast mode still blocks, allowed log checks still print their warnings first; asserted through the harness on index.ts.
3. write-lane-reachability.test.ts and the validate-*.test.ts suites pass unedited.
4. `bun run hooks:parity` and `bun run contracts:verify` pass.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
