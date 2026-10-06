# Brief: test-verify-contradictions

## What
Scan `.claude/skills/test-verify/` (all markdown and kit files) for contradictions, stale facts and wrong facts, then fix every true row. The earlier sample counted about 6 true rows here by model reading. That count is a hint, not a target.

## Why
The sample found 6 true rows in test-verify. Some phrases are pinned by `scripts/verify-spec-contracts.ts`, so fixes there need the two-direction proof.

## Done-criteria
1. The implementation report holds the scan record for `.claude/skills/test-verify/`: every candidate quotes both sides with file and line, its class (true, look-alike, unsure), and for each true row the deciding evidence, or the judge decision with the accepting second agent and the judge's blind score on evidenced rows.
2. Every true row inside `.claude/skills/test-verify/` is fixed in its own commit naming the row, and afterwards the skill states only the chosen side at every occurrence.
3. Look-alike and unsure rows change no file. Rows with a side outside `.claude/skills/test-verify/` change no file and are listed in the report as seed candidates.
