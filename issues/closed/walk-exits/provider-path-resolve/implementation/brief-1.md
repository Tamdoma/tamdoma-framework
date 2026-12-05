# Sub-brief 1: provider-path-resolve U1 — parse-time path resolution, refusal and the `--check` reorder

Worktree: `/home/ivan/.akrogon/worktrees/framework/provider-path-resolve-u1` (detached at `c04295a93a`, the leaf's committed HEAD).

## 1. Goal

Implement plan.md decisions D1, D2, D3, D4 and D6 for the leaf provider-path-resolve: the four scripts of `arch-discover-providers` resolve every path argument once at parse through one shared resolver, a relative input with a leading `..` segment is refused exit 1 with a `HALT: INPUT_PATH_REFUSED` line naming the argument, and `build-providers.ts --check` reads and validates `--network-config` before its observations verdict. The planned tests already sit on the branch (commit `c04295a93a`) and define the contract; they are red for your scope right now.

## 2. Numbered acceptance criteria

1. Every planned test in `provider-paths.test.ts` and `provider-paths-cwd.test.ts` except the two `criterion 5` tests passes in your worktree. The two criterion-5 tests stay red in your worktree — a parallel unit owns the doc rewrite; a red criterion-5 test in your tree is expected and is not yours to fix.
2. `bun x tsc --noEmit -p tsconfig.skills.json` exits 0.
3. `bun x biome lint --diagnostic-level=error` on the files you touch exits 0.
4. `bun .claude/hooks/scripts/scan-skill-shape.ts` exits 0 if it covers these files; skip if it errors for unrelated reasons and report that.

## 3. Read-first list

- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField` (:148-166), `resolveRepoPathWithOps` (:129-146), `normalizePath` (:102-106), `REPO_ROOT_MARKERS`. You compose these; you never edit this file.
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` — `parseArgs` (:650-691 incl. the `defaultRankingPath` join at :595 in older numbering; find it by grep), `runCheck`, `main` parse catch, `HaltError`.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `parseArgs` (:1244-1281), `main` parse catch (:1531-1536).
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — `parseArgs` (:60-98), `main` (:232-268).
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` — `parseArgs` (:150-192), `main` (:613-675), `readRecording` (:512-525).
- `.claude/skills/arch-discover-providers/test/provider-paths.test.ts` and `provider-paths-cwd.test.ts` — the contract. Read them fully first.
- `ponytail.md` in the implement-issue skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

New file `.claude/skills/arch-discover-providers/scripts/path-args.ts` exporting exactly:

```ts
resolveRepoPathArg(flag: string, value: string): string
```

Semantics (the tests pin the observable half):

- Normalize with `normalizePath` semantics mirroring `repo-paths`.
- Classify the input as absolute when it starts with `/` or `//` or matches `^[A-Za-z]:/` (mirroring `resolveRepoPathWithOps`'s own classification). Absolute inputs are never refused and never otherwise touched beyond what `resolveRepoPathField` does.
- For a relative input, strip no-op leading `./` segments, then refuse when the first remaining segment is `..`: throw `new Error('HALT: INPUT_PATH_REFUSED: ' + flag + ': a relative path with a leading .. segment is refused: ' + value)` where `value` is the original argument string.
- Everything else returns `resolveRepoPathField(value)`.
- `resolveRepoPathField` itself is never edited.

In each of the four scripts, `parseArgs` validates exactly as today and then, as its last step, resolves every present path flag through `resolveRepoPathArg`. Path flags per script: build-providers — `--network-config`, `--observations`, `--output-dir`, `--operator-ranking`; build-pools — `--network-config`, `--observations`, `--output-dir`, `--ownership`, `--about-titles`; dilutor-fit — `--network-config`, `--output-dir`, `--out`, `--judgments`; topic-facts — `--network-config`, `--output-dir`, `--out`, `--judgments`. `topic-facts --recording` is inline JSON and is never resolved; `--pages`, `--now`, `--url`, `--publisher`, `--min-providers` are never resolved. In `build-providers.ts` the `defaultRankingPath` join and its `existsSync` probe must run after resolution so they use the resolved `--output-dir` value.

In each script's `main` parse catch, add a branch before the usage/exit-2 output: when the caught error's message starts with `HALT: `, write the error message to stderr and return 1 with no usage line. Runtime halt handling is unchanged.

In `build-providers.ts` `runCheck`, move the `--network-config` read plus `validateConfig` (and the `readExclusionList` call) above the observations existence verdict, so an unreadable or unparseable config exits 1 with `HALT:` before any `MISSING` print. Everything after the verdict stays in its current order. A missing `--output-dir` must remain unrefused (criterion 2 test pins exit 3 there).

Paths this unit owns: the five script files above (four existing plus new `path-args.ts`). Depends on: nothing. No shared test resource. Created at leaf commit `c04295a93a`.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file, fixture or doc page: tests are locked after planning and docs belong to the parallel unit; a planned test that is wrong or red when your code is correct is a mismatch returned to me, never a test fix. Exception: none.
- Do not edit `_shared/libraries/repo-paths/index.ts` or any other caller of it; the design excludes it. Exception: none.
- Do not change any exit-code contract other than the parse-catch HALT routing above: exit 2 stays for usage errors, `HaltError` runtime handling stays. Exception: none.
- Do not change `probe-source.ts`; it takes no path flags. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from me authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behaviour on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft c04295a93a` and make the unit's single returned commit once, so my cherry-pick of that one commit carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn. Re-express a harness denial of a command inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to me with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. The reason is that no human answers a seat's command, and you read only this brief; there is no exception.

These exclusions exist because tests are locked, the design locks the shared library, the exit contract is part of the brief criteria, and unattended operation is the only mode a worker has; the only exceptions are the ones stated.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree (dependencies, needed because the scripts import `ajv` through repo packages).
2. Read the two test files end to end, then the four scripts' parse and main blocks.
3. Write `scripts/path-args.ts` (criterion 4 tests are its acceptance contract).
4. Edit the four scripts: resolution at end of parse, parse-catch HALT branch, the runCheck reorder in build-providers, the defaultRankingPath ordering.
5. Run the commands in section 7; iterate until green except the two criterion-5 tests.
6. Commit once on the detached HEAD with a message naming the unit; run `git reset --soft` only if you accumulated WIP commits, then one final commit. Return the commit id.

Advisory size: about 5 files, under 40 turns.

## 7. Commands

Targeted tests (yours to run and keep output through run-check):

```bash
akrogon run-check --name u1-tests -- bun test ./.claude/skills/arch-discover-providers/test/provider-paths.test.ts ./.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts
```

Expected: every test passes except the two `criterion 5` tests, which stay red until the parallel doc unit lands. Any other red is yours to fix. Hygiene: `bun x tsc --noEmit -p tsconfig.skills.json` and `bun x biome lint --diagnostic-level=error .claude/skills/arch-discover-providers/scripts/`.

Never `akrogon verify`, never the full suite; those are mine.

## 8. Done-when, evidence and report

Done when section 2's criteria hold and the commit sits on your detached HEAD. Report back with `hc send t4vt "..."` carrying the four fill-in lines plus your commit id and the cited `check u1-tests: <exit> <path>` line. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` line; at most a short excerpt pasted. Never stop a process by command-line pattern; use `akrogon stop-run <run-id>` for a run you started.

A commit that changes an existing test file needs a `Test-Change:` trailer — you change no test file, so no trailer is expected.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
