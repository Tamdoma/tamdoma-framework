# Brief 3: wireframe docs state the area rule and the new brief fields (U3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-briefs-name-their-area-u3`, created at commit `3367b876c` (the leaf's test commit).

## 1. Goal

Every doc that states the `local-area` rule names the widened page set. The contracts say what assembly now writes on a page brief. Plan decision D6 and the Docs checklist (`plan.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-briefs-name-their-area/page-briefs-name-their-area/`).

## 2. Numbered acceptance criteria

1. `.claude/skills/arch-create-wireframe/kit/contracts.md` §Local Area (line ~200) says:
   - Every stem holding a `city_service` page or a page whose route facts hold `area` holds `local-area`, else the gate fails `AREA_SECTION_MISSING`.
   - On a page whose route facts hold `area`, assembly appends one topic, `Local facts about <area>, this page's own area`, at the end of that page brief's `local-area` `required_topics`. Its source is the section's own page source.
   - Pages without `area` and the stem brief get no such topic.

   The existing sentences about the `<office>` literal and per-office resolution stay.
2. `kit/contracts.md` §Briefs page brief YAML block gains these lines after `office: <office>`, each copied from route facts by assembly: `page_role: <page_role>`, `services: [<service>, ...]` and `area: <area>          # pages whose route facts hold one`. A short sentence below the block, or in the existing paragraph, says they are copied from route facts.
3. The same widened page set ("a `city_service` page or a page with an area") replaces the old one in:
   - `kit/process-wireframing.md:59` (checklist line).
   - `subroutines/finalize/pool-stems.md:62`.
   - `subroutines/finalize/section-traceability.md:52` (the `AREA_SECTION_MISSING` row).
   - `subroutines/definition/section-skeleton.md:24`.
4. No other wording changes. Grep `city_service` under `.claude/skills/arch-create-wireframe` after editing, and confirm no other line still states the `local-area` rule with the old page set alone.

## 3. Read-first list

- The five files above, around the named lines.
- `kit/contracts.md` §Route Facts (73) for the field names.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

Write in the existing style: short, plain, declarative sentences, no new headings.

## 4. Change list and needed interfaces

- The five docs.
- Owned paths: those five files only.
- Prerequisites: none. No shared test resource. U1 and U2 run in parallel in other worktrees.

## 5. Do-not, reasons and exceptions

- Do not edit code, tests, fixtures or any other doc. Sibling units own them, and the plan names only these five docs.
- Do not touch the write-content docs. Step 5b and the writer rule belong to other leaves (area-facts-follow-the-place, #722).
- Do not restate the rule's derived lists, or record modification history. Docs describe current state.
- Never run any `git stash` subcommand. Every worktree shares one stash. To set work aside, make a WIP commit. Before returning, `git reset --soft 3367b876c` and make one commit for the unit.
- Return a mismatch with evidence instead of changing scope. The exception is a revised brief from A.

Reasons and exceptions restated: other paths belong to sibling units or other leaves, docs state current state only, and the stash is shared (WIP commit plus soft reset instead). Scope changes go back to A as a mismatch, and only a revised brief authorizes them.

## 6. Ordered steps

1. Edit `kit/contracts.md` (criteria 1-2).
2. Edit the four subroutine and kit lines (criterion 3).
3. Grep check (criterion 4).
4. Commit once: `docs(wireframe): local-area rule covers pages with an area; page briefs carry page_role, services, area`. Do not add a co-author line.

Advisory size: 5 files and under 20 turns.

## 7. Commands

- `akrogon run-check --name u3-grep -- grep -rn "city_service" .claude/skills/arch-create-wireframe --include=*.md`

No test command. Docs have no runner here.

## 8. Done-when, evidence and report

Done when the five docs say the widened rule and the new fields, the grep shows no stale rule line, and one commit holds the five files. Keep output only through `akrogon run-check` and cite each `check <label>: <exit> <path>` line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
