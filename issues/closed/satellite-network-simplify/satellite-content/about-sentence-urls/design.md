# Design: about-sentence-urls

## Binding decisions, verbatim

### Owner and fix side (chart about-sentence-urls, fork owner)
Question: who owns content-verify reporting URL fragments as cross-site sentence repeats, and where is it fixed?

Taken, operator 2026-09-28: "it's fine, whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: content-batch owns the fix in one new leaf. Sentences come from prose only, with links reduced to their text and URLs removed before splitting. Foreclosed: changing the exactly-one criterion, a live-replay driver workaround.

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
- `aboutSentences` in `write-satellite-content/scripts/verify-network.ts` and its tests.

**Interface:**
- `aboutSentences(body: string): string[]` keeps its signature. `normalizeSentence` and the repeat rule are unchanged.

**Exclusions:**
- No change to live-replay code or its exactly-one criterion. live-replay resumes at implement after this merges.
- No paid API.

**Dependencies:** none open. content-batch is merged.
