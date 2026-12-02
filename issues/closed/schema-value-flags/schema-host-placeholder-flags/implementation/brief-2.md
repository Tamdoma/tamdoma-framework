# Brief 2: schema-review triage row names foreign-host and placeholder-value

## 1. Goal

Implement plan decision D10 for unit U2 of leaf schema-host-placeholder-flags: the `schema-review` warning row in `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` names `foreign-host` and `placeholder-value` beside the existing four flags, so a triage run never meets an unknown rule name.

## 2. Acceptance criteria

1. The Rule Table row whose pattern starts "a `self-rating`, `hours-conflict`, `incomplete-entity`, or `ambiguous-main-entity` flag" lists `foreign-host` and `placeholder-value` in the same backticked series as the existing four rule names.
2. Nothing else in the row changes: severity stays `warning`, fixability stays `review-needed`, the guidance cell and the unplaced-row entry stay byte-identical.
3. No other row, table or file changes.

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — the Rule Table, the `schema-review` rows.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns exactly one path: `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`, one table cell in one row.

- Chunks that must land first: none. Consumes no other unit's output. No shared test resource. Independent of unit 1 by design (flags and row ship in one leaf; this unit's edit does not read U1's code).
- Worktree created at commit `d521784a0607a27c21dba22b3895f573d51380c1`.
- No interfaces. There is no mechanical test for this criterion by design (model-choice form): the reviewing seat reads the row.

## 5. Do-not, reasons and exceptions

- Do not edit any other file or any other row: the leaf's scope is this one pattern cell. Exception: none.
- Do not write or edit any test: none is planned. Exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft d521784a0607a27c21dba22b3895f573d51380c1` and make the unit's returned commit once. Exception: none.
- Run commands unattended: write no command that waits on a human, no poll or sleep loop. Re-express a harness denial of a command inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. No human answers a seat's command, and you read only this brief, so this rule reaches you only here; there is no exception.
- Restated: scope holds to one cell because flags and the triage row ship together per the locked design and nothing else enumerates the rules; the stash ban protects parallel workers; commands run unattended because no human is present.

## 6. Ordered steps

1. Read the `schema-review` rows in the Rule Table.
2. Edit the warning row's pattern cell to add `` `foreign-host` `` and `` `placeholder-value` `` in the backticked series (keep the existing wording style, e.g. "a `self-rating`, `hours-conflict`, `incomplete-entity`, `ambiguous-main-entity`, `foreign-host`, or `placeholder-value` flag" — match the cell's existing grammar).
3. Verify the diff touches only that one cell: `git diff` shows one row's line changed.
4. Commit once with message `docs(schema-host-placeholder-flags): schema-review triage row names foreign-host and placeholder-value`.

Advisory size: 1 file, under 6 turns. Clearly beyond: mismatch with evidence.

## 7. Commands

None. This unit has no targeted test command by design; run no test suite. You may verify with `git diff` and `grep` only.

## 8. Done-when, evidence and report

Done when: the one-cell edit is committed on top of `d521784a06` in your worktree, and your report pastes the changed table row in full.

Report with `hc send` to your parent terminal:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <full commit id>
