# A notes: test-isolation (written before reading B or C)

Probes run 2026-12-02 on bun 1.4.5, head 538f99ce31, scratch under the session scratchpad, all background, no window.

## Q1 isolation home

Pick: c. The test preload re-runs a non-isolated `bun test` as `bun test --isolate <same args>` and exits with the child's code. Cost: about 15 lines in the preload, one extra bun start per non-isolated run, and Linux-only (`/proc/self/cmdline`).

Reason: the cause is a missing default, and bun has no config for it. Probes: `bunfig.toml [test] isolate = true`, `parallel = 2` and `parallel = true` are all ignored (a leak test fails under each); the binary holds no isolate env key (`strings` found only `BUN_TEST_DRAIN_EVENT_LOOP`). The only place that runs for every `bun test` at the repo root is the bunfig preload. A doc line does not reach the seats: default slot b is codex (`akrogon config` `slots`), codex reads AGENTS.md, and the repo has no AGENTS.md. Recorded seat commands write `bun test f1 f2 ... f8` straight (akrogon watch-issues fixture codex-exec-excerpt.jsonl). The preload default turns the leak off for every caller with no habit, doc or refusal to maintain.

Rejected: a (depends on reading a doc that codex seats never load); b (a refusal is a new veto; L1 loop; and counting files is impossible before the run because `bun test` positionals are path filters: `bun test b.test` ran two files).

Evidence (better-than-training, probes 2026-12-02):
- `process.argv` and `Bun.argv` in a preload show only the first test file; `process.execArgv` is `[]`; `/proc/self/cmdline` shows the raw args (`["test","./a.test.ts","./b.test.ts"]`).
- Under `--isolate` the preload is evaluated once per file in the same pid; without it, once per run.
- A scratch preload re-exec turned a plain 3-file run that fails today (phase-advance-decisions, checkpoint-skip, declared-output-window in that order: 2 fails, "no-window block message ..." and "main caller is admitted only inside a live window ...") into 189 pass, exit 0. Failing child exit 1 propagates.
- `--parallel=N` implies `--isolate` (`bun test --help`); 87 of 88 package.json test scripts already pass `--isolate`.
- #988 case 1 pair and case 2 set: 0 fails on head, not reproduced. The #974 shape reproduces (above).

Pitfalls: a run started from a subfolder does not read the root bunfig (probe: 0 preload evaluations), so it escapes the default; removed by nothing cheap, so the lesson lines for #974/#988 stay unless the leaf finds that path unreachable. Re-exec recursion; removed by the child carrying `--isolate`. Explicit opt-out `--no-isolate` with `--parallel` must be honored. Timing: isolated runs are slower; the leaf measures one multi-file run before and after (signpost 3a).

## Q2 git ceiling

Pick: b. One line in the test preload: `GIT_CEILING_DIRECTORIES` = realpath of `os.tmpdir()`. Cost: one line, env set for the whole test process.

Reason: two files carry the trap, not one. `held-files.test.ts` renames `.git` twice, as `step-commit.test.ts` does once. Reproduced with `TMPDIR` inside a scratch git repo: step-commit 1 fail (forced git failure), held-files 2 fails (both C1 enumeration cases). With a scratch preload setting the ceiling: 14/14 and 16/16 pass. `git-ops.ts` runs git through `execFileSync` with no `env`, and a probe showed a `process.env` change inside a bun test reaches that child.

Rejected: a (misses held-files); c (changes git's message to "gitfile does not point to a valid repository", so assertions on "not a git repository" change).

Pitfall: a Bun.spawnSync child may not see preload env changes (#978); the git calls in scope use execFileSync, proven.

## Q3 fixture roots

Pick: a. Keep the library's exit handler (it fires under node and Playwright callers), correct its comment, and fix caller paths that create a root outside the `try` that disposes it (`emdash-build-site.test.ts` creates `green` then `red` before its `try`). Cost: a few moved lines.

Rejected: b (adds a runner-detection branch to a library loaded by two runners; `.mjs` cannot import `bun:test` under node).

Pitfall: other bun-test callers may hold the same create-before-try shape; the leaf checks all bun-test callers of `createFixtureRoot`.

## Q4 split

Pick: a. One standalone issue, one leaf. Three small edits (preload, preload line, caller), one lifecycle run. Cost: a red in one outcome holds the others.

## Question the fork does not ask

Should the leaf retire the four lesson lines? Only #984's (`2026-09-30-git-fixture-temp-parent`) looks completely stopped by Q2b for fixtures under the temp folder. The others keep reachable paths (subfolder runs; future exit-handler callers).
