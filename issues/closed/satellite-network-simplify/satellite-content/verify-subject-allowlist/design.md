# Design: verify-subject-allowlist

## Binding decisions, verbatim

### Owner and fix side (chart verify-subject-allowlist, fork owner)
Question: who owns content-verify rejecting page-subject names that prep allowed, and where is it fixed?

Taken, operator 2026-09-28: "it's fine, whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: content-batch owns the fix in one new leaf. Verify uses the same per-page allowlist prep writes, from one shared builder or the brief itself, so the two cannot diverge. Foreclosed: loosening the rule in verify, a live-replay workaround.

### Carried from subject-allowlist
Prep adds the page's subject entities to that page's brief allowlist. This leaf keeps that.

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
- The allowlist build in `verify-network.ts`, shared helpers in `content-weaver-contract.ts` or `prepare-briefs.ts`, and their tests.

**Interface:**
- Finding codes and the repair envelope are unchanged.

**Exclusions:**
- No change to live-replay code. live-replay resumes after this merges.
- No paid API.

**Dependencies:** none open. subject-allowlist is merged.
