# Plan: test-path-fixes

Synthesis for slot A, 2026-11-13. Brief and design agree; no conflicts. The design's taken picks are treated as locked scope. No `Open for the plan:` questions remain in the design.

Host facts used: bun is `/usr/bin/bun` (so `/usr/bin` on PATH supplies real bun and a decoy must be *prepended* to beat it); node resolves via mise shims; the leaf worktree sparse-hides `issues/` (see D5); no credentials required (`akrogon status` shows no `Missing:` lines, `env_names: []`). No paid or live operations: all proofs are local git and bun; no grant count lines needed.

## Decisions

- **D1** — `git grep` exclusion, `:!issues` pathspec after `--`. `artifact-contracts.test.ts` gains module const `RETIRED_LINK_PLAN_GREP_ARGV = ['git','grep','-n','--fixed-strings', NEEDLE, '--', ':!issues']` shared by the live-tree test and the new scratch-repo test, so both cannot drift apart. Needle stays concatenated (self-match guard).
- **D2** — Scratch-repo proof for the exclusion. New test `the grep still catches a tracked file outside issues/ and ignores one under issues/` inits a mkdtemp repo, `git add`s two files carrying the needle (`docs/notes.md`, `issues/history/note.md`), runs the shared argv, asserts exit 0, `docs/notes.md` present, `issues/` absent. Covers brief conditions "still fails outside `issues/`" and "passes under `issues/`" on every checkout, sparse or not.
- **D3** — Lighthouse capture to end of line. Regex `/lighthouse=(\S+)/` becomes `/lighthouse=(.+)$/m`, capture `.replace(/\r$/, '')`, plus `expect(lighthousePath).not.toMatch(/\r$/)` and `fs.existsSync(lighthousePath)`. `toContain('node_modules')` and all other assertions stay; `verify-lighthouse-floor.js` is untouched (its `lighthouse=` is the last token on its line, so `.+` captures exactly the path).
- **D4** — Spaced-path proof venue: `git clone --shared` of the leaf worktree into a path containing a space (`/tmp/akrogon leaf-spaced`), plus `bun install --frozen-lockfile --backend=copyfile` in the clone so Lighthouse resolves inside the spaced tree (a node_modules symlink would defeat `createRequire` realpath and prove the wrong tree). The same clone is criterion 1's materialized-`issues/` venue.
- **D5** — Lifecycle worktrees sparse-hide `issues/` (`git sparse-checkout list`: `/*` + `!/issues/`), so the live-tree grep test is uninformative in this worktree — zero hits either way. Red for criterion 1 comes from D2's scratch repo (exclusion dropped → `issues/` hit reported); green comes from the D4 clone, which materializes all 20240 tracked `issues/` files (43 retired-path hits there, all under `issues/`).
- **D6** — Decoy bun prepended. `plantDecoy(root, name)` is generalized (name parameterizes binary and marker `decoy-<name>-was-called`). The test builds `PATH = decoyBunDir : pathWithoutWrangler([decoyWranglerDir])` and asserts `split(path.delimiter)[0] === decoyBunDir`, because `pathWithoutWrangler` appends `extraDirs` after `/usr/bin` and a non-first decoy would be shadowed by `/usr/bin/bun` — the marker-absent assertion alone could not catch that. `pathWithoutWrangler` drops its unused `dirs` filter.
- **D7** — One exported builder `wranglerShimInvocation` in `_helpers/site-fixture.ts` returning `{ sh, cmd }` tails `"<process.execPath>" "<shimPath>" "$@"` and `"<process.execPath>" "<shimPath>" %*`. `createFixture` (replay default and static bodies, sh + cmd), `createShutdownFixture` (sh + cmd), and `writeWranglerWrapper` in `deploy-core.test.ts` compose their own prefixes around it. `project-wrangler.fixtures.ts` unchanged (locked).
- **D8** — Wrapper-forms static test `every generated wrapper invokes the running bun by quoted absolute path and keeps its prefixes` reads all six generated files and asserts the quoted execPath+shim tail, absence of bare `bun "`, and each prefix line (`WRANGLER_REPLAY_CASE` defaults, calls-log echo, `--config` capture block, env-set lines). Source scan: `site-fixture.ts` contains `wranglerShimInvocation(`; both sources lack `/bun\s+["'`]\$\{/` (a literal `bun "` scan self-matches this file's own test strings).
- **D9** — Commit order T1 (criterion 1 test+fix), T2 (criterion 2 test+fix), T3 (criteria 3–4 tests); the U3 product edit (builder + consumers) is the only implementation-phase code commit. For criteria 1–2 the changed test file is the product (defect lived in the test), so test commit and fix are one commit; each carries `Test-Change:` trailers for every test-file path it touches.

## Read-first paths

- `docs/reference-index.md` — area map.
- Leaf brief/design: `issues/open/portable-framework-tests/test-path-fixes/{brief,design}.md`.
- `.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts` — `describe 'one link-plan schema'`, consts `WORKTREE`/`SKILLS`.
- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` — `runGate`, `makeProject`, the real-run test; `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` (reader of `lighthouse=` line, unchanged).
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` — `createFixture`, `createShutdownFixture`, `_helpers/wrangler-shim.mjs`; `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — `writeWranglerWrapper`, `pathWithoutWrangler`, `plantDecoy`; `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` (`Bun.spawn` with `cmd:[wranglerBin,...]`, `env.PATH = process.env.PATH` — the wrapper is a real subprocess).
- `learnings/LESSONS.md` applied: hidden-dir tests need `./` prefix; worktrees need `bun install` before compiled checks; fixture shims need chmod 0755 (already present); test files under `bun test` share a process (existing `afterEach` restores `process.env`).

## Interfaces

- `wranglerShimInvocation(shimPath: string): { sh: string; cmd: string }` — exported from `test/_helpers/site-fixture.ts`.
- `RETIRED_LINK_PLAN_GREP_ARGV`, `RETIRED_LINK_PLAN_NEEDLE` — describe-scope consts in `artifact-contracts.test.ts`.
- `plantDecoy(root: string, name: string): Promise<string>` — deploy-core.test.ts private; marker at `decoy-<name>-was-called`.

## Checklist (waves)

All three units have disjoint owned paths and no shared test resource → wave 1, three units.

- **U1** owns `artifact-contracts.test.ts`. Test commit T1 `eabfed97f5` landed. Remaining: nothing (fix is the file itself).
- **U2** owns `lighthouse-floor.test.ts`. Test commit T2 `2008b6dc08` landed. Remaining: nothing.
- **U3** owns `test/_helpers/site-fixture.ts` + `deploy-core.test.ts`. Test commit T3 `4f0521735` landed. Implementation pass still owed: add `wranglerShimInvocation`, re-point all six wrapper writes to it (D7). Commit carries `Test-Change:` trailers for both test-matched paths. **Shared resource for U3's implementation phase:** none beyond the leaf worktree.

## Verification per criterion

| # | Observation (boundary, before → after, failure caught) | Command | Size / rerun trigger |
|---|---|---|---|
| 1 | `git grep` on the real tree: 43 hits before (all `issues/`), 0 after; missing exclusion → live `issues/` reference silently accepted | `bun run test:satellite-network-plan` run in a checkout with `issues/` materialized — the spaced clone (`git clone --shared <worktree> /tmp/<dir with space>` + `bun install` inside); **done at plan: 276 pass / 0 fail** in clone at T1 (`/tmp/akrogon leaf-spaced`) | ~2 min incl. install; rerun when argv, sparse rules, or `issues/` tracking changes |
| 1 (exclusion) | Scratch repo: needle under `issues/` ignored, outside caught | `bun test ./.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts -t 'still catches'` | seconds |
| 2 | Gate child prints `lighthouse=`; `\S+` capture at a spaced path truncated to `/tmp/akrogon` (red) → `.+` capture is the whole printed path, exists on disk (green) | spaced: `cd <clone> && bun test ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts -t 'real run: a passing page'`; unspaced same in worktree | ~10 s run + ~1 min clone/install setup; rerun when parser or gate output changes |
| 3 | Wrapper subprocess: bare `bun` hits prepended decoy → `WRANGLER_VERSION_MISMATCH` exit 42 at `--version` (red); quoted execPath → `--version`, `deploy` logged, both decoy markers absent (green) | `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t 'wrangler runs the project-local binary'` | seconds |
| 4 | Generated wrapper text: bare `bun "<shim>"` before → `"<execPath>" "<shim>"` tail + prefixes after | `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t 'every generated wrapper'` | seconds |

Slow-run restart boundary: the spaced clone at `/tmp/akrogon leaf-spaced` (objects shared, ~zero cost) persists until `/tmp` is cleaned; recreate with `git clone --shared <worktree> <spaced path>` + `bun install --frozen-lockfile --backend=copyfile`.

## Red evidence recorded

- C1 scratch test, exclusion removed → red: `issues/history/note.md` reported. Log `check plan-c1-red: 1` → `implementation/check-plan-c1-red-1794607631799-2382341.log`. Green after restore: `check plan-c1-green: 0`.
- C2 unfixed test at spaced path → red: capture `/tmp/akrogon` (truncated). Log `implementation/plan-c2-red-spaced.log` (clone is not a registered checkout; `akrogon run-check` refuses, output tee'd to the leaf folder). Green after T2: `implementation/plan-c2-green-spaced.log`; unspaced green `check plan-c2-green-unspaced: 0`.
- C3 decoy-bun test on unfixed wrappers → red: `DeployHalt WRANGLER_VERSION_MISMATCH: wrangler --version exited 42`. Log `check plan-c3-red: 1`.
- C4 wrapper-forms test on unfixed wrappers → red: expected `"/usr/bin/bun" "<shim>" "$@"`, got `bun "<shim>" "$@"`. Log `check plan-c4-red: 1`.

## Condition checks against decisions

- C1 "passes when the needle is only under `issues/`": D1's argv could carry a misspelled exclusion (`:!issuedocs` reports the planted `issues/` file → D2 red) or a pathspec swallowed as pattern (`'--'` missing → `docs/` + `issues/` both reported → D2 red on `notContain`). D2's case is the violation check; its red is `plan-c1-red`.
- C1 "still fails outside `issues/`": exclusion too broad (e.g. `':'`) → D2 red on `toContain('docs/notes.md')`.
- C2 "no trailing carriage return": the `m`-flag `.+` already stops before `\r`; the explicit `not.toMatch(/\r$/)` + trim is the check. On this host the gate never emits `\r`, so no reachable violation — recorded as the traced reason; the `existsSync` assertion is what the spaced path actually exercises.
- C3 "runs the project-local stub (`--version`, `deploy`)": calls-log assertions. "Calls neither decoy": two marker assertions plus the `split[0]` prepend guard (D6) — a non-first decoy would be shadowed by `/usr/bin/bun` and the marker check could not catch it. The reachable violation is the current `bun "<shim>"` → `plan-c3-red`.
- C4 "invokes the running bun quoted, from one builder, prefixes kept": D8's tail/prefix/bare-bun assertions cover a regressed consumer, a dropped tail, and dropped prefixes; the `bun\s+["'`]\$\{` source scan + `wranglerShimInvocation(` containment covers re-baked invocations and bypassed builders. Red: `plan-c4-red`.

## Docs

No agent or human doc is affected: all edits are inside test files, no shipped script output, SKILL.md, guide, or README claim changes.

## Notes for implement / review

- `akrogon run-check` refuses outside registered checkouts — clone-side runs are logged to `implementation/plan-c*-spaced.log`.
- The implement-phase commit for U3 must keep `Test-Change:` trailers for `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` and `test/_helpers/site-fixture.ts` (both match the test path rule).
- `wranglerShimInvocation` must quote both `process.execPath` and the shim path in both tails; cmd keeps `%*` unquoted-quoted as designed.
