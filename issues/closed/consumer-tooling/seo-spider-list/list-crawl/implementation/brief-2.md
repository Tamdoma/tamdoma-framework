# Sub-brief 2 — list-crawl U3: README --list documentation

## 1. Goal

Implement plan decision D10: document `pull --list` in `integrations/seo-spider/README.md`.

## 2. Acceptance criteria

- The `pull` options list in `integrations/seo-spider/README.md` gains a `--list <file>` entry matching the doc's existing voice: crawls only the URLs in a local file (Screaming Frog list mode); the file is uploaded to the run's `list\` folder; the run's provenance and manifest record the list's base name (`crawl_list`); the run does NOT move `latest.json`; refused when combined with `--skip-crawl`, bare/empty, or when the path is missing, not a file, or empty.
- One sentence in that entry keeps it apart from `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts --url-list` (different tool, unrelated).
- The "Where Crawl Results Go" section stays accurate: `latest.json` line may gain "(not moved by `--list` runs)" or the option text covers it — your choice, one place only.

## 3. Read-first

- `integrations/seo-spider/README.md` — `pull` options list under "Commands" (~line 31).
- `integrations/seo-spider/shared.ts` on the leaf branch only for behavior wording — the interface is `--list <file>` on `pull`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `integrations/seo-spider/README.md` only.
- Shared test resource: none.
- Must land first: nothing (doc text is written against the committed plan wording, not the code).
- Worker worktree created at leaf HEAD `3ec8dfbcc9`.

## 5. Do-not, reasons and exceptions

- Do not touch any `.ts` file or any other doc — shared.ts is U1's, pull.ts is U2's, other docs are unaffected per the plan.
- Do not document behavior the plan does not state (no file format claims — the charting proof records no documented format).
- Never run any `git stash` subcommand — every worktree shares one stash; to set work aside commit WIP then `git reset --soft 3ec8dfbcc9` and make one returned commit.
- Return a mismatch with evidence rather than expanding scope.

Restated: one doc file, plan-stated behavior only, no stash, one returned commit, mismatches go back to A.

## 6. Ordered steps

1. Read the options list and add the `--list` entry.
2. Add the build-redirect-inventory distinction sentence inside that entry.
3. Commit ONE commit `docs(list-crawl): document pull --list` on detached HEAD.

Advisory size: 1 file, under 10 turns.

## 7. Commands

No test command applies (doc-only unit); run no tests.

## 8. Done-when, evidence and report

README updated, one clean commit. Then fill and return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
