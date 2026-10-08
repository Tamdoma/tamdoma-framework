# Chart: framework

## Destination
`bun run hooks:selftest` and the nested selftest inside `bun run framework:verify` complete instead of stalling on Bun 1.4.2's spawnSync defect (oven-sh/bun#34069), so merges stop bouncing to check.fix on a runner hang.

## Forks taken
- [How the stall is removed](forks/runtime-fix.md): 1a pin repo-local `bun` at exact `1.4.2-canary.20261007.1`, 2a no deadline

## Open forks

## Fog

## Off route
- Upgrading the machine-wide `/usr/bin/bun` (pacman package): operator's system, not a leaf; pacman will deliver 1.4.3 on its own.
- Making `framework:verify` faster: separate operator request, seeded as Tamdoma/tamdoma-framework#199.
- Installing the pin into existing checkouts: an `issues/config.yaml` `setup: bun install --frozen-lockfile` line is an `issues/` edit, so it is a door step on main after this leaf merges, not leaf work. Without it the root and older worktrees keep resolving `/usr/bin/bun` until `bun install` runs there.
- Resuming `declared-surfaces-contrast`: operator/watch step after this leaf merges (`akrogon phase declared-surfaces-contrast check.fix`).
Handed off 2026-10-08
Delivered directly by the operator-run session as 4ecbcc8d9 (leaf bun-fixed-runtime-pin removed before dispatch).
Closed 2026-10-08
