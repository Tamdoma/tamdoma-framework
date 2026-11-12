# Brief: updater-install

## What

`runInstall` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` removes the consumer's root `node_modules` and then runs `bun install --frozen-lockfile` with install scripts on (no `--ignore-scripts`). After an update that installs, the consumer's `node_modules` holds exactly what the release lock names, every package the release lists in `trustedDependencies` has run its install script, and no package the lock no longer names is left behind. `needsInstall` keeps deciding whether the install runs. When the install fails, `runInstall` removes `node_modules` again before reporting, so the next run sees it absent. (A,D)

## Why

Tamdoma/tamdoma-framework#605: the updater's only real install skips every install script, including those of the packages the release itself trusts (`bun`, `ffmpeg-static`), so each lands unfinished in every consumer; `bun run` then finds the unfinished project bun first and every package script fails. A later plain install does not finish an unfinished package, and with the new lock written first even `--force` leaves a package the lock dropped (charting proofs P1, P2). Removing `node_modules` first is the one observed form that does both.

## Done-criteria

1. An updater fixture consumer installed with `--ignore-scripts` at an older release, where a trusted package's install-script output is absent (checked before the update), is updated to a release whose `bun.lock` differs: afterwards that output exists.
2. In the same kind of update, a package the older release's lock names and the new release's lock does not is absent from the consumer's `node_modules` and `node_modules/.bin` afterwards.
3. An update whose release `bun.lock` equals the consumer's and whose `node_modules` exists runs no install: `node_modules` is untouched.
4. When the install fails, the updater exits non-zero with its recovery message and the installed-release marker is not written; after the printed recovery command, the next updater run installs again, both when the release lock differs and when the lock is equal and the install ran only because `node_modules` was absent. (A,B,C,D)
