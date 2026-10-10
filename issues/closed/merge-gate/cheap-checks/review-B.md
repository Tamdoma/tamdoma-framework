# Review B: cheap-checks

Date: 2026-10-10. Slot B, initial blind check.review. Debate is off, so positions-B.md and rebuttal-B.md do not exist. No peer review read.

Base: `5cb74c3c6002f12a5d463e5728dd5763cd828188`.
Reviewed head: `718f68beab50406a082b780766bcceaff634de33`.
Current verdict: `ready`. F1 is resolved by the completed green selftest under the changed ancestor dependency condition, recorded in the latest resumed review below. Earlier failures are retained as historical evidence.

## Scope and evidence

Reviewed all seven changed files against brief criteria 1–6, plan D1–D6 and implementation notes, locked design and report. Package scripts implement cheap first, cheap+selftest fast composition, scoped lint and removal of the duplicate schema gate from rest-a. Bun assert binds its checkout through import.meta.dir. Schema gate uses the explicit flag before the environment, rejects missing base, and compares index/worktree changes against the supplied base's merge base.

Opened docs/reference-index.md, .claude/hooks/AREA.md, .claude/skills/AREA.md and admin-factory-update/SKILL.md, and traced the gate's callers and evidence consumers. No documented behavior changed. No AREA.md is in the diff. No lesson removal is in the diff.

Implementation evidence inspected: /tmp/cc-cheap-clean.log records 26.319 s; planted type output names TS2322 and zz-plant-type.ts; planted schema output names SchemaVersionBumpRequired and agent.schema.yaml; planted lint output records a nonzero cheap result. The report records the nested-config lint proof, missing-base proof and selftest timing. Its claim that all checks are green contradicts its own selftest result and is not accepted as check success.

Independent focused verification after the configured installation:

- `node_modules/.bin/bun .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts`: 13 scenarios pass, including committed, indexed, worktree, untracked, missing base, flag precedence and resolved baseline fields.
- `node_modules/.bin/bun test ./.claude/hooks/tests/verify-bun-pin.test.ts ./.claude/hooks/tests/verify-aliases.test.ts`: 18 pass, 0 fail.
- Full configured selftest: leaf and detached base both completed and returned exit 1, detailed below. No merge_checks run.

## F1: Required selftest is red on base

Source: the configured `selftest` check, executing the real optimizer CLI from C8 in `.claude/hooks/tests/video-intake-optimizer.test.ts:626`. It hides the checkout's ffmpeg-static directory at lines 630–632, then invokes the optimizer and expects a nonzero exit at line 635. The optimizer's unchanged `createRequire(import.meta.url)` / `binaryPath` in `.claude/skills/_shared/scripts/video-intake-optimizer.ts:173–185` can resolve the dependency from an ancestor checkout. With that ancestor package available, the CLI exits 0 and C8 fails.

Consequence today: the full required hooks:selftest check fails for this nested worktree. This blocks verification under the skill's failed-check rule. The test's expectation agrees with the optimizer's documented project-local dependency contract, so this is not an obsolete expectation to delete. `git diff <base>...HEAD --` both the test and optimizer is empty, and none of the seven changed files changes their dependency resolution. This pre-existing failure explains the leaf failure and invokes the base-red stop rule.

Same exact command, arguments and full-folder scope in both checkout roots:

```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'
```

Each run captured its command exit status before printf/tail. Neither run was killed, timed out or interrupted. Both package runners used the installed revision 620b50f6a. No shortened test scope or external timeout was used.

Leaf cwd: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cheap-checks`.
Leaf log: `/tmp/akrogon-1000/cheap-checks-8809b3689156/cheap-checks-B-leaf-selftest.7eOPHp.log`.
Leaf terminal result, exit 1:

```text
1 tests failed:
(fail) video intake CLI and binary resolution > C8: missing ffmpeg-static/ffprobe-static fails the run naming the dependency; no PATH spawn happens [70.51ms]
 3496 pass
 1 fail
 22944 expect() calls
