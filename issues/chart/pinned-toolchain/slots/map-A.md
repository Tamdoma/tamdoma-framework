# Opening map, chart pinned-toolchain, slot A

Written 2026-11-12 before reading any other slot's map.

## 1. Verified at HEAD

- #605 runInstall: true. `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` `runInstall` runs `bun install --frozen-lockfile --ignore-scripts`. Root `package.json` devDependency `bun: 1.4.2-canary.20261008.1`, `trustedDependencies: [bun, ffmpeg-static, ffprobe-static]`. The lockfile-only staging runs in `root-files.ts` `buildStagedLock` also pass `--ignore-scripts`; they install nothing, so they are not part of the defect.
- #605 reproduced (free, scratch dir, system bun 1.4.4, 2026-11-12): `bun install --ignore-scripts` with devDependency `bun@1.4.3` trusted, then `bun run v` prints "Bun's postinstall script was not run". Plain `bun install` gives a working `bun run`.
- Not repaired by a later install: after an `--ignore-scripts` install, `bun install --frozen-lockfile` reports "no changes" and `bun run` still fails. `bun install --frozen-lockfile --force` repairs it.
- Same class, second victim: `ffmpeg-static` and `ffprobe-static` are runtime dependencies whose `install` script places the binary (`node_modules/ffmpeg-static/package.json` `"install": "node install.js"`), used by `.claude/skills/_shared/scripts/video-intake-optimizer.ts` `binaryPath`. The updater's install skips that too. Consumers on this machine have the binary only because they were installed by hand on 2026-10-27.
- Why `--ignore-scripts` is there: carried over from the lockfile-only regeneration of the old merge updater into the real install by 2054847267 (snapshot-updater). The closed leaf review issues/closed/framework-update-snapshot/chart/slots/leaf-review-B.md U10 asked to "specify lifecycle behavior"; no answer was recorded. No security reason is written anywhere.
- Why bun is pinned: 4ecbcc8d93 "Pin ... with the spawnSync stall fix (oven-sh/bun#34069) ... Move to exact 1.4.3 when it ships". Its retirement condition is met: the upstream repro from `.claude/hooks/tests/bun-runtime-pin.test.ts` passes 3 of 3 on released bun 1.4.3 (revision c6da4a4d) and on system bun 1.4.4 (38afee6c).
- `engines.bun` (`>=1.3.4`) is already enforced at update time: `root-files.ts` refuses the lock when `Bun.semver.satisfies(Bun.version, engines.bun)` fails. Plain `bun run` does not enforce engines (scratch: `engines.bun >=9.0.0` still ran).
- #590 true. `dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` spawns bare `wrangler` with `PATH` from the shell in `createWranglerRunner` and `assertWranglerVersion`; a non-zero exit (tool missing) is reported as `WRANGLER_VERSION_MISMATCH`. Pin `data/wrangler-version.txt` 4.54.0, read by `deploy-core.ts` and `shutdown-core.ts`. Root `package.json` has no wrangler.
- Sibling already fixed: `dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` resolves `<projectRoot>/node_modules/.bin/wrangler` and halts `WRANGLER_NOT_INSTALLED` when absent; pin 4.143.1 (also `wrangler-emdash-version.txt`), matching the Astro kit `pattern-package.json`. Its callers: workers deploy-core, dev-build-emdash run-upgrade and launch-core, admin-emdash-fleet fleet-runner.
- Project-local wrangler works without scripts: scratch `bun install --ignore-scripts` of `wrangler@4.143.1`, then `node_modules/.bin/wrangler --version` with `PATH=/usr/bin:/bin` prints 4.143.1.

## 2. Mechanism

The release declares which packages must finish installing (`trustedDependencies`), but the updater's only real install switches every install script off, so each trusted package lands unfinished in every consumer, and a later install does not finish it. Separately, one pinned tool (pages wrangler) is not a project dependency at all, so it is whatever the shell's PATH finds, and "missing" is reported as "wrong version". Both come from the same gap: a pinned tool is not owned by the project's own install.

## 3. Material forks

F1. Keep the bun devDependency?
- a (pick) Remove it and raise `engines.bun` to `>=1.4.3`; the updater's existing engines check refuses an older bun. Keep the upstream repro test, drop the revision assertion. Removes the whole "project bun shadows system bun" class and one trusted package. Could break: a machine on bun < 1.4.3 running selftest stalls; the updater refuses it first.
- b Keep a pin (exact 1.4.3) and fix the install. Keeps a second bun on every machine, and every future canary pin returns the shadow risk.

