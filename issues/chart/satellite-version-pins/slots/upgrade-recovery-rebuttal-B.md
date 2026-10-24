# Upgrade recovery rebuttal: slot B

## Q1. Non-target version grouping

Disagree with making every upgrade-listed non-target occupy `to_version`. Upgrade membership does not make a site a render target. A subset run neither migrates nor renders that peer, so moving its occupancy to C reserves assignments on C without validating them there and removes its reservation from the renderer named by its unchanged assignment. This also conflicts with Q2's promise to preserve untouched occupancy.

Keep the direct `to_version` rule for actual upgrade targets. For non-targets, use `raw.rendererVersion`. The existing conditional already misgroups non-targets when their file matches their build record; extending it to third-version files expands that problem rather than fixing it.

Evidence, better-than-training, inspected 2026-10-23:

- `scripts/render-sites.ts::renderSites` selects `targets` independently of `upgrade.site_ids`, passes only those targets to the prepass, and renders only that list.
- `scripts/variant-assignment.ts::ensureNetworkAssignments` step 1 reads non-target assignments without migration. Step 2 explicitly skips non-target validation. Steps 3–4 assign occupancy by `plannedVersion`. Step 5 writes targets only.

Paths are relative to `.claude/skills/dev-render-satellite/`.

Done criterion: supply an upgrade list containing an untouched peer and a smaller render target set. The peer's file stays byte-identical, its pair/profile reserves its recorded assignment version, and it does not occupy the requested upgrade version unless its assignment already names that version. Cover both file=build-record and file-at-an-interrupted-third-version cases.
