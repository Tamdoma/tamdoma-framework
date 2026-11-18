# Design: catalog-columns

## Binding decisions, verbatim

From issues/chart/single-source-contracts/forks/catalog-columns.md, `## Taken` (A's pick under full autopilot), final-shape P9 with check correction K8:

Delete the `key inputs` and `key outputs` columns (including the combined `key inputs/outputs` form) from every SKILL.md `## Subroutines` table and from their producers: `_template/SKILL.md`, `kit/skill-template.md`, `kit/partitioned-skill-template.md`, `whole-skill-default.md`, the updater `meta-update-skill-subroutines/subroutines/updater/skill-table.md`, and the optional-column lines in `skill-shape-contract.md` and `common-boilerplate.md` (A,C,D; B keeps outputs, standing dissent). Producers also include `meta-update-skill-subroutines/SKILL.md` (`skill_table_update` field list and example), `kit/subroutine-spec-template.yaml` and `libraries/subroutine-spec-schema.md` (`key_inputs`, `key_outputs`) (C). `dev-create-pitch` and `dev-index-urls` carry a combined `key inputs/outputs` column and `dev-cf-workers-setup` a `key outputs` column; covered (C). `skills:scan` reads only `id`. The leaf retires the catalog-row-stale lesson.

Reason: signpost 2a (delete the unread copy; subroutine front matter is the source and `skills:scan` still checks catalog ids). Foreclosed: deleting `key inputs` only (B dissent stands; `key outputs` has no reader either); syncing or generating the columns (a new copy plus a generator).

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: mechanical removal proven by grep in the leaf report, `skills:scan` and the reviewing seat's reading; no committed absence test. Retire clause: no catalog column remains to go stale.

## Leaf architecture

- Owned: the `## Subroutines` tables of about 46 `.claude/skills/*/SKILL.md` files; the producer files listed in the brief; one `learnings/LESSONS.md` line and its history file.
- Reader: `scan-skill-shape.ts` `parseCatalogTable` reads only `id`. Open for the plan: confirm at base that it finds the `id` column by header name, not position, so dropping middle columns keeps it parsing; if by position, the plan names the fix.
- Overlap: `skill-template-patterns` edits other sections of four of the same producer files; `dead-variant-conditions` edits front matter of four SKILL.md files; `learnings/LESSONS.md` uses `merge=union`. File overlap only.
- Size: removing columns only shortens files; no line-limit risk.
- Committed recordings keep the old catalog text and are not re-captured; `internal-gate-function` pins only the two gate files, and the `design-create-components` tree pin is already skipped by operator decision (D).
