# Plan: step-commit-quiet-git

Base: `59bf4679c472697d1e05a002a1b78339f195adf0`. Installed git: 2.56.1. Route: serial-solo (one unit, one wave). A implements it.

## Read first

- `.claude/hooks/tests/step-commit.test.ts:80-88` (fixture `git init`, user config, initial commit) and `:340-361` (forced-failure case with the `.git` rename).
- `docs/reference-index.md` and `.claude/guides/testing.md` (test conventions). Neither mentions git maintenance or temp-repo config.
- `learnings/LESSONS.md:38` and `learnings/history/2026-09-30-git-fixture-temp-parent.md`: the same forced-failure case already broke once when its `.git` went missing for another cause. Context only. This leaf keeps the rename.
- Brief evidence: `issues/closed/underscore-deliverable-names/evidence.tar.zst`, `check-verify-1795100649628-1942607.log`.

## Decisions

- D1. The fixture sets `maintenance.auto false` and `gc.auto 0` in the temp repo with `git config`, right after `user.name` and before the initial commit. Answer to the design's open question: on git 2.56.1 a scratch repo showed each setting alone stops `git commit` from starting `git maintenance run --auto --detach` (0 `child_start` with either, 1 with neither). Both are set because the fork names both and each is one line. The traced run in criterion 1 confirms the result on the real file.
- D2. The settings go before the initial commit. The initial commit also spawns a detached maintenance child (see condition C1).
- D3. The forced-failure case keeps its rename. No retry, no second repo, no change to `.claude/hooks/infrastructure/step-commit.ts` (design locks).
- D4. No new test file and no assertion on config keys (design B D6). Criterion 1 is proven by the traced run the brief names. Criterion 2 by the existing file run.
- D5. Trace filter: `child_start` events whose argv holds `"maintenance"`, `"gc"` or `"repack"`. The proof command also prints every `def_repo` worktree in the trace, so the reader sees all git processes ran in the `step-commit-test-*` temp repo.

## Brief vs design

No conflict.

## Units

- U1 (wave 1). Owns `.claude/hooks/tests/step-commit.test.ts`. Add the two `git config` calls from D1 at the D2 position. Shared test resource: none (own mkdtemp repo). Depends on: none.

Docs: no agent or human doc is affected.

## Proof commands

`TRACE` below is this exact shell body, run through `akrogon run-check --name <label> -- sh -c "$TRACE"` from the worktree root:

```sh
T=$(mktemp); GIT_TRACE2_EVENT=$T bun test --isolate ./.claude/hooks/tests/step-commit.test.ts >/dev/null 2>&1; s=$?; grep "\"event\":\"child_start\"" "$T" | grep -E "\"(maintenance|gc|repack)\"" | cut -c1-400; n=$(grep "\"event\":\"child_start\"" "$T" | grep -cE "\"(maintenance|gc|repack)\""); echo "repos: $(grep -o "\"event\":\"def_repo\"[^}]*" "$T" | grep -o "\"worktree\":\"[^\"]*\"" | sed "s/step-commit-test-[^\"]*/step-commit-test-*/" | sort | uniq -c | tr "\n" " ")"; echo "detached maintenance/gc/repack children: $n; test exit: $s"; rm -f "$T"; [ "$n" -eq 0 ] && [ "$s" -eq 0 ]
```

Exit 0 means no detached child and the file passed.

## Criterion 1: no detached maintenance, gc or repack child at head, at least one at base

- Boundary: real git 2.56.1 processes started by the test file, seen through git's own trace2 event stream.
- Before: base fixture commits each start `git maintenance run --auto --no-quiet --detach`. After: none.
- Product failure caught: a background git child writing into the gitdir while the forced-failure case has `.git` renamed (`ENOTEMPTY` on restore, then four `not a git repository` cases).
- Command: `akrogon run-check --name trace-head -- sh -c "$TRACE"` at head, expecting exit 0 and `children: 0`. Base record: `trace-base` below.
- Size: seconds (about 2 s per run). Rerun trigger: any change to the fixture setup in `step-commit.test.ts`, to git config written by step-commit, or a git version change.
- Base evidence at planning: `check trace-base: 1 .../implementation/check-trace-base-1795113955277-1320124.log`, `detached maintenance/gc/repack children: 9; test exit: 0`. First quoted line: `{"event":"child_start",...,"argv":["git","maintenance","run","--auto","--no-quiet","--detach"]}`. An earlier `trace-base` run (`check-trace-base-1795113942500-1318124.log`, test exit 1, 0 children) ran before `bun install` in this worktree and failed on `Cannot find package 'js-yaml'`. It is a setup miss, not evidence.
- Trial of D1+D2 at planning (edit discarded): `check trace-trial-fix: 0 .../implementation/check-trace-trial-fix-1795113975072-1324954.log`, `repos: 78 ... step-commit-test-*`, `children: 0; test exit: 0`.

Conditions checked:

- C1. Nothing may start a detached child at any fixture commit, including the initial one. Decision D2. Reachable break: config written after the initial commit. Case: the same `TRACE` command. Red at planning with a temporary edit that moved the two config lines after `git commit -m initial`: `check trace-break-config-after-initial: 1 .../implementation/check-trace-break-config-after-initial-1795113973032-1324169.log`, `children: 1; test exit: 0`. Edit discarded.
- C2. Every later commit in the run must stay quiet, including those made by `stepCommit` and the batch-lane child. Decision D1 writes repo-local config, which every git process in that repo reads. Traced reason it cannot break: the file runs one `git init` (`:81`) and every git call uses `cwd: tmpDir` or `repoRoot()` resolving to tmpDir. The `repos:` line shows all 78-79 git processes in the temp repo. Case: the same `TRACE` run counts children over the whole file, so a commit path that bypassed the config would show up. Base red above (9 children).
- C3. The forced-failure case must still rename `.git`. D3 leaves `:344` and `:353` untouched. Observed by criterion 2 (that case asserts the `not a git repository` failure line).

## Criterion 2: the five named cases and every other case pass at head

- Boundary: the test file run under the repo's bun test runner.
- Command: `akrogon run-check --name step-commit-file -- bun test --isolate ./.claude/hooks/tests/step-commit.test.ts`, expecting exit 0 with 0 fail.
- Product failure caught: the config change breaking the fixture or any case, including the forced-failure assertions.
- Size: seconds. Rerun trigger: any change to `step-commit.test.ts` or `.claude/hooks/infrastructure/step-commit.ts`.
- Red at planning: not applicable. The cases pass at base when no background child races the rename, and the race is not reproducible on demand. Criterion 1 is the reproduced cause (design proof rule 5a: failing code path removed, results unchanged). Base and trial runs above both ended with `test exit: 0`.

## Limits

- The race itself is not reproduced by forcing a repack inside the rename window. The trace shows its precondition (the detached writer) present at base and gone at head.
- Production commits in client repos keep normal git maintenance (design: out of scope).

## Test commit

No new test or case is written: criterion 1's proof is the traced run, criterion 2's is the existing file. Nothing is committed at planning.
