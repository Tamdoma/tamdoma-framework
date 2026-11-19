# Final-shape check: consumer-repo-runs (Slot C)

L1.1 (`[new: basis wording per E]`), L1.3 (`[new: fixture move]`), L2.1 (`[new: path outside .claude/skills/]`): no problem.

- **L2.2 (`[new: replay caller]`) + L2.3 (`[new: no updater install step]`) break `replay:satellite-update` in two places**:
  - *Evidence*: (a) `final-check-shapes.md:16` scopes `run-satellite-update-replay.ts` to lines `~2583-2623`, missing `.claude/workflow/scripts/run-satellite-update-replay.ts:2431` (`installOfflineCloudflare(..., consumer.root)`), which writes the stub and `wrangler.seam-hidden` at `<arg4>/node_modules/.bin` (`.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts:283,319`). (b) `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:219` runs `bun install --frozen-lockfile` only at `consumerRoot`; with no updater install step, `.claude/tools/pages-wrangler/node_modules/.bin/wrangler` is never materialized and `assertLiveWrangler` (`AC9`, `run-satellite-update-replay.ts:2604`) fails (read 2026-11-18).
  - *Smallest fix*: Pass the pages-root helper at `run-satellite-update-replay.ts:2431` too, and run `bun install --frozen-lockfile --cwd .claude/tools/pages-wrangler` in `satellite-replay-consumer.ts:219` (or before `:2431`).

- **L2.3 (`[new: no updater install step]`) breaks `project-wrangler.fixtures.ts` in `test:factory-update`**:
  - *Evidence*: `.claude/skills/admin-factory-update/test/run-fixtures.ts:21` auto-discovers every `*.fixtures.ts` in `framework:verify:rest-b` (`package.json:139,186`), and `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts:62-71` asserts `existsSync(path.join(consumerDir, "node_modules", ".bin", "wrangler"))` right after `framework:update`; L2 (`final-check-shapes.md:15-19`) never updates or retires this fixture (read 2026-11-18).
  - *Smallest fix*: Rewrite `project-wrangler.fixtures.ts` in L2 to run `bun install --frozen-lockfile --cwd .claude/tools/pages-wrangler` on the updated consumer and probe `.claude/tools/pages-wrangler/node_modules/.bin/wrangler --version` -> `4.54.0` under a wrangler-free `PATH`.

- **L2.4 (`[new]` `admin-factory-update/SKILL.md` wording) directs workaround consumers back to `"4.54.0"`**:
  - *Evidence*: On a #692 workaround consumer (`INTAKE.md:102-103`), the commit immediately *before* the update holds `"wrangler": "4.54.0"` (the workaround edit), whereas the site's actual `"^4.105.0"` range is in the commit *before the workaround* (read 2026-11-18).
  - *Smallest fix*: Say to restore *the site's own version spec* (e.g. from history prior to any framework-pin workaround, or per the site's adapter range), then `bun install`.

- **L1.2 (`[new: marker skip, JSON shape]`) proof shape (`final-check-shapes.md:11`) misses consumers without `origin/HEAD`**:
  - *Evidence*: Because the L1 scratch consumer sets `origin/HEAD` (`:11`), checking `.claude/installed-release` *after* `resolveBase` (`.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts:186-201`) would pass the proof while still throwing `UsageError` (`:200`) on consumers with no `origin/HEAD` (`map-merged.md:16`, read 2026-11-18).
  - *Smallest fix*: Check `.claude/installed-release` ahead of `hasOriginHead(cwd)` (`:197`), and omit `origin/HEAD` (or test both with and without it) in the L1 marker-present consumer proof.
