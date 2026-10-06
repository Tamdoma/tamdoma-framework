# Brief: write-content-contradictions

## What
Scan `.claude/skills/write-content/` (all markdown and kit files) for contradictions, stale facts and wrong facts, then fix every true row. The earlier sample counted about 22 true rows here by model reading. That count is a hint, not a target.

## Why
write-content holds conflicting rules, for example batch size 5 vs 8 (`subroutines/prep/extract-unit-specs.md:729` vs `:949`, `SKILL.md:175`; `_shared/scripts/repairs-envelope.ts:42-50` defaults to 8).

## Done-criteria
1. The implementation report holds the scan record for `.claude/skills/write-content/`: every candidate quotes both sides with file and line, its class (true, look-alike, unsure), and for each true row the deciding evidence, or the judge decision with the accepting second agent and the judge's blind score on evidenced rows.
2. Every true row inside `.claude/skills/write-content/` is fixed in its own commit naming the row, and afterwards the skill states only the chosen side at every occurrence.
3. Look-alike and unsure rows change no file. Rows with a side outside `.claude/skills/write-content/` change no file and are listed in the report as seed candidates.
