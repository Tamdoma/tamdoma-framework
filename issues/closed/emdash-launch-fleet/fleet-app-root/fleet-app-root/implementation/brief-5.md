# Brief 5: check-6 pass observation for mixed statuses (repair of review-B F1)

## 1. Goal

`checkWorkerErrors`'s pass observation must tell the truth for a mixed-status hour. Today the pass line is `<total> requests in the last hour, all success` where `<total>` sums every group including `clientDisconnected` ones — for charting proof P4's mix (89017 success + 73 clientDisconnected) the operator reads "89090 requests in the last hour, all success", which is false and lands in health records and recovery alerts. The committed reproduction test in `.claude/skills/admin-emdash-fleet/test/health-checks.test.ts` ("the pass observation tells mixed statuses apart instead of claiming all success") is red on the head and must go green.

## 2. Numbered acceptance criteria

1. In `.claude/skills/admin-emdash-fleet/scripts/libraries/health-checks.ts`, `checkWorkerErrors`'s pass return distinguishes statuses. Minimal correct shape: compute success requests and clientDisconnected requests separately; when disconnected requests are zero, keep the existing line `<total> requests in the last hour, all success` byte-identical (existing tests assert on it, e.g. `toContain("41")`); when nonzero, report both counts with the status names, e.g. `89017 success, 73 clientDisconnected requests in the last hour` — exact wording is yours as long as it is accurate, contains both numbers and the word `clientDisconnected`, and does not contain `all success` for a mixed hour.
2. The failing path (statuses outside the allowlist) is unchanged — its message format and `raw_status` behavior stay exactly as they are.
3. The full `worker-errors` describe passes, including the reproduction case and every pre-existing case.
4. `subroutines/phases/health.md` check-6 line stays accurate — read it; if your wording choice makes the line materially incomplete (it currently describes only the fail rule), a one-clause addition naming what the pass observation reports is in scope; otherwise leave the file alone.

## 3. Read-first list

- `.claude/skills/admin-emdash-fleet/scripts/libraries/health-checks.ts` — `checkWorkerErrors` and the types around it.
- `.claude/skills/admin-emdash-fleet/test/health-checks.test.ts` — the worker-errors cases, including the red reproduction (read-only; you never edit tests).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths you own (edit nothing else):

- `.claude/skills/admin-emdash-fleet/scripts/libraries/health-checks.ts` — the `checkWorkerErrors` pass return only.
- `.claude/skills/admin-emdash-fleet/subroutines/phases/health.md` — at most a one-clause addition per criterion 4; empty edit is the default.

The groups shape: `{ dimensions?: { status?: string }, sum?: { requests?: number } }`. Groups with `sum.requests` zero or missing contribute zero. A missing `dimensions.status` already fails through the allowlist filter, so the pass path only ever sees `success` and `clientDisconnected`.

Worker worktree creation commit: `fbe0ac08f9` (filled by A). Chunks that must land first: none — the reproduction test is already committed at that commit.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. The reproduction test is locked evidence; a test that looks wrong to you is a mismatch return to A, never an edit. Reason: tests are locked after planning; the exception is a revised brief from A authorizing the change.
- Do not change the failing path's message or the allowlist — review-B's F1 is only about the pass observation; touching the fail path risks regressing criteria 4's negative cases. Exception: none.
- Do not reformat unrelated lines in `health-checks.ts`. Minimal diff. Exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and before returning run `git reset --soft fbe0ac08f9` and make the unit's one returned commit. To check behavior on the base use a second worktree of the base instead.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn. A harness denial of a command is a formulation problem: re-express it (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. There is no exception to this rule.
- Return a mismatch with evidence (conflicting requirement, actual code/interface, smallest brief correction) instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

Reasons restated: the reproduction is locked evidence; the fail path is out of scope for F1; minimal diffs keep the repair reviewable; the stash is shared across every worktree; no human answers your commands.

## 6. Ordered steps

1. Read `checkWorkerErrors` and all worker-errors test cases.
2. Confirm the reproduction is red before your edit: `akrogon run-check --name u5-red-before -- bun test ./.claude/skills/admin-emdash-fleet/test/health-checks.test.ts -t "tells mixed statuses apart"` — expect exit 1. This is your before-evidence.
3. Implement criterion 1 (and 4 only if needed).
4. Run section 7's commands; all must pass.
5. Commit everything as ONE commit on the detached head, message starting `fix(fleet-app-root): check-6 pass observation tells mixed statuses apart` (or similar). The commit changes no test file, so no `Test-Change:` trailer is needed.

Advisory size: 1-2 files and under 12 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

First, once: install dependencies with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

Then your only targeted test commands, from your worktree root:

```
akrogon run-check --name u5-worker-errors -- bun test ./.claude/skills/admin-emdash-fleet/test/health-checks.test.ts -t "worker-errors"
akrogon run-check --name u5-health-suite -- bun test ./.claude/skills/admin-emdash-fleet/test/health-checks.test.ts
```

Both must exit 0 after your fix. Any red outside the pre-fix reproduction run is either a repair inside your owned files or a mismatch return — never a test edit.

You never run `akrogon verify` or any `checks` command.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, the before-run red and after-runs green are cited, and your one commit carries all the work. Report back with `hc send` to your parent terminal: the commit id, the `check u5-red-before:` and `check u5-worker-errors:`/`check u5-health-suite:` citation lines, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
