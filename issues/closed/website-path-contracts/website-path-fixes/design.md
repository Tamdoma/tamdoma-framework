# Design: website-path-fixes

## Binding decisions, verbatim

### Chart destination (website-path-contracts CHART.md)
Writing `.spec/workspaces/<workspace>/infrastructure/deploy.yaml`, the path four blueprints and dev-cf-workers-deploy document, raises no unmatched-lane advisory. Skill scripts resolve a handoff's leading-slash spec path as repo-root-relative, the same rule the handoff path resolver uses.

### Intake finding
Adding the lane matches five documented producers. Moving the path would edit all five.

### Operator constraints
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

### Excluded here
- Hero extraction (#54): template-family-hero.
- No move of the infrastructure path and no edit to the five producer docs.
- No second path resolver. allocate-run-dir.ts imports `resolveRepoPathField`. Skills already import from `.claude/hooks/infrastructure` (for example `.claude/skills/_shared/scripts/check-batch-reads.ts`).
- (both) No new containment check in the allocator. `resolve()` of a non-`.spec` path is unchanged. The draft's containment criterion is removed because the shared resolver does not provide it (B, handoff.ts:42-54).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. No auth, secrets or user-visible flow. Tests call the real validator and the real `allocateRunDir` on temp repos. The negative cases are criteria 2 and 5. Verification is a real invocation.

## Leaf architecture
- Owned (B): one workspace `infrastructure/deploy.yaml` entry in the workspace pattern list that `buildValidSpecPatterns` uses (validate-spec-path.ts:156-226, :373), with the `SpecPatternFamily` addition it needs. `decideSpecPath` matches these patterns before any advisory (:605-639), so `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT` is not the place. Shared infrastructure and control-plane protection stay unchanged.
- Owned: allocate-run-dir.ts path resolution (`.spec` forms only) and tests for both fixes.
- Dependencies: none.
