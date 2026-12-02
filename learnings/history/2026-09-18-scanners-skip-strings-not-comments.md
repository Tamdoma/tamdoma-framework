# Scanners that skip strings but not comments misclassify commented-out config

## Case

astro-baseline-migration (2026-09-18, review-A N3): `migrate-to-baseline.js` shape classifiers and transforms scan JS/TS source with string-aware helpers (`balancedEnd`, `enclosingBrace`, `hasTopLevelComma`) that track `'`, `"`, `` ` `` but not `//` or `/* */` comments. A commented-out `// experimental: { csp: true }` line classifies as a live `legacy` shape; `stepCsp` then splices a multi-line `security: {...}` block into the comment, and every line after the first escapes into live syntax — the candidate build halts `MIGRATION_CANDIDATE_UNBUILDABLE` instead of preflight naming the file.

## Evidence

- `classifyCspShape` searches `/\bexperimental\s*:/` on raw text; a `// experimental:` comment matches.
- `stepCsp` emits `security: {\n  csp: …,\n},` at the match position; inside a line comment only the first line stays commented.
- Same class in `enclosingBrace`/`hasTopLevelComma`/`balancedEnd`: `{`/`}`/`(`/`)`/`,` inside comments miscount depth, so a brace in a comment above `name:` shifts the enclosing-object scan.

## Learning

When a scanner already tracks string state, add the two comment states (`//` to end-of-line, `/* */` to close) — it is the same state machine with two more cases. A scanner that is string-aware but not comment-aware is not "mostly right": commented-out code is a normal authored shape, and treating it as live produces transforms that edit dead text and corrupt the live text around it.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/991
