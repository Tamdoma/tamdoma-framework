# Brief: activate-workspace-target-line

## What

`.claude/skills/admin-activate-workspace/SKILL.md` shows the invocation argument on its own labelled line `Target: $ARGUMENTS` in `## Input`, and Process step 1 refers to "the target" instead of embedding `$ARGUMENTS` in its sentence.

## Why

Called as a fork with the bare workspace name `website`, the skill reported "no target": the value appeared only inside the substituted Process sentence and read as a word of the instruction (Tamdoma/tamdoma-framework#927). The Input section lists a bare workspace name as valid input.

## Done-criteria

1. In `admin-activate-workspace/SKILL.md` the argument appears on the labelled line `Target: $ARGUMENTS` in `## Input`, and no Process step contains `$ARGUMENTS`.
