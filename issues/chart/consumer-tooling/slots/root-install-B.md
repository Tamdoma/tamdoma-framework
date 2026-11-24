# Blind notes, slot B: root-install (#803, build half)

Code read at HEAD cd021adb3d on 2026-11-24. No Cloudflare call, no `.env` read, no tracked file changed, nothing installed into the repository, no other slot's notes opened. Probes ran in the session scratch folder on Bun 1.4.5.

## Q1. How does a consumer with no root `node_modules` stop hanging silently?

### 1. Pick: (a), one line in root `bunfig.toml`

`[install] auto = "disable"`. With no root `node_modules`, the first import of any package fails at once with `error: Cannot find package 'sharp' from '<file>'`.

The hang is reproduced, so map G7's open item is closed. In a folder with `sharp` 0.35.4 in `package.json` and no `node_modules`, Bun loaded sharp from its cache without an error. `sharp.versions` listed `emscripten`, which the installed native build in this repository does not list. The same 96 px SVG-to-PNG call that `favicon-assign.ts` makes did not return in 60 seconds, twice. With the line added, the same script failed at once with the error above.

Reason:

- The hang has three steps: no `node_modules`, Bun silently takes packages from its global cache, and sharp's native binary does not load from that layout, so its wasm build runs and never returns. Option (a) removes step two for every package.
- sharp is one package of many. The hook entry files reach `js-yaml`, `ajv`, `postcss` and `@playwright/test`. All of them load from the cache today when `node_modules` is missing.
- The repository already writes this exact setting in two test fixtures.
- It is one line. It adds no code and no test. It ships in the release as a framework-owned file.
- It uses no hook (signpost 4a).
- With the line, the existing Skill hook already stops a walk that has no install. The hook cannot load `js-yaml`, exits 1, and its settings entry says `onFailure: block`. This gives the "absent" half of option (b) through a path every dispatch already passes.

Cost and limits:

- L1. Bun reads `bunfig.toml` from the working directory only. A process started from another folder is not covered. The reported case is covered: `favicon-assign.ts` runs in a process started at the root, and the render bundle spawn inherits that folder.
- L2. The error names the package, not the command.

Stocks and loops: the stock is "root install that matches `bun.lock`". It drains on a clone, on a removal, and on every updater exit that skips the install step. Today an empty stock is invisible, because Bun fills a second stock, its global cache, in a different folder layout. Option (a) removes that second stock from the running code. An empty stock then shows at the first import, and the loop "error, install, rerun" closes in seconds instead of 33 minutes.

Proof: one probe recorded at handoff, a script that imports a package, run from a root copy without `node_modules`. No kept test, because a test would test Bun (signpost 5a).

### 2. Rejected

- (b) a walk-start check. No script exists that every walk starts through. `enter-blueprint.ts` is skipped on a resumed session. The only place every dispatch passes is the Skill hook, and signpost 4a keeps workflow checks out of hooks. The "older than `bun.lock`" half fails after its own fix. In my probe a `bun install --frozen-lockfile` with nothing to change left `node_modules` older than a touched `bun.lock`. A checkout that rewrites the lock would make the check halt until `node_modules` is deleted.
- (c) a guard around sharp only. The lookup found twelve product importers, not six. It guards one package and one symptom. Every other package still loads from the cache.
- (d) record only. The cause is no longer unverified. The seed's account and my probe agree.

### 3. Evidence

