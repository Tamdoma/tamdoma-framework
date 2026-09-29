# Design: plan-expert-fields

## Binding decisions, verbatim

### Owner (chart plan-expert-fields, fork owner)
Question: who owns the Organization answer author that live-replay's rehearsal hit at network-comparison?

Taken, operator 2026-09-28: "whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: plan-script side owns it as a new leaf, restoring both `expert_name` and `expert_title`, the latter as `jobTitle`, to match recorded output. Foreclosed: loosening the audit, changing fixture config.

### Carried from live-replay design.md
"Fixing any defect the run finds. The run fails, and the owning leaf reopens." Merged is terminal in akrogon, so this leaf is the reopened owner.

### Carried operator constraint 2026-09-25
Subscription only, no API pricing. No phase may call the paid Anthropic API.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- No auth and no user-visible flow change beyond correct structured data.
- No secret exists, so nothing goes in `.env`.

## Leaf architecture
**Owned:**
- `arch-plan-satellite-network/scripts/network-plan.ts` client object passed to `renderSiteSchema`.
- `arch-plan-satellite-network/scripts/schema-mapper.ts` answer author mapping and its tests.

**Interface:**
- Config fields `client.expert_name` and `client.expert_title` as the fixture config writes them today.

**Exclusions:**
- No change to audit-core or the fixture config.
- No change to live-replay code. live-replay resumes at implement after this and the other fix leaves merge.
- No paid API.

**Dependencies:** none open. plan-script is merged.
