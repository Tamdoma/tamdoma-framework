# Design: brief-dilutor-shape

## Binding decisions, verbatim

### Owner (chart brief-dilutor-shape, fork owner)
Question: which side owns the brief schema failure live-replay hit at content-writing, the producer (plan-script) or the consumer (content-batch)?

Taken, operator 2026-09-28: "reopen it yourself according to the plan and keep it moving", "If something's not working, you should be doing those things", "You are my complete replacement." Watcher decision under that authority: the content-batch side owns the fix. Reason: the schema is the writer contract and `prepare-briefs.ts` already types dilutors as `{url, title}`. Foreclosed: widening `page-brief.schema.json`, and removing provenance from plan's `dilutors.json`.

### Carried from live-replay design.md
"Fixing any defect the run finds. The run fails, and the owning leaf reopens." Merged is terminal in akrogon, so this leaf is the reopened owner.

### Carried operator constraint 2026-09-25
Subscription only, no API pricing. No phase may call the paid Anthropic API.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- No auth and no user-visible flow.
- No secret exists, so nothing goes in `.env`.
- Tests run the real prep script on real plan output shapes.

## Leaf architecture
**Owned:**
- `write-satellite-content/scripts/prepare-briefs.ts` and its tests: dilutor projection to `{url, title}` and brief validation at prep.
- Test fixtures under `write-satellite-content` that need provenance-stamped dilutors.

**Interface:**
- Validate with the same schema file and loader approach as `assemble-page.ts:54`. If a shared loader helps, export it from an existing write-satellite-content module without changing `assemble-page.ts` behaviour.

**Exclusions:**
- No change to `page-brief.schema.json` or to `arch-plan-satellite-network` output.
- No change to live-replay code. live-replay resumes at implement after this merges.
- No paid API.

**Dependencies:** none open. content-batch and plan-script are merged.
