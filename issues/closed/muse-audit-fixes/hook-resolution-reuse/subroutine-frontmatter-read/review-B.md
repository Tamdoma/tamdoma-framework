# Review B: subroutine-frontmatter-read

Base: e29d584ffbb395ad83ed6921bfbd87a60024363c
Reviewed head: f0056dd19 subroutine-frontmatter-read: single readSubroutineFrontmatter over both loaders

## Diff inspected

- `.claude/hooks/infrastructure/subroutine-registry.ts`: new `SubroutineFrontmatterRead` union and `readSubroutineFrontmatter`; both loaders rewritten as extractors.
- `.claude/hooks/tests/subroutine-registry.test.ts`: new, 15 tests.
- `.claude/hooks/checksums.json`: regenerated, only the two touched entries changed.

## Criteria verification

1. Five cases per loader asserted (missing file, no frontmatter, malformed YAML, missing field, read throw) plus non-array outputs, present pass-through and wrapper checks. Warn strings asserted byte-exact with expected errors computed through the same `extractFrontmatter`/`readFileSync` path. Holds.
2. handoff-resolver (50), validate-handoff-schema (274), parallel-execution-mandate (16), extension-verify-gates (14) pass unedited; worker's combined-run failures reproduced identically on stashed baseline (isolation artifact, not a regression). Holds.
3. `bun run hooks:parity` exit 0 (13 pass); `bun run contracts:verify` ok. Holds.
4. `generate-checksums.ts` was the last write; checksums.json diff contains only `infrastructure/subroutine-registry.ts` and the new test file. Holds.

## Behavior equivalence

- `read-failed` -> `frontmatter-unparseable` (outputs) and "Could not load" warn (inputs) reproduces the old catch-all exactly; `extractFrontmatter` cannot throw, so the catch still covers only `readFileSync`.
- Warn strings byte-identical; status literals unchanged; no signature or caller changes.
- `no-frontmatter` and missing-field both map to `absent`/null as before.

## AREA.md check

`.claude/hooks/AREA.md` names 13 paths; all exist from repo root. New test file follows the documented `<module>.test.ts` convention; no index update owed.

## Evidence

- `bun run hooks:selftest` run by B after the worker: 1365 pass, 0 fail across 92 files.
- `git status` clean after commit f0056dd19; no `issues/` paths on the branch.

## Findings

None.

## Verdict

ready
