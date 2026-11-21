# Brief: check16-layout-follow

## What

#758. In `dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` (`pageImports`) and `composition-checks.js` (`checkCompositionParity`, check 17 overflow), each composition section resolves where it renders: in the page body, or inside one local `.astro` layout the page renders. That layout's imports and render order scope the sections it renders. Page-local import diagnostics stay reported. Check 17 reads the section file from the same scope.

Observable outcome: template-family member pages that render a shared layout no longer report "missing import" for its sections.

## Why

#758: check 16 read only the page's own imports, so every member page rendering a family layout reported missing imports (1686 lines on Korvat).

## Done-criteria

1. #758 Expected behavior ("Sections imported by the layout a page renders count as imported for that page"): a family route importing sections passes; a member page rendering a layout that imports them passes; a mixed page with a direct hero and a layout-owned FAQ passes; a layout missing a section fails; a layout rendering sections out of order fails; a layout imported but not rendered does not count; a layout with an extra section import fails (final-check-D K3); a correct layout with an unresolved page import still reports that import; a layout-owned section that overflows is reported by check 17 (B LR6). Proof: cases in `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts`; the layout-dependent pass cases fail on main, and the family-route case (already passing, #483) stays as a regression control.
