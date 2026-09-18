# Read inputs

## Question
Q2 · Do we fix the missing read paths for all three batch families (writing, wireframe templates, compositions), or for writing only?

### Carries
- Lock: batch workers read only paths named in `work.items` (write-batch/SKILL.md:55).
- Related: forks/log-naming.md.

## Findings
- (both) Prep owns read inputs; the generator preserves and validates them before dispatch.
- (B) The generator already passes arbitrary unit fields through (`make-batch-handoffs.sh:82-86`); the loss is in `write-content/subroutines/prep/init-manifest.md:55-103`, which omits the spec source path from rows. Bind row `spec_path` to `unit_spec_path` (`units/legal-page.md:18`).
- (B) `arch-template-build-batch` and `design-compose-batch` SKILL.md:38-44 also demand `spec_path` and `path` in turn 1; their prep contracts (`compute-template-batches.md:88-104`, `page-planner.md:138-156`) emit no read inputs, and `path` is often a future output name. Fixing writing alone leaves the class alive.
- (A) A field required for every manifest breaks the families that have no spec file; the required set per family comes from what its injected subroutines read.
- Research: better-than-training · inspected files above, 2026-09-18 · three consumers share one item shape · widened the question from one family to three.

## Taken
2026-09-18 operator: `2a`. All three batch families: each prep records the read paths its units need, the generator validates presence before dispatch, required set per family. Foreclosed: writing only.
