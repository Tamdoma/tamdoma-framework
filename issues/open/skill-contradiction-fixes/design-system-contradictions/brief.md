# Brief: design-system-contradictions

## What
Scan `.claude/skills/design-create-design-system/` (all markdown and kit files) for contradictions, stale facts and wrong facts, then fix every true row. The earlier sample counted about 8 true rows here by model reading. That count is a hint, not a target.

## Why
The sample found 8 true rows in design-create-design-system, 7 with repo evidence for a side.

## Done-criteria
1. The implementation report holds the scan record for `.claude/skills/design-create-design-system/`: every candidate quotes both sides with file and line, its class (true, look-alike, unsure), and for each true row the deciding evidence, or the judge decision with the accepting second agent and the judge's blind score on evidenced rows.
2. Every true row inside `.claude/skills/design-create-design-system/` is fixed in its own commit naming the row, and afterwards the skill states only the chosen side at every occurrence.
3. Look-alike and unsure rows change no file. Rows with a side outside `.claude/skills/design-create-design-system/` change no file and are listed in the report as seed candidates.
