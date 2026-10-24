# Brief: network-assignment-prepass

## What

One shared network pre-pass in the satellite renderer's source scripts owns every variant-assignment write before a bundle runs. The photo gate (`photo-gate.ts`) runs it before any `prepareSite` call and network-build (`render-sites.ts` `renderSites`) runs it in place of its current `ensureNetworkAssignments` call. The pre-pass plans every change in memory before writing: it moves each unbuilt or upgrade-listed site's `07-build/variant-assignment.json` to that site's resolved renderer version, releases duplicate lone seeds on unbuilt sites and spreads every uncovered site, using the planned post-migration state; a built site without an upgrade keeps its assignment version, so a mismatch still halts `VARIANT_ASSIGNMENT_INVALID`. (A,B,C) The photo gate accepts the same `--upgrade <file>` as network-build. A `--reply done` gate run never erases an affected site's existing placements by omission.

## Why

The photo gate's prepare writes an independent per-site seed before the network spread runs, so sibling sites share (hero, columns) and (header_nav, footer) pairs and rendered review fails them (#321). A site gated but not yet built resolves the current renderer while its assignment still names the old one, so a gate rerun to re-record content hashes halts `VARIANT_ASSIGNMENT_INVALID` and network-build halts `PHOTO_PLACEMENT_STALE`, with no route between them (#326).

## Done-criteria

1. On a fresh 5-site network, `runPhotoGate` with no `--reply` leaves every site with a variant-assignment file, no two sites share a (hero, columns) pair or a (header_nav, footer) pair, and the files equal what `renderSites` would write for the same network; the bundle prepare writes no assignment file; a second identical gate run changes no assignment file.
2. On an unbuilt site whose `source: seed` assignment shares a pair with another recorded site, the pre-pass rewrites it to a free pair; a built site, or a `review` or `fixture` assignment, keeps its pair; among unbuilt seed holders of one pair the lowest site id keeps it; two built or `review`/`fixture` sites sharing a pair halt `VARIANT_ASSIGNMENT_INVALID` naming both sites, with no file written.
3. A placed, unbuilt site whose assignment names an older renderer version than the one it resolves to, with an edited placed page, completes `runPhotoGate --reply done` with its placements: the assignment names the resolved version, `photos.json` `_content_hashes` match the current page bodies, and a following `renderSites` on the same sites passes the photo stale check. A module absent from the resolved version's table re-spreads a `seed` assignment on an unbuilt site and halts `VARIANT_ASSIGNMENT_INVALID` for a built site or a `review`/`fixture` assignment.
4. A built site listed in an `--upgrade` file whose assignment already names the upgrade's target version while its build record names the older version (the state a failed upgrade build leaves) completes `runPhotoGate --upgrade <file> --reply done`, and the same run without `--upgrade` halts `VARIANT_ASSIGNMENT_INVALID` as today.
5. In a network with one upgrade-listed site and one site with no assignment file, the new site is never given the pair the upgraded site's migrated assignment holds, in both the gate and `renderSites`.
6. A `--reply done` gate run whose placements omit an affected site that already holds non-empty `06-images/photos.json` entries halts naming that site and writes no `photos.json`.
