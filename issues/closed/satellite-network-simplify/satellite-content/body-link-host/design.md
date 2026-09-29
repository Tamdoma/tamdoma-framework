# Design: body-link-host

## Binding decisions, verbatim

### Owner and shape (chart body-link-host, fork owner)
Question: who owns the missing planned body link, and does the audit honour refusals or does the refusal fail earlier?

Taken, operator 2026-09-28: "whatever needs to be done", "keep it moving", after "You are my complete replacement." Watcher decision under that authority: one leaf does both. Workers get explicit sentinel instruction, and `checkLinkPayload` accepts a planned link only when a matching refusal is recorded for that page and target. Foreclosed: dropping the payload check, failing every refusal at finalize.

### Carried from live-replay design.md
"Fixing any defect the run finds. The run fails, and the owning leaf reopens." Merged is terminal in akrogon, so this leaf is the reopened owner.

### Carried operator constraint 2026-09-25
Subscription only, no API pricing. No phase may call the paid Anthropic API.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- No auth and no user-visible flow change.
- No secret exists, so nothing goes in `.env`.

## Leaf architecture
**Owned:**
- Batch worker instructions: `write-satellite-batch/SKILL.md` and whatever the `meta-batch-slot-N` skills or batch handoff carry to the worker.
- `checkLinkPayload` in `test-audit-satellite-network/scripts/audit-core.ts` and its tests.

**Interface:**
- Refusals are read from `04-content/refusals.json` in the shape `content-weaver-contract.ts` writes today.

**Exclusions:**
- No change to the refusal format, the weaver, or finalize.
- No change to live-replay code. live-replay resumes at implement after this and renderer-release-1-0-1 merge.
- No paid API.

**Dependencies:** none open. content-batch and satellite-build are merged.