Ran 3497 tests across 233 files. [181.24s]
error: script "hooks:selftest" exited with code 1
```

Detached base cwd: `/tmp/akrogon-1000/cheap-checks-8809b3689156/tmp.9rJbQNjoRG/tmp.ZGdSFj6IJc`, allocated by `mktemp -d` and `git worktree add --detach` at the base SHA above. To preserve the leaf's material dependency-resolution condition while keeping the base under TMPDIR, its temporary parent contained a `node_modules` symlink to `/home/ivan/Work/infra/tamdoma/framework/node_modules`. Its own dependencies were installed with the configured frozen-lockfile/flock setup. This reproduces the same ancestor package visibility rather than relying on an unrelated isolated /tmp checkout.

Base log: `/tmp/akrogon-1000/cheap-checks-8809b3689156/cheap-checks-B-base-selftest.MH4wOc.log`.
Base terminal result, exit 1:

```text
1 tests failed:
(fail) video intake CLI and binary resolution > C8: missing ffmpeg-static/ffprobe-static fails the run naming the dependency; no PATH spawn happens [77.39ms]
 3490 pass
 1 fail
 22935 expect() calls
Ran 3491 tests across 232 files. [177.38s]
error: script "hooks:selftest" exited with code 1
```

Both traces show `expect(proc.status).not.toBe(0)` at video-intake-optimizer.test.ts:635:33, `Expected: not 0`. The six additional passing leaf tests explain the differing counts.

Cleanup completed before disposition: detached base removed with `git worktree remove --force`; parent symlink and directory removed. Leaf selftest deleted the tracked test-bsf-scripts-batch/SKILL.md fixture, which was restored to the reviewed HEAD after the run. Final leaf worktree is clean. Logs remain outside the removed worktree.

## Test-Change trailers

The three changed existing test files match the installed akrogon src/test-files.ts path rule. Trailers in `<base>..HEAD`:

1. `861ae5eb9eeef526293d5ca045a1a695121d2e9e`: `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` cites criterion 4, supplying explicit base for existing invocations while retaining their expectations. Accepted against brief criterion 4 and design Taken 2a.
2. `06925821513ad3f96cc038c9198a9e9bcf67f268`: `.claude/hooks/tests/verify-aliases.test.ts` cites criterion 2 / Taken 1a for cheap membership and fast composition, plus the single schema-bump assertion. Accepted against those outcomes.
3. `718f68beab50406a082b780766bcceaff634de33`: `.claude/hooks/tests/run-with-root-state-guard.test.ts` cites criterion 2 / Taken 1a because the former flat-list command contradicts the new cheap+selftest command. Accepted against those outcomes.

The new verify-bun-pin.test.ts needs no existing-test trailer. No unsupported test deletion or expectation change found.

## Initial disposition

No leaf-introduced blocking defect found. F1 stops this pass under the base-red rule, without opening repair or merge. Reusable judgment lesson about preserving ancestor dependency visibility in base comparisons recorded under the registered checkout's learnings/, left uncommitted for the operator.

## Resumed check.review, 2026-10-10

Reviewed head remains `718f68beab50406a082b780766bcceaff634de33`, base remains `5cb74c3c6002f12a5d463e5728dd5763cd828188`, and the configured selftest command is unchanged. Worktree is clean. Both saved logs still contain the completed C8 failure and terminal summaries quoted above. Neither C8 nor the optimizer has a diff against the base. No new evidence removes F1. Resume from the existing verification without repeating the full runs or recording a duplicate lesson. Verdict remains `fix`, with the required base-red stop and no repair or merge handoff.

## Resumed check.review, 2026-10-10, changed dependency condition

Head and base remain unchanged. The registered checkout's node_modules still exists, but its ffmpeg-static and ffprobe-static packages are now absent. The leaf's own packages remain installed. This removes the ancestor lookup condition that caused the earlier C8 failures. B made no dependency changes in the registered checkout.

That new material condition justified rerunning the same full configured selftest command, including the frozen-lockfile/flock installation. Log: `/tmp/akrogon-1000/cheap-checks-8809b3689156/cheap-checks-B-resumed-selftest.TeWkI2.log`. Command exit status captured before reporting: 0. Runtime: pinned Bun revision 620b50f6a. C8 explicitly passes at log line 5374, taking 71.63 ms.

```text
 3497 pass
 0 fail
 22947 expect() calls
