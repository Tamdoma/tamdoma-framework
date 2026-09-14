# Brief: deliverable-spec-root

## What
`resolveRepoRelativePath` in `.claude/hooks/infrastructure/deliverable-verification.ts` applies its current normalization (backslashes to slashes, all leading separators stripped, no trim or unquote) and then, only when the first path segment is exactly `.spec` (`.spec` alone or `.spec/...`, never `.specification/...`), passes that stripped repo-relative string to `resolveRepoPathField` so it honors `TAMDOMA_TEST_SPEC_ROOT`; every other input keeps the current strip-and-join behavior byte for byte.

## Why
Audit B2: under the test sandbox this module verifies deliverables against the real `.spec` while every sibling uses the sandbox.

## Done-criteria
1. A test in deliverable-verification.test.ts sets a spec-root sandbox, declares a `.spec/...` deliverable that exists only in the sandbox, and asserts verification passes; it fails on the pre-change code.
2. Table test: `.spec/x`, `/.spec/x`, `\\.spec\\x` route to the spec root; `.specification/x`, `/home/x`, `"quoted"`, ` padded ` and `//x` resolve to the same paths as on the base commit (captured first).
3. hook-runtime-overhead.test.ts passes.
4. `bun run hooks:parity` and `bun run contracts:verify` pass.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
