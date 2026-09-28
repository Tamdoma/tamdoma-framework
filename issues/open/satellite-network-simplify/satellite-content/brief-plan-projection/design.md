# Design: brief-plan-projection

## Binding decisions, verbatim

### Owner and scope (chart brief-plan-projection, fork owner)
Question: who owns the `client_link` brief schema failure live-replay hit at content-prep, and does the fix cover only `client_link` or every plan-derived brief field?

Taken, operator 2026-09-28: "it's fine, whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: the content-batch side owns the fix, and the leaf projects every plan-derived brief field, not only `client_link`, with a test over real plan-script output. Reason: the same defect family already cost two live runs. Foreclosed: widening `page-brief.schema.json`, stripping planning fields in plan, one leaf per field.

### Carried from brief-dilutor-shape
Dilutors are projected to `{url, title}` and briefs are validated against `page-brief.schema.json` at prep. This leaf keeps both.

### Carried from live-replay design.md
"Fixing any defect the run finds. The run fails, and the owning leaf reopens." Merged is terminal in akrogon, so this leaf is the reopened owner.

### Carried operator constraint 2026-09-25
Subscription only, no API pricing. No phase may call the paid Anthropic API.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- No auth and no user-visible flow.
- No secret exists, so nothing goes in `.env`.
- Tests run the real plan script and the real prep script.

## Leaf architecture
**Owned:**
- `write-satellite-content/scripts/prepare-briefs.ts` and its tests: explicit projection of every plan-derived brief field.
- A new test running the real plan script then prep on the satellite fixture network, wired into `framework:verify:core` or `test:satellite-fixture-network`.

**Interface:**
- Read plan output as `arch-plan-satellite-network` writes it today. Project inside `prepare-briefs.ts`.

**Exclusions:**
- No change to `page-brief.schema.json` or to `arch-plan-satellite-network` output.
- No change to live-replay code. live-replay resumes at implement after this merges.
- No paid API.

**Dependencies:** none open. content-batch, plan-script and brief-dilutor-shape are merged.
