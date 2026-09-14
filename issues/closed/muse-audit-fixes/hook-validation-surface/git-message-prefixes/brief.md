# Brief: git-message-prefixes

## What
`.claude/hooks/infrastructure/git-messages.ts` classifies a prefix once into seven kinds (fix, dev, arch-design, write, test, admin-meta, cast, with `dev-fix-` matched before `dev-`), and `resolveBranchType` and `resolveCommitType` map that kind through two lookup tables, keeping `write-` as `feature/` for branches and `docs` for commits and unknown prefixes as feature/feat.

## Why
Audit S2: two `startsWith` chains differing only in return values.

## Done-criteria
1. git-messages.test.ts passes; a table test asserts every prefix maps to the same branch and commit type as the pre-change functions, including `dev-fix-`, `write-` and an unknown prefix.
2. `bun run hooks:parity` and `bun run contracts:verify` pass.
3. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
