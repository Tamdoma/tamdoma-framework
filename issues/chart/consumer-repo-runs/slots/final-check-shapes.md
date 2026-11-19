# Proposed final shapes: consumer-repo-runs (A's picks, 2026-11-18)

Both forks taken by A under full autopilot. Full records: ../forks/verify-history.md and ../forks/pages-wrangler-home.md (sections `## Taken`). Changes against the merged map are marked [new].

## L1 verify-history (#690), framework

1. Delete `baseKinds()` and the base half of `every retained code keeps the kind the base table named it` in `.claude/skills/write-satellite-content/test/finding-records.test.ts`; keep a git-free assertion that the three retired codes are absent from `ITEM_KIND` and `FINDING_RECORDS`. Stated basis: migration proof done; kind edits are reviewed changes to the single source; no test claims to catch a re-kind. [new: basis wording per E]
2. `schema-producer-gate.ts`: when `.claude/installed-release` exists and neither `--base` nor non-empty `AKROGON_BASE` is supplied, exit 0 and write one JSON object on stdout with `skipped: true`, `reason` naming the marker and the release sha it holds, and `unbumped_paths: []`. Every other input keeps today's resolution (`--base`, `AKROGON_BASE`, `origin/HEAD`, else UsageError). [new: marker skip, JSON shape]
3. Delete `content-batch-replay.ts`, `content-batch-cleanup.test.ts` and the base/head byte-identical replay test in `content-batch-schemas.test.ts`; commit the id-bearing `weave-manifest.json` files read at `BASE_REV c660cdb05e` into the tree as fixtures, and the id-bearing proof reads those. `internal-gate-proof-resume.test.ts` `HEAD^` unchanged. [new: fixture move]
4. `getting-started.md:78` unchanged (operator row N4).
Proof shape: a scratch repo with no framework objects, a site-only `origin` with `origin/HEAD`, the framework tree committed on top and the marker present, runs the changed tests and the gate with `AKROGON_BASE` unset: all pass, the gate prints the skip JSON. In a framework-shaped scratch repo with no marker, an unbumped schema change with no base supplied still fails as today; a supplied `AKROGON_BASE` with an unbumped change fails even with the marker present.

## L2 pages-wrangler-home (#692), framework

1. Root `package.json` drops `devDependencies.wrangler`; root `bun.lock` regenerated. New `.claude/tools/pages-wrangler/package.json` (`wrangler: 4.54.0` exact, private) and its `bun.lock`. [new: path outside `.claude/skills/` per C]
2. `wrangler-bin.ts` exports one pages-root helper; the pages runner, pages `assertWranglerVersion` and `run-satellite-update-replay.ts` pages stage (lines ~2583-2623) use it; `TAMDOMA_WRANGLER_ROOT` still overrides. Workers keeps `projectRoot`. [new: replay caller per B,C]
3. Pages preflight `WRANGLER_NOT_INSTALLED` and `WRANGLER_VERSION_MISMATCH` both name `bun install --frozen-lockfile --cwd .claude/tools/pages-wrangler`. No updater change. [new: no updater install step]
4. `admin-factory-update/SKILL.md` names once: a removed root dependency the site itself uses is restored from the site's commit before the update, then `bun install`. [new]
Proof shape: update fixtures with synthetic names: (a) markerless or pre-#590 root site with its own `wrangler` range updates exit 0, value untouched, using HEAD's updater and the `281a0cd6` planner; (b) a workaround site (installed = HEAD = 4.54.0) shows `removed=dep.wrangler` in `--check`. Pages preflight on a tree with the tool folder installed returns ok at 4.54.0 with no wrangler on PATH and a different root wrangler present; with the folder uninstalled it halts naming the command. Free probe P1 (in the fork) showed the side-by-side install works.
