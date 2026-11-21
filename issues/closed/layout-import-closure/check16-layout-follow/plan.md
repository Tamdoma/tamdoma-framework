# Plan: check16-layout-follow

#758: check 16 (`checkCompositionParity`) and check 17 (`checkOverflowCompliance`) resolve each composition section against the scope that renders it — the page body, or one local `.astro` layout the page renders (one hop, no recursion). That layout's imports and render order scope the sections it renders. Page-local import diagnostics stay. Check 17 reads the section file from the same scope.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` — `pageImports`, `matchComponent`, `sectionComponent`.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` — `checkCompositionParity`, `checkOverflowCompliance`, `extractRenderOrder` (uses `splitFrontmatter` from `scan-helpers.js`).
- `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` — case list committed at dd007ea9d; fixtures `MEMBER_PAGE`, `MEMBER_LAYOUT`, `memberProject`, `checkBlock`.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js:1446-1472` — how check 16 string findings and check 17 `{file, section, issue}` findings print.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:320-345` — the service-family shape: member page renders a layout plus direct sections.
- `.claude/hooks/tests/build-routes.test.ts` — direct `checkCompositionParity` consumers; no layout use, must stay green.
- `issues/chart/extraction-lane/slots/final-check-D.md` K3 (extra layout section import fails) and `leaf-review-B.md` LR6 (overflow section through layout scope) — embedded in criterion 1.

## Decisions

- D1. A section's scope set per route file = the page file plus each rendered, resolved, non-map local `.astro` import of that page, in body render order. One hop: a layout's own `.astro` imports are never followed (locked design: no recursive walk).
- D2. Layout candidacy: a `pageImports` entry that resolves to a real file, whose local name appears as a tag in the page body's `extractRenderOrder`, and whose resolved path does not `matchComponent` any component-map `astroComponent` (map components are sections, not layouts). An imported-but-unrendered `.astro` is not a scope. Every rendered candidate is its own scope; "one layout" in the contract bounds hop depth, not scope count — no ordering special-case for two rendered layouts (deviation candidate for review: B may read the contract's "one" as at-most-one).
- D3. Attribution: a section counts as imported in the first scope (page first, then layouts in render order) whose imports match its resolved `astroComponent`; order is checked per scope, comparing that scope's own render order filtered to its attributed sections. A section matching no scope keeps today's `missing import` finding on the unit name.
- D4. The extra-import and import-source-unresolvable diagnostics run per scope file; layout-file findings name the scope's project-relative path, mirroring the page's existing `<file>: …` shape.
- D5. Check 17 reads the section file from the same scope: each unit file's scope list is built identically; a section resolves its component file through the scope whose imports match; markup bodies = [owning scope body] + [component file], falling back to the page body when the import is unresolved (today's behavior for missing imports). Layout-scope `import source not resolvable` findings are reported for the same reason page-scope ones are — the scope file's imports are broken.
- D6. No signature churn: `pageImports` and `matchComponent` stay as-is; scope building lives in `composition-checks.js` beside `extractRenderOrder` (which it shares for layout bodies). `check16-used-imports` owns `pageImports`'s used-import accounting on the same file — this leaf adds no changes there beyond what scope resolution needs.

## Credentials / grants

No `env_names`, no `Missing:` lines, no `produces`, no grants, no paid or live operations. None needed.

## Checklist / waves

Serial-solo: one unit, no workers. A implements.

- U1 (wave 1): `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js`, `composition-page-map-resolver.js` (D6 note: resolver only if scope building needs a helper better placed beside `pageImports`). Shared test resource: none (tmp-dir fixtures). Prerequisite: none. Criterion 1.
- Docs affected: none — `fidelity-gate.md`/`post-build-gate.md` state parity outcomes, not the import-resolution mechanism. One line, no edits.

## Criterion proofs

### Criterion 1 — #758 expected behavior

Real boundary: the architecture CLI (`verify-astro-architecture.js`) running checks 16/17/18 over materialized tmp projects; coverage CLI as in existing tests. State before: every layout-owned section reads `missing import`; check 17 reads no layout file. State after: sections resolve through the rendered layout's scope. Product failure caught: regression to page-only import resolution (1686-line false positives, #758).

Command: `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` — cases (all in committed diff dd007ea9d):

- family route importing sections passes → existing criterion-1 test (regression control, already green).
- member page rendering a layout that imports the sections passes → `#758: a member page rendering a layout…` — red on main: `missing import for comp-family-hero`, `comp-family-faq` (log below).
- mixed page (direct hero + layout-owned FAQ) passes → `#758: a mixed page…` — red on main: `gljiva-f: missing import for comp-family-faq`.
- layout missing a section fails → `break #758: a layout missing a section import` — red on main; discriminates post-fix via `not.toContain('missing import for comp-family-hero')`.
- layout out-of-order fails → `break #758: a layout rendering sections out of order` — red on main; post-fix asserts `gljiva: (Order mismatch|Render count mismatch)` (main's red is missing-import instead — the assertion is discriminating).
- imported-but-unrendered layout does not count → `break #758: a layout imported but not rendered` — passes on main (same finding pre/post; criterion locks post-fix behavior, regression value).
- layout extra section import fails (D K3) → `break #758: a layout with an extra section import` — red on main; post-fix asserts `extra imported component FamilyBody`.
- unresolved page import still reported beside a correct layout → `break #758: a correct layout with an unresolved page import` — red on main; post-fix asserts only `not resolvable` remains, `not.toContain('missing import')`.
- layout-owned overflow via check 17 (B LR6) → `#758: a layout-owned overflow section…` — red on main: `readmore requires aria-expanded/aria-controls` on `gljiva-e.astro [comp-prose]`; the same test's missing-markup half asserts the strategy violation fires post-fix while check 16 stays green.

Red output (second run, tightened assertions): `check criterion1-layout-scope: 1` — 7 fail / 12 pass; fails are exactly the 7 discriminating new cases (`/home/ivan/Work/infra/tamdoma/framework/issues/open/layout-import-closure/check16-layout-follow/implementation/check-criterion1-layout-scope-1795246884273-1489685.log`). Baseline pre-test: `check baseline-composition-page-map: 0` (11 pass) at `implementation/check-baseline-composition-page-map-1795246738929-1447626.log`.

Size: seconds. Rerun trigger: any diff touching the two lib files or the test file.

Condition trace (each decision vs criterion conditions):

- "renders" condition (imported ≠ rendered): D1/D2 gating proven by the unrendered-layout case — no finding may appear for a layout the body never tags; covered, same invocation.
- "the layout's imports AND render order": D3's per-scope order proven by the out-of-order case (order read from the layout body, not the page).
- "page-local import diagnostics stay": D4/B5 asserts the unresolved page import is the sole remaining finding — the condition cannot silently drop.
- "extra section import fails" in the layout scope (K3): D4/B4 asserts `extra imported component FamilyBody` — scope-extended extra-import check, not just page.
- "check 17 reads the same scope" (LR6): D5/P3 asserts green when markup lives only in the layout body — impossible on page-only reading.
- D2's multi-layout generality: no criterion conditions it; no case beyond the single-layout set (documented for review).

## Implementation notes

- 2026-11-21 — F2 preserves Check 16's route-wide section order when assembling render positions across the page and its layout. Brief criterion 1 requires the mixed direct hero and layout-owned FAQ case, and design pick 6a scopes source resolution to the file that renders each section. The existing order guarantee is in `subroutines/phases/post-build-gate.md:145-153`.
