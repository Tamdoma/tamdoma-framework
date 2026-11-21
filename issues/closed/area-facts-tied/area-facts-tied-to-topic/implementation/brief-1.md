# Brief 1: writer-brief § 5 area-facts paragraph (U1, D1)

## 1. Goal

Add one separate paragraph to `.claude/skills/write-content/libraries/writer-brief.md` § 5 telling every write-content writer how to use `inputs.area_facts` rows, citing lock #724. Plan decision D1. Operator words (#724): "area facts have to be tied into the content so they're not sticking out on their own. They have to be in the context of the main topic of the page."

## 2. Numbered acceptance criteria

1. § 5 keeps its existing paragraph byte-identical, and a new paragraph follows it, opened so it reads as its own rule and citing lock #724 (e.g. opening "**Area rows tie to the page topic (lock #724).**").
2. The paragraph states each of these points by meaning:
   a. an `inputs.area_facts` row is used only where it bears on the page's main topic: what it tells a reader with this page's problem, or about doing this work in this place;
   b. a grammatical bridge that sets the service name beside a founding date or name origin is not a tie;
   c. the tie adds no claim about the place beyond the row and the records;
   d. a row that cannot be tied truthfully is left out, and its id and a short reason go under Open in Handoff Notes; a folder row has no id, so its entry names its place and `source_path`;
   e. whether a fact flatters the place is not the test;
   f. it binds research and folder rows in every section and unit type; a folder row's text is still used as written, the rule decides only whether and where it sits;
   g. a section whose rows are all left out is written from what the records give, with no invented local fact.
3. It restates no sourcing rule.
4. No other line of the file changes.

No planned test touches this unit.

## 3. Read-first list

- `.claude/skills/write-content/libraries/writer-brief.md` (whole file, note § 5 at lines 27-29 and the house style: short plain sentences).
- `.claude/skills/write-content/kit/contracts.md` area_facts shape (search `area_facts:`) and line ~335 (Handoff Notes sections: Completed, Decisions, Open).
- Pattern to copy: the existing § 5 paragraph's tone.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owned path: `.claude/skills/write-content/libraries/writer-brief.md` only.
- Prerequisites: none. Shared test resource: none.
- Worktree created at commit: 67719bec063763f27bf95d2e6abd4a167984019b, path `/home/ivan/.akrogon/worktrees/framework/area-facts-tied-to-topic-u1`.

## 5. Do-not, reasons and exceptions

- Do not touch any file outside your owned path. Reason: the other two wave-1 units own the other files. Exception: none; return a mismatch to A with evidence.
- Do not restate or change any sourcing rule ("Facts only from records", "Area rows", "Every area claim comes from an `inputs.area_facts` row"). Reason: design Q1 keeps the new rule separate so a later rewrite of the area rule does not cover it.
- Do not write or edit any test. Reason: the design binds "no test pins the new wording". Exception: none; a test that goes red returns a mismatch.
- Do not add a script check on page prose or a count/keyword match for "tied". Reason: the tie is a model choice (standing-design model-choice line).
- Never run any `git stash` subcommand. Reason: every worktree shares one stash. To set work aside, make a WIP commit; before returning, `git reset --soft <creation commit>` and make the one returned commit.
- If the brief conflicts with the file you find, return a mismatch with evidence and the smallest brief correction instead of changing scope.
Reasons and exceptions restated: owned-path only (sibling units), no sourcing-rule change (Q1), no tests (design), no prose check (model choice), no stash (shared stack), mismatch instead of scope change (exception: a revised brief from A).

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit writer-brief.md § 5: add the paragraph (criteria 1-4). Keep it to one paragraph, plain sentences.
3. Run the command in section 7 and confirm the paragraph appears inside the `## Library: libraries/writer-brief.md` block.
4. Commit once: `docs(write-content): tie area rows to the page topic (#724)`.

Advisory size: 1 file, under 6 turns.

## 7. Commands

`akrogon run-check --name u1-render -- bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 .claude/hooks/tests/fixtures/client-voice-spine/local/recording/05-s5-write-1/handoff.json --page 2`

## 8. Done-when, evidence and report

Done when criteria 1-4 hold and the render shows the paragraph. Cite the `check u1-render: <exit> <path>` line and paste the paragraph as rendered. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
