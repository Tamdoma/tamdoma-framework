# Sub-brief 5: preload re-exec watchdog repair (F1, check.fix)

## 1. Goal

Repair review-B F1 in `.claude/hooks/tests/harness/spec-sandbox-preload.ts`: the re-exec drops `--no-orphans` (keeping `--isolate`) and the outer-runner death guarantee is re-implemented with a scoped detached watchdog. The redone means and its evidence are recorded in `plan.md` under `## Implementation notes`, dated 2026-12-02 (check.fix, redone recorded model choice) — read it first.

## 2. Numbered acceptance criteria

1. The re-exec spawn line carries `['test', '--isolate', ...argsAfterTest]` — `--no-orphans` gone. Everything else about the re-exec (exact-`test` guard, skip list, `/proc` fallback, first-in-file placement, `process.exit(child.status ?? 1)`, inherited stdio/env) stays byte-identical.
2. Before the `spawnSync`, the preload spawns one detached watchdog for the outer process's own pid: `spawn('sh', ['-c', 'while kill -0 ' + process.pid + ' 2>/dev/null; do sleep 0.2; done; pkill -9 -P ' + process.pid], { detached: true, stdio: 'ignore' })` followed by `.unref()` on the child. Implementation detail may vary inside these constraints: one process, detached and unref'd, polls the outer pid cheaply, and on the outer's death kills only the outer's direct children (`pkill -9 -P`), never a pattern. The watchdog exits on its own when the outer exits normally (the same code path — it sweeps a dying/dead pid's children, which is a no-op or a finished inner).
3. Criterion 2c still holds and is proven by the existing proof: killing the outer runner leaves no test runner process alive (`bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts -t "killing the outer"` green). The proof's parent-chain witness must show exactly one re-executed runner mid-flight.
4. Every other criterion-2 case stays green unchanged (`-t` filter over the same file with the filter list in section 7).
5. A plain `bun test` run of `browser-owner.test.ts` — the F1 acceptance boundary — now passes its three SIGKILL/SIGTERM-lane cases instead of timing out. You run only the `-t` subset in section 7, not the whole file.
6. Typecheck stays clean.

The planned proof tests are already corrected on the lane (commit cbb910970d). You write and edit no test: a wrong or red planned test returns a mismatch with evidence, never a test fix.

## 3. Read-first list

- `plan.md` `## Implementation notes` first entry (the redone choice and its evidence) — `/home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/plan.md`.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` — the only file you edit.
- `.claude/hooks/tests/test-run-isolation.test.ts` — read the `killing the outer` test and the `signatureRunners`/`parentCmdline` witness to know exactly what is scanned.
- review-B.md F1 in the leaf folder — the finding you repair.

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/hooks/tests/harness/spec-sandbox-preload.ts`. No other file may be edited.

Commit the worker worktree at: cbb910970d9ffcaea55da7476d906c6ec07a296b. No chunks must land first — single unit.

Facts you can rely on (probed on this host, bun 1.4.5):
- The inner runner is always the outer's direct child (`/proc/<inner>/status` PPid is the outer pid — verified in the leaf pass).
- `--no-orphans` kills detached grandchildren within 500 ms of their parent's death mid-run — that is the harm being removed.
- The watchdog shell line as specified above works with the system `sh`/`pkill` on this host.
- `process.kill(pid, 0)`/`kill -0` polling of the outer pid from a detached unref'd child does not keep any runner alive and does not match any runner scan in the proofs (its cmdline contains no scratch path and no `bun`/`test` elements).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file, helper or fixture — the proofs are the contract; a red or wrong one is a mismatch returned with evidence.
- Do NOT keep `--no-orphans` or add any bun flag beyond `--isolate` — the redone means is locked by the implementation-notes record.
- Do NOT scope the watchdog kill wider than the outer's direct children — no process-group kill, no pattern kill (`pkill -f`), because either can hit other leaves' runs on this host. The direct-child scope is sufficient because the re-exec inner runner is always that child and `--parallel` invocations never re-exec.
- Do NOT run `git stash` in any form — every worktree of a repo shares one stash. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- You run commands unattended: nothing that waits on a human, no poll/sleep loops you write yourself — a slow command runs once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around secrets or `.env`; if impossible, mismatch with the denial verbatim. Never name an env file path on a command line. No exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`): use `akrogon stop-run <run-id>`; report what you cannot stop as stuck.

Restated: scope or interface changes come back as a mismatch with evidence; the only exception is a revised brief from A. The stash ban and unattended-command rules have no exceptions.

## 6. Ordered steps

1. Read the implementation-notes entry, the preload and the kill test.
2. Edit the preload: drop `--no-orphans`, add the watchdog spawn before `spawnSync`.
3. Typecheck: `bun run hooks:typecheck` clean.
4. Run section-7 commands in order. The browser-owner subset is the F1 acceptance boundary — it must pass, and much faster than the 120 s timeouts the failure mode burned.
5. Commit once per section 5's reset rule.

Advisory size: 1 file, under 10 turns.

## 7. Commands

First, once in your worktree: `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent.

```
akrogon run-check --name u5-typecheck -- bun run hooks:typecheck
akrogon run-check --name u5-crit2-kill -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts -t "killing the outer"
akrogon run-check --name u5-crit2-rest -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts -t "failing file|filter|one runner|test-worker|never re-run"
akrogon run-check --name u5-browser-owner-f1 -- bun test --timeout=240000 ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts -t "SIGKILL of the direct browser owner|SIGKILL owner kills a launchTestBrowser browser|SIGTERM and a normal exit"
```

Note the last command is a PLAIN `bun test` (no `--isolate` typed): the re-exec fires, which is exactly the invocation shape F1 is about. `akrogon run-check` may print `waiting for framework/<other-leaf> land` — that is a repo-level merge lock, not a failure: wait for it and let the command proceed; do not treat the wait as a hung check.

## 8. Done-when, evidence and report

Done when: the preload implements the watchdog re-exec, every section-7 command exits 0, and the browser-owner subset passes. Paste the `check <label>: <exit> <path>` lines. Report the final preload diff and the wall time of the browser-owner subset.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
