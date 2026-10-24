# Map A: update-lockfile

## Root cause

- `planLock` (`.claude/skills/admin-factory-update/scripts/root-files.ts`, function `planLock`) picks `lock-kept` or `lock-incoming` by comparing only `DEP_GROUPS` (dependencies, devDependencies, optionalDependencies, peerDependencies). Only the third branch, `lock-rebuilt`, runs bun (`buildStagedLock`, called from `run-factory-update.ts` near the `lock-rebuilt` filter).
- bun.lock also records top-level package.json fields outside those groups: `trustedDependencies` (framework `bun.lock` line 42), `overrides`, and others. `planPackage` merges `trustedDependencies` as a name list (commit 5fa2589fe, 2026-10-09, inside release 02d7fcb8). So a release that changes only `trustedDependencies` takes `lock-kept` or `lock-incoming` and ships a lock bun would rewrite. Tier: better-than-training, inspected code 2026-10-21.

## Measured (A, 2026-10-21, bun 1.4.3, scratch dirs deleted)

- M1 offline `file:` dep: adding `trustedDependencies` to package.json, then `bun install --lockfile-only --frozen-lockfile` exits 0 and leaves the lock unchanged. Plain `bun install --lockfile-only` adds the 3-line block. Adding `overrides` instead makes the frozen run exit 1. So frozen checks miss `trustedDependencies` drift. Only a rewrite plus byte compare (the consumer CI shape) catches it.
- M2 real registry: framework `package.json` + framework `bun.lock` with the `trustedDependencies` block removed, `bun install --lockfile-only --ignore-scripts` exits 0, saves 732 packages in about 3 ms (no fetch), and the result is byte-identical to the repo `bun.lock`.

## Forks

### F1 lock-shape: how does the updater guarantee a consistent lock?

- O1 (pick) always finish the lock with the staged bun run: keep the seed choice (HEAD lock for kept, incoming lock for incoming, incoming for rebuilt as today) but always run `bun install --lockfile-only` over the merged package.json plus that seed, writing the result, or `unchanged` when equal to HEAD (runner already maps equal content to `unchanged`). Reason: removes the whole class, any field bun records stays consistent, including fields bun adds later. Cost: one bun run per update (M2: ms with a full seed lock), and an update now needs a working bun in all three cases (it already needs it for engines check and rebuild).
- O2 add `trustedDependencies` (and `overrides`, `resolutions`, `patchedDependencies`, `catalog`) to the compared fields. Rejected: a hand-kept list of bun's lock fields; the next bun field repeats #316.
- O3 detect after the fact (staged rewrite, refuse when bytes differ). Rejected: turns the bug into an operator stop with the same manual fix.
- Breaks later: O1 seed choice must stay, or consumer-only dep pins re-resolve and bump versions on every update.

### F2 validation run: keep the second `--frozen-lockfile` run in `buildStagedLock`?

- Keep as is (pick). It is cheap and catches dependency drift. M1 shows it does not prove `trustedDependencies`, so no criterion may rely on it. Not a fork for the operator unless a peer finds a reason.

## Pitfalls and removals

- P1 frozen run looks like proof but misses this bug (M1). Removed by a done-criterion phrased as: after the update, `bun install --lockfile-only` leaves `bun.lock` byte-identical.
- P2 network dependency in tests. Removed by fixtures using `file:` deps or the existing worker-thread fixture registry (LESSONS line 37, 2026-09-26), never the public registry in `checks`.
- P3 bun version skew: consumer CI runs bun 1.4.2, updater ran 1.4.3. Evidence the pair is compatible: the hand fix (consumer commit 40a625287) passed CI. Off route: CI bun pin is consumer-owned.
- P4 consumer-only deps lose pins if the seed changes. Removed by keeping the current seed choice (binding).

## External operations

- `bun install --lockfile-only --ignore-scripts` in a staging dir: proven M2 (read-only, no grant, no fixture to clean).

## Split

- One issue, one leaf (`lock-always-staged` or similar) sourcing Tamdoma/tamdoma-framework#316. No needs, no grants, no live run.

## Fog

None.
