# Brief: rule-path-helper

## What
The identical repo-path resolution in `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` and `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` (backslash normalize, `.spec` via `resolveRepoPathField`, leading slash and relative via repo root join, absolute passthrough) moves to one shared helper at `.claude/hooks/infrastructure/enforcement/rule-path.ts` (not inside `rules/`, because engine.ts loads every .ts file there and rejects any without a registered rule id) that is an exact copy of that policy, and both rules call it; each keeps its own error behavior and manifest boundary check. In `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts` the unreachable `'Tasks'` ternary branch becomes the literal `'skills'`.

## Why
Audit S1, S7.

## Done-criteria
1. context-embed.test.ts, manifest-enforcement.test.ts and pending-log-read.test.ts pass unedited; `bun run hooks:parity` passes, proving the loader still accepts the rules directory.
2. New `.claude/hooks/tests/rule-path.test.ts` covers the four branches with the exact outputs of the pre-change functions.
3. The general `normalizeRepoRelative` in paths.ts is not used for this helper (S23 dropped). The engine allowlist and loader are untouched.
4. `bun run hooks:parity` and `bun run contracts:verify` pass.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
