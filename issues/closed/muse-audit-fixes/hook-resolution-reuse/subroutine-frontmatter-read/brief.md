# Brief: subroutine-frontmatter-read

## What
`.claude/hooks/infrastructure/subroutine-registry.ts` has one `readSubroutineFrontmatter` that returns a status-tagged result distinguishing missing file, absent frontmatter, frontmatter parse error and read failure; the inputs and outputs loaders become thin field extractors over it. The inputs loader keeps its two distinct `console.warn` strings byte for byte and the outputs loader keeps its status and error values.

## Why
Audit S12: two loaders duplicate exists, read, parse and error handling.

## Done-criteria
1. Five cases asserted for each loader: missing file, no frontmatter, malformed YAML, missing field, read throw; warning strings and returned status equal the pre-change values captured in the test.
2. handoff-resolver.test.ts, validate-handoff-schema.test.ts, parallel-execution-mandate.test.ts and extension-verify-gates.test.ts pass unedited.
3. `bun run hooks:parity` and `bun run contracts:verify` pass.
4. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