F2. How does the updater install?
- a (pick) Drop `--ignore-scripts` from `runInstall` only. Bun runs install scripts only for the root package and `trustedDependencies` by default (bun docs, lifecycle scripts), so the release's own list decides. Could invite: a trusted package's script needing network at update time (ffmpeg-static downloads); install failure already prints the recovery command.
- b Keep `--ignore-scripts` and run each trusted package's script by name afterwards. Two lists of the same fact.

F3. How are consumers already left unfinished repaired (6a path)?
- a (pick) The install the updater runs uses `--force` when the lock changed, so every package is reinstalled with its scripts; the fix release changes `bun.lock` (removing bun), so the next update repairs ffmpeg-static/ffprobe-static. Cost: one full reinstall from cache per lock change.
- b Repair only trusted packages by deleting their folders before install. More code, one more list.
- c No repair; a human step. Leaves silent video failures.
- Consumers stuck on the broken bun cannot run `bun run framework:update`; they start the updater directly once (`bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts`). That is a human step for the release notes, or the updater prints it.

F4. Where does pages wrangler come from?
- a (pick) Root `package.json` devDependency at an exact version, resolved from the repo root `node_modules/.bin`, through one shared resolver used by both lanes (pages and workers differ only in the project root). Missing gives a "not installed" halt naming the install command.
- b Document a global install. Keeps #590.

F5. One wrangler version or two?
- a Pages moves to the workers pin 4.143.1, one version in the repo, one record (each project's package.json, the version files derived or deleted). Needs proof that the pages commands the lane uses (`pages project list/create`, `pages deploy`, `pages deployment list`, `whoami`, `--json` outputs) behave the same on 4.143.1: recorded replays exist only for 4.54.0. Needs a Cloudflare read token (no needs row exists for pages; N7 is workers).
- b (pick for now) Keep 4.54.0 exact for pages at the repo root; workers keeps its own in the website project. No behavior change, no new proof beyond `--version`. The repo root and the website project are different projects, so two versions is not a duplicate record.
- Open: keep `data/wrangler-version.txt` plus `assertWranglerVersion`, or let `package.json` + `bun.lock` be the single record and delete the version files (3a: guards for a removed part go with it). The recording-replay tests read both pin files.

## 4. Practitioner questions and pitfalls

- Bun lifecycle scripts: dependencies' scripts run only when listed in `trustedDependencies`; `--ignore-scripts` disables all, root included (better-than-training, https://bun.sh/docs/install/lifecycle and https://bun.sh/docs/cli/install, read from model knowledge plus the scratch observation above, 2026-11-12). Pitfall: removing the flag runs the root package's own install scripts too; the release package.json has none.
- `bun` npm package: its postinstall copies the platform binary; under pnpm or `--ignore-scripts` it stays a stub that errors (observed message). Pitfall: `node_modules/.bin` comes first on PATH in `bun run`, so any project bun shadows the system one.
- Wrangler: Cloudflare recommends a project-local install over global ("install Wrangler locally in each of your projects", https://developers.cloudflare.com/workers/wrangler/install-and-update/, model knowledge, not fetched). Needs Node; `#!/usr/bin/env node` runs whichever node is active, which is fine for a project-local copy.
- mise: global npm packages live per node version, which is exactly #590's trap.

## 5. Proposed split (one issue, real dependencies only)

- L1 updater-install (F2, F3): `runInstall` runs trusted scripts and repairs unfinished packages; proven on a scratch consumer copy with an `--ignore-scripts` install.
- L2 drop-bun-pin (F1): remove devDependency and trusted entry, raise engines, keep the repro test. Independent of L1 for framework itself; for consumers, L1 must ship in the same or an earlier release, or the next update still skips scripts. Not a blocked-by (no consumed output), just same release.
- L3 project-wrangler (F4, F5): root devDependency, one shared resolver, pages lane uses it, "not installed" halt. Independent.

## 6. Outside operations and smallest proofs

- `bun install --frozen-lockfile [--force]` on a consumer copy: free, scratch copy of a consumer repo (no row needed).
- `wrangler --version` from project-local install: free, done.
- Pages commands on a new wrangler version (only if F5a): needs a Cloudflare read token; not on the needs sheet.

## 7. Redundant parts that can go

- The bun devDependency, its `trustedDependencies` entry and the revision assertion.
- `--ignore-scripts` in `runInstall`.
- The bare-PATH spawn in the pages runner, merged into the workers resolver.
- Possibly both `wrangler-version.txt` files and their `assertWranglerVersion` checks, if the lockfile is made the one record (open).
