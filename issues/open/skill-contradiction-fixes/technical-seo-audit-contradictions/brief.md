# Brief: technical-seo-audit-contradictions

## What
Scan `.claude/skills/test-audit-technical-seo/` (all markdown and kit files) for contradictions, stale facts and wrong facts, then fix every true row. The earlier sample counted about 14 true rows here by model reading. That count is a hint, not a target.

## Why
The audit states conflicting thresholds, for example meta description 150-160 (`libraries/on-page-elements-guide.md:46,52`) vs 140-155 (`subroutines/planning/national-meta-tag-generation.md:162`).

## Done-criteria
1. The implementation report holds the scan record for `.claude/skills/test-audit-technical-seo/`: every candidate quotes both sides with file and line, its class (true, look-alike, unsure), and for each true row the deciding evidence, or the judge decision with the accepting second agent and the judge's blind score on evidenced rows.
2. Every true row inside `.claude/skills/test-audit-technical-seo/` is fixed in its own commit naming the row, and afterwards the skill states only the chosen side at every occurrence.
3. Look-alike and unsure rows change no file. Rows with a side outside `.claude/skills/test-audit-technical-seo/` change no file and are listed in the report as seed candidates.
