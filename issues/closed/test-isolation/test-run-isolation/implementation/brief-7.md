# Sub-brief 7: detached-supervisor cascade repair (F2, check.fix round 2, second pass)

## 1. Goal

Complete the F2 repair in `.claude/hooks/tests/harness/spec-sandbox-preload.ts`. Round 1 made the watcher kill the inner's process group; worker evidence proved that insufficient: every nesting level's inner is itself setsid'd, so deeper inners escape the upper group kill and nested watchers die before they can fire. The validated correction — simulated end-to-end on this host, both inner levels dead after the outer's kill with the detached lane alive — is to run the supervisor itself in its own session so every level's watcher survives the upper sweep and cascades. Read `plan.md` `## Implementation notes`, the final 2026-12-02 entry, first. This brief is exact: implement it as written.

## 2. Numbered acceptance criteria

1. The `spawnSync` target changes from `'sh'` to `'setsid'` with `['sh', '-c', supervisorScript, 'sup', String(process.pid), process.execPath, ...argsAfterTest]` — i.e. the identical script and positional argv, merely wrapped by setsid so the supervisor heads its own session. Probed facts you rely on: setsid is exec-transparent for argv and exit status; `/usr/bin/setsid` exists on this host.
2. Inside the script the inner spawn keeps `setsid "$b" test --isolate "$@" & inner=$!` exactly as it is now.
3. The watcher's fire becomes a repeated kill over ~1 s instead of a single shot. Exact replacement for the watcher subshell:

```
(while [ -n "$(cat /proc/$o/task/$o/children 2>/dev/null)" ]; do sleep 0.05; done; for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do kill -9 -- -$inner 2>/dev/null; kill -9 $inner 2>/dev/null; sleep 0.05; done) &
```

4. Everything else byte-identical: watcher loop, `wait $inner`, `status=$?`, `kill $watcher`, `wait $watcher`, `exit $status`, the positional argv, stdio/env of the spawnSync.
5. Update the comment block above the script to describe the cascade accurately: the supervisor runs in its own session so it survives the upper level's group kill; each level's watcher observes only its own outer through `/proc/<outer>/task/<outer>/children`; deeper inners are indistinguishable from detached lanes at their own level and die by their own level's watcher; detached lanes escape every inner's group, which is what keeps browser-owner's cleanup lanes alive (F1); the repeated kill covers the first-milliseconds spawn race. Same proportional comment style.
6. Acceptance: every section-7 command exits 0, including the nested proof and the browser-owner subset.

You write and edit no test. A red or wrong planned test returns a mismatch with evidence, never a test fix.

## 3. Read-first list

- `plan.md` `## Implementation notes` final 2026-12-02 entry — the mechanism record.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` — the only file you edit.
- The nested test in `.claude/hooks/tests/test-run-isolation.test.ts` (`no nested descendant`).
- review-B.md round-1 F2 in the leaf folder.

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/hooks/tests/harness/spec-sandbox-preload.ts`.

Commit the worker worktree at: ca6aeee52e324e22e62ca99a6439af512205334e. No chunks must land first — single unit.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file, helper or fixture — the proofs are the contract.
- Do NOT widen the kill beyond the inner's group plus the direct-pid fallback — no pattern kill, no scan-based killing.
- Do NOT restructure beyond what section 2 specifies — argv shape, watcher detection loop, status propagation stay as written.
- Do NOT run `git stash` in any form — every worktree of a repo shares one stash. To set work aside: commit it as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- You run commands unattended: nothing that waits on a human, no poll/sleep loops you write yourself — a slow command runs once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around secrets or `.env`; if impossible, mismatch with the denial verbatim. Never name an env file path on a command line. No exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`): use `akrogon stop-run <run-id>`; report what you cannot stop as stuck.

Restated: scope or interface changes come back as a mismatch with evidence; the only exception is a revised brief from A. The stash ban and unattended-command rules have no exceptions.

## 6. Ordered steps

1. Read the notes entry, the preload, and the nested test.
2. Apply the section-2 edits.
3. `bun run hooks:typecheck` clean.
4. Run section-7 commands in order.
5. Commit once per section 5's reset rule.

Advisory size: 1 file, under 8 turns. Fully-specified edit — implement and verify, no deliberation.

## 7. Commands

First, once in your worktree: `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent.

```
akrogon run-check --name u7-typecheck -- bun run hooks:typecheck
akrogon run-check --name u7-crit2-nested -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts -t "no nested descendant"
akrogon run-check --name u7-crit2-full -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/test-run-isolation.test.ts
akrogon run-check --name u7-browser-owner -- bun test --timeout=240000 ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts -t "SIGKILL of the direct browser owner|SIGKILL owner kills a launchTestBrowser browser|SIGTERM and a normal exit"
```

The last command is a PLAIN `bun test` (the re-exec fires) — the F1 acceptance boundary. `akrogon run-check` may print `waiting for framework/<other-leaf> land` — a repo-level merge lock, not a failure: wait for it and let the command proceed.

## 8. Done-when, evidence and report

Done when: the preload implements the detached-supervisor cascade and every section-7 command exits 0. Paste the `check <label>: <exit> <path>` lines. Report the final diff.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
