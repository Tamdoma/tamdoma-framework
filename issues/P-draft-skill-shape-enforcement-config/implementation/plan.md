# Implementation Brief: Skill-Shape Enforcement Config

## Inherited Intent Snapshot

Pending planning synthesis. This brief will be regenerated from the synthesized `planning/plan.md` once both planning consultants finish their independent positions and rebuttal addendums.

- **Requested change**: TBD after planning synthesis.
- **Execution outcome sought**: TBD after planning synthesis.
- **Why this implementation matters now**: TBD after planning synthesis.
- **Constraints and exclusions**: Inherit constraints from `planning/plan.md` once synthesized. Carry forward at minimum: do not delete skill-shape enforcement, do not restore `issues/skill-shape-migration/README.md`, do not weaken the durable contract, do not hide scanner failures.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Planning synthesis approved and issue prefix promoted to `I-draft-...`.

## Implementation Scope

To be filled from the synthesized planning decision. Expected workstreams:

- Scanner contract change in `.claude/hooks/scripts/scan-skill-shape.ts`.
- Test updates in `.claude/hooks/tests/test-scan-skill-shape.ts`.
- Documentation updates in `.claude/workflow/skill-shape-contract.md` and any other references.

## Non-Goals

- Reopening historical skill-shape migration issue folders.
- Changing skill-shape rules themselves.
- Refactoring `framework:verify` beyond removing the broken tracker dependency.

## Deliverables

To be filled from the synthesized planning decision.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

To be filled from the synthesized planning decision.

## Ordered Execution Structure

To be filled from the synthesized planning decision.

## Review Addendum

(Empty until checking finds repair items.)

## Regression Checklist

- `bun run hooks:typecheck` passes.
- `bun run hooks:verify` passes (includes scan-skill-shape selftest).
- `bun run skills:scan` exits 0 on a clean tree.
- `bun run framework:verify` exits 0 end-to-end.
- Existing skill-shape tests still pass on whatever tracker path the synthesis chose.
- No live references to `issues/skill-shape-migration` remain in framework code, tests, or docs.

## Rollout Notes

Single-repo framework change. No staged rollout needed. The change is local to scanner wiring, tests, and docs.

## Done Means

To be filled from the synthesized planning decision.

## Addendum Log

- 2026-05-04: Implementation skeleton created during seed report import; awaiting planning synthesis to seed real content.
