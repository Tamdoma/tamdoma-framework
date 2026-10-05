# Brief: ia-contradictions

## What
Scan `.claude/skills/arch-create-ia/` (all markdown and kit files) for contradictions, stale facts and wrong facts, then fix every true row. The scan starts from C1-C8, re-classing C3, C4, C6 and C7 first, plus stale facts S2 (`libraries/product-page-guide.md:21`) and the arch-create-ia lines of S1 (`libraries/ecommerce-ia-guide.md:227,237-238`).

## Why
arch-create-ia gives the model conflicting rules (policy page types, pillar length, depth tables, navigation) and presents two retired Google claims as current. The model has to guess which side to follow.

## Done-criteria
1. The implementation report holds the scan record for `.claude/skills/arch-create-ia/`: every candidate quotes both sides with file and line, its class (true, look-alike, unsure), and for each true row the deciding evidence, or the judge decision with the accepting second agent and the judge's blind score on evidenced rows.
2. Every true row inside `.claude/skills/arch-create-ia/` is fixed in its own commit naming the row, and afterwards the skill states only the chosen side at every occurrence.
3. Look-alike and unsure rows change no file. Rows with a side outside `.claude/skills/arch-create-ia/` change no file and are listed in the report as seed candidates.
4. S1 and S2 are fixed only with the dated Google source quote confirmed by a second agent in the report: Google Search Central pagination page and SEO Starter Guide, both updated 2025-12-10.
