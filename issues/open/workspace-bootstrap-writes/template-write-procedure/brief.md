# Brief: template-write-procedure

## What
Rewrite `.claude/skills/admin-project-init/SKILL.md` lines 58-60 (and any other copy instruction for `.claude/workflow/.spec-template/`) to say: Read the template file, then Write the identical content to the destination with the Write tool. Add a verification step to the skill that compares each written file to its template and halts on a difference. Outcome: a worker following the skill never issues a `cp` into the spec folder and the written files are byte-identical.

## Why
`classify-spec-bash-mutation.ts:944` refuses schema-bound copy destinations under the spec folder and demands canonical Write. The skill text asks for a copy the sanctioned lane cannot express, so the worker reproduced it by hand.

## Operator inputs
None.

## Done-criteria
1. `grep -n 'byte-for-byte\|cp ' .claude/skills/admin-project-init/SKILL.md` shows no instruction to copy with a shell command.
2. The skill contains a Read then Write step per template file and a comparison step that halts on any difference.
3. A dry run on a temporary project directory following the skill text produces files identical to the templates (`cmp` exits 0 for each).
4. `bun run skills:scan` exits 0.
