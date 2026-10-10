# Intake: worktree-isolation

## Scope
Destination: a leaf worktree's checks give the same result as a clean standalone checkout of the same commit. Nothing outside the worktree (the root checkout's node_modules, its files, its installs) can change a leaf's check result. Starting case: hooks:selftest C8 red in every merge-gate leaf after a root install. Grouping and destination repos (framework, akrogon, or both) are decided by the chart.

## Provenance
- Operator: 2026-10-10, chat after merge-gate handoff

## Source: operator 2026-10-10
"I'm getting a bunch of new fails now. Is this supposed to happen? Look at all the tabs. This has never happened before these latest merges."
"because this is not normal, honestly."
"check watch-framework analysis too, and let's create a systemic solution and chart it. Consult with slot B as well."

## Agent findings
- F1 (A, watch-framework): test C8 (.claude/hooks/tests/video-intake-optimizer.test.ts:625) hides ffmpeg-static/ffprobe-static by renaming them in `NODE_MODULES` (:37, `../../../node_modules` from the test dir, the worktree's own). The optimizer is then run with `spawnSync('bun', [OPTIMIZER_SRC, ...])` and is expected to fail. Bun resolution walks parent directories, so a worktree under issues/worktrees/<slug> finds the root checkout's node_modules/ffmpeg-static, the optimizer exits 0, C8 fails.
- F2 (A): root node_modules/ffmpeg-static and ffprobe-static are dated 2026-10-10 13:29. They came from door A's own `bun install --frozen-lockfile` at the root checkout (session 006b0531, 11:29:38Z), run to inspect the pinned Bun for the merge-gate load-flakes fork. The dependency entered package.json on 2026-10-09 (c66110984), so the root lacked it until then.
- F3 (A, seats): cheap-checks, fail-fast and page-measure-full-id ended failed on C8 with clean diffs. page-measure-full-id proved base green in /tmp and red under issues/worktrees/ (issues/open/merge-gate/page-measure-full-id/implementation/report.md). The other merge-gate leaves will hit it at selftest.
- F4 (A): every registered repo uses `worktree_root: issues/worktrees` (akrogon default src/config.ts:42; repo configs for framework, akrogon, pi-extensions, lens, blepsis). akrogon init gitignores it when inside the root (src/init.ts:60-62). So any missing package in any leaf of any repo can resolve from the root checkout, and any root-level state can leak into leaf checks.

## Source: Tamdoma/tamdoma-framework#221
GitHub provenance: https://github.com/Tamdoma/tamdoma-framework/issues/221, opened 2026-10-10T15:53:55Z by ivanjuras, imported verbatim 2026-10-10.

### hooks:selftest C8 passes or fails by where the checkout sits and what the root installed: nested worktrees resolve ffmpeg-static from the parent checkout

Unverified intake.

## Observation
`bun run hooks:selftest` fails on one test, `C8: missing ffmpeg-static/ffprobe-static fails the run naming the dependency; no PATH spawn happens` (`.claude/hooks/tests/video-intake-optimizer.test.ts:625`), when run from a worktree under `issues/worktrees/<slug>`. Terminal result in `fail-fast`: 3490 pass, 1 fail on a detached base worktree of main `5cb74c3c6`, `Expected: not 0` at line 635. The same command in a base worktree outside the checkout (`/tmp/...`) passed, 3491 pass, 0 fail.
The test renames `<worktree>/node_modules/ffmpeg-static` and `ffprobe-static`, then spawns the optimizer and expects a non-zero exit. From a nested worktree the optimizer still finds both packages in the parent checkout's `node_modules` and exits 0.
Timeline 2026-10-10 (local): the root `node_modules/ffmpeg-static` was installed at 13:29. After that, `cheap-checks`, `fail-fast` and `page-measure-full-id` each reproduced the red on base and went `failed` (`blocked`). At 15:44 the root copies were removed by hand as a stopgap. A later root `bun install` would restore them and the failure.

## Location
`.claude/hooks/tests/video-intake-optimizer.test.ts:625-641` (C8, `NODE_MODULES = path.resolve(import.meta.dir, '../../../node_modules')`), `.claude/skills/_shared/scripts/video-intake-optimizer.ts:173-185` (`createRequire(import.meta.url)`, `binaryPath`), `bun run hooks:selftest`.

## Reproduction
1. Have `ffmpeg-static` and `ffprobe-static` in the root checkout's `node_modules` (any root `bun install` of current `package.json`).
2. Create a worktree under `issues/worktrees/<slug>` and run `bun install --frozen-lockfile` there.
3. `bun run hooks:selftest` or `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts`: C8 fails.
Reproduced by three leaves independently. Not tried with the dependency absent from the root.

## Expected behavior
C8 gives the same result in the root checkout, in a nested worktree and in `/tmp`, whatever the parent directories contain.

## Urgency
High while it lasts. It failed three leaves and blocks merge of any leaf whose gate runs selftest in a worktree. Workaround: remove the two packages from the root `node_modules` (breaks video intake in the root until the next root install).

## Suspected cause
Agent view, supported by two leaf reports. The test hides only the checkout-local package directory, but module resolution also walks ancestor directories. `spawn-deadlines/implementation/report.md` adds that both system Bun 1.4.2 and the pinned 1.4.3-canary auto-install missing packages into `~/.cache/.bun/install/cache`, a second way around directory hiding. The test therefore depends on checkout location, parent directories and the user cache, none of which are in git.
Files read: the test lines above, `page-measure-full-id/implementation/report.md`, `fail-fast/review-B.md`, `cheap-checks/review-B.md`, `spawn-deadlines/implementation/report.md` (that leaf's diff changes the C8 mechanism and is itself failed on #220). Not read: the optimizer source itself beyond the cited lines.
Related: Tamdoma/tamdoma-framework#220 (separate base red, motion-probe), #207 (merge bounces). No other report of C8 found (search "C8 ffmpeg" and "video intake", all states).


