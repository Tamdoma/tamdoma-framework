# Which linter replaces the dropped gate, and how does it start green?

## Question
Operator asked for the simplest linter at the root after dropping the old quality gate. Choose the tool, the file set, and how existing findings are handled so the new gate is green on day one.

### Carries
- decisions/quality-maintainer-gate.md: "Simplest, least complicated solution."
- The old gate's scopes: `.claude/hooks`, `.claude/skills`, `.claude/workspaces`, `.claude/workflow`, `.claude/scripts`, `integrations`, `shared`.

## Findings
- (A, measured 2026-09-13) Biome 2 with default recommended rules over those scopes: 2126 files in 164 ms, 358 errors, 861 warnings, 742 infos. About 250 of the errors are accessibility rules firing on HTML, Astro and TSX templates inside skill kits. About 100 errors are in TypeScript code: assignment inside an expression (37), callbacks that return a value into forEach (28), control characters in regex (18), declarations inside switch cases and inner functions (8), and a handful of one-offs. Warnings are dominated by non-null assertions (438) and `any` (53).
- (A) Biome is one dev dependency, one `biome.json`, no plugin chain and no tsconfig wiring. eslint needs `eslint`, `typescript-eslint`, `@eslint/js` and a config that points at the six root tsconfigs.
- (A) Root `devDependencies` currently hold only type packages and typescript.

## Resolution
Operator 2026-09-13: "4a". Biome, default recommended rules, TypeScript files only, accessibility rule group off. Errors fail the gate, warnings pass. One root dev dependency, one `biome.json`, one `lint` script added to `framework:verify:core`. The leaf fixes the existing code errors so the gate lands green. Foreclosed: eslint, changed-files-only gating, linting HTML and Astro templates.
