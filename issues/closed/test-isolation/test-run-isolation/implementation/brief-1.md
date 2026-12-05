# Sub-brief 1: test preload re-exec and git ceiling (unit U1)

## 1. Goal

Implement plan decisions D1 and D2 in `.claude/hooks/tests/harness/spec-sandbox-preload.ts`: the preload re-runs a plain `bun test` as `bun test --isolate --no-orphans <same args>` and exits with the child's status, and it sets `GIT_CEILING_DIRECTORIES` to the realpath of `os.tmpdir()`. This fixes the order-dependent multi-file `bun test` failures (#997/#974/#988) and the git-negative fixture breakage when TMPDIR sits inside a git worktree (#984).

## 2. Numbered acceptance criteria

1. The re-exec block runs FIRST in the preload, before `mkdtempSync` and before any hook registration. (Otherwise the outer runner leaks a `tamdoma-hooks-spec-*` folder, because `process.exit` under `bun test` runs no `afterAll`.)
2. The block reads `/proc/self/cmdline`, splits on NUL. It acts only when the first argument after the bun binary that does not start with `-` is exactly `test`, and no argument is `--isolate`, `--no-isolate`, `--test-worker`, `--parallel` or starts with `--parallel=`.
3. The action: `spawnSync(process.execPath, ['test', '--isolate', '--no-orphans', ...argsAfterTest], { stdio: 'inherit', env: process.env })` where `argsAfterTest` is everything in cmdline after the first element exactly equal to `test`; then `process.exit(child.status ?? 1)`. Elements before `test` are dropped (plan D10: none can exist meaningfully in a real `bun test` invocation, and `--preload` after `test` is test-legal, so it survives).
4. When `/proc/self/cmdline` cannot be read, the preload runs exactly as today (no re-exec, no crash).
5. After the re-exec block: `process.env.GIT_CEILING_DIRECTORIES = fs.realpathSync(os.tmpdir())` as one overwrite assignment (append is explicitly rejected by the design).
6. A plain multi-file `bun test` child at the repo root over scratch files runs each file in a fresh global in either file order (proof tests exist, see section 7).
7. Killing the outer runner leaves no test runner process alive; a run already carrying `--isolate`/`--no-isolate`/`--parallel`/`--test-worker` starts one runner only; a plain `bun --preload` run is never re-run.

The planned proof tests already exist in the branch (`.claude/hooks/tests/test-run-isolation.test.ts`, `-git-ceiling.test.ts`). You write and edit no test: if a planned test is wrong or stays red once your code is correct, return a mismatch with evidence instead.

## 3. Read-first list

- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` — the file you edit (the only one).
- `.claude/hooks/tests/test-run-isolation.test.ts` — the proof tests your code must turn green; read them to know exactly what is observed (process scans, output assertions).
- `.claude/hooks/tests/harness/test-run-isolation-helpers.ts` — the child-spawn helpers.
- `bunfig.toml` — how the preload is wired.
- `<skill folder>/ponytail.md` — lazy senior rules.

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/hooks/tests/harness/spec-sandbox-preload.ts`. No other file may be edited.

Facts you can rely on (probed on this host, bun 1.4.5):
- Re-exec via spawnSync+exit works: green exit 0, failing file exit 1, `-t` reaches the rerun.
- SIGKILLing the outer process leaves no survivors when the re-run carries `--no-orphans` (bun becomes a subreaper).
- Worker cmdlines carry `--test-worker` — the skip list prevents recursion.
- `bun --preload <p> script.ts test` has the preload PATH as first non-flag argument — the exact-`test` rule is sufficient, no flag-value parsing needed.

The preload currently: sets `process.env.TAMDOMA_TEST_RUN ??= 'bun-test'`, creates `specRoot` via `fs.mkdtempSync`, registers `afterAll`/`beforeEach`/`afterEach` in a try with a `process.on('exit')` fallback, calls `setTestSpecRoot`, writes `orchestrator/git-config.yaml`. Your additions: the re-exec block at the very top (after imports), then the GIT_CEILING assignment before the rest continues unchanged. `fs` and `os` are already imported; `spawnSync` needs importing from `node:child_process`.

Commit the worker worktree at: 569416dd1192022f1297e73543e94965e70cc657 (creation commit). No chunks must land first — you are in wave 1.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file, helper or fixture — the proofs are the contract; a red or wrong one is a mismatch returned with evidence, never a test fix.
- Do NOT change the existing sandbox/spec-root behavior (beforeEach/afterEach env save-restore, git-config write) — other tests depend on it byte-for-byte. Exception: none.
- Do NOT append to GIT_CEILING_DIRECTORIES — overwrite; the design rejected append because nothing sets it.
- Do NOT use `process.argv` — under a preload it does not hold the raw runner args; `/proc/self/cmdline` is the design's chosen source. Exception: none.
- Do NOT run `git stash` in any form — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 569416dd1192022f1297e73543e94965e70cc657` and make the unit's returned commit once, so A's cherry-pick carries all the work in one commit.
- You run commands unattended: no command that waits on a human; no poll or sleep loops — a slow command runs once in the foreground with the tool timeout above its expected run time, and you wait on its exit inside your turn. Re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tools), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Never name an env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. Reason: no human answers a seat's command, and you read only this brief; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep ... | xargs kill`): the pattern matches A's, sibling workers' and other leaves' runs. A run is stopped with `akrogon stop-run <run-id>`; report one you cannot stop as stuck.

Restated: scope or interface changes come back as a mismatch with evidence; the only exception is a revised brief from A. The stash ban and unattended-command rules have no exceptions.

## 6. Ordered steps

1. Read the preload and the proof file `.claude/hooks/tests/test-run-isolation.test.ts` fully.
2. Edit the preload: imports, re-exec block at top, GIT_CEILING line after it. Keep the diff minimal — this file is ~35 lines today; expect +25 lines or fewer.
3. Typecheck: `bun run hooks:typecheck` must stay clean.
4. Run the targeted proof subsets from section 7, in order. All must pass. If the kill test or flag tests fail, debug your argv construction — the proofs were probed correct by design.
5. Commit once per section 5's reset rule.

Advisory size: 1 file, under 12 turns.

## 7. Commands

Targeted test commands (run through `akrogon run-check` for kept output; each is bun test over the proof file with a `-t` filter):

```
akrogon run-check --name u1-typecheck -- bun run hooks:typecheck
akrogon run-check --name u1-crit1 -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts -t "fresh global"
akrogon run-check --name u1-crit2 -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts -t "failing file|filter|killing the outer|one runner|test-worker|never re-run"
akrogon run-check --name u1-crit3 -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation-git-ceiling.test.ts
```

Note the nested shape: these commands run `bun test` over the proof file, which itself spawns plain child `bun test` processes — the children exercise your re-exec; the outer invocation carries `--isolate` so it is never re-run itself.

Before these, run `bun install --frozen-lockfile --backend=copyfile` once in your worktree if `node_modules` is absent (the worktree was created detached).

## 8. Done-when, evidence and report

Done when: the preload implements the block exactly as specified, typecheck is clean, and every command in section 7 exits 0. Paste the `check <label>: <exit> <path>` lines. Report also: the final diff of the preload, and anything you changed beyond the spec with why (should be nothing).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
