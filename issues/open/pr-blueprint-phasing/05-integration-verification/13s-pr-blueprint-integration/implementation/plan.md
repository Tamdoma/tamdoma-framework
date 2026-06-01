# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the final integration and verification pass for the data-led PR campaign blueprint.

Execution outcome sought: Accepted leaves assemble into a valid SEO blueprint with artifact contracts, skill coverage, browser-core recording, and final verification.

Why this implementation matters now: The workflow is only reusable if all phases connect and the gates actually protect final deliverables.

Constraints and exclusions: Do not add new product scope. Do not include media-list building. Do not silently waive missing enforcement.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis approves the integration criteria and earlier leaves have implementation outputs to integrate.

## Implementation Scope

- Assemble blueprint manifest references, umbrella contracts, skill references, browser evidence contracts, and verification notes.
- Run framework verification.
- Perform fixture or manual dry-run smoke as available.
- Record residual risks.

## Ordered Execution Structure

1. Read synthesized plans and implemented outputs from every leaf.
2. Verify no leaf is missing required files.
3. Inspect the blueprint manifest.
4. Inspect umbrella contracts/templates.
5. Inspect skill existence and subroutine references.
6. Inspect browser recording configuration.
7. Run `bun run contracts:verify`.
8. Run `bun run framework:verify` or document why a narrower verification was used.
9. Run placeholder and forbidden-scope scans.
10. Run or document manual ChatGPT smoke path.
11. Fix only integration mismatches.
12. Record residual advisory contracts.

## Regression Checklist

- [ ] Existing SEO blueprints still verify.
- [ ] New blueprint manifest remains pure markdown.
- [ ] Prompt templates are not embedded in the manifest body.
- [ ] Media-list artifacts are absent.
- [ ] No ChatGPT credential or account data is recorded.
- [ ] No dynamic workflow is promoted to a flat pack.

## Rollout Notes

If required skills are still missing, mark the blueprint as specified but not execution-ready. Do not present it as ready for production runs.

## Done Means

- Verification has run or a specific blocker is recorded.
- Integration mismatches are fixed.
- The issue can move to check phase.

## Framework Anchors

### Skills

- `.claude/skills/meta-create-blueprint/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/docs/browser-packs.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- `.claude/schemas/blueprint.schema.yaml`

## Doc/Code Tensions

Do not close the documented `issue-series-structure.md` absence unless implementation explicitly restores or corrects that root artifact.

## Addendum Log

- 2026-05-27: Implementation brief seeded.

