# Brief: catalog-columns

## What

1. Every `## Subroutines` catalog table in `.claude/skills/*/SKILL.md` loses its `key inputs` and `key outputs` columns, including the combined `key inputs/outputs` form. Other columns and rows stay. (A,C,D)
2. Nothing produces those columns again: they are removed from `.claude/skills/_template/SKILL.md`, `meta-create-skill/kit/skill-template.md`, `meta-create-skill/kit/partitioned-skill-template.md`, `meta-create-skill/subroutines/phases/whole-skill-default.md`, `meta-update-skill-subroutines/subroutines/updater/skill-table.md`, `meta-update-skill-subroutines/SKILL.md` (the `skill_table_update` field list and example), `meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` and `meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` (`key_inputs`, `key_outputs`), and the optional-column lines in `.claude/workflow/skill-shape-contract.md` and `.claude/skills/_shared/common-boilerplate.md`. (A,B,C,D)
3. The `learnings/LESSONS.md` line for `learnings/history/2026-09-19-catalog-row-stale-after-inputs-drop.md` is removed, and that history file gets `Applied <date> by <commit>: catalogs no longer restate subroutine inputs or outputs`.

## Why

#667: about 46 catalogs restate each subroutine's inputs and outputs by hand. Most rows disagree with the subroutine's own `inputs:` (slots C, D measured), outputs leak into the inputs column, and no code reads either column: `scan-skill-shape.ts` reads only `id`. The subroutine front matter is the source; the columns are unread copies.

## Done-criteria

1. No skill catalog, template or updater surface carries a key-inputs or key-outputs column or field. Proof: the leaf report's `grep -rniE "key inputs|key outputs|key_inputs|key_outputs" .claude --exclude='*.jsonl'` returns nothing (150 recorded `.jsonl` transcripts keep their text); the reviewing seat reads the updater and template changes. (A,C,D,E)
2. Every catalog keeps the same subroutine ids and every skill shape stays valid. Proof: the leaf report compares each catalog's id set at base and head and shows them equal; `bun run skills:scan` passes on the leaf's head with no new id or surjection finding. (A,B,C,D,E)
3. The lesson stops: its `learnings/LESSONS.md` line is gone and the history file carries the Applied line. Proof: the diff.
