# Brief: lock-staged-always

## What

`bun run framework:update` (admin-factory-update) never chooses a consumer `bun.lock` without bun. Every update that proceeds past the `--check` preview and the same-release no-op exit and plans a lock result finishes the lock with the existing staged bun run (`buildStagedLock`) over the merged `package.json` and the seed lock today's rules select: HEAD's lock on the keep rule, the incoming lock on the incoming and rebuild rules. The result is recorded unchanged when its bytes equal HEAD's lock.

Observable outcome: after the updater's commit, `bun install --lockfile-only` leaves the consumer's `bun.lock` byte-identical, including when the release changes only `trustedDependencies`.

## Why

Tamdoma/tamdoma-framework#316: release 02d7fcb8 added `trustedDependencies` to the consumer's root `package.json`, but the lock planner compares only the four dependency maps, so it kept or copied a lock without that block. The consumer's CI step (`bun install --lockfile-only` then `git diff --exit-code -- bun.lock`) failed on every push until the lock was fixed by hand. `--frozen-lockfile` does not detect this drift, so the existing staged validation never saw it.

## Done-criteria

1. A framework update whose release adds a `trustedDependencies` name that is a dependency in the manifest, while the dependency maps and the framework lock are unchanged between releases (the keep rule), commits a `bun.lock` that `bun install --lockfile-only` leaves byte-identical, and that lock lists the new trusted name. This shows failing before the change and passing after. (A,C)
2. A framework update where the consumer trusts a dependency name the release does not, with dependency maps equal to the release's (the incoming rule), commits a `bun.lock` that `bun install --lockfile-only` leaves byte-identical and that lists both the consumer's and the release's trusted names. This shows failing before the change and passing after. (A,C)
3. A script-only framework update on a consumer with an extra dependency, a complete consistent HEAD lock and dependencies already installed in `node_modules`, run with an empty bun cache and the fixture registry stopped without changing registry configuration, exits 0 and leaves the consumer's `bun.lock` byte-identical to HEAD's. (A,B)
4. A release that changes a dependency pin still advances that pin in the committed lock. On a keep-rule update seeded from HEAD, a consumer-only dependency retains its HEAD resolution even when a newer version satisfying its manifest range is available. (A,B)
5. `--check` preview runs no staged bun lock build, and a same-release rerun still prints "Already at <release>, nothing to do." without running a staged bun lock build. (A,C)
6. A staged bun failure on any lock rule exits 1 with bun's stderr and leaves the consumer's tree, index and marker untouched.
