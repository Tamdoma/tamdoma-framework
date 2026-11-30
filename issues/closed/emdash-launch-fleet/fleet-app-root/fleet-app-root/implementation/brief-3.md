# Brief 3: fleet-file input declarations (U3)

## 1. Goal

The backup, schedule-install and register subroutine docs declare their host-absolute fleet file input (and register's fleet_file output) as `type: string`, so handoff schema validation admits paths outside any client repo. Plan decision D9 (declaration parts), brief criterion 3.

## 2. Numbered acceptance criteria

1. `.claude/skills/admin-emdash-fleet/subroutines/phases/backup.md` — frontmatter input `fleet_path`: `type: path` becomes `type: string`. Nothing else in the file changes.
2. `.claude/skills/admin-emdash-fleet/subroutines/phases/schedule-install.md` — frontmatter input `fleet_path`: same one-word flip.
3. `.claude/skills/admin-emdash-fleet/subroutines/phases/register.md` — frontmatter input `EMDASH_FLEET_FILE`: same flip; output `fleet_file`: same flip. Note the file also declares a second output `backup_run_record` with `type: path` — that one is a repo-relative artifact path and stays `type: path`, untouched.
4. `health.md` is NOT yours — a sibling worker owns it in this wave.
5. Planned-test expectation for the staged wave: `bun test ./.claude/skills/admin-emdash-fleet/test/fleet-file-inputs.test.ts` — exactly THREE cases pass: `backup: ...`, `schedule-install: ...` and `register: ...`. The `health:` case is RED because health.md belongs to the sibling worker. That one staged red is the expected planned state, not a mismatch.

## 3. Read-first list

- The three doc files, whole.
- `.claude/skills/admin-emdash-fleet/test/fleet-file-inputs.test.ts` — the planned cases (read-only; you never edit tests).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths you own (edit nothing else):

- `.claude/skills/admin-emdash-fleet/subroutines/phases/backup.md`
- `.claude/skills/admin-emdash-fleet/subroutines/phases/schedule-install.md`
- `.claude/skills/admin-emdash-fleet/subroutines/phases/register.md`

Why string instead of path: the fleet file lives on the host (`/srv/agency/emdash-fleet.yaml`-style), outside every client repo; `type: path` inputs go through repo-relative security validation that refuses host-absolute paths, which is the defect this leaf removes. `type: string` is a valid declared input type for a value consumed as a host path by the script itself.

No chunk must land before you. Worker worktree creation commit: `3932c39de5` (filled by A).

## 5. Do-not, reasons and exceptions

- Do not edit `health.md` or any other file — sibling ownership in the same wave. Exception: none.
- Do not reword descriptions or restructure the frontmatter; the change is exactly the type word. Exception: none.
- Do not write or edit tests. A planned test red beyond the staged expectation of criterion 5 is a mismatch returned to A, never fixed by you. Reason: the leaf's tests are locked; the exception is a revised brief from A authorizing the change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and before returning run `git reset --soft 3932c39de5` and make the unit's one returned commit. To check behavior on the base use a second worktree of the base instead.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn. A harness denial of a command is a formulation problem: re-express it (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. There is no exception to this rule.
- Return a mismatch with evidence (conflicting requirement, actual code/interface, smallest brief correction) instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

Reasons restated: sibling ownership prevents cherry-pick collisions; the one-word flip is the whole locked change; locked tests are the leaf's proof surface; the stash is shared across every worktree; no human answers your commands.

## 6. Ordered steps

1. Read the three files.
2. Make the four one-word flips (criteria 1-3).
3. Run the targeted test command (section 7) and record the staged expectation (criterion 5).
4. Commit everything as ONE commit on the detached head, message starting `fix(fleet-app-root): fleet file inputs declare type string` (or similar). No test files are yours, so no `Test-Change:` trailer is needed.

Advisory size: 3 files and under 10 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

First, once: install dependencies with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

Then your only targeted test command, from your worktree root:

```
akrogon run-check --name u3-fleet-inputs -- bun test ./.claude/skills/admin-emdash-fleet/test/fleet-file-inputs.test.ts
```

It exits 1 with exactly the staged split of criterion 5. A different split — including an unexpected green — is a mismatch return, not a repair task.

You never run `akrogon verify` or any `checks` command.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold, the targeted run shows the staged outcome, and your one commit carries all the work. Report back with `hc send` to your parent terminal: the commit id, the `check u3-fleet-inputs:` citation line, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
