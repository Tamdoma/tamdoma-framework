# Territory map, chart pinned-toolchain, slot D

Read 2026-11-12 at HEAD 07d7438ba6. Machine: Linux, system bun 1.4.4 (`/usr/bin/bun`), no `wrangler` on PATH, mise node installs 24.21 to 26.13.

## 1. Verified at HEAD

- F1 (#605) TRUE. `runInstall` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` spawns `bun install --frozen-lockfile --ignore-scripts`. Root `package.json` has devDependency `bun: 1.4.2-canary.20261008.1` and `trustedDependencies: [bun, ffmpeg-static, ffprobe-static]`.
- F2 (#605 cause) TRUE, reproduced in a scratch project. With `--ignore-scripts`, `node_modules/bun/bin/bun.exe` is a 450-byte placeholder and `bun run v` prints "Bun's postinstall script was not run". With plain `bun install` it is 89 MB and `bun run v` prints 1.4.3. `trustedDependencies` does not override the flag.
- F3 (#605) `buildStagedLock` in `root-files.ts` also passes `--ignore-scripts`, but with `--lockfile-only` in a temp dir. It installs nothing, so it is not part of the defect.
- F4 The updater re-executes the incoming release's runner (`RELEASE_RUNNER_ENV` in `run-factory-update.ts`), so a changed `runInstall` takes effect in the same update. Not run end to end by me.
- F5 The pin is out of date. Commit 4ecbcc8d93 says "Move to exact 1.4.3 when it ships". The pinned binary reports `1.4.3-canary.1+620b50f6a`. The stall repro in `.claude/hooks/tests/bun-runtime-pin.test.ts` passes on system bun 1.4.4. Only its revision-prefix test fails there.
- F6 The pin covers only `bun run` scripts. All 17 hook commands in `.claude/settings.json` start with `bun` from PATH, so hooks already run on the system bun.
- F7 (#590) TRUE. `assertWranglerVersion` and `createWranglerRunner` in `dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` spawn bare `wrangler` with `env: { PATH }`. A non-zero exit halts as `WRANGLER_VERSION_MISMATCH`, so a missing binary is reported as a version mismatch. Root `package.json` has no wrangler entry and no `node_modules/.bin/wrangler`.
- F8 `dev-cf-workers-deploy` already has the fix shape: `<project_root>/node_modules/.bin/wrangler`, and a separate `WRANGLER_NOT_INSTALLED` halt that names the install step.
- F9 The wrangler version is written in six places: pages `data/wrangler-version.txt` (4.54.0), workers `data/wrangler-version.txt` and `data/wrangler-emdash-version.txt` (4.143.1), `EMDASH_BASELINE.wrangler` in `dev-build-astro/kit/astro-baseline.mjs`, `kit/pattern-package.json`, `kit/emdash/pattern-package.emdash.json` (all 4.143.1). Recordings are keyed by version: `data/recordings/wrangler-4.54.0/` and `wrangler-4.143.1/`.
- F10 Other PATH spawns of `wrangler`: `.claude/workflow/scripts/run-satellite-update-replay.ts` (`Bun.spawnSync(['wrangler','--version'], { env: { PATH: livePath } })`). `_shared/scripts/recording-capture.ts` takes a `wranglerBin` argument.
- F11 Consumer state: `MDConsultingNY/clinique-la-roya` and `formspark-proof` have a full 89 MB `bun.exe` and an `ffmpeg` binary, so someone ran a plain install there. Neither has a local wrangler. The two reporting repos were not found on this machine.

## 2. Mechanism

M1. The framework pins a tool in one place and gets it onto disk in another, and nothing ties the two together. The bun pin needs a postinstall that the only consumer install path forbids. The pages wrangler pin names a version of a binary that no manifest installs.
M2. `bun run` puts `node_modules/.bin` first on PATH, so a half-installed pinned bun shadows a working system bun. The pin turns a working machine into a broken one.
M3. The same flag also skips `ffmpeg-static`'s install script, which downloads its binary. A fresh consumer that only ever installs through the updater should have no ffmpeg. Not observed, see P5.

## 3. Forks

- Q1 What happens to the bun devDependency?
  - O1 Remove it. Set `engines.bun` to `>=1.4.3`. `planLock` in `root-files.ts` already refuses an update when the running Bun fails incoming `engines.bun`. Could invite: a dev machine on 1.4.2 stalls selftest, so `bun:verify-pin` becomes a check of `Bun.version` against `engines.bun`.
  - O2 Keep the pin, move to exact `1.4.3`, and drop `--ignore-scripts` from `runInstall`. Could invite: the updater runs every trusted dependency script and the consumer's own root lifecycle scripts in the middle of an update. The shadowing in M2 stays.
  - O3 Keep the pin and have the updater run `node node_modules/bun/install.js`. Adds a part and a node requirement.
  - Pick O1. The reason for the pin has shipped in stable (F5), hooks never used it (F6), and removal heals a consumer in one update even with an old runner: in my scratch run, installing a manifest without `bun` under `--ignore-scripts` removed the package and `bun run` worked on system bun again.
- Q2 Where does the pages deploy find wrangler?
  - O4 Root devDependency `wrangler`, exact version, resolved from `<repo root>/node_modules/.bin/wrangler`. The updater already merges `devDependencies` into consumers (`DEP_GROUPS` in `root-files.ts`). Could break: consumers that pin their own root wrangler get a merge conflict to resolve (boulevard-automation has `^4.0.0`, though it may not be a framework consumer).
  - O5 Keep PATH and document a global install. Leaves M1.
  - O6 `bunx wrangler@<version>`. Needs network at deploy time and a cache per version.
  - Pick O4. It matches F8, and satellite sites have no per-site `package.json`, so the repo root is the only project that can hold it.
- Q3 Which version does the root pin carry?
  - O7 4.54.0 now, as the recordings require. No new outside operation.
  - O8 4.143.1 for both skills. One version in the whole framework, but the pages recordings must be re-recorded against a real account (N7-type grant).
  - Pick O7 for this chart, with O8 recorded as a follow-up for deploy-lane, which already asks for N7. Bundling O8 here would make a free fix wait on a paid proof.
- Q4 Is the version assert still needed for pages once the binary is local (N4, operator decides)?
  - O9 Keep it, but read the expected value from root `package.json` and delete `data/wrangler-version.txt`. It still catches a stale `node_modules` after a `git pull` with no install.
  - O10 Remove the assert. Fewer parts, but a stale install then fails later with a parse error.
  - Pick O9. Split the halt as in F8: `WRANGLER_NOT_INSTALLED` with the install command for a missing binary, `WRANGLER_VERSION_MISMATCH` only for a real mismatch.
- Q5 Does `--ignore-scripts` stay in `runInstall`?
  - Pick: yes if O1 lands and P5 shows nothing in a consumer needs ffmpeg. If something does, that is a separate leaf. No reason for the flag is recorded anywhere in `.claude/`, and the updater's own fixtures all use it.

## 4. Practitioner questions and pitfalls

- P1 `--ignore-scripts` disables scripts "for all packages", and a declared `trustedDependencies` replaces Bun's default allow list instead of extending it. Tier: vendor docs, https://bun.com/docs/pm/lifecycle, read 2026-11-12. The first half is confirmed by F2 (primary, local run, 2026-11-12).
- P2 Because of P1, wrangler's dependencies `esbuild` and `workerd` get no postinstall in this repo. Both ship their binary as a platform optional dependency and are commonly installed without scripts, but this is from memory, not checked. The leaf must run `node_modules/.bin/wrangler --version` after an updater-style install.
- P3 The npm `bun` package version (`1.4.2-canary...`) and the binary's own version (`1.4.3-canary.1`) differ, which is why `verify-bun-pin.ts` needs four named errors. O1 removes all of it. Tier: primary, `node_modules/bun/package.json` and `--revision`, 2026-11-12.
- P4 A project-local `wrangler` is a node script. It still needs a `node` on PATH, so a mise node switch can no longer lose wrangler but a machine with no node still fails. Under `bun run`, Bun can stand in for node. Does the deploy script start under `bun run` or bare `bun`? Not checked.
- P5 Does any consumer path need the `ffmpeg-static` binary? If yes, M3 is a third live defect. Smallest check: grep consumer-run scripts for `ffmpeg-static`, then one updater-style install in a scratch copy.
- P6 Bun does not enforce `engines.bun` at `bun run`. Only the updater checks it, and only on update. From memory, not checked.
- P7 Lifetime: every wrangler bump now changes `bun.lock`, which triggers `needsInstall`, so consumers get the new binary without a manual step. Recordings stay keyed by version, so a bump still needs new recordings.

## 5. Proposed split

- L1 bun-pin-removal. Outcome: after an update in a scratch consumer, `bun run framework:update --check` starts with no manual step. `bun` devDependency and its `trustedDependencies` entry are gone, `engines.bun` is `>=1.4.3`, the stall repro still passes. Depends on nothing.
- L2 pages-wrangler-local. Outcome: with no `wrangler` on PATH, pages preflight passes its wrangler step, and a missing local binary halts as `WRANGLER_NOT_INSTALLED`. Covers Q2, Q3 (O7), Q4 and the PATH spawn in F10. Depends on nothing. L1 and L2 both edit root `package.json` and `bun.lock`, so land them in sequence, but neither needs the other.
- Follow-up, not a leaf here: O8 (one wrangler version), handed to deploy-lane.

## 6. Outside operations and proofs

- npm registry reads by `bun install` (free). Proof for L1: scratch copy of a consumer, run the updater against the local framework ref, then `bun run framework:update --check` exits 0.
- Proof that stable 1.4.3 has the fix (free): run the repro test on a 1.4.3 binary (`mise x bun@1.4.3`). I only observed 1.4.4.
- Proof for L2 (free): `env PATH=<bun and node only> node_modules/.bin/wrangler --version` prints 4.54.0, and the existing `wrangler-replay` tests pass against the 4.54.0 recordings. No Cloudflare call is needed.

## 7. Redundant, can go with the fix

- `.claude/hooks/scripts/verify-bun-pin.ts` in its current form (four errors about canary suffixes), and the revision-prefix test plus `PINNED_REVISION_PREFIX` in `bun-runtime-pin.test.ts`. Keep the repro test.
- `bun` in `trustedDependencies`, and commit 67cad2b484's reason for it.
- `dev-cf-pages-deploy/data/wrangler-version.txt`, once the expected version is read from root `package.json`.
- `connectors/wrangler-project` in pages `SKILL.md` is already marked retired. Not inspected further, and outside this chart's scope unless A wants it.
