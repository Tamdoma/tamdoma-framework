# Sub-brief 2: doc surface updates (unit U2)

Worktree: /home/ivan/.akrogon/worktrees/framework/accept-covered-edits-u2
Created at commit: 0ba213d1f358bfa09136e53e28fc6631745f6544 (leaf HEAD, no prerequisites).

## 1. Goal

Implement plan decision D10: the three human/agent docs name `FRAMEWORK_UPDATE_ACCEPT` as an environment variable (never a flag) and point at the updater's stop output instead of saying every stopped path is overwritten. You own exactly three files: `.claude/skills/admin-factory-update/SKILL.md`, `.claude/docs/commands.md`, `.claude/docs/getting-started.md`. No other file may change in your commit.

## 2. Acceptance criteria

1. `SKILL.md` frontmatter description and `## Flags` name `FRAMEWORK_UPDATE_ACCEPT` as an environment variable that accepts covered edits, exclusive with `--check`.
2. `SKILL.md` `## Stopped runs` says the exit-2 stop output itself names the variable route, the installed commit and the incoming commit, and which paths to accept or seed — pointing to that output and repeating nothing it says verbatim. The dependency-restore paragraph and the `## Transition` section stay as they are.
3. `.claude/docs/commands.md` `/admin-factory-update` section names the variable and points to the stop output; it no longer presents "send the diff, then `--overwrite`" as the whole story for stopped runs.
4. `.claude/docs/getting-started.md` stopped-run paragraph: same pointing, no longer saying every stopped path is overwritten after seeding.
5. None of the three files repeats the full stop text verbatim, and the variable is never written as a command-line flag (`--accept` must not appear as a documented route anywhere in these files).

## 3. Read-first list

- `.claude/skills/admin-factory-update/SKILL.md` — the whole file (about 40 lines).
- `.claude/docs/commands.md` lines 19-27 — the `/admin-factory-update` section.
- `.claude/docs/getting-started.md` lines 85-110 — the update section.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-covered-edits/accept-covered-edits/plan.md` — decisions D6 and D10 only.
- `ponytail.md` in the implement-issue skill folder (~/.pi/agent/skills/implement-issue/ponytail.md).

## 4. Change list and needed interfaces

The factual ground you write against (do not invent beyond this):

- `FRAMEWORK_UPDATE_ACCEPT=<json file>` is an environment variable, never a flag, because an installed pre-leaf updater refuses unknown flags before handing the run to the incoming release; the variable passes through.
- The file is a JSON list of `{"path": "<path>", "reason": "<why the release covers it>"}` entries, written outside the consumer repository.
- Only local edits the release already covers may be accepted; shared-root stops are never acceptable. Uncovered edits keep the seed-then-`--overwrite` route; `--overwrite` combines with the variable (accepted paths recorded under `Took the release for covered local edits:`, the rest under `Overwrote local edits:`).
- On exit 2 with local edits listed, the stop output itself prints the variable route and both commits and is the authoritative instruction; docs point at it.

`SKILL.md` shape guidance: keep the frontmatter keys; extend the description with one sentence. `## Flags` gains one bullet for the variable (worded as an environment variable, e.g. starting `FRAMEWORK_UPDATE_ACCEPT (environment variable, not a flag):`). `## Stopped runs` first paragraph becomes: exit 2 prints the owned paths changed since the installed release; read the stop output itself — it names the variable route, the installed and incoming commits, and what to accept or seed. Do not paste the text. The list-includes-consumer-files sentence may stay if still accurate (it is: `--overwrite` takes the release version of those too).

`commands.md`: adjust the Flags paragraph minimally — name the variable and the stop output, keep `--check`/`--overwrite` descriptions accurate (`--overwrite` still completes a stopped run and records overwritten edits).

`getting-started.md`: the sentence "if the run stops with a local-edit list, send the diff with `/seed-issue`, then rerun with `--overwrite`" becomes pointing: the stop output itself names the accept route for edits the release already covers and the seed route for the rest.

Chunks that must land first: none. Paths owned: the three files above. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not repeat the stop text verbatim in any file: the design requires docs to point, not copy, so the output stays the single source; no exception.
- Do not document an `--accept` flag or any command-line form: there is none by design, and inventing one would mislead every consumer agent; no exception.
- Do not touch `## Transition` or the dependency-restore paragraph in SKILL.md: they are unrelated accurate content; no exception.
- Do not edit any other doc, including `.claude/docs/llm-context.md`: plan D13 judges its one-line mention accurate; the exception is a revised brief.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand, because every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 0ba213d1f358bfa09136e53e28fc6631745f6544` and make the unit's one returned commit.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; an undeclared value you need is a mismatch. The reason is no human answers a seat's command; there is no exception.
- Restated: no verbatim stop text because the output is the single source (no exception); no invented flag because none exists (no exception); unrelated sections untouched because the diff stays minimal (no exception); unattended commands because no human is present (no exception); no stash because the stash is shared (replacement: WIP commit + soft reset).

## 6. Ordered steps

1. Read the three files and plan D6/D10.
2. Edit `SKILL.md` (description, `## Flags`, `## Stopped runs`). Criteria 1, 2.
3. Edit `commands.md` and `getting-started.md`. Criteria 3, 4.
4. Run the checks in section 7.
5. Commit once with message `docs(accept-covered-edits): name FRAMEWORK_UPDATE_ACCEPT in the update docs` (or equivalent accurate wording).

Advisory size: three files, under 15 turns.

## 7. Commands

- `akrogon run-check --name u2-docs-check -- sh -c 'grep -l FRAMEWORK_UPDATE_ACCEPT .claude/skills/admin-factory-update/SKILL.md .claude/docs/commands.md .claude/docs/getting-started.md | wc -l | grep -q "^3$" && ! grep -q -- "--accept" .claude/skills/admin-factory-update/SKILL.md .claude/docs/commands.md .claude/docs/getting-started.md'`

That is your only test command; never `akrogon verify`.

## 8. Done-when, evidence and report

The three files edited per the criteria, the section-7 command green, one commit on top of `0ba213d1f358bfa09136e53e28fc6631745f6544` touching only the three files. Cite the printed `check <label>: <exit> <path>` line in your report. Return the commit id and fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
