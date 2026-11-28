# Brief: no-auto-install

## What

A checkout with no root `node_modules` fails at the first package import with Bun's named error instead of loading packages from Bun's global cache:

1. Root `bunfig.toml` gains `[install]` with `auto = "disable"`, next to its existing `[test]` table.
2. `.claude/settings.json` PreToolUse `Write` and `Edit` entries gain `"onFailure": "block"`, as the Skill, Agent and browser entries have; the `Bash` entry stays without it so the install can run.
3. `.claude/docs/commands.md`, the framework-update entry, says the updater installs only at the end of an applied update, not on "Already at", `--check` or a local-edit stop, and that a checkout with no root `node_modules` needs `bun install --frozen-lockfile` at the root.

## Why

Tamdoma/tamdoma-framework#803 (build half): a consumer's network-build sat 33 minutes in the favicon step with no output. The root had no `node_modules`; Bun silently auto-installed sharp from its cache, which loads sharp's wasm build, and the wasm SVG-to-PNG call never returns (reproduced on Bun 1.4.5 with sharp 0.35.4). Removing the silent auto-install removes the whole class for every package, not just sharp.

## Done-criteria

1. From the root of a checkout holding this leaf's root `package.json`, `bun.lock` and `bunfig.toml` with no `node_modules`, a script importing `sharp` exits non-zero at once naming the package. Proof: one real invocation recorded in the implementation report (command, Bun version, output); no kept test of Bun's behaviour.
2. In the same kind of checkout that also holds `.claude/hooks` and `.claude/skills/_shared`, running the Write/Edit hook command from `.claude/settings.json` exits non-zero with output naming the missing package. Proof: one real invocation recorded in the implementation report.
3. The root `bunfig.toml`'s existing `[test] preload` still loads with the new `[install]` table: one existing test file that depends on the preload, named by the plan, passes.
