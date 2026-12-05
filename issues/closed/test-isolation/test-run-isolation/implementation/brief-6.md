# Sub-brief 6: supervisor group-kill repair (F2, check.fix round 2)

## 1. Goal

Repair review-B round-1 F2 in `.claude/hooks/tests/harness/spec-sandbox-preload.ts`: the supervisor currently kills only the immediate inner runner (`kill -9 $inner`), so nested descendant test runners survive the outer runner's death. The nested case proving this is committed and red on your base: `check-crit2-nested-red-1796230321699-266710.log` in the leaf implementation folder. The mechanism record is in `plan.md` `## Implementation notes` — read the 2026-12-02 round-2 entry first.

## 2. Numbered acceptance criteria

1. The inner runner starts under `setsid` inside the supervisor script, so it forms its own process group with its pid as pgid (probed on this host: `setsid <cmd> &` in sh makes `$!` the new pgid).
2. The watcher kills the inner's whole tree: `kill -9 -- -$inner 2>/dev/null` (probed working in dash) plus `kill -9 $inner 2>/dev/null` as a fallback for the case where setsid did not take. Nothing else about the supervisor changes: same positional argv shape, same watcher loop on `/proc/<outer>/task/<outer>/children`, same `wait`/`exit $status` propagation.
3. Detached lanes must keep escaping the kill (F1 preserved): a lane spawned detached forms its own process group (probed), so the group kill never reaches it. The browser-owner acceptance subset must stay green.
4. The committed nested test goes green: `bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts -t "no nested descendant"` exits 0, and the rest of that file plus the browser-owner subset stay green (commands in section 7).
5. Typecheck clean.

The proof test is committed and correct — you write and edit no test. A red or wrong planned test returns a mismatch with evidence, never a test fix.

## 3. Read-first list

- `plan.md` `## Implementation notes` round-2 entry (2026-12-02) — `/home/ivan/Work/infra/tamdoma/framework/issues/open/test-isolation/test-run-isolation/plan.md`.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` — the only file you edit.
- The nested test in `.claude/hooks/tests/test-run-isolation.test.ts` (`no nested descendant`) — read it to know exactly what is scanned.
- review-B.md round-1 F2 in the leaf folder.

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/hooks/tests/harness/spec-sandbox-preload.ts`.

Commit the worker worktree at: ca6aeee52e324e22e62ca99a6439af512205334e. No chunks must land first — single unit.

The exact edit, inside `supervisorScript`:
- Change the inner spawn line from `"$b" test --isolate "$@" & inner=$!` to `setsid "$b" test --isolate "$@" & inner=$!`.
- Change the watcher's kill from `kill -9 $inner 2>/dev/null` to `kill -9 -- -$inner 2>/dev/null; kill -9 $inner 2>/dev/null`.
- Update the comment block above the script so it describes the group kill and the setsid grouping accurately (why detached lanes escape; why the fallback direct kill exists). Keep it proportional — a few lines, same style.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file, helper or fixture — the proofs are the contract.
- Do NOT widen the kill beyond the inner's process group plus the direct-pid fallback — no pattern kill, no scan-based killing; a pgid can only belong to the inner's tree because setsid made it fresh at spawn.
- Do NOT restructure the supervisor (argv shape, watcher loop, wait/exit propagation stay byte-identical apart from the two lines above and the comment).
- Do NOT run `git stash` in any form — every worktree of a repo shares one stash. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- You run commands unattended: nothing that waits on a human, no poll/sleep loops you write yourself — a slow command runs once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around secrets or `.env`; if impossible, mismatch with the denial verbatim. Never name an env file path on a command line. No exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`): use `akrogon stop-run <run-id>`; report what you cannot stop as stuck.

Restated: scope or interface changes come back as a mismatch with evidence; the only exception is a revised brief from A. The stash ban and unattended-command rules have no exceptions.

## 6. Ordered steps

1. Read the notes entry, the preload, and the nested test.
2. Apply the two-line edit and comment update.
3. `bun run hooks:typecheck` clean.
4. Run section-7 commands in order.
5. Commit once per section 5's reset rule.

Advisory size: 1 file, under 8 turns. This is a small, fully-specified edit — do not deliberate; implement and verify.

## 7. Commands

First, once in your worktree: `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent.

```
akrogon run-check --name u6-typecheck -- bun run hooks:typecheck
akrogon run-check --name u6-crit2-nested -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts -t "no nested descendant"
akrogon run-check --name u6-crit2-full -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts
akrogon run-check --name u6-browser-owner -- bun test --timeout=240000 ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts -t "SIGKILL of the direct browser owner|SIGKILL owner kills a launchTestBrowser browser|SIGTERM and a normal exit"
```

The last command is a PLAIN `bun test` (the re-exec fires) — the F1 acceptance boundary. `akrogon run-check` may print `waiting for framework/<other-leaf> land` — a repo-level merge lock, not a failure: wait for it and let the command proceed.

## 8. Done-when, evidence and report

Done when: the preload implements the group-kill supervisor and every section-7 command exits 0. Paste the `check <label>: <exit> <path>` lines. Report the final diff.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
