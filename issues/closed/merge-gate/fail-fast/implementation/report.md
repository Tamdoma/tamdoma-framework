# Implementation report: fail-fast

## Outcome

Blocked by a red `checks` command with no cause in the leaf diff, proven identical on a detached base checkout. Implementation itself landed and all leaf proofs are green.

## Changed files and reasons

Committed as `45a9725a6` on lane branch `fail-fast` (base `5cb74c3c6`):

- `.claude/hooks/scripts/run-verify-stages.ts` (new): stdlib-only stage runner; argv groups split on `--`; per-stage `verify-stage <name> wall_time=<s>s exit_code=<n>|signal=<SIG>` lines, `not_run` + `did not run` lines for skipped stages; async spawn with SIGTERM/SIGINT traps that forward to the stage child and re-raise.
- `package.json`: `framework:verify` → `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:fast -- bun run framework:verify:core` (guard kept; stages as unquoted `bun run` pairs so `reachableScriptNames`/`leafScriptNames`/`collectFrameworkVerifyEvidence` traversal is unchanged).
- `.claude/hooks/tests/verify-aliases.test.ts`: updated the stays-wrapped literal; new fixture tests proving AC1 (red fast stops run, failures named, `did not run` line, core marker absent), AC2 (green fast + red core lane: all lanes ran, failure named), AC3 green stage lines, usage error.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts`: updated the public-wrapper literal; destructive fixture reshaped so the fast stage child is red AND materializes the sentinel (AC4); new detached-process-group SIGTERM/SIGINT tests and a child-alone-kill test (AC3 signal paths).

## Design deviations

- Worker caught and returned a mismatch: quoted stage args (`'bun run framework:verify:fast'`) resolve zero script names under `reachableScriptNames`' quote-naive `[^&|;]*` capture, silently emptying `leafScriptNames` and breaking `test:changed` selection. Resolved per plan amendment: `--`-separated argv token groups keep `bun run` pairs unquoted; no traversal-code change needed. plan.md D1/D2/D4 and brief-1.md revised accordingly.

## Commands run (lane `fail-fast`, worktree issues/worktrees/fail-fast)

- `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts` → 42 pass / 0 fail (worker: red-then-green 10 fail → 42 pass; deliberate break `exit 2` fixture caught by AC1 regex, reverted).
- `parity` check (`bun install --frozen-lockfile` + `bun run hooks:parity`) → 23 pass / 0 fail.
- `contracts` check (`bun run contracts:verify`) → `contracts: ok` (pre-existing warns only).
- `selftest` check (`bun run hooks:selftest`) → **1 fail**, 3497 pass, 227s:
  `(fail) video intake CLI and binary resolution > C8: missing ffmpeg-static/ffprobe-static fails the run naming the dependency; no PATH spawn happens`
  Leaf log: `implementation/ff-leaf-selftest.log`.
- `test_changed` check = parity + contracts → both green above (AKROGON_BASE exported).
- `test` check = parity + contracts → both green above.
- Worker-reported: `hooks:typecheck` clean; `bun run lint` exit 0 (only pre-existing style diagnostics).

## Base reproduction (Shared context rule)

`git diff $AKROGON_BASE...HEAD` touches only the four files above; nothing plausibly causes a video-intake ffmpeg test. Base run:

- Detached worktree at `5cb74c3c6` under `issues/worktrees/ff-base-XXXX` (repo-ancestor nesting preserved — the material environmental condition: `createRequire` falls back to the parent checkout's `node_modules`, so "missing ffmpeg-static" cannot hold inside nested worktrees).
- `bun install --frozen-lockfile` then `bun run hooks:selftest` → exit 1, same test failed: `C8: missing ffmpeg-static/ffprobe-static fails the run`; 3490 pass. Log: `implementation/ff-base-selftest.log`. Both runs completed to terminal result; worktree removed.
- Worker's independent datapoint: same test passes in a pristine worktree outside the repo ancestry — consistent with a nesting/environment defect, not a leaf regression. The failure will also occur during merge checks run from any nested worktree.

## Why this ends failed

`selftest` is a blocking `checks` command. It is red on the leaf and identically red on base `5cb74c3c6`, with no cause in the leaf diff: the test hides the worktree `node_modules` but `createRequire` walks up to `/home/ivan/Work/infra/tamdoma/framework/node_modules`, which contains `ffmpeg-static`/`ffprobe-static`. This is an environment/test-isolation defect in the framework, unfixable within this leaf's owned surfaces (package.json framework:verify, run-verify-stages.ts, the two test files). Protocol: red-on-base ends the pass with `akrogon phase failed`, never a handoff to check.review.

## Known limitations

- Spawn-error stage line reports `exit_code=1` with the reason on a separate `[verify-stages] <name> spawn failed:` stderr line (plan defines no token for spawn errors).
- Live green `framework:verify` stage-line evidence awaits a merge-check run (blocked by the selftest failure).

## Unverified criteria

None by leaf tests — all four done-criteria have green fixture proofs. The blocking failure is in `checks`, not in a criterion proof.

## Red-merge-ending repair replay (check.fix, 2026-10-10)

B's merge attempt `fd1d7847` rejected: `framework:verify` exit 1 on head `126c50c9e` — deploy lane `deploy-core.test.ts:1342` timed out (5078ms vs 5000ms budget) with a follow-on unresolved-bundle assertion at :1380. B's detached base run at `ac40f01aeb9fe2764bd967dc475b06a55d45e885` ran the same command, same material conditions; that test passed in 1608ms while the base run itself failed on an unrelated sentinel violation. The red was run-dependent, not leaf-caused and not a base defect.

Pass actions per the red-merge-ending rule:

- Fetched `origin`; `origin/main` = `ac40f01ae` = current rebase point. Rebase no-op; refreshed `AKROGON_BASE=ac40f01aeb9fe2764bd967dc475b06a55d45e885`. No new conflicts.
- Replayed the exact rejected command verbatim in the leaf worktree:
  `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'` with `AKROGON_BASE=ac40f01aeb9fe2764bd967dc475b06a55d45e885`.
- Result: **green**. Install exit 0; `verify-stage framework:verify:fast wall_time=262.4s exit_code=0`; `verify-stage framework:verify:core wall_time=446.8s exit_code=0`; no `error: script` line; both stage lines confirm the new runner on a real green merge run. Deploy lane: 352 pass / 0 fail, 446.77s — the `pinned Wrangler bundles the copied review wrapper and CSP contract` timeout did not recur.
- Log: `implementation/merge-verify-replay.log`.
- Rejected run: base `ac40f01ae`, head `126c50c9e`, exit 1 (`implementation/merge-verify.log`). Replayed run: same base and head, exit 0.
- Test-generated leftovers restored (`context-loading-coverage.md`, `test-bsf-scripts-batch/SKILL.md`, `__pycache__` removed); worktree clean, head unchanged at `126c50c9e`.

No repair commits were needed — a green replay of the exact rejected command closes the finding per the rule.
