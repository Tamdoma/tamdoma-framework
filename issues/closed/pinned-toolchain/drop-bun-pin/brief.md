# Brief: drop-bun-pin

## What

Remove the `bun` devDependency and the `bun` entry in `trustedDependencies` from root `package.json`, regenerate `bun.lock`, delete `.claude/hooks/scripts/verify-bun-pin.ts` with its tests, the `bun:verify-pin` script and its place in `framework:verify:cheap`, and delete the revision-prefix test in `.claude/hooks/tests/bun-runtime-pin.test.ts` while keeping its stall repro test. Every `bun run` then uses the system bun, in this repo and in consumers. This leaf consumes `updater-install`'s removal of `node_modules` before the install, which is what removes a consumer's already installed `bun` package when this leaf's lock change reaches it.

## Why

Tamdoma/tamdoma-framework#605: a project bun in `node_modules/.bin` shadows the working system bun on every `bun run`, so a skipped install script kills every package script. The pin was added in 4ecbcc8d93 as a bridge "Move to exact 1.4.3 when it ships"; released bun 1.4.3 and 1.4.4 pass the upstream stall repro (charting proof P3), so the pin and the checks that guard it are redundant. What still catches a stalling bun is the repro test, which fails by name on bun 1.4.2.

## Done-criteria

1. A frozen install of this repo at the leaf's head creates no `node_modules/bun` and no `node_modules/.bin/bun`, and `bun run framework:verify:cheap` passes with no bun pin check in it.
2. Running the hooks selftest still executes the upstream spawnSync stall repro against the bun that runs it, and it passes on the running bun. (A,B,C,D)
3. A consumer at the current release, installed with `--ignore-scripts` (its `node_modules/bun/bin/bun.exe` is the placeholder and `node_modules/ffmpeg-static/ffmpeg` is absent, both checked before the update), updated by the updater started directly with the system bun to a release holding this leaf's head with the real root `package.json` and `bun.lock`: afterwards `node_modules/bun` and `node_modules/.bin/bun` are absent, `node_modules/ffmpeg-static/ffmpeg` exists, and `bun run framework:update --check` starts and exits 0.
