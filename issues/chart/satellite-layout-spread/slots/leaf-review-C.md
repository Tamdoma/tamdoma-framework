# Leaf review C: satellite-layout-spread drafts

Disagreements only. Live source read 2026-10-21.

## network-assignment-prepass

The design's step (1), echoed in the brief's What, moves "each affected site's file" to its resolved version before the duplicate scan. That makes two criteria unpassable if followed literally. Criterion 4 requires a built, non-upgrade site whose file names the newer version to halt `VARIANT_ASSIGNMENT_INVALID`; moving it down to its build-record version rewrites it silently and prepare passes, because the existing migration rewrites any file whose version differs from target, in either direction. Criterion 2 requires the protected-duplicate halt "with no file written"; migrating first writes files. The pick scopes migration to unbuilt or upgrade-listed sites, and slot pairs do not change during migration, so a pre-write duplicate check under resolved versions still honors the occupancy lesson. [live: .claude/skills/dev-render-satellite/scripts/render-sites.ts `migrateVariantAssignment`; forks/assignment-prepass.md Taken Q3; draft brief criteria 2 and 4]

Replace design order (1) to (3) with: "(1) resolve each affected site's version and parse its file; halt naming both sites when two protected sites hold one pair under their resolved versions, before writing anything; (2) move a file to its resolved version only on a site with no build record or a site listed in a given upgrade, validating every slot against that version's table (the logic of `render-sites.ts` `migrateVariantAssignment`, moved or reused, one copy); (3) release duplicate unbuilt seeds per Q2; (4) capacity check and `assignNetworkPairs` over uncovered sites."

Replace the brief What clause "first moves each affected site's `07-build/variant-assignment.json` to that site's resolved renderer version" with "first moves each unbuilt or upgrade-listed site's `07-build/variant-assignment.json` to that site's resolved renderer version".

## variant-pool

Criterion 2 requires each pair of modules in one slot to differ by at least 24px on a named rect. That includes the hierarchy slot, which this leaf excludes, and whose two modules render identically on a depth-0 page: breadcrumbs emit only under `deep-nav` below depth 0, and the existing geometry proof treats hierarchy as structural presence, not a 24px rect difference. The criterion cannot pass for hierarchy without changing excluded code. [live: .claude/skills/dev-render-satellite/scripts/render-page.ts `breadcrumbs`; test/variant-geometry.test.ts hierarchy/columns/footer structural matrix; draft design Exclusions]

Replace "each pair of modules in one slot differs by at least 24px on a named rect measured on the existing variant-geometry bar" with "each pair of modules in the `header_nav`, `hero`, `columns` and `footer` slots differs by at least 24px on a named rect (the existing header and hero rects, plus the named columns and footer rects this leaf's proof adds); the `hierarchy` pair keeps its structural difference, breadcrumbs present only under `deep-nav` below depth 0".

## placement-mix-rule

Criterion 1 ends "and its `photo` finding row still covers concrete photo defects". No such coverage exists to keep: the mix rule is the only producer of `photo` findings in the current reviewer; the text-over-photos check is a P1 item that maps to other finding kinds. As written the clause names no defect a checker can observe staying covered. [live: .claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md Step 3 Photos, Step 4 findings map]

Replace that clause with "and its Step 4 `photo` finding row covers only a concrete defect visible in one placed entry, named by `entry_index`, never placement-type sameness".

## ISSUE.md drafts

None.
