# Leaf review: consumer-repo-runs (Slot C)

## verify-history-free (#690)

- **`brief.md:15,19` — `"finding-records.test.ts and content-batch-schemas.test.ts pass"` / `"fails the retired-code assertion"`**:
  - *Evidence*: `/home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/shapes.md:21` bars naming `"a test file, assertion or test count"` in Done-criteria, and `.claude/skills/write-satellite-content/test/finding-records.test.ts:126-128` already rejects re-added retired codes at HEAD (`0c067142e`, read 2026-11-18) so Criterion 5 cannot go red first.
  - *Smallest fix*: In Criterion 1 name `bun run test:satellite-content` (`package.json:135`) passing in that scratch consumer instead of `.test.ts` filenames; rewrite Criterion 5 as the preserved product invariant (`ITEM_KIND` and `FINDING_RECORDS` exclude the three retired codes).
- **`readiness.yaml:27,33` — `"cleanup: none needed, read-only"` on scratch-consumer proof**:
  - *Evidence*: Proof 3's command (`:27`) includes C's scratch consumer run (`/tmp/consumer-repo-runs-c/consumer`, 2026-11-18), which wrote and `rm -rf`'d a scratch repo; only D's `cat-file` check was read-only.
  - *Smallest fix*: Set `cleanup: scratch consumer repo removed; local consumer checkout read-only`.

## pages-wrangler-home (#692)

- **`brief.md:8` / `design.md:16,28` — `"consumer setup runs the tool-folder frozen install beside the root install"`**:
  - *Evidence*: Unowned `.claude/hooks/tests/satellite-replay-consumer.test.ts:161-173,315-316` (`hooks:selftest`, `package.json:8`) builds scratch repos lacking `.claude/tools/pages-wrangler/`, so an unconditional second install in `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:219` fails 9 tests (`ENOENT` / `argv.log` drift); unowned `.claude/hooks/tests/satellite-live-replay-cases.test.ts:118-130` (`hooks:selftest` 30s cap) runs `run-satellite-live-replay.ts --print-plan` (`:2432`) with real `bun` on the live repo, triggering a 179 MB network install for a wrangler-free command (read 2026-11-18).
  - *Smallest fix*: Run the tool-folder frozen install only in `run-satellite-update-replay.ts` `materialize` (`:2425`, the sole Pages-wrangler caller among all 13 `createReplayConsumer` callers) or behind `installPagesWrangler?: boolean` (default `false`).
- **`brief.md:6,8` — `"when TAMDOMA_WRANGLER_ROOT is set it returns that value as-is"` + `"passes the copied consumer root to the same helper"`**:
  - *Evidence*: `wrangler-runner.ts:29,100` calls 0-arg `wranglerRoot()` (ambient root), while `run-satellite-update-replay.ts:1201,2431,2583-2623` and `run-satellite-update-replay.test.ts:485` pass explicit `consumerRoot`; if `TAMDOMA_WRANGLER_ROOT` overrides explicit `root` arguments, ambient env redirects `prepareLiveWrangler(consumerRoot)` / `installLiveKillShim(consumerRoot)` out of `consumerRoot` (read 2026-11-18).
  - *Smallest fix*: Export pure `pagesWranglerRoot(root: string)` -> `<root>/.claude/tools/pages-wrangler` for explicit-root callers, and keep 0-arg `wranglerRoot()` returning `process.env[WRANGLER_ROOT_ENV] ?? pagesWranglerRoot(repoRoot())`.
- **`brief.md:7,21` — `"WRANGLER_VERSION_MISMATCH halts both name bun install..."` vs Criterion 3 testing only version mismatch**:
  - *Evidence*: `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts:104-109` emits `WRANGLER_VERSION_MISMATCH` on both `probe.status === "failed"` (`:105`, pinned at `deploy-core.test.ts:1795`) and `"mismatch"` (`:108`, read 2026-11-18); Criterion 3 misses `"failed"`.
  - *Smallest fix*: Narrow `What 3` to `WRANGLER_NOT_INSTALLED` and the wrong-version `WRANGLER_VERSION_MISMATCH` branch (preserving stderr-only on spawn failure), or add the non-zero `--version` case to Criterion 3.
- **`brief.md:24` — `"6. bun run framework:verify:cheap passes with the tool folder installed."`**:
  - *Evidence*: `shapes.md:21` bars whole-repo health claims outside leaf ownership, `framework:verify:cheap` already passes at HEAD (`TSC_TOOLS_OUTSIDE_SKILLS_EXIT=0`, 2026-11-18) so Criterion 6 cannot go red first, and installing inside the live worktree breaks `.claude/hooks/tests/recorder-proof-isolation.test.ts:11,18` (`git status --porcelain --ignored`).
  - *Smallest fix*: Drop Criterion 6 (`issues/config.yaml:16` already runs `checks.cheap`), or scope it to `scan-skill-shape.ts` and `tsc -p tsconfig.skills.json` passing on a scratch tree containing an installed `.claude/tools/pages-wrangler/node_modules`.
