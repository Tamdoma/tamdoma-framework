# Check 16 import reading (#813)

## Question

How does Check 16 find a page's import of a composition component?

### Carries

Seed decision #813 (forks/seed-813.md). page-data-by-script keeps `.astro` page files importing components, so the check keeps its subject (A, B, C).

## Findings

- `composition-page-map-resolver.js` `pageImports` regex misses `import X, { type Y }`, multiline, `import * as`, `import { default as X }` (A, B, C).
- `checkCompositionParity` returns ok "skipped" when the given maps path does not exist (B G7).
- Charting proof: from `<Buffalo>/.claude/skills/dev-build-astro/scripts/lib/architecture`, `node -e "require('typescript')"` resolved typescript 5.9.3 at `<Buffalo>/node_modules/typescript`, 2026-11-22. Limits: one consumer; a consumer without root `node_modules` is not observed, which C's resolution paths cover.

## Taken

A's pick under autopilot, 2026-11-22, corrected after the final-shape check (slots/final-shape-B.md X1, final-shape-C.md line 3): parse the frontmatter (existing `splitFrontmatter`) with the TypeScript parser; any import declaration whose specifier is the component file counts. typescript is resolved with `require.resolve('typescript', { paths: [__dirname, projectPath] })`, the framework's copy first so fixtures and sites parse with the same version; `pageImports` gains a `projectPath` parameter passed from its callers in `composition-checks.js`. A given composition maps path that does not exist fails instead of "skipped" (B). Reason: one right answer from the language grammar; no regex arms. Rejected: wider regex (keeps missing forms).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- Local names (B K1): a default import and `{ default as X }` give local `X`; `import * as X` gives local `X.default`; `import type` declarations and type-only specifiers never count.
- Check 17 (`checkOverflowCompliance`) has the same silent skip on a given maps path that does not exist and fails the same way (C).
- The TypeScript resolve order lives in one helper, `dev-build-astro/scripts/lib/architecture/typescript-resolve.js`, which inline-markdown-refuses-blocks imports (B I5, C).
