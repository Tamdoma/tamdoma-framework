# Owner and fix side of the live-replay subject-entity blocker

## Question
Who owns briefs rejecting the page's own subject name as an unknown proper noun, and is it fixed in prep or assembly?

### Carries
- live-replay design.md: "Fixing any defect the run finds. The run fails, and the owning leaf reopens."
- live-replay implementation/report.md, blocker #10: owner content-batch, prep allowlist or assembly exemption.

## Findings
- `buildReviewProperNounAllowlist` has no input for the page's title or sitemap geo names.
- A refusal cannot fix a prep-side gap, so repair workers hit the same wall.

## Taken
Operator 2026-09-28: "it's fine, whatever needs to be done", after "You are my complete replacement." Watcher decision under that authority: content-batch owns the fix in one new leaf. Prep adds the page's subject entities to that page's brief allowlist, because the brief is the single contract assembly already checks. Foreclosed: an assembly-side exemption, loosening the rule for other names, a live-replay workaround.
