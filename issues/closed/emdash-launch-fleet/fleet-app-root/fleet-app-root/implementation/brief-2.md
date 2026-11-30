# Brief 2: check 6 allowlist and health.md (U2)

## 1. Goal

Health check 6 (`checkWorkerErrors`) fails only on invocation statuses outside `success` and `clientDisconnected`, and `health.md` tells the truth about check 6, the `EMDASH_TOKEN` source, and the `fleet_path` input type. Plan decisions D5, D9 (health parts), plus the criterion-3 type flip for health.md.

## 2. Numbered acceptance criteria

1. In `.claude/skills/admin-emdash-fleet/scripts/libraries/health-checks.ts`, the `checkWorkerErrors` filter line currently reads exactly:

```ts
const failing = groups.filter((group) => group.dimensions?.status !== "success" && (group.sum?.requests ?? 0) > 0);
```

Change it to fail when the status is neither `success` nor `clientDisconnected` with `sum.requests > 0` — one minimal edit, the allowlist added to the same filter. A missing/undefined `dimensions.status` must still fail (it is neither). Nothing else in the file changes: the pass message, the observed format and the zero-request guard stay as they are.

2. In `.claude/skills/admin-emdash-fleet/subroutines/phases/health.md`:
   a. Frontmatter: the `fleet_path` input `type: path` becomes `type: string` (it is a host-absolute path outside any repo, which `type: path` validation refuses).
   b. Check 6's line currently says `Any non-\`success\` group with \`sum.requests > 0\` fails.` — rewrite it to say exactly what the code now does: any group whose status is outside `success` and `clientDisconnected` with `sum.requests > 0` fails, because `clientDisconnected` is a visitor closing the tab, not an error.
   c. The paragraph saying each child `loads its own credentials from the client repo's .env — including EMDASH_TOKEN, which is per site` must name `<appRoot>/.env` for the token: health-site reads `EMDASH_TOKEN` from the site app root's `.env` (`repo_root` joined with `worker.repo_subdirectory`), where launch writes it, never from the process environment. Keep the rest of the paragraph's meaning.

3. Planned-test expectations for the staged wave:
   - `bun test ./.claude/skills/admin-emdash-fleet/test/health-checks.test.ts -t "worker-errors"` — ALL worker-errors cases pass, including `clientDisconnected groups pass beside success groups`.
   - `bun test ./.claude/skills/admin-emdash-fleet/test/fleet-file-inputs.test.ts` — exactly ONE case passes: `health: an absolute out-of-repo fleet_path validates`. The backup, schedule-install and register cases are RED because those docs belong to another unit landing in the same wave. Those three staged reds are the expected planned state, not a mismatch.

## 3. Read-first list

- `.claude/skills/admin-emdash-fleet/scripts/libraries/health-checks.ts` — `checkWorkerErrors` and its neighbors; copy the existing style.
- `.claude/skills/admin-emdash-fleet/subroutines/phases/health.md` — the whole file before editing.
- `.claude/skills/admin-emdash-fleet/test/health-checks.test.ts` — the worker-errors cases (read-only; you never edit tests).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths you own (edit nothing else):

- `.claude/skills/admin-emdash-fleet/scripts/libraries/health-checks.ts` — the one filter line only.
- `.claude/skills/admin-emdash-fleet/subroutines/phases/health.md` — all of it.

For context: `workersInvocationsAdaptive` groups carry `dimensions.status` (a string like `success`, `clientDisconnected`, `scriptThrewException`) and `sum.requests`. Real 7-day account data: success 89017, clientDisconnected 73, scriptThrewException 6.

No chunk must land before you. Worker worktree creation commit: `3932c39de5` (filled by A).

## 5. Do-not, reasons and exceptions

- Do not touch any other line of `health-checks.ts` — check order, other checks, messages and shapes belong to standing behavior. Exception: none.
- Do not touch `backup.md`, `schedule-install.md` or `register.md` — they belong to a sibling worker editing in parallel; a shared file would collide at cherry-pick time. Exception: none.
- Do not write or edit tests. A planned test red beyond the staged expectations of criterion 3 is a mismatch returned to A, never fixed by you. Reason: the leaf's tests are locked; the exception is a revised brief from A authorizing the change.
- Do not broaden the allowlist beyond `success` and `clientDisconnected`, and do not special-case zero-request groups differently than the existing `sum.requests > 0` guard already does. The allowlist is the locked design: real error statuses must keep alerting. Exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and before returning run `git reset --soft 3932c39de5` and make the unit's one returned commit. To check behavior on the base use a second worktree of the base instead.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn. A harness denial of a command is a formulation problem: re-express it (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. There is no exception to this rule.
- Return a mismatch with evidence (conflicting requirement, actual code/interface, smallest brief correction) instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

Reasons restated: the one-line filter is the whole leaf behavior for check 6; sibling ownership prevents cherry-pick collisions; locked tests are the leaf's proof surface; the narrow allowlist is what keeps real error statuses alerting; the stash is shared across every worktree; no human answers your commands.

## 6. Ordered steps

1. Read `health-checks.ts` and `health.md` fully.
2. Edit the filter line (criterion 1).
3. Edit `health.md` (criterion 2a, 2b, 2c).
4. Run both targeted test commands (section 7) and record the staged expectations (criterion 3).
5. Commit everything as ONE commit on the detached head, message starting `fix(fleet-app-root): check 6 allows clientDisconnected and health.md names app-root token and string fleet path` (or similar). No test files are yours, so no `Test-Change:` trailer is needed.

Advisory size: 2 files and under 15 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

First, once: install dependencies with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

Then your only targeted test commands, from your worktree root:

```
akrogon run-check --name u2-worker-errors -- bun test ./.claude/skills/admin-emdash-fleet/test/health-checks.test.ts -t "worker-errors"
akrogon run-check --name u2-fleet-inputs -- bun test ./.claude/skills/admin-emdash-fleet/test/fleet-file-inputs.test.ts
```

The first must exit 0. The second exits 1 with exactly the staged split of criterion 3. A different split — including an unexpected green — is a mismatch return, not a repair task.

You never run `akrogon verify` or any `checks` command.

## 8. Done-when, evidence and report

Done when criteria 1-2 hold, both targeted runs show the staged outcomes, and your one commit carries all the work. Report back with `hc send` to your parent terminal: the commit id, both `check u2-*:` citation lines, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
