# Design: no-auto-install

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`


A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.


### root-install (forks/root-install.md), heading `## Taken`


A's pick under full autopilot (signposts: A), 2026-11-24. Not operator words.

Q1: (a). Binding decisions:
1. Root `bunfig.toml` gains `[install]` with `auto = "disable"`.
2. `.claude/settings.json` PreToolUse Write and Edit entries gain `onFailure: "block"`; the Bash entry stays open so the install can run.
3. `.claude/docs/commands.md` framework-update entry says the install runs only at the end of an applied update, not on "Already at", `--check` or a local-edit stop, and that a checkout with no root `node_modules` needs `bun install --frozen-lockfile` at the root.
Reason: the hang has three steps (no install, silent auto-install from Bun's cache, sharp's wasm build that never returns); removing the middle step for every package turns a 33-minute silent hang into an immediate named error (signposts 1a, 4a: no hook added). Without the Write/Edit flag this would be the one place worse than today, since those hooks run off the cache now.
Rejected: (b) no script every walk starts through, and the "older than bun.lock" check false-positives after its own fix (B probe); (c) twelve or more sharp importers, one package of a class; (d) the hang is reproduced; (e) moving the updater's install above its no-op exit (runs before lock staging, before the local-edit stop, breaks Case O).
Recorded limits: Bun reads `bunfig.toml` from the working directory only; the hook block relies on hosts at or above 2.1.295; a consumer keeping registry lines in `bunfig.toml` meets the local-edit stop on this release (pre-existing ownership of a framework-owned file, recorded only); open worktrees of this repository without `node_modules` refuse Write, Edit and Skill until `setup` runs.
Standing dissent: none.

### Excluded

list-mode belongs to leaf list-crawl. tool-install belongs to leaf wrangler-self-install; this leaf relies on none of its decisions.

### Standing design

/home/ivan/.akrogon/releases/1f563e7d7ee7834202bea770f4d4aa66be954670/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a config change whose property is Bun's and the host's, not code the leaf writes. Criteria 1 and 2 are each one real invocation recorded in the report, the cheapest sufficient proof; a kept test would re-prove Bun on every verify (signpost 5a). Criterion 3 runs one existing preload-dependent test file; B's probe (a `bunfig.toml` with both tables, `bun test` with the preload loaded) is the charting observation. No paid launch: the host refusing a Write when its hook exits non-zero is cut (Off route), and the leaf relies on the repository's existing Skill-entry contract (#337, `hooks/tests/hook-runtime-overhead.test.ts`).

## Leaf architecture

- Owned surfaces: root `bunfig.toml`, `.claude/settings.json` (the `Write` and `Edit` PreToolUse entries only), `.claude/docs/commands.md` (framework-update entry).
- Consumers of changed state: every `bun` run started from the repository root, including hooks when the session's working directory is the root (the commands only make the script path absolute through `$CLAUDE_PROJECT_DIR`) and `framework:verify`. Runs whose working directory is a subfolder do not read the root `bunfig.toml` and keep Bun's default (recorded limit). The updater's `buildStagedLock` (`admin-factory-update/scripts/root-files.ts`) copies the on-disk `bunfig.toml` into its staging folder; C's probe showed `bun install --lockfile-only --ignore-scripts` and `--frozen-lockfile` still exit 0 under `auto = "disable"`, so staging is unaffected. Consumer-copy fixtures (B, slots/leaf-review-B.md): `bun-pin-drop.fixtures.ts` runs the updater's `--check` (Node built-ins only), `project-wrangler.fixtures.ts` installs the consumer root before its probe, and `satellite-replay-consumer.ts` `createReplayConsumer` runs a frozen install; none depends on auto-install.
- Shipping: `bunfig.toml` is framework-owned and ships in origin/release (not in `SHARED_ROOT_PATHS`); a consumer that edited it meets the updater's local-edit stop (recorded limit, pre-existing ownership).
- Hooks: `.claude/hooks/index.ts` ends every path in allow or block and its `.catch` blocks, so the new flag only changes a load failure or a 5 s timeout from allow to block. Measured allow path 72 to 234 ms (B). No test pins these entries' shape.
- This repository's open worktrees without `node_modules` refuse Write, Edit and Skill after rebasing onto this leaf until `bun install --frozen-lockfile --backend=copyfile` (`issues/config.yaml` `setup`) runs there; the implementation report names the step.
- Exclusions: the updater's install step and its position (option (e) rejected); a walk-start install check; a sharp-specific guard; the tool folder install (leaf wrangler-self-install).
