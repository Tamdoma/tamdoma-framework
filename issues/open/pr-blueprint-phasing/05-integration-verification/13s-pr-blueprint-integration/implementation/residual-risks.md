# Residual Risks

Readiness verdict: framework-contract-verified, live-run pending.

## Live Run Pending

No live ChatGPT campaign run was performed in this implementation pass. The manual dry-run contract defines the operator-owned smoke path, but current evidence is static framework verification plus contract inspection.

## PR-Domain Skill Gap

The manifest's skill gap table still marks the content phases as `PR-domain skill missing` while pinning them to global `browser-core`:

- `pr-campaign-preflight`
- `pr-prompt-intake`
- `pr-research-build`
- `pr-research-qa`
- `pr-press-release`
- `pr-research-article`
- `pr-journalist-pitch`

This is an accepted residual risk for this leaf, not authority to create new skills during integration verification.

## Backlink-Portfolio Contract Warnings

`bun run contracts:verify` returns `contracts: ok` but emits unrelated warnings under `.claude/skills/test-audit-backlink-portfolio/` for malformed `outputs_written[]` entries. No warning points at the PR blueprint.

## issue-series-structure.md Drift

`issue-series-structure.md` is absent in this checkout. This leaf does not claim to restore or correct that root-artifact drift.

## Live Deliverable Absence Before Run

`seo/deliverables/pr/` is absent in this checkout. That is legitimate before a campaign run materializes hard client deliverables. The absence should not be treated as a blueprint failure.

## Browser Promotion Ladder

The browser workflow remains at exploratory dry-run readiness until a live run produces repeatable evidence, non-author review, and a later promotion path. No flat browser pack was created here.
