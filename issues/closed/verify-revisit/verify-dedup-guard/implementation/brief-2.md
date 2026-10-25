# Sub-brief 2: testing.md merge-owner duty

## 1. Goal

Add the merge-owner run-cost duty to `.claude/guides/testing.md` beside the Cheaper-proof rule (plan D6; leaf brief criterion 3; lanes-and-guard fork 2a).

## 2. Numbered acceptance criteria

1. `.claude/guides/testing.md` states, beside the existing Cheaper-proof rule, that at each merge the merge owner reads the completed run's slowest scripts and new `akrogon flaky` entries, and records any new cost or flip with its log in the merge report.
2. The existing Cheaper-proof rule text is unchanged; no cost table or seconds ceiling is added (rejected in design 2a).
3. `bun test ./.claude/hooks/tests/verify-aliases.test.ts` from the worktree root passes the already-written test `testing.md assigns the merge owner a run-cost and flaky duty` (it greps the doc for `merge owner` (case-insensitive), `slowest`, `akrogon flaky`, `merge report`). You write and edit no test.

## 3. Read-first list

- `.claude/guides/testing.md` — the whole file is ~5 lines; match its flat-heading prose style.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/guides/testing.md` only.
- Must land first: nothing (wave 1).
- Shared test resource: none.
- Add a short subsection (e.g. `## Merge-cost duty` in the file's own `##`-heading style) or a paragraph beside the Cheaper-proof rule carrying the duty verbatim in meaning. Natural prose; no invented lint config, no table.

## 5. Do-not, reasons and exceptions

- Do not add a kept-cost table, seconds ceiling, or scheduled reader — all rejected in the locked design; adding one is a mismatch.
- Do not touch `package.json` or any test — the sibling unit owns package.json; tests are locked.
- Do not rewrite the existing paragraphs — append only.
- If your prose cannot satisfy the test's four greps without distorting meaning, return a mismatch rather than stuffing keywords.

Restated: scope is one new duty paragraph in testing.md; anything else is a mismatch back to A.

## 6. Ordered steps

1. Read `.claude/guides/testing.md`; append the duty section (criteria 1–2).
2. Run `akrogon run-check --name u2-doc -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` and confirm the `testing.md` test passes (the three package.json-dependent tests in the file may still fail; those belong to the sibling unit).
3. Commit `.claude/guides/testing.md` alone.

Advisory size: 1 file, under 8 turns.

## 7. Commands

`akrogon run-check --name u2-doc -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` — success = the `testing.md` test passes.

## 8. Done-when, evidence and report

Done when criteria 1–3 hold on your commit. Keep output via `akrogon run-check` and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
