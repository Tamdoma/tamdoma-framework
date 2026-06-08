# Implementation Brief

Seed: `issues/open/contract-artifact-resolution.md`
Planning: `issues/open/contract-artifact-resolution/planning/plan.md`

## Inherited Intent Snapshot

**Requested change**: Inherited from planning once the grammar decision (extend vs normalize) is resolved.

**Execution outcome sought**: `bun run contracts:verify` exits 0 and `framework:verify` is green on clean `main`, with the image-slot-coverage boundary still honestly represented and a regression-locking fixture in place.

**Why this implementation matters now**: The green gate is currently dishonest on pre-existing rows; this unblocks honest verification on `main`.

**Constraints and exclusions**: No free-text relaxation of the resolver; preserve path-or-`-` for conforming non-`test-verify` rows; edit the four blueprint rows only in lockstep with the resolver and template; no broadcast-skill or other in-flight changes.

**Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger**: Implementation begins after planning synthesis records the grammar decision and the issue is approved to `I-ready`.

## Implementation Scope

Pending planning decision. Targets the resolver (`checkArtifactPair`), the `_template.md` authoring note, the four blueprint rows, the `test-contracts-verify.ts` fixture, and — only if the decision requires subroutine cross-check — `image-coverage.md` frontmatter.

## Non-Goals

- No change to `test-verify` runtime behavior.
- No relaxation of path resolution for genuine path artifacts.
- No change to the binary for conforming non-`test-verify` rows.

## Deliverables

Pending planning decision.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending planning decision.

## Ordered Execution Structure

Pending planning decision.

## Review Addendum

Pending implementation review.

## Regression Checklist

- [ ] `bun run contracts:verify` exits 0.
- [ ] `bun run framework:verify` green end-to-end.
- [ ] No new finding kinds for any other blueprint row.
- [ ] All existing conforming rows still pass unchanged.

## Rollout Notes

Pending planning decision.

## Done Means

Pending planning decision.

## Grounding Anchors

- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/tests/test-contracts-verify.ts`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/skills/test-verify/subroutines/verify/image-coverage.md`

## Doc/Code Tensions

None observed during the planning grounding pass; implementation grounding pass pending.

## Addendum Log

- 2026-06-08: Scaffold created during seed import.
