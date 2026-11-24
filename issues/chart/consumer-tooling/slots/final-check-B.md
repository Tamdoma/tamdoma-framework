# Final-shape check, slot B: consumer-tooling

Code read at HEAD cd021adb3d on 2026-11-24. Probes ran in the session scratch folder on Bun 1.4.5. No `.env` read, no VPS or Cloudflare call, no tracked file changed. Only lines marked [new] or [changed] are checked. Six defects, none changes a pick. X5 is the one with a cost outside the leaf.

## list-mode

Line 1 [changed: provenance]: holds, with one false clause.

X1. "unknown keys stay refused" does not match the code.

- `integrations/seo-spider/shared.ts` `parseRunProvenance`: it reads nine named keys and returns them. It never looks at other keys, so an unknown key is dropped, not refused.
- Nothing in the shape depends on the clause. Smallest fix: delete it, so no criterion asserts a refusal that does not exist.

The rest of the line holds.

- `nullableString` throws on an absent key, so the new field does need its own reader that maps absent to null, as the line says.
- The crawl script already writes `$null` values through `ConvertTo-Json` (`config_profile`, `auth_config` in `buildCrawlRunScript`).
- `executeCrawlAndFetch` has `stagedRun.provenance` after both branches, before `writeLatestPointer`.

Operator step [changed: B L3]: holds. The stop prints `plan.localEdits` and the shared stops before exit 2 (`run-factory-update.ts`, the `failBoth(..., 2)` call).

## tool-install

Line 1 [changed: install on failed]: holds, with two guess points.

X2. The line does not say which Bun the installer runs or what output reaches the halt.

- `dev-cf-pages-deploy/test/deploy-core.test.ts`, test "wrangler runs the tool-folder binary with a wrangler-free PATH": it plants a decoy `bun` first on PATH and its comment calls a bare `bun` "the defect this criterion pins". Smallest fix: the installer spawns `process.execPath`.
- `wrangler-runner.ts` `assertWranglerVersion` passes the probe's stderr through `redact`. Smallest fix: the install output goes through the same `redact` before it enters the halt.
- Probe: `bun install` with an environment holding only PATH exited 0, so the probe's `{ PATH }` environment is enough for the installer.

Line 2 [new: C's guard]: holds against the tests, and conflicts with its own reason.

- It keeps three existing tests green with no change. The fixture tool folder holds only `node_modules/.bin` and no `package.json` (`test/_helpers/site-fixture.ts` `createFixture`, `withFixtureWranglerRoot`). Without the guard, the wrong-version test would remove the fixture's `node_modules` and start a real install.
- No product code sets `TAMDOMA_WRANGLER_ROOT`. The only non-test mention deletes it (`run-satellite-update-replay.ts`).

X3. "The existing halt fires" keeps a message that names the command the guard just refused to run.

- Both existing halts end with `run bun install --frozen-lockfile --cwd <root>`. The tests assert that text ("preflight halts WRANGLER_NOT_INSTALLED naming the project-local path", "preflight halts WRANGLER_VERSION_MISMATCH on a wrong local version").
- The line's own reason says that command, in a folder with no `package.json`, installs the nearest parent project. In a consumer that is the repository root. The operator follows the halt and the halt comes back.
- Stakes are low. A release always ships the tool folder's `package.json`, so the fixtures are the only live users of this branch.
- Smallest fix: in the no-manifest branch the halt names the missing `package.json` and drops the command. Two message assertions change. If the door prefers zero test changes, record the wrong advice in the leaf in words.

Proof [changed: B T4]: holds.

- `admin-factory-update/test/project-wrangler.fixtures.ts`, criterion 4a: the probe script already calls `assertWranglerVersion("4.54.0")` inside the updated consumer, which holds the shipped manifest and lock. After the change that one call installs and passes. Criterion 4b, the named command run by hand, goes away with the command.
- This fixture runs under a controlled PATH, which is a second reason for `process.execPath` in X2.

## root-install

Line 1 [new: Write and Edit `onFailure: "block"`]: holds against the code.

- `.claude/settings.json` PreToolUse: two entries, `Write` and `Edit`, each `bun index.ts` with `timeout: 5` and no `onFailure`.
- `.claude/hooks/index.ts`: every path inside the hook ends in `exitAllow` or `exitBlock`, and its `.catch` blocks. So the only fail-open paths today are a load failure and a timeout. The new flag closes both.
- Timeout margin: five runs of the allow path took 72 to 234 ms here against the 5 s limit. A timeout under heavy parallel writes now refuses a write where it allowed one before. A retry fixes it.
- No test pins the shape of these two entries (`hook-runtime-overhead.test.ts`, `hook-syntax.test.ts`).

X4. The proof line cannot show what it claims.

- "One invocation of a Write-hook entry in the same copy": the copy holds only `package.json`, `bun.lock` and `bunfig.toml`. The hook file is not in it. The run would exit non-zero for a missing file, with or without the `bunfig.toml` line.
- Smallest fix: the copy also holds `.claude/hooks` and `.claude/skills/_shared`, and the recorded output must name the package. My probe on that copy printed `Cannot find package 'js-yaml'`.

X5. The line also changes work on this repository's own worktrees. The shape does not record it.

- `git worktree list`: two of six worktrees have no `node_modules`, with commits from 2026-11-19 and 2026-11-23 and uncommitted edits (`mockup-content-syncs-every-string`, `one-build-freshness-rule`).
- `implement-issue/SKILL.md`, the settings paragraph: `setup` runs before "a dependency-using proof", not before the first edit.
- Today the hooks in such a worktree load from the global cache and writes are checked. After this leaf, every Write, Edit and Skill call there is refused until the install runs. That is the intended rule, and it will stop open leaves on their next edit after a rebase.
- Smallest fix: the leaf's close note names the step, `bun install --frozen-lockfile --backend=copyfile` in each open worktree of this repository (`issues/config.yaml` `setup`). No product change.

Line 2 [new: commands.md]: holds, incomplete.

X6. The sentence names two exits that skip the install. There are three, and the repair command is missing.

- `run-factory-update.ts`: the local-edit stop, `failBoth(..., 2)`, sits before the `needsInstall(cwd)` call. A consumer with local edits, the state in #799, gets no install either.
- Smallest fix: the sentence says the install runs only at the end of an applied update, not on "Already at", `--check` or a local-edit stop, and that a checkout with no `node_modules` needs `bun install --frozen-lockfile` at the root. That also covers the recorded limit that Bun's error does not name the command.

Line 3 [C: (e) rejected]: I yield. `admin-factory-update/test/root-lock.fixtures.ts` Case O gives the consumer a dead registry and a `package.json` that the lock does not match, and asserts exit 0 with an unchanged tree. An install on the no-op path would fail there. X6 keeps signpost 1a without it.
