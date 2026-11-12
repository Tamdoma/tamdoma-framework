# Proposed final shape, chart pinned-toolchain (A's picks, autopilot)

Corrections relative to the merged notes are marked [new]. Everything else was in the merged notes.

## Fork bun-install

- Q1 pick 1a: `runInstall` runs without `--ignore-scripts`; `buildStagedLock` keeps its flags. The install spawn's environment is not changed (no observed consumer sets `NPM_CONFIG_IGNORE_SCRIPTS`; Off route, C dissent).
- Q2 pick 2a: `runInstall` removes `<cwd>/node_modules`, then runs `bun install --frozen-lockfile`. `needsInstall` keeps gating it. Install failure keeps today's recovery message and leaves the marker unwritten; the next run installs because node_modules is absent.
- Q3 pick 3a: remove devDependency `bun` and the `bun` trust entry; delete `.claude/hooks/scripts/verify-bun-pin.ts` and its tests; drop the revision-prefix test in `bun-runtime-pin.test.ts`; keep the stall repro test. [new] The `bun:verify-pin` script entry stays in `framework:verify:cheap` and runs `bun test .claude/hooks/tests/bun-runtime-pin.test.ts` alone, so an old bun fails by name in about 2 s before the long lane (D rebuttal). [new] `engines.bun` stays `>=1.3.4` in this chart: raising it changes what blocks an update, which is the operator's (signposts 4a, N4) and is not needed for the chart's outcome; it is recorded for the operator as a proposal, not handed off. The ffprobe-static trust entry stays (C; consumers keep merged trust names anyway).
- Path to built consumers: a consumer whose `bun run` is already dead starts the fixing update once with `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts`; owner the operator, recorded as a human step.

## Fork pages-wrangler

- Q1 pick 1a: root devDependency `wrangler: 4.54.0` (exact). One shared function in `.claude/skills/_shared/libraries/` takes a root and returns `missing` (path absent), `failed` (non-zero exit, with stderr and status) or `ok` (parsed version). Pages runner and pages `assertWranglerVersion` use `<repoRoot()>/node_modules/.bin/wrangler`; workers runner and its assert use it with `project_root`, keeping their messages; `run-satellite-update-replay.ts` `stageLive` uses it with the consumer copy's root. Runner bodies stay separate. Pages tests move their fake wrangler to the fixture root's `node_modules/.bin`.
- Q2 pick 2a: pages stays on 4.54.0; workers keeps 4.143.1 in site projects.
- Q3 pick 3a: `dev-cf-pages-deploy/data/wrangler-version.txt` stays the record; root `package.json` carries the same exact string so the install delivers it. [new] One assertion in an existing pages test file compares root `package.json` `devDependencies.wrangler` with the text file, as plain file reads with no binary (D's drift concern, without needing an installed binary). Pages halt codes: `missing` → new `WRANGLER_NOT_INSTALLED` naming the path and `bun install --frozen-lockfile`; `failed` and a different parsed version → `WRANGLER_VERSION_MISMATCH` carrying stderr, status or expected/actual. The set of blocked runs is unchanged (C); the new code is shown at the handoff review.

## Split

One issue, `pinned-toolchain`, sources Tamdoma/tamdoma-framework#605 and #590 on every leaf:
- `updater-install` (bun-install Q1, Q2).
- `drop-bun-pin` (bun-install Q3), blocked-by `updater-install`: its consumer proof needs the updater to remove a dropped package, which only `updater-install` delivers.
- `project-wrangler` (pages-wrangler Q1-Q3), independent.
