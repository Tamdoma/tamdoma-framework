# Brief: satellite-pinned-favicons

## What

One `FAVICON_MIN_VERSION = "1.7.0"` predicate (frozen bundles 1.7.0 and newer emit `/favicon.png`, 1.0.0 to 1.6.3 do not) replaces the `=== currentVersion` checks in `favicon-assign.ts` `planFavicons` (render targets and `--favicon-reassign` eligibility) and in `photo-gate.ts` (favicon verification and PNG commit). The false comment "older pinned bundles emit no favicon reference" goes.

## Why

Tamdoma/tamdoma-framework#370: sites pinned to 1.9.1 with no favicon record got no favicon planned, so the audit halted `ICON_LINK_TARGET_MISSING` because the 1.9.1 bundle links `/favicon.png`. The only workaround forced the whole network onto the newest renderer.

## Done-criteria

1. A site pinned to a renderer at or above 1.7.0 but below the current one, with no favicon record, gets a favicon planned and verified with its record and PNG written by the photo gate and by network-build, so its built `dist` holds the `/favicon.png` its pages link.
2. A site pinned below 1.7.0 with no favicon record gets no fresh favicon allocation and no newly written record or PNG; network-build's verification and rebuild of an existing recorded mark is unchanged, and the photo gate keeps its photo-renderer support floor. (A,B)
3. `--favicon-reassign` accepts a live site pinned at or above 1.7.0 that holds a record, and still halts `FAVICON_REASSIGN_NOT_TARGET` for a site pinned below 1.7.0.
