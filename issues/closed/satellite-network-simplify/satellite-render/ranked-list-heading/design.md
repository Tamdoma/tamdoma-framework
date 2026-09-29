# Design: ranked-list-heading

## Binding decisions, verbatim

### Owner and fix side (chart ranked-list-heading, fork owner)
Question: who owns the audit failing correctly placed rank-placement client links, and where is it fixed?

Taken, operator 2026-09-28: "it's fine, whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: one new leaf under satellite-render, since one-client-link is closed. The audit locates the ranked section as the renderer actually marks it, proven on real renderer output. Foreclosed: changing renderer headings, loosening the rank rule, a live-replay workaround.

### Carried from live-replay design.md
"Fixing any defect the run finds. The run fails, and the owning leaf reopens." Merged is terminal in akrogon, so this leaf is the reopened owner.

### Carried operator constraint 2026-09-25
Subscription only, no API pricing. No phase may call the paid Anthropic API.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- No auth and no user-visible flow.
- No secret exists, so nothing goes in `.env`.

## Leaf architecture
**Owned:**
- `firstRankedListItem` in `test-audit-satellite-network/scripts/audit-core.ts` and its tests.

**Interface:**
- The payload check's findings and reasons are unchanged. Only the ranked-section lookup changes.

**Exclusions:**
- No renderer change and no new frozen renderer release.
- No change to live-replay code. live-replay resumes after this merges.
- No paid API.

**Dependencies:** none open. one-client-link and the frozen renderers are merged.