Ran 3497 tests across 233 files. [183.05s]
```

F1 is resolved for the current environment. The historical failures remain valid evidence of the ancestor dependency mechanism, which the existing lesson records. This green result does not claim that the unchanged optimizer prevents ancestor dependency resolution.

The prior whole-diff review, focused proofs, remaining configured-check evidence and Test-Change trailer assessments are reused. No code changed, no new finding or reusable Nit is held, and no additional base run or merge_checks command is warranted. Final head confirmed as `718f68beab50406a082b780766bcceaff634de33`; worktree clean. Current verdict: `ready`, request `merge`.

## Solo merge, 2026-10-10

Attempt: `816e4a97-03b5-4cd2-9936-88c4777c29d5`. Fetched origin and rebased onto origin/main `1c45d4bb0a6a8b9dc61742eb08ff5c9db3872248` without conflicts. Prior reviewed head: `718f68beab50406a082b780766bcceaff634de33`; rebased head: `ac40f01aeb9fe2764bd967dc475b06a55d45e885`. Refreshed AKROGON_BASE: `1c45d4bb0a6a8b9dc61742eb08ff5c9db3872248`.

`git range-diff 5cb74c3c6002f12a5d463e5728dd5763cd828188..718f68beab50406a082b780766bcceaff634de33 origin/main..HEAD` reports all five commits equal:

```text
c6055ae22 = eccb021cf
6007dd77b = 54bacbb76
861ae5eb9 = 20671ca0c
069258215 = 8aa977aff
718f68bea = ac40f01ae
```

The installed lessons.ts re-removal helper returned `none`; no lesson retirement commit needed. All configured checks are in merge_covers, so the filtered merge proof is only:

```sh
export AKROGON_BASE=1c45d4bb0a6a8b9dc61742eb08ff5c9db3872248
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'
```

Verification log: `/tmp/akrogon-1000/cheap-checks-8809b3689156/cheap-checks-B-merge-verify.YUR42V.log`. Completed with exit 0, captured before reporting, total wall time 630 seconds. All six core lanes passed; core wall time 436.84 s. Deployment lane: 352 pass, 0 fail, 436.82 s. No failed test or required check was reported. The pinned-runtime assert ran first and passed. Completion owner index and all seven merge-gate leaf briefs gathered. Final command checks and push pending.

Fast wall time: 193.58 s, including hooks:selftest 3497 pass. Runtime revision: 620b50f6abea3413a30235c5885bfe8cbffd592d. The first merged --check refused test-created worktree changes: regenerated context-loading-coverage.md, deleted test-bsf-scripts-batch/SKILL.md, and an untracked Python __pycache__. The worktree was clean before verification. Restored the two tracked files to the tested HEAD and removed that generated cache. No implementation or integration changed. Worktree then clean; `akrogon phase cheap-checks merged --slot B --check --attempt 816e4a97-03b5-4cd2-9936-88c4777c29d5` returned `ok`, recording tested head `ac40f01aeb9fe2764bd967dc475b06a55d45e885`.

`akrogon phase cheap-checks merged --slot B --attempt 816e4a97-03b5-4cd2-9936-88c4777c29d5` completed with exit 0 and `moved merged`. Independent `git ls-remote origin refs/heads/main` confirms remote main is the tested head `ac40f01aeb9fe2764bd967dc475b06a55d45e885`. Final worktree clean. No issue complete or epic complete line was printed, so no completion broadcast was required.
