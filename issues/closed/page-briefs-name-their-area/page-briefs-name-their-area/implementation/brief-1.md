# Brief 1: page brief fields and the area topic (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-briefs-name-their-area-u1`, created at commit `3367b876c` (the leaf's test commit).

## 1. Goal

Each page brief carries `page_role`, `services` and `area` copied from its route facts. On a page whose route facts hold `area`, the page brief's `local-area` section ends with one topic naming that area. Plan decisions D1 and D2 (`plan.md` in the leaf folder `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-briefs-name-their-area/page-briefs-name-their-area/`).

## 2. Numbered acceptance criteria

1. `PageBrief` (type) and `PAGE_BRIEF` (strict shape) in `.claude/skills/_shared/libraries/wireframe/wireframe.ts` gain optional `page_role?: string`, `services?: string[]` and `area?: string`, placed after `office`. The shape uses `page_role: optional(text)`, `services: optional(list(text))` and `area: optional(text)`.
2. `assemble-wireframes.ts` writes on every page brief, after `office`: `page_role: page.page_role`, `services: page.services` (may be `[]`), and `...(page.area === undefined ? {} : { area: page.area })`.
3. On a page whose route facts hold `area`, the page brief's entry with `section_id === 'local-area'` gets one more entry at the end of `required_topics`: `{ topic: \`Local facts about ${page.area}, this page's own area\`, source: <that entry's own source> }`. This covers both the sidecar section (from `pageSection`) and an operator-added section (from `operatorSection`): do it as one `.map` over the built `required_sections` array. The text is a literal contract. Keep it exactly as written.
4. Pages without `area` get no such topic. The stem brief never gets it. Each page's values come from that `page`, never from a stem member.
5. Proof: the planned tests `[wf-a1]` and `[wf-a2]` in `.claude/hooks/tests/ia-spine.test.ts` pass. `[wf-a2]` also needs U2's gate change. Without it, its last part (the gate exiting 1) stays red in your worktree, which is expected. Report it, but don't fix it. `[wcp-a1]` and the recorded replays stay red until U4 regenerates recordings, which is also expected.

## 3. Read-first list

- `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts`:
  - `:50` `PageView`.
  - `:135-170` `officeRef` and `pageSection`.
  - `:194-284` the per-page loop and the `PageBrief` literal at `:268`. Copy the pattern of the existing `...(page.office === undefined ? {} : { office: page.office })` spread.
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts`:
  - `:77-86` `PageBrief`.
  - `:113-124` `RouteFactsPage` (`page_role: string`, `services: string[]`, `area?: string`).
  - `:175-193` `PAGE_BRIEF`.
- The new tests `[wf-a1]` and `[wf-a2]`, and the helpers `twoAreaSet` and `areaTopicsOf`, in `.claude/hooks/tests/ia-spine.test.ts`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `wireframe.ts`: the type and shape fields (criterion 1).
- `assemble-wireframes.ts`:
  - Add a `const LOCAL_AREA = 'local-area';` next to `OFFICE_SEGMENT`.
  - In the `PageBrief` literal, add the three fields after `office`.
  - Map the `required_sections` array to append the area topic (criteria 2-4).
- Owned paths: those two files only.
- Prerequisites: none. No shared test resource. Sibling units U2 (gate) and U3 (docs) run in parallel in other worktrees.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture. The planned tests are A's. If one is wrong or stays red once your code is correct, return a mismatch with the failing output.
- Do not touch `verify-section-traceability.ts`, `kit/contracts.md`, other docs or the ia-spine recordings. U2, U3 and U4 own them, and an edit here would conflict at cherry-pick.
- Do not change `pageSection`'s source logic or `officeRef`. They come from the landed page-sources leaf, and the area topic only reads their result.
- Do not add the topic to the stem brief. Pages without a brief read the stem brief, so it must not carry one page's area.
- Never run any `git stash` subcommand. Every worktree shares one stash, and a pop can lift a sibling worker's edit. To set work aside, make a WIP commit. Before returning, `git reset --soft 3367b876c` and make one commit for the unit.
- Return a mismatch with evidence instead of changing scope or an interface. The exception is a revised brief from A.

Reasons and exceptions restated: tests and fixtures are A's (mismatch instead), other paths belong to sibling units (cherry-pick conflicts), the source logic is landed work, the stem brief is shared by brief-less pages, and the stash is shared across worktrees (WIP commit plus soft reset instead). Scope changes go back to A as a mismatch, and only a revised brief authorizes them.

## 6. Ordered steps

1. Install dependencies in the worktree: `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `wireframe.ts` (criterion 1).
3. Edit `assemble-wireframes.ts` (criteria 2-4).
4. Run the commands in section 7. `[wf-a1]` must pass. `[wf-a2]` may fail only at the gate exit (expected 1, received 0).
5. Commit once: `feat(wireframe): page briefs carry page_role, services, area and the area topic`. Do not add a co-author line.

Advisory size: about 2 files and under 10 turns.

## 7. Commands

- `akrogon run-check --name u1-wf-a1 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'wf-a1|wf-a2'`
- `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

Done when `[wf-a1]` passes, `[wf-a2]` fails only at the gate exit, `skills:typecheck` is green, and one commit holds the two files. Keep output only through `akrogon run-check` and cite each `check <label>: <exit> <path>` line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
