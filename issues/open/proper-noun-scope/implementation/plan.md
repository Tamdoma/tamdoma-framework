# Implementation Brief

Seed: `issues/open/proper-noun-scope.md`
Status: Awaiting planning approval. Do not execute until planning synthesis advances this issue to implementation.

## Inherited Intent Snapshot

- **Requested change**: Make `proper-noun-source` adjudicate only authored writer deliverables and stop misclassifying product/brand proper nouns as people.
- **Execution outcome sought**: A content-quality run on a mixed authored/preserved project emits no `proper-noun-source` violations for preserved units or brand `Dr. <Word>` names, still fails genuinely un-sourced authored person-claims, and does not HALT for missing evidence when no authored person-claim exists.
- **Why this implementation matters now**: The gate is unsatisfiable for a real project shape; carried forward from planning.
- **Constraints and exclusions**: No consumer-app remediation; no regression to existing evidence formats or `proper-noun-*` fixtures; do not weaken validation for authored copy.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Implementation begins once planning is approved and this brief is synthesized to `I-ready`.

## Implementation Scope

Carried from planning Workstreams A–D. Concrete target surfaces to be fixed at implementation synthesis:
- `proper-noun-core.ts` candidate classification and provenance-aware scope.
- `content-quality-core.ts` handoff contract and conditional evidence resolution.
- `proper-noun-source.md` / `run-content-quality.md` contract docs.
- `test/fixtures/proper-noun-*` and `test/run-fixtures.ts`.

## Non-Goals

- Consumer-app content/evidence remediation.
- Changes to non-proper-noun content-quality rules.

## Deliverables

To be detailed at implementation planning, derived from the approved planning decision.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- A provenance signal added to the handoff but not populated upstream by `write-content` would leave the gate on its directory fallback with no behavior change — the upstream producer must be wired, not just the consumer contract.
- A too-broad brand-exclusion could suppress a genuinely un-sourced `Dr. <Person>` claim the principle requires to fail.
- Relaxing the missing-evidence HALT risks masking un-sourced authored claims if "no candidates" is measured after the wrong scope filter.

## Ordered Execution Structure

To be authored at implementation planning from the approved decision.

## Review Addendum

Pending implementation review.

## Regression Checklist

- All existing `proper-noun-*` fixtures pass.
- Evidence formats preserved: heading + bullet records, table rosters, frontmatter business/brand identity.
- `bun run hooks:typecheck` and `test/run-fixtures.ts` pass.

## Rollout Notes

Framework-internal change to a deterministic gate; no runtime migration. Existing consumers gain provenance-aware scoping only when upstream supplies the signal; directory fallback preserves prior behavior otherwise.

## Done Means

Implementation matches the approved planning decision, all acceptance criteria hold, and no regression to existing evidence formats or fixtures.

## Addendum Log

- Seeded from import alongside the planning brief. Awaiting planning approval before implementation positions are written.
