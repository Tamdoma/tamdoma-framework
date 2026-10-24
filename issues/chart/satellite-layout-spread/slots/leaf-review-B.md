# Slot B leaf review

Evidence tiers: B = better-than-training, inspected source; O = approved chart contract. All evidence read 2026-10-21. S = `.claude/skills/dev-render-satellite`.

## network-assignment-prepass

**F1 — The general migration instruction contradicts criterion 4.** What says every affected file moves to its resolved version; architecture step 1 says the same. Applied to a built site without `--upgrade`, this downgrades its assignment to its old build-record version instead of preserving the required mismatch halt.

Replace What's migration sentence and architecture step 1 with:

> Plan migrations for unbuilt affected sites and affected sites explicitly listed in the supplied upgrade intent. A built site without an explicit upgrade keeps its assignment version; an assignment/bundle version mismatch still halts `VARIANT_ASSIGNMENT_INVALID`. Validate target modules, release duplicate unbuilt seeds under Q2, and spread uncovered sites using the planned post-migration state.

Evidence: B, `S/scripts/render-sites.ts::resolveRendererVersion,migrateVariantAssignment`; O, `forks/assignment-prepass.md`, Taken Q3 and draft criterion 4.

**F2 — Immediate migration writes conflict with criterion 2's no-write halt.** Reusing today's migration function before scanning can write one upgraded assignment before discovering protected duplicate holders elsewhere.

Add to architecture after step 1:

> Compute migrations, duplicate resolution and capacity allocation in memory before writing assignment files. Occupancy uses the planned post-migration assignments. A protected-pair collision halts naming both sites before any assignment file is created, rewritten or deleted.

Evidence: B, `S/scripts/render-sites.ts::migrateVariantAssignment` writes immediately; `S/scripts/variant-assignment.ts::ensureNetworkAssignments` scans persisted occupancy. O, draft criterion 2. This preserves migrate-before-scan semantics while making the no-write promise achievable.

**F3 — The built-network exclusion contradicts required ownership.** Replace “already-built consumer networks (their repair is a renderer_upgrade plus a review round, recorded in the close text)” with:

> Changing protected built-site layout pairs is excluded. Explicit renderer-upgrade migration, recovery from a failed upgrade build, and detection of protected duplicate pairs remain in scope. Existing built networks with duplicate protected pairs require subsequent review repair.

Evidence: O, draft criteria 2–5 and `forks/assignment-prepass.md`, Taken Q2/Q3. B, `S/scripts/render-sites.ts::migrateVariantAssignment` preserves slots during migration.

## variant-pool

**F4 — Criterion 2 leaves the separation viewport unclear and references an unnamed proof standard.** The existing geometry proof measures separation at 1440 and mobile overflow at 360, rather than imposing its desktop geometry on mobile.

Replace criterion 2 with:

> Every module in the new table renders through `renderPage` with the generated stylesheet at 360x800 and 1440x900, with document scrollWidth at most clientWidth + 1. At 1440x900, each pair of modules within a slot differs by at least 24px in a named composition element's position or size, with other slots and content held constant. Hero separation also holds with an empty meta description. Module lists come from the new version's modules.json.

Evidence: B, `S/test/variant-geometry.test.ts::separated` and desktop geometry/mobile smoke groups; `S/templates/styles.ts::tokensToStylesheet` intentionally collapses columns below 48rem. O, `forks/variant-pool.md`, Taken requires visible distinction without prescribing mobile separation.

## placement-mix-rule

none
