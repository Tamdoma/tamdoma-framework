# Missing root install hangs silently (#803, build half)

## Question

Q1. How does a consumer checkout with no root `node_modules` stop hanging silently (sharp loaded from Bun's global cache, wasm fallback, 33-minute favicon-assign hang) and fail by name before work?

- (a) Root `bunfig.toml` (framework-owned, ships in the release) sets `[install] auto = "disable"`, so an import of an uninstalled package fails at once with Bun's "Cannot find package" error.
- (b) A check at walk start halts naming `bun install --frozen-lockfile` when root `node_modules` is absent or older than `bun.lock`.
- (c) A guard around sharp only (its six product importers).
- (d) Recorded only: the hang cause is unverified on HEAD.

### Carries

- Signposts 1a, 3a, 4a (hooks keep hard safety only), 5a, 8a.
- `framework:update` already rebuilds root `node_modules` when it is missing or `bun.lock` changed (`run-factory-update.ts` `needsInstall` / `runInstall`).
- Opening map G7: the hang cause is unverified (B).
- Operator instruction (INTAKE.md), verbatim, scope every chart of this session.

## Findings

Blind notes slots/root-install-{A,B,C}.md, merged, rebuttals, final shape and focused checks as in list-mode (2026-11-24).

- Hang reproduced (B probe, Bun 1.4.5, sharp 0.35.4, scratch folder, 2026-11-24): no `node_modules`, no setting: sharp loads from Bun's cache, `sharp.versions` lists `emscripten`, the 96 px SVG-to-PNG call favicon-assign makes does not return in 60 s (exit 124, twice). With `[install] auto = "disable"`: `error: Cannot find package 'sharp'` at once.
- C probe (Bun 1.4.5, 2026-11-24): with the setting, a root-cwd import exits 1 in under 50 ms; from a subfolder cwd it loads from the cache (Bun reads `bunfig.toml` from the working directory only, B confirms); `bun install --lockfile-only --ignore-scripts` and `--frozen-lockfile` still exit 0 under it (the updater's `buildStagedLock` copies `bunfig.toml` into its staging folder).
- Bun docs (node_modules/bun-types/docs/runtime/auto-install.mdx, bunfig.mdx `install.auto`, bun-types 1.3.14) (A,B,C); sharp install page: wasm "use in single-threaded environments is unsupported" (B).
- Root `bunfig.toml` holds only `[test] preload`, is not in `SHARED_ROOT_PATHS` and ships in origin/release (A,C). The repo already writes the setting in `fixture-install/index.mjs` and `video-intake-optimizer.test.ts` (B,C).
- B probe on a `git archive` copy of HEAD without `node_modules` with the setting: hook entries exit 1 with `Cannot find package 'js-yaml'`.
- `onFailure: block` is set on the Skill, browser and Agent PreToolUse entries, not on Write, Edit or Bash (`.claude/settings.json`). `pretool-agent.ts` says hosts below 2.1.295 treat exit 1 as allow and ignore `onFailure`; `effort-guard.ts` `LIVE_SKILL_HOST_VERSION_FLOOR` is 2.1.295 (B). `hooks/index.ts` ends every path in allow or block and its `.catch` blocks, so its only fail-open paths are a load failure and a timeout (B final check).
- The updater's install step sits after the no-op exit, the `--check` return and the exit-2 local-edit stop; moving it up breaks lock staging order and `root-lock.fixtures.ts` Case O (C; B yields).
- Two of six worktrees of this repository have no `node_modules`; implement-issue runs `setup` before a dependency-using proof, not before the first edit (B final check).

## Charting proofs

- P-root-1, key part: root `bunfig.toml` `[install] auto = "disable"` (same key, location and value as the decision) makes an import of an uninstalled package fail at once when run from the root. Record: B and C scratch probes above, Bun 1.4.5, 2026-11-24. Identity: local user. Cleanup: scratch folders. Limits: root working directory only; Bun 1.4.5.
- Cut: the host refusing a Write or Edit when its hook exits non-zero under `onFailure: "block"` is not observed; it needs a live Claude session, a paid launch the host denies (needs row N5). Lands under Off route; the leaf states it as relying on the repository's existing Skill-entry contract (#337), not as a criterion.
No paid call.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-24. Not operator words.

Q1: (a). Binding decisions:
1. Root `bunfig.toml` gains `[install]` with `auto = "disable"`.
2. `.claude/settings.json` PreToolUse Write and Edit entries gain `onFailure: "block"`; the Bash entry stays open so the install can run.
3. `.claude/docs/commands.md` framework-update entry says the install runs only at the end of an applied update, not on "Already at", `--check` or a local-edit stop, and that a checkout with no root `node_modules` needs `bun install --frozen-lockfile` at the root.
Reason: the hang has three steps (no install, silent auto-install from Bun's cache, sharp's wasm build that never returns); removing the middle step for every package turns a 33-minute silent hang into an immediate named error (signposts 1a, 4a: no hook added). Without the Write/Edit flag this would be the one place worse than today, since those hooks run off the cache now.
Rejected: (b) no script every walk starts through, and the "older than bun.lock" check false-positives after its own fix (B probe); (c) twelve or more sharp importers, one package of a class; (d) the hang is reproduced; (e) moving the updater's install above its no-op exit (runs before lock staging, before the local-edit stop, breaks Case O).
Recorded limits: Bun reads `bunfig.toml` from the working directory only; the hook block relies on hosts at or above 2.1.295; a consumer keeping registry lines in `bunfig.toml` meets the local-edit stop on this release (pre-existing ownership of a framework-owned file, recorded only); open worktrees of this repository without `node_modules` refuse Write, Edit and Skill until `setup` runs.
Standing dissent: none.
