# Review A: check16-layout-follow

Base: `008cc3963835` (AKROGON_BASE). Reviewed head: `33b6f66284`. Diff: `composition-checks.js` (+83/-30), `composition-page-map.test.ts` (+262).

## Evidence

- `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` → 19/19 pass on `33b6f66284`, `check criterion1-layout-scope: 0` (`implementation/check-criterion1-layout-scope-1795246988027-1515945.log`); pre-implementation red run of the same head-of-tests: `check criterion1-layout-scope: 1` with exactly the 7 discriminating new cases failing (`…1795246884273…`).
- `build-routes.test.ts` 10/10 (`check build-routes: 0`), `reader-consistency.test.ts` 9/9 (`check reader-consistency: 0`) — direct `checkCompositionParity` consumers unchanged.
- `akrogon verify` → `verify leaf 33b6f662845080d7921ca862ff451d3ac54b1a9c: green` (all configured `checks`).
- Ad-hoc probe: page rendering two non-map layouts whose sections split across them → `ok: true` (per-scope attribution holds for multiple layouts).

## Findings

No Fixes. Each criterion-1 sub-case has a discriminating test:

- Layout pass cases (member page, mixed page, layout-owned overflow) fail on main for their intended reasons and pass on head — fail-before/pass-after shown.
- Layout missing section, out-of-order, extra import, unrendered layout, unresolved page import — each asserts the specific named finding, with negative assertions (`not.toContain('missing import for comp-family-hero')`, `not.toContain('missing import')`) keeping the cases discriminating rather than red-by-any-finding.
- Regression control: the pre-existing 11 tests (family-route case, #483) unchanged and green.

Code review against plan D1–D6: attribution is first-matching scope, page first; per-scope order compares the scope's own render order; extra/unresolvable-import diagnostics run per scope file; check 17 reads `[scope body, component file]` and falls back to the page body when no scope resolves the import (unchanged pre-fix behavior for genuinely missing imports). One hop enforced: `renderScopes` never follows a layout's own `.astro` imports.

Docs: `fidelity-gate.md`/`post-build-gate.md` describe check-16 outcomes (parity, order, count), not the import-resolution mechanism — no documented behavior changed. No `AREA.md` in the diff.

## Nits

- N1. A page rendering several non-map `.astro` components scopes each independently (plan D2); the contract's "one local .astro layout" could be read as at-most-one. Probe shows split sections across two rendered layouts resolve correctly; deferred — no fixture or consumer evidence names the two-layout shape as wrong today.
- N2. A section imported by the page but rendered only inside the layout is attributed to page scope and fails `Render count mismatch` rather than passing. Stricter but coherent with "imports scope the sections the file renders"; no criterion names the shape.

## Grants / paid ops / fixtures

None used; none required. No cleanup owed.

## Verdict

`ready`
