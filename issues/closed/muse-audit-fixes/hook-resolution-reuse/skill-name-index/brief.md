# Brief: skill-name-index

## What
`buildSkillRegistry` in `.claude/hooks/infrastructure/skill-registry.ts` builds a `nameMap` in the same loop as `aliasMap`, keeping the first skill registered under a name, and `getSkillByName` uses it for the direct lookup while preserving direct-name precedence over aliases and the `{ ...aliased, resolvedFromAlias }` copy. The unreachable FAIL branch in `runSelfTest` (the `!skillWithManifest || skillWithManifest.inputs` check) is removed, keeping the pass path, the catch path and the reported totals.

## Why
Audit P6, S8: a linear scan on a hot path and a self-test branch that cannot fail.

## Done-criteria
1. A test registers two skills sharing a name and asserts `getSkillByName` returns the first, matching pre-change `find` behavior; alias lookup still returns a copy with `resolvedFromAlias`.
2. Cache invalidation rebuilds `nameMap` (assert after invalidation).
3. `runSelfTest` output for the manifest check is unchanged on the live registry (run the module CLI before and after and diff the lines).
4. hook-syntax.test.ts, registry-path-normalization.test.ts, write-lane-reachability.test.ts and validate-handoff-schema.test.ts pass.
5. `bun run hooks:parity` and `bun run contracts:verify` pass.
6. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
