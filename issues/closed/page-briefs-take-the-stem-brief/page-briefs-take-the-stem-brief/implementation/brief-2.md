# Brief 2: targeted apply-change states what a finalize rerun keeps and loses

## 1. Goal

Plan decision D6 of leaf page-briefs-take-the-stem-brief: add one Domain Notes bullet to `.claude/skills/arch-create-wireframe/subroutines/targeted/apply-change.md`.

## 2. Numbered acceptance criteria

1. The Domain Notes say that a finalize rerun rewrites every sidecar.
2. They say a fix outlasts that rerun only as one of the four `overrides.yaml` fields, `required_sections`, `prohibited_sections`, `required_topics` and `prohibited_topics`, which the operator writes. That covers section lists, added topics and topic bans.
3. They say a brief text change has no lasting home and must be re-applied after a finalize rerun.
4. The existing bullet "Change only the stem's sidecar under `_section-source-map/`, never a stem list, a brief or `overrides.yaml` (operator only)..." stays unchanged.

No test proves this. The reviewing seat reads it.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-create-wireframe/subroutines/targeted/apply-change.md` (the whole file, 30 lines)
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts:222-224` (`OVERRIDES`, the four strict keys)

## 4. Change list and needed interfaces

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-briefs-take-the-stem-brief-u2`, created at `dd5dd683a868456324ad245f3b3237dae1a2e085`. No unit must land first. Owned path: `apply-change.md` only. No shared test resource.

Add one bullet directly after the "Change only the stem's sidecar" bullet. Use plain sentences in the file's style, with no semicolons. The content (wording is yours):
- A finalize rerun rewrites every sidecar, so a sidecar edit lasts only until then.
- A fix lasts past it only as one of the four `overrides.yaml` fields: `required_sections`, `prohibited_sections`, `required_topics`, `prohibited_topics`. The operator writes these.
- A brief text change has no lasting home. Re-apply it after a finalize rerun.

## 5. Do-not, reasons and exceptions

- Do not edit any other file, including `kit/contracts.md`, `topic-card.md`, `pool-stems.md` or any test. The design keeps the code as the record, and card prose is model-facing. Exception: a revised brief from A.
- Do not bump the frontmatter `version` or change the frontmatter. That is not in the plan. Exception: a revised brief from A.
- If the change cannot be made without conflicting with the existing bullet, return a mismatch with the conflicting text.
- Never run any `git stash` subcommand. Every worktree shares one stash, and a pop can lift a sibling worker's edit. To set work aside, make a WIP commit. Before returning, `git reset --soft dd5dd683a868456324ad245f3b3237dae1a2e085` and make the unit's one returned commit.
- Stop no process by command-line pattern. Use `akrogon stop-run <run-id>`.

Restated: one file, one bullet, no frontmatter change. Other prose and tests are out of scope unless A revises this brief. Use WIP commits plus a soft reset, never stash.

## 6. Ordered steps

1. Edit `apply-change.md` (criteria 1-4).
2. Make one commit with message `docs(arch-create-wireframe): targeted apply-change states what a finalize rerun keeps` and no co-author line.

Advisory size: 1 file, under 5 turns.

## 7. Commands

No changed-tests command for this unit. A runs `cheap` (which includes `skills:scan`) after landing.

## 8. Done-when, evidence and report

Done when the bullet exists and the commit is made. Return the commit ID and paste the added bullet.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
