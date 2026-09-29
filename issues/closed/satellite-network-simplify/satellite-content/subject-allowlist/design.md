# Design: subject-allowlist

## Binding decisions, verbatim

### Owner and fix side (chart subject-allowlist, fork owner)
Question: who owns briefs rejecting the page's own subject name as an unknown proper noun, and is it fixed in prep or assembly?

Taken, operator 2026-09-28: "it's fine, whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: content-batch owns the fix in one new leaf. Prep adds the page's subject entities to that page's brief allowlist, because the brief is the single contract assembly already checks. Foreclosed: an assembly-side exemption, loosening the rule for other names, a live-replay workaround.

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
- The brief allowlist build in `write-satellite-content/scripts/` (`content-weaver-contract.ts`, `prepare-briefs.ts`) and their tests.

**Interface:**
- `page-brief.schema.json` is unchanged. Only the allowlist contents grow.

**Exclusions:**
- No change to assembly's proper-noun rule.
- No change to live-replay code. live-replay resumes after this merges.
- No paid API.

**Dependencies:** none open. content-batch is merged.
