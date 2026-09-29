# Owner and fix side of the live-replay verify allowlist blocker

## Question
Who owns content-verify rejecting page-subject names that prep allowed, and where is it fixed?

### Carries
- live-replay design.md: "Fixing any defect the run finds. The run fails, and the owning leaf reopens."
- live-replay implementation/report.md, blocker #11: owner content-batch, verify must build the same subject-aware allowlist prep writes.
- chart subject-allowlist, fork owner: prep adds the page's subject entities to that page's brief allowlist.

## Findings
- `verify-network.ts:326` builds its allowlist without page subjects.
- Two allowlist builds exist, so prep and verify can disagree by construction.

## Taken
Operator 2026-09-28: "it's fine, whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: content-batch owns the fix in one new leaf. Verify uses the same per-page allowlist prep writes, from one shared builder or the brief itself, so the two cannot diverge. Foreclosed: loosening the rule in verify, a live-replay workaround.
