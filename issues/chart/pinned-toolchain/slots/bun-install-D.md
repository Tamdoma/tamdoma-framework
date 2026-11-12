# Fork notes, bun-install, slot D

Blind notes, 2026-11-12, HEAD 07d7438ba6, system bun 1.4.4. All scratch runs were in the session scratchpad and are deleted.

Correction to my own map line: "removing the `bun` dependency prunes the package" holds only when Bun itself rewrites the lock in that install. The updater writes the new `bun.lock` to disk first, and in that case nothing is pruned. See E2.

## Q1. Install scripts in the updater's install

Pick: drop `--ignore-scripts` from `runInstall` only. Keep it on the two `--lockfile-only` runs in `buildStagedLock`.
Reason: the release declares which packages need their scripts (`trustedDependencies`), and the only install the updater runs overrides that. `ffmpeg-static` is used by `_shared/scripts/video-intake-optimizer.ts`, which loads the binary only from the checkout's `node_modules`.
Cost: a consumer's own root lifecycle scripts and its own trusted packages now run during an update, the same as in any plain `bun install`. The framework manifest has no root lifecycle script (checked: none named install, prepare, pre or post).

Rejected:
- Keep the flag and replace `ffmpeg-static` with a package that needs no script. It changes the video intake binary rule for a defect that one flag causes.
- Keep the flag and run each trusted package's script from the updater. That is a second install mechanism beside Bun's.
- `bun pm trust <pkg>` after the install. Observed: "0 scripts ran ... already trusted" for an unfinished trusted package.

## Q2. Repair of a consumer already left unfinished

Pick: `runInstall` deletes `<cwd>/node_modules` and then runs `bun install --frozen-lockfile`. No `--force`.
Reason: it is the only form I observed that both removes a dropped package and finishes an unfinished one, and it removes the whole class "node_modules differs from the lock".
Cost: a full install on every update that changes the lock. Measured 0.5 s for the framework manifest (807 packages, 1.6 GB) with a warm cache. With a cold cache it is one full download.

Rejected:
- `--force` alone. Observed: it finishes the probe package but leaves the dropped `bun` package and its `.bin` link, so `bun run` still fails.
- Removal of the pin alone. Observed: no prune, `bun run` still fails, with or without the flag.
- Delete only `node_modules/bun` and `.bin/bun`. A special case for one package.

## Q3. The bun pin, its trust entry, its checks, the floor

Pick: remove the `bun` devDependency and the `bun` and `ffprobe-static` trust entries. Raise `engines.bun` to `>=1.4.3`. Rewrite `verify-bun-pin.ts` as one check that the running `Bun.version` satisfies `engines.bun`, kept under the `bun:verify-pin` script. Keep the stall repro test, drop the revision-prefix test.
Reason: the pin's own exit condition is met, hooks never ran on it, and a project bun ahead of the system bun on `bun run` is what turned a skipped script into a dead repo.
What still catches the stall: the floor check names an old Bun in the cheap lane before selftest can hang, and the repro test catches a future Bun that brings the bug back.
Cost: machines no longer run one identical Bun build. The raised floor makes the updater refuse a consumer on Bun below 1.4.3, which is a change to what blocks (N4, operator).

Rejected:
- Exact `1.4.3` pin. It keeps the shadowing, the postinstall dependency, and a version check for a runtime every machine already has.
- Remove the pin and leave the floor at `>=1.3.4`. Nothing would name the cause when selftest hangs on 1.4.2.

## Evidence

- E1 primary, scratch run, 2026-11-12: after `bun install --ignore-scripts`, a later `bun install --frozen-lockfile` reports "no changes" and leaves `bun.exe` at 450 bytes and the probe's postinstall marker absent.
- E2 primary, scratch run, 2026-11-12, mimicking the updater (new manifest and new `bun.lock` copied in, old `node_modules` in place). Four installs: frozen with the flag, frozen without it, frozen with `--force`, frozen with `--force` and the flag. In all four `node_modules/bun` and `.bin/bun` stayed and `bun run v` failed. Only `--force` without the flag ran the probe's postinstall.
- E3 primary, scratch copy of root `package.json` and `bun.lock`, 2026-11-12: fresh `bun install --frozen-lockfile` took 0.49 s, gave an 80 MB `ffmpeg` and an 89 MB `bun.exe`. `--force` took 0.51 s.
- E4 primary, `root-files.ts` `planPackage`, 2026-11-12: `trustedDependencies` merges as HEAD names plus incoming-only names, so names are never removed in a consumer.
- Not run by me: the real updater end to end, and the repro on Bun 1.4.3 (the merged map has A's run).

## Pitfalls and what removes each

- A consumer that is already broken cannot start the update with `bun run framework:update`. Removed by an operator step, owner the operator: start it once with `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts`. The leaf's broadcast names the command.
- The fix must act in the same update. Removed by a leaf done-criterion: a scratch consumer on the old canary release, with placeholder `bun.exe` and no ffmpeg binary, is updated to the new ref, and afterwards `bun run framework:update --check` exits 0 and `node_modules/ffmpeg-static/ffmpeg` exists.
- The install fails after `node_modules` is deleted (offline, registry down). Removed by part of the option: the failure message names `bun install --frozen-lockfile`, and `needsInstall` already returns true when `node_modules` is absent, so the next run installs again.
- The updater's own fixtures (`replay-consumer.ts`, `root-lock.fixtures.ts`, `transition-single.fixtures.ts`) install consumers with `--ignore-scripts`, so they would keep passing against the old behavior. Removed by the done-criterion above living in that test set.
- A machine on a `1.4.3-canary` build fails `>=1.4.3` under semver. Removed by a probe before handoff: `bun --version` on each operator machine, owner the operator.

## Questions the fork does not ask

- How does a consumer whose `bun run` is already dead start the fixing update? See the first pitfall.
- Does any consumer path run `bun test --isolate`? If none does, the raised floor protects only the framework repo, and the operator may prefer to leave consumers unblocked.
