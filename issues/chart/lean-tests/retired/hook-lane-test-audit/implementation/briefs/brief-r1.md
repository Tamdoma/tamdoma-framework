# Unit brief R1: A5 cause fix for fixture-weave-recorder-repair

`<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-lane-test-audit`. Your worktree: `/home/ivan/.akrogon/worktrees/framework/hook-lane-test-audit-u1`, created at commit 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4. Wave 1.

## 1. Goal

Brief criterion A5 (plan D10): the rescued file `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` is protected (it caught a real defect), so it is never deleted. Its two rescued failures get their cause named and fixed in the owning test, its helper or product source, with the failure shown under the forced cause and gone after.

Rescues (from `issues/verify-runs.jsonl`, logs gone):
- `F3: chrome-only recording reaches the real chrome repair handoff without page sessions`: 2026-12-01, timed out at 30,016 ms.
- `gate-after-repair: surviving novel outside findings refuse without fixture changes`: 2026-12-02, timed out at 30,027 ms.

Both ran under `hooks:selftest` = `bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests` (via `run-with-checkout-guard.ts`). Solo on the base they take 6.1 s and 4.3 s (whole file 51.8 s, all 13 cases 2 to 9 s): `<leaf>/implementation/check-plan-fwr-durations-1796455981154-743641.log`. So something makes them 5 to 7 times slower under parallel load.

## 2. Acceptance criteria

1. A named cause for each rescued case, one or two lines, backed by measurement (which step of the case takes the time and why it grows under load: child `bun` spawns, tree copies, the real verify-network call, `session-trace` reads, shared state across parallel files, a contended lock or port, CLAUDE_PROJECT_DIR load order).
2. A forced-cause run: a reproducible condition that makes the named cause certain (for example `taskset` CPU pinning plus N parallel copies of the file, or holding the specific contended resource) turns the case red at the 30 s limit, run with `--timeout=30000 --isolate`. Recorded through `akrogon run-check`.
3. The fix at the cause, then the same forced condition leaves the case green. Recorded through `akrogon run-check`.
4. NOT a cause fix (each fails this criterion): widening any timeout, adding a retry, moving the file to a serial group or out of `hooks:selftest`, skipping. A timeout property the callee never reads passes every check and fixes nothing (lesson 2026-12-05).
5. In `fixture-weave-recorder-repair.test.ts` only the cause-fix lines change. Every case's asserts and expectations stay as they are. The whole file still passes solo after the fix with the same 13 passes and the same `expect()` count (579 at base).
6. One commit with the fix, ending with the trailer block printed by `python3 <leaf>/implementation/hlta-trailer-lines.py <your worktree> r1 --note 'A5 cause fix: <cause in a few words>'` (run it after `git add`). Paste that output into the commit message's final trailer block, one unwrapped line per path.

## 3. Read-first list

- `<leaf>/plan.md` (D9, D10) and `/home/ivan/.claude/skills/implement-issue/ponytail.md`.
- `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` whole, especially lines 177-365, and every helper and product module it imports (follow imports).
- `.claude/hooks/tests/harness/temp-project-root.ts`, `.claude/hooks/tests/harness/index.ts`.
- `.claude/hooks/AREA.md`, `package.json` script `hooks:selftest`, `.claude/hooks/scripts/run-with-checkout-guard.ts`.
- `learnings/LESSONS.md` entries dated 2026-10-17 (load-order race), 2026-11-19 (junit results), 2026-12-01 (`NODE_ENV`), 2026-12-05 (dead timeout property).

## 4. Change list, ownership, ordering

You own: the cause-fix lines in `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` and the helper or product lines the fix needs. Never edit `.claude/workflow/scripts/lib/session-trace.ts` (protected step-bench file), `package.json`, or any other test file. If the cause lives in one of those, return a mismatch with evidence. No prerequisites. Units U1 and U2 audit in parallel and write nothing in the worktree.

## 5. Do-not, reasons and exceptions

- No timeout widening, retry, serialization or skip (criterion 4). Reason: flaky decision 1a, retries hide failures. Exception: none.
- Do not change any expectation or assert in the test file. Reason: tests are locked after planning, and this file guards a real defect. Exception: a revised brief from A.
- Change scope or interfaces only by returning a mismatch with evidence. Exception: a revised brief from A.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash, and a pop can lift a sibling's edit. To check base behavior, use a second worktree of the base. To set work aside, commit a WIP commit and, before returning, `git reset --soft 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4` and make the unit's one returned commit.
- Run commands unattended: nothing waits on a human; no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its run time. Re-express a harness denial inside the same grant (simpler command, configured runner, read/edit tools), never around a secret or rule; if nothing works, return a mismatch with the denial text verbatim. Name no env file path on a command line. Reason: no human answers. No exception.
- Never stop a process by pattern (`pkill -f`, `killall`, `pgrep | xargs kill`). Use `akrogon stop-run <run-id>`. Reason: patterns hit other leaves' runs.
- Never `akrogon verify` or the full suite. Do not start other agents.
- A `run-check` printing `waiting for <repo>/<leaf> land` is another leaf's lock. Wait it out.
- If the Write/Edit tool is blocked by a project hook, edit with a shell heredoc or a short python script.

Restated: the reasons are locked tests, hidden failures from retries, a shared stash, no human to answer, and other leaves' processes. The only exception anywhere is a revised brief from A.

## 6. Ordered steps

1. Install `node_modules` in your worktree if missing: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Baseline the file solo with junit timings (section 7).
3. Instrument (temporary, never committed) or profile each phase of the two rescued cases. Measure under load: run the file alongside a realistic parallel load. Find the step whose time grows.
4. Name the cause. Build the forced condition. Show red (criterion 2).
5. Fix at the cause. Show green under the same forced condition (criterion 3). Rerun the file solo (criterion 5).
6. Commit per criterion 6. Report.

Advisory size: 1 to 3 files, under 30 turns.

## 7. Commands

From your worktree:
- `akrogon run-check --name r1-base -- env -u NODE_ENV bun test --timeout=30000 --isolate ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts --reporter=junit --reporter-outfile=$TMPDIR/r1-base.xml`
- Forced runs: `akrogon run-check --name r1-forced-<case>-before -- <forced command>` and `… r1-forced-<case>-after -- <same forced command>`.
- `akrogon run-check --name r1-after -- env -u NODE_ENV bun test --timeout=30000 --isolate ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`
- Targeted tests of any helper or product module you change: the test files that import it, each with `bun test --isolate ./<path>` through run-check.

## 8. Done-when, evidence and report

Report: per rescued case, the cause, the forced command, the before and after `check …` lines and what each shows; the solo pass and expect counts; the commit id and its trailer output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
