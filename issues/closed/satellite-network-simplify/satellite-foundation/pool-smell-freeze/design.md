# Design: pool-smell-freeze

## Binding decisions, verbatim

### Owner (chart pool-smell-freeze, fork owner)
Question: which side owns the 4 POOL_SMELL_FAILED results live-replay hit at content-prep, the gate (content-batch) or the recorded research (research-pools)?

Taken, operator 2026-09-28: "reopen it yourself according to the plan and keep it moving", then "and then make sure to fix and continue merging", after the recommendation that the research side owns the fix. Reason: the ban is a deliberate standing rule, and the defect is in the recorded data and in a freeze step that never applies the gate. Foreclosed: exempting `topn_list` pools from the `^top-[0-9]+` ban, and editing `llm-tic-bans.json`.

### Carried from research-pools design.md
- "One session: providers, pools and citations are gathered in the same fork. There is no second research phase and no per-site WebSearch on the new route."
- "Rerun on a built network (G3): ... It never regenerates a frozen file, because a new draw would move every planned slug." The fixture recording is replaced in this leaf as a deliberate re-record, not by a runtime regeneration.
- Operator constraint 2026-09-25: subscription only, no API pricing. No phase may call the paid Anthropic API.

### Carried from live-replay design.md
"Fixing any defect the run finds. The run fails, and the owning leaf reopens." Merged is terminal in akrogon, so this leaf is the reopened owner.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- No auth and no user-visible flow.
- The research session needs only the logged-in subscription. No secret exists, so nothing goes in `.env`.
- The live session is agent-owned leaf work, not an operator step.
- Tests run the real build script on real observations.

## Leaf architecture
**Owned:**
- `arch-discover-providers/scripts/build-pools.ts` and its tests: the freeze-time smell check.
- The research subroutine instructions in `arch-discover-providers`: the stated rules.
- The fixture network's recorded research under `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/` and anything the fixture regenerates from it.
- A verify:core test asserting the fixture's frozen pools pass pool-smell.

**Interface:**
- Reuse `smellPoolValues` / `scanPools` and the ban-file loading from `_shared/scripts/pool-smell.ts`. If a small export is needed to check staged pools before write, add it there without changing its CLI or current callers' results.

**Exclusions:**
- No change to `llm-tic-bans.json` or to the content-prep gate in `write-satellite-content/scripts/prepare-briefs.ts`.
- No change to live-replay code. live-replay resumes at implement after this merges.
- No paid API, no operator-supplied pool packs.

**Dependencies:** none open. research-pools, fixture-network and content-batch are merged.
