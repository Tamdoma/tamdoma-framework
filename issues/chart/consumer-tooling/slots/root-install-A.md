# root-install, slot A notes (2026-11-24)

## Q1
1. Pick (a), `install.auto = "disable"` in root `bunfig.toml`. Bun's docs say that without `node_modules` it switches to auto-install from the global cache; that is the reported state (sharp from the global cache, no native libvips). Disabling it makes every import of an uninstalled package fail at once, naming the package, for every importer, not only sharp. One line in a file the release already ships. Cost: in an uninstalled checkout every hook that imports `js-yaml` exits 1, which Claude Code treats as a non-blocking error, so guards do not run until `bun install` (today they run off the global cache). The error shows on the first prompt and every tool call, so it is loud.
2. Rejected: (b) has no walk-start script to live in (`admin-activate-workspace` is prose; the orchestrator is a prompt), so it adds machinery. (c) guards one package of a class. (d) leaves a 33-minute silent hang reachable.
3. Evidence: better-than-training, node_modules/bun-types/docs/runtime/auto-install.mdx and bunfig.mdx `install.auto` (bun-types 1.3.14 docs; local Bun 1.4.5), read 2026-11-24. Root `bunfig.toml` ships in origin/release. The door's runtime probe of auto vs disable was refused by this host's permission layer.
4. Pitfalls: the probe of the locked key is required before handoff (same key, location, value, observing "import of an uninstalled package fails at once"); pending. Hook fail-open in an uninstalled checkout: stated cost.
5. Missing question: whether `disable` changes anything when `node_modules` exists (docs: no).
