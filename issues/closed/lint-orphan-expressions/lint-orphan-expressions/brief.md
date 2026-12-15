# Brief: lint-orphan-expressions

## What

`biome.json` sets `linter.rules.suspicious.noUnusedExpressions` to `"error"` for the whole lint scope and adds `.claude/**/*.test.mjs` to `files.includes`. The existing `bun run lint` step, already part of `framework:verify:cheap`, then fails a test file holding an orphaned `test.each` callback statement such as `("title %s", async (v) => { ... });`. No new test, script or check.

## Why

When a `test.each` call is cut part way, its callback stays behind as a statement that parses, never runs, and leaves the suite green (Tamdoma/tamdoma-framework#1062, lesson `learnings/history/2026-12-06-array-row-trim-orphans.md`). Today `bun run lint` passes such a file because the rule that names the defect is off and `.mjs` tests are outside lint.

## Done-criteria

1. `bun run lint` on the leaf's head exits 0 with the rule at error and `.claude/**/*.test.mjs` included.
2. Linted with the leaf's `biome.json` at `--diagnostic-level=error`, an orphaned callback statement exits non-zero with a `lint/suspicious/noUnusedExpressions` diagnostic on that statement, both in a TypeScript test file holding a real historical orphan and in a `.test.mjs` file. With the base's `biome.json` the same files exit 0.
