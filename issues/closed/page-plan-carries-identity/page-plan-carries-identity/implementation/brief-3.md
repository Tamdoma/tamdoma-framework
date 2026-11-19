# Brief 3: U3, compositions prose (D8)

## 1. Goal

The compositions page planner gets each page's `type` and `page_type` from the stamped page plan (`page-plan.yaml`), through a `page_plan_path` input, instead of from the IA tree columns. The skill declares that input for the website variant, and the three website blueprints pass it. This is leaf criterion 5, read by the reviewing seat. Decision D8 is in `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-plan-carries-identity/page-plan-carries-identity/plan.md`.

Each plan entry now carries these stamped keys:
- `route`
- `name` (tree column 1)
- `type` (the TYPE column)
- `page_type` (the pageType column)
- `keyword` (quotes removed, `-` for none)
- `tree_parent` (absent on root rows)

## 2. Numbered acceptance criteria

1. `design-create-compositions/subroutines/prep/page-planner.md`:
   - The frontmatter website variant (`when: blueprint: local-business-website ...`) has `page_plan_path` (type path) among `required`, described as the stamped page plan.
   - The Input table has a `page_plan_path` row, "Yes on the website blueprints".
   - Step 1 on the website path reads the page list from the plan entries: `name`, `route`, `type`, `page_type` and `keyword`. It no longer reads the TYPE or pageType columns of the IA.
   - Step 2 classifies on `page_type`.
   - `ia_path` stays where the planner still uses it for anything other than the page list. If it is used only for the page list, keep it anyway; removal is out of scope.
   - The description line "Classify all pages from the IA by pageType" becomes "...from the page plan by page_type". Apply this to the frontmatter description and the body intro line.
2. `design-create-compositions/SKILL.md`: the website variant `required` list (currently only `wireframes_path`, about lines 72-83) also has `page_plan_path` (type path). The description says the stamped page plan whose entries carry `type` and `page_type`.
3. In each of `.claude/workspaces/website/blueprints/{local-business-website,ecommerce-website,national-brand-website}.md`, the `composition-maps-prep` step gets:
   ```yaml
   inputs:
     page_plan_path: /.spec/workspaces/[workspace]/deliverables/architecture/ia/page-plan.yaml
   ```
   Copy the pattern of the `composition-maps-finalize` step right after it. The path is the `output_path_pattern` of `page_plan_path` in `.claude/workflow/skill-dependencies.yaml:264`. Verify it there.
4. `bun run framework:verify:cheap` passes. That covers typecheck, skills:scan and the rest.

## 3. Read-first list

- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md`: the whole file. The landing path in Step 1 is an existing pattern of a non-IA page-list source.
- `.claude/skills/design-create-compositions/SKILL.md:40-100`.
- `.claude/workspaces/website/blueprints/local-business-website.md:125-150`, the step list.
- `.claude/workflow/skill-dependencies.yaml:255-270`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md`
- `.claude/skills/design-create-compositions/SKILL.md`
- the three website blueprints named above

Shared test resource: none. Prerequisites: none. Worktree created at commit: `89722f017ac2a635b746d0d16ab1fa27b15df2bd` (worktree `/home/ivan/.akrogon/worktrees/framework/page-plan-carries-identity-u3`).

Keep the changes to these lines. Other compositions subroutines that mention "pageType classifications" (`composition-validator.md`, `page-composition.md`, `template-composition.md`, `missing-slots.md`) are out of scope. The plan records them as an open limitation.

## 5. Do-not, reasons and exceptions

- Do not edit other compositions subroutines, kit files, scripts or tests. Criterion 5 names only these files, and other surfaces belong to other units or are a recorded limitation.
- Do not add new sections or explanations beyond the input, Step 1 and Step 2 changes. Keep the diff minimal.
- Do not change the landing (`advertising-landing-page`) path.
- If skills:scan or a test rejects the new variant input or the blueprint `inputs` block, return a mismatch with the output. Do not work around it.
- Never run any `git stash` subcommand, because every worktree shares one stash. To set work aside, make a WIP commit. Before returning, `git reset --soft <creation commit>` and make one commit for the unit.
- Reasons and exceptions: other surfaces belong to other units or are a recorded limitation, and the exception is a revised brief from A. The stash ban has no exception.

## 6. Ordered steps

1. Edit page-planner.md (criterion 1).
2. Edit the compositions SKILL.md (criterion 2).
3. Edit the three blueprints (criterion 3).
4. Install, run the cheap verify (criterion 4), then make one commit.

Advisory size: 5 files, under 20 turns.

## 7. Commands

Install first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

- `akrogon run-check --name u3-cheap -- bun run framework:verify:cheap`

## 8. Done-when, evidence and report

All criteria above are met. Paste the `check u3-cheap: <exit> <path>` line and a short excerpt. The commit message has no co-author line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
