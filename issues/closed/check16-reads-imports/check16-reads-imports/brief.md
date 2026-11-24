# Brief: check16-reads-imports

## What

`dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` `pageImports` parses the page frontmatter (existing `splitFrontmatter`) with the TypeScript parser. A default import and `{ default as X }` give local `X`; `import * as X` gives local `X.default`; `import type` declarations and type-only specifiers never count. typescript is resolved by a new helper `scripts/lib/architecture/typescript-resolve.js` that walks the `node_modules/typescript` ancestors of `__dirname` first, then of `projectPath`, and throws naming both roots when neither has an install (operator-approved replacement of `require.resolve('typescript', { paths: [__dirname, projectPath] })`, 2026-11-22, since Bun can answer that call from its cache ahead of the site copy; review-B.md F2, F3); `pageImports` gains a `projectPath` parameter from its callers in `composition-checks.js`. Checks 16 and 17 (`checkCompositionParity`, `checkOverflowCompliance`) fail when a given composition maps path does not exist, instead of skipping.

## Why

Check 16 reported "missing import" for pages importing the component as `import X, { type Y } from`, because the regex accepts only `import X from` (Tamdoma/tamdoma-framework#813). The same regex misses multiline, `import * as` and `import { default as X }`. A wrong maps path passes the whole check as skipped (slot B, map-B.md G7).

## Done-criteria

1. Check 16 passes a page importing the component as `import X, { type Y } from`, multiline, `import * as X` rendered as `<X.default />`, and `import { default as X }`; it fails a page that only has `import type { Props } from` the component, and a page that does not import it. The first form fails today.
2. Checks 16 and 17 given a composition maps path that does not exist fail naming the path.
3. The architecture tests pass, run from the framework root with no site `node_modules`.
