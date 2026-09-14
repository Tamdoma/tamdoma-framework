# Brief: safe-require-removal

## What
`.claude/hooks/infrastructure/safe-require.ts` is deleted together with its two rows in `.claude/hooks/tests/hook-syntax.test.ts` (the CRITICAL_HOOKS entry and the EXPECTED_EXPORTS row) and its line in `.claude/hooks/README.md`.

## Why
Audit S17: zero runtime callers, and `validateModuleSyntax` runs `vm.Script` over TypeScript source, which cannot validate TS.

## Done-criteria
1. No live code, test or README under `.claude/`, `integrations/`, `shared/` or `package.json` references `safe-require`, `safeRequire`, `safeRequireAll` or `validateModuleSyntax` (grep; the chart, intake, issue records and `muse-audit.md` are immutable records and excluded).
2. hook-syntax.test.ts passes.
3. Regenerated checksums.json has no safe-require row.
4. `bun run hooks:parity` and `bun run contracts:verify` pass.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
