# Occupancy scan before in-run version migration misses the post-migration pair

Date: 2026-09-29
Leaf: variant-geometry (review nit)

## Case

`renderSites` runs `ensureNetworkAssignments` (occupancy scan + missing-file writes, grouped by renderer version) before the per-site loop, where `migrateVariantAssignment` rewrites an upgrade site's file to the new version. The scan groups by the version written in each recorded file, so a site recorded on the old version and being upgraded is invisible to the new version's occupancy group.

## Evidence

`render-sites.ts`: `ensureNetworkAssignments` call sits above the loop containing `migrateVariantAssignment`; `variant-assignment.ts` `recordedPairKey` returns null when `file.renderer_version !== version`. With an upgrade intent plus a missing assignment file on the same run, the missing site can be assigned the pair the upgrade preserves — two sites sharing a `(header_nav, hero)` pair on the new version.

## Learning

A dedup/occupancy pre-pass grouped by a mutable field must either run after mutations on that field or count the post-mutation value. "Read recorded assignments" is only safe when the axis it groups by cannot change between the scan and the render.

Applied 2026-11-17 by 861191b49c (variant-assignment.ts): occupancy is grouped by the planned post-migration version
