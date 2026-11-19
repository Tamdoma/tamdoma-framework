# Brief: pages-wrangler-home

## What

1. Root `package.json` drops `devDependencies.wrangler`; root `bun.lock` is regenerated. A new `.claude/tools/pages-wrangler/package.json` (private, `devDependencies.wrangler: 4.54.0` exact) and its `bun.lock` hold the pages deploy's pin.
2. `.claude/skills/_shared/libraries/wrangler-bin.ts` exports a pure `pagesWranglerRoot(root)` returning `<root>/.claude/tools/pages-wrangler`. The zero-argument `wranglerRoot()` returns `TAMDOMA_WRANGLER_ROOT` when set, else `pagesWranglerRoot(repoRoot())`. The pages runner and pages `assertWranglerVersion` (`dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`) resolve wrangler through `wranglerRoot()`.
3. The pages `WRANGLER_NOT_INSTALLED` halt and the wrong-version `WRANGLER_VERSION_MISMATCH` halt name `bun install --frozen-lockfile --cwd <absolute tool folder probed>`. The failed-probe branch keeps today's text.
4. The satellite update replay (`.claude/workflow/scripts/run-satellite-update-replay.ts`) calls `pagesWranglerRoot(consumerRoot)` for its live wrangler prepare and assert steps, the kill shim, `consumerBinDir` and the offline seam installer, and its materialize step runs the tool-folder frozen install in the copied consumer before the seam is installed. The shared `lib/satellite-replay-consumer.ts` constructor is unchanged.
5. `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` is rewritten to the tool-folder property (criterion 4).
6. `.claude/skills/AREA.md`'s `wrangler-bin.ts` line is corrected for the pages lane. `.claude/skills/admin-factory-update/SKILL.md` names once: when an update removes a root dependency the site itself uses, restore the site's own version spec from the site's history before it was changed to the release's value, then run `bun install`.
7. The workers lane is unchanged: it still resolves `<project_root>/node_modules/.bin/wrangler` against 4.143.1.

## Why

Tamdoma/tamdoma-framework#692: the #590 fix declared `wrangler: 4.54.0` in the root `package.json`, which is also the consumer's root manifest. Under operator decision Q39 every name there is framework-owned, so a site at the repo root that lists its own `wrangler` gets an exit-1 refusal on every `framework:update`. Both routes the refusal names fail such a site: there is no site folder, and the release value is below `@astrojs/cloudflare`'s peer range and makes the framework's own workers deploy halt on its 4.143.1 pin. The pages lane only spawns wrangler by path, so it needs a private home, not a root name.

## Done-criteria

1. An update fixture with synthetic names: a root site whose root `package.json` lists `devDependencies.wrangler: ^4.125.0`, an installed release without `wrangler`, and the leaf's tree as the incoming release. `framework:update` exits 0 and the root `wrangler` value is unchanged (before: exit 1 with the `dep.wrangler` owned-name refusal).
2. A workaround fixture: installed release and HEAD both list `wrangler: 4.54.0`, the incoming release does not. `framework:update --check` exits 0 and its `shared: package.json` line lists `dep.wrangler` under `removed=`.
3. With `TAMDOMA_WRANGLER_ROOT` unset, a tree whose tool folder holds a wrangler reporting 4.54.0, whose root `node_modules/.bin/wrangler` reports another version, and whose PATH holds no wrangler: pages preflight passes and the pages runner spawns the tool-folder binary. With the tool binary missing, preflight halts `WRANGLER_NOT_INSTALLED` and the message holds `bun install --frozen-lockfile --cwd` followed by the absolute tool-folder path, and that command run from another directory installs the binary. With the tool binary reporting another version, it halts `WRANGLER_VERSION_MISMATCH` with expected, actual and the same command.
4. A consumer updated by `framework:update` from an installed release without the tool folder: the first pages preflight halts naming the command; running that command creates `.claude/tools/pages-wrangler/node_modules/.bin/wrangler`, which reports 4.54.0 with a PATH holding no wrangler; the site's root `node_modules/.bin/wrangler` is byte-identical before and after. A second `framework:update --check` afterwards exits 0 with no refusal and the tool binary still present.
5. The satellite update replay runs its offline seam and live-stub stages against the tool-folder binary of the copied consumer. A decoy root `node_modules/.bin/wrangler` in that copy, and a sentinel binary under an inherited `TAMDOMA_WRANGLER_ROOT` outside the copy, are byte-identical afterwards.
6. Kept: with the tool folder absent, `bun run test:cf-pages-deploy` and `bun run test:factory-update` exit 0. In a scratch copy with `.claude/tools/pages-wrangler/node_modules` installed, `bun run skills:scan` and `bun run lint` exit 0.
