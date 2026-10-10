# Brief 1: fail-fast — stage runner, package script, tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/fail-fast-u1` (created for you; `bun install --frozen-lockfile` there before running tests).

## 1. Goal

`framework:verify` must stop after a red fast stage instead of running core, and every run must print one line per stage with wall time and exit code or terminating signal. Implements plan D1-D7 (leaf `plan.md`).

New script `.claude/hooks/scripts/run-verify-stages.ts` runs stage commands sequentially, times them, prints the stage lines, stops on the first red stage, and traps SIGTERM/SIGINT. `package.json` `framework:verify` becomes exactly:

```
bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:fast -- bun run framework:verify:core
```

Stages are argv token groups separated by literal `--` (bun strips the first `--` after the script path, so the wrapper's argv arrives as `bun run framework:verify:fast -- bun run framework:verify:core`). Each stage must keep an unquoted `bun run <name>` pair: `reachableScriptNames` in `.claude/workflow/scripts/contracts-verify.ts` (`\bbun\s+run\b([^&|;]*)`) only follows `bun run` tokens and its capture is quote-naive. Verified on the worktree: the quoted-string form `'bun run framework:verify:fast'` resolves zero script names, drops `leafScriptNames` to 0 and would silently kill `test:changed` selection. A `bun <file>.ts <script-name>` form is refused for the same reason.

## 2. Acceptance criteria

Numbered from the leaf done-criteria:

1. Fixture verify run over a red fast stage exits non-zero, output names every failing fast member, prints a stage line for fast and a line stating core did not run, and no core script runs (marker-file proof).
2. Fixture run over green fast + one red core lane exits non-zero after every core lane ran, output names each failing script.
3. Every run prints `verify-stage <name> wall_time=<s>s exit_code=<n>` (green) or `signal=<SIG>` per executed stage, plus `verify-stage <name> not_run` and a `did not run` line for skipped stages. On SIGTERM and on SIGINT delivered to the process group, output holds the stage lines naming the signal and the process terminates by that signal. A stage child killed alone prints its stage line with the signal name.
4. A sentinel change during a run whose stage child is red still fails the root-state guard (exit 1, `preservation violation` diagnostic).
5. Literal-shape assertions updated: `verify-aliases.test.ts` "framework:verify stays wrapped…" and `run-with-root-state-guard.test.ts` "framework public wrapper…" assert the new `framework:verify` body above.
6. `reachableScriptNames`/`collectFrameworkVerifyEvidence` still reach `framework:verify:fast`, `framework:verify:core` and the new script path — covered by existing traversal tests staying green.

## 3. Read-first

- `.claude/hooks/scripts/run-with-root-state-guard.ts` — guard contract and code style to copy (stdlib only, `Usage:` TypeError, no imports outside fs/path/child_process). The new wrapper must import nothing local so tests can copy it into fixtures.
- `.claude/hooks/tests/verify-aliases.test.ts` — `fixtureRoot` helper, existing reporting fixture tests; add new tests inside the existing `verify-aliases` describe.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — `withProjectRoot`, `runGuard`, the literal assertions at "framework public wrapper…" and the `destructive child fails both guarded public package entry points` fixture (its `framework:verify` entry pins the public script shape — update to the new body above).
- `package.json:162-166` — the script being edited.
- Skill `ponytail.md` applies: smallest diff, no new deps, stdlib only.

## 4. Change list and interfaces

Owned paths (do not touch anything else):

- `.claude/hooks/scripts/run-verify-stages.ts` (new, stdlib-only):
  - CLI: `bun run-verify-stages.ts -- <argv group> -- <argv group> ...` where each group is the tokens of one stage command. Bun strips the first `--` after the script path, so split `process.argv.slice(2)` on `--` (dropping an optional leading `--` if it survives); zero resulting groups throws `TypeError('Usage: run-verify-stages.ts -- <command> [args...]')`.
  - Runs each stage via async `child_process.spawn(group[0], group.slice(1))` with `stdio: 'inherit'` (no `sh -c`: groups are already tokenized) so signal traps can run — a `spawnSync` blocks the event loop and a queued handler would never fire in time.
  - Stage display name = last whitespace token of the stage command string.
  - Per executed stage print `verify-stage <name> wall_time=<seconds>s exit_code=<code>` or `verify-stage <name> wall_time=<seconds>s signal=<SIGNAL>`. Wall time from `performance.now()` in whole or one-decimal seconds; tests assert the `wall_time=` token, not a format tighter than that.
  - On the first stage with non-zero exit, spawn error, or signal: print `verify-stage <name> not_run` for each remaining stage plus one `[verify-stages] <name> did not run: <previous> failed` line per skipped stage; exit with the failing stage's status (spawn error → exit 1).
  - Signal traps for `SIGTERM` and `SIGINT`: on receipt forward the same signal to the current stage child (`child.kill(sig)`), and when the child exits print stage lines naming the trapped signal, remove the listeners, then `process.kill(process.pid, sig)` to re-raise so the parent sees the real signal. A stage child that dies by signal on its own (no trap) prints its stage line with `signal=<SIG>` and the wrapper exits non-zero without re-raising.
- `package.json`: `framework:verify` body replaced with the exact string in section 1. No other script changes; `:fast`/`:core`/`:rest-*` keep their flags.
- `.claude/hooks/tests/verify-aliases.test.ts`: update the "stays wrapped" literal; add fixture tests for AC1, AC2 and AC3's green-run lines. Fixture verify scripts may call the wrapper directly (absolute path into `sourceRoot`), e.g. `'verify': 'bun <abs>/run-verify-stages.ts -- bun run fast -- bun run core'`, with stage names resolving against the fixture package.json and marker files (`bun -e "require('fs').writeFileSync('core-ran.txt','x')"`) proving which scripts ran.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts`: update the "framework public wrapper…" literal; update the destructive fixture's `framework:verify` to the new body (its `framework:verify:fast`/`framework:verify:core` fixture entries become real stage scripts: make fast a red script that also materializes the sentinel — e.g. body `bun destructive.ts && exit 3` or equivalent — keeping the guard-violation assertion and adding the red child); add the signal tests (AC3): spawn `bun <wrapper> -- 'sleep 60' 'bun run second'` detached (`spawn` with `detached: true`, piped stdio, not `spawnSync`), then `process.kill(-pid, 'SIGTERM')`, assert captured output has the stage line with `signal=SIGTERM` and the process ended by that signal; repeat for `SIGINT`; a child-alone-kill test where a stage is `bun -e "process.kill(process.pid,'SIGTERM')"` asserts the `signal=SIGTERM` stage line and non-zero/signal termination.
- First passing proof of new behavior requires the package.json edit AND the new script AND the updated literals in the same commit; otherwise the tree is red between partial states.

Shared test resources: none (temp dirs only). No prerequisite units; this is the only unit.

## 5. Do-not

- Do not touch `framework:verify:fast`, `framework:verify:core`, `framework:verify:rest-*`, `issues/config.yaml`, `contracts-verify.ts`, `run-test-changed.ts`, or the guard script — locked design scope.
- Do not add dependencies, config knobs, or flags to the wrapper — locked design scope.
- Do not run the real `framework:verify`, `framework:verify:core`, or `framework:verify:fast` — design forbids running real core to prove stopping; fixtures only.
- Do not weaken or delete an existing assertion except the two literal-shape assertions and the destructive-fixture script body named in section 4, whose old text the brief's accepted outcome (new `framework:verify` body) directly contradicts.
- Do not put tests in a new test file — extend the two named files.
- Return a mismatch with evidence instead of changing scope or an interface; exception: a revised brief from A authorizing it. Reasons restated: traversal compatibility, locked scope, no real-core proof.

## 6. Ordered steps

1. `bun install --frozen-lockfile` in your worktree.
2. Write the new tests first (AC1-AC4 fixture tests + updated literals). Record red evidence: run `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts` with the new tests but before the package.json edit and script — the literal tests fail on the old body, fixture tests fail on missing script.
3. Write `.claude/hooks/scripts/run-verify-stages.ts` per section 4.
4. Edit `package.json` `framework:verify` to the section-1 string.
5. Run the same test command until green. Deliberate-break check for new behavior: temporarily point the fixture fast stage at a script that exits 2 instead of 1 (or similar) and confirm the test still catches the expected line/exit — one recorded break suffices.
6. Run the worker checks command (section 7) to green. `tsc` via `hooks:typecheck` must see the new script clean (tsconfig.hooks.json already includes `.claude/hooks/**`); `lint` (biome) must pass on it.
7. Commit all changes as ONE commit on your detached HEAD; message ending with `Test-Change:` trailers, one per existing test file changed (verify-aliases.test.ts: updated literal + new fixture tests; run-with-root-state-guard.test.ts: updated literal, destructive fixture reshaped, signal tests added; note that no existing expectation was weakened beyond the cited new-body contract).

Advisory size: ~4 files, under ~60 turns.

## 7. Commands

Run `bun install --frozen-lockfile` first. Iteration command (your own tests):

`bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts`

Resolved changed-tests command (must be green at handoff):

```
export AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188 && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Note `hooks:parity` is only `enforcement-parity.test.ts`; also run `bun run hooks:selftest` (all hooks tests, includes your new tests) and `bun run hooks:typecheck` + `bun run lint` since the new script is typechecked/linted code.

## 8. Done-when, evidence and report

Done when: all AC1-AC6 green, worker checks green, one commit with correct trailers. Report pasted results for the iteration command, the changed-tests command, hooks:selftest, hooks:typecheck, lint; the commit SHA; red-then-green evidence for the new tests; the deliberate-break note; changed files with reasons; known limitations (e.g. untested signal path if any remains); unverified criteria (none expected).

End with these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
