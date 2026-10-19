# Brief: project-status-pages

## What
Before status pages are emitted, finalize produces missing page data and, when the project has none, a project status component, keyed by full route. Generated page bodies hold only components. Project-authored pages and components are kept. The tag scanner ignores script and comment text and still finds real tags in markup. Check 2 is unchanged (A,B).

## Why
The generator emits inline tags when no status component exists (`.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs:30-39`, `:330`), Check 2 denies them (`scripts/lib/architecture/scan-helpers.js:4-10`), and page data has no producer (`:268-285`), keyed by basename so two offers' thank-you pages can share copy (#247).

## Done-criteria
1. A first-form site with no status component or page data builds status pages that pass Check 2 with no inline tags.
2. Two offers with different thank-you routes get their own page data.
3. A project-authored status page or component is kept unchanged.
4. A tag inside a script or comment is not reported, and the same tag in markup is.
5. A real finalize session at this leaf's head produces the missing status assets and the built site is admitted by Check 2 and the post-build gate, recorded with revision, date and command.
