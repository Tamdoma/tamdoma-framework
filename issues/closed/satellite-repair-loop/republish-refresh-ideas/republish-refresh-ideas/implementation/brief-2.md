# Worker brief U2: runbook and SKILL.md refresh docs

Worktree: `/home/ivan/.akrogon/worktrees/framework/republish-refresh-ideas-u2` (created at leaf commit `17bf8051d6`).
You own exactly two files: `.claude/workspaces/seo/satellite-network/runbook.md` and `.claude/skills/admin-satellite-republish/SKILL.md`. Edit no other file.

## 1. Goal

Document the republish `--refresh` route so the operator docs match the new producer (done-criterion 5 of the leaf brief). Plan decision: runbook Rework row names the route — optional recorded-network citations and topic-facts refresh (existing steps), republish with refresh, then plain blueprint entry with no `--at` — and says the angle adds no facts.

## 2. Numbered acceptance criteria

1. `runbook.md` `## Rework` defect table holds a new row whose defect cell names operator-requested refresh rewrites of named live pages and whose entry-phase cell gives the route: optional recorded-network citations and topic-facts refresh first (the existing steps), then `/satellite-republish` with `--refresh <slug> --angle <text>` pairs, then plain blueprint entry with no `--at`; the row states that the angle adds no facts.
2. `runbook.md` line 42 command-table row for `/satellite-republish` no longer says `no ideas`; it says refresh pairs append pending refresh ideas to the opened or already-open entry.
3. `SKILL.md` step 3 no longer says the entry is added `with no ideas`; it documents the pairs behavior and names the new halt codes `REPUBLISH_REFRESH_SLUG_UNKNOWN`, `REPUBLISH_REFRESH_ANGLE_BLANK`, `REPUBLISH_REFRESH_PENDING`, `REPUBLISH_REFRESH_DUPLICATE`.
4. `SKILL.md` `## Input` documents the optional repeatable `--refresh <slug> --angle <text>` pairs.
5. `SKILL.md` frontmatter description mentions the refresh idea behavior (it currently says nothing about ideas; keep it accurate and brief).
6. Tone matches the existing rows: dense, factual, no marketing. No other rows, lines or files change.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/runbook.md` — line 42 command row, `## Rework` section (lines 63-77), line 47/53 rows for style.
- `.claude/skills/admin-satellite-republish/SKILL.md` — frontmatter, Input, Process step 3.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — work rules.

## 4. Change list and needed interfaces

- runbook.md: two edits (command row line 42; one new Rework row).
- SKILL.md: three edits (frontmatter description sentence, Input list, Process step 3).

Reference for behavior (read-only): `.claude/skills/admin-satellite-republish/scripts/republish.ts` in the leaf worktree `/home/ivan/.akrogon/worktrees/framework/republish-refresh-ideas` — do NOT copy from it verbatim; it is being implemented concurrently, so describe only what this brief states: repeatable `--refresh <slug> --angle <text>` pairs, one pending refresh idea per pair appended to the opened or already-open update-cycle entry, hash-bound to the page's current body, halts naming the four codes before any ledger write.

Shared test resource: none. Prerequisite units: none. Worktree creation commit: `17bf8051d6`.

## 5. Do-not, reasons and exceptions

- Do not edit any other file, test or script. Exception: none.
- Do not restructure the tables or rewrap unrelated lines — minimal diff. Exception: none.
- Never run any `git stash` subcommand: every worktree shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and before returning run `git reset --soft 17bf8051d6` and make the unit's one returned commit.
- Run commands unattended: no prompts, no poll or sleep loops; re-express harness denials inside the same grant; when nothing answers, return a mismatch with the denial text verbatim. Reason: no human answers; exception: none.
- Return a mismatch with evidence instead of changing scope; exception: a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the two files end to end.
2. Edit runbook.md command row line 42 and add the Rework row (criteria 1-2).
3. Edit SKILL.md frontmatter description, Input and step 3 (criteria 3-5).
4. Re-read your diff: confirm no unrelated line changed (criterion 6).
5. Commit with message `docs(republish): refresh pair route in runbook and skill` (or similar), one commit.
6. Fill the section 8 report and return it with the commit id.

Advisory size: 2 files, under 10 turns.

## 7. Commands

No test commands — docs only. You may use `git --no-pager diff` to review your work.

## 8. Done-when, evidence and report

All acceptance criteria met, the diff shown limited to the two files, one commit on the worktree HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
