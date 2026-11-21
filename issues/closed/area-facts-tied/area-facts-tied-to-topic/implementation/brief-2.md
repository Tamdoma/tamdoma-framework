# Brief 2: location-page location-intro slot (U2, D2)

## 1. Goal

Reword the `location-intro` template slot in `.claude/skills/write-content/subroutines/units/location-page.md` so it asks for area facts tied to the page subject per writer-brief § 5, not free area context. Plan decision D2.

## 2. Numbered acceptance criteria

1. Line 175 `[Area context from `inputs.area_facts`]` becomes `[Area facts from `inputs.area_facts` tied to the page subject, per writer-brief § 5]` (equivalent wording accepted; it must name tied-to-subject and writer-brief § 5).
2. Lines 58 (purpose line), 118 (input line `- `inputs.area_facts`: Area rows ...`), 184 (**Area rows:** sourcing rule) and 241 (validation line) stay byte-identical. No other line changes.
3. The planned test `.claude/hooks/tests/research-route.test.ts` (pins `inputs.area_facts` in this file) stays green.

## 3. Read-first list

- `.claude/skills/write-content/subroutines/units/location-page.md` lines 110-190, 241.
- `.claude/skills/write-content/libraries/writer-brief.md` § 5 (another worker adds the tie paragraph there; you only point to it).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owned path: `.claude/skills/write-content/subroutines/units/location-page.md` only.
- Prerequisites: none. Shared test resource: none.
- Worktree created at commit: 67719bec063763f27bf95d2e6abd4a167984019b, path `/home/ivan/.akrogon/worktrees/framework/area-facts-tied-to-topic-u2`.

## 5. Do-not, reasons and exceptions

- Do not change the purpose line, the input line, the "Area rows" rule or the validation line. Reason: design keeps the sourcing rule true and writer-follows-spec #721 rewrites the templates; a hook test pins the input line. Exception: none.
- Do not touch any file outside your owned path. Reason: the other two wave-1 units own the other files. Exception: none; return a mismatch to A with evidence.
- Do not restate or change any sourcing rule ("Facts only from records", "Area rows", "Every area claim comes from an `inputs.area_facts` row"). Reason: design Q1 keeps the new rule separate so a later rewrite of the area rule does not cover it.
- Do not write or edit any test. Reason: the design binds "no test pins the new wording". Exception: none; a test that goes red returns a mismatch.
- Do not add a script check on page prose or a count/keyword match for "tied". Reason: the tie is a model choice (standing-design model-choice line).
- Never run any `git stash` subcommand. Reason: every worktree shares one stash. To set work aside, make a WIP commit; before returning, `git reset --soft <creation commit>` and make the one returned commit.
- If the brief conflicts with the file you find, return a mismatch with evidence and the smallest brief correction instead of changing scope.
Reasons and exceptions restated: owned-path only (sibling units), no sourcing-rule change (Q1), no tests (design), no prose check (model choice), no stash (shared stack), mismatch instead of scope change (exception: a revised brief from A).

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit line 175 only (criterion 1).
3. Run the section 7 commands (criteria 2-3); `git --no-pager diff` shows one changed line.
4. Commit once: `docs(write-content): ask location-intro for tied area facts (#724)`.

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `akrogon run-check --name u2-research-route -- bun test ./.claude/hooks/tests/research-route.test.ts`
- `akrogon run-check --name u2-render -- bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 .claude/hooks/tests/fixtures/client-voice-spine/local/recording/05-s5-write-1/handoff.json --page 3`

## 8. Done-when, evidence and report

Done when criteria 1-3 hold. Cite both `check <label>: <exit> <path>` lines, paste the one-line diff, return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
