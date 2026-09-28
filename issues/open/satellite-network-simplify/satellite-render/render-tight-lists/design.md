# Design: render-tight-lists

## Binding decisions, verbatim

### Owner (chart render-tight-lists, fork owner)
Question: who owns the unclosed `<p>` in tight lists that live-replay hit at the network-build audit?

Taken, operator 2026-09-28: "whatever needs to be done", "keep it moving", after "You are my complete replacement." Watcher decision under that authority: the satellite-render side owns the fix as a new leaf. Foreclosed: loosening the audit, changing writer output, reopening satellite-build.

### Carried from live-replay design.md
"Fixing any defect the run finds. The run fails, and the owning leaf reopens." Merged is terminal in akrogon, so this leaf is the reopened owner.

### Carried operator constraint 2026-09-25
Subscription only, no API pricing. No phase may call the paid Anthropic API.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- No auth and no user-visible flow change beyond well-formed HTML.
- No secret exists, so nothing goes in `.env`.

## Leaf architecture
**Owned:**
- `dev-render-satellite/scripts/render-page.ts` `markdownBodyToHtml` open rules.
- `dev-render-satellite/test/render-page.test.ts` tight and loose list cases.
- Renderer pin or recorded expectations the change moves, through their sanctioned scripts.

**Interface:**
- `markdownBodyToHtml(body: string): string` keeps its signature.

**Exclusions:**
- No change to the network-build audit, browser-core, or writer skills.
- No change to live-replay code. live-replay resumes at implement after this merges.
- No paid API.

**Dependencies:** none open. satellite-build is merged.
