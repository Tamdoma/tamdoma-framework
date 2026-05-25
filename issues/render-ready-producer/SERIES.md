# Render Ready Producer - Series Index

Parent seed: `issues/P-draft-render-ready-producer.md`

## Phases

### 01-render-ready-text-fields

- Parallelization claim:
  - files_disjoint: Touches write-content/SKILL.md, write-content/kit/contracts.md, and write-content unit subroutines for fields that hit rendered headings. Does not touch dev-build-astro components or arch-create-ia route surface.
  - runtime_independent: Producer-side rule lives in write-content's content-shape contract; no shared runtime dependency on dev-build-astro's route work.
  - acceptance_independent: Acceptance is a string-content lint on emitted heading/anchor fields plus a slug-derivation rule check; independent of any route-lookup acceptance.
- Dependency barrier before next phase: none

| State   | Leaf                     | File                                                            |
|---------|--------------------------|-----------------------------------------------------------------|
| P-draft | render-ready-text-fields | `01-render-ready-text-fields/P-draft-render-ready-text-fields.md` |

### 02-canonical-route-lookup

- Parallelization claim:
  - files_disjoint: Touches dev-build-astro Universal Rules table, dev-build-astro page-assembly and component-build subroutines, dev-build-astro verification-gates, and the arch-create-ia route surface contract. Does not touch write-content content-shape work.
  - runtime_independent: Route source-of-truth rule lives in dev-build-astro's producer pipeline; independent of write-content's content-shape runtime.
  - acceptance_independent: Acceptance is a verification-gate check that components emit no inline URL synthesis across sibling slug families; independent of text-content lint.
- Dependency barrier before next phase: none

| State   | Leaf                  | File                                                      |
|---------|-----------------------|-----------------------------------------------------------|
| P-draft | canonical-route-lookup | `02-canonical-route-lookup/P-draft-canonical-route-lookup.md` |
