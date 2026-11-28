# Implementation report: no-auto-install

Serial-solo run (every plan wave holds one unit); A implemented directly, no workers.

- Base: `42c14b81ff450f05d54aa2380710c246b172c46c` (`AKROGON_BASE`, = origin/main at refresh)
- Committed head: `74ef1b49bf1250672f7c1dd5bf65b741ce49c15f`
- Commit: `74ef1b49bf feat(hooks): disable bun auto-install and block Write/Edit on hook failure`

## Changed files

- `bunfig.toml` — appended `[install]` `auto = "disable"` after the existing `[test]` preload table (locked decision 1).
- `.claude/settings.json` — PreToolUse `Write` and `Edit` entries each gained `"onFailure": "block"`; the `Bash` entry and all other hook entries unchanged (locked decision 2).
- `.claude/docs/commands.md` — the `/admin-factory-update` paragraph now states the reinstall runs only at the end of an applied update (not on "Already at", `--check`, or a local-edit stop) and that a checkout with no root `node_modules` needs `bun install --frozen-lockfile` at the root (locked decision 3).

## Setup

Worktree had no `node_modules`. Ran `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (issues/config.yaml `setup`): 804 packages installed in 720 ms, exit 0 — an explicit install is unaffected by `auto = "disable"`, matching the C probe. Named here per the design's recorded limit that worktrees of this repository without `node_modules` refuse Write, Edit and Skill until `setup` runs.

## Proof results

Bun version: `bun --version` → `1.4.5` (check bun-version: 0, `implementation/check-bun-version-1795516878144-3455675.log`).

Scratch checkout (per plan D4): `git archive HEAD package.json bun.lock bunfig.toml .claude/hooks .claude/skills/_shared | tar -x` into `$TMPDIR` scratch, no `node_modules`; every `bun` run had `cwd` = scratch root. Scratch folder removed after the runs.

### Criterion 1 — pass

Command (from scratch root): `akrogon run-check --name crit1-sharp-refuse -- env -C <scratch> bun script.ts`, where `script.ts` holds `import sharp from "sharp"; console.log(sharp.versions);`, run on head `74ef1b49bf`.

Result: exit 1, immediately: `error: Cannot find package 'sharp' from '<scratch>/script.ts'`, Bun v1.4.5. Kept log `implementation/check-crit1-sharp-refuse-1795516878242-3483495.log`.

### Criterion 2 — pass

Command (from scratch root): `akrogon run-check --name crit2-hook-refuse -- env -C <scratch> CLAUDE_PROJECT_DIR=<scratch> sh -c 'bun "$CLAUDE_PROJECT_DIR/.claude/hooks/index.ts"'` — the same hook command `.claude/settings.json` binds to Write and Edit — run on head `74ef1b49bf`.

Result: exit 1: `error: Cannot find package 'js-yaml' from '<scratch>/.claude/hooks/validation/validate-partner-identity.ts'`, Bun v1.4.5. Kept log `implementation/check-crit2-hook-refuse-1795516886852-3486060.log`. With the landed `onFailure: "block"` entries, a host ≥ 2.1.295 now blocks the tool call instead of allowing it.

### Criterion 3 — pass

Command (worktree root): `akrogon run-check --name crit3-preload -- bun test ./.claude/hooks/tests/block-ledger.test.ts` on head `74ef1b49bf`.

Result: `9 pass, 0 fail, 206 expect() calls` in 1.268 s. Kept log `implementation/check-crit3-preload-1795516890393-3487320.log`. The file asserts `test_run: 'bun-test'`, supplied only by the `[test] preload` (`TAMDOMA_TEST_RUN`), so the pass proves the preload still loads beside the new `[install]` table.

### Verify

`akrogon verify` on committed head `74ef1b49bf`: `verify leaf 74ef1b49bf1250672f7c1dd5bf65b741ce49c15f: green` — `cheap` check (`bun run framework:verify:cheap`) all commands green; completed inside one shell call under the default timeout.

## Known limitations

- Bun reads `bunfig.toml` from the working directory only; `bun` runs started from a subfolder keep the default and are outside this leaf's effect.
- The Write/Edit `onFailure: "block"` refusal relies on hosts ≥ 2.1.295; the host-side block itself is not observed by this leaf (paid launch denied at charting, cut); the leaf relies on the repository's existing Skill-entry contract (#337).
- A consumer with local edits in `bunfig.toml` meets the updater's local-edit stop on this release (pre-existing ownership, unchanged).
- Open worktrees of this repository without `node_modules` refuse Write, Edit and Skill until `bun install --frozen-lockfile --backend=copyfile` runs there.

## Unverified criteria

None.
