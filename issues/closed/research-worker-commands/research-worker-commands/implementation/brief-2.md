# Sub-brief 2: script hardening + cutover (U2)

Worktree: /home/ivan/.akrogon/worktrees/framework/research-worker-commands-u2
Commit at creation: 358b5e0cedab4ccf29f36332bbb1bd6788fd4eb4

## 1. Goal

Implement design binding decision 3 and its cut-over: the five `arch-discover-providers` scripts refuse path arguments outside the project and spec roots for every caller, refuse a non-one-segment `site_id`, and refuse non-http(s) capture/probe URLs; every test and driver that passes out-of-root paths is re-staged inside a root in the same leaf. Plan decisions D6, D7.

## 2. Numbered acceptance criteria

1. `.claude/skills/arch-discover-providers/test/path-scope.test.ts` (present in your worktree, unchangeable by you) goes green: 7/7. It is the binding proof. Currently 5 of 7 fail red on the pre-change scripts.
2. `bun test --isolate ./.claude/skills/arch-discover-providers/test/` (the whole directory) is green after your changes — every file including the ones you re-stage.
3. `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/` is green (the in-process importers `three-theme-network.test.ts` and `topic-ownership-fixtures.test.ts` live there, plus `run-fixture-network.ts` consumers).
4. The driver verification: `.claude/workflow/scripts/run-satellite-live-replay.ts` (`buildResearchOutputs`, `buildOwnershipWhenAbsent`) and `run-satellite-cadence-capture.ts` stage their framework fixture files under `consumer.root/.temp/` before calling the scripts (design decision 3, verbatim — this is a required edit, not verify-only). Verify by reading the paths they pass: any framework-repo file path handed to a script is first copied under the consumer root. Edit exactly the minimum needed.
5. In `provider-paths-cwd.test.ts` the three pass-through tests flip to refusals (design decision 3, verbatim: "the three pass-through tests flip to refusals"). This is a planned test migration, not test authoring — see §5 for the exact allowed edits.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/path-args.ts` — `resolveRepoPathArg`, today refuses only leading-`..` with `HALT: INPUT_PATH_REFUSED`.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (the `site_id` copy loop), `build-providers.ts`, `dilutor-fit.ts`, `probe-source.ts` (the `--url` handling), `topic-facts.ts` (`runCapture`, capture path).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `repoRoot()`, `rootSpecDir()`, `TEST_SPEC_ROOT_ENV`, `normalizeRepoRelative`.
- `.claude/skills/arch-discover-providers/test/path-scope.test.ts` (the proof), `provider-paths-cwd.test.ts` (the three flip tests at lines ~103, ~128, ~156), `provider-paths.test.ts` (the cwd-independence proofs that must stay green), `createTempProjectRoot` in `.claude/hooks/tests/harness/temp-project-root.ts` (the re-staging specimen).
- The six tmpdir test files: `build-pools.test.ts`, `build-providers.test.ts`, `dilutor-fit.test.ts`, `topic-facts.test.ts`, `topic-facts-snapshot.test.ts`, `provider-exclusion.test.ts` — plus grep the whole test dir for `mkdtempSync` yourself and re-stage every file whose script inputs escape a project root (the design says seven; your enumeration is the binding count; note it in the report).
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, `three-theme-network.test.ts`, `topic-ownership-fixtures.test.ts` — in-process importers (`CLAUDE_PROJECT_DIR` is set to the run root inside `runOnce`; verify their inputs stay inside their roots; edit only where an input escapes).
- `.claude/workflow/scripts/run-satellite-live-replay.ts` (lines ~140 RESEARCH_SCRIPTS, ~1423 `buildResearchOutputs`, ~1443 `buildOwnershipWhenAbsent`, ~1457 dilutor import), `.claude/workflow/scripts/run-satellite-cadence-capture.ts` (~85, ~329).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files you own:

- `.claude/skills/arch-discover-providers/scripts/path-args.ts` — `resolveRepoPathArg` gains the scope refusal: after canonicalization (realpath-of-nearest-existing-ancestor semantics as needed; the existing helpers in repo-paths are the reference) the value must sit inside `repoRoot()` or `rootSpecDir()`; refusal prints `INPUT_PATH_REFUSED` naming the path on stderr, exit non-zero. Applies to every path argument of all five scripts — check each script for path arguments NOT routed through `resolveRepoPathArg` today (flags like `--out`, `--judgments`, `--output-dir`) and route them through it; the design sentence is "every path taken from an argument goes through path-args.ts resolveRepoPathArg". The `scratchGate` copy target in tmpdir inside build-pools is not a read and is not routed (design decision 3, verbatim).
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — refuse a network-config `site_id` that is not one path segment, where the config is parsed, naming the value.
- `.claude/skills/arch-discover-providers/scripts/probe-source.ts` and `topic-facts.ts` — refuse a `--url`/capture URL whose scheme is not http or https in any case (`^[A-Za-z][A-Za-z0-9+.-]*:` equal to `http`/`https` case-insensitively), printing `INPUT_URL_REFUSED` naming the URL on stderr, exit non-zero.
- `.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts` — flip exactly the three pass-through tests (lines ~103, ~128, ~156) to refusal expectations: same inputs now exit non-zero naming the path. Nothing else in the file changes; the cwd-independence tests must stay green.
- The tmpdir test files — re-stage fixtures inside temp project roots after the `createTempProjectRoot`/`provider-paths-cwd` pattern (`CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT` env for spawned children). This is the planned cutover migration. Minimum-edit rule: move the fixture root under a project root the scripts honor; do not rewrite assertions.
- `.claude/workflow/scripts/run-satellite-live-replay.ts`, `run-satellite-cadence-capture.ts` — stage framework fixture inputs under `consumer.root/.temp/` before the script calls.
- `.claude/workspaces/seo/satellite-network/test/*` — verify-first; edit only if an input escapes the run root.

Owned paths: exactly the list above plus any test file your enumeration adds. Chunks that must land first: none (wave 1). Shared test resource: none — parallel units touch nothing here. You never touch `.claude/hooks/` except reading the harness helper.

Commit trailer rule: every existing test file your commit changes (the flipped cwd tests and the re-staged files) needs one `Test-Change: <exact path> <source and reason>` trailer line per file in the final trailer block of the commit message, citing the design's cut-over decision (binding decision 3: "callers that pass outside paths change in the same leaf" / "the three pass-through tests flip to refusals"). New files need no trailer. `path-scope.test.ts` is not yours — do not touch it.

## 5. Do-not, reasons and exceptions

- You write no NEW tests and fix no test expectations beyond exactly what §4 names: the three pass-through flips in `provider-paths-cwd.test.ts` and the tmpdir re-staging moves. Both are planned test migrations the design orders verbatim; that design line is your Test-Change citation source. Anything beyond that is a mismatch returned to A. Reason: tests are locked after planning; exception: the two named migrations.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
- Never run any `git stash` subcommand — worktrees share one stash. To set work aside, commit it as WIP and before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- The positive controls matter: `path-scope.test.ts`'s passing tests assert in-root inputs do NOT produce `INPUT_PATH_REFUSED` — an implementation that refuses everything fails them. Refusal is scope-only.
- Symlink canonicalization: resolve through the nearest existing ancestor so a symlink inside the repo pointing outside is caught, mirroring `canonicalTail` in `.claude/hooks/pretool/pretool-read.ts` if a helper does not already exist in repo-paths — check repo-paths first and reuse.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line.
- No process stopping by command-line pattern; use `akrogon stop-run <run-id>`.
- These exclusions exist because: tests are the leaf's contract, worktrees share state, and no human answers your commands. The only exceptions are the ones named beside each rule.

## 6. Ordered steps

Advisory size: about 12 files and under 60 turns.

1. Implement `path-args.ts` scope refusal; run `path-scope.test.ts` — expect the path-refusal tests to flip green and the controls to stay green.
2. Implement `site_id` segment refusal and the URL scheme refusals; rerun `path-scope.test.ts` — expect 7/7.
3. Enumerate every path argument of the five scripts (`rg -n 'resolveRepoPathArg|argv|--'`) and route any un-routed one through `resolveRepoPathArg`. Re-run step 1's test.
4. Flip the three pass-through tests in `provider-paths-cwd.test.ts`; run it green.
5. Re-stage the tmpdir test files; run the full `arch-discover-providers/test/` directory green.
6. Edit the two workflow drivers to stage inputs under `consumer.root/.temp/`; verify the satellite-network test directory green.
7. Grep for any remaining caller passing out-of-root paths: `rg -n 'scripts/(build-pools|build-providers|dilutor-fit|probe-source|topic-facts)' --type ts` across `.claude` and confirm census completeness; note additions in the report.
8. Commit exactly your owned files as ONE commit with the `Test-Change:` trailers §4 requires.

## 7. Commands

Run inside your worktree, each kept through run-check:

- `akrogon run-check --name u2-path-scope -- bun test --isolate ./.claude/skills/arch-discover-providers/test/path-scope.test.ts`
- `akrogon run-check --name u2-provider-paths-cwd -- bun test --isolate ./.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts`
- `akrogon run-check --name u2-provider-discovery -- bun test --isolate ./.claude/skills/arch-discover-providers/test/`
- `akrogon run-check --name u2-satellite-network -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/` (timeout: this suite can take minutes; set the tool timeout to 20 minutes and wait on exit)

Before the first test run in your worktree, install dependencies: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` — if `git rev-parse` fails, run the flock path relative to the leaf worktree `/home/ivan/.akrogon/worktrees/framework/research-worker-commands` instead.

## 8. Done-when, evidence and report

Acceptance: `path-scope.test.ts` 7/7; the full provider-discovery directory green; the satellite-network test directory green; the three flips and the driver staging landed; one commit with the required trailers.

Report back with the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing the check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Include in the report: your enumeration count of tmpdir test files re-staged vs the design's "seven", and every additional caller the census grep found beyond the ones §3 names.
