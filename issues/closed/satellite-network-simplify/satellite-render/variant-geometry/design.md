# Design: variant-geometry

## Binding decisions, verbatim

### Owner and fix side (chart variant-geometry, fork owner)
Question: who owns rendered review failing P2 on all four live-replay sites, and is the fix in the renderer, the assignment or the reviewer?

Taken, operator 2026-09-28: "it's fine, whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: satellite-render owns the fix in one new leaf. Variants get distinct geometry, assignment spreads combinations across the network, and it ships as a new frozen renderer version. Foreclosed: loosening P2, a live-replay repair round, plan-script changes, editing released renderers.

### Carried from satellite-build design (Q43 A)
"every released renderer version ships frozen in the framework with its whole output-producing closure (templates, parser, token and image generators, assets). Rebuilds select by recorded version. Per-version fixture expectations are retained, and a test proves current-code changes leave an old pin's bytes unchanged. No checkout."

"The commit that sets `RENDERER_VERSION` to a new value also runs `scripts/freeze-renderer.ts`, which writes `.claude/skills/dev-render-satellite/renderers/<new version>/` from that commit's source. The directory is generated and never edited."

### Carried from live-replay design.md
"Fixing any defect the run finds. The run fails, and the owning leaf reopens." Merged is terminal in akrogon, so this leaf is the reopened owner.

### Carried operator constraint 2026-09-25
Subscription only, no API pricing. No phase may call the paid Anthropic API.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- No auth and no user-visible flow beyond rendered layout.
- No secret exists, so nothing goes in `.env`.
- Geometry is proven by browser measurement, never by class names.

## Leaf architecture
**Owned:**
- `dev-render-satellite/scripts/render-page.ts` header and hero modules, `templates/styles.ts` variant rules.
- `dev-render-satellite/scripts/variant-assignment.ts` network-level assignment.
- `RENDERER_VERSION`, the generated new `renderers/<version>/` and its expectations.
- A Playwright geometry test.

**Interface:**
- `modules.json` slot names stay. Variant ids may be added, never renamed or removed.
- Recorded assignments and recorded renderer versions are honoured as satellite-build built them.

**Exclusions:**
- No change to satellite-review, its P2 rule or its gate.
- No change to live-replay code. live-replay resumes at implement after this merges.
- No header behaviour, mobile menu or nav-section work. That is site-nav.
- No paid API.

**Dependencies:** none open. satellite-build, render-tight-lists and renderer-release-1-0-1 are merged.
