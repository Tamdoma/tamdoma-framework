# Brief: satellite-upgrade-recovery

## What

In `ensureNetworkAssignments` step 1, a built render target listed in the `renderer_upgrade` plans the upgrade's `to_version` whatever version its `variant-assignment.json` holds; the "matches neither upgrade target nor build record version" halt goes. In `render-sites.ts` `renderSites`, a halt from `planFavicons` or the `ensureNetworkAssignments` prepass appends one failed `network-build` phase_log entry before the original halt is raised.

## Why

Tamdoma/tamdoma-framework#374: a network-build upgrade to B halted mid-network, leaving never-rendered sites with assignment B and build record A. The natural recovery, upgrading to the fixed renderer C, halted on every such site, and the run wrote no failed network-build entry, so status still showed the previous run's halt.

## Done-criteria

1. A built site with build record version A and assignment version B, rendered under a `renderer_upgrade` to C, is migrated to C with its slots, profile and source kept and renders at C, including when its source is `review` or `fixture`; a repeat run with the same upgrade writes no assignment file.
2. The same state still halts before any assignment write when a slot module or the profile is absent from C's tables (`VARIANT_ASSIGNMENT_INVALID`, `VARIANT_PROFILE_UNKNOWN`), and a built site not listed in the upgrade whose assignment version differs from its resolved version still halts as today.
3. When `planFavicons` or the `ensureNetworkAssignments` prepass halts inside `renderSites`, the network ledger gains exactly one failed `network-build` phase_log entry carrying the halt's code and message, no site-render entry and no build record is written, and the original halt is raised with its code; a `dev_source` run writes no ledger entry, and a `RENDERER_VERSION_UNAVAILABLE` halt from the prepass still defers to the per-site loop.
