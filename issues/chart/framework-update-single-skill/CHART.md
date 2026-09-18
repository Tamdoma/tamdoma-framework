# Chart: framework-update-single-skill

## Destination
A consumer runs `/admin-factory-update` once and gets: remotes repaired, exact-SHA preflight, `tamdomasource/release` merged with consumer-owned paths preserved, protected root artifacts and lockfile resolved, schema and workspace runtime state reconciled or explicitly blocked, one report. The four helper skills no longer exist as entry points; their tested scripts live under the one skill.

## Forks taken
- [runner-shape](forks/runner-shape.md): one entry script with typed halts, thin SKILL.md
- [commit-boundary](forks/commit-boundary.md): every gate on the resolved candidate tree, one commit at the end, paused merge on halt
- [consumer-owned-trees](forks/consumer-owned-trees.md): `git checkout --no-overlay <pre> -- issues` after merge; spec tree asserted untouched
- [reconciliation-contract](forks/reconciliation-contract.md): full set-wide plan in code, applied only with no blocker
- [operator-prompts](forks/operator-prompts.md): all five prompts stay
- [entry-points](forks/entry-points.md): four helper skills deleted, `--check` flag
- [transition](forks/transition.md): forwards at old paths for one release so `/admin-factory-update` on an old consumer works unchanged

## Fog

## Off route
- Changing the ours/theirs partition rules or the protected-root connector's resolution rules.
- The release-branch workflow (committed 2026-09-18).
- Rewriting historical issue records that name the old skills.

Slot exchange: slots/map-A.md, slots/map-B.md, slots/map-merged.md, slots/map-rebuttal-B.md.

Handed off 2026-09-18
