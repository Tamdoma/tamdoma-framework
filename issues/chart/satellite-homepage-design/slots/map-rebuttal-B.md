# Slot B: disagreement-only rebuttal

## B1. Font choice does not require a new package per site

**Merged line 38:** “Fonts: free choice means new font packages per site.”

That implication is false. The model can choose among existing delivered families, use system fonts, or reuse an available licensed local font without adding a package. Arbitrary new families would need an asset and licensing contract, but this is a separate decision from who chooses typography. The current satellite renderer already resolves faces through a versioned font manifest and copies their files and licenses. Evidence: `.claude/skills/dev-render-satellite/scripts/profiles.ts:245`, `.claude/skills/dev-render-satellite/scripts/site-dist.ts:687`. The mockup font contract also explicitly supports system and available licensed local fonts. Evidence: `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md:102`.

Replace with: “Open: whether model font choices are limited to existing delivered fonts or may introduce new font assets. New assets need recorded provenance, licensing, and reproducible delivery.”

## B2. Homepage changes can lower the existing DOM metric

**Merged line 44:** “A homepage change alone cannot lower whole-site DOM overlap while inner pages stay shared.”

This strengthens my claim incorrectly. I said it cannot **guarantee low** whole-site overlap, not that it cannot lower it at all. The check compares sets of exact per-page structural hashes. Replacing a shared homepage hash with a distinct one can reduce their intersection and increase their union even when all inner pages remain unchanged. Evidence: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1005`, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1948`. My original limitation is at `issues/chart/satellite-homepage-design/slots/map-B.md:59`.

Replace with: “A homepage change alone cannot guarantee that whole-site DOM overlap passes while inner pages stay shared.”

## B3. Structural input changes require review, not automatic redesign

**Merged line 53:** “Structural changes to copy, nav or photos require a new design revision and re-review. (B)”

That turns an open ownership question into a settled mandatory revision. My recommendation requires renewed visual verification for structural copy changes. A new design revision is needed when bindings become invalid or review finds that the accepted composition no longer works. A valid bound update does not inherently need rewritten design source. Evidence: `issues/chart/satellite-homepage-design/slots/map-B.md:45`. Which copy, navigation, and photo changes require a design revision was explicitly left as the closing question. Evidence: `issues/chart/satellite-homepage-design/slots/map-B.md:96`.

Replace with: “Bound updates may preserve the saved composition. Structural input changes require renewed review. Invalid bindings or a failed composition require a bounded design update. The exact revision policy for copy, navigation, and photos remains open.”
