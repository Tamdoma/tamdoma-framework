# Merged map: update-lockfile

## Agreed root cause (A,B,C)

`planLock` in `.claude/skills/admin-factory-update/scripts/root-files.ts` picks `lock-kept` or `lock-incoming` by comparing only the four dependency maps (`depFieldsOf`). `trustedDependencies` is merged as a name list in `planPackage` but never reaches that comparison, so both no-bun branches can ship a lock bun would rewrite. Only `lock-rebuilt` runs bun through `buildStagedLock`. (A,B,C) The closed design listed five fields including `trustedDependencies` and the code dropped it (`issues/closed/update-ownership/root-files/plan.md:25`, `design.md:113`). (C) B reproduced both traps through the real updater against scratch Git consumers: stale-release on `lock-kept`, consumer trust union on `lock-incoming`, both exit 0 on frozen and fail `git diff --exit-code -- bun.lock`. (B)

## Measurements

- `--frozen-lockfile` passes when only `trustedDependencies` drifts, plain `--lockfile-only` rewrites it. (A,B,C)
- `overrides` drift fails the frozen run (A). Refused root fields (`workspaces`, `patchedDependencies`, `overrides`, `resolutions`) exit before `planLock` (C).
- `peerDependenciesMeta` writes `optionalPeers` into the lock and is in no comparison or merge list. (C)
- Trust order does not change bun's lock bytes, so an order-sensitive comparison would cause spurious rebuilds. (C)
- New after the maps (A, 2026-10-21): framework `package.json` plus `bun.lock` with the trust block removed, `bunfig.toml` registry set to a dead port `http://127.0.0.1:9/`, and an empty `BUN_INSTALL_CACHE_DIR`: `bun install --lockfile-only --ignore-scripts` exits 0, restores the trust block, fetches nothing. The only other diff lines were tarball URLs rewritten to the probe's registry, an effect of changing the registry config, which consumer CI would do identically.
- New after the maps (A, 2026-10-21): bun 1.4.2 (scratch project, `bun add bun@1.4.2`, deleted) runs `--lockfile-only` on the 1.4.3-built framework lock with no change, and on a lock rebuilt by 1.4.3 after removing the trust block with no change. The CI version skew does not bite for this pair.

## Fork: lock-shape. How does the updater guarantee a consistent lock?

- O1 (A) always finish the lock with the staged bun run. Keep today's seed choice (HEAD lock on the keep rule, incoming lock on the incoming rule, incoming lock on rebuild), then always run `buildStagedLock` over merged `package.json` plus that seed. Result `unchanged` when bytes equal HEAD. Reason: no field list exists to go stale. Covers `trustedDependencies`, `peerDependenciesMeta` and anything bun adds later. Cost: a bun run on every update that plans the lock (ms with a complete seed lock, offline per the dead-registry measurement). Breaks later: the dead-registry fixture Case A in `root-lock.fixtures.ts` points `.npmrc` at a dead port, which rewrites tarball URLs, so that fixture must kill the registry another way while keeping its no-network property.
- O2 (B) one lock-input projection (dependency maps plus trust names) used across comparisons, normalize when it changes or a changed incoming lock is selected, keep the script-only path bun-free. Cost: a hand list, already shown incomplete by C's `peerDependenciesMeta`.
- O3 (C) add `trustedDependencies` (set-compared) and `peerDependenciesMeta` to `depFieldsOf`. Smallest diff. Cost: same hand list, next bun field repeats #316. C rejected O1 only on the unproven offline risk (C Q3), B on registry exposure and the dead-registry fixture (B R3). The new measurement answers both for a complete seed lock.
- Rejected by all: edit the lock text directly (B O4), detect-and-refuse after the fact (A O3), regenerate after checkout (B D2-O1).

## Agreed binding points (A,B,C)

- Generation stays in staging before checkout, with consumer `.npmrc`/`bunfig.toml` and `--ignore-scripts`. (A,B,C)
- Seed choice stays: HEAD keeps consumer pins, incoming carries release pin changes. (A,B)
- Proof is the consumer CI oracle: after the updater's commit, `bun install --lockfile-only` leaves `bun.lock` byte-identical (`git diff --exit-code -- bun.lock`). Frozen success is never proof. (A,B,C)
- Fixtures use the existing worker-thread registry, never the public registry in `checks`. (A,B,C)
- Cases: stale release lock on the keep rule, consumer trust union on the incoming rule, script-only control with no registry. (B,C)
- The release runner already re-executes from the incoming tree, so the fix applies on the first update that ships it. (B,C)

## Off route (A,B,C)

- Repairing consumers already broken on a same-release rerun: excluded. The known consumer applied the manual fix (commit 40a625287). (B D4, C F3, A)
- Pinning or installing a specific bun version in the updater: excluded, skew measured harmless for 1.4.2/1.4.3. (B R7, C F4, A)

## Differences

- O1 versus O2/O3 above is the only open fork.
