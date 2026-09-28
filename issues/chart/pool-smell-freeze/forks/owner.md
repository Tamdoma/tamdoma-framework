# Owner of the live-replay pool-smell blocker

## Question
Which side owns the 4 POOL_SMELL_FAILED results live-replay hit at content-prep: the gate (content-batch) or the recorded research (research-pools)?

### Carries
- live-replay design.md: "Fixing any defect the run finds. The run fails, and the owning leaf reopens."
- research-pools design.md, Excluded here: "#47, the smell test over every pool file: content-batch."

## Findings
- The offending slugs `top-5-leak-detection-tools`, `top-7-drain-cleaning-methods`, `top-3-water-filtration-options` originate in `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json`, added by research-pools commit bded79384.
- `arch-discover-providers/scripts/build-pools.ts` runs no smell check, so research output that violates `llm-tic-bans.json` freezes cleanly and fails only later at `write-satellite-content/scripts/prepare-briefs.ts`.
- `_shared/scripts/pool-smell.ts` exports `smellPoolValues` and `scanPools`, usable at freeze time.
- The qa-questions failure (repetition 0.074 > 0.05) comes from the same recorded observations.

## Taken
Operator 2026-09-28: "reopen it yourself according to the plan and keep it moving", then "and then make sure to fix and continue merging", after the recommendation that research-pools owns the fix. Reason: the ban is a deliberate standing rule, the defect is in the recorded data and in a freeze step that never applies the gate. Foreclosed: exempting `topn_list` from the ban.
