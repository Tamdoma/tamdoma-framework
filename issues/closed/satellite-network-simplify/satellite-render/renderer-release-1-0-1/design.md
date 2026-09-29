# Design: renderer-release-1-0-1

## Binding decisions, verbatim

### Owner and shape (chart renderer-release-1-0-1, fork owner)
Question: how does the tight-list fix reach the frozen renderer that network builds use?

Taken, operator 2026-09-28: "whatever needs to be done", "keep it moving", after "You are my complete replacement." Watcher decision under that authority: cut release 1.0.1 through the sanctioned freeze script. Foreclosed: editing 1.0.0, a source-render knob in live-replay.

### Carried from satellite-build design (Q43 A)
"every released renderer version ships frozen in the framework with its whole output-producing closure (templates, parser, token and image generators, assets). Rebuilds select by recorded version. Per-version fixture expectations are retained, and a test proves current-code changes leave an old pin's bytes unchanged. No checkout."

"The commit that sets `RENDERER_VERSION` to a new value also runs `scripts/freeze-renderer.ts`, which writes `.claude/skills/dev-render-satellite/renderers/<new version>/` from that commit's source. The directory is generated and never edited."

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
- `RENDERER_VERSION` in `dev-render-satellite/scripts/render-sites.ts`.
- Generated `renderers/1.0.1/` and `test/fixtures/renderer-expectations/1.0.1.json`, written only by `freeze-renderer.ts` and `record-expectations.ts`.
- A tight-list test against the frozen 1.0.1 bundle.
- References to the current version elsewhere in dev-render-satellite.

**Interface:**
- Version selection stays as satellite-build built it: recorded version first, `RENDERER_VERSION` for fresh builds, upgrade pin to move sites.

**Exclusions:**
- No edit to `renderers/1.0.0/` or its expectations.
- No renderer source change beyond the version constant.
- No change to live-replay code. live-replay resumes at implement after this merges.
- No paid API.

**Dependencies:** none open. satellite-build and render-tight-lists are merged.
