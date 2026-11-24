# Design: check16-reads-imports

## Binding decisions, verbatim

### Seed decision #813 (issues/chart/truthful-gates/forks/seed-813.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#813, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Check 16 import reading (#813) (issues/chart/truthful-gates/forks/check16.md)

A's pick under autopilot, 2026-11-22, corrected after the final-shape check (slots/final-shape-B.md X1, final-shape-C.md line 3): parse the frontmatter (existing `splitFrontmatter`) with the TypeScript parser; any import declaration whose specifier is the component file counts. typescript is resolved with `require.resolve('typescript', { paths: [__dirname, projectPath] })`, the framework's copy first so fixtures and sites parse with the same version; `pageImports` gains a `projectPath` parameter passed from its callers in `composition-checks.js`. A given composition maps path that does not exist fails instead of "skipped" (B). Reason: one right answer from the language grammar; no regex arms. Rejected: wider regex (keeps missing forms).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- Local names (B K1): a default import and `{ default as X }` give local `X`; `import * as X` gives local `X.default`; `import type` declarations and type-only specifiers never count.
- Check 17 (`checkOverflowCompliance`) has the same silent skip on a given maps path that does not exist and fails the same way (C).
- The TypeScript resolve order lives in one helper, `dev-build-astro/scripts/lib/architecture/typescript-resolve.js`, which inline-markdown-refuses-blocks imports (B I5, C).

### 2026-11-22 operator correction: TypeScript resolver (review-B.md F2, F3)

Operator in door t1xr, 2026-11-22, verbatim: "check16-reads-imports <- approve the resolved change".

Replaces the resolver call in the Check 16 import reading and in D2: `resolveTypeScriptPath(projectPath)` walks the `node_modules/typescript` ancestors of `__dirname` first, then of `projectPath` (Node's candidate walk, by hand), and throws naming both roots when neither has an install, as implemented in `f1184098bc`. Framework-first, site-second order and the no-silent-fallback rule stand. Reason: Bun's `require.resolve('typescript', { paths })` can answer from its install cache ahead of the site copy (review-B.md F2, check-review-b-consumer-layouts log).

### Signposts (issues/chart/truthful-gates/forks/signposts.md)

A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a.

Reason: each pick removes a layer or a copy instead of guarding it, which is what the session goal ("as efficient, as cheap, and as fast as possible") and the eight locks saying "removing or simplifying a step rather than adding another check" ask for. Reading of "simplify" used in every chart (B S7): a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. #804 (a browser look per template) and #795 (proof scripts) are locked additions and are charted as written.

Gives up: migration of in-flight sites, per-page review depth on every round, and repairs of hooks or gates whose layer is being removed.

Drops A would make: none.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: Whether a page imports a file has one right answer from the language grammar. Proven by fixtures at the checker boundary, the first form red before the change. No paid call.

## Leaf architecture

Owned:
- `composition-page-map-resolver.js` `pageImports`
- `composition-checks.js` (the callers and the missing-path branch)
- `typescript-resolve.js` (new, one home for the resolve order; inline-markdown-refuses-blocks imports it)
- their tests

Interfaces:
- `typescript` ^5.9.3 is a framework devDependency already used to parse source (`verify-emdash-seed.ts`); sites pin 6.0.3 through `kit/pattern-package.json`, used only when the framework copy is absent.

Exclusions:
- Check 16's other rules

Open for the plan:
- none