| Fact | Tier | Source, date |
|---|---|---|
| The build hung 33 minutes with no output. Root `node_modules` was missing. After `bun install --frozen-lockfile` the rerun exited 0. How the consumer came to have no `node_modules` was not inspected. | operator-reported in the seed, unverified | INTAKE.md `## Source: Tamdoma/tamdoma-framework#803` |
| No `node_modules`, no setting: sharp loads, `versions` has `emscripten`, the resize-to-PNG call does not return in 60 s (exit 124, two runs) | better-than-training (my probe, Bun 1.4.5, sharp 0.35.4) | scratch probe, 2026-11-24 |
| The installed sharp in this repository lists no `emscripten` | better-than-training (my probe) | `bun -e` in the repository root, 2026-11-24 |
| With `[install] auto = "disable"`: `error: Cannot find package 'sharp'` at once. Same for `is-docker`. | better-than-training (my probe) | scratch probe, 2026-11-24 |
| The setting is ignored when the working directory is a subfolder or a parent of the folder that holds `bunfig.toml` | better-than-training (my probe) | scratch probe, 2026-11-24 |
| `bun --no-install` and an empty `node_modules` folder each give the same immediate error | better-than-training (my probe) | scratch probe, 2026-11-24 |
| `bun install` and `bun x` still work under the setting | better-than-training (my probe) | scratch probe, 2026-11-24 |
| "If no `node_modules` directory is found in the working directory or higher, Bun will abandon Node.js-style module resolution", and packages are "auto-installed on the fly into a global module cache" | better-than-training (primary doc, bun-types 1.3.14) | `node_modules/bun-types/docs/runtime/auto-install.mdx`, 2026-11-24 |
| `install.auto` value `disable`: "Never auto-install dependencies." Config default is `$cwd/bunfig.toml`. | better-than-training (primary doc) | `node_modules/bun-types/docs/runtime/bunfig.mdx`; `docs/snippets/cli/run.mdx`, 2026-11-24 |
| sharp's loader tries the native paths, then a last `require("@img/sharp-wasm32/sharp.node")`, and throws its named error only when all fail | better-than-training, Explore lookup, not spot-checked | `node_modules/sharp/dist/sharp.cjs`, 2026-11-24 |
| wasm needs multi-threaded Wasm through Workers. "Use in single-threaded environments is unsupported." The page does not describe wasm as an automatic fallback. | better-than-training (primary doc) | https://sharp.pixelplumbing.com/install, read 2026-11-24 |
| Root `bunfig.toml` holds only `[test] preload` | better-than-training, Explore lookup | root `bunfig.toml`, 2026-11-24 |
| The repository already writes `[install]` `auto = "disable"` | better-than-training, Explore lookup | `.claude/skills/_shared/libraries/fixture-install/index.mjs`; `.claude/hooks/tests/video-intake-optimizer.test.ts`, 2026-11-24 |
| Four hook entry files in a copy of HEAD with no `node_modules` and the setting: three exit 1 with `Cannot find package 'js-yaml'` | better-than-training (my probe on a `git archive` copy) | `pretool-skill.ts`, `pretool-bash-lease.ts`, `index.ts`, 2026-11-24 |
| `onFailure: block` is set on the Skill, browser and Agent hooks, not on the Write/Edit hook or the Bash hook | better-than-training (inspected) | `.claude/settings.json` PreToolUse entries, 2026-11-24 |
| A hook that exits 1 without `onFailure: block` does not stop the tool call | model-knowledge only | no search run. Observe it in the probe named in P1. |
| The updater prints "Already at X, nothing to do." and exits 0 before its install step. Its three files import only Node built-ins. | better-than-training (inspected) | `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, `root-files.ts`, `release-build.ts`, 2026-11-24 |
| The command doc says the updater "reinstalls only when the lockfile changed or `node_modules` is absent" | better-than-training (inspected) | `.claude/docs/commands.md`, the framework-update entry, 2026-11-24 |
| Twelve product files import sharp | better-than-training, Explore lookup, not spot-checked | for example `.claude/shared/favicon-marks/draw.ts`, `_shared/scripts/photo-intake-optimizer.ts`, `dev-build-astro/scripts/social-card.ts`, 2026-11-24 |
| A no-change `bun install --frozen-lockfile` leaves `node_modules` older than a touched `bun.lock` | better-than-training (my probe) | scratch probe, 2026-11-24 |
| Worktrees of this repository get their install from `setup: bun install --frozen-lockfile --backend=copyfile`. Two of six listed worktrees have no `node_modules` now. | better-than-training (inspected) | `issues/config.yaml`; `git worktree list`, 2026-11-24 |

### 4. Pitfalls

- P1. With no install, the Write/Edit hook and the Bash hook also fail to load. If a failed hook lets the call through, writes go unchecked until the install runs. Today the same happens only with a cold cache and no network. Removed by a probe before handoff: one session in a scratch consumer copy without `node_modules`, recording what each hook does. If writes pass, the door decides whether the Write/Edit entry gets `onFailure: block`. The Bash hook must stay open so the install can run.
- P2. L1, a launch of root code from another working directory. The lookup counted 173 bun spawn sites in non-test code, and 77 inherit the working directory. I did not classify the rest. Removed by a probe before handoff that lists the launches of root code with another working directory. Site folders and temp projects have their own installs and do not change.
- P3. Something depends on auto-install without knowing it, for example a test that copies the repository to a temp root and runs scripts there. Removed by a done-criterion: the full verify is green with the line added, in a fresh worktree after `setup`.
- P4. A consumer has edited root `bunfig.toml`. The updater's own comment calls it "Consumer registry config". The update would stop on it until `--overwrite`, and the overwrite would drop the consumer's lines. Low confidence on how the updater treats this file. Removed by a probe before handoff on the owned-set rule for `bunfig.toml`.
- P5. L2, the error does not name the command. Removed by one sentence in the command doc, and by Q1 below.
- P6. A worktree of this repository that has not run `setup` yet fails at once instead of loading from the cache. That is the intended result. Record it in the leaf.

### 5. Missing questions and options

- Q1. Why was the stock empty? The fork does not ask, and the seed did not inspect it. The updater reaches its install step only on a full apply. It exits before it on the no-op path, on `--check` and on the local-edit stop. So `framework:update` on a fresh clone at the current release installs nothing, and the command doc says it does. Missed option (e): move the existing `needsInstall` block above the no-op exit. Two lines move, and the documented command then repairs the state. I recommend it in this leaf, or else a corrected doc sentence (signpost 1a). It does not replace (a), because the other two exits and a plain removal still empty the stock.
- Q2. The fork says six sharp importers. The lookup found twelve.
- Missed option: `--no-install` on each launch line. It has the same effect per launch and needs a change at every launch site. Rejected for (a).
